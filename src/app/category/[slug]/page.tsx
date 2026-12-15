import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CatalogNotice } from "@/components/storefront/catalog-notice";
import { ProductGrid } from "@/components/storefront/product-card";
import { StorefrontHeader } from "@/components/storefront/storefront-header";
import { getCategoryData, getCategoryName } from "@/lib/storefront/queries";

export const dynamic = "force-dynamic";

function categoryTitle(slug: string) {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toLocaleUpperCase("fr-FR") + word.slice(1))
    .join(" ");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const name = (await getCategoryName(slug)) ?? categoryTitle(slug);
  return {
    title: name,
    description: `Découvrez les produits du rayon ${name} chez Nova Market à Schiltigheim.`,
    alternates: { canonical: `/category/${slug}` },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ store?: string | string[] }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const storeId = Array.isArray(query.store) ? query.store[0] : query.store;
  const data = await getCategoryData(slug, storeId);

  if (!data.category && !data.error) notFound();
  if (data.error) console.error(`Category query failed for ${slug}:`, data.error);

  return (
    <main className="min-h-screen">
      <StorefrontHeader
        categories={data.categories}
        stores={data.stores}
        selectedStore={data.selectedStore}
      />
      <section className="container space-y-6 py-10 sm:py-14">
        <div className="space-y-2">
          <Link href="/" className="text-sm font-medium text-primary hover:underline">
            ← Boutique
          </Link>
          <p className="pt-3 text-sm font-semibold text-primary">Rayon</p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            {data.category?.name ?? categoryTitle(slug)}
          </h1>
          <p className="text-muted-foreground">
            Retrouvez les produits disponibles dans ce rayon Nova Market.
          </p>
        </div>
        {data.error ? (
          <CatalogNotice />
        ) : (
          <ProductGrid
            products={data.products}
            categories={data.categories}
            storeId={data.selectedStore?.id}
          />
        )}
      </section>
    </main>
  );
}
