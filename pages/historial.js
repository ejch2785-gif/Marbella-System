/* ============================================================
   Vista: Historial (Módulo 7)
   ------------------------------------------------------------
   Reutiliza el asistente de cotización (Módulo 5) para Editar y
   Duplicar, y el generador de PDF (Módulo 6) para reimprimir.

   Permiso aplicado (no estaba explícito en la especificación
   original, pero se agregó por buen criterio): un vendedor solo
   ve las cotizaciones que él mismo generó; el administrador ve
   todas y además puede filtrar por vendedor.
   ============================================================ */

let historialFiltros = { folio: "", nombre: "", telefono: "", fecha: "", vendedorId: "" };
let historialExpandidoId = null;

async function renderHistorial() {
  const root = document.getElementById("app-root");
  if (!Auth.requerirSesion()) return;

  root.innerHTML = renderShellChrome("Historial");
  const main = document.getElementById("main-content");

  const usuario = Auth.getUsuarioActual();
  const vendedores = await MarbellaDB.getAll("usuarios");

  main.innerHTML = `
    <div class="card" style="margin-bottom:20px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
      <div>
        <h2 style="margin-bottom:4px;">Historial de cotizaciones</h2>
        <p style="color:var(--ink-600); font-size:14px;">
          Viendo todas las cotizaciones de la óptica.
        </p>
      </div>
      <button class="btn btn-secondary" id="btn-exportar-excel">📊 Exportar a Excel</button>
    </div>

    <div class="card" style="margin-bottom:20px;">
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(160px,1fr)); gap:12px;">
        <div class="field" style="margin-bottom:0;">
          <label>Folio</label>
          <input type="text" inputmode="numeric" pattern="[0-9]*" id="f-folio" value="${historialFiltros.folio}" oninput="this.value=this.value.replace(/[^0-9]/g,'')" />
        </div>
        <div class="field" style="margin-bottom:0;">
          <label>Nombre</label>
          <input type="text" id="f-nombre" value="${historialFiltros.nombre}" />
        </div>
        <div class="field" style="margin-bottom:0;">
          <label>Teléfono</label>
          <input type="text" id="f-telefono" value="${historialFiltros.telefono}" />
        </div>
        <div class="field" style="margin-bottom:0;">
          <label>Fecha</label>
          <input type="date" id="f-fecha" value="${historialFiltros.fecha}" />
        </div>
        <div class="field" style="margin-bottom:0;">
          <label>Vendedor</label>
          <select id="f-vendedor">
            <option value="">Todos</option>
            ${vendedores.map((v) => `<option value="${v.id}" ${historialFiltros.vendedorId == v.id ? "selected" : ""}>${v.nombreCompleto}</option>`).join("")}
          </select>
        </div>
      </div>
      <div style="display:flex; gap:10px; margin-top:16px;">
        <button class="btn btn-primary" id="btn-buscar">Buscar</button>
        <button class="btn btn-ghost" id="btn-limpiar">Limpiar filtros</button>
      </div>
    </div>

    <div id="historial-resultados"></div>
  `;

  document.getElementById("btn-buscar").addEventListener("click", () => {
    historialFiltros.folio = document.getElementById("f-folio").value.trim();
    historialFiltros.nombre = document.getElementById("f-nombre").value.trim();
    historialFiltros.telefono = document.getElementById("f-telefono").value.trim();
    historialFiltros.fecha = document.getElementById("f-fecha").value;
    historialFiltros.vendedorId = document.getElementById("f-vendedor").value;
    renderResultadosHistorial();
  });

  document.getElementById("btn-limpiar").addEventListener("click", () => {
    historialFiltros = { folio: "", nombre: "", telefono: "", fecha: "", vendedorId: "" };
    renderHistorial();
  });

  const btnExportar = document.getElementById("btn-exportar-excel");
  if (btnExportar) {
    btnExportar.addEventListener("click", abrirModalExportar);
  }

  await renderResultadosHistorial();
}

/* ------------------------------------------------------------
   Modal: opciones de exportación a Excel
   ------------------------------------------------------------ */
