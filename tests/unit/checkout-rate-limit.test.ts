import { describe, expect, it } from "vitest";
import {
  getCheckoutClientIp,
  hashCheckoutRateLimitKey,
  normalizeCheckoutPhone,
} from "@/lib/orders/checkout-rate-limit";

describe("checkout rate-limit identity", () => {
  it("uses the first forwarded IP supplied by Render", () => {
    expect(
      getCheckoutClientIp(new Headers({ "x-forwarded-for": "203.0.113.8, 10.0.0.1" }), "production"),
    ).toBe("203.0.113.8");
  });

  it("rejects malformed or missing production client IP metadata", () => {
    expect(getCheckoutClientIp(new Headers(), "production")).toBeNull();
    expect(
      getCheckoutClientIp(new Headers({ "x-forwarded-for": "not-an-ip, 10.0.0.1" }), "production"),
    ).toBeNull();
  });

  it("uses loopback only in local development", () => {
    expect(getCheckoutClientIp(new Headers(), "development")).toBe("127.0.0.1");
  });

  it("creates deterministic, scope-separated HMAC keys without storing raw identifiers", () => {
    const ip = hashCheckoutRateLimitKey("ip", "203.0.113.8", "server-secret");
    expect(ip).toMatch(/^[a-f0-9]{64}$/);
    expect(hashCheckoutRateLimitKey("ip", "203.0.113.8", "server-secret")).toBe(ip);
    expect(hashCheckoutRateLimitKey("phone", "2030", "server-secret")).not.toBe(ip);
    expect(hashCheckoutRateLimitKey("ip", "203.0.113.8", "different-secret")).not.toBe(ip);
  });

  it("normalizes phone formatting before rate limiting", () => {
    expect(normalizeCheckoutPhone("+33 (0)6 12-34-56-78")).toBe("330612345678");
  });
});
