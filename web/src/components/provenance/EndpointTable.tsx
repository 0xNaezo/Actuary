import type { ProvenanceManifest } from "@/lib/types";
import { fmtDate, fmtInt } from "@/lib/format";

/** Credit ledger: every CMC endpoint the dataset was built from (provenance_manifest.json). */
export function EndpointTable({ m, showDates = false }: { m: Pick<ProvenanceManifest, "endpoints" | "totals">; showDates?: boolean }) {
  return (
    <table className="tbl min-w-[560px]">
      <thead>
        <tr>
          <th>Endpoint</th>
          <th>Mode</th>
          <th className="text-right">Calls</th>
          <th className="text-right">Credits</th>
          {showDates && <th>Window</th>}
          <th>Purpose</th>
        </tr>
      </thead>
      <tbody>
        {m.endpoints.map((e) => (
          <tr key={`${e.method} ${e.path} ${e.mode}`}>
            <td className="num text-[12px]">
              {e.method} {e.path}
            </td>
            <td className="text-[12px]">{e.mode}</td>
            <td className="num text-right">{fmtInt(e.calls)}</td>
            <td className="num text-right">{fmtInt(e.credits)}</td>
            {showDates && (
              <td className="num text-[12px] text-ink-2">
                {e.first_ts ? fmtDate(e.first_ts) : "—"} – {e.last_ts ? fmtDate(e.last_ts) : "—"}
              </td>
            )}
            <td className="text-[12px] text-ink-2">{e.purpose}</td>
          </tr>
        ))}
        <tr className="font-semibold">
          <td>Total</td>
          <td></td>
          <td className="num text-right">{fmtInt(m.totals.calls)}</td>
          <td className="num text-right">{fmtInt(m.totals.credits)}</td>
          {showDates && <td></td>}
          <td className="text-[12px] font-normal text-ink-2">
            {Object.keys(m.totals.errors ?? {}).length
              ? `errors: ${Object.entries(m.totals.errors)
                  .map(([k, v]) => `${k}×${v}`)
                  .join(", ")}`
              : ""}
          </td>
        </tr>
      </tbody>
    </table>
  );
}