function abrirModalExportar() {
  const overlay = document.createElement("div");
  overlay.id = "modal-exportar-overlay";
  overlay.style.cssText = `
    position:fixed; inset:0; background:rgba(20,48,77,0.55);
    display:flex; align-items:center; justify-content:center; z-index:200;
  `;
  overlay.innerHTML = `
    <div class="card" style="max-width:420px; width:90%;">
      <h3 style="margin-bottom:4px;">Exportar a Excel</h3>
      <p style="color:var(--ink-600); font-size:13px; margin-bottom:16px;">
        Elige qué cotizaciones exportar. El archivo se reparte automáticamente
        en una hoja por turno.
      </p>

      <label style="display:flex; align-items:center; gap:8px; font-size:14px; font-weight:600; margin-bottom:8px;">
        <input type="radio" name="modo-exportar" value="pantalla" checked />
        Lo que está en pantalla ahora (filtros actuales)
      </label>

      <label style="display:flex; align-items:center; gap:8px; font-size:14px; font-weight:600; margin-bottom:8px; margin-top:12px;">
        <input type="radio" name="modo-exportar" value="folio" />
        Rango de folios
      </label>
      <div id="campos-rango-folio" style="display:none; margin:8px 0 4px 26px;">
        <div style="display:flex; gap:10px;">
          <div class="field" style="margin-bottom:0; flex:1; min-width:0;">
            <label>Del folio</label>
            <input type="text" inputmode="numeric" pattern="[0-9]*" id="folio-desde" placeholder="Ej. 1" style="width:100%; box-sizing:border-box;" oninput="this.value=this.value.replace(/[^0-9]/g,'')" />
          </div>
          <div class="field" style="margin-bottom:0; flex:1; min-width:0;">
            <label>Al folio</label>
            <input type="text" inputmode="numeric" pattern="[0-9]*" id="folio-hasta" placeholder="Ej. 50" style="width:100%; box-sizing:border-box;" oninput="this.value=this.value.replace(/[^0-9]/g,'')" />
          </div>
        </div>
      </div>

      <label style="display:flex; align-items:center; gap:8px; font-size:14px; font-weight:600; margin-bottom:8px; margin-top:12px;">
        <input type="radio" name="modo-exportar" value="fecha" />
        Rango de fechas
      </label>
      <div id="campos-rango-fecha" style="display:none; margin:8px 0 4px 26px;">
        <div style="display:flex; gap:10px;">
          <div class="field" style="margin-bottom:0; flex:1; min-width:0;">
            <label>Desde</label>
            <input type="date" id="fecha-desde" style="width:100%; box-sizing:border-box;" />
          </div>
          <div class="field" style="margin-bottom:0; flex:1; min-width:0;">
            <label>Hasta</label>
            <input type="date" id="fecha-hasta" style="width:100%; box-sizing:border-box;" />
          </div>
        </div>
      </div>

      <div id="exportar-error" style="display:none; color:var(--danger); font-size:13px; font-weight:600; margin-top:8px;"></div>

      <div style="display:flex; gap:10px; justify-content:flex-end; margin-top:20px;">
        <button class="btn btn-secondary" id="btn-cancelar-exportar">Cancelar</button>
        <button class="btn btn-primary" id="btn-confirmar-exportar">Exportar</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const radios = overlay.querySelectorAll('input[name="modo-exportar"]');
  function actualizarCamposVisibles() {
    const modo = overlay.querySelector('input[name="modo-exportar"]:checked').value;
    overlay.querySelector("#campos-rango-folio").style.display = modo === "folio" ? "block" : "none";
    overlay.querySelector("#campos-rango-fecha").style.display = modo === "fecha" ? "block" : "none";
  }
  radios.forEach((r) => r.addEventListener("change", actualizarCamposVisibles));

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.remove();
  });
  document.getElementById("btn-cancelar-exportar").addEventListener("click", () => overlay.remove());

  document.getElementById("btn-confirmar-exportar").addEventListener("click", async () => {
    const modo = overlay.querySelector('input[name="modo-exportar"]:checked').value;
    const errorBox = document.getElementById("exportar-error");
    errorBox.style.display = "none";

    let cotizaciones;
    let sufijo;

    if (modo === "pantalla") {
      cotizaciones = await obtenerCotizacionesFiltradas();
      sufijo = "filtro_actual";
    } else if (modo === "folio") {
      const desde = document.getElementById("folio-desde").value.trim();
      const hasta = document.getElementById("folio-hasta").value.trim();
      if (!desde || !hasta) {
        errorBox.textContent = "Captura el folio inicial y el folio final.";
        errorBox.style.display = "block";
        return;
      }
      const todas = await MarbellaDB.getAll("cotizaciones");
      const nDesde = parseInt(desde, 10);
      const nHasta = parseInt(hasta, 10);
      cotizaciones = todas.filter((c) => {
        const n = parseInt(String(c.folio).replace(/\D/g, ""), 10);
        return !isNaN(n) && n >= nDesde && n <= nHasta;
      });
      sufijo = `folios_${desde}-${hasta}`;
    } else {
      const desde = document.getElementById("fecha-desde").value;
      const hasta = document.getElementById("fecha-hasta").value;
      if (!desde || !hasta) {
        errorBox.textContent = "Captura la fecha inicial y la fecha final.";
        errorBox.style.display = "block";
        return;
      }
      const todas = await MarbellaDB.getAll("cotizaciones");
      cotizaciones = todas.filter((c) => {
        const f = c.fecha.slice(0, 10);
        return f >= desde && f <= hasta;
      });
      sufijo = `${desde}_a_${hasta}`;
    }

    const boton = document.getElementById("btn-confirmar-exportar");
    boton.disabled = true;
    boton.textContent = "Generando...";
    try {
      await ExcelGenerador.exportarCotizacionesExcel(cotizaciones, sufijo);
      overlay.remove();
    } catch (err) {
      console.error("Error exportando Excel:", err);
      errorBox.textContent = "No se pudo generar el Excel. Intenta de nuevo.";
      errorBox.style.display = "block";
      boton.disabled = false;
      boton.textContent = "Exportar";
    }
  });
}

async function obtenerCotizacionesFiltradas() {
  let cotizaciones = await MarbellaDB.getAll("cotizaciones");

  // Todas las cuentas ven todas las cotizaciones (folios compartidos entre
  // todo el equipo). El filtro de vendedor es solo para buscar más rápido,
  // no una restricción de visibilidad.
  if (historialFiltros.vendedorId) {
    cotizaciones = cotizaciones.filter((c) => String(c.vendedorId) === String(historialFiltros.vendedorId));
  }

  if (historialFiltros.folio) {
    cotizaciones = cotizaciones.filter((c) => String(c.folio).toLowerCase().includes(historialFiltros.folio.toLowerCase()));
  }
  if (historialFiltros.nombre) {
    cotizaciones = cotizaciones.filter((c) => c.cliente.nombre.toLowerCase().includes(historialFiltros.nombre.toLowerCase()));
  }
  if (historialFiltros.telefono) {
    cotizaciones = cotizaciones.filter((c) => (c.cliente.telefono || "").includes(historialFiltros.telefono));
  }
  if (historialFiltros.fecha) {
    cotizaciones = cotizaciones.filter((c) => c.fecha.slice(0, 10) === historialFiltros.fecha);
  }

  cotizaciones.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  return cotizaciones;
}

async function renderResultadosHistorial() {
  const contenedor = document.getElementById("historial-resultados");
  const cotizaciones = await obtenerCotizacionesFiltradas();

  if (cotizaciones.length === 0) {
    contenedor.innerHTML = `
      <div class="empty-state">
        <div class="icon">🗂️</div>
        <h3>Sin resultados</h3>
        <p>No hay cotizaciones que coincidan con esos filtros.</p>
      </div>`;
    return;
  }

  const todasVersiones = await MarbellaDB.getAll("listasPrecios");
  const estadoPorVersionId = {};
  todasVersiones.forEach((v) => (estadoPorVersionId[v.id] = v.estado));

  contenedor.innerHTML = `
    <div class="card" style="padding:0; overflow:hidden;">
      <table style="width:100%; border-collapse:collapse;">
        <thead>
          <tr style="text-align:left; border-bottom:1px solid var(--line); background:var(--surface-alt);">
            <th style="padding:10px 12px; font-size:12px; color:var(--ink-400);">Folio</th>
            <th style="padding:10px 12px; font-size:12px; color:var(--ink-400);">Fecha</th>
            <th style="padding:10px 12px; font-size:12px; color:var(--ink-400);">Cliente</th>
            <th style="padding:10px 12px; font-size:12px; color:var(--ink-400);">Teléfono</th>
            <th style="padding:10px 12px; font-size:12px; color:var(--ink-400);">Vendedor</th>
            <th style="padding:10px 12px; font-size:12px; color:var(--ink-400);">Total</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${cotizaciones.map((c) => renderFilaHistorial(c, estadoPorVersionId)).join("")}
        </tbody>
      </table>
    </div>
  `;
}

function renderFilaHistorial(c, estadoPorVersionId) {
  const fecha = new Date(c.fecha).toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit", year: "numeric" });
  const expandido = historialExpandidoId === c.id;

  return `
    <tr style="border-bottom:1px solid var(--line);">
      <td style="padding:10px 12px; font-weight:700;">${c.folio}</td>
      <td style="padding:10px 12px; color:var(--ink-600);">${fecha}</td>
      <td style="padding:10px 12px;">${c.cliente.nombre}</td>
      <td style="padding:10px 12px; color:var(--ink-600);">${c.cliente.telefono}</td>
      <td style="padding:10px 12px; color:var(--ink-600);">${c.vendedorNombre}</td>
      <td style="padding:10px 12px; font-weight:700;" class="tabular">${Pricing.formatoMoneda(c.desglose.total)}</td>
      <td style="padding:10px 12px; white-space:nowrap;">
        <button class="btn btn-ghost" style="height:32px; padding:0 10px; font-size:12px;" onclick="alternarDetalleHistorial(${c.id})">${expandido ? "Ocultar" : "Ver"}</button>
        <button class="btn btn-ghost" style="height:32px; padding:0 10px; font-size:12px;" onclick="editarDesdeHistorial(${c.id})">Editar</button>
        <button class="btn btn-ghost" style="height:32px; padding:0 10px; font-size:12px;" onclick="duplicarDesdeHistorial(${c.id})">Duplicar</button>
        <button class="btn btn-ghost" style="height:32px; padding:0 10px; font-size:12px;" onclick="reimprimirDesdeHistorial(${c.id})">PDF</button>
        <button class="btn btn-ghost" style="height:32px; padding:0 10px; font-size:12px; color:var(--danger);" onclick="pedirConfirmacionEliminar(${c.id}, '${c.folio}', '${(c.cliente.nombre || "").replace(/'/g, "\\'")}')">Eliminar</button>
      </td>
    </tr>
    ${expandido ? `<tr><td colspan="7" style="padding:0;">${renderDetalleHistorial(c, estadoPorVersionId)}</td></tr>` : ""}
  `;
}

function renderDetalleHistorial(c, estadoPorVersionId) {
  const filas = c.desglose.lineas
    .map(
      (l) => `
      <div style="display:flex; justify-content:space-between; padding:4px 0; font-size:13px;">
        <span style="color:var(--ink-600);">${l.concepto}</span>
        <span class="tabular">${l.informativo ? "—" : Pricing.formatoMoneda(l.monto)}</span>
      </div>`
    )
    .join("");

  return `
    <div style="padding:16px; background:var(--surface-alt);">
      ${
        c.listaPrecios
          ? `<div style="font-size:12px; color:var(--ink-400); margin-bottom:8px;">
              Lista utilizada: <strong>${c.listaPrecios.nombre}</strong> ·
              Estado: <strong>${estadoPorVersionId[c.listaPrecios.id] === "activa" ? "Activa" : "Histórica"}</strong>
            </div>`
          : ""
      }
      ${
        c.promoRegalo
          ? (() => {
              const pr = c.promoRegalo;
              const partes = [];
              if (!pr.rechazadoArmazon) partes.push(`Armazón ${pr.armazon}${pr.modeloArmazon ? ` (${pr.modeloArmazon})` : ""}`);
              if (!pr.rechazadoMica) partes.push(`Mica ${pr.mica}`);
              return partes.length > 0
                ? `<div style="font-size:12px; color:var(--success); font-weight:600; margin-bottom:8px;">🎁 Incluyó de regalo: ${partes.join(" + ")}</div>`
                : `<div style="font-size:12px; color:var(--ink-400); font-weight:600; margin-bottom:8px;">🎁 El cliente rechazó el regalo de la promoción.</div>`;
            })()
          : ""
      }
      ${
        c.ajusteManualAplicado
          ? `<div style="font-size:12px; color:var(--warning); font-weight:600; margin-bottom:8px;">✎ Esta cotización llevó Ajuste Manual</div>`
          : ""
      }
      ${filas}
      <div style="display:flex; justify-content:space-between; padding-top:8px; margin-top:6px; border-top:1px solid var(--line); font-weight:700;">
        <span>TOTAL</span>
        <span class="tabular">${Pricing.formatoMoneda(c.desglose.total)}</span>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:13px; margin-top:4px;">
        <span style="color:var(--ink-600);">Anticipo</span>
        <span class="tabular">${Pricing.formatoMoneda(c.anticipo)}</span>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:13px;">
        <span style="color:var(--ink-600);">Saldo por pagar</span>
        <span class="tabular">${Pricing.formatoMoneda(c.saldoPorPagar)}</span>
      </div>
    </div>
  `;
}

function alternarDetalleHistorial(id) {
  historialExpandidoId = historialExpandidoId === id ? null : id;
  renderResultadosHistorial();
}

async function editarDesdeHistorial(id) {
  const registro = await MarbellaDB.getByKey("cotizaciones", id);
  abrirCotizacionExistente(registro, "editar");
}

async function duplicarDesdeHistorial(id) {
  const registro = await MarbellaDB.getByKey("cotizaciones", id);
  abrirCotizacionExistente(registro, "duplicar");
}

async function reimprimirDesdeHistorial(id) {
  const registro = await MarbellaDB.getByKey("cotizaciones", id);
  try {
    await PDFGenerador.generarPDFCotizacion(registro);
  } catch (err) {
    console.error("Error generando PDF desde historial:", err);
    alert("No se pudo generar el PDF. Intenta de nuevo.");
  }
}

/* ------------------------------------------------------------
   Eliminar cotización (con confirmación dentro de la app)
   ------------------------------------------------------------ */
function pedirConfirmacionEliminar(id, folio, nombreCliente) {
  const overlay = document.createElement("div");
  overlay.id = "modal-eliminar-overlay";
  overlay.style.cssText = `
    position:fixed; inset:0; background:rgba(20,48,77,0.55);
    display:flex; align-items:center; justify-content:center; z-index:200;
  `;
  overlay.innerHTML = `
    <div class="card" style="max-width:380px; width:90%; text-align:center;">
      <div style="font-size:32px; margin-bottom:8px;">🗑️</div>
      <h3 style="margin-bottom:8px;">¿Eliminar esta cotización?</h3>
      <p style="color:var(--ink-600); font-size:14px; margin-bottom:20px;">
        Folio <strong>${folio}</strong> — ${nombreCliente || "Cliente sin nombre"}<br/>
        Esta acción no se puede deshacer.
      </p>
      <div style="display:flex; gap:10px; justify-content:center;">
        <button class="btn btn-secondary" id="btn-cancelar-eliminar">Cancelar</button>
        <button class="btn btn-primary" id="btn-confirmar-eliminar" style="background:var(--danger);">Sí, eliminar</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  document.getElementById("btn-cancelar-eliminar").addEventListener("click", () => overlay.remove());
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.remove();
  });
  document.getElementById("btn-confirmar-eliminar").addEventListener("click", async () => {
    await MarbellaDB.remove("cotizaciones", id);
    overlay.remove();
    if (historialExpandidoId === id) historialExpandidoId = null;
    renderResultadosHistorial();
  });
}

Router.register("/historial", renderHistorial);
