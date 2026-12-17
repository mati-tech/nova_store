"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { getCurrentUser, isStaffRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { parseFrenchDeliveryPostcodes } from "@/lib/delivery/postcodes";

const integerField = z.coerce.number().int().nonnegative();

async function requireOwner() {
  const user = await getCurrentUser();
  if (!user || !isStaffRole(user.role) || user.role !== "owner") {
    throw new Error("Accès réservé au propriétaire.");
  }
  return user;
}

async function saveSetting(key: string, value: Record<string, Json>, isPublic: boolean) {
  const owner = await requireOwner();
  const supabase = await createClient();
  const { error } = await supabase.from("settings").upsert({
    key,
    value,
    is_public: isPublic,
    updated_by: owner.id,
  });
  if (error) throw error;
  await supabase.from("audit_log").insert({
    action: "updated",
    actor_id: owner.id,
    entity: "settings",
    entity_id: key,
    diff: { value },
  });
  revalidateTag("settings");
}

export async function saveShopAction(formData: FormData) {
  await saveSetting("shop", {
    name: z.string().trim().min(1).parse(formData.get("name")),
    tagline: z.string().trim().parse(formData.get("tagline") ?? ""),
    email: z.string().email().nullish().parse(formData.get("email") || null) ?? null,
    phone: z.string().trim().nullish().parse(formData.get("phone") || null) ?? null,
  }, true);
}

export async function saveAppearanceAction(formData: FormData) {
  await saveSetting("appearance", {
    primary_hsl: z.string().trim().min(1).parse(formData.get("primary_hsl")),
    accent_hsl: z.string().trim().min(1).parse(formData.get("accent_hsl")),
    logo_url: z.string().trim().parse(formData.get("logo_url") ?? "/logo-nova-market.jpg"),
  }, true);
}

export async function saveOrderingAction(formData: FormData) {
  await saveSetting("ordering", {
    pickup_enabled: formData.get("pickup_enabled") === "on",
    delivery_enabled: formData.get("delivery_enabled") === "on",
    slot_length_minutes: integerField.parse(formData.get("slot_length_minutes")),
    lead_time_minutes: integerField.parse(formData.get("lead_time_minutes")),
    max_orders_per_slot: z.coerce.number().int().min(1).max(500).parse(formData.get("max_orders_per_slot")),
    delivery_slot_length_minutes: z.coerce.number().int().min(1).max(240).parse(formData.get("delivery_slot_length_minutes")),
    delivery_lead_time_minutes: z.coerce.number().int().min(0).max(10080).parse(formData.get("delivery_lead_time_minutes")),
    delivery_max_orders_per_slot: z.coerce.number().int().min(1).max(500).parse(formData.get("delivery_max_orders_per_slot")),
    delivery_fee_cents: Math.round(z.coerce.number().finite().min(0).max(1000).parse(formData.get("delivery_fee_euros") || "0") * 100),
    min_delivery_order_cents: Math.round(z.coerce.number().finite().min(0).max(100000).parse(formData.get("min_delivery_order_euros") || "0") * 100),
  }, true);
}

export async function savePaymentsAction(formData: FormData) {
  await saveSetting("payments", {
    pay_at_store: formData.get("pay_at_store") === "on",
    online: formData.get("online") === "on",
  }, true);
}

export async function saveAnnouncementAction(formData: FormData) {
  await saveSetting("announcement", {
    enabled: formData.get("enabled") === "on",
    text: z.string().trim().parse(formData.get("text") ?? ""),
  }, true);
}

export async function saveNotificationsAction(formData: FormData) {
  await saveSetting("notifications", {
    order_email: z.string().email().nullish().parse(formData.get("order_email") || null) ?? null,
    new_order_sound: formData.get("new_order_sound") === "on",
  }, true);
}

export async function saveLegalAction(formData: FormData) {
  await saveSetting("legal", {
    mentions_legales: z.string().parse(formData.get("mentions_legales") ?? ""),
    cgv: z.string().parse(formData.get("cgv") ?? ""),
    privacy: z.string().parse(formData.get("privacy") ?? ""),
  }, true);
}

