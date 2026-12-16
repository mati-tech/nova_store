"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser, isStaffRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

const adminSchema = z.object({
  fullName: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères.").max(100),
  email: z.string().trim().email("Adresse e-mail invalide.").max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(12, "Le mot de passe doit contenir au moins 12 caractères.").max(128),
});

export async function createStaffAction(formData: FormData) {
  const actor = await getCurrentUser();
  if (!actor || !isStaffRole(actor.role)) {
    redirect("/login");
  }

  const parsed = adminSchema.safeParse({
    fullName: formData.get("full_name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    redirect("/admin/team?error=invalid");
  }

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: { full_name: parsed.data.fullName },
  });

  if (error || !data.user) {
    redirect("/admin/team?error=create");
  }

  const { error: profileError } = await admin.from("profiles").insert({
    id: data.user.id,
    full_name: parsed.data.fullName,
    role: "staff",
  });

  if (profileError) {
    // Roll back the Auth account if its staff profile could not be created.
    await admin.auth.admin.deleteUser(data.user.id);
    redirect("/admin/team?error=profile");
  }

  revalidatePath("/admin/team");
  revalidatePath("/admin");
  redirect("/admin/team?created=1");
}
