export type CartLine = {
  productId: string;
  slug: string;
  name: string;
  priceCents: number;
  unitType: "piece" | "weight";
  unitLabel: string | null;
  imageUrl: string | null;
  quantity: number;
};

const UUID_PATTERN = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export function safeProductImageUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length === 0 || value.length > 2048) return null;
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) return value;

  try {
    const url = new URL(value);
    if (url.protocol === "https:") return url.toString();
    if (
      url.protocol === "http:" &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1")
    ) {
      return url.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function isCartLine(value: unknown): value is CartLine {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const line = value as Record<string, unknown>;
  return (
    typeof line.productId === "string" &&
    UUID_PATTERN.test(line.productId) &&
    typeof line.slug === "string" &&
    line.slug.length > 0 &&
    line.slug.length <= 200 &&
    typeof line.name === "string" &&
    line.name.trim().length > 0 &&
    line.name.length <= 200 &&
    typeof line.priceCents === "number" &&
    Number.isSafeInteger(line.priceCents) &&
    line.priceCents >= 0 &&
    line.priceCents <= 100_000_000 &&
    (line.unitType === "piece" || line.unitType === "weight") &&
    (line.unitLabel === null ||
      (typeof line.unitLabel === "string" && line.unitLabel.length <= 40)) &&
    (line.imageUrl === null || typeof line.imageUrl === "string") &&
    typeof line.quantity === "number" &&
    Number.isFinite(line.quantity) &&
    line.quantity > 0 &&
    line.quantity <= 10_000 &&
    (line.unitType === "weight"
      ? Math.abs(line.quantity * 1000 - Math.round(line.quantity * 1000)) < 1e-8
      : Number.isInteger(line.quantity))
  );
}

export function parseStoredCart(raw: string | null): CartLine[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isCartLine).map((line) => ({
      ...line,
      imageUrl: safeProductImageUrl(line.imageUrl),
    }));
  } catch {
    return [];
  }
}

export function normalizeCartQuantity(unitType: CartLine["unitType"], quantity: number): number {
  if (!Number.isFinite(quantity) || quantity <= 0) return 0;
  const bounded = Math.min(10_000, quantity);
  if (unitType === "piece") return Math.floor(bounded);
  return Math.round(bounded * 1000) / 1000;
}
