import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, MapPin } from "lucide-react";
import { CatalogNotice } from "@/components/storefront/catalog-notice";
import { StorefrontHeader } from "@/components/storefront/storefront-header";
import { AddToCartButton } from "@/components/storefront/ordering";
import { safeProductImageUrl } from "@/lib/storefront/cart";
import { formatPrice } from "@/lib/pricing";
import { getProductData } from "@/lib/storefront/queries";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await getProductData(slug);
  const name =
    product?.name ??
    slug
      .split("-")
      .map((part) => part.charAt(0).toLocaleUpperCase("fr-FR") + part.slice(1))
      .join(" ");
  return {
    title: name,
    description:
      product?.description ??
      `${name} chez Nova Market à Schiltigheim. Consultez le prix et les informations du produit.`,
    alternates: { canonical: `/products/${slug}` },
  };
}

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ store?: string | string[] }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const data = await getProductData(slug);
  const storeId = Array.isArray(query.store) ? query.store[0] : query.store;
  const selectedStore = data.stores.find((store) => store.id === storeId) ?? data.stores[0] ?? null;
  const imageUrl = safeProductImageUrl(data.product?.image_url);

  if (!data.product && !data.error) notFound();
  if (data.error) console.error(`Product query failed for ${slug}:`, data.error);

  const productJsonLd = data.product
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: data.product.name,
        description: data.product.description ?? undefined,
        image: imageUrl ? [imageUrl] : undefined,
        category: data.category?.name,
        offers: {
          "@type": "Offer",
          priceCurrency: "EUR",
          price: (data.product.price_cents / 100).toFixed(2),
          seller: { "@type": "Organization", name: selectedStore?.name ?? "Nova Market" },
        },
      }
    : null;

  return (
    <main className="min-h-screen">
      {productJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c"),
          }}
        />
      ) : null}
      <StorefrontHeader
        categories={data.categories}
        stores={data.stores}
        selectedStore={selectedStore}
      />
      <section className="container py-8 sm:py-12">
        <Link href="/" className="text-sm font-medium text-primary hover:underline">
          ← Retour à la boutique
        </Link>
        {data.error ? (
          <div className="mt-6">
            <CatalogNotice />
          </div>
        ) : null}
        {data.product ? (
          <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-14">
            <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-secondary to-primary/10">
              {imageUrl ? (
                <Image
                  src={imageUrl}
                  alt={data.product.name}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                  unoptimized
                />
              ) : (
                <div className="max-w-sm p-8 text-center">
                  {data.category ? (
                    <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
                      {data.category.name}
                    </span>
                  ) : null}
                  <p className="mt-5 text-4xl font-black leading-tight sm:text-5xl">
                    {data.product.name}
                  </p>
                  <p className="mt-3 text-sm text-muted-foreground">Nova Market · Schiltigheim</p>
                </div>
              )}
            </div>
            <div className="flex flex-col items-start justify-center">
              {data.category ? (
                <Link
                  href={`/category/${data.category.slug}`}
                  className="text-sm font-semibold text-primary hover:underline"
                >
                  {data.category.name}
                </Link>
              ) : null}
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
                {data.product.name}
              </h1>
              {data.product.is_halal_certified ? (
                <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-800">
                  <BadgeCheck className="h-4 w-4" /> Certifié halal
                </span>
              ) : null}
              <p className="mt-6 text-3xl font-black text-primary">
                {formatPrice(data.product.price_cents)}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {data.product.unit_label ??
                  (data.product.unit_type === "weight" ? "par kg" : "par pièce")}
                {" · "}TVA incluse
              </p>
              {data.product.description ? (
                <p className="mt-6 max-w-prose leading-relaxed text-muted-foreground">
                  {data.product.description}
                </p>
              ) : null}
              <div className="mt-8 flex items-start gap-3 rounded-xl border bg-card p-4">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <p className="font-semibold">{selectedStore?.name ?? "Nova Market"}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {selectedStore
                      ? [selectedStore.address, selectedStore.postcode, selectedStore.city]
                          .filter(Boolean)
                          .join(", ")
                      : "103 Route de Bischwiller, 67300 Schiltigheim"}
                  </p>
                </div>
              </div>
              <div className="mt-6 w-full max-w-sm"><AddToCartButton product={data.product}/></div>
            </div>
          </div>
        ) : null}
      </section>
    </main>
  );
}
