import { cacheHeaders, getLiveCoin } from "@/lib/live";
import { serverDeps } from "@/lib/liveServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Keyless proxy: /public-api/v3/cryptocurrency/quotes/latest + /public-api/v2/cryptocurrency/info for one CMC id. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) return Response.json({ error: "id must be a positive CoinMarketCap id" }, { status: 400 });
  const coin = await getLiveCoin(n, serverDeps);
  if (!coin) return Response.json({ source: "error", id: n, error: "No coin with this id, live on CoinMarketCap or in the frozen dataset." }, { status: 404, headers: cacheHeaders("error", 0, 0) });
  return Response.json(coin, { headers: cacheHeaders(coin.source, 60, 300) });
}
