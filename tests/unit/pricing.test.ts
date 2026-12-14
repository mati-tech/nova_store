import { describe, it, expect } from "vitest";
import {
  lineTotalCents,
  subtotalCents,
  computeOrderTotals,
  meetsMinimumOrder,
  formatPrice,
} from "@/lib/pricing";

describe("pricing", () => {
  it("computes a piece line total", () => {
    expect(lineTotalCents({ unitPriceCents: 69, quantity: 3, unitType: "piece" })).toBe(207);
  });

  it("computes a weight line total and rounds to the nearest cent", () => {
    // 2.49 €/kg * 0.5 kg = 1.245 € -> 125 cents
    expect(lineTotalCents({ unitPriceCents: 249, quantity: 0.5, unitType: "weight" })).toBe(125);
  });

  it("rejects negative values", () => {
    expect(() => lineTotalCents({ unitPriceCents: -1, quantity: 1, unitType: "piece" })).toThrow();
  });

  it("sums a subtotal across lines", () => {
    const lines = [
      { unitPriceCents: 69, quantity: 2, unitType: "piece" as const },
      { unitPriceCents: 199, quantity: 1, unitType: "piece" as const },
    ];
    expect(subtotalCents(lines)).toBe(337);
  });

  it("adds delivery fee only for delivery orders", () => {
    const lines = [{ unitPriceCents: 1000, quantity: 1, unitType: "piece" as const }];
    expect(computeOrderTotals({ lines, fulfillment: "pickup", deliveryFeeCents: 500 })).toEqual({
      subtotalCents: 1000,
      deliveryFeeCents: 0,
      totalCents: 1000,
    });
    expect(computeOrderTotals({ lines, fulfillment: "delivery", deliveryFeeCents: 500 })).toEqual({
      subtotalCents: 1000,
      deliveryFeeCents: 500,
      totalCents: 1500,
    });
  });

  it("checks minimum order", () => {
    expect(meetsMinimumOrder(1500, 2000)).toBe(false);
    expect(meetsMinimumOrder(2000, 2000)).toBe(true);
  });

  it("formats euro prices in French style", () => {
    // Non-breaking space + comma decimal; assert the numeric parts are present.
    const s = formatPrice(169);
    expect(s).toContain("1,69");
    expect(s).toContain("€");
  });
});
