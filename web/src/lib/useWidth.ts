"use client";

import { useEffect, useRef, useState } from "react";

/** Measure the width of a container for responsive SVG charts. */
export function useWidth<T extends HTMLElement = HTMLDivElement>(fallback = 720) {
  const ref = useRef<T | null>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      // functional update: compare with the current width, not the one captured on mount
      if (w) setWidth((prev) => (Math.abs(w - prev) > 1 ? Math.floor(w) : prev));
    });
    ro.observe(el);
    setWidth(Math.floor(el.getBoundingClientRect().width) || fallback);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { ref, width };
}
