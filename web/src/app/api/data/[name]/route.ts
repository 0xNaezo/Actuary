import { BUNDLE_NAMES, bundleRawText, isBundleName } from "@/lib/data";

export const dynamic = "force-static";
// only the bundles listed below exist; any other name is a plain 404, never rendered and cached
export const dynamicParams = false;

export function generateStaticParams() {
  return BUNDLE_NAMES.map((name) => ({ name }));
}

/** Serves data bundles from ACTUARY_DATA_DIR for client-side lazy loading. */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!isBundleName(name)) return Response.json({ error: "unknown bundle" }, { status: 404 });
  const text = bundleRawText(name);
  if (text === null) return Response.json({ error: `${name}.json not in dataset` }, { status: 404 });
  return new Response(text, {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800" },
  });
}
