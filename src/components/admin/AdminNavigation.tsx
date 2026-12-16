"use client";

import * as Dialog from "@radix-ui/react-dialog";
import {
  LayoutDashboard,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type AdminNavigationProps = {
  isOwner: boolean;
  variant: "mobile" | "desktop";
};

const navigation = [
  { href: "/admin", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Commandes", icon: ShoppingBag },
  { href: "/admin/catalog", label: "Catalogue", icon: Package },
  { href: "/admin/inventory", label: "Stock", icon: Warehouse },
  { href: "/admin/team", label: "Administrateurs", icon: Users },
  { href: "/admin/settings", label: "Paramètres", icon: Settings, ownerOnly: true },
];

function isActivePath(pathname: string, href: string) {
  return href === "/admin"
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

function NavigationLinks({
  pathname,
  isOwner,
  closeOnNavigate = false,
}: {
  pathname: string;
  isOwner: boolean;
  closeOnNavigate?: boolean;
}) {
  return (
    <nav aria-label="Navigation administration" className="flex flex-col gap-1">
      {navigation
        .filter((item) => !item.ownerOnly || isOwner)
        .map((item) => {
          const Icon = item.icon;
          const active = isActivePath(pathname, item.href);
          const link = (
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );

          return (
            <div key={item.href}>
              {closeOnNavigate ? <Dialog.Close asChild>{link}</Dialog.Close> : link}
            </div>
          );
        })}
    </nav>
  );
}

export function AdminNavigation({ isOwner, variant }: AdminNavigationProps) {
  const pathname = usePathname();

  if (variant === "desktop") {
    return (
      <aside className="hidden w-56 shrink-0 border-r bg-background p-4 lg:block">
        <NavigationLinks pathname={pathname} isOwner={isOwner} />
      </aside>
    );
  }

  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label="Ouvrir le menu d’administration"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-background text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out" />
        <Dialog.Content className="fixed inset-y-0 left-0 z-50 flex h-[100dvh] w-[min(88vw,320px)] flex-col border-r bg-background p-5 shadow-xl focus:outline-none">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div>
              <Dialog.Title className="font-semibold">Menu administration</Dialog.Title>
              <Dialog.Description className="mt-1 text-xs text-muted-foreground">
                Navigation de Nova Market
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Fermer le menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>
          <NavigationLinks pathname={pathname} isOwner={isOwner} closeOnNavigate />
          <p className="mt-auto border-t pt-4 text-xs text-muted-foreground">
            Nova Market · Administration
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
