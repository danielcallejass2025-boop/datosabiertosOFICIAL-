import asyncio
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path

import httpx
from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles

from app.activity_history import ActivityHistoryEntry, build_fallback_activity_history, load_activity_history, record_activity_snapshot
from app.geocoding import geocode_addresses
from app.exporters import build_activity_workbook, build_catalog_ranking_workbook, build_full_dataset_workbook
from app.map_data import load_risaralda_geojson
from app.schemas import DatasetOverviewResponse, DatasetRowsResponse, QueryRequest, QueryResponse
from app.settings import Settings, get_settings
from app.socrata import SocrataApiError, SocrataClient
from app.catalog_discovery import load_cached
from app.dataset_registry import ALL_ENTRIES, by_id


STATIC_DIR = Path(__file__).resolve().parent / "static"
CATALOG_LIVE_TTL_SECONDS = 30
CATALOG_LIVE_MAX_CONCURRENCY = 12
CATALOG_LIVE_TIMEOUT_SECONDS = 12.0


@asynccontextmanager
async def lifespan(app: FastAPI):
    client = SocrataClient(get_settings())
    app.state.socrata_client = client
    app.state.catalog_live_counts = {}
    app.state.catalog_live_updated_at = None
    app.state.catalog_live_lock = asyncio.Lock()
    yield
    client.close()


app = FastAPI(
    title="RISDATA Backend",
    version="0.1.0",
    description="Backend para consumir multiples datasets de datos.gov.co.",
    lifespan=lifespan,
)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


def get_socrata_client(request: Request) -> SocrataClient:
    return request.app.state.socrata_client


def raise_http_error(exc: SocrataApiError) -> None:
    raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


def build_dataset_client(settings: Settings, dataset_id: str | None = None) -> SocrataClient:
    return SocrataClient(settings.for_dataset(dataset_id))


def capture_activity_history(overview: DatasetOverviewResponse) -> list[ActivityHistoryEntry]:
    try:
        return record_activity_snapshot(overview)
    except OSError:
        return build_fallback_activity_history(overview)


def _safe_int(value: object) -> int:
    try:
        return int(value)
    except (TypeError, ValueError):
        return 0


async def _fetch_live_catalog_counts(
    dataset_ids: list[str],
    settings: Settings,
) -> dict[str, dict[str, int]]:
    if not dataset_ids:
        return {}

    timeout = httpx.Timeout(CATALOG_LIVE_TIMEOUT_SECONDS, connect=CATALOG_LIVE_TIMEOUT_SECONDS)
    limits = httpx.Limits(
        max_connections=CATALOG_LIVE_MAX_CONCURRENCY,
        max_keepalive_connections=CATALOG_LIVE_MAX_CONCURRENCY,
    )
    semaphore = asyncio.Semaphore(CATALOG_LIVE_MAX_CONCURRENCY)

    async with httpx.AsyncClient(
        timeout=timeout,
        limits=limits,
        headers=settings.request_headers(),
    ) as client:
        async def _fetch_one(dataset_id: str) -> tuple[str, dict[str, int] | None]:
            url = f"{settings.base_domain}/api/views/{dataset_id}"
            async with semaphore:
                try:
                    response = await client.get(url)
                    response.raise_for_status()
                    payload = response.json()
                except (httpx.HTTPError, ValueError):
                    return dataset_id, None

            if not isinstance(payload, dict):
                return dataset_id, None

            return dataset_id, {
                "view_count": _safe_int(payload.get("viewCount")),
                "download_count": _safe_int(payload.get("downloadCount")),
            }

        snapshots = await asyncio.gather(*(_fetch_one(dataset_id) for dataset_id in dataset_ids))

    return {
        dataset_id: snapshot
        for dataset_id, snapshot in snapshots
        if snapshot is not None
    }


