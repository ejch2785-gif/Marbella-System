/* ============================================================
   MARBELLA SYSTEM — Motor de Reglas (Módulo 3)
   ------------------------------------------------------------
   Aquí vive toda la lógica de negocio acordada en el documento
   de reglas. Nada de esto se hace con cientos de IF sueltos en
   la pantalla: la pantalla solo junta la selección del usuario
   y le pregunta a este motor "¿es válido?" y "¿cuánto cuesta?".

   Esta capa NO tiene interfaz. La consumen:
   - pages/motor-reglas-test.js (Módulo 3, para probarlo)
   - pages/nueva-cotizacion.js (Módulo 5, cuando lo construyamos)

   ------------------------------------------------------------
   Forma de la "selección" que recibe calcularDesglose():
   {
     micaId: "hi_index",
     serie: 2,                          // 1, 2 o 3
     adicional: "ninguno"|"flatTop"|"progresivo",
     arSeleccionado: false,             // solo relevante en Policarbonato Blanco
                                         // cuando adicional != "ninguno" y NO hay Foto AR Colores
     tratamientoId: "foto_ar_colores" | "polarizado" | ... | null,
     armazonId: "azul" | null,
   }
   ============================================================ */

const NOMBRES_ADICIONAL = { flatTop: "Flat Top", progresivo: "Progresivo" };

/**
 * Devuelve las opciones válidas para una mica: qué tratamientos puede
 * llevar, y si tiene Flat Top / Progresivo disponibles.
 * @param {string} micaId
 * @returns {Promise<object>}
 */
async function obtenerOpcionesDisponibles(micaId) {
  const mica = await MarbellaDB.getByKey("micas", micaId);
  if (!mica) return null;

  const todosTratamientos = await MarbellaDB.getAll("tratamientos");
  const tratamientosDisponibles = todosTratamientos.filter((t) =>
    mica.tratamientosCompatibles.includes(t.id)
  );

  return {
    mica,
    tratamientosDisponibles,
    flatTopDisponible: !!mica.flatTop,
    progresivoDisponible: !!mica.progresivo,
    // Policarbonato Blanco es el único caso donde, sin Foto AR Colores,
    // el cliente debe elegir explícitamente la columna Blanco o A/R.
    requiereEleccionColumnaAR: !!mica.arAdicional,
  };
}

/**
 * Obtiene el monto de Flat Top o Progresivo según la modalidad de la mica.
 */
function obtenerMontoAdicional(mica, tipoAdicional, columna, serie, descuento) {
  const campo = mica[tipoAdicional]; // "flatTop" o "progresivo"
  if (!campo) return 0;

  if (campo.modo === "unico") {
    return Pricing.calcularPrecioFinal(campo.precioLista, mica.participaEnPromo, descuento);
  }
  if (campo.modo === "dosColumnas") {
    return Pricing.calcularPrecioFinal(campo[columna].precioLista, mica.participaEnPromo, descuento);
  }
  if (campo.modo === "porSerie") {
    const v = campo.valores.find((v) => v.serie === serie);
    return Pricing.calcularPrecioFinal(v.precioLista, mica.participaEnPromo, descuento);
  }
  return 0;
}

/**
 * Valida y calcula el desglose completo de precio para una selección de
 * mica + adicional + tratamiento + armazón.
 * @param {object} seleccion
 * @returns {Promise<{lineas:Array, subtotalMicaTratamientos:number, subtotalArmazon:number, total:number, error:?string}>}
 */
