import { createHmac } from "node:crypto";
import { isIP } from "node:net";

export function getCheckoutClientIp(
  requestHeaders: Headers,
  nodeEnv: string | undefined = process.env.NODE_ENV,
): string | null {
  // Render documents that the first x-forwarded-for entry is the originating client IP.
  const forwardedFor = requestHeaders.get("x-forwarded-for");
  const candidate = forwardedFor?.split(",")[0]?.trim();
  if (candidate && isIP(candidate)) return candidate;

  // Local development has no reverse proxy. Production fails closed if ingress
  // metadata is missing or malformed rather than grouping all customers together.
  return nodeEnv === "production" ? null : "127.0.0.1";
}

export function hashCheckoutRateLimitKey(
  scope: "ip" | "phone",
  value: string,
  secret: string,
): string {
  return createHmac("sha256", secret).update(`nova-checkout:${scope}:${value}`).digest("hex");
}

export function normalizeCheckoutPhone(phone: string): string {
  return phone.replace(/\D/g, "");
}
