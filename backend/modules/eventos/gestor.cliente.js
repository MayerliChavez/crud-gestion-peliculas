// Único archivo que conoce la dirección y el formato HTTP del EPN Event Manager.
const { AppError } = require('../../common/errores');

const TIMEOUT_MS = 3000;

// 503: el gestor no responde y conviene reintentar. 502: respondió, pero rechazó el evento.
const unavailable = () => new AppError(503, 'EPN Event Manager no disponible');

function createEventManagerClient(baseUrl) {
  const eventsUrl = `${baseUrl.replace(/\/+$/, '')}/events`;

  async function request(options) {
    let response;
    let body;
    try {
      response = await fetch(eventsUrl, { ...options, signal: AbortSignal.timeout(TIMEOUT_MS) });
      body = await response.json();
    } catch {
      throw unavailable();
    }
    if (response.status >= 500) throw unavailable();
    if (!response.ok || body?.ok === false) {
      const detail = [body?.message ?? `HTTP ${response.status}`].flat().join(', ');
      throw new AppError(502, `EPN Event Manager rechazó el evento: ${detail}`);
    }
    return body;
  }

  return {
    async list() {
      const history = await request();
      if (!Array.isArray(history)) throw unavailable();
      return history;
    },
    register(event) {
      return request({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(event),
      });
    },
  };
}

module.exports = { createEventManagerClient };
