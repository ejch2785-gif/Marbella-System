/* ============================================================
   MARBELLA SYSTEM — Service Worker
   ------------------------------------------------------------
   Estrategia: "cache first" para los archivos de la app
   (shell de la aplicación). Esto permite que la PWA cargue
   y funcione completamente sin conexión a internet, como lo
   requiere la especificación del proyecto.

   IMPORTANTE: cuando se agreguen nuevos archivos en módulos
   futuros (nuevas vistas, nuevos scripts), deben añadirse a
   APP_SHELL_FILES y subir CACHE_VERSION para forzar la
   actualización del cache en los dispositivos ya instalados.
   ============================================================ */

const CACHE_VERSION = "marbella-v22";

const APP_SHELL_FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/styles.css",
  "./js/db.js",
  "./js/router.js",
  "./js/auth.js",
  "./js/seed.js",
  "./js/pricing.js",
  "./js/motor-reglas.js",
  "./js/versiones-precios.js",
  "./js/pdf-assets.js",
  "./js/pdf-generador.js",
  "./js/excel-generador.js",
  "./js/vendor/jspdf.umd.min.js",
  "./js/vendor/jspdf.plugin.autotable.min.js",
  "./js/vendor/exceljs.min.js",
  "./js/app.js",
  "./pages/login.js",
  "./pages/dashboard.js",
  "./pages/catalogo.js",
  "./pages/usuarios.js",
  "./pages/nueva-cotizacion.js",
  "./pages/historial.js",
  "./pages/respaldo.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png",
  "./icons/logo-mark.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_VERSION)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  // Solo interceptamos peticiones GET dentro del origen de la app.
  if (event.request.method !== "GET") return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request)
        .then((response) => {
          // Guardamos en cache cualquier recurso nuevo que se descargue
          // con éxito, para que también quede disponible offline después.
          if (response && response.status === 200) {
            const responseClone = response.clone();
            caches.open(CACHE_VERSION).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
          return response;
        })
        .catch(() => {
          // Sin cache y sin red: si es navegación de página, devolvemos el shell.
          if (event.request.mode === "navigate") {
            return caches.match("./index.html");
          }
        });
    })
  );
});
