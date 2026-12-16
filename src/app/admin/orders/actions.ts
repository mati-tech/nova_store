"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser, isStaffRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const statusSchema = z.enum(["new", "accepted", "preparing", "ready", "completed", "cancelled", "rejected"]);

async function requireStaff() {
  const user = await getCurrentUser();
  if (!user || !isStaffRole(user.role)) throw new Error("Accès réservé à l'équipe Nova Market.");
  return user;
}

export async function changeOrderStatusAction(formData: FormData): Promise<void> {
  const user = await requireStaff();
  const orderId = z.string().uuid().parse(formData.get("order_id"));
  const status = statusSchema.parse(formData.get("to_status"));
  const supabase = await createClient();
  const { error } = await supabase.rpc("change_order_status", { p_order_id: orderId, p_to_status: status });
  if (error) {
    console.error("change_order_status failed", error.message);
    redirect("/admin/orders?error=update");
  }

  const admin = createAdminClient();
  const { error: auditError } = await admin.from("audit_log").insert({
    action: "status_changed", actor_id: user.id, entity: "order", entity_id: orderId, diff: { to_status: status },
  });
  if (auditError) console.error("Order status audit failed", auditError.message);

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin");
  redirect("/admin/orders?updated=1");
}

export async function saveStaffOrderNoteAction(formData: FormData): Promise<void> {
  const user = await requireStaff();
  const orderId = z.string().uuid().parse(formData.get("order_id"));
  const note = z.string().trim().max(2000, "La note ne doit pas dépasser 2 000 caractères.")
    .parse(formData.get("staff_note")) || null;
  const admin = createAdminClient();

  const { data: current, error: readError } = await admin.from("orders").select("staff_note").eq("id", orderId).maybeSingle();
  if (readError || !current) {
    console.error("Could not load order before saving staff note", readError?.message);
    redirect(`/admin/orders/${orderId}?error=note`);
  }
  if (current.staff_note === note) redirect(`/admin/orders/${orderId}?note=unchanged`);

  const { error: updateError } = await admin.from("orders").update({ staff_note: note }).eq("id", orderId);
  if (updateError) {
    console.error("Could not save staff order note", updateError.message);
    redirect(`/admin/orders/${orderId}?error=note`);
  }

  const { error: auditError } = await admin.from("audit_log").insert({
    action: "staff_note_updated",
    actor_id: user.id,
    entity: "order",
    entity_id: orderId,
    diff: { previous_note: current.staff_note, staff_note: note },
  });
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
  if (auditError) {
    console.error("Staff order note audit failed", auditError.message);
    redirect(`/admin/orders/${orderId}?error=note_audit`);
  }
  redirect(`/admin/orders/${orderId}?note=saved`);
}
