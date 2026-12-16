import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TurnstileField } from "@/components/storefront/turnstile-field";

vi.mock("next/script", () => ({
  default: ({ onReady }: { onReady?: () => void }) => {
    if (onReady) queueMicrotask(onReady);
    return null;
  },
}));

describe("TurnstileField", () => {
  it("includes the server-submitted token field", () => {
    render(<TurnstileField siteKey="test-site-key" />);
    expect(screen.getByRole("textbox", { hidden: true })).toBeDefined();
  });
});
