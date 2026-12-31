// Dibuja la página principal: conexión, filtros, películas, préstamos y actividad.
import { cover } from './portadas.js';
import { $, button, dueText, element, momentText, movieState } from './utiles.js';

const STATE_TEXT = { disponible: 'Disponible', prestada: 'Prestada', atrasada: 'Atrasada', guardada: 'No disponible' };

const FILTERS = [
  ['todas', 'Todas', () => true],
  ['disponible', 'Disponibles', (movie) => movieState(movie) === 'disponible'],
  ['prestada', 'Prestadas', (movie) => movie.prestamo !== null],
  ['atrasada', 'Atrasadas', (movie) => movieState(movie) === 'atrasada'],
];

const clean = (text) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export function stateTag(movie) {
  const state = movieState(movie);
  return element('span', { className: `tag ${state}`, text: STATE_TEXT[state] });
}

export function loanButton(movie, actions) {
  return movie.disponible
    ? button('Prestar', () => actions.lend(movie), 'primary')
    : button(movie.prestamo ? 'Marcar devuelta' : 'Marcar disponible', () => actions.giveBack(movie));
}

function movieCard(movie, actions) {
  const title = element('h2', { className: 'cover-title' },
    element('button', { type: 'button', className: 'movie-open', text: movie.titulo, onClick: () => actions.open(movie) }));
  return element('article', { className: `movie ${movieState(movie)}` },
    cover(movie, title),
    element('div', { className: 'movie-info' },
      element('p', { className: 'movie-director', text: movie.director }),
      element('p', { className: 'movie-state' }, stateTag(movie),
        movie.prestamo ? element('span', { text: movie.prestamo.persona }) : ''),
      loanButton(movie, actions)));
}

export function timelineItem({ titulo, detalle, fecha, pendiente }) {
  return element('li', { className: pendiente ? 'pending' : '' },
    element('strong', { text: titulo }),
    element('span', { text: detalle }),
    element('small', { text: pendiente ? 'Pendiente de enviar al gestor' : momentText(fecha) }));
}

function renderConnection({ conectado, pendientes, rechazados }) {
  const changes = pendientes === 1 ? '1 cambio pendiente' : `${pendientes} cambios pendientes`;
  let text = 'Gestor conectado';
  if (!conectado) text = pendientes ? `Gestor apagado · ${changes}` : 'Gestor apagado · usando la copia temporal';
  if (rechazados) text += ` · ${rechazados} sin aceptar`;
  if ($('connection').textContent !== text) $('connection').textContent = text;
  $('connection').className = `connection ${conectado ? 'on' : 'off'}`;
}

// El letrero de la cabecera resume cómo está el videoclub.
function renderSign(movies) {
  const count = (state) => movies.filter((movie) => movieState(movie) === state).length;
  const late = count('atrasada');
  const lines = [
    [count('disponible'), 'disponibles'],
    [count('prestada') + late, 'prestadas'],
    [late, late === 1 ? 'atrasada' : 'atrasadas'],
  ];
  $('sign').replaceChildren(...lines.map(([number, text]) =>
    element('li', {}, element('strong', { text: number }), ` ${text}`)));
}

function renderFilters(movies, view, onFilter) {
  $('filters').replaceChildren(...FILTERS.map(([key, label, matches]) => {
    const filter = button(label, () => onFilter(key), 'filter');
    filter.setAttribute('aria-pressed', String(view.state === key));
    filter.append(element('span', { text: movies.filter(matches).length }));
    return filter;
  }));
}

function renderGenres(movies, view) {
  const genres = [...new Set(movies.map((movie) => movie.genero))].sort((a, b) => a.localeCompare(b, 'es'));
  if (!genres.includes(view.genre)) view.genre = '';
  $('genre').replaceChildren(new Option('Todos los géneros', ''), ...genres.map((genre) => new Option(genre, genre)));
  $('genre').value = view.genre;
  $('genres').replaceChildren(...genres.map((genre) => new Option(genre)));
}

function renderMovies(movies, view, actions) {
  const matchesState = FILTERS.find(([key]) => key === view.state)[2];
  const search = clean(view.search.trim());
  const visible = movies.filter((movie) => matchesState(movie)
    && (!view.genre || movie.genero === view.genre)
    && clean(`${movie.titulo} ${movie.director} ${movie.prestamo?.persona ?? ''}`).includes(search));

  $('movies').replaceChildren(...visible.map((movie) => movieCard(movie, actions)));
  $('empty').hidden = visible.length > 0;
  $('emptyTitle').textContent = movies.length ? 'Ninguna película coincide' : 'Tu videoclub está vacío';
  $('emptyMessage').textContent = movies.length
    ? 'Cambia la búsqueda o los filtros.'
    : 'Agrega tu primera película para empezar a prestarla.';
}

function renderLoans(movies, actions) {
  const loans = movies.filter((movie) => movie.prestamo)
    .sort((a, b) => a.prestamo.hasta.localeCompare(b.prestamo.hasta));
  $('loans').replaceChildren(...(loans.length ? loans.map((movie) => element('li', { className: `ticket ${movieState(movie)}` },
    element('button', { type: 'button', className: 'ticket-open', text: movie.titulo, onClick: () => actions.open(movie) }),
    element('span', { text: `La tiene ${movie.prestamo.persona}` }),
    element('small', { text: dueText(movie.prestamo.hasta) })))
    : [element('li', { className: 'muted', text: 'No tienes películas prestadas.' })]));
}

export function renderCatalog(catalog, view, actions) {
  renderConnection(catalog);
  renderSign(catalog.peliculas);
  renderGenres(catalog.peliculas, view);
  renderFilters(catalog.peliculas, view, actions.filter);
  renderMovies(catalog.peliculas, view, actions);
  renderLoans(catalog.peliculas, actions);
  $('activity').replaceChildren(...(catalog.actividad.length
    ? catalog.actividad.map(timelineItem)
    : [element('li', { className: 'muted', text: 'Aquí verás cada cambio que registres.' })]));
}