async function calcularDesglose(seleccion) {
  const config = await MarbellaDB.getByKey("config", "catalogo");
  const descuento = await Pricing.obtenerDescuentoGeneralActivo();
  const mica = await MarbellaDB.getByKey("micas", seleccion.micaId);

  if (!mica) return { error: "Selecciona una mica válida." };
  if (![1, 2, 3].includes(seleccion.serie)) return { error: "Selecciona una serie válida (1, 2 o 3)." };

  const tratamiento = seleccion.tratamientoId
    ? await MarbellaDB.getByKey("tratamientos", seleccion.tratamientoId)
    : null;

  // --- Validación de compatibilidad (Motor de Reglas) ---
  if (tratamiento && !mica.tratamientosCompatibles.includes(tratamiento.id)) {
    return { error: `${tratamiento.nombre} no es compatible con ${mica.nombre}.` };
  }

  const esFotoColores = tratamiento && tratamiento.tipo === "fotoColores";
  if (esFotoColores && !tratamiento.micasBaseCompatibles.includes(mica.id)) {
    return { error: `${tratamiento.nombre} no puede combinarse con ${mica.nombre}.` };
  }

  let colorElegido = null;
  if (esFotoColores && tratamiento.requiereColor) {
    if (!seleccion.colorId) {
      return { error: `Selecciona el color de ${tratamiento.nombre}.` };
    }
    colorElegido = await MarbellaDB.getByKey("coloresFoto", seleccion.colorId);
    if (!colorElegido) return { error: "Selecciona un color válido." };
  }

  const precioSerie = (serieNum) => {
    const s = mica.series.find((s) => s.serie === serieNum);
    return Pricing.calcularPrecioFinal(s.precioLista, mica.participaEnPromo, descuento);
  };

  const lineas = [];
  let subtotalMicaTratamientos = 0;
  const talladoPrecio = config?.tallado?.precioFijo ?? 350;
  const talladoDesdeSerie = config?.tallado?.aplicaDesdeSerie ?? 2;

  if (esFotoColores) {
    // --- Caso: Foto AR Colores / Foto Blue Colores ---
    // El tratamiento ya incluye la mica de 1ra serie. Ver sección 4 del
    // documento de reglas para el detalle de este cálculo.
    const precioTratamiento = Pricing.calcularPrecioFinal(
      tratamiento.precioLista,
      tratamiento.participaEnPromo,
      descuento
    );
    lineas.push({
      concepto: colorElegido ? `${tratamiento.nombre} (${colorElegido.nombre})` : tratamiento.nombre,
      monto: precioTratamiento,
      categoria: "micaTratamiento",
    });
    subtotalMicaTratamientos += precioTratamiento;

    if (seleccion.serie >= talladoDesdeSerie) {
      const diferencia = precioSerie(seleccion.serie) - precioSerie(1);
      lineas.push({
        concepto: `Diferencia de serie (Serie ${seleccion.serie} vs. 1ra)`,
        monto: diferencia,
        categoria: "micaTratamiento",
      });
      subtotalMicaTratamientos += diferencia;

      lineas.push({ concepto: "Tallado", monto: talladoPrecio, categoria: "micaTratamiento" });
      subtotalMicaTratamientos += talladoPrecio;
    }

    if (seleccion.adicional !== "ninguno") {
      // Con Foto Colores, si la mica tiene columnas (Policarbonato Blanco),
      // siempre se toma la columna A/R — nunca "blanco".
      const monto = obtenerMontoAdicional(mica, seleccion.adicional, "ar", seleccion.serie, descuento);
      lineas.push({ concepto: NOMBRES_ADICIONAL[seleccion.adicional], monto, categoria: "micaTratamiento" });
      subtotalMicaTratamientos += monto;
    }
  } else {
    // --- Caso normal (sin Foto Colores) ---
    const precioS = precioSerie(seleccion.serie);
    lineas.push({ concepto: `Mica ${mica.nombre} — Serie ${seleccion.serie}`, monto: precioS, categoria: "micaTratamiento" });
    subtotalMicaTratamientos += precioS;

    if (seleccion.serie >= talladoDesdeSerie) {
      lineas.push({ concepto: "Tallado", monto: talladoPrecio, categoria: "micaTratamiento" });
      subtotalMicaTratamientos += talladoPrecio;
    }

    if (seleccion.adicional !== "ninguno") {
      const columna = seleccion.arSeleccionado ? "ar" : "blanco";
      const monto = obtenerMontoAdicional(mica, seleccion.adicional, columna, seleccion.serie, descuento);
      lineas.push({ concepto: NOMBRES_ADICIONAL[seleccion.adicional], monto, categoria: "micaTratamiento" });
      subtotalMicaTratamientos += monto;
    } else if (mica.arAdicional) {
      // Policarbonato Blanco sin Flat Top/Progresivo: el AR es obligatorio.
      const arMonto = Pricing.calcularPrecioFinal(
        mica.arAdicional.precioLista,
        mica.participaEnPromo,
        descuento
      );
      lineas.push({ concepto: "AR (incluido, obligatorio)", monto: arMonto, categoria: "micaTratamiento" });
      subtotalMicaTratamientos += arMonto;
    }

    if (tratamiento) {
      const precioTrat = Pricing.calcularPrecioFinal(
        tratamiento.precioLista,
        tratamiento.participaEnPromo,
        descuento
      );
      lineas.push({ concepto: tratamiento.nombre, monto: precioTrat, categoria: "micaTratamiento" });
      subtotalMicaTratamientos += precioTrat;
    }
  }

  // --- Armazón ---
  let subtotalArmazon = 0;
  if (seleccion.armazonId) {
    const armazon = await MarbellaDB.getByKey("armazones", seleccion.armazonId);
    if (!armazon) return { error: "Selecciona un armazón válido." };
    subtotalArmazon = Pricing.calcularPrecioFinal(armazon.precioLista, armazon.participaEnPromo, descuento);
    lineas.push({ concepto: `Armazón ${armazon.nombre}`, monto: subtotalArmazon, categoria: "armazon" });
  }

  const total = subtotalMicaTratamientos + subtotalArmazon;

  return { lineas, subtotalMicaTratamientos, subtotalArmazon, total, error: null };
}

