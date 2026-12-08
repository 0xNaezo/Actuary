"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { GraveyardIndex, ProvenanceRef } from "@/lib/types";
import { YearBars } from "@/components/graveyard/YearBars";
import { CAUSE_COLOR, CAUSE_LABEL, rowToObj, type GraveRow } from "@/components/graveyard/AutopsyModal";
import { LegendSwatch, Panel, Section } from "@/components/ui/Section";
import { ProvenancePill } from "@/components/provenance/ProvenancePill";
import { COLORS } from "@/components/charts/Axis";
import { cleanNotice, fmtDuration, fmtInt } from "@/lib/format";

const REFS: ProvenanceRef[] = [
  { endpoint: "GET /v1/cryptocurrency/map", fields: "data[].{first_historical_data,last_historical_data,is_active,status}", mode: "keyless", params: { listing_status: "active,inactive,untracked" } },
  { endpoint: "GET /v2/cryptocurrency/info", fields: 'data["<id>"].{date_added,notice}', mode: "keyless" },
];

/** Finding 4: listings vs deaths per calendar year; the title names the streak of years where deaths win. */
export function BirthsDeathsSection({ byYear }: { byYear: GraveyardIndex["by_year"] }) {
  const router = useRouter();
  // drop stray early years (a handful of back-dated listings) that would only stretch the axis
  const years = byYear.filter((y) => y.births + y.deaths >= 10);
  if (!years.length) return null;
  let start: (typeof years)[number] | null = null;
  for (let i = years.length - 1; i >= 0 && years[i].deaths > years[i].births; i--) start = years[i];
  const last = years[years.length - 1];
  const streak = start ? last.year - start.year + 1 : 0;
  const peak = years.reduce((a, b) => (b.births > a.births ? b : a));
  return (
    <Section
      id="births"
      number="4"
      title={start && streak >= 2 ? `Since ${start.year}, more coins die each year than get listed` : "Coins listed and coins dead, year by year"}
      dek={
        <>
          New listings peaked in {peak.year} at <span className="num">{fmtInt(peak.births)}</span> coins.
          {start && streak >= 2 && (
            <>
              {" "}
              In {start.year}, <span className="num">{fmtInt(start.births)}</span> coins were listed and <span className="num">{fmtInt(start.deaths)}</span> died. So far in {last.year} the count is <span className="num">{fmtInt(last.births)}</span> listed and{" "}
              <span className="num">{fmtInt(last.deaths)}</span> dead.
            </>
          )}
        </>
      }
      aside={<ProvenancePill refs={REFS} title="Births and deaths per year" />}
    >
      <Panel
        title={<div className="kicker">Coins listed and coins dead per year</div>}
        footer={
          <div className="flex flex-wrap gap-3">
            <LegendSwatch color={COLORS.green} label="listed on CMC that year" />
            <LegendSwatch color={COLORS.red} label="died that year (last data point)" />
            <span className="ml-auto">Click a year to list its dead. {last.year} runs to the freeze date.</span>
          </div>
        }
      >
        <YearBars data={years} onSelect={(y) => y && router.push(`/graveyard?year=${y}`)} height={260} />
      </Panel>
    </Section>
  );
}

/** A handful of named graves, in CoinMarketCap's own words where it published a notice. Set like an obituary column. */
export function FamousDeaths({ rows, total }: { rows: GraveRow[]; total: number }) {
  if (!rows.length) return null;
  return (
    <section className="border-t-2 border-ink pb-14 pt-6">
      <h2 className="headline text-[32px] md:text-[42px]">Obituaries</h2>
      <p className="mt-2 max-w-3xl text-[17px]">
        Six of the <span className="num">{fmtInt(total)}</span> dead coins. The quoted text is CoinMarketCap&apos;s own notice from the keyless <code className="num text-[15px]">v2/cryptocurrency/info</code> endpoint.{" "}
        <Link href="/graveyard" className="text-slate underline">
          All dead coins
        </Link>
      </p>
      <div className="mt-6 columns-1 gap-10 md:columns-2 [column-rule:1px_solid_var(--color-rule)]">
        {rows.map((r) => {
          const g = rowToObj(r);
          const notice = cleanNotice(g.notice);
          return (
            <Link key={g.id} href={`/graveyard?id=${g.id}`} className="group mb-6 block break-inside-avoid border-b border-rule pb-5">
              <div className="headline text-[24px] tracking-[0.02em] group-hover:underline">
                † {g.name} <span className="num text-[15px] font-normal normal-case text-ink-2">{g.symbol}</span>
              </div>
              <div className="num mt-0.5 text-[14px] text-ink-2">
                {g.birth?.slice(0, 4)}–{g.death?.slice(0, 4)}, lived {fmtDuration(g.life)} · <span className={CAUSE_COLOR[g.cause].split(" ")[0]}>{CAUSE_LABEL[g.cause].toLowerCase()}</span>
              </div>
              <p className="mt-2 text-[15px] leading-snug">{notice ? <>&ldquo;{/[.!?]$/.test(notice) ? notice : `${notice}…`}&rdquo;</> : <span className="text-ink-2">CoinMarketCap published no notice for it. The cause comes from the hand-checked list in pipeline/curated.</span>}</p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
