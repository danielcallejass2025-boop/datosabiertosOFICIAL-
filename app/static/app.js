const DEFAULT_SAMPLE_OPTIONS = [50, 100, 200, 500];
const FULL_DATASET_LIMIT = 5000;
const PAGE_CONTEXT = getPageContext();
const PAGE_DATASET_ID = PAGE_CONTEXT.datasetId;
const PAGE_VIEW = PAGE_CONTEXT.view;
const PAGE_VIEW_LABELS = {
  info: "Información",
  dashboard: "Dashboard",
  downloads: "Descargas",
};

const RISARALDA_MUNICIPALITY_CODE_MAP = Object.freeze({
  "66001": "pereira",
  "66045": "apia",
  "66075": "balboa",
  "66088": "belen de umbria",
  "66170": "dosquebradas",
  "66318": "guatica",
  "66383": "la celia",
  "66400": "la virginia",
  "66440": "marsella",
  "66456": "mistrato",
  "66572": "pueblo rico",
  "66594": "quinchia",
  "66682": "santa rosa de cabal",
  "66687": "santuario",
});

const CATEGORY_DEPENDENCY_FALLBACK = Object.freeze({
  "Salud y Protección Social": "Secretaría de Salud Departamental",
  "Educación": "Secretaría de Educación Departamental",
  "Vivienda, Ciudad y Territorio": "Secretaría de Infraestructura",
  "Desarrollo Agropecuario": "Secretaría de Desarrollo Agropecuario",
  "Ambiente y Desarrollo Sostenible": "CARDER / Gestión Ambiental",
  "Agua Potable y Saneamiento Básico": "Empresa de Aguas y Aseo de Risaralda",
  "Gobierno Digital": "Secretaría TIC",
  "Comercio, Industria y Turismo": "Secretaría de Desarrollo Económico y Competitividad",
  "Gastos Gubernamentales": "Secretaría Jurídica y Administrativa",
});

const DEPENDENCY_UNKNOWN_LABEL = "Dependencia sin definir";

const catalogDatasets = [
  {
    datasetId: "qpck-vajt",
    name: "PROCESOS DE CONTRATACIÓN SECOP II – Gobernación de Risaralda",
    description:
      "Vista filtrada del conjunto de datos de procesos de contratación pública reportados en el SECOP II, correspondiente a la Gobernación de Risaralda.",
    category: "Gastos Gubernamentales",
    supportsMap: true,
    useFullDataset: false,
    defaultDimension: "estado_del_procedimiento",
    defaultMeasure: "visualizaciones_del",
    defaultTemporal: "fecha_de_publicacion_del",
    dashboardDimensions: [
      "estado_del_procedimiento",
      "entidad",
      "ciudad_entidad",
      "tipo_de_contrato",
      "descripcion_del_proceso",
    ],
    dashboardMeasures: ["visualizaciones_del", "cuantia_proceso", "precio_base", "duracion"],
    dashboardTemporal: ["fecha_de_publicacion_del", "fecha_de_ultima_publicaci"],
    secondaryDimension: "entidad",
    trendField: "fecha_de_publicacion_del",
    chartTitle: "Estados y categorías destacadas",
    rowsTitle: "Registros recientes del proceso",
    rowsNote: "Tabla conectada directamente con la base de contratación pública seleccionada.",
    mapTitle: "Croquis de contratación por municipio",
    mapJoinFields: ["ciudad_de_la_unidad_de", "ciudad_entidad"],
    mapFilters: [],
    tablePriority: [
      "estado_del_procedimiento",
      "visualizaciones_del",
      "fecha_de_publicacion_del",
      "id_del_proceso",
      "referencia_del_proceso",
      "nombre_del_procedimiento",
      "entidad",
      "urlproceso",
    ],
  },
  {
    datasetId: "gz5n-asgw",
    name: "Datos de incidencia de enfermedades (tuberculosis, dengue, VIH) en Risaralda",
    description:
      "Registra la incidencia de enfermedades como tuberculosis, VIH y dengue en el departamento de Risaralda y sus municipios.",
    category: "Salud y Protección Social",
    supportsMap: true,
    useFullDataset: true,
    defaultDimension: "entidad",
    defaultMeasure: "cantidad",
    defaultTemporal: "a_o",
    dashboardDimensions: ["entidad", "indicador", "fuente", "unidad_de_medida"],
    dashboardMeasures: ["cantidad"],
    dashboardTemporal: ["a_o"],
    secondaryDimension: "indicador",
    trendField: "a_o",
    defaultIndicator: "Incidencia del VIH",
    chartTitle: "Incidencia por municipio",
    rowsTitle: "Registros epidemiológicos del dataset",
    rowsNote: "Tabla conectada directamente con la base de salud cargada y con el mapa municipal de Risaralda.",
    mapTitle: "Croquis epidemiológico de Risaralda",
    mapJoinFields: ["entidad"],
    mapValueField: "cantidad",
    mapFilters: [
      { field: "indicador", label: "Indicador", defaultValue: "Incidencia del VIH" },
      { field: "a_o", label: "Año", sort: "desc-numeric" },
    ],
    tablePriority: ["entidad", "cantidad", "indicador", "a_o", "fuente", "unidad_de_medida"],
  },
  {
    datasetId: "3fnf-a9p3",
    name: "Capacidad Hospitalaria de Risaralda",
    description:
      "Capacidad instalada en los prestadores de salud del departamento de Risaralda, con detalle por sede, municipio y tipo de capacidad.",
    category: "Salud y Protección Social",
    supportsMap: true,
    useFullDataset: true,
    defaultDimension: "tipocapacidad",
    defaultMeasure: "cantidadcapacidad",
    defaultTemporal: null,
    dashboardDimensions: ["tipocapacidad", "mpio", "nombresede", "nivelatencion"],
    dashboardMeasures: ["cantidadcapacidad"],
    secondaryDimension: "mpio",
    defaultIndicator: "CAMAS",
    chartTitle: "Capacidad instalada por tipo",
    rowsTitle: "Capacidad hospitalaria registrada",
    rowsNote: "Tabla conectada con la capacidad instalada por sede, municipio y prestador en Risaralda.",
    mapTitle: "Croquis de capacidad hospitalaria",
    mapJoinFields: ["mpio"],
    mapValueField: "cantidadcapacidad",
    mapFilters: [{ field: "tipocapacidad", label: "Tipo de capacidad", defaultValue: "CAMAS" }],
    tablePriority: [
      "mpio",
      "nombresede",
      "sede",
      "tipocapacidad",
      "cantidadcapacidad",
      "modalidadtransporte",
      "nivelatencion",
    ],
  },
  {
    datasetId: "9bgj-nvwv",
    name: "Subsidios de vivienda asignados - Risaralda (MVCT)",
    description:
      "Registra hogares beneficiados y valores asignados en subsidios de vivienda del Gobierno Nacional para los municipios de Risaralda.",
    category: "Vivienda, Ciudad y Territorio",
    supportsMap: true,
    useFullDataset: true,
    defaultDimension: "programa",
    defaultMeasure: "hogares",
    defaultTemporal: "a_o_de_asignaci_n",
    dashboardDimensions: ["programa", "municipio", "estado_de_postulaci_n", "departamento"],
    dashboardMeasures: ["hogares", "valor_asignado"],
    dashboardTemporal: ["a_o_de_asignaci_n"],
    secondaryDimension: "municipio",
    trendField: "a_o_de_asignaci_n",
    defaultIndicator: "MI CASA YA",
    chartTitle: "Hogares beneficiados por programa",
    rowsTitle: "Subsidios de vivienda registrados",
    rowsNote: "Tabla conectada con hogares beneficiados, municipios, programas y valores asignados para Risaralda.",
    mapTitle: "Croquis de subsidios de vivienda",
    mapJoinFields: ["municipio"],
    mapValueField: "hogares",
    mapFilters: [
      { field: "programa", label: "Programa", defaultValue: "MI CASA YA" },
      { field: "a_o_de_asignaci_n", label: "Año", sort: "desc-numeric" },
    ],
    tablePriority: [
      "municipio",
      "hogares",
      "valor_asignado",
      "programa",
      "a_o_de_asignaci_n",
      "estado_de_postulaci_n",
      "c_digo_divipola_municipio",
    ],
  },
  {
    datasetId: "wfum-ts22",
    name: "Exportaciones agrícolas tradicionales y no tradicionales - Risaralda",
    description:
      "Reporte de exportaciones agrícolas del departamento con fecha de corte, producto, clasificación arancelaria y valor exportado en dólares.",
    category: "Desarrollo Agropecuario",
    supportsMap: false,
    useFullDataset: true,
    defaultDimension: "tradici_n_producto",
    defaultMeasure: "exportaciones_en_valor_usd",
    defaultTemporal: "fecha",
    dashboardDimensions: ["tradici_n_producto", "producto", "mes", "descripcion_partida4_dig"],
    dashboardMeasures: ["exportaciones_en_valor_usd"],
    dashboardTemporal: ["fecha", "fecha_corte", "a_o"],
    secondaryDimension: "producto",
    trendField: "fecha",
    chartTitle: "Valor exportado por tipo de producto",
    rowsTitle: "Movimientos de exportación agrícola",
    rowsNote: "Tabla conectada con fecha, producto, partida y valor exportado para Risaralda.",
    tablePriority: [
      "fecha",
      "a_o",
      "mes",
      "producto",
      "tradici_n_producto",
      "descripcion_partida4_dig",
      "exportaciones_en_valor_usd",
    ],
  },
  {
    datasetId: "fviu-2kd9",
    name: "Índice parasitario anual de malaria - Risaralda",
    description:
      "Consolida el índice parasitario anual, los casos reportados y la población en riesgo por entidad territorial del departamento.",
    category: "Salud y Protección Social",
    supportsMap: true,
    useFullDataset: true,
    defaultDimension: "entidad",
    defaultMeasure: "indicador_ipa",
    defaultTemporal: "ano",
    dashboardDimensions: ["entidad", "fuente"],
    dashboardMeasures: ["indicador_ipa", "casos_por_municipio", "poblacion_en_riesgo"],
    dashboardTemporal: ["ano"],
    secondaryDimension: "fuente",
    trendField: "ano",
    chartTitle: "Índice parasitario por entidad",
    rowsTitle: "Registros del índice parasitario anual",
    rowsNote: "Tabla conectada con la población en riesgo, los casos y el indicador IPA por entidad territorial.",
    mapTitle: "Croquis del índice parasitario anual",
    mapJoinFields: ["entidad"],
    mapValueField: "indicador_ipa",
    mapFilters: [{ field: "ano", label: "Año", sort: "desc-numeric" }],
    tablePriority: ["ano", "entidad", "indicador_ipa", "casos_por_municipio", "poblacion_en_riesgo", "fuente"],
  },
  {
    datasetId: "c7fs-h2kq",
    name: "Casos positivos de COVID-19 - Risaralda",
    description:
      "Casos confirmados reportados para Risaralda con fecha de reporte, municipio, sexo, edad, ubicación y tipo de contagio.",
    category: "Salud y Protección Social",
    supportsMap: true,
    useFullDataset: false,
    defaultSampleSize: 500,
    defaultDimension: "ciudad_municipio_nom",
    defaultMeasure: "__count__",
    defaultTemporal: "fecha_reporte_web",
    dashboardDimensions: ["ciudad_municipio_nom", "sexo", "fuente_tipo_contagio", "ubicacion"],
    dashboardMeasures: [],
    dashboardTemporal: ["fecha_reporte_web", "fecha_de_notificaci_n"],
    secondaryDimension: "sexo",
    trendField: "fecha_reporte_web",
    chartTitle: "Casos recientes por municipio",
    rowsTitle: "Casos positivos reportados",
    rowsNote: "Tabla conectada con la muestra reciente ordenada por fecha de reporte del caso.",
    mapTitle: "Croquis de casos positivos por municipio",
    mapJoinFields: ["ciudad_municipio_nom"],
    mapFilters: [{ field: "sexo", label: "Sexo" }],
    tablePriority: [
      "fecha_reporte_web",
      "ciudad_municipio_nom",
      "sexo",
      "edad",
      "ubicacion",
      "fuente_tipo_contagio",
      "departamento_nom",
    ],
  },
  {
    datasetId: "he89-pbj8",
    name: "Productos de licores y derivados del alcohol - Risaralda",
    description:
      "Registro de productos, origen, productores y distribuidores relacionados con licores y bebidas alcohólicas en el departamento.",
    category: "Salud y Protección Social",
    supportsMap: false,
    useFullDataset: false,
    defaultSampleSize: 500,
    defaultDimension: "origen",
    defaultMeasure: "__count__",
    dashboardDimensions: ["origen", "producto", "nombre_empresa_distribuidora", "productor"],
    dashboardMeasures: [],
    dashboardTemporal: ["vigencia_de_registro_sanitario"],
    secondaryDimension: "producto",
    trendField: "vigencia_de_registro_sanitario",
    chartTitle: "Productos registrados por origen",
    rowsTitle: "Registros de licores y derivados",
    rowsNote: "Tabla conectada con producto, grado de alcohol, registro sanitario y responsables comerciales.",
    tablePriority: [
      "origen",
      "producto",
      "grado_de_alcohol",
      "registro_sanitario",
      "vigencia_de_registro_sanitario",
      "productor",
      "nombre_empresa_distribuidora",
    ],
  },
  {
    datasetId: "i26n-7gps",
    name: "Áreas protegidas y ecosistemas estratégicos - Risaralda",
    description:
      "Indicadores territoriales de extensión de áreas protegidas y ecosistemas estratégicos por entidad territorial del departamento.",
    category: "Ambiente y Desarrollo Sostenible",
    supportsMap: true,
    useFullDataset: true,
    defaultDimension: "entidad",
    defaultMeasure: "extension",
    dashboardDimensions: ["entidad", "indicador", "fuente", "unidad_de_medida"],
    dashboardMeasures: ["extension"],
    secondaryDimension: "indicador",
    chartTitle: "Extensión ambiental por entidad",
    rowsTitle: "Indicadores ambientales por entidad",
    rowsNote: "Tabla conectada con entidad territorial, indicador, extensión y unidad de medida.",
    mapTitle: "Croquis ambiental por entidad territorial",
    mapJoinFields: ["entidad"],
    mapValueField: "extension",
    mapFilters: [{ field: "indicador", label: "Indicador" }],
    tablePriority: ["entidad", "indicador", "extension", "unidad_de_medida", "fuente", "c_digo_entidad"],
  },
  {
    datasetId: "y9hx-p2yg",
    name: "Repitencia escolar por municipio - Risaralda",
    description:
      "Consolidado de estudiantes repitentes por municipio, tema, nivel educativo y año en el departamento de Risaralda.",
    category: "Educación",
    supportsMap: true,
    useFullDataset: true,
    defaultDimension: "nivel",
    defaultMeasure: "cantidad",
    defaultTemporal: "a_o",
    dashboardDimensions: ["nivel", "municipio", "tema"],
    dashboardMeasures: ["cantidad"],
    dashboardTemporal: ["a_o"],
    secondaryDimension: "municipio",
    trendField: "a_o",
    chartTitle: "Repitencia por nivel educativo",
    rowsTitle: "Repitentes por municipio y año",
    rowsNote: "Tabla conectada con municipio, nivel educativo y cantidad de estudiantes repitentes.",
    mapTitle: "Croquis de repitencia escolar",
    mapJoinFields: ["municipio"],
    mapValueField: "cantidad",
    mapFilters: [
      { field: "a_o", label: "Año", sort: "desc-numeric" },
      { field: "nivel", label: "Nivel educativo" },
    ],
    tablePriority: ["municipio", "nivel", "a_o", "cantidad", "tema"],
  },
  {
    datasetId: "x45n-b9g2",
    name: "Índice de Riesgo de la Calidad del Agua (IRCA) - Risaralda",
    description:
      "Resultados del IRCA por municipio y año, con desagregación urbana y rural para el departamento de Risaralda.",
    category: "Agua Potable y Saneamiento Básico",
    supportsMap: true,
    useFullDataset: true,
    defaultDimension: "nivel_de_riesgo",
    defaultMeasure: "irca",
    defaultTemporal: "a_o",
    dashboardDimensions: ["nivel_de_riesgo", "municipio", "departamento"],
    dashboardMeasures: ["irca", "ircaurbano", "ircarural"],
    dashboardTemporal: ["a_o"],
    secondaryDimension: "municipio",
    trendField: "a_o",
    chartTitle: "IRCA por nivel de riesgo",
    rowsTitle: "Registros del índice de calidad del agua",
    rowsNote: "Tabla conectada con IRCA general, urbano y rural por municipio.",
    mapTitle: "Croquis del riesgo de calidad del agua",
    mapJoinFields: ["municipio"],
    mapValueField: "irca",
    mapFilters: [{ field: "a_o", label: "Año", sort: "desc-numeric" }],
    tablePriority: ["municipio", "a_o", "irca", "nivel_de_riesgo", "ircaurbano", "ircarural", "departamento"],
  },
  {
    datasetId: "x62z-xik8",
    name: "Establecimientos farmacéuticos minoristas - Risaralda",
    description:
      "Directorio de establecimientos farmacéuticos con municipio, barrio, representante legal y servicios adicionales habilitados.",
    category: "Salud y Protección Social",
    supportsMap: true,
    useFullDataset: true,
    defaultDimension: "subjeto",
    defaultMeasure: "__count__",
    dashboardDimensions: ["subjeto", "municipio", "barrio", "nombre_del_establecimiento"],
    dashboardMeasures: [],
    secondaryDimension: "municipio",
    chartTitle: "Establecimientos por tipo",
    rowsTitle: "Establecimientos farmacéuticos registrados",
    rowsNote: "Tabla conectada con establecimientos, ubicación y servicios farmacéuticos complementarios.",
    mapTitle: "Croquis de establecimientos farmacéuticos",
    mapJoinFields: ["municipio"],
    mapFilters: [{ field: "subjeto", label: "Tipo de establecimiento" }],
    tablePriority: [
      "municipio",
      "nombre_del_establecimiento",
      "subjeto",
      "barrio",
      "direccion",
      "telefono",
      "servicios_adicionales_inyectologia",
    ],
  },
  {
    datasetId: "pf4i-n93h",
    name: "Inventario de activos de información - Risaralda",
    description:
      "Inventario institucional de activos de información con responsables, localización física, clasificación y estado de conservación.",
    category: "Gobierno Digital",
    supportsMap: false,
    useFullDataset: true,
    defaultDimension: "tipo_o_clasificaci_n_del",
    defaultMeasure: "__count__",
    dashboardDimensions: [
      "tipo_o_clasificaci_n_del",
      "macroproceso",
      "proceso",
      "subproceso",
      "estado_de_conservaci_n",
    ],
    dashboardMeasures: [],
    secondaryDimension: "proceso",
    chartTitle: "Activos de información por clasificación",
    rowsTitle: "Inventario de activos de información",
    rowsNote: "Tabla conectada con macroproceso, proceso, clasificación del activo y responsables del tratamiento.",
    tablePriority: [
      "macroproceso",
      "proceso",
      "subproceso",
      "nombre_del_activo",
      "tipo_o_clasificaci_n_del",
      "medio_de_conservaci_n_del",
      "estado_de_conservaci_n",
    ],
  },
  {
    datasetId: "mxkc-gbuy",
    name: "Actores y prestadores del desarrollo económico - Risaralda",
    description:
      "Registro de razones sociales inscritas en el RNT con municipio, categoría, subcategoría, estado y datos de contacto.",
    category: "Comercio, Industria y Turismo",
    supportsMap: true,
    useFullDataset: true,
    defaultDimension: "descripcion_categoria",
    defaultMeasure: "__count__",
    dashboardDimensions: ["descripcion_categoria", "municipio", "subcategoria", "estado_rnt", "tipo_rnt"],
    dashboardMeasures: [],
    secondaryDimension: "municipio",
    chartTitle: "Prestadores por categoría",
    rowsTitle: "Prestadores registrados",
    rowsNote: "Tabla conectada con municipio, categoría, subcategoría y estado del registro nacional de turismo.",
    mapTitle: "Croquis de actores del desarrollo económico",
    mapJoinFields: ["municipio"],
    mapFilters: [{ field: "descripcion_categoria", label: "Categoría" }],
    tablePriority: ["municipio", "razon_social", "descripcion_categoria", "subcategoria", "tipo_rnt", "estado_rnt", "correo_electronico"],
  },
  {
    datasetId: "5nx5-8miv",
    name: "Vacunación en niños y niñas - Risaralda",
    description:
      "Cobertura de vacunación infantil por municipio y año en el departamento de Risaralda.",
    category: "Salud y Protección Social",
    supportsMap: true,
    useFullDataset: true,
    defaultDimension: "entidad",
    defaultMeasure: "dato_num_rico",
    defaultTemporal: "a_o",
    dashboardDimensions: ["entidad", "indicador", "fuente", "unidad_de_medida"],
    dashboardMeasures: ["dato_num_rico"],
    dashboardTemporal: ["a_o"],
    secondaryDimension: "indicador",
    trendField: "a_o",
    chartTitle: "Cobertura de vacunación por municipio",
    rowsTitle: "Registros de vacunación infantil",
    rowsNote: "Tabla conectada con municipio, indicador, año y valor reportado de vacunación.",
    mapTitle: "Croquis de cobertura de vacunación",
    mapJoinFields: ["entidad"],
    mapValueField: "dato_num_rico",
    mapFilters: [
      {
        field: "indicador",
        label: "Indicador",
        defaultValue: "Cobertura vacunación pentavalente en menores de 1 año",
      },
      { field: "a_o", label: "Año", sort: "desc-numeric" },
    ],
    tablePriority: ["entidad", "indicador", "a_o", "dato_num_rico", "unidad_de_medida", "fuente"],
  },
  {
    datasetId: "8cw5-iyp3",
    name: "Puestos de vacunación de Risaralda",
    description:
      "Puntos de vacunación habilitados con horarios de atención, responsables y localización municipal en Risaralda.",
    category: "Salud y Protección Social",
    supportsMap: true,
    useFullDataset: true,
    defaultDimension: "municipio",
    defaultMeasure: "__count__",
    defaultTemporal: null,
    dashboardDimensions: ["municipio", "ips", "cargo_del_responsable"],
    dashboardMeasures: [],
    secondaryDimension: "ips",
    chartTitle: "Puntos de vacunación por municipio",
    rowsTitle: "Puestos de vacunación registrados",
    rowsNote: "Selecciona un municipio en el mapa para ver cada punto y todos sus datos de atención.",
    mapTitle: "Puestos de vacunación georreferenciados",
    mapJoinFields: ["municipio"],
    mapPointField: "georeferenciacion",
    mapPointLabelField: "ips",
    mapPointAddressFields: ["direcci_n", "ips"],
    mapPointTableFields: [
      "municipio",
      "ips",
      "direcci_n",
      "fiebre_amarilla_para_viajeros",
      "esquema_permanente_de_vacunacion",
      "nombre_responsable_del_consultorio_de_vacunacion",
      "cargo_del_responsable",
      "telefono_1",
      "telefono_2",
    ],
    tablePriority: [
      "municipio",
      "ips",
      "direcci_n",
      "fiebre_amarilla_para_viajeros",
      "esquema_permanente_de_vacunacion",
      "nombre_responsable_del_consultorio_de_vacunacion",
      "cargo_del_responsable",
      "telefono_1",
      "telefono_2",
      "georeferenciacion",
    ],
  },
  {
    datasetId: "qnhy-zizv",
    name: "Establecimientos Educativos Oficiales - Risaralda",
    description:
      "Listado de establecimientos educativos oficiales con ubicación y datos de contacto por municipio.",
    category: "Educación",
    supportsMap: true,
    useFullDataset: true,
    defaultDimension: "tipo",
    defaultMeasure: "__count__",
    defaultTemporal: null,
    dashboardDimensions: ["tipo", "mpio", "zona", "nombre", "direccion"],
    dashboardMeasures: [],
    secondaryDimension: "mpio",
    chartTitle: "Instituciones oficiales por tipo",
    rowsTitle: "Establecimientos oficiales registrados",
    rowsNote: "Tabla conectada con municipio, tipo, zona, contacto y georreferenciación del establecimiento.",
    mapTitle: "Instituciones educativas georreferenciadas",
    mapJoinFields: ["mpio"],
    mapPointField: "georeferenciacion",
    mapPointLabelField: "nombre",
    mapPointAddressFields: ["direccion", "nombre", "dane"],
    mapPointTableFields: ["mpio", "nombre", "tipo", "zona", "direccion", "rector", "email", "grados", "jornadas", "dane"],
    mapFilters: [{ field: "tipo", label: "Tipo de establecimiento" }],
    tablePriority: ["mpio", "nombre", "tipo", "zona", "direccion", "telefono", "email", "rector", "georeferenciacion"],
  },
  {
    datasetId: "89pp-yfje",
    name: "Instituciones educativas no oficiales - Risaralda",
    description:
      "Relación de instituciones educativas privadas en Risaralda con detalle por municipio y secretaría.",
    category: "Educación",
    supportsMap: true,
    useFullDataset: true,
    defaultDimension: "municipio",
    defaultMeasure: "__count__",
    defaultTemporal: "a_o",
    dashboardDimensions: ["municipio", "secretaria", "calendario", "sector", "nombre_establecimiento"],
    dashboardMeasures: [],
    dashboardTemporal: ["a_o"],
    secondaryDimension: "secretaria",
    trendField: "a_o",
    chartTitle: "Instituciones no oficiales por municipio",
    rowsTitle: "Instituciones privadas registradas",
    rowsNote: "Tabla conectada con municipio, secretaría, establecimiento, año y datos de contacto.",
    mapTitle: "Croquis de instituciones no oficiales por municipio",
    mapJoinFields: ["municipio"],
    mapFilters: [
      { field: "secretaria", label: "Secretaría" },
      { field: "a_o", label: "Año", sort: "desc-numeric" },
    ],
    tablePriority: ["municipio", "nombre_establecimiento", "nombre_sede", "secretaria", "a_o", "direccion", "telefono", "email", "sector"],
  },
];

