import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ShoppingBasket, Truck, Store, Leaf } from "lucide-react";
import { isSetupComplete } from "@/lib/auth";

/**
 * Temporary landing page for Phase 0/2.
 * Phase 5 replaces this with the real storefront (banner, categories,
 * featured products) driven by the database and admin settings.
 */
export default async function HomePage() {
  // On a fresh install with no owner yet, guide to the setup wizard.
  if (!(await isSetupComplete())) {
    redirect("/setup");
  }
  return (
    <main className="min-h-screen">
      {/* Top bar */}
      <header className="border-b bg-background">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-extrabold tracking-tight">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Leaf className="h-5 w-5" />
            </span>
            <span className="text-xl">
              Nova <span className="text-primary">Market</span>
            </span>
          </Link>
          <nav className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/">Boutique</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/">
                <ShoppingBasket className="h-4 w-4" />
                Panier
              </Link>
            </Button>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-b from-secondary to-background">
        <div className="container flex flex-col items-center gap-6 py-20 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1 text-sm font-medium text-primary">
            <Leaf className="h-4 w-4" /> Des produits frais chaque jour
          </span>
          <h1 className="max-w-2xl text-balance text-4xl font-extrabold tracking-tight sm:text-5xl">
            Des produits frais, <span className="text-primary">livrés</span> ou{" "}
            <span className="text-accent">à emporter</span>
          </h1>
          <p className="max-w-xl text-pretty text-lg text-muted-foreground">
            Commandez en ligne et récupérez en magasin, ou faites-vous livrer. Nova Market,
            votre épicerie de quartier à Schiltigheim.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" asChild>
              <Link href="/">Commander maintenant</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/">Voir les catégories</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Value props */}
      <section className="container grid gap-6 py-16 sm:grid-cols-3">
        <Feature icon={<Store className="h-6 w-6" />} title="Click & Collect" desc="Commandez en ligne, retirez en magasin à l'heure qui vous arrange." />
        <Feature icon={<Truck className="h-6 w-6" />} title="Livraison" desc="Faites-vous livrer vos courses directement chez vous." />
        <Feature icon={<Leaf className="h-6 w-6" />} title="Produits frais" desc="Un large choix de produits de qualité, mis à jour chaque jour." />
      </section>

      <footer className="border-t">
        <div className="container flex flex-col items-center gap-2 py-8 text-center text-sm text-muted-foreground">
          <p>103 Route de Bischwiller, 67300 Schiltigheim</p>
          <p>© {new Date().getFullYear()} Nova Market — Tous droits réservés</p>
        </div>
      </footer>
    </main>
  );
}

function Feature({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border bg-card p-6">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </span>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="text-sm text-muted-foreground">{desc}</p>
    </div>
  );
}
