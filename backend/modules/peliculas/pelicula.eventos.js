// Traduce entre películas y eventos: crea el evento de cada cambio
// y reconstruye el catálogo a partir del historial.
const { parsePayload } = require('../eventos/payload');

const SOURCE = 'crud-maye';
const ENTITY = 'pelicula';

// Un préstamo y una devolución también son un UPDATE de la película,
// porque el gestor solo acepta CREATE, UPDATE, DELETE y QUERY.
const CHANGES = {
  crear: ['CREATE', 'Película creada', (movie) => `Se registró ${movie.titulo}`],
  editar: ['UPDATE', 'Película actualizada', (movie) => `Se actualizó ${movie.titulo}`],
  eliminar: ['DELETE', 'Película eliminada', (movie) => `Se eliminó ${movie.titulo}`],
  prestar: ['UPDATE', 'Película prestada', (movie) => `Se prestó ${movie.titulo} a ${movie.prestamo.persona} hasta el ${movie.prestamo.hasta}`],
  devolver: ['UPDATE', 'Película devuelta', (movie) => `Se devolvió ${movie.titulo}`],
};

function buildEvent(change, movie) {
  const [action, title, describe] = CHANGES[change];
  return { source: SOURCE, entity: ENTITY, action, title, description: describe(movie), payload: movie };
}

const isMovieEvent = (event) => event.source === SOURCE && event.entity === ENTITY;

// Cada tabla del gestor usa un nombre distinto para la fecha.
const eventDate = (event) => event.recorded_at || event.timestamp || event.createdAt || event.event_date || null;
const eventTime = (event) => Date.parse(eventDate(event) || '') || 0;

// Deja los eventos en orden. Los pendientes siempre son los más recientes.
function sortMovieEvents(events) {
  return events
    .filter(isMovieEvent)
    .map((event) => ({ ...event, payload: parsePayload(event.payload), pendiente: Boolean(event.pendiente) }))
    .sort((a, b) => a.pendiente - b.pendiente || eventTime(a) - eventTime(b));
}

function rebuildMovies(movieEvents) {
  const movies = new Map();
  for (const { action, payload } of movieEvents) {
    if (!payload?.id) continue;
    const { eventoId, ...movie } = payload;
    const id = String(movie.id);
    if (action === 'CREATE' || action === 'UPDATE') movies.set(id, { ...movie, prestamo: movie.prestamo ?? null });
    if (action === 'DELETE') movies.delete(id);
  }
  return [...movies.values()];
}

// Resumen de un evento para mostrarlo en la interfaz.
const summarize = (event) => ({
  accion: event.action,
  titulo: event.title,
  detalle: event.description,
  pelicula: event.payload?.titulo ?? null,
  fecha: eventDate(event),
  pendiente: event.pendiente,
});

module.exports = { buildEvent, isMovieEvent, sortMovieEvents, rebuildMovies, summarize };
