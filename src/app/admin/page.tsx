import Link from "next/link";
import { ShoppingBag, Package, Settings, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Tableau de bord" };

export default async function AdminDashboardPage() {
  const user = await getCurrentUser();
  const supabase = await createClient();

  // Simple counts to prove the data wiring works end to end.
  const [{ count: productCount }, { count: orderCount }, { count: newOrders }] =
    await Promise.all([
      supabase.from("products").select("id", { count: "exact", head: true }),
      supabase.from("orders").select("id", { count: "exact", head: true }),
      supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "new"),
    ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Bonjour {user?.fullName ?? ""} 👋</h1>
        <p className="text-muted-foreground">Voici un aperçu de votre boutique.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Nouvelles commandes" value={newOrders ?? 0} href="/admin/orders" />
        <StatCard label="Commandes totales" value={orderCount ?? 0} href="/admin/orders" />
        <StatCard label="Produits" value={productCount ?? 0} href="/admin/catalog" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <QuickLink href="/admin/orders" icon={<ShoppingBag className="h-5 w-5" />} title="Commandes" desc="Voir et traiter les commandes" />
        <QuickLink href="/admin/catalog" icon={<Package className="h-5 w-5" />} title="Catalogue" desc="Produits, catégories, stock" />
        <QuickLink href="/admin/team" icon={<Users className="h-5 w-5" />} title="Administrateurs" desc="Ajouter et gérer les accès" />
        {user?.role === "owner" ? (
          <QuickLink href="/admin/settings" icon={<Settings className="h-5 w-5" />} title="Paramètres" desc="Boutique, horaires, livraison" />
        ) : null}
      </div>
    </div>
  );
}

function StatCard({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link href={href}>
      <Card className="transition-colors hover:border-primary">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-bold">{value}</p>
        </CardContent>
      </Card>
    </Link>
  );
}

function QuickLink({
  href,
  icon,
  title,
  desc,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <Link href={href}>
      <Card className="h-full transition-colors hover:border-primary">
        <CardContent className="flex items-start gap-3 p-5">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            {icon}
          </span>
          <div>
            <p className="font-semibold">{title}</p>
            <p className="text-sm text-muted-foreground">{desc}</p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
