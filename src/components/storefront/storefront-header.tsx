import Link from "next/link";
import { Search, ShoppingBasket, Store, LogIn } from "lucide-react";
import type { Category, Store as StoreType } from "@/lib/storefront/queries";

export function StorefrontHeader({
  categories,
  stores,
  selectedStore,
  search = "",
}: {
  categories: Category[];
  stores: StoreType[];
  selectedStore: StoreType | null;
  search?: string;
}) {
  return (
    <>
      <div className="bg-primary px-4 py-2 text-center text-xs font-medium text-primary-foreground sm:text-sm">
        Click & Collect bientôt disponible · Retrouvez-nous à Schiltigheim
      </div>
      <header className="border-b bg-background">
        <div className="container flex min-h-16 flex-wrap items-center justify-between gap-3 py-3">
          <Link href="/" className="flex items-center gap-2 font-extrabold tracking-tight">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-lg text-primary-foreground">
              N
            </span>
            <span className="text-xl">
              Nova <span className="text-primary">Market</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            {stores.length > 1 ? (
              <form action="/" method="get" className="hidden items-center gap-2 sm:flex">
                {search ? <input type="hidden" name="q" value={search} /> : null}
                <label htmlFor="store" className="sr-only">
                  Votre magasin
                </label>
                <select
                  id="store"
                  name="store"
                  defaultValue={selectedStore?.id ?? ""}
                  className="h-10 max-w-48 rounded-md border border-input bg-background px-2 text-sm"
                >
                  {stores.map((store) => (
                    <option key={store.id} value={store.id}>
                      {store.name}
                    </option>
                  ))}
                </select>
                <button
                  className="h-10 rounded-md border px-3 text-sm hover:bg-secondary"
                  type="submit"
                >
                  Choisir
                </button>
              </form>
            ) : selectedStore ? (
              <span className="hidden items-center gap-1 text-sm text-muted-foreground sm:flex">
                <Store className="h-4 w-4" />
                {selectedStore.city ?? selectedStore.name}
              </span>
            ) : null}
            <Link href="/login" className="inline-flex h-10 items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-secondary" aria-label="Connexion administrateur">
              <LogIn className="h-4 w-4" />
              <span className="hidden sm:inline">Connexion admin</span>
            </Link>
            <span
              className="inline-flex h-10 items-center gap-2 rounded-md border px-3 text-sm text-muted-foreground"
              aria-label="Le panier sera disponible prochainement"
            >
              <ShoppingBasket className="h-4 w-4" />
              <span className="hidden sm:inline">Panier bientôt</span>
            </span>
          </div>
        </div>
        {categories.length > 0 ? (
          <nav aria-label="Catégories" className="container flex gap-2 overflow-x-auto pb-3">
            <Link
              href="/"
              className="shrink-0 rounded-full bg-secondary px-3 py-1.5 text-sm font-medium hover:bg-secondary/70"
            >
              Tout
            </Link>
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/category/${category.slug}${selectedStore ? `?store=${selectedStore.id}` : ""}`}
                className="shrink-0 rounded-full border px-3 py-1.5 text-sm text-muted-foreground hover:border-primary hover:text-primary"
              >
                {category.name}
              </Link>
            ))}
          </nav>
        ) : null}
      </header>
    </>
  );
}

export function StoreSearch({
  initialValue = "",
  storeId,
}: {
  initialValue?: string;
  storeId?: string;
}) {
  return (
    <form action="/" method="get" role="search" className="flex w-full max-w-xl gap-2">
      {storeId ? <input type="hidden" name="store" value={storeId} /> : null}
      <label className="sr-only" htmlFor="store-search">
        Rechercher un produit
      </label>
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          id="store-search"
          name="q"
          defaultValue={initialValue}
          placeholder="Rechercher un produit…"
          className="h-12 w-full rounded-lg border border-input bg-background pl-10 pr-3 text-base shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
      <button
        type="submit"
        className="h-12 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
      >
        Rechercher
      </button>
    </form>
  );
}
