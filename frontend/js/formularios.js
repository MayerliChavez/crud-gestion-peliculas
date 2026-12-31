// Ventanas para agregar, editar y prestar una película.
import { $, toDay } from './utiles.js';

const LOAN_DAYS = 7;

// Abre la ventana y, al enviar, la cierra solo si el servidor aceptó los datos.
function openForm(dialog, { title, submitText, values, read, onSubmit }) {
  const form = dialog.querySelector('form');
  const submit = form.querySelector('[type="submit"]');
  const error = form.querySelector('.form-error');

  form.reset();
  error.hidden = true;
  submit.textContent = submitText;
  form.querySelector('h2').textContent = title;
  for (const [name, value] of Object.entries(values)) form.elements[name].value = value;

  form.onsubmit = async (event) => {
    event.preventDefault();
    submit.disabled = true;
    try {
      await onSubmit(read(Object.fromEntries(new FormData(form))));
      dialog.close();
    } catch (problem) {
      error.textContent = problem.message;
      error.hidden = false;
    } finally {
      submit.disabled = false;
    }
  };
  dialog.showModal();
}

export function openMovieForm(movie, onSubmit) {
  const fields = ['titulo', 'director', 'genero', 'idioma', 'anio', 'duracion'];
  openForm($('movieDialog'), {
    title: movie ? 'Editar película' : 'Agregar película',
    submitText: movie ? 'Guardar cambios' : 'Agregar película',
    values: movie ? Object.fromEntries(fields.map((field) => [field, movie[field] ?? ''])) : {},
    read: (data) => ({ ...data, anio: Number(data.anio), duracion: Number(data.duracion) }),
    onSubmit,
  });
}

export function openLoanForm(movie, onSubmit) {
  const due = new Date();
  due.setDate(due.getDate() + LOAN_DAYS);
  $('loanForm').elements.hasta.min = toDay();
  openForm($('loanDialog'), {
    title: `Prestar ${movie.titulo}`,
    submitText: 'Prestar',
    values: { hasta: toDay(due) },
    read: (data) => data,
    onSubmit,
  });
}

for (const dialog of [$('movieDialog'), $('loanDialog')]) {
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
}
