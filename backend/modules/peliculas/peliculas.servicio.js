// Operaciones del CRUD. Recibe el gestor de eventos desde fuera,
// así las pruebas pueden usar uno simulado.
const { randomUUID } = require('node:crypto');
const { AppError } = require('../../common/errores');
const { validateMovie } = require('./pelicula.modelo');
const { buildEvent, selectMovieEvents, rebuildMovies } = require('./pelicula.eventos');

const RECENT_EVENTS = 3;

function createMovieService(eventManager) {
  async function findMovie(id) {
    const movies = rebuildMovies(selectMovieEvents(await eventManager.list()));
    const movie = movies.find((item) => String(item.id) === id);
    if (!movie) throw new AppError(404, 'Película no encontrada.');
    return movie;
  }

  return {
    async getCatalog() {
      const events = selectMovieEvents(await eventManager.list());
      return {
        peliculas: rebuildMovies(events),
        totalEventos: events.length,
        actividad: events.slice(-RECENT_EVENTS).reverse().map(({ action, title, payload }) => ({
          accion: action,
          titulo: title,
          pelicula: payload?.titulo ?? null,
        })),
      };
    },

    async create(data) {
      const movie = { id: randomUUID(), ...validateMovie(data) };
      await eventManager.register(buildEvent('CREATE', movie));
      return movie;
    },

    async update(id, data) {
      const changes = validateMovie(data);
      const current = await findMovie(id);
      const movie = { id: current.id, ...changes };
      await eventManager.register(buildEvent('UPDATE', movie));
      return movie;
    },

    async remove(id) {
      await eventManager.register(buildEvent('DELETE', await findMovie(id)));
    },
  };
}

module.exports = { createMovieService };
