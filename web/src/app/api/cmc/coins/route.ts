import { cacheHeaders, getLiveCoins } from "@/lib/live";
import { serverDeps } from "@/lib/liveServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Batch keyless lookup for the portfolio builder: /api/cmc/coins?ids=1,1027,5426 (max 20 ids, 2 upstream calls). */
export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") ?? "")
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n > 0);
  if (!ids.length) return Response.json({ error: "pass ?ids=1,1027" }, { status: 400 });
  const res = await getLiveCoins(ids, serverDeps);
  return Response.json(res, { headers: cacheHeaders(res.source, 60, 300) });
}
