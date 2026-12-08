"use client";

import { useEffect, useMemo, useState } from "react";
import type { CauseTag } from "@/lib/types";
import { useBundle } from "@/lib/useBundle";
import { AutopsyModal, CAUSE_COLOR, CAUSE_HELP, CAUSE_LABEL, rowToObj, type GraveRow } from "./AutopsyModal";
import { YearBars } from "./YearBars";
import { MiniBar } from "@/components/charts/Sparkline";
import { COLORS } from "@/components/charts/Axis";
import { Pending } from "@/components/ui/Pending";
import { ProvenancePill } from "@/components/provenance/ProvenancePill";
import { cleanNotice, fmtDate, fmtDuration, fmtInt, fmtUsd } from "@/lib/format";

const PEAKS: [string, number | null][] = [
  ["Top-10", 10],
  ["Top-50", 50],
  ["Top-100", 100],
  ["Top-500", 500],
  ["All", null],
];
const CAUSES: CauseTag[] = ["migration", "exploit_collapse", "liquidity_dryup", "silent_delisting", "untracked"];
type SortKey = "notable" | "name" | "birth" | "death" | "life" | "peak_rank" | "last_pairs" | "last_mcap";

/** Graves a visitor can recognise first: CMC published a reason (a hack, an SEC case), older ids before newer. */
function notability(r: GraveRow): number {
  const notice = !!r[15] && r[7] !== "migration";
  return (r[7] === "exploit_collapse" ? 2 : 0) + (notice ? 1 : 0);
}
const PAGE = 50;

function cmp(a: unknown, b: unknown): number {
  const na = a === null || a === undefined;
  const nb = b === null || b === undefined;
  if (na && nb) return 0;
  if (na) return 1; // nulls last
  if (nb) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b));
}

