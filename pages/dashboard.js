/* ============================================================
   Vista: Dashboard + Shell de la app
   ------------------------------------------------------------
   El shell (sidebar, topbar, bottom nav) se genera aquí porque
   todas las pantallas internas lo reutilizan con renderShellChrome().
   Desde el Módulo 4, el menú y el chip de usuario reflejan la
   sesión real (nombre, rol) y solo muestran "Usuarios" al
   administrador.
   ============================================================ */

function obtenerNavItems() {
  const items = [
    { route: "/dashboard", icon: "🏠", label: "Inicio" },
    { route: "/nueva-cotizacion", icon: "📝", label: "Nueva cotización" },
    { route: "/historial", icon: "🗂️", label: "Historial" },
  ];

  if (Auth.esAdministrador()) {
    items.push({ route: "/catalogo", icon: "📦", label: "Catálogo Maestro" });
    items.push({ route: "/usuarios", icon: "👤", label: "Usuarios" });
    items.push({ route: "/respaldo", icon: "💾", label: "Respaldo" });
  }

  return items;
}

function renderShellChrome(titulo) {
  const navItems = obtenerNavItems();
  const usuario = Auth.getUsuarioActual();

  const navHtml = navItems.map(
    (item) => `
      <div class="nav-item" data-route="${item.route}" onclick="Router.navigate('${item.route}')">
        <span class="nav-icon">${item.icon}</span>
        <span>${item.label}</span>
      </div>`
  ).join("");

  // La barra inferior del celular solo tiene espacio cómodo para 4 accesos.
  // Si hay más secciones que eso (ej. el administrador con Catálogo, Usuarios,
  // Respaldo...), las primeras 3 quedan fijas y el resto se agrupa en "Más".
  const CUPO_BOTTOM_NAV = 4;
  const necesitaMas = navItems.length > CUPO_BOTTOM_NAV;
  const itemsFijos = necesitaMas ? navItems.slice(0, CUPO_BOTTOM_NAV - 1) : navItems.slice(0, CUPO_BOTTOM_NAV);
  const itemsMas = necesitaMas ? navItems.slice(CUPO_BOTTOM_NAV - 1) : [];

  const bottomNavHtml = itemsFijos.map(
    (item) => `
      <a class="bottom-nav-item" data-route="${item.route}" onclick="Router.navigate('${item.route}'); return false;">
        <span class="bottom-nav-icon">${item.icon}</span>
        <span>${item.label.split(" ")[0]}</span>
      </a>`
  ).join("") + (
    necesitaMas
      ? `<a class="bottom-nav-item" onclick="abrirMasSecciones(); return false;">
          <span class="bottom-nav-icon">⋯</span>
          <span>Más</span>
        </a>`
      : ""
  );

  const masSeccionesHtml = itemsMas
    .map(
      (item) => `
      <button class="mas-secciones-item" onclick="Router.navigate('${item.route}'); cerrarMasSecciones();">
        <span class="nav-icon">${item.icon}</span>
        <span>${item.label}</span>
      </button>`
    )
    .join("");

  const inicial = usuario ? usuario.nombreCompleto.charAt(0).toUpperCase() : "?";
  const nombreMostrado = usuario ? usuario.nombreCompleto : "Sin sesión";
  const rolMostrado = usuario ? (usuario.rol === "administrador" ? "Administrador" : "Vendedor") : "";

  return `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="sidebar-brand">
          <img src="icons/logo-mark.png" alt="Óptica Marbella" class="mark" />
          <div>
            <span class="name">marbella</span>
            <span class="tag">System</span>
          </div>
        </div>
        <nav class="nav-list">${navHtml}</nav>
        <div class="sidebar-footer">
          ${nombreMostrado} · ${rolMostrado}
          <div style="margin-top:8px;">
            <a href="#" onclick="Auth.logout(); return false;" style="color:rgba(255,255,255,0.6); text-decoration:underline; font-size:12px;">
              Cerrar sesión
            </a>
          </div>
        </div>
      </aside>

      <header class="topbar">
        <div class="topbar-title">${titulo}</div>
        <div class="topbar-right">
          <span class="status-pill offline" id="connection-status">
            <span class="status-dot"></span> Sin conexión
          </span>
          <div class="user-chip">
            <div class="avatar">${inicial}</div>
            <span>${nombreMostrado}</span>
          </div>
        </div>
      </header>

      <main class="main" id="main-content"></main>
    </div>

    <nav class="bottom-nav">
      <div class="bottom-nav-list">${bottomNavHtml}</div>
    </nav>

    <div id="mas-secciones-overlay" class="mas-secciones-overlay" style="display:none;" onclick="if(event.target===this) cerrarMasSecciones();">
      <div class="mas-secciones-panel">
        <div class="mas-secciones-handle"></div>
        ${masSeccionesHtml}
      </div>
    </div>
  `;
}

