/* ============================================================
   app.js - Gestión de Tareas con IndexedDB
   Autor: Brandon Araya
   ============================================================
   Funcionalidades:
   ✅ Crear base de datos IndexedDB llamada "TareasDB"
   ✅ Object Store: "tareas" con clave autoincremental
   ✅ CRUD completo: Crear, Leer, Actualizar (Editar), Borrar
   ✅ Extra: Marcar tarea como completada
   ✅ Validación de errores + mensajes
   ============================================================ */

const DB_NAME = 'TareasDB';
const DB_VERSION = 1;
const STORE_NAME = 'tareas';
let db = null;

// ---------- INICIO ----------
document.addEventListener('DOMContentLoaded', () => {
  initDB();

  const form = document.getElementById('formularioarr');
  form.addEventListener('submit', onFormSubmit);

  const lista = document.getElementById('lista');
  lista.addEventListener('click', onListaClick);
});

// ---------- CREAR O ABRIR LA BASE DE DATOS ----------
function initDB() {
  const request = indexedDB.open(DB_NAME, DB_VERSION);

  request.onupgradeneeded = (event) => {
    const dbUpgrade = event.target.result;
    if (!dbUpgrade.objectStoreNames.contains(STORE_NAME)) {
      const store = dbUpgrade.createObjectStore(STORE_NAME, {
        keyPath: 'id',
        autoIncrement: true
      });
      store.createIndex('texto', 'texto', { unique: false });
      store.createIndex('completada', 'completada', { unique: false });
    }
  };

  request.onsuccess = (event) => {
    db = event.target.result;
    leerTodasTareas();
  };

  request.onerror = (event) => {
    console.error('❌ Error al abrir IndexedDB:', event.target.error);
    mostrarMensaje('Error al abrir la base de datos.', 'error');
  };
}

// ---------- CREAR ----------
function onFormSubmit(event) {
  event.preventDefault();

  const input = document.getElementById('tarea');
  const texto = input.value.trim();

  if (!texto) {
    mostrarMensaje('El campo de tarea no puede estar vacío.', 'error');
    return;
  }

  const tarea = {
    texto,
    completada: false,
    creadoEn: new Date().toISOString()
  };

  const tx = db.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);
  store.add(tarea);

  tx.oncomplete = () => {
    input.value = '';
    mostrarMensaje('Tarea agregada correctamente.', 'success');
    leerTodasTareas();
  };

  tx.onerror = () => mostrarMensaje('Error al guardar la tarea.', 'error');
}

// ---------- LEER ----------
function leerTodasTareas() {
  const tx = db.transaction(STORE_NAME, 'readonly');
  const store = tx.objectStore(STORE_NAME);
  const req = store.getAll();

  req.onsuccess = (event) => renderizarTareas(event.target.result || []);
}

// ---------- RENDERIZAR TAREAS ----------
function renderizarTareas(tareas) {
  const lista = document.getElementById('lista');
  lista.innerHTML = '';

  if (!tareas.length) {
    lista.innerHTML = '<li style="font-style:italic;">No hay tareas guardadas.</li>';
    return;
  }

  tareas.forEach(t => {
    const li = document.createElement('li');
    li.dataset.id = t.id;
    li.className = 'tarea-item' + (t.completada ? ' completada' : '');

    const texto = document.createElement('span');
    texto.textContent = t.texto;
    texto.className = 'tarea-texto';

    const fecha = document.createElement('small');
    fecha.textContent = new Date(t.creadoEn).toLocaleString();
    fecha.className = 'tarea-fecha';

    // Botones
    const btnMarcar = document.createElement('button');
    btnMarcar.textContent = t.completada ? '✅ Completada' : '✔ Marcar';
    btnMarcar.className = 'btn-marcar';
    btnMarcar.dataset.id = t.id;

    const btnEditar = document.createElement('button');
    btnEditar.textContent = '✏️ Editar';
    btnEditar.className = 'btn-editar';
    btnEditar.dataset.id = t.id;

    const btnEliminar = document.createElement('button');
    btnEliminar.textContent = '🗑 Eliminar';
    btnEliminar.className = 'btn-eliminar';
    btnEliminar.dataset.id = t.id;

    li.appendChild(texto);
    li.appendChild(fecha);
    li.appendChild(btnMarcar);
    li.appendChild(btnEditar);
    li.appendChild(btnEliminar);
    lista.appendChild(li);
  });
}

