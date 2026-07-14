/* ============================================================
   Vista: Nueva Cotización (Módulo 5)
   ------------------------------------------------------------
   Asistente paso a paso. El estado de todo lo que el vendedor
   va capturando vive en `cotizacionState` mientras dura el
   flujo; solo se guarda en IndexedDB hasta el paso final.

   El PDF (Módulo 6) y el Historial (Módulo 7) todavía no
   existen — por ahora, al guardar, la cotización queda en la
   base de datos local y se muestra una confirmación con folio.
   ============================================================ */

let cotizacionState = null;
let pasoActual = 0;

function estadoInicialCotizacion() {
  return {
    tipoProducto: null, // "mica" | "lentesContacto"
    cliente: { nombre: "", edad: "", telefono: "", domicilio: "", numeroEmpleado: "", turno: "", area: "" },
    graduacion: {
      anteriorOD: { esf: "", cil: "", eje: "", add: "" },
      anteriorOI: { esf: "", cil: "", eje: "", add: "" },
      nuevaOD: { esf: "", cil: "", eje: "", add: "" },
      nuevaOI: { esf: "", cil: "", eje: "", add: "" },
      dip: "",
      altura: "",
      observaciones: "",
    },
    mica: { micaId: "", serie: 1, adicional: "ninguno", arSeleccionado: false, tratamientoId: "", colorId: "" },
    armazon: { armazonId: "", esPropio: false, modelo: "" },
    mejoraRegalo: { mejorarMica: false, micaId: "", serie: 1, tratamientoId: "", mejorarArmazon: false, armazonId: "" },
    regaloOpciones: { modeloArmazon: "", rechazarRegalo: false },
    anticipo: 0,
    folio: "",
    ajusteManual: null,
  };
}

function obtenerPasos() {
  const pasos = [
    { id: "tipo", label: "Producto" },
    { id: "cliente", label: "Cliente" },
    { id: "graduacion", label: "Graduación" },
  ];
  if (cotizacionState.tipoProducto === "mica") {
    pasos.push({ id: "mica_armazon", label: "Mica y armazón" });
  } else if (cotizacionState.tipoProducto === "lentesContacto") {
    pasos.push({ id: "lentes", label: "Lentes de contacto" });
  }
  pasos.push({ id: "anticipo", label: "Anticipo" });
  pasos.push({ id: "vista_previa", label: "Vista previa" });
  return pasos;
}

async function renderNuevaCotizacion() {
  const root = document.getElementById("app-root");
  if (!Auth.requerirSesion()) return;

  if (!cotizacionState) {
    cotizacionState = estadoInicialCotizacion();
    pasoActual = 0;
  }

  root.innerHTML = renderShellChrome("Nueva cotización");
  await renderPasoActual();
}

async function renderPasoActual() {
  const main = document.getElementById("main-content");
  const pasos = obtenerPasos();
  if (pasoActual >= pasos.length) pasoActual = pasos.length - 1;
  const pasoId = pasos[pasoActual].id;

  const barraPasos = pasos
    .map((p, i) => {
      const estado = i === pasoActual ? "activo" : i < pasoActual ? "hecho" : "pendiente";
      const color = estado === "pendiente" ? "var(--ink-400)" : "var(--navy-900)";
      const peso = estado === "activo" ? "700" : "500";
      return `<span style="color:${color}; font-weight:${peso}; font-size:13px;">${i + 1}. ${p.label}</span>`;
    })
    .join(`<span style="color:var(--line);">›</span>`);

  main.innerHTML = `
    <div class="card" style="margin-bottom:20px; display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
      ${barraPasos}
    </div>
    <div class="card" id="paso-contenido" style="max-width:760px;"></div>
  `;

  const contenedor = document.getElementById("paso-contenido");

  if (pasoId === "tipo") return renderPasoTipo(contenedor);
  if (pasoId === "cliente") return renderPasoCliente(contenedor);
  if (pasoId === "graduacion") return renderPasoGraduacion(contenedor);
  if (pasoId === "mica_armazon") return renderPasoMicaArmazon(contenedor);
  if (pasoId === "lentes") return renderPasoLentes(contenedor);
  if (pasoId === "anticipo") return renderPasoAnticipo(contenedor);
  if (pasoId === "vista_previa") return renderPasoVistaPrevia(contenedor);
}

function botonesNavegacion(contenedor, { deshabilitarSiguiente = false, onSiguiente = null, textoSiguiente = "Siguiente" } = {}) {
  const pasos = obtenerPasos();
  const esUltimo = pasoActual === pasos.length - 1;

  const nav = document.createElement("div");
  nav.style.display = "flex";
  nav.style.justifyContent = "space-between";
  nav.style.marginTop = "24px";
  nav.innerHTML = `
    <button class="btn btn-ghost" id="btn-atras" ${pasoActual === 0 ? "disabled" : ""}>← Atrás</button>
    ${esUltimo ? "" : `<button class="btn btn-accent" id="btn-siguiente" ${deshabilitarSiguiente ? "disabled" : ""}>${textoSiguiente}</button>`}
  `;
  contenedor.appendChild(nav);

  document.getElementById("btn-atras").addEventListener("click", () => {
    pasoActual--;
    renderPasoActual();
  });

  if (!esUltimo) {
    document.getElementById("btn-siguiente").addEventListener("click", async () => {
      if (onSiguiente) {
        const valido = await onSiguiente();
        if (valido === false) return;
      }
      pasoActual++;
      renderPasoActual();
    });
  }
}

/* ------------------------------------------------------------
   PASO: Tipo de producto
   ------------------------------------------------------------ */
function renderPasoTipo(contenedor) {
  contenedor.innerHTML = `
    <h2 style="margin-bottom:16px;">¿Qué vamos a cotizar?</h2>
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px;">
      <button class="card" id="opt-mica" style="cursor:pointer; text-align:left; border:2px solid ${cotizacionState.tipoProducto === "mica" ? "var(--blue-600)" : "var(--line)"};">
        <div style="font-size:28px; margin-bottom:8px;">👓</div>
        <strong>Armazón con mica</strong>
        <p style="color:var(--ink-600); font-size:13px; margin-top:6px;">Micas graduadas, tratamientos y armazón.</p>
      </button>
      <button class="card" id="opt-lentes" style="cursor:pointer; text-align:left; border:2px solid ${cotizacionState.tipoProducto === "lentesContacto" ? "var(--blue-600)" : "var(--line)"};">
        <div style="font-size:28px; margin-bottom:8px;">🔵</div>
        <strong>Lentes de contacto</strong>
        <p style="color:var(--ink-600); font-size:13px; margin-top:6px;">Soft Lens + kit de inicio + estuche.</p>
      </button>
    </div>
  `;

  contenedor.querySelector("#opt-mica").addEventListener("click", () => {
    cotizacionState.tipoProducto = "mica";
    renderPasoActual();
  });
  contenedor.querySelector("#opt-lentes").addEventListener("click", () => {
    cotizacionState.tipoProducto = "lentesContacto";
    renderPasoActual();
  });

  botonesNavegacion(contenedor, {
    deshabilitarSiguiente: !cotizacionState.tipoProducto,
    onSiguiente: () => !!cotizacionState.tipoProducto,
  });
}

