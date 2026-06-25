from datetime import datetime, timezone
from io import BytesIO

from openpyxl import load_workbook

from app.activity_history import ActivityHistoryEntry
from app.exporters import build_activity_workbook, build_full_dataset_workbook
from app.schemas import ColumnSummary, DatasetOverviewResponse, ExportLinks, VisualizationHints


def build_overview() -> DatasetOverviewResponse:
    return DatasetOverviewResponse(
        dataset_id="qpck-vajt",
        name="Dataset de prueba",
        description="Resumen extendido del dataset.",
        category="Gastos",
        attribution="Entidad de ejemplo",
        attribution_link="https://example.com/fuente",
        asset_type="dataset",
        provenance="official",
        created_at=datetime(2024, 3, 9, tzinfo=timezone.utc),
        owner_name="Equipo de datos",
        table_author_name="Autor del dataset",
        license_name="CC BY-SA",
        geographic_coverage="Departamental",
        language="Espanol",
        entity_name="Gobernacion de Risaralda",
        entity_municipality="Pereira",
        entity_department="Risaralda",
        sector="Planeacion",
        territorial_order="Territorial",
        tags=["gasto", "risaralda"],
        total_rows=10,
        view_count=20,
        download_count=30,
        rows_updated_at=datetime(2024, 4, 10, tzinfo=timezone.utc),
        publication_date=datetime(2024, 1, 15, tzinfo=timezone.utc),
        query_requires_app_token=True,
        exports=ExportLinks(
            public_page="https://example.com/public",
            resource_json="https://example.com/resource.json",
            metadata_json="https://example.com/metadata.json",
            query_json="https://example.com/query.json",
            csv="https://example.com/export.csv",
        ),
        visualization_hints=VisualizationHints(
            dimensions=["entidad"],
            measures=["valor"],
            temporal=["fecha"],
            default_dimension="entidad",
            default_measure="valor",
            default_temporal="fecha",
        ),
        columns=[
            ColumnSummary(name="Entidad", field_name="entidad", data_type="text", position=1),
            ColumnSummary(name="Valor", field_name="valor", data_type="number", position=2),
        ],
    )


def sheet_pairs(sheet) -> dict[str, object]:
    pairs: dict[str, object] = {}
    for first_cell, second_cell, *_ in sheet.iter_rows(min_row=1, max_col=2):
        if first_cell.value is None:
            continue
        pairs[str(first_cell.value)] = second_cell.value
    return pairs


def find_row_index(sheet, first_value: str) -> int:
    for index, row in enumerate(sheet.iter_rows(values_only=True), start=1):
        if row and row[0] == first_value:
            return index
    raise AssertionError(f"Row starting with {first_value!r} was not found")


def test_full_dataset_workbook_includes_extended_metadata() -> None:
    workbook_bytes = build_full_dataset_workbook(build_overview(), [{"entidad": "Pereira", "valor": 12}])
    workbook = load_workbook(BytesIO(workbook_bytes))

    summary_pairs = sheet_pairs(workbook["Resumen"])

    assert summary_pairs["Tipo de recurso"] == "dataset"
    assert summary_pairs["Cobertura geografica"] == "Departamental"
    assert summary_pairs["Etiquetas"] == "gasto, risaralda"
    assert summary_pairs["Query v3 requiere app token"] == "Si"
    assert summary_pairs["Fuente institucional"] == "https://example.com/fuente"



def test_activity_workbook_includes_context_and_links() -> None:
    history_entries = [
        ActivityHistoryEntry(
            snapshot_at=datetime(2024, 5, 20, 14, 30, tzinfo=timezone.utc),
            view_count=20,
            download_count=30,
            view_increment=0,
            download_increment=0,
        ),
        ActivityHistoryEntry(
            snapshot_at=datetime(2024, 5, 28, 9, 15, tzinfo=timezone.utc),
            view_count=29,
            download_count=34,
            view_increment=9,
            download_increment=4,
        ),
    ]
    overview = build_overview().model_copy(update={"view_count": 29, "download_count": 34})
    workbook_bytes = build_activity_workbook(overview, history_entries=history_entries)
    workbook = load_workbook(BytesIO(workbook_bytes))

    activity_pairs = sheet_pairs(workbook["Actividad"])
    history_sheet = workbook["Historial actividad"]
    links_pairs = sheet_pairs(workbook["Links"])
    snapshot_header_row = find_row_index(workbook["Actividad"], "Fecha de cambio")
    snapshot_values = [workbook["Actividad"].cell(row=snapshot_header_row + 1, column=column).value for column in range(1, 7)]
    history_row_one = [history_sheet.cell(row=2, column=column).value for column in range(1, 7)]
    history_row_two = [history_sheet.cell(row=3, column=column).value for column in range(1, 7)]

    assert activity_pairs["Responsable"] == "Equipo de datos"
    assert activity_pairs["Licencia"] == "CC BY-SA"
    assert activity_pairs["Link de atribucion"] == "https://example.com/fuente"
    assert snapshot_values == [datetime(2024, 5, 28, 9, 15), 29, 9, 34, 4, "Visualizaciones y Descargas"]
    assert history_row_one == [datetime(2024, 5, 20, 14, 30), 20, 0, 30, 0, "Registro inicial"]
    assert history_row_two == [datetime(2024, 5, 28, 9, 15), 29, 9, 34, 4, "Visualizaciones y Descargas"]
    assert links_pairs["Fuente institucional"] == "https://example.com/fuente"
