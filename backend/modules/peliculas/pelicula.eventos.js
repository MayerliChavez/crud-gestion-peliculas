// Traduce entre películas y eventos: crea el evento de cada cambio
// y reconstruye el catálogo a partir del historial.
const SOURCE = 'crud-maye';
const ENTITY = 'pelicula';

const TEXTS = {
  CREATE: ['Película creada', 'Se registró una nueva película'],
  UPDATE: ['Película actualizada', 'Se actualizó una película'],
  DELETE: ['Película eliminada', 'Se eliminó una película'],
};

function buildEvent(action, movie) {
  const [title, description] = TEXTS[action];
  return { source: SOURCE, entity: ENTITY, action, title, description, payload: movie };
}

// El gestor guarda el payload como texto JSON.
function parsePayload(payload) {
  if (typeof payload !== 'string') return payload ?? null;
  try {
    return JSON.parse(payload);
  } catch {
    return null;
  }
}

// Cada tabla del gestor usa un nombre distinto para la fecha.
function eventTime(event) {
  const value = event.recorded_at || event.timestamp || event.createdAt || event.event_date;
  return Date.parse(value || '') || 0;
}

function selectMovieEvents(history) {
  return history
    .filter((event) => event.source === SOURCE && event.entity === ENTITY)
    .map((event) => ({ ...event, payload: parsePayload(event.payload) }))
    .sort((a, b) => eventTime(a) - eventTime(b));
}

function rebuildMovies(movieEvents) {
  const movies = new Map();
  for (const { action, payload } of movieEvents) {
    if (!payload?.id) continue;
    const id = String(payload.id);
    if (action === 'CREATE' || action === 'UPDATE') movies.set(id, payload);
    if (action === 'DELETE') movies.delete(id);
  }
  return [...movies.values()];
}

module.exports = { buildEvent, selectMovieEvents, rebuildMovies };