/* ------------------------------------------------------------
   PASO: Datos del cliente
   ------------------------------------------------------------ */
function renderPasoCliente(contenedor) {
  const c = cotizacionState.cliente;
  contenedor.innerHTML = `
    <h2 style="margin-bottom:16px;">Datos del cliente</h2>
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px,1fr)); gap:4px 16px;">
      <div class="field"><label>Nombre *</label><input type="text" id="c-nombre" value="${c.nombre}" /></div>
      <div class="field"><label>Edad</label><input type="number" id="c-edad" value="${c.edad}" /></div>
      <div class="field"><label>Teléfono *</label><input type="text" id="c-telefono" value="${c.telefono}" /></div>
      <div class="field"><label>Domicilio</label><input type="text" id="c-domicilio" value="${c.domicilio}" /></div>
      <div class="field"><label>Número de empleado</label><input type="text" id="c-numeroEmpleado" value="${c.numeroEmpleado}" /></div>
      <div class="field"><label>Turno</label><input type="text" id="c-turno" value="${c.turno}" /></div>
      <div class="field"><label>Área</label><input type="text" id="c-area" value="${c.area}" /></div>
    </div>
    <div id="cliente-error" style="display:none; color:var(--danger); font-size:13px; font-weight:600; margin-top:8px;"></div>
  `;

  botonesNavegacion(contenedor, {
    onSiguiente: () => {
      c.nombre = document.getElementById("c-nombre").value.trim();
      c.edad = document.getElementById("c-edad").value;
      c.telefono = document.getElementById("c-telefono").value.trim();
      c.domicilio = document.getElementById("c-domicilio").value;
      c.numeroEmpleado = document.getElementById("c-numeroEmpleado").value;
      c.turno = document.getElementById("c-turno").value;
      c.area = document.getElementById("c-area").value;

      if (!c.nombre || !c.telefono) {
        const err = document.getElementById("cliente-error");
        err.textContent = "Captura al menos el nombre y el teléfono del cliente.";
        err.style.display = "block";
        return false;
      }
      return true;
    },
  });
}

/* ------------------------------------------------------------
   PASO: Graduación
   ------------------------------------------------------------ */
function filaGraduacion(prefijo, etiqueta, valores) {
  return `
    <tr>
      <td style="padding:6px 8px; font-weight:600; color:var(--ink-600); font-size:13px;">${etiqueta}</td>
      <td><input type="text" id="${prefijo}-esf" value="${valores.esf}" style="width:100%; height:38px; border:1.5px solid var(--line); border-radius:6px; padding:0 6px;" /></td>
      <td><input type="text" id="${prefijo}-cil" value="${valores.cil}" style="width:100%; height:38px; border:1.5px solid var(--line); border-radius:6px; padding:0 6px;" /></td>
      <td><input type="text" id="${prefijo}-eje" value="${valores.eje}" style="width:100%; height:38px; border:1.5px solid var(--line); border-radius:6px; padding:0 6px;" /></td>
      <td><input type="text" id="${prefijo}-add" value="${valores.add}" style="width:100%; height:38px; border:1.5px solid var(--line); border-radius:6px; padding:0 6px;" /></td>
    </tr>`;
}

function renderPasoGraduacion(contenedor) {
  const g = cotizacionState.graduacion;

  contenedor.innerHTML = `
    <h2 style="margin-bottom:8px;">Graduación</h2>
    <p style="color:var(--ink-600); font-size:13px; margin-bottom:8px;">Todos estos campos son opcionales — captura lo que el optometrista te indique.</p>

    <div class="eyebrow" style="margin:16px 0 8px;">Graduación anterior</div>
    <table style="width:100%; border-collapse:collapse; margin-bottom:8px;">
      <thead><tr><th></th><th style="font-size:12px; color:var(--ink-400); text-align:left;">ESF</th><th style="font-size:12px; color:var(--ink-400); text-align:left;">CIL</th><th style="font-size:12px; color:var(--ink-400); text-align:left;">EJE</th><th style="font-size:12px; color:var(--ink-400); text-align:left;">ADD</th></tr></thead>
      <tbody>
        ${filaGraduacion("ant-od", "Ojo Derecho", g.anteriorOD)}
        ${filaGraduacion("ant-oi", "Ojo Izquierdo", g.anteriorOI)}
      </tbody>
    </table>

    <div class="eyebrow" style="margin:16px 0 8px;">Graduación nueva (obtenida)</div>
    <table style="width:100%; border-collapse:collapse; margin-bottom:16px;">
      <thead><tr><th></th><th style="font-size:12px; color:var(--ink-400); text-align:left;">ESF</th><th style="font-size:12px; color:var(--ink-400); text-align:left;">CIL</th><th style="font-size:12px; color:var(--ink-400); text-align:left;">EJE</th><th style="font-size:12px; color:var(--ink-400); text-align:left;">ADD</th></tr></thead>
      <tbody>
        ${filaGraduacion("nva-od", "Ojo Derecho", g.nuevaOD)}
        ${filaGraduacion("nva-oi", "Ojo Izquierdo", g.nuevaOI)}
      </tbody>
    </table>

    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(160px,1fr)); gap:4px 16px;">
      <div class="field"><label>DIP (mm)</label><input type="text" id="g-dip" value="${g.dip}" /></div>
      <div class="field"><label>Altura (mm)</label><input type="text" id="g-altura" value="${g.altura}" /></div>
    </div>
    <div class="field"><label>Observaciones</label><textarea id="g-observaciones" rows="2">${g.observaciones}</textarea></div>
  `;

  botonesNavegacion(contenedor, {
    onSiguiente: () => {
      const leer = (id) => document.getElementById(id).value;
      g.anteriorOD = { esf: leer("ant-od-esf"), cil: leer("ant-od-cil"), eje: leer("ant-od-eje"), add: leer("ant-od-add") };
      g.anteriorOI = { esf: leer("ant-oi-esf"), cil: leer("ant-oi-cil"), eje: leer("ant-oi-eje"), add: leer("ant-oi-add") };
      g.nuevaOD = { esf: leer("nva-od-esf"), cil: leer("nva-od-cil"), eje: leer("nva-od-eje"), add: leer("nva-od-add") };
      g.nuevaOI = { esf: leer("nva-oi-esf"), cil: leer("nva-oi-cil"), eje: leer("nva-oi-eje"), add: leer("nva-oi-add") };
      g.dip = leer("g-dip");
      g.altura = leer("g-altura");
      g.observaciones = document.getElementById("g-observaciones").value;
      return true;
    },
  });
}

/* ------------------------------------------------------------
   PASO: Mica y Armazón (combinados, con total en vivo)
   ------------------------------------------------------------ */
