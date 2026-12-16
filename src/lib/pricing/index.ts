/**
 * Pure pricing rules for Nova Market.
 *
 * Money is represented as integer cents. The server must load current product
 * prices and recompute totals; values submitted by a browser are never trusted.
 */

export type UnitType = "piece" | "weight";

export interface CartLineInput {
  /** Price per item, or per kilogram for weighted products, in cents. */
  unitPriceCents: number;
  /** Item count, or fractional kilograms for weighted products. */
  quantity: number;
  unitType: UnitType;
}

export interface OrderTotals {
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
}

function assertValidLine(line: CartLineInput): void {
  if (!Number.isSafeInteger(line.unitPriceCents) || line.unitPriceCents < 0) {
    throw new Error("Unit price must be a non-negative safe integer in cents");
  }

  if (!Number.isFinite(line.quantity) || line.quantity < 0) {
    throw new Error("Quantity must be a finite non-negative number");
  }

  if (line.unitType === "piece" && !Number.isSafeInteger(line.quantity)) {
    throw new Error("Piece quantities must be whole numbers");
  }

  if (line.unitType !== "piece" && line.unitType !== "weight") {
    throw new Error("Unsupported unit type");
  }
}

/** Compute one line total, rounding weighted products to the nearest cent. */
export function lineTotalCents(line: CartLineInput): number {
  assertValidLine(line);
  const total = Math.round(line.unitPriceCents * line.quantity);

  if (!Number.isSafeInteger(total)) {
    throw new Error("Line total exceeds the supported money range");
  }

  return total;
}

/** Sum line totals and reject arithmetic overflow. */
export function subtotalCents(lines: CartLineInput[]): number {
  const subtotal = lines.reduce((sum, line) => sum + lineTotalCents(line), 0);

  if (!Number.isSafeInteger(subtotal)) {
    throw new Error("Subtotal exceeds the supported money range");
  }

  return subtotal;
}

/** Pickup is free. Delivery fees are supplied by trusted server configuration. */
export function computeOrderTotals(params: {
  lines: CartLineInput[];
  fulfillment: "pickup" | "delivery";
  deliveryFeeCents?: number;
}): OrderTotals {
  if (params.fulfillment !== "pickup" && params.fulfillment !== "delivery") {
    throw new Error("Unsupported fulfillment method");
  }

  const subtotal = subtotalCents(params.lines);
  const fee = params.deliveryFeeCents ?? 0;

  if (!Number.isSafeInteger(fee) || fee < 0) {
    throw new Error("Delivery fee must be a non-negative safe integer in cents");
  }

  const deliveryFee = params.fulfillment === "delivery" ? fee : 0;
  const total = subtotal + deliveryFee;

  if (!Number.isSafeInteger(total)) {
    throw new Error("Order total exceeds the supported money range");
  }

  return {
    subtotalCents: subtotal,
    deliveryFeeCents: deliveryFee,
    totalCents: total,
  };
}

/** Check whether a subtotal meets a configured minimum order amount. */
export function meetsMinimumOrder(subtotal: number, minimum: number): boolean {
  if (!Number.isSafeInteger(subtotal) || subtotal < 0) {
    throw new Error("Subtotal must be a non-negative safe integer in cents");
  }
  if (!Number.isSafeInteger(minimum) || minimum < 0) {
    throw new Error("Minimum order must be a non-negative safe integer in cents");
  }
  return subtotal >= minimum;
}

/** Format cents using French euro conventions. */
export function formatPrice(cents: number): string {
  if (!Number.isSafeInteger(cents)) {
    throw new Error("Price must be a safe integer in cents");
  }
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}
