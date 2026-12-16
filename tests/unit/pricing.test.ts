import { describe, expect, it } from "vitest";
import {
  computeOrderTotals,
  formatPrice,
  lineTotalCents,
  meetsMinimumOrder,
  subtotalCents,
  type CartLineInput,
} from "@/lib/pricing";

const piece: CartLineInput = {
  unitPriceCents: 199,
  quantity: 3,
  unitType: "piece",
};

describe("pricing", () => {
  it("calculates piece and weighted line totals", () => {
    expect(lineTotalCents(piece)).toBe(597);
    expect(
      lineTotalCents({ unitPriceCents: 1299, quantity: 0.5, unitType: "weight" })
    ).toBe(650);
  });

  it("rejects negative, non-finite, and fractional piece quantities", () => {
    expect(() => lineTotalCents({ ...piece, quantity: -1 })).toThrow();
    expect(() => lineTotalCents({ ...piece, quantity: Number.NaN })).toThrow();
    expect(() => lineTotalCents({ ...piece, quantity: Number.POSITIVE_INFINITY })).toThrow();
    expect(() => lineTotalCents({ ...piece, quantity: 1.5 })).toThrow();
    expect(() => lineTotalCents({ ...piece, unitPriceCents: 1.5 })).toThrow();
    expect(() => lineTotalCents({ ...piece, unitPriceCents: -1 })).toThrow();
  });

  it("sums a cart and rejects arithmetic overflow", () => {
    expect(subtotalCents([piece, piece])).toBe(1194);
    expect(() =>
      subtotalCents([{ unitPriceCents: Number.MAX_SAFE_INTEGER, quantity: 2, unitType: "piece" }])
    ).toThrow();
  });

  it("keeps pickup free and applies only a valid delivery fee", () => {
    expect(
      computeOrderTotals({ lines: [piece], fulfillment: "pickup", deliveryFeeCents: 499 })
    ).toEqual({ subtotalCents: 597, deliveryFeeCents: 0, totalCents: 597 });
    expect(
      computeOrderTotals({ lines: [piece], fulfillment: "delivery", deliveryFeeCents: 499 })
    ).toEqual({ subtotalCents: 597, deliveryFeeCents: 499, totalCents: 1096 });
    expect(() =>
      computeOrderTotals({ lines: [piece], fulfillment: "delivery", deliveryFeeCents: -1 })
    ).toThrow();
  });

  it("rejects an unsupported fulfillment method at runtime", () => {
    expect(() =>
      computeOrderTotals({
        lines: [piece],
        fulfillment: "courier" as "pickup",
      })
    ).toThrow();
  });

  it("validates minimum order values", () => {
    expect(meetsMinimumOrder(1000, 1000)).toBe(true);
    expect(meetsMinimumOrder(999, 1000)).toBe(false);
    expect(() => meetsMinimumOrder(-1, 1000)).toThrow();
  });

  it("formats cents as French euros", () => {
    expect(formatPrice(169)).toMatch(/1,69\s*€/);
    expect(() => formatPrice(Number.NaN)).toThrow();
  });
});
