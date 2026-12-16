"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser, isStaffRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

async function requireStaff() {
  const user = await getCurrentUser();
  if (!user || !isStaffRole(user.role)) {
    throw new Error("Accès réservé à l'équipe Nova Market.");
  }
  return user;
}

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr-FR")
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function optionalText(value: FormDataEntryValue | null) {
  const parsed = z.string().trim().max(500).nullish().parse(value);
  return parsed || null;
}

function parsePrice(value: FormDataEntryValue | null) {
  const amount = z
    .string()
    .trim()
    .regex(/^\d{1,7}(?:[.,]\d{1,2})?$/, "Prix invalide.")
    .parse(value)
    .replace(",", ".");
  return Math.round(Number(amount) * 100);
}

export async function saveCategoryAction(formData: FormData) {
  const user = await requireStaff();
  const supabase = await createClient();
  const id = z.string().uuid().optional().parse(formData.get("id") || undefined);
  const name = z.string().trim().min(2).max(80).parse(formData.get("name"));
  const slugInput = z.string().trim().max(100).parse(formData.get("slug") || "");
  const slug = slugify(slugInput || name);
  if (!slug) throw new Error("Le nom de la catégorie ne permet pas de créer une URL.");
  const sortOrder = z.coerce.number().int().min(0).max(10000).parse(formData.get("sort_order") || 0);

  const values = {
    name,
    slug,
    sort_order: sortOrder,
    is_active: formData.get("is_active") === "on",
  };
  const result = id
    ? await supabase.from("categories").update(values).eq("id", id)
    : await supabase.from("categories").insert(values);
  if (result.error) throw result.error;

  await supabase.from("audit_log").insert({
    action: id ? "updated" : "created",
    actor_id: user.id,
    entity: "category",
    entity_id: id ?? slug,
    diff: values,
  });
  revalidatePath("/admin/catalog");
  revalidatePath("/");
  revalidatePath("/category");
}

export async function saveProductAction(formData: FormData) {
  const user = await requireStaff();
  const supabase = await createClient();
  const id = z.string().uuid().optional().parse(formData.get("id") || undefined);
  const name = z.string().trim().min(2).max(160).parse(formData.get("name"));
  const slugInput = z.string().trim().max(160).parse(formData.get("slug") || "");
  const slug = slugify(slugInput || name);
  if (!slug) throw new Error("Le nom du produit ne permet pas de créer une URL.");
  const categoryId = z.string().uuid().nullish().parse(formData.get("category_id") || null);
  const unitType = z.enum(["piece", "weight"]).parse(formData.get("unit_type"));
  const vatRate = z.coerce.number().min(0).max(100).parse(formData.get("vat_rate"));
  const sortOrder = z.coerce.number().int().min(0).max(100000).parse(formData.get("sort_order") || 0);

  const values = {
    name,
    slug,
    category_id: categoryId,
    description: optionalText(formData.get("description")),
    sku: optionalText(formData.get("sku")),
    barcode: optionalText(formData.get("barcode")),
    unit_type: unitType,
    unit_label: optionalText(formData.get("unit_label")),
    price_cents: parsePrice(formData.get("price_eur")),
    vat_rate: vatRate,
    is_active: formData.get("is_active") === "on",
    is_featured: formData.get("is_featured") === "on",
    is_halal_certified: formData.get("is_halal_certified") === "on",
    origin_country: optionalText(formData.get("origin_country")),
    sort_order: sortOrder,
  };

  const result = id
    ? await supabase.from("products").update(values).eq("id", id)
    : await supabase.from("products").insert(values);
  if (result.error) throw result.error;

  await supabase.from("audit_log").insert({
    action: id ? "updated" : "created",
    actor_id: user.id,
    entity: "product",
    entity_id: id ?? slug,
    diff: values,
  });
  revalidatePath("/admin/catalog");
  revalidatePath("/");
  revalidatePath("/category");
  revalidatePath("/products");
}

