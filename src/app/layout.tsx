import type { Metadata, Viewport } from "next";
import { PwaInstallPrompt } from "@/components/pwa-install-prompt";
import { CartProvider } from "@/components/storefront/ordering";
import "./globals.css";

export const metadata: Metadata = {
  // metadataBase lets Open Graph / canonical URLs resolve correctly once the
  // site URL env var is set; falls back to localhost in dev.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "Nova Market",
    template: "%s · Nova Market",
  },
  description: "Découvrez les produits de Nova Market à Schiltigheim et préparez votre commande Click & Collect avec retrait en magasin.",
  applicationName: "Nova Market",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/logo-nova-market.jpg",
    apple: "/logo-nova-market.jpg",
    shortcut: "/icons/favicon-32.png",
  },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "Nova Market",
    images: ["/logo-nova-market.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#259B07",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try { if (localStorage.getItem("nova-theme") === "dark") document.documentElement.classList.add("dark"); } catch {}`,
          }}
        />
      </head>
      <body className="font-sans antialiased transition-colors duration-200">
        <CartProvider>{children}</CartProvider>
        <PwaInstallPrompt />
      </body>
    </html>
  );
}
