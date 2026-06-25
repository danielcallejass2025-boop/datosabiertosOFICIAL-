"""Discovery + caching layer for dataset metadata from Socrata.

For each registered dataset id, fetches the Socrata view metadata and a small
sample of rows, then normalises the result into a JSON document under
``data/catalog/<dataset_id>.json``.

The normalised document is consumed by the auto-config endpoint to drive a
generic dashboard for datasets that do not have a hand-tuned configuration in
the frontend.
"""

from __future__ import annotations

import json
import logging
import re
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import httpx

LOGGER = logging.getLogger(__name__)

CATALOG_DIR = Path(__file__).resolve().parent.parent / "data" / "catalog"
CATALOG_DIR.mkdir(parents=True, exist_ok=True)

SOCRATA_DOMAIN = "https://www.datos.gov.co"
SAMPLE_LIMIT = 200
REQUEST_TIMEOUT = 30.0
REQUEST_SPACING = 0.4  # seconds between requests when no app token

# --- Field type heuristics -------------------------------------------------

_NUMERIC_TYPES = {"number", "money", "double", "percent", "currency"}
_TEXT_TYPES = {"text", "calendar_date", "url", "checkbox"}
_DATE_FIELD_PATTERNS = (
    re.compile(r"^a[_ ]?(?:n|ñ)o", re.IGNORECASE),
    re.compile(r"fecha", re.IGNORECASE),
    re.compile(r"vigencia", re.IGNORECASE),
    re.compile(r"periodo", re.IGNORECASE),
    re.compile(r"a[_ ]?o[_ ]?", re.IGNORECASE),
)
_MAP_FIELD_PATTERNS = (
    re.compile(r"^municipio($|[_ ])", re.IGNORECASE),
    re.compile(r"^nombre[_ ]?municipio", re.IGNORECASE),
    re.compile(r"^mun[_ ]?(?:nombre|residencia|atenci)", re.IGNORECASE),
    re.compile(r"^mpio($|[_ ])", re.IGNORECASE),
    re.compile(r"municipio_donde", re.IGNORECASE),
)
_MAP_FIELD_EXCLUDE = re.compile(r"^c[oó]digo|divipola|^cod_mun|^id_municipio|^codigo_dane", re.IGNORECASE)
_ID_LIKE_FIELD = re.compile(r"^(id|c[oó]digo|cod_|dane|nuip|cedula|documento|nit)", re.IGNORECASE)


@dataclass(slots=True)
class DiscoveredColumn:
    field: str
    label: str
    type: str
    sample: list[Any] = field(default_factory=list)
    distinct_estimate: int = 0
    is_numeric: bool = False
    is_temporal: bool = False
    is_map_field: bool = False

    def to_dict(self) -> dict[str, Any]:
        return {
            "field": self.field,
            "label": self.label,
            "type": self.type,
            "is_numeric": self.is_numeric,
            "is_temporal": self.is_temporal,
            "is_map_field": self.is_map_field,
            "distinct_estimate": self.distinct_estimate,
            "sample": self.sample[:5],
        }


@dataclass(slots=True)
class DiscoveredDataset:
    dataset_id: str
    name: str
    description: str
    category: str
    attribution: str
    license: str
    rows_total: int
    updated_at: str | None
    publication_date: str | None
    tags: list[str]
    columns: list[DiscoveredColumn]
    suggested_dimensions: list[str]
    suggested_measures: list[str]
    suggested_temporal: str | None
    map_field: str | None
    has_api: bool = True
    view_count: int = 0
    download_count: int = 0

    def to_dict(self) -> dict[str, Any]:
        return {
            "dataset_id": self.dataset_id,
            "name": self.name,
            "description": self.description,
            "category": self.category,
            "attribution": self.attribution,
            "license": self.license,
            "rows_total": self.rows_total,
            "updated_at": self.updated_at,
            "publication_date": self.publication_date,
            "tags": self.tags,
            "columns": [col.to_dict() for col in self.columns],
            "suggested_dimensions": self.suggested_dimensions,
            "suggested_measures": self.suggested_measures,
            "suggested_temporal": self.suggested_temporal,
            "map_field": self.map_field,
            "has_api": self.has_api,
            "view_count": self.view_count,
            "download_count": self.download_count,
        }


