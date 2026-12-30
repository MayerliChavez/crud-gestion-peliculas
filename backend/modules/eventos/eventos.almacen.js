// El gestor es el dueño de los datos. Este almacén guarda una copia de su historial
// y una cola de cambios pendientes, para seguir trabajando cuando está apagado.
const { randomUUID } = require('node:crypto');
const { AppError } = require('../../common/errores');
const { parsePayload } = require('./payload');

const isUnavailable = (error) => error.status === 503;

function createEventStore({ client, copy, isOwn }) {
  const state = copy.load();
  let connected = false;
  let queue = Promise.resolve();

  // Atiende las operaciones de una en una para que no se pisen.
  function oneAtATime(task) {
    const result = queue.then(task);
    queue = result.catch(() => {});
    return result;
  }

  async function sendPending() {
    // Un envío pudo llegar al gestor aunque su respuesta se perdiera: no lo repite.
    const received = new Set(state.eventos.map((event) => parsePayload(event.payload)?.eventoId));

    while (state.pendientes.length > 0) {
      const { recorded_at, ...event } = state.pendientes[0];
      if (!received.has(event.payload.eventoId)) {
        try {
          await client.register(event);
          state.eventos.push({ ...event, recorded_at: new Date().toISOString() });
        } catch (error) {
          if (isUnavailable(error)) throw error;
          console.error(error.message);
          state.rechazados.push({ ...event, motivo: error.message });
        }
      }
      state.pendientes.shift();
      copy.save(state);
    }
  }

  async function whenAvailable(task) {
    try {
      await task();
      connected = true;
    } catch (error) {
      if (!isUnavailable(error)) throw error;
      connected = false;
    }
    copy.save(state);
  }

  const synchronize = () => whenAvailable(async () => {
    state.eventos = (await client.list()).filter(isOwn);
    await sendPending();
  });

  const snapshot = () => ({
    conectado: connected,
    pendientes: state.pendientes.length,
    rechazados: state.rechazados.length,
    eventos: [...state.eventos, ...state.pendientes.map((event) => ({ ...event, pendiente: true }))],
  });

  return {
    read: () => oneAtATime(async () => {
      await synchronize();
      return snapshot();
    }),

    // createEvent recibe los eventos actuales, comprueba el cambio y devuelve el evento nuevo.
    write: (createEvent) => oneAtATime(async () => {
      await synchronize();
      const event = createEvent(snapshot().eventos);
      const eventoId = randomUUID();
      state.pendientes.push({
        ...event,
        payload: { ...event.payload, eventoId },
        recorded_at: new Date().toISOString(),
      });
      copy.save(state);

      if (connected) await whenAvailable(sendPending);
      const rejected = state.rechazados.findIndex((item) => item.payload.eventoId === eventoId);
      if (rejected !== -1) {
        // Quien hizo el cambio recibe el error ahora; no hace falta guardarlo.
        const [{ motivo }] = state.rechazados.splice(rejected, 1);
        copy.save(state);
        throw new AppError(502, motivo);
      }
    }),
  };
}

module.exports = { createEventStore };
