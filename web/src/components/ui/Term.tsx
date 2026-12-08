import type { ReactNode } from "react";

/** One-sentence definitions for the jargon the site cannot avoid. */
export const GLOSSARY = {
  lindy: "The Lindy effect: the longer something has already survived, the longer it is likely to keep surviving.",
  km: "Kaplan–Meier: the standard way to estimate a survival curve when some subjects are still alive at the end of the study.",
  censored: "Still alive when the data was frozen, so we only know it lived at least this long.",
  weibull: "A survival model with one shape number k: below 1 the risk of dying falls with age, above 1 it rises, 1 means age does not matter.",
  cox: "Cox model: estimates how much each trait (token vs coin, chain, listing year) raises or lowers the risk of dying, holding the others fixed.",
  hazard: "Hazard: the risk of dying in the next instant, given the coin is alive now.",
  cindex: "C-index: how often the model ranks the coin that dies first as the riskier one. 0.5 is a coin flip, 1.0 is perfect.",
  death: "Death: CoinMarketCap stops tracking the coin (status inactive or untracked); the date is its last data point.",
} as const;

/** A term with a dotted underline that explains itself on hover or keyboard focus. */
export function Term({ k, children }: { k: keyof typeof GLOSSARY; children: ReactNode }) {
  return (
    <span tabIndex={0} className="group relative cursor-help border-b border-dotted border-ink-2 outline-none">
      {children}
      <span
        role="tooltip"
        className="absolute bottom-full left-1/2 z-40 mb-1.5 hidden w-64 max-w-[80vw] -translate-x-1/2 border border-ink bg-card px-2.5 py-1.5 text-left font-sans text-[13px] font-normal normal-case leading-snug tracking-normal text-ink group-hover:block group-focus:block"
      >
        {GLOSSARY[k]}
      </span>
    </span>
  );
}
