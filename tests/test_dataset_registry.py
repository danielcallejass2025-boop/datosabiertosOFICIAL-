"""Tests for app.dataset_registry."""

from __future__ import annotations

from app.dataset_registry import (
    ALL_ENTRIES,
    CURATED_DATASETS,
    NEW_DATASETS,
    auto_dataset_ids,
    by_id,
    iter_categories,
)


def test_no_duplicate_dataset_ids() -> None:
    ids = [entry.dataset_id for entry in ALL_ENTRIES]
    assert len(ids) == len(set(ids))


def test_curated_marked_correctly() -> None:
    assert all(entry.curated for entry in CURATED_DATASETS)
    assert all(not entry.curated for entry in NEW_DATASETS)


def test_curated_and_new_are_disjoint() -> None:
    curated_ids = {e.dataset_id for e in CURATED_DATASETS}
    new_ids = {e.dataset_id for e in NEW_DATASETS}
    assert curated_ids.isdisjoint(new_ids)


def test_by_id_returns_full_catalog() -> None:
    index = by_id()
    assert len(index) == len(ALL_ENTRIES)
    for entry in ALL_ENTRIES:
        assert index[entry.dataset_id] is entry


def test_auto_dataset_ids_returns_only_new_entries() -> None:
    auto = set(auto_dataset_ids())
    assert auto == {e.dataset_id for e in NEW_DATASETS if e.has_api}
    curated_ids = {e.dataset_id for e in CURATED_DATASETS}
    assert auto.isdisjoint(curated_ids)


def test_categories_are_deduplicated() -> None:
    categories = list(iter_categories())
    assert len(categories) == len(set(categories))
    assert all(isinstance(c, str) and c for c in categories)
