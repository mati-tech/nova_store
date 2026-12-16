import Link from "next/link";
import { ArrowRight, Clock3, Package, Settings, ShoppingBag, Users, Warehouse } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { formatPrice } from "@/lib/pricing";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/orders/status";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Tableau de bord" };
export const dynamic = "force-dynamic";

function formatOrderDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

const statusStyles: Record<OrderStatus, string> = {
  new: "bg-blue-100 text-blue-800",
  accepted: "bg-amber-100 text-amber-900",
  preparing: "bg-amber-100 text-amber-900",
  ready: "bg-emerald-100 text-emerald-800",
  completed: "bg-secondary text-secondary-foreground",
  cancelled: "bg-destructive/10 text-destructive",
  rejected: "bg-destructive/10 text-destructive",
};

export default async function AdminDashboardPage() {
  const user = await getCurrentUser();
  const supabase = await createClient();

  const [
    { count: productCount },
    { count: orderCount },
    { count: newOrders },
    { count: activeOrders },
    { count: readyOrders },
    { data: recentOrders, error: recentOrdersError },
  ] = await Promise.all([
    supabase.from("products").select("id", { count: "exact", head: true }),
    supabase.from("orders").select("id", { count: "exact", head: true }),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "new"),
    supabase.from("orders").select("id", { count: "exact", head: true }).in("status", ["accepted", "preparing"]),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "ready"),
    supabase
      .from("orders")
      .select("id, order_number, created_at, customer_name, status, total_cents")
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  const stats = [
    { label: "Nouvelles commandes", value: newOrders ?? 0, href: "/admin/orders?status=new", icon: <ShoppingBag className="h-5 w-5" />, tone: "text-blue-700 bg-blue-50" },
    { label: "En préparation", value: activeOrders ?? 0, href: "/admin/orders?status=preparing", icon: <Clock3 className="h-5 w-5" />, tone: "text-amber-800 bg-amber-50" },
    { label: "Prêtes au retrait", value: readyOrders ?? 0, href: "/admin/orders?status=ready", icon: <Package className="h-5 w-5" />, tone: "text-emerald-800 bg-emerald-50" },
    { label: "Commandes totales", value: orderCount ?? 0, href: "/admin/orders", icon: <ShoppingBag className="h-5 w-5" />, tone: "text-primary bg-primary/10" },
  ];

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Espace équipe</p>
          <h1 className="mt-1 text-2xl font-bold">Bonjour {user?.fullName ?? ""} 👋</h1>
          <p className="mt-1 text-muted-foreground">Voici ce qui se passe dans votre boutique aujourd’hui.</p>
        </div>
        <Link href="/admin/orders" className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors hover:bg-secondary">
          Voir les commandes <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <section aria-label="Activité des commandes" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href}>
            <Card className="h-full transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-sm">
              <CardContent className="flex items-center justify-between gap-3 p-5">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="mt-2 text-3xl font-bold tabular-nums">{stat.value}</p>
                </div>
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.tone}`}>{stat.icon}</span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_300px]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>Commandes récentes</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">Les six dernières commandes reçues.</p>
            </div>
            <Link href="/admin/orders" className="text-sm font-semibold text-primary hover:underline">Tout voir</Link>
          </CardHeader>
          <CardContent>
            {recentOrdersError ? (
              <p role="alert" className="text-sm text-destructive">Impossible de charger les commandes récentes.</p>
            ) : recentOrders?.length ? (
              <div className="divide-y">
                {recentOrders.map((order) => (
                  <Link key={order.id} href="/admin/orders" className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 hover:bg-secondary/40">
                    <div className="min-w-0">
                      <p className="font-semibold">#{order.order_number} · {order.customer_name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{formatOrderDate(order.created_at)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[order.status]}`}>{ORDER_STATUS_LABELS[order.status]}</span>
                      <span className="whitespace-nowrap text-sm font-semibold">{formatPrice(order.total_cents)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed p-8 text-center">
                <ShoppingBag className="mx-auto h-8 w-8 text-muted-foreground" />
                <p className="mt-3 font-semibold">Aucune commande pour le moment</p>
                <p className="mt-1 text-sm text-muted-foreground">Les nouvelles commandes apparaîtront ici.</p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Accès rapide</CardTitle></CardHeader>
            <CardContent className="grid gap-2">
              <QuickLink href="/admin/orders" icon={<ShoppingBag className="h-4 w-4" />} title="Commandes" desc="Consulter et traiter" />
              <QuickLink href="/admin/catalog" icon={<Package className="h-4 w-4" />} title="Catalogue" desc={`${productCount ?? 0} produits`} />
              <QuickLink href="/admin/inventory" icon={<Warehouse className="h-4 w-4" />} title="Stock" desc="Disponibilité par produit" />
              <QuickLink href="/admin/team" icon={<Users className="h-4 w-4" />} title="Équipe" desc="Gérer les accès" />
              {user?.role === "owner" ? <QuickLink href="/admin/settings" icon={<Settings className="h-4 w-4" />} title="Paramètres" desc="Configuration boutique" /> : null}
            </CardContent>
          </Card>
          <div className="rounded-xl border bg-secondary/40 p-4">
            <p className="text-sm font-semibold">Conseil opérationnel</p>
            <p className="mt-1 text-sm text-muted-foreground">Traitez les nouvelles commandes dès leur réception et passez-les à « En préparation » uniquement lorsque l’équipe commence à préparer les articles.</p>
          </div>
        </div>
      </section>
    </div>
  );
}

function QuickLink({ href, icon, title, desc }: { href: string; icon: React.ReactNode; title: string; desc: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-lg border p-3 transition-colors hover:border-primary hover:bg-secondary/50">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">{icon}</span>
      <span className="min-w-0"><span className="block text-sm font-semibold">{title}</span><span className="block text-xs text-muted-foreground">{desc}</span></span>
      <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}
