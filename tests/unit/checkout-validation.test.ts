import { describe, expect, it } from "vitest";
import { isUtcIsoTimestamp, isUuid, parseCheckoutItems, isValidOptionalEmail } from "@/lib/checkout-validation";

const productA = "123e4567-e89b-12d3-a456-426614174000";
const productB = "123e4567-e89b-12d3-a456-426614174001";

describe("checkout input validation", () => {
  it("accepts canonical UUIDs and rejects malformed UUIDs", () => {
    expect(isUuid(productA)).toBe(true);
    expect(isUuid("123e4567----12d3-a456-426614174000")).toBe(false);
  });

  it("validates optional email addresses", () => {
    expect(isValidOptionalEmail("")).toBe(true);
    expect(isValidOptionalEmail("client@example.fr")).toBe(true);
    expect(isValidOptionalEmail("not-an-email")).toBe(false);
  });

  it("accepts only UTC ISO timestamps", () => {
    expect(isUtcIsoTimestamp("2026-12-16T12:30:00.000Z")).toBe(true);
    expect(isUtcIsoTimestamp("tomorrow")).toBe(false);
    expect(isUtcIsoTimestamp("2026-12-16 12:30:00")).toBe(false);
    expect(isUtcIsoTimestamp("2026-02-30T12:30:00.000Z")).toBe(false);
  });

  it("rejects empty carts and non-object entries", () => {
    expect(parseCheckoutItems([])).toBeNull();
    expect(parseCheckoutItems([null])).toBeNull();
  });

  it("rejects malformed IDs, non-numeric quantities and precision beyond milligrams", () => {
    expect(parseCheckoutItems([{ product_id: "bad", quantity: 1 }])).toBeNull();
    expect(parseCheckoutItems([{ product_id: productA, quantity: "1" }])).toBeNull();
    expect(parseCheckoutItems([{ product_id: productA, quantity: 0.0001 }])).toBeNull();
  });

  it("rejects invalid and excessive quantities", () => {
    expect(parseCheckoutItems([{ product_id: productA, quantity: 0 }])).toBeNull();
    expect(parseCheckoutItems([{ product_id: productA, quantity: 10001 }])).toBeNull();
    expect(parseCheckoutItems([{ product_id: productA, quantity: 1.2345 }])).toBeNull();
  });

  it("combines duplicate product IDs before sending the RPC payload", () => {
    expect(
      parseCheckoutItems([
        { product_id: productA, quantity: 0.5 },
        { product_id: productA.toUpperCase(), quantity: 1 },
        { product_id: productB, quantity: 2 },
      ]),
    ).toEqual([
      { product_id: productA, quantity: 1.5 },
      { product_id: productB, quantity: 2 },
    ]);
  });

  it("rounds aggregated fractional quantities to the database precision", () => {
    expect(
      parseCheckoutItems([
        { product_id: productA, quantity: 0.1 },
        { product_id: productA, quantity: 0.2 },
      ]),
    ).toEqual([{ product_id: productA, quantity: 0.3 }]);
  });

  it("rejects duplicate quantities that exceed the maximum", () => {
    expect(
      parseCheckoutItems([
        { product_id: productA, quantity: 6000 },
        { product_id: productA, quantity: 5000 },
      ]),
    ).toBeNull();
  });
});
