/* ============================================================
   MARBELLA SYSTEM — Semilla del Catálogo Maestro
   ------------------------------------------------------------
   Precarga el catálogo con los valores de la lista de precios
   actual de Óptica Marbella, para que el administrador no
   tenga que capturar todo desde cero. Todo queda editable
   después desde la pantalla de Catálogo Maestro.

   Los precios que se guardan aquí son siempre precio de LISTA
   (negro). El precio final con promoción (verde) se calcula en
   automático con js/pricing.js, según el % de descuento activo
   y si el producto "participa en promoción".

   Esta semilla solo se ejecuta si los stores están vacíos, para
   no sobreescribir datos que el administrador ya haya editado.
   ============================================================ */

const MICAS_SEED = [
  {
    id: "cr39",
    nombre: "CR-39",
    participaEnPromo: true,
    series: [
      { serie: 1, precioLista: 650 },
      { serie: 2, precioLista: 750 },
      { serie: 3, precioLista: 850 },
    ],
    flatTop: { modo: "unico", precioLista: 1300 },
    progresivo: { modo: "unico", precioLista: 1300 },
    incluyeAR: false,
    incluyeBlueRay: false,
    tratamientosCompatibles: ["polarizado", "entintado", "foto_normal"],
  },
  {
    id: "hi_index",
    nombre: "Hi-Index / AR",
    participaEnPromo: true,
    series: [
      { serie: 1, precioLista: 1110 },
      { serie: 2, precioLista: 1230 },
      { serie: 3, precioLista: 1290 },
    ],
    flatTop: { modo: "unico", precioLista: 600 },
    progresivo: { modo: "unico", precioLista: 660 },
    incluyeAR: false,
    incluyeBlueRay: false,
    tratamientosCompatibles: ["polarizado", "entintado", "foto_normal", "foto_ar_colores"],
  },
  {
    id: "blueray",
    nombre: "BlueRay",
    participaEnPromo: true,
    series: [
      { serie: 1, precioLista: 1450 },
      { serie: 2, precioLista: 1540 },
      { serie: 3, precioLista: 1690 },
    ],
    flatTop: { modo: "unico", precioLista: 900 },
    progresivo: {
      modo: "porSerie",
      valores: [
        { serie: 1, precioLista: 920 },
        { serie: 2, precioLista: 1070 },
        { serie: 3, precioLista: 1600 },
      ],
    },
    incluyeAR: false,
    incluyeBlueRay: false,
    tratamientosCompatibles: ["polarizado", "entintado", "foto_normal", "foto_blue_colores"],
  },
  {
    id: "poli_blanco",
    nombre: "Policarbonato Blanco",
    participaEnPromo: true,
    series: [
      { serie: 1, precioLista: 1350 },
      { serie: 2, precioLista: 1480 },
      { serie: 3, precioLista: 1780 },
    ],
    // AR obligatorio cuando no se elige Flat Top ni Progresivo (ver sección 6 del acuerdo de reglas).
    arAdicional: { precioLista: 400 },
    flatTop: {
      modo: "dosColumnas",
      blanco: { precioLista: 890 },
      ar: { precioLista: 980 },
    },
    progresivo: {
      modo: "dosColumnas",
      blanco: { precioLista: 1120 },
      ar: { precioLista: 1290 },
    },
    incluyeAR: true,
    incluyeBlueRay: false,
    tratamientosCompatibles: ["polarizado", "entintado", "foto_normal", "foto_ar_colores"],
  },
  {
    id: "poli_blueray",
    nombre: "Policarbonato BlueRay",
    participaEnPromo: true,
    series: [
      { serie: 1, precioLista: 1650 },
      { serie: 2, precioLista: 1820 },
      { serie: 3, precioLista: 2100 },
    ],
    flatTop: { modo: "unico", precioLista: 1480 },
    progresivo: { modo: "unico", precioLista: 1520 },
    incluyeAR: false,
    incluyeBlueRay: true,
    tratamientosCompatibles: ["polarizado", "entintado", "foto_normal", "foto_blue_colores"],
  },
];

const TRATAMIENTOS_SEED = [
  { id: "polarizado", nombre: "Polarizado", tipo: "simple", precioLista: 3200, participaEnPromo: true },
  { id: "entintado", nombre: "Entintado", tipo: "simple", precioLista: 1400, participaEnPromo: true },
  { id: "foto_normal", nombre: "Foto Normal", tipo: "simple", precioLista: 600, participaEnPromo: true },
  {
    id: "foto_ar_colores",
    nombre: "Foto AR Colores",
    tipo: "fotoColores",
    precioLista: 2240,
    participaEnPromo: true,
    requiereColor: true,
    // Precio calculado para 1ra serie de su mica base; en 2da/3ra se suma la diferencia de Serie (Motor de Reglas).
    micasBaseCompatibles: ["hi_index", "poli_blanco"],
  },
  {
    id: "foto_blue_colores",
    nombre: "Foto Blue Colores",
    tipo: "fotoColores",
    precioLista: 2800,
    participaEnPromo: true,
    requiereColor: true,
    micasBaseCompatibles: ["blueray", "poli_blueray"],
  },
];

