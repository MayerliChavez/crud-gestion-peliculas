// Reglas de una película y de su préstamo. No sabe nada de HTTP ni del Event Manager.
const { AppError } = require('../../common/errores');

const TEXT_FIELDS = {
  titulo: { label: 'El título', max: 120 },
  director: { label: 'El director', max: 120 },
  genero: { label: 'El género', max: 80 },
  idioma: { label: 'El idioma', max: 40 },
};

const NUMBER_FIELDS = {
  anio: { label: 'El año', min: 1888, max: 2031 },
  duracion: { label: 'La duración', min: 1, max: 1000 },
};

function requireObject(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new AppError(400, 'Los datos deben enviarse como un objeto.');
  }
}

function requireText(value, { label, max }) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text || text.length > max) {
    throw new AppError(400, `${label} es obligatorio y admite hasta ${max} caracteres.`);
  }
  return text;
}

// Devuelve solo los campos conocidos, ya limpios, o lanza un error 400.
function validateMovie(data) {
  requireObject(data);
  const movie = {};
  for (const [field, rule] of Object.entries(TEXT_FIELDS)) {
    movie[field] = requireText(data[field], rule);
  }
  for (const [field, { label, min, max }] of Object.entries(NUMBER_FIELDS)) {
    if (!Number.isInteger(data[field]) || data[field] < min || data[field] > max) {
      throw new AppError(400, `${label} debe ser un número entero entre ${min} y ${max}.`);
    }
    movie[field] = data[field];
  }
  return movie;
}

// Fecha local en formato AAAA-MM-DD.
function toDay(date) {
  const pad = (number) => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function isRealDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function validateLoan(data, today = toDay(new Date())) {
  requireObject(data);
  const persona = requireText(data.persona, { label: 'El nombre de la persona', max: 80 });
  if (!isRealDay(data.hasta) || data.hasta < today) {
    throw new AppError(400, 'La fecha de devolución debe ser hoy o un día posterior.');
  }
  return { persona, desde: today, hasta: data.hasta };
}

module.exports = { validateMovie, validateLoan, toDay };
