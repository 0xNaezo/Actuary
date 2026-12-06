/** Pure helpers for repository markdown docs (no fs here, so they are unit-testable). */

function stripMd(s: string): string {
  return s
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*`]+/g, "")
    .replace(/(^|\s)_+|_+(?=\s|$)/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[:.]$/, "");
}

/**
 * Extract the headline of each feedback item from docs/api-feedback.md.
 * Accepts "## 1. Title", "### Title" and "1. **Title:** body" styles; skips the document title.
 */
export function feedbackHeadlines(md: string | null | undefined, limit = 12): string[] {
  if (!md) return [];
  const out: string[] = [];
  for (const line of md.split(/\r?\n/)) {
    let m = /^#{2,3}\s+(?:\d+[.)]\s*)?(.+)$/.exec(line);
    if (!m) m = /^\s{0,3}\d+[.)]\s+\*\*(.+?)\*\*/.exec(line);
    if (!m) continue;
    const t = stripMd(m[1]);
    if (!t || /^(contents|table of contents|summary|tl;?dr|overview|appendix)/i.test(t)) continue;
    if (!out.includes(t)) out.push(t);
    if (out.length >= limit) break;
  }
  return out;
}
