const assert = require('node:assert/strict');
const { afterEach, beforeEach, test } = require('node:test');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../backend/app');
const { toDay } = require('../backend/modules/peliculas/pelicula.modelo');

const MOVIE = {
  titulo: 'Interestelar',
  director: 'Christopher Nolan',
  genero: 'Ciencia ficción',
  idioma: 'Español',
  anio: 2014,
  duracion: 169,
};
const TODAY = toDay(new Date());
const LOAN = { persona: 'Ana', hasta: TODAY };

let events; // eventos que guarda el gestor simulado
let mode; // 'ok', 'apagado', 'sin-respuesta' (guarda, pero la respuesta se pierde) o 'rechaza'
let hub;
let hubUrl;
let app;
let baseUrl;
let folder;

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}`));
  });
}

function close(server) {
  return new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  });
}

async function startApp() {
  app = createApp({ eventManagerUrl: hubUrl, temporaryFile: path.join(folder, 'data', 'temporal.json') });
  baseUrl = await listen(app);
}

function send(method, url, body) {
  return fetch(`${baseUrl}${url}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

const catalog = async () => (await send('GET', '/api/peliculas')).json();
const create = async (data = MOVIE) => (await send('POST', '/api/peliculas', data)).json();

beforeEach(async () => {
  events = [];
  mode = 'ok';
  folder = fs.mkdtempSync(path.join(os.tmpdir(), 'cinelibro-'));

  // Igual que el gestor real: guarda el payload como texto y responde { ok: true }.
  hub = http.createServer((request, response) => {
    let rawBody = '';
    request.setEncoding('utf8');
    request.on('data', (chunk) => { rawBody += chunk; });
    request.on('end', () => {
      if (mode === 'apagado') return request.socket.destroy();
      const answer = (status, data) => {
        response.writeHead(status, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify(data));
      };
      if (request.method === 'GET') return answer(200, events);
      if (mode === 'rechaza') return answer(400, { message: ['payload no puede superar 10 KB'] });
      const event = JSON.parse(rawBody);
      events.push({ ...event, payload: JSON.stringify(event.payload), recorded_at: new Date().toISOString() });
      if (mode === 'sin-respuesta') return request.socket.destroy();
      return answer(201, { ok: true });
    });
  });
  hubUrl = await listen(hub);
  await startApp();
});

afterEach(async () => {
  await close(app);
  await close(hub);
  fs.rmSync(folder, { recursive: true });
});

test('sirve la interfaz y sus estilos claros', async () => {
  const page = await fetch(baseUrl);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /CineLibro/);

  const styles = await fetch(`${baseUrl}/css/estilos.css`);
  assert.equal(styles.status, 200);
  assert.match(await styles.text(), /color-scheme:\s*light/);
});

test('no entrega archivos que están fuera de frontend/', async () => {
  for (const url of ['/backend/server.js', '/package.json', '/..%2fbackend%2fserver.js', '/..%2f..%2fetc%2fpasswd', '/%']) {
    assert.equal((await fetch(`${baseUrl}${url}`)).status, 404, url);
  }
});

test('crea, lista, edita y elimina una película', async () => {
  const movie = await create();
  assert.deepEqual(movie, { id: movie.id, ...MOVIE, disponible: true, prestamo: null });
  assert.deepEqual((await catalog()).peliculas, [movie]);

  const updated = await send('PUT', `/api/peliculas/${movie.id}`, { ...MOVIE, titulo: 'Interstellar' });
  assert.equal(updated.status, 200);
  assert.deepEqual((await catalog()).peliculas, [{ ...movie, titulo: 'Interstellar' }]);

  assert.equal((await send('DELETE', `/api/peliculas/${movie.id}`)).status, 204);
  const final = await catalog();
  assert.deepEqual(final.peliculas, []);
  assert.deepEqual(final.actividad.map((item) => item.accion), ['DELETE', 'UPDATE', 'CREATE']);
});

