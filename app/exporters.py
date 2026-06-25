from __future__ import annotations

from datetime import datetime, timezone
from io import BytesIO
from typing import Any

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.table import Table, TableStyleInfo

from app.activity_history import ActivityHistoryEntry, build_fallback_activity_history
from app.schemas import DatasetOverviewResponse


TITLE_FILL = PatternFill(fill_type="solid", fgColor="0D7C66")
HEADER_FILL = PatternFill(fill_type="solid", fgColor="F3E4D3")
HEADER_FONT = Font(bold=True, color="15231B")
TITLE_FONT = Font(bold=True, size=14, color="FFFFFF")
THIN_BORDER = Border(
    left=Side(style="thin", color="D9D1C7"),
    right=Side(style="thin", color="D9D1C7"),
    top=Side(style="thin", color="D9D1C7"),
    bottom=Side(style="thin", color="D9D1C7"),
)


def build_full_dataset_workbook(overview: DatasetOverviewResponse, rows: list[dict[str, Any]]) -> bytes:
    workbook = Workbook()
    summary_sheet = workbook.active
    summary_sheet.title = "Resumen"

    _write_summary_sheet(summary_sheet, overview)
    _write_data_sheet(workbook.create_sheet("Datos"), overview, rows)
    _write_columns_sheet(workbook.create_sheet("Campos"), overview)

    return _save_workbook(workbook)


def build_activity_workbook(
    overview: DatasetOverviewResponse,
    history_entries: list[ActivityHistoryEntry] | None = None,
    snapshot_at: datetime | None = None,
) -> bytes:
    workbook = Workbook()
    activity_sheet = workbook.active
    activity_sheet.title = "Actividad"
    resolved_history = history_entries or build_fallback_activity_history(overview, snapshot_at=snapshot_at)
    latest_entry = resolved_history[-1]

    activity_sheet["A1"] = "Visualizaciones y descargas del dataset"
    activity_sheet["A1"].fill = TITLE_FILL
    activity_sheet["A1"].font = TITLE_FONT
    activity_sheet["A1"].alignment = Alignment(horizontal="center")
    activity_sheet.merge_cells("A1:F1")

    metadata_rows = _build_metadata_rows(overview)
    _write_key_value_rows(activity_sheet, metadata_rows, start_row=3)

    latest_change_title_row = 3 + len(metadata_rows) + 2
    activity_sheet[f"A{latest_change_title_row}"] = "Ultimo cambio registrado"
    activity_sheet[f"A{latest_change_title_row}"].fill = HEADER_FILL
    activity_sheet[f"A{latest_change_title_row}"].font = HEADER_FONT

    _append_activity_snapshot_table(
        activity_sheet,
        latest_entry,
        start_row=latest_change_title_row + 1,
    )
    _autosize_columns(activity_sheet)

    history_sheet = workbook.create_sheet("Historial actividad")
    _write_activity_history_sheet(history_sheet, resolved_history)

    links_sheet = workbook.create_sheet("Links")
    _write_links_table(links_sheet, overview)

    return _save_workbook(workbook)


def _write_summary_sheet(sheet, overview: DatasetOverviewResponse) -> None:
    sheet["A1"] = overview.name
    sheet["A1"].fill = TITLE_FILL
    sheet["A1"].font = TITLE_FONT
    sheet["A1"].alignment = Alignment(horizontal="center")
    sheet.merge_cells("A1:D1")

    sheet["A2"] = overview.description or "Sin descripcion disponible."
    sheet.merge_cells("A2:D2")

    metadata_rows = _build_metadata_rows(overview)
    _write_key_value_rows(sheet, metadata_rows, start_row=4)

    exports_title_row = 4 + len(metadata_rows) + 2
    sheet[f"A{exports_title_row}"] = "Exports"
    sheet[f"A{exports_title_row}"].fill = HEADER_FILL
    sheet[f"A{exports_title_row}"].font = HEADER_FONT

    _append_links_table(sheet, overview, start_row=exports_title_row + 1)
    _autosize_columns(sheet)


