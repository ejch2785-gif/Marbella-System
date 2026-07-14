/* ============================================================
   Vista: Login (Módulo 4 — autenticación real)
   ============================================================ */

function renderLogin() {
  // Si ya hay sesión activa, no tiene sentido mostrar el login otra vez.
  if (Auth.getUsuarioActual()) {
    Router.navigate("/dashboard");
    return;
  }

  const root = document.getElementById("app-root");
  root.innerHTML = `
    <div class="auth-screen">
      <div class="auth-card">
        <img src="icons/logo-mark.png" alt="Óptica Marbella" class="auth-brand-mark" />
        <div class="auth-title">marbella</div>
        <div class="auth-subtitle">Sistema interno · Óptica Marbella</div>
        <form class="auth-form" id="login-form">
          <div class="field">
            <label for="usuario">Usuario</label>
            <input type="text" id="usuario" placeholder="Nombre de usuario" autocomplete="username" />
          </div>
          <div class="field">
            <label for="password">Contraseña</label>
            <input type="password" id="password" placeholder="••••••••" autocomplete="current-password" />
          </div>
          <div id="login-error" style="display:none; color:var(--danger); font-size:13px; font-weight:600; margin-bottom:12px;"></div>
          <button type="submit" class="btn btn-primary btn-block" id="login-submit-btn">Iniciar sesión</button>
        </form>
      </div>
    </div>
  `;

  document.getElementById("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();

    const usuario = document.getElementById("usuario").value;
    const password = document.getElementById("password").value;
    const errorBox = document.getElementById("login-error");
    const boton = document.getElementById("login-submit-btn");

    errorBox.style.display = "none";
    boton.disabled = true;
    boton.textContent = "Entrando...";

    const resultado = await Auth.login(usuario, password);

    if (!resultado.ok) {
      errorBox.textContent = resultado.error;
      errorBox.style.display = "block";
      boton.disabled = false;
      boton.textContent = "Iniciar sesión";
      return;
    }

    Router.navigate("/dashboard");
  });
}

Router.register("/login", renderLogin);
