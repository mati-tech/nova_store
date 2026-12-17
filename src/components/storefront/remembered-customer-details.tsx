"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "nova-customer-details-v1";

type CustomerDetails = {
  name: string;
  phone: string;
  email: string;
  addressLine1: string;
  addressLine2: string;
  postcode: string;
  city: string;
};

const emptyDetails: CustomerDetails = {
  name: "", phone: "", email: "", addressLine1: "", addressLine2: "", postcode: "", city: "",
};

function readSavedDetails(): CustomerDetails | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const record = value as Record<string, unknown>;
    if (
      typeof record.name !== "string" ||
      typeof record.phone !== "string" ||
      typeof record.email !== "string" ||
      (record.addressLine1 !== undefined && typeof record.addressLine1 !== "string") ||
      (record.addressLine2 !== undefined && typeof record.addressLine2 !== "string") ||
      (record.postcode !== undefined && typeof record.postcode !== "string") ||
      (record.city !== undefined && typeof record.city !== "string") ||
      record.name.length > 120 ||
      record.phone.length > 40 ||
      record.email.length > 254 ||
      String(record.addressLine1 ?? "").length > 160 ||
      String(record.addressLine2 ?? "").length > 160 ||
      String(record.postcode ?? "").length > 5 ||
      String(record.city ?? "").length > 100
    ) {
      return null;
    }
    return {
      name: record.name,
      phone: record.phone,
      email: record.email,
      addressLine1: String(record.addressLine1 ?? ""),
      addressLine2: String(record.addressLine2 ?? ""),
      postcode: String(record.postcode ?? ""),
      city: String(record.city ?? ""),
    };
  } catch {
    return null;
  }
}

export function RememberedCustomerDetails({ showDeliveryAddress = false }: { showDeliveryAddress?: boolean }) {
  const [details, setDetails] = useState<CustomerDetails>(emptyDetails);
  const [remember, setRemember] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const saved = readSavedDetails();
    if (saved) {
      setDetails(saved);
      setRemember(true);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (!remember) {
        window.localStorage.removeItem(STORAGE_KEY);
        return;
      }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(details));
    } catch {
      // Checkout remains usable when browser storage is unavailable.
    }
  }, [details, hydrated, remember]);

  function update(field: keyof CustomerDetails, value: string) {
    setDetails((current) => ({ ...current, [field]: value }));
  }

  return (
    <section className="rounded-xl border p-5">
      <h2 className="font-bold">Vos coordonnées</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">
          Nom et prénom *
          <input
            name="customer_name"
            required
            minLength={2}
            maxLength={120}
            autoComplete="name"
            value={details.name}
            onChange={(event) => update("name", event.target.value)}
            className="h-11 rounded border bg-background px-3"
          />
        </label>
        <label className="grid gap-1 text-sm">
          Téléphone *
          <input
            name="customer_phone"
            required
            minLength={6}
            maxLength={40}
            autoComplete="tel"
            type="tel"
            value={details.phone}
            onChange={(event) => update("phone", event.target.value)}
            className="h-11 rounded border bg-background px-3"
          />
        </label>
        <label className="grid gap-1 text-sm sm:col-span-2">
          E-mail (facultatif)
          <input
            name="customer_email"
            type="email"
            maxLength={254}
            autoComplete="email"
            value={details.email}
            onChange={(event) => update("email", event.target.value)}
            className="h-11 rounded border bg-background px-3"
          />
        </label>
        {showDeliveryAddress ? (
          <>
            <label className="grid gap-1 text-sm sm:col-span-2">
              Adresse *
              <input name="delivery_line1" required minLength={3} maxLength={160} autoComplete="address-line1" value={details.addressLine1} onChange={(event) => update("addressLine1", event.target.value)} placeholder="Numéro et rue" className="h-11 rounded border bg-background px-3" />
            </label>
            <label className="grid gap-1 text-sm sm:col-span-2">
              Complément d&apos;adresse
              <input name="delivery_line2" maxLength={160} autoComplete="address-line2" value={details.addressLine2} onChange={(event) => update("addressLine2", event.target.value)} placeholder="Bâtiment, étage, appartement…" className="h-11 rounded border bg-background px-3" />
            </label>
            <label className="grid gap-1 text-sm">
              Code postal *
              <input name="delivery_postcode" required pattern="[0-9]{5}" minLength={5} maxLength={5} inputMode="numeric" autoComplete="postal-code" value={details.postcode} onChange={(event) => update("postcode", event.target.value)} placeholder="67300" className="h-11 rounded border bg-background px-3" />
            </label>
            <label className="grid gap-1 text-sm">
              Ville *
              <input name="delivery_city" required minLength={2} maxLength={100} autoComplete="address-level2" value={details.city} onChange={(event) => update("city", event.target.value)} placeholder="Schiltigheim" className="h-11 rounded border bg-background px-3" />
            </label>
          </>
        ) : null}
        <label className="flex items-start gap-2 text-sm sm:col-span-2">
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
            className="mt-0.5 h-4 w-4 accent-primary"
          />
          <span>
            Enregistrer mes coordonnées et mon adresse de livraison sur cet appareil pour mes prochaines commandes.
            <span className="mt-1 block text-xs text-muted-foreground">
              Vous pouvez décocher cette case pour effacer les informations enregistrées sur cet appareil.
            </span>
          </span>
        </label>
        <label className="grid gap-1 text-sm sm:col-span-2">
          Note (facultatif)
          <textarea
            name="customer_note"
            maxLength={1000}
            rows={3}
            className="rounded border bg-background p-3"
          />
        </label>
      </div>
    </section>
  );
}
