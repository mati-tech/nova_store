"use server";

import { revalidateTag } from "next/cache";
import { z } from "zod";
import { getCurrentUser, isStaffRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/database.types";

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
    max_orders_per_slot: integerField.parse(formData.get("max_orders_per_slot")),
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
