import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BadgeCheck } from "lucide-react";
import { formatPrice } from "@/lib/pricing";
import { AddToCartButton } from "./ordering";
import { safeProductImageUrl } from "@/lib/storefront/cart";
import type { Category, Product } from "@/lib/storefront/queries";

const categoryColors: Record<string, string> = {
  boulangerie: "from-amber-100 to-orange-200 text-orange-950",
  boissons: "from-sky-100 to-cyan-200 text-sky-950",
  laiterie: "from-blue-100 to-indigo-200 text-blue-950",
  "epices-et-huile": "from-yellow-100 to-lime-200 text-lime-950",
  sauces: "from-rose-100 to-red-200 text-red-950",
  conserves: "from-emerald-100 to-teal-200 text-teal-950",
  "produits-secs": "from-orange-100 to-yellow-200 text-orange-950",
  "chips-et-apero": "from-purple-100 to-fuchsia-200 text-purple-950",
  biscuits: "from-pink-100 to-amber-200 text-pink-950",
};

export function ProductCard({
  product,
  category,
  storeId,
}: {
  product: Product;
  category?: Category;
  storeId?: string;
}) {
  const imageLabel = category?.name ?? "Nova Market";
  const imageUrl = safeProductImageUrl(product.image_url);
  const color = categoryColors[category?.slug ?? ""] ?? "from-primary/10 to-secondary text-primary";
  const href = `/products/${product.slug}${storeId ? `?store=${storeId}` : ""}`;

  return (
    <article className="group overflow-hidden rounded-2xl border bg-card transition-shadow hover:shadow-lg">
      <Link href={href} className="block">
        <div className={`relative aspect-[4/3] overflow-hidden bg-gradient-to-br ${color}`}>
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              unoptimized
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-5 text-center">
              <span className="mb-3 rounded-full bg-white/70 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
                {imageLabel}
              </span>
              <span className="max-w-[16rem] text-xl font-extrabold leading-tight sm:text-2xl">
                {product.name}
              </span>
            </div>
          )}
          {product.is_halal_certified ? (
            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-emerald-800 shadow-sm">
              <BadgeCheck className="h-3.5 w-3.5" /> Halal
            </span>
          ) : null}
          <span className="absolute bottom-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-foreground shadow-sm transition-transform group-hover:translate-x-0.5">
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>
        <div className="space-y-2 p-4">
          {category ? (
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {category.name}
            </p>
          ) : null}
          <h2 className="line-clamp-2 min-h-10 font-semibold leading-snug">{product.name}</h2>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-lg font-extrabold text-primary">
              {formatPrice(product.price_cents)}
            </span>
            <span className="text-xs text-muted-foreground">
              {product.unit_label ?? (product.unit_type === "weight" ? "kg" : "pièce")}
            </span>
          </div>
        </div>
      </Link>
      <div className="px-4 pb-4"><AddToCartButton product={product}/></div>
    </article>
  );
}

export function ProductGrid({
  products,
  categories,
  storeId,
}: {
  products: Product[];
  categories: Category[];
  storeId?: string;
}) {
  const categoryById = new Map(categories.map((category) => [category.id, category]));

  if (products.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed p-10 text-center">
        <h2 className="font-semibold">Aucun produit trouvé</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Essayez une autre recherche ou une autre catégorie.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          category={product.category_id ? categoryById.get(product.category_id) : undefined}
          storeId={storeId}
        />
      ))}
    </div>
  );
}