export async function saveStoreAction(formData: FormData) {
  const owner = await requireOwner();
  const supabase = await createClient();
  const storeId = z.string().uuid().parse(formData.get("store_id"));
  const { error } = await supabase.from("stores").update({
    name: z.string().trim().min(1).parse(formData.get("name")),
    address: z.string().trim().nullish().parse(formData.get("address") || null),
    postcode: z.string().trim().nullish().parse(formData.get("postcode") || null),
    city: z.string().trim().nullish().parse(formData.get("city") || null),
    phone: z.string().trim().nullish().parse(formData.get("phone") || null),
    timezone: z.string().trim().min(1).parse(formData.get("timezone")),
    offers_pickup: formData.get("offers_pickup") === "on",
    offers_delivery: formData.get("offers_delivery") === "on",
  }).eq("id", storeId);
  if (error) throw error;
  await supabase.from("audit_log").insert({
    action: "updated",
    actor_id: owner.id,
    entity: "store",
    entity_id: storeId,
  });
  revalidateTag("settings");
}

export async function saveHoursAction(formData: FormData) {
  const owner = await requireOwner();
  const supabase = await createClient();
  const storeId = z.string().uuid().parse(formData.get("store_id"));

  for (let weekday = 0; weekday <= 6; weekday += 1) {
    const closed = formData.get(`closed_${weekday}`) === "on";
    const opens = formData.get(`opens_${weekday}`);
    const closes = formData.get(`closes_${weekday}`);
    const { error } = await supabase.from("store_hours").upsert({
      store_id: storeId,
      weekday,
      is_closed: closed,
      opens_at: closed ? null : z.string().min(1).parse(opens),
      closes_at: closed ? null : z.string().min(1).parse(closes),
    }, { onConflict: "store_id,weekday" });
    if (error) throw error;
  }

  await supabase.from("audit_log").insert({
    action: "updated",
    actor_id: owner.id,
    entity: "store_hours",
    entity_id: storeId,
  });
  revalidateTag("settings");
}

export async function saveDeliveryHoursAction(formData: FormData) {
  const owner = await requireOwner();
  const supabase = await createClient();
  const storeId = z.string().uuid().parse(formData.get("store_id"));
  const timeSchema = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
  for (let weekday = 0; weekday <= 6; weekday += 1) {
    const closed = formData.get(`delivery_closed_${weekday}`) === "on";
    const opens = closed ? null : timeSchema.parse(formData.get(`delivery_opens_${weekday}`));
    const closes = closed ? null : timeSchema.parse(formData.get(`delivery_closes_${weekday}`));
    if (!closed && opens! >= closes!) throw new Error("L'heure de fermeture doit être après l'ouverture.");
    const { error } = await supabase.from("delivery_hours").upsert({
      store_id: storeId,
      weekday,
      is_closed: closed,
      opens_at: opens,
      closes_at: closes,
    }, { onConflict: "store_id,weekday" });
    if (error) throw error;
  }
  await supabase.from("audit_log").insert({
    action: "updated",
    actor_id: owner.id,
    entity: "delivery_hours",
    entity_id: storeId,
  });
  revalidatePath("/admin/settings");
}

export async function addDeliveryClosureAction(formData: FormData) {
  const owner = await requireOwner();
  const supabase = await createClient();
  const storeId = z.string().uuid().parse(formData.get("store_id"));
  const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(formData.get("date"));
  const reason = z.string().trim().max(200).nullish().parse(formData.get("reason") || null) ?? null;
  const { data, error } = await supabase.from("delivery_closures").insert({
    store_id: storeId, date, reason,
  }).select("id").single();
  if (error) throw error;
  await supabase.from("audit_log").insert({
    action: "created", actor_id: owner.id, entity: "delivery_closure", entity_id: data.id,
  });
  revalidatePath("/admin/settings");
}

export async function deleteDeliveryClosureAction(formData: FormData) {
  const owner = await requireOwner();
  const supabase = await createClient();
  const closureId = z.string().uuid().parse(formData.get("closure_id"));
  const { error } = await supabase.from("delivery_closures").delete().eq("id", closureId);
  if (error) throw error;
  await supabase.from("audit_log").insert({
    action: "deleted", actor_id: owner.id, entity: "delivery_closure", entity_id: closureId,
  });
  revalidatePath("/admin/settings");
}