const state = {
  catalogCount: catalogDatasets.length,
  catalogQuery: "",
  selectedCategory: null,
  catalogLiveItems: [],
  catalogLiveTotals: null,
  catalogLiveHistory: [],
  liveRefreshTimer: null,
  liveLastUpdatedAt: null,
  datasetLiveLastUpdatedAt: null,
  homeView: "inicio",
  overview: null,
  overviewCache: new Map(),
  overviewRequestCache: new Map(),
  rows: [],
  sampleSize: 200,
  dimension: null,
  measure: "__count__",
  temporal: null,
  selectedDatasetId: null,
  mapGeoJson: null,
  mapError: null,
  mapRows: [],
  mapPointRows: [],
  mapDepartmentRow: null,
  mapMeta: null,
  mapIndicator: null,
  mapYear: null,
  selectedMapEntity: null,
  selectedMapPointId: null,
  mapLastFocusedEntity: null,
  mapValueByJoin: new Map(),
  mapValueMax: 0,
  mapMunicipalityCenters: new Map(),
  mapMunicipalityBounds: new Map(),
  map: null,
  mapLayer: null,
  mapSource: null,
  mapPointLayer: null,
  mapPointSource: null,
  mapPopupOverlay: null,
  mapPopupElement: null,
  mapAddressGeocodeCache: new Map(),
};

const elements = {
  homeSections: Array.from(document.querySelectorAll(".home-section")),
  homeNavLinks: Array.from(document.querySelectorAll(".site-topbar-nav [data-home-view]")),
  catalogCount: document.getElementById("catalog-count"),
  catalogRankingDownload: document.getElementById("catalog-ranking-download"),
  activeDatasetNote: document.getElementById("active-dataset-note"),
  liveKpis: document.getElementById("live-kpis"),
  liveTopViews: document.getElementById("live-top-views"),
  liveTopDownloads: document.getElementById("live-top-downloads"),
  liveTopCategoryViews: document.getElementById("live-top-category-views"),
  liveTopCategoryDownloads: document.getElementById("live-top-category-downloads"),
  liveTrendChart: document.getElementById("live-trend-chart"),
  liveTrendNote: document.getElementById("live-trend-note"),
  liveCategoryShareRing: document.getElementById("live-category-share-ring"),
  liveCategoryShareLegend: document.getElementById("live-category-share-legend"),
  liveCategoryShareNote: document.getElementById("live-category-share-note"),
  liveLastUpdated: document.getElementById("live-last-updated"),
  liveRefreshButton: document.getElementById("live-refresh-button"),
  datasetCards: document.getElementById("dataset-cards"),
  datasetCardTemplate: document.getElementById("dataset-card-template"),
  datasetSearch: document.getElementById("dataset-search"),
  searchResultsNote: document.getElementById("search-results-note"),
  datasetDetail: document.getElementById("dataset-detail"),
  backToBoard: document.getElementById("back-to-board"),
  infoLink: document.getElementById("info-link"),
  dashboardLink: document.getElementById("dashboard-link"),
  downloadsLink: document.getElementById("downloads-link"),
  detailToolbarNote: document.getElementById("detail-toolbar-note"),
  datasetName: document.getElementById("dataset-name"),
  datasetDescription: document.getElementById("dataset-description"),
  datasetId: document.getElementById("dataset-id"),
  rowsUpdatedAt: document.getElementById("rows-updated-at"),
  publicationDate: document.getElementById("publication-date"),
  datasetSource: document.getElementById("dataset-source"),
  infoLead: document.getElementById("info-lead"),
  infoTitle: document.getElementById("info-title"),
  datasetSummary: document.getElementById("dataset-summary"),
  datasetAnalysisSummary: document.getElementById("dataset-analysis-summary"),
  datasetContext: document.getElementById("dataset-context"),
  datasetHighlights: document.getElementById("dataset-highlights"),
  datasetTags: document.getElementById("dataset-tags"),
  metricsGrid: document.getElementById("metrics-grid"),
  metricTemplate: document.getElementById("metric-template"),
  controlsSectionTitle: document.getElementById("controls-section-title"),
  chartSectionTitle: document.getElementById("chart-section-title"),
  secondaryChartSection: document.getElementById("secondary-chart-section"),
  secondaryChartTitle: document.getElementById("secondary-chart-title"),
  secondaryChartNote: document.getElementById("secondary-chart-note"),
  secondaryChartBars: document.getElementById("secondary-chart-bars"),
  secondaryChartEmpty: document.getElementById("secondary-chart-empty"),
  trendChartSection: document.getElementById("trend-chart-section"),
  trendChartTitle: document.getElementById("trend-chart-title"),
  trendChartNote: document.getElementById("trend-chart-note"),
  trendChartBars: document.getElementById("trend-chart-bars"),
  trendChartEmpty: document.getElementById("trend-chart-empty"),
  rowsSectionTitle: document.getElementById("rows-section-title"),
  rowsSectionNote: document.getElementById("rows-section-note"),
  sampleSizeField: document.getElementById("sample-size-field"),
  sampleSize: document.getElementById("sample-size"),
  dimensionField: document.getElementById("dimension-field"),
  measureField: document.getElementById("measure-field"),
  refreshButton: document.getElementById("refresh-button"),
  sampleNote: document.getElementById("sample-note"),
  queryNote: document.getElementById("query-note"),
  chartBars: document.getElementById("chart-bars"),
  chartEmpty: document.getElementById("chart-empty"),
  chartNote: document.getElementById("chart-note"),
  chartDonutWrapper: document.getElementById("chart-donut-wrapper"),
  chartDonut: document.getElementById("chart-donut"),
  chartDonutLegend: document.getElementById("chart-donut-legend"),
  datasetLiveKpis: document.getElementById("dataset-live-kpis"),
  datasetLiveLastUpdated: document.getElementById("dataset-live-last-updated"),
  datasetLiveViewProgress: document.getElementById("dataset-live-view-progress"),
  datasetLiveDownloadProgress: document.getElementById("dataset-live-download-progress"),
  datasetLiveViewRank: document.getElementById("dataset-live-view-rank"),
  datasetLiveDownloadRank: document.getElementById("dataset-live-download-rank"),
  heatmapSection: document.getElementById("heatmap-section"),
  heatmapTitle: document.getElementById("heatmap-title"),
  heatmapNote: document.getElementById("heatmap-note"),
  heatmapEmpty: document.getElementById("heatmap-empty"),
  heatmapGrid: document.getElementById("heatmap-grid"),
  downloadActions: document.getElementById("download-actions"),
  rowsHeader: document.getElementById("rows-header"),
  rowsBody: document.getElementById("rows-body"),
  rowsEmpty: document.getElementById("rows-empty"),
  rowsTableShell: document.getElementById("rows-table-shell"),
  primaryChartPanel: document.getElementById("primary-chart-panel"),
  rowsPanel: document.getElementById("rows-panel"),
  mapSection: document.getElementById("map-section"),
  mapSectionTitle: document.getElementById("map-section-title"),
  mapStatus: document.getElementById("map-status"),
  mapEmpty: document.getElementById("map-empty"),
  mapControls: document.getElementById("map-controls"),
  mapIndicatorField: document.getElementById("map-indicator-field"),
  mapIndicatorLabel: document.getElementById("map-indicator-label"),
  mapIndicator: document.getElementById("map-indicator"),
  mapYearField: document.getElementById("map-year-field"),
  mapYearLabel: document.getElementById("map-year-label"),
  mapYear: document.getElementById("map-year"),
  mapActiveCount: document.getElementById("map-active-count"),
  mapMaxValue: document.getElementById("map-max-value"),
  mapTopEntity: document.getElementById("map-top-entity"),
  mapCanvas: document.getElementById("map-canvas"),
  mapTableShell: document.querySelector("#map-section .map-table-shell"),
  mapTableHeader: document.getElementById("map-table-header"),
  mapTableBody: document.getElementById("map-table-body"),
  viewPanels: Array.from(document.querySelectorAll("[data-page-view]")),
};

document.addEventListener("DOMContentLoaded", () => {
  initializeDashboard().catch((error) => {
    renderFatalError(error.message || "No fue posible cargar el frontend.");
  });
});

async function initializeDashboard() {
  populateSampleSize();
  bindEvents();
  await loadDynamicCatalog();
  renderDatasetCards();
  renderCatalogLiveMonitor(state.catalogLiveItems, { markLive: false });
  startLiveRefresh();

  if (PAGE_DATASET_ID) {
    enterDatasetMode();
    applyDatasetView();
    setDatasetLoadingState(true);
    try {
      await openDataset(PAGE_DATASET_ID);
      renderDatasetLiveMonitor();
    } finally {
      setDatasetLoadingState(false);
    }
    return;
  }

  enterBoardMode();
  setupHomeNavigation();
  primeCatalogSummaries();
  refreshCatalogLiveData().catch(() => {
    /* no-op: the panel keeps the last cached snapshot */
  });
}

/**
 * Fetches /api/catalog/datasets and merges any non-curated entries into
 * catalogDatasets. Curated entries (already declared in this file) keep their
 * hand-tuned config and are NEVER overwritten.
 *
 * For auto datasets, the entry is built from the cached Socrata metadata:
 *  - dashboardDimensions / dashboardMeasures / dashboardTemporal come from the
 *    discovery heuristics. They are also resolved against `visualization_hints`
 *    from the overview at render time.
 *  - supportsMap + mapJoinFields are populated from the inferred map_field.
 *  - useFullDataset = true when rows_total < FULL_DATASET_LIMIT.
 */
async function loadDynamicCatalog() {
  let payload;
  try {
    const response = await fetch("/api/catalog/datasets");
    if (!response.ok) {
      return;
    }
    payload = await response.json();
  } catch (error) {
    console.warn("No fue posible cargar el catalogo dinamico", error);
    return;
  }

  const knownIds = new Set(catalogDatasets.map((dataset) => dataset.datasetId));

  for (const item of payload.items || []) {
    // Keep counters fresh in cache so catalog cards and live panels update
    // without needing one request per dataset.
    const cachedOverview = state.overviewCache.get(item.dataset_id);
    if (cachedOverview) {
      if (item.rows_total != null) {
        cachedOverview.total_rows = item.rows_total;
      }
      cachedOverview.view_count = item.view_count ?? cachedOverview.view_count ?? null;
      cachedOverview.download_count = item.download_count ?? cachedOverview.download_count ?? null;
      cachedOverview.category = item.category || cachedOverview.category;
      cachedOverview.dependency = item.dependency || cachedOverview.dependency || inferDependencyFromCategory(item.category);
      cachedOverview.name = item.name || item.title || cachedOverview.name;
    } else if (item.rows_total != null) {
      state.overviewCache.set(item.dataset_id, {
        dataset_id: item.dataset_id,
        name: item.name || item.title,
        category: item.category,
        dependency: item.dependency || inferDependencyFromCategory(item.category),
        total_rows: item.rows_total,
        view_count: item.view_count ?? null,
        download_count: item.download_count ?? null,
        columns: [],
        visualization_hints: { dimensions: [], measures: [], temporal: [] },
        __seededFromCatalog: true,
      });
    }

    if (knownIds.has(item.dataset_id)) {
      // Curated entry: just enrich the description if missing.
      const existing = catalogDatasets.find((dataset) => dataset.datasetId === item.dataset_id);
      if (existing && !existing.description && item.description) {
        existing.description = item.description;
      }
      continue;
    }

    // Build a generic auto-config entry for the catalog.
    catalogDatasets.push(buildAutoCatalogEntry(item));
    knownIds.add(item.dataset_id);
  }

  state.catalogLiveItems = payload.items || [];

  state.catalogCount = catalogDatasets.length;
  if (elements.catalogCount) {
    elements.catalogCount.textContent = String(catalogDatasets.length);
  }
}

function buildAutoCatalogEntry(item) {
  const mapField = item.map_field || null;
  const supportsMap = Boolean(mapField);
  return {
    datasetId: item.dataset_id,
    name: item.name || item.title || item.dataset_id,
    description: item.description || "",
    category: item.category || "Sin categoría",
    dependency: item.dependency || inferDependencyFromCategory(item.category),
    supportsMap,
    useFullDataset: typeof item.rows_total === "number" && item.rows_total > 0 && item.rows_total < FULL_DATASET_LIMIT,
    defaultDimension: null,
    defaultMeasure: "__count__",
    defaultTemporal: null,
    dashboardDimensions: [],
    dashboardMeasures: [],
    dashboardTemporal: [],
    secondaryDimension: null,
    trendField: null,
    chartTitle: "Categorías destacadas",
    rowsTitle: "Registros del dataset",
    rowsNote: "Tabla conectada directamente con la base seleccionada.",
    mapTitle: supportsMap ? `Croquis municipal: ${item.name || item.title || item.dataset_id}` : null,
    mapJoinFields: supportsMap ? [mapField] : [],
    mapFilters: [],
    tablePriority: [],
    auto: true,
  };
}

