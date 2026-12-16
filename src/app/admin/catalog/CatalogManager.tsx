"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Archive, Check, ChevronDown, ChevronUp, Edit3, ExternalLink, Package,
  Plus, Search, SlidersHorizontal, X,
} from "lucide-react";
import { formatPrice } from "@/lib/pricing";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  archiveCatalogItemAction, saveCategoryAction, saveProductAction, toggleProductStockAction,
} from "./actions";
import { ProductImageUpload } from "./ProductImageUpload";

type Category = { id: string; name: string; slug: string; sort_order: number; is_active: boolean };
type Store = { id: string; name: string };
type Stock = { store_id: string; product_id: string; in_stock: boolean };
type Product = {
  id: string; name: string; slug: string; price_cents: number; category_id: string | null;
  unit_type: "piece" | "weight"; unit_label: string | null; vat_rate: number;
  sort_order: number; description: string | null; sku: string | null; barcode: string | null;
  origin_country: string | null; is_active: boolean; is_featured: boolean;
  is_halal_certified: boolean; image_url: string | null;
};

export function CatalogManager({
  categories, products, stores, stock,
}: {
  categories: Category[];
  products: Product[];
  stores: Store[];
  stock: Stock[];
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [visibility, setVisibility] = useState("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showNewProduct, setShowNewProduct] = useState(false);

  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("fr-FR");
    return products.filter((product) => {
      const matchesTerm = !term || [product.name, product.sku ?? "", product.barcode ?? ""]
        .some((value) => value.toLocaleLowerCase("fr-FR").includes(term));
      const matchesCategory = category === "all" || product.category_id === category;
      const matchesVisibility = visibility === "all" ||
        (visibility === "active" ? product.is_active : !product.is_active);
      return matchesTerm && matchesCategory && matchesVisibility;
    });
  }, [products, query, category, visibility]);

  const activeCount = products.filter((product) => product.is_active).length;
  const featuredCount = products.filter((product) => product.is_featured && product.is_active).length;

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Gestion du magasin</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Catalogue</h1>
          <p className="mt-1 text-sm text-muted-foreground">Retrouvez et modifiez vos produits en quelques clics.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline"><Link href="/">Voir la boutique <ExternalLink className="ml-2 h-4 w-4" /></Link></Button>
          <Button onClick={() => { setShowNewProduct((value) => !value); setExpanded(null); }}>
            <Plus className="mr-2 h-4 w-4" /> Ajouter un produit
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Metric label="Tous les produits" value={products.length} icon={<Package className="h-5 w-5" />} />
        <Metric label="Visibles en boutique" value={activeCount} icon={<Check className="h-5 w-5" />} />
        <Metric label="Mis en avant" value={featuredCount} icon={<SlidersHorizontal className="h-5 w-5" />} />
      </div>

      {showNewProduct ? (
        <Card id="new-product">
          <CardHeader className="flex flex-row items-center justify-between">
            <div><CardTitle>Nouveau produit</CardTitle><p className="mt-1 text-sm text-muted-foreground">Les prix sont saisis en euros et enregistrés en centimes.</p></div>
            <Button size="icon" variant="ghost" aria-label="Fermer" onClick={() => setShowNewProduct(false)}><X className="h-4 w-4" /></Button>
          </CardHeader>
          <CardContent><ProductForm categories={categories} /></CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><CardTitle>Produits</CardTitle><p className="mt-1 text-sm text-muted-foreground">{filtered.length} résultat{filtered.length > 1 ? "s" : ""} sur {products.length}</p></div>
            <details className="relative">
              <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted">
                <SlidersHorizontal className="h-4 w-4" /> Catégories
              </summary>
              <div className="absolute right-0 z-20 mt-2 max-h-64 w-64 overflow-auto rounded-xl border bg-background p-2 shadow-lg">
                <button type="button" onClick={() => setCategory("all")} className={`w-full rounded-md px-3 py-2 text-left text-sm hover:bg-muted ${category === "all" ? "bg-primary/10 font-semibold text-primary" : ""}`}>Toutes les catégories</button>
                {categories.map((item) => <button key={item.id} type="button" onClick={() => setCategory(item.id)} className={`w-full rounded-md px-3 py-2 text-left text-sm hover:bg-muted ${category === item.id ? "bg-primary/10 font-semibold text-primary" : ""}`}>{item.name}</button>)}
              </div>
            </details>
          </div>
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px]">
            <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un produit, SKU ou code-barres…" className="pl-9" /></div>
            <select aria-label="Filtrer par visibilité" value={visibility} onChange={(event) => setVisibility(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm">
              <option value="all">Tous les statuts</option><option value="active">Visibles en boutique</option><option value="inactive">Masqués / archivés</option>
            </select>
          </div>
          {(category !== "all" || visibility !== "all" || query) ? <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            Filtres actifs
            {category !== "all" ? <span className="rounded-full bg-secondary px-2.5 py-1">{categories.find((item) => item.id === category)?.name}</span> : null}
            {visibility !== "all" ? <span className="rounded-full bg-secondary px-2.5 py-1">{visibility === "active" ? "Visibles" : "Masqués"}</span> : null}
            <button type="button" onClick={() => { setQuery(""); setCategory("all"); setVisibility("all"); }} className="font-semibold text-primary hover:underline">Tout effacer</button>
          </div> : null}
        </CardHeader>
        <CardContent>
          {filtered.length ? <div className="grid gap-3">
            {filtered.map((product) => {
              const categoryName = categories.find((item) => item.id === product.category_id)?.name ?? "Sans catégorie";
              const isExpanded = expanded === product.id;
              return <article key={product.id} className={`overflow-hidden rounded-xl border transition-colors ${isExpanded ? "border-primary/50 bg-primary/[0.02]" : "hover:border-primary/30"}`}>
                <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:p-4">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="flex size-[68px] shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-[#f7f6f1]">
                      {product.image_url ? <img src={product.image_url} alt="" className="h-full w-full object-contain" /> : <Package className="h-6 w-6 text-muted-foreground/50" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate font-semibold">{product.name}</h3>
                        {!product.is_active ? <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">Masqué</span> : <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800">Visible</span>}
                        {product.is_featured ? <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">En avant</span> : null}
                      </div>
                      <p className="mt-1 truncate text-xs text-muted-foreground">{categoryName}{product.sku ? ` · SKU ${product.sku}` : ""}</p>
                      <p className="mt-1 font-semibold text-primary">{formatPrice(product.price_cents)} <span className="font-normal text-xs text-muted-foreground">/ {product.unit_label || (product.unit_type === "weight" ? "kg" : "pièce")}</span></p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 sm:ml-auto">
                    <Button type="button" size="sm" variant={isExpanded ? "secondary" : "outline"} onClick={() => setExpanded(isExpanded ? null : product.id)} className="flex-1 sm:flex-none">
                      <Edit3 className="mr-2 h-4 w-4" /> {isExpanded ? "Fermer" : "Modifier"}
                      {isExpanded ? <ChevronUp className="ml-2 h-4 w-4" /> : <ChevronDown className="ml-2 h-4 w-4" />}
                    </Button>
                  </div>
                </div>
                {isExpanded ? <div className="space-y-4 border-t bg-background p-4 sm:p-5">
                  <form action={saveProductAction} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    <input type="hidden" name="id" value={product.id} />
                    <Field id={`pn-${product.id}`} label="Nom du produit" name="name" value={product.name} required />
                    <Field id={`ps-${product.id}`} label="URL" name="slug" value={product.slug} required />
                    <Field id={`pp-${product.id}`} label="Prix (€)" name="price_eur" value={(product.price_cents / 100).toFixed(2)} required />
                    <SelectField id={`pc-${product.id}`} label="Catégorie" name="category_id" value={product.category_id ?? ""} options={[{value:"",label:"Sans catégorie"}, ...categories.map((item) => ({value:item.id,label:item.name}))]} />
                    <SelectField id={`pu-${product.id}`} label="Type de vente" name="unit_type" value={product.unit_type} options={[{value:"piece",label:"À la pièce"},{value:"weight",label:"Au poids"}]} />
                    <Field id={`pul-${product.id}`} label="Unité affichée" name="unit_label" value={product.unit_label ?? ""} />
                    <Field id={`pv-${product.id}`} label="TVA (%)" name="vat_rate" value={String(product.vat_rate)} type="number" />
                    <Field id={`po-${product.id}`} label="Ordre d'affichage" name="sort_order" value={String(product.sort_order)} type="number" />
                    <Field id={`psku-${product.id}`} label="SKU" name="sku" value={product.sku ?? ""} />
                    <Field id={`pbar-${product.id}`} label="Code-barres" name="barcode" value={product.barcode ?? ""} />
                    <Field id={`porigin-${product.id}`} label="Pays d'origine" name="origin_country" value={product.origin_country ?? ""} />
                    <div className="space-y-1 sm:col-span-2 xl:col-span-3"><Label htmlFor={`pd-${product.id}`}>Description</Label><textarea id={`pd-${product.id}`} name="description" defaultValue={product.description ?? ""} rows={3} className="w-full rounded-md border bg-background px-3 py-2 text-sm" /></div>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 sm:col-span-2 xl:col-span-3">
                      <CheckField name="is_active" label="Visible en boutique" checked={product.is_active} />
                      <CheckField name="is_featured" label="Mettre en avant" checked={product.is_featured} />
                      <CheckField name="is_halal_certified" label="Certifié halal" checked={product.is_halal_certified} />
                      <Button type="submit" className="sm:ml-auto"><Check className="mr-2 h-4 w-4" /> Enregistrer les modifications</Button>
                    </div>
                  </form>
                  <ProductImageUpload productId={product.id} imageUrl={product.image_url} />
                  {stores.length ? <div className="border-t pt-4"><p className="mb-3 text-xs font-bold uppercase tracking-wide text-muted-foreground">Disponibilité par magasin</p><div className="flex flex-wrap gap-3">{stores.map((store) => {
                    const inStock = stock.find((item) => item.product_id === product.id && item.store_id === store.id)?.in_stock ?? true;
                    return <form action={toggleProductStockAction} key={store.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/50 px-3 py-2">
                      <input type="hidden" name="product_id" value={product.id} /><input type="hidden" name="store_id" value={store.id} /><input type="hidden" name="in_stock" value={String(!inStock)} />
                      <span className="text-sm">{store.name}: <strong>{inStock ? "En stock" : "Rupture"}</strong></span>
                      <Button size="sm" variant="outline">{inStock ? "Marquer en rupture" : "Remettre en stock"}</Button>
                    </form>;
                  })}</div></div> : null}
                  <div className="flex justify-end border-t pt-3"><form action={archiveCatalogItemAction} onSubmit={(event) => { if (!window.confirm("Masquer ce produit de la boutique ?")) event.preventDefault(); }}>
                    <input type="hidden" name="id" value={product.id} /><input type="hidden" name="kind" value="product" />
                    <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive"><Archive className="mr-2 h-4 w-4" /> Archiver le produit</Button>
                  </form></div>
                </div> : null}
              </article>;
            })}
          </div> : <div className="rounded-xl border border-dashed p-10 text-center"><Search className="mx-auto h-8 w-8 text-muted-foreground" /><p className="mt-3 font-semibold">Aucun produit trouvé</p><p className="mt-1 text-sm text-muted-foreground">Essayez un autre mot-clé ou retirez les filtres.</p></div>}
        </CardContent>
      </Card>

      <details className="group rounded-xl border bg-card">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 font-semibold">
          <span>Gérer les catégories <span className="ml-1 text-sm font-normal text-muted-foreground">({categories.length})</span></span>
          <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="grid gap-5 border-t p-4 xl:grid-cols-2">
          <Card><CardHeader><CardTitle className="text-base">Ajouter une catégorie</CardTitle></CardHeader><CardContent>
            <form action={saveCategoryAction} className="grid gap-3 sm:grid-cols-2">
              <Field id="category-name" label="Nom" name="name" value="" required />
              <Field id="category-slug" label="URL (facultatif)" name="slug" value="" />
              <Field id="category-order" label="Ordre" name="sort_order" value="0" type="number" />
              <CheckField name="is_active" label="Visible sur la boutique" checked />
              <Button type="submit" className="sm:col-span-2">Créer la catégorie</Button>
            </form>
          </CardContent></Card>
          <Card><CardHeader><CardTitle className="text-base">Catégories existantes</CardTitle></CardHeader><CardContent className="space-y-3">
            {categories.map((item) => <div key={item.id} className="rounded-lg border p-3">
              <form action={saveCategoryAction} className="grid gap-2 sm:grid-cols-[1fr_1fr_80px]">
                <input type="hidden" name="id" value={item.id} />
                <Field id={`cat-name-${item.id}`} label="Nom" name="name" value={item.name} required />
                <Field id={`cat-slug-${item.id}`} label="URL" name="slug" value={item.slug} required />
                <Field id={`cat-order-${item.id}`} label="Ordre" name="sort_order" value={String(item.sort_order)} type="number" />
                <div className="flex items-center justify-between gap-3 sm:col-span-3"><CheckField name="is_active" label="Active" checked={item.is_active} /><Button size="sm" variant="outline">Enregistrer</Button></div>
              </form>
              <form action={archiveCatalogItemAction} className="mt-2"><input type="hidden" name="id" value={item.id} /><input type="hidden" name="kind" value="category" /><Button size="sm" variant="ghost" className="text-destructive">Archiver</Button></form>
            </div>)}
          </CardContent></Card>
        </div>
      </details>
    </div>
  );
}

function Metric({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) {
  return <Card><CardContent className="flex items-center justify-between p-4"><div><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-bold tabular-nums">{value}</p></div><span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">{icon}</span></CardContent></Card>;
}

function Field({ id, label, name, value, type = "text", required = false }: { id: string; label: string; name: string; value: string; type?: string; required?: boolean }) {
  return <div className="space-y-1"><Label htmlFor={id}>{label}</Label><Input id={id} name={name} type={type} defaultValue={value} required={required} /></div>;
}

function SelectField({ id, label, name, value, options }: { id: string; label: string; name: string; value: string; options: {value:string;label:string}[] }) {
  return <div className="space-y-1"><Label htmlFor={id}>{label}</Label><select id={id} name={name} defaultValue={value} className="h-10 w-full rounded-md border bg-background px-3 text-sm">{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div>;
}

function CheckField({ name, label, checked }: { name: string; label: string; checked: boolean }) {
  return <label className="flex items-center gap-2 text-sm"><input type="checkbox" name={name} defaultChecked={checked} className="size-4 rounded border-input accent-primary" />{label}</label>;
}

function ProductForm({ categories }: { categories: Category[] }) {
  return <form action={saveProductAction} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
    <Field id="new-name" label="Nom du produit" name="name" value="" required />
    <Field id="new-slug" label="URL (facultatif)" name="slug" value="" />
    <Field id="new-price" label="Prix (€)" name="price_eur" value="" required />
    <SelectField id="new-category" label="Catégorie" name="category_id" value="" options={[{value:"",label:"Sans catégorie"}, ...categories.map((item) => ({value:item.id,label:item.name}))]} />
    <SelectField id="new-unit" label="Type de vente" name="unit_type" value="piece" options={[{value:"piece",label:"À la pièce"},{value:"weight",label:"Au poids"}]} />
    <Field id="new-unit-label" label="Unité affichée" name="unit_label" value="" />
    <Field id="new-vat" label="TVA (%)" name="vat_rate" value="5.5" type="number" />
    <Field id="new-sort" label="Ordre d'affichage" name="sort_order" value="0" type="number" />
    <Field id="new-sku" label="SKU" name="sku" value="" />
    <Field id="new-barcode" label="Code-barres" name="barcode" value="" />
    <Field id="new-origin" label="Pays d'origine" name="origin_country" value="" />
    <div className="space-y-1 sm:col-span-2 xl:col-span-3"><Label htmlFor="new-description">Description</Label><textarea id="new-description" name="description" rows={3} className="w-full rounded-md border bg-background px-3 py-2 text-sm" /></div>
    <div className="flex flex-wrap items-center gap-5 sm:col-span-2 xl:col-span-3">
      <CheckField name="is_active" label="Visible en boutique" checked />
      <CheckField name="is_featured" label="Mettre en avant" checked={false} />
      <CheckField name="is_halal_certified" label="Certifié halal" checked={false} />
      <Button type="submit"><Plus className="mr-2 h-4 w-4" /> Créer le produit</Button>
    </div>
  </form>;
}
