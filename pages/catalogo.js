/* ============================================================
   Vista: Catálogo Maestro (Módulo 2)
   ------------------------------------------------------------
   Pantalla de administrador para editar todo lo que antes
   hubiera estado "escrito en el código": precios de micas,
   tratamientos, armazones, lentes de contacto y promociones.

   Nota: el control de que SOLO el administrador vea esta
   pantalla se implementará en el Módulo 4 (Usuarios y Login).
   Por ahora es de libre acceso para poder construirla y
   probarla.
   ============================================================ */

let catalogoTabActiva = "micas";

/**
 * Genera un id de texto (slug) a partir de un nombre capturado por el
 * administrador, para usarlo como llave primaria de nuevos elementos.
 */
function slugify(nombre) {
  return nombre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

const CATALOGO_TABS = [
  { id: "micas", label: "Micas" },
  { id: "tratamientos", label: "Tratamientos" },
  { id: "colores", label: "Colores (Foto Colores)" },
  { id: "armazones", label: "Armazones" },
  { id: "lentes", label: "Lentes de contacto" },
  { id: "promociones", label: "Promociones" },
  { id: "folios", label: "Folios" },
  { id: "versiones", label: "Versiones de Lista" },
];

async function renderCatalogo() {
  const root = document.getElementById("app-root");
  if (!Auth.requerirAdministrador(root)) return;

  root.innerHTML = renderShellChrome("Catálogo Maestro");

  await seedCatalogoInicial();

  const main = document.getElementById("main-content");
  main.innerHTML = `
    <div class="card" style="margin-bottom:20px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px;">
      <div>
        <h2 style="margin-bottom:4px;">Catálogo Maestro</h2>
        <p style="color:var(--ink-600); font-size:14px;">
          Todos los precios y reglas del negocio viven aquí. Los cambios se aplican
          a las cotizaciones nuevas de inmediato.
        </p>
      </div>
      <div id="descuento-badge"></div>
    </div>

    <div class="card" style="padding:8px; margin-bottom:20px;">
      <div id="catalogo-tabs" style="display:flex; gap:4px; flex-wrap:wrap;"></div>
    </div>

    <div id="catalogo-tab-content"></div>
  `;

  renderDescuentoBadge();
  renderCatalogoTabs();
  renderCatalogoTabContent();
}

async function renderDescuentoBadge() {
  const descuento = await Pricing.obtenerDescuentoGeneralActivo();
  const badge = document.getElementById("descuento-badge");
  if (!badge) return;
  badge.innerHTML = descuento
    ? `<span class="badge" style="background:rgba(46,155,95,0.12); color:var(--success);">Promoción activa: ${descuento}% OFF</span>`
    : `<span class="badge">Sin promoción activa</span>`;
}

function renderCatalogoTabs() {
  const container = document.getElementById("catalogo-tabs");
  container.innerHTML = CATALOGO_TABS.map(
    (tab) => `
      <button
        class="btn ${tab.id === catalogoTabActiva ? "btn-primary" : "btn-ghost"}"
        style="height:40px; padding:0 16px; font-size:14px;"
        onclick="cambiarTabCatalogo('${tab.id}')"
      >${tab.label}</button>`
  ).join("");
}

function cambiarTabCatalogo(tabId) {
  catalogoTabActiva = tabId;
  renderCatalogoTabs();
  renderCatalogoTabContent();
}

async function renderCatalogoTabContent() {
  const container = document.getElementById("catalogo-tab-content");
  container.innerHTML = `<p style="color:var(--ink-400);">Cargando...</p>`;

  if (catalogoTabActiva === "micas") return renderTabMicas(container);
  if (catalogoTabActiva === "tratamientos") return renderTabTratamientos(container);
  if (catalogoTabActiva === "colores") return renderTabColores(container);
  if (catalogoTabActiva === "armazones") return renderTabArmazones(container);
  if (catalogoTabActiva === "lentes") return renderTabLentes(container);
  if (catalogoTabActiva === "promociones") return renderTabPromociones(container);
  if (catalogoTabActiva === "folios") return renderTabFolios(container);
  if (catalogoTabActiva === "versiones") return renderTabVersiones(container);
}

/* ------------------------------------------------------------
   TAB: Micas
   ------------------------------------------------------------ */
const ORDEN_MICAS = ["cr39", "hi_index", "blueray", "poli_blanco", "poli_blueray"];

async function renderTabMicas(container) {
  const micas = await MarbellaDB.getAll("micas");
  const micasOrdenadas = Pricing.ordenarSegunLista(micas, ORDEN_MICAS);
  const tratamientos = await MarbellaDB.getAll("tratamientos");

  container.innerHTML =
    micasOrdenadas.map((mica) => renderMicaCard(mica)).join("") + renderFormNuevaMica(tratamientos);
}

function renderFormNuevaMica(tratamientos) {
  const checkboxes = tratamientos
    .map(
      (t) => `
      <label style="display:flex; align-items:center; gap:6px; font-size:13px; color:var(--ink-600);">
        <input type="checkbox" class="nueva-mica-tratamiento" value="${t.id}" style="width:15px;height:15px;" />
        ${t.nombre}
      </label>`
    )
    .join("");

  return `
    <div class="card">
      <h3 style="margin-bottom:4px;">Agregar mica nueva</h3>
      <p style="color:var(--ink-600); font-size:13px; margin-bottom:16px;">
        El Flat Top y Progresivo de una mica nueva se crean con precio único
        (no por serie ni por columna Blanco/A·R). Si necesitas esa variante
        especial, dímelo y la agregamos igual que en Policarbonato Blanco/BlueRay.
      </p>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(160px,1fr)); gap:12px; margin-bottom:8px;">
        <div class="field" style="margin-bottom:0;">
          <label>Nombre</label>
          <input type="text" id="nueva-mica-nombre" placeholder="Ej. Trivex" />
        </div>
        <div class="field" style="margin-bottom:0;">
          <label>Serie 1</label>
          <input type="number" id="nueva-mica-serie1" placeholder="0" />
        </div>
        <div class="field" style="margin-bottom:0;">
          <label>Serie 2</label>
          <input type="number" id="nueva-mica-serie2" placeholder="0" />
        </div>
        <div class="field" style="margin-bottom:0;">
          <label>Serie 3</label>
          <input type="number" id="nueva-mica-serie3" placeholder="0" />
        </div>
        <div class="field" style="margin-bottom:0;">
          <label>Flat Top</label>
          <input type="number" id="nueva-mica-flattop" placeholder="0" />
        </div>
        <div class="field" style="margin-bottom:0;">
          <label>Progresivo</label>
          <input type="number" id="nueva-mica-progresivo" placeholder="0" />
        </div>
      </div>

      <div class="eyebrow" style="margin:12px 0 8px;">Tratamientos compatibles</div>
      <div style="display:flex; flex-wrap:wrap; gap:12px; margin-bottom:16px;">
        ${checkboxes}
      </div>

      <button class="btn btn-secondary" onclick="agregarMicaNueva()">+ Agregar mica</button>
    </div>
  `;
}

async function agregarMicaNueva() {
  const nombre = document.getElementById("nueva-mica-nombre").value.trim();
  if (!nombre) return;
  const id = slugify(nombre);

  const tratamientosCompatibles = Array.from(
    document.querySelectorAll(".nueva-mica-tratamiento:checked")
  ).map((el) => el.value);

  const nuevaMica = {
    id,
    nombre,
    participaEnPromo: true,
    series: [1, 2, 3].map((serie) => ({
      serie,
      precioLista: Number(document.getElementById(`nueva-mica-serie${serie}`).value) || 0,
    })),
    flatTop: { modo: "unico", precioLista: Number(document.getElementById("nueva-mica-flattop").value) || 0 },
    progresivo: { modo: "unico", precioLista: Number(document.getElementById("nueva-mica-progresivo").value) || 0 },
    incluyeAR: false,
    incluyeBlueRay: false,
    tratamientosCompatibles,
  };

  await MarbellaDB.put("micas", nuevaMica);
  ORDEN_MICAS.push(id);
  renderTabMicas(document.getElementById("catalogo-tab-content"));
}

async function eliminarMica(id) {
  await MarbellaDB.remove("micas", id);
  renderTabMicas(document.getElementById("catalogo-tab-content"));
}

function renderMicaCard(mica) {
  const seriesInputs = mica.series
    .map(
      (s) => `
      <div class="field" style="margin-bottom:8px;">
        <label>Serie ${s.serie}</label>
        <input type="number" data-field="serie-${s.serie}" value="${s.precioLista}" />
      </div>`
    )
    .join("");

  let flatTopHtml = "";
  let progresivoHtml = "";

  if (mica.flatTop.modo === "unico") {
    flatTopHtml = `
      <div class="field">
        <label>Flat Top (precio único)</label>
        <input type="number" data-field="flatTop-unico" value="${mica.flatTop.precioLista}" />
      </div>`;
  } else if (mica.flatTop.modo === "dosColumnas") {
    flatTopHtml = `
      <div class="field">
        <label>Flat Top — Blanco</label>
        <input type="number" data-field="flatTop-blanco" value="${mica.flatTop.blanco.precioLista}" />
      </div>
      <div class="field">
        <label>Flat Top — A/R</label>
        <input type="number" data-field="flatTop-ar" value="${mica.flatTop.ar.precioLista}" />
      </div>`;
  }

  if (mica.progresivo.modo === "unico") {
    progresivoHtml = `
      <div class="field">
        <label>Progresivo (precio único)</label>
        <input type="number" data-field="progresivo-unico" value="${mica.progresivo.precioLista}" />
      </div>`;
  } else if (mica.progresivo.modo === "dosColumnas") {
    progresivoHtml = `
      <div class="field">
        <label>Progresivo — Blanco</label>
        <input type="number" data-field="progresivo-blanco" value="${mica.progresivo.blanco.precioLista}" />
      </div>
      <div class="field">
        <label>Progresivo — A/R</label>
        <input type="number" data-field="progresivo-ar" value="${mica.progresivo.ar.precioLista}" />
      </div>`;
  } else if (mica.progresivo.modo === "porSerie") {
    progresivoHtml = mica.progresivo.valores
      .map(
        (v) => `
        <div class="field">
          <label>Progresivo — Serie ${v.serie}</label>
          <input type="number" data-field="progresivo-serie-${v.serie}" value="${v.precioLista}" />
        </div>`
      )
      .join("");
  }

  const arAdicionalHtml = mica.arAdicional
    ? `
      <div class="field">
        <label>AR adicional (cuando no lleva Flat Top/Progresivo)</label>
        <input type="number" data-field="arAdicional" value="${mica.arAdicional.precioLista}" />
      </div>`
    : "";

  return `
    <div class="card" style="margin-bottom:16px;" data-mica-id="${mica.id}">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
        <h3>${mica.nombre}</h3>
        <label style="display:flex; align-items:center; gap:8px; font-size:13px; color:var(--ink-600); font-weight:600;">
          <input type="checkbox" data-field="participaEnPromo" ${mica.participaEnPromo ? "checked" : ""} style="width:16px;height:16px;" />
          Participa en promoción
        </label>
      </div>

      <div class="eyebrow" style="margin-bottom:8px;">Precio de serie (lista)</div>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px,1fr)); gap:12px; margin-bottom:8px;">
        ${seriesInputs}
      </div>

      <div class="eyebrow" style="margin:16px 0 8px;">Adicionales</div>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px,1fr)); gap:12px;">
        ${flatTopHtml}
        ${progresivoHtml}
        ${arAdicionalHtml}
      </div>

      <button class="btn btn-primary" style="margin-top:8px;" onclick="guardarMica('${mica.id}')">
        Guardar cambios
      </button>
      <span class="badge" id="save-ok-${mica.id}" style="display:none; margin-left:10px; background:rgba(46,155,95,0.12); color:var(--success);">Guardado ✓</span>
      <button onclick="eliminarMica('${mica.id}')" style="border:none; background:none; cursor:pointer; color:var(--danger); font-weight:700; margin-left:10px;" title="Eliminar">✕ Eliminar</button>
    </div>
  `;
}

async function guardarMica(micaId) {
  const card = document.querySelector(`[data-mica-id="${micaId}"]`);
  const mica = await MarbellaDB.getByKey("micas", micaId);

  const getVal = (field) => Number(card.querySelector(`[data-field="${field}"]`).value) || 0;

  mica.participaEnPromo = card.querySelector('[data-field="participaEnPromo"]').checked;
  mica.series = mica.series.map((s) => ({ ...s, precioLista: getVal(`serie-${s.serie}`) }));

  if (mica.flatTop.modo === "unico") {
    mica.flatTop.precioLista = getVal("flatTop-unico");
  } else if (mica.flatTop.modo === "dosColumnas") {
    mica.flatTop.blanco.precioLista = getVal("flatTop-blanco");
    mica.flatTop.ar.precioLista = getVal("flatTop-ar");
  }

  if (mica.progresivo.modo === "unico") {
    mica.progresivo.precioLista = getVal("progresivo-unico");
  } else if (mica.progresivo.modo === "dosColumnas") {
    mica.progresivo.blanco.precioLista = getVal("progresivo-blanco");
    mica.progresivo.ar.precioLista = getVal("progresivo-ar");
  } else if (mica.progresivo.modo === "porSerie") {
    mica.progresivo.valores = mica.progresivo.valores.map((v) => ({
      ...v,
      precioLista: getVal(`progresivo-serie-${v.serie}`),
    }));
  }

  if (mica.arAdicional) {
    mica.arAdicional.precioLista = getVal("arAdicional");
  }

  await MarbellaDB.put("micas", mica);
  mostrarGuardadoOk(`save-ok-${micaId}`);
}

/* ------------------------------------------------------------
   TAB: Colores (para Foto AR/Blue Colores)
   ------------------------------------------------------------ */
async function renderTabColores(container) {
  const colores = await MarbellaDB.getAll("coloresFoto");

  container.innerHTML = `
    <div class="card" style="margin-bottom:16px;">
      <p style="color:var(--ink-600); font-size:14px; margin-bottom:16px;">
        Estos colores aparecen para elegir únicamente cuando el tratamiento es
        Foto AR Colores o Foto Blue Colores. Foto Normal no usa color (trae su
        tono por defecto).
      </p>
      <div id="colores-lista" style="display:flex; flex-wrap:wrap; gap:10px; margin-bottom:16px;">
        ${colores.map((c) => `
          <span class="badge" style="font-size:13px; padding:8px 12px; display:flex; align-items:center; gap:8px;">
            ${c.nombre}
            <button onclick="eliminarColor('${c.id}')" style="border:none; background:none; cursor:pointer; color:var(--danger); font-weight:700;">✕</button>
          </span>
        `).join("")}
      </div>
      <div style="display:flex; gap:12px; align-items:flex-end;">
        <div class="field" style="margin-bottom:0;">
          <label>Nuevo color</label>
          <input type="text" id="nuevo-color-nombre" placeholder="Ej. Turquesa" />
        </div>
        <button class="btn btn-secondary" onclick="agregarColor()">+ Agregar color</button>
      </div>
    </div>
  `;
}

async function agregarColor() {
  const input = document.getElementById("nuevo-color-nombre");
  const nombre = input.value.trim();
  if (!nombre) return;
  const id = slugify(nombre);
  await MarbellaDB.put("coloresFoto", { id, nombre });
  renderTabColores(document.getElementById("catalogo-tab-content"));
}

async function eliminarColor(id) {
  await MarbellaDB.remove("coloresFoto", id);
  renderTabColores(document.getElementById("catalogo-tab-content"));
}

/* ------------------------------------------------------------
   TAB: Tratamientos
   ------------------------------------------------------------ */
async function renderTabTratamientos(container) {
  const tratamientos = await MarbellaDB.getAll("tratamientos");

  container.innerHTML = `
    <div class="card" style="margin-bottom:16px;">
      <table style="width:100%; border-collapse:collapse;">
        <thead>
          <tr style="text-align:left; border-bottom:1px solid var(--line);">
            <th style="padding:10px 8px; font-size:13px; color:var(--ink-400);">Tratamiento</th>
            <th style="padding:10px 8px; font-size:13px; color:var(--ink-400);">Precio de lista</th>
            <th style="padding:10px 8px; font-size:13px; color:var(--ink-400);">Participa en promo</th>
            <th></th>
          </tr>
        </thead>
        <tbody id="tratamientos-body">
          ${tratamientos.map(renderTratamientoRow).join("")}
        </tbody>
      </table>
    </div>

    <div class="card">
      <h3 style="margin-bottom:12px;">Agregar tratamiento simple</h3>
      <p style="color:var(--ink-600); font-size:13px; margin-bottom:12px;">
        Para tratamientos como Polarizado o Entintado — un precio fijo, sin
        reglas especiales de serie. Se puede aplicar a cualquier mica desde la
        pestaña "Micas" marcándolo como compatible.
      </p>
      <div style="display:flex; gap:12px; align-items:flex-end; flex-wrap:wrap;">
        <div class="field" style="margin-bottom:0;">
          <label>Nombre</label>
          <input type="text" id="nuevo-trat-nombre" placeholder="Ej. Antirreflejante extra" />
        </div>
        <div class="field" style="margin-bottom:0; max-width:160px;">
          <label>Precio de lista</label>
          <input type="number" id="nuevo-trat-precio" placeholder="0" />
        </div>
        <button class="btn btn-secondary" onclick="agregarTratamientoSimple()">+ Agregar</button>
      </div>
    </div>
  `;
}

function renderTratamientoRow(t) {
  return `
    <tr data-tratamiento-id="${t.id}" style="border-bottom:1px solid var(--line);">
      <td style="padding:10px 8px;">
        <strong>${t.nombre}</strong>
        ${t.tipo === "fotoColores" ? `<div style="font-size:12px; color:var(--ink-400);">Compatible con: ${t.micasBaseCompatibles.join(", ")}</div>` : ""}
      </td>
      <td style="padding:10px 8px;">
        <input type="number" data-field="precioLista" value="${t.precioLista}" style="height:40px; width:120px; padding:0 10px; border:1.5px solid var(--line); border-radius:8px;" />
      </td>
      <td style="padding:10px 8px;">
        <input type="checkbox" data-field="participaEnPromo" ${t.participaEnPromo ? "checked" : ""} style="width:16px;height:16px;" />
      </td>
      <td style="padding:10px 8px;">
        <button class="btn btn-secondary" style="height:36px; padding:0 14px; font-size:13px;" onclick="guardarTratamiento('${t.id}')">Guardar</button>
        <span class="badge" id="save-ok-trat-${t.id}" style="display:none; margin-left:8px; background:rgba(46,155,95,0.12); color:var(--success);">✓</span>
        <button onclick="eliminarTratamiento('${t.id}')" style="border:none; background:none; cursor:pointer; color:var(--danger); font-weight:700; margin-left:8px;" title="Eliminar">✕</button>
      </td>
    </tr>`;
}

async function agregarTratamientoSimple() {
  const nombre = document.getElementById("nuevo-trat-nombre").value.trim();
  const precio = Number(document.getElementById("nuevo-trat-precio").value) || 0;
  if (!nombre) return;
  const id = slugify(nombre);
  await MarbellaDB.put("tratamientos", { id, nombre, tipo: "simple", precioLista: precio, participaEnPromo: true });
  renderTabTratamientos(document.getElementById("catalogo-tab-content"));
}

async function eliminarTratamiento(id) {
  await MarbellaDB.remove("tratamientos", id);
  renderTabTratamientos(document.getElementById("catalogo-tab-content"));
}

async function guardarTratamiento(id) {
  const row = document.querySelector(`[data-tratamiento-id="${id}"]`);
  const tratamiento = await MarbellaDB.getByKey("tratamientos", id);
  tratamiento.precioLista = Number(row.querySelector('[data-field="precioLista"]').value) || 0;
  tratamiento.participaEnPromo = row.querySelector('[data-field="participaEnPromo"]').checked;
  await MarbellaDB.put("tratamientos", tratamiento);
  mostrarGuardadoOk(`save-ok-trat-${id}`);
}

/* ------------------------------------------------------------
   TAB: Armazones
   ------------------------------------------------------------ */
const ORDEN_ARMAZONES = ["verde", "amarillo", "azul", "rojo", "rosa", "naranja", "morado", "negro"];

async function renderTabArmazones(container) {
  const armazones = await MarbellaDB.getAll("armazones");
  const armazonesOrdenados = Pricing.ordenarSegunLista(armazones, ORDEN_ARMAZONES);

  container.innerHTML = `
    <div class="card" style="margin-bottom:16px;">
      <table style="width:100%; border-collapse:collapse;">
        <thead>
          <tr style="text-align:left; border-bottom:1px solid var(--line);">
            <th style="padding:10px 8px; font-size:13px; color:var(--ink-400);">Color / Nivel</th>
            <th style="padding:10px 8px; font-size:13px; color:var(--ink-400);">Precio de lista</th>
            <th style="padding:10px 8px; font-size:13px; color:var(--ink-400);">Participa en promo</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${armazonesOrdenados.map(renderArmazonRow).join("")}
        </tbody>
      </table>
    </div>

    <div class="card">
      <h3 style="margin-bottom:12px;">Agregar armazón / nivel</h3>
      <div style="display:flex; gap:12px; align-items:flex-end; flex-wrap:wrap;">
        <div class="field" style="margin-bottom:0;">
          <label>Nombre</label>
          <input type="text" id="nuevo-armazon-nombre" placeholder="Ej. Plata" />
        </div>
        <div class="field" style="margin-bottom:0; max-width:160px;">
          <label>Precio de lista</label>
          <input type="number" id="nuevo-armazon-precio" placeholder="0" />
        </div>
        <button class="btn btn-secondary" onclick="agregarArmazonNuevo()">+ Agregar</button>
      </div>
    </div>
  `;
}

function renderArmazonRow(a) {
  return `
    <tr data-armazon-id="${a.id}" style="border-bottom:1px solid var(--line);">
      <td style="padding:10px 8px;"><strong>${a.nombre}</strong></td>
      <td style="padding:10px 8px;">
        <input type="number" data-field="precioLista" value="${a.precioLista}" style="height:40px; width:120px; padding:0 10px; border:1.5px solid var(--line); border-radius:8px;" />
      </td>
      <td style="padding:10px 8px;">
        <input type="checkbox" data-field="participaEnPromo" ${a.participaEnPromo ? "checked" : ""} style="width:16px;height:16px;" />
      </td>
      <td style="padding:10px 8px;">
        <button class="btn btn-secondary" style="height:36px; padding:0 14px; font-size:13px;" onclick="guardarArmazon('${a.id}')">Guardar</button>
        <span class="badge" id="save-ok-armazon-${a.id}" style="display:none; margin-left:8px; background:rgba(46,155,95,0.12); color:var(--success);">✓</span>
        <button onclick="eliminarArmazon('${a.id}')" style="border:none; background:none; cursor:pointer; color:var(--danger); font-weight:700; margin-left:8px;" title="Eliminar">✕</button>
      </td>
    </tr>`;
}

async function agregarArmazonNuevo() {
  const nombre = document.getElementById("nuevo-armazon-nombre").value.trim();
  const precio = Number(document.getElementById("nuevo-armazon-precio").value) || 0;
  if (!nombre) return;
  const id = slugify(nombre);
  await MarbellaDB.put("armazones", { id, nombre, precioLista: precio, participaEnPromo: true });
  ORDEN_ARMAZONES.push(id);
  renderTabArmazones(document.getElementById("catalogo-tab-content"));
}

async function eliminarArmazon(id) {
  await MarbellaDB.remove("armazones", id);
  renderTabArmazones(document.getElementById("catalogo-tab-content"));
}

async function guardarArmazon(id) {
  const row = document.querySelector(`[data-armazon-id="${id}"]`);
  const armazon = await MarbellaDB.getByKey("armazones", id);
  armazon.precioLista = Number(row.querySelector('[data-field="precioLista"]').value) || 0;
  armazon.participaEnPromo = row.querySelector('[data-field="participaEnPromo"]').checked;
  await MarbellaDB.put("armazones", armazon);
  mostrarGuardadoOk(`save-ok-armazon-${id}`);
}

/* ------------------------------------------------------------
   TAB: Lentes de contacto
   ------------------------------------------------------------ */
async function renderTabLentes(container) {
  const lentes = await MarbellaDB.getAll("lentesContacto");

  container.innerHTML = `
    <div class="card" style="margin-bottom:16px;">
      <table style="width:100%; border-collapse:collapse;">
        <thead>
          <tr style="text-align:left; border-bottom:1px solid var(--line);">
            <th style="padding:10px 8px; font-size:13px; color:var(--ink-400);">Concepto</th>
            <th style="padding:10px 8px; font-size:13px; color:var(--ink-400);">Precio de lista</th>
            <th style="padding:10px 8px; font-size:13px; color:var(--ink-400);">Participa en promo</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${lentes.map(renderLenteRow).join("")}
        </tbody>
      </table>
    </div>

    <div class="card">
      <h3 style="margin-bottom:12px;">Agregar concepto</h3>
      <div style="display:flex; gap:12px; align-items:flex-end; flex-wrap:wrap;">
        <div class="field" style="margin-bottom:0;">
          <label>Nombre</label>
          <input type="text" id="nuevo-lente-nombre" placeholder="Ej. Lentes de color" />
        </div>
        <div class="field" style="margin-bottom:0; max-width:160px;">
          <label>Precio de lista</label>
          <input type="number" id="nuevo-lente-precio" placeholder="0" />
        </div>
        <button class="btn btn-secondary" onclick="agregarLenteNuevo()">+ Agregar</button>
      </div>
    </div>
  `;
}

function renderLenteRow(l) {
  return `
    <tr data-lente-id="${l.id}" style="border-bottom:1px solid var(--line);">
      <td style="padding:10px 8px;"><strong>${l.nombre}</strong></td>
      <td style="padding:10px 8px;">
        <input type="number" data-field="precioLista" value="${l.precioLista}" style="height:40px; width:120px; padding:0 10px; border:1.5px solid var(--line); border-radius:8px;" />
      </td>
      <td style="padding:10px 8px;">
        <input type="checkbox" data-field="participaEnPromo" ${l.participaEnPromo ? "checked" : ""} style="width:16px;height:16px;" />
      </td>
      <td style="padding:10px 8px;">
        <button class="btn btn-secondary" style="height:36px; padding:0 14px; font-size:13px;" onclick="guardarLente('${l.id}')">Guardar</button>
        <span class="badge" id="save-ok-lente-${l.id}" style="display:none; margin-left:8px; background:rgba(46,155,95,0.12); color:var(--success);">✓</span>
        <button onclick="eliminarLente('${l.id}')" style="border:none; background:none; cursor:pointer; color:var(--danger); font-weight:700; margin-left:8px;" title="Eliminar">✕</button>
      </td>
    </tr>`;
}

async function agregarLenteNuevo() {
  const nombre = document.getElementById("nuevo-lente-nombre").value.trim();
  const precio = Number(document.getElementById("nuevo-lente-precio").value) || 0;
  if (!nombre) return;
  const id = slugify(nombre);
  await MarbellaDB.put("lentesContacto", { id, nombre, precioLista: precio, participaEnPromo: true });
  renderTabLentes(document.getElementById("catalogo-tab-content"));
}

async function eliminarLente(id) {
  await MarbellaDB.remove("lentesContacto", id);
  renderTabLentes(document.getElementById("catalogo-tab-content"));
}

async function guardarLente(id) {
  const row = document.querySelector(`[data-lente-id="${id}"]`);
  const lente = await MarbellaDB.getByKey("lentesContacto", id);
  lente.precioLista = Number(row.querySelector('[data-field="precioLista"]').value) || 0;
  lente.participaEnPromo = row.querySelector('[data-field="participaEnPromo"]').checked;
  await MarbellaDB.put("lentesContacto", lente);
  mostrarGuardadoOk(`save-ok-lente-${id}`);
}

/* ------------------------------------------------------------
   TAB: Promociones
   ------------------------------------------------------------ */
async function renderTabPromociones(container) {
  const promociones = await MarbellaDB.getAll("promociones");
  const general = promociones.find((p) => p.id === "promo_general_temporada");
  const regalo = promociones.find((p) => p.id === "promo_regalo_armazon_cr39");
  const armazones = await MarbellaDB.getAll("armazones");
  const micas = await MarbellaDB.getAll("micas");

  container.innerHTML = `
    <div class="card" style="margin-bottom:16px;" data-promo-general>
      <h3 style="margin-bottom:4px;">Promoción general</h3>
      <p style="color:var(--ink-600); font-size:14px; margin-bottom:16px;">
        Aplica un % de descuento a todo lo que tenga marcado "participa en promoción"
        en Micas, Tratamientos, Armazones y Lentes de contacto.
      </p>
      <div style="display:flex; gap:16px; align-items:flex-end; flex-wrap:wrap;">
        <div class="field" style="margin-bottom:0; max-width:160px;">
          <label>% de descuento</label>
          <input type="number" id="promo-general-valor" value="${general ? general.valor : 0}" />
        </div>
        <label style="display:flex; align-items:center; gap:8px; font-size:13px; font-weight:600; color:var(--ink-600); height:48px;">
          <input type="checkbox" id="promo-general-activa" ${general && general.activa ? "checked" : ""} style="width:16px;height:16px;" />
          Promoción activa
        </label>
        <button class="btn btn-primary" onclick="guardarPromoGeneral()">Guardar</button>
        <span class="badge" id="save-ok-promo-general" style="display:none; background:rgba(46,155,95,0.12); color:var(--success);">Guardado ✓</span>
      </div>
    </div>

    <div class="card" data-promo-regalo>
      <h3 style="margin-bottom:4px;">Promoción de regalo</h3>
      <p style="color:var(--ink-600); font-size:14px; margin-bottom:16px;">
        Solo aplica si el paciente compra armazón nuevo con la óptica (no aplica si
        usa su propio armazón).
      </p>
      <div style="display:flex; gap:16px; align-items:flex-end; flex-wrap:wrap;">
        <div class="field" style="margin-bottom:0;">
          <label>Armazón de regalo</label>
          <select id="promo-regalo-armazon">
            ${armazones.map((a) => `<option value="${a.id}" ${regalo && regalo.regalo.armazonId === a.id ? "selected" : ""}>${a.nombre}</option>`).join("")}
          </select>
        </div>
        <div class="field" style="margin-bottom:0;">
          <label>Mica de regalo (siempre 1ra serie)</label>
          <select id="promo-regalo-mica">
            ${micas.map((m) => `<option value="${m.id}" ${regalo && regalo.regalo.micaId === m.id ? "selected" : ""}>${m.nombre}</option>`).join("")}
          </select>
        </div>
        <label style="display:flex; align-items:center; gap:8px; font-size:13px; font-weight:600; color:var(--ink-600); height:48px;">
          <input type="checkbox" id="promo-regalo-activa" ${regalo && regalo.activa ? "checked" : ""} style="width:16px;height:16px;" />
          Promoción activa
        </label>
        <button class="btn btn-primary" onclick="guardarPromoRegalo()">Guardar</button>
        <span class="badge" id="save-ok-promo-regalo" style="display:none; background:rgba(46,155,95,0.12); color:var(--success);">Guardado ✓</span>
      </div>

      <div style="border-top:1px solid var(--line); margin-top:20px; padding-top:16px;">
        <h4 style="margin-bottom:4px;">Mejoras especiales de la mica de regalo</h4>
        <p style="color:var(--ink-600); font-size:13px; margin-bottom:12px;">
          Si el cliente quiere mejorar la mica de regalo a alguna de estas combinaciones,
          se cobra el precio fijo de aquí abajo (más diferencia de serie y tallado si aplica
          2da/3ra serie) en vez de la fórmula general.
        </p>
        <div id="mejoras-mica-lista" style="display:flex; flex-direction:column; gap:8px; margin-bottom:16px;">
          ${(regalo.mejorasMicaEspeciales || [])
            .map((m) => {
              const mica = micas.find((mi) => mi.id === m.micaId);
              const tratamientoNombre = m.tratamientoId
                ? m.tratamientoId.replace(/_/g, " ")
                : "sin tratamiento";
              return `
                <div style="display:flex; justify-content:space-between; align-items:center; background:var(--surface-alt); padding:8px 12px; border-radius:8px;">
                  <span style="font-size:13px;">${mica ? mica.nombre : m.micaId} (${tratamientoNombre}) — ${Pricing.formatoMoneda(m.precioBase)}</span>
                  <button onclick="eliminarMejoraMicaRegalo('${m.id}')" style="border:none; background:none; cursor:pointer; color:var(--danger); font-weight:700;">✕</button>
                </div>`;
            })
            .join("") || `<span style="font-size:13px; color:var(--ink-400);">Sin mejoras configuradas.</span>`}
        </div>

        <div style="display:flex; gap:12px; align-items:flex-end; flex-wrap:wrap;">
          <div class="field" style="margin-bottom:0;">
            <label>Mica</label>
            <select id="mejora-mica-select">
              ${micas.map((m) => `<option value="${m.id}">${m.nombre}</option>`).join("")}
            </select>
          </div>
          <div class="field" style="margin-bottom:0;">
            <label>Tratamiento</label>
            <select id="mejora-mica-tratamiento">
              <option value="">Sin tratamiento</option>
              <option value="foto_normal">Foto Normal</option>
              <option value="polarizado">Polarizado</option>
              <option value="entintado">Entintado</option>
            </select>
          </div>
          <div class="field" style="margin-bottom:0; max-width:160px;">
            <label>Precio fijo de mejora</label>
            <input type="number" id="mejora-mica-precio" placeholder="0" />
          </div>
          <button class="btn btn-secondary" onclick="agregarMejoraMicaRegalo()">+ Agregar mejora</button>
        </div>
      </div>
    </div>
  `;
}

async function agregarMejoraMicaRegalo() {
  const micaId = document.getElementById("mejora-mica-select").value;
  const tratamientoId = document.getElementById("mejora-mica-tratamiento").value || null;
  const precioBase = Number(document.getElementById("mejora-mica-precio").value) || 0;

  const promo = await MarbellaDB.getByKey("promociones", "promo_regalo_armazon_cr39");
  promo.mejorasMicaEspeciales = promo.mejorasMicaEspeciales || [];
  promo.mejorasMicaEspeciales.push({
    id: slugify(micaId + "_" + (tratamientoId || "sin_tratamiento") + "_" + Date.now()),
    micaId,
    tratamientoId,
    precioBase,
  });
  await MarbellaDB.put("promociones", promo);
  renderTabPromociones(document.getElementById("catalogo-tab-content"));
}

async function eliminarMejoraMicaRegalo(id) {
  const promo = await MarbellaDB.getByKey("promociones", "promo_regalo_armazon_cr39");
  promo.mejorasMicaEspeciales = (promo.mejorasMicaEspeciales || []).filter((m) => m.id !== id);
  await MarbellaDB.put("promociones", promo);
  renderTabPromociones(document.getElementById("catalogo-tab-content"));
}

async function guardarPromoGeneral() {
  const promo = await MarbellaDB.getByKey("promociones", "promo_general_temporada");
  promo.valor = Number(document.getElementById("promo-general-valor").value) || 0;
  promo.activa = document.getElementById("promo-general-activa").checked;
  await MarbellaDB.put("promociones", promo);
  mostrarGuardadoOk("save-ok-promo-general");
  renderDescuentoBadge();
}

async function guardarPromoRegalo() {
  const promo = await MarbellaDB.getByKey("promociones", "promo_regalo_armazon_cr39");
  promo.regalo.armazonId = document.getElementById("promo-regalo-armazon").value;
  promo.regalo.micaId = document.getElementById("promo-regalo-mica").value;
  promo.activa = document.getElementById("promo-regalo-activa").checked;
  await MarbellaDB.put("promociones", promo);
  mostrarGuardadoOk("save-ok-promo-regalo");
}

/* ------------------------------------------------------------
   Utilidad compartida
   ------------------------------------------------------------ */
function mostrarGuardadoOk(elementId) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.style.display = "inline-flex";
  setTimeout(() => {
    el.style.display = "none";
  }, 1800);
}

