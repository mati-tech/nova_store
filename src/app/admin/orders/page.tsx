import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/pricing";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { changeOrderStatusAction } from "./actions";
import {
  getNextOrderStatuses,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from "@/lib/orders/status";

export const metadata = { title: "Commandes" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ status?: string; updated?: string; error?: string }>;

function formatDate(value: string | null, timeZone: string | null) {
  if (!value) return "À confirmer";
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      timeZone: timeZone || "Europe/Paris",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return new Intl.DateTimeFormat("fr-FR", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  }
}

function statusClass(status: OrderStatus) {
  switch (status) {
    case "new":
      return "bg-blue-100 text-blue-800";
    case "accepted":
    case "preparing":
      return "bg-amber-100 text-amber-900";
    case "ready":
      return "bg-emerald-100 text-emerald-800";
    case "completed":
      return "bg-secondary text-secondary-foreground";
    case "cancelled":
    case "rejected":
      return "bg-destructive/10 text-destructive";
  }
}

export default async function OrdersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const selectedStatus = ORDER_STATUSES.includes(params.status as OrderStatus)
    ? (params.status as OrderStatus)
    : "all";

  const supabase = await createClient();
  let query = supabase
    .from("orders")
    .select(
      "id, order_number, created_at, customer_name, customer_phone, customer_email, fulfillment, status, payment_method, payment_status, slot_start, subtotal_cents, delivery_fee_cents, total_cents, customer_note, store_id, order_items(id, name_snapshot, unit_type, unit_label, quantity, unit_price_cents_snapshot, line_total_cents)",
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (selectedStatus !== "all") query = query.eq("status", selectedStatus);

  const { data: orders, error } = await query;
  const storeIds = [...new Set((orders ?? []).map((order) => order.store_id).filter((id): id is string => Boolean(id)))];
  const { data: stores } = storeIds.length
    ? await supabase.from("stores").select("id, name, timezone").in("id", storeIds)
    : { data: [] };
  const storeById = new Map((stores ?? []).map((store) => [store.id, store]));

  const filters: { value: "all" | OrderStatus; label: string }[] = [
    { value: "all", label: "Toutes" },
    ...ORDER_STATUSES.map((status) => ({ value: status, label: ORDER_STATUS_LABELS[status] })),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Commandes</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Les 100 commandes les plus récentes. Les changements de statut sont vérifiés par la base de données.
          </p>
        </div>
        <span className="text-sm text-muted-foreground">{orders?.length ?? 0} affichée(s)</span>
      </div>

      {params.updated === "1" ? (
        <p role="status" className="rounded-md border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">
          Le statut de la commande a été mis à jour.
        </p>
      ) : null}
      {params.error === "update" ? (
        <p role="alert" className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">
          Impossible de modifier cette commande. Vérifiez la transition autorisée et réessayez.
        </p>
      ) : null}
      {error ? (
        <Card><CardContent className="p-5 text-sm text-destructive">Impossible de charger les commandes.</CardContent></Card>
      ) : null}

      <nav aria-label="Filtrer les commandes" className="flex flex-wrap gap-2">
        {filters.map((filter) => (
          <Link
            key={filter.value}
            href={filter.value === "all" ? "/admin/orders" : `/admin/orders?status=${filter.value}`}
            aria-current={selectedStatus === filter.value ? "page" : undefined}
            className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${selectedStatus === filter.value ? "border-primary bg-primary text-primary-foreground" : "hover:bg-secondary"}`}
          >
            {filter.label}
          </Link>
        ))}
      </nav>

      {!error && !orders?.length ? (
        <Card>
          <CardHeader><CardTitle className="text-base">Aucune commande</CardTitle></CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {selectedStatus === "all"
              ? "Les nouvelles commandes apparaîtront ici."
              : `Aucune commande avec le statut « ${ORDER_STATUS_LABELS[selectedStatus]} ».`}
          </CardContent>
        </Card>
      ) : null}

      <div className="space-y-4">
        {(orders ?? []).map((order) => {
          const store = order.store_id ? storeById.get(order.store_id) : null;
          const nextStatuses = getNextOrderStatuses(order.status);
          return (
            <Card key={order.id}>
              <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0">
                <div>
                  <CardTitle className="text-lg">Commande #{order.order_number}</CardTitle>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Reçue le {formatDate(order.created_at, store?.timezone ?? null)}
                    {store?.name ? ` · ${store.name}` : ""}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(order.status)}`}>
                  {ORDER_STATUS_LABELS[order.status]}
                </span>
              </CardHeader>
              <CardContent className="grid gap-6 lg:grid-cols-[1fr_280px]">
                <div className="space-y-4">
                  <section>
                    <h2 className="text-sm font-semibold">Client</h2>
                    <p className="mt-1 font-medium">{order.customer_name}</p>
                    <p className="text-sm"><a className="text-primary underline" href={`tel:${order.customer_phone}`}>{order.customer_phone}</a></p>
                    {order.customer_email ? <p className="text-sm text-muted-foreground">{order.customer_email}</p> : null}
                  </section>
                  <section>
                    <h2 className="text-sm font-semibold">Retrait / livraison</h2>
                    <p className="mt-1 text-sm">
                      {order.fulfillment === "pickup" ? "Click & Collect" : "Livraison"}
                      {" · "}{formatDate(order.slot_start, store?.timezone ?? null)}
                    </p>
                  </section>
                  <section>
                    <h2 className="text-sm font-semibold">Articles ({order.order_items.length})</h2>
                    <ul className="mt-2 divide-y rounded-md border">
                      {order.order_items.map((item) => (
                        <li key={item.id} className="flex justify-between gap-3 p-3 text-sm">
                          <span>
                            {item.name_snapshot} × {item.quantity.toLocaleString("fr-FR", { maximumFractionDigits: 3 })}
                            <span className="block text-xs text-muted-foreground">
                              {formatPrice(item.unit_price_cents_snapshot)} / {item.unit_label ?? (item.unit_type === "weight" ? "kg" : "pièce")}
                            </span>
                          </span>
                          <strong className="whitespace-nowrap">{formatPrice(item.line_total_cents)}</strong>
                        </li>
                      ))}
                    </ul>
                    {order.customer_note ? (
                      <p className="mt-3 rounded-md bg-secondary p-3 text-sm">
                        <strong>Note client :</strong> {order.customer_note}
                      </p>
                    ) : null}
                  </section>
                </div>
                <aside className="h-fit space-y-4 rounded-lg bg-secondary/60 p-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Total</p>
                    <p className="text-2xl font-bold">{formatPrice(order.total_cents)}</p>
                    <p className="text-xs text-muted-foreground">
                      {order.payment_method === "pay_at_store" ? "Paiement en magasin" : order.payment_method}
                      {" · "}{order.payment_status === "paid" ? "Payée" : "Non payée"}
                    </p>
                  </div>
                  {nextStatuses.length ? (
                    <form action={changeOrderStatusAction} className="space-y-2">
                      <input type="hidden" name="order_id" value={order.id} />
                      <label className="grid gap-1 text-sm font-medium">
                        Nouveau statut
                        <select name="to_status" required defaultValue={nextStatuses[0]} className="h-10 rounded-md border bg-background px-2">
                          {nextStatuses.map((status) => (
                            <option key={status} value={status}>{ORDER_STATUS_LABELS[status]}</option>
                          ))}
                        </select>
                      </label>
                      <Button type="submit" className="w-full">Mettre à jour</Button>
                    </form>
                  ) : (
                    <p className="text-sm text-muted-foreground">Cette commande est terminée. Aucun changement de statut disponible.</p>
                  )}
                </aside>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