def _write_data_sheet(sheet, overview: DatasetOverviewResponse, rows: list[dict[str, Any]]) -> None:
    ordered_columns = overview.columns or []
    headers = [column.name for column in ordered_columns]
    field_names = [column.field_name for column in ordered_columns]

    if not headers and rows:
        field_names = list(rows[0].keys())
        headers = field_names[:]

    sheet.append(headers)
    sheet.append(field_names)
    _style_header_row(sheet, 1)
    _style_header_row(sheet, 2)

    for row in rows:
        sheet.append([_excel_safe_value(_flatten_value(row.get(field_name))) for field_name in field_names])

    sheet.freeze_panes = "A3"
    if sheet.max_row >= 3 and sheet.max_column >= 1:
        ref = f"A2:{get_column_letter(sheet.max_column)}{sheet.max_row}"
        table = Table(displayName="DatosAbiertosTabla", ref=ref)
        table.tableStyleInfo = TableStyleInfo(
            name="TableStyleMedium2",
            showFirstColumn=False,
            showLastColumn=False,
            showRowStripes=True,
            showColumnStripes=False,
        )
        sheet.add_table(table)

    _autosize_columns(sheet)
    _apply_hyperlinks(sheet, start_row=3)


def _write_columns_sheet(sheet, overview: DatasetOverviewResponse) -> None:
    sheet.append(["Nombre", "Campo", "Tipo", "Posicion", "Descripcion"])
    _style_header_row(sheet, 1)
    for column in overview.columns:
        sheet.append([
            column.name,
            column.field_name,
            column.data_type,
            column.position,
            column.description or "",
        ])

    if sheet.max_row >= 2:
        ref = f"A1:E{sheet.max_row}"
        table = Table(displayName="CamposDatasetTabla", ref=ref)
        table.tableStyleInfo = TableStyleInfo(
            name="TableStyleMedium9",
            showFirstColumn=False,
            showLastColumn=False,
            showRowStripes=True,
            showColumnStripes=False,
        )
        sheet.add_table(table)

    _autosize_columns(sheet)


def _build_metadata_rows(overview: DatasetOverviewResponse) -> list[tuple[str, Any]]:
    return [
        ("Dataset", overview.name),
        ("Dataset ID", overview.dataset_id),
        ("Categoria", overview.category or "Sin categoria"),
        ("Tipo de recurso", overview.asset_type or "Sin dato"),
        ("Atribucion", overview.attribution or "Sin atribucion"),
        ("Link de atribucion", overview.attribution_link or "No reportado"),
        ("Proveniencia", overview.provenance or "No reportada"),
        ("Creado", overview.created_at),
        ("Actualizado", overview.rows_updated_at),
        ("Publicado", overview.publication_date),
        ("Filas totales", overview.total_rows),
        ("Visualizaciones", overview.view_count or 0),
        ("Descargas", overview.download_count or 0),
        ("Responsable", overview.owner_name or "Sin dato"),
        ("Autor de tabla", overview.table_author_name or "Sin dato"),
        ("Licencia", overview.license_name or "Sin dato"),
        ("Cobertura geografica", overview.geographic_coverage or "Sin dato"),
        ("Idioma", overview.language or "Sin dato"),
        ("Entidad", overview.entity_name or "Sin dato"),
        ("Municipio", overview.entity_municipality or "Sin dato"),
        ("Departamento", overview.entity_department or "Sin dato"),
        ("Sector", overview.sector or "Sin dato"),
        ("Orden territorial", overview.territorial_order or "Sin dato"),
        ("Etiquetas", ", ".join(overview.tags) if overview.tags else "Sin etiquetas"),
        ("Query v3 requiere app token", "Si" if overview.query_requires_app_token else "No"),
    ]


def _write_links_table(sheet, overview: DatasetOverviewResponse) -> None:
    _append_links_table(sheet, overview, start_row=1)
    _autosize_columns(sheet)


def _append_links_table(sheet, overview: DatasetOverviewResponse, start_row: int) -> None:
    links = [
        ("Dataset publico", overview.exports.public_page),
        ("JSON publico", overview.exports.resource_json),
        ("Metadata", overview.exports.metadata_json),
        ("Query v3", overview.exports.query_json),
        ("CSV", overview.exports.csv),
    ]

    if overview.attribution_link:
        links.append(("Fuente institucional", overview.attribution_link))

    sheet.cell(row=start_row, column=1, value="Tipo")
    sheet.cell(row=start_row, column=2, value="URL")
    _style_header_row(sheet, start_row)

    for offset, (label, url) in enumerate(links, start=1):
        sheet.cell(row=start_row + offset, column=1, value=label)
        sheet.cell(row=start_row + offset, column=2, value=url)

    _apply_hyperlinks(sheet, start_row=start_row + 1)


