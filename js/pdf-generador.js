/* ============================================================
   MARBELLA SYSTEM — Generador de PDF (Módulo 6)
   ------------------------------------------------------------
   Genera el PDF de "Detalle de Compra" replicando el diseño del
   formato físico real de Óptica Marbella, usando jsPDF +
   autoTable. Todo corre en el navegador, sin conexión a
   internet (jsPDF está vendorizado en js/vendor/, no se carga
   desde ningún CDN).

   Regla de negocio (confirmada): en el PDF solo aparecen DOS
   conceptos económicos — Armazón y Micas + Tratamientos — nunca
   el desglose completo línea por línea (eso solo se muestra en
   la Vista Previa dentro de la app).
   ============================================================ */

const COLOR_NAVY = [20, 48, 77];
const COLOR_GOLD = [201, 162, 78];
const COLOR_INK = [27, 39, 51];
const COLOR_INK_SOFT = [92, 107, 122];
const COLOR_LINE = [220, 228, 236];

function formatearFechaLarga(iso) {
  const meses = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
  ];
  const d = new Date(iso);
  return `${d.getDate()} de ${meses[d.getMonth()]} del ${d.getFullYear()}`;
}

/**
 * Calcula un "precio de lista" aproximado a partir del precio final y el
 * % de descuento general activo, solo para mostrar la columna "Precio"
 * del PDF de forma consistente con el resto del sistema.
 */
function precioListaAproximado(precioFinal, descuentoPct) {
  if (!descuentoPct) return precioFinal;
  return Math.round(precioFinal / (1 - descuentoPct / 100));
}

/**
 * Genera y descarga el PDF de una cotización guardada.
 * @param {object} registro - documento tal como se guardó en el store "cotizaciones".
 */
