import Link from "next/link";
import { ArrowRight, Leaf, MapPin, Sparkles } from "lucide-react";
import { CatalogNotice } from "@/components/storefront/catalog-notice";
import { ProductGrid } from "@/components/storefront/product-card";
import { StorefrontHeader, StoreSearch } from "@/components/storefront/storefront-header";
import { getHomeData } from "@/lib/storefront/queries";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    category?: string | string[];
    store?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const data = await getHomeData(params);
  if (data.errors.length > 0) {
    console.error("Storefront catalog query failed:", data.errors);
  }

  const title = data.search
    ? `Résultats pour « ${data.search} »`
    : (data.selectedCategory?.name ?? "Les produits du magasin");

  return (
    <main className="min-h-screen">
      <StorefrontHeader
        categories={data.categories}
        stores={data.stores}
        selectedStore={data.selectedStore}
        search={data.search}
      />

      <section className="overflow-hidden bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-emerald-100 via-secondary to-background">
        <div className="container grid gap-8 py-12 sm:py-16 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:py-20">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white/80 px-4 py-2 text-sm font-semibold text-primary shadow-sm">
              <Sparkles className="h-4 w-4" />
              Votre épicerie de quartier, en ligne
            </span>
            <div className="space-y-4">
              <h1 className="max-w-2xl text-balance text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">
                Les saveurs du quotidien, <span className="text-primary">près de chez vous.</span>
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Découvrez une sélection de produits frais et d’épicerie chez Nova Market, à
                Schiltigheim. Composez votre panier et choisissez votre créneau de retrait.
              </p>
            </div>
            <StoreSearch initialValue={data.search} storeId={data.selectedStore?.id} />
            {data.selectedStore ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4 text-primary" />
                {[data.selectedStore.address, data.selectedStore.postcode, data.selectedStore.city]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            ) : null}
          </div>
          <div className="relative hidden min-h-[300px] items-center justify-center lg:flex">
            <div className="absolute h-72 w-72 rounded-full bg-primary/10 blur-2xl" />
            <div className="relative flex h-72 w-72 -rotate-3 flex-col items-center justify-center rounded-[2rem] border border-white/80 bg-white/75 p-8 text-center shadow-xl backdrop-blur">
              <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-primary text-primary-foreground shadow-lg">
                <Leaf className="h-10 w-10" />
              </div>
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">
                Nova Market
              </p>
              <p className="mt-2 text-2xl font-black">Bon, frais & proche</p>
              <p className="mt-2 text-sm text-muted-foreground">
                103 Route de Bischwiller · Schiltigheim
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="container space-y-6 py-10 sm:py-14" id="catalogue">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-primary">À découvrir</p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h2>
          </div>
          {!data.errors.length && data.products.length ? (
            <p className="text-sm text-muted-foreground">{data.products.length} produits</p>
          ) : null}
        </div>

        {data.errors.length ? <CatalogNotice /> : null}
        {!data.errors.length ? (
          <ProductGrid
            products={data.products}
            categories={data.categories}
            storeId={data.selectedStore?.id}
          />
        ) : data.products.length ? (
          <ProductGrid
            products={data.products}
            categories={data.categories}
            storeId={data.selectedStore?.id}
          />
        ) : null}
      </section>

      <section className="border-y bg-secondary/60">
        <div className="container flex flex-col gap-5 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-bold">Vous cherchez quelque chose en particulier ?</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Explorez les rayons de Nova Market.
            </p>
          </div>
          <Link
            href="#catalogue"
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
          >
            Voir le catalogue <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <footer className="container flex flex-col gap-3 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span className="font-bold text-foreground">Nova Market</span>
        <span>103 Route de Bischwiller, 67300 Schiltigheim</span>
        <span>© {new Date().getFullYear()} Nova Market</span>
      </footer>
    </main>
  );
}