export async function toggleProductStockAction(formData: FormData) {
  const user = await requireStaff();
  const supabase = await createClient();
  const productId = z.string().uuid().parse(formData.get("product_id"));
  const storeId = z.string().uuid().parse(formData.get("store_id"));
  const inStock = z.enum(["true", "false"]).parse(formData.get("in_stock")) === "true";

  const { error } = await supabase.from("store_stock").upsert(
    { product_id: productId, store_id: storeId, in_stock: inStock },
    { onConflict: "store_id,product_id" }
  );
  if (error) throw error;

  await supabase.from("audit_log").insert({
    action: "updated",
    actor_id: user.id,
    entity: "store_stock",
    entity_id: productId,
    diff: { store_id: storeId, in_stock: inStock },
  });
  revalidatePath("/admin/catalog");
}


export async function archiveCatalogItemAction(formData: FormData) {
  const user = await requireStaff();
  const supabase = await createClient();
  const kind = z.enum(["product", "category"]).parse(formData.get("kind"));
  const id = z.string().uuid().parse(formData.get("id"));
  const table = kind === "product" ? "products" : "categories";
  const { error } = await supabase.from(table).update({ is_active: false }).eq("id", id);
  if (error) throw error;

  await supabase.from("audit_log").insert({
    action: "archived",
    actor_id: user.id,
    entity: kind,
    entity_id: id,
    diff: { is_active: false },
  });
  revalidatePath("/admin/catalog");
  revalidatePath("/");
  revalidatePath("/category");
  revalidatePath("/products");
}

type ProductImageUploadState = {
  status: "idle" | "success" | "error";
  message: string;
  imageUrl?: string;
};

export async function uploadProductImageAction(
  _previousState: ProductImageUploadState,
  formData: FormData
): Promise<ProductImageUploadState> {
  let supabase: Awaited<ReturnType<typeof createClient>> | null = null;
  let uploadedPath: string | null = null;

  try {
    const user = await requireStaff();
    supabase = await createClient();
    const productId = z.string().uuid().parse(formData.get("product_id"));
    const file = formData.get("image");

    if (!(file instanceof File) || file.size === 0) {
      return { status: "error", message: "Choisissez une image avant de continuer." };
    }

    if (file.type !== "image/webp") {
      return {
        status: "error",
        message: "La photo doit être optimisée en WebP avant l’envoi. Sélectionnez à nouveau le fichier.",
      };
    }
    if (file.size > 500 * 1024) {
      return { status: "error", message: "La photo optimisée ne doit pas dépasser 500 Ko." };
    }

    const signature = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const isWebp =
      signature.length === 12 &&
      String.fromCharCode(...signature.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...signature.slice(8, 12)) === "WEBP";
    if (!isWebp) {
      return { status: "error", message: "Le fichier envoyé n’est pas une image WebP valide." };
    }

    console.info("[Nova Market] Saving optimized product image", {
      contentType: file.type,
      bytes: file.size,
    });
    uploadedPath = `${productId}/${crypto.randomUUID()}.webp`;
    const { error: uploadError } = await supabase.storage.from("product-images").upload(uploadedPath, file, {
      contentType: "image/webp",
      cacheControl: "31536000",
      upsert: false,
    });
    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from("product-images").getPublicUrl(uploadedPath);
    const imageUrl = data.publicUrl;
    const { error: updateError } = await supabase
      .from("products")
      .update({ image_url: imageUrl })
      .eq("id", productId);
    if (updateError) throw updateError;

    await supabase.from("audit_log").insert({
      action: "image_uploaded",
      actor_id: user.id,
      entity: "product",
      entity_id: productId,
      diff: { image_url: imageUrl },
    });

    revalidatePath("/admin/catalog");
    revalidatePath("/");
    revalidatePath("/products");
    console.info("[Nova Market] Product image saved successfully");
    return { status: "success", message: "Photo enregistrée avec succès.", imageUrl };
  } catch (error) {
    console.error("[Nova Market] Product image server action failed", error);
    if (supabase && uploadedPath) {
      await supabase.storage.from("product-images").remove([uploadedPath]);
    }
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Impossible d'enregistrer cette photo.",
    };
  }
}
