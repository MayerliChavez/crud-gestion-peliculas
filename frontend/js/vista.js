// Dibuja la página. No pide datos ni decide qué hacer con los clics.
export const $ = (id) => document.getElementById(id);

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function cell(...children) {
  const td = element('td');
  td.append(...children);
  return td;
}

function actionButton(text, className, onClick) {
  const button = element('button', className, text);
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
}

function movieRow(movie, { onEdit, onDelete }) {
  const actions = element('div', 'actions');
  actions.append(
    actionButton('Editar', 'small-button', () => onEdit(movie)),
    actionButton('Eliminar', 'small-button delete', () => onDelete(movie)),
  );

  const row = element('tr');
  row.append(
    cell(element('div', 'movie-title', movie.titulo), element('div', 'movie-director', movie.director)),
    cell(element('span', 'genre', movie.genero)),
    cell(element('span', '', movie.idioma || 'No especificado')),
    cell(element('span', '', movie.anio)),
    cell(element('span', '', `${movie.duracion} min`)),
    cell(element('span', movie.disponible ? 'status' : 'status off', movie.disponible ? 'Disponible' : 'No disponible')),
    cell(actions),
  );
  return row;
}

function activityItem({ accion, titulo, pelicula }) {
  const card = element('article', 'activity-item');
  card.append(
    element('strong', '', titulo || `Película · ${accion}`),
    element('span', '', `${pelicula || 'Película'} · ${accion}`),
  );
  return card;
}

function filterMovies(peliculas) {
  const query = $('search').value.trim().toLocaleLowerCase('es');
  const filter = $('availability').value;
  return peliculas.filter((movie) => {
    const matchesSearch = `${movie.titulo} ${movie.director}`.toLocaleLowerCase('es').includes(query);
    const matchesAvailability = filter === 'all' || movie.disponible === (filter === 'available');
    return matchesSearch && matchesAvailability;
  });
}

export function renderCatalog({ peliculas, totalEventos, actividad }, handlers) {
  const visible = filterMovies(peliculas);
  const hasMovies = peliculas.length > 0;

  $('movieRows').replaceChildren(...visible.map((movie) => movieRow(movie, handlers)));
  $('totalCount').textContent = peliculas.length;
  $('availableCount').textContent = peliculas.filter((movie) => movie.disponible).length;
  $('eventCount').textContent = totalEventos;

  $('emptyState').hidden = visible.length > 0;
  $('emptyTitle').textContent = hasMovies ? 'No hay resultados' : 'Todavía no hay películas';
  $('emptyMessage').textContent = hasMovies ? 'Prueba con otra búsqueda o cambia el filtro.' : 'Agrega la primera para iniciar tu catálogo.';
  $('emptyAdd').hidden = hasMovies;

  $('activityList').replaceChildren(...(actividad.length
    ? actividad.map(activityItem)
    : [element('p', 'activity-empty', 'Aún no hay eventos de películas registrados.')]));
}

export function setConnected(connected) {
  $('connectionDot').classList.toggle('online', connected);
  $('connectionText').textContent = connected
    ? 'EPN Event Manager conectado'
    : 'EPN Event Manager desconectado';
}

let toastTimer;

export function showToast(message, error = false) {
  const toast = $('toast');
  toast.textContent = message;
  toast.classList.toggle('error', error);
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3600);
}