const COLORES_FOTO_SEED = [
  { id: "azul", nombre: "Azul" },
  { id: "morado", nombre: "Morado" },
  { id: "rosa", nombre: "Rosa" },
  { id: "verde_botella", nombre: "Verde botella" },
  { id: "ambar", nombre: "Ámbar" },
  { id: "cafe", nombre: "Café" },
];

const ARMAZONES_SEED = [
  { id: "verde", nombre: "Verde", precioLista: 650, participaEnPromo: true },
  { id: "amarillo", nombre: "Amarillo", precioLista: 1260, participaEnPromo: true },
  { id: "azul", nombre: "Azul", precioLista: 1660, participaEnPromo: true },
  { id: "rojo", nombre: "Rojo", precioLista: 1900, participaEnPromo: true },
  { id: "rosa", nombre: "Rosa", precioLista: 2200, participaEnPromo: true },
  { id: "naranja", nombre: "Naranja", precioLista: 3000, participaEnPromo: true },
  { id: "morado", nombre: "Morado", precioLista: 3300, participaEnPromo: true },
  { id: "negro", nombre: "Negro", precioLista: 3900, participaEnPromo: true },
];

const LENTES_CONTACTO_SEED = [
  { id: "soft_lens", nombre: "Soft Lens (3 meses)", precioLista: 3500, participaEnPromo: true },
  { id: "kit_inicio", nombre: "Kit de inicio", precioLista: 420, participaEnPromo: true },
  { id: "estuche", nombre: "Estuche", precioLista: 200, participaEnPromo: true },
];

const PROMOCIONES_SEED = [
  {
    id: "promo_general_temporada",
    nombre: "Promoción general de temporada",
    tipo: "porcentaje",
    valor: 40,
    activa: true,
    aplicaA: ["micas", "tratamientos", "armazones", "lentesContacto"],
  },
  {
    id: "promo_regalo_armazon_cr39",
    nombre: "Armazón + mica CR-39 1ra serie de regalo",
    tipo: "regalo",
    activa: true,
    // Solo aplica si el paciente adquiere armazón nuevo con la óptica (no aplica a cambio de micas).
    condicion: "requiereArmazonNuevo",
    regalo: { armazonId: "verde", micaId: "cr39", serie: 1 },
    // Si el cliente quiere mejorar la mica de regalo a alguna de estas
    // combinaciones específicas, se cobra un precio fijo de mejora en vez
    // de calcular la diferencia completa contra el catálogo. Cualquier
    // otra mica/tratamiento que no esté en esta lista usa la fórmula
    // general (precio completo de la mica elegida menos el precio actual
    // de la mica de regalo original).
    mejorasMicaEspeciales: [
      { id: "blueray_plano", micaId: "blueray", tratamientoId: null, precioBase: 350 },
      { id: "blueray_foto_normal", micaId: "blueray", tratamientoId: "foto_normal", precioBase: 580 },
    ],
  },
];

const CONFIG_CATALOGO_SEED = {
  clave: "catalogo",
  tallado: { precioFijo: 350, aplicaDesdeSerie: 2 },
  ivaIncluido: true,
};

const CONFIG_FOLIOS_SEED = {
  clave: "folios",
  // Cambia este número si ya traes un folio en papel (ej. si vas en el
  // 1292, pon 1292 aquí) para que el siguiente folio sugerido sea 1293.
  ultimoFolioUsado: 0,
};

async function seedIfEmpty(storeName, seedData) {
  const existentes = await MarbellaDB.getAll(storeName);
  if (existentes.length > 0) return;
  for (const item of seedData) {
    await MarbellaDB.put(storeName, item);
  }
}

async function seedCatalogoInicial() {
  await seedIfEmpty("micas", MICAS_SEED);
  await seedIfEmpty("tratamientos", TRATAMIENTOS_SEED);
  await seedIfEmpty("armazones", ARMAZONES_SEED);
  await seedIfEmpty("lentesContacto", LENTES_CONTACTO_SEED);
  await seedIfEmpty("promociones", PROMOCIONES_SEED);
  await seedIfEmpty("coloresFoto", COLORES_FOTO_SEED);

  const configExistente = await MarbellaDB.getByKey("config", "catalogo");
  if (!configExistente) {
    await MarbellaDB.put("config", CONFIG_CATALOGO_SEED);
  }

  const configFolios = await MarbellaDB.getByKey("config", "folios");
  if (!configFolios) {
    await MarbellaDB.put("config", CONFIG_FOLIOS_SEED);
  }
}

window.seedCatalogoInicial = seedCatalogoInicial;