async function renderPasoMicaArmazon(contenedor) {
  const m = cotizacionState.mica;
  const a = cotizacionState.armazon;
  const micas = Pricing.ordenarSegunLista(await MarbellaDB.getAll("micas"), [
    "cr39", "hi_index", "blueray", "poli_blanco", "poli_blueray",
  ]);
  const armazones = Pricing.ordenarSegunLista(await MarbellaDB.getAll("armazones"), [
    "verde", "amarillo", "azul", "rojo", "rosa", "naranja", "morado", "negro",
  ]);

  contenedor.innerHTML = `
    <div style="display:grid; grid-template-columns: 1fr 320px; gap:24px; align-items:flex-start;">
      <div>
        <h2 style="margin-bottom:16px;">Mica y tratamientos</h2>

        <div class="field">
          <label>Mica</label>
          <select id="m-mica">
            <option value="">Selecciona una mica</option>
            ${micas.map((mi) => `<option value="${mi.id}" ${m.micaId === mi.id ? "selected" : ""}>${mi.nombre}</option>`).join("")}
          </select>
        </div>

        <div class="field">
          <label>Serie</label>
          <select id="m-serie">
            <option value="1" ${m.serie === 1 ? "selected" : ""}>1ra serie</option>
            <option value="2" ${m.serie === 2 ? "selected" : ""}>2da serie</option>
            <option value="3" ${m.serie === 3 ? "selected" : ""}>3ra serie</option>
          </select>
        </div>

        <div class="field">
          <label>Adicional</label>
          <select id="m-adicional">
            <option value="ninguno" ${m.adicional === "ninguno" ? "selected" : ""}>Sin adicional</option>
            <option value="flatTop" ${m.adicional === "flatTop" ? "selected" : ""}>Flat Top</option>
            <option value="progresivo" ${m.adicional === "progresivo" ? "selected" : ""}>Progresivo</option>
          </select>
        </div>

        <div class="field" id="m-campo-columna-ar" style="display:none;">
          <label>Columna (Policarbonato Blanco)</label>
          <select id="m-columna-ar">
            <option value="blanco" ${!m.arSeleccionado ? "selected" : ""}>Blanco</option>
            <option value="ar" ${m.arSeleccionado ? "selected" : ""}>A/R</option>
          </select>
        </div>

        <div class="field">
          <label>Tratamiento</label>
          <select id="m-tratamiento">
            <option value="">Ninguno</option>
          </select>
        </div>

        <div class="field" id="m-campo-color" style="display:none;">
          <label>Color</label>
          <select id="m-color"></select>
        </div>

        <div id="mica-error" style="display:none; color:var(--danger); font-size:13px; font-weight:600; margin-bottom:8px;"></div>

        <h2 style="margin:24px 0 16px;">Armazón</h2>

        <label style="display:flex; align-items:center; gap:10px; margin-bottom:16px; font-weight:600; color:var(--ink-600); font-size:14px;">
          <input type="checkbox" id="a-propio" ${a.esPropio ? "checked" : ""} style="width:18px;height:18px;" />
          El cliente va a usar su propio armazón (solo cambio de micas)
        </label>

        <div class="field" id="a-campo-armazon">
          <label>Armazón</label>
          <select id="a-armazon">
            <option value="">Selecciona un armazón</option>
            ${armazones.map((arm) => `<option value="${arm.id}" ${a.armazonId === arm.id ? "selected" : ""}>${arm.nombre}</option>`).join("")}
          </select>
        </div>

        <div class="field" id="a-campo-modelo">
          <label>Modelo del armazón</label>
          <input type="text" id="a-modelo" placeholder="Ej. Ray-Ban RB2140" value="${a.modelo || ""}" />
        </div>

        <div id="armazon-error" style="display:none; color:var(--danger); font-size:13px; font-weight:600; margin-top:8px;"></div>
      </div>

      <div class="card" id="total-vivo-box" style="position:sticky; top:0; background:var(--surface-alt);">
        <div class="eyebrow" style="margin-bottom:10px;">Total estimado</div>
        <div id="total-vivo-contenido" style="color:var(--ink-400); font-size:13px;">Elige una mica para calcular...</div>
      </div>
    </div>
  `;

  async function actualizarTratamientosDisponibles() {
    const micaId = document.getElementById("m-mica").value;
    const selTrat = document.getElementById("m-tratamiento");
    if (!micaId) {
      selTrat.innerHTML = `<option value="">Ninguno</option>`;
      return;
    }
    const opciones = await MotorReglas.obtenerOpcionesDisponibles(micaId);
    selTrat.innerHTML =
      `<option value="">Ninguno</option>` +
      opciones.tratamientosDisponibles
        .map((t) => `<option value="${t.id}" ${m.tratamientoId === t.id ? "selected" : ""}>${t.nombre}</option>`)
        .join("");
    actualizarVisibilidades();
  }

  function actualizarVisibilidades() {
    const micaId = document.getElementById("m-mica").value;
    const tratamientoId = document.getElementById("m-tratamiento").value;
    const adicional = document.getElementById("m-adicional").value;
    const hayFotoColores = tratamientoId === "foto_ar_colores" || tratamientoId === "foto_blue_colores";

    document.getElementById("m-campo-columna-ar").style.display =
      micaId === "poli_blanco" && adicional !== "ninguno" && !hayFotoColores ? "flex" : "none";
    document.getElementById("m-campo-color").style.display = hayFotoColores ? "flex" : "none";
  }

  function actualizarVisibilidadArmazon() {
    const propio = document.getElementById("a-propio").checked;
    document.getElementById("a-campo-armazon").style.display = propio ? "none" : "flex";
    document.getElementById("a-campo-modelo").style.display = propio ? "none" : "flex";
  }

  async function recalcularTotalVivo() {
    const micaId = document.getElementById("m-mica").value;
    const box = document.getElementById("total-vivo-contenido");

    if (!micaId) {
      box.innerHTML = `<span style="color:var(--ink-400);">Elige una mica para calcular...</span>`;
      return;
    }

    const columnaVisible = document.getElementById("m-campo-columna-ar").style.display !== "none";
    const colorVisible = document.getElementById("m-campo-color").style.display !== "none";
    const propio = document.getElementById("a-propio").checked;

    const seleccion = {
      micaId,
      serie: Number(document.getElementById("m-serie").value),
      adicional: document.getElementById("m-adicional").value,
      arSeleccionado: columnaVisible && document.getElementById("m-columna-ar").value === "ar",
      tratamientoId: document.getElementById("m-tratamiento").value || null,
      colorId: colorVisible ? document.getElementById("m-color").value || null : null,
      armazonId: propio ? null : document.getElementById("a-armazon").value || null,
    };

    const resultado = await MotorReglas.calcularDesglose(seleccion);

    if (resultado.error) {
      box.innerHTML = `<span style="color:var(--danger); font-size:13px;">${resultado.error}</span>`;
      return;
    }

    let promoHtml = "";
    let evalRegalo = { aplica: false };
    if (!propio) {
      evalRegalo = await MotorReglas.evaluarPromoRegalo(true);
      if (evalRegalo.aplica) {
        const ro = cotizacionState.regaloOpciones;
        promoHtml = ro.rechazarRegalo
          ? `<div style="font-size:12px; color:var(--ink-400); font-weight:600; margin-top:8px;">🎁 El cliente rechazó el regalo de esta promoción.</div>`
          : `<div style="font-size:12px; color:var(--success); font-weight:600; margin-top:8px;">🎁 Incluye regalo: Armazón ${evalRegalo.detalle.armazon} + Mica ${evalRegalo.detalle.mica}</div>`;
      }
    }

    let totalConMejora = resultado.total;
    let lineasMejora = [];

    if (evalRegalo.aplica) {
      const mr = cotizacionState.mejoraRegalo;
      const ro = cotizacionState.regaloOpciones;
      const mejorarMicaValida = mr.mejorarMica && !ro.rechazarRegalo;
      const mejorarArmazonValida = mr.mejorarArmazon && !ro.rechazarRegalo;
      if (mejorarMicaValida || mejorarArmazonValida) {
        const evalMejora = await MotorReglas.evaluarMejoraRegalo({
          mejorarMica: mejorarMicaValida,
          micaId: mr.micaId || null,
          serie: mr.serie,
          tratamientoId: mr.tratamientoId || null,
          mejorarArmazon: mejorarArmazonValida,
          armazonId: mr.armazonId || null,
        });
        if (!evalMejora.error) {
          lineasMejora = evalMejora.lineas;
          totalConMejora += evalMejora.costoExtraMica + evalMejora.costoExtraArmazon;
        }
      }
    }

    box.innerHTML = `
      ${resultado.lineas
        .map(
          (l) => `
        <div style="display:flex; justify-content:space-between; padding:4px 0; font-size:13px;">
          <span style="color:var(--ink-600);">${l.concepto}</span>
          <span class="tabular">${l.informativo ? "—" : Pricing.formatoMoneda(l.monto)}</span>
        </div>`
        )
        .join("")}
      ${lineasMejora
        .map(
          (l) => `
        <div style="display:flex; justify-content:space-between; padding:4px 0; font-size:13px;">
          <span style="color:var(--ink-600);">${l.concepto}</span>
          <span class="tabular">${Pricing.formatoMoneda(l.monto)}</span>
        </div>`
        )
        .join("")}
      <div style="display:flex; justify-content:space-between; padding-top:10px; margin-top:8px; border-top:2px solid var(--navy-900);">
        <span style="font-weight:700;">TOTAL</span>
        <span class="tabular" style="font-weight:700; font-size:18px; color:var(--navy-900);">${Pricing.formatoMoneda(totalConMejora)}</span>
      </div>
      ${promoHtml}
    `;

    if (evalRegalo.aplica) {
      renderControlesMejoraRegalo();
    } else {
      const cont = document.getElementById("mejora-regalo-controles");
      if (cont) cont.remove();
    }
  }

  function renderControlesMejoraRegalo() {
    let contenedorMejora = document.getElementById("mejora-regalo-controles");
    const yaExiste = !!contenedorMejora;
    if (!yaExiste) {
      contenedorMejora = document.createElement("div");
      contenedorMejora.id = "mejora-regalo-controles";
      contenedorMejora.className = "card";
      contenedorMejora.style.marginTop = "12px";
      contenedorMejora.style.background = "var(--surface-alt)";
      document.getElementById("total-vivo-box").insertAdjacentElement("afterend", contenedorMejora);
    }

    const mr = cotizacionState.mejoraRegalo;
    const ro = cotizacionState.regaloOpciones;

    // Si ya existe y el usuario está interactuando con él, no lo reconstruimos
    // desde cero para no perder el foco; solo la primera vez o si cambian
    // los checkboxes se reconstruye.
    if (!yaExiste || contenedorMejora.dataset.necesitaRedibujar === "true") {
      contenedorMejora.dataset.necesitaRedibujar = "false";
      contenedorMejora.innerHTML = `
        <div class="eyebrow" style="margin-bottom:10px;">Regalo de la promoción</div>

        <label style="display:flex; align-items:center; gap:8px; font-size:13px; font-weight:600; color:var(--ink-600); margin-bottom:8px;">
          <input type="checkbox" id="ro-rechazar-regalo" ${ro.rechazarRegalo ? "checked" : ""} style="width:16px;height:16px;" />
          El cliente rechaza el regalo de esta promoción
        </label>

        <div id="ro-seccion-regalo" style="display:${ro.rechazarRegalo ? "none" : "block"};">
          <div class="field" style="margin-bottom:12px;">
            <label>Modelo del armazón de regalo</label>
            <input type="text" id="ro-modelo-armazon" placeholder="Ej. Clásico redondo" value="${ro.modeloArmazon || ""}" />
          </div>

          <label style="display:flex; align-items:center; gap:8px; font-size:13px; font-weight:600; color:var(--ink-600); margin-bottom:8px;">
            <input type="checkbox" id="mr-mejorar-mica" ${mr.mejorarMica ? "checked" : ""} style="width:16px;height:16px;" />
            Mejorar la mica de regalo
          </label>
          <div id="mr-campos-mica" style="display:${mr.mejorarMica ? "block" : "none"}; margin-bottom:12px;">
            <div class="field" style="margin-bottom:8px;">
              <select id="mr-mica">
                ${micas.map((mi) => `<option value="${mi.id}" ${mr.micaId === mi.id ? "selected" : ""}>${mi.nombre}</option>`).join("")}
              </select>
            </div>
            <div style="display:flex; gap:8px;">
              <select id="mr-serie" style="flex:1; height:40px; border:1.5px solid var(--line); border-radius:8px;">
                <option value="1" ${mr.serie === 1 ? "selected" : ""}>1ra serie</option>
                <option value="2" ${mr.serie === 2 ? "selected" : ""}>2da serie</option>
                <option value="3" ${mr.serie === 3 ? "selected" : ""}>3ra serie</option>
              </select>
              <select id="mr-tratamiento" style="flex:1; height:40px; border:1.5px solid var(--line); border-radius:8px;">
                <option value="">Sin tratamiento</option>
                <option value="foto_normal" ${mr.tratamientoId === "foto_normal" ? "selected" : ""}>Foto Normal</option>
                <option value="polarizado" ${mr.tratamientoId === "polarizado" ? "selected" : ""}>Polarizado</option>
                <option value="entintado" ${mr.tratamientoId === "entintado" ? "selected" : ""}>Entintado</option>
              </select>
            </div>
          </div>

          <label style="display:flex; align-items:center; gap:8px; font-size:13px; font-weight:600; color:var(--ink-600); margin-bottom:8px;">
            <input type="checkbox" id="mr-mejorar-armazon" ${mr.mejorarArmazon ? "checked" : ""} style="width:16px;height:16px;" />
            Mejorar el armazón de regalo
          </label>
          <div id="mr-campos-armazon" style="display:${mr.mejorarArmazon ? "block" : "none"};">
            <select id="mr-armazon" style="width:100%; height:40px; border:1.5px solid var(--line); border-radius:8px;">
              ${armazones.map((arm) => `<option value="${arm.id}" ${mr.armazonId === arm.id ? "selected" : ""}>${arm.nombre}</option>`).join("")}
            </select>
          </div>
        </div>
      `;

      document.getElementById("ro-rechazar-regalo").addEventListener("change", (e) => {
        ro.rechazarRegalo = e.target.checked;
        if (ro.rechazarRegalo) {
          mr.mejorarMica = false;
          mr.mejorarArmazon = false;
          ro.modeloArmazon = "";
        }
        contenedorMejora.dataset.necesitaRedibujar = "true";
        recalcularTotalVivo();
      });
      document.getElementById("ro-modelo-armazon").addEventListener("input", (e) => {
        ro.modeloArmazon = e.target.value;
      });

      document.getElementById("mr-mejorar-mica").addEventListener("change", (e) => {
        mr.mejorarMica = e.target.checked;
        if (mr.mejorarMica && !mr.micaId) mr.micaId = micas[0]?.id || "";
        contenedorMejora.dataset.necesitaRedibujar = "true";
        recalcularTotalVivo();
      });
      document.getElementById("mr-mejorar-armazon").addEventListener("change", (e) => {
        mr.mejorarArmazon = e.target.checked;
        if (mr.mejorarArmazon && !mr.armazonId) mr.armazonId = armazones[0]?.id || "";
        contenedorMejora.dataset.necesitaRedibujar = "true";
        recalcularTotalVivo();
      });
      document.getElementById("mr-mica").addEventListener("change", (e) => {
        mr.micaId = e.target.value;
        recalcularTotalVivo();
      });
      document.getElementById("mr-serie").addEventListener("change", (e) => {
        mr.serie = Number(e.target.value);
        recalcularTotalVivo();
      });
      document.getElementById("mr-tratamiento").addEventListener("change", (e) => {
        mr.tratamientoId = e.target.value;
        recalcularTotalVivo();
      });
      document.getElementById("mr-armazon").addEventListener("change", (e) => {
        mr.armazonId = e.target.value;
        recalcularTotalVivo();
      });
    }
  }

  document.getElementById("m-mica").addEventListener("change", async () => {
    await actualizarTratamientosDisponibles();
    recalcularTotalVivo();
  });
  document.getElementById("m-tratamiento").addEventListener("change", () => {
    actualizarVisibilidades();
    recalcularTotalVivo();
  });
  ["m-serie", "m-adicional", "m-columna-ar", "m-color"].forEach((id) => {
    document.getElementById(id).addEventListener("change", () => {
      actualizarVisibilidades();
      recalcularTotalVivo();
    });
  });
  document.getElementById("a-propio").addEventListener("change", () => {
    actualizarVisibilidadArmazon();
    recalcularTotalVivo();
  });
  document.getElementById("a-armazon").addEventListener("change", recalcularTotalVivo);

  const colores = await MarbellaDB.getAll("coloresFoto");
  document.getElementById("m-color").innerHTML = colores
    .map((c) => `<option value="${c.id}" ${m.colorId === c.id ? "selected" : ""}>${c.nombre}</option>`)
    .join("");

  await actualizarTratamientosDisponibles();
  actualizarVisibilidadArmazon();
  await recalcularTotalVivo();

  botonesNavegacion(contenedor, {
    onSiguiente: async () => {
      m.micaId = document.getElementById("m-mica").value;
      m.serie = Number(document.getElementById("m-serie").value);
      m.adicional = document.getElementById("m-adicional").value;
      m.tratamientoId = document.getElementById("m-tratamiento").value || "";
      const columnaVisible = document.getElementById("m-campo-columna-ar").style.display !== "none";
      m.arSeleccionado = columnaVisible && document.getElementById("m-columna-ar").value === "ar";
      const colorVisible = document.getElementById("m-campo-color").style.display !== "none";
      m.colorId = colorVisible ? document.getElementById("m-color").value : "";

      if (!m.micaId) {
        mostrarErrorPaso("mica-error", "Selecciona una mica.");
        return false;
      }

      a.esPropio = document.getElementById("a-propio").checked;
      a.armazonId = a.esPropio ? "" : document.getElementById("a-armazon").value;
      a.modelo = a.esPropio ? "" : document.getElementById("a-modelo").value.trim();

      if (!a.esPropio && !a.armazonId) {
        mostrarErrorPaso("armazon-error", "Selecciona un armazón, o marca que el cliente usará el suyo.");
        return false;
      }

      const prueba = await MotorReglas.calcularDesglose({
        micaId: m.micaId,
        serie: m.serie,
        adicional: m.adicional,
        arSeleccionado: m.arSeleccionado,
        tratamientoId: m.tratamientoId || null,
        colorId: m.colorId || null,
        armazonId: a.esPropio ? null : a.armazonId,
      });
      if (prueba.error) {
        mostrarErrorPaso("mica-error", prueba.error);
        return false;
      }
      return true;
    },
  });
}

