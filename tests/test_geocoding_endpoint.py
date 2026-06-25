from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_geocode_batch_rejects_invalid_items_payload() -> None:
    response = client.post("/api/maps/geocode/batch", json={"items": "no-list"})
    assert response.status_code == 400


def test_geocode_batch_returns_empty_when_no_valid_items(monkeypatch) -> None:
    def _never_called(items, *, user_agent):
        raise AssertionError("geocode service should not be called")

    monkeypatch.setattr("app.main.geocode_addresses", _never_called)

    response = client.post(
        "/api/maps/geocode/batch",
        json={"items": [{"id": "", "address": ""}, {"foo": "bar"}]},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["total"] == 0
    assert payload["items"] == []


def test_geocode_batch_uses_service_and_returns_results(monkeypatch) -> None:
    captured = {}

    def _fake_geocode(items, *, user_agent):
        captured["items"] = items
        captured["user_agent"] = user_agent
        return [
            {
                "id": items[0]["id"],
                "latitude": 4.8145,
                "longitude": -75.6946,
                "source": "cache",
                "display_name": "Pereira, Risaralda, Colombia",
            }
        ]

    monkeypatch.setattr("app.main.geocode_addresses", _fake_geocode)

    response = client.post(
        "/api/maps/geocode/batch",
        json={
            "items": [
                {
                    "id": "pereira|calle-1",
                    "address": "Calle 1 # 2-3",
                    "municipality": "Pereira",
                },
                {
                    "id": "invalid",
                    "address": "",
                    "municipality": "Pereira",
                },
            ]
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["total"] == 1
    assert payload["items"][0]["id"] == "pereira|calle-1"
    assert payload["items"][0]["latitude"] == 4.8145
    assert captured["items"] == [
        {
            "id": "pereira|calle-1",
            "address": "Calle 1 # 2-3",
            "municipality": "Pereira",
        }
    ]
    assert isinstance(captured["user_agent"], str)
    assert captured["user_agent"]