def _append_activity_snapshot_table(
    sheet,
    history_entry: ActivityHistoryEntry,
    start_row: int,
) -> None:
    headers = _activity_history_headers()
    values = _activity_history_row_values(history_entry)

    for column_index, header in enumerate(headers, start=1):
        sheet.cell(row=start_row, column=column_index, value=header)
    _style_header_row(sheet, start_row)

    for column_index, value in enumerate(values, start=1):
        cell = sheet.cell(row=start_row + 1, column=column_index, value=value)
        cell.border = THIN_BORDER
        if isinstance(value, datetime):
            cell.number_format = "yyyy-mm-dd hh:mm"
        if column_index in (3, 5):
            cell.number_format = "+0;-0;0"

    ref = f"A{start_row}:F{start_row + 1}"
    table = Table(displayName="ActividadDatasetTabla", ref=ref)
    table.tableStyleInfo = TableStyleInfo(
        name="TableStyleMedium4",
        showFirstColumn=False,
        showLastColumn=False,
        showRowStripes=True,
        showColumnStripes=False,
    )
    sheet.add_table(table)


def _write_activity_history_sheet(sheet, history_entries: list[ActivityHistoryEntry]) -> None:
    headers = _activity_history_headers()
    sheet.append(headers)
    _style_header_row(sheet, 1)

    for entry in history_entries:
        sheet.append(_activity_history_row_values(entry))

    for row_index in range(2, sheet.max_row + 1):
        date_cell = sheet.cell(row=row_index, column=1)
        date_cell.number_format = "yyyy-mm-dd hh:mm"
        sheet.cell(row=row_index, column=3).number_format = "+0;-0;0"
        sheet.cell(row=row_index, column=5).number_format = "+0;-0;0"

    if sheet.max_row >= 2:
        ref = f"A1:F{sheet.max_row}"
        table = Table(displayName="HistorialActividadTabla", ref=ref)
        table.tableStyleInfo = TableStyleInfo(
            name="TableStyleMedium6",
            showFirstColumn=False,
            showLastColumn=False,
            showRowStripes=True,
            showColumnStripes=False,
        )
        sheet.add_table(table)

    sheet.freeze_panes = "A2"
    _autosize_columns(sheet)


def _activity_history_headers() -> list[str]:
    return [
        "Fecha de cambio",
        "Visualizaciones",
        "Incremento visualizaciones",
        "Descargas",
        "Incremento descargas",
        "Cambio detectado",
    ]


def _activity_history_row_values(entry: ActivityHistoryEntry) -> list[Any]:
    return [
        _excel_safe_value(entry.snapshot_at),
        entry.view_count,
        entry.view_increment,
        entry.download_count,
        entry.download_increment,
        _describe_activity_change(entry),
    ]


def _describe_activity_change(entry: ActivityHistoryEntry) -> str:
    changed_parts: list[str] = []
    if entry.view_increment != 0:
        changed_parts.append("Visualizaciones")
    if entry.download_increment != 0:
        changed_parts.append("Descargas")
    if not changed_parts:
        return "Registro inicial"
    return " y ".join(changed_parts)


def _write_key_value_rows(sheet, rows: list[tuple[str, Any]], start_row: int) -> None:
    for index, (label, value) in enumerate(rows, start=start_row):
        sheet[f"A{index}"] = label
        sheet[f"B{index}"] = _excel_safe_value(value)
        sheet[f"A{index}"].fill = HEADER_FILL
        sheet[f"A{index}"].font = HEADER_FONT
        sheet[f"A{index}"].border = THIN_BORDER
        sheet[f"B{index}"].border = THIN_BORDER


def _style_header_row(sheet, row_number: int) -> None:
    for cell in sheet[row_number]:
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.border = THIN_BORDER
        cell.alignment = Alignment(horizontal="center")


def _autosize_columns(sheet) -> None:
    for index, column_cells in enumerate(sheet.iter_cols(), start=1):
        max_length = 0
        column_letter = get_column_letter(index)
        for cell in column_cells:
            if cell.value is None:
                continue
            max_length = max(max_length, len(str(cell.value)))
        sheet.column_dimensions[column_letter].width = min(max(max_length + 2, 12), 42)


def _apply_hyperlinks(sheet, start_row: int) -> None:
    for row in sheet.iter_rows(min_row=start_row):
        for cell in row:
            if isinstance(cell.value, str) and cell.value.startswith("http"):
                cell.hyperlink = cell.value
                cell.style = "Hyperlink"


