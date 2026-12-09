"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "Findings" },
  { href: "/graveyard", label: "Graveyard" },
  { href: "/methodology", label: "Methodology" },
];

/**
 * Logo D, "cohort bars": living share in ink, dead share in red. Same geometry as app/icon.svg, cropped to the bars.
 * Sized to Barlow's cap height (0.7em) and sat on the baseline, so it spans exactly the capitals beside it
 * (align-baseline overrides preflight's `svg { vertical-align: middle }`, which centred it on the x-height).
 */
function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="8 8 48 48" className={`inline-block h-[0.7em] w-[0.7em] align-baseline ${className}`} aria-hidden="true">
      <g fill="currentColor">
        <rect x="8" y="8" width="48" height="9" />
        <rect x="8" y="21" width="30" height="9" />
        <rect x="8" y="34" width="21" height="9" />
        <rect x="8" y="47" width="17" height="9" />
      </g>
      <g className="fill-vermilion">
        <rect x="41" y="21" width="15" height="9" />
        <rect x="32" y="34" width="24" height="9" />
        <rect x="28" y="47" width="28" height="9" />
      </g>
    </svg>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const isCurrent = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  return (
    <header className="sticky top-0 z-40 border-b-2 border-ink bg-paper">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-8 gap-y-1 px-4 py-2 md:px-8">
        <Link href="/" className="flex flex-wrap items-baseline gap-x-4 py-1">
          <span className="headline text-[30px] tracking-[0.08em]">
            <LogoMark className="mr-2.5" />
            Actuary
          </span>
          <span className="hidden text-[15px] text-ink-2 lg:inline">Life expectancy for cryptocurrencies</span>
        </Link>
        {/* sticky, so it stays two rows on a phone: logo + CTA, then the links; on md+ the CTA moves after the links */}
        <Link href="/certificate" aria-current={isCurrent("/certificate") ? "page" : undefined} className="btn btn-red px-3 py-1.5 text-[14px] md:order-last">
          Check a coin
        </Link>
        <nav className="order-last flex w-full flex-wrap items-center gap-x-4 gap-y-1 md:order-none md:ml-auto md:w-auto md:gap-x-7" aria-label="Main">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isCurrent(n.href) ? "page" : undefined}
              className={`border-b-2 py-2.5 font-display text-[14px] font-semibold uppercase tracking-[0.06em] md:text-[17px] md:tracking-[0.08em] ${isCurrent(n.href) ? "border-vermilion" : "border-transparent hover:border-ink"}`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter({ repoUrl }: { repoUrl: string }) {
  const columns: { title: string; links: { href: string; label: string; external?: boolean }[] }[] = [
    { title: "Explore", links: [...NAV, { href: "/certificate", label: "Coin certificate" }] },
    {
      title: "Data",
      links: [
        { href: `${repoUrl}/tree/main/docs/proof`, label: "Raw API responses", external: true },
        { href: "/api/proof/manifest.json", label: "Receipt manifest", external: true },
        { href: `${repoUrl}/blob/main/docs/api-feedback.md`, label: "API feedback", external: true },
        { href: "https://coinmarketcap.com/api/", label: "CoinMarketCap API", external: true },
      ],
    },
    {
      title: "Project",
      links: [
        { href: repoUrl, label: "Source code", external: true },
        { href: `${repoUrl}/blob/main/LICENSE`, label: "MIT license", external: true },
        { href: "https://x.com/hashtag/BuildwithCMC", label: "#BuildwithCMC", external: true },
      ],
    },
  ];
  return (
    <footer className="mt-16 border-t-2 border-ink bg-paper-deep">
      <div className="mx-auto max-w-[1240px] px-4 md:px-8">
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 py-12 md:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
          <div className="col-span-2 space-y-3 md:col-span-1">
            <Link href="/" className="headline inline-block text-[26px] tracking-[0.08em]">
              <LogoMark className="mr-2" />
              Actuary
            </Link>
            <p className="max-w-[36ch] text-[15px] text-ink-2">
              Life tables for every coin CoinMarketCap ever listed, dead ones included. Built for <span className="num">#BuildwithCMC</span>, Data &amp; Visualisation track.
            </p>
          </div>
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="kicker mb-3">{col.title}</h2>
              <ul className="space-y-2 text-[15px]">
                {col.links.map((l) => (
                  <li key={l.href}>
                    {l.external ? (
                      <a href={l.href} target="_blank" rel="noreferrer" className="hover:text-slate hover:underline">
                        {l.label}
                      </a>
                    ) : (
                      <Link href={l.href} className="hover:text-slate hover:underline">
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="flex flex-col gap-2 border-t border-rule py-5 text-[13px] text-ink-2 md:flex-row md:justify-between md:gap-8">
          <p>© 2026 Actuary · MIT license</p>
          <p>Coin data from the CoinMarketCap API. Figures are statistical associations, not investment advice.</p>
        </div>
      </div>
    </footer>
  );
}