function bindEvents() {
  if (!PAGE_DATASET_ID && elements.homeNavLinks.length) {
    elements.homeNavLinks.forEach((link) => {
      link.addEventListener("click", (event) => {
        const requestedView = link.dataset.homeView;
        if (!requestedView) {
          return;
        }
        event.preventDefault();
        applyHomeView(requestedView, { pushHash: true });
      });
    });
  }

  elements.datasetCards.addEventListener("click", (event) => {
    const datasetTrigger = event.target.closest("[data-dataset-id]");
    if (datasetTrigger) {
      window.location.href = buildDatasetUrl(datasetTrigger.dataset.datasetId, "info");
      return;
    }

    const backTrigger = event.target.closest("[data-catalog-action='back-to-categories']");
    if (backTrigger) {
      state.selectedCategory = null;
      renderDatasetCards();
      updateCatalogState();
      return;
    }

    const categoryTrigger = event.target.closest("[data-category-name]");
    if (!categoryTrigger) {
      return;
    }

    state.selectedCategory = categoryTrigger.dataset.categoryName || null;
    renderDatasetCards();
    updateCatalogState();
    elements.datasetCards.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  elements.datasetSearch.addEventListener("input", () => {
    state.catalogQuery = elements.datasetSearch.value || "";
    renderDatasetCards();
    updateCatalogState();
  });

  if (elements.liveRefreshButton) {
    elements.liveRefreshButton.addEventListener("click", () => {
      refreshLivePanels({ manual: true }).catch((error) => {
        console.warn("No fue posible refrescar el monitoreo en vivo", error);
      });
    });
  }

  if (elements.catalogRankingDownload) {
    elements.catalogRankingDownload.addEventListener("click", (event) => {
      event.preventDefault();
      downloadCatalogRanking().catch((error) => {
        console.warn("No fue posible descargar el ranking del catálogo", error);
      });
    });
  }

  elements.backToBoard.addEventListener("click", () => {
    window.location.href = "/#bases";
  });

  elements.refreshButton.addEventListener("click", () => {
    loadRows().catch((error) => renderInlineError(error.message));
  });

  elements.sampleSize.addEventListener("change", () => {
    state.sampleSize = Number(elements.sampleSize.value);
    loadRows().catch((error) => renderInlineError(error.message));
  });

  elements.dimensionField.addEventListener("change", () => {
    state.dimension = elements.dimensionField.value;
    renderDashboardPanels();
  });

  elements.measureField.addEventListener("change", () => {
    state.measure = elements.measureField.value;
    renderDashboardPanels();
  });

  elements.mapIndicator.addEventListener("change", () => {
    state.mapIndicator = elements.mapIndicator.value;
    state.selectedMapEntity = null;
    state.selectedMapPointId = null;
    state.mapLastFocusedEntity = null;
    hideMapPointPopup();
    renderMapSection();
  });

  elements.mapYear.addEventListener("change", () => {
    state.mapYear = elements.mapYear.value;
    state.selectedMapEntity = null;
    state.selectedMapPointId = null;
    state.mapLastFocusedEntity = null;
    hideMapPointPopup();
    renderMapSection();
  });
}

function setupHomeNavigation() {
  if (PAGE_DATASET_ID || !elements.homeSections.length) {
    return;
  }

  applyHomeView(resolveHomeView(window.location.hash), { pushHash: false });

  window.addEventListener("hashchange", () => {
    applyHomeView(resolveHomeView(window.location.hash), { pushHash: false });
  });
}

function resolveHomeView(hashValue) {
  const raw = String(hashValue || "").replace(/^#/, "").toLowerCase();
  if (raw === "monitor") {
    return "monitoreo";
  }
  if (raw === "acerca") {
    return "inicio";
  }
  if (["inicio", "bases", "monitoreo"].includes(raw)) {
    return raw;
  }
  return "inicio";
}

function applyHomeView(view, { pushHash = false } = {}) {
  if (PAGE_DATASET_ID) {
    return;
  }

  const resolvedView = resolveHomeView(`#${view}`);
  state.homeView = resolvedView;

  elements.homeSections.forEach((section) => {
    const supportedViews = String(section.dataset.homeSections || "inicio")
      .split(/\s+/)
      .filter(Boolean);
    section.classList.toggle("is-hidden", !supportedViews.includes(resolvedView));
  });

  elements.homeNavLinks.forEach((link) => {
    const isActive = link.dataset.homeView === resolvedView;
    link.classList.toggle("active", isActive);
    if (isActive) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  if (pushHash) {
    const target = resolvedView === "inicio" ? "/#inicio" : `/#${resolvedView}`;
    window.history.replaceState(null, "", target);
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  }
}

function populateSampleSize() {
  elements.sampleSize.replaceChildren();
  DEFAULT_SAMPLE_OPTIONS.forEach((size) => {
    const option = document.createElement("option");
    option.value = String(size);
    option.textContent = `${size} registros`;
    option.selected = size === state.sampleSize;
    elements.sampleSize.appendChild(option);
  });
}

function enterBoardMode() {
  document.body.classList.add("board-mode");
  document.body.classList.remove("dataset-mode");
  elements.datasetDetail.classList.add("hidden");
  updateCatalogState();
}

function enterDatasetMode() {
  document.body.classList.add("dataset-mode");
  document.body.classList.remove("board-mode");
  elements.datasetDetail.classList.remove("hidden");
  updateCatalogState();
}

function setDatasetLoadingState(isLoading) {
  elements.datasetDetail.classList.toggle("is-loading", isLoading);
  document.body.classList.toggle("dataset-loading", isLoading);
}

function getDatasetConfig(datasetId = state.selectedDatasetId || PAGE_DATASET_ID) {
  return catalogDatasets.find((item) => item.datasetId === datasetId) || null;
}

function getPageContext() {
  const match = window.location.pathname.match(/^\/datasets\/([^/]+?)(?:\/(dashboard|downloads))?$/);
  if (!match) {
    return {
      datasetId: null,
      view: "info",
    };
  }

  return {
    datasetId: decodeURIComponent(match[1]),
    view: match[2] || "info",
  };
}

function buildDatasetUrl(datasetId, view = "info") {
  const basePath = `/datasets/${encodeURIComponent(datasetId)}`;
  return view === "info" ? basePath : `${basePath}/${view}`;
}

function resolveConfigFields(configFields, fallbackFields, overview = state.overview) {
  const availableFields = overview?.columns?.map((column) => column.field_name) || [];
  const sourceFields = Array.isArray(configFields) && configFields.length ? configFields : fallbackFields || [];
  const resolved = [];

  sourceFields.forEach((field) => {
    if (!field || !availableFields.includes(field) || resolved.includes(field)) {
      return;
    }
    resolved.push(field);
  });

  return resolved;
}

function resolveDimensionFields(config = getDatasetConfig(), overview = state.overview) {
  return resolveConfigFields(config?.dashboardDimensions, overview?.visualization_hints?.dimensions || [], overview);
}

function resolveMeasureFields(config = getDatasetConfig(), overview = state.overview) {
  return resolveConfigFields(config?.dashboardMeasures, overview?.visualization_hints?.measures || [], overview);
}

function resolveTemporalFields(config = getDatasetConfig(), overview = state.overview) {
  return resolveConfigFields(config?.dashboardTemporal, overview?.visualization_hints?.temporal || [], overview);
}

function buildRowSelectFields(config = getDatasetConfig()) {
  if (!state.overview) {
    return [];
  }

  const availableFields = new Set(state.overview.columns.map((column) => column.field_name));
  const selectedFields = [];

  const addField = (field) => {
    if (!field || !availableFields.has(field) || selectedFields.includes(field)) {
      return;
    }
    selectedFields.push(field);
  };

  resolveDimensionFields(config).forEach(addField);
  resolveMeasureFields(config).forEach(addField);
  resolveTemporalFields(config).forEach(addField);

  addField(state.dimension);
  if (state.measure !== "__count__") {
    addField(state.measure);
  }
  addField(state.temporal);

  (config?.tablePriority || []).forEach(addField);
  (config?.mapJoinFields || []).forEach(addField);
  (config?.mapFilters || []).forEach((definition) => addField(definition.field));
  addField(config?.mapValueField);
  addField(config?.mapPointField);
  addField(config?.mapPointLabelField);
  (config?.mapPointAddressFields || []).forEach(addField);
  (config?.mapPointTableFields || []).forEach(addField);
  addField(config?.secondaryDimension);
  addField(config?.trendField);
  addField("unidad_de_medida");

  return selectedFields;
}

function syncSampleSizeControl() {
  const config = getDatasetConfig();
  const fullOption = Array.from(elements.sampleSize.options).find((option) => Number(option.value) === FULL_DATASET_LIMIT);

  if (!fullOption) {
    const option = document.createElement("option");
    option.value = String(FULL_DATASET_LIMIT);
    option.textContent = "Dataset completo";
    elements.sampleSize.appendChild(option);
  }

  const resolvedFullOption = Array.from(elements.sampleSize.options).find((option) => Number(option.value) === FULL_DATASET_LIMIT);
  if (resolvedFullOption) {
    const isCompleteDataset = config?.useFullDataset || (state.overview?.total_rows || 0) <= FULL_DATASET_LIMIT;
    resolvedFullOption.textContent = isCompleteDataset ? "Dataset completo" : `Muestra ampliada (${formatNumber(FULL_DATASET_LIMIT)})`;
  }

  if (config?.useFullDataset) {
    state.sampleSize = FULL_DATASET_LIMIT;
    elements.sampleSize.value = String(FULL_DATASET_LIMIT);
    elements.sampleSize.disabled = true;
    elements.sampleSizeField.classList.add("hidden");
    return;
  }

  elements.sampleSize.disabled = false;
  elements.sampleSizeField.classList.remove("hidden");
  elements.sampleSize.value = String(state.sampleSize);
}

function primeCatalogSummaries() {
  // Only prime curated datasets up-front. Auto-discovered ones already have
  // seeded row counts coming from /api/catalog/datasets, and firing 55 extra
  // overview requests on boot would hammer the upstream Socrata API.
  catalogDatasets.forEach((dataset) => {
    if (dataset.auto) {
      return;
    }
    ensureOverviewLoaded(dataset.datasetId).catch(() => {
      renderDatasetCards();
    });
  });
}

async function loadOverview(datasetId) {
  const response = await fetch(`/api/dataset/overview?dataset_id=${encodeURIComponent(datasetId)}`);
  if (!response.ok) {
    throw new Error("No fue posible cargar el resumen del dataset.");
  }

  const overview = await response.json();
  state.overviewCache.set(datasetId, overview);
  renderDatasetCards();
  return overview;
}

async function ensureOverviewLoaded(datasetId) {
  const cached = state.overviewCache.get(datasetId);
  if (cached && !cached.__seededFromCatalog) {
    return cached;
  }

  if (!state.overviewRequestCache.has(datasetId)) {
    const request = loadOverview(datasetId).finally(() => {
      state.overviewRequestCache.delete(datasetId);
    });
    state.overviewRequestCache.set(datasetId, request);
  }

  return state.overviewRequestCache.get(datasetId);
}

async function openDataset(datasetId) {
  const config = getDatasetConfig(datasetId);
  if (!config) {
    throw new Error("La base solicitada no está registrada en el tablero.");
  }

  const overview = await ensureOverviewLoaded(datasetId);
  if (!overview || datasetId !== overview.dataset_id) {
    throw new Error("No fue posible abrir esta base de datos.");
  }

  state.selectedDatasetId = datasetId;
  state.overview = overview;
  const dimensionFields = resolveDimensionFields(config, overview);
  const measureFields = resolveMeasureFields(config, overview);
  const temporalFields = resolveTemporalFields(config, overview);

  state.sampleSize = config.defaultSampleSize || 200;
  state.dimension =
    config.defaultDimension ||
    dimensionFields[0] ||
    overview.visualization_hints.default_dimension ||
    overview.columns[0]?.field_name ||
    null;
  if (!dimensionFields.includes(state.dimension)) {
    state.dimension = dimensionFields[0] || overview.columns[0]?.field_name || null;
  }

  state.measure = config.defaultMeasure || "__count__";
  if (state.measure !== "__count__" && !measureFields.includes(state.measure)) {
    state.measure = measureFields[0] || "__count__";
  }

  state.temporal = config.defaultTemporal || temporalFields[0] || overview.visualization_hints.default_temporal || null;
  if (state.temporal && !temporalFields.includes(state.temporal)) {
    state.temporal = temporalFields[0] || null;
  }

  state.mapError = null;
  state.mapRows = [];
  state.mapPointRows = [];
  state.selectedMapEntity = null;
  state.selectedMapPointId = null;
  state.mapLastFocusedEntity = null;
  state.mapIndicator = config.defaultIndicator || null;
  state.mapYear = null;
  state.mapMeta = null;
  hideMapPointPopup();

  syncSampleSizeControl();
  renderDatasetCards();
  populateSelectors();
  renderOverview();
  applyDatasetView();
  updateCatalogState();

  if (!pageViewNeedsRows()) {
    return;
  }

  if (config.supportsMap) {
    try {
      await ensureMapGeoJsonLoaded();
    } catch (error) {
      state.mapError = error.message || "No fue posible cargar el mapa municipal de Risaralda.";
    }
  }

  await loadRows(datasetId);
}

async function loadRows(datasetId = state.selectedDatasetId) {
  if (!datasetId) {
    return;
  }

  const config = getDatasetConfig(datasetId);
  const limit = config?.useFullDataset ? FULL_DATASET_LIMIT : state.sampleSize;

  setRefreshState(true);

  try {
    const params = new URLSearchParams({
      limit: String(limit),
      dataset_id: datasetId,
    });

    if (state.temporal) {
      params.set("order", `${state.temporal} DESC`);
    }

    const selectFields = buildRowSelectFields(config);
    if (selectFields.length) {
      params.set("select", selectFields.join(","));
    }

    const response = await fetch(`/api/dataset/rows?${params.toString()}`);
    if (!response.ok) {
      throw new Error("No fue posible cargar las filas del dataset.");
    }

    const payload = await response.json();
    if (state.selectedDatasetId !== datasetId) {
      return;
    }

    const rows = payload.data || [];
    await hydrateMapAddressGeocoding(rows, config, datasetId);
    if (state.selectedDatasetId !== datasetId) {
      return;
    }

    state.rows = rows;
    renderDashboardPanels();
  } catch (error) {
    if (state.selectedDatasetId !== datasetId) {
      return;
    }
    state.rows = [];
    renderDashboardPanels();
    console.error("loadRows error", error);
  } finally {
    setRefreshState(false);
  }
}

async function hydrateMapAddressGeocoding(rows, config, datasetId = state.selectedDatasetId) {
  if (!Array.isArray(rows) || !rows.length) {
    return;
  }

  if (!config?.supportsMap || !config?.mapPointField || !Array.isArray(state.overview?.columns)) {
    return;
  }

  const availableFields = new Set(state.overview.columns.map((column) => column.field_name));
  const joinField = (config.mapJoinFields || []).find((field) => availableFields.has(field));
  const pointField = availableFields.has(config.mapPointField) ? config.mapPointField : null;
  const configuredAddressFields = (config.mapPointAddressFields || []).filter((field) => availableFields.has(field));

  if (!joinField || !pointField) {
    return;
  }

  const fallbackAddressFields = [
    "direccion",
    "direcci_n",
    "direccion_sede",
    "nombresede",
    "nombre_sede",
    "nombre_establecimiento",
    "ips",
    "nombre",
    "dane",
  ].filter((field) => availableFields.has(field));

  const addressFields = Array.from(new Set([...configuredAddressFields, ...fallbackAddressFields]));
  const pendingItems = [];
  const pendingKeys = new Set();

  for (const row of rows) {
    const municipalityRaw = extractDisplayValue(row?.[joinField]) || "";
    const municipalityJoinKey = resolveMunicipalityJoinKey(municipalityRaw, row);
    const municipality = resolveMunicipalityDisplayName(municipalityJoinKey, municipalityRaw) || municipalityRaw;
    const rawValue = row?.[pointField];
    const parsedCoordinates = parseMapCoordinates(rawValue);
    const shouldGeocode =
      isAmbiguousMapLocation(rawValue)
      || !parsedCoordinates
      || !isCoordinateInsideMunicipality(municipalityJoinKey, parsedCoordinates);
    if (!municipalityJoinKey || !shouldGeocode) {
      continue;
    }

    const address = extractMapAddressCandidate(row, addressFields);
    const cacheKey = buildMapAddressGeocodeKey(municipalityJoinKey, address);
    if (!cacheKey) {
      continue;
    }

    row.__mapMunicipalityJoinKey = municipalityJoinKey;
    row.__mapAddressGeocodeKey = cacheKey;

    if (state.mapAddressGeocodeCache.has(cacheKey) || pendingKeys.has(cacheKey)) {
      continue;
    }

    pendingKeys.add(cacheKey);
    pendingItems.push({
      id: cacheKey,
      municipality,
      address,
    });

    if (pendingItems.length >= 120) {
      break;
    }
  }

  if (!pendingItems.length) {
    return;
  }

  try {
    const response = await fetch("/api/maps/geocode/batch", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ items: pendingItems }),
    });
    if (!response.ok || state.selectedDatasetId !== datasetId) {
      return;
    }

    const payload = await response.json();
    const resolvedIds = new Set();

    (payload.items || []).forEach((item) => {
      const key = String(item?.id || "");
      const latitude = Number(item?.latitude);
      const longitude = Number(item?.longitude);
      if (!key || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        return;
      }

      state.mapAddressGeocodeCache.set(key, {
        latitude,
        longitude,
      });
      resolvedIds.add(key);
    });

    pendingItems.forEach((item) => {
      if (!resolvedIds.has(item.id) && !state.mapAddressGeocodeCache.has(item.id)) {
        state.mapAddressGeocodeCache.set(item.id, null);
      }
    });
  } catch (error) {
    if (state.selectedDatasetId === datasetId) {
      console.warn("hydrateMapAddressGeocoding error", error);
    }
  }
}

function extractMapAddressCandidate(row, addressFields = []) {
  if (!row || typeof row !== "object") {
    return "";
  }

  for (const field of addressFields) {
    const value = extractDisplayValue(row[field]);
    const normalized = String(value || "").trim();
    if (!normalized || normalized.length < 4) {
      continue;
    }

    if (/^(s\/d|sin dato|sin direccion|no aplica)$/i.test(normalized)) {
      continue;
    }

    return normalized;
  }

  return "";
}

function buildMapAddressGeocodeKey(municipality, address) {
  const normalizedMunicipality = normalizeMunicipalityCandidate(municipality);
  const normalizedAddress = normalizeText(address);
  if (!normalizedMunicipality || !normalizedAddress) {
    return "";
  }
  return `${normalizedMunicipality}|${normalizedAddress}`;
}

async function ensureMapGeoJsonLoaded() {
  if (state.mapGeoJson) {
    return state.mapGeoJson;
  }

  const response = await fetch("/api/maps/risaralda/municipalities");
  if (!response.ok) {
    throw new Error("No fue posible cargar el mapa municipal de Risaralda.");
  }

  const payload = await response.json();
  if (!payload || !Array.isArray(payload.features)) {
    throw new Error("El mapa municipal de Risaralda llegó sin geometrías válidas.");
  }
  state.mapGeoJson = payload;
  return state.mapGeoJson;
}

function renderOverview() {
  const overview = state.overview;
  const config = getDatasetConfig();

  elements.catalogCount.textContent = String(state.catalogCount);
  elements.datasetName.textContent = overview.name;
  elements.datasetDescription.textContent = overview.description || "Sin descripcion disponible.";
  elements.datasetId.textContent = overview.dataset_id;
  elements.rowsUpdatedAt.textContent = formatDate(overview.rows_updated_at);
  elements.publicationDate.textContent = formatDate(overview.publication_date);
  const dependency = resolveDatasetDependency(config, overview);
  elements.datasetSource.textContent = [
    dependency,
    overview.category || "Sin categoría",
    overview.geographic_coverage || "Cobertura no reportada",
    overview.attribution || overview.entity_name || "Sin atribución",
  ].join(" | ");
  elements.controlsSectionTitle.textContent = config?.useFullDataset ? "Controles analíticos" : "Controles de muestra";
  elements.chartSectionTitle.textContent = config?.chartTitle || "Visualizacion del dataset";
  elements.rowsSectionTitle.textContent = config?.rowsTitle || "Registros del dataset";
  elements.rowsSectionNote.textContent = config?.rowsNote || "Tabla conectada directamente con la base de datos seleccionada.";
  elements.mapSectionTitle.textContent = config?.mapTitle || "Mapa interactivo";
  elements.detailToolbarNote.textContent = `${PAGE_VIEW_LABELS[PAGE_VIEW]} · ${overview.name}`;
  document.title = `${overview.name} | RISDATA`;
  updateToolbarLinks(overview.dataset_id);

  const metrics = [
    {
      label: "Filas totales",
      value: formatNumber(overview.total_rows),
      subtitle: "Conteo calculado desde el endpoint publico.",
    },
    {
      label: "Visualizaciones",
      value: formatNumber(overview.view_count),
      subtitle: "Dato expuesto por la metadata de la vista.",
    },
    {
      label: "Descargas",
      value: formatNumber(overview.download_count),
      subtitle: "Conteo de descargas registrado por Socrata.",
    },
    {
      label: "Campos",
      value: formatNumber(overview.columns.length),
      subtitle: `Cruce principal: ${fieldLabel(state.dimension)}`,
    },
  ];

  elements.metricsGrid.replaceChildren(...metrics.map(createMetricCard));
  renderDatasetInformation();
  renderDownloadActions();
  if (!state.datasetLiveLastUpdatedAt) {
    state.datasetLiveLastUpdatedAt = new Date();
  }
  renderDatasetLiveMonitor();
  renderQueryStatus();
}

function renderDatasetInformation() {
  const overview = state.overview;
  const config = getDatasetConfig();
  const contextEntries = [
    ["Tipo de recurso", formatAssetType(overview.asset_type)],
    ["Entidad responsable", overview.entity_name || overview.attribution || overview.owner_name],
    ["Autor o custodio", overview.table_author_name || overview.owner_name],
    ["Cobertura", overview.geographic_coverage],
    ["Sector", overview.sector],
    ["Orden territorial", overview.territorial_order],
    ["Idioma", overview.language],
    ["Licencia", overview.license_name],
    ["Municipio reportado", overview.entity_municipality],
    ["Departamento reportado", overview.entity_department],
    ["Proveniencia", overview.provenance],
  ].filter(([, value]) => value);

  const highlightItems = [
    `El tablero inicia con ${config?.useFullDataset ? "la base completa habilitada dentro del tablero" : `una muestra inicial de ${formatNumber(state.sampleSize)} registros`} y conserva la descarga total en Excel aparte.`,
    `La lectura principal cruza ${fieldLabel(state.dimension)} con ${state.measure === "__count__" ? "cantidad de registros" : fieldLabel(state.measure)} para resumir rápidamente el comportamiento de la base.`,
    state.temporal
      ? `La serie de tendencia toma ${fieldLabel(state.temporal)} como eje de orden para evidenciar variación temporal o de vigencia.`
      : "La base no expone una dimensión temporal clara, por eso la tendencia solo se muestra cuando la estructura lo permite.",
    config?.supportsMap
      ? "Incluye croquis municipal interactivo conectado con la tabla y con los filtros visibles de la base."
      : "No se muestra croquis porque la base no ofrece una llave municipal confiable para empatarla con el mapa departamental.",
    "La navegación superior separa la ficha informativa, el dashboard analítico y la pantalla de descargas en rutas distintas para no mezclar contextos.",
  ];

  const tagValues = Array.from(
    new Set(
      [
        overview.category,
        formatAssetType(overview.asset_type),
        overview.geographic_coverage,
        overview.sector,
        ...(overview.tags || []),
      ].filter(Boolean)
    )
  ).slice(0, 8);

  elements.infoLead.textContent = [
    formatAssetType(overview.asset_type),
    overview.category || "Sin categoría",
    overview.geographic_coverage || "Cobertura no reportada",
  ]
    .filter(Boolean)
    .join(" · ");
  elements.infoTitle.textContent = overview.name;
  elements.datasetSummary.textContent = overview.description || "Sin descripción disponible para este dataset.";
  elements.datasetAnalysisSummary.textContent = buildDatasetAnalysisSummary(overview);
  elements.datasetContext.replaceChildren(...contextEntries.map(([label, value]) => createInfoDefinitionRow(label, value)));
  elements.datasetHighlights.replaceChildren(...highlightItems.map(createInfoBullet));
  elements.datasetTags.replaceChildren(...tagValues.map(createCardChip));
}

function buildDatasetAnalysisSummary(overview) {
  const organization = overview.entity_name || overview.attribution || overview.owner_name || "la entidad publicadora";
  const coverage = overview.geographic_coverage || "la cobertura reportada en la ficha";
  return `Esta base reúne ${formatNumber(overview.total_rows)} registros y ${formatNumber(
    overview.columns.length
  )} campos publicados por ${organization}. La cobertura declarada es ${coverage} y el tablero prioriza una lectura ejecutiva con ficha institucional, dashboard, tabla conectada y exportaciones listas para uso operativo.`;
}

function inferDependencyFromCategory(category) {
  if (!category) {
    return "";
  }
  return CATEGORY_DEPENDENCY_FALLBACK[category] || "";
}

function resolveDatasetDependency(dataset, resolvedOverview = state.overviewCache.get(dataset?.datasetId || "")) {
  const explicitDependency = String(dataset?.dependency || resolvedOverview?.dependency || "").trim();
  if (explicitDependency) {
    return explicitDependency;
  }

  const institutionalSource = [
    resolvedOverview?.entity_name,
    resolvedOverview?.attribution,
    resolvedOverview?.owner_name,
  ]
    .map((value) => String(value || "").trim())
    .find(Boolean);
  if (institutionalSource) {
    return institutionalSource;
  }

  const category = resolvedOverview?.category || dataset?.category || "";
  return inferDependencyFromCategory(category) || DEPENDENCY_UNKNOWN_LABEL;
}

function buildCategoryGroups(datasets) {
  const groups = new Map();
  for (const dataset of datasets) {
    const dependency = resolveDatasetDependency(dataset);
    if (!groups.has(dependency)) {
      groups.set(dependency, []);
    }
    groups.get(dependency).push(dataset);
  }

  const sortedCats = Array.from(groups.keys()).sort((a, b) => {
    if (a === DEPENDENCY_UNKNOWN_LABEL) return 1;
    if (b === DEPENDENCY_UNKNOWN_LABEL) return -1;
    return a.localeCompare(b, "es");
  });

  return { groups, sortedCats };
}

function computeCategoryTotals(datasets) {
  return datasets.reduce(
    (acc, dataset) => {
      const snapshot = state.overviewCache.get(dataset.datasetId);
      acc.rows += toNumber(snapshot?.total_rows);
      acc.views += toNumber(snapshot?.view_count);
      acc.downloads += toNumber(snapshot?.download_count);
      return acc;
    },
    { rows: 0, views: 0, downloads: 0 }
  );
}

function buildDatasetCardFragment(dataset) {
  const fragment = elements.datasetCardTemplate.content.cloneNode(true);
  const card = fragment.querySelector(".dataset-card");
  const selected = state.selectedDatasetId === dataset.datasetId;
  const resolvedOverview = state.overviewCache.get(dataset.datasetId) || null;
  const stats = fragment.querySelector(".dataset-card-stats");

  card.dataset.datasetId = dataset.datasetId;
  card.classList.toggle("selected", selected);
  card.classList.toggle("card-loaded", Boolean(resolvedOverview));
  card.querySelector(".dataset-card-title").textContent = resolvedOverview?.name || dataset.name;

  const views = resolvedOverview?.view_count;
  const downloads = resolvedOverview?.download_count;
  const statChips = resolvedOverview
    ? [
        `${formatNumber(resolvedOverview.total_rows)} filas`,
        views != null && views > 0 ? `${formatNumber(views)} vistas` : "vistas --",
        downloads != null && downloads > 0 ? `${formatNumber(downloads)} desc.` : "desc. --",
      ]
    : ["-- filas", "-- vistas", "-- desc."];
  stats.replaceChildren(...statChips.map(createCardChip));

  const meta = card.querySelector(".dataset-card-meta");
  meta.replaceChildren(createCardChip(resolveDatasetDependency(dataset, resolvedOverview)));

  return fragment;
}

function renderDatasetCards() {
  const filteredDatasets = filterCatalogDatasets();
  const isSearching = Boolean(state.catalogQuery.trim());
  const { groups, sortedCats } = buildCategoryGroups(filteredDatasets);

  if (state.selectedCategory && !sortedCats.includes(state.selectedCategory) && !isSearching) {
    state.selectedCategory = null;
  }

  if (!state.selectedCategory && !filteredDatasets.length) {
    elements.datasetCards.classList.add("is-category-list");
    const emptyState = document.createElement("div");
    emptyState.className = "empty-state";
    emptyState.textContent = "No hay bases que coincidan con la búsqueda actual.";
    elements.datasetCards.replaceChildren(emptyState);
    elements.searchResultsNote.textContent = "0 bases visibles en 0 dependencias.";
    return;
  }

  if (!state.selectedCategory) {
    elements.datasetCards.classList.add("is-category-list");

    elements.searchResultsNote.textContent = isSearching
      ? `${filteredDatasets.length} base${filteredDatasets.length === 1 ? "" : "s"} coincide${filteredDatasets.length === 1 ? "" : "n"} con la búsqueda en ${sortedCats.length} dependencia${sortedCats.length === 1 ? "" : "s"}.`
      : `${catalogDatasets.length} bases visibles en ${sortedCats.length} dependencias.`;

    const categoryCards = sortedCats.map((category) => {
      const datasets = groups.get(category) || [];
      const categoryTotals = computeCategoryTotals(datasets);

      const card = document.createElement("button");
      card.type = "button";
      card.className = "category-card";
      card.dataset.categoryName = category;

      card.innerHTML = `
        <span class="category-card-head">
          <span class="category-card-icon" aria-hidden="true">${escapeHtml(getCategoryInitials(category))}</span>
          <span class="category-card-heading">
            <span class="category-card-title">${escapeHtml(category)}</span>
            <span class="category-card-subtitle">${datasets.length} base${datasets.length === 1 ? "" : "s"} disponibles</span>
          </span>
        </span>
      `;

      const chips = document.createElement("span");
      chips.className = "category-card-chips";
      chips.appendChild(createCardChip(`${formatNumber(categoryTotals.rows)} filas`));
      chips.appendChild(createCardChip(`${formatNumber(categoryTotals.views)} vistas`));
      chips.appendChild(createCardChip(`${formatNumber(categoryTotals.downloads)} descargas`));

      const cta = document.createElement("span");
      cta.className = "category-card-cta";
      cta.textContent = "Abrir interfaz de bases";

      card.appendChild(chips);
      card.appendChild(cta);
      return card;
    });

    elements.datasetCards.replaceChildren(...categoryCards);
    return;
  }

  elements.datasetCards.classList.remove("is-category-list");

  const selectedCategory = state.selectedCategory;
  const selectedDatasets = groups.get(selectedCategory) || [];

  elements.searchResultsNote.textContent = isSearching
    ? `${selectedDatasets.length} base${selectedDatasets.length === 1 ? "" : "s"} coincide${selectedDatasets.length === 1 ? "" : "n"} en la dependencia ${selectedCategory}.`
    : `${selectedDatasets.length} base${selectedDatasets.length === 1 ? "" : "s"} en la dependencia ${selectedCategory}.`;

  const categoryShell = document.createElement("section");
  categoryShell.className = "category-detail-shell";

  const detailHead = document.createElement("div");
  detailHead.className = "category-detail-head";
  detailHead.innerHTML = `
    <div class="category-detail-copy">
      <p class="section-kicker">Dependencia seleccionada</p>
      <h3>${escapeHtml(selectedCategory)}</h3>
      <p class="panel-note">Interfaz dedicada con las bases de datos de esta dependencia.</p>
    </div>
  `;

  const backButton = document.createElement("button");
  backButton.type = "button";
  backButton.className = "ghost-button category-detail-back";
  backButton.dataset.catalogAction = "back-to-categories";
  backButton.textContent = "Volver a dependencias";
  detailHead.appendChild(backButton);

  categoryShell.appendChild(detailHead);

  if (!selectedDatasets.length) {
    const emptyState = document.createElement("div");
    emptyState.className = "empty-state";
    emptyState.textContent = "No hay bases visibles en esta dependencia con el filtro actual.";
    categoryShell.appendChild(emptyState);
    elements.datasetCards.replaceChildren(categoryShell);
    return;
  }

  const grid = document.createElement("div");
  grid.className = "dataset-card-grid";
  selectedDatasets.forEach((dataset) => {
    grid.appendChild(buildDatasetCardFragment(dataset));
  });

  categoryShell.appendChild(grid);
  elements.datasetCards.replaceChildren(categoryShell);
}

function getCategoryInitials(category) {
  const cleaned = String(category || "").replace(/[^\p{L}\p{N}\s]/gu, " ").trim();
  if (!cleaned) return "?";
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function updateCatalogState() {
  if (!PAGE_DATASET_ID) {
    if (state.selectedCategory) {
      elements.activeDatasetNote.textContent = state.catalogQuery.trim()
        ? `Dependencia activa: ${state.selectedCategory}. Usa el filtro para buscar bases dentro de esta interfaz.`
        : `Dependencia activa: ${state.selectedCategory}. Esta interfaz muestra solo las bases asociadas.`;
      return;
    }

    elements.activeDatasetNote.textContent = state.catalogQuery.trim()
      ? "El filtro busca por nombre, identificador, dependencia o descripción. Luego abre una dependencia para ver su interfaz de bases."
      : "Haz clic en una tarjeta de dependencia para abrir una interfaz dedicada con sus bases de datos.";
    return;
  }

  if (state.overview && state.selectedDatasetId === state.overview.dataset_id) {
    elements.activeDatasetNote.textContent = `Base activa: ${state.overview.name} · Vista ${PAGE_VIEW_LABELS[PAGE_VIEW]}`;
    return;
  }

  elements.activeDatasetNote.textContent = "Se está cargando la interfaz del dataset seleccionado.";
}

function startLiveRefresh() {
  if (state.liveRefreshTimer) {
    clearInterval(state.liveRefreshTimer);
  }

  state.liveRefreshTimer = window.setInterval(() => {
    refreshLivePanels().catch((error) => {
      console.warn("No fue posible refrescar las métricas en vivo", error);
    });
  }, 45000);

  window.addEventListener(
    "beforeunload",
    () => {
      if (state.liveRefreshTimer) {
        clearInterval(state.liveRefreshTimer);
      }
    },
    { once: true }
  );
}

async function refreshLivePanels({ manual = false } = {}) {
  const previousLabel = elements.liveRefreshButton?.textContent;

  if (manual && elements.liveRefreshButton) {
    elements.liveRefreshButton.disabled = true;
    elements.liveRefreshButton.textContent = "Actualizando...";
  }

  try {
    await refreshCatalogLiveData();

    if (PAGE_DATASET_ID && state.selectedDatasetId) {
      await refreshDatasetLiveData();
    }
  } finally {
    if (manual && elements.liveRefreshButton) {
      elements.liveRefreshButton.disabled = false;
      elements.liveRefreshButton.textContent = previousLabel || "Actualizar ahora";
    }
  }
}

async function refreshCatalogLiveData() {
  let snapshot;

  try {
    snapshot = await fetchCatalogSnapshot();
  } catch (error) {
    renderCatalogLiveMonitor(state.catalogLiveItems, { markLive: false });
    throw error;
  }

  const items = snapshot.items;
  const snapshotDate = snapshot.liveUpdatedAt ? new Date(snapshot.liveUpdatedAt) : null;

  state.catalogLiveItems = items;
  state.liveLastUpdatedAt = snapshotDate && !Number.isNaN(snapshotDate.getTime()) ? snapshotDate : new Date();

  // Sync cached counters so cards and dataset live panels remain consistent.
  items.forEach((item) => {
    const cachedOverview = state.overviewCache.get(item.dataset_id);
    if (cachedOverview) {
      if (item.rows_total != null) {
        cachedOverview.total_rows = item.rows_total;
      }
      cachedOverview.view_count = item.view_count ?? cachedOverview.view_count ?? null;
      cachedOverview.download_count = item.download_count ?? cachedOverview.download_count ?? null;
      cachedOverview.category = item.category || cachedOverview.category;
        cachedOverview.dependency = item.dependency || cachedOverview.dependency || inferDependencyFromCategory(item.category);
      cachedOverview.name = item.name || item.title || cachedOverview.name;
    }
  });

  renderCatalogLiveMonitor(items, { markLive: true });

  if (!PAGE_DATASET_ID) {
    renderDatasetCards();
  } else {
    renderDatasetLiveMonitor();
  }
}

async function refreshDatasetLiveData() {
  if (!state.selectedDatasetId) {
    return;
  }

  const liveOverview = await fetchOverviewSnapshot(state.selectedDatasetId);
  if (!liveOverview || liveOverview.dataset_id !== state.selectedDatasetId) {
    return;
  }

  state.overview = liveOverview;
  state.overviewCache.set(state.selectedDatasetId, liveOverview);
  state.datasetLiveLastUpdatedAt = new Date();
  renderOverview();

  if (PAGE_VIEW === "dashboard") {
    renderDashboardPanels();
  }
}

async function fetchCatalogSnapshot() {
  const response = await fetch(`/api/catalog/datasets?live=1&_=${Date.now()}`, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error("No fue posible cargar el monitoreo general del catálogo.");
  }

  const payload = await response.json();
  return {
    items: payload.items || [],
    liveUpdatedAt: payload.live_updated_at || null,
  };
}

async function fetchOverviewSnapshot(datasetId) {
  const response = await fetch(`/api/dataset/overview?dataset_id=${encodeURIComponent(datasetId)}`);
  if (!response.ok) {
    throw new Error("No fue posible refrescar el estado en vivo del dataset.");
  }
  return response.json();
}

async function downloadCatalogRanking() {
  const link = elements.catalogRankingDownload;
  if (!link || link.dataset.loading === "true") {
    return;
  }

  const href = link.getAttribute("href") || "/api/catalog/ranking.xlsx";
  const label = link.querySelector(".catalog-download-text");
  const previousText = label?.textContent || "Descargar ranking (Excel)";

  link.dataset.loading = "true";
  link.classList.add("is-loading");
  link.setAttribute("aria-busy", "true");
  if (label) {
    label.textContent = "Preparando archivo...";
  }

  try {
    const response = await fetch(href);
    if (!response.ok) {
      throw new Error("No fue posible descargar el ranking en este momento.");
    }

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const trigger = document.createElement("a");
    const contentDisposition = response.headers.get("content-disposition") || "";
    const fileName = extractDownloadFilename(contentDisposition) || "ranking_catalogo_risdata.xlsx";

    trigger.href = objectUrl;
    trigger.download = fileName;
    document.body.appendChild(trigger);
    trigger.click();
    trigger.remove();

    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  } catch (error) {
    // Fallback: intentar descarga directa si el navegador bloquea blob/download.
    window.location.assign(href);
  } finally {
    link.dataset.loading = "false";
    link.classList.remove("is-loading");
    link.removeAttribute("aria-busy");
    if (label) {
      label.textContent = previousText;
    }
  }
}

function extractDownloadFilename(contentDisposition) {
  if (!contentDisposition) {
    return "";
  }

  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]).replaceAll('"', "");
    } catch (error) {
      return utf8Match[1].replaceAll('"', "");
    }
  }

  const basicMatch = contentDisposition.match(/filename="?([^";]+)"?/i);
  return basicMatch?.[1] || "";
}