/**
 * Evalúa si la promoción de regalo (armazón + CR-39 1ra serie) aplica.
 * @param {boolean} compraArmazonNuevo - false si el paciente usa su propio armazón.
 * @returns {Promise<{aplica:boolean, detalle?:object}>}
 */
async function evaluarPromoRegalo(compraArmazonNuevo) {
  const promo = await MarbellaDB.getByKey("promociones", "promo_regalo_armazon_cr39");
  if (!promo || !promo.activa) return { aplica: false };
  if (!compraArmazonNuevo) return { aplica: false };

  const armazon = await MarbellaDB.getByKey("armazones", promo.regalo.armazonId);
  const mica = await MarbellaDB.getByKey("micas", promo.regalo.micaId);

  return {
    aplica: true,
    detalle: {
      armazon: armazon.nombre,
      mica: mica.nombre,
      serie: promo.regalo.serie,
    },
  };
}

/**
 * Calcula el costo extra de "mejorar" el regalo (mica y/o armazón), cuando
 * el cliente prefiere algo distinto al CR-39 1ra serie / Armazón Verde
 * que vienen de regalo por default.
 *
 * @param {object} opciones
 * @param {boolean} opciones.mejorarMica
 * @param {string} [opciones.micaId]
 * @param {number} [opciones.serie]
 * @param {string} [opciones.tratamientoId]
 * @param {string} [opciones.colorId]
 * @param {boolean} opciones.mejorarArmazon
 * @param {string} [opciones.armazonId]
 * @returns {Promise<{costoExtraMica:number, costoExtraArmazon:number, lineas:Array, error?:string}>}
 */