# --- Helpers ---------------------------------------------------------------


def _humanise(name: str) -> str:
    cleaned = name.replace("_", " ").replace("-", " ")
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned[:1].upper() + cleaned[1:] if cleaned else name


def _is_numeric_value(value: Any) -> bool:
    if value is None:
        return False
    if isinstance(value, (int, float)):
        return True
    if not isinstance(value, str):
        return False
    text = value.strip().replace(",", ".")
    if not text:
        return False
    try:
        float(text)
        return True
    except ValueError:
        return False


def _detect_temporal(field_name: str, label: str) -> bool:
    haystack = f"{field_name} {label}"
    return any(pat.search(haystack) for pat in _DATE_FIELD_PATTERNS)


def _detect_map_field(field_name: str, label: str) -> bool:
    haystack = f"{field_name} {label}"
    if _MAP_FIELD_EXCLUDE.search(haystack):
        return False
    return any(pat.search(haystack) for pat in _MAP_FIELD_PATTERNS)


def _http_get(client: httpx.Client, url: str, params: dict[str, Any] | None = None) -> Any:
    response = client.get(url, params=params, timeout=REQUEST_TIMEOUT)
    response.raise_for_status()
    return response.json()


# --- Discovery -------------------------------------------------------------


def discover_dataset(
    dataset_id: str,
    *,
    client: httpx.Client | None = None,
    app_token: str | None = None,
) -> DiscoveredDataset:
    """Fetch view metadata + a sample of rows and infer dashboard-ready config."""

    owns_client = client is None
    if client is None:
        headers = {"User-Agent": "DatosAbiertosBackend/discovery"}
        if app_token:
            headers["X-App-Token"] = app_token
        client = httpx.Client(headers=headers, timeout=REQUEST_TIMEOUT)

    try:
        metadata = _http_get(client, f"{SOCRATA_DOMAIN}/api/views/{dataset_id}")
        sample = _http_get(
            client,
            f"{SOCRATA_DOMAIN}/resource/{dataset_id}.json",
            params={"$limit": SAMPLE_LIMIT},
        ) or []
        count_payload = _http_get(
            client,
            f"{SOCRATA_DOMAIN}/resource/{dataset_id}.json",
            params={"$select": "count(*) as total"},
        )
        rows_total = 0
        if isinstance(count_payload, list) and count_payload:
            try:
                rows_total = int(count_payload[0].get("total", 0))
            except (TypeError, ValueError):
                rows_total = 0
    finally:
        if owns_client:
            client.close()

    return _normalise(dataset_id, metadata, sample, rows_total)