async def _resolve_live_catalog_counts(
    request: Request,
    dataset_ids: list[str],
) -> tuple[dict[str, dict[str, int]], datetime | None]:
    state = request.app.state
    cached_counts = dict(getattr(state, "catalog_live_counts", {}))
    cached_at = getattr(state, "catalog_live_updated_at", None)
    now = datetime.now(timezone.utc)

    if cached_counts and cached_at and (now - cached_at).total_seconds() < CATALOG_LIVE_TTL_SECONDS:
        return cached_counts, cached_at

    lock = getattr(state, "catalog_live_lock", None)
    if lock is None:
        lock = asyncio.Lock()
        state.catalog_live_lock = lock

    async with lock:
        cached_counts = dict(getattr(state, "catalog_live_counts", {}))
        cached_at = getattr(state, "catalog_live_updated_at", None)
        now = datetime.now(timezone.utc)
        if cached_counts and cached_at and (now - cached_at).total_seconds() < CATALOG_LIVE_TTL_SECONDS:
            return cached_counts, cached_at

        socrata_client = getattr(state, "socrata_client", None)
        settings = socrata_client.settings if socrata_client is not None else get_settings()
        fresh_counts = await _fetch_live_catalog_counts(dataset_ids, settings)
        if not fresh_counts:
            return cached_counts, cached_at

        merged_counts = dict(cached_counts)
        merged_counts.update(fresh_counts)
        refreshed_at = datetime.now(timezone.utc)
        state.catalog_live_counts = merged_counts
        state.catalog_live_updated_at = refreshed_at
        return merged_counts, refreshed_at


@app.get("/", include_in_schema=False)
def frontend() -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/datasets/{dataset_id}", include_in_schema=False)
def dataset_frontend(dataset_id: str) -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/datasets/{dataset_id}/dashboard", include_in_schema=False)
def dataset_dashboard_frontend(dataset_id: str) -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/datasets/{dataset_id}/downloads", include_in_schema=False)
def dataset_downloads_frontend(dataset_id: str) -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/api")
def root() -> dict[str, str]:
    settings = get_settings()
    return {
        "message": "Backend listo",
        "dataset_id": settings.dataset_id,
    }


@app.get("/health")
def health() -> dict[str, str]:
    settings = get_settings()
    return {
        "status": "ok",
        "dataset_id": settings.dataset_id,
    }


@app.get("/api/maps/risaralda/municipalities")
def read_risaralda_map() -> JSONResponse:
    try:
        return JSONResponse(load_risaralda_geojson())
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/api/maps/geocode/batch")
def geocode_map_addresses(payload: dict[str, object]) -> JSONResponse:
    raw_items = payload.get("items") if isinstance(payload, dict) else None
    if raw_items is not None and not isinstance(raw_items, list):
        raise HTTPException(status_code=400, detail="El payload debe incluir una lista en 'items'.")

    normalized_items: list[dict[str, str]] = []
    for raw_item in raw_items or []:
        if not isinstance(raw_item, dict):
            continue
        item_id = str(raw_item.get("id") or "").strip()
        address = str(raw_item.get("address") or "").strip()
        municipality = str(raw_item.get("municipality") or "").strip()
        if not item_id or not address:
            continue
        normalized_items.append(
            {
                "id": item_id,
                "address": address,
                "municipality": municipality,
            }
        )

    if not normalized_items:
        return JSONResponse({"items": [], "total": 0})

    geocoded = geocode_addresses(normalized_items, user_agent=get_settings().user_agent)
    return JSONResponse({"items": geocoded, "total": len(geocoded)})


