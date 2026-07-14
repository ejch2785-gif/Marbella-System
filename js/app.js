/* ============================================================
   MARBELLA SYSTEM — Arranque de la aplicación
   ============================================================ */

async function startApp() {
  try {
    await MarbellaDB.open();
    await seedCatalogoInicial();
    await Auth.seedUsuarioAdminInicial();
    await Auth.cargarSesion();
  } catch (err) {
    console.error("No se pudo inicializar la base de datos local:", err);
  }

  // Si no hay sesión y no se pidió una ruta específica, siempre empezar en login.
  if (!Auth.getUsuarioActual() && !window.location.hash) {
    window.location.hash = "#/login";
  }

  Router.resolve();
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./service-worker.js")
      .then((reg) => console.log("Service worker registrado:", reg.scope))
      .catch((err) => console.error("Error al registrar el service worker:", err));
  });
}

document.addEventListener("DOMContentLoaded", startApp);
