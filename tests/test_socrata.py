import httpx
import pytest

from app.socrata import SocrataApiError, SocrataClient
from app.settings import Settings


def build_client(handler, app_token: str | None = "token", max_limit: int = 5000) -> SocrataClient:
    settings = Settings(
        socrata_domain="https://www.datos.gov.co",
        dataset_id="qpck-vajt",
        socrata_app_token=app_token,
        default_limit=100,
        max_limit=max_limit,
    )
    return SocrataClient(settings=settings, http_client=httpx.Client(transport=httpx.MockTransport(handler)))


def test_settings_for_dataset_rewrites_urls() -> None:
    settings = Settings(
        socrata_domain="https://www.datos.gov.co",
        dataset_id="qpck-vajt",
        socrata_app_token="token",
        default_limit=100,
        max_limit=5000,
    )

    scoped_settings = settings.for_dataset("gz5n-asgw")

    assert scoped_settings.dataset_id == "gz5n-asgw"
    assert scoped_settings.resource_rows_url.endswith("/resource/gz5n-asgw.json")
    assert scoped_settings.view_query_url.endswith("/api/v3/views/gz5n-asgw/query.json")
    assert settings.dataset_id == "qpck-vajt"


def test_fetch_public_rows_uses_resource_endpoint_and_query_params() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.method == "GET"
        assert request.url.path == "/resource/qpck-vajt.json"
        assert request.url.params["$limit"] == "2"
        assert request.url.params["$offset"] == "10"
        return httpx.Response(200, json=[{"id_del_proceso": "CO1.REQ.1"}])

    client = build_client(handler)

    rows = client.fetch_public_rows(limit=2, offset=10)

    assert rows == [{"id_del_proceso": "CO1.REQ.1"}]


def test_query_rows_requires_app_token() -> None:
    client = build_client(lambda request: httpx.Response(200, json=[]), app_token=None)

    with pytest.raises(SocrataApiError) as exc_info:
        client.query_rows(query="SELECT *", page_number=1, page_size=10)

    assert exc_info.value.status_code == 401


def test_query_rows_posts_documented_body() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.method == "POST"
        assert request.url.path == "/api/v3/views/qpck-vajt/query.json"
        body = request.content.decode("utf-8")
        assert '"query":"SELECT *"' in body
        assert '"pageNumber":1' in body
        assert '"pageSize":25' in body
        return httpx.Response(200, json=[{"entidad": "GOBERNACION DE RISARALDA**"}])

    client = build_client(handler)

    rows = client.query_rows(query="SELECT *", page_number=1, page_size=25)

    assert rows[0]["entidad"] == "GOBERNACION DE RISARALDA**"


def test_build_overview_combines_metadata_and_count() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/api/views/qpck-vajt":
            return httpx.Response(
                200,
                json={
                    "assetType": "dataset",
                    "name": "Dataset de prueba",
                    "description": "Resumen",
                    "category": "Gastos",
                    "attribution": "Entidad",
                    "attributionLink": "https://example.com/dataset",
                    "provenance": "official",
                    "createdAt": 1710000000,
                    "viewCount": 804,
                    "downloadCount": 5,
                    "rowsUpdatedAt": 1778764669,
                    "publicationDate": 1753981139,
                    "owner": {"displayName": "Equipo de datos"},
                    "tableAuthor": {"displayName": "Autor del dataset"},
                    "license": {"name": "CC BY-SA"},
                    "tags": ["gasto", "risaralda"],
                    "metadata": {
                        "custom_fields": {
                            "Información de la Entidad": {
                                "Nombre de la Entidad": "Gobernación de Risaralda, Risaralda",
                                "Municipio": "Pereira",
                                "Departamento": "Risaralda",
                                "Sector": "Planeación",
                                "Orden": "Territorial",
                            },
                            "Información de Datos": {
                                "Cobertura Geográfica": "Departamental",
                                "Idioma": "Español",
                            },
                        }
                    },
                    "columns": [
                        {
                            "name": "Entidad",
                            "fieldName": "entidad",
                            "dataTypeName": "text",
                            "position": 1,
                            "description": "Nombre",
                        },
                        {
                            "name": "Visualizaciones del Procedimiento",
                            "fieldName": "visualizaciones_del",
                            "dataTypeName": "number",
                            "position": 2,
                            "description": "Conteo",
                        },
                        {
                            "name": "Fecha de Publicacion del Proceso",
                            "fieldName": "fecha_de_publicacion_del",
                            "dataTypeName": "calendar_date",
                            "position": 3,
                            "description": "Fecha",
                        },
                    ],
                },
            )

        if request.url.path == "/resource/qpck-vajt.json":
            assert request.url.params["$select"] == "count(*) as total"
            return httpx.Response(200, json=[{"total": "21876"}])

        raise AssertionError(f"Unexpected request: {request.url}")

    client = build_client(handler)

    overview = client.build_overview()

    assert overview.total_rows == 21876
    assert overview.view_count == 804
    assert overview.download_count == 5
    assert overview.asset_type == "dataset"
    assert overview.owner_name == "Equipo de datos"
    assert overview.table_author_name == "Autor del dataset"
    assert overview.license_name == "CC BY-SA"
    assert overview.geographic_coverage == "Departamental"
    assert overview.entity_department == "Risaralda"
    assert overview.tags == ["gasto", "risaralda"]
    assert overview.visualization_hints.default_measure == "visualizaciones_del"
    assert overview.exports.csv.endswith("/api/v3/views/qpck-vajt/export.csv?accessType=DOWNLOAD")


def test_build_overview_falls_back_when_count_fails() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/api/views/qpck-vajt":
            return httpx.Response(
                200,
                json={
                    "name": "Dataset sin conteo",
                    "viewCount": 15,
                    "downloadCount": 2,
                    "columns": [
                        {
                            "name": "Municipio",
                            "fieldName": "municipio",
                            "dataTypeName": "text",
                            "position": 1,
                        }
                    ],
                },
            )

        if request.url.path == "/resource/qpck-vajt.json":
            raise httpx.ReadTimeout("upstream timeout", request=request)

        raise AssertionError(f"Unexpected request: {request.url}")

    client = build_client(handler)
    overview = client.build_overview()

    assert overview.name == "Dataset sin conteo"
    assert overview.total_rows == 0
    assert overview.view_count == 15
    assert overview.download_count == 2


def test_fetch_all_public_rows_paginates_until_completion() -> None:
    calls = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(dict(request.url.params))
        if request.url.params.get("$select") == "count(*) as total":
            return httpx.Response(200, json=[{"total": "3"}])
        offset = int(request.url.params["$offset"])
        if offset == 0:
            return httpx.Response(200, json=[{"id": 1}, {"id": 2}])
        if offset == 2:
            return httpx.Response(200, json=[{"id": 3}])
        return httpx.Response(200, json=[])

    client = build_client(handler, max_limit=2)

    rows = client.fetch_all_public_rows()

    assert rows == [{"id": 1}, {"id": 2}, {"id": 3}]
    assert calls[0]["$select"] == "count(*) as total"
    assert calls[1]["$offset"] == "0"
    assert calls[2]["$offset"] == "2"
