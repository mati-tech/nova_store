"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { useActionState } from "react";
import { ArrowRight, Check, ImageOff, Minus, Plus, ShoppingBasket, Trash2 } from "lucide-react";
import { formatPrice } from "@/lib/pricing";
import { createGuestOrder, type CheckoutState } from "@/app/checkout/actions";
import { TurnstileField } from "@/components/storefront/turnstile-field";
import { RememberedCustomerDetails } from "@/components/storefront/remembered-customer-details";
import {
  normalizeCartQuantity,
  parseStoredCart,
  safeProductImageUrl,
  type CartLine,
} from "@/lib/storefront/cart";

type NewCartLine = Omit<CartLine, "quantity">;
type CartContextValue = {
  items: CartLine[];
  ready: boolean;
  add: (product: NewCartLine) => void;
  qty: (id: string, quantity: number) => void;
  remove: (id: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "nova-cart";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setItems(parseStoredCart(window.localStorage.getItem(STORAGE_KEY)));
    } catch {
      setItems([]);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // The cart remains usable for this page session when browser storage is blocked/full.
    }
  }, [items, ready]);

  const add = useCallback((product: NewCartLine) => {
    if (
      !product.productId ||
      !product.slug ||
      !product.name?.trim() ||
      !Number.isSafeInteger(product.priceCents) ||
      product.priceCents < 0 ||
      (product.unitType !== "piece" && product.unitType !== "weight")
    ) {
      return;
    }

    const safeProduct = {
      ...product,
      imageUrl: safeProductImageUrl(product.imageUrl),
    };

    setItems((current) => {
      const existing = current.find((line) => line.productId === safeProduct.productId);
      if (existing) {
        return current.map((line) =>
          line.productId === safeProduct.productId
            ? {
                ...line,
                quantity: normalizeCartQuantity(
                  line.unitType,
                  line.quantity + (line.unitType === "weight" ? 0.1 : 1),
                ),
              }
            : line,
        );
      }
      return [...current, { ...safeProduct, quantity: 1 }];
    });
  }, []);

  const qty = useCallback((id: string, quantity: number) => {
    setItems((current) =>
      current.flatMap((line) => {
        if (line.productId !== id) return [line];
        const next = normalizeCartQuantity(line.unitType, quantity);
        return next > 0 ? [{ ...line, quantity: next }] : [];
      }),
    );
  }, []);

  const remove = useCallback((id: string) => {
    setItems((current) => current.filter((line) => line.productId !== id));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({ items, ready, add, qty, remove, clear }),
    [items, ready, add, qty, remove, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("CartProvider missing");
  return value;
}

export function CartLink() {
  const { items, ready } = useCart();
  const productCount = items.length;
  const label = ready
    ? `Voir le panier${productCount ? ` (${productCount} produit${productCount > 1 ? "s" : ""})` : ""}`
    : "Voir le panier";

  return (
    <Link
      href="/cart"
      aria-label={label}
      aria-busy={!ready}
      className="relative inline-flex h-10 items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-secondary"
    >
      <ShoppingBasket className="h-4 w-4" />
      <span className="hidden sm:inline">Panier</span>
      {ready && productCount > 0 ? (
        <span
          aria-hidden="true"
          className="absolute -right-2 -top-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-accent-foreground shadow-sm"
        >
          {productCount}
        </span>
      ) : null}
    </Link>
  );
}

export function AddToCartButton({
  product,
}: {
  product: {
    id: string;
    slug: string;
    name: string;
    price_cents: number;
    unit_type: "piece" | "weight";
    unit_label: string | null;
    image_url: string | null;
  };
}) {
  const { add, ready } = useCart();
  const [added, setAdded] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timeout.current) clearTimeout(timeout.current);
  }, []);

  return (
    <button
      type="button"
      disabled={!ready}
      onClick={() => {
        add({
          productId: product.id,
          slug: product.slug,
          name: product.name,
          priceCents: product.price_cents,
          unitType: product.unit_type,
          unitLabel: product.unit_label,
          imageUrl: product.image_url,
        });
        setAdded(true);
        if (timeout.current) clearTimeout(timeout.current);
        timeout.current = setTimeout(() => setAdded(false), 1200);
      }}
      className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
    >
      {added ? <Check className="h-4 w-4" /> : <ShoppingBasket className="h-4 w-4" />}
      {added ? "Ajouté" : ready ? "Ajouter au panier" : "Chargement…"}
    </button>
  );
}