export async function addClosureAction(formData: FormData) {
  const owner = await requireOwner();
  const supabase = await createClient();
  const storeId = z.string().uuid().parse(formData.get("store_id"));
  const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(formData.get("date"));
  const reason = z.string().trim().nullish().parse(formData.get("reason") || null) ?? null;
  const { data, error } = await supabase.from("store_closures").insert({
    store_id: storeId,
    date,
    reason,
  }).select("id").single();
  if (error) throw error;
  await supabase.from("audit_log").insert({
    action: "created",
    actor_id: owner.id,
    entity: "store_closure",
    entity_id: data.id,
  });
  revalidateTag("settings");
}

export async function deleteClosureAction(formData: FormData) {
  const owner = await requireOwner();
  const supabase = await createClient();
  const closureId = z.string().uuid().parse(formData.get("closure_id"));
  const { error } = await supabase.from("store_closures").delete().eq("id", closureId);
  if (error) throw error;
  await supabase.from("audit_log").insert({
    action: "deleted",
    actor_id: owner.id,
    entity: "store_closure",
    entity_id: closureId,
  });
  revalidateTag("settings");
}


const deliveryZoneSchema = z.object({
  name: z.string().trim().min(1).max(80),
  postcodes: z.array(z.string().regex(/^\d{5}$/)).min(1).max(100),
  fee_cents: z.number().int().min(0).max(100000),
  min_order_cents: z.number().int().min(0).max(10000000),
  is_active: z.boolean(),
});

export async function saveDeliveryZoneAction(formData: FormData) {
  const owner = await requireOwner();
  const zoneId = formData.get("zone_id");
  const parsed = deliveryZoneSchema.parse({
    name: formData.get("name"),
    postcodes: parseFrenchDeliveryPostcodes(String(formData.get("postcodes") ?? "")),
    fee_cents: Math.round(z.coerce.number().finite().min(0).max(1000).parse(formData.get("fee_euros") || "0") * 100),
    min_order_cents: Math.round(z.coerce.number().finite().min(0).max(100000).parse(formData.get("min_euros") || "0") * 100),
    is_active: formData.get("is_active") === "on",
  });
  const supabase = createAdminClient();
  const { data: duplicates, error: duplicateError } = await supabase
    .from("delivery_zones").select("id,name,postcodes");
  if (duplicateError) throw duplicateError;
  const duplicate = (duplicates ?? []).find((zone) =>
    zone.id !== zoneId && zone.postcodes.some((postcode) => parsed.postcodes.includes(postcode)),
  );
  if (duplicate) throw new Error(`Code postal déjà utilisé dans la zone « ${duplicate.name} ».`);
  const payload = {
    name: parsed.name,
    postcodes: parsed.postcodes,
    fee_cents: parsed.fee_cents,
    min_order_cents: parsed.min_order_cents,
    is_active: parsed.is_active,
    updated_at: new Date().toISOString(),
  };
  const query = zoneId
    ? supabase.from("delivery_zones").update(payload).eq("id", z.string().uuid().parse(zoneId))
    : supabase.from("delivery_zones").insert(payload);
  const { error } = await query;
  if (error) throw error;
  await supabase.from("audit_log").insert({
    action: zoneId ? "updated" : "created",
    actor_id: owner.id,
    entity: "delivery_zone",
    entity_id: typeof zoneId === "string" ? zoneId : parsed.name,
    diff: payload,
  });
  revalidatePath("/admin/settings");
}

export async function deleteDeliveryZoneAction(formData: FormData) {
  const owner = await requireOwner();
  const zoneId = z.string().uuid().parse(formData.get("zone_id"));
  const supabase = createAdminClient();
  const { data: zone, error: readError } = await supabase.from("delivery_zones").select("name,postcodes").eq("id", zoneId).maybeSingle();
  if (readError || !zone) throw readError ?? new Error("Zone introuvable.");
  const { error } = await supabase.from("delivery_zones").delete().eq("id", zoneId);
  if (error) throw error;
  await supabase.from("audit_log").insert({
    action: "deleted", actor_id: owner.id, entity: "delivery_zone", entity_id: zoneId,
    diff: { name: zone.name, postcodes: zone.postcodes },
  });
  revalidatePath("/admin/settings");
}
