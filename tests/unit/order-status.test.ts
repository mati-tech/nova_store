import { describe, expect, it } from "vitest";
import { getNextOrderStatuses, ORDER_STATUS_LABELS } from "@/lib/orders/status";

describe("order status transitions", () => {
  it("offers only the allowed transitions from a new order", () => {
    expect(getNextOrderStatuses("new")).toEqual(["accepted", "rejected", "cancelled"]);
  });

  it("keeps the preparation flow sequential", () => {
    expect(getNextOrderStatuses("accepted")).toEqual(["preparing", "cancelled"]);
    expect(getNextOrderStatuses("preparing")).toEqual(["ready", "cancelled"]);
    expect(getNextOrderStatuses("ready")).toEqual(["completed", "cancelled"]);
  });

  it("does not offer transitions from terminal states", () => {
    expect(getNextOrderStatuses("completed")).toEqual([]);
    expect(getNextOrderStatuses("cancelled")).toEqual([]);
    expect(getNextOrderStatuses("rejected")).toEqual([]);
  });

  it("has a French label for every status", () => {
    expect(Object.keys(ORDER_STATUS_LABELS)).toEqual([
      "new",
      "accepted",
      "preparing",
      "ready",
      "completed",
      "cancelled",
      "rejected",
    ]);
  });
});