def _normalise(
    dataset_id: str,
    metadata: dict[str, Any],
    sample: list[dict[str, Any]],
    rows_total: int,
) -> DiscoveredDataset:
    columns_meta = metadata.get("columns") or []
    sample_by_field: dict[str, list[Any]] = {}
    distinct_by_field: dict[str, set[str]] = {}
    for row in sample:
        if not isinstance(row, dict):
            continue
        for key, value in row.items():
            sample_by_field.setdefault(key, []).append(value)
            if value is not None:
                distinct_by_field.setdefault(key, set()).add(str(value)[:120])

    discovered_columns: list[DiscoveredColumn] = []
    for col in columns_meta:
        if not isinstance(col, dict):
            continue
        field_name = col.get("fieldName") or col.get("field_name")
        if not field_name:
            continue
        label = col.get("name") or _humanise(field_name)
        data_type = (col.get("dataTypeName") or col.get("renderTypeName") or "text").lower()
        col_sample = sample_by_field.get(field_name, [])
        distinct_count = len(distinct_by_field.get(field_name, set()))

        is_numeric = data_type in _NUMERIC_TYPES
        if not is_numeric and col_sample:
            numeric_hits = sum(1 for v in col_sample[:30] if _is_numeric_value(v))
            if numeric_hits >= max(5, int(0.6 * min(len(col_sample), 30))):
                is_numeric = True

        is_temporal = _detect_temporal(field_name, label)
        is_map_field = _detect_map_field(field_name, label)

        discovered_columns.append(
            DiscoveredColumn(
                field=field_name,
                label=label,
                type=data_type,
                sample=[v for v in col_sample if v is not None][:5],
                distinct_estimate=distinct_count,
                is_numeric=is_numeric,
                is_temporal=is_temporal,
                is_map_field=is_map_field,
            )
        )

    # --- Suggestions ----------------------------------------------------
    map_field = next((c.field for c in discovered_columns if c.is_map_field), None)
    temporal_field = next((c.field for c in discovered_columns if c.is_temporal), None)

    # Dimensions: categorical (non-numeric, non-temporal) with reasonable cardinality.
    candidate_dims = [
        c for c in discovered_columns
        if not c.is_numeric
        and not c.is_temporal
        and 1 < c.distinct_estimate <= 80
    ]
    candidate_dims.sort(key=lambda c: (-min(c.distinct_estimate, 25), c.field))
    suggested_dimensions = [c.field for c in candidate_dims[:6]]
    if map_field and map_field not in suggested_dimensions:
        suggested_dimensions.insert(0, map_field)

    # Measures: numeric fields, prioritise meaningful magnitudes (skip ids,
    # codes, temporal fields and georeferencing columns).
    def _looks_like_measure(c: DiscoveredColumn) -> bool:
        if not c.is_numeric or c.is_temporal:
            return False
        if _ID_LIKE_FIELD.search(c.field):
            return False
        if re.search(r"divipola|latitud|longitud|coord|geo|telefono|tel\b", c.field, re.IGNORECASE):
            return False
        return True

    candidate_meas = [c for c in discovered_columns if _looks_like_measure(c)]
    suggested_measures = [c.field for c in candidate_meas[:6]]

    # Fallbacks: ensure something is suggested even if heuristics fail.
    if not suggested_dimensions:
        text_cols = [c.field for c in discovered_columns if not c.is_numeric][:3]
        suggested_dimensions = text_cols
    if not suggested_measures:
        suggested_measures = ["__count__"]  # virtual measure (count of records)

    tags = []
    metadata_tags = metadata.get("tags") or []
    if isinstance(metadata_tags, list):
        tags = [str(t) for t in metadata_tags if isinstance(t, (str, int))][:8]

    category = (
        metadata.get("category")
        or (metadata.get("metadata", {}) or {}).get("custom_fields", {}).get("Información de Recursos", {}).get("Categoría")
        or ""
    )

    attribution = metadata.get("attribution") or ""
    license_obj = metadata.get("license") or {}
    license_name = license_obj.get("name") if isinstance(license_obj, dict) else ""

    def _ts(value: Any) -> str | None:
        try:
            ts = int(value)
        except (TypeError, ValueError):
            return None
        import datetime as _dt
        return _dt.datetime.fromtimestamp(ts, tz=_dt.timezone.utc).date().isoformat()

    return DiscoveredDataset(
        dataset_id=dataset_id,
        name=str(metadata.get("name") or dataset_id),
        description=str(metadata.get("description") or "").strip(),
        category=str(category or "").strip(),
        attribution=str(attribution or "").strip(),
        license=str(license_name or "").strip(),
        rows_total=rows_total,
        updated_at=_ts(metadata.get("rowsUpdatedAt") or metadata.get("viewLastModified")),
        publication_date=_ts(metadata.get("publicationDate") or metadata.get("createdAt")),
        tags=tags,
        columns=discovered_columns,
        suggested_dimensions=suggested_dimensions,
        suggested_measures=suggested_measures,
        suggested_temporal=temporal_field,
        map_field=map_field,
        view_count=_safe_int(metadata.get("viewCount")),
        download_count=_safe_int(metadata.get("downloadCount")),
    )


