import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Clock3,
  Leaf,
  MapPin,
  PackageCheck,
  ShoppingBasket,
  Sparkles,
  Store,
} from "lucide-react";
import { CatalogNotice } from "@/components/storefront/catalog-notice";
import { ProductGrid } from "@/components/storefront/product-card";
import { StorefrontHeader, StoreSearch } from "@/components/storefront/storefront-header";
import { getHomeData } from "@/lib/storefront/queries";

export const dynamic = "force-dynamic";

const benefits = [
  {
    icon: ShoppingBasket,
    title: "Vos essentiels, simplement",
    description: "Retrouvez les produits du magasin et composez votre panier en quelques instants.",
  },
  {
    icon: Clock3,
    title: "Un retrait organisé",
    description: "Choisissez un créneau disponible et récupérez votre commande en magasin.",
  },
  {
    icon: BadgeCheck,
    title: "Un commerce de proximité",
    description: "Une équipe locale à votre écoute, au cœur de Schiltigheim.",
  },
];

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
  const isBrowsing = Boolean(data.search || data.selectedCategory);

  return (
    <main className="min-h-screen">
      <StorefrontHeader
        categories={data.categories}
        stores={data.stores}
        selectedStore={data.selectedStore}
        search={data.search}
      />

      <section className="relative isolate overflow-hidden bg-[#f4f7ef] dark:bg-[#101810]">
        <div className="pointer-events-none absolute -right-24 -top-28 -z-10 h-[28rem] w-[28rem] rounded-full bg-[#dcebcf] dark:bg-[#263b25] blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 left-1/4 -z-10 h-80 w-80 rounded-full bg-[#fce6c9] dark:bg-[#3b2b1d] blur-3xl" />
        <div className="container grid gap-10 py-12 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-20">
          <div className="max-w-2xl space-y-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white/80 dark:bg-[#1b281b] px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-primary shadow-sm">
              <Sparkles className="h-4 w-4" />
              Votre marché de quartier
            </span>
            <div className="space-y-4">
              <h1 className="text-balance text-4xl font-black leading-[1.08] tracking-tight text-[#edf5e9] sm:text-5xl lg:text-6xl">
                Le bon goût du quotidien,
                <span className="block text-primary">tout près de chez vous.</span>
              </h1>
              <p className="max-w-xl text-base leading-7 text-[#b3c2b0] sm:text-lg">
                Faites vos courses chez Nova Market, à Schiltigheim. Découvrez les produits du magasin,
                préparez votre panier et choisissez votre retrait Click & Collect.
              </p>
            </div>
            <StoreSearch initialValue={data.search} storeId={data.selectedStore?.id} />
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-[#b3c2b0]">
              <span className="inline-flex items-center gap-2">
                <PackageCheck className="h-4 w-4 text-primary" />
                Retrait en magasin
              </span>
              {data.selectedStore ? (
                <span className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-primary" />
                  {data.selectedStore.city ?? "Schiltigheim"}
                </span>
              ) : null}
            </div>
          </div>

          <div className="relative mx-auto flex min-h-[280px] w-full max-w-[500px] items-center justify-center sm:min-h-[360px]">
            <div className="absolute inset-8 rounded-[3rem] bg-white/65 dark:bg-[#1a241a]/80 shadow-[0_30px_90px_-45px_rgba(27,65,21,0.35)]" />
            <div className="relative grid w-full grid-cols-2 gap-3 p-5 sm:gap-4 sm:p-8">
              <div className="flex aspect-square flex-col justify-between rounded-[2rem] bg-primary p-5 text-white shadow-xl sm:p-7">
                <Leaf className="h-8 w-8 sm:h-10 sm:w-10" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/75">Nova Market</p>
                  <p className="mt-1 text-2xl font-black leading-tight sm:text-3xl">Bon, frais & proche.</p>
                </div>
              </div>
              <div className="mt-8 flex aspect-square flex-col items-center justify-center rounded-[2rem] border border-white bg-[#fff4e5] dark:border-[#354535] dark:bg-[#2b261e] p-4 text-center shadow-lg sm:mt-10">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-primary shadow-sm dark:bg-[#263526] sm:h-20 sm:w-20">
                  <ShoppingBasket className="h-9 w-9 sm:h-11 sm:w-11" />
                </div>
                <p className="mt-4 text-sm font-bold text-[#dce8d7] sm:text-base">Vos courses, à votre rythme</p>
              </div>
              <div className="flex aspect-square flex-col items-center justify-center rounded-[2rem] border border-white bg-[#e8f0df] dark:border-[#354535] dark:bg-[#202d20] p-4 text-center shadow-lg">
                <Store className="h-10 w-10 text-primary sm:h-12 sm:w-12" />
                <p className="mt-3 text-sm font-bold text-[#dce8d7]">Votre magasin à Schiltigheim</p>
              </div>
              <div className="mt-8 flex aspect-square flex-col justify-between rounded-[2rem] bg-[#f8dfc0] dark:bg-[#3b2b1d] p-5 shadow-lg sm:mt-10 sm:p-7">
                <Sparkles className="h-7 w-7 text-[#f6b66e]" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#f6b66e]">Click & Collect</p>
                  <p className="mt-1 text-xl font-black leading-tight text-[#f6e5d1] sm:text-2xl">Commandez. Retirez. Profitez.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {!isBrowsing ? (
        <section className="container grid gap-4 py-8 sm:grid-cols-3 sm:py-10">
          {benefits.map(({ icon: Icon, title: benefitTitle, description }) => (
            <article key={benefitTitle} className="flex gap-4 rounded-2xl border bg-card p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-bold">{benefitTitle}</h2>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>
              </div>
            </article>
          ))}
        </section>
      ) : null}

      <section className="container space-y-6 py-8 sm:py-12" id="catalogue">
        {!isBrowsing && data.categories.length > 0 ? (
          <div className="space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary">Explorer</p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Nos rayons</h2>
              </div>
              <span className="hidden text-sm text-muted-foreground sm:inline">Choisissez une catégorie</span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {data.categories.map((category, index) => (
                <Link
                  key={category.id}
                  href={`/category/${category.slug}${data.selectedStore ? `?store=${data.selectedStore.id}` : ""}`}
                  className={`group flex min-h-24 items-center justify-between rounded-2xl border p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md ${index % 4 === 1 ? "bg-[#fff6e9] dark:bg-[#2c251b]" : index % 4 === 2 ? "bg-[#eef4e8] dark:bg-[#202d20]" : "bg-card"}`}
                >
                  <span className="pr-2 font-bold leading-snug">{category.name}</span>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-primary shadow-sm dark:bg-[#263526] transition-transform group-hover:translate-x-1">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap items-end justify-between gap-3 border-b pb-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary">
              {data.search ? "Votre recherche" : data.selectedCategory ? "Dans ce rayon" : "La sélection du magasin"}
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h2>
          </div>
          {!data.errors.length && data.products.length ? (
            <p className="text-sm text-muted-foreground">{data.products.length} produits</p>
          ) : null}
        </div>

        {data.errors.length ? <CatalogNotice /> : null}
        {!data.errors.length ? (
          <ProductGrid products={data.products} categories={data.categories} storeId={data.selectedStore?.id} />
        ) : data.products.length ? (
          <ProductGrid products={data.products} categories={data.categories} storeId={data.selectedStore?.id} />
        ) : null}
      </section>

      <section className="border-y bg-[#f5f7f1] dark:bg-[#141d14]">
        <div className="container flex flex-col gap-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:py-10">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary">Nova Market · Schiltigheim</p>
            <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">Prêt à remplir votre panier ?</h2>
            <p className="mt-1 text-sm text-muted-foreground">Parcourez les rayons et préparez votre retrait en magasin.</p>
          </div>
          <Link href="#catalogue" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90">
            Voir les produits <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <footer className="container flex flex-col gap-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="font-extrabold text-foreground">Nova Market</span>
          <p className="mt-1">Votre commerce de proximité à Schiltigheim.</p>
        </div>
        <div className="flex flex-col gap-1 sm:text-right">
          <span>103 Route de Bischwiller, 67300 Schiltigheim</span>
          <span>© {new Date().getFullYear()} Nova Market</span>
        </div>
      </footer>
    </main>
  );
}