async function generarPDFCotizacion(registro) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "letter" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 15;
  let y = 12;

  const descuento = await Pricing.obtenerDescuentoGeneralActivo();

  // ---------- Encabezado (imagen real del membrete) ----------
  const headerWidth = 130;
  const headerHeight = headerWidth * (189 / 900);
  doc.addImage(PDFAssets.headerImage, "PNG", (pageWidth - headerWidth) / 2, y, headerWidth, headerHeight);
  y += headerHeight + 6;

  // ---------- Fecha + Folio ----------
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...COLOR_INK_SOFT);
  doc.text(`El Marques, Querétaro, a ${formatearFechaLarga(registro.fecha)}`, marginX, y);

  doc.setDrawColor(...COLOR_NAVY);
  doc.setLineWidth(0.4);
  doc.rect(pageWidth - marginX - 35, y - 5, 35, 8);
  doc.setFontSize(9);
  doc.setTextColor(...COLOR_NAVY);
  doc.text("Folio", pageWidth - marginX - 33, y);
  doc.setFont("helvetica", "bold");
  doc.text(registro.folio, pageWidth - marginX - 15, y);

  y += 8;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(...COLOR_NAVY);
  doc.text("DETALLE DE COMPRA", pageWidth / 2, y, { align: "center" });
  y += 8;

  // ---------- Datos del cliente ----------
  const c = registro.cliente;
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...COLOR_INK);

  function campo(etiqueta, valor, x, yy) {
    doc.setFont("helvetica", "bold");
    doc.text(`${etiqueta}:`, x, yy);
    doc.setFont("helvetica", "normal");
    doc.text(String(valor || "—"), x + doc.getTextWidth(`${etiqueta}: `) + 1, yy);
  }

  campo("Paciente", c.nombre, marginX, y);
  campo("Edad", c.edad, pageWidth - marginX - 40, y);
  y += 6;
  campo("Domicilio", c.domicilio, marginX, y);
  campo("Teléfono", c.telefono, pageWidth - marginX - 40, y);
  y += 6;
  campo("No. Empleado", c.numeroEmpleado, marginX, y);
  campo("Turno", c.turno, marginX + 65, y);
  campo("Área", c.area, pageWidth - marginX - 40, y);
  y += 9;

  // ---------- Graduación anterior ----------
  const g = registro.graduacion;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...COLOR_INK_SOFT);
  doc.text("GRADUACIÓN ANTERIOR", marginX, y);
  y += 5;

  doc.autoTable({
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: "grid",
    styles: { fontSize: 8, cellPadding: 1.6, textColor: COLOR_INK, lineColor: COLOR_LINE },
    headStyles: { fillColor: COLOR_NAVY, textColor: 255, fontStyle: "bold" },
    head: [["", "ESF", "CIL", "EJE", "ADD"]],
    body: [
      ["Ojo Derecho", g.anteriorOD.esf, g.anteriorOD.cil, g.anteriorOD.eje, g.anteriorOD.add],
      ["Ojo Izquierdo", g.anteriorOI.esf, g.anteriorOI.cil, g.anteriorOI.eje, g.anteriorOI.add],
    ],
  });
  y = doc.lastAutoTable.finalY + 6;

  // ---------- Graduación obtenida ----------
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...COLOR_INK_SOFT);
  doc.text("GRADUACIÓN OBTENIDA", marginX, y);
  y += 5;

  doc.autoTable({
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: "grid",
    styles: { fontSize: 8, cellPadding: 1.6, textColor: COLOR_INK, lineColor: COLOR_LINE },
    headStyles: { fillColor: COLOR_NAVY, textColor: 255, fontStyle: "bold" },
    head: [["", "ESF", "CIL", "EJE", "ADD"]],
    body: [
      ["Ojo Derecho", g.nuevaOD.esf, g.nuevaOD.cil, g.nuevaOD.eje, g.nuevaOD.add],
      ["Ojo Izquierdo", g.nuevaOI.esf, g.nuevaOI.cil, g.nuevaOI.eje, g.nuevaOI.add],
    ],
  });
  y = doc.lastAutoTable.finalY + 6;

  doc.setFontSize(9);
  doc.setTextColor(...COLOR_INK);
  doc.setFont("helvetica", "bold");
  doc.text(`DIP: `, marginX, y);
  doc.setFont("helvetica", "normal");
  doc.text(`${g.dip || "—"} mm`, marginX + 8, y);
  doc.setFont("helvetica", "bold");
  doc.text(`Altura: `, marginX + 45, y);
  doc.setFont("helvetica", "normal");
  doc.text(`${g.altura || "—"} mm`, marginX + 60, y);
  y += 8;

  // ---------- Detalle de la compra (SOLO 2 conceptos económicos) ----------
  const filas = await construirFilasDetalleCompra(registro, descuento);

  doc.autoTable({
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: "grid",
    styles: { fontSize: 9, cellPadding: 2.2, textColor: COLOR_INK, lineColor: COLOR_LINE },
    headStyles: { fillColor: COLOR_NAVY, textColor: 255, fontStyle: "bold" },
    columnStyles: {
      1: { halign: "right" },
      2: { halign: "right" },
      3: { halign: "right" },
    },
    head: [["Concepto", "Precio", "Descuento", "Precio Final"]],
    body: filas,
  });
  y = doc.lastAutoTable.finalY + 4;

  // Nota de promoción de regalo (informativa, no es un concepto económico aparte)
  if (registro.promoRegalo) {
    const pr = registro.promoRegalo;
    const partes = [];
    if (!pr.rechazadoArmazon) partes.push(`Armazón ${pr.armazon}${pr.modeloArmazon ? ` (${pr.modeloArmazon})` : ""}`);
    if (!pr.rechazadoMica) partes.push(`Mica ${pr.mica} 1ra serie`);

    doc.setFontSize(8.5);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(...COLOR_INK_SOFT);
    let notaRegalo =
      partes.length > 0
        ? `Incluye de regalo: ${partes.join(" + ")}.`
        : "El cliente rechazó el regalo de la promoción vigente.";
    if (registro.mejoraRegalo && partes.length > 0) {
      notaRegalo += " (Regalo mejorado según lo acordado con el cliente.)";
    }
    doc.text(notaRegalo, marginX, y);
    y += 6;
  }

  // ---------- Totales ----------
  y += 2;
  doc.setDrawColor(...COLOR_NAVY);
  doc.setLineWidth(0.3);
  doc.line(pageWidth - marginX - 70, y, pageWidth - marginX, y);
  y += 6;

  function lineaTotal(etiqueta, valor, grande) {
    doc.setFont("helvetica", grande ? "bold" : "normal");
    doc.setFontSize(grande ? 12 : 10);
    doc.setTextColor(...COLOR_NAVY);
    doc.text(etiqueta, pageWidth - marginX - 70, y);
    doc.text(Pricing.formatoMoneda(valor), pageWidth - marginX, y, { align: "right" });
    y += grande ? 7 : 6;
  }

  lineaTotal("Precio Final:", registro.desglose.total, true);
  lineaTotal("Anticipo:", registro.anticipo, false);
  lineaTotal("Saldo por Pagar:", registro.saldoPorPagar, false);
  y += 6;

  // ---------- Firmas ----------
  if (y > 240) {
    doc.addPage();
    y = 20;
  }
  const firmaY = y + 14;
  doc.setDrawColor(...COLOR_INK_SOFT);
  doc.setLineWidth(0.2);
  doc.line(marginX, firmaY, marginX + 70, firmaY);
  doc.line(pageWidth - marginX - 70, firmaY, pageWidth - marginX, firmaY);

  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...COLOR_INK_SOFT);
  doc.text("Firma de Conformidad del Paciente", marginX + 35, firmaY + 4, { align: "center" });
  doc.text("Firma de autorización Optometrista", pageWidth - marginX - 35, firmaY + 4, { align: "center" });
  y = firmaY + 12;

  // ---------- Aviso legal + garantías + pie de página ----------
  if (y > 230) {
    doc.addPage();
    y = 20;
  }
  doc.setDrawColor(...COLOR_LINE);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 5;

  doc.setFontSize(7.3);
  doc.setTextColor(...COLOR_INK_SOFT);
  const avisoLegal =
    "Una vez confirmado y procesado el pedido, no se aceptan devoluciones ni cancelaciones, ya que se trata de un " +
    "producto elaborado en laboratorio bajo especificaciones personalizadas exclusivamente para cada paciente. Cada " +
    "lente es fabricado conforme a la graduación, diseño y características indicadas en su orden de compra, por lo " +
    "que no puede ser reutilizado o reasignado.";
  const avisoLineas = doc.splitTextToSize(avisoLegal, pageWidth - marginX * 2);
  doc.text(avisoLineas, marginX, y);
  y += avisoLineas.length * 3.2 + 4;

  const colGarantiaAncho = (pageWidth - marginX * 2 - 8) / 2;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.setTextColor(...COLOR_NAVY);
  doc.text("Garantía de Graduación:", marginX, y);
  doc.text("Garantía de Armazón:", marginX + colGarantiaAncho + 8, y);
  y += 3.5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.3);
  doc.setTextColor(...COLOR_INK_SOFT);
  const garantiaGraduacion = doc.splitTextToSize(
    "Si el paciente presenta dificultad para adaptarse a sus nuevos lentes graduados, realizamos los ajustes " +
      "necesarios sin costo adicional, previa evaluación profesional, para asegurar una visión cómoda y adecuada, " +
      "valido los primeros 20 días de adaptación.",
    colGarantiaAncho
  );
  const garantiaArmazon = doc.splitTextToSize(
    "Cubre cualquier defecto en el armazón, derivado de la fabricación, valida por tres meses a partir de la fecha " +
      "de entrega.",
    colGarantiaAncho
  );
  doc.text(garantiaGraduacion, marginX, y);
  doc.text(garantiaArmazon, marginX + colGarantiaAncho + 8, y);
  y += Math.max(garantiaGraduacion.length, garantiaArmazon.length) * 3.2 + 6;

  if (y > 265) {
    doc.addPage();
    y = 20;
  }

  doc.setFont("helvetica", "bolditalic");
  doc.setFontSize(11);
  doc.setTextColor(...COLOR_NAVY);
  doc.text("Elegir Bien, Ver Bien.", pageWidth / 2, y, { align: "center" });
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...COLOR_INK_SOFT);
  doc.text("Rayón 30B, centro, San Juan del Río  ·  Tels. 427 122 2958 / 442 354 5419", pageWidth / 2, y, { align: "center" });
  y += 4;
  doc.text("contactomarbellaqro@gmail.com", pageWidth / 2, y, { align: "center" });

  doc.save(`${registro.folio}_${(registro.cliente.nombre || "cliente").replace(/\s+/g, "_")}.pdf`);
}