function abrirMasSecciones() {
  document.getElementById("mas-secciones-overlay").style.display = "flex";
}

function cerrarMasSecciones() {
  const el = document.getElementById("mas-secciones-overlay");
  if (el) el.style.display = "none";
}

function renderDashboard() {
  if (!Auth.requerirSesion()) return;

  const root = document.getElementById("app-root");
  root.innerHTML = renderShellChrome("Inicio");

  const usuario = Auth.getUsuarioActual();

  document.getElementById("main-content").innerHTML = `
    <div class="card" style="margin-bottom:24px;">
      <h2 style="margin-bottom:8px;">Hola, ${usuario.nombreCompleto} 👋</h2>
      <p style="color:var(--ink-600);">
        Sesión iniciada como <strong>${usuario.rol === "administrador" ? "Administrador" : "Vendedor"}</strong>.
        Los módulos de cotización, historial y PDF todavía están en construcción.
      </p>
    </div>

    <div class="card">
      <h3 style="margin-bottom:12px;">Estado del sistema</h3>
      <div id="system-status" style="display:flex; flex-direction:column; gap:10px;"></div>
    </div>
  `;

  updateConnectionStatus();
  checkSystemStatus();
}

function updateConnectionStatus() {
  const pill = document.getElementById("connection-status");
  if (!pill) return;
  if (navigator.onLine) {
    pill.className = "status-pill online";
    pill.innerHTML = '<span class="status-dot"></span> En línea';
  } else {
    pill.className = "status-pill offline";
    pill.innerHTML = '<span class="status-dot"></span> Sin conexión';
  }
}

async function checkSystemStatus() {
  const box = document.getElementById("system-status");
  if (!box) return;
  const checks = [];

  const swOk = "serviceWorker" in navigator;
  checks.push({ label: "Service Worker soportado", ok: swOk });

  try {
    await MarbellaDB.open();
    checks.push({ label: "Base de datos local (IndexedDB) lista", ok: true });
  } catch (err) {
    checks.push({ label: "Base de datos local (IndexedDB): " + err.message, ok: false });
  }

  const manifestLinked = !!document.querySelector('link[rel="manifest"]');
  checks.push({ label: "Manifest de instalación detectado", ok: manifestLinked });

  box.innerHTML = checks
    .map(
      (c) => `
      <div style="display:flex; align-items:center; gap:10px;">
        <span class="badge" style="background:${c.ok ? "rgba(46,155,95,0.12)" : "rgba(198,69,69,0.12)"}; color:${c.ok ? "var(--success)" : "var(--danger)"};">
          ${c.ok ? "OK" : "Falta"}
        </span>
        <span style="color:var(--ink-600); font-size:14px;">${c.label}</span>
      </div>`
    )
    .join("");
}

window.addEventListener("online", updateConnectionStatus);
window.addEventListener("offline", updateConnectionStatus);

Router.register("/dashboard", renderDashboard);