function mostrarErrorPaso(elementId, mensaje) {
  const el = document.getElementById(elementId);
  el.textContent = mensaje;
  el.style.display = "block";
}

/* ------------------------------------------------------------
   PASO: Lentes de contacto
   ------------------------------------------------------------ */
async function renderPasoLentes(contenedor) {
  const lentes = await MarbellaDB.getAll("lentesContacto");
  const descuento = await Pricing.obtenerDescuentoGeneralActivo();

  const filas = lentes
    .map((l) => {
      const precio = Pricing.calcularPrecioFinal(l.precioLista, l.participaEnPromo, descuento);
      return `
        <div style="display:flex; justify-content:space-between; padding:10px 0; border-bottom:1px solid var(--line);">
          <span>${l.nombre}</span>
          <span class="tabular" style="font-weight:600;">${Pricing.formatoMoneda(precio)}</span>
        </div>`;
    })
    .join("");

  contenedor.innerHTML = `
    <h2 style="margin-bottom:8px;">Lentes de contacto</h2>
    <p style="color:var(--ink-600); font-size:13px; margin-bottom:16px;">Se incluyen automáticamente los 3 conceptos, sin combinaciones adicionales.</p>
    ${filas}
  `;

  botonesNavegacion(contenedor);
}

/* ------------------------------------------------------------
   PASO: Anticipo
   ------------------------------------------------------------ */
