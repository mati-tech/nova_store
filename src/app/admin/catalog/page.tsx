import { createClient } from "@/lib/supabase/server";
import { CatalogManager } from "./CatalogManager";

export const metadata = { title: "Catalogue" };
export const dynamic = "force-dynamic";

export default async function CatalogAdminPage() {
  const supabase = await createClient();
  const [categoriesResult, productsResult, storesResult, stockResult] = await Promise.all([
    supabase.from("categories").select("*").order("sort_order").order("name"),
    supabase.from("products").select("*").order("sort_order").order("name").limit(250),
    supabase.from("stores").select("id, name").eq("is_active", true).order("sort_order"),
    supabase.from("store_stock").select("store_id, product_id, in_stock"),
  ]);

  const categories = categoriesResult.data ?? [];
  const products = productsResult.data ?? [];
  const stores = storesResult.data ?? [];
  const stock = stockResult.data ?? [];
  const hasError = [
    categoriesResult.error,
    productsResult.error,
    storesResult.error,
    stockResult.error,
  ].some(Boolean);

  return (
    <div className="space-y-5">
      {hasError ? (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">
          Certaines données n&apos;ont pas pu être chargées. Vérifiez Supabase et les droits du compte.
        </p>
      ) : null}
      <CatalogManager
        categories={categories}
        products={products}
        stores={stores}
        stock={stock}
      />
    </div>
  );
}
