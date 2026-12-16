const UUID_PATTERN = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const UTC_ISO_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export function isValidOptionalEmail(value: string): boolean {
  return value === "" || (value.length <= 254 && /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(value));
}

export function isUtcIsoTimestamp(value: string): boolean {
  return (
    UTC_ISO_PATTERN.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value
  );
}

export function parseCheckoutItems(
  value: unknown,
): { product_id: string; quantity: number }[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 100) return null;

  const quantities = new Map<string, number>();
  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const record = item as Record<string, unknown>;
    const id = record.product_id;
    const quantity = record.quantity;

    if (
      typeof id !== "string" ||
      !isUuid(id) ||
      typeof quantity !== "number" ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      quantity > 10000 ||
      Math.abs(quantity * 1000 - Math.round(quantity * 1000)) > 1e-8
    ) {
      return null;
    }

    const normalizedId = id.toLowerCase();
    const combined = Math.round(((quantities.get(normalizedId) ?? 0) + quantity) * 1000) / 1000;
    if (combined > 10000) return null;
    quantities.set(normalizedId, combined);
  }

  return [...quantities].map(([product_id, quantity]) => ({ product_id, quantity }));
}