function renderPasoAnticipo(contenedor) {
  contenedor.innerHTML = `
    <h2 style="margin-bottom:8px;">Anticipo</h2>
    <p style="color:var(--ink-600); font-size:13px; margin-bottom:16px;">
      Opcional. Si el cliente no deja anticipo, déjalo en 0.
    </p>
    <div class="field" style="max-width:220px;">
      <label>Anticipo</label>
      <input type="number" id="p-anticipo" value="${cotizacionState.anticipo}" />
    </div>
  `;

  botonesNavegacion(contenedor, {
    onSiguiente: () => {
      cotizacionState.anticipo = Number(document.getElementById("p-anticipo").value) || 0;
      return true;
    },
  });
}

/* ------------------------------------------------------------
   PASO: Vista previa + Guardar
   ------------------------------------------------------------ */
async function renderPasoVistaPrevia(contenedor) {
  contenedor.innerHTML = `<p style="color:var(--ink-400);">Calculando...</p>`;

  if (!cotizacionState.folio) {
    cotizacionState.folio = await generarFolioSugerido();
  }

  let resultado = await calcularResultadoFinal();

  if (resultado.error) {
    contenedor.innerHTML = `
      <div class="empty-state">
        <div class="icon">⚠️</div>
        <h3>No se pudo calcular la cotización</h3>
        <p>${resultado.error}</p>
      </div>`;
    botonesNavegacion(contenedor);
    return;
  }

  // Si ya se aplicó un Ajuste Manual antes (en este mismo recorrido del
  // asistente), lo reaplicamos sobre el cálculo fresco para no perderlo
  // al ir "Atrás" y volver a Vista Previa.
  if (cotizacionState.ajusteManual) {
    resultado = {
      ...resultado,
      lineas: cotizacionState.ajusteManual.lineas,
      subtotalMicaTratamientos: cotizacionState.ajusteManual.subtotalMicaTratamientos,
      subtotalArmazon: cotizacionState.ajusteManual.subtotalArmazon,
      total: cotizacionState.ajusteManual.total,
    };
  }

  const filasHtml = resultado.lineas
    .map(
      (l) => `
      <div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid var(--line); font-size:14px;">
        <span style="color:var(--ink-600);">${l.concepto}</span>
        <span class="tabular" style="font-weight:600;">${l.informativo ? "—" : Pricing.formatoMoneda(l.monto)}</span>
      </div>`
    )
    .join("");

  const promoRegaloHtml = (() => {
    if (!resultado.promoRegalo) return "";
    const pr = resultado.promoRegalo;
    const partes = [];
    if (!pr.rechazadoArmazon) partes.push(`Armazón ${pr.armazon}${pr.modeloArmazon ? ` (${pr.modeloArmazon})` : ""}`);
    if (!pr.rechazadoMica) partes.push(`Mica ${pr.mica} 1ra serie`);

    if (partes.length === 0) {
      return `
        <div class="card" style="background:var(--surface-alt); margin-bottom:16px;">
          <strong style="color:var(--ink-600);">🎁 Promoción de regalo</strong>
          <p style="font-size:14px; color:var(--ink-600); margin-top:4px;">
            El cliente rechazó el regalo de esta promoción.
          </p>
        </div>`;
    }

    return `
      <div class="card" style="background:rgba(46,155,95,0.08); border-color:var(--success); margin-bottom:16px;">
        <strong style="color:var(--success);">🎁 Promoción aplicada</strong>
        <p style="font-size:14px; color:var(--ink-600); margin-top:4px;">
          Se incluye de regalo: ${partes.join(" + ")}.
        </p>
      </div>`;
  })();

  const saldoPorPagar = resultado.total - cotizacionState.anticipo;

  contenedor.innerHTML = `
    <h2 style="margin-bottom:16px;">Vista previa</h2>

    <div class="field" style="max-width:220px;">
      <label>Folio</label>
      <input type="text" inputmode="numeric" pattern="[0-9]*" id="folio-input" value="${cotizacionState.folio}" oninput="this.value=this.value.replace(/[^0-9]/g,'')" />
    </div>
    <div id="folio-error" style="display:none; color:var(--danger); font-size:13px; font-weight:600; margin-bottom:8px;"></div>

    <div class="card" style="margin-bottom:16px; background:var(--surface-alt);">
      <strong>${cotizacionState.cliente.nombre}</strong>
      <p style="font-size:13px; color:var(--ink-600);">${cotizacionState.cliente.telefono}</p>
    </div>

    ${promoRegaloHtml}

    ${filasHtml}

    <div style="display:flex; justify-content:space-between; padding:10px 0; margin-top:8px; font-size:14px;">
      <span style="color:var(--ink-600);">Subtotal Micas y Tratamientos</span>
      <span class="tabular" style="font-weight:700;">${Pricing.formatoMoneda(resultado.subtotalMicaTratamientos)}</span>
    </div>
    <div style="display:flex; justify-content:space-between; padding:10px 0; font-size:14px;">
      <span style="color:var(--ink-600);">Subtotal Armazón</span>
      <span class="tabular" style="font-weight:700;">${Pricing.formatoMoneda(resultado.subtotalArmazon)}</span>
    </div>
    <div style="display:flex; justify-content:space-between; padding:14px 0; margin-top:8px; border-top:2px solid var(--navy-900);">
      <span style="font-weight:700; font-size:16px;">TOTAL</span>
      <span class="tabular" style="font-weight:700; font-size:20px; color:var(--navy-900);">${Pricing.formatoMoneda(resultado.total)}</span>
    </div>
    <div style="display:flex; justify-content:space-between; padding:6px 0; font-size:14px;">
      <span style="color:var(--ink-600);">Anticipo</span>
      <span class="tabular">${Pricing.formatoMoneda(cotizacionState.anticipo)}</span>
    </div>
    <div style="display:flex; justify-content:space-between; padding:6px 0; font-size:14px;">
      <span style="color:var(--ink-600);">Saldo por pagar</span>
      <span class="tabular" style="font-weight:700;">${Pricing.formatoMoneda(saldoPorPagar)}</span>
    </div>

    <div id="guardar-error" style="display:none; color:var(--danger); font-size:13px; font-weight:600; margin-top:12px;"></div>

    <div style="margin-top:16px; text-align:right;">
      ${
        cotizacionState.ajusteManual
          ? `<span style="font-size:12px; color:var(--warning); font-weight:600;">✎ Ajuste manual aplicado</span> ·
             <a href="#" id="link-quitar-ajuste" style="font-size:12px; color:var(--ink-400);">quitar</a> ·
             <a href="#" id="link-ajuste-manual" style="font-size:12px; color:var(--ink-400);">editar</a>`
          : `<a href="#" id="link-ajuste-manual" style="font-size:12px; color:var(--ink-400);">Ajuste Manual</a>`
      }
    </div>

    <div style="display:flex; justify-content:space-between; margin-top:12px;">
      <button class="btn btn-ghost" id="btn-atras">← Atrás</button>
      <button class="btn btn-primary" id="btn-guardar">Guardar cotización</button>
    </div>
  `;

  document.getElementById("link-ajuste-manual").addEventListener("click", (e) => {
    e.preventDefault();
    abrirModalAjusteManual(resultado);
  });

  const linkQuitar = document.getElementById("link-quitar-ajuste");
  if (linkQuitar) {
    linkQuitar.addEventListener("click", (e) => {
      e.preventDefault();
      cotizacionState.ajusteManual = null;
      renderPasoVistaPrevia(contenedor);
    });
  }

  document.getElementById("btn-atras").addEventListener("click", () => {
    pasoActual--;
    renderPasoActual();
  });

  document.getElementById("btn-guardar").addEventListener("click", async () => {
    const boton = document.getElementById("btn-guardar");
    const folioError = document.getElementById("folio-error");
    folioError.style.display = "none";

    const folioCapturado = document.getElementById("folio-input").value.trim();
    if (!folioCapturado) {
      folioError.textContent = "Captura un folio.";
      folioError.style.display = "block";
      return;
    }
    if (await folioYaExiste(folioCapturado, cotizacionState.editandoId || null)) {
      folioError.textContent = `El folio ${folioCapturado} ya existe en otra cotización. Usa uno distinto.`;
      folioError.style.display = "block";
      return;
    }
    cotizacionState.folio = folioCapturado;

    boton.disabled = true;
    boton.textContent = "Guardando...";
    await guardarCotizacion(resultado, saldoPorPagar);
  });
}