@app.get("/api/catalog/datasets")
async def list_catalog_datasets(
    request: Request,
    live: bool = Query(default=False),
) -> JSONResponse:
    """Return the merged dataset catalog (registry + cached discovery)."""
    items: list[dict] = []
    for entry in ALL_ENTRIES:
        cached = load_cached(entry.dataset_id)
        item = {
            "dataset_id": entry.dataset_id,
            "title": entry.title,
            "category": entry.category,
            "curated": entry.curated,
            "has_api": entry.has_api,
        }
        if cached:
            item.update(
                {
                    "name": cached.get("name") or entry.title,
                    "description": cached.get("description"),
                    "rows_total": cached.get("rows_total"),
                    "updated_at": cached.get("updated_at"),
                    "publication_date": cached.get("publication_date"),
                    "tags": cached.get("tags", []),
                    "map_field": cached.get("map_field"),
                    "supports_map": bool(cached.get("map_field")),
                    "supports_temporal": bool(cached.get("suggested_temporal")),
                    "view_count": cached.get("view_count", 0),
                    "download_count": cached.get("download_count", 0),
                }
            )
        items.append(item)

    live_updated_at: datetime | None = None
    if live and items:
        dataset_ids = [str(item["dataset_id"]) for item in items]
        live_counts, live_updated_at = await _resolve_live_catalog_counts(request, dataset_ids)
        for item in items:
            snapshot = live_counts.get(str(item["dataset_id"]))
            if snapshot is None:
                continue
            item["view_count"] = snapshot["view_count"]
            item["download_count"] = snapshot["download_count"]

    return JSONResponse(
        {
            "items": items,
            "total": len(items),
            "live_mode": live,
            "live_updated_at": live_updated_at.isoformat() if live_updated_at else None,
        }
    )


def _build_catalog_items() -> list[dict]:
    items: list[dict] = []
    for entry in ALL_ENTRIES:
        cached = load_cached(entry.dataset_id) or {}
        items.append(
            {
                "dataset_id": entry.dataset_id,
                "title": entry.title,
                "category": entry.category,
                "curated": entry.curated,
                "name": cached.get("name") or entry.title,
                "rows_total": cached.get("rows_total"),
                "view_count": cached.get("view_count", 0),
                "download_count": cached.get("download_count", 0),
                "updated_at": cached.get("updated_at"),
                "publication_date": cached.get("publication_date"),
                "supports_map": bool(cached.get("map_field")),
                "supports_temporal": bool(cached.get("suggested_temporal")),
            }
        )
    return items


