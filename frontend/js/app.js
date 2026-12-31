// Coordina la interfaz: guarda el estado y conecta cada acción con el servidor.
import * as api from './api.js';
import { $, showToast } from './utiles.js';
import { renderCatalog } from './catalogo.js';
import { openDetail } from './detalle.js';
import { openLoanForm, openMovieForm } from './formularios.js';

const REFRESH_MS = 15000;

const view = { search: '', genre: '', state: 'todas' };
let catalog = { conectado: false, pendientes: 0, rechazados: 0, peliculas: [], actividad: [] };

const render = () => renderCatalog(catalog, view, actions);

async function refresh() {
  catalog = await api.getCatalog();
  render();
}

// Tras un cambio, vuelve a leer el catálogo y dice dónde quedó guardado.
async function announce(message) {
  await refresh();
  showToast(catalog.pendientes ? `${message} Se enviará al gestor cuando vuelva.` : message);
}

async function attempt(task) {
  try {
    await task();
  } catch (error) {
    showToast(error.message, true);
  }
}

const actions = {
  filter(state) { view.state = state; render(); },
  open: (movie) => openDetail(movie, api.getHistory, actions),
  add: () => openMovieForm(null, async (data) => {
    await api.createMovie(data);
    await announce('Película agregada.');
  }),
  edit: (movie) => openMovieForm(movie, async (data) => {
    await api.updateMovie(movie.id, data);
    await announce('Cambios guardados.');
  }),
  lend: (movie) => openLoanForm(movie, async (loan) => {
    await api.lendMovie(movie.id, loan);
    await announce('Préstamo registrado.');
  }),
  giveBack: (movie) => attempt(async () => {
    await api.returnMovie(movie.id);
    await announce(movie.prestamo ? 'Devolución registrada.' : 'Película disponible.');
  }),
  remove: (movie) => attempt(async () => {
    if (!window.confirm(`¿Eliminar “${movie.titulo}” de tu videoclub?`)) return;
    await api.deleteMovie(movie.id);
    await announce('Película eliminada.');
  }),
};

$('addMovie').addEventListener('click', actions.add);
$('search').addEventListener('input', (event) => { view.search = event.target.value; render(); });
$('genre').addEventListener('change', (event) => { view.genre = event.target.value; render(); });

// Al actualizar solo, no molesta si hay una ventana abierta o la pestaña está oculta.
setInterval(() => {
  if (!document.hidden && !document.querySelector('dialog[open]')) refresh().catch(() => {});
}, REFRESH_MS);

attempt(refresh);
