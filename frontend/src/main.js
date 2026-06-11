let notasAbiertas = [];
let notaActiva = null;
let cacheNotas = {};
let notasLocalesModal = [];

window.addEventListener("pywebviewready", async () => {
  console.log("Puente nativo con Python enlazado con exito!");
  await cargarNotasDesdeBackend();
});

async function cargarNotasDesdeBackend() {
  try {
    const notas = await window.pywebview.api.get_notes();
    renderizarNotasEnPantalla(notas);
  } catch (error) {
    console.error("Error al leer la carpeta de notas:", error);
  }
}

function renderizarNotasEnPantalla(notas) {
  const contenedor = document.getElementById("notes-container");
  if (!contenedor) return;

  if (notas.length === 0) {
    contenedor.innerHTML = `<p class="text-sm opacity-50 p-4">No hay notas creadas en la carpeta aun.</p>`;
    return;
  }

  contenedor.innerHTML = notas
    .map(
      (nota) => `
        <div
            class="card bg-base-100 w-72 shadow-sm border border-base-300 cursor-pointer hover:scale-[1.01] hover:bg-base-200 transition-all duration-200"
            onclick="abrirEditor('${nota.filename}')"
        >
            <figure class="px-4 pt-4">
                <img src="src/assets/logo.png" alt="Nota" class="object-cover" />
            </figure>
            <div class="card-body p-5">
                <h2 class="card-title text-lg">${nota.title}</h2>
                <p class="text-xs opacity-40 font-mono truncate">${nota.filename}</p>
            </div>
        </div>
    `,
    )
    .join("");
}

async function abrirEditor(filename) {
  const contenedorNotas = document.getElementById("notes-container");
  const pantallaEditor = document.getElementById("editor-screen");
  const areaTexto = document.getElementById("editor-textarea");

  if (notaActiva && !pantallaEditor.classList.contains("hidden")) {
    cacheNotas[notaActiva] = areaTexto.value;
  }

  if (!notasAbiertas.includes(filename)) {
    notasAbiertas.push(filename);
  }

  notaActiva = filename;
  pantallaEditor.setAttribute("data-current-file", filename);

  const tituloEditor = document.getElementById("editor-title");
  if (tituloEditor) {
    tituloEditor.innerText = filename.replace(".md", "").replace(".txt", "");
  }

  try {
    if (cacheNotas[filename] !== undefined) {
      areaTexto.value = cacheNotas[filename];
    } else {
      const contenido = await window.pywebview.api.read_note(filename);
      areaTexto.value = contenido;
      cacheNotas[filename] = contenido;
    }

    renderizarPestañas();
    contenedorNotas.classList.add("hidden");
    pantallaEditor.classList.remove("hidden");
  } catch (error) {
    console.error("Error al abrir el archivo en el editor:", error);
  }
}

function renderizarPestañas() {
  const contenedorTabs = document.getElementById("dynamic-tabs");
  if (!contenedorTabs) return;

  contenedorTabs.innerHTML = notasAbiertas
    .map((filename) => {
      const esActiva = filename === notaActiva;
      const tituloCorto = filename.replace(".md", "").replace(".txt", "");

      return `
        <div class="tab transition-all duration-150 flex items-center gap-2 rounded-md px-3 h-8 text-sm cursor-pointer ${
          esActiva
            ? "tab-active bg-primary text-primary-content font-bold shadow-sm"
            : "hover:bg-base-100 opacity-70"
        }" onclick="cambiarDePestaña('${filename}')">
          <span>${tituloCorto}</span>
          <span class="hover:bg-error hover:text-white rounded px-1 text-xs font-mono transition-colors duration-100"
                onclick="event.stopPropagation(); cerrarPestaña('${filename}')">x</span>
        </div>
      `;
    })
    .join("");
}

async function cambiarDePestaña(filename) {
  if (filename === notaActiva) return;
  await abrirEditor(filename);
}

function cerrarPestaña(filename) {
  const areaTexto = document.getElementById("editor-textarea");
  const pantallaEditor = document.getElementById("editor-screen");

  if (
    filename === notaActiva &&
    !pantallaEditor.classList.contains("hidden") &&
    areaTexto
  ) {
    cacheNotas[filename] = areaTexto.value;
  }

  notasAbiertas = notasAbiertas.filter((f) => f !== filename);

  if (notaActiva === filename) {
    if (areaTexto) areaTexto.value = "";

    if (notasAbiertas.length > 0) {
      notaActiva = null;
      abrirEditor(notasAbiertas[notasAbiertas.length - 1]);
    } else {
      const tituloEditor = document.getElementById("editor-title");
      if (tituloEditor) tituloEditor.innerText = "Selecciona una nota";

      notaActiva = null;
      pantallaEditor.classList.add("hidden");
      document.getElementById("notes-container").classList.remove("hidden");
    }
  } else {
    renderizarPestañas();
  }
}

