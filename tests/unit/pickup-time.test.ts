import { describe, expect, it } from "vitest";
import { getValidTimeZone, localDateInTimeZone, localDateTimeToUtc } from "@/lib/storefront/pickup-time";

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
