"use client";
import { useMemo, useState } from "react";
import Image from "next/image";
import { AlertTriangle, CheckCircle2, CircleHelp, Package, Search, Store } from "lucide-react";
import { formatPrice } from "@/lib/pricing";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { updateInventoryAvailabilityAction } from "./actions";
type Product = { id:string; name:string; slug:string; category_id:string|null; unit_type:"piece"|"weight"; unit_label:string|null; price_cents:number; is_active:boolean; image_url:string|null };
type Category = {id:string;name:string};
type Store = {id:string;name:string};
type Stock = {store_id:string;product_id:string;in_stock:boolean;updated_at:string};
export function InventoryManager({products,categories,stores,stock}:{products:Product[];categories:Category[];stores:Store[];stock:Stock[]}) {
  const [storeId,setStoreId]=useState(stores[0]?.id??"");
  const [query,setQuery]=useState("");
  const [categoryId,setCategoryId]=useState("all");
  const [filter,setFilter]=useState("all");
  const currentStock=useMemo(()=>new Map(stock.filter(x=>x.store_id===storeId).map(x=>[x.product_id,x])),[stock,storeId]);
  const filtered=products.filter(p=>{
    const term=query.trim().toLocaleLowerCase("fr-FR"), state=currentStock.get(p.id);
    const status=!state?"unset":state.in_stock?"available":"out";
    return (!term||p.name.toLocaleLowerCase("fr-FR").includes(term))&&(categoryId==="all"||p.category_id===categoryId)&&(filter==="all"||filter===status);
  });
  const available=products.filter(p=>currentStock.get(p.id)?.in_stock===true).length;
  const out=products.filter(p=>currentStock.get(p.id)?.in_stock===false).length;
  const unset=products.length-available-out;
  return <div className="space-y-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Gestion du magasin</p><h1 className="mt-1 text-3xl font-bold tracking-tight">Stock et disponibilité</h1><p className="mt-1 text-sm text-muted-foreground">Contrôlez quels produits peuvent être commandés.</p></div>
      {stores.length>1?<label className="grid gap-1 text-sm font-medium">Magasin<select value={storeId} onChange={e=>setStoreId(e.target.value)} className="h-10 min-w-48 rounded-md border bg-background px-3">{stores.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>:stores[0]?<span className="inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm"><Store className="h-4 w-4 text-primary"/>{stores[0].name}</span>:null}
    </div>
    {!stores.length?<Card><CardContent className="p-6 text-sm text-muted-foreground">Aucun magasin actif n’est configuré.</CardContent></Card>:<>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Produits actifs" value={products.length} icon={<Package className="h-5 w-5"/>}/>
        <Metric label="Confirmés en stock" value={available} icon={<CheckCircle2 className="h-5 w-5"/>}/>
        <Metric label="En rupture" value={out} icon={<AlertTriangle className="h-5 w-5"/>}/>
        <Metric label="Non renseignés" value={unset} icon={<CircleHelp className="h-5 w-5"/>}/>
      </div>
      {unset>0?<div role="status" className="flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"><AlertTriangle className="mt-0.5 h-5 w-5 shrink-0"/><p><strong>{unset} produit(s) sans statut enregistré.</strong> Pour le moment, le checkout les considère disponibles. Confirmez leur disponibilité ou marquez-les en rupture. Aucun statut n’a été modifié automatiquement.</p></div>:null}
      <Card><CardContent className="space-y-4 p-4">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_200px_200px]">
          <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><Input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Rechercher un produit…" className="pl-9"/></div>
          <select aria-label="Filtrer par catégorie" value={categoryId} onChange={e=>setCategoryId(e.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm"><option value="all">Toutes les catégories</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <select aria-label="Filtrer par disponibilité" value={filter} onChange={e=>setFilter(e.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm"><option value="all">Tous les statuts</option><option value="available">En stock</option><option value="out">En rupture</option><option value="unset">Non renseigné</option></select>
        </div>
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground"><span>{filtered.length} produit(s)</span><span>Les quantités exactes ne sont pas suivies dans cette version.</span></div>
      </CardContent></Card>
      <div className="grid gap-3">{filtered.map(p=>{
        const state=currentStock.get(p.id), status=!state?"unset":state.in_stock?"available":"out";
        return <article key={p.id} className="flex flex-col gap-3 rounded-xl border bg-card p-3 sm:flex-row sm:items-center sm:p-4">
          <div className="flex min-w-0 flex-1 items-center gap-3"><div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-secondary">{p.image_url?<Image src={p.image_url} alt="" width={56} height={56} className="h-full w-full object-contain" unoptimized/>:<Package className="h-6 w-6 text-muted-foreground/60"/>}</div>
            <div className="min-w-0"><h2 className="truncate font-semibold">{p.name}</h2><p className="mt-0.5 text-xs text-muted-foreground">{categories.find(c=>c.id===p.category_id)?.name??"Sans catégorie"} · {formatPrice(p.price_cents)} / {p.unit_label??(p.unit_type==="weight"?"kg":"pièce")}</p><div className="mt-1">{status==="available"?<span className="text-xs font-semibold text-emerald-700">En stock</span>:null}{status==="out"?<span className="text-xs font-semibold text-destructive">En rupture</span>:null}{status==="unset"?<span className="text-xs font-semibold text-amber-800">Non renseigné · considéré disponible</span>:null}</div></div>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            {status!=="available"?<form action={updateInventoryAvailabilityAction}><input type="hidden" name="store_id" value={storeId}/><input type="hidden" name="product_id" value={p.id}/><input type="hidden" name="in_stock" value="true"/><Button size="sm" variant="outline">Confirmer en stock</Button></form>:null}
            {status!=="out"?<form action={updateInventoryAvailabilityAction}><input type="hidden" name="store_id" value={storeId}/><input type="hidden" name="product_id" value={p.id}/><input type="hidden" name="in_stock" value="false"/><Button size="sm" variant="outline" className="text-destructive hover:text-destructive">Marquer en rupture</Button></form>:null}
          </div>
        </article>;
      })}{!filtered.length?<Card><CardContent className="p-8 text-center text-sm text-muted-foreground">Aucun produit ne correspond à ces filtres.</CardContent></Card>:null}</div>
    </>}
  </div>;
}
function Metric({label,value,icon}:{label:string;value:number;icon:React.ReactNode}){return <Card><CardContent className="flex items-center justify-between p-4"><div><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-bold tabular-nums">{value}</p></div><span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">{icon}</span></CardContent></Card>}
