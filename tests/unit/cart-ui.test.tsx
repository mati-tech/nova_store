import type { AnchorHTMLAttributes, ImgHTMLAttributes } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AddToCartButton, CartLink, CartProvider, CartPage, ClearCartOnMount } from "@/components/storefront/ordering";

vi.mock("next/image", () => ({
  default: (props: ImgHTMLAttributes<HTMLImageElement>) => <img {...props} />,
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("@/app/checkout/actions", () => ({
  createGuestOrder: vi.fn(),
}));
vi.mock("@/components/storefront/turnstile-field", () => ({
  TurnstileField: () => null,
}));

const savedLine = {
  productId: "550e8400-e29b-41d4-a716-446655440000",
  slug: "eau-minerale",
  name: "Eau minérale",
  priceCents: 125,
  unitType: "piece" as const,
  unitLabel: "bouteille",
  imageUrl: "javascript:alert(1)",
  quantity: 2,
};

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("storefront cart UI", () => {
  it("waits for cart hydration before accepting an add-to-cart click", async () => {
    window.localStorage.setItem("nova-cart", "[]");
    render(
      <CartProvider>
        <AddToCartButton
          product={{
            id: "550e8400-e29b-41d4-a716-446655440000",
            slug: "eau-minerale",
            name: "Eau minérale",
            price_cents: 125,
            unit_type: "piece",
            unit_label: "bouteille",
            image_url: null,
          }}
        />
        <CartPage />
      </CartProvider>,
    );

    const addButton = await screen.findByRole("button", { name: "Ajouter au panier" });
    expect(addButton).toBeEnabled();
    fireEvent.click(addButton);
    await screen.findByText("Eau minérale");
    expect(screen.getByRole("link", { name: "Continuer vers le retrait" })).toHaveAttribute("href", "/checkout");
  });

  it("shows the number of distinct products in the header cart after hydration", async () => {
    const secondLine = {
      ...savedLine,
      productId: "550e8400-e29b-41d4-a716-446655440001",
      slug: "jus-orange",
      name: "Jus d'orange",
    };
    window.localStorage.setItem("nova-cart", JSON.stringify([
      { ...savedLine, imageUrl: null },
      { ...secondLine, imageUrl: null },
    ]));

    render(<CartProvider><CartLink /></CartProvider>);

    expect(await screen.findByRole("link", { name: "Voir le panier (2 produits)" }))
      .toHaveAttribute("href", "/cart");
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("renders a checkout navigation link after cart hydration", async () => {
    window.localStorage.setItem("nova-cart", JSON.stringify([{ ...savedLine, imageUrl: null }]));
    render(<CartProvider><CartPage /></CartProvider>);

    const continueLink = await screen.findByRole("link", { name: "Continuer vers le retrait" });
    expect(continueLink).toHaveAttribute("href", "/checkout");
    expect(screen.getByText("Eau minérale")).toBeInTheDocument();
  });

  it("drops unsafe image values and keeps valid cart items usable", async () => {
    window.localStorage.setItem("nova-cart", JSON.stringify([savedLine]));
    render(<CartProvider><CartPage /></CartProvider>);

    await screen.findByRole("link", { name: "Continuer vers le retrait" });
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("Eau minérale")).toBeInTheDocument();
  });

  it("clears only after cart hydration on the confirmation page", async () => {
    window.localStorage.setItem("nova-cart", JSON.stringify([{ ...savedLine, imageUrl: null }]));
    render(<CartProvider><><ClearCartOnMount /><CartPage /></></CartProvider>);

    await waitFor(() => {
      expect(screen.getByText("Votre panier est vide")).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(window.localStorage.getItem("nova-cart")).toBe("[]");
    });
  });
});
