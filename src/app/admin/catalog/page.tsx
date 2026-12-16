import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/pricing";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { archiveCatalogItemAction, saveCategoryAction, saveProductAction, toggleProductStockAction, uploadProductImageAction } from "./actions";

export const metadata = { title: "Catalogue" };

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
  const hasError = [categoriesResult.error, productsResult.error, storesResult.error, stockResult.error].some(Boolean);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-sm font-medium text-primary">Gestion du magasin</p><h1 className="text-3xl font-extrabold tracking-tight">Catalogue</h1><p className="mt-1 text-sm text-muted-foreground">Gérez les catégories, les prix, la visibilité et la disponibilité.</p></div>
        <Button asChild variant="outline"><Link href="/">Voir la boutique</Link></Button>
      </div>
      {hasError ? <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">Certaines données n&apos;ont pas pu être chargées. Vérifiez Supabase et les droits du compte.</p> : null}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card><CardHeader><CardTitle>Ajouter une catégorie</CardTitle></CardHeader><CardContent>
          <form action={saveCategoryAction} className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1"><Label htmlFor="category-name">Nom</Label><Input id="category-name" name="name" required minLength={2} placeholder="Fruits et légumes" /></div>
            <div className="space-y-1"><Label htmlFor="category-slug">URL (facultatif)</Label><Input id="category-slug" name="slug" placeholder="fruits-et-legumes" /></div>
            <div className="space-y-1"><Label htmlFor="category-order">Ordre</Label><Input id="category-order" name="sort_order" type="number" min="0" defaultValue="0" /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_active" defaultChecked /> Visible sur la boutique</label>
            <Button type="submit" className="sm:col-span-2">Créer la catégorie</Button>
          </form>
        </CardContent></Card>
        <Card><CardHeader><CardTitle>Catégories ({categories.length})</CardTitle></CardHeader><CardContent>
          <div className="divide-y">{categories.map((category) => <div key={category.id} className="py-3"><form action={saveCategoryAction} className="grid gap-2 sm:grid-cols-[1fr_1fr_80px_auto] sm:items-end">
            <input type="hidden" name="id" value={category.id} />
            <div className="space-y-1"><Label htmlFor={`cn-${category.id}`}>Nom</Label><Input id={`cn-${category.id}`} name="name" defaultValue={category.name} required /></div>
            <div className="space-y-1"><Label htmlFor={`cs-${category.id}`}>URL</Label><Input id={`cs-${category.id}`} name="slug" defaultValue={category.slug} required /></div>
            <div className="space-y-1"><Label htmlFor={`co-${category.id}`}>Ordre</Label><Input id={`co-${category.id}`} name="sort_order" type="number" min="0" defaultValue={category.sort_order} /></div>
            <div className="flex items-center gap-2"><input id={`ca-${category.id}`} type="checkbox" name="is_active" defaultChecked={category.is_active} /><Label htmlFor={`ca-${category.id}`}>Active</Label><Button size="sm" variant="outline">Enregistrer</Button></div>
            
          </form><form action={archiveCatalogItemAction} className="pt-2"><input type="hidden" name="id" value={category.id} /><input type="hidden" name="kind" value="category" /><Button size="sm" variant="ghost">Archiver</Button></form></div>)}</div>
        </CardContent></Card>
      </div>

      <Card><CardHeader><CardTitle>Ajouter un produit</CardTitle><p className="text-sm text-muted-foreground">Les prix sont saisis en euros et enregistrés en centimes.</p></CardHeader><CardContent><ProductForm categories={categories} /></CardContent></Card>

      <section className="space-y-4">
        <div><h2 className="text-2xl font-bold">Produits ({products.length})</h2><p className="text-sm text-muted-foreground">Modifiez un produit puis enregistrez-le.</p></div>
        {products.map((product) => <Card key={product.id}><CardContent className="p-4 sm:p-5">
          <form action={saveProductAction} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <input type="hidden" name="id" value={product.id} />
            <Field id={`pn-${product.id}`} label="Nom" name="name" value={product.name} required />
            <Field id={`ps-${product.id}`} label="URL" name="slug" value={product.slug} required />
            <Field id={`pp-${product.id}`} label="Prix (€)" name="price_eur" value={(product.price_cents / 100).toFixed(2)} required />
            <div className="space-y-1"><Label htmlFor={`pc-${product.id}`}>Catégorie</Label><select id={`pc-${product.id}`} name="category_id" defaultValue={product.category_id ?? ""} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="">Sans catégorie</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div className="space-y-1"><Label htmlFor={`pu-${product.id}`}>Type</Label><select id={`pu-${product.id}`} name="unit_type" defaultValue={product.unit_type} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="piece">À la pièce</option><option value="weight">Au poids</option></select></div>
            <Field id={`pul-${product.id}`} label="Unité affichée" name="unit_label" value={product.unit_label ?? ""} />
            <Field id={`pv-${product.id}`} label="TVA (%)" name="vat_rate" value={String(product.vat_rate)} type="number" />
            <Field id={`po-${product.id}`} label="Ordre" name="sort_order" value={String(product.sort_order)} type="number" />
            <div className="space-y-1 sm:col-span-2"><Label htmlFor={`pd-${product.id}`}>Description</Label><Input id={`pd-${product.id}`} name="description" defaultValue={product.description ?? ""} /></div>
            <Field id={`psku-${product.id}`} label="SKU" name="sku" value={product.sku ?? ""} />
            <Field id={`pbar-${product.id}`} label="Code-barres" name="barcode" value={product.barcode ?? ""} />
            <Field id={`porigin-${product.id}`} label="Origine" name="origin_country" value={product.origin_country ?? ""} />
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2 xl:col-span-4">
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_active" defaultChecked={product.is_active} /> Visible</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_featured" defaultChecked={product.is_featured} /> Mis en avant</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_halal_certified" defaultChecked={product.is_halal_certified} /> Certifié halal</label>
              <span className="font-semibold text-primary">{formatPrice(product.price_cents)}</span>
              <Button size="sm" className="ml-auto">Enregistrer</Button>
            </div>
          </form>
          <div className="mt-3 flex flex-wrap items-end gap-3 border-t pt-3">
            <form action={uploadProductImageAction} className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="product_id" value={product.id} />
              <div className="space-y-1"><Label htmlFor={`image-${product.id}`}>Photo (JPG, PNG, WebP, AVIF — 5 Mo max.)</Label><Input id={`image-${product.id}`} name="image" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required /></div>
              <Button size="sm" variant="outline">Téléverser la photo</Button>
            </form>
            <form action={archiveCatalogItemAction}>
              <input type="hidden" name="id" value={product.id} /><input type="hidden" name="kind" value="product" />
              <Button size="sm" variant="ghost">Archiver le produit</Button>
            </form>
          </div>
          {stores.length ? <div className="mt-4 flex flex-wrap items-center gap-3 border-t pt-3"><span className="text-xs font-semibold uppercase text-muted-foreground">Stock</span>{stores.map((store) => {
            const inStock = stock.find((item) => item.product_id === product.id && item.store_id === store.id)?.in_stock ?? true;
            return <form action={toggleProductStockAction} key={store.id} className="flex items-center gap-2">
              <input type="hidden" name="product_id" value={product.id} /><input type="hidden" name="store_id" value={store.id} /><input type="hidden" name="in_stock" value={String(!inStock)} />
              <span className="text-sm">{store.name}: {inStock ? "En stock" : "Rupture"}</span><Button size="sm" variant="outline">{inStock ? "Marquer en rupture" : "Remettre en stock"}</Button>
            </form>;
          })}</div> : null}
        </CardContent></Card>)}
      </section>
    </div>
  );
}

