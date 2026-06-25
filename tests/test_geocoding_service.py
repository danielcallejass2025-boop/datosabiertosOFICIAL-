from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone

import app.geocoding as geocoding


def test_geocode_addresses_uses_cached_coordinates(monkeypatch, tmp_path) -> None:
    cache_path = tmp_path / "address_geocoding_cache.json"
    cache_key = geocoding._build_cache_key("Calle 1 # 2-3", "Pereira")
    cache_path.write_text(
        json.dumps(
            {
                cache_key: {
                    "status": "ok",
                    "latitude": 4.8145,
                    "longitude": -75.6946,
                    "display_name": "Pereira",
                }
            }
        ),
        encoding="utf-8",
    )

    def _never_call(*_args, **_kwargs):
        raise AssertionError("No network call expected when cache hit exists")

    monkeypatch.setattr(geocoding, "GEOCODE_CACHE_FILE", cache_path)
    monkeypatch.setattr(geocoding, "_geocode_item", _never_call)

    result = geocoding.geocode_addresses(
        [
            {
                "id": "pereira|calle-1",
                "address": "Calle 1 # 2-3",
                "municipality": "Pereira",
            }
        ],
        user_agent="test-agent",
    )

    assert len(result) == 1
    assert result[0]["source"] == "cache"
    assert result[0]["latitude"] == 4.8145
    assert result[0]["longitude"] == -75.6946


def test_geocode_addresses_honors_recent_negative_cache(monkeypatch, tmp_path) -> None:
    cache_path = tmp_path / "address_geocoding_cache.json"
    cache_key = geocoding._build_cache_key("Carrera 7 # 10-11", "Pereira")
    cache_path.write_text(
        json.dumps(
            {
                cache_key: {
                    "status": "not_found",
                    "updated_at": datetime.now(timezone.utc).isoformat(),
                }
            }
        ),
        encoding="utf-8",
    )

    def _never_call(*_args, **_kwargs):
        raise AssertionError("No network call expected with recent negative cache")

    monkeypatch.setattr(geocoding, "GEOCODE_CACHE_FILE", cache_path)
    monkeypatch.setattr(geocoding, "_geocode_item", _never_call)

    result = geocoding.geocode_addresses(
        [
            {
                "id": "pereira|carrera-7",
                "address": "Carrera 7 # 10-11",
                "municipality": "Pereira",
            }
        ],
        user_agent="test-agent",
    )

    assert result == []


def test_geocode_addresses_retries_expired_negative_cache(monkeypatch, tmp_path) -> None:
    cache_path = tmp_path / "address_geocoding_cache.json"
    cache_key = geocoding._build_cache_key("Transversal 12 # 4-5", "Dosquebradas")
    cache_path.write_text(
        json.dumps(
            {
                cache_key: {
                    "status": "not_found",
                    "updated_at": (datetime.now(timezone.utc) - timedelta(days=8)).isoformat(),
                }
            }
        ),
        encoding="utf-8",
    )

    def _fake_geocode(_client, address, municipality):
        assert address == "Transversal 12 # 4-5"
        assert municipality == "Dosquebradas"
        return {
            "latitude": 4.833,
            "longitude": -75.676,
            "display_name": "Dosquebradas, Risaralda, Colombia",
        }

    monkeypatch.setattr(geocoding, "GEOCODE_CACHE_FILE", cache_path)
    monkeypatch.setattr(geocoding, "GEOCODE_REQUEST_DELAY_SECONDS", 0)
    monkeypatch.setattr(geocoding, "_geocode_item", _fake_geocode)

    result = geocoding.geocode_addresses(
        [
            {
                "id": "dosquebradas|transversal-12",
                "address": "Transversal 12 # 4-5",
                "municipality": "Dosquebradas",
            }
        ],
        user_agent="test-agent",
    )

    assert len(result) == 1
    assert result[0]["source"] == "nominatim"
    saved_cache = json.loads(cache_path.read_text(encoding="utf-8"))
    assert saved_cache[cache_key]["status"] == "ok"
