import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getCurrentUser, isStaffRole, isSetupComplete } from "@/lib/auth";
import { logoutAction } from "@/app/(auth)/login/actions";
import { Button } from "@/components/ui/button";
import { AdminNavigation } from "@/components/admin/AdminNavigation";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isSetupComplete())) redirect("/setup");
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isStaffRole(user.role)) redirect("/");

  return (
    <div className="flex min-h-screen min-w-0 flex-col">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="flex h-14 min-w-0 items-center justify-between gap-2 px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <AdminNavigation isOwner={user.role === "owner"} variant="mobile" />
            <Link
              href="/admin"
              className="flex min-w-0 items-center gap-2 font-bold"
              aria-label="Nova Market administration"
            >
              <Image
                src="/logo-nova-market.jpg"
                alt="Nova Market"
                width={84}
                height={56}
                className="h-9 w-auto shrink-0 rounded-lg object-contain sm:h-10"
              />
              <span className="truncate text-sm">Administration</span>
            </Link>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="hidden max-w-56 truncate text-sm text-muted-foreground md:inline">
              {user.fullName ?? user.email} · {user.role}
            </span>
            <form action={logoutAction}>
              <Button variant="outline" size="sm" className="px-2.5 sm:px-3">
                Déconnexion
              </Button>
            </form>
          </div>
        </div>
      </header>
      <div className="flex min-w-0 flex-1">
        <AdminNavigation isOwner={user.role === "owner"} variant="desktop" />
        <main className="admin-content min-w-0 flex-1 p-3 sm:p-5 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
