"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser, isStaffRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const statusSchema = z.enum([
  "new",
  "accepted",
  "preparing",
  "ready",
  "completed",
  "cancelled",
  "rejected",
]);

export async function changeOrderStatusAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user || !isStaffRole(user.role)) {
    throw new Error("Accès réservé à l'équipe Nova Market.");
  }

  const orderId = z.string().uuid().parse(formData.get("order_id"));
  const status = statusSchema.parse(formData.get("to_status"));
  const supabase = await createClient();
  const { error } = await supabase.rpc("change_order_status", {
    p_order_id: orderId,
    p_to_status: status,
  });

  if (error) {
    console.error("change_order_status failed", error.message);
    redirect("/admin/orders?error=update");
  }

  await supabase.from("audit_log").insert({
    action: "status_changed",
    actor_id: user.id,
    entity: "order",
    entity_id: orderId,
    diff: { to_status: status },
  });

  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  redirect("/admin/orders?updated=1");
}
