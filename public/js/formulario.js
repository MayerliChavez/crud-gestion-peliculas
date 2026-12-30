// Ventana para crear o editar una película.
import { $ } from './vista.js';

const form = $('movieForm');
const saveButton = $('saveMovie');
const saveLabel = (editing) => (editing ? 'Guardar cambios' : 'Guardar');

export function openForm(movie = null) {
  form.reset();
  $('formTitle').textContent = movie ? 'Editar película' : 'Nueva película';
  saveButton.textContent = saveLabel(movie);
  if (movie) {
    for (const field of ['titulo', 'director', 'genero', 'idioma', 'anio', 'duracion']) {
      form.elements[field].value = movie[field] ?? '';
    }
    form.elements.disponible.value = String(movie.disponible);
  }
  $('dialog').hidden = false;
  form.elements.titulo.focus();
}

export function closeForm() {
  $('dialog').hidden = true;
}

export function readForm() {
  const data = Object.fromEntries(new FormData(form));
  return {
    ...data,
    anio: Number(data.anio),
    duracion: Number(data.duracion),
    disponible: data.disponible === 'true',
  };
}

export function setSaving(saving, editing) {
  saveButton.disabled = saving;
  saveButton.textContent = saving ? 'Enviando…' : saveLabel(editing);
}
