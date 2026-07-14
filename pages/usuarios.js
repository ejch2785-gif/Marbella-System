/* ============================================================
   Vista: Usuarios (Módulo 4 — solo Administrador)
   ------------------------------------------------------------
   Permite crear vendedores/administradores, desactivarlos
   (en vez de borrar su historial de golpe) y eliminarlos.
   Protecciones: no se puede desactivar/eliminar al último
   administrador activo, para no dejar el sistema sin acceso.
   ============================================================ */

async function renderUsuarios() {
  const root = document.getElementById("app-root");
  if (!Auth.requerirAdministrador(root)) return;

  root.innerHTML = renderShellChrome("Usuarios");

  const main = document.getElementById("main-content");
  main.innerHTML = `
    <div class="card" style="margin-bottom:20px;">
      <h2 style="margin-bottom:4px;">Usuarios</h2>
      <p style="color:var(--ink-600); font-size:14px;">
        Cada empleado necesita su propio usuario para iniciar sesión. Las
        cotizaciones que genere quedarán registradas con su nombre.
      </p>
    </div>

    <div class="card" style="margin-bottom:20px;">
      <table style="width:100%; border-collapse:collapse;">
        <thead>
          <tr style="text-align:left; border-bottom:1px solid var(--line);">
            <th style="padding:10px 8px; font-size:13px; color:var(--ink-400);">Nombre</th>
            <th style="padding:10px 8px; font-size:13px; color:var(--ink-400);">Usuario</th>
            <th style="padding:10px 8px; font-size:13px; color:var(--ink-400);">Rol</th>
            <th style="padding:10px 8px; font-size:13px; color:var(--ink-400);">Activo</th>
            <th></th>
          </tr>
        </thead>
        <tbody id="usuarios-body"></tbody>
      </table>
    </div>

    <div class="card">
      <h3 style="margin-bottom:12px;">Agregar empleado</h3>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px,1fr)); gap:12px; margin-bottom:8px;">
        <div class="field" style="margin-bottom:0;">
          <label>Nombre completo</label>
          <input type="text" id="nuevo-user-nombre" placeholder="Ej. Ana Pérez" />
        </div>
        <div class="field" style="margin-bottom:0;">
          <label>Usuario (para iniciar sesión)</label>
          <input type="text" id="nuevo-user-usuario" placeholder="ej. ana" />
        </div>
        <div class="field" style="margin-bottom:0;">
          <label>Contraseña</label>
          <input type="password" id="nuevo-user-password" placeholder="••••••••" />
        </div>
        <div class="field" style="margin-bottom:0;">
          <label>Rol</label>
          <select id="nuevo-user-rol">
            <option value="vendedor">Vendedor</option>
            <option value="administrador">Administrador</option>
          </select>
        </div>
      </div>
      <div id="usuarios-error" style="display:none; color:var(--danger); font-size:13px; font-weight:600; margin-bottom:8px;"></div>
      <button class="btn btn-secondary" onclick="agregarUsuarioNuevo()">+ Agregar usuario</button>
    </div>
  `;

  await renderTablaUsuarios();
}

async function renderTablaUsuarios() {
  const usuarios = await MarbellaDB.getAll("usuarios");
  const body = document.getElementById("usuarios-body");
  const usuarioSesion = Auth.getUsuarioActual();

  body.innerHTML = usuarios
    .map(
      (u) => `
      <tr style="border-bottom:1px solid var(--line);">
        <td style="padding:10px 8px;">
          <strong>${u.nombreCompleto}</strong>
          ${u.id === usuarioSesion.id ? '<span class="badge" style="margin-left:6px;">Tú</span>' : ""}
        </td>
        <td style="padding:10px 8px; color:var(--ink-600);">${u.nombreUsuario}</td>
        <td style="padding:10px 8px;">
          <select onchange="cambiarRolUsuario(${u.id}, this.value)" style="height:36px; border:1.5px solid var(--line); border-radius:8px; padding:0 8px;">
            <option value="vendedor" ${u.rol === "vendedor" ? "selected" : ""}>Vendedor</option>
            <option value="administrador" ${u.rol === "administrador" ? "selected" : ""}>Administrador</option>
          </select>
        </td>
        <td style="padding:10px 8px;">
          <input type="checkbox" ${u.activo ? "checked" : ""} onchange="alternarActivoUsuario(${u.id}, this.checked)" style="width:18px; height:18px;" />
        </td>
        <td style="padding:10px 8px;">
          <button onclick="cambiarPasswordUsuario(${u.id})" style="border:none; background:none; cursor:pointer; color:var(--blue-600); font-weight:700; margin-right:12px;" title="Cambiar contraseña">🔑 Contraseña</button>
          <button onclick="eliminarUsuario(${u.id})" style="border:none; background:none; cursor:pointer; color:var(--danger); font-weight:700;" title="Eliminar">✕ Eliminar</button>
        </td>
      </tr>`
    )
    .join("");
}

