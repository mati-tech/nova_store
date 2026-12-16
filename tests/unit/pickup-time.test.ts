import { describe, expect, it } from "vitest";
import { filterAvailablePickupSlots, getValidTimeZone, localDateInTimeZone, localDateTimeToUtc } from "@/lib/storefront/pickup-time";

describe("pickup time conversion", () => {
  it("formats the current local calendar date in the store timezone", () => {
    expect(localDateInTimeZone(new Date("2026-12-16T23:30:00.000Z"), "Europe/Paris")).toBe(
      "2026-12-17",
    );
  });

  it("converts a winter opening time to UTC", () => {
    expect(localDateTimeToUtc("2026-01-15", "09:00", "Europe/Paris")?.toISOString()).toBe(
      "2026-01-15T08:00:00.000Z",
    );
  });

  it("converts a summer opening time to UTC", () => {
    expect(localDateTimeToUtc("2026-07-15", "09:00", "Europe/Paris")?.toISOString()).toBe(
      "2026-07-15T07:00:00.000Z",
    );
  });

  it("rejects a wall-clock time skipped by the spring DST change", () => {
    expect(localDateTimeToUtc("2026-03-29", "02:30", "Europe/Paris")).toBeNull();
  });

  it("resolves the repeated autumn DST time to its earlier occurrence", () => {
    expect(localDateTimeToUtc("2026-10-25", "02:30", "Europe/Paris")?.toISOString()).toBe(
      "2026-10-25T00:30:00.000Z",
    );
  });

  it("falls back to the Paris timezone when store metadata is invalid", () => {
    expect(getValidTimeZone("Not/A_Timezone")).toBe("Europe/Paris");
    expect(localDateInTimeZone(new Date("2026-12-16T23:30:00.000Z"), "Not/A_Timezone")).toBe("2026-12-17");
    expect(localDateTimeToUtc("2026-01-15", "09:00", "Not/A_Timezone")?.toISOString()).toBe("2026-01-15T08:00:00.000Z");
  });

  it("rejects invalid dates and times", () => {
    expect(localDateTimeToUtc("2026-02-30", "09:00", "Europe/Paris")).toBeNull();
    expect(localDateTimeToUtc("2026-02-10", "24:00", "Europe/Paris")).toBeNull();
  });
});


describe("pickup slot capacity filtering", () => {
  const slots = [
    { value: "2026-12-17T09:00:00.000Z", label: "09:00" },
    { value: "2026-12-17T09:30:00.000Z", label: "09:30" },
    { value: "2026-12-17T10:00:00.000Z", label: "10:00" },
  ];

  it("hides a slot when active orders reach its configured capacity", () => {
    const reservations = [
      { slot_start: slots[0].value, status: "new" },
      { slot_start: slots[0].value, status: "accepted" },
      { slot_start: slots[1].value, status: "preparing" },
    ];
    expect(filterAvailablePickupSlots(slots, reservations, 2)).toEqual(slots.slice(1));
  });

  it("does not count cancelled or rejected orders against capacity", () => {
    const reservations = [
      { slot_start: slots[0].value, status: "cancelled" },
      { slot_start: slots[0].value, status: "rejected" },
    ];
    expect(filterAvailablePickupSlots(slots, reservations, 1)).toEqual(slots);
  });

  it("fails closed for invalid capacity", () => {
    expect(filterAvailablePickupSlots(slots, [], 0)).toEqual([]);
    expect(filterAvailablePickupSlots(slots, [], 1.5)).toEqual([]);
  });
});