function formatLiveDelta(currentValue, previousValue) {
  const delta = toNumber(currentValue) - toNumber(previousValue);
  if (delta === 0) {
    return "Sin cambios vs última lectura";
  }
  return `${delta > 0 ? "+" : ""}${formatNumber(delta)} vs última lectura`;
}

function renderCatalogLiveMonitor(items, { markLive = true } = {}) {
  if (
    !elements.liveKpis ||
    !elements.liveTopViews ||
    !elements.liveTopDownloads ||
    !elements.liveTopCategoryViews ||
    !elements.liveTopCategoryDownloads ||
    !elements.liveTrendChart ||
    !elements.liveTrendNote ||
    !elements.liveCategoryShareRing ||
    !elements.liveCategoryShareLegend ||
    !elements.liveCategoryShareNote
  ) {
    return;
  }

  if (!items?.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "Sin datos en vivo disponibles por ahora.";
    elements.liveKpis.replaceChildren(empty);
    elements.liveTopViews.replaceChildren();
    elements.liveTopDownloads.replaceChildren();
    elements.liveTopCategoryViews.replaceChildren();
    elements.liveTopCategoryDownloads.replaceChildren();
    elements.liveTrendChart.replaceChildren();
    elements.liveCategoryShareLegend.replaceChildren();
    elements.liveCategoryShareRing.style.background = "conic-gradient(#dbe5f2 0% 100%)";
    elements.liveTrendNote.textContent = "Aún no hay suficientes lecturas para construir tendencia.";
    elements.liveCategoryShareNote.textContent = "Sin distribución disponible por dependencia.";
    if (elements.liveLastUpdated) {
      elements.liveLastUpdated.textContent = "Sin snapshot en vivo.";
    }
    return;
  }

  const totals = items.reduce(
    (acc, item) => {
      acc.views += toNumber(item.view_count);
      acc.downloads += toNumber(item.download_count);
      acc.rows += toNumber(item.rows_total);
      acc.active += toNumber(item.view_count) + toNumber(item.download_count) > 0 ? 1 : 0;
      return acc;
    },
    { views: 0, downloads: 0, rows: 0, active: 0 }
  );

  const previousTotals = state.catalogLiveTotals;
  state.catalogLiveTotals = totals;
  pushCatalogLiveHistory(totals);

  const metrics = [
    {
      label: "Visualizaciones totales",
      value: formatNumber(totals.views),
      subtitle: "Suma de todas las bases publicadas",
      delta:
        previousTotals && markLive
          ? formatLiveDelta(totals.views, previousTotals.views)
          : null,
    },
    {
      label: "Descargas totales",
      value: formatNumber(totals.downloads),
      subtitle: "Acumulado de exportaciones reportadas",
      delta:
        previousTotals && markLive
          ? formatLiveDelta(totals.downloads, previousTotals.downloads)
          : null,
    },
    {
      label: "Filas en catálogo",
      value: formatNumber(totals.rows),
      subtitle: "Volumen total de registros detectados",
    },
    {
      label: "Bases con actividad",
      value: formatNumber(totals.active),
      subtitle: `${formatNumber(items.length)} bases monitoreadas`,
    },
  ];

  elements.liveKpis.replaceChildren(...metrics.map(createLiveKpiCard));
  renderLiveRankingList(elements.liveTopViews, items, "view_count", "vistas");
  renderLiveRankingList(elements.liveTopDownloads, items, "download_count", "descargas");

  const categoryViews = buildCategoryLiveTotals(items, "view_count");
  const categoryDownloads = buildCategoryLiveTotals(items, "download_count");
  renderLiveRankingList(elements.liveTopCategoryViews, categoryViews, "total", "vistas por dependencia");
  renderLiveRankingList(elements.liveTopCategoryDownloads, categoryDownloads, "total", "descargas por dependencia");
  renderLiveTrendChart(state.catalogLiveHistory);
  renderCategoryShareDonut(items);

  if (elements.liveLastUpdated) {
    const snapshotDate = state.liveLastUpdatedAt || new Date();
    elements.liveLastUpdated.textContent = `Actualizado ${formatDateTime(snapshotDate)} · auto cada 45s`;
  }
}

function pushCatalogLiveHistory(totals) {
  const now = state.liveLastUpdatedAt ? state.liveLastUpdatedAt.getTime() : Date.now();
  state.catalogLiveHistory.push({
    timestamp: now,
    views: totals.views,
    downloads: totals.downloads,
  });

  const maxPoints = 14;
  if (state.catalogLiveHistory.length > maxPoints) {
    state.catalogLiveHistory.splice(0, state.catalogLiveHistory.length - maxPoints);
  }
}