@app.get("/api/catalog/ranking.xlsx")
def download_catalog_ranking() -> StreamingResponse:
    """Excel con todas las bases ordenadas por descargas y visualizaciones."""
    items = _build_catalog_items()
    histories = _collect_activity_histories(items)
    workbook_bytes = build_catalog_ranking_workbook(items, activity_histories=histories)
    timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M")
    filename = f"datos_abiertos_ranking_{timestamp}.xlsx"
    return StreamingResponse(
        BytesIO(workbook_bytes),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


def _collect_activity_histories(items: list[dict]) -> dict[str, list[ActivityHistoryEntry]]:
    """Load (or bootstrap from cached counts) the activity history for each dataset."""
    histories: dict[str, list[ActivityHistoryEntry]] = {}
    now = datetime.utcnow().replace(tzinfo=timezone.utc)
    for item in items:
        dataset_id = item.get("dataset_id")
        if not dataset_id:
            continue
        entries = load_activity_history(dataset_id)
        if not entries:
            # Bootstrap a single synthetic snapshot from cached counts so the
            # consolidated history sheet still has a row per dataset.
            entries = [
                ActivityHistoryEntry(
                    snapshot_at=now,
                    view_count=int(item.get("view_count") or 0),
                    download_count=int(item.get("download_count") or 0),
                    view_increment=0,
                    download_increment=0,
                )
            ]
        histories[dataset_id] = entries
    return histories


@app.get("/api/dataset/auto-config/{dataset_id}")
def get_dataset_auto_config(dataset_id: str) -> JSONResponse:
    """Return the auto-discovered configuration for a dataset.

    Returns the cached discovery payload as-is; the frontend uses it to build a
    generic dashboard for datasets without a hand-tuned config.
    """
    cached = load_cached(dataset_id)
    if not cached:
        raise HTTPException(status_code=404, detail=f"No cached metadata for dataset {dataset_id!r}")
    registry = by_id().get(dataset_id)
    if registry:
        cached.setdefault("category", registry.category)
        cached.setdefault("title", registry.title)
        cached["curated"] = registry.curated
    return JSONResponse(cached)


@app.get("/api/dataset/rows", response_model=DatasetRowsResponse)
def read_rows(
    request: Request,
    limit: int | None = Query(default=None, ge=1),
    offset: int = Query(default=0, ge=0),
    dataset_id: str | None = Query(default=None),
    where: str | None = None,
    select: str | None = None,
    order: str | None = None,
) -> DatasetRowsResponse:
    default_client = get_socrata_client(request)
    client = build_dataset_client(default_client.settings, dataset_id)
    resolved_limit = limit or client.settings.default_limit
    try:
        rows = client.fetch_public_rows(
            limit=resolved_limit,
            offset=offset,
            where=where,
            select=select,
            order=order,
        )
    except SocrataApiError as exc:
        raise_http_error(exc)
    finally:
        client.close()

    return DatasetRowsResponse(
        dataset_id=client.settings.dataset_id,
        source="resource",
        limit=min(resolved_limit, client.settings.max_limit),
        offset=offset,
        returned_rows=len(rows),
        data=rows,
    )


@app.get("/api/dataset/overview", response_model=DatasetOverviewResponse)
def read_overview(
    request: Request,
    dataset_id: str | None = Query(default=None),
) -> DatasetOverviewResponse:
    default_client = get_socrata_client(request)
    client = build_dataset_client(default_client.settings, dataset_id)
    try:
        overview = client.build_overview()
        capture_activity_history(overview)
        return overview
    except SocrataApiError as exc:
        raise_http_error(exc)
    finally:
        client.close()


@app.post("/api/dataset/query", response_model=QueryResponse)
def run_query(
    request: Request,
    payload: QueryRequest,
    dataset_id: str | None = Query(default=None),
) -> QueryResponse:
    default_client = get_socrata_client(request)
    client = build_dataset_client(default_client.settings, dataset_id)
    try:
        rows = client.query_rows(
            query=payload.query,
            page_number=payload.page_number,
            page_size=payload.page_size,
            include_synthetic=payload.include_synthetic,
        )
    except SocrataApiError as exc:
        raise_http_error(exc)
    finally:
        client.close()

    return QueryResponse(
        dataset_id=client.settings.dataset_id,
        source="query_v3",
        query=payload.query,
        page_number=payload.page_number,
        page_size=min(payload.page_size, client.settings.max_limit),
        returned_rows=len(rows),
        data=rows,
    )


def build_excel_response(content: bytes, filename: str) -> StreamingResponse:
    headers = {"Content-Disposition": f'attachment; filename="{filename}"'}
    return StreamingResponse(
        BytesIO(content),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers=headers,
    )


@app.get("/api/dataset/export/full.xlsx")
def export_full_dataset_excel(
    request: Request,
    dataset_id: str | None = Query(default=None),
) -> StreamingResponse:
    default_client = get_socrata_client(request)
    client = build_dataset_client(default_client.settings, dataset_id)
    try:
        overview = client.build_overview()
        rows = client.fetch_all_public_rows(order=overview.visualization_hints.default_temporal)
        workbook = build_full_dataset_workbook(overview, rows)
    except SocrataApiError as exc:
        raise_http_error(exc)
    finally:
        client.close()

    stamp = datetime.now().strftime("%Y%m%d")
    filename = f"{overview.dataset_id}_datos_completos_{stamp}.xlsx"
    return build_excel_response(workbook, filename)


@app.get("/api/dataset/export/activity.xlsx")
def export_dataset_activity_excel(
    request: Request,
    dataset_id: str | None = Query(default=None),
) -> StreamingResponse:
    default_client = get_socrata_client(request)
    client = build_dataset_client(default_client.settings, dataset_id)
    try:
        overview = client.build_overview()
        history_entries = capture_activity_history(overview)
        workbook = build_activity_workbook(overview, history_entries=history_entries)
    except SocrataApiError as exc:
        raise_http_error(exc)
    finally:
        client.close()

    stamp = datetime.now().strftime("%Y%m%d")
    filename = f"{overview.dataset_id}_actividad_dataset_{stamp}.xlsx"
    return build_excel_response(workbook, filename)
