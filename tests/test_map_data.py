from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_risaralda_map_endpoint_returns_feature_collection() -> None:
    response = client.get("/api/maps/risaralda/municipalities")

    assert response.status_code == 200
    payload = response.json()
    assert payload.get("type") == "FeatureCollection"

    features = payload.get("features", [])
    assert len(features) >= 14

    first_properties = (features[0] or {}).get("properties", {})
    assert first_properties.get("MpNombre")
    assert first_properties.get("join_key")


def test_risaralda_map_contains_core_municipalities() -> None:
    response = client.get("/api/maps/risaralda/municipalities")

    assert response.status_code == 200
    payload = response.json()
    names = {
        str((feature or {}).get("properties", {}).get("MpNombre", ""))
        for feature in payload.get("features", [])
    }

    assert "Pereira" in names
    assert "Dosquebradas" in names
    assert "Santa Rosa De Cabal" in names
    assert "La Virginia" in names
