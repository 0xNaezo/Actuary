import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Newsreader } from "next/font/google";
import "./globals.css";
import { loadBundle, REPO_URL } from "@/lib/data";
import { MethodologyProvider } from "@/components/controls/MethodologyContext";
import { ProvenanceProvider } from "@/components/provenance/ProvenanceContext";
import { TelemetryRibbon } from "@/components/layout/TelemetryRibbon";
import { SiteFooter, SiteHeader } from "@/components/layout/SiteHeader";
import { SyntheticBanner } from "@/components/layout/SyntheticBanner";

const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader", display: "swap", style: ["normal", "italic"] });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Actuary — Life tables for 13 years of crypto", template: "%s · Actuary" },
  description:
    "Kaplan–Meier life tables, a Weibull Lindy test, Cox vintage risk and survivorship forensics over the CoinMarketCap archive (2013–2026). Every number traces to a CMC API call.",
  openGraph: { title: "Actuary — How long does a cryptocurrency live?", description: "Life tables, mortality risk & survivorship forensics for the CoinMarketCap archive. #BuildwithCMC", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#F7F4ED" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const summary = loadBundle("summary");
  return (
    <html lang="en" className={`${newsreader.variable} ${inter.variable} ${jetbrains.variable}`}>
      <body className="min-h-screen bg-paper text-ink">
        <ProvenanceProvider repoUrl={REPO_URL}>
          <MethodologyProvider summary={summary}>
            {summary?.synthetic && <SyntheticBanner />}
            <TelemetryRibbon summary={summary} />
            <SiteHeader freezeDate={summary?.freeze_date} mode={summary?.mode} />
            {children}
            <SiteFooter repoUrl={REPO_URL} datasetHash={summary?.dataset_sha256} />
          </MethodologyProvider>
        </ProvenanceProvider>
      </body>
    </html>
  );
}
