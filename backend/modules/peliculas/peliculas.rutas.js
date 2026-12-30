// Traduce cada petición HTTP a una operación del servicio.
const { AppError } = require('../../common/errores');
const { readJson, sendJson } = require('../../common/json');

function createMovieRoutes(service) {
  const routes = [
    [/^\/api\/peliculas$/, {
      GET: async (request, response) => sendJson(response, 200, await service.getCatalog()),
      POST: async (request, response) => sendJson(response, 201, await service.create(await readJson(request))),
    }],
    [/^\/api\/peliculas\/([^/]+)$/, {
      PUT: async (request, response, id) => sendJson(response, 200, await service.update(id, await readJson(request))),
      DELETE: async (request, response, id) => {
        await service.remove(id);
        response.writeHead(204).end();
      },
    }],
    [/^\/api\/peliculas\/([^/]+)\/historial$/, {
      GET: async (request, response, id) => sendJson(response, 200, await service.getHistory(id)),
    }],
    [/^\/api\/peliculas\/([^/]+)\/prestamo$/, {
      POST: async (request, response, id) => sendJson(response, 200, await service.lend(id, await readJson(request))),
      DELETE: async (request, response, id) => sendJson(response, 200, await service.giveBack(id)),
    }],
  ];

  return async function handle(request, response, pathname) {
    for (const [pattern, handlers] of routes) {
      const match = pattern.exec(pathname);
      if (!match) continue;
      if (!Object.hasOwn(handlers, request.method)) throw new AppError(405, 'Método no permitido.');
      return handlers[request.method](request, response, match[1]);
    }
    throw new AppError(404, 'Ruta no encontrada.');
  };
}

module.exports = { createMovieRoutes };
