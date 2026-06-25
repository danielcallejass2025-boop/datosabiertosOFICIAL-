from datetime import datetime, timezone

from app.activity_history import load_activity_history, record_activity_snapshot
from app.schemas import ColumnSummary, DatasetOverviewResponse, ExportLinks, VisualizationHints


def build_overview(view_count: int = 20, download_count: int = 30) -> DatasetOverviewResponse:
    return DatasetOverviewResponse(
        dataset_id="qpck-vajt",
        name="Dataset de prueba",
        total_rows=10,
        view_count=view_count,
        download_count=download_count,
        query_requires_app_token=True,
        exports=ExportLinks(
            public_page="https://example.com/public",
            resource_json="https://example.com/resource.json",
            metadata_json="https://example.com/metadata.json",
            query_json="https://example.com/query.json",
            csv="https://example.com/export.csv",
        ),
        visualization_hints=VisualizationHints(),
        columns=[ColumnSummary(name="Entidad", field_name="entidad", data_type="text", position=1)],
    )


def test_record_activity_snapshot_creates_initial_entry_and_skips_duplicates(tmp_path) -> None:
    history = record_activity_snapshot(
        build_overview(),
        snapshot_at=datetime(2024, 5, 20, 8, 0, tzinfo=timezone.utc),
        history_dir=tmp_path,
    )

    assert len(history) == 1
    assert history[0].view_increment == 0
    assert history[0].download_increment == 0

    duplicate_history = record_activity_snapshot(
        build_overview(),
        snapshot_at=datetime(2024, 5, 21, 8, 0, tzinfo=timezone.utc),
        history_dir=tmp_path,
    )

    assert len(duplicate_history) == 1


def test_record_activity_snapshot_persists_increments_when_values_change(tmp_path) -> None:
    record_activity_snapshot(
        build_overview(view_count=20, download_count=30),
        snapshot_at=datetime(2024, 5, 20, 8, 0, tzinfo=timezone.utc),
        history_dir=tmp_path,
    )

    updated_history = record_activity_snapshot(
        build_overview(view_count=27, download_count=35),
        snapshot_at=datetime(2024, 5, 25, 9, 30, tzinfo=timezone.utc),
        history_dir=tmp_path,
    )
    reloaded_history = load_activity_history("qpck-vajt", history_dir=tmp_path)

    assert len(updated_history) == 2
    assert updated_history[-1].view_increment == 7
    assert updated_history[-1].download_increment == 5
    assert reloaded_history[-1].snapshot_at == datetime(2024, 5, 25, 9, 30, tzinfo=timezone.utc)