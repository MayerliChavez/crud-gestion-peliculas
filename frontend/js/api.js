// Único archivo de la interfaz que habla con el servidor.
async function request(path = '', method = 'GET', data) {
  const response = await fetch(`/api/peliculas${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: data && JSON.stringify(data),
  }).catch(() => { throw new Error('El servidor del CRUD no responde.'); });
  if (response.status === 204) return null;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || `Error HTTP ${response.status}`);
  return body;
}

export const getCatalog = () => request();
export const createMovie = (movie) => request('', 'POST', movie);
export const updateMovie = (id, movie) => request(`/${id}`, 'PUT', movie);
export const deleteMovie = (id) => request(`/${id}`, 'DELETE');
export const getHistory = (id) => request(`/${id}/historial`);
export const lendMovie = (id, loan) => request(`/${id}/prestamo`, 'POST', loan);
export const returnMovie = (id) => request(`/${id}/prestamo`, 'DELETE');