def _flatten_value(value: Any) -> Any:
    if isinstance(value, dict):
        return value.get("url") or value.get("description") or str(value)
    return value


def _excel_safe_value(value: Any) -> Any:
    if isinstance(value, datetime) and value.tzinfo is not None:
        return value.astimezone(timezone.utc).replace(tzinfo=None)
    return value


def _save_workbook(workbook: Workbook) -> bytes:
    stream = BytesIO()
    workbook.save(stream)
    return stream.getvalue()


def build_catalog_ranking_workbook(
    items: list[dict[str, Any]],
    activity_histories: dict[str, list[ActivityHistoryEntry]] | None = None,
) -> bytes:
    """Excel ordenado con resumen, rankings, detalle e historial de actividad."""

    workbook = Workbook()

    normalised: list[dict[str, Any]] = []
    for item in items:
        normalised.append(
            {
                "dataset_id": item.get("dataset_id") or "",
                "title": item.get("name") or item.get("title") or item.get("dataset_id") or "",
                "category": item.get("category") or "Sin categoría",
                "curated": "Sí" if item.get("curated") else "No",
                "rows_total": item.get("rows_total") or 0,
                "view_count": item.get("view_count") or 0,
                "download_count": item.get("download_count") or 0,
                "updated_at": item.get("updated_at") or "",
                "publication_date": item.get("publication_date") or "",
                "supports_map": "Sí" if item.get("supports_map") else "No",
                "supports_temporal": "Sí" if item.get("supports_temporal") else "No",
            }
        )

    # ----- Hoja Índice (portada) -----
    index_sheet = workbook.active
    index_sheet.title = "Índice"
    _write_catalog_index_sheet(index_sheet, normalised, activity_histories or {})

    # ----- Rankings -----
    ranking_sheet = workbook.create_sheet("Ranking general")
    combined = sorted(
        normalised,
        key=lambda r: (r["view_count"] + r["download_count"]),
        reverse=True,
    )
    _write_ranking(
        ranking_sheet,
        combined,
        "Ranking general (vistas + descargas)",
        primary_metric="total",
    )

    downloads_sheet = workbook.create_sheet("Top descargas")
    _write_ranking(
        downloads_sheet,
        normalised,
        "Datasets más descargados",
        primary_metric="download_count",
    )

    views_sheet = workbook.create_sheet("Top visualizaciones")
    _write_ranking(
        views_sheet,
        normalised,
        "Datasets más visualizados",
        primary_metric="view_count",
    )

    # ----- Detalle completo -----
    detail_sheet = workbook.create_sheet("Detalle completo")
    _write_catalog_detail(detail_sheet, normalised)

    # ----- Historial -----
    if activity_histories:
        history_sheet = workbook.create_sheet("Historial actividad")
        _write_catalog_activity_history(history_sheet, normalised, activity_histories)

    return _save_workbook(workbook)


# ----- Helpers (ranking workbook) ------------------------------------------

NUMBER_FORMAT = "#,##0"
SIGNED_NUMBER_FORMAT = "+#,##0;-#,##0;0"
DATE_FORMAT = "yyyy-mm-dd"
DATETIME_FORMAT = "yyyy-mm-dd hh:mm"

_RANKING_HEADERS = [
    "#",
    "Dataset",
    "ID",
    "Categoría",
    "Filas",
    "Visualizaciones",
    "Descargas",
    "Total (vistas + desc.)",
    "Actualizado",
    "Curado",
]