function buildTrendPath(points, metricField, minValue, range, width, height) {
  const step = points.length > 1 ? width / (points.length - 1) : width;

  return points
    .map((point, index) => {
      const x = index * step;
      const normalized = (toNumber(point[metricField]) - minValue) / range;
      const y = height - normalized * height;
      return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
}

function renderLiveTrendChart(history) {
  if (!elements.liveTrendChart || !elements.liveTrendNote) {
    return;
  }

  if (!history?.length) {
    elements.liveTrendChart.replaceChildren();
    elements.liveTrendNote.textContent = "Aún no hay suficientes lecturas para construir tendencia.";
    return;
  }

  const points = history.slice(-10);
  const values = [
    ...points.map((point) => toNumber(point.views)),
    ...points.map((point) => toNumber(point.downloads)),
  ];
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const range = maxValue - minValue || 1;
  const width = 100;
  const height = 46;

  const viewsPath = buildTrendPath(points, "views", minValue, range, width, height);
  const downloadsPath = buildTrendPath(points, "downloads", minValue, range, width, height);

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Tendencia reciente de visualizaciones y descargas.");
  svg.innerHTML = `
    <path class="live-trend-grid" d="M 0 ${height - 1} L ${width} ${height - 1}"></path>
    <path class="live-trend-grid" d="M 0 ${height / 2} L ${width} ${height / 2}"></path>
    <path class="live-trend-line views" d="${viewsPath}"></path>
    <path class="live-trend-line downloads" d="${downloadsPath}"></path>
  `;

  elements.liveTrendChart.replaceChildren(svg);

  const startPoint = points[0];
  const endPoint = points[points.length - 1];
  const viewsDelta = toNumber(endPoint.views) - toNumber(startPoint.views);
  const downloadsDelta = toNumber(endPoint.downloads) - toNumber(startPoint.downloads);

  elements.liveTrendNote.textContent = `Últimas ${points.length} lecturas: vistas ${viewsDelta >= 0 ? "+" : ""}${formatNumber(viewsDelta)} y descargas ${downloadsDelta >= 0 ? "+" : ""}${formatNumber(downloadsDelta)}.`;
}

function renderCategoryShareDonut(items) {
  if (!elements.liveCategoryShareRing || !elements.liveCategoryShareLegend || !elements.liveCategoryShareNote) {
    return;
  }

  let metricField = "activity";
  let categories = buildCategoryLiveTotals(
    items.map((item) => ({
      ...item,
      activity: toNumber(item.view_count) + toNumber(item.download_count),
    })),
    "activity",
    { limit: null }
  );

  if (!categories.length || categories.every((entry) => entry.total <= 0)) {
    metricField = "rows_total";
    categories = buildCategoryLiveTotals(items, "rows_total", { limit: null });
  }

  if (!categories.length || categories.every((entry) => entry.total <= 0)) {
    elements.liveCategoryShareLegend.replaceChildren();
    elements.liveCategoryShareRing.style.background = "conic-gradient(#dbe5f2 0% 100%)";
    elements.liveCategoryShareNote.textContent = "No hay datos suficientes para calcular participación por dependencia.";
    return;
  }

  const top = categories.slice(0, 6);
  const others = categories.slice(6).reduce((sum, entry) => sum + toNumber(entry.total), 0);
  if (others > 0) {
    top.push({ name: "Otras dependencias", total: others });
  }

  const palette = ["#1e4e8c", "#14b8a6", "#22c55e", "#f59e0b", "#ef4444", "#0ea5e9", "#8b5cf6"];
  const total = top.reduce((sum, entry) => sum + toNumber(entry.total), 0) || 1;

  let offset = 0;
  const segments = top.map((entry, index) => {
    const start = (offset / total) * 100;
    offset += toNumber(entry.total);
    const end = (offset / total) * 100;
    return `${palette[index % palette.length]} ${start.toFixed(2)}% ${end.toFixed(2)}%`;
  });

  elements.liveCategoryShareRing.style.background = `conic-gradient(${segments.join(",")})`;

  const legendItems = top.map((entry, index) => {
    const row = document.createElement("div");
    row.className = "live-donut-legend-row";

    const left = document.createElement("span");
    left.className = "live-donut-legend-left";

    const swatch = document.createElement("span");
    swatch.className = "live-donut-swatch";
    swatch.style.background = palette[index % palette.length];

    const name = document.createElement("span");
    name.className = "live-donut-label";
    name.textContent = entry.name;

    left.appendChild(swatch);
    left.appendChild(name);

    const value = document.createElement("strong");
    value.className = "live-donut-value";
    value.textContent = `${((toNumber(entry.total) / total) * 100).toFixed(1)}%`;

    row.appendChild(left);
    row.appendChild(value);
    return row;
  });

  elements.liveCategoryShareLegend.replaceChildren(...legendItems);
  elements.liveCategoryShareNote.textContent =
    metricField === "activity"
      ? "Participación calculada con actividad (vistas + descargas) por dependencia."
      : "Participación calculada con el volumen de filas por dependencia.";
}

function buildCategoryLiveTotals(items, metricField, { limit = 6 } = {}) {
  const grouped = new Map();

  items.forEach((item) => {
    const dataset = getDatasetConfig(item.dataset_id);
    const cachedOverview = state.overviewCache.get(item.dataset_id);
    const dependency = resolveDatasetDependency(
      dataset || {
        datasetId: item.dataset_id,
        category: item.category,
        dependency: item.dependency,
      },
      cachedOverview || {
        category: item.category,
        dependency: item.dependency,
      }
    );
    const value = toNumber(item[metricField]);
    grouped.set(dependency, (grouped.get(dependency) || 0) + value);
  });

  const sorted = Array.from(grouped.entries())
    .map(([name, total]) => ({ name, total }))
    .sort((a, b) => b.total - a.total)
    .filter((entry) => entry.total > 0);

  if (typeof limit === "number") {
    return sorted.slice(0, limit);
  }

  return sorted;
}

function createLiveKpiCard(metric) {
  const card = document.createElement("article");
  card.className = "live-kpi-card";
  card.innerHTML = `
    <span class="live-kpi-label">${escapeHtml(metric.label)}</span>
    <strong class="live-kpi-value">${escapeHtml(metric.value)}</strong>
    <span class="live-kpi-subtitle">${escapeHtml(metric.subtitle || "")}</span>
  `;

  if (metric.delta) {
    const delta = document.createElement("span");
    delta.className = "live-kpi-delta";
    delta.textContent = metric.delta;
    card.appendChild(delta);
  }

  return card;
}

function renderLiveRankingList(container, items, metricField, metricLabel) {
  const sorted = [...items]
    .map((item) => ({
      ...item,
      __metric: toNumber(item[metricField]),
      __name: item.name || item.title || item.dataset_id,
    }))
    .sort((left, right) => right.__metric - left.__metric)
    .slice(0, 6);

  if (!sorted.length || sorted.every((item) => item.__metric <= 0)) {
    const emptyState = document.createElement("div");
    emptyState.className = "empty-state";
    emptyState.textContent = `Sin ${metricLabel} registradas todavía.`;
    container.replaceChildren(emptyState);
    return;
  }

  const maxValue = sorted[0].__metric || 1;

  container.replaceChildren(
    ...sorted.map((item, index) => {
      const row = document.createElement("article");
      row.className = "live-ranking-row";
      const width = Math.max(6, (item.__metric / maxValue) * 100);
      row.innerHTML = `
        <div class="live-ranking-topline">
          <span class="live-ranking-name" title="${escapeHtml(item.__name)}">${index + 1}. ${escapeHtml(item.__name)}</span>
          <strong>${formatNumber(item.__metric)}</strong>
        </div>
        <div class="live-ranking-track">
          <div class="live-ranking-fill" style="width:${width}%"></div>
        </div>
      `;
      return row;
    })
  );
}

function renderDatasetLiveMonitor() {
  if (!elements.datasetLiveKpis || !state.overview) {
    return;
  }

  const datasetId = state.overview.dataset_id;
  const views = toNumber(state.overview.view_count);
  const downloads = toNumber(state.overview.download_count);
  const rows = toNumber(state.overview.total_rows);
  const conversion = views > 0 ? (downloads / views) * 100 : 0;

  const rankingSource = state.catalogLiveItems?.length
    ? state.catalogLiveItems
    : catalogDatasets.map((dataset) => {
        const cached = state.overviewCache.get(dataset.datasetId) || {};
        return {
          dataset_id: dataset.datasetId,
          name: cached.name || dataset.name,
          view_count: toNumber(cached.view_count),
          download_count: toNumber(cached.download_count),
        };
      });

  const viewsRanking = [...rankingSource].sort((left, right) => toNumber(right.view_count) - toNumber(left.view_count));
  const downloadsRanking = [...rankingSource].sort((left, right) => toNumber(right.download_count) - toNumber(left.download_count));

  const viewIndex = viewsRanking.findIndex((item) => item.dataset_id === datasetId);
  const downloadIndex = downloadsRanking.findIndex((item) => item.dataset_id === datasetId);
  const viewRank = viewIndex >= 0 ? viewIndex + 1 : viewsRanking.length;
  const downloadRank = downloadIndex >= 0 ? downloadIndex + 1 : downloadsRanking.length;

  const maxViews = toNumber(viewsRanking[0]?.view_count);
  const maxDownloads = toNumber(downloadsRanking[0]?.download_count);
  const viewPct = maxViews > 0 ? Math.min(100, (views / maxViews) * 100) : 0;
  const downloadPct = maxDownloads > 0 ? Math.min(100, (downloads / maxDownloads) * 100) : 0;

  elements.datasetLiveKpis.replaceChildren(
    ...[
      {
        label: "Visualizaciones",
        value: formatNumber(views),
        subtitle: `Puesto ${viewRank} de ${Math.max(viewsRanking.length, 1)}`,
      },
      {
        label: "Descargas",
        value: formatNumber(downloads),
        subtitle: `Puesto ${downloadRank} de ${Math.max(downloadsRanking.length, 1)}`,
      },
      {
        label: "Filas del dataset",
        value: formatNumber(rows),
        subtitle: "Base completa disponible para exportación",
      },
      {
        label: "Tasa descarga / vista",
        value: `${formatNumber(conversion)}%`,
        subtitle: "Conversión estimada sobre métricas públicas",
      },
    ].map(createLiveKpiCard)
  );

  if (elements.datasetLiveViewProgress) {
    elements.datasetLiveViewProgress.style.width = `${Math.max(6, viewPct)}%`;
  }

  if (elements.datasetLiveDownloadProgress) {
    elements.datasetLiveDownloadProgress.style.width = `${Math.max(6, downloadPct)}%`;
  }

  if (elements.datasetLiveViewRank) {
    elements.datasetLiveViewRank.textContent = `Puesto ${viewRank}/${Math.max(viewsRanking.length, 1)}`;
  }

  if (elements.datasetLiveDownloadRank) {
    elements.datasetLiveDownloadRank.textContent = `Puesto ${downloadRank}/${Math.max(downloadsRanking.length, 1)}`;
  }

  if (elements.datasetLiveLastUpdated) {
    const snapshotDate = state.datasetLiveLastUpdatedAt || state.liveLastUpdatedAt || new Date();
    elements.datasetLiveLastUpdated.textContent = `Actualizado ${formatDateTime(snapshotDate)} · auto cada 45s`;
  }
}

function createMetricCard(metric) {
  const fragment = elements.metricTemplate.content.cloneNode(true);
  const card = fragment.querySelector(".metric-card");
  fragment.querySelector(".metric-label").textContent = metric.label;
  fragment.querySelector(".metric-value").textContent = metric.value;
  fragment.querySelector(".metric-subtitle").textContent = metric.subtitle;

  if (metric.delta) {
    const badge = document.createElement("span");
    const direction = metric.delta.direction || "flat";
    badge.className = `metric-delta ${direction}`;
    const arrow = direction === "up" ? "▲" : direction === "down" ? "▼" : "■";
    badge.textContent = `${arrow} ${metric.delta.label}`;
    card.insertBefore(badge, card.querySelector(".metric-sparkline"));
  }

  const sparkContainer = fragment.querySelector(".metric-sparkline");
  if (sparkContainer && Array.isArray(metric.sparkline) && metric.sparkline.length >= 2) {
    sparkContainer.appendChild(buildSparkline(metric.sparkline));
  }

  return fragment;
}

function buildSparkline(values) {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 100 28");
  svg.setAttribute("preserveAspectRatio", "none");

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const step = values.length > 1 ? 100 / (values.length - 1) : 100;

  const points = values.map((value, index) => {
    const x = index * step;
    const y = 26 - ((value - min) / range) * 24;
    return [x, y];
  });

  const path = document.createElementNS(svgNS, "path");
  path.setAttribute(
    "d",
    points.map((p, i) => (i === 0 ? `M ${p[0]} ${p[1]}` : `L ${p[0]} ${p[1]}`)).join(" ")
  );
  path.setAttribute("class", "spark-line");
  const area = document.createElementNS(svgNS, "path");
  area.setAttribute(
    "d",
    `${points.map((p, i) => (i === 0 ? `M ${p[0]} ${p[1]}` : `L ${p[0]} ${p[1]}`)).join(" ")} L 100 28 L 0 28 Z`
  );
  area.setAttribute("class", "spark-area");
  svg.appendChild(area);
  svg.appendChild(path);

  const last = points[points.length - 1];
  const dot = document.createElementNS(svgNS, "circle");
  dot.setAttribute("cx", String(last[0]));
  dot.setAttribute("cy", String(last[1]));
  dot.setAttribute("r", "2");
  svg.appendChild(dot);

  return svg;
}

function createCardChip(text) {
  const chip = document.createElement("span");
  chip.className = "dataset-chip";
  chip.textContent = text;
  return chip;
}

function createInfoDefinitionRow(label, value) {
  const row = document.createElement("div");
  row.className = "info-list-row";
  row.innerHTML = `<strong>${escapeHtml(label)}</strong><span>${escapeHtml(formatInfoValue(value))}</span>`;
  return row;
}

function createInfoBullet(text) {
  const item = document.createElement("li");
  item.textContent = text;
  return item;
}

function populateSelectors() {
  const config = getDatasetConfig();
  const dimensions = resolveDimensionFields(config);
  const measures = resolveMeasureFields(config);
  const safeDimensions = dimensions.length ? dimensions : [state.overview.columns[0]?.field_name].filter(Boolean);

  if (!safeDimensions.includes(state.dimension)) {
    state.dimension = safeDimensions[0] || state.overview.columns[0]?.field_name || null;
  }

  if (state.measure !== "__count__" && !measures.includes(state.measure)) {
    state.measure = "__count__";
  }

  elements.dimensionField.replaceChildren(
    ...safeDimensions.map((field) => createOption(field, fieldLabel(field), field === state.dimension))
  );

  const measureOptions = [
    createOption("__count__", "Cantidad de registros", state.measure === "__count__"),
    ...measures.map((field) => createOption(field, fieldLabel(field), field === state.measure)),
  ];
  elements.measureField.replaceChildren(...measureOptions);
}

function createOption(value, label, selected) {
  const option = document.createElement("option");
  option.value = String(value);
  option.textContent = label;
  option.selected = selected;
  return option;
}

function renderDownloadActions() {
  const datasetId = state.overview.dataset_id;
  const links = [
    ["Descargar base completa en Excel", `/api/dataset/export/full.xlsx?dataset_id=${encodeURIComponent(datasetId)}`],
    ["Descargar visualizaciones y descargas", `/api/dataset/export/activity.xlsx?dataset_id=${encodeURIComponent(datasetId)}`],
  ];

  elements.downloadActions.replaceChildren(
    ...links.map(([label, href]) => {
      const anchor = document.createElement("a");
      anchor.className = "download-link";
      anchor.href = href;
      anchor.innerHTML = `<span>${label}</span><span>Excel</span>`;
      return anchor;
    })
  );
}

function renderQueryStatus() {
  if (state.overview.query_requires_app_token) {
    elements.queryNote.textContent = "La ruta /api/dataset/query queda lista, pero Socrata exige SOCRATA_APP_TOKEN para usar query.json en vivo.";
    return;
  }

  elements.queryNote.textContent = "La ruta /api/dataset/query está disponible sin restricciones adicionales.";
}

function renderSampleNote() {
  const config = getDatasetConfig();
  if (config?.useFullDataset) {
    elements.sampleNote.textContent = `Se cargó el dataset completo con ${formatNumber(state.rows.length)} registros para este tablero.`;
    return;
  }

  const temporalLabel = state.temporal ? fieldLabel(state.temporal) : "sin orden temporal";
  elements.sampleNote.textContent = `Se cargaron ${formatNumber(state.rows.length)} registros y se ordenaron por ${temporalLabel}. Las barras se calculan sobre esta muestra.`;
}

function renderDashboardPanels() {
  renderAggregates();
  renderDonutChart();
  renderSecondaryChart();
  renderTrendChart();
  renderHeatmap();
  renderTemporalKpis();
  renderRowsTable();
  renderSampleNote();
  renderMapSection();
  syncDashboardLayout();
}

/**
 * If a temporal field is available in the loaded rows, append a KPI card with
 * the latest period value, period-over-period delta and a sparkline of the
 * full series. Idempotent: removes any previously injected card before adding.
 */
function renderTemporalKpis() {
  const grid = elements.metricsGrid;
  if (!grid) {
    return;
  }
  grid.querySelectorAll("[data-temporal-kpi]").forEach((node) => node.remove());

  const temporal = resolveTrendField() || state.temporal;
  if (!temporal) {
    return;
  }

  const series = aggregateTemporalRows(state.rows, temporal, state.measure);
  if (series.length < 2) {
    return;
  }

  const values = series.map((point) => point.value);
  const lastPoint = series[series.length - 1];
  const prevPoint = series[series.length - 2];
  const lastLabel = formatTemporalKpiPointLabel(lastPoint.label, temporal);
  const prevLabel = formatTemporalKpiPointLabel(prevPoint.label, temporal);
  const delta = lastPoint.value - prevPoint.value;
  const pct = prevPoint.value !== 0 ? (delta / prevPoint.value) * 100 : null;
  const direction = delta > 0 ? "up" : delta < 0 ? "down" : "flat";
  const deltaLabel = pct != null
    ? `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}% vs periodo anterior (${prevLabel})`
    : `${formatMeasure(delta, state.measure)} vs periodo anterior (${prevLabel})`;

  const measureLabel = state.measure === "__count__" ? "Registros" : fieldLabel(state.measure);
  const fragment = createMetricCard({
    label: `${measureLabel} del ultimo periodo`,
    value: formatMeasure(lastPoint.value, state.measure),
    subtitle: `${fieldLabel(temporal)}: ${lastLabel} · Serie historica de ${series.length} periodos`,
    delta: { direction, label: deltaLabel },
    sparkline: values,
  });

  // The fragment's root <article> is what we want to tag.
  const article = fragment.querySelector(".metric-card");
  if (article) {
    article.dataset.temporalKpi = "true";
  }
  grid.appendChild(fragment);
}

function formatTemporalKpiPointLabel(label, temporalField) {
  const raw = String(label || "").trim();
  if (!raw) {
    return "--";
  }

  if (/(^|_)(a_o|ano|year|vigencia)($|_)/i.test(temporalField)) {
    const year = Number(raw.replace(/\./g, ""));
    if (Number.isFinite(year) && year >= 1800 && year <= 3000) {
      return String(Math.trunc(year));
    }
  }

  // Evitar reinterpretar fechas ambiguas con formato local dd/mm/yyyy.
  if (/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(raw)) {
    return raw;
  }

  const timestamp = Date.parse(raw);
  if (Number.isFinite(timestamp)) {
    return new Intl.DateTimeFormat("es-CO", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(timestamp));
  }

  return raw;
}

function syncDashboardLayout() {
  const optionalPanels = [elements.secondaryChartSection, elements.trendChartSection];
  const visiblePanels = optionalPanels.filter((panel) => !panel.classList.contains("hidden"));

  optionalPanels.forEach((panel) => panel.classList.remove("panel-full"));

  if (visiblePanels.length === 1) {
    visiblePanels[0].classList.add("panel-full");
  }
}

function updateToolbarLinks(datasetId) {
  const links = [
    [elements.infoLink, "info"],
    [elements.dashboardLink, "dashboard"],
    [elements.downloadsLink, "downloads"],
  ];

  links.forEach(([element, view]) => {
    element.href = buildDatasetUrl(datasetId, view);
    element.classList.toggle("active", PAGE_VIEW === view);
    if (PAGE_VIEW === view) {
      element.setAttribute("aria-current", "page");
    } else {
      element.removeAttribute("aria-current");
    }
  });
}

function applyDatasetView() {
  elements.viewPanels.forEach((panel) => {
    panel.classList.toggle("hidden", panel.dataset.pageView !== PAGE_VIEW);
  });

  if (PAGE_VIEW === "dashboard") {
    scheduleMapRefresh();
  }
}

function pageViewNeedsRows() {
  return PAGE_VIEW === "dashboard";
}

function renderAggregates() {
  const rows = state.rows;
  const dimension = state.dimension;
  const measure = state.measure;
  const aggregates = aggregateRows(rows, dimension, measure).slice(0, 8);

  elements.chartNote.textContent = `${fieldLabel(dimension)} vs ${measure === "__count__" ? "Cantidad de registros" : fieldLabel(measure)}`;

  if (!aggregates.length) {
    elements.chartBars.replaceChildren();
    elements.chartEmpty.classList.remove("hidden");
    return;
  }

  elements.chartEmpty.classList.add("hidden");
  renderBarRows(elements.chartBars, aggregates, measure);
}

function renderSecondaryChart() {
  const dimension = resolveSecondaryDimension();
  if (!dimension) {
    elements.secondaryChartSection.classList.add("hidden");
    elements.secondaryChartBars.replaceChildren();
    elements.secondaryChartEmpty.classList.add("hidden");
    return;
  }

  const aggregates = aggregateRows(state.rows, dimension, state.measure).slice(0, 6);
  elements.secondaryChartSection.classList.remove("hidden");
  elements.secondaryChartTitle.textContent = `Cruce complementario por ${fieldLabel(dimension)}`;
  elements.secondaryChartNote.textContent = `${fieldLabel(dimension)} vs ${
    state.measure === "__count__" ? "Cantidad de registros" : fieldLabel(state.measure)
  }`;

  if (!aggregates.length) {
    elements.secondaryChartBars.replaceChildren();
    elements.secondaryChartEmpty.classList.remove("hidden");
    return;
  }

  elements.secondaryChartEmpty.classList.add("hidden");
  renderBarRows(elements.secondaryChartBars, aggregates, state.measure);
}

function renderTrendChart() {
  const temporalField = resolveTrendField();
  if (!temporalField) {
    elements.trendChartSection.classList.add("hidden");
    elements.trendChartBars.replaceChildren();
    elements.trendChartEmpty.classList.add("hidden");
    return;
  }

  const aggregates = aggregateTemporalRows(state.rows, temporalField, state.measure).slice(-8);
  if (aggregates.length < 2) {
    elements.trendChartSection.classList.add("hidden");
    elements.trendChartBars.replaceChildren();
    elements.trendChartEmpty.classList.add("hidden");
    return;
  }

  elements.trendChartSection.classList.remove("hidden");
  elements.trendChartTitle.textContent = `Evolución por ${fieldLabel(temporalField)}`;
  elements.trendChartNote.textContent = `${fieldLabel(temporalField)} vs ${
    state.measure === "__count__" ? "Cantidad de registros" : fieldLabel(state.measure)
  }`;
  elements.trendChartEmpty.classList.add("hidden");
  renderBarRows(elements.trendChartBars, aggregates, state.measure);
}

function renderBarRows(container, items, measure) {
  const maxValue = items[0]?.value || 1;

  container.replaceChildren(
    ...items.map((item) => {
      const row = document.createElement("article");
      row.className = "bar-row";
      const width = Math.max(4, (item.value / maxValue) * 100);
      row.innerHTML = `
        <div class="bar-topline">
          <span class="bar-label">${escapeHtml(item.label)}</span>
          <strong>${formatMeasure(item.value, measure)}</strong>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${width}%"></div>
        </div>
      `;
      return row;
    })
  );
}

/* --- Donut chart (top categories as proportions) --- */

const DONUT_PALETTE = [
  "#2563eb",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#14b8a6",
  "#f43f5e",
];

function renderDonutChart() {
  const wrapper = elements.chartDonutWrapper;
  if (!wrapper) {
    return;
  }
  const aggregates = aggregateRows(state.rows, state.dimension, state.measure).slice(0, 6);
  if (aggregates.length < 2) {
    wrapper.classList.add("hidden");
    return;
  }

  const total = aggregates.reduce((sum, item) => sum + item.value, 0);
  if (!total) {
    wrapper.classList.add("hidden");
    return;
  }

  wrapper.classList.remove("hidden");

  const segments = [];
  let cursor = 0;
  aggregates.forEach((item, index) => {
    const slice = (item.value / total) * 360;
    const start = cursor;
    const end = cursor + slice;
    segments.push({ ...item, color: DONUT_PALETTE[index % DONUT_PALETTE.length], pct: item.value / total, start, end });
    cursor = end;
  });

  const gradient = segments
    .map((seg) => `${seg.color} ${seg.start.toFixed(2)}deg ${seg.end.toFixed(2)}deg`)
    .join(", ");
  elements.chartDonut.style.background = `conic-gradient(${gradient})`;
  elements.chartDonut.innerHTML = `<div class="donut-center"><span>Total</span><strong>${formatMeasure(total, state.measure)}</strong></div>`;

  elements.chartDonutLegend.replaceChildren(
    ...segments.map((seg) => {
      const li = document.createElement("li");
      li.innerHTML = `
        <span class="swatch" style="background:${seg.color}"></span>
        <span class="legend-label" title="${escapeHtml(seg.label)}">${escapeHtml(seg.label)}</span>
        <span class="legend-value">${(seg.pct * 100).toFixed(1)}%</span>
      `;
      return li;
    })
  );
}

/* --- Heatmap (dimension x temporal) --- */

function renderHeatmap() {
  const section = elements.heatmapSection;
  if (!section) {
    return;
  }
  const dimension = resolveSecondaryDimension() || state.dimension;
  const temporal = resolveTrendField() || state.temporal;
  if (!dimension || !temporal || dimension === temporal) {
    section.classList.add("hidden");
    return;
  }

  // Build matrix: row = dimension value, col = temporal label.
  const rowTotals = new Map();
  const colTotals = new Map();
  const cells = new Map();
  state.rows.forEach((row) => {
    const rowKey = extractDisplayValue(row[dimension]);
    const colKey = extractDisplayValue(row[temporal]);
    if (!rowKey || !colKey) {
      return;
    }
    const increment = state.measure === "__count__" ? 1 : toNumber(row[state.measure]);
    if (!increment) {
      return;
    }
    const cellKey = `${rowKey}\u0000${colKey}`;
    cells.set(cellKey, (cells.get(cellKey) || 0) + increment);
    rowTotals.set(rowKey, (rowTotals.get(rowKey) || 0) + increment);
    colTotals.set(colKey, (colTotals.get(colKey) || 0) + increment);
  });

  if (cells.size < 4 || rowTotals.size < 2 || colTotals.size < 2) {
    section.classList.add("hidden");
    return;
  }

  const topRows = Array.from(rowTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([k]) => k);
  const topCols = Array.from(colTotals.entries())
    .sort((a, b) => compareTemporalLabels(a[0], b[0], temporal))
    .slice(-12)
    .map(([k]) => k);

  let maxCell = 0;
  topRows.forEach((r) => {
    topCols.forEach((c) => {
      const v = cells.get(`${r}\u0000${c}`) || 0;
      if (v > maxCell) {
        maxCell = v;
      }
    });
  });

  if (!maxCell) {
    section.classList.add("hidden");
    return;
  }

  section.classList.remove("hidden");
  elements.heatmapTitle.textContent = `Intensidad: ${fieldLabel(dimension)} por ${fieldLabel(temporal)}`;
  elements.heatmapNote.textContent = `${state.measure === "__count__" ? "Cantidad de registros" : fieldLabel(state.measure)} en cada cruce`;
  elements.heatmapEmpty.classList.add("hidden");

  const grid = elements.heatmapGrid;
  grid.style.gridTemplateColumns = `minmax(140px, max-content) repeat(${topCols.length}, minmax(48px, 1fr))`;
  const nodes = [];

  // Header row: empty corner + temporal labels.
  const corner = document.createElement("div");
  corner.className = "heatmap-cell is-header";
  corner.textContent = "";
  nodes.push(corner);
  topCols.forEach((c) => {
    const head = document.createElement("div");
    head.className = "heatmap-cell is-header";
    head.textContent = c;
    nodes.push(head);
  });

  // Body rows.
  topRows.forEach((r) => {
    const label = document.createElement("div");
    label.className = "heatmap-cell is-header";
    label.style.justifySelf = "start";
    label.style.textTransform = "none";
    label.textContent = r;
    label.title = r;
    nodes.push(label);
    topCols.forEach((c) => {
      const value = cells.get(`${r}\u0000${c}`) || 0;
      const cell = document.createElement("div");
      cell.className = "heatmap-cell" + (value ? "" : " is-zero");
      const intensity = value ? value / maxCell : 0;
      cell.style.setProperty("--heat", intensity.toFixed(3));
      cell.title = `${r} · ${c}: ${formatMeasure(value, state.measure)}`;
      cell.textContent = value ? formatMeasure(value, state.measure) : "";
      nodes.push(cell);
    });
  });

  grid.replaceChildren(...nodes);
}

function aggregateRows(rows, dimension, measure) {
  const groups = new Map();

  rows.forEach((row) => {
    const rawKey = row[dimension];
    const key = extractDisplayValue(rawKey) || "No definido";
    const current = groups.get(key) || 0;
    const increment = measure === "__count__" ? 1 : toNumber(row[measure]);
    groups.set(key, current + increment);
  });

  return Array.from(groups.entries())
    .map(([label, value]) => ({ label, value }))
    .filter((item) => item.value > 0)
    .sort((left, right) => right.value - left.value);
}

function aggregateTemporalRows(rows, temporalField, measure) {
  const groups = new Map();

  rows.forEach((row) => {
    const label = extractDisplayValue(row[temporalField]);
    if (!label) {
      return;
    }

    const increment = measure === "__count__" ? 1 : toNumber(row[measure]);
    groups.set(label, (groups.get(label) || 0) + increment);
  });

  return Array.from(groups.entries())
    .map(([label, value]) => ({ label, value }))
    .filter((item) => item.value > 0)
    .sort((left, right) => compareTemporalLabels(left.label, right.label, temporalField));
}

function resolveSecondaryDimension() {
  const config = getDatasetConfig();
  const dimensions = resolveDimensionFields(config);
  if (config?.secondaryDimension && dimensions.includes(config.secondaryDimension) && config.secondaryDimension !== state.dimension) {
    return config.secondaryDimension;
  }
  return dimensions.find((field) => field && field !== state.dimension && field !== state.temporal) || null;
}

function resolveTrendField() {
  const config = getDatasetConfig();
  const temporalFields = resolveTemporalFields(config);
  if (config?.trendField && temporalFields.includes(config.trendField)) {
    return config.trendField;
  }

  if (state.temporal && temporalFields.includes(state.temporal)) {
    return state.temporal;
  }

  if (temporalFields.length) {
    return temporalFields[0];
  }

  const availableFields = state.overview?.columns?.map((column) => column.field_name) || [];
  const preferredFields = [
    state.temporal,
    "a_o",
    "ano",
    "fecha",
    "fecha_corte",
    "fecha_reporte_web",
    "fecha_de_publicacion_del",
    "vigencia_de_registro_sanitario",
  ];

  return preferredFields.find((field) => field && availableFields.includes(field)) || null;
}

function compareTemporalLabels(leftLabel, rightLabel, temporalField) {
  const leftSortValue = getTemporalSortValue(leftLabel, temporalField);
  const rightSortValue = getTemporalSortValue(rightLabel, temporalField);

  if (typeof leftSortValue === "number" && typeof rightSortValue === "number") {
    return leftSortValue - rightSortValue;
  }

  return String(leftLabel).localeCompare(String(rightLabel), "es", { numeric: true, sensitivity: "base" });
}

function getTemporalSortValue(label, temporalField) {
  const value = String(label || "").trim();
  if (!value) {
    return null;
  }

  if (/(^|_)(a_o|ano|year|vigencia)($|_)/i.test(temporalField)) {
    const year = Number(value.replace(/\./g, ""));
    if (Number.isFinite(year)) {
      return year;
    }
  }

  const timestamp = Date.parse(value);
  if (Number.isFinite(timestamp)) {
    return timestamp;
  }

  const numeric = Number(value.replace(/\./g, ""));
  if (Number.isFinite(numeric) && /\d/.test(value)) {
    return numeric;
  }

  return value.toLowerCase();
}

function renderRowsTable() {
  const columns = buildTableColumns();

  if (!state.rows.length || !columns.length) {
    elements.rowsHeader.replaceChildren();
    elements.rowsBody.replaceChildren();
    elements.rowsTableShell.classList.add("hidden");
    elements.rowsEmpty.classList.remove("hidden");
    return;
  }

  elements.rowsEmpty.classList.add("hidden");
  elements.rowsTableShell.classList.remove("hidden");

  elements.rowsHeader.replaceChildren(
    ...columns.map((column) => {
      const header = document.createElement("th");
      header.textContent = fieldLabel(column);
      return header;
    })
  );

  elements.rowsBody.replaceChildren(
    ...state.rows.slice(0, 12).map((row) => {
      const tr = document.createElement("tr");
      columns.forEach((column) => {
        const td = document.createElement("td");
        td.appendChild(renderTableCell(row[column], column));
        tr.appendChild(td);
      });
      return tr;
    })
  );
}

function buildTableColumns() {
  const availableFields = state.overview.columns.map((column) => column.field_name);
  const config = getDatasetConfig();
  const selectedColumns = [];

  const addColumn = (fieldName) => {
    if (!fieldName || !availableFields.includes(fieldName) || selectedColumns.includes(fieldName)) {
      return;
    }
    selectedColumns.push(fieldName);
  };

  (config?.tablePriority || []).forEach(addColumn);
  addColumn(state.dimension);
  addColumn(state.measure === "__count__" ? state.overview.visualization_hints.default_measure : state.measure);
  addColumn(state.temporal);
  availableFields.forEach(addColumn);

  return selectedColumns.slice(0, 7);
}

function renderMapSection() {
  const config = getDatasetConfig();
  if (!config?.supportsMap) {
    hideMapSection();
    return;
  }

  const mapMeta = buildMapMeta(config);
  state.mapMeta = mapMeta;

  elements.mapSection.classList.remove("hidden");

  if (state.mapError) {
    renderMapUnavailable(state.mapError);
    return;
  }

  if (!state.mapGeoJson) {
    renderMapUnavailable("No fue posible cargar la geometría municipal de Risaralda.");
    return;
  }

  if (typeof window.ol === "undefined") {
    renderMapUnavailable("No fue posible inicializar la librería del mapa interactivo.");
    return;
  }

  if (!mapMeta.joinField) {
    renderMapUnavailable("Esta base no expone una llave municipal utilizable para el croquis.");
    return;
  }

  syncMapControls(mapMeta.filterDefs);

  const mapData = buildMapRows(state.rows, mapMeta);
  const mapPointRows = mapMeta.pointMode ? buildMapPointRows(state.rows, mapMeta) : [];
  state.mapRows = mapData.rows;
  state.mapPointRows = mapPointRows;
  state.mapDepartmentRow = mapData.departmentRow;
  if (!state.mapRows.some((row) => row.joinKey === state.selectedMapEntity)) {
    state.selectedMapEntity = null;
    state.selectedMapPointId = null;
    state.mapLastFocusedEntity = null;
    hideMapPointPopup();
  }

  elements.mapEmpty.classList.toggle("hidden", state.mapRows.length > 0);
  if (!state.mapRows.length) {
    state.mapLastFocusedEntity = null;
    hideMapPointPopup();
    elements.mapStatus.textContent = "No hay coincidencias geográficas con los filtros actuales.";
  } else {
    renderMapStatus(mapData.departmentRow, mapMeta, mapData.rows);
  }
  if (!mapMeta.pointMode || !state.selectedMapEntity) {
    hideMapPointPopup();
  }
  renderMapSummary(mapData.rows, mapMeta);
  renderMapTable(mapData.rows, mapMeta);
  renderRisaraldaMap(mapData.rows, mapMeta);
  scheduleMapRefresh();
}

function hideMapSection() {
  elements.mapSection.classList.add("hidden");
  elements.mapEmpty.classList.add("hidden");
  elements.mapControls.classList.add("hidden");
  elements.mapStatus.textContent = "";
  elements.mapActiveCount.textContent = "--";
  elements.mapMaxValue.textContent = "--";
  elements.mapTopEntity.textContent = "--";
  elements.mapTableHeader.replaceChildren();
  elements.mapTableBody.replaceChildren();
  state.mapPointRows = [];
  state.mapDepartmentRow = null;
  state.selectedMapPointId = null;
  state.mapLastFocusedEntity = null;
  hideMapPointPopup();
  elements.mapTableShell?.classList.remove("is-point-detail");
  if (state.mapPointSource) {
    state.mapPointSource.clear(true);
  }
}

function renderMapUnavailable(message) {
  elements.mapControls.classList.add("hidden");
  elements.mapEmpty.classList.remove("hidden");
  elements.mapStatus.textContent = message;
  elements.mapActiveCount.textContent = "--";
  elements.mapMaxValue.textContent = "--";
  elements.mapTopEntity.textContent = "--";
  elements.mapTableHeader.replaceChildren();
  elements.mapTableBody.replaceChildren();
  state.mapPointRows = [];
  state.mapDepartmentRow = null;
  state.selectedMapPointId = null;
  state.mapLastFocusedEntity = null;
  hideMapPointPopup();
  elements.mapTableShell?.classList.remove("is-point-detail");
  if (state.mapPointSource) {
    state.mapPointSource.clear(true);
  }
}

function buildMapMeta(config) {
  const availableFields = state.overview.columns.map((column) => column.field_name);
  const joinField = (config.mapJoinFields || []).find((field) => availableFields.includes(field)) || null;
  const valueField = resolveMapValueField(config, availableFields);
  const filterDefs = buildMapFilterDefinitions(config, availableFields);
  const pointField = config.mapPointField && availableFields.includes(config.mapPointField) ? config.mapPointField : null;
  const pointLabelField = config.mapPointLabelField && availableFields.includes(config.mapPointLabelField)
    ? config.mapPointLabelField
    : null;
  const pointAddressFields = (config.mapPointAddressFields || []).filter((field) => availableFields.includes(field));
  const pointTableFields = (config.mapPointTableFields || []).filter((field) => availableFields.includes(field));

  return {
    joinField,
    joinLabel: config.mapEntityLabel || "Municipio",
    valueField,
    valueLabel: valueField === "__count__" ? "Registros" : fieldLabel(valueField),
    filterDefs,
    pointMode: Boolean(pointField),
    pointField,
    pointLabelField,
    pointAddressFields,
    pointTableFields,
  };
}

function resolveMapValueField(config, availableFields) {
  if (state.measure && state.measure !== "__count__" && availableFields.includes(state.measure)) {
    return state.measure;
  }

  if (config.mapValueField && availableFields.includes(config.mapValueField)) {
    return config.mapValueField;
  }

  const fallbackMeasure = state.overview.visualization_hints.measures.find((field) => availableFields.includes(field));
  return fallbackMeasure || "__count__";
}

function buildMapFilterDefinitions(config, availableFields) {
  const definitions = (config.mapFilters || []).filter((definition) => availableFields.includes(definition.field));
  if (!definitions.length) {
    return [];
  }

  const [firstDefinition, secondDefinition] = definitions;
  const firstOptions = sortMapFilterOptions(uniqueValues(state.rows, firstDefinition.field), firstDefinition.sort);
  if (!firstOptions.length) {
    return [];
  }

  const resolvedFirstValue = resolveDefaultFilterValue(firstDefinition, firstOptions, state.mapIndicator);
  const filterDefinitions = [
    {
      ...firstDefinition,
      options: firstOptions,
    },
  ];

  if (!secondDefinition) {
    return filterDefinitions;
  }

  const secondRows = state.rows.filter(
    (row) => String(row[firstDefinition.field] || "") === String(resolvedFirstValue || "")
  );
  const secondOptions = sortMapFilterOptions(uniqueValues(secondRows, secondDefinition.field), secondDefinition.sort);
  if (!secondOptions.length) {
    return filterDefinitions;
  }

  filterDefinitions.push({
    ...secondDefinition,
    options: secondOptions,
  });

  return filterDefinitions;
}

function sortMapFilterOptions(options, sortMode) {
  const sortedOptions = [...options];
  if (sortMode === "desc-numeric") {
    sortedOptions.sort((left, right) => Number(right) - Number(left));
    return sortedOptions;
  }

  sortedOptions.sort((left, right) => left.localeCompare(right, "es"));
  return sortedOptions;
}

function resolveDefaultFilterValue(definition, options, currentValue) {
  if (options.includes(currentValue)) {
    return currentValue;
  }

  if (definition.defaultValue && options.includes(definition.defaultValue)) {
    return definition.defaultValue;
  }

  return options[0] || "";
}

function rowMatchesMapFilters(row, mapMeta) {
  const [firstFilter, secondFilter] = mapMeta.filterDefs;
  const firstMatches = !firstFilter || String(row[firstFilter.field] || "") === String(state.mapIndicator || "");
  const secondMatches = !secondFilter || String(row[secondFilter.field] || "") === String(state.mapYear || "");
  return firstMatches && secondMatches;
}

function syncMapControls(filterDefs) {
  const [firstFilter, secondFilter] = filterDefs;
  const hasFilters = filterDefs.length > 0;
  elements.mapControls.classList.toggle("hidden", !hasFilters);

  syncSingleMapFilter({
    definition: firstFilter,
    fieldElement: elements.mapIndicatorField,
    labelElement: elements.mapIndicatorLabel,
    selectElement: elements.mapIndicator,
    selectedValueKey: "mapIndicator",
  });

  syncSingleMapFilter({
    definition: secondFilter,
    fieldElement: elements.mapYearField,
    labelElement: elements.mapYearLabel,
    selectElement: elements.mapYear,
    selectedValueKey: "mapYear",
  });
}

function syncSingleMapFilter({ definition, fieldElement, labelElement, selectElement, selectedValueKey }) {
  if (!definition) {
    fieldElement.classList.add("hidden");
    selectElement.replaceChildren();
    state[selectedValueKey] = "";
    return;
  }

  fieldElement.classList.remove("hidden");
  labelElement.textContent = definition.label;
  const currentValue = state[selectedValueKey];
  const selectedValue = resolveDefaultFilterValue(definition, definition.options, currentValue);
  state[selectedValueKey] = selectedValue;
  selectElement.replaceChildren(
    ...definition.options.map((value) => createOption(value, value, value === selectedValue))
  );
}

function resolveMunicipalityJoinKey(rawValue, row = null) {
  const byDaneCode = resolveMunicipalityJoinKeyFromDane(row);
  if (byDaneCode) {
    return byDaneCode;
  }

  const fallback = normalizeText(rawValue);
  const references = getMunicipalityReferenceEntries();
  if (!references.length) {
    return fallback;
  }

  const candidates = [rawValue, decodePotentialMojibake(rawValue)]
    .map((value) => normalizeMunicipalityCandidate(value))
    .filter(Boolean);

  for (const candidate of candidates) {
    const compactCandidate = compactMunicipalityCandidate(candidate);
    const exact = references.find(
      (entry) =>
        candidate === entry.normalizedName
        || candidate === entry.normalizedJoinKey
        || compactCandidate === entry.compactName
        || compactCandidate === entry.compactJoinKey
    );
    if (exact) {
      return exact.joinKey;
    }
  }

  for (const candidate of candidates) {
    const compactCandidate = compactMunicipalityCandidate(candidate);
    if (!compactCandidate) {
      continue;
    }

    const bestMatch = references.reduce((best, entry) => {
      const distance = Math.min(
        estimateLevenshteinDistance(compactCandidate, entry.compactName),
        estimateLevenshteinDistance(compactCandidate, entry.compactJoinKey)
      );
      if (!best || distance < best.distance) {
        return {
          joinKey: entry.joinKey,
          distance,
        };
      }
      return best;
    }, null);

    const threshold = compactCandidate.length <= 6 ? 1 : 2;
    if (bestMatch && bestMatch.distance <= threshold) {
      return bestMatch.joinKey;
    }
  }

  return fallback;
}

function resolveMunicipalityJoinKeyFromDane(row) {
  const municipalityCode = extractRisaraldaMunicipalityCode(row);
  if (!municipalityCode) {
    return "";
  }
  return RISARALDA_MUNICIPALITY_CODE_MAP[municipalityCode] || "";
}

function extractRisaraldaMunicipalityCode(row) {
  if (!row || typeof row !== "object") {
    return "";
  }

  const candidateFields = [
    "dane",
    "codigo_dane",
    "codigo_divipola",
    "c_digo_divipola_municipio",
    "codigo_municipio",
    "codigodane",
  ];

  for (const field of candidateFields) {
    const value = row[field];
    if (value == null || value === "") {
      continue;
    }

    const digits = String(value).replace(/\D/g, "");
    if (!digits) {
      continue;
    }

    const directMatch = digits.match(/^66\d{3}/);
    if (directMatch?.[0] && RISARALDA_MUNICIPALITY_CODE_MAP[directMatch[0]]) {
      return directMatch[0];
    }

    const embeddedMatch = digits.match(/66\d{3}/);
    if (embeddedMatch?.[0] && RISARALDA_MUNICIPALITY_CODE_MAP[embeddedMatch[0]]) {
      return embeddedMatch[0];
    }
  }

  return "";
}

function resolveMunicipalityDisplayName(joinKey, fallback = "") {
  if (!joinKey) {
    return String(fallback || "").trim();
  }

  const feature = state.mapGeoJson?.features?.find(
    (item) => normalizeText(item?.properties?.join_key || "") === String(joinKey)
  );
  const mapName = String(feature?.properties?.MpNombre || "").trim();
  return mapName || String(fallback || "").trim();
}

function getMunicipalityReferenceEntries() {
  if (!Array.isArray(state.mapGeoJson?.features)) {
    return [];
  }

  return state.mapGeoJson.features
    .map((feature) => {
      const properties = feature?.properties || {};
      const joinKey = normalizeText(properties.join_key || "");
      const name = String(properties.MpNombre || properties.shapeName || properties.name || "").trim();
      const normalizedName = normalizeMunicipalityCandidate(name);
      const normalizedJoinKey = normalizeMunicipalityCandidate(joinKey);
      return {
        joinKey,
        normalizedName,
        normalizedJoinKey,
        compactName: compactMunicipalityCandidate(normalizedName),
        compactJoinKey: compactMunicipalityCandidate(normalizedJoinKey),
      };
    })
    .filter((entry) => entry.joinKey);
}

function decodePotentialMojibake(value) {
  const text = String(value || "").trim();
  if (!text || !/[ÃÂâ√]/.test(text)) {
    return text;
  }

  try {
    return decodeURIComponent(escape(text));
  } catch (error) {
    return text;
  }
}

function normalizeMunicipalityCandidate(value) {
  return normalizeText(value)
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function compactMunicipalityCandidate(value) {
  return String(value || "").replace(/\s+/g, "");
}

function estimateLevenshteinDistance(left, right) {
  const source = String(left || "");
  const target = String(right || "");
  if (source === target) {
    return 0;
  }
  if (!source.length) {
    return target.length;
  }
  if (!target.length) {
    return source.length;
  }

  const distances = Array.from({ length: target.length + 1 }, (_, index) => index);
  for (let sourceIndex = 1; sourceIndex <= source.length; sourceIndex += 1) {
    let previous = sourceIndex - 1;
    distances[0] = sourceIndex;
    for (let targetIndex = 1; targetIndex <= target.length; targetIndex += 1) {
      const current = distances[targetIndex];
      const substitution = source[sourceIndex - 1] === target[targetIndex - 1] ? previous : previous + 1;
      const insertion = distances[targetIndex - 1] + 1;
      const deletion = current + 1;
      distances[targetIndex] = Math.min(substitution, insertion, deletion);
      previous = current;
    }
  }

  return distances[target.length];
}

function buildMapRows(rows, mapMeta) {
  const municipalities = new Map();
  let departmentRow = null;

  rows
    .filter((row) => rowMatchesMapFilters(row, mapMeta))
    .forEach((row) => {
      const rawEntity = extractDisplayValue(row[mapMeta.joinField]) || "No definido";
      const normalizedEntity = normalizeText(rawEntity);
      const resolvedJoinKey = resolveMunicipalityJoinKey(rawEntity, row);
      const joinKey = resolvedJoinKey || normalizedEntity;
      const entity = resolveMunicipalityDisplayName(resolvedJoinKey, rawEntity) || rawEntity;
      const value = mapMeta.valueField === "__count__" ? 1 : toNumber(row[mapMeta.valueField]);

      if (mapMeta.joinField === "entidad" && normalizedEntity === "risaralda") {
        departmentRow = {
          entity,
          value,
          unit: row.unidad_de_medida || "",
        };
        return;
      }

      if (!joinKey) {
        return;
      }

      if (!municipalities.has(joinKey)) {
        municipalities.set(joinKey, {
          entity,
          joinKey,
          value: 0,
          rowCount: 0,
        });
      }

      const aggregate = municipalities.get(joinKey);
      aggregate.value += value;
      aggregate.rowCount += 1;
    });

  return {
    rows: Array.from(municipalities.values()).sort((left, right) => right.value - left.value),
    departmentRow,
  };
}

function buildMapPointRows(rows, mapMeta) {
  if (!mapMeta.pointMode || !mapMeta.pointField || !mapMeta.joinField) {
    return [];
  }

  const points = [];
  const coordinateBuckets = new Map();

  rows
    .filter((row) => rowMatchesMapFilters(row, mapMeta))
    .forEach((row) => {
      const rawEntity = extractDisplayValue(row[mapMeta.joinField]) || "No definido";
      const joinKey = resolveMunicipalityJoinKey(rawEntity, row);
      if (!joinKey) {
        return;
      }
      const entity = resolveMunicipalityDisplayName(joinKey, rawEntity) || rawEntity;

      const label = mapMeta.pointLabelField
        ? extractDisplayValue(row[mapMeta.pointLabelField]) || entity
        : entity;
      const locationSeed = buildMapPointSeed(row, mapMeta, entity, label);
      const geocodeKey =
        row.__mapAddressGeocodeKey
        || buildMapAddressGeocodeKey(joinKey, extractMapAddressCandidate(row, mapMeta.pointAddressFields || []));

      const resolvedCoordinates = resolveMapPointCoordinates(row[mapMeta.pointField], joinKey, locationSeed, geocodeKey);
      if (!resolvedCoordinates) {
        return;
      }
      const coordinates = spreadMapPointCoordinates(joinKey, resolvedCoordinates, coordinateBuckets);
      const pointId = `${joinKey}-${normalizeText(label)}-${coordinates.latitude.toFixed(6)}-${coordinates.longitude.toFixed(6)}`;

      points.push({
        id: pointId,
        joinKey,
        entity,
        label,
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
        row,
      });
    });

  return points;
}

function buildMapPointSeed(row, mapMeta, entity, label) {
  const chunks = [
    label,
    entity,
    extractDisplayValue(row?.direccion),
    extractDisplayValue(row?.direcci_n),
    extractDisplayValue(row?.ips),
    extractDisplayValue(row?.nombre),
    extractDisplayValue(row?.dane),
  ];

  if (mapMeta?.pointField) {
    const pointValue = row?.[mapMeta.pointField];
    if (typeof pointValue === "string") {
      chunks.push(pointValue);
    } else if (pointValue && typeof pointValue === "object" && typeof pointValue.human_address === "string") {
      chunks.push(pointValue.human_address);
    }
  }

  const normalized = chunks
    .map((value) => String(value || "").trim())
    .filter(Boolean)
    .join(" | ");

  return normalized || String(label || entity || "");
}

function resolveMapPointCoordinates(rawValue, joinKey, locationSeed = "", geocodeKey = "") {
  if (!joinKey) {
    return null;
  }

  if (isAmbiguousMapLocation(rawValue)) {
    const cachedAddressCoordinates = resolveCachedAddressCoordinates(geocodeKey, joinKey);
    if (cachedAddressCoordinates) {
      return cachedAddressCoordinates;
    }

    const parsedAddressCoordinates = parseMapCoordinates(rawValue);
    if (parsedAddressCoordinates && isCoordinateInsideMunicipality(joinKey, parsedAddressCoordinates)) {
      return parsedAddressCoordinates;
    }

    return getMunicipalityFallbackCoordinates(joinKey, locationSeed);
  }

  const parsedCoordinates = parseMapCoordinates(rawValue);
  if (parsedCoordinates && isCoordinateInsideMunicipality(joinKey, parsedCoordinates)) {
    return parsedCoordinates;
  }

  const cachedAddressCoordinates = resolveCachedAddressCoordinates(geocodeKey, joinKey);
  if (cachedAddressCoordinates) {
    return cachedAddressCoordinates;
  }

  return getMunicipalityFallbackCoordinates(joinKey, locationSeed);
}

function resolveCachedAddressCoordinates(geocodeKey, joinKey) {
  if (!geocodeKey || !state.mapAddressGeocodeCache.has(geocodeKey)) {
    return null;
  }

  const cached = state.mapAddressGeocodeCache.get(geocodeKey);
  if (!cached || typeof cached !== "object") {
    return null;
  }

  const parsed = sanitizeCoordinatePair(cached.latitude, cached.longitude);
  if (!parsed) {
    return null;
  }

  if (joinKey && !isCoordinateInsideMunicipality(joinKey, parsed)) {
    return null;
  }

  return parsed;
}

function isAmbiguousMapLocation(rawValue) {
  if (!rawValue || typeof rawValue !== "object" || Array.isArray(rawValue)) {
    return false;
  }

  const hasExplicitCoords =
    (Array.isArray(rawValue.coordinates) && rawValue.coordinates.length >= 2)
    || (rawValue.latitude != null && rawValue.longitude != null)
    || (rawValue.lat != null && rawValue.lon != null);

  return !hasExplicitCoords && typeof rawValue.human_address === "string";
}

function parseMapCoordinates(rawValue) {
  if (rawValue == null) {
    return null;
  }

  if (typeof rawValue === "string") {
    return parseCoordinatesFromText(rawValue);
  }

  if (typeof rawValue !== "object") {
    return null;
  }

  if (Array.isArray(rawValue.coordinates) && rawValue.coordinates.length >= 2) {
    return sanitizeCoordinatePair(rawValue.coordinates[1], rawValue.coordinates[0]);
  }

  if (rawValue.latitude != null && rawValue.longitude != null) {
    return sanitizeCoordinatePair(rawValue.latitude, rawValue.longitude);
  }

  if (rawValue.lat != null && rawValue.lon != null) {
    return sanitizeCoordinatePair(rawValue.lat, rawValue.lon);
  }

  if (typeof rawValue.human_address === "string") {
    return parseCoordinatesFromHumanAddress(rawValue.human_address);
  }

  return null;
}

function parseCoordinatesFromText(value) {
  const matches = String(value || "").match(/-?\d+(?:[.,]\d+)?/g);
  if (!matches || matches.length < 2) {
    return null;
  }

  const first = Number(matches[0].replace(",", "."));
  const second = Number(matches[1].replace(",", "."));
  return sanitizeCoordinatePair(first, second);
}

function parseCoordinatesFromHumanAddress(humanAddress) {
  let payload;
  try {
    payload = JSON.parse(humanAddress);
  } catch (error) {
    return null;
  }

  const addressValue = String(payload?.address || "").trim();
  const zipDigits = String(payload?.zip || "").replace(/\D/g, "");

  const fromText = parseCoordinatesFromText(`${addressValue} ${zipDigits}`);
  if (fromText) {
    return fromText;
  }

  const tokens = addressValue.split(/\s+/).map((token) => token.replace(/\D/g, "")).filter(Boolean);
  if (!tokens.length) {
    return null;
  }

  let latitude = null;
  let longitude = null;

  if (tokens.length >= 2 && /^\d{4,6}$/.test(tokens[0]) && /^(75|76)$/.test(tokens[1])) {
    latitude = parseLatitudeFromDigits(tokens[0]);
    longitude = parseLongitudeFromParts(tokens[1], zipDigits);
  } else if (tokens.length >= 2 && /^[45]$/.test(tokens[0]) && /^\d{4,6}$/.test(tokens[1])) {
    latitude = Number(`${tokens[0]}.${tokens[1]}`);
    longitude = parseLongitudeFromParts("75", zipDigits);
  }

  if (latitude == null || longitude == null) {
    return null;
  }

  return sanitizeCoordinatePair(latitude, longitude);
}

function parseLatitudeFromDigits(digits) {
  const cleanDigits = String(digits || "").replace(/\D/g, "");
  if (cleanDigits.length < 4) {
    return null;
  }

  const prefix = cleanDigits[0] === "4" || cleanDigits[0] === "5" ? cleanDigits[0] : "4";
  const suffix = cleanDigits[0] === prefix ? cleanDigits.slice(1) : cleanDigits;
  const parsed = Number(`${prefix}.${suffix}`);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseLongitudeFromParts(integerPart, fractionalPart = "") {
  const integerDigits = String(integerPart || "").replace(/\D/g, "");
  if (!integerDigits) {
    return null;
  }

  const cleanInteger = integerDigits.slice(0, 2);
  const cleanFraction = String(fractionalPart || "").replace(/\D/g, "").slice(0, 6);
  const merged = cleanFraction ? `${cleanInteger}.${cleanFraction}` : cleanInteger;
  const parsed = Number(merged);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  return -Math.abs(parsed);
}

function sanitizeCoordinatePair(firstValue, secondValue) {
  let latitude = Number(firstValue);
  let longitude = Number(secondValue);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null;
  }

  if (Math.abs(latitude) > 20 && Math.abs(longitude) <= 20) {
    const swap = latitude;
    latitude = longitude;
    longitude = swap;
  }

  if (longitude > 0 && longitude >= 70 && longitude <= 80) {
    longitude = -longitude;
  }

  if (latitude < 2 || latitude > 7 || longitude < -80 || longitude > -70) {
    return null;
  }

  return { latitude, longitude };
}

function spreadMapPointCoordinates(joinKey, coordinates, coordinateBuckets) {
  if (!joinKey || !coordinates || !coordinateBuckets) {
    return coordinates;
  }

  const bucketKey = `${joinKey}:${coordinates.latitude.toFixed(5)}:${coordinates.longitude.toFixed(5)}`;
  const sequence = coordinateBuckets.get(bucketKey) || 0;
  coordinateBuckets.set(bucketKey, sequence + 1);

  if (sequence === 0) {
    return coordinates;
  }

  const slotsPerRing = 16;
  const ring = Math.floor((sequence - 1) / slotsPerRing) + 1;
  const slot = (sequence - 1) % slotsPerRing;
  const angle = (Math.PI * 2 * slot) / slotsPerRing;
  const municipalityBounds = getMunicipalityBounds(joinKey);
  const municipalitySpan = municipalityBounds
    ? Math.max(
        municipalityBounds.maxLon - municipalityBounds.minLon,
        municipalityBounds.maxLat - municipalityBounds.minLat
      )
    : 0;
  const baseRadius = Math.min(Math.max(municipalitySpan * 0.018, 0.00055), 0.0026);
  const radialDistance = baseRadius * ring;
  const lonScale = Math.max(Math.abs(Math.cos((coordinates.latitude * Math.PI) / 180)), 0.22);
  const radiusCandidates = [radialDistance, radialDistance * 0.8, radialDistance * 0.6, radialDistance * 0.4, radialDistance * 0.24];

  for (const radius of radiusCandidates) {
    const candidate = {
      latitude: coordinates.latitude + Math.sin(angle) * radius,
      longitude: coordinates.longitude + (Math.cos(angle) * radius) / lonScale,
    };
    if (isCoordinateInsideMunicipality(joinKey, candidate)) {
      return candidate;
    }
  }

  return coordinates;
}

function isCoordinateInsideMunicipality(joinKey, coordinates) {
  if (!joinKey || !coordinates) {
    return false;
  }

  const geometry = getMunicipalityGeometry(joinKey);
  if (!geometry) {
    return false;
  }

  return geometryContainsPoint(geometry, [coordinates.longitude, coordinates.latitude]);
}

function getMunicipalityGeometry(joinKey) {
  return state.mapGeoJson?.features?.find(
    (feature) => String(feature?.properties?.join_key || "") === String(joinKey)
  )?.geometry || null;
}

function getMunicipalityBounds(joinKey) {
  if (!joinKey) {
    return null;
  }

  const cached = state.mapMunicipalityBounds.get(joinKey);
  if (cached) {
    return cached;
  }

  const geometry = getMunicipalityGeometry(joinKey);
  if (!geometry?.coordinates) {
    return null;
  }

  const bounds = {
    minLon: Number.POSITIVE_INFINITY,
    minLat: Number.POSITIVE_INFINITY,
    maxLon: Number.NEGATIVE_INFINITY,
    maxLat: Number.NEGATIVE_INFINITY,
  };
  collectGeoBounds(geometry.coordinates, bounds);
  if (![bounds.minLon, bounds.minLat, bounds.maxLon, bounds.maxLat].every(Number.isFinite)) {
    return null;
  }

  state.mapMunicipalityBounds.set(joinKey, bounds);
  return bounds;
}

function geometryContainsPoint(geometry, point) {
  if (!geometry || !point) {
    return false;
  }

  if (geometry.type === "Polygon") {
    return polygonContainsPoint(geometry.coordinates, point);
  }

  if (geometry.type === "MultiPolygon") {
    return geometry.coordinates.some((polygon) => polygonContainsPoint(polygon, point));
  }

  return false;
}

function polygonContainsPoint(polygonCoordinates, point) {
  if (!Array.isArray(polygonCoordinates) || !polygonCoordinates.length) {
    return false;
  }

  if (!ringContainsPoint(polygonCoordinates[0], point)) {
    return false;
  }

  for (let index = 1; index < polygonCoordinates.length; index += 1) {
    if (ringContainsPoint(polygonCoordinates[index], point)) {
      return false;
    }
  }

  return true;
}

function ringContainsPoint(ringCoordinates, point) {
  if (!Array.isArray(ringCoordinates) || ringCoordinates.length < 3) {
    return false;
  }

  const [x, y] = point;
  let inside = false;

  for (let index = 0, previous = ringCoordinates.length - 1; index < ringCoordinates.length; previous = index, index += 1) {
    const currentNode = ringCoordinates[index];
    const previousNode = ringCoordinates[previous];
    const currentX = Number(currentNode?.[0]);
    const currentY = Number(currentNode?.[1]);
    const previousX = Number(previousNode?.[0]);
    const previousY = Number(previousNode?.[1]);

    if (![currentX, currentY, previousX, previousY].every(Number.isFinite)) {
      continue;
    }

    const crossesLatitude = (currentY > y) !== (previousY > y);
    if (!crossesLatitude) {
      continue;
    }

    const intersectionX = ((previousX - currentX) * (y - currentY)) / ((previousY - currentY) || 1e-12) + currentX;
    if (x < intersectionX) {
      inside = !inside;
    }
  }

  return inside;
}

function getMunicipalityFallbackCoordinates(joinKey, locationSeed = "") {
  if (!joinKey) {
    return null;
  }

  const geometry = getMunicipalityGeometry(joinKey);
  const bounds = getMunicipalityBounds(joinKey);
  if (!geometry || !bounds) {
    return null;
  }

  let center = state.mapMunicipalityCenters.get(joinKey);
  if (!center) {
    center = findMunicipalityInteriorCoordinate(geometry, bounds);
    if (!center) {
      return null;
    }
    state.mapMunicipalityCenters.set(joinKey, center);
  }

  const safeCenter = isCoordinateInsideMunicipality(joinKey, center) ? center : null;

  if (!locationSeed) {
    return safeCenter;
  }

  const seeded = buildAddressSeededCoordinate(joinKey, locationSeed, safeCenter, bounds, geometry);
  if (!seeded) {
    return safeCenter;
  }

  if (isCoordinateInsideMunicipality(joinKey, seeded)) {
    return seeded;
  }

  return safeCenter;
}

function buildAddressSeededCoordinate(joinKey, locationSeed, center, bounds, geometry) {
  if (!joinKey || !locationSeed || !center || !bounds || !geometry) {
    return null;
  }

  const normalizedSeed = normalizeText(locationSeed);
  if (!normalizedSeed) {
    return center;
  }

  const spanLon = Math.max(bounds.maxLon - bounds.minLon, 0.0008);
  const spanLat = Math.max(bounds.maxLat - bounds.minLat, 0.0008);
  const baseRadius = Math.min(Math.max(Math.max(spanLon, spanLat) * 0.24, 0.0012), 0.0105);
  const lonScale = Math.max(Math.abs(Math.cos((center.latitude * Math.PI) / 180)), 0.22);

  const seedValue = hashStringToUint32(`${joinKey}|${normalizedSeed}`);
  let randomState = seedValue;

  const nextRandom = () => {
    randomState = (1664525 * randomState + 1013904223) >>> 0;
    return randomState / 4294967296;
  };

  for (let attempt = 0; attempt < 18; attempt += 1) {
    const angle = nextRandom() * Math.PI * 2;
    const radiusFactor = 0.18 + Math.pow(nextRandom(), 0.72) * 0.82;
    const radius = baseRadius * radiusFactor;

    const candidate = {
      latitude: center.latitude + Math.sin(angle) * radius,
      longitude: center.longitude + (Math.cos(angle) * radius) / lonScale,
    };

    if (geometryContainsPoint(geometry, [candidate.longitude, candidate.latitude])) {
      return candidate;
    }
  }

  return center;
}

function hashStringToUint32(value) {
  let hash = 2166136261;
  const text = String(value || "");
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function collectGeoBounds(coordinates, bounds) {
  if (!Array.isArray(coordinates) || !coordinates.length) {
    return;
  }

  if (typeof coordinates[0] === "number" && typeof coordinates[1] === "number") {
    const [lon, lat] = coordinates;
    bounds.minLon = Math.min(bounds.minLon, lon);
    bounds.maxLon = Math.max(bounds.maxLon, lon);
    bounds.minLat = Math.min(bounds.minLat, lat);
    bounds.maxLat = Math.max(bounds.maxLat, lat);
    return;
  }

  coordinates.forEach((nested) => collectGeoBounds(nested, bounds));
}

function findMunicipalityInteriorCoordinate(geometry, bounds) {
  if (!geometry || !bounds) {
    return null;
  }

  const center = {
    latitude: (bounds.minLat + bounds.maxLat) / 2,
    longitude: (bounds.minLon + bounds.maxLon) / 2,
  };

  const candidates = [
    center,
    {
      latitude: bounds.minLat * 0.65 + bounds.maxLat * 0.35,
      longitude: bounds.minLon * 0.65 + bounds.maxLon * 0.35,
    },
    {
      latitude: bounds.minLat * 0.35 + bounds.maxLat * 0.65,
      longitude: bounds.minLon * 0.35 + bounds.maxLon * 0.65,
    },
  ];

  const outerRings = getGeometryOuterRings(geometry);
  outerRings.forEach((ring) => {
    const averagePoint = averageRingCoordinate(ring);
    if (averagePoint) {
      candidates.push(averagePoint);
    }

    const firstNode = ring.find((node) => Number.isFinite(Number(node?.[0])) && Number.isFinite(Number(node?.[1])));
    if (firstNode) {
      candidates.push({
        latitude: Number(firstNode[1]),
        longitude: Number(firstNode[0]),
      });
    }
  });

  for (const candidate of candidates) {
    if (!candidate) {
      continue;
    }
    if (!Number.isFinite(candidate.latitude) || !Number.isFinite(candidate.longitude)) {
      continue;
    }
    if (geometryContainsPoint(geometry, [candidate.longitude, candidate.latitude])) {
      return candidate;
    }
  }

  const latSpan = bounds.maxLat - bounds.minLat;
  const lonSpan = bounds.maxLon - bounds.minLon;
  if (Number.isFinite(latSpan) && Number.isFinite(lonSpan) && latSpan > 0 && lonSpan > 0) {
    for (let latStep = 1; latStep <= 11; latStep += 1) {
      for (let lonStep = 1; lonStep <= 11; lonStep += 1) {
        const candidate = {
          latitude: bounds.minLat + (latSpan * latStep) / 12,
          longitude: bounds.minLon + (lonSpan * lonStep) / 12,
        };
        if (geometryContainsPoint(geometry, [candidate.longitude, candidate.latitude])) {
          return candidate;
        }
      }
    }
  }

  return center;
}

function getGeometryOuterRings(geometry) {
  if (!geometry) {
    return [];
  }

  if (geometry.type === "Polygon") {
    return Array.isArray(geometry.coordinates?.[0]) ? [geometry.coordinates[0]] : [];
  }

  if (geometry.type === "MultiPolygon") {
    return (geometry.coordinates || [])
      .map((polygon) => polygon?.[0])
      .filter((ring) => Array.isArray(ring));
  }

  return [];
}

function averageRingCoordinate(ringCoordinates) {
  if (!Array.isArray(ringCoordinates) || !ringCoordinates.length) {
    return null;
  }

  let lonSum = 0;
  let latSum = 0;
  let validCount = 0;

  ringCoordinates.forEach((node) => {
    const lon = Number(node?.[0]);
    const lat = Number(node?.[1]);
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) {
      return;
    }
    lonSum += lon;
    latSum += lat;
    validCount += 1;
  });

  if (!validCount) {
    return null;
  }

  return {
    latitude: latSum / validCount,
    longitude: lonSum / validCount,
  };
}

function renderMapStatus(departmentRow, mapMeta, rows) {
  if (!mapMeta) {
    elements.mapStatus.textContent = "";
    return;
  }

  const safeRows = Array.isArray(rows) ? rows : [];
  const activeFilters = [state.mapIndicator, state.mapYear].filter(Boolean).join(" · ");

  if (mapMeta.pointMode) {
    const selectedRow = safeRows.find((row) => row.joinKey === state.selectedMapEntity) || null;
    if (selectedRow) {
      const pointCount = state.mapPointRows.filter((point) => point.joinKey === selectedRow.joinKey).length;
      elements.mapStatus.textContent = `${selectedRow.entity} · ${formatNumber(pointCount)} puntos georreferenciados${activeFilters ? ` · ${activeFilters}` : ""}`;
      return;
    }

    elements.mapStatus.textContent = `Haz clic en un municipio para ver puntos georreferenciados${activeFilters ? ` · ${activeFilters}` : ""}.`;
    return;
  }

  if (departmentRow) {
    const suffix = departmentRow.unit ? ` ${departmentRow.unit}` : "";
    elements.mapStatus.textContent = `${departmentRow.entity} · ${mapMeta.valueLabel}: ${formatNumber(departmentRow.value)}${suffix}${activeFilters ? ` · ${activeFilters}` : ""}`;
    return;
  }

  elements.mapStatus.textContent = `${mapMeta.joinLabel} · ${mapMeta.valueLabel}${activeFilters ? ` · ${activeFilters}` : ""}`;
}

function renderMapSummary(rows, mapMeta) {
  const topRow = rows[0] || null;
  elements.mapActiveCount.textContent = formatNumber(rows.length);
  elements.mapMaxValue.textContent = topRow ? formatMeasure(topRow.value, mapMeta.valueField) : "--";
  elements.mapTopEntity.textContent = topRow ? topRow.entity : "Sin coincidencias";
}

function renderMapTable(rows, mapMeta) {
  if (mapMeta.pointMode && state.selectedMapEntity) {
    renderMapPointDetailsTable(mapMeta);
    return;
  }

  elements.mapTableShell?.classList.remove("is-point-detail");

  const includeSourceRows = mapMeta.valueField !== "__count__";
  const headers = includeSourceRows ? [mapMeta.joinLabel, mapMeta.valueLabel, "Filas base"] : [mapMeta.joinLabel, mapMeta.valueLabel];
  elements.mapTableHeader.replaceChildren(
    ...headers.map((label) => {
      const header = document.createElement("th");
      header.textContent = label;
      return header;
    })
  );

  if (!rows.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = headers.length;
    td.textContent = "No hay datos para el filtro seleccionado.";
    tr.appendChild(td);
    elements.mapTableBody.replaceChildren(tr);
    return;
  }

  elements.mapTableBody.replaceChildren(
    ...rows.map((row) => {
      const tr = document.createElement("tr");
      tr.className = `interactive-row${state.selectedMapEntity === row.joinKey ? " selected" : ""}`;
      tr.addEventListener("click", () => {
        state.selectedMapEntity = state.selectedMapEntity === row.joinKey ? null : row.joinKey;
        state.selectedMapPointId = null;
        hideMapPointPopup();
        renderMapTable(rows, mapMeta);
        renderMapStatus(state.mapDepartmentRow, mapMeta, state.mapRows);
        if (state.mapLayer) {
          state.mapLayer.changed();
        }
        refreshMapPointFeatures();
        if (state.selectedMapEntity) {
          focusMapFeature(row.joinKey);
        }
      });

      const cellValues = includeSourceRows
        ? [row.entity, formatNumber(row.value), formatNumber(row.rowCount)]
        : [row.entity, formatNumber(row.value)];

      cellValues.forEach((value) => {
        const td = document.createElement("td");
        td.textContent = value || "--";
        tr.appendChild(td);
      });

      return tr;
    })
  );
}

function renderMapPointDetailsTable(mapMeta) {
  elements.mapTableShell?.classList.add("is-point-detail");

  const selectedRows = state.mapPointRows
    .filter((point) => point.joinKey === state.selectedMapEntity)
    .sort((left, right) => {
      const leftType = normalizeText(extractDisplayValue(left.row?.tipo));
      const rightType = normalizeText(extractDisplayValue(right.row?.tipo));
      if (leftType !== rightType) {
        return leftType.localeCompare(rightType, "es", { sensitivity: "base" });
      }

      const leftLabel = String(left.label || "");
      const rightLabel = String(right.label || "");
      return leftLabel.localeCompare(rightLabel, "es", { sensitivity: "base" });
    });

  const fields = mapMeta.pointTableFields.length
    ? mapMeta.pointTableFields
    : state.overview.columns.map((column) => column.field_name);
  const headers = [...fields.map((field) => fieldLabel(field)), "Coordenadas"];

  elements.mapTableHeader.replaceChildren(
    ...headers.map((label) => {
      const header = document.createElement("th");
      header.textContent = label;
      return header;
    })
  );

  if (!selectedRows.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = headers.length;
    td.textContent = "No hay puntos georreferenciados para este municipio con el filtro actual.";
    tr.appendChild(td);
    elements.mapTableBody.replaceChildren(tr);
    return;
  }

  elements.mapTableBody.replaceChildren(
    ...selectedRows.map((point) => {
      const tr = document.createElement("tr");
      tr.className = `interactive-row${state.selectedMapPointId === point.id ? " selected" : ""}`;
      tr.addEventListener("click", () => {
        const coordinate = window.ol.proj.fromLonLat([point.longitude, point.latitude]);
        showMapPointPopup(point, coordinate);
      });

      fields.forEach((field) => {
        const td = document.createElement("td");
        td.appendChild(renderTableCell(point.row[field], field));
        tr.appendChild(td);
      });

      const coords = document.createElement("td");
      coords.textContent = `${point.latitude.toFixed(6)}, ${point.longitude.toFixed(6)}`;
      tr.appendChild(coords);

      return tr;
    })
  );
}

function renderRisaraldaMap(rows, mapMeta) {
  state.mapValueByJoin = new Map(rows.map((row) => [row.joinKey, row.value]));
  state.mapValueMax = rows.reduce((maxValue, row) => Math.max(maxValue, row.value), 0);

  if (!mapMeta?.pointMode) {
    state.selectedMapPointId = null;
    hideMapPointPopup();
  }

  if (!state.map) {
    initRisaraldaMap();
  }

  refreshMapPointFeatures();

  if (state.mapLayer) {
    state.mapLayer.changed();
  }

  if (state.mapPointLayer) {
    state.mapPointLayer.setVisible(Boolean(mapMeta?.pointMode));
    state.mapPointLayer.changed();
  }
}

function scheduleMapRefresh() {
  if (!state.map || PAGE_VIEW !== "dashboard" || elements.mapSection.classList.contains("hidden")) {
    return;
  }

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      state.map.updateSize();
      if (state.mapMeta?.pointMode && state.selectedMapEntity) {
        const selectedPoints = state.mapPointRows.filter((point) => point.joinKey === state.selectedMapEntity);
        focusMapPointsForEntity(selectedPoints);
        return;
      }
      fitMapToSource();
    });
  });
}