// ---------- ACTUALIZAR / MARCAR COMPLETADA ----------
function marcarCompletada(id) {
  const tx = db.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);
  const req = store.get(id);

  req.onsuccess = () => {
    const tarea = req.result;
    tarea.completada = !tarea.completada;
    const updateReq = store.put(tarea);

    updateReq.onsuccess = () => {
      mostrarMensaje(tarea.completada ? 'Tarea completada ✅' : 'Tarea desmarcada.', 'success');
      leerTodasTareas();
    };
  };

  req.onerror = () => mostrarMensaje('Error al actualizar la tarea.', 'error');
}

// ---------- ACTUALIZAR NOMBRE (EDITAR) ----------
function editarTarea(id) {
  const tx = db.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);
  const req = store.get(id);

  req.onsuccess = () => {
    const tarea = req.result;
    const nuevoTexto = prompt('✏️ Ingrese el nuevo nombre de la tarea:', tarea.texto);

    if (nuevoTexto && nuevoTexto.trim() !== '') {
      tarea.texto = nuevoTexto.trim();
      const updateReq = store.put(tarea);

      updateReq.onsuccess = () => {
        mostrarMensaje('Tarea actualizada correctamente.', 'success');
        leerTodasTareas();
      };
    } else {
      mostrarMensaje('No se realizó ningún cambio.', 'info');
    }
  };

  req.onerror = () => mostrarMensaje('Error al editar la tarea.', 'error');
}

// ---------- ELIMINAR ----------
function eliminarTarea(id) {
  const tx = db.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);
  store.delete(id);

  tx.oncomplete = () => {
    mostrarMensaje('Tarea eliminada.', 'success');
    leerTodasTareas();
  };

  tx.onerror = () => mostrarMensaje('Error al eliminar tarea.', 'error');
}

// ---------- MANEJO DE CLICS ----------
function onListaClick(event) {
  const id = Number(event.target.dataset.id);
  if (event.target.classList.contains('btn-eliminar')) {
    if (confirm('¿Seguro que desea eliminar esta tarea?')) eliminarTarea(id);
  } else if (event.target.classList.contains('btn-marcar')) {
    marcarCompletada(id);
  } else if (event.target.classList.contains('btn-editar')) {
    editarTarea(id);
  }
}

// ---------- MENSAJES ----------
function mostrarMensaje(texto, tipo = 'info') {
  const contenedor = document.querySelector('.Formularioarr');
  let caja = document.querySelector('.mensaje-app');

  if (!caja) {
    caja = document.createElement('div');
    caja.className = 'mensaje-app';
    contenedor.insertBefore(caja, contenedor.firstChild);
  }

  caja.textContent = texto;
  caja.style.padding = '10px';
  caja.style.margin = '10px auto';
  caja.style.borderRadius = '8px';
  caja.style.maxWidth = '400px';
  caja.style.textAlign = 'center';
  caja.style.fontWeight = '600';

  if (tipo === 'success') {
    caja.style.background = '#e9ffe9';
    caja.style.color = '#006600';
  } else if (tipo === 'error') {
    caja.style.background = '#ffeaea';
    caja.style.color = '#a10000';
  } else {
    caja.style.background = '#f0f4ff';
    caja.style.color = '#073a7a';
  }

  clearTimeout(caja._timeout);
  caja._timeout = setTimeout(() => caja.remove(), 3000);
}
