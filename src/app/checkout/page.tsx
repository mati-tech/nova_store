import Link from "next/link";
import {
  getValidTimeZone,
  localDateInTimeZone,
  localDateTimeToUtc,
  filterAvailablePickupSlots,
} from "@/lib/storefront/pickup-time";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { StorefrontHeader } from "@/components/storefront/storefront-header";
import { CheckoutForm } from "@/components/storefront/ordering";

export const dynamic = "force-dynamic";

type ScheduleDay = {
  weekday: number;
  opens_at: string | null;
  closes_at: string | null;
  is_closed: boolean;
};
type ClosureDay = { date: string };

function buildSlots(
  hours: ScheduleDay[],
  closures: ClosureDay[],
  timeZone: string,
  leadTimeMinutes: number,
  slotLengthMinutes: number,
): { value: string; label: string }[] {
  const slots: { value: string; label: string }[] = [];
  const now = Date.now();
  const today = localDateInTimeZone(new Date(), timeZone);
  const base = new Date(`${today}T12:00:00Z`);
  const formatter = new Intl.DateTimeFormat("fr-FR", {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });

  for (let dayOffset = 0; dayOffset < 14; dayOffset += 1) {
    const day = new Date(base);
    day.setUTCDate(base.getUTCDate() + dayOffset);
    const dateKey = day.toISOString().slice(0, 10);
    const opening = hours.find((entry) => entry.weekday === day.getUTCDay());
    if (
      closures.some((closure) => closure.date === dateKey) ||
      !opening || opening.is_closed || !opening.opens_at || !opening.closes_at
    ) continue;

    const [openHour = 0, openMinute = 0] = opening.opens_at.split(":").map(Number);
    const [closeHour = 0, closeMinute = 0] = opening.closes_at.split(":").map(Number);
    const openAt = openHour * 60 + openMinute;
    const closeAt = closeHour * 60 + closeMinute;

    for (let minute = openAt; minute + slotLengthMinutes <= closeAt; minute += slotLengthMinutes) {
      const wallTime = `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
      const slot = localDateTimeToUtc(dateKey, wallTime, timeZone);
      if (!slot || slot.getTime() < now + leadTimeMinutes * 60_000) continue;
      slots.push({ value: slot.toISOString(), label: formatter.format(slot) });
    }
  }
  return slots;
}

export default async function CheckoutPage() {
  const supabase = await createClient();
  const [{ data: categories }, { data: stores }, { data: setting }] = await Promise.all([
    supabase.from("categories").select("*").eq("is_active", true).order("sort_order"),
    supabase.from("stores").select("*").eq("is_active", true).order("sort_order"),
    supabase.from("settings").select("value").eq("key", "ordering").maybeSingle(),
  ]);

  const store = stores?.[0] ?? null;
  const config = setting?.value && typeof setting.value === "object" && !Array.isArray(setting.value)
    ? setting.value as Record<string, unknown>
    : {};
  const pickupEnabled = config.pickup_enabled === true && Boolean(store?.offers_pickup);
  const deliveryEnabled = config.delivery_enabled === true && Boolean(store?.offers_delivery);
  const deliveryFeeCents = Number(config.delivery_fee_cents ?? 0);
  const minDeliveryOrderCents = Number(config.min_delivery_order_cents ?? 0);

  const safeNumber = (value: unknown, fallback: number, min: number, max: number) => {
    const parsed = Number(value ?? fallback);
    return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
  };
  const pickupLead = safeNumber(config.lead_time_minutes, 60, 0, 10080);
  const pickupLength = safeNumber(config.slot_length_minutes, 30, 1, 240);
  const pickupCapacity = safeNumber(config.max_orders_per_slot, 8, 1, 500);
  const deliveryLead = safeNumber(config.delivery_lead_time_minutes, 60, 0, 10080);
  const deliveryLength = safeNumber(config.delivery_slot_length_minutes, 30, 1, 240);
  const deliveryCapacity = safeNumber(config.delivery_max_orders_per_slot, 4, 1, 500);

  let pickupSlots: { value: string; label: string }[] = [];
  let deliverySlots: { value: string; label: string }[] = [];
  let capacityCheckFailed = false;

  if (store && (pickupEnabled || deliveryEnabled)) {
    const timeZone = getValidTimeZone(store.timezone);
    const today = localDateInTimeZone(new Date(), timeZone);
    const [pickupHoursResult, pickupClosuresResult, deliveryHoursResult, deliveryClosuresResult] = await Promise.all([
      pickupEnabled
        ? supabase.from("store_hours").select("weekday,opens_at,closes_at,is_closed").eq("store_id", store.id)
        : Promise.resolve({ data: [], error: null }),
      pickupEnabled
        ? supabase.from("store_closures").select("date").eq("store_id", store.id).gte("date", today)
        : Promise.resolve({ data: [], error: null }),
      deliveryEnabled
        ? supabase.from("delivery_hours").select("weekday,opens_at,closes_at,is_closed").eq("store_id", store.id)
        : Promise.resolve({ data: [], error: null }),
      deliveryEnabled
        ? supabase.from("delivery_closures").select("date").eq("store_id", store.id).gte("date", today)
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (pickupEnabled) {
      pickupSlots = buildSlots(
        (pickupHoursResult.data ?? []) as ScheduleDay[],
        (pickupClosuresResult.data ?? []) as ClosureDay[],
        timeZone,
        pickupLead,
        pickupLength,
      );
    }
    if (deliveryEnabled) {
      deliverySlots = buildSlots(
        (deliveryHoursResult.data ?? []) as ScheduleDay[],
        (deliveryClosuresResult.data ?? []) as ClosureDay[],
        timeZone,
        deliveryLead,
        deliveryLength,
      );
    }

    const scheduleReadFailed = Boolean(
      pickupHoursResult.error || pickupClosuresResult.error ||
      deliveryHoursResult.error || deliveryClosuresResult.error
    );
    if (scheduleReadFailed) {
      capacityCheckFailed = true;
      pickupSlots = [];
      deliverySlots = [];
    } else {
      const nowIso = new Date().toISOString();
      const horizonIso = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString();
      const admin = createAdminClient();
      const { data: reservations, error } = await admin
        .from("orders")
        .select("slot_start,status,fulfillment")
        .eq("store_id", store.id)
        .gte("slot_start", nowIso)
        .lt("slot_start", horizonIso);
      if (error) {
        console.error("Could not verify order slot capacity", error.message);
        capacityCheckFailed = true;
        pickupSlots = [];
        deliverySlots = [];
      } else {
        const activeReservations = reservations ?? [];
        pickupSlots = filterAvailablePickupSlots(
          pickupSlots,
          activeReservations.filter((item) => item.fulfillment === "pickup"),
          pickupCapacity,
        );
        deliverySlots = filterAvailablePickupSlots(
          deliverySlots,
          activeReservations.filter((item) => item.fulfillment === "delivery"),
          deliveryCapacity,
        );
      }
    }
  }

  const hasSlots = (pickupEnabled && pickupSlots.length > 0) || (deliveryEnabled && deliverySlots.length > 0);

  return (
    <main>
      <StorefrontHeader categories={categories ?? []} stores={stores ?? []} selectedStore={store} />
      <section className="container max-w-6xl py-8 sm:py-10">
        <Link href="/cart" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
          ← Retour au panier
        </Link>
        <div className="mt-4 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Dernière étape</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Finaliser ma commande</h1>
          <p className="mt-3 leading-6 text-muted-foreground">
            Renseignez vos coordonnées et choisissez le retrait en magasin ou la livraison à domicile.
          </p>
          <div className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-full border bg-card px-4 py-2 text-sm font-medium">
            <span className="h-2 w-2 rounded-full bg-primary" />
            {pickupEnabled ? "Retrait Click & Collect" : "Livraison à domicile"}
            <span className="text-muted-foreground">·</span>
            Paiement à régler à la réception
          </div>
        </div>
        <div className="mt-8">
          {store && hasSlots ? (
            <CheckoutForm
              storeId={store.id}
              pickupSlots={pickupSlots}
              deliverySlots={deliverySlots}
              pickupEnabled={pickupEnabled && pickupSlots.length > 0}
              deliveryEnabled={deliveryEnabled && deliverySlots.length > 0}
              deliveryFeeCents={deliveryFeeCents}
              minDeliveryOrderCents={minDeliveryOrderCents}
              turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""}
            />
          ) : (
            <div className="mx-auto max-w-xl rounded-2xl border bg-card p-8 text-center shadow-sm">
              <p className="text-lg font-bold">{capacityCheckFailed ? "Impossible de vérifier les créneaux pour le moment." : "Aucun créneau n’est disponible pour le moment."}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Votre panier est conservé. Vous pouvez revenir à la boutique ou réessayer plus tard.
              </p>
              <Link href="/cart" className="mt-4 inline-block text-sm font-semibold text-primary">Retour au panier</Link>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
