// Traduce cada petición HTTP a una operación del servicio.
const { AppError } = require('../../common/errores');
const { readJson, sendJson } = require('../../common/json');

function createMovieRoutes(service) {
  const collection = {
    GET: async (request, response) => sendJson(response, 200, await service.getCatalog()),
    POST: async (request, response) => sendJson(response, 201, await service.create(await readJson(request))),
  };
  const item = {
    PUT: async (request, response, id) => sendJson(response, 200, await service.update(id, await readJson(request))),
    DELETE: async (request, response, id) => {
      await service.remove(id);
      response.writeHead(204).end();
    },
  };

  return async function handle(request, response, pathname) {
    const match = /^\/api\/peliculas(?:\/([^/]+))?$/.exec(pathname);
    if (!match) throw new AppError(404, 'Ruta no encontrada.');

    const handlers = match[1] ? item : collection;
    if (!Object.hasOwn(handlers, request.method)) throw new AppError(405, 'Método no permitido.');
    await handlers[request.method](request, response, match[1]);
  };
}

module.exports = { createMovieRoutes };
