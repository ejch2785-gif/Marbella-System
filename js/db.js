/* ============================================================
   MARBELLA SYSTEM — Capa de base de datos (IndexedDB)
   ------------------------------------------------------------
   Este módulo es la base de almacenamiento offline de toda la
   aplicación. Aquí solo se define la ESTRUCTURA (object stores
   e índices). La lógica de cada módulo (Catálogo Maestro,
   Cotizaciones, Usuarios, etc.) se agregará en sus respectivos
   módulos, usando las funciones genéricas de este archivo.

   Se usa "version" para poder agregar más stores en módulos
   futuros sin romper los datos ya guardados del usuario.
   ============================================================ */

const DB_NAME = "MarbellaSystemDB";
const DB_VERSION = 5;

/**
 * Forma esperada de un registro en "usuarios" (Módulo 4):
 * {
 *   id: 1,                          // autoincrement
 *   nombreUsuario: "admin",         // único, sin espacios
 *   nombreCompleto: "Administrador General",
 *   passwordHash: "...",            // SHA-256 (ver js/auth.js)
 *   rol: "administrador" | "vendedor",
 *   activo: true,
 * }
 */

/**
 * Definición de los object stores.
 * Se agregarán más en cuanto avancemos de módulo (ej. "cotizaciones",
 * "listasPrecios", etc. en los módulos siguientes).
 *
 * Módulo 2 (Catálogo Maestro) agrega: micas, tratamientos, armazones,
 * lentesContacto y promociones. Todos usan id de texto (slug) como
 * llave primaria para que sea fácil de leer/depurar y referenciar
 * desde cotizaciones más adelante.
 */
const STORE_DEFINITIONS = [
  {
    name: "usuarios",
    options: { keyPath: "id", autoIncrement: true },
    indexes: [
      { name: "porNombreUsuario", keyPath: "nombreUsuario", unique: true },
    ],
  },
  {
    name: "config",
    // Configuración general: datos de la empresa, tallado, IVA, etc.
    // Se usa una llave fija por "clave" para cada bloque de configuración
    // (ej. clave: "catalogo", clave: "empresa").
    options: { keyPath: "clave" },
    indexes: [],
  },
  {
    name: "micas",
    options: { keyPath: "id" },
    indexes: [],
  },
  {
    name: "tratamientos",
    options: { keyPath: "id" },
    indexes: [],
  },
  {
    name: "armazones",
    options: { keyPath: "id" },
    indexes: [],
  },
  {
    name: "lentesContacto",
    options: { keyPath: "id" },
    indexes: [],
  },
  {
    name: "promociones",
    options: { keyPath: "id" },
    indexes: [],
  },
  {
    name: "coloresFoto",
    // Colores disponibles para Foto AR Colores / Foto Blue Colores.
    // No aplica a Foto Normal (ese no lleva color, es su tono por defecto).
    options: { keyPath: "id" },
    indexes: [],
  },
  {
    name: "cotizaciones",
    options: { keyPath: "id", autoIncrement: true },
    indexes: [
      { name: "porFolio", keyPath: "folio", unique: true },
      { name: "porVendedorId", keyPath: "vendedorId", unique: false },
      { name: "porTelefono", keyPath: "cliente.telefono", unique: false },
    ],
  },
  {
    name: "listasPrecios",
    // Cada registro es una "foto" congelada de los precios del catálogo
    // en un momento dado (Módulo 9: versionado de listas de precios).
    options: { keyPath: "id", autoIncrement: true },
    indexes: [],
  },
];

let dbInstance = null;

/**
 * Abre (o crea) la base de datos y aplica las migraciones necesarias.
 * @returns {Promise<IDBDatabase>}
 */
function openDatabase() {
  return new Promise((resolve, reject) => {
    if (dbInstance) {
      resolve(dbInstance);
      return;
    }

    if (!("indexedDB" in window)) {
      reject(new Error("Este navegador no soporta IndexedDB. La aplicación no puede funcionar sin conexión."));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      STORE_DEFINITIONS.forEach((storeDef) => {
        if (!db.objectStoreNames.contains(storeDef.name)) {
          const store = db.createObjectStore(storeDef.name, storeDef.options);
          storeDef.indexes.forEach((idx) => {
            store.createIndex(idx.name, idx.keyPath, { unique: !!idx.unique });
          });
        }
      });
    };

    request.onsuccess = (event) => {
      dbInstance = event.target.result;
      resolve(dbInstance);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/**
 * Obtiene todos los registros de un store.
 * @param {string} storeName
 * @returns {Promise<any[]>}
 */
async function getAll(storeName) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const store = tx.objectStore(storeName);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Obtiene un registro por su llave primaria.
 * @param {string} storeName
 * @param {*} key
 * @returns {Promise<any>}
 */
async function getByKey(storeName, key) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const store = tx.objectStore(storeName);
    const request = store.get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Inserta o actualiza (upsert) un registro.
 * @param {string} storeName
 * @param {object} value
 * @returns {Promise<*>} la llave del registro guardado
 */
async function put(storeName, value) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    const request = store.put(value);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Elimina un registro por su llave primaria.
 * @param {string} storeName
 * @param {*} key
 * @returns {Promise<void>}
 */
async function remove(storeName, key) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    const request = store.delete(key);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/**
 * Busca registros usando un índice secundario.
 * @param {string} storeName
 * @param {string} indexName
 * @param {*} value
 * @returns {Promise<any[]>}
 */
async function getByIndex(storeName, indexName, value) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const index = tx.objectStore(storeName).index(indexName);
    const request = index.getAll(value);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Exponemos una API simple y global para el resto de los módulos.
// (Se usa `window` en lugar de módulos ES para simplificar la carga
// offline sin necesidad de un bundler.)
/**
 * Vacía completamente un store (usado al restaurar un respaldo).
 * @param {string} storeName
 * @returns {Promise<void>}
 */
async function clearStore(storeName) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    const request = store.clear();
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

window.MarbellaDB = {
  open: openDatabase,
  getAll,
  getByKey,
  put,
  remove,
  getByIndex,
  clearStore,
};
