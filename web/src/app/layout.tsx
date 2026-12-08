import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed, Courier_Prime } from "next/font/google";
import "./globals.css";
import { loadBundle, REPO_URL } from "@/lib/data";
import { MethodologyProvider } from "@/components/controls/MethodologyContext";
import { ProvenanceProvider } from "@/components/provenance/ProvenanceContext";
import { TelemetryRibbon } from "@/components/layout/TelemetryRibbon";
import { SiteFooter, SiteHeader } from "@/components/layout/SiteHeader";
import { SyntheticBanner } from "@/components/layout/SyntheticBanner";

// Ledger design system: condensed caps for headings and labels, Barlow for text, Courier Prime for every figure.
const barlowCondensed = Barlow_Condensed({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-barlow-condensed", display: "swap" });
const barlow = Barlow({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-barlow", display: "swap" });
const courierPrime = Courier_Prime({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], variable: "--font-courier-prime", display: "swap" });

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Actuary: life expectancy for cryptocurrencies", template: "%s · Actuary" },
  description:
    "How long does a cryptocurrency live? Life tables built from all 39,420 ids in the CoinMarketCap registry, dead coins included, plus a survival certificate for any coin. Every number traces to a keyless CMC API call.",
  openGraph: { title: "Half of all cryptocurrencies are dead within 17 months", description: "Life tables for every coin CoinMarketCap ever listed, dead ones included. Check any coin's odds of surviving 1, 3 and 5 years. #BuildwithCMC", type: "website", siteName: "Actuary" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#E6EEDF" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const summary = loadBundle("summary");
  return (
    <html lang="en" className={`${barlowCondensed.variable} ${barlow.variable} ${courierPrime.variable}`}>
      <body className="min-h-screen bg-paper text-ink">
        <ProvenanceProvider repoUrl={REPO_URL}>
          <MethodologyProvider summary={summary}>
            {summary?.synthetic && <SyntheticBanner />}
            <TelemetryRibbon summary={summary} />
            <SiteHeader />
            {children}
            <SiteFooter repoUrl={REPO_URL} datasetHash={summary?.dataset_sha256} freezeDate={summary?.freeze_date} mode={summary?.mode} />
          </MethodologyProvider>
        </ProvenanceProvider>
      </body>
    </html>
  );
}