function Field({ id, label, name, value, type = "text", required = false }: { id: string; label: string; name: string; value: string; type?: string; required?: boolean }) {
  return <div className="space-y-1"><Label htmlFor={id}>{label}</Label><Input id={id} name={name} type={type} defaultValue={value} required={required} /></div>;
}

function ProductForm({ categories }: { categories: { id: string; name: string }[] }) {
  return <form action={saveProductAction} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    <div className="space-y-1"><Label htmlFor="new-name">Nom</Label><Input id="new-name" name="name" required minLength={2} /></div>
    <div className="space-y-1"><Label htmlFor="new-slug">URL (facultatif)</Label><Input id="new-slug" name="slug" placeholder="Générée depuis le nom" /></div>
    <div className="space-y-1"><Label htmlFor="new-price">Prix (€)</Label><Input id="new-price" name="price_eur" inputMode="decimal" placeholder="2,50" required /></div>
    <div className="space-y-1"><Label htmlFor="new-category">Catégorie</Label><select id="new-category" name="category_id" defaultValue="" className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="">Sans catégorie</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
    <div className="space-y-1"><Label htmlFor="new-unit">Type</Label><select id="new-unit" name="unit_type" defaultValue="piece" className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="piece">À la pièce</option><option value="weight">Au poids</option></select></div>
    <Field id="new-unit-label" label="Unité affichée" name="unit_label" value="" />
    <Field id="new-vat" label="TVA (%)" name="vat_rate" value="5.5" type="number" />
    <Field id="new-sort" label="Ordre" name="sort_order" value="0" type="number" />
    <div className="space-y-1 sm:col-span-2"><Label htmlFor="new-description">Description</Label><Input id="new-description" name="description" /></div>
    <div className="flex flex-wrap items-center gap-3 sm:col-span-2 xl:col-span-4">
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_active" defaultChecked /> Visible</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_featured" /> Mis en avant</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_halal_certified" /> Certifié halal</label>
      <Button type="submit">Créer le produit</Button>
    </div>
  </form>;
}
