import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type Category = Database["public"]["Tables"]["categories"]["Row"];
export type Product = Database["public"]["Tables"]["products"]["Row"];
export type Store = Database["public"]["Tables"]["stores"]["Row"];

export interface StorefrontQuery {
  q?: string | string[];
  category?: string | string[];
  store?: string | string[];
}

function firstParam(value?: string | string[]) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export const getCategoryName = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("name")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (error) {
    console.error(`Category metadata query failed for ${slug}:`, error.message);
    return null;
  }
  return data?.name ?? null;
});

export async function getHomeData(params: StorefrontQuery) {
  const supabase = await createClient();
  const [categoriesResult, storesResult] = await Promise.all([
    supabase.from("categories").select("*").eq("is_active", true).order("sort_order").order("name"),
    supabase.from("stores").select("*").eq("is_active", true).order("sort_order").order("name"),
  ]);
  const categories = categoriesResult.data ?? [];
  const stores = storesResult.data ?? [];
  const categorySlug = firstParam(params.category);
  const storeId = firstParam(params.store);
  const category = categorySlug ? categories.find((item) => item.slug === categorySlug) : undefined;
  const search = firstParam(params.q).trim().slice(0, 80);

  let products: Product[] = [];
  let productError: string | null = null;

  if (!categorySlug || category) {
    let productsQuery = supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .order("is_featured", { ascending: false })
      .order("sort_order")
      .order("name")
      .limit(60);

    if (category) productsQuery = productsQuery.eq("category_id", category.id);
    if (search) productsQuery = productsQuery.ilike("name", `%${search}%`);

    const result = await productsQuery;
    products = result.data ?? [];
    productError = result.error?.message ?? null;
  }

  const selectedStore = stores.find((item) => item.id === storeId) ?? stores[0] ?? null;
  const errors = [
    categoriesResult.error?.message,
    storesResult.error?.message,
    productError,
  ].filter((message): message is string => Boolean(message));

  return {
    categories,
    products,
    stores,
    selectedStore,
    selectedCategory: category ?? null,
    search,
    errors,
  };
}

export const getCategoryData = cache(async (slug: string, storeId?: string) => {
  const supabase = await createClient();
  const [categoryResult, categoriesResult, storesResult] = await Promise.all([
    supabase.from("categories").select("*").eq("slug", slug).eq("is_active", true).maybeSingle(),
    supabase.from("categories").select("*").eq("is_active", true).order("sort_order").order("name"),
    supabase.from("stores").select("*").eq("is_active", true).order("sort_order").order("name"),
  ]);

  if (categoryResult.error || categoriesResult.error || storesResult.error) {
    return {
      category: categoryResult.data,
      categories: categoriesResult.data ?? [],
      stores: storesResult.data ?? [],
      selectedStore: null,
      products: [],
      error:
        categoryResult.error?.message ??
        categoriesResult.error?.message ??
        storesResult.error?.message ??
        "Impossible de charger la catégorie.",
    };
  }

  if (!categoryResult.data) {
    return {
      category: null,
      categories: categoriesResult.data ?? [],
      stores: storesResult.data ?? [],
      selectedStore: null,
      products: [],
      error: null,
    };
  }

  const stores = storesResult.data ?? [];
  const selectedStore = stores.find((item) => item.id === storeId) ?? stores[0] ?? null;
  const productsResult = await supabase
    .from("products")
    .select("*")
    .eq("category_id", categoryResult.data.id)
    .eq("is_active", true)
    .order("is_featured", { ascending: false })
    .order("sort_order")
    .order("name");

  return {
    category: categoryResult.data,
    categories: categoriesResult.data ?? [],
    stores,
    selectedStore,
    products: productsResult.data ?? [],
    error: productsResult.error?.message ?? null,
  };
});

export const getProductData = cache(async (slug: string) => {
  const supabase = await createClient();
  const [productResult, categoriesResult, storesResult] = await Promise.all([
    supabase.from("products").select("*").eq("slug", slug).eq("is_active", true).maybeSingle(),
    supabase.from("categories").select("*").eq("is_active", true).order("sort_order").order("name"),
    supabase.from("stores").select("*").eq("is_active", true).order("sort_order").order("name"),
  ]);

  if (productResult.error || categoriesResult.error || storesResult.error) {
    return {
      product: productResult.data,
      category: null,
      categories: categoriesResult.data ?? [],
      stores: storesResult.data ?? [],
      error:
        productResult.error?.message ??
        categoriesResult.error?.message ??
        storesResult.error?.message ??
        "Impossible de charger le produit.",
    };
  }

  const product = productResult.data;
  const category = product
    ? (categoriesResult.data?.find((item) => item.id === product.category_id) ?? null)
    : null;

  return {
    product,
    category,
    categories: categoriesResult.data ?? [],
    stores: storesResult.data ?? [],
    error: null,
  };
});
