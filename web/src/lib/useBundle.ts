"use client";

import { useEffect, useState } from "react";
import type { BundleMap, BundleName } from "./data";

const promises = new Map<string, Promise<unknown>>();

export function fetchBundle<K extends BundleName>(name: K): Promise<BundleMap[K] | null> {
  if (!promises.has(name)) {
    promises.set(
      name,
      fetch(`/api/data/${name}`)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null)
        .then((d) => {
          // do not pin a failure for the whole session: the next caller retries
          if (d === null) promises.delete(name);
          return d;
        }),
    );
  }
  return promises.get(name) as Promise<BundleMap[K] | null>;
}

/** Lazy client-side bundle loader (large bundles are not inlined into the HTML). */
export function useBundle<K extends BundleName>(name: K, initial: BundleMap[K] | null = null, enabled = true) {
  const [data, setData] = useState<BundleMap[K] | null>(initial);
  const [loading, setLoading] = useState(enabled && !initial);
  useEffect(() => {
    if (!enabled || initial) return;
    let alive = true;
    setLoading(true);
    fetchBundle(name).then((d) => {
      if (!alive) return;
      setData(d);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [name, enabled, initial]);
  return { data, loading };
}
