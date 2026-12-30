// Une las capas y decide quién atiende cada petición.
const http = require('node:http');
const { createEventManagerClient } = require('./modules/eventos/gestor.cliente');
const { createMovieService } = require('./modules/peliculas/peliculas.servicio');
const { createMovieRoutes } = require('./modules/peliculas/peliculas.rutas');
const { serveStatic } = require('./common/estaticos');
const { sendJson } = require('./common/json');
const { AppError } = require('./common/errores');

function createApp({ eventManagerUrl }) {
  const eventManager = createEventManagerClient(eventManagerUrl);
  const movieRoutes = createMovieRoutes(createMovieService(eventManager));

  return http.createServer(async (request, response) => {
    try {
      const { pathname } = new URL(request.url, 'http://localhost');
      if (pathname === '/api' || pathname.startsWith('/api/')) {
        await movieRoutes(request, response, pathname);
      } else {
        await serveStatic(request, response, pathname);
      }
    } catch (error) {
      const expected = error instanceof AppError;
      if (!expected) console.error(error);
      sendJson(response, expected ? error.status : 500, {
        error: expected ? error.message : 'No se pudo completar la operación.',
      });
    }
  });
}

module.exports = { createApp };