function cerrarEditor() {
  const contenedorNotas = document.getElementById("notes-container");
  const pantallaEditor = document.getElementById("editor-screen");
  const areaTexto = document.getElementById("editor-textarea");

  if (notaActiva && !pantallaEditor.classList.contains("hidden")) {
    cacheNotas[notaActiva] = areaTexto.value;
  }

  notasAbiertas = [];
  notaActiva = null;

  pantallaEditor.classList.add("hidden");
  contenedorNotas.classList.remove("hidden");
}

async function guardarNotaActual() {
  const pantallaEditor = document.getElementById("editor-screen");
  const areaTexto = document.getElementById("editor-textarea");
  const filename = pantallaEditor.getAttribute("data-current-file");
  const contenido = areaTexto.value;

  if (!filename) return;

  try {
    const exito = await window.pywebview.api.save_note(filename, contenido);
    if (exito) {
      cacheNotas[filename] = contenido;
      const toastContainer = document.getElementById("toast-container");
      const toastSuccess = document.getElementById("toast-success");
      if (toastContainer && toastSuccess) {
        toastContainer.classList.remove("hidden");
        toastSuccess.classList.remove("hidden");
        setTimeout(() => {
          toastContainer.classList.add("hidden");
          toastSuccess.classList.add("hidden");
        }, 3000);
      }
      await cargarNotasDesdeBackend();
    } else {
      const toastContainer = document.getElementById("toast-container");
      const toastError = document.getElementById("toast-error");
      if (toastContainer && toastError) {
        document.getElementById("toast-error-text").innerText =
          "No se pudo guardar en el disco.";
        toastContainer.classList.remove("hidden");
        toastError.classList.remove("hidden");
        setTimeout(() => {
          toastContainer.classList.add("hidden");
          toastError.classList.add("hidden");
        }, 3000);
      }
    }
  } catch (error) {
    console.error("Error al guardar la nota:", error);
  }
}

async function abrirCentroComando() {
  const input = document.getElementById("input_nuevo_titulo");
  if (input) input.value = "";

  try {
    notasLocalesModal = await window.pywebview.api.get_notes();
    renderizarListaModal(notasLocalesModal);
    document.getElementById("modal_crear_nota").showModal();
  } catch (error) {
    console.error("Error al abrir el centro de comando:", error);
  }
}

function renderizarListaModal(notas) {
  const contenedor = document.getElementById("lista-notas-modal");
  if (!contenedor) return;

  if (notas.length === 0) {
    contenedor.innerHTML = `<p class="text-xs opacity-50 p-2 text-center">No se encontraron notas.</p>`;
    return;
  }

  contenedor.innerHTML = notas
    .map(
      (nota) => `
      <div
        class="flex justify-between items-center p-2 rounded-md hover:bg-base-100 cursor-pointer transition-colors duration-150 border border-transparent hover:border-base-300"
        onclick="seleccionarNotaDesdeModal('${nota.filename}')"
      >
        <span class="font-sans font-medium text-sm truncate max-w-[70%]">${nota.title}</span>
        <span class="text-[10px] font-mono opacity-40 bg-base-300 px-1.5 py-0.5 rounded">Abrir v</span>
      </div>
    `,
    )
    .join("");
}

function filtrarNotasEnModal() {
  const query = document
    .getElementById("input_nuevo_titulo")
    .value.toLowerCase()
    .trim();
  const notasFiltradas = notasLocalesModal.filter(
    (nota) =>
      nota.title.toLowerCase().includes(query) ||
      nota.filename.toLowerCase().includes(query),
  );
  renderizarListaModal(notasFiltradas);
}

function seleccionarNotaDesdeModal(filename) {
  document.getElementById("modal_crear_nota").close();
  abrirEditor(filename);
}

// Acción del input con Enter
function ejecutarAccionModal() {
  const input = document.getElementById("input_nuevo_titulo");
  const query = input.value.trim();

  if (!query) return;

  const coincidenciaExacta = notasLocalesModal.find(
    (nota) => nota.title.toLowerCase() === query.toLowerCase(),
  );

  if (coincidenciaExacta) {
    seleccionarNotaDesdeModal(coincidenciaExacta.filename);
  } else {
    confirmarCreacionNota();
  }
}