export function GraveyardExplorer() {
  const { data, loading } = useBundle("graveyard_index");
  const [q, setQ] = useState("");
  const [peak, setPeak] = useState<number | null>(null);
  const [year, setYear] = useState<number | null>(null);
  const [cause, setCause] = useState<CauseTag | null>(null);
  const [platform, setPlatform] = useState<string>("");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "notable", dir: 1 });
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<GraveRow | null>(null);

  // honour ?q= / ?id= deep links without useSearchParams (keeps the page static)
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const qq = sp.get("q") ?? sp.get("id");
    if (qq) setQ(qq);
    const y = Number(sp.get("year"));
    if (Number.isInteger(y) && y > 2000) setYear(y);
  }, []);
  useEffect(() => {
    if (!data) return;
    const sp = new URLSearchParams(window.location.search);
    const id = Number(sp.get("id"));
    if (Number.isInteger(id) && id > 0) {
      const r = data.rows.find((x) => x[0] === id);
      if (r) setOpen(r);
    }
  }, [data]);
  useEffect(() => setPage(0), [q, peak, year, cause, platform, sort]);

  const platforms = useMemo(() => {
    if (!data) return [];
    const c = new Map<string, number>();
    for (const r of data.rows) {
      const p = r[8] ?? "Native";
      c.set(p, (c.get(p) ?? 0) + 1);
    }
    return Array.from(c.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 14);
  }, [data]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const s = q.trim().toLowerCase();
    const sid = /^\d+$/.test(s) ? Number(s) : null;
    const rows = data.rows.filter((r) => {
      if (peak !== null && !(r[14] !== null && r[14] <= peak)) return false;
      if (year !== null && (!r[5] || Number(r[5].slice(0, 4)) !== year)) return false;
      if (cause && r[7] !== cause) return false;
      if (platform && (r[8] ?? "Native") !== platform) return false;
      if (s) {
        if (sid !== null) return r[0] === sid;
        return r[1].toLowerCase().includes(s) || r[2].toLowerCase() === s || r[2].toLowerCase().startsWith(s) || r[3].includes(s);
      }
      return true;
    });
    if (sort.key === "notable") return rows.sort((a, b) => notability(b) - notability(a) || a[0] - b[0]);
    const idx = { name: 1, birth: 4, death: 5, life: 6, peak_rank: 14, last_pairs: 10, last_mcap: 12 }[sort.key];
    return rows.sort((a, b) => {
      const av = a[idx];
      const bv = b[idx];
      const nullA = av === null || av === undefined;
      const nullB = bv === null || bv === undefined;
      if (nullA || nullB) return cmp(av, bv);
      return sort.dir * cmp(av, bv) || a[0] - b[0];
    });
  }, [data, q, peak, year, cause, platform, sort]);

  const maxLife = useMemo(() => (data ? Math.max(1, ...data.rows.map((r) => r[6] ?? 0)) : 1), [data]);
  // the keyless tier has no peak rank or last market cap: hide what would be a column of dashes
  const hasPeak = useMemo(() => !!data?.rows.some((r) => r[14] !== null), [data]);
  const hasMcap = useMemo(() => !!data?.rows.some((r) => r[12] !== null), [data]);

  if (loading) return <div className="card animate-pulse p-10 text-center text-ink-2">Opening the graveyard index…</div>;
  if (!data) {
    return (
      <Pending title="Graveyard index not in this dataset" unlockedBy={["GET /v1/cryptocurrency/map?listing_status=inactive", "GET /v2/cryptocurrency/info"]}>
        The graveyard is built from every inactive CoinMarketCap listing (map with listing_status=inactive) plus its v2/info notice text.
      </Pending>
    );
  }

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const view = filtered.slice(page * PAGE, page * PAGE + PAGE);
  const th = (key: SortKey, label: string, right = false) => (
    <th className={right ? "text-right" : ""}>
      <button
        className={`kicker hover:text-ink ${sort.key === key ? "text-ink" : ""}`}
        onClick={() => setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: key === "name" || key === "peak_rank" ? 1 : -1 }))}
        aria-label={`Sort by ${label}`}
      >
        {label}
        {sort.key === key ? (sort.dir === 1 ? " ↑" : " ↓") : ""}
      </button>
    </th>
  );
  const total = data.rows.length;

  return (
    <div className="space-y-6">
      <div className="overflow-x-auto">
        <table className="tbl max-w-4xl">
          <thead>
            <tr>
              <th>Cause of death</th>
              <th className="text-right">Coins</th>
              <th>Meaning</th>
            </tr>
          </thead>
          <tbody>
            {CAUSES.map((c) => (
              <tr key={c} className={cause === c ? "bg-paper-deep" : ""}>
                <td className="whitespace-nowrap">
                  <button className={`font-semibold hover:underline ${CAUSE_COLOR[c].split(" ")[0]}`} onClick={() => setCause(cause === c ? null : c)} aria-pressed={cause === c}>
                    {CAUSE_LABEL[c]}
                  </button>
                </td>
                <td className="num text-right">{fmtInt(data.counts[c] ?? 0)}</td>
                <td className="text-ink-2">{CAUSE_HELP[c]}</td>
              </tr>
            ))}
            <tr>
              <td className="font-semibold">All</td>
              <td className="num text-right font-semibold">{fmtInt(total)}</td>
              <td className="text-ink-2">Click a cause to filter the list below.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="card p-4">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <div className="kicker">Coins listed (green) and died (red) per year. Click a year to filter.</div>
          <ProvenancePill
            refs={[
              { endpoint: "GET /v1/cryptocurrency/map", fields: "data[].{first_historical_data,last_historical_data,is_active}", mode: "keyless", params: { listing_status: "active,inactive,untracked", aux: "first_historical_data,last_historical_data,is_active,status" } },
              { endpoint: "GET /v2/cryptocurrency/info", fields: "data[id].{notice,category,platform}", mode: "keyless" },
            ]}
            title="Graveyard index"
            compact
          />
        </div>
        <YearBars data={data.by_year} selected={year} onSelect={setYear} />
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-[220px] flex-1">
          <span className="kicker">Search</span>
          <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, ticker or CMC ID" aria-label="Search the graveyard" />
        </label>
        {hasPeak && (
        <div>
          <span className="kicker block">Peak rank</span>
          <div className="seg" role="group" aria-label="Peak rank">
            {PEAKS.map(([l, v]) => (
              <button key={l} aria-pressed={peak === v} onClick={() => setPeak(v)}>
                {l}
              </button>
            ))}
          </div>
        </div>
        )}
        <label>
          <span className="kicker block">Death year</span>
          <select className="input w-auto" value={year ?? ""} onChange={(e) => setYear(e.target.value ? Number(e.target.value) : null)}>
            <option value="">All years</option>
            {data.by_year
              .filter((y) => y.deaths > 0)
              .map((y) => (
                <option key={y.year} value={y.year}>
                  {y.year}
                </option>
              ))}
          </select>
        </label>
        <label>
          <span className="kicker block">Cause</span>
          <select className="input w-auto" value={cause ?? ""} onChange={(e) => setCause((e.target.value || null) as CauseTag | null)}>
            <option value="">All causes</option>
            {CAUSES.map((c) => (
              <option key={c} value={c}>
                {CAUSE_LABEL[c]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="kicker block">Platform</span>
          <select className="input w-auto" value={platform} onChange={(e) => setPlatform(e.target.value)}>
            <option value="">All platforms</option>
            {platforms.map(([p, n]) => (
              <option key={p} value={p}>
                {p} ({fmtInt(n)})
              </option>
            ))}
          </select>
        </label>
        {sort.key !== "notable" && (
          <button className="btn" onClick={() => setSort({ key: "notable", dir: 1 })}>
            Notable first
          </button>
        )}
        {(q || peak !== null || year !== null || cause || platform) && (
          <button
            className="btn"
            onClick={() => {
              setQ("");
              setPeak(null);
              setYear(null);
              setCause(null);
              setPlatform("");
            }}
          >
            Reset
          </button>
        )}
      </div>

      <div className="card overflow-x-auto p-0">
        <table className="tbl min-w-[860px]">
          <thead>
            <tr>
              {th("name", "Asset")}
              {th("birth", "Born")}
              {th("death", "Died")}
              {th("life", "Lifespan")}
              <th>Cause</th>
              <th>What CMC said</th>
              {hasPeak && th("peak_rank", "Peak", true)}
              {hasMcap && th("last_mcap", "Last mcap", true)}
            </tr>
          </thead>
          <tbody>
            {view.map((r) => {
              const g = rowToObj(r);
              return (
                <tr key={g.id} className="cursor-pointer hover:bg-paper-deep" onClick={() => setOpen(r)}>
                  <td>
                    <span className="font-medium">{g.name}</span> <span className="num text-ink-2">{g.symbol}</span>
                    <div className="text-[12px] text-ink-3">{g.platform ?? "Native"}</div>
                  </td>
                  <td className="num">{fmtDate(g.birth)}</td>
                  <td className="num text-vermilion">{fmtDate(g.death)}</td>
                  <td className="num whitespace-nowrap">
                    <MiniBar value={(g.life ?? 0) / maxLife} color={COLORS.ink2} width={50} /> <span className="ml-1">{fmtDuration(g.life)}</span>
                  </td>
                  <td>
                    <span className={`stamp stamp-flat ${CAUSE_COLOR[g.cause]}`}>{CAUSE_LABEL[g.cause]}</span>
                  </td>
                  <td className="max-w-[340px] text-[13px] text-ink-2">
                    <span className="line-clamp-2">{cleanNotice(g.notice) || "—"}</span>
                  </td>
                  {hasPeak && <td className="num text-right">{g.peak_rank ? `#${g.peak_rank}` : "—"}</td>}
                  {hasMcap && <td className="num text-right">{fmtUsd(g.last_mcap)}</td>}
                </tr>
              );
            })}
            {!view.length && (
              <tr>
                <td colSpan={9} className="py-8 text-center text-ink-2">
                  No dead coin matches these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-ink-2">
        <span>
          <span className="num">{fmtInt(filtered.length)}</span> of <span className="num">{fmtInt(total)}</span> dead listings
        </span>
        <div className="flex items-center gap-2">
          <button className="btn" disabled={page === 0} onClick={() => setPage(page - 1)}>
            ← Prev
          </button>
          <span className="num">
            {page + 1} / {pages}
          </span>
          <button className="btn" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>
            Next →
          </button>
        </div>
      </div>
      {open && <AutopsyModal row={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
