// Reglas de una película. No sabe nada de HTTP ni del Event Manager.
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

// Devuelve solo los campos conocidos, ya limpios, o lanza un error 400.
function validateMovie(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new AppError(400, 'Envía los datos de una película.');
  }
  const movie = {};

  for (const [field, { label, max }] of Object.entries(TEXT_FIELDS)) {
    const value = typeof data[field] === 'string' ? data[field].trim() : '';
    if (!value || value.length > max) {
      throw new AppError(400, `${label} es obligatorio y admite hasta ${max} caracteres.`);
    }
    movie[field] = value;
  }
  for (const [field, { label, min, max }] of Object.entries(NUMBER_FIELDS)) {
    if (!Number.isInteger(data[field]) || data[field] < min || data[field] > max) {
      throw new AppError(400, `${label} debe ser un número entero entre ${min} y ${max}.`);
    }
    movie[field] = data[field];
  }
  if (typeof data.disponible !== 'boolean') {
    throw new AppError(400, 'Indica si la película está disponible.');
  }
  movie.disponible = data.disponible;
  return movie;
}

module.exports = { validateMovie };
