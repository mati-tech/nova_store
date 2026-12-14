/**
 * Pricing calculations for Nova Market.
 *
 * All money is handled as integer cents to avoid floating-point rounding bugs.
 * These are pure functions so they can be unit-tested and reused on both the
 * client (for display) and the server (as the source of truth at checkout).
 *
 * The server ALWAYS recomputes totals from DB prices — never trust the client.
 */

export type UnitType = "piece" | "weight";

export interface CartLineInput {
  /** Price per unit (per piece, or per kg for weight products), in cents. */
  unitPriceCents: number;
  /** For "piece": number of items. For "weight": quantity in kg (e.g. 0.5). */
  quantity: number;
  unitType: UnitType;
}

export interface OrderTotals {
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
}

/** Compute a single line total in cents, rounded to the nearest cent. */
export function lineTotalCents(line: CartLineInput): number {
  if (line.unitPriceCents < 0 || line.quantity < 0) {
    throw new Error("Price and quantity must be non-negative");
  }
  return Math.round(line.unitPriceCents * line.quantity);
}

/** Sum all line totals into a subtotal, in cents. */
export function subtotalCents(lines: CartLineInput[]): number {
  return lines.reduce((sum, line) => sum + lineTotalCents(line), 0);
}

/**
 * Compute the full order totals.
 * Delivery fee is added only for delivery orders; pickup is always free.
 */
export function computeOrderTotals(params: {
  lines: CartLineInput[];
  fulfillment: "pickup" | "delivery";
  deliveryFeeCents?: number;
}): OrderTotals {
  const subtotal = subtotalCents(params.lines);
  const deliveryFee =
    params.fulfillment === "delivery" ? Math.max(0, params.deliveryFeeCents ?? 0) : 0;
  return {
    subtotalCents: subtotal,
    deliveryFeeCents: deliveryFee,
    totalCents: subtotal + deliveryFee,
  };
}

/** Check whether a subtotal meets the zone's minimum order amount. */
export function meetsMinimumOrder(subtotalCents: number, minOrderCents: number): boolean {
  return subtotalCents >= Math.max(0, minOrderCents);
}

/** Format a cents amount as a French-style euro string, e.g. 169 -> "1,69 €". */
export function formatPrice(cents: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}
