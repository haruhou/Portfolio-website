#!/usr/bin/env python3
"""
Scripted performance-metrics recorder (Step 17) — so metrics are never silently skipped.

Run ONCE at the very start of Step 0, and ONCE at the end of the run:

    python3 record_metrics.py start --run-type first_run --period-start 2025-01-01 --period-end 2025-12-31 [--coins 12.34]
    python3 record_metrics.py end   [--coins 21.10]

Pass --output-dir to redirect output to a specific run folder (e.g. the
Document_TIMESTAMP subfolder).

When --output-dir is omitted the script auto-detects the most recently
modified subfolder of Generated Documents/ (e.g. Document_20260824_145228/).
It never writes to a bare RD_Output/ folder.

`start` writes/overwrites the run_start block (timestamp + run type + claim period).
`end` adds the run_end block (timestamp + duration) and counts artifacts actually
present in the output dir (examples, ineligible activities, files checked, sections).

Bob coin balances cannot be read programmatically (they live in the environment
panel) — pass them with --coins if you want them recorded; otherwise they are null.
Timestamps and all counts are deterministic, so the file always gets written.

Output: <output-dir>/performance_metrics.json
"""
import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

# The workspace root, two levels up from scripts/runtime/. Derived from __file__
# rather than the cwd so the output lands in the same place however this is
# invoked — the extension runs it from the workspace root, but a prompt that
# cd'd somewhere first must not scatter output across the tree.
WORKSPACE_ROOT = Path(__file__).resolve().parents[2]


def _auto_detect_output_dir():
    """Return the most recently modified Document_* subfolder under Generated Documents/.

    Raises RuntimeError if no such folder exists — the caller must then pass
    --output-dir explicitly.
    """
    gen_docs = WORKSPACE_ROOT / "Generated Documents"
    candidates = sorted(
        (p for p in gen_docs.iterdir() if p.is_dir() and p.name.startswith("Document_")),
        key=lambda p: p.stat().st_mtime,
        reverse=True,
    )
    if not candidates:
        raise RuntimeError(
            "No Document_* subfolder found under 'Generated Documents/'. "
            "Pass --output-dir explicitly."
        )
    return candidates[0]


def now():
    return datetime.now(timezone.utc).isoformat()


def load(name):
    p = OUT / name
    try:
        return json.loads(p.read_text()) if p.exists() else None
    except Exception:
        return None


def count_artifacts():
    repo_files = load("repo_files.json") or []
    ex = load("RD_Extraction_Output.json") or {}
    section_files = len(list(OUT.rglob("Example_*/*.md")))
    summaries = len(list((OUT / "summaries").glob("*_evidence.json"))) if (OUT / "summaries").exists() else 0
    return {
        "files_indexed": len(repo_files),
        "files_checked": sum(1 for e in repo_files if e.get("checked")),
        "examples_extracted": len(ex.get("examples", [])),
        "ineligible_activities": len(ex.get("ineligible_activities", [])),
        "evidence_files": summaries,
        "section_files_generated": section_files,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("phase", choices=["start", "end"])
    ap.add_argument("--run-type", default="first_run",
                    choices=["first_run", "placeholder_update", "continuous", "final"])
    ap.add_argument("--coins", type=float, default=None)
    ap.add_argument("--period-start", default=None,
                    help="Claim period start date (e.g. 2025-01-01) — shown as the Period in the Insights dashboard.")
    ap.add_argument("--period-end", default=None,
                    help="Claim period end date (e.g. 2025-12-31).")
    ap.add_argument("--source", default=None,
                    help="Primary source label, e.g. a repo URL (optional).")
    ap.add_argument("--output-dir", default=None,
                    help="Run output folder (workspace-relative or absolute). "
                         "Defaults to the most recently modified Document_* subfolder "
                         "under Generated Documents/.")
    args = ap.parse_args()

    global OUT, METRICS
    if args.output_dir:
        OUT = Path(args.output_dir) if Path(args.output_dir).is_absolute() else WORKSPACE_ROOT / args.output_dir
    else:
        OUT = _auto_detect_output_dir()
    METRICS = OUT / "performance_metrics.json"

    data = load("performance_metrics.json") or {}

    if args.phase == "start":
        data["run_start"] = {"timestamp": now(), "bob_coins_start": args.coins,
                             "run_type": args.run_type,
                             "period_start": args.period_start,
                             "period_end": args.period_end,
                             "source": args.source}
        # don't clobber an existing end block on a re-start, but note it
        period = (f"{args.period_start} -> {args.period_end}"
                  if args.period_start and args.period_end else "no period given")
        print(f"Recorded run_start at {data['run_start']['timestamp']} "
              f"({args.run_type}; {period}).")
    else:
        start_ts = (data.get("run_start") or {}).get("timestamp")
        end_ts = now()
        duration_min = None
        if start_ts:
            try:
                dt = datetime.fromisoformat(end_ts) - datetime.fromisoformat(start_ts)
                duration_min = round(dt.total_seconds() / 60, 1)
            except Exception:
                pass
        coins_start = (data.get("run_start") or {}).get("bob_coins_start")
        data["run_end"] = {
            "timestamp": end_ts,
            "bob_coins_end": args.coins,
            "bob_coins_used": (round(args.coins - coins_start, 2)
                               if args.coins is not None and coins_start is not None else None),
            "duration_minutes": duration_min,
        }
        data["artifacts"] = count_artifacts()
        print(f"Recorded run_end at {end_ts}"
              + (f" (duration {duration_min} min)." if duration_min is not None else "."))
        print("Artifacts:", json.dumps(data["artifacts"]))

    OUT.mkdir(parents=True, exist_ok=True)
    METRICS.write_text(json.dumps(data, indent=2))
    print(f"Wrote {METRICS}")


if __name__ == "__main__":
    main()
