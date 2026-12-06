import { cacheHeaders, getDeathDelta } from "@/lib/live";
import { serverDeps } from "@/lib/liveServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Live check of deaths since the dataset freeze (keyless global metrics + watchlist quotes). */
export async function GET() {
  const d = await getDeathDelta(serverDeps);
  return Response.json(d, { headers: cacheHeaders(d.source, 600, 1800) });
}
