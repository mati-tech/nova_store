import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Clock3,
  MapPin,
  PackageCheck,
  ShoppingBasket,
  Sparkles,
  Store,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const benefits = [
  {
    icon: Store,
    title: "Le commerce de proximité",
    description:
      "Une épicerie de quartier à Schiltigheim, avec une équipe proche de ses clients.",
  },
  {
    icon: PackageCheck,
    title: "Un retrait pratique",
    description:
      "Une équipe de proximité pour vous renseigner sur les produits et les services du magasin.",
  },
  {
    icon: Sparkles,
    title: "Une expérience simple",
    description:
      "Retrouvez facilement les informations utiles avant de passer commande.",
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#fbfaf6] text-[#18251b]">
      <div className="bg-[#183c28] px-4 py-2.5 text-center text-xs font-medium tracking-wide text-white sm:text-sm">
        <span className="inline-flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-[#f4b65f]" />
          Votre épicerie de quartier à Schiltigheim
        </span>
      </div>

      <header className="sticky top-0 z-30 border-b border-[#e8e8df] bg-[#fbfaf6]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" aria-label="Nova Market, accueil" className="flex items-center gap-3">
            <Image
              src="/logo-nova-market.jpg"
              alt="Nova Market"
              width={48}
              height={48}
              priority
              className="h-11 w-11 rounded-xl object-cover"
            />
            <span className="text-xl font-black tracking-tight sm:text-2xl">
              nova<span className="text-[#398447]">.</span>
              <span className="ml-1 text-[#27372b]">market</span>
            </span>
          </Link>

          <nav aria-label="Navigation principale" className="hidden items-center gap-8 text-sm font-semibold text-[#526055] md:flex">
            <a className="transition-colors hover:text-[#28723c]" href="#accueil">Accueil</a>
            <a className="transition-colors hover:text-[#28723c]" href="#avantages">Notre engagement</a>
            <a className="transition-colors hover:text-[#28723c]" href="#magasin">Le magasin</a>
          </nav>

          <Button asChild className="h-11 rounded-full bg-[#28723c] px-5 font-semibold text-white shadow-sm hover:bg-[#205d31]">
            <a href="#magasin">
              Nous trouver <ArrowRight className="h-4 w-4" />
            </a>
          </Button>
        </div>
      </header>

      <section id="accueil" className="relative isolate">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_38%,rgba(204,224,190,0.62),transparent_38%),linear-gradient(115deg,#fbfaf6_0%,#f2f5eb_58%,#e9f0e2_100%)]" />
        <div className="mx-auto grid min-h-[610px] max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-24">
          <div className="max-w-2xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#d6e4d1] bg-white/75 px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-[#347447] shadow-sm">
              <span className="h-2 w-2 rounded-full bg-[#64a66a]" />
              Bienvenue chez Nova Market
            </div>
            <h1 className="text-balance text-[2.8rem] font-black leading-[1.06] tracking-[-0.055em] text-[#183c28] sm:text-6xl lg:text-[4.35rem]">
              Le goût des bonnes choses,{" "}
              <span className="text-[#4d8c50]">tout près de chez vous.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-[#647166] sm:text-lg">
              Découvrez Nova Market, votre épicerie à Schiltigheim. Une adresse
              de quartier pour faire vos courses simplement et retrouver les
              informations essentielles avant votre visite.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-14 rounded-full bg-[#28723c] px-7 text-base font-bold text-white shadow-[0_12px_30px_rgba(40,114,60,0.2)] hover:bg-[#205d31]">
                <a href="#magasin">
                  Découvrir le magasin <ArrowRight className="h-5 w-5" />
                </a>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-14 rounded-full border-[#cbd8c8] bg-white/70 px-7 text-base font-bold text-[#284b32] hover:bg-white">
                <a href="#avantages">En savoir plus</a>
              </Button>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-[#dce4d8] pt-6 text-sm font-medium text-[#68766a]">
              <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4 text-[#43834b]" /> Schiltigheim, Alsace</span>
              <span className="inline-flex items-center gap-2"><Store className="h-4 w-4 text-[#43834b]" /> Commerce de proximité</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[540px]">
            <div className="absolute -right-7 top-4 h-40 w-40 rounded-full bg-[#e6b66e]/25 blur-2xl" />
            <div className="absolute -bottom-8 -left-8 h-48 w-48 rounded-full bg-[#75a979]/25 blur-3xl" />
            <div className="relative rounded-[2.25rem] border border-white/80 bg-white/60 p-3 shadow-[0_35px_90px_rgba(35,67,42,0.13)] backdrop-blur">
              <div className="relative flex min-h-[420px] flex-col justify-between overflow-hidden rounded-[1.7rem] bg-[#1d492f] p-8 text-white sm:min-h-[470px] sm:p-10">
                <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full border border-white/10" />
                <div className="absolute -right-8 -top-8 h-48 w-48 rounded-full border border-white/10" />
                <div className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-[#6b9b61]/25 blur-2xl" />
                <div className="relative">
                  <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-[#e2edda]">
                    L'esprit Nova Market
                  </span>
                  <p className="mt-8 max-w-sm text-4xl font-black leading-tight tracking-tight sm:text-5xl">
                    Les courses du quotidien, avec le sourire.
                  </p>
                </div>
                <div className="relative mt-12 flex items-end justify-between gap-5">
                  <div>
                    <p className="text-sm font-medium text-[#d0dfcf]">Rendez-nous visite</p>
                    <p className="mt-1 text-lg font-bold">À Schiltigheim</p>
                  </div>
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#f2b75e] text-[#25452d] shadow-lg">
                    <ShoppingBasket className="h-8 w-8" />
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-6 left-5 flex items-center gap-3 rounded-2xl border border-[#e7e9df] bg-white px-4 py-3 shadow-xl sm:-left-8 sm:px-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf5e9] text-[#347447]"><MapPin className="h-5 w-5" /></span>
              <span><span className="block text-xs font-medium text-[#7b867b]">Notre adresse</span><span className="block text-sm font-extrabold text-[#263b2b]">Route de Bischwiller</span></span>
            </div>
          </div>
        </div>
      </section>

      <section id="avantages" className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[#4c8a52]">L'expérience Nova Market</p>
          <h2 className="mt-4 text-3xl font-black tracking-tight text-[#183c28] sm:text-4xl">Le commerce de quartier, en toute simplicité.</h2>
          <p className="mt-4 text-base leading-7 text-[#6b786d]">Une expérience pensée autour de l'essentiel : proximité, clarté et simplicité.</p>
        </div>
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {benefits.map(({ icon: Icon, title, description }, index) => (
            <article key={title} className="group rounded-3xl border border-[#e8eade] bg-white p-7 shadow-[0_8px_30px_rgba(29,55,34,0.035)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(29,55,34,0.09)]">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eef5e9] text-[#347447] transition-colors group-hover:bg-[#28723c] group-hover:text-white">
                <Icon className="h-6 w-6" />
              </div>
              <p className="mt-7 text-xs font-bold tracking-widest text-[#9aa398]">0{index + 1}</p>
              <h3 className="mt-2 text-xl font-extrabold tracking-tight text-[#213b29]">{title}</h3>
              <p className="mt-3 text-sm leading-7 text-[#6b786d]">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="magasin" className="bg-[#f0f3e9] py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_0.8fr] lg:items-center lg:px-8">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#4c8a52]">À deux pas de chez vous</p>
            <h2 className="mt-4 max-w-xl text-3xl font-black tracking-tight text-[#183c28] sm:text-4xl">Retrouvons-nous en magasin.</h2>
            <p className="mt-5 max-w-lg leading-8 text-[#667467]">Passez nous voir à Schiltigheim. Consultez les informations du magasin ou contactez l'équipe pour préparer votre visite.</p>
            <div className="mt-8 space-y-4">
              <div className="flex items-start gap-3"><MapPin className="mt-1 h-5 w-5 shrink-0 text-[#43834b]" /><p className="font-semibold text-[#294331]">103 Route de Bischwiller, 67300 Schiltigheim</p></div>
              <div className="flex items-start gap-3"><Clock3 className="mt-1 h-5 w-5 shrink-0 text-[#43834b]" /><p className="text-sm leading-6 text-[#667467]">Les horaires seront affichés ici dès qu'ils auront été confirmés par le magasin.</p></div>
            </div>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-12 rounded-full bg-[#28723c] px-6 font-bold text-white hover:bg-[#205d31]">
                <a href="https://www.google.com/maps/search/?api=1&query=103+Route+de+Bischwiller+67300+Schiltigheim" target="_blank" rel="noreferrer">
                  Itinéraire <ArrowRight className="h-4 w-4" />
                </a>
              </Button>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-[2rem] bg-[#1d492f] p-8 text-white shadow-xl sm:p-10">
            <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full border border-white/10" />
            <Truck className="relative h-9 w-9 text-[#f2b75e]" />
            <h3 className="relative mt-8 text-2xl font-black">Une question avant votre visite ?</h3>
            <p className="relative mt-3 text-sm leading-7 text-[#d2dfd1]">Notre équipe pourra vous renseigner sur les produits disponibles et les modalités de commande.</p>
            <p className="relative mt-8 border-t border-white/15 pt-5 text-xs font-semibold uppercase tracking-[0.16em] text-[#c5d8c2]">Nova Market · Schiltigheim</p>
          </div>
        </div>
      </section>

      <footer className="bg-[#163824] text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <Link href="/" className="text-xl font-black tracking-tight">nova<span className="text-[#8fc58c]">.</span>market</Link>
          <p className="text-sm text-[#c4d2c4]">103 Route de Bischwiller, 67300 Schiltigheim</p>
          <p className="text-xs text-[#aebfae]">© {new Date().getFullYear()} Nova Market. Tous droits réservés.</p>
        </div>
      </footer>
    </main>
  );
}
