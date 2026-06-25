from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class ColumnSummary(BaseModel):
    name: str
    field_name: str
    data_type: str
    position: int
    description: str | None = None


class ExportLinks(BaseModel):
    public_page: str
    resource_json: str
    metadata_json: str
    query_json: str
    csv: str


class VisualizationHints(BaseModel):
    dimensions: list[str] = Field(default_factory=list)
    measures: list[str] = Field(default_factory=list)
    temporal: list[str] = Field(default_factory=list)
    default_dimension: str | None = None
    default_measure: str | None = None
    default_temporal: str | None = None


class DatasetRowsResponse(BaseModel):
    dataset_id: str
    source: str
    limit: int
    offset: int
    returned_rows: int
    data: list[dict[str, Any]]


class QueryRequest(BaseModel):
    query: str = "SELECT *"
    page_number: int = Field(default=1, ge=1)
    page_size: int = Field(default=100, ge=1, le=5000)
    include_synthetic: bool = False


class QueryResponse(BaseModel):
    dataset_id: str
    source: str
    query: str
    page_number: int
    page_size: int
    returned_rows: int
    data: list[dict[str, Any]]


class DatasetOverviewResponse(BaseModel):
    dataset_id: str
    name: str
    description: str | None = None
    category: str | None = None
    attribution: str | None = None
    attribution_link: str | None = None
    asset_type: str | None = None
    provenance: str | None = None
    created_at: datetime | None = None
    owner_name: str | None = None
    table_author_name: str | None = None
    license_name: str | None = None
    geographic_coverage: str | None = None
    language: str | None = None
    entity_name: str | None = None
    entity_municipality: str | None = None
    entity_department: str | None = None
    sector: str | None = None
    territorial_order: str | None = None
    tags: list[str] = Field(default_factory=list)
    total_rows: int
    view_count: int | None = None
    download_count: int | None = None
    rows_updated_at: datetime | None = None
    publication_date: datetime | None = None
    query_requires_app_token: bool = True
    exports: ExportLinks
    visualization_hints: VisualizationHints
    columns: list[ColumnSummary]
