import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/pricing";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { changeOrderStatusAction } from "./actions";
import { getNextOrderStatuses, ORDER_STATUSES, ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/orders/status";

export const metadata = { title: "Commandes" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ status?: string; q?: string; page?: string; updated?: string; error?: string }>;
const PAGE_SIZE = 20;

function normalizeSearch(value?: string) {
  return (value ?? "").normalize("NFKC").replace(/[^\\p{L}\\p{N}\\s]/gu, " ").replace(/\\s+/g, " ").trim().slice(0, 60);
}
function formatDate(value: string | null, timeZone: string | null) {
  if (!value) return "À confirmer";
  try {
    return new Intl.DateTimeFormat("fr-FR", { timeZone: timeZone || "Europe/Paris", dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
  } catch {
    return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
  }
}
function statusClass(status: OrderStatus) {
  switch (status) {
    case "new": return "bg-blue-100 text-blue-800";
    case "accepted":
    case "preparing": return "bg-amber-100 text-amber-900";
    case "ready": return "bg-emerald-100 text-emerald-800";
    case "completed": return "bg-secondary text-secondary-foreground";
    case "cancelled":
    case "rejected": return "bg-destructive/10 text-destructive";
  }
}
function ordersUrl(status: string, q: string, page: number) {
  const params = new URLSearchParams();
  if (status !== "all") params.set("status", status);
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  return params.size ? `/admin/orders?${params.toString()}` : "/admin/orders";
}
function searchFilter(search: string) {
  const clauses = [`customer_name.ilike.%${search}%`, `customer_phone.ilike.%${search}%`];
  if (/^\\d+$/.test(search)) clauses.push(`order_number.eq.${Number(search)}`);
  return clauses.join(",");
}

export default async function OrdersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const selectedStatus = ORDER_STATUSES.includes(params.status as OrderStatus) ? (params.status as OrderStatus) : "all";
  const search = normalizeSearch(params.q);
  const requestedPage = Math.max(1, Math.min(10000, Number.parseInt(params.page ?? "1", 10) || 1));
  const supabase = await createClient();

  let countQuery = supabase.from("orders").select("id", { count: "exact", head: true });
  if (selectedStatus !== "all") countQuery = countQuery.eq("status", selectedStatus);
  if (search) countQuery = countQuery.or(searchFilter(search));
  const { count, error: countError } = await countQuery;

  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);

  let dataQuery = supabase.from("orders").select(
    "id, order_number, created_at, customer_name, customer_phone, fulfillment, status, payment_method, payment_status, slot_start, total_cents, customer_note, store_id, order_items(id)",
  ).order("created_at", { ascending: false });
  if (selectedStatus !== "all") dataQuery = dataQuery.eq("status", selectedStatus);
  if (search) dataQuery = dataQuery.or(searchFilter(search));
  const { data: orders, error: dataError } = await dataQuery.range((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE - 1);
  const error = countError ?? dataError;

  const storeIds = [...new Set((orders ?? []).map((order) => order.store_id).filter((id): id is string => Boolean(id)))];
  const { data: stores } = storeIds.length
    ? await supabase.from("stores").select("id, name, timezone").in("id", storeIds)
    : { data: [] };
  const storeById = new Map((stores ?? []).map((store) => [store.id, store]));

  const filters: { value: "all" | OrderStatus; label: string }[] = [
    { value: "all", label: "Toutes" },
    ...ORDER_STATUSES.map((status) => ({ value: status, label: ORDER_STATUS_LABELS[status] })),
  ];
  const firstResult = totalCount ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
  const lastResult = Math.min(currentPage * PAGE_SIZE, totalCount);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-bold">Commandes</h1><p className="mt-1 text-sm text-muted-foreground">Recherchez les commandes et suivez leur préparation.</p></div>
        <span className="text-sm text-muted-foreground">{firstResult}–{lastResult} sur {totalCount}</span>
      </div>
      {params.updated === "1" ? <p role="status" className="rounded-md border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">Le statut de la commande a été mis à jour.</p> : null}
      {params.error === "update" ? <p role="alert" className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">Impossible de modifier cette commande. Vérifiez la transition autorisée et réessayez.</p> : null}
      {error ? <Card><CardContent className="p-5 text-sm text-destructive">Impossible de charger les commandes.</CardContent></Card> : null}

      <form action="/admin/orders" method="get" className="flex flex-col gap-2 rounded-xl border bg-card p-3 sm:flex-row">
        {selectedStatus !== "all" ? <input type="hidden" name="status" value={selectedStatus} /> : null}
        <label htmlFor="order-search" className="sr-only">Rechercher une commande</label>
        <input id="order-search" name="q" type="search" maxLength={60} defaultValue={search} placeholder="N° de commande, nom ou téléphone…" className="h-11 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm" />
        <div className="flex gap-2"><Button type="submit">Rechercher</Button>{search ? <Link href={ordersUrl(selectedStatus, "", 1)} className="inline-flex h-10 items-center rounded-md border px-4 text-sm">Effacer</Link> : null}</div>
      </form>

      <nav aria-label="Filtrer les commandes" className="flex flex-wrap gap-2">
        {filters.map((filter) => <Link key={filter.value} href={ordersUrl(filter.value, search, 1)} aria-current={selectedStatus === filter.value ? "page" : undefined} className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${selectedStatus === filter.value ? "border-primary bg-primary text-primary-foreground" : "hover:bg-secondary"}`}>{filter.label}</Link>)}
      </nav>

      {!error && !orders?.length ? (
        <Card><CardHeader><CardTitle className="text-base">Aucune commande</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">{search ? `Aucun résultat pour « ${search} ».` : selectedStatus === "all" ? "Les nouvelles commandes apparaîtront ici." : `Aucune commande avec le statut « ${ORDER_STATUS_LABELS[selectedStatus]} ».`}</CardContent></Card>
      ) : null}

      <div className="space-y-4">
        {(orders ?? []).map((order) => {
          const store = order.store_id ? storeById.get(order.store_id) : null;
          const nextStatuses = getNextOrderStatuses(order.status);
          return (
            <Card key={order.id}>
              <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0">
                <div><CardTitle className="text-lg">Commande #{order.order_number}</CardTitle><p className="mt-1 text-xs text-muted-foreground">Reçue le {formatDate(order.created_at, store?.timezone ?? null)}{store?.name ? ` · ${store.name}` : ""}</p></div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(order.status)}`}>{ORDER_STATUS_LABELS[order.status]}</span>
              </CardHeader>
              <CardContent className="grid gap-6 lg:grid-cols-[1fr_280px]">
                <div className="space-y-4">
                  <section><h2 className="text-sm font-semibold">Client</h2><p className="mt-1 font-medium">{order.customer_name}</p><p className="text-sm"><a className="text-primary underline" href={`tel:${order.customer_phone}`}>{order.customer_phone}</a></p></section>
                  <section className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                    <div><h2 className="font-semibold">Retrait</h2><p className="mt-1">{order.fulfillment === "pickup" ? "Click & Collect" : "Livraison"}</p><p className="text-muted-foreground">{formatDate(order.slot_start, store?.timezone ?? null)}</p></div>
                    <div><h2 className="font-semibold">Commande</h2><p className="mt-1">{order.order_items.length} article(s)</p>{order.customer_note ? <p className="text-xs text-muted-foreground">Message client inclus</p> : null}</div>
                  </section>
                  <Link href={`/admin/orders/${order.id}`} className="inline-flex text-sm font-semibold text-primary underline-offset-4 hover:underline">Voir le détail de la commande →</Link>
                </div>
                <aside className="h-fit space-y-4 rounded-lg bg-secondary/60 p-4">
                  <div><p className="text-sm text-muted-foreground">Total</p><p className="text-2xl font-bold">{formatPrice(order.total_cents)}</p><p className="text-xs text-muted-foreground">{order.payment_method === "pay_at_store" ? "Paiement en magasin" : order.payment_method}{" · "}{order.payment_status === "paid" ? "Payée" : "Non payée"}</p></div>
                  {nextStatuses.length ? <form action={changeOrderStatusAction} className="space-y-2"><input type="hidden" name="order_id" value={order.id} /><label className="grid gap-1 text-sm font-medium">Nouveau statut<select name="to_status" required defaultValue={nextStatuses[0]} className="h-10 rounded-md border bg-background px-2">{nextStatuses.map((status) => <option key={status} value={status}>{ORDER_STATUS_LABELS[status]}</option>)}</select></label><Button type="submit" className="w-full">Mettre à jour</Button></form> : <p className="text-sm text-muted-foreground">Cette commande est terminée. Aucun changement de statut disponible.</p>}
                </aside>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {totalPages > 1 ? <nav aria-label="Pagination des commandes" className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p className="text-sm text-muted-foreground">Page {currentPage} sur {totalPages}</p>
        <div className="flex gap-2">
          {currentPage > 1 ? <Link href={ordersUrl(selectedStatus, search, currentPage - 1)} className="inline-flex h-9 items-center rounded-md border px-3 text-sm">Précédent</Link> : <span className="inline-flex h-9 items-center rounded-md border px-3 text-sm text-muted-foreground" aria-disabled="true">Précédent</span>}
          {currentPage < totalPages ? <Link href={ordersUrl(selectedStatus, search, currentPage + 1)} className="inline-flex h-9 items-center rounded-md border px-3 text-sm">Suivant</Link> : <span className="inline-flex h-9 items-center rounded-md border px-3 text-sm text-muted-foreground" aria-disabled="true">Suivant</span>}
        </div>
      </nav> : null}
    </div>
  );
}