def _safe_int(value: Any) -> int:
    try:
        return int(value)
    except (TypeError, ValueError):
        return 0


# --- Cache layer -----------------------------------------------------------


def cache_path(dataset_id: str) -> Path:
    return CATALOG_DIR / f"{dataset_id}.json"


def load_cached(dataset_id: str) -> dict[str, Any] | None:
    path = cache_path(dataset_id)
    if not path.exists():
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None


def enrich_cached_view_counts(
    dataset_ids: list[str],
    *,
    app_token: str | None = None,
    spacing: float = REQUEST_SPACING,
) -> dict[str, dict[str, int]]:
    """Fetch only ``/api/views/{id}`` for each id and patch view/download counts.

    Cheap path used to populate the popularity ranking without re-running the
    full discovery (which also samples rows).
    """

    headers = {"User-Agent": "DatosAbiertosBackend/enrich"}
    if app_token:
        headers["X-App-Token"] = app_token

    summary: dict[str, dict[str, int]] = {}
    with httpx.Client(headers=headers, timeout=REQUEST_TIMEOUT) as client:
        for dataset_id in dataset_ids:
            cached = load_cached(dataset_id)
            if not cached:
                continue
            try:
                meta = _http_get(client, f"{SOCRATA_DOMAIN}/api/views/{dataset_id}")
            except Exception as exc:  # pragma: no cover - network
                summary[dataset_id] = {"error": str(exc)[:160]}
                if spacing:
                    time.sleep(spacing)
                continue

            cached["view_count"] = _safe_int(meta.get("viewCount"))
            cached["download_count"] = _safe_int(meta.get("downloadCount"))
            cache_path(dataset_id).write_text(
                json.dumps(cached, ensure_ascii=False, indent=2),
                encoding="utf-8",
            )
            summary[dataset_id] = {
                "view_count": cached["view_count"],
                "download_count": cached["download_count"],
            }
            if spacing:
                time.sleep(spacing)
    return summary


def save_cached(dataset: DiscoveredDataset) -> Path:
    path = cache_path(dataset.dataset_id)
    path.write_text(
        json.dumps(dataset.to_dict(), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    return path


def refresh_catalog(
    dataset_ids: list[str],
    *,
    force: bool = False,
    app_token: str | None = None,
    spacing: float = REQUEST_SPACING,
    on_progress: callable | None = None,
) -> dict[str, dict[str, Any]]:
    """Discover + persist metadata for every dataset id.

    Skips ids that already have a cache entry unless ``force`` is True.
    Failures are recorded as ``{"error": "..."}`` and do not abort the run.
    """

    headers = {"User-Agent": "DatosAbiertosBackend/discovery"}
    if app_token:
        headers["X-App-Token"] = app_token

    results: dict[str, dict[str, Any]] = {}
    with httpx.Client(headers=headers, timeout=REQUEST_TIMEOUT) as client:
        for index, dataset_id in enumerate(dataset_ids):
            if not force:
                cached = load_cached(dataset_id)
                if cached:
                    results[dataset_id] = cached
                    if on_progress:
                        on_progress(index, dataset_id, "cached")
                    continue

            try:
                discovered = discover_dataset(dataset_id, client=client, app_token=app_token)
                save_cached(discovered)
                results[dataset_id] = discovered.to_dict()
                status = "ok"
            except httpx.HTTPStatusError as exc:
                results[dataset_id] = {
                    "dataset_id": dataset_id,
                    "error": f"HTTP {exc.response.status_code}: {exc.response.text[:160]}",
                }
                status = f"http {exc.response.status_code}"
            except Exception as exc:  # pragma: no cover - defensive
                results[dataset_id] = {
                    "dataset_id": dataset_id,
                    "error": str(exc)[:200],
                }
                status = "error"

            if on_progress:
                on_progress(index, dataset_id, status)

            if spacing:
                time.sleep(spacing)

    return results