/* ------------------------------------------------------------
   TAB: Folios
   ------------------------------------------------------------ */
async function renderTabFolios(container) {
  const config = (await MarbellaDB.getByKey("config", "folios")) || { ultimoFolioUsado: 0 };
  const cotizaciones = await MarbellaDB.getAll("cotizaciones");
  const maxEnCotizaciones = cotizaciones.reduce((max, c) => {
    const n = parseInt(String(c.folio).replace(/\D/g, ""), 10);
    return isNaN(n) ? max : Math.max(max, n);
  }, 0);

  container.innerHTML = `
    <div class="card">
      <h3 style="margin-bottom:4px;">Numeración de folios</h3>
      <p style="color:var(--ink-600); font-size:14px; margin-bottom:16px;">
        El siguiente folio sugerido siempre será el número más alto (entre este
        valor y los folios ya guardados) + 1. Útil si quieres empezar a cargar
        cotizaciones antiguas con folios manuales sin que se crucen con los
        folios nuevos que se van generando día a día.
      </p>
      <div style="display:flex; gap:16px; align-items:flex-end; flex-wrap:wrap;">
        <div class="field" style="margin-bottom:0; max-width:200px;">
          <label>Último folio usado</label>
          <input type="number" id="folio-ultimo" value="${config.ultimoFolioUsado}" />
        </div>
        <button class="btn btn-primary" onclick="guardarUltimoFolio()">Guardar</button>
        <span class="badge" id="save-ok-folio" style="display:none; background:rgba(46,155,95,0.12); color:var(--success);">Guardado ✓</span>
      </div>
      <p style="font-size:12px; color:var(--ink-400); margin-top:12px;">
        Folio más alto detectado entre las cotizaciones ya guardadas: <strong>${maxEnCotizaciones || "ninguna aún"}</strong>.
        El siguiente folio sugerido sería <strong>${Math.max(config.ultimoFolioUsado, maxEnCotizaciones) + 1}</strong>.
      </p>
    </div>
  `;
}

