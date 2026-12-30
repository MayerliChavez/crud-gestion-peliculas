const assert = require('node:assert/strict');
const { after, before, beforeEach, test } = require('node:test');
const http = require('node:http');
const { createApp } = require('../backend/app');

const MOVIE = {
  titulo: 'Interestelar',
  director: 'Christopher Nolan',
  genero: 'Ciencia ficción',
  idioma: 'Español',
  anio: 2014,
  duracion: 169,
  disponible: true,
};

let hub;
let app;
let baseUrl;
let events; // eventos que guarda el gestor simulado

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });
}

function close(server) {
  return new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
}

function send(method, path, body) {
  return fetch(`${baseUrl}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

const catalog = async () => (await send('GET', '/api/peliculas')).json();

before(async () => {
  // Igual que el gestor real: guarda el payload como texto y responde { ok: true }.
  hub = http.createServer((request, response) => {
    let rawBody = '';
    request.setEncoding('utf8');
    request.on('data', (chunk) => { rawBody += chunk; });
    request.on('end', () => {
      if (request.method === 'POST') {
        const event = JSON.parse(rawBody);
        events.push({
          ...event,
          payload: JSON.stringify(event.payload),
          recorded_at: new Date(events.length * 1000).toISOString(),
        });
      }
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify(request.method === 'GET' ? events : { ok: true }));
    });
  });

  app = createApp({ eventManagerUrl: `http://127.0.0.1:${await listen(hub)}` });
  baseUrl = `http://127.0.0.1:${await listen(app)}`;
});

beforeEach(() => { events = []; });

after(async () => {
  await close(app);
  await close(hub);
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
  for (const path of ['/backend/server.js', '/package.json', '/..%2fbackend%2fserver.js', '/..%2f..%2fetc%2fpasswd', '/%']) {
    assert.equal((await fetch(`${baseUrl}${path}`)).status, 404, path);
  }
});

test('crea, lista, edita y elimina una película', async () => {
  const created = await send('POST', '/api/peliculas', MOVIE);
  assert.equal(created.status, 201);
  const movie = await created.json();
  assert.deepEqual(movie, { id: movie.id, ...MOVIE });
  assert.deepEqual((await catalog()).peliculas, [movie]);

  const updated = await send('PUT', `/api/peliculas/${movie.id}`, { ...MOVIE, disponible: false });
  assert.equal(updated.status, 200);
  assert.deepEqual((await catalog()).peliculas, [{ ...movie, disponible: false }]);

  assert.equal((await send('DELETE', `/api/peliculas/${movie.id}`)).status, 204);
  const final = await catalog();
  assert.deepEqual(final.peliculas, []);
  assert.equal(final.totalEventos, 3);
  assert.deepEqual(final.actividad.map((item) => item.accion), ['DELETE', 'UPDATE', 'CREATE']);
});

test('envía al gestor el mismo formato de evento de siempre', async () => {
  const movie = await (await send('POST', '/api/peliculas', MOVIE)).json();
  const { recorded_at, payload, ...event } = events[0];
  assert.deepEqual(event, {
    source: 'crud-maye',
    entity: 'pelicula',
    action: 'CREATE',
    title: 'Película creada',
    description: 'Se registró una nueva película',
  });
  assert.deepEqual(JSON.parse(payload), movie);
});

test('rechaza datos inválidos sin registrar el evento', async () => {
  const invalid = [{ ...MOVIE, titulo: '  ' }, { ...MOVIE, anio: 1500 }, { ...MOVIE, duracion: '169' }, null];
  for (const body of invalid) assert.equal((await send('POST', '/api/peliculas', body)).status, 400);
  assert.equal(events.length, 0);
});

test('responde 404 al editar o eliminar una película que no existe', async () => {
  assert.equal((await send('PUT', '/api/peliculas/nada', MOVIE)).status, 404);
  assert.equal((await send('DELETE', '/api/peliculas/nada')).status, 404);
  assert.equal(events.length, 0);
});

test('ya no permite enviar eventos directos desde el navegador', async () => {
  assert.equal((await send('POST', '/api/events', { source: 'otro' })).status, 404);
  assert.equal(events.length, 0);
});

test('responde 502 si el gestor está apagado', async () => {
  const offline = createApp({ eventManagerUrl: 'http://127.0.0.1:1' });
  const port = await listen(offline);
  const response = await fetch(`http://127.0.0.1:${port}/api/peliculas`);
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { error: 'EPN Event Manager no disponible' });
  await close(offline);
});