export function CartPage() {
  const { items, ready, qty, remove } = useCart();
  const total = items.reduce((sum, item) => sum + Math.round(item.priceCents * item.quantity), 0);

  if (!ready) return <div className="container py-16 text-center">Chargement…</div>;

  if (!items.length) {
    return (
      <section className="container py-16 sm:py-24">
        <div className="mx-auto max-w-lg rounded-3xl border bg-card px-6 py-12 text-center shadow-sm">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary text-primary">
            <ShoppingBasket className="h-8 w-8" />
          </span>
          <h1 className="mt-5 text-2xl font-extrabold">Votre panier est vide</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Découvrez les rayons de Nova Market et ajoutez vos produits préférés.
          </p>
          <Link href="/" className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground transition hover:bg-primary/90">
            Découvrir les produits <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="container grid gap-6 py-8 sm:py-10 lg:grid-cols-[1fr_360px] lg:gap-8">
      <div>
        <Link href="/" className="text-sm font-semibold text-primary hover:underline">← Continuer mes achats</Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Votre sélection</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Mon panier</h1>
          </div>
          <span className="text-sm text-muted-foreground">Articles dans votre panier : {items.length}</span>
        </div>
        <div className="mt-5 divide-y overflow-hidden rounded-2xl border bg-card">
          {items.map((item) => {
            const step = item.unitType === "weight" ? 0.1 : 1;
            return (
              <div key={item.productId} className="flex items-center gap-3 p-4">
                <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#eef4e8] to-[#f8e6d1] sm:h-20 sm:w-20">
                  {item.imageUrl ? (
                    <Image src={item.imageUrl} alt="" fill sizes="80px" className="object-cover" unoptimized />
                  ) : (
                    <ImageOff className="h-6 w-6 text-primary/65" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{item.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatPrice(item.priceCents)} / {item.unitLabel ?? (item.unitType === "weight" ? "kg" : "pièce")}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={"Diminuer " + item.name}
                      onClick={() => qty(item.productId, Math.max(item.unitType === "weight" ? 0.1 : 1, item.quantity - step))}
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span>{item.quantity.toLocaleString("fr-FR", { maximumFractionDigits: 3 })}</span>
                    <button
                      type="button"
                      aria-label={"Augmenter " + item.name}
                      onClick={() => qty(item.productId, item.quantity + step)}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={"Supprimer " + item.name}
                      onClick={() => remove(item.productId)}
                      className="ml-2 text-xs text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <strong>{formatPrice(Math.round(item.priceCents * item.quantity))}</strong>
              </div>
            );
          })}
        </div>
      </div>
      <aside className="h-fit rounded-2xl border bg-card p-5 shadow-sm lg:sticky lg:top-6">
        <h2 className="text-lg font-extrabold">Résumé de la commande</h2>
        <p className="mt-5 flex items-center justify-between border-t pt-4">
          <span className="text-sm text-muted-foreground">Total estimé</span>
          <strong className="text-xl font-extrabold text-primary">{formatPrice(total)}</strong>
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Prix et stocks revérifiés lors de la validation.
        </p>
        <Link
          href="/checkout"
          prefetch={false}
          className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-center font-bold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Continuer vers le retrait <ArrowRight className="h-4 w-4" />
        </Link>
      </aside>
    </section>
  );
}

const initialCheckoutState: CheckoutState = {};

export function CheckoutForm({
  storeId,
  slots,
  pickupEnabled,
  deliveryEnabled,
  deliveryFeeCents,
  minDeliveryOrderCents,
  turnstileSiteKey,
}: {
  storeId: string;
  slots: { value: string; label: string }[];
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  deliveryFeeCents: number;
  minDeliveryOrderCents: number;
  turnstileSiteKey: string;
}) {
  const [state, action, pending] = useActionState(createGuestOrder, initialCheckoutState);
  const [fulfillment, setFulfillment] = useState<"pickup" | "delivery">(pickupEnabled ? "pickup" : "delivery");
  const { items, ready } = useCart();
  const total = items.reduce((sum, item) => sum + Math.round(item.priceCents * item.quantity), 0);

  if (!ready) return <p>Chargement du panier…</p>;
  if (!items.length) {
    return (
      <p>
        Votre panier est vide. <Link href="/">Retour à la boutique</Link>
      </p>
    );
  }
  if (!turnstileSiteKey) {
    return (
      <p role="alert" className="rounded-xl border p-5 text-sm">
        La validation sécurisée des commandes n’est pas encore configurée. Veuillez réessayer plus tard.
      </p>
    );
  }

  const serializedItems = JSON.stringify(
    items.map((item) => ({ product_id: item.productId, quantity: item.quantity })),
  );

  return (
    <form action={action} className="grid gap-7 lg:grid-cols-[1fr_340px]">
      <input type="hidden" name="store_id" value={storeId} />
      <input type="hidden" name="items" value={serializedItems} />
      <input type="hidden" name="fulfillment" value={fulfillment} />
      <div className="space-y-6">
        <RememberedCustomerDetails />
        <section className="rounded-xl border p-5">
          <h2 className="font-bold">Mode de réception</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {pickupEnabled ? (
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm">
                <input type="radio" name="fulfillment_choice" checked={fulfillment === "pickup"} onChange={() => setFulfillment("pickup")} className="mt-1" />
                <span><strong className="block">Retrait Click & Collect</strong><span className="text-muted-foreground">Récupérez votre commande en magasin.</span></span>
              </label>
            ) : null}
            {deliveryEnabled ? (
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm">
                <input type="radio" name="fulfillment_choice" checked={fulfillment === "delivery"} onChange={() => setFulfillment("delivery")} className="mt-1" />
                <span><strong className="block">Livraison à domicile</strong><span className="text-muted-foreground">Nous livrons à l'adresse indiquée.</span></span>
              </label>
            ) : null}
          </div>
          {fulfillment === "delivery" ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm sm:col-span-2">Adresse *
                <input name="delivery_line1" required minLength={3} maxLength={160} autoComplete="address-line1" placeholder="Numéro et rue" className="h-11 rounded border bg-background px-3" />
              </label>
              <label className="grid gap-1 text-sm sm:col-span-2">Complément d&apos;adresse
                <input name="delivery_line2" maxLength={160} autoComplete="address-line2" placeholder="Bâtiment, étage, appartement…" className="h-11 rounded border bg-background px-3" />
              </label>
              <label className="grid gap-1 text-sm">Code postal *
                <input name="delivery_postcode" required pattern="[0-9]{5}" minLength={5} maxLength={5} inputMode="numeric" autoComplete="postal-code" placeholder="67300" className="h-11 rounded border bg-background px-3" />
              </label>
              <label className="grid gap-1 text-sm">Ville *
                <input name="delivery_city" required minLength={2} maxLength={100} autoComplete="address-level2" placeholder="Schiltigheim" className="h-11 rounded border bg-background px-3" />
              </label>
              <p className="text-xs text-muted-foreground sm:col-span-2">
                Livraison disponible en France. Frais par défaut : {formatPrice(deliveryFeeCents)} · Minimum de commande : {formatPrice(minDeliveryOrderCents)}. Les tarifs d&apos;une zone personnalisée peuvent être différents.
              </p>
            </div>
          ) : null}
          <label className="mt-4 grid gap-2 text-sm">
            {fulfillment === "delivery" ? "Date et heure de livraison *" : "Date et heure de retrait *"}
            <select name="slot_start" required defaultValue="" className="h-11 rounded border bg-background px-3">
              <option value="" disabled>Choisir un créneau</option>
              {slots.map((slot) => (
                <option key={slot.value} value={slot.value}>{slot.label}</option>
              ))}
            </select>
          </label>
          <p className="mt-2 text-sm text-muted-foreground">
            Paiement à régler {fulfillment === "delivery" ? "à la livraison" : "en magasin"}.
          </p>
        </section>
        {state.error ? (
          <p role="alert" className="rounded border border-destructive/40 p-3 text-sm text-destructive">
            {state.error}
          </p>
        ) : null}
      </div>
      <aside className="h-fit rounded-xl border p-5">
        <h2 className="font-bold">Votre commande</h2>
        {items.map((item) => (
          <p key={item.productId} className="mt-3 flex justify-between gap-2 text-sm">
            <span>{item.name} × {item.quantity}</span>
            <strong>{formatPrice(Math.round(item.priceCents * item.quantity))}</strong>
          </p>
        ))}
        <p className="mt-4 flex justify-between border-t pt-4 font-bold">
          <span>Total estimé</span>
          {formatPrice(total)}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">Le total définitif est calculé par la base de données.</p>
        <button disabled={pending || !slots.length || (!pickupEnabled && !deliveryEnabled)} className="mt-5 w-full rounded-lg bg-primary p-3 font-semibold text-white disabled:opacity-50">
          {pending ? "Validation…" : "Confirmer la commande"}
        </button>
        <p className="mt-2 text-center text-xs text-muted-foreground">Aucun paiement en ligne pour le moment.</p>
        <div className="mt-4"><TurnstileField siteKey={turnstileSiteKey} /></div>
      </aside>
    </form>
  );
}

export function ClearCartOnMount() {
  const { clear, ready } = useCart();
  useEffect(() => {
    if (ready) clear();
  }, [clear, ready]);
  return null;
}