function fitMapToSource() {
  if (!state.map || !state.mapSource) {
    return;
  }

  const extent = state.mapSource.getExtent();
  if (!extent || extent.some((value) => !Number.isFinite(value))) {
    return;
  }

  state.map.getView().fit(extent, {
    padding: [20, 20, 20, 20],
    maxZoom: 10,
    duration: 0,
  });
}

function initRisaraldaMap() {
  const features = new window.ol.format.GeoJSON().readFeatures(state.mapGeoJson, {
    featureProjection: "EPSG:3857",
  });
  cacheMunicipalityCenters(features);

  state.mapSource = new window.ol.source.Vector({ features });
  state.mapLayer = new window.ol.layer.Vector({
    source: state.mapSource,
    style: municipalityStyle,
  });
  state.mapPointSource = new window.ol.source.Vector({ features: [] });
  state.mapPointLayer = new window.ol.layer.Vector({
    source: state.mapPointSource,
    style: mapPointStyle,
  });

  // OpenLayers >= v8 exposes the helpers as `ol.control.defaults.defaults` /
  // `ol.interaction.defaults.defaults`. Older builds exposed them as direct
  // callables. Support both so the bundled vendor file can be swapped freely.
  const controlDefaults =
    typeof window.ol.control.defaults === "function"
      ? window.ol.control.defaults
      : window.ol.control.defaults.defaults;
  const interactionDefaults =
    typeof window.ol.interaction.defaults === "function"
      ? window.ol.interaction.defaults
      : window.ol.interaction.defaults.defaults;

  state.map = new window.ol.Map({
    target: elements.mapCanvas,
    controls: controlDefaults({
      attribution: false,
      rotate: false,
      zoom: true,
    }),
    interactions: interactionDefaults({
      altShiftDragRotate: false,
      pinchRotate: false,
    }),
    layers: [state.mapLayer, state.mapPointLayer],
    view: new window.ol.View({
      center: [0, 0],
      zoom: 8,
    }),
  });

  setupMapPointPopupOverlay();

  fitMapToSource();

  requestAnimationFrame(() => {
    state.map.updateSize();
  });

  state.map.on("singleclick", (event) => {
    let clickedPointFeature = null;
    let clickedMunicipalityFeature = null;

    state.map.forEachFeatureAtPixel(event.pixel, (feature) => {
      if (feature.get("point_payload")) {
        clickedPointFeature = feature;
        return true;
      }

      if (!clickedMunicipalityFeature && feature.get("join_key")) {
        clickedMunicipalityFeature = feature;
      }
      return false;
    });

    if (clickedPointFeature) {
      const pointPayload = clickedPointFeature.get("point_payload");
      const clickedJoinKey = clickedPointFeature.get("join_key");
      if (!pointPayload || !clickedJoinKey) {
        return;
      }

      state.selectedMapEntity = clickedJoinKey;
      renderMapTable(state.mapRows, state.mapMeta);
      renderMapStatus(state.mapDepartmentRow, state.mapMeta, state.mapRows);
      refreshMapPointFeatures();
      if (state.mapLayer) {
        state.mapLayer.changed();
      }

      const pointCoordinate = clickedPointFeature.getGeometry()?.getCoordinates() || event.coordinate;
      showMapPointPopup(pointPayload, pointCoordinate);
      return;
    }

    if (!clickedMunicipalityFeature) {
      state.selectedMapPointId = null;
      hideMapPointPopup();
      if (state.mapPointLayer) {
        state.mapPointLayer.changed();
      }
      return;
    }

    const clickedJoinKey = clickedMunicipalityFeature.get("join_key");
    if (!clickedJoinKey) {
      return;
    }

    state.selectedMapEntity = state.selectedMapEntity === clickedJoinKey ? null : clickedJoinKey;
    state.selectedMapPointId = null;
    hideMapPointPopup();
    renderMapTable(state.mapRows, state.mapMeta);
    renderMapStatus(state.mapDepartmentRow, state.mapMeta, state.mapRows);
    if (state.mapLayer) {
      state.mapLayer.changed();
    }
    refreshMapPointFeatures();
    if (state.selectedMapEntity) {
      focusMapFeature(state.selectedMapEntity);
    }
  });
}

