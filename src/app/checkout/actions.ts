"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getCheckoutClientIp,
  hashCheckoutRateLimitKey,
  normalizeCheckoutPhone,
} from "@/lib/orders/checkout-rate-limit";
import {
  parseCheckoutItems,
  isUuid,
  isUtcIsoTimestamp,
  isValidOptionalEmail,
} from "@/lib/checkout-validation";

export interface CheckoutState {
  error?: string;
}

export async function createGuestOrder(
  _state: CheckoutState,
  f: FormData,
): Promise<CheckoutState> {
  const name = String(f.get("customer_name") ?? "").trim();
  const phone = String(f.get("customer_phone") ?? "").trim();
  const email = String(f.get("customer_email") ?? "").trim();
  const note = String(f.get("customer_note") ?? "").trim();
  const store = String(f.get("store_id") ?? "");
  const slot = String(f.get("slot_start") ?? "");
  const fulfillmentValue = String(f.get("fulfillment") ?? "pickup");
  const deliveryAddress = {
    line1: String(f.get("delivery_line1") ?? "").trim(),
    line2: String(f.get("delivery_line2") ?? "").trim(),
    postcode: String(f.get("delivery_postcode") ?? "").trim(),
    city: String(f.get("delivery_city") ?? "").trim(),
  };

  if (
    name.length < 2 ||
    name.length > 120 ||
    phone.length < 6 ||
    phone.length > 40 ||
    normalizeCheckoutPhone(phone).length < 6
  ) {
    return { error: "Veuillez saisir un nom et un téléphone valides." };
  }
  if (!isValidOptionalEmail(email) || note.length > 1000) {
    return { error: "Certaines informations sont trop longues." };
  }
  if (!isUuid(store) || !isUtcIsoTimestamp(slot) || !["pickup", "delivery"].includes(fulfillmentValue)) {
    return { error: "Choisissez un mode de réception et un créneau valides." };
  }
  const fulfillment = fulfillmentValue as "pickup" | "delivery";
  if (fulfillment === "delivery" && (
    deliveryAddress.line1.length < 3 || deliveryAddress.line1.length > 160 ||
    deliveryAddress.line2.length > 160 ||
    !/^\d{5}$/.test(deliveryAddress.postcode) ||
    deliveryAddress.city.length < 2 || deliveryAddress.city.length > 100
  )) {
    return { error: "Veuillez saisir une adresse de livraison complète en France." };
  }

  let items: { product_id: string; quantity: number }[] | null;
  try {
    items = parseCheckoutItems(JSON.parse(String(f.get("items") ?? "")) as unknown);
  } catch {
    items = null;
  }
  if (!items) {
    return { error: "Le panier est invalide. Vérifiez vos produits." };
  }

  const s = await createClient();
  const { data: shop } = await s
    .from("stores")
    .select("id, offers_pickup, offers_delivery")
    .eq("id", store)
    .eq("is_active", true)
    .maybeSingle();
  if (!shop) return { error: "Ce magasin n'est plus disponible." };
  if (fulfillment === "pickup" && !shop.offers_pickup) {
    return { error: "Le retrait est momentanément indisponible." };
  }
  if (fulfillment === "delivery" && !shop.offers_delivery) {
    return { error: "La livraison est momentanément indisponible." };
  }

  // Checkout writes now run only with the server-only service role client.
  // The migration revokes direct anon/authenticated execution of create_order().
  const serviceSecret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const clientIp = getCheckoutClientIp(await headers());
  if (!serviceSecret || !clientIp) {
    console.error("Checkout security configuration is unavailable");
    return { error: "La validation des commandes est momentanément indisponible." };
  }

  const admin = createAdminClient();
  const ipKey = hashCheckoutRateLimitKey("ip", clientIp, serviceSecret);
  // Count every request against the visitor IP before contacting Turnstile.
  // Phone limits are applied only after a valid challenge so invalid-token spam
  // cannot lock a real customer's phone number out of checkout.
  const ipLimit = await admin.rpc("consume_checkout_rate_limit", {
    p_key_hash: ipKey,
    p_limit: 10,
    p_window_seconds: 900,
  });

  if (ipLimit.error) {
    console.error("Checkout IP rate-limit check failed", ipLimit.error);
    return { error: "La validation des commandes est momentanément indisponible." };
  }
  if (ipLimit.data !== true) {
    return {
      error: "Trop de tentatives de commande. Veuillez patienter avant de réessayer.",
    };
  }

  const turnstileToken = String(f.get("cf-turnstile-response") ?? "");
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY ?? process.env.TURNSTILE_SECRET;
  if (!turnstileSecret || !turnstileToken || turnstileToken.length > 2048) {
    return { error: "Veuillez effectuer la vérification anti-robot avant de commander." };
  }

  try {
    const verificationBody = new URLSearchParams({
      secret: turnstileSecret,
      response: turnstileToken,
      remoteip: clientIp,
    });
    const verificationResponse = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: verificationBody,
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      },
    );
    const verification = (await verificationResponse.json()) as {
      success?: boolean;
      hostname?: string;
      action?: string;
    };
    const expectedHostnames = new Set(
      (process.env.TURNSTILE_HOSTNAMES ?? "")
        .split(",")
        .map((hostname) => hostname.trim().toLowerCase())
        .filter(Boolean),
    );
    const verifiedHostname = verification.hostname?.toLowerCase();

    if (
      !verificationResponse.ok ||
      verification.success !== true ||
      verification.action !== "guest_checkout" ||
      !verifiedHostname ||
      !expectedHostnames.has(verifiedHostname)
    ) {
      return { error: "La vérification anti-robot a échoué. Réessayez." };
    }
  } catch (verificationError) {
    console.error("Turnstile verification unavailable", verificationError);
    return { error: "La vérification anti-robot est momentanément indisponible." };
  }

  const phoneKey = hashCheckoutRateLimitKey(
    "phone",
    normalizeCheckoutPhone(phone),
    serviceSecret,
  );
  const phoneLimit = await admin.rpc("consume_checkout_rate_limit", {
    p_key_hash: phoneKey,
    p_limit: 3,
    p_window_seconds: 86400,
  });

  if (phoneLimit.error) {
    console.error("Checkout phone rate-limit check failed", phoneLimit.error);
    return { error: "La validation des commandes est momentanément indisponible." };
  }
  if (phoneLimit.data !== true) {
    return {
      error: "Trop de tentatives pour ce numéro. Veuillez patienter avant de réessayer.",
    };
  }

  const { data, error } = await admin.rpc("create_order", {
    p_store_id: store,
    p_fulfillment: fulfillment,
    p_payment_method: "pay_at_store",
    p_customer_name: name,
    p_customer_phone: phone,
    p_customer_email: email,
    p_customer_note: note,
    p_slot_start: new Date(slot).toISOString(),
    p_delivery_address: fulfillment === "delivery" ? deliveryAddress : null,
    p_items: items,
  });

  if (error || !data?.[0]) {
    const message = error?.message ?? "";
    if (message.includes("SLOT_FULL")) {
      return { error: "Ce créneau est complet. Choisissez-en un autre." };
    }
    if (
      ["SLOT_TOO_SOON", "INVALID_SLOT_ALIGNMENT", "OUTSIDE_OPENING_HOURS", "STORE_CLOSED", "DELIVERY_CLOSED", "OUTSIDE_DELIVERY_HOURS", "SLOT_REQUIRED"].some(
        (code) => message.includes(code),
      )
    ) {
      return { error: "Ce créneau n'est plus disponible." };
    }
    if (message.includes("OUT_OF_STOCK") || message.includes("PRODUCT_UNAVAILABLE")) {
      return { error: "Un produit n'est plus disponible. Actualisez votre panier." };
    }
    if (message.includes("PICKUP_UNAVAILABLE") || message.includes("STORE_UNAVAILABLE")) {
      return { error: "Le retrait est momentanément indisponible." };
    }
    if (message.includes("DELIVERY_UNAVAILABLE") || message.includes("DELIVERY_SCHEDULE_NOT_CONFIGURED") || message.includes("INVALID_DELIVERY")) {
      return { error: "La livraison est indisponible ou l'adresse est invalide. Vérifiez vos informations." };
    }
    if (message.includes("BELOW_MINIMUM_ORDER")) {
      return { error: "Le montant minimum pour la livraison n'est pas atteint." };
    }
    console.error("create_order failed", error?.message);
    return { error: "Impossible de valider la commande. Réessayez." };
  }

  redirect(`/order-confirmation?number=${data[0].order_number}`);
}
