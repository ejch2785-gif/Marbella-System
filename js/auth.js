/* ============================================================
   MARBELLA SYSTEM — Autenticación (Módulo 4)
   ------------------------------------------------------------
   Maneja el login, la sesión activa y el control de roles
   (administrador / vendedor). La sesión se guarda en
   localStorage solo como referencia de "quién sigue conectado"
   (el id del usuario) — todo lo demás siempre se relee de
   IndexedDB, para que un cambio de rol o baja de usuario se
   refleje de inmediato.
   ============================================================ */

const SESION_STORAGE_KEY = "marbella_sesion_usuario_id";

let usuarioActual = null; // se llena en cargarSesion()

/**
 * Genera un hash SHA-256 de una contraseña usando la Web Crypto API
 * (nativa del navegador, funciona sin conexión a internet).
 * @param {string} texto
 * @returns {Promise<string>}
 */
async function hashPassword(texto) {
  const bytes = new TextEncoder().encode(texto);
  const hashBuffer = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Crea el usuario administrador inicial si no existe ningún usuario
 * todavía (primer arranque de la aplicación).
 */
async function seedUsuarioAdminInicial() {
  const usuarios = await MarbellaDB.getAll("usuarios");
  if (usuarios.length > 0) return;

  const passwordHash = await hashPassword("admin123");
  await MarbellaDB.put("usuarios", {
    nombreUsuario: "admin",
    nombreCompleto: "Administrador General",
    passwordHash,
    rol: "administrador",
    activo: true,
  });
}

/**
 * Intenta iniciar sesión con usuario y contraseña.
 * @returns {Promise<{ok:boolean, error?:string, usuario?:object}>}
 */
async function login(nombreUsuario, password) {
  const usuarios = await MarbellaDB.getByIndex("usuarios", "porNombreUsuario", nombreUsuario.trim());
  const usuario = usuarios[0];

  if (!usuario) return { ok: false, error: "Usuario o contraseña incorrectos." };
  if (!usuario.activo) return { ok: false, error: "Este usuario está deshabilitado. Contacta al administrador." };

  const passwordHash = await hashPassword(password);
  if (passwordHash !== usuario.passwordHash) {
    return { ok: false, error: "Usuario o contraseña incorrectos." };
  }

  usuarioActual = usuario;
  localStorage.setItem(SESION_STORAGE_KEY, String(usuario.id));
  return { ok: true, usuario };
}

/**
 * Cierra la sesión activa.
 */
function logout() {
  usuarioActual = null;
  localStorage.removeItem(SESION_STORAGE_KEY);
  Router.navigate("/login");
}

/**
 * Recupera la sesión guardada (si existe) al arrancar la app.
 * @returns {Promise<object|null>}
 */
async function cargarSesion() {
  const idGuardado = localStorage.getItem(SESION_STORAGE_KEY);
  if (!idGuardado) return null;

  const usuario = await MarbellaDB.getByKey("usuarios", Number(idGuardado));
  if (!usuario || !usuario.activo) {
    localStorage.removeItem(SESION_STORAGE_KEY);
    return null;
  }

  usuarioActual = usuario;
  return usuario;
}

function getUsuarioActual() {
  return usuarioActual;
}

function esAdministrador() {
  return usuarioActual && usuarioActual.rol === "administrador";
}

/**
 * Protección de pantallas: llamar al inicio de cualquier render de
 * pantalla que requiera sesión. Si no hay sesión, redirige a /login.
 * @returns {boolean} true si puede continuar renderizando.
 */
function requerirSesion() {
  if (!usuarioActual) {
    Router.navigate("/login");
    return false;
  }
  return true;
}

/**
 * Protección de pantallas solo para administrador. Si el usuario no es
 * admin, muestra una pantalla de acceso restringido en vez de redirigir
 * (para que quede claro por qué no puede entrar).
 * @param {HTMLElement} root - contenedor donde pintar el mensaje si no hay acceso.
 * @returns {boolean} true si puede continuar renderizando la pantalla real.
 */
function requerirAdministrador(root) {
  if (!requerirSesion()) return false;

  if (!esAdministrador()) {
    root.innerHTML = renderShellChrome("Acceso restringido");
    document.getElementById("main-content").innerHTML = `
      <div class="empty-state">
        <div class="icon">🔒</div>
        <h3>Solo el administrador puede entrar aquí</h3>
        <p>Esta sección modifica precios y reglas del negocio. Si necesitas un cambio, pide a un administrador que lo haga.</p>
      </div>
    `;
    return false;
  }
  return true;
}

window.Auth = {
  hashPassword,
  seedUsuarioAdminInicial,
  login,
  logout,
  cargarSesion,
  getUsuarioActual,
  esAdministrador,
  requerirSesion,
  requerirAdministrador,
};
