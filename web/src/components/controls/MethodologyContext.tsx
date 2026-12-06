"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { DeathDef, Scope, Summary } from "@/lib/types";
import { defaultState, resolveState, variantKey, type MethodologyState } from "@/lib/variants";

interface Ctx {
  summary: Summary | null;
  state: MethodologyState;
  key: string;
  set: (patch: Partial<MethodologyState>) => void;
}

const MethodologyCtx = createContext<Ctx | null>(null);

function fromSearch(search: string, base: MethodologyState): MethodologyState {
  const q = new URLSearchParams(search);
  const scope = q.get("scope");
  const def = q.get("def");
  const mig = q.get("mig");
  const st = q.get("st");
  return {
    scope: scope === "top100" || scope === "top500" || scope === "all" ? (scope as Scope) : base.scope,
    def: def === "hard" || def === "rank" || def === "economic" ? (def as DeathDef) : base.def,
    exMig: mig === "0" ? false : mig === "1" ? true : base.exMig,
    exStables: st === "0" ? false : st === "1" ? true : base.exStables,
  };
}

export function MethodologyProvider({ summary, children }: { summary: Summary | null; children: ReactNode }) {
  const base = useMemo(() => defaultState(summary), [summary]);
  const [state, setState] = useState<MethodologyState>(base);

  // hydrate from the URL once on the client (keeps pages statically renderable)
  useEffect(() => {
    if (typeof window === "undefined") return;
    setState(resolveState(summary, fromSearch(window.location.search, base)));
  }, [summary, base]);

  const set = useCallback(
    (patch: Partial<MethodologyState>) => {
      setState((prev) => {
        const next = resolveState(summary, { ...prev, ...patch });
        if (typeof window !== "undefined") {
          const q = new URLSearchParams(window.location.search);
          q.set("scope", next.scope);
          q.set("def", next.def);
          q.set("mig", next.exMig ? "1" : "0");
          q.set("st", next.exStables ? "1" : "0");
          window.history.replaceState(null, "", `${window.location.pathname}?${q.toString()}${window.location.hash}`);
        }
        return next;
      });
    },
    [summary],
  );

  const value = useMemo(() => ({ summary, state, key: variantKey(state), set }), [summary, state, set]);
  return <MethodologyCtx.Provider value={value}>{children}</MethodologyCtx.Provider>;
}

export function useMethodology(): Ctx {
  const c = useContext(MethodologyCtx);
  if (!c) throw new Error("useMethodology outside MethodologyProvider");
  return c;
}
