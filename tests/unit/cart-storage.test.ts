import { describe, expect, it } from "vitest";
import {
  normalizeCartQuantity,
  parseStoredCart,
  safeProductImageUrl,
} from "@/lib/storefront/cart";

const validLine = {
  productId: "550e8400-e29b-41d4-a716-446655440000",
  slug: "eau-minerale",
  name: "Eau minérale",
  priceCents: 125,
  unitType: "piece",
  unitLabel: "bouteille",
  imageUrl: "https://example.supabase.co/storage/v1/object/public/products/water.jpg",
  quantity: 2,
};

describe("cart persistence", () => {
  it("restores valid cart lines and sanitizes unsafe image URLs", () => {
    const lines = parseStoredCart(JSON.stringify([
      validLine,
      { ...validLine, productId: "not-a-uuid" },
      { ...validLine, imageUrl: "javascript:alert(1)" },
    ]));

    expect(lines).toHaveLength(2);
    expect(lines.at(0)?.imageUrl).toBe(validLine.imageUrl);
    expect(lines.at(1)?.imageUrl).toBeNull();
  });

  it("ignores malformed JSON and invalid line data without breaking the basket", () => {
    expect(parseStoredCart("{broken")).toEqual([]);
    expect(parseStoredCart(JSON.stringify([{ ...validLine, quantity: Number.NaN }]))).toEqual([]);
    expect(parseStoredCart(JSON.stringify([{ ...validLine, unitType: "unknown" }]))).toEqual([]);
  });

  it("rejects unsafe and malformed image sources", () => {
    expect(safeProductImageUrl("javascript:alert(1)")).toBeNull();
    expect(safeProductImageUrl("not a url")).toBeNull();
    expect(safeProductImageUrl("//evil.example/image.png")).toBeNull();
    expect(safeProductImageUrl("/images/product.png")).toBe("/images/product.png");
  });

  it("normalizes piece and weight quantities safely", () => {
    expect(normalizeCartQuantity("piece", 2.8)).toBe(2);
    expect(normalizeCartQuantity("weight", 0.33333)).toBe(0.333);
    expect(normalizeCartQuantity("piece", Number.POSITIVE_INFINITY)).toBe(0);
  });
});
