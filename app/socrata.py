from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

import httpx

from app.schemas import ColumnSummary, DatasetOverviewResponse, ExportLinks, VisualizationHints
from app.settings import Settings


class SocrataApiError(Exception):
    def __init__(self, message: str, status_code: int = 502) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class SocrataClient:
    def __init__(self, settings: Settings, http_client: httpx.Client | None = None) -> None:
        self.settings = settings
        self._owns_client = http_client is None
        self._client = http_client or httpx.Client(timeout=30.0)

    def close(self) -> None:
        if self._owns_client:
            self._client.close()

    def fetch_public_rows(
        self,
        *,
        limit: int,
        offset: int,
        where: str | None = None,
        select: str | None = None,
        order: str | None = None,
    ) -> list[dict[str, Any]]:
        params: dict[str, Any] = {
            "$limit": min(limit, self.settings.max_limit),
            "$offset": offset,
        }
        if where:
            params["$where"] = where
        if select:
            params["$select"] = select
        if order:
            params["$order"] = order

        payload = self._request_json("GET", self.settings.resource_rows_url, params=params)
        if not isinstance(payload, list):
            raise SocrataApiError("La respuesta del endpoint publico no tiene el formato esperado.")
        return payload

    def fetch_public_count(self) -> int:
        payload = self._request_json(
            "GET",
            self.settings.resource_rows_url,
            params={"$select": "count(*) as total"},
        )
        if not isinstance(payload, list) or not payload:
            raise SocrataApiError("No fue posible calcular el total de filas del dataset.")

        total = payload[0].get("total")
        try:
            return int(total)
        except (TypeError, ValueError) as exc:
            raise SocrataApiError("La API devolvio un conteo de filas invalido.") from exc

    def fetch_all_public_rows(
        self,
        *,
        where: str | None = None,
        select: str | None = None,
        order: str | None = None,
    ) -> list[dict[str, Any]]:
        total_rows = self.fetch_public_count()
        if total_rows <= 0:
            return []

        page_size = min(self.settings.max_limit, 5000)
        all_rows: list[dict[str, Any]] = []
        offset = 0

        while offset < total_rows:
            batch = self.fetch_public_rows(
                limit=page_size,
                offset=offset,
                where=where,
                select=select,
                order=order,
            )
            if not batch:
                break

            all_rows.extend(batch)
            offset += page_size

        return all_rows

    def fetch_view_metadata(self) -> dict[str, Any]:
        payload = self._request_json("GET", self.settings.view_metadata_url)
        if not isinstance(payload, dict):
            raise SocrataApiError("La metadata de la vista no tiene el formato esperado.")
        return payload

    def query_rows(
        self,
        *,
        query: str,
        page_number: int,
        page_size: int,
        include_synthetic: bool = False,
    ) -> list[dict[str, Any]]:
        if not self.settings.socrata_app_token:
            raise SocrataApiError(
                "SOCRATA_APP_TOKEN es obligatorio para usar /api/v3/views/.../query.json.",
                status_code=401,
            )

        payload = self._request_json(
            "POST",
            self.settings.view_query_url,
            json={
                "query": query,
                "page": {
                    "pageNumber": page_number,
                    "pageSize": min(page_size, self.settings.max_limit),
                },
                "includeSynthetic": include_synthetic,
            },
        )
        return self._extract_rows(payload)

    def build_overview(self) -> DatasetOverviewResponse:
        metadata = self.fetch_view_metadata()
        columns = self._build_columns(metadata.get("columns", []))
        custom_fields = (metadata.get("metadata") or {}).get("custom_fields") or {}
        entity_metadata = custom_fields.get("Información de la Entidad") or {}
        data_metadata = custom_fields.get("Información de Datos") or {}
        owner = metadata.get("owner") or {}
        table_author = metadata.get("tableAuthor") or {}
        license_info = metadata.get("license") or {}
        try:
            total_rows = self.fetch_public_count()
        except SocrataApiError:
            # Some large/public datasets intermittently fail on count(*). Keep
            # the dashboard available with metadata and row sampling.
            total_rows = 0

        return DatasetOverviewResponse(
            dataset_id=self.settings.dataset_id,
            name=metadata.get("name", self.settings.dataset_id),
            description=metadata.get("description"),
            category=metadata.get("category"),
            attribution=metadata.get("attribution"),
            attribution_link=metadata.get("attributionLink"),
            asset_type=metadata.get("assetType"),
            provenance=metadata.get("provenance"),
            created_at=self._to_datetime(metadata.get("createdAt")),
            owner_name=owner.get("displayName"),
            table_author_name=table_author.get("displayName"),
            license_name=license_info.get("name"),
            geographic_coverage=data_metadata.get("Cobertura Geográfica"),
            language=data_metadata.get("Idioma"),
            entity_name=entity_metadata.get("Nombre de la Entidad"),
            entity_municipality=entity_metadata.get("Municipio"),
            entity_department=entity_metadata.get("Departamento"),
            sector=entity_metadata.get("Sector"),
            territorial_order=entity_metadata.get("Orden"),
            tags=[str(tag) for tag in metadata.get("tags", []) if tag],
            total_rows=total_rows,
            view_count=self._to_int(metadata.get("viewCount")),
            download_count=self._to_int(metadata.get("downloadCount")),
            rows_updated_at=self._to_datetime(metadata.get("rowsUpdatedAt")),
            publication_date=self._to_datetime(metadata.get("publicationDate")),
            query_requires_app_token=not bool(self.settings.socrata_app_token),
            exports=ExportLinks(
                public_page=self.settings.public_page_url,
                resource_json=self.settings.resource_rows_url,
                metadata_json=self.settings.view_metadata_url,
                query_json=self.settings.view_query_url,
                csv=self.settings.export_csv_url,
            ),
            visualization_hints=self._build_visualization_hints(columns),
            columns=columns,
        )

    def _request_json(
        self,
        method: str,
        url: str,
        *,
        params: dict[str, Any] | None = None,
        json: dict[str, Any] | None = None,
    ) -> Any:
        try:
            response = self._client.request(
                method,
                url,
                params=params,
                json=json,
                headers=self.settings.request_headers(),
            )
        except httpx.RequestError as exc:
            raise SocrataApiError("No fue posible conectar con Socrata.") from exc

        if response.is_error:
            raise SocrataApiError(self._extract_error_message(response), status_code=response.status_code)

        try:
            return response.json()
        except ValueError as exc:
            raise SocrataApiError("La API devolvio una respuesta que no es JSON valido.") from exc

    @staticmethod
    def _extract_error_message(response: httpx.Response) -> str:
        try:
            payload = response.json()
        except ValueError:
            text = response.text.strip()
            return text or f"Socrata respondio con estado {response.status_code}."

        if isinstance(payload, dict):
            return str(payload.get("message") or payload.get("error") or payload)
        return f"Socrata respondio con estado {response.status_code}."

    @staticmethod
    def _extract_rows(payload: Any) -> list[dict[str, Any]]:
        if isinstance(payload, list):
            return payload
        if isinstance(payload, dict):
            for key in ("results", "data", "rows"):
                candidate = payload.get(key)
                if isinstance(candidate, list):
                    return candidate
        raise SocrataApiError("La respuesta del query v3 no contiene filas en un formato reconocido.")

    @staticmethod
    def _to_int(value: Any) -> int | None:
        if value is None:
            return None
        try:
            return int(value)
        except (TypeError, ValueError):
            return None

    @staticmethod
    def _to_datetime(value: Any) -> datetime | None:
        numeric_value = SocrataClient._to_int(value)
        if numeric_value is None:
            return None
        return datetime.fromtimestamp(numeric_value, tz=timezone.utc)

    @staticmethod
    def _build_columns(payload: list[dict[str, Any]]) -> list[ColumnSummary]:
        columns: list[ColumnSummary] = []
        for column in payload:
            columns.append(
                ColumnSummary(
                    name=column.get("name", ""),
                    field_name=column.get("fieldName", ""),
                    data_type=column.get("dataTypeName", "unknown"),
                    position=int(column.get("position", 0)),
                    description=column.get("description"),
                )
            )
        return columns

    @staticmethod
    def _build_visualization_hints(columns: list[ColumnSummary]) -> VisualizationHints:
        dimensions = [
            column.field_name
            for column in columns
            if column.data_type in {"text", "calendar_date", "floating_timestamp"}
        ]
        measures = [
            column.field_name
            for column in columns
            if column.data_type in {"number", "money"}
        ]
        temporal = [
            column.field_name
            for column in columns
            if column.data_type in {"calendar_date", "floating_timestamp"}
        ]

        preferred_dimensions = [
            "estado_del_procedimiento",
            "modalidad_de_contratacion",
            "tipo_de_contrato",
            "nombre_de_la_unidad_de",
            "entidad",
        ]
        preferred_measures = [
            "visualizaciones_del",
            "precio_base",
            "valor_total_adjudicacion",
            "proveedores_invitados",
            "respuestas_al_procedimiento",
        ]
        preferred_temporal = [
            "fecha_de_publicacion_del",
            "fecha_de_ultima_publicaci",
            "fecha_adjudicacion",
        ]

        return VisualizationHints(
            dimensions=dimensions,
            measures=measures,
            temporal=temporal,
            default_dimension=SocrataClient._pick_preferred(dimensions, preferred_dimensions),
            default_measure=SocrataClient._pick_preferred(measures, preferred_measures),
            default_temporal=SocrataClient._pick_preferred(temporal, preferred_temporal),
        )

    @staticmethod
    def _pick_preferred(available: list[str], preferred: list[str]) -> str | None:
        for candidate in preferred:
            if candidate in available:
                return candidate
        return available[0] if available else None
