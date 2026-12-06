import type { ReactNode } from "react";

export function Section({ id, number, kicker, title, dek, children, aside }: { id?: string; number?: string; kicker?: string; title: string; dek?: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28 border-t border-ink pt-6 pb-14">
      <div className="mb-6 grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <div className="kicker">
            {number && <span className="mr-2 text-vermilion">§{number}</span>}
            {kicker}
          </div>
          <h2 className="headline mt-1 text-[30px] md:text-[38px]">{title}</h2>
          {dek && <div className="mt-2 max-w-3xl font-serif text-[17px] leading-relaxed text-ink-2">{dek}</div>}
        </div>
        {aside && <div className="md:text-right">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

export function Panel({ title, children, footer, className = "" }: { title?: ReactNode; children: ReactNode; footer?: ReactNode; className?: string }) {
  return (
    <div className={`card min-w-0 p-4 md:p-5 ${className}`}>
      {title && <div className="mb-3 flex flex-wrap items-center justify-between gap-2">{title}</div>}
      {children}
      {footer && <div className="mt-3 border-t border-rule pt-2 text-xs text-ink-2">{footer}</div>}
    </div>
  );
}

export function Stat({ label, value, sub, tone = "ink", big = false }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "ink" | "red" | "green" | "ochre" | "slate"; big?: boolean }) {
  const color = { ink: "text-ink", red: "text-vermilion", green: "text-green", ochre: "text-ochre", slate: "text-slate" }[tone];
  return (
    <div>
      <div className="kicker">{label}</div>
      <div className={`headline ${big ? "text-[52px] md:text-[68px]" : "text-[30px]"} ${color} mt-1 leading-none`}>{value}</div>
      {sub && <div className="mt-1.5 text-[13px] text-ink-2">{sub}</div>}
    </div>
  );
}

export function LegendSwatch({ color, label, dashed = false, band = false }: { color: string; label: string; dashed?: boolean; band?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-2">
      {band ? (
        <span className="inline-block h-2.5 w-5" style={{ background: color, opacity: 0.25 }} />
      ) : (
        <svg width="20" height="8" aria-hidden>
          <line x1="0" y1="4" x2="20" y2="4" stroke={color} strokeWidth="2" strokeDasharray={dashed ? "4 3" : undefined} />
        </svg>
      )}
      {label}
    </span>
  );
}
