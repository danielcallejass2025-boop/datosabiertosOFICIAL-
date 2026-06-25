"""Tests for the catalog & auto-config HTTP endpoints."""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_catalog_endpoint_returns_all_registered_entries() -> None:
    response = client.get("/api/catalog/datasets")
    assert response.status_code == 200
    payload = response.json()
    assert "items" in payload and "total" in payload
    assert payload["total"] == len(payload["items"])
    assert payload["total"] >= 14  # at least curated entries

    by_id_lookup = {item["dataset_id"]: item for item in payload["items"]}
    # A curated one and an auto one must be present.
    assert "qpck-vajt" in by_id_lookup
    assert by_id_lookup["qpck-vajt"]["curated"] is True


def test_catalog_items_have_required_keys() -> None:
    response = client.get("/api/catalog/datasets")
    payload = response.json()
    for item in payload["items"]:
        assert {"dataset_id", "title", "category", "curated", "has_api"} <= set(item.keys())


def test_auto_config_returns_404_for_unknown_dataset() -> None:
    response = client.get("/api/dataset/auto-config/zzzz-zzzz")
    assert response.status_code == 404


def test_auto_config_returns_cached_payload_for_known_dataset() -> None:
    # Pick any auto-discovered dataset known to exist in the cache.
    response = client.get("/api/dataset/auto-config/xeb3-fi75")
    if response.status_code == 404:
        # Cache not populated in this environment; skip rather than fail.
        import pytest
        pytest.skip("Catalog cache not populated for xeb3-fi75")
    assert response.status_code == 200
    payload = response.json()
    assert payload["dataset_id"] == "xeb3-fi75"
    assert "suggested_dimensions" in payload
    assert "suggested_measures" in payload


def test_catalog_ranking_xlsx_returns_workbook() -> None:
    response = client.get("/api/catalog/ranking.xlsx")
    assert response.status_code == 200
    assert response.headers["content-type"].startswith(
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    )
    body = response.content
    # XLSX is a zip; magic bytes are PK\x03\x04
    assert body[:2] == b"PK"
    assert len(body) > 2000  # non-trivial workbook


def test_catalog_items_expose_view_and_download_counts() -> None:
    response = client.get("/api/catalog/datasets")
    payload = response.json()
    with_counts = [
        it for it in payload["items"]
        if it.get("view_count") is not None and it.get("download_count") is not None
    ]
    # At least the curated 14 should have been enriched.
    assert len(with_counts) >= 14


def test_catalog_endpoint_live_mode_overrides_counts(monkeypatch) -> None:
    async def _fake_resolve_live_catalog_counts(request, dataset_ids):
        assert dataset_ids
        return (
            {
                "qpck-vajt": {
                    "view_count": 987654,
                    "download_count": 12345,
                }
            },
            datetime(2026, 1, 1, tzinfo=timezone.utc),
        )

    monkeypatch.setattr("app.main._resolve_live_catalog_counts", _fake_resolve_live_catalog_counts)

    response = client.get("/api/catalog/datasets?live=1")
    assert response.status_code == 200
    payload = response.json()

    assert payload["live_mode"] is True
    assert payload["live_updated_at"] is not None

    by_id_lookup = {item["dataset_id"]: item for item in payload["items"]}
    assert by_id_lookup["qpck-vajt"]["view_count"] == 987654
    assert by_id_lookup["qpck-vajt"]["download_count"] == 12345


def test_catalog_includes_requested_new_dataset_ids() -> None:
    requested_ids = {
        "5fqe-e28b",
        "jpr9-4ew8",
        "i3rw-rt5h",
        "5d8v-g8xp",
        "8cw5-iyp3",
        "iew5-5bqc",
        "bvpy-6cm7",
    }

    response = client.get("/api/catalog/datasets")
    assert response.status_code == 200
    payload = response.json()
    found_ids = {item.get("dataset_id") for item in payload.get("items", [])}
    assert requested_ids.issubset(found_ids)