/**
 * Construye las filas de la tabla "Detalle de la Compra". SOLO dos
 * conceptos económicos para el caso de armazón+mica (Armazón / Micas y
 * Tratamientos), o una sola fila para lentes de contacto — nunca el
 * desglose línea por línea del Motor de Reglas.
 */
async function construirFilasDetalleCompra(registro, descuento) {
  if (registro.tipoProducto === "lentesContacto") {
    const precioFinal = registro.desglose.total;
    const precioLista = precioListaAproximado(precioFinal, descuento);
    return [["Lentes de contacto", Pricing.formatoMoneda(precioLista), `${descuento}%`, Pricing.formatoMoneda(precioFinal)]];
  }

  const filas = [];

  // Fila Armazón
  if (registro.armazon && !registro.armazon.esPropio) {
    const armazon = await MarbellaDB.getByKey("armazones", registro.armazon.armazonId);
    const descuentoArmazon = armazon && armazon.participaEnPromo ? descuento : 0;
    const precioFinalArmazon = registro.desglose.subtotalArmazon;
    const precioListaArmazon = precioListaAproximado(precioFinalArmazon, descuentoArmazon);
    const modeloTexto = registro.armazon.modelo ? ` — ${registro.armazon.modelo}` : "";
    filas.push([
      `Armazón ${armazon ? armazon.nombre : ""}${modeloTexto}`,
      Pricing.formatoMoneda(precioListaArmazon),
      `${descuentoArmazon}%`,
      Pricing.formatoMoneda(precioFinalArmazon),
    ]);
  } else {
    filas.push(["Armazón (propio del cliente)", "—", "—", Pricing.formatoMoneda(0)]);
  }

  // Fila Micas + Tratamientos
  const mica = registro.mica ? await MarbellaDB.getByKey("micas", registro.mica.micaId) : null;
  const descuentoMicas = mica && mica.participaEnPromo ? descuento : 0;
  const precioFinalMicas = registro.desglose.subtotalMicaTratamientos;
  const precioListaMicas = precioListaAproximado(precioFinalMicas, descuentoMicas);
  const descripcionMica = mica ? `${mica.nombre} — ${registro.mica.serie}${registro.mica.serie === 1 ? "ra" : "da"} serie` : "Micas";

  filas.push([
    descripcionMica,
    Pricing.formatoMoneda(precioListaMicas),
    `${descuentoMicas}%`,
    Pricing.formatoMoneda(precioFinalMicas),
  ]);

  return filas;
}

window.PDFGenerador = {
  generarPDFCotizacion,
};
