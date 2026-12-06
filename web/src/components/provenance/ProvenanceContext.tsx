"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { ProvenanceRef } from "@/lib/types";
import { curlFor, KEYLESS_PATHS } from "@/lib/cmcKeyless";
import { shortHash } from "@/lib/format";

export interface ProvenanceOpen {
  title: string;
  refs: ProvenanceRef[];
  /** optional raw JSON to show (e.g. live keyless payload) */
  raw?: unknown;
  note?: string;
}

interface Ctx {
  open: (p: ProvenanceOpen) => void;
  close: () => void;
}

const ProvCtx = createContext<Ctx | null>(null);

export function useProvenance(): Ctx {
  const c = useContext(ProvCtx);
  if (!c) return { open: () => undefined, close: () => undefined };
  return c;
}

function pathOf(endpoint: string): { method: string; path: string } {
  const m = /^(GET|POST)\s+(\S+)/.exec(endpoint.trim());
  if (m) return { method: m[1], path: m[2].replace(/^\/public-api/, "") };
  return { method: "GET", path: endpoint.trim().replace(/^\/public-api/, "") };
}

const MODE_LABEL: Record<string, string> = {
  keyless: "Keyless Public API · 0 credits",
  "live-keyless": "Live Keyless Public API · fetched in your session",
  startup: "Verified Startup-key snapshot",
};

export function ProvenanceProvider({ children, repoUrl }: { children: ReactNode; repoUrl: string }) {
  const [cur, setCur] = useState<ProvenanceOpen | null>(null);
  const [copied, setCopied] = useState<number | null>(null);
  const open = useCallback((p: ProvenanceOpen) => setCur(p), []);
  const close = useCallback(() => setCur(null), []);
  const value = useMemo(() => ({ open, close }), [open, close]);

  useEffect(() => {
    if (!cur) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setCur(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cur]);

  return (
    <ProvCtx.Provider value={value}>
      {children}
      {cur && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Data provenance">
          <button className="absolute inset-0 bg-ink/25" aria-label="Close provenance drawer" onClick={close} />
          <aside className="relative h-full w-full max-w-[560px] overflow-y-auto border-l border-ink bg-paper shadow-2xl">
            <header className="sticky top-0 flex items-start justify-between gap-4 border-b border-ink bg-paper px-6 py-4">
              <div>
                <div className="kicker">Provenance · CoinMarketCap API</div>
                <h2 className="headline mt-1 text-2xl">{cur.title}</h2>
              </div>
              <button className="btn" onClick={close}>
                Close ✕
              </button>
            </header>
            <div className="space-y-5 px-6 py-5">
              {cur.note && <p className="text-sm text-ink-2">{cur.note}</p>}
              {cur.refs.length === 0 && <p className="text-sm text-ink-2">No provenance recorded for this element.</p>}
              {cur.refs.map((r, i) => {
                const { method, path } = pathOf(r.endpoint);
                const keyless = KEYLESS_PATHS.has(path);
                const curl = curlFor(path, r.params ?? {});
                return (
                  <section key={i} className="card p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="num bg-ink px-1.5 py-0.5 text-[11px] text-paper">{method}</span>
                      <code className="num text-[13px]">{path}</code>
                    </div>
                    <dl className="mt-3 grid grid-cols-[120px_1fr] gap-x-3 gap-y-1.5 text-[13px]">
                      <dt className="kicker pt-0.5">Fields</dt>
                      <dd className="num break-words">{r.fields}</dd>
                      <dt className="kicker pt-0.5">Mode</dt>
                      <dd>
                        <span className={r.mode === "startup" ? "text-slate" : "text-green"}>{MODE_LABEL[r.mode] ?? r.mode}</span>
                      </dd>
                      {r.params && Object.keys(r.params).length > 0 && (
                        <>
                          <dt className="kicker pt-0.5">Params</dt>
                          <dd className="num break-words">
                            {Object.entries(r.params)
                              .map(([k, v]) => `${k}=${v}`)
                              .join("&")}
                          </dd>
                        </>
                      )}
                      {r.status_timestamp && (
                        <>
                          <dt className="kicker pt-0.5">status.timestamp</dt>
                          <dd className="num">{r.status_timestamp}</dd>
                        </>
                      )}
                      {r.credit_count !== undefined && r.credit_count !== null && (
                        <>
                          <dt className="kicker pt-0.5">credit_count</dt>
                          <dd className="num">{r.credit_count}</dd>
                        </>
                      )}
                      {r.calls !== undefined && (
                        <>
                          <dt className="kicker pt-0.5">Calls</dt>
                          <dd className="num">{r.calls}</dd>
                        </>
                      )}
                      {r.sha256 && (
                        <>
                          <dt className="kicker pt-0.5">sha256</dt>
                          <dd className="num break-all" title={r.sha256}>
                            {r.sha256}
                          </dd>
                        </>
                      )}
                      {r.proof && (
                        <>
                          <dt className="kicker pt-0.5">Receipt</dt>
                          <dd className="num break-all">
                            <a className="text-slate underline" href={`/api/proof/${r.proof}`} target="_blank" rel="noreferrer">
                              docs/proof/{r.proof}
                            </a>{" "}
                            ·{" "}
                            <a className="text-slate underline" href={`${repoUrl}/blob/main/docs/proof/${r.proof}`} target="_blank" rel="noreferrer">
                              GitHub
                            </a>
                          </dd>
                        </>
                      )}
                      {r.note && (
                        <>
                          <dt className="kicker pt-0.5">Note</dt>
                          <dd>{r.note}</dd>
                        </>
                      )}
                    </dl>
                    <div className="mt-3">
                      <div className="kicker mb-1">{keyless ? "Reproduce (no key needed)" : "Reproduce (your own key, never ours)"}</div>
                      <div className="flex items-start gap-2">
                        <pre className="num flex-1 overflow-x-auto bg-ink p-2.5 text-[11.5px] leading-snug text-paper">{curl}</pre>
                        <button
                          className="btn shrink-0"
                          onClick={() => {
                            void navigator.clipboard?.writeText(curl);
                            setCopied(i);
                            setTimeout(() => setCopied(null), 1400);
                          }}
                        >
                          {copied === i ? "Copied" : "Copy"}
                        </button>
                      </div>
                    </div>
                  </section>
                );
              })}
              {cur.raw !== undefined && (
                <section>
                  <div className="kicker mb-1">Raw response excerpt</div>
                  <pre className="num max-h-[420px] overflow-auto bg-ink p-3 text-[11px] leading-snug text-paper">{JSON.stringify(cur.raw, null, 2)}</pre>
                </section>
              )}
              <p className="text-xs text-ink-3">
                Every number in Actuary traces to a CoinMarketCap API response. Receipts are SHA-256 hashed in <code className="num">docs/proof/manifest.json</code>; run{" "}
                <code className="num">make verify</code> to re-check them. Hash prefix shown in pills: {shortHash(cur.refs.find((r) => r.sha256)?.sha256)}
              </p>
            </div>
          </aside>
        </div>
      )}
    </ProvCtx.Provider>
  );
}