test('presta y recibe una película', async () => {
  const { id } = await create();
  const prestamo = { persona: 'Ana', desde: TODAY, hasta: TODAY };

  assert.equal((await send('POST', `/api/peliculas/${id}/prestamo`, LOAN)).status, 200);
  const [lent] = (await catalog()).peliculas;
  assert.deepEqual([lent.disponible, lent.prestamo], [false, prestamo]);
  assert.deepEqual([events[1].action, events[1].title], ['UPDATE', 'Película prestada']);

  assert.equal((await send('POST', `/api/peliculas/${id}/prestamo`, LOAN)).status, 409);
  assert.equal((await send('DELETE', `/api/peliculas/${id}`)).status, 409);

  await send('PUT', `/api/peliculas/${id}`, { ...MOVIE, anio: 2015 });
  assert.deepEqual((await catalog()).peliculas[0].prestamo, prestamo, 'editar conserva el préstamo');

  assert.equal((await send('DELETE', `/api/peliculas/${id}/prestamo`)).status, 200);
  assert.equal((await send('DELETE', `/api/peliculas/${id}/prestamo`)).status, 409);
  assert.equal((await catalog()).peliculas[0].prestamo, null);

  const history = await (await send('GET', `/api/peliculas/${id}/historial`)).json();
  assert.deepEqual(history.map((item) => item.titulo), [
    'Película devuelta', 'Película actualizada', 'Película prestada', 'Película creada',
  ]);
});

test('rechaza datos inválidos sin registrar el evento', async () => {
  for (const body of [{ ...MOVIE, titulo: '  ' }, { ...MOVIE, anio: 1500 }, { ...MOVIE, duracion: '169' }, null]) {
    assert.equal((await send('POST', '/api/peliculas', body)).status, 400);
  }
  const { id } = await create();
  for (const body of [{ ...LOAN, persona: '' }, { ...LOAN, hasta: '2020-01-01' }, { ...LOAN, hasta: '2999-02-31' }]) {
    assert.equal((await send('POST', `/api/peliculas/${id}/prestamo`, body)).status, 400);
  }
  assert.equal(events.length, 1);
});

test('responde 404 si la película o la ruta no existen', async () => {
  assert.equal((await send('PUT', '/api/peliculas/nada', MOVIE)).status, 404);
  assert.equal((await send('DELETE', '/api/peliculas/nada')).status, 404);
  assert.equal((await send('GET', '/api/peliculas/nada/historial')).status, 404);
  assert.equal((await send('POST', '/api/events', { source: 'otro' })).status, 404);
  assert.equal(events.length, 0);
});

test('con el gestor apagado sigue funcionando y luego envía los cambios en orden', async () => {
  const first = await create();
  mode = 'apagado';
  const second = await create({ ...MOVIE, titulo: 'Coco' });
  await send('POST', `/api/peliculas/${first.id}/prestamo`, LOAN);

  await close(app);
  await startApp(); // los pendientes sobreviven a un reinicio del CRUD

  const offline = await catalog();
  assert.deepEqual([offline.conectado, offline.pendientes, offline.peliculas.length], [false, 2, 2]);
  assert.equal(offline.peliculas[0].prestamo.persona, 'Ana');
  assert.equal(events.length, 1);

  mode = 'ok';
  const online = await catalog();
  assert.deepEqual([online.conectado, online.pendientes], [true, 0]);
  assert.deepEqual(online.peliculas, offline.peliculas);
  assert.deepEqual(events.map((event) => event.title), ['Película creada', 'Película creada', 'Película prestada']);
  assert.equal(JSON.parse(events[1].payload).id, second.id);
});

test('no duplica un evento si solo se perdió la respuesta del gestor', async () => {
  mode = 'sin-respuesta';
  await create();
  assert.equal(events.length, 1);
  mode = 'ok';
  const result = await catalog();
  assert.deepEqual([result.pendientes, result.peliculas.length, events.length], [0, 1, 1]);
});

test('avisa si el gestor rechaza el evento y no guarda el cambio', async () => {
  mode = 'rechaza';
  assert.equal((await send('POST', '/api/peliculas', MOVIE)).status, 502);
  const result = await catalog();
  assert.deepEqual([result.peliculas.length, result.pendientes, result.rechazados], [0, 0, 0]);
});

test('lo que diga el gestor reemplaza a la copia temporal', async () => {
  await create();
  events = [];
  assert.deepEqual((await catalog()).peliculas, []);
});

test('si la copia temporal está dañada, empieza de nuevo con los datos del gestor', async () => {
  await create();
  await close(app);
  fs.writeFileSync(path.join(folder, 'data', 'temporal.json'), '{dañado');
  await startApp();
  assert.equal((await catalog()).peliculas.length, 1);
});