function setupMapPointPopupOverlay() {
  if (!state.map || !elements.mapCanvas || state.mapPopupOverlay) {
    return;
  }

  const popup = document.createElement("article");
  popup.className = "map-point-popup hidden";
  popup.innerHTML = `
    <button type="button" class="map-point-popup-close" data-map-popup-close aria-label="Cerrar ficha">x</button>
    <p class="map-point-popup-kicker">Ficha rapida</p>
    <h4 class="map-point-popup-title" data-map-popup-title></h4>
    <div class="map-point-popup-grid" data-map-popup-grid></div>
  `;
  elements.mapCanvas.appendChild(popup);

  popup.querySelector("[data-map-popup-close]")?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    state.selectedMapPointId = null;
    hideMapPointPopup();
    if (state.mapPointLayer) {
      state.mapPointLayer.changed();
    }
  });

  state.mapPopupElement = popup;
  state.mapPopupOverlay = new window.ol.Overlay({
    element: popup,
    positioning: "bottom-center",
    offset: [0, -14],
    stopEvent: true,
    autoPan: {
      animation: { duration: 180 },
      margin: 18,
    },
  });
  state.map.addOverlay(state.mapPopupOverlay);
}

function showMapPointPopup(point, coordinate) {
  if (!state.mapMeta?.pointMode || !state.mapPopupElement || !state.mapPopupOverlay || !point || !coordinate) {
    return;
  }

  state.selectedMapPointId = point.id;

  if (state.selectedMapEntity) {
    renderMapTable(state.mapRows, state.mapMeta);
  }

  const titleNode = state.mapPopupElement.querySelector("[data-map-popup-title]");
  if (titleNode) {
    titleNode.textContent = point.label || point.entity || "Punto georreferenciado";
  }

  const gridNode = state.mapPopupElement.querySelector("[data-map-popup-grid]");
  if (gridNode) {
    const entries = buildMapPointPopupEntries(point, state.mapMeta);
    gridNode.replaceChildren(
      ...entries.map((entry) => {
        const row = document.createElement("div");
        row.className = "map-point-popup-row";

        const label = document.createElement("span");
        label.textContent = entry.label;
        row.appendChild(label);

        const value = document.createElement("strong");
        value.textContent = entry.value;
        value.title = entry.value;
        row.appendChild(value);

        return row;
      })
    );
  }

  state.mapPopupElement.classList.remove("hidden");
  state.mapPopupOverlay.setPosition(coordinate);
  if (state.map) {
    const currentZoom = state.map.getView().getZoom() || 10;
    state.map.getView().animate({
      center: coordinate,
      zoom: Math.max(currentZoom, 11.8),
      duration: 220,
    });
  }
  if (state.mapPointLayer) {
    state.mapPointLayer.changed();
  }
}

