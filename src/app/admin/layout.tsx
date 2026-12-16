import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { LayoutDashboard, ShoppingBag, Package, Settings, Users, Warehouse } from "lucide-react";
import { getCurrentUser, isStaffRole, isSetupComplete } from "@/lib/auth";
import { logoutAction } from "@/app/(auth)/login/actions";
import { Button } from "@/components/ui/button";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isSetupComplete())) redirect("/setup");
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isStaffRole(user.role)) redirect("/");
  return <div className="flex min-h-screen flex-col">
    <header className="sticky top-0 z-10 border-b bg-background"><div className="flex h-14 items-center justify-between gap-4 px-4">
      <Link href="/admin" className="flex items-center gap-2 font-bold" aria-label="Nova Market administration"><Image src="/logo-nova-market.jpg" alt="Nova Market" width={84} height={56} className="h-10 w-auto object-contain" /><span className="text-sm">Administration</span></Link>
      <div className="flex items-center gap-3"><span className="hidden text-sm text-muted-foreground sm:inline">{user.fullName ?? user.email} · {user.role}</span><form action={logoutAction}><Button variant="outline" size="sm">Déconnexion</Button></form></div>
    </div></header>
    <div className="flex flex-1"><aside className="hidden w-56 shrink-0 border-r p-4 sm:block"><nav className="flex flex-col gap-1">
      <Nav href="/admin" icon={<LayoutDashboard className="h-4 w-4" />}>Tableau de bord</Nav>
      <Nav href="/admin/orders" icon={<ShoppingBag className="h-4 w-4" />}>Commandes</Nav>
      <Nav href="/admin/catalog" icon={<Package className="h-4 w-4" />}>Catalogue</Nav>
      <Nav href="/admin/inventory" icon={<Warehouse className="h-4 w-4" />}>Stock</Nav>
      <Nav href="/admin/team" icon={<Users className="h-4 w-4" />}>Administrateurs</Nav>
      {user.role === "owner" ? <Nav href="/admin/settings" icon={<Settings className="h-4 w-4" />}>Paramètres</Nav> : null}
    </nav></aside><main className="flex-1 p-4 sm:p-6">{children}</main></div>
  </div>;
}
function Nav({href, icon, children}:{href:string;icon:React.ReactNode;children:React.ReactNode}) {
  return <Link href={href} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">{icon}{children}</Link>;
}