import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";

export type UserRole = Database["public"]["Enums"]["user_role"];

export type AuthUser = {
  id: string;
  email: string | null;
  role: UserRole;
  fullName: string | null;
};

/**
 * Returns the current signed-in user with their profile role, or null.
 * Reads the session from cookies (server-side).
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .single();

  return {
    id: user.id,
    email: user.email ?? null,
    role: profile?.role ?? "customer",
    fullName: profile?.full_name ?? null,
  };
}

/** True when the user is staff or owner. */
export function isStaffRole(role: UserRole | undefined | null): boolean {
  return role === "staff" || role === "owner";
}

/**
 * Whether the first-run setup has been completed.
 * Uses the service-role client so it works for anonymous visitors too
 * (the `setup` setting is private). Falls back to "not completed" on error
 * so a broken read sends the owner to the wizard rather than locking them out.
 */
export async function isSetupComplete(): Promise<boolean> {
  try {
    const admin = createAdminClient();
    // Setup is complete once an owner profile exists.
    const { count, error } = await admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "owner");
    if (error) return false;
    return (count ?? 0) > 0;
  } catch {
    return false;
  }
}
