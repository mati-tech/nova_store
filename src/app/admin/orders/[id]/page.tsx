import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser, isStaffRole } from "@/lib/auth";
import { formatPrice } from "@/lib/pricing";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { changeOrderStatusAction, saveStaffOrderNoteAction } from "../actions";
import {
  getNextOrderStatuses,
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from "@/lib/orders/status";

export const metadata = { title: "Détail de la commande" };
export const dynamic = "force-dynamic";

type PageParams = Promise<{ id: string }>;
type SearchParams = Promise<{ note?: string; error?: string }>;

function formatDate(value: string | null, timeZone: string | null) {
  if (!value) return "À confirmer";
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: timeZone || "Europe/Paris",
    dateStyle: "full",
    timeStyle: "short",
  }).format(new Date(value));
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

export default async function OrderDetailsPage({ params, searchParams }: { params: PageParams; searchParams: SearchParams }) {
  const { id } = await params;
  const query = await searchParams;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const user = await getCurrentUser();
  if (!user || !isStaffRole(user.role)) notFound();

  const supabase = await createClient();
  const { data: order, error } = await supabase
    .from("orders")
    .select(
      "id, order_number, created_at, customer_name, customer_phone, customer_email, delivery_address, fulfillment, status, payment_method, payment_status, slot_start, subtotal_cents, delivery_fee_cents, total_cents, customer_note, staff_note, store_id, order_items(id, name_snapshot, unit_type, unit_label, quantity, unit_price_cents_snapshot, line_total_cents, final_quantity, item_note, substitution_preference), order_status_history(id, from_status, to_status, changed_at, changed_by)",
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !order) notFound();

  const { data: store } = order.store_id
    ? await supabase.from("stores").select("name, timezone").eq("id", order.store_id).maybeSingle()
    : { data: null };

  const admin = createAdminClient();
  const { data: noteEvents } = await admin.from("audit_log")
    .select("id, created_at, diff")
    .eq("entity", "order").eq("entity_id", id).eq("action", "staff_note_updated")
    .order("created_at", { ascending: false }).limit(20);

  const nextStatuses = getNextOrderStatuses(order.status);
  const history = [...order.order_status_history].sort(
    (a, b) => new Date(b.changed_at).getTime() - new Date(a.changed_at).getTime(),
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/orders" className="text-sm font-medium text-primary hover:underline">
            ← Retour aux commandes
          </Link>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold">Commande #{order.order_number}</h1>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(order.status)}`}>
              {(order.fulfillment === "delivery" && order.status === "ready" ? "En route" : order.fulfillment === "delivery" && order.status === "completed" ? "Livrée" : ORDER_STATUS_LABELS[order.status])}
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Reçue le {formatDate(order.created_at, store?.timezone ?? null)}
            {store?.name ? ` · ${store.name}` : ""}
          </p>
        </div>
      </div>

      {query.note === "saved" ? <p role="status" className="rounded-md border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">Note interne enregistrée.</p> : null}
      {query.note === "unchanged" ? <p role="status" className="rounded-md border p-3 text-sm text-muted-foreground">Aucun changement : la note est identique.</p> : null}
      {query.error === "note" ? <p role="alert" className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">Impossible d’enregistrer la note interne.</p> : null}
      {query.error === "note_audit" ? <p role="alert" className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">La note a été enregistrée, mais son historique n’a pas pu être sauvegardé. Prévenez le responsable.</p> : null}
      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div className="space-y-5">
          <Card>
            <CardHeader><CardTitle>Informations client</CardTitle></CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">Nom</p>
                <p className="font-semibold">{order.customer_name}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Téléphone</p>
                <a className="font-semibold text-primary underline" href={`tel:${order.customer_phone}`}>
                  {order.customer_phone}
                </a>
              </div>
              {order.customer_email ? (
                <div className="sm:col-span-2">
                  <p className="text-xs text-muted-foreground">E-mail</p>
                  <a className="text-primary underline" href={`mailto:${order.customer_email}`}>{order.customer_email}</a>
                </div>
              ) : null}
              {order.fulfillment === "delivery" && order.delivery_address ? (
                <div className="rounded-lg border p-3 sm:col-span-2">
                  <p className="text-xs font-semibold text-muted-foreground">Adresse de livraison</p>
                  <p className="mt-1 whitespace-pre-line font-medium">
                    {[
                      typeof order.delivery_address === "object" && !Array.isArray(order.delivery_address) ? String((order.delivery_address as Record<string, unknown>).line1 ?? "") : "",
                      typeof order.delivery_address === "object" && !Array.isArray(order.delivery_address) ? String((order.delivery_address as Record<string, unknown>).line2 ?? "") : "",
                      typeof order.delivery_address === "object" && !Array.isArray(order.delivery_address) ? [String((order.delivery_address as Record<string, unknown>).postcode ?? ""), String((order.delivery_address as Record<string, unknown>).city ?? "")].filter(Boolean).join(" ") : "",
                    ].filter(Boolean).join("\\n")}
                  </p>
                </div>
              ) : null}
              {order.customer_note ? (
                <div className="rounded-lg bg-secondary/70 p-3 sm:col-span-2">
                  <p className="text-xs font-semibold text-muted-foreground">Message du client</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{order.customer_note}</p>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Articles commandés ({order.order_items.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="divide-y">
                {order.order_items.map((item) => (
                  <li key={item.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap justify-between gap-3">
                      <div>
                        <p className="font-semibold">{item.name_snapshot}</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {item.quantity.toLocaleString("fr-FR", { maximumFractionDigits: 3 })} × {formatPrice(item.unit_price_cents_snapshot)}
                          {" / "}{item.unit_label ?? (item.unit_type === "weight" ? "kg" : "pièce")}
                        </p>
                        {item.final_quantity !== null ? (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Quantité finale : {item.final_quantity.toLocaleString("fr-FR", { maximumFractionDigits: 3 })}
                          </p>
                        ) : null}
                        {item.item_note ? <p className="mt-1 text-xs text-muted-foreground">Note : {item.item_note}</p> : null}
                        {item.substitution_preference ? (
                          <p className="mt-1 text-xs text-muted-foreground">Remplacement : {item.substitution_preference}</p>
                        ) : null}
                      </div>
                      <strong className="whitespace-nowrap">{formatPrice(item.line_total_cents)}</strong>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Note interne de l’équipe</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <form action={saveStaffOrderNoteAction} className="space-y-3">
                <input type="hidden" name="order_id" value={order.id} />
                <label className="grid gap-2 text-sm font-medium">
                  Note privée (visible uniquement par l’équipe)
                  <textarea name="staff_note" rows={5} maxLength={2000} defaultValue={order.staff_note ?? ""} placeholder="Ex. : appeler le client avant la préparation…" className="w-full rounded-md border bg-background p-3 text-sm" />
                </label>
                <p className="text-xs text-muted-foreground">2 000 caractères maximum. N’inscrivez pas de données bancaires ou médicales.</p>
                <Button type="submit">Enregistrer la note</Button>
              </form>
              {noteEvents?.length ? (
                <div className="border-t pt-4">
                  <h3 className="text-sm font-semibold">Historique des modifications</h3>
                  <ol className="mt-3 space-y-3">
                    {noteEvents.map((event) => {
                      const diff = event.diff as { previous_note?: string | null; staff_note?: string | null } | null;
                      return <li key={event.id} className="rounded-lg bg-secondary/60 p-3 text-sm">
                        <p className="text-xs text-muted-foreground">{formatDate(event.created_at, store?.timezone ?? null)} · Équipe</p>
                        {diff?.previous_note ? <p className="mt-2 text-xs text-muted-foreground">Précédente : {diff.previous_note}</p> : null}
                        {diff?.staff_note ? <p className="mt-1 whitespace-pre-wrap">{diff.staff_note}</p> : <p className="mt-1 italic text-muted-foreground">Note effacée</p>}
                      </li>;
                    })}
                  </ol>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Historique de la commande</CardTitle></CardHeader>
            <CardContent>
              {history.length ? (
                <ol className="space-y-4">
                  {history.map((entry) => (
                    <li key={entry.id} className="flex gap-3">
                      <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">
                          {entry.from_status
                            ? `${ORDER_STATUS_LABELS[entry.from_status]} → ${ORDER_STATUS_LABELS[entry.to_status]}`
                            : `Commande créée · ${ORDER_STATUS_LABELS[entry.to_status]}`}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatDate(entry.changed_at, store?.timezone ?? null)}
                          {entry.changed_by ? " · Équipe" : ""}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-muted-foreground">Aucun historique disponible.</p>
              )}
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-5">
          <Card>
            <CardHeader><CardTitle>Réception et paiement</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Mode de réception</p>
                <p className="font-semibold">{order.fulfillment === "pickup" ? "Click & Collect" : "Livraison à domicile"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Créneau</p>
                <p className="font-semibold">{formatDate(order.slot_start, store?.timezone ?? null)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Paiement</p>
                <p className="font-semibold">
                  {order.payment_method === "pay_at_store" ? "Paiement en magasin" : order.payment_method}
                  {" · "}{order.payment_status === "paid" ? "Payée" : "Non payée"}
                </p>
              </div>
              <div className="border-t pt-3">
                <div className="flex justify-between"><span>Sous-total</span><span>{formatPrice(order.subtotal_cents)}</span></div>
                {order.delivery_fee_cents > 0 ? (
                  <div className="mt-1 flex justify-between"><span>Frais de livraison</span><span>{formatPrice(order.delivery_fee_cents)}</span></div>
                ) : null}
                <div className="mt-3 flex justify-between text-lg font-bold"><span>Total</span><span>{formatPrice(order.total_cents)}</span></div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Traitement</CardTitle></CardHeader>
            <CardContent>
              {nextStatuses.length ? (
                <form action={changeOrderStatusAction} className="space-y-3">
                  <input type="hidden" name="order_id" value={order.id} />
                  <label className="grid gap-1 text-sm font-medium">
                    Nouveau statut
                    <select name="to_status" required defaultValue={nextStatuses[0]} className="h-10 rounded-md border bg-background px-2">
                      {nextStatuses.map((status) => (
                        <option key={status} value={status}>{order.fulfillment === "delivery" && status === "ready" ? "En route" : order.fulfillment === "delivery" && status === "completed" ? "Livrée" : ORDER_STATUS_LABELS[status]}</option>
                      ))}
                    </select>
                  </label>
                  <Button type="submit" className="w-full">Mettre à jour le statut</Button>
                </form>
              ) : (
                <p className="text-sm text-muted-foreground">Cette commande est terminée. Aucun changement de statut disponible.</p>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
