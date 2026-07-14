/* ============================================================
   MARBELLA SYSTEM — Router
   ------------------------------------------------------------
   Router muy simple basado en hash (#/ruta). Cada módulo
   futuro registrará sus propias vistas con `Router.register`.
   Por ahora solo existen las vistas placeholder de este
   módulo base (login y dashboard), para comprobar que el
   "app shell" y la navegación funcionan correctamente.
   ============================================================ */

const routes = {};
let notFoundHandler = () => {
  document.getElementById("app-root").innerHTML =
    '<div class="empty-state"><div class="icon">🔎</div><h3>Pantalla no encontrada</h3></div>';
};

function register(path, renderFn) {
  routes[path] = renderFn;
}

function setNotFound(renderFn) {
  notFoundHandler = renderFn;
}

function currentPath() {
  return window.location.hash.replace(/^#/, "") || "/login";
}

function navigate(path) {
  const antes = window.location.hash.replace(/^#/, "") || "/login";
  window.location.hash = path;
  if (antes === path) {
    // El navegador no dispara "hashchange" si el hash no cambió, así que
    // resolvemos manualmente para que la pantalla se vuelva a renderizar
    // (ej. "Nueva cotización" o "Editar" estando ya en esa misma ruta).
    resolve();
  }
}

function resolve() {
  const path = currentPath();
  const handler = routes[path];
  if (handler) {
    handler();
  } else {
    notFoundHandler();
  }
  highlightActiveNav(path);
}

function highlightActiveNav(path) {
  document.querySelectorAll("[data-route]").forEach((el) => {
    el.classList.toggle("active", el.getAttribute("data-route") === path);
  });
}

window.addEventListener("hashchange", resolve);

window.Router = {
  register,
  setNotFound,
  navigate,
  resolve,
  currentPath,
};