/**
 * Calcula el desglose completo (mica+tratamientos+armazón, o lentes de
 * contacto) más la promoción de regalo si aplica.
 */
async function calcularResultadoFinal() {
  if (cotizacionState.tipoProducto === "lentesContacto") {
    const lentes = await MarbellaDB.getAll("lentesContacto");
    const descuento = await Pricing.obtenerDescuentoGeneralActivo();
    let total = 0;
    const lineas = lentes.map((l) => {
      const precio = Pricing.calcularPrecioFinal(l.precioLista, l.participaEnPromo, descuento);
      total += precio;
      return { concepto: l.nombre, monto: precio, categoria: "micaTratamiento" };
    });
    return { lineas, subtotalMicaTratamientos: total, subtotalArmazon: 0, total, error: null, promoRegalo: null };
  }

  const m = cotizacionState.mica;
  const a = cotizacionState.armazon;

  const resultado = await MotorReglas.calcularDesglose({
    micaId: m.micaId,
    serie: m.serie,
    adicional: m.adicional,
    arSeleccionado: m.arSeleccionado,
    tratamientoId: m.tratamientoId || null,
    colorId: m.colorId || null,
    armazonId: a.esPropio ? null : a.armazonId,
  });

  if (resultado.error) return resultado;

  if (!a.esPropio && a.modelo) {
    resultado.lineas.push({ concepto: `Modelo del armazón: ${a.modelo}`, monto: 0, informativo: true });
  }

  let promoRegalo = null;
  if (!a.esPropio) {
    const evaluacion = await MotorReglas.evaluarPromoRegalo(true);
    if (evaluacion.aplica) {
      const ro = cotizacionState.regaloOpciones;
      promoRegalo = {
        ...evaluacion.detalle,
        rechazadoArmazon: ro.rechazarRegalo,
        rechazadoMica: ro.rechazarRegalo,
        modeloArmazon: ro.rechazarRegalo ? "" : ro.modeloArmazon,
      };

      const mr = cotizacionState.mejoraRegalo;
      const mejorarMicaValida = mr.mejorarMica && !ro.rechazarRegalo;
      const mejorarArmazonValida = mr.mejorarArmazon && !ro.rechazarRegalo;
      if (mejorarMicaValida || mejorarArmazonValida) {
        const evalMejora = await MotorReglas.evaluarMejoraRegalo({
          mejorarMica: mejorarMicaValida,
          micaId: mr.micaId || null,
          serie: mr.serie,
          tratamientoId: mr.tratamientoId || null,
          mejorarArmazon: mejorarArmazonValida,
          armazonId: mr.armazonId || null,
        });
        if (!evalMejora.error && (evalMejora.costoExtraMica || evalMejora.costoExtraArmazon)) {
          resultado.lineas.push(...evalMejora.lineas);
          resultado.subtotalMicaTratamientos += evalMejora.costoExtraMica;
          resultado.subtotalArmazon += evalMejora.costoExtraArmazon;
          resultado.total += evalMejora.costoExtraMica + evalMejora.costoExtraArmazon;
        }
      }
    }
  }

  return { ...resultado, promoRegalo };
}

