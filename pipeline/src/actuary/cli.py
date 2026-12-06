"""actuary CLI: probe | harvest | ingest | build | export | proofs | verify | headline | all"""

from __future__ import annotations

import argparse
import asyncio
import json
import logging


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser(prog="actuary")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("probe", help="Day-0 preflight probes A-E")
    h = sub.add_parser("harvest", help="keyless harvest (no key, slow, resumable)")
    h.add_argument("--stages", default="map,listings,macro,quotes,info,uquotes,uinfo")
    sub.add_parser("ingest", help="keyed Startup backfill (needs CMC_PRO_API_KEY)")
    sub.add_parser("build", help="build the parquet warehouse from raw_cache")
    e = sub.add_parser("export", help="run analytics and write web/public/data bundles")
    e.add_argument("--boot", type=int, default=1000)
    sub.add_parser("proofs", help="write docs/proof receipts + manifest + credit ledger")
    sub.add_parser("verify", help="verify receipts, secrets and bundle invariants")
    sub.add_parser("headline", help="write the README headline block from summary.json")
    a = sub.add_parser("all", help="build + proofs + export")
    a.add_argument("--boot", type=int, default=1000)
    args = ap.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")
    logging.getLogger("httpx").setLevel(logging.WARNING)

    if args.cmd == "probe":
        from .ingest.probe import run_probe
        print(json.dumps(asyncio.run(run_probe()), indent=1))
    elif args.cmd == "harvest":
        from .ingest.keyless_harvest import harvest
        asyncio.run(harvest(set(args.stages.split(","))))
    elif args.cmd == "ingest":
        from .ingest.backfill import backfill
        asyncio.run(backfill())
    elif args.cmd == "build":
        from .transform.build_warehouse import build
        print(build())
    elif args.cmd == "export":
        from .analytics.export_web import export
        print(json.dumps(export(n_boot=args.boot), indent=1))
    elif args.cmd == "proofs":
        from .proofs import make_proofs
        print(make_proofs())
    elif args.cmd == "headline":
        from .headline import update_readme
        print("README headline", "updated" if update_readme() else "unchanged")
    elif args.cmd == "verify":
        from .verify import main as vmain
        raise SystemExit(vmain())
    elif args.cmd == "all":
        from .analytics.export_web import export
        from .proofs import make_proofs
        from .transform.build_warehouse import build
        print(build())
        make_proofs()
        print(json.dumps(export(n_boot=args.boot), indent=1))


if __name__ == "__main__":
    main()
