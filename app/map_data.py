from __future__ import annotations

import json
import os
import re
import unicodedata
from functools import lru_cache
from pathlib import Path
from typing import Any


BASE_DIR = Path(__file__).resolve().parents[1]
DEFAULT_MAP_GEOJSON_FILE = BASE_DIR / "data" / "maps" / "risaralda_municipios.geojson"
MAP_FILE_ENV_VAR = "RISARALDA_MAP_FILE"


def normalize_join_key(value: str) -> str:
    normalized = unicodedata.normalize("NFKD", value or "")
    ascii_value = normalized.encode("ascii", "ignore").decode("ascii")
    return re.sub(r"\s+", " ", ascii_value).strip().lower()


def resolve_map_file() -> Path:
    env_map_file = os.getenv(MAP_FILE_ENV_VAR)
    candidates = [
        Path(env_map_file).expanduser() if env_map_file else None,
        DEFAULT_MAP_GEOJSON_FILE,
    ]

    for candidate in candidates:
        if candidate and candidate.exists():
            return candidate

    searched = [str(path) for path in candidates if path is not None]
    raise FileNotFoundError(
        "No se encontro el archivo del mapa de Risaralda. "
        f"Rutas revisadas: {', '.join(searched)}"
    )


def extract_geojson_from_js_file(text: str) -> dict[str, Any]:
    match = re.search(r"=\s*(\{.*\})\s*;?\s*$", text, re.DOTALL)
    if not match:
        raise ValueError("No fue posible extraer el GeoJSON del archivo JavaScript del mapa adjunto.")
    return json.loads(match.group(1))


def load_geojson_from_file(path: Path) -> dict[str, Any]:
    text = path.read_text(encoding="utf-8")
    lower_suffix = path.suffix.lower()
    if lower_suffix in {".geojson", ".json"}:
        return json.loads(text)
    if lower_suffix == ".js":
        return extract_geojson_from_js_file(text)
    raise ValueError(f"Formato de mapa no soportado: {path.suffix}")


@lru_cache
def load_risaralda_geojson() -> dict[str, Any]:
    map_file = resolve_map_file()
    geojson = load_geojson_from_file(map_file)
    if not isinstance(geojson, dict) or geojson.get("type") != "FeatureCollection":
        raise ValueError("El archivo del mapa no contiene un FeatureCollection valido.")

    for feature in geojson.get("features", []):
        properties = feature.setdefault("properties", {})
        municipality_name = str(
            properties.get("MpNombre")
            or properties.get("shapeName")
            or properties.get("name")
            or ""
        )
        properties["MpNombre"] = municipality_name
        properties["join_key"] = normalize_join_key(municipality_name)

    return geojson