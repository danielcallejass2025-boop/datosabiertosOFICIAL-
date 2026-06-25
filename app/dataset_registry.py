"""Static registry of dataset ids known to the application.

The registry merges the 14 hand-curated datasets (rich frontend config) with
the additional auto-discovered datasets. Each entry carries the minimum info
needed to render a catalog card. Detailed metadata lives in the on-disk cache
(``data/catalog/<id>.json``) populated by :mod:`app.catalog_discovery`.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable


@dataclass(frozen=True, slots=True)
class RegistryEntry:
    dataset_id: str
    title: str
    category: str
    has_api: bool = True
    # ``curated`` marks datasets that have a hand-tuned frontend configuration
    # and should NOT be replaced by the generic auto dashboard.
    curated: bool = False


# Datasets with hand-tuned config in app/static/app.js (the original 14).
CURATED_DATASETS: tuple[RegistryEntry, ...] = (
    RegistryEntry("qpck-vajt", "PROCESOS DE CONTRATACIÓN SECOP II – Gobernación de Risaralda", "Gastos Gubernamentales", curated=True),
    RegistryEntry("gz5n-asgw", "Incidencia de tuberculosis, dengue y VIH en Risaralda", "Salud y Protección Social", curated=True),
    RegistryEntry("3fnf-a9p3", "Camas hospitalarias por servicio en Risaralda", "Salud y Protección Social", curated=True),
    RegistryEntry("9bgj-nvwv", "Subsidios de vivienda asignados - Risaralda (MVCT)", "Vivienda Ciudad y Territorio", curated=True),
    RegistryEntry("fviu-2kd9", "Inversión y proyectos en Risaralda", "Hacienda y Crédito Público", curated=True),
    RegistryEntry("c7fs-h2kq", "Salud · cobertura por sexo", "Salud y Protección Social", curated=True),
    RegistryEntry("i26n-7gps", "Áreas protegidas de Risaralda", "Ambiente y Desarrollo Sostenible", curated=True),
    RegistryEntry("y9hx-p2yg", "Número de repitentes en niveles educativos oficiales", "Educación", curated=True),
    RegistryEntry("x45n-b9g2", "Cultura · indicadores", "Cultura", curated=True),
    RegistryEntry("x62z-xik8", "Seguridad ciudadana", "Justicia y del Derecho", curated=True),
    RegistryEntry("mxkc-gbuy", "Movilidad", "Transporte", curated=True),
    RegistryEntry("wfum-ts22", "Indicadores departamentales", "Función Pública", curated=True),
    RegistryEntry("he89-pbj8", "Función Pública (sin geo)", "Función Pública", curated=True),
    RegistryEntry("pf4i-n93h", "Activos de información hardware y software", "Tecnologías de la Información", curated=True),
)


# Datasets to discover via Socrata metadata. Each tuple provides the id and a
# human title (used until the discovery cache fills in the real name).
NEW_DATASETS: tuple[RegistryEntry, ...] = (
    RegistryEntry("y5wk-jbvg", "Inventario de equipos reportados en OCS", "Tecnologías de la Información"),
    RegistryEntry("j6fj-tkuc", "Tasa de cobertura educativa en Risaralda", "Educación"),
    RegistryEntry("6rs6-gmbq", "Relación de Estudios y Diseños en Risaralda", "Planeación"),
    RegistryEntry("6zkz-uunt", "Inventario Patrimonio Arquitectónico de Risaralda", "Cultura"),
    RegistryEntry("prng-td85", "Proyectos apoyados por fuentes de financiación cultural", "Cultura"),
    RegistryEntry("uus8-kgb7", "Instituciones de Educación Superior en Risaralda", "Educación"),
    RegistryEntry("wejs-2m6b", "Ligas y Clubes Deportivos con Reconocimiento", "Cultura"),
    RegistryEntry("ccxh-f4jd", "Gimnasios de Risaralda", "Cultura"),
    RegistryEntry("v2um-wpjb", "Datos de Cultura en Risaralda", "Cultura"),
    RegistryEntry("n7vx-uym2", "Impuesto al consumo de la Gobernación", "Hacienda y Crédito Público"),
    RegistryEntry("bxvk-amah", "Incidencia de tuberculosis sensible", "Salud y Protección Social"),
    RegistryEntry("v93g-rtz7", "Negocios verdes - Risaralda", "Ambiente y Desarrollo Sostenible"),
    RegistryEntry("gbd2-i3jf", "Áreas protegidas en Risaralda (extendido)", "Ambiente y Desarrollo Sostenible"),
    RegistryEntry("52st-rqi9", "Zonas WiFi Gratuitas de Risaralda", "Tecnologías de la Información"),
    RegistryEntry("5d8v-g8xp", "Uso y conectividad de zonas WiFi gratuitas en Risaralda", "Tecnologías de la Información"),
    RegistryEntry("ckxh-fqui", "Asociaciones y Fundaciones de Risaralda", "Función Pública"),
    RegistryEntry("5fqe-e28b", "Juntas de Acción Comunal en Risaralda", "Función Pública"),
    RegistryEntry("fyxf-jkaa", "Registro Único de Prestadores de Servicios Públicos (RUPS)", "Comercio Industria y Turismo"),
    RegistryEntry("jpr9-4ew8", "Casas de la Cultura y Bibliotecas", "Cultura"),
    RegistryEntry("xeb3-fi75", "Matrícula total en Risaralda", "Educación"),
    RegistryEntry("ycqg-3vz5", "Desaparecidos en Risaralda", "Justicia y del Derecho"),
    RegistryEntry("qnhy-zizv", "Establecimientos Educativos Oficiales", "Educación"),
    RegistryEntry("i3rw-rt5h", "Indicadores de dinámica pecuaria en Risaralda", "Agricultura y Desarrollo Rural"),
    RegistryEntry("iew5-5bqc", "Cifras de víctimas por hechos departamental - Risaralda", "Justicia y del Derecho"),
    RegistryEntry("bvpy-6cm7", "Entidades de salud en el Departamento de Risaralda", "Salud y Protección Social"),
    RegistryEntry("8cw5-iyp3", "Puestos de vacunación de Risaralda", "Salud y Protección Social"),
    RegistryEntry("x9pp-pcn5", "Parque Automotor Registrado en Risaralda", "Transporte"),
    RegistryEntry("5k89-zfk7", "Resoluciones de licencias en SST persona natural", "Trabajo"),
    RegistryEntry("sk73-tg55", "Empresas de Transporte de Carga Terrestre", "Transporte"),
    RegistryEntry("qswj-xte5", "Nacimientos y Defunciones por Municipio", "Salud y Protección Social"),
    RegistryEntry("g5m5-8j4h", "Informe de contratos Gobernación de Risaralda", "Gastos Gubernamentales"),
    RegistryEntry("fbyd-epjh", "Matrícula con discapacidad - Risaralda", "Educación"),
    RegistryEntry("m8rc-9fba", "Empresas aplicadoras de plaguicidas", "Agricultura y Desarrollo Rural"),
    RegistryEntry("xyjj-pwxf", "Paz y Convivencia en Risaralda", "Justicia y del Derecho"),
    RegistryEntry("3yrk-kimr", "Población afiliados régimen contributivo", "Salud y Protección Social"),
    RegistryEntry("36ee-rzu2", "Reporte de violencia intrafamiliar - Risaralda", "Justicia y del Derecho"),
    RegistryEntry("2vbe-6gas", "Consejos Comunitarios de Mujeres", "Función Pública"),
    RegistryEntry("marr-qna6", "Empresas más grandes de Risaralda", "Comercio Industria y Turismo"),
    RegistryEntry("5nx5-8miv", "Vacunación en niños y niñas", "Salud y Protección Social"),
    RegistryEntry("76br-u63s", "Incautación de estupefacientes en Risaralda", "Justicia y del Derecho"),
    RegistryEntry("86jg-vax7", "Empresas de Transporte terrestre de pasajeros", "Transporte"),
    RegistryEntry("89pp-yfje", "Instituciones educativas no oficiales", "Educación"),
    RegistryEntry("td35-xdpj", "Delitos sexuales en Risaralda", "Justicia y del Derecho"),
    RegistryEntry("dhx7-888h", "Vehículos involucrados en accidentes de tránsito", "Transporte"),
    RegistryEntry("hg72-9nya", "Nombre de barrios y veredas en Risaralda", "Planeación"),
    RegistryEntry("dysp-pmjp", "Mortalidad por IRA, EDA y DNT en menores de 5 años", "Salud y Protección Social"),
    RegistryEntry("bj5g-6zxc", "Casos positivos de Viruela Símica", "Salud y Protección Social"),
    RegistryEntry("hk5x-635y", "Pruebas ICFES", "Educación"),
    RegistryEntry("iiq5-6yqs", "Trámites radicados por actores RUNT 2.0", "Transporte"),
    RegistryEntry("fmub-4rek", "Red Risaralda Emprende", "Comercio Industria y Turismo"),
    RegistryEntry("s3ut-tjc6", "Distribuidores y bodegas registrados", "Comercio Industria y Turismo"),
    RegistryEntry("q2mg-dde7", "Miembros de la Comisión Regional de Competitividad", "Comercio Industria y Turismo"),
    RegistryEntry("4aj7-rd6t", "Estadísticas en educación preescolar, básica y media", "Educación"),
    RegistryEntry("cg9r-6ymr", "Aprobación en niveles educativos oficiales", "Educación"),
    RegistryEntry("jcb4-yzkm", "Asociaciones de productores agropecuarios", "Agricultura y Desarrollo Rural"),
    RegistryEntry("uwan-3cif", "Intoxicaciones por sustancias químicas", "Salud y Protección Social"),
    RegistryEntry("vz7p-vi5w", "Hoteles en Risaralda", "Comercio Industria y Turismo"),
    RegistryEntry("3a76-kj5v", "Evaluaciones Agropecuarias Municipales EVA", "Agricultura y Desarrollo Rural"),
    RegistryEntry("wfgz-qvju", "Intento de suicidio en Risaralda", "Salud y Protección Social"),
    RegistryEntry("mm6d-2mwp", "Cáncer infantil por tipo de tumor y grupo etario", "Salud y Protección Social"),
    RegistryEntry("f6ve-8jtx", "Directorio Turismo de Risaralda", "Comercio Industria y Turismo"),
    RegistryEntry("9k2r-nycx", "Emprendimientos Risaraldenses", "Comercio Industria y Turismo"),
)


ALL_ENTRIES: tuple[RegistryEntry, ...] = CURATED_DATASETS + NEW_DATASETS


def by_id() -> dict[str, RegistryEntry]:
    return {entry.dataset_id: entry for entry in ALL_ENTRIES}


def auto_dataset_ids() -> list[str]:
    """Ids that should be auto-discovered (the ``new`` datasets only)."""
    return [entry.dataset_id for entry in NEW_DATASETS if entry.has_api]


def iter_categories() -> Iterable[str]:
    seen: set[str] = set()
    for entry in ALL_ENTRIES:
        if entry.category and entry.category not in seen:
            seen.add(entry.category)
            yield entry.category
