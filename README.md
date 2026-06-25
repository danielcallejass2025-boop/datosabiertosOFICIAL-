# Backend Datos Abiertos

Backend minimo en Python para consumir multiples datasets de `datos.gov.co`.

## Que resuelve

- Lee filas publicas desde endpoints `/resource/...json` de datasets soportados.
- Consulta metadata de la vista para exponer `viewCount`, `downloadCount`, columnas y links de descarga.
- Expone el `query.json` de Socrata v3 con el cuerpo correcto, sabiendo que ese endpoint exige `SOCRATA_APP_TOKEN`.
- Descubre automáticamente decenas de bases adicionales mediante un script de catalogación que genera un cache de metadata en disco. El tablero entonces presenta tarjetas dinámicas para 69 datasets (14 con configuración curada y 55 autoconfiguradas).

## Arquitectura del catálogo

```
app/dataset_registry.py     · lista fija (14 curados + 55 autoconfigurados)
app/catalog_discovery.py    · cliente que descubre metadata Socrata y la cachea
scripts/refresh_catalog.py  · CLI para regenerar el cache
data/catalog/<id>.json      · cache por dataset (rows_total, columnas, hints)
```

El frontend al iniciar consulta `GET /api/catalog/datasets` (merge entre el
registro y el cache en disco) y arma las tarjetas. Para los datasets curados se
respeta la configuración hand-tuned en `app/static/app.js`; para los demás se
construye una configuración genérica a partir de `suggested_dimensions`,
`suggested_measures`, `suggested_temporal` y `map_field` inferidos por las
heurísticas de `catalog_discovery.py`.

### Refrescar el catálogo

```bash
source venv/bin/activate
python scripts/refresh_catalog.py            # solo entradas faltantes
python scripts/refresh_catalog.py --force    # reconstruir todo
python scripts/refresh_catalog.py --ids abcd-1234 efgh-5678
```

Sin `SOCRATA_APP_TOKEN` el rate-limit ronda las 50 req/h. El script aplica
espaciado (`--spacing 0.4` por defecto) y deja un JSON por dataset bajo
`data/catalog/`. Los errores no abortan la corrida; cada dataset se procesa de
forma independiente.

## Endpoints añadidos

- `GET /api/catalog/datasets` — listado del catálogo (registro + cache) con
  contadores de vistas y descargas por dataset.
- `GET /api/catalog/ranking.xlsx` — Excel con el ranking general (vistas +
  descargas), top descargas, top visualizaciones y detalle completo.
- `GET /api/dataset/auto-config/{dataset_id}` — payload completo del cache para
  un dataset (404 si no se ha descubierto).

## Visualizaciones del dashboard

Sobre la base existente (KPIs, barras, tendencia, mapa, tabla) se agregaron:

- **Gráfico de dona** con leyenda y porcentajes, mostrado junto al gráfico de
  barras principal para la lectura proporcional de las top categorías.
- **Mapa de calor** dimensión × periodo, calculado dinámicamente cuando hay un
  campo temporal y una dimensión secundaria.
- **KPI temporal** con valor del último periodo, delta porcentual contra el
  anterior y *sparkline* SVG de toda la serie.

## Estructura

```text
app/
  catalog_discovery.py
  dataset_registry.py
  exporters.py
  main.py
  map_data.py
  schemas.py
  settings.py
  socrata.py
data/
  catalog/<dataset_id>.json
scripts/
  refresh_catalog.py
tests/
  test_activity_history.py
  test_catalog_discovery.py
  test_catalog_endpoints.py
  test_dataset_registry.py
  test_exporters.py
  test_frontend_routes.py
  test_map_data.py
  test_socrata.py
main.py
requirements.txt
```

## Configuracion

1. Crear entorno virtual.
2. Instalar dependencias:

```bash
pip install -r requirements.txt
```

3. Crear `.env` a partir de `.env.example`.

Variables importantes:

- `SOCRATA_DATASET_ID=qpck-vajt`
- `SOCRATA_DOMAIN=https://www.datos.gov.co`
- `SOCRATA_APP_TOKEN=`

`SOCRATA_APP_TOKEN` es obligatorio si vas a usar `/api/dataset/query`.

`SOCRATA_DATASET_ID` define la base por defecto para las rutas legacy, pero tambien puedes pedir otra usando `dataset_id` en los endpoints.

## Ejecutar

```bash
python main.py
```

O con uvicorn:

```bash
uvicorn app.main:app --reload
```

Al abrir `http://127.0.0.1:8000/` veras un tablero con tarjetas de datasets.
Cada tarjeta navega a una interfaz propia en `/datasets/{dataset_id}`.
La respuesta JSON que antes estaba en `/` ahora queda disponible en `/api`.

## Endpoints

### `GET /health`

Verifica que la API este arriba.

### `GET /api/dataset/rows`

Trae filas desde el endpoint publico `/resource/...json`.

Parametros opcionales:

- `dataset_id`
- `limit`
- `offset`
- `where`
- `select`
- `order`

Ejemplo:

```text
GET /api/dataset/rows?dataset_id=gz5n-asgw&limit=50
```

### `GET /api/dataset/overview`

Devuelve:

- total de filas
- conteo de visualizaciones (`view_count`)
- conteo de descargas (`download_count`)
- columnas disponibles
- pistas para graficas (`visualization_hints`)
- links de descarga y consulta

Tambien acepta `dataset_id`, por ejemplo:

```text
GET /api/dataset/overview?dataset_id=gz5n-asgw
```

### `GET /api/maps/risaralda/municipalities`

Devuelve el GeoJSON municipal de Risaralda extraido del mapa adjunto.
Se usa para conectar el mapa interactivo con la tabla del dataset `gz5n-asgw`.

### `GET /api/dataset/export/full.xlsx`

Genera un Excel con:

- hoja `Resumen`
- hoja `Datos`
- hoja `Campos`

Ejemplo:

```text
GET /api/dataset/export/full.xlsx?dataset_id=gz5n-asgw
```

### `GET /api/dataset/export/activity.xlsx`

Genera un Excel con visualizaciones, descargas, filas totales, fechas y links del dataset.

Ejemplo:

```text
GET /api/dataset/export/activity.xlsx?dataset_id=qpck-vajt
```

### `POST /api/dataset/query`

Proxy limpio sobre `https://www.datos.gov.co/api/v3/views/{dataset_id}/query.json`.

Cuerpo:

```json
{
  "query": "SELECT *",
  "page_number": 1,
  "page_size": 100,
  "include_synthetic": false
}
```

Si no configuras `SOCRATA_APP_TOKEN`, este endpoint responde `401` para dejar explicito el requisito real de Socrata v3.

Tambien acepta `dataset_id`, por ejemplo:

```text
POST /api/dataset/query?dataset_id=gz5n-asgw
```

## Pruebas

```bash
pytest
```