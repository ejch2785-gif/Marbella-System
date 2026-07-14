/* ============================================================
   MARBELLA SYSTEM — Motor de precios (promoción vigente)
   ------------------------------------------------------------
   Calcula el precio final de un producto del catálogo, aplicando
   el % de descuento de la promoción general activa, únicamente
   si el producto tiene participaEnPromo = true.

   El Tallado NUNCA se ve afectado por esta función (regla de
   negocio confirmada): siempre se cobra a su precio fijo.
   ============================================================ */

/**
 * Obtiene el % de descuento de la promoción general activa (tipo "porcentaje").
 * Si no hay ninguna activa, regresa 0 (todo se cobra a precio de lista).
 * @returns {Promise<number>}
 */
async function obtenerDescuentoGeneralActivo() {
  const promociones = await MarbellaDB.getAll("promociones");
  const activa = promociones.find((p) => p.tipo === "porcentaje" && p.activa);
  return activa ? activa.valor : 0;
}

/**
 * Calcula el precio final de un monto de lista, dado si participa en promo.
 * @param {number} precioLista
 * @param {boolean} participaEnPromo
 * @param {number} descuentoPorcentaje
 * @returns {number}
 */
function calcularPrecioFinal(precioLista, participaEnPromo, descuentoPorcentaje) {
  if (!participaEnPromo || !descuentoPorcentaje) return precioLista;
  return Math.round(precioLista * (1 - descuentoPorcentaje / 100));
}

/**
 * Formatea un número como moneda MXN para mostrar en pantalla.
 * @param {number} value
 * @returns {string}
 */
function formatoMoneda(value) {
  if (value === null || value === undefined || isNaN(value)) return "$0";
  return "$" + Number(value).toLocaleString("es-MX", { maximumFractionDigits: 0 });
}

/**
 * Ordena una lista de elementos según un arreglo de ids de referencia.
 * Los elementos que no aparecen en la lista de referencia (ej. productos
 * nuevos que el administrador agregó) se van al final, en el orden en que
 * se crearon — nunca se van al principio.
 * @param {Array<object>} items
 * @param {Array<string>} ordenIds
 * @returns {Array<object>}
 */
function ordenarSegunLista(items, ordenIds) {
  return [...items].sort((a, b) => {
    const ia = ordenIds.indexOf(a.id);
    const ib = ordenIds.indexOf(b.id);
    return (ia === -1 ? Infinity : ia) - (ib === -1 ? Infinity : ib);
  });
}

window.Pricing = {
  obtenerDescuentoGeneralActivo,
  calcularPrecioFinal,
  formatoMoneda,
  ordenarSegunLista,
};
