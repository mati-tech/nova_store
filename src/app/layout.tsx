import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { PwaInstallPrompt } from "@/components/pwa-install-prompt";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  // metadataBase lets Open Graph / canonical URLs resolve correctly once the
  // site URL env var is set; falls back to localhost in dev.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "Nova Market",
    template: "%s · Nova Market",
  },
  description: "Votre épicerie en ligne — commandez en ligne, retrait en magasin ou livraison.",
  applicationName: "Nova Market",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/apple-touch-icon.png",
    shortcut: "/icons/favicon-32.png",
  },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "Nova Market",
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
      <body className={`${inter.variable} font-sans antialiased`}>
        {children}
        <PwaInstallPrompt />
      </body>
    </html>
  );
}
