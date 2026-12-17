"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "nova-customer-details-v1";

type CustomerDetails = {
  name: string;
  phone: string;
  email: string;
};

const emptyDetails: CustomerDetails = { name: "", phone: "", email: "" };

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
      record.name.length > 120 ||
      record.phone.length > 40 ||
      record.email.length > 254
    ) {
      return null;
    }
    return { name: record.name, phone: record.phone, email: record.email };
  } catch {
    return null;
  }
}

export function RememberedCustomerDetails() {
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
        <label className="flex items-start gap-2 text-sm sm:col-span-2">
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
            className="mt-0.5 h-4 w-4 accent-primary"
          />
          <span>
            Enregistrer mes coordonnées sur cet appareil pour mes prochaines commandes.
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
