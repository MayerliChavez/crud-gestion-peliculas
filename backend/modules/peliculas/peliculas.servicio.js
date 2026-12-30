// Operaciones del videoclub. Recibe el almacén de eventos desde fuera,
// así las pruebas pueden usar uno simulado.
const { randomUUID } = require('node:crypto');
const { AppError } = require('../../common/errores');
const { validateMovie, validateLoan } = require('./pelicula.modelo');
const { buildEvent, sortMovieEvents, rebuildMovies, summarize } = require('./pelicula.eventos');

const RECENT_EVENTS = 5;

function createMovieService(eventStore) {
  // Busca la película, aplica el cambio y registra el evento.
  async function change(type, id, apply) {
    let result;
    await eventStore.write((events) => {
      const movie = rebuildMovies(sortMovieEvents(events)).find((item) => String(item.id) === id);
      if (!movie) throw new AppError(404, 'Película no encontrada.');
      result = apply(movie);
      return buildEvent(type, result);
    });
    return result;
  }

  return {
    async getCatalog() {
      const { eventos, ...estado } = await eventStore.read();
      const events = sortMovieEvents(eventos);
      return {
        ...estado,
        peliculas: rebuildMovies(events),
        actividad: events.slice(-RECENT_EVENTS).reverse().map(summarize),
      };
    },

    async getHistory(id) {
      const { eventos } = await eventStore.read();
      const events = sortMovieEvents(eventos).filter(({ payload }) => String(payload?.id) === id);
      if (!events.length) throw new AppError(404, 'Película no encontrada.');
      return events.reverse().map(summarize);
    },

    async create(data) {
      const movie = { id: randomUUID(), ...validateMovie(data), disponible: true, prestamo: null };
      await eventStore.write(() => buildEvent('crear', movie));
      return movie;
    },

    async update(id, data) {
      const fields = validateMovie(data);
      return change('editar', id, (movie) => ({ ...movie, ...fields }));
    },

    async remove(id) {
      await change('eliminar', id, (movie) => {
        if (movie.prestamo) throw new AppError(409, 'Registra la devolución antes de eliminar la película.');
        return movie;
      });
    },

    async lend(id, data) {
      const prestamo = validateLoan(data);
      return change('prestar', id, (movie) => {
        if (!movie.disponible) throw new AppError(409, 'La película no está disponible.');
        return { ...movie, disponible: false, prestamo };
      });
    },

    async giveBack(id) {
      return change('devolver', id, (movie) => {
        if (movie.disponible) throw new AppError(409, 'La película ya está disponible.');
        return { ...movie, disponible: true, prestamo: null };
      });
    },
  };
}

module.exports = { createMovieService };