async function confirmarCreacionNota() {
  const input = document.getElementById("input_nuevo_titulo");
  const titulo = input.value.trim();

  if (!titulo) return;

  try {
    const resultado = await window.pywebview.api.create_note(titulo);
    if (resultado.success) {
      input.value = "";
      document.getElementById("modal_crear_nota").close();
      const toastContainer = document.getElementById("toast-container");
      const toastSuccess = document.getElementById("toast-success");
      if (toastContainer && toastSuccess) {
        toastContainer.classList.remove("hidden");
        toastSuccess.classList.remove("hidden");
        setTimeout(() => {
          toastContainer.classList.add("hidden");
          toastSuccess.classList.add("hidden");
        }, 3000);
      }
      await cargarNotasDesdeBackend();
      await abrirEditor(resultado.filename);
    } else {
      const toastContainer = document.getElementById("toast-container");
      const toastError = document.getElementById("toast-error");
      const toastErrorText = document.getElementById("toast-error-text");
      if (toastContainer && toastError) {
        if (toastErrorText) toastErrorText.innerText = resultado.message;
        toastContainer.classList.remove("hidden");
        toastError.classList.remove("hidden");
        setTimeout(() => {
          toastContainer.classList.add("hidden");
          toastError.classList.add("hidden");
        }, 4000);
      }
    }
  } catch (error) {
    console.error("Error al crear la nota:", error);
  }
}

function abrirModalEliminar() {
  const pantallaEditor = document.getElementById("editor-screen");
  const filename = pantallaEditor.getAttribute("data-current-file");
  if (!filename) return;
  document.getElementById("texto_nota_a_eliminar").innerText = filename;
  document.getElementById("modal_eliminar_nota").showModal();
}

async function confirmarEliminacionNota() {
  const pantallaEditor = document.getElementById("editor-screen");
  const filename = pantallaEditor.getAttribute("data-current-file");

  try {
    const exito = await window.pywebview.api.delete_note(filename);
    if (exito) {
      document.getElementById("modal_eliminar_nota").close();
      delete cacheNotas[filename];
      notasAbiertas = notasAbiertas.filter((f) => f !== filename);

      if (notasAbiertas.length > 0) {
        notaActiva = null;
        await abrirEditor(notasAbiertas[notasAbiertas.length - 1]);
      } else {
        notaActiva = null;
        pantallaEditor.classList.add("hidden");
        document.getElementById("notes-container").classList.remove("hidden");
      }
      await cargarNotasDesdeBackend();
    } else {
      alert("No se pudo eliminar el archivo fisico.");
    }
  } catch (error) {
    console.error("Error al eliminar la nota:", error);
  }
}

function entrarASeccionEspecial() {
  const modal = document.getElementById("my_modal_2");
  const btnNewNote = document.getElementById("btn-new-note");
  const areaTexto = document.getElementById("editor-textarea");

  if (
    notaActiva &&
    !document.getElementById("editor-screen").classList.contains("hidden")
  ) {
    cacheNotas[notaActiva] = areaTexto.value;
  }

  if (modal) modal.close();

  document.getElementById("notes-container").classList.add("hidden");
  document.getElementById("editor-screen").classList.add("hidden");

  if (btnNewNote) btnNewNote.disabled = true;
  document.getElementById("seccion-especial-screen").classList.remove("hidden");
}

function volverAlHomepage() {
  const btnNewNote = document.getElementById("btn-new-note");

  document.getElementById("seccion-especial-screen").classList.add("hidden");
  document.getElementById("editor-screen").classList.add("hidden");
  document.getElementById("notes-container").classList.remove("hidden");

  if (btnNewNote) btnNewNote.disabled = false;
  cargarNotasDesdeBackend();
}

window.entrarASeccionEspecial = entrarASeccionEspecial;
window.volverAlHomepage = volverAlHomepage;
window.confirmarCreacionNota = confirmarCreacionNota;
window.abrirModalEliminar = abrirModalEliminar;
window.confirmarEliminacionNota = confirmarEliminacionNota;
window.guardarNotaActual = guardarNotaActual;
window.abrirEditor = abrirEditor;
window.cerrarEditor = cerrarEditor;
window.cambiarDePestaña = cambiarDePestaña;
window.cerrarPestaña = cerrarPestaña;
window.abrirCentroComando = abrirCentroComando;
window.filtrarNotasEnModal = filtrarNotasEnModal;
window.seleccionarNotaDesdeModal = seleccionarNotaDesdeModal;
window.ejecutarAccionModal = ejecutarAccionModal;
