from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)

DATASET_IDS = [
    "qpck-vajt",
    "gz5n-asgw",
    "3fnf-a9p3",
    "9bgj-nvwv",
    "wfum-ts22",
    "fviu-2kd9",
    "c7fs-h2kq",
    "he89-pbj8",
    "i26n-7gps",
    "y9hx-p2yg",
    "x45n-b9g2",
    "x62z-xik8",
    "pf4i-n93h",
    "mxkc-gbuy",
]


def test_frontend_root_returns_index() -> None:
    response = client.get("/")

    assert response.status_code == 200
    assert "text/html" in response.headers["content-type"]
    assert "Datos Abiertos Risaralda" in response.text



def test_dataset_frontend_views_return_index() -> None:
    for dataset_id in DATASET_IDS:
        for path in (
            f"/datasets/{dataset_id}",
            f"/datasets/{dataset_id}/dashboard",
            f"/datasets/{dataset_id}/downloads",
        ):
            response = client.get(path)

            assert response.status_code == 200
            assert "Datos Abiertos Risaralda" in response.text


def test_downloads_template_only_shows_export_buttons() -> None:
    response = client.get("/datasets/qpck-vajt/downloads")

    assert response.status_code == 200
    assert "Descargas disponibles" in response.text
    assert "download-actions" in response.text
    assert "export-links" not in response.text
