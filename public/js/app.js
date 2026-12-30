// Coordina la interfaz: guarda el estado y conecta los clics con el servidor.
import * as api from './api.js';
import { $, renderCatalog, setConnected, showToast } from './vista.js';
import { closeForm, openForm, readForm, setSaving } from './formulario.js';

const EMPTY_CATALOG = { peliculas: [], totalEventos: 0, actividad: [] };

let catalog = EMPTY_CATALOG;
let editing = null;

const render = () => renderCatalog(catalog, { onEdit: startEditing, onDelete: removeMovie });

async function loadCatalog() {
  $('loading').hidden = false;
  try {
    catalog = await api.getCatalog();
    setConnected(true);
  } catch (error) {
    catalog = EMPTY_CATALOG;
    setConnected(false);
    showToast(`No se pudo leer el historial del gestor: ${error.message}`, true);
  } finally {
    $('loading').hidden = true;
    render();
  }
}

function startEditing(movie = null) {
  editing = movie;
  openForm(movie);
}

async function saveMovie(event) {
  event.preventDefault();
  const current = editing;
  setSaving(true, current);
  try {
    if (current) await api.updateMovie(current.id, readForm());
    else await api.createMovie(readForm());
    closeForm();
    showToast('Evento enviado al EPN Event Manager.');
    await loadCatalog();
  } catch (error) {
    showToast(`No se guardó el evento: ${error.message}`, true);
  } finally {
    setSaving(false, current);
  }
}

async function removeMovie(movie) {
  if (!window.confirm(`¿Eliminar “${movie.titulo}” del catálogo?`)) return;
  try {
    await api.deleteMovie(movie.id);
    showToast('Evento de eliminación enviado al gestor.');
    await loadCatalog();
  } catch (error) {
    showToast(`No se envió el evento: ${error.message}`, true);
  }
}

$('addMovie').addEventListener('click', () => startEditing());
$('emptyAdd').addEventListener('click', () => startEditing());
$('closeDialog').addEventListener('click', closeForm);
$('cancelDialog').addEventListener('click', closeForm);
$('dialog').addEventListener('click', (event) => { if (event.target === $('dialog')) closeForm(); });
$('movieForm').addEventListener('submit', saveMovie);
$('search').addEventListener('input', render);
$('availability').addEventListener('change', render);
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeForm(); });

loadCatalog();
