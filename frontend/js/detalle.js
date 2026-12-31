// Ventana con la ficha de una película y su historial de eventos.
import { $, button, dayText, dueText, element, movieState } from './utiles.js';
import { loanButton, stateTag, timelineItem } from './catalogo.js';
import { cover } from './portadas.js';

const dialog = $('detailDialog');

const row = (label, value) => [element('dt', { text: label }), element('dd', { text: value })];

function loanRows(movie) {
  if (!movie.prestamo) return [];
  const { persona, desde, hasta } = movie.prestamo;
  return [
    ...row('La tiene', persona),
    ...row('Desde', dayText(desde)),
    ...row('Hasta', `${dayText(hasta)} (${dueText(hasta).toLowerCase()})`),
  ];
}

export function openDetail(movie, loadHistory, actions) {
  const history = element('ol', { className: 'timeline' }, element('li', { className: 'muted', text: 'Cargando historial…' }));
  const closeThen = (action) => (item) => { dialog.close(); action(item); };

  dialog.replaceChildren(
    cover(movie, element('p', { className: 'cover-title', 'aria-hidden': 'true', text: movie.titulo })),
    element('div', { className: 'detail-info' },
      element('h2', { id: 'detailTitle', text: movie.titulo }),
      element('p', {}, stateTag(movie)),
      element('dl', {},
        ...row('Director', movie.director),
        ...row('Género', movie.genero),
        ...row('Idioma', movie.idioma || 'No especificado'),
        ...row('Año', movie.anio),
        ...row('Duración', `${movie.duracion} min`),
        ...loanRows(movie)),
      element('div', { className: 'detail-actions' },
        loanButton(movie, { lend: closeThen(actions.lend), giveBack: closeThen(actions.giveBack) }),
        button('Editar', () => closeThen(actions.edit)(movie)),
        movie.prestamo ? '' : button('Eliminar', () => closeThen(actions.remove)(movie), 'danger')),
      element('h3', { text: 'Historial' }),
      history),
    button('Cerrar', () => dialog.close(), 'detail-close'),
  );
  dialog.dataset.state = movieState(movie);
  dialog.showModal();

  loadHistory(movie.id).then(
    (events) => history.replaceChildren(...events.map(timelineItem)),
    (error) => history.replaceChildren(element('li', { className: 'muted', text: error.message })),
  );
}
