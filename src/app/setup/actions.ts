"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSetupComplete } from "@/lib/auth";
import { setupOwnerSchema } from "@/lib/validation/auth";

export type SetupState = { error?: string };

/**
 * First-run setup: create the owner account and finish.
 * SECURITY: refuses once any owner exists (checked on the server), so /setup
 * can never create a second owner after install.
 */
export async function completeSetupAction(
  _prev: SetupState,
  formData: FormData
): Promise<SetupState> {
  // Server-side lock: never run setup twice.
  if (await isSetupComplete()) {
    // Setup is a one-time flow. If another request completed it after the
    // page rendered, send the visitor to the real sign-in screen.
    redirect("/login");
  }

  const parsed = setupOwnerSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    shopName: formData.get("shopName"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
  }
  const { fullName, email, password, shopName } = parsed.data;

  const admin = createAdminClient();

  // Create the auth user with email pre-confirmed (no email step needed for owner).
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (createErr || !created.user) {
    return { error: createErr?.message ?? "Impossible de créer le compte." };
  }

  // Create/update the owner profile.
  const { error: profileErr } = await admin.from("profiles").upsert({
    id: created.user.id,
    full_name: fullName,
    role: "owner",
  });
  if (profileErr) {
    // Roll back the auth user so setup can be retried cleanly.
    await admin.auth.admin.deleteUser(created.user.id);
    return { error: "Impossible de créer le profil propriétaire." };
  }

  // Save the shop name and mark setup complete.
  await admin.from("settings").upsert({
    key: "shop",
    value: { name: shopName, tagline: "Votre épicerie à Schiltigheim", email, phone: null },
    is_public: true,
    updated_by: created.user.id,
  });
  await admin.from("settings").upsert({
    key: "setup",
    value: { completed: true, completed_at: new Date().toISOString() },
    is_public: false,
    updated_by: created.user.id,
  });

  // Sign the new owner in immediately.
  const supabase = await createClient();
  await supabase.auth.signInWithPassword({ email, password });

  redirect("/admin");
}
