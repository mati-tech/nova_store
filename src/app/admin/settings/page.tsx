import { getSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  saveAnnouncementAction,
  saveAppearanceAction,
  saveHoursAction,
  saveDeliveryHoursAction,
  addDeliveryClosureAction,
  deleteDeliveryClosureAction,
  addClosureAction,
  deleteClosureAction,
  saveLegalAction,
  saveNotificationsAction,
  saveOrderingAction,
  savePaymentsAction,
  saveShopAction,
  saveStoreAction,
  saveDeliveryZoneAction,
  deleteDeliveryZoneAction,
} from "./actions";

export const metadata = { title: "Paramètres" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const settings = await getSettings();
  const supabase = await createClient();
  const [storesResult, hoursResult, zonesResult, deliveryHoursResult] = await Promise.all([
    supabase.from("stores").select("*").order("sort_order").limit(1),
    supabase.from("store_hours").select("*").order("weekday"),
    supabase.from("delivery_zones").select("*").order("name"),
    supabase.from("delivery_hours").select("*").order("weekday"),
  ]);
  const store = storesResult.data?.[0];
  const hours = hoursResult.data ?? [];
  const deliveryZones = zonesResult.data ?? [];
  const deliveryHours = deliveryHoursResult.data ?? [];
  const closuresResult = store
    ? await supabase
        .from("store_closures")
        .select("*")
        .eq("store_id", store.id)
        .gte("date", new Date().toISOString().slice(0, 10))
        .order("date")
    : { data: [] };
  const closures = closuresResult.data ?? [];
  const deliveryClosuresResult = store
    ? await supabase
        .from("delivery_closures")
        .select("*")
        .eq("store_id", store.id)
        .gte("date", new Date().toISOString().slice(0, 10))
        .order("date")
    : { data: [] };
  const deliveryClosures = deliveryClosuresResult.data ?? [];
  const shop = settings.shop;
  const appearance = settings.appearance;
  const announcement = settings.announcement;
  const ordering = settings.ordering;
  const payments = settings.payments;
  const notifications = settings.notifications;
  const legal = settings.legal;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Paramètres</h1>

      <div className="grid gap-6 xl:grid-cols-2">
        <SettingsCard title="Informations générales">
          <form action={saveShopAction} className="space-y-4">
            <Field label="Nom de la boutique" name="name" defaultValue={String(shop.name ?? "Nova Market")} />
            <Field label="Accroche" name="tagline" defaultValue={String(shop.tagline ?? "")} />
            <Field label="E-mail" name="email" type="email" defaultValue={shop.email ? String(shop.email) : ""} />
            <Field label="Téléphone" name="phone" defaultValue={shop.phone ? String(shop.phone) : ""} />
            <SubmitButton>Enregistrer</SubmitButton>
          </form>
        </SettingsCard>

        <SettingsCard title="Boutique et livraison">
          {store ? (
            <form action={saveStoreAction} className="space-y-4">
              <input type="hidden" name="store_id" value={store.id} />
              <Field label="Nom" name="name" defaultValue={store.name} />
              <Field label="Adresse" name="address" defaultValue={store.address ?? ""} />
              <div className="grid grid-cols-2 gap-3">
                <Field label="Code postal" name="postcode" defaultValue={store.postcode ?? ""} />
                <Field label="Ville" name="city" defaultValue={store.city ?? ""} />
              </div>
              <Field label="Téléphone" name="phone" defaultValue={store.phone ?? ""} />
              <Field label="Fuseau horaire" name="timezone" defaultValue={store.timezone} />
              <Checkbox name="offers_pickup" label="Activer le retrait en magasin" defaultChecked={store.offers_pickup} />
              <Checkbox name="offers_delivery" label="Activer la livraison" defaultChecked={store.offers_delivery} />
              <SubmitButton>Enregistrer la boutique</SubmitButton>
            </form>
          ) : <p className="text-sm text-muted-foreground">Aucune boutique configurée.</p>}
        </SettingsCard>

        <SettingsCard title="Zones de livraison" className="xl:col-span-2">
          <p className="mb-4 text-sm text-muted-foreground">Chaque zone active remplace les frais et le minimum par défaut pour ses codes postaux. Les codes postaux doivent être français (5 chiffres). Aucune zone n’est activée automatiquement.</p>
          <div className="space-y-3">
            {deliveryZones.map((zone) => (
              <div key={zone.id} className="rounded-lg border p-3">
                <form action={saveDeliveryZoneAction} className="grid gap-3 md:grid-cols-6">
                  <input type="hidden" name="zone_id" value={zone.id} />
                  <div className="md:col-span-2"><Field label="Nom" name="name" defaultValue={zone.name} /></div>
                  <div className="md:col-span-2"><Field label="Codes postaux (séparés par virgule)" name="postcodes" defaultValue={zone.postcodes.join(", ")} /></div>
                  <Field label="Frais (€)" name="fee_euros" type="number" step="0.01" defaultValue={(zone.fee_cents / 100).toFixed(2)} />
                  <Field label="Minimum (€)" name="min_euros" type="number" step="0.01" defaultValue={(zone.min_order_cents / 100).toFixed(2)} />
                  <div className="flex items-center justify-between gap-3 md:col-span-6">
                    <Checkbox name="is_active" label="Zone active" defaultChecked={zone.is_active} />
                    <div className="flex gap-2"><SubmitButton>Enregistrer</SubmitButton></div>
                  </div>
                </form>
                <form action={deleteDeliveryZoneAction} className="mt-2 text-right">
                  <input type="hidden" name="zone_id" value={zone.id} />
                  <Button type="submit" variant="outline" size="sm">Supprimer la zone</Button>
                </form>
              </div>
            ))}
            {deliveryZones.length === 0 ? <p className="text-sm text-muted-foreground">Aucune zone personnalisée. Les frais et minimums par défaut s’appliquent aux codes postaux français.</p> : null}
            <form action={saveDeliveryZoneAction} className="grid gap-3 rounded-lg border border-dashed p-3 md:grid-cols-6">
              <div className="md:col-span-2"><Field label="Nouvelle zone" name="name" defaultValue="" /></div>
              <div className="md:col-span-2"><Field label="Codes postaux (séparés par virgule)" name="postcodes" defaultValue="" /></div>
              <Field label="Frais (€)" name="fee_euros" type="number" step="0.01" defaultValue="0.00" />
              <Field label="Minimum (€)" name="min_euros" type="number" step="0.01" defaultValue="0.00" />
              <div className="flex items-center justify-between gap-3 md:col-span-6"><Checkbox name="is_active" label="Zone active" defaultChecked={false} /><SubmitButton>Ajouter la zone</SubmitButton></div>
            </form>
          </div>
        </SettingsCard>

        <SettingsCard title="Horaires">
          {store ? (
            <form action={saveHoursAction} className="space-y-3">
              <input type="hidden" name="store_id" value={store.id} />
              {["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"].map((day, weekday) => {
                const row = hours.find((item) => item.weekday === weekday);
                return (
                  <div key={weekday} className="grid grid-cols-[92px_1fr_1fr] items-center gap-2 border-b pb-3 last:border-0">
                    <span className="text-sm font-medium">{day}</span>
                    <Field label="Ouverture" name={`opens_${weekday}`} type="time" defaultValue={row?.opens_at?.slice(0, 5) ?? "09:00"} />
                    <Field label="Fermeture" name={`closes_${weekday}`} type="time" defaultValue={row?.closes_at?.slice(0, 5) ?? "20:00"} />
                    <Checkbox name={`closed_${weekday}`} label="Fermé" defaultChecked={row?.is_closed ?? weekday === 0} />
                  </div>
                );
              })}
              <SubmitButton>Enregistrer les horaires</SubmitButton>
            </form>
          ) : null}
        </SettingsCard>

        <SettingsCard title="Horaires de livraison">
          {store ? (
            <form action={saveDeliveryHoursAction} className="space-y-3">
              <input type="hidden" name="store_id" value={store.id} />
              <p className="text-sm text-muted-foreground">Ces horaires sont indépendants du Click & Collect.</p>
              {["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"].map((day, weekday) => {
                const row = deliveryHours.find((item) => item.weekday === weekday);
                return (
                  <div key={weekday} className="grid grid-cols-[92px_1fr_1fr] items-center gap-2 border-b pb-3 last:border-0">
                    <span className="text-sm font-medium">{day}</span>
                    <Field label="Ouverture" name={`delivery_opens_${weekday}`} type="time" defaultValue={row?.opens_at?.slice(0, 5) ?? "09:00"} />
                    <Field label="Fermeture" name={`delivery_closes_${weekday}`} type="time" defaultValue={row?.closes_at?.slice(0, 5) ?? "20:00"} />
                    <Checkbox name={`delivery_closed_${weekday}`} label="Fermé" defaultChecked={row?.is_closed ?? true} />
                  </div>
                );
              })}
              <SubmitButton>Enregistrer les horaires de livraison</SubmitButton>
            </form>
          ) : null}
        </SettingsCard>

        <SettingsCard title="Fermetures exceptionnelles — livraison">
          {store ? (
            <div className="space-y-4">
              <form action={addDeliveryClosureAction} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <input type="hidden" name="store_id" value={store.id} />
                <Field label="Date" name="date" type="date" defaultValue="" />
                <Field label="Motif" name="reason" defaultValue="" />
                <SubmitButton>Ajouter</SubmitButton>
              </form>
              {deliveryClosures.length ? (
                <div className="space-y-2">
                  {deliveryClosures.map((closure) => (
                    <form action={deleteDeliveryClosureAction} key={closure.id} className="flex items-center justify-between gap-3 rounded-md border p-3">
                      <input type="hidden" name="closure_id" value={closure.id} />
                      <div>
                        <p className="text-sm font-medium">{closure.date}</p>
                        {closure.reason ? <p className="text-xs text-muted-foreground">{closure.reason}</p> : null}
                      </div>
                      <Button type="submit" variant="outline" size="sm">Supprimer</Button>
                    </form>
                  ))}
                </div>
              ) : <p className="text-sm text-muted-foreground">Aucune fermeture de livraison prévue.</p>}
            </div>
          ) : null}
        </SettingsCard>

        <SettingsCard title="Fermetures exceptionnelles">
          {store ? (
            <div className="space-y-4">
              <form action={addClosureAction} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <input type="hidden" name="store_id" value={store.id} />
                <Field label="Date" name="date" type="date" defaultValue="" />
                <Field label="Motif" name="reason" defaultValue="" />
                <SubmitButton>Ajouter</SubmitButton>
              </form>
              {closures.length ? (
                <div className="space-y-2">
                  {closures.map((closure) => (
                    <form action={deleteClosureAction} key={closure.id} className="flex items-center justify-between gap-3 rounded-md border p-3">
                      <input type="hidden" name="closure_id" value={closure.id} />
                      <div>
                        <p className="text-sm font-medium">{closure.date}</p>
                        {closure.reason ? <p className="text-xs text-muted-foreground">{closure.reason}</p> : null}
                      </div>
                      <Button type="submit" variant="outline" size="sm">Supprimer</Button>
                    </form>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Aucune fermeture prévue.</p>
              )}
            </div>
          ) : null}
        </SettingsCard>

        <SettingsCard title="Commandes">
          <form action={saveOrderingAction} className="space-y-4">
            <Checkbox name="pickup_enabled" label="Retrait disponible" defaultChecked={Boolean(ordering.pickup_enabled)} />
            <Checkbox name="delivery_enabled" label="Livraison disponible" defaultChecked={Boolean(ordering.delivery_enabled)} />
            <Field label="Durée d'un créneau (minutes)" name="slot_length_minutes" type="number" defaultValue={String(ordering.slot_length_minutes ?? 30)} />
            <Field label="Préavis minimum (minutes)" name="lead_time_minutes" type="number" defaultValue={String(ordering.lead_time_minutes ?? 60)} />
            <Field label="Commandes maximum par créneau" name="max_orders_per_slot" type="number" defaultValue={String(ordering.max_orders_per_slot ?? 8)} />
            <div className="rounded-lg border p-3">
              <h3 className="mb-3 text-sm font-semibold">Planification de livraison (indépendante)</h3>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Durée d'un créneau (minutes)" name="delivery_slot_length_minutes" type="number" defaultValue={String(ordering.delivery_slot_length_minutes ?? 30)} />
                <Field label="Préavis minimum (minutes)" name="delivery_lead_time_minutes" type="number" defaultValue={String(ordering.delivery_lead_time_minutes ?? 60)} />
                <Field label="Commandes maximum par créneau" name="delivery_max_orders_per_slot" type="number" defaultValue={String(ordering.delivery_max_orders_per_slot ?? 4)} />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Frais de livraison par défaut (€)" name="delivery_fee_euros" type="number" step="0.01" defaultValue={(Number(ordering.delivery_fee_cents ?? 0) / 100).toFixed(2)} />
              <Field label="Commande minimum livraison (€)" name="min_delivery_order_euros" type="number" step="0.01" defaultValue={(Number(ordering.min_delivery_order_cents ?? 0) / 100).toFixed(2)} />
            </div>
            <p className="text-xs text-muted-foreground">Ces valeurs s&apos;appliquent aux codes postaux sans zone personnalisée. Les zones configurées gardent leurs propres tarifs.</p>
            <SubmitButton>Enregistrer</SubmitButton>
          </form>
        </SettingsCard>

        <SettingsCard title="Paiements">
          <form action={savePaymentsAction} className="space-y-4">
            <Checkbox name="pay_at_store" label="Paiement en magasin" defaultChecked={Boolean(payments.pay_at_store)} />
            <Checkbox name="online" label="Paiement en ligne" defaultChecked={Boolean(payments.online)} />
            <SubmitButton>Enregistrer</SubmitButton>
          </form>
        </SettingsCard>

        <SettingsCard title="Apparence">
          <form action={saveAppearanceAction} className="space-y-4">
            <Field label="Couleur principale (HSL)" name="primary_hsl" defaultValue={String(appearance.primary_hsl ?? "103 92% 31%")} />
            <Field label="Couleur d'accent (HSL)" name="accent_hsl" defaultValue={String(appearance.accent_hsl ?? "32 92% 50%")} />
            <Field label="URL du logo" name="logo_url" defaultValue={String(appearance.logo_url ?? "/logo-nova-market.jpg")} />
            <SubmitButton>Enregistrer</SubmitButton>
          </form>
        </SettingsCard>

        <SettingsCard title="Contenu — annonce">
          <form action={saveAnnouncementAction} className="space-y-4">
            <Checkbox name="enabled" label="Afficher l'annonce" defaultChecked={Boolean(announcement.enabled)} />
            <Field label="Texte" name="text" defaultValue={String(announcement.text ?? "")} />
            <SubmitButton>Enregistrer</SubmitButton>
          </form>
        </SettingsCard>

        <SettingsCard title="Notifications">
          <form action={saveNotificationsAction} className="space-y-4">
            <Field label="E-mail des nouvelles commandes" name="order_email" type="email" defaultValue={notifications.order_email ? String(notifications.order_email) : ""} />
            <Checkbox name="new_order_sound" label="Son à chaque nouvelle commande" defaultChecked={Boolean(notifications.new_order_sound)} />
            <SubmitButton>Enregistrer</SubmitButton>
          </form>
        </SettingsCard>

        <SettingsCard title="Informations légales" className="xl:col-span-2">
          <form action={saveLegalAction} className="grid gap-4 md:grid-cols-3">
            <TextArea label="Mentions légales" name="mentions_legales" defaultValue={String(legal.mentions_legales ?? "")} />
            <TextArea label="CGV" name="cgv" defaultValue={String(legal.cgv ?? "")} />
            <TextArea label="Confidentialité" name="privacy" defaultValue={String(legal.privacy ?? "")} />
            <div className="md:col-span-3"><SubmitButton>Enregistrer</SubmitButton></div>
          </form>
        </SettingsCard>
      </div>
    </div>
  );
}

function SettingsCard({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader><CardTitle className="text-base">{title}</CardTitle></CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Field({ label, name, type = "text", step, defaultValue }: { label: string; name: string; type?: string; step?: string; defaultValue: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} step={step} defaultValue={defaultValue} />
    </div>
  );
}

function TextArea({ label, name, defaultValue }: { label: string; name: string; defaultValue: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <textarea id={name} name={name} defaultValue={defaultValue} rows={8} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
    </div>
  );
}

function Checkbox({ name, label, defaultChecked }: { name: string; label: string; defaultChecked: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="h-4 w-4 accent-primary" />
      {label}
    </label>
  );
}

function SubmitButton({ children }: { children: React.ReactNode }) {
  return <Button type="submit">{children}</Button>;
}
