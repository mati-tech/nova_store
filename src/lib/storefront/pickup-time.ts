const dateTimeFormatterCache = new Map<string, Intl.DateTimeFormat>();
const dateFormatterCache = new Map<string, Intl.DateTimeFormat>();
const validTimeZoneCache = new Map<string, string>();

function dateTimeFormatter(timeZone: string) {
  let formatter = dateTimeFormatterCache.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    dateTimeFormatterCache.set(timeZone, formatter);
  }
  return formatter;
}

function dateFormatter(timeZone: string) {
  let formatter = dateFormatterCache.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    dateFormatterCache.set(timeZone, formatter);
  }
  return formatter;
}

export function getValidTimeZone(
  value: string | null | undefined,
  fallback = "Europe/Paris",
): string {
  const cacheKey = `${value ?? ""}|${fallback}`;
  const cached = validTimeZoneCache.get(cacheKey);
  if (cached) return cached;

  for (const candidate of [value, fallback, "UTC"]) {
    if (!candidate) continue;
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: candidate }).format(new Date(0));
      validTimeZoneCache.set(cacheKey, candidate);
      return candidate;
    } catch {
      // Try the configured fallback; invalid store metadata must not crash checkout.
    }
  }
  validTimeZoneCache.set(cacheKey, "UTC");
  return "UTC";
}

function partsInTimeZone(date: Date, timeZone: string) {
  const parts = dateTimeFormatter(timeZone).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);

  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
    second: get("second"),
  };
}

export function localDateInTimeZone(date: Date, timeZone: string): string {
  const resolvedTimeZone = getValidTimeZone(timeZone);
  const parts = dateFormatter(resolvedTimeZone).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${get("year")}-${get("month")}-${get("day")}`;
}

/**
 * Converts a wall-clock pickup time to UTC. Non-existent local times during
 * the spring DST jump return null. Ambiguous autumn times resolve to the
 * earlier occurrence so a displayed slot always maps to one stable instant.
 */
export function localDateTimeToUtc(
  date: string,
  time: string,
  timeZone: string,
): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
    return null;
  }

  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  const day = Number(date.slice(8, 10));
  const hour = Number(time.slice(0, 2));
  const minute = Number(time.slice(3, 5));
  const naiveUtc = Date.UTC(year, month - 1, day, hour, minute);
  const checkDate = new Date(naiveUtc);
  if (
    checkDate.getUTCFullYear() !== year ||
    checkDate.getUTCMonth() + 1 !== month ||
    checkDate.getUTCDate() !== day ||
    hour > 23 ||
    minute > 59
  ) {
    return null;
  }

  const resolvedTimeZone = getValidTimeZone(timeZone);
  const candidates = new Set<number>();
  for (const offsetHours of [-36, -24, -12, 0, 12, 24, 36]) {
    const sample = new Date(naiveUtc + offsetHours * 60 * 60 * 1000);
    const local = partsInTimeZone(sample, resolvedTimeZone);
    const representedAsUtc = Date.UTC(
      local.year,
      local.month - 1,
      local.day,
      local.hour,
      local.minute,
      local.second,
    );
    const offset = representedAsUtc - sample.getTime();
    const candidate = naiveUtc - offset;
    const actual = partsInTimeZone(new Date(candidate), resolvedTimeZone);

    if (
      actual.year === year &&
      actual.month === month &&
      actual.day === day &&
      actual.hour === hour &&
      actual.minute === minute &&
      actual.second === 0
    ) {
      candidates.add(candidate);
    }
  }

  const earliest = [...candidates].sort((a, b) => a - b)[0];
  return earliest === undefined ? null : new Date(earliest);
}


export interface PickupSlotOption {
  value: string;
  label: string;
}

export interface PickupSlotReservation {
  slot_start: string | null;
  status: string;
}

/**
 * Hides full pickup slots from the customer UI. The database order function
 * still performs the authoritative capacity check while creating the order.
 */
export function filterAvailablePickupSlots(
  slots: PickupSlotOption[],
  reservations: PickupSlotReservation[],
  maxOrdersPerSlot: number,
): PickupSlotOption[] {
  if (!Number.isSafeInteger(maxOrdersPerSlot) || maxOrdersPerSlot < 1) return [];

  const counts = new Map<string, number>();
  for (const reservation of reservations) {
    if (
      !reservation.slot_start ||
      reservation.status === "cancelled" ||
      reservation.status === "rejected"
    ) {
      continue;
    }
    counts.set(reservation.slot_start, (counts.get(reservation.slot_start) ?? 0) + 1);
  }

  return slots.filter((slot) => (counts.get(slot.value) ?? 0) < maxOrdersPerSlot);
}
