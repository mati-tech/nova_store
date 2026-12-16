import { createClient } from "@/lib/supabase/server";
import { InventoryManager } from "./InventoryManager";
export const metadata = { title: "Stock" };
export const dynamic = "force-dynamic";
export default async function InventoryPage() {
  const supabase = await createClient();
  const [productsResult, categoriesResult, storesResult, stockResult] = await Promise.all([
    supabase.from("products").select("id,name,slug,category_id,unit_type,unit_label,price_cents,is_active,image_url").eq("is_active", true).order("name").limit(250),
    supabase.from("categories").select("id,name").eq("is_active", true).order("name"),
    supabase.from("stores").select("id,name").eq("is_active", true).order("sort_order"),
    supabase.from("store_stock").select("store_id,product_id,in_stock,updated_at"),
  ]);
  const error = productsResult.error ?? categoriesResult.error ?? storesResult.error ?? stockResult.error;
  return <div className="space-y-5">
    {error ? <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">Impossible de charger toutes les données de stock. Vérifiez les droits Supabase et réessayez.</p> : null}
    <InventoryManager products={productsResult.data ?? []} categories={categoriesResult.data ?? []} stores={storesResult.data ?? []} stock={stockResult.data ?? []} />
  </div>;
}
