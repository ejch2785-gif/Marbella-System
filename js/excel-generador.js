/* ============================================================
   MARBELLA SYSTEM — Exportación a Excel (Módulo 8)
   ------------------------------------------------------------
   Genera un .xlsx con una fila por cotización, usando ExcelJS
   (vendorizado en js/vendor/, sin CDN, funciona offline). Se
   cambió de SheetJS a ExcelJS porque la versión gratuita de
   SheetJS no permite colorear celdas ni dar formato de tabla.

   Columnas (en este orden exacto, confirmado con el cliente):
   Número de empleado, Nombre, Teléfono, Total, Anticipo,
   Pago 1..Pago 6 (vacíos, para llenar a mano conforme el
   cliente va abonando hasta 6 pagos), Saldo por pagar.

   El archivo se separa en una hoja por turno (1, 2, 3, o
   "Mixto" cuando no se capturó turno), para que cada turno
   tenga su propia lista.
   ============================================================ */

// Colores de marca (mismos que la app: navy, azul, turquesa, dorado).
const EXCEL_COLOR_NAVY = "FF14304D";
const EXCEL_COLOR_HEADER_TEXT = "FFFFFFFF";
const EXCEL_COLOR_FILA_PAR = "FFEEF3F8";
const EXCEL_COLOR_FILA_IMPAR = "FFFFFFFF";
const EXCEL_COLOR_BORDE = "FFDCE4EC";
const EXCEL_COLOR_TOTAL_TEXTO = "FF14304D";

function agruparPorTurno(cotizaciones) {
  const grupos = {};
  cotizaciones.forEach((c) => {
    const turno = (c.cliente.turno || "").trim() || "Mixto";
    if (!grupos[turno]) grupos[turno] = [];
    grupos[turno].push(c);
  });
  return grupos;
}

function ordenarNombresDeTurno(nombres) {
  return nombres.sort((a, b) => {
    if (a === "Mixto") return 1;
    if (b === "Mixto") return -1;
    const na = Number(a);
    const nb = Number(b);
    const esNumA = !isNaN(na);
    const esNumB = !isNaN(nb);
    if (esNumA && esNumB) return na - nb;
    if (esNumA) return -1;
    if (esNumB) return 1;
    return a.localeCompare(b);
  });
}

const COLUMNAS = [
  { header: "Número de empleado", key: "numeroEmpleado", width: 18 },
  { header: "Nombre", key: "nombre", width: 26 },
  { header: "Teléfono", key: "telefono", width: 15 },
  { header: "Total", key: "total", width: 13 },
  { header: "Anticipo", key: "anticipo", width: 13 },
  { header: "Pago 1", key: "pago1", width: 11 },
  { header: "Pago 2", key: "pago2", width: 11 },
  { header: "Pago 3", key: "pago3", width: 11 },
  { header: "Pago 4", key: "pago4", width: 11 },
  { header: "Pago 5", key: "pago5", width: 11 },
  { header: "Pago 6", key: "pago6", width: 11 },
  { header: "Saldo por pagar", key: "saldo", width: 16 },
];

function filaExcel(c) {
  return {
    numeroEmpleado: c.cliente.numeroEmpleado || "",
    nombre: c.cliente.nombre || "",
    telefono: c.cliente.telefono || "",
    total: c.desglose.total,
    anticipo: c.anticipo,
    pago1: null,
    pago2: null,
    pago3: null,
    pago4: null,
    pago5: null,
    pago6: null,
    saldo: c.saldoPorPagar,
  };
}

function darFormatoHoja(hoja, filas) {
  hoja.columns = COLUMNAS;

  // Encabezado: fondo navy, texto blanco, negritas.
  const filaEncabezado = hoja.getRow(1);
  filaEncabezado.height = 22;
  filaEncabezado.eachCell((celda) => {
    celda.fill = { type: "pattern", pattern: "solid", fgColor: { argb: EXCEL_COLOR_NAVY } };
    celda.font = { color: { argb: EXCEL_COLOR_HEADER_TEXT }, bold: true, size: 11 };
    celda.alignment = { vertical: "middle", horizontal: "center" };
    celda.border = {
      top: { style: "thin", color: { argb: EXCEL_COLOR_BORDE } },
      bottom: { style: "thin", color: { argb: EXCEL_COLOR_BORDE } },
      left: { style: "thin", color: { argb: EXCEL_COLOR_BORDE } },
      right: { style: "thin", color: { argb: EXCEL_COLOR_BORDE } },
    };
  });

  const columnasMoneda = ["total", "anticipo", "pago1", "pago2", "pago3", "pago4", "pago5", "pago6", "saldo"];

  filas.forEach((filaData, indice) => {
    const fila = hoja.addRow(filaData);
    const colorFondo = indice % 2 === 0 ? EXCEL_COLOR_FILA_IMPAR : EXCEL_COLOR_FILA_PAR;

    fila.eachCell({ includeEmpty: true }, (celda, colNumero) => {
      celda.fill = { type: "pattern", pattern: "solid", fgColor: { argb: colorFondo } };
      celda.border = {
        top: { style: "thin", color: { argb: EXCEL_COLOR_BORDE } },
        bottom: { style: "thin", color: { argb: EXCEL_COLOR_BORDE } },
        left: { style: "thin", color: { argb: EXCEL_COLOR_BORDE } },
        right: { style: "thin", color: { argb: EXCEL_COLOR_BORDE } },
      };
      const key = COLUMNAS[colNumero - 1]?.key;
      if (columnasMoneda.includes(key)) {
        celda.numFmt = '"$"#,##0';
        celda.alignment = { horizontal: "right" };
      }
    });

    // Resaltar la columna de Saldo por pagar (última) en negritas navy.
    const celdaSaldo = fila.getCell(COLUMNAS.length);
    celdaSaldo.font = { bold: true, color: { argb: EXCEL_COLOR_TOTAL_TEXTO } };
  });

  hoja.views = [{ state: "frozen", ySplit: 1 }];
  hoja.autoFilter = { from: "A1", to: `${String.fromCharCode(64 + COLUMNAS.length)}1` };
}

/**
 * Genera el archivo .xlsx con una hoja por turno, con colores de marca.
 * @param {Array<object>} cotizaciones - ya filtradas (por folio, fecha, etc.)
 * @param {string} [nombreSufijo] - texto opcional para el nombre del archivo.
 */
async function exportarCotizacionesExcel(cotizaciones, nombreSufijo) {
  if (!cotizaciones.length) {
    alert("No hay cotizaciones para exportar con esos filtros.");
    return;
  }

  const grupos = agruparPorTurno(cotizaciones);
  const nombresTurnos = ordenarNombresDeTurno(Object.keys(grupos));

  const libro = new ExcelJS.Workbook();
  libro.creator = "Marbella System";
  libro.created = new Date();

  nombresTurnos.forEach((turno) => {
    const filasOrdenadas = grupos[turno]
      .slice()
      .sort((a, b) => new Date(a.fecha) - new Date(b.fecha))
      .map(filaExcel);

    const nombreHoja = turno === "Mixto" ? "Mixto" : `Turno ${turno}`;
    const hoja = libro.addWorksheet(nombreHoja.substring(0, 31));
    darFormatoHoja(hoja, filasOrdenadas);
  });

  const buffer = await libro.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const fechaArchivo = new Date().toISOString().slice(0, 10);
  const sufijo = nombreSufijo ? `_${nombreSufijo}` : "";
  a.href = url;
  a.download = `Marbella_Cotizaciones_${fechaArchivo}${sufijo}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

window.ExcelGenerador = {
  exportarCotizacionesExcel,
};
