/* ============================================================
   Vista: Respaldo y Restauración (Módulo 9 — solo Administrador)
   ------------------------------------------------------------
   Exporta toda la información del sistema (catálogo, usuarios,
   cotizaciones, promociones, versiones de lista, etc.) a un
   único archivo .json que se puede guardar donde el negocio
   quiera (USB, Google Drive, etc.) y restaurar después si hace
   falta (ej. cambio de equipo, o recuperar un respaldo viejo).
   ============================================================ */

const RESPALDO_STORES = [
  "usuarios",
  "config",
  "micas",
  "tratamientos",
  "armazones",
  "lentesContacto",
  "promociones",
  "coloresFoto",
  "cotizaciones",
  "listasPrecios",
];

async function renderRespaldo() {
  const root = document.getElementById("app-root");
  if (!Auth.requerirAdministrador(root)) return;

  root.innerHTML = renderShellChrome("Respaldo y Restauración");
  const main = document.getElementById("main-content");

  main.innerHTML = `
    <div class="card" style="margin-bottom:20px; max-width:640px;">
      <h2 style="margin-bottom:4px;">Respaldo</h2>
      <p style="color:var(--ink-600); font-size:14px; margin-bottom:16px;">
        Descarga un archivo con toda la información del sistema: catálogo, usuarios,
        cotizaciones, promociones y versiones de lista. Guárdalo en un lugar seguro
        (USB, Google Drive, correo, etc.) — si algún día se pierde el equipo o el
        navegador borra sus datos, puedes restaurar todo desde este archivo.
      </p>
      <button class="btn btn-primary" id="btn-generar-respaldo">⬇️ Descargar respaldo completo</button>
      <div id="respaldo-info" style="margin-top:12px; font-size:13px; color:var(--ink-400);"></div>
    </div>

    <div class="card" style="max-width:640px; border-color:var(--danger);">
      <h2 style="margin-bottom:4px; color:var(--danger);">Restaurar</h2>
      <p style="color:var(--ink-600); font-size:14px; margin-bottom:16px;">
        <strong>Esto reemplaza toda la información actual</strong> con la del archivo de
        respaldo que elijas. Úsalo solo si sabes lo que estás haciendo — no se puede deshacer.
      </p>
      <input type="file" id="input-restaurar" accept="application/json" style="margin-bottom:12px;" />
      <br/>
      <button class="btn btn-secondary" id="btn-restaurar" style="border-color:var(--danger); color:var(--danger);">Restaurar desde archivo</button>
      <div id="restaurar-error" style="display:none; color:var(--danger); font-size:13px; font-weight:600; margin-top:12px;"></div>
    </div>
  `;

  document.getElementById("btn-generar-respaldo").addEventListener("click", generarRespaldo);
  document.getElementById("btn-restaurar").addEventListener("click", iniciarRestauracion);

  await mostrarInfoRespaldo();
}

async function mostrarInfoRespaldo() {
  const cotizaciones = await MarbellaDB.getAll("cotizaciones");
  const usuarios = await MarbellaDB.getAll("usuarios");
  const info = document.getElementById("respaldo-info");
  info.textContent = `Actualmente hay ${cotizaciones.length} cotizaciones y ${usuarios.length} usuarios en el sistema.`;
}

async function generarRespaldo() {
  const boton = document.getElementById("btn-generar-respaldo");
  boton.disabled = true;
  boton.textContent = "Generando...";

  const datos = {};
  for (const storeName of RESPALDO_STORES) {
    datos[storeName] = await MarbellaDB.getAll(storeName);
  }

  const respaldo = {
    app: "MarbellaSystem",
    version: 1,
    fecha: new Date().toISOString(),
    datos,
  };

  const blob = new Blob([JSON.stringify(respaldo, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const fechaArchivo = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `Marbella_Respaldo_${fechaArchivo}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);

  boton.disabled = false;
  boton.textContent = "⬇️ Descargar respaldo completo";
}

function iniciarRestauracion() {
  const input = document.getElementById("input-restaurar");
  const errorBox = document.getElementById("restaurar-error");
  errorBox.style.display = "none";

  if (!input.files || input.files.length === 0) {
    errorBox.textContent = "Primero elige un archivo de respaldo (.json).";
    errorBox.style.display = "block";
    return;
  }

  const archivo = input.files[0];
  const lector = new FileReader();
  lector.onload = async (e) => {
    let respaldo;
    try {
      respaldo = JSON.parse(e.target.result);
    } catch (err) {
      errorBox.textContent = "Ese archivo no es un respaldo válido (no se pudo leer como JSON).";
      errorBox.style.display = "block";
      return;
    }

    if (!respaldo.datos || respaldo.app !== "MarbellaSystem") {
      errorBox.textContent = "Ese archivo no parece ser un respaldo de Marbella System.";
      errorBox.style.display = "block";
      return;
    }

    pedirConfirmacionRestaurar(respaldo);
  };
  lector.readAsText(archivo);
}

function pedirConfirmacionRestaurar(respaldo) {
  const overlay = document.createElement("div");
  overlay.style.cssText = `
    position:fixed; inset:0; background:rgba(20,48,77,0.55);
    display:flex; align-items:center; justify-content:center; z-index:200;
  `;
  const fecha = new Date(respaldo.fecha).toLocaleString("es-MX");
  const totalCotizaciones = (respaldo.datos.cotizaciones || []).length;

  overlay.innerHTML = `
    <div class="card" style="max-width:420px; width:90%; text-align:center;">
      <div style="font-size:32px; margin-bottom:8px;">⚠️</div>
      <h3 style="margin-bottom:8px;">¿Restaurar este respaldo?</h3>
      <p style="color:var(--ink-600); font-size:14px; margin-bottom:20px;">
        Respaldo del <strong>${fecha}</strong>, con ${totalCotizaciones} cotizaciones.<br/><br/>
        <strong>Esto va a borrar toda la información actual</strong> del sistema y reemplazarla
        con la de este archivo. Esta acción no se puede deshacer.
      </p>
      <div style="display:flex; gap:10px; justify-content:center;">
        <button class="btn btn-secondary" id="btn-cancelar-restaurar">Cancelar</button>
        <button class="btn btn-primary" id="btn-confirmar-restaurar" style="background:var(--danger);">Sí, restaurar todo</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  document.getElementById("btn-cancelar-restaurar").addEventListener("click", () => overlay.remove());
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.remove();
  });

  document.getElementById("btn-confirmar-restaurar").addEventListener("click", async () => {
    const boton = document.getElementById("btn-confirmar-restaurar");
    boton.disabled = true;
    boton.textContent = "Restaurando...";

    for (const storeName of RESPALDO_STORES) {
      await MarbellaDB.clearStore(storeName);
      const registros = respaldo.datos[storeName] || [];
      for (const registro of registros) {
        await MarbellaDB.put(storeName, registro);
      }
    }

    overlay.remove();
    alert("Respaldo restaurado correctamente. La aplicación se va a recargar.");
    window.location.reload();
  });
}

Router.register("/respaldo", renderRespaldo);
