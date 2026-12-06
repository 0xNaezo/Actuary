import { cacheHeaders, getLiveTicker } from "@/lib/live";
import { serverDeps } from "@/lib/liveServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Keyless proxy: GET /public-api/v1/global-metrics/quotes/latest (no API key, 0 credits). */
export async function GET() {
  const t = await getLiveTicker(serverDeps);
  return Response.json(t, { headers: cacheHeaders(t.source, 120, 600) });
}