async function cambiarPasswordUsuario(id) {
  const nueva = prompt("Escribe la nueva contraseña para este usuario:");
  if (!nueva) return;
  if (nueva.length < 4) {
    alert("La contraseña debe tener al menos 4 caracteres.");
    return;
  }

  const usuario = await MarbellaDB.getByKey("usuarios", id);
  usuario.passwordHash = await Auth.hashPassword(nueva);
  await MarbellaDB.put("usuarios", usuario);
  alert(`Contraseña actualizada para ${usuario.nombreCompleto}.`);
}

function contarAdministradoresActivos(usuarios, excluirId = null) {
  return usuarios.filter((u) => u.rol === "administrador" && u.activo && u.id !== excluirId).length;
}

async function agregarUsuarioNuevo() {
  const nombreCompleto = document.getElementById("nuevo-user-nombre").value.trim();
  const nombreUsuario = document.getElementById("nuevo-user-usuario").value.trim().toLowerCase();
  const password = document.getElementById("nuevo-user-password").value;
  const rol = document.getElementById("nuevo-user-rol").value;
  const errorBox = document.getElementById("usuarios-error");
  errorBox.style.display = "none";

  if (!nombreCompleto || !nombreUsuario || !password) {
    errorBox.textContent = "Completa nombre, usuario y contraseña.";
    errorBox.style.display = "block";
    return;
  }

  const existentes = await MarbellaDB.getByIndex("usuarios", "porNombreUsuario", nombreUsuario);
  if (existentes.length > 0) {
    errorBox.textContent = "Ese nombre de usuario ya existe, elige otro.";
    errorBox.style.display = "block";
    return;
  }

  const passwordHash = await Auth.hashPassword(password);
  await MarbellaDB.put("usuarios", { nombreCompleto, nombreUsuario, passwordHash, rol, activo: true });

  document.getElementById("nuevo-user-nombre").value = "";
  document.getElementById("nuevo-user-usuario").value = "";
  document.getElementById("nuevo-user-password").value = "";

  await renderTablaUsuarios();
}

async function cambiarRolUsuario(id, nuevoRol) {
  const usuarios = await MarbellaDB.getAll("usuarios");
  const usuario = usuarios.find((u) => u.id === id);

  if (usuario.rol === "administrador" && nuevoRol !== "administrador") {
    if (contarAdministradoresActivos(usuarios, id) === 0) {
      alert("No puedes quitar el rol de administrador al único administrador activo.");
      await renderTablaUsuarios();
      return;
    }
  }

  usuario.rol = nuevoRol;
  await MarbellaDB.put("usuarios", usuario);
  await renderTablaUsuarios();
}

async function alternarActivoUsuario(id, activo) {
  const usuarios = await MarbellaDB.getAll("usuarios");
  const usuario = usuarios.find((u) => u.id === id);

  if (!activo && usuario.rol === "administrador" && contarAdministradoresActivos(usuarios, id) === 0) {
    alert("No puedes desactivar al único administrador activo.");
    await renderTablaUsuarios();
    return;
  }

  usuario.activo = activo;
  await MarbellaDB.put("usuarios", usuario);
  await renderTablaUsuarios();
}

async function eliminarUsuario(id) {
  const usuarioSesion = Auth.getUsuarioActual();
  if (id === usuarioSesion.id) {
    alert("No puedes eliminar tu propio usuario mientras tienes la sesión abierta.");
    return;
  }

  const usuarios = await MarbellaDB.getAll("usuarios");
  const usuario = usuarios.find((u) => u.id === id);
  if (usuario.rol === "administrador" && contarAdministradoresActivos(usuarios, id) === 0) {
    alert("No puedes eliminar al único administrador activo.");
    return;
  }

  if (!confirm(`¿Eliminar a ${usuario.nombreCompleto}? Esta acción no se puede deshacer.`)) return;

  await MarbellaDB.remove("usuarios", id);
  await renderTablaUsuarios();
}

Router.register("/usuarios", renderUsuarios);
