import { redirect } from "next/navigation";
import Link from "next/link";
import { Leaf, LayoutDashboard, ShoppingBag, Package, Settings } from "lucide-react";
import { getCurrentUser, isStaffRole, isSetupComplete } from "@/lib/auth";
import { logoutAction } from "@/app/(auth)/login/actions";
import { Button } from "@/components/ui/button";

/**
 * Admin shell + security boundary.
 * Every /admin/* request passes through here; a non-staff user is redirected.
 * This is a real server-side guard (not just hidden UI).
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isSetupComplete())) {
    redirect("/setup");
  }

  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (!isStaffRole(user.role)) {
    // Signed in but not staff → not allowed in admin.
    redirect("/");
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b bg-background">
        <div className="flex h-14 items-center justify-between gap-4 px-4">
          <Link href="/admin" className="flex items-center gap-2 font-bold">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Leaf className="h-4 w-4" />
            </span>
            <span>Nova Admin</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {user.fullName ?? user.email} · {user.role}
            </span>
            <form action={logoutAction}>
              <Button variant="outline" size="sm" type="submit">
                Déconnexion
              </Button>
            </form>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        <aside className="hidden w-56 shrink-0 border-r p-4 sm:block">
          <nav className="flex flex-col gap-1">
            <AdminNavLink href="/admin" icon={<LayoutDashboard className="h-4 w-4" />}>
              Tableau de bord
            </AdminNavLink>
            <AdminNavLink href="/admin/orders" icon={<ShoppingBag className="h-4 w-4" />}>
              Commandes
            </AdminNavLink>
            <AdminNavLink href="/admin/catalog" icon={<Package className="h-4 w-4" />}>
              Catalogue
            </AdminNavLink>
            {user.role === "owner" ? (
              <AdminNavLink href="/admin/settings" icon={<Settings className="h-4 w-4" />}>
                Paramètres
              </AdminNavLink>
            ) : null}
          </nav>
        </aside>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}

function AdminNavLink({
  href,
  icon,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
    >
      {icon}
      {children}
    </Link>
  );
}
