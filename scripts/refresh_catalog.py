"""CLI to refresh the on-disk catalog cache.

Usage:
    python scripts/refresh_catalog.py            # only fetches missing entries
    python scripts/refresh_catalog.py --force    # re-fetches everything
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from app.catalog_discovery import refresh_catalog  # noqa: E402
from app.dataset_registry import auto_dataset_ids  # noqa: E402


def _on_progress(index: int, dataset_id: str, status: str) -> None:
    print(f"[{index + 1:>3}] {dataset_id:>10}  {status}", flush=True)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--force", action="store_true", help="Refresh even cached entries")
    parser.add_argument("--ids", nargs="*", help="Limit to specific dataset ids")
    parser.add_argument("--spacing", type=float, default=0.4)
    args = parser.parse_args()

    ids = args.ids or auto_dataset_ids()
    print(f"Refreshing {len(ids)} datasets (force={args.force})", flush=True)
    results = refresh_catalog(
        ids,
        force=args.force,
        spacing=args.spacing,
        on_progress=_on_progress,
    )
    errors = {k: v for k, v in results.items() if "error" in v}
    print(f"Done. {len(results) - len(errors)} ok, {len(errors)} errors.", flush=True)
    for dataset_id, payload in errors.items():
        print(f"  ! {dataset_id}: {payload['error']}", flush=True)
    return 0 if not errors else 1


if __name__ == "__main__":
    raise SystemExit(main())
