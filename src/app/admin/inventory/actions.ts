"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser, isStaffRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
export async function updateInventoryAvailabilityAction(formData:FormData):Promise<void>{
  const user=await getCurrentUser();
  if(!user||!isStaffRole(user.role))throw new Error("Accès réservé à l'équipe Nova Market.");
  const productId=z.string().uuid().parse(formData.get("product_id"));
  const storeId=z.string().uuid().parse(formData.get("store_id"));
  const inStock=z.enum(["true","false"]).parse(formData.get("in_stock"))==="true";
  const supabase=await createClient();
  const [{data:product,error:productError},{data:store,error:storeError},{data:previous,error:previousError}]=await Promise.all([
    supabase.from("products").select("id").eq("id",productId).eq("is_active",true).maybeSingle(),
    supabase.from("stores").select("id").eq("id",storeId).eq("is_active",true).maybeSingle(),
    supabase.from("store_stock").select("in_stock").eq("product_id",productId).eq("store_id",storeId).maybeSingle(),
  ]);
  if(productError||storeError||previousError||!product||!store)throw new Error("Produit ou magasin introuvable. Actualisez la page.");
  const {error}=await supabase.from("store_stock").upsert({product_id:productId,store_id:storeId,in_stock:inStock},{onConflict:"store_id,product_id"});
  if(error)throw new Error("Impossible de mettre à jour la disponibilité.");
  const admin=createAdminClient();
  const {error:auditError}=await admin.from("audit_log").insert({action:"availability_changed",actor_id:user.id,entity:"store_stock",entity_id:productId,diff:{store_id:storeId,previous_in_stock:previous?.in_stock??null,in_stock:inStock}});
  if(auditError)console.error("Inventory availability audit failed",auditError.message);
  revalidatePath("/admin/inventory");revalidatePath("/admin/catalog");revalidatePath("/");revalidatePath("/category");revalidatePath("/products");
}
