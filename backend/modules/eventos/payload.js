// El gestor guarda el payload como texto JSON; aquí vuelve a ser un objeto.
function parsePayload(payload) {
  if (typeof payload !== 'string') return payload ?? null;
  try {
    return JSON.parse(payload);
  } catch {
    return null;
  }
}

module.exports = { parsePayload };