async function generarFolioSugerido() {
  const config = (await MarbellaDB.getByKey("config", "folios")) || { ultimoFolioUsado: 0 };
  const cotizaciones = await MarbellaDB.getAll("cotizaciones");
  const maxEnCotizaciones = cotizaciones.reduce((max, c) => {
    const n = parseInt(String(c.folio).replace(/\D/g, ""), 10);
    return isNaN(n) ? max : Math.max(max, n);
  }, 0);
  return String(Math.max(config.ultimoFolioUsado, maxEnCotizaciones) + 1);
}

async function folioYaExiste(folio, idPropio = null) {
  const cotizaciones = await MarbellaDB.getAll("cotizaciones");
  return cotizaciones.some((c) => String(c.folio) === String(folio) && c.id !== idPropio);
}

async function actualizarUltimoFolioUsado(folio) {
  const n = parseInt(String(folio).replace(/\D/g, ""), 10);
  if (isNaN(n)) return;
  const config = (await MarbellaDB.getByKey("config", "folios")) || { clave: "folios", ultimoFolioUsado: 0 };
  if (n > config.ultimoFolioUsado) {
    config.ultimoFolioUsado = n;
    await MarbellaDB.put("config", config);
  }
}

async function guardarCotizacion(resultado, saldoPorPagar) {
  const usuario = Auth.getUsuarioActual();
  const folio = cotizacionState.folio;
  const esEdicion = !!cotizacionState.editandoId;
  const descuentoAplicado = await Pricing.obtenerDescuentoGeneralActivo();
  const versionActiva = await VersionesPrecios.obtenerVersionActiva();

  const registro = {
    folio,
    fecha: esEdicion ? cotizacionState.fechaOriginal || new Date().toISOString() : new Date().toISOString(),
    vendedorId: usuario.id,
    vendedorNombre: usuario.nombreCompleto,
    tipoProducto: cotizacionState.tipoProducto,
    cliente: cotizacionState.cliente,
    graduacion: cotizacionState.graduacion,
    mica: cotizacionState.tipoProducto === "mica" ? cotizacionState.mica : null,
    armazon: cotizacionState.tipoProducto === "mica" ? cotizacionState.armazon : null,
    desglose: {
      lineas: resultado.lineas,
      subtotalMicaTratamientos: resultado.subtotalMicaTratamientos,
      subtotalArmazon: resultado.subtotalArmazon,
      total: resultado.total,
    },
    descuentoAplicado,
    listaPrecios: { id: versionActiva.id, nombre: versionActiva.nombre },
    promoRegalo: resultado.promoRegalo || null,
    mejoraRegalo: resultado.promoRegalo && (cotizacionState.mejoraRegalo.mejorarMica || cotizacionState.mejoraRegalo.mejorarArmazon)
      ? cotizacionState.mejoraRegalo
      : null,
    anticipo: cotizacionState.anticipo,
    saldoPorPagar,
    estado: "guardada",
    ajusteManualAplicado: !!cotizacionState.ajusteManual,
  };

  if (esEdicion) {
    registro.id = cotizacionState.editandoId;
  }

  await MarbellaDB.put("cotizaciones", registro);
  mostrarConfirmacionGuardado(registro, esEdicion);
}

