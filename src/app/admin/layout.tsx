import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/**
 * The admin is temporarily unavailable while the public storefront is previewed.
 * Re-enable the authenticated admin shell after its server environment is configured.
 */
export default function AdminLayout() {
  redirect("/");
}
