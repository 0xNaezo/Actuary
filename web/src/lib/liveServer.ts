import "server-only";
import { loadBundle } from "./data";
import type { LiveDeps } from "./live";
import type { FetchLike } from "./cmcKeyless";

/**
 * ACTUARY_LIVE=off disables every upstream call (CI, offline demos, screenshot runs): the live routes
 * then answer from the frozen bundles with source "cached_snapshot", exactly as when rate-limited.
 */
const offline: FetchLike = async () => {
  throw new Error("live keyless calls disabled (ACTUARY_LIVE=off)");
};

export const serverDeps: LiveDeps = process.env.ACTUARY_LIVE === "off" ? { load: loadBundle, fetchImpl: offline } : { load: loadBundle };