def _write_ranking(sheet, rows: list[dict[str, Any]], title: str, *, primary_metric: str) -> None:
    sheet["A1"] = title
    sheet["A1"].fill = TITLE_FILL
    sheet["A1"].font = TITLE_FONT
    sheet["A1"].alignment = Alignment(horizontal="center", vertical="center")
    sheet.row_dimensions[1].height = 26
    sheet.merge_cells(start_row=1, start_column=1, end_row=1, end_column=len(_RANKING_HEADERS))

    for col_idx, header in enumerate(_RANKING_HEADERS, start=1):
        cell = sheet.cell(row=3, column=col_idx, value=header)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = THIN_BORDER

    def _sort_key(row: dict[str, Any]) -> int:
        if primary_metric == "total":
            return (row["view_count"] or 0) + (row["download_count"] or 0)
        return row.get(primary_metric) or 0

    ordered = sorted(rows, key=_sort_key, reverse=True)
    for rank, entry in enumerate(ordered, start=1):
        row_idx = 3 + rank
        total = (entry["view_count"] or 0) + (entry["download_count"] or 0)
        values = [
            rank,
            entry["title"],
            entry["dataset_id"],
            entry["category"],
            entry["rows_total"],
            entry["view_count"],
            entry["download_count"],
            total,
            entry["updated_at"],
            entry["curated"],
        ]
        for col_idx, value in enumerate(values, start=1):
            cell = sheet.cell(row=row_idx, column=col_idx, value=value)
            cell.border = THIN_BORDER
            if col_idx in (1, 5, 6, 7, 8):
                cell.alignment = Alignment(horizontal="right")
                cell.number_format = NUMBER_FORMAT
            if rank <= 3:
                cell.font = Font(bold=True, color="0D7C66")
            if rank % 2 == 0:
                cell.fill = PatternFill(fill_type="solid", fgColor="FAF7F1")

    last_row = 3 + len(ordered)
    sheet.freeze_panes = "B4"
    if last_row >= 4:
        sheet.auto_filter.ref = f"A3:{get_column_letter(len(_RANKING_HEADERS))}{last_row}"

    # Column widths (no autosize on multi-row headers to avoid weird sizing).
    widths = [5, 48, 12, 26, 10, 16, 12, 18, 14, 8]
    for idx, width in enumerate(widths, start=1):
        sheet.column_dimensions[get_column_letter(idx)].width = width
    sheet.row_dimensions[3].height = 32


def _write_catalog_detail(sheet, rows: list[dict[str, Any]]) -> None:
    headers = [
        "ID",
        "Dataset",
        "Categoría",
        "Curado",
        "Filas",
        "Visualizaciones",
        "Descargas",
        "Actualizado",
        "Publicado",
        "Mapa",
        "Temporal",
    ]
    for col_idx, header in enumerate(headers, start=1):
        cell = sheet.cell(row=1, column=col_idx, value=header)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = THIN_BORDER

    ordered = sorted(rows, key=lambda r: r["title"].lower())
    for row_idx, entry in enumerate(ordered, start=2):
        values = [
            entry["dataset_id"],
            entry["title"],
            entry["category"],
            entry["curated"],
            entry["rows_total"],
            entry["view_count"],
            entry["download_count"],
            entry["updated_at"],
            entry["publication_date"],
            entry["supports_map"],
            entry["supports_temporal"],
        ]
        for col_idx, value in enumerate(values, start=1):
            cell = sheet.cell(row=row_idx, column=col_idx, value=value)
            cell.border = THIN_BORDER
            if col_idx in (5, 6, 7):
                cell.number_format = NUMBER_FORMAT
                cell.alignment = Alignment(horizontal="right")
            if row_idx % 2 == 0:
                cell.fill = PatternFill(fill_type="solid", fgColor="FAF7F1")

    last_row = 1 + len(ordered)
    sheet.freeze_panes = "C2"
    if last_row >= 2:
        sheet.auto_filter.ref = f"A1:{get_column_letter(len(headers))}{last_row}"
    widths = [12, 48, 26, 8, 10, 16, 12, 14, 14, 8, 10]
    for idx, width in enumerate(widths, start=1):
        sheet.column_dimensions[get_column_letter(idx)].width = width
    sheet.row_dimensions[1].height = 28


