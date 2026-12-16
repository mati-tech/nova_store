"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { parseCheckoutItems, isUuid, isUtcIsoTimestamp, isValidOptionalEmail } from "@/lib/checkout-validation";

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

  if (name.length < 2 || name.length > 120 || phone.length < 6 || phone.length > 40) {
    return { error: "Veuillez saisir un nom et un téléphone valides." };
  }
  if (!isValidOptionalEmail(email) || note.length > 1000) {
    return { error: "Certaines informations sont trop longues." };
  }
  if (!isUuid(store) || !isUtcIsoTimestamp(slot)) {
    return { error: "Choisissez un créneau valide." };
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
    .select("id")
    .eq("id", store)
    .eq("is_active", true)
    .maybeSingle();
  if (!shop) return { error: "Ce magasin n'est plus disponible." };

  const { data, error } = await s.rpc("create_order", {
    p_store_id: store,
    p_fulfillment: "pickup",
    p_payment_method: "pay_at_store",
    p_customer_name: name,
    p_customer_phone: phone,
    p_customer_email: email,
    p_customer_note: note,
    p_slot_start: new Date(slot).toISOString(),
    p_delivery_address: null,
    p_items: items,
  });

  if (error || !data?.[0]) {
    const message = error?.message ?? "";
    if (message.includes("SLOT_FULL")) {
      return { error: "Ce créneau est complet. Choisissez-en un autre." };
    }
    if (
      ["SLOT_TOO_SOON", "INVALID_SLOT_ALIGNMENT", "OUTSIDE_OPENING_HOURS", "STORE_CLOSED"].some(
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
    console.error("create_order failed", error?.message);
    return { error: "Impossible de valider la commande. Réessayez." };
  }

  redirect(`/order-confirmation?number=${data[0].order_number}`);
}