async function evaluarMejoraRegalo(opciones) {
  const promo = await MarbellaDB.getByKey("promociones", "promo_regalo_armazon_cr39");
  if (!promo || !promo.activa) return { costoExtraMica: 0, costoExtraArmazon: 0, lineas: [] };

  const descuento = await Pricing.obtenerDescuentoGeneralActivo();
  const config = await MarbellaDB.getByKey("config", "catalogo");
  const talladoPrecio = config?.tallado?.precioFijo ?? 350;
  const talladoDesdeSerie = config?.tallado?.aplicaDesdeSerie ?? 2;

  const lineas = [];
  let costoExtraMica = 0;
  let costoExtraArmazon = 0;

  if (opciones.mejorarMica && opciones.micaId) {
    const micaRegaloOriginal = await MarbellaDB.getByKey("micas", promo.regalo.micaId); // CR-39
    const serieOriginal = micaRegaloOriginal.series.find((s) => s.serie === promo.regalo.serie);
    const precioRegaloOriginal = Pricing.calcularPrecioFinal(
      serieOriginal.precioLista,
      micaRegaloOriginal.participaEnPromo,
      descuento
    );

    const especial = (promo.mejorasMicaEspeciales || []).find(
      (m) => m.micaId === opciones.micaId && (m.tratamientoId || null) === (opciones.tratamientoId || null)
    );

    const micaElegida = await MarbellaDB.getByKey("micas", opciones.micaId);
    if (!micaElegida) return { costoExtraMica: 0, costoExtraArmazon: 0, lineas: [], error: "Mica de regalo no válida." };

    if (especial) {
      // Precio fijo de mejora acordado para esta combinación específica.
      let extra = especial.precioBase;
      lineas.push({ concepto: `Mejora de regalo: ${micaElegida.nombre}`, monto: especial.precioBase, categoria: "micaTratamiento" });

      if (opciones.serie >= talladoDesdeSerie) {
        const precioSerieN = Pricing.calcularPrecioFinal(
          micaElegida.series.find((s) => s.serie === opciones.serie).precioLista,
          micaElegida.participaEnPromo,
          descuento
        );
        const precioSerie1 = Pricing.calcularPrecioFinal(
          micaElegida.series.find((s) => s.serie === 1).precioLista,
          micaElegida.participaEnPromo,
          descuento
        );
        const diferencia = precioSerieN - precioSerie1;
        lineas.push({ concepto: "Mejora de regalo: diferencia de serie", monto: diferencia, categoria: "micaTratamiento" });
        lineas.push({ concepto: "Mejora de regalo: tallado", monto: talladoPrecio, categoria: "micaTratamiento" });
        extra += diferencia + talladoPrecio;
      }

      costoExtraMica += extra;
    } else {
      // Fórmula general: precio completo de la mica elegida (con su serie
      // y tratamiento) menos el precio actual de la mica de regalo original.
      const resultadoNuevo = await calcularDesglose({
        micaId: opciones.micaId,
        serie: opciones.serie,
        adicional: "ninguno",
        arSeleccionado: false,
        tratamientoId: opciones.tratamientoId || null,
        colorId: opciones.colorId || null,
        armazonId: null,
      });
      if (resultadoNuevo.error) return { costoExtraMica: 0, costoExtraArmazon: 0, lineas: [], error: resultadoNuevo.error };

      const extra = resultadoNuevo.subtotalMicaTratamientos - precioRegaloOriginal;
      lineas.push({ concepto: `Mejora de regalo: ${micaElegida.nombre}`, monto: extra, categoria: "micaTratamiento" });
      costoExtraMica += extra;
    }
  }

  if (opciones.mejorarArmazon && opciones.armazonId) {
    const armazonRegaloOriginal = await MarbellaDB.getByKey("armazones", promo.regalo.armazonId); // Verde
    const precioArmazonOriginal = Pricing.calcularPrecioFinal(
      armazonRegaloOriginal.precioLista,
      armazonRegaloOriginal.participaEnPromo,
      descuento
    );

    const armazonElegido = await MarbellaDB.getByKey("armazones", opciones.armazonId);
    if (!armazonElegido) return { costoExtraMica, costoExtraArmazon: 0, lineas: [], error: "Armazón de regalo no válido." };

    const precioArmazonElegido = Pricing.calcularPrecioFinal(
      armazonElegido.precioLista,
      armazonElegido.participaEnPromo,
      descuento
    );
    const extra = precioArmazonElegido - precioArmazonOriginal;
    lineas.push({ concepto: `Mejora de regalo: armazón ${armazonElegido.nombre}`, monto: extra, categoria: "armazon" });
    costoExtraArmazon += extra;
  }

  return { costoExtraMica, costoExtraArmazon, lineas, error: null };
}

window.MotorReglas = {
  obtenerOpcionesDisponibles,
  calcularDesglose,
  evaluarPromoRegalo,
  evaluarMejoraRegalo,
};
