from __future__ import annotations

import hashlib
import json
import threading
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import httpx


BASE_DIR = Path(__file__).resolve().parents[1]
GEOCODE_CACHE_FILE = BASE_DIR / "data" / "maps" / "address_geocoding_cache.json"
GEOCODE_ENDPOINT = "https://nominatim.openstreetmap.org/search"
GEOCODE_REQUEST_TIMEOUT = 12.0
GEOCODE_MAX_BATCH_ITEMS = 120
GEOCODE_REQUEST_DELAY_SECONDS = 0.12
GEOCODE_NEGATIVE_CACHE_TTL_SECONDS = 60 * 60 * 24 * 7
# left, top, right, bottom (rough Risaralda bounds)
RISARALDA_VIEWBOX = "-76.45,5.95,-75.3,4.2"

_CACHE_LOCK = threading.Lock()


def geocode_addresses(
    items: list[dict[str, str]],
    *,
    user_agent: str = "RISDATA-Geocoder/1.0",
) -> list[dict[str, Any]]:
    sanitized: list[dict[str, str]] = []
    for raw_item in items[:GEOCODE_MAX_BATCH_ITEMS]:
        item_id = str(raw_item.get("id") or "").strip()
        address = str(raw_item.get("address") or "").strip()
        municipality = str(raw_item.get("municipality") or "").strip()
        if not item_id or not address:
            continue
        sanitized.append(
            {
                "id": item_id,
                "address": address,
                "municipality": municipality,
            }
        )

    if not sanitized:
        return []

    resolved_by_key: dict[str, dict[str, Any]] = {}

    with _CACHE_LOCK:
        cache = _load_cache()
        missing_by_key: dict[str, dict[str, str]] = {}

        for item in sanitized:
            cache_key = _build_cache_key(item["address"], item["municipality"])
            item["cache_key"] = cache_key
            cached = cache.get(cache_key)
            cached_coordinates = _coordinates_from_cached_entry(cached)
            if cached_coordinates:
                resolved_by_key[cache_key] = {
                    **cached_coordinates,
                    "source": "cache",
                }
                continue

            if _is_recent_negative_cache(cached):
                continue

            if cache_key not in missing_by_key:
                missing_by_key[cache_key] = item

        if missing_by_key:
            headers = {
                "User-Agent": user_agent or "RISDATA-Geocoder/1.0",
                "Accept": "application/json",
            }
            timeout = httpx.Timeout(GEOCODE_REQUEST_TIMEOUT)
            with httpx.Client(headers=headers, timeout=timeout) as client:
                for index, (cache_key, item) in enumerate(missing_by_key.items()):
                    geocoded = _geocode_item(client, item["address"], item["municipality"])
                    if geocoded:
                        resolved_by_key[cache_key] = {
                            **geocoded,
                            "source": "nominatim",
                        }
                        cache[cache_key] = {
                            "status": "ok",
                            "latitude": geocoded["latitude"],
                            "longitude": geocoded["longitude"],
                            "display_name": geocoded.get("display_name"),
                            "address": item["address"],
                            "municipality": item["municipality"],
                            "updated_at": _utc_now_iso(),
                        }
                    else:
                        cache[cache_key] = {
                            "status": "not_found",
                            "address": item["address"],
                            "municipality": item["municipality"],
                            "updated_at": _utc_now_iso(),
                        }

                    if index < len(missing_by_key) - 1 and GEOCODE_REQUEST_DELAY_SECONDS > 0:
                        time.sleep(GEOCODE_REQUEST_DELAY_SECONDS)

            _save_cache(cache)

    results: list[dict[str, Any]] = []
    for item in sanitized:
        cache_key = item.get("cache_key") or _build_cache_key(item["address"], item["municipality"])
        coordinates = resolved_by_key.get(cache_key)
        if not coordinates:
            continue

        latitude = _coerce_float(coordinates.get("latitude"))
        longitude = _coerce_float(coordinates.get("longitude"))
        if latitude is None or longitude is None:
            continue

        results.append(
            {
                "id": item["id"],
                "latitude": latitude,
                "longitude": longitude,
                "source": str(coordinates.get("source") or "unknown"),
                "display_name": str(coordinates.get("display_name") or ""),
            }
        )

    return results


