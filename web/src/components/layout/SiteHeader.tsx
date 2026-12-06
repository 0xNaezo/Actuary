import Link from "next/link";

const NAV = [
  { href: "/", label: "Report" },
  { href: "/certificate", label: "Certificate" },
  { href: "/graveyard", label: "Graveyard" },
  { href: "/methodology", label: "Methodology" },
];

export function SiteHeader({ freezeDate, mode }: { freezeDate?: string | null; mode?: string | null }) {
  return (
    <header className="border-b border-ink bg-paper">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-end justify-between gap-3 px-4 pb-3 pt-4 md:px-8">
        <Link href="/" className="group">
          <div className="kicker">Life tables · Mortality risk · Survivorship forensics</div>
          <div className="headline text-[34px] leading-none md:text-[42px]">
            Actuary<span className="text-vermilion">.</span>
          </div>
        </Link>
        <nav className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[14px]">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="text-ink-2 hover:text-ink hover:underline">
              {n.label}
            </Link>
          ))}
          <span className="num hidden text-[11px] text-ink-3 md:inline">
            {mode === "startup" ? "Startup backfill" : "Keyless dataset"} · frozen {freezeDate ?? "—"}
          </span>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter({ repoUrl, datasetHash }: { repoUrl: string; datasetHash?: string | null }) {
  return (
    <footer className="mt-16 border-t border-ink bg-paper-deep">
      <div className="mx-auto grid max-w-[1240px] gap-6 px-4 py-8 text-[13px] text-ink-2 md:grid-cols-3 md:px-8">
        <div>
          <div className="headline text-xl text-ink">Actuary</div>
          <p className="mt-1">
            An actuarial reading of the CoinMarketCap archive. Built for <span className="num">#BuildwithCMC</span> (Data &amp; Visualisation track). Powered by CoinMarketCap data.
          </p>
        </div>
        <div>
          <div className="kicker mb-1">Reproduce</div>
          <p>
            <code className="num">make verify</code> re-checks every receipt hash and runs the offline test suite — no API key needed.
          </p>
          <p className="num mt-1 break-all text-[11px]">dataset sha256: {datasetHash ?? "—"}</p>
        </div>
        <div>
          <div className="kicker mb-1">Links</div>
          <ul className="space-y-0.5">
            <li>
              <a className="underline" href={repoUrl} target="_blank" rel="noreferrer">
                Source code &amp; receipts (GitHub)
              </a>
            </li>
            <li>
              <a className="underline" href="/methodology">
                Methodology &amp; API feedback
              </a>
            </li>
            <li>
              <a className="underline" href="/judge">
                90-second judge tour
              </a>
            </li>
          </ul>
          <p className="mt-2 text-[11px] text-ink-3">Statistical associations, not investment advice. Hazard ratios are not causal effects.</p>
        </div>
      </div>
    </footer>
  );
}
