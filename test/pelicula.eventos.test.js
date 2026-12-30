const assert = require('node:assert/strict');
const { test } = require('node:test');
const { rebuildMovies, sortMovieEvents } = require('../backend/modules/peliculas/pelicula.eventos');

const base = { source: 'crud-maye', entity: 'pelicula' };
const rebuild = (history) => rebuildMovies(sortMovieEvents(history));

test('ordena por fecha aunque cada tabla del gestor la llame distinto', () => {
  const history = [
    { ...base, action: 'DELETE', payload: '{"id":"1"}', createdAt: '2026-11-27T10:03:00.000Z' },
    { ...base, action: 'UPDATE', payload: '{"id":"2","titulo":"Nuevo"}', timestamp: '2026-11-27T10:02:00.000Z' },
    { ...base, action: 'CREATE', payload: '{"id":"1"}', recorded_at: '2026-11-27T10:00:00.000Z' },
    { ...base, action: 'CREATE', payload: '{"id":"2","titulo":"Viejo"}', recorded_at: '2026-11-27T10:01:00.000Z' },
  ];
  assert.deepEqual(rebuild(history), [{ id: '2', titulo: 'Nuevo', prestamo: null }]);
});

test('ignora eventos de otros CRUD y payloads dañados', () => {
  const history = [
    { ...base, source: 'crud-vivero', action: 'CREATE', payload: '{"id":"1"}' },
    { ...base, action: 'CREATE', payload: '{dañado' },
    { ...base, action: 'CREATE', payload: null },
  ];
  assert.deepEqual(rebuild(history), []);
});