async function guardarUltimoFolio() {
  const valor = Number(document.getElementById("folio-ultimo").value) || 0;
  await MarbellaDB.put("config", { clave: "folios", ultimoFolioUsado: valor });
  mostrarGuardadoOk("save-ok-folio");
  renderTabFolios(document.getElementById("catalogo-tab-content"));
}

/* ------------------------------------------------------------
   TAB: Versiones de Lista
   ------------------------------------------------------------ */
async function renderTabVersiones(container) {
  const versiones = await MarbellaDB.getAll("listasPrecios");
  versiones.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  const activa = versiones.find((v) => v.estado === "activa");

  container.innerHTML = `
    <div class="card" style="margin-bottom:16px;">
      <h3 style="margin-bottom:4px;">Congelar versión actual</h3>
      <p style="color:var(--ink-600); font-size:13px; margin-bottom:16px;">
        Los precios del catálogo se editan en vivo en las pestañas anteriores. Cuando quieras
        "guardar" el momento actual con un nombre (por ejemplo antes de subir precios), usa este
        botón. La versión anterior queda como histórica y las cotizaciones futuras se ligan a la nueva.
      </p>
      <div style="display:flex; gap:12px; align-items:flex-end; flex-wrap:wrap;">
        <div class="field" style="margin-bottom:0; flex:1; min-width:220px;">
          <label>Nombre de la nueva versión</label>
          <input type="text" id="nueva-version-nombre" placeholder="Ej. Lista General V${versiones.length + 1}" />
        </div>
        <button class="btn btn-primary" onclick="congelarNuevaVersion()">Congelar como nueva versión</button>
      </div>
      <span class="badge" id="save-ok-version" style="display:none; margin-top:10px; background:rgba(46,155,95,0.12); color:var(--success);">Versión creada ✓</span>
    </div>

    <div class="card">
      <h3 style="margin-bottom:12px;">Historial de versiones</h3>
      ${
        versiones.length === 0
          ? `<p style="color:var(--ink-400); font-size:14px;">Todavía no se ha congelado ninguna versión.</p>`
          : `<table style="width:100%; border-collapse:collapse;">
              <thead>
                <tr style="text-align:left; border-bottom:1px solid var(--line);">
                  <th style="padding:8px; font-size:12px; color:var(--ink-400);">Nombre</th>
                  <th style="padding:8px; font-size:12px; color:var(--ink-400);">Fecha</th>
                  <th style="padding:8px; font-size:12px; color:var(--ink-400);">Estado</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${versiones
                  .map(
                    (v) => `
                  <tr style="border-bottom:1px solid var(--line);">
                    <td style="padding:8px; font-weight:600;">${v.nombre}</td>
                    <td style="padding:8px; color:var(--ink-600);">${new Date(v.fecha).toLocaleString("es-MX")}</td>
                    <td style="padding:8px;">
                      <span class="badge" style="background:${v.estado === "activa" ? "rgba(46,155,95,0.12)" : "var(--surface-alt)"}; color:${v.estado === "activa" ? "var(--success)" : "var(--ink-600)"};">
                        ${v.estado === "activa" ? "Activa" : "Histórica"}
                      </span>
                    </td>
                    <td style="padding:8px;">
                      <button class="btn btn-ghost" style="height:32px; padding:0 10px; font-size:12px;" onclick="verDetalleVersion(${v.id})">Ver detalle</button>
                    </td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>`
      }
    </div>

    <div id="detalle-version-contenedor" style="margin-top:16px;"></div>
  `;
}

async function congelarNuevaVersion() {
  const nombre = document.getElementById("nueva-version-nombre").value.trim();
  await VersionesPrecios.congelarVersionActual(nombre || null);
  mostrarGuardadoOk("save-ok-version");
  renderTabVersiones(document.getElementById("catalogo-tab-content"));
}

async function verDetalleVersion(id) {
  const version = await MarbellaDB.getByKey("listasPrecios", id);
  const contenedor = document.getElementById("detalle-version-contenedor");
  const s = version.snapshot;

  contenedor.innerHTML = `
    <div class="card">
      <h3 style="margin-bottom:8px;">${version.nombre}</h3>
      <p style="color:var(--ink-600); font-size:13px; margin-bottom:16px;">
        Congelada el ${new Date(version.fecha).toLocaleString("es-MX")} · ${version.estado === "activa" ? "Activa" : "Histórica"}
      </p>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(160px,1fr)); gap:12px; margin-bottom:16px;">
        <div class="badge">Micas: ${s.micas.length}</div>
        <div class="badge">Tratamientos: ${s.tratamientos.length}</div>
        <div class="badge">Armazones: ${s.armazones.length}</div>
        <div class="badge">Lentes: ${s.lentesContacto.length}</div>
      </div>
      <div class="eyebrow" style="margin-bottom:8px;">Precios de serie 1ra (referencia rápida)</div>
      <table style="width:100%; border-collapse:collapse;">
        <thead>
          <tr style="text-align:left; border-bottom:1px solid var(--line);">
            <th style="padding:6px; font-size:12px; color:var(--ink-400);">Mica</th>
            <th style="padding:6px; font-size:12px; color:var(--ink-400);">Precio de lista (1ra serie)</th>
          </tr>
        </thead>
        <tbody>
          ${s.micas
            .map((m) => `<tr style="border-bottom:1px solid var(--line);"><td style="padding:6px;">${m.nombre}</td><td style="padding:6px;">${Pricing.formatoMoneda(m.series.find((x) => x.serie === 1)?.precioLista || 0)}</td></tr>`)
            .join("")}
        </tbody>
      </table>
      <button class="btn btn-ghost" style="margin-top:12px;" onclick="document.getElementById('detalle-version-contenedor').innerHTML=''">Cerrar</button>
    </div>
  `;
}

Router.register("/catalogo", renderCatalogo);