def _write_catalog_index_sheet(
    sheet,
    rows: list[dict[str, Any]],
    histories: dict[str, list[ActivityHistoryEntry]],
) -> None:
    sheet["A1"] = "RISDATA · Ranking del catálogo"
    sheet["A1"].fill = TITLE_FILL
    sheet["A1"].font = TITLE_FONT
    sheet["A1"].alignment = Alignment(horizontal="center", vertical="center")
    sheet.row_dimensions[1].height = 30
    sheet.merge_cells("A1:D1")

    generated = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    sheet["A2"] = f"Generado: {generated}"
    sheet.merge_cells("A2:D2")
    sheet["A2"].alignment = Alignment(horizontal="center")

    total_datasets = len(rows)
    curated = sum(1 for r in rows if r["curated"] == "Sí")
    total_views = sum(r["view_count"] for r in rows)
    total_downloads = sum(r["download_count"] for r in rows)
    total_rows_sum = sum(r["rows_total"] for r in rows)
    total_history = sum(len(v) for v in histories.values())

    summary = [
        ("Bases integradas", total_datasets),
        ("Bases curadas", curated),
        ("Bases auto-descubiertas", total_datasets - curated),
        ("Filas totales (suma)", total_rows_sum),
        ("Visualizaciones totales", total_views),
        ("Descargas totales", total_downloads),
        ("Snapshots de actividad", total_history),
    ]
    for index, (label, value) in enumerate(summary, start=4):
        label_cell = sheet.cell(row=index, column=1, value=label)
        value_cell = sheet.cell(row=index, column=2, value=value)
        label_cell.fill = HEADER_FILL
        label_cell.font = HEADER_FONT
        label_cell.border = THIN_BORDER
        value_cell.border = THIN_BORDER
        value_cell.number_format = NUMBER_FORMAT
        value_cell.alignment = Alignment(horizontal="right")

    contents_row = 4 + len(summary) + 2
    sheet.cell(row=contents_row, column=1, value="Contenido del libro").fill = HEADER_FILL
    sheet.cell(row=contents_row, column=1).font = HEADER_FONT

    toc = [
        ("Ranking general", "Top combinado (vistas + descargas)."),
        ("Top descargas", "Datasets ordenados por número de descargas."),
        ("Top visualizaciones", "Datasets ordenados por número de visualizaciones."),
        ("Detalle completo", "Tabla alfabética con toda la metadata."),
        ("Historial actividad", "Snapshots por dataset (vistas, descargas y cambios)."),
    ]
    for index, (name, desc) in enumerate(toc, start=contents_row + 1):
        sheet.cell(row=index, column=1, value=name).font = Font(bold=True)
        sheet.cell(row=index, column=2, value=desc)

    sheet.column_dimensions["A"].width = 30
    sheet.column_dimensions["B"].width = 60
    sheet.column_dimensions["C"].width = 6
    sheet.column_dimensions["D"].width = 6


def _write_catalog_activity_history(
    sheet,
    items: list[dict[str, Any]],
    histories: dict[str, list[ActivityHistoryEntry]],
) -> None:
    """Hoja consolidada de historial de actividad para todos los datasets.

    Ordenada alfabéticamente por dataset y, dentro de cada uno, por fecha
    ascendente para leer la evolución de vistas/descargas con sus deltas.
    """
    headers = [
        "Dataset",
        "ID",
        "Fecha de cambio",
        "Visualizaciones",
        "Incremento visualizaciones",
        "Descargas",
        "Incremento descargas",
        "Cambio detectado",
    ]
    for col_idx, header in enumerate(headers, start=1):
        cell = sheet.cell(row=1, column=col_idx, value=header)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = THIN_BORDER

    ordered_items = sorted(items, key=lambda r: r["title"].lower())

    row_idx = 2
    dataset_index = 0
    for item in ordered_items:
        dataset_id = item.get("dataset_id") or ""
        entries = histories.get(dataset_id) or []
        if not entries:
            continue
        sorted_entries = sorted(entries, key=lambda e: e.snapshot_at)
        title = item.get("title") or dataset_id
        band_fill = PatternFill(fill_type="solid", fgColor="FAF7F1") if dataset_index % 2 == 1 else None
        for entry in sorted_entries:
            change_label = (
                _describe_activity_change(entry)
                if entry.view_increment != 0 or entry.download_increment != 0
                else "Registro inicial"
            )
            values = [
                title,
                dataset_id,
                _excel_safe_value(entry.snapshot_at),
                entry.view_count,
                entry.view_increment,
                entry.download_count,
                entry.download_increment,
                change_label,
            ]
            for col_idx, value in enumerate(values, start=1):
                cell = sheet.cell(row=row_idx, column=col_idx, value=value)
                cell.border = THIN_BORDER
                if band_fill is not None:
                    cell.fill = band_fill
                if col_idx == 3:
                    cell.number_format = DATETIME_FORMAT
                elif col_idx in (4, 6):
                    cell.number_format = NUMBER_FORMAT
                    cell.alignment = Alignment(horizontal="right")
                elif col_idx in (5, 7):
                    cell.number_format = SIGNED_NUMBER_FORMAT
                    cell.alignment = Alignment(horizontal="right")
            row_idx += 1
        dataset_index += 1

    last_row = row_idx - 1
    if last_row >= 2:
        sheet.auto_filter.ref = f"A1:{get_column_letter(len(headers))}{last_row}"

    sheet.freeze_panes = "C2"
    widths = [42, 12, 18, 16, 22, 14, 22, 22]
    for idx, width in enumerate(widths, start=1):
        sheet.column_dimensions[get_column_letter(idx)].width = width
    sheet.row_dimensions[1].height = 32