def _geocode_item(
    client: httpx.Client,
    address: str,
    municipality: str,
) -> dict[str, Any] | None:
    for query in _build_queries(address, municipality):
        params = {
            "q": query,
            "format": "jsonv2",
            "limit": 1,
            "countrycodes": "co",
            "accept-language": "es",
            "viewbox": RISARALDA_VIEWBOX,
            "bounded": 1,
        }
        try:
            response = client.get(GEOCODE_ENDPOINT, params=params)
            response.raise_for_status()
            payload = response.json()
        except (httpx.HTTPError, ValueError):
            continue

        candidate = _extract_first_candidate(payload)
        if candidate:
            return candidate

    return None


def _build_queries(address: str, municipality: str) -> list[str]:
    base_address = str(address or "").strip()
    base_municipality = str(municipality or "").strip()
    if not base_address:
        return []

    variants = [
        ", ".join(part for part in (base_address, base_municipality, "Risaralda", "Colombia") if part),
        ", ".join(part for part in (base_address, base_municipality, "Colombia") if part),
        ", ".join(part for part in (base_address, "Risaralda", "Colombia") if part),
    ]

    deduped: list[str] = []
    seen: set[str] = set()
    for query in variants:
        normalized = _normalize_text(query)
        if not normalized or normalized in seen:
            continue
        seen.add(normalized)
        deduped.append(query)

    return deduped


def _extract_first_candidate(payload: Any) -> dict[str, Any] | None:
    if not isinstance(payload, list):
        return None

    for item in payload:
        if not isinstance(item, dict):
            continue

        latitude = _coerce_float(item.get("lat"))
        longitude = _coerce_float(item.get("lon"))
        if latitude is None or longitude is None:
            continue

        return {
            "latitude": latitude,
            "longitude": longitude,
            "display_name": str(item.get("display_name") or ""),
        }

    return None


def _coordinates_from_cached_entry(entry: Any) -> dict[str, Any] | None:
    if not isinstance(entry, dict):
        return None
    if entry.get("status") != "ok":
        return None

    latitude = _coerce_float(entry.get("latitude"))
    longitude = _coerce_float(entry.get("longitude"))
    if latitude is None or longitude is None:
        return None

    return {
        "latitude": latitude,
        "longitude": longitude,
        "display_name": str(entry.get("display_name") or ""),
    }


def _is_recent_negative_cache(entry: Any) -> bool:
    if not isinstance(entry, dict):
        return False
    if entry.get("status") != "not_found":
        return False

    updated_at = entry.get("updated_at")
    if not updated_at:
        return True

    try:
        parsed = datetime.fromisoformat(str(updated_at).replace("Z", "+00:00"))
    except ValueError:
        return True

    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)

    age_seconds = (datetime.now(timezone.utc) - parsed).total_seconds()
    return age_seconds < GEOCODE_NEGATIVE_CACHE_TTL_SECONDS


def _build_cache_key(address: str, municipality: str) -> str:
    raw = f"{_normalize_text(address)}|{_normalize_text(municipality)}"
    return hashlib.sha1(raw.encode("utf-8")).hexdigest()


def _normalize_text(value: str) -> str:
    return " ".join(str(value or "").strip().lower().split())


def _coerce_float(value: Any) -> float | None:
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _load_cache() -> dict[str, Any]:
    if not GEOCODE_CACHE_FILE.exists():
        return {}

    try:
        payload = json.loads(GEOCODE_CACHE_FILE.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError, TypeError, ValueError):
        return {}

    return payload if isinstance(payload, dict) else {}


def _save_cache(cache: dict[str, Any]) -> None:
    GEOCODE_CACHE_FILE.parent.mkdir(parents=True, exist_ok=True)
    temp_path = GEOCODE_CACHE_FILE.with_suffix(".tmp")
    temp_path.write_text(
        json.dumps(cache, ensure_ascii=True, indent=2),
        encoding="utf-8",
    )
    temp_path.replace(GEOCODE_CACHE_FILE)


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()
