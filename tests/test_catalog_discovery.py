"""Tests for app.catalog_discovery (heuristics + cache roundtrip)."""

from __future__ import annotations

import json
from pathlib import Path

from app.catalog_discovery import (
    DiscoveredColumn,
    DiscoveredDataset,
    _normalise,
    cache_path,
    load_cached,
    save_cached,
)


def _build_metadata(**overrides):
    base = {
        "id": "test-1234",
        "name": "Dataset de prueba",
        "description": "Una descripcion",
        "category": "Salud y Protección Social",
        "attribution": "Gobernación",
        "license": {"name": "ODbL"},
        "rowsUpdatedAt": 1700000000,
        "createdAt": 1600000000,
        "tags": ["risaralda", "salud"],
        "columns": [
            {"fieldName": "municipio", "name": "Municipio", "dataTypeName": "text", "cachedContents": {"top": [{"item": "Pereira"}]}},
            {"fieldName": "a_o", "name": "Año", "dataTypeName": "number", "cachedContents": {"top": [{"item": "2022"}]}},
            {"fieldName": "cantidad", "name": "Cantidad", "dataTypeName": "number", "cachedContents": {"top": [{"item": "123"}]}},
            {"fieldName": "codigo_dane", "name": "Código DANE", "dataTypeName": "text", "cachedContents": {"top": []}},
            {"fieldName": "indicador", "name": "Indicador", "dataTypeName": "text", "cachedContents": {"top": []}},
        ],
    }
    base.update(overrides)
    return base


def test_normalise_detects_map_and_temporal_fields() -> None:
    dataset = _normalise("test-1234", _build_metadata(), sample=[{"municipio": "Pereira"}], rows_total=42)
    assert isinstance(dataset, DiscoveredDataset)
    assert dataset.map_field == "municipio"
    assert dataset.suggested_temporal == "a_o"
    # Cantidad is a real measure, a_o is temporal (excluded), codigo_dane is id-like (excluded).
    assert "cantidad" in dataset.suggested_measures
    assert "a_o" not in dataset.suggested_measures
    assert "codigo_dane" not in dataset.suggested_measures


def test_normalise_falls_back_to_count_measure_when_no_numeric() -> None:
    meta = _build_metadata(columns=[
        {"fieldName": "municipio", "name": "Municipio", "dataTypeName": "text", "cachedContents": {"top": []}},
        {"fieldName": "indicador", "name": "Indicador", "dataTypeName": "text", "cachedContents": {"top": []}},
    ])
    dataset = _normalise("test-1234", meta, sample=[], rows_total=10)
    assert dataset.suggested_measures == ["__count__"]


def test_normalise_excludes_codigo_dane_from_map_field() -> None:
    meta = _build_metadata(columns=[
        {"fieldName": "codigo_dane_municipio", "name": "Código DANE Municipio", "dataTypeName": "text", "cachedContents": {"top": []}},
        {"fieldName": "municipio", "name": "Municipio", "dataTypeName": "text", "cachedContents": {"top": []}},
    ])
    dataset = _normalise("test-1234", meta, sample=[], rows_total=1)
    assert dataset.map_field == "municipio"


def test_save_and_load_cached_roundtrip(tmp_path: Path, monkeypatch) -> None:
    monkeypatch.setattr("app.catalog_discovery.CATALOG_DIR", tmp_path)
    dataset = DiscoveredDataset(
        dataset_id="abcd-1234",
        name="x",
        description="",
        category="",
        attribution="",
        license="",
        rows_total=10,
        updated_at=None,
        publication_date=None,
        tags=[],
        columns=[DiscoveredColumn(field="m", label="M", type="text")],
        suggested_dimensions=["m"],
        suggested_measures=["__count__"],
        suggested_temporal=None,
        map_field=None,
        has_api=True,
    )
    save_cached(dataset)
    cached = load_cached("abcd-1234")
    assert cached is not None
    assert cached["dataset_id"] == "abcd-1234"
    assert cached["suggested_measures"] == ["__count__"]


def test_load_cached_returns_none_for_missing(tmp_path: Path, monkeypatch) -> None:
    monkeypatch.setattr("app.catalog_discovery.CATALOG_DIR", tmp_path)
    assert load_cached("missing-id") is None
