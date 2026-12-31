// Funciones pequeñas que usan las demás partes de la interfaz.
export const $ = (id) => document.getElementById(id);

export function element(tag, { className, text, onClick, ...attributes } = {}, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  if (onClick) node.addEventListener('click', onClick);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

export const button = (text, onClick, className = '') =>
  element('button', { type: 'button', className: `button ${className}`.trim(), text, onClick });

// Fecha local en formato AAAA-MM-DD, igual que la que guarda el servidor.
export function toDay(date = new Date()) {
  const pad = (number) => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const dayDistance = (day) => Math.round((new Date(`${day}T00:00`) - new Date(`${toDay()}T00:00`)) / 86400000);
const formatDay = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' });
const formatMoment = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export const dayText = (day) => formatDay.format(new Date(`${day}T00:00`));

export function momentText(value) {
  const time = Date.parse(value ?? '');
  return Number.isNaN(time) ? value ?? '' : formatMoment.format(time);
}

export function dueText(day) {
  const days = dayDistance(day);
  if (days === 0) return 'Vuelve hoy';
  if (days === 1) return 'Vuelve mañana';
  if (days > 1) return `Vuelve en ${days} días`;
  return days === -1 ? '1 día de atraso' : `${-days} días de atraso`;
}

export function movieState(movie) {
  if (movie.prestamo) return movie.prestamo.hasta < toDay() ? 'atrasada' : 'prestada';
  return movie.disponible ? 'disponible' : 'guardada';
}

let toastTimer;

export function showToast(message, isError = false) {
  const toast = $('toast');
  toast.textContent = message;
  toast.className = `toast show${isError ? ' error' : ''}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 4000);
}