function hideMapPointPopup() {
  if (state.mapPopupOverlay) {
    state.mapPopupOverlay.setPosition(undefined);
  }
  if (state.mapPopupElement) {
    state.mapPopupElement.classList.add("hidden");
  }
}

function buildMapPointPopupEntries(point, mapMeta) {
  const entries = [
    { label: mapMeta.joinLabel || "Municipio", value: point.entity || "--" },
  ];

  const labelFieldName = mapMeta.pointLabelField ? fieldLabel(mapMeta.pointLabelField) : "Nombre";
  entries.push({
    label: labelFieldName,
    value: formatMapPopupValue(point.label),
  });

  const extraFields = (mapMeta.pointTableFields || [])
    .filter((field) => field !== mapMeta.joinField && field !== mapMeta.pointLabelField && field !== mapMeta.pointField)
    .slice(0, 4);

  extraFields.forEach((field) => {
    const rawValue = extractDisplayValue(point.row[field]);
    if (!rawValue) {
      return;
    }
    entries.push({
      label: fieldLabel(field),
      value: formatMapPopupValue(rawValue),
    });
  });

  entries.push({
    label: "Coordenadas",
    value: `${point.latitude.toFixed(6)}, ${point.longitude.toFixed(6)}`,
  });

  return entries;
}

function formatMapPopupValue(rawValue) {
  const value = String(rawValue || "").replace(/\s+/g, " ").trim();
  if (!value) {
    return "--";
  }
  const maxLength = 110;
  if (value.length <= maxLength) {
    return value;
  }
  return `${value.slice(0, maxLength - 3)}...`;
}

function refreshMapPointFeatures() {
  if (!state.mapPointSource) {
    return;
  }

  state.mapPointSource.clear(true);
  if (!state.mapMeta?.pointMode || !state.selectedMapEntity) {
    state.mapLastFocusedEntity = null;
    return;
  }

  const selectedPoints = state.mapPointRows.filter((point) => point.joinKey === state.selectedMapEntity);
  if (!selectedPoints.length) {
    state.mapLastFocusedEntity = null;
    state.selectedMapPointId = null;
    hideMapPointPopup();
    return;
  }

  let selectedPointFeature = null;
  const features = selectedPoints.map((point) => {
    const feature = new window.ol.Feature({
      geometry: new window.ol.geom.Point(window.ol.proj.fromLonLat([point.longitude, point.latitude])),
      join_key: point.joinKey,
      point_label: point.label,
      point_id: point.id,
    });
    feature.set("point_payload", point);
    if (state.selectedMapPointId && state.selectedMapPointId === point.id) {
      selectedPointFeature = feature;
    }
    return feature;
  });

  state.mapPointSource.addFeatures(features);

  if (state.selectedMapEntity !== state.mapLastFocusedEntity) {
    focusMapPointsForEntity(selectedPoints);
    state.mapLastFocusedEntity = state.selectedMapEntity;
  }

  if (!state.selectedMapPointId && selectedPoints.length === 1) {
    const singleFeature = features[0];
    const pointCoordinate = singleFeature.getGeometry()?.getCoordinates();
    if (pointCoordinate) {
      showMapPointPopup(selectedPoints[0], pointCoordinate);
      selectedPointFeature = singleFeature;
    }
  }

  if (state.selectedMapPointId && !selectedPointFeature) {
    state.selectedMapPointId = null;
    hideMapPointPopup();
  } else if (state.selectedMapPointId && selectedPointFeature && state.mapPopupOverlay) {
    const coordinate = selectedPointFeature.getGeometry()?.getCoordinates();
    if (coordinate) {
      state.mapPopupOverlay.setPosition(coordinate);
    }
  }
}

function focusMapPointsForEntity(points) {
  if (!state.map || !state.mapPointSource || !points?.length) {
    return;
  }

  const view = state.map.getView();
  if (points.length === 1) {
    const [longitude, latitude] = [points[0].longitude, points[0].latitude];
    if (Number.isFinite(longitude) && Number.isFinite(latitude)) {
      view.animate({
        center: window.ol.proj.fromLonLat([longitude, latitude]),
        zoom: Math.max(view.getZoom() || 10, 12.2),
        duration: 260,
      });
      return;
    }
  }

  const extent = state.mapPointSource.getExtent();
  if (!extent || extent.some((value) => !Number.isFinite(value))) {
    return;
  }

  view.fit(extent, {
    padding: [80, 80, 80, 80],
    maxZoom: 12.2,
    duration: 260,
  });
}

function cacheMunicipalityCenters(features) {
  if (!Array.isArray(features) || !features.length) {
    return;
  }

  const getCenter = window.ol?.extent?.getCenter;
  features.forEach((feature) => {
    const joinKey = feature.get("join_key");
    if (!joinKey || state.mapMunicipalityCenters.has(joinKey)) {
      return;
    }

    const extent = feature.getGeometry()?.getExtent?.();
    if (!extent || extent.some((value) => !Number.isFinite(value))) {
      return;
    }

    const center3857 = typeof getCenter === "function"
      ? getCenter(extent)
      : [(extent[0] + extent[2]) / 2, (extent[1] + extent[3]) / 2];
    const [longitude, latitude] = window.ol.proj.toLonLat(center3857);
    state.mapMunicipalityCenters.set(joinKey, { latitude, longitude });
  });
}

function focusMapFeature(joinKey) {
  if (!state.mapSource || !state.map || !joinKey) {
    return;
  }

  const feature = state.mapSource.getFeatures().find((item) => item.get("join_key") === joinKey);
  if (!feature) {
    return;
  }

  const geometry = feature.getGeometry();
  if (!geometry) {
    return;
  }

  state.map.getView().fit(geometry.getExtent(), {
    padding: [44, 44, 44, 44],
    maxZoom: 11,
    duration: 220,
  });
}

function municipalityStyle(feature) {
  const joinKey = feature.get("join_key");
  const value = state.mapValueByJoin.get(joinKey);
  const selected = state.selectedMapEntity === joinKey;

  return new window.ol.style.Style({
    fill: new window.ol.style.Fill({
      color: value == null ? "rgba(228, 221, 208, 0.58)" : getMapColor(value, state.mapValueMax),
    }),
    stroke: new window.ol.style.Stroke({
      color: selected ? "#15231B" : "rgba(107, 118, 112, 0.82)",
      width: selected ? 2.6 : 1.4,
    }),
    text: new window.ol.style.Text({
      text: selected ? feature.get("MpNombre") || "" : "",
      font: "600 12px IBM Plex Sans, sans-serif",
      fill: new window.ol.style.Fill({ color: "#15231B" }),
      stroke: new window.ol.style.Stroke({ color: "rgba(255,255,255,0.94)", width: 3 }),
      overflow: true,
    }),
  });
}

function mapPointStyle(feature) {
  const selectedPoint = state.selectedMapPointId && state.selectedMapPointId === feature.get("point_id");
  const selectedMunicipality = state.selectedMapEntity === feature.get("join_key");
  const haloColor = selectedPoint
    ? "rgba(230, 109, 33, 0.28)"
    : selectedMunicipality
      ? "rgba(16, 142, 89, 0.24)"
      : "rgba(30, 78, 140, 0.2)";

  const coreColor = selectedPoint
    ? "rgba(230, 109, 33, 0.94)"
    : selectedMunicipality
      ? "rgba(16, 142, 89, 0.92)"
      : "rgba(30, 78, 140, 0.88)";

  const styles = [
    new window.ol.style.Style({
      image: new window.ol.style.Circle({
        radius: selectedPoint ? 13.8 : selectedMunicipality ? 11.6 : 9.2,
        fill: new window.ol.style.Fill({ color: haloColor }),
      }),
    }),
    new window.ol.style.Style({
      image: new window.ol.style.Circle({
        radius: selectedPoint ? 7.8 : selectedMunicipality ? 6.8 : 5.4,
        fill: new window.ol.style.Fill({ color: coreColor }),
        stroke: new window.ol.style.Stroke({ color: "rgba(255, 255, 255, 0.96)", width: selectedPoint ? 2.8 : selectedMunicipality ? 2.4 : 1.6 }),
      }),
    }),
  ];

  if (selectedPoint) {
    styles.push(
      new window.ol.style.Style({
        text: new window.ol.style.Text({
          text: truncateMapPointLabel(feature.get("point_label"), 30),
          font: "700 12px IBM Plex Sans, sans-serif",
          offsetY: -18,
          fill: new window.ol.style.Fill({ color: "#15231B" }),
          stroke: new window.ol.style.Stroke({ color: "rgba(255,255,255,0.96)", width: 3.2 }),
          overflow: true,
        }),
      })
    );
  }

  return styles;
}

function truncateMapPointLabel(label, maxLength = 28) {
  const value = String(label || "").trim();
  if (!value) {
    return "";
  }
  if (value.length <= maxLength) {
    return value;
  }
  return `${value.slice(0, maxLength - 3)}...`;
}

function getMapColor(value, maxValue) {
  if (!maxValue || value <= 0) {
    return "rgba(190, 190, 190, 0.18)";
  }

  const ratio = value / maxValue;
  if (ratio >= 0.85) return "rgba(173, 72, 10, 0.78)";
  if (ratio >= 0.65) return "rgba(230, 109, 33, 0.76)";
  if (ratio >= 0.45) return "rgba(247, 153, 73, 0.74)";
  if (ratio >= 0.25) return "rgba(251, 202, 129, 0.72)";
  return "rgba(255, 238, 214, 0.72)";
}

function renderTableCell(value, fieldName) {
  if (fieldName === "urlproceso" && value && value.url) {
    const link = document.createElement("a");
    link.className = "table-link";
    link.href = value.url;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = "Abrir proceso";
    return link;
  }

  const span = document.createElement("span");
  if (state.overview.visualization_hints.temporal.includes(fieldName)) {
    span.textContent = formatDate(value);
    return span;
  }

  if (state.overview.visualization_hints.measures.includes(fieldName) || fieldName === "cantidad") {
    span.textContent = formatNumber(toNumber(value));
    return span;
  }

  span.textContent = extractDisplayValue(value) || "--";
  return span;
}

function setRefreshState(isLoading) {
  elements.refreshButton.disabled = isLoading;
  elements.refreshButton.textContent = isLoading ? "Cargando..." : "Actualizar";
}

function renderInlineError(message) {
  elements.sampleNote.textContent = message;
}

function renderFatalError(message) {
  if (elements.activeDatasetNote) {
    elements.activeDatasetNote.textContent = message;
  }
  elements.datasetName.textContent = "Error cargando frontend";
  elements.datasetDescription.textContent = message;
  document.title = "Error | RISDATA";
}

function fieldLabel(fieldName) {
  if (fieldName === "__count__") {
    return "Cantidad de registros";
  }

  const column = state.overview?.columns.find((item) => item.field_name === fieldName);
  return column?.name || fieldName;
}

function extractDisplayValue(value) {
  if (value == null) {
    return "";
  }
  if (typeof value === "object") {
    return value.url || value.description || "";
  }
  return String(value);
}

function formatDate(value) {
  if (!value) {
    return "--";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat("es-CO", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatDateTime(value) {
  if (!value) {
    return "--";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat("es-CO", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

function formatNumber(value) {
  if (value == null || Number.isNaN(value)) {
    return "--";
  }

  return new Intl.NumberFormat("es-CO", {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatMeasure(value, measure) {
  if (measure === "__count__") {
    return `${formatNumber(value)} registros`;
  }
  return formatNumber(value);
}

function formatInfoValue(value) {
  if (Array.isArray(value)) {
    return value.filter(Boolean).join(", ");
  }

  if (value == null || value === "") {
    return "--";
  }

  return String(value);
}

function formatAssetType(assetType) {
  const normalized = String(assetType || "").toLowerCase();
  if (!normalized) {
    return "Dataset";
  }
  if (normalized === "filter") {
    return "Vista filtrada";
  }
  if (normalized === "dataset") {
    return "Dataset abierto";
  }
  return assetType;
}

function toNumber(value) {
  if (typeof value === "number") {
    return value;
  }
  if (value == null) {
    return 0;
  }

  const normalized = String(value).replace(/[^0-9.-]/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

function uniqueValues(rows, fieldName) {
  return Array.from(new Set(rows.map((row) => String(row[fieldName] || "")).filter(Boolean)));
}

function filterCatalogDatasets() {
  const query = normalizeText(state.catalogQuery);
  if (!query) {
    return catalogDatasets;
  }

  return catalogDatasets.filter((dataset) => {
    const resolvedOverview = state.overviewCache.get(dataset.datasetId);
    const haystack = [
      dataset.datasetId,
      dataset.name,
      dataset.description,
      dataset.category,
      resolveDatasetDependency(dataset, resolvedOverview),
      resolvedOverview?.name,
      resolvedOverview?.description,
      resolvedOverview?.category,
      resolvedOverview?.dependency,
      resolvedOverview?.entity_name,
      resolvedOverview?.attribution,
    ]
      .filter(Boolean)
      .map((value) => normalizeText(value))
      .join(" ");

    return haystack.includes(query);
  });
}

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}