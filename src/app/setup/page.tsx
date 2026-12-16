import { redirect } from "next/navigation";

// Public self-service registration is disabled. Admin accounts are created
// manually by the shop owner in Supabase; everyone signs in through /login.
export default function SetupPage() {
  redirect("/login");
}
