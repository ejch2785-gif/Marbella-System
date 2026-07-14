/* ============================================================
   MARBELLA SYSTEM — Versionado de listas de precios (Módulo 9)
   ------------------------------------------------------------
   El Catálogo Maestro se sigue editando en vivo (Módulo 2), tal
   como ya lo hace el administrador. Lo que agrega este módulo es
   la posibilidad de "congelar" ese momento como una versión con
   nombre y fecha, para que:
     - Cada cotización quede ligada a la versión vigente cuando
       se generó (trazabilidad histórica).
     - Se pueda consultar qué precios estaban activos en el
       pasado, aunque el catálogo ya haya cambiado después.

   La versión "activa" es siempre la más reciente que se haya
   congelado. Si nunca se ha congelado ninguna, se crea una
   automáticamente ("Lista General V1") la primera vez que se
   necesita (por ejemplo, al guardar la primera cotización).
   ============================================================ */

/**
 * Devuelve la versión de lista actualmente activa. Si no existe
 * ninguna todavía, congela el catálogo actual como "Lista General V1".
 * @returns {Promise<object>}
 */
async function obtenerVersionActiva() {
  const versiones = await MarbellaDB.getAll("listasPrecios");
  const activa = versiones.find((v) => v.estado === "activa");
  if (activa) return activa;

  // Primera vez: no hay ninguna versión congelada todavía.
  return congelarVersionActual("Lista General V1");
}

/**
 * Toma una "foto" completa de los precios actuales del catálogo y la
 * guarda como una nueva versión activa. La versión anterior (si existía)
 * pasa a ser histórica.
 * @param {string} nombre
 * @returns {Promise<object>}
 */
async function congelarVersionActual(nombre) {
  const [micas, tratamientos, armazones, lentesContacto, promociones, coloresFoto] = await Promise.all([
    MarbellaDB.getAll("micas"),
    MarbellaDB.getAll("tratamientos"),
    MarbellaDB.getAll("armazones"),
    MarbellaDB.getAll("lentesContacto"),
    MarbellaDB.getAll("promociones"),
    MarbellaDB.getAll("coloresFoto"),
  ]);

  const versiones = await MarbellaDB.getAll("listasPrecios");
  for (const v of versiones) {
    if (v.estado === "activa") {
      v.estado = "historica";
      await MarbellaDB.put("listasPrecios", v);
    }
  }

  const nuevaVersion = {
    nombre: nombre || `Lista General V${versiones.length + 1}`,
    fecha: new Date().toISOString(),
    estado: "activa",
    snapshot: {
      micas: JSON.parse(JSON.stringify(micas)),
      tratamientos: JSON.parse(JSON.stringify(tratamientos)),
      armazones: JSON.parse(JSON.stringify(armazones)),
      lentesContacto: JSON.parse(JSON.stringify(lentesContacto)),
      promociones: JSON.parse(JSON.stringify(promociones)),
      coloresFoto: JSON.parse(JSON.stringify(coloresFoto)),
    },
  };

  const id = await MarbellaDB.put("listasPrecios", nuevaVersion);
  nuevaVersion.id = id;
  return nuevaVersion;
}

window.VersionesPrecios = {
  obtenerVersionActiva,
  congelarVersionActual,
};
