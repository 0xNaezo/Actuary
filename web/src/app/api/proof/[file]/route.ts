import fs from "node:fs";
import path from "node:path";
import { docsDir, listProofFiles } from "@/lib/data";

export const dynamic = "force-static";
// only committed receipts exist; any other name is a plain 404, never rendered and cached
export const dynamicParams = false;

export function generateStaticParams() {
  const files = listProofFiles();
  return files.length ? files.map((file) => ({ file })) : [{ file: "manifest.json" }];
}

/** Serves committed API receipts from docs/proof (raw CMC responses, no key). */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!/^[\w.-]+$/.test(file)) return Response.json({ error: "bad name" }, { status: 400 });
  const p = path.join(docsDir(), "proof", file);
  try {
    const body = fs.readFileSync(p);
    return new Response(body, { headers: { "Content-Type": file.endsWith(".json") ? "application/json; charset=utf-8" : "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
  } catch {
    return Response.json({ error: "receipt not found", file }, { status: 404 });
  }
}
