"use client";

import { useMemo, useState } from "react";
import { useBundle } from "@/lib/useBundle";

export interface CoinHit {
  id: number;
  name: string;
  symbol: string;
  slug: string;
  rank: number | null;
  active: boolean;
}

/** The 1.8 MB coin directory; pass enabled = false to defer the download until it is needed. */
export function useDirectory(enabled = true) {
  const { data, loading } = useBundle("coin_directory", null, enabled);
  const hits = useMemo<CoinHit[]>(() => (data ? data.rows.map((r) => ({ id: r[0], name: r[1], symbol: r[2], slug: r[3], rank: r[4], active: r[5] === 1 })) : []), [data]);
  return { hits, loading, byId: useMemo(() => new Map(hits.map((h) => [h.id, h])), [hits]) };
}

export function searchCoins(all: CoinHit[], q: string, limit = 8): CoinHit[] {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  const asId = /^\d+$/.test(s) ? Number(s) : null;
  const scored: { h: CoinHit; score: number }[] = [];
  for (const h of all) {
    let score = -1;
    if (asId !== null && h.id === asId) score = 1000;
    else if (h.symbol.toLowerCase() === s) score = 500;
    else if (h.name.toLowerCase() === s || h.slug === s) score = 450;
    else if (h.symbol.toLowerCase().startsWith(s)) score = 300;
    else if (h.name.toLowerCase().startsWith(s)) score = 250;
    else if (h.name.toLowerCase().includes(s)) score = 100;
    if (score < 0) continue;
    if (h.active) score += 50;
    if (h.rank) score += Math.max(0, 40 - Math.log10(h.rank) * 10);
    scored.push({ h, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.h);
}

export function CoinSearch({ onPick, placeholder = "Name, ticker or CMC ID", autoFocus = false, id }: { onPick: (h: CoinHit) => void; placeholder?: string; autoFocus?: boolean; id?: string }) {
  // fetch the directory on first interaction, not on page load
  const [armed, setArmed] = useState(autoFocus);
  const { hits, loading } = useDirectory(armed);
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const results = useMemo(() => searchCoins(hits, q), [hits, q]);
  const asId = /^\d+$/.test(q.trim()) ? Number(q.trim()) : null;
  const pick = (h: CoinHit) => {
    onPick(h);
    setQ("");
  };
  return (
    <div className="relative">
      <input
        className="input"
        id={id}
        value={q}
        autoFocus={autoFocus}
        placeholder={armed && loading ? "Loading coin directory…" : placeholder}
        onFocus={() => setArmed(true)}
        onPointerEnter={() => setArmed(true)}
        onChange={(e) => {
          setArmed(true);
          setQ(e.target.value);
          setHi(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") setHi((h) => Math.min(results.length - 1, h + 1));
          if (e.key === "ArrowUp") setHi((h) => Math.max(0, h - 1));
          if (e.key === "Enter") {
            if (results[hi]) pick(results[hi]);
            else if (asId) pick({ id: asId, name: `CMC #${asId}`, symbol: "", slug: "", rank: null, active: true });
          }
        }}
        aria-label="Search coins"
      />
      {q && (results.length > 0 || asId) && (
        <ul className="absolute z-30 mt-1 max-h-80 w-full overflow-y-auto border border-ink bg-card" role="listbox">
          {results.map((h, i) => (
            <li key={h.id} role="option" aria-selected={i === hi}>
              <button className={`flex w-full items-center justify-between gap-3 px-3 py-1.5 text-left text-[13px] ${i === hi ? "bg-paper-deep" : ""}`} onMouseEnter={() => setHi(i)} onClick={() => pick(h)}>
                <span>
                  <span className="font-medium">{h.name}</span> <span className="num text-ink-2">{h.symbol}</span>
                </span>
                <span className="num text-[12px] text-ink-3">
                  {h.active ? (h.rank ? `#${h.rank}` : "active") : "† inactive"} · id {h.id}
                </span>
              </button>
            </li>
          ))}
          {asId && !results.some((r) => r.id === asId) && (
            <li>
              <button className="w-full px-3 py-1.5 text-left text-[13px] text-slate" onClick={() => pick({ id: asId, name: `CMC #${asId}`, symbol: "", slug: "", rank: null, active: true })}>
                Look up CMC ID {asId}
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
