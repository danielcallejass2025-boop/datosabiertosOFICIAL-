from __future__ import annotations

import json
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path

from app.schemas import DatasetOverviewResponse


ACTIVITY_HISTORY_DIR = Path(__file__).resolve().parent.parent / "data" / "activity_history"


@dataclass(frozen=True)
class ActivityHistoryEntry:
    snapshot_at: datetime
    view_count: int
    download_count: int
    view_increment: int
    download_increment: int

    @classmethod
    def from_dict(cls, payload: dict[str, object]) -> "ActivityHistoryEntry":
        return cls(
            snapshot_at=_parse_datetime(str(payload.get("snapshot_at") or "")),
            view_count=int(payload.get("view_count") or 0),
            download_count=int(payload.get("download_count") or 0),
            view_increment=int(payload.get("view_increment") or 0),
            download_increment=int(payload.get("download_increment") or 0),
        )

    def to_dict(self) -> dict[str, object]:
        return {
            "snapshot_at": self.snapshot_at.astimezone(timezone.utc).isoformat(),
            "view_count": self.view_count,
            "download_count": self.download_count,
            "view_increment": self.view_increment,
            "download_increment": self.download_increment,
        }


def load_activity_history(
    dataset_id: str,
    history_dir: Path | None = None,
) -> list[ActivityHistoryEntry]:
    history_path = _history_path(dataset_id, history_dir)
    if not history_path.exists():
        return []

    try:
        payload = json.loads(history_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError, TypeError, ValueError):
        return []

    if not isinstance(payload, list):
        return []

    entries: list[ActivityHistoryEntry] = []
    for item in payload:
        if not isinstance(item, dict):
            continue
        try:
            entries.append(ActivityHistoryEntry.from_dict(item))
        except (TypeError, ValueError):
            continue

    return entries


def build_fallback_activity_history(
    overview: DatasetOverviewResponse,
    snapshot_at: datetime | None = None,
) -> list[ActivityHistoryEntry]:
    return [build_activity_entry(overview, snapshot_at=snapshot_at)]


def build_activity_entry(
    overview: DatasetOverviewResponse,
    snapshot_at: datetime | None = None,
    previous_entry: ActivityHistoryEntry | None = None,
) -> ActivityHistoryEntry:
    resolved_snapshot_at = (snapshot_at or datetime.now(timezone.utc)).astimezone(timezone.utc)
    view_count = int(overview.view_count or 0)
    download_count = int(overview.download_count or 0)

    if previous_entry is None:
        return ActivityHistoryEntry(
            snapshot_at=resolved_snapshot_at,
            view_count=view_count,
            download_count=download_count,
            view_increment=0,
            download_increment=0,
        )

    return ActivityHistoryEntry(
        snapshot_at=resolved_snapshot_at,
        view_count=view_count,
        download_count=download_count,
        view_increment=view_count - previous_entry.view_count,
        download_increment=download_count - previous_entry.download_count,
    )


def record_activity_snapshot(
    overview: DatasetOverviewResponse,
    snapshot_at: datetime | None = None,
    history_dir: Path | None = None,
) -> list[ActivityHistoryEntry]:
    entries = load_activity_history(overview.dataset_id, history_dir=history_dir)
    latest_entry = entries[-1] if entries else None
    candidate = build_activity_entry(overview, snapshot_at=snapshot_at, previous_entry=latest_entry)

    if latest_entry and latest_entry.view_count == candidate.view_count and latest_entry.download_count == candidate.download_count:
        return entries

    updated_entries = [*entries, candidate]
    _write_activity_history(overview.dataset_id, updated_entries, history_dir=history_dir)
    return updated_entries


def _history_path(dataset_id: str, history_dir: Path | None = None) -> Path:
    resolved_dir = history_dir or ACTIVITY_HISTORY_DIR
    return resolved_dir / f"{dataset_id}.json"


def _write_activity_history(
    dataset_id: str,
    entries: list[ActivityHistoryEntry],
    history_dir: Path | None = None,
) -> None:
    history_path = _history_path(dataset_id, history_dir)
    history_path.parent.mkdir(parents=True, exist_ok=True)
    temp_path = history_path.with_suffix(".tmp")
    payload = [entry.to_dict() for entry in entries]
    temp_path.write_text(json.dumps(payload, ensure_ascii=True, indent=2), encoding="utf-8")
    temp_path.replace(history_path)


def _parse_datetime(value: str) -> datetime:
    parsed = datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)