function mostrarConfirmacionGuardado(registro, esEdicion = false) {
  const contenedor = document.getElementById("paso-contenido");
  contenedor.innerHTML = `
    <div class="empty-state">
      <div class="icon">✅</div>
      <h3>${esEdicion ? "Cotización actualizada" : "Cotización guardada"}</h3>
      <p>Folio <strong>${registro.folio}</strong> — Total ${Pricing.formatoMoneda(registro.desglose.total)}</p>
      <div style="display:flex; gap:12px; margin-top:16px;">
        <button class="btn btn-primary" id="btn-generar-pdf">📄 Generar PDF</button>
        <button class="btn btn-secondary" onclick="Router.navigate('/historial')">Ir al Historial</button>
        <button class="btn btn-accent" onclick="iniciarNuevaCotizacionDesdeConfirmacion()">
          + Nueva cotización
        </button>
      </div>
      <div id="pdf-error" style="display:none; color:var(--danger); font-size:13px; font-weight:600; margin-top:12px;"></div>
    </div>
  `;

  document.getElementById("btn-generar-pdf").addEventListener("click", async () => {
    const boton = document.getElementById("btn-generar-pdf");
    boton.disabled = true;
    boton.textContent = "Generando...";
    try {
      await PDFGenerador.generarPDFCotizacion(registro);
      boton.textContent = "📄 Generar PDF";
      boton.disabled = false;
    } catch (err) {
      console.error("Error generando PDF:", err);
      const errBox = document.getElementById("pdf-error");
      errBox.textContent = "No se pudo generar el PDF. Intenta de nuevo.";
      errBox.style.display = "block";
      boton.textContent = "📄 Generar PDF";
      boton.disabled = false;
    }
  });
}

function iniciarNuevaCotizacionDesdeConfirmacion() {
  cotizacionState = null;
  pasoActual = 0;
  renderNuevaCotizacion();
}

let saltarReinicioCotizacion = false;

/**
 * Usado desde el Historial (Módulo 7) para abrir el asistente ya sea para
 * editar una cotización existente (se sobreescribe el mismo registro al
 * guardar) o para duplicarla (se guarda como una cotización nueva, con
 * folio nuevo, para comparar opciones con el mismo cliente).
 * @param {object} registro
 * @param {"editar"|"duplicar"} modo
 */
function abrirCotizacionExistente(registro, modo) {
  cotizacionState = {
    tipoProducto: registro.tipoProducto,
    cliente: { ...registro.cliente },
    graduacion: JSON.parse(JSON.stringify(registro.graduacion)),
    mica: registro.mica ? { ...registro.mica } : estadoInicialCotizacion().mica,
    armazon: registro.armazon ? { ...registro.armazon } : estadoInicialCotizacion().armazon,
    mejoraRegalo: registro.mejoraRegalo ? { ...registro.mejoraRegalo } : estadoInicialCotizacion().mejoraRegalo,
    regaloOpciones: registro.promoRegalo
      ? {
          modeloArmazon: registro.promoRegalo.modeloArmazon || "",
          rechazarRegalo: !!(registro.promoRegalo.rechazadoMica || registro.promoRegalo.rechazadoArmazon),
        }
      : estadoInicialCotizacion().regaloOpciones,
    anticipo: registro.anticipo,
    folio: modo === "editar" ? registro.folio : "",
    editandoId: modo === "editar" ? registro.id : null,
    fechaOriginal: modo === "editar" ? registro.fecha : null,
  };
  pasoActual = 0;
  saltarReinicioCotizacion = true;
  Router.navigate("/nueva-cotizacion");
}

Router.register("/nueva-cotizacion", () => {
  if (saltarReinicioCotizacion) {
    saltarReinicioCotizacion = false;
  } else {
    cotizacionState = null;
    pasoActual = 0;
  }
  renderNuevaCotizacion();
});

/* ------------------------------------------------------------
   Ajuste Manual (Módulo 9)
   ------------------------------------------------------------
   Modifica cualquier importe únicamente para la cotización
   actual. Nunca toca el Catálogo Maestro. Queda registrado en
   la cotización guardada para que el administrador pueda verlo
   después en el Historial (transparencia interna, aunque el
   cliente no vea que existe esta función).
   ------------------------------------------------------------ */
function abrirModalAjusteManual(resultadoActual) {
  const lineasEditables = resultadoActual.lineas.filter((l) => !l.informativo);

  const overlay = document.createElement("div");
  overlay.id = "modal-ajuste-overlay";
  overlay.style.cssText = `
    position:fixed; inset:0; background:rgba(20,48,77,0.55);
    display:flex; align-items:center; justify-content:center; z-index:200;
  `;
  overlay.innerHTML = `
    <div class="card" style="max-width:440px; width:90%; max-height:85vh; overflow-y:auto;">
      <h3 style="margin-bottom:4px;">Ajuste Manual</h3>
      <p style="color:var(--ink-600); font-size:13px; margin-bottom:16px;">
        Cambia cualquier importe solo para esta cotización. El Catálogo Maestro no se modifica.
      </p>
      <div id="ajuste-lineas">
        ${lineasEditables
          .map(
            (l, i) => `
          <div class="field" style="margin-bottom:10px;">
            <label>${l.concepto} <span style="color:var(--ink-400); font-weight:400;">(${l.categoria === "armazon" ? "Armazón" : "Micas"})</span></label>
            <input type="number" class="ajuste-monto-input" data-indice="${i}" data-categoria="${l.categoria || "micaTratamiento"}" value="${l.monto}" />
          </div>`
          )
          .join("")}
      </div>
      <div style="display:flex; justify-content:space-between; padding-top:10px; margin-top:6px; border-top:2px solid var(--navy-900);">
        <span style="font-weight:700;">Nuevo total</span>
        <span class="tabular" style="font-weight:700; font-size:18px;" id="ajuste-total-preview">${Pricing.formatoMoneda(resultadoActual.total)}</span>
      </div>
      <div style="display:flex; gap:10px; justify-content:flex-end; margin-top:20px;">
        <button class="btn btn-secondary" id="btn-cancelar-ajuste">Cancelar</button>
        <button class="btn btn-primary" id="btn-aplicar-ajuste">Aplicar ajuste</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  function recalcularPreview() {
    const inputs = overlay.querySelectorAll(".ajuste-monto-input");
    let total = 0;
    inputs.forEach((inp) => (total += Number(inp.value) || 0));
    document.getElementById("ajuste-total-preview").textContent = Pricing.formatoMoneda(total);
  }

  overlay.querySelectorAll(".ajuste-monto-input").forEach((inp) => inp.addEventListener("input", recalcularPreview));

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.remove();
  });
  document.getElementById("btn-cancelar-ajuste").addEventListener("click", () => overlay.remove());

  document.getElementById("btn-aplicar-ajuste").addEventListener("click", () => {
    const inputs = overlay.querySelectorAll(".ajuste-monto-input");
    const nuevasLineas = lineasEditables.map((l, i) => ({
      ...l,
      monto: Number(inputs[i].value) || 0,
    }));

    const subtotalMicaTratamientos = nuevasLineas
      .filter((l) => l.categoria !== "armazon")
      .reduce((sum, l) => sum + l.monto, 0);
    const subtotalArmazon = nuevasLineas
      .filter((l) => l.categoria === "armazon")
      .reduce((sum, l) => sum + l.monto, 0);

    cotizacionState.ajusteManual = {
      lineas: nuevasLineas,
      subtotalMicaTratamientos,
      subtotalArmazon,
      total: subtotalMicaTratamientos + subtotalArmazon,
    };

    overlay.remove();
    renderPasoVistaPrevia(document.getElementById("paso-contenido"));
  });
}
