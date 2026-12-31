// Portadas ilustradas: cada género tiene su propia escena y sus colores.
import { element } from './utiles.js';

// Las palabras se comparan sin tildes y en minúsculas.
const SCENES = [
  {
    name: 'espacio', words: ['ciencia', 'espac', 'futur'],
    art: `<g fill="#fff"><circle cx="24" cy="120" r="2"/><circle cx="60" cy="98" r="1.5"/><circle cx="172" cy="96" r="2.5"/><circle cx="184" cy="150" r="1.5"/><circle cx="16" cy="186" r="2.5"/><circle cx="150" cy="228" r="2"/></g>
      <circle cx="112" cy="172" r="50" fill="#ff7a59"/><path d="M66 152q46 18 92 0M62 174q50 20 100 0M70 198q42 14 84 0" stroke="#d94f43" stroke-width="7" fill="none"/>
      <ellipse cx="112" cy="174" rx="88" ry="17" fill="none" stroke="#ffd34e" stroke-width="7" transform="rotate(-16 112 174)"/><path d="M67 153a50 50 0 0 1 95 14l-96 24a50 50 0 0 1 1-38" fill="#ff7a59"/>
      <circle cx="40" cy="222" r="11" fill="#7de0e6"/>`,
  },
  {
    name: 'animacion', words: ['anima', 'infantil', 'familia'],
    art: `<path d="M62 160L98 250M112 138L100 250M156 168L102 250" stroke="#22304f" stroke-width="2" fill="none"/>
      <ellipse cx="60" cy="136" rx="25" ry="31" fill="#ff5d5d"/><ellipse cx="112" cy="116" rx="27" ry="33" fill="#ffd83d"/><ellipse cx="158" cy="144" rx="24" ry="30" fill="#8b5cf6"/>
      <g fill="#fff" opacity=".55"><ellipse cx="51" cy="124" rx="6" ry="10"/><ellipse cx="102" cy="103" rx="6" ry="10"/><ellipse cx="149" cy="132" rx="6" ry="10"/></g>
      <path d="M0 226q26-26 52 0q26-26 52 0q26-26 52 0q26-26 52 0v30H0z" fill="#fff"/>`,
  },
  {
    name: 'fantasia', words: ['fantas', 'magia'],
    art: `<circle cx="146" cy="128" r="34" fill="#ffe28a"/><circle cx="160" cy="118" r="30" fill="#6b2fa0"/>
      <path d="M0 250v-34l40-20 40 14 50-22 70 26v36z" fill="#4a1c78"/>
      <path d="M44 250v-86h22v20h18v-46h24v46h18v-20h22v86z" fill="#241040"/><path d="M38 166l17-34 17 34zM78 140l18-42 18 42zM120 166l17-34 17 34z" fill="#ff5fa2"/>
      <path d="M86 250v-24a10 10 0 0 1 20 0v24z" fill="#ffe28a"/><path d="M52 188h6v12h-6zM134 188h6v12h-6zM93 160h6v14h-6z" fill="#ffe28a"/>`,
  },
  {
    name: 'suspenso', words: ['suspens', 'thriller', 'misterio', 'crimen', 'polic', 'negro'],
    art: `<path d="M100 96L10 250h180z" fill="#ffe45c"/><path d="M86 96h28l-6-16H92z" fill="#121826"/>
      <path d="M78 250c0-34 8-46 14-50-10-4-12-18-8-28h-12c0-6 12-8 14-10 0-12 4-18 14-18s14 6 14 18c2 2 14 4 14 10h-12c4 10 2 24-8 28 6 4 14 16 14 50z" fill="#121826"/>`,
  },
  {
    name: 'terror', words: ['terror', 'horror', 'miedo'],
    art: `<circle cx="100" cy="150" r="56" fill="#e8432e"/><path d="M0 250v-22h200v22z" fill="#0d0a14"/>
      <path d="M56 250v-70l22-18v-34l20-24 20 24v26l28 24v72z" fill="#0d0a14"/><path d="M90 136h16v18H90zM70 194h14v18H70zM116 194h14v18h-14zM92 226h16v24H92z" fill="#ffc933"/>
      <path d="M22 122q8-10 14 0 6-10 14 0-8-2-14 8-6-10-14-8zM152 108q7-9 12 0 5-9 12 0-7-2-12 7-5-9-12-7z" fill="#0d0a14"/>`,
  },
  {
    name: 'comedia', words: ['comedia', 'humor'],
    art: `<circle cx="100" cy="178" r="60" fill="#ff5a36"/><path d="M62 180h76a38 38 0 0 1-76 0z" fill="#3a0d18"/><path d="M78 207a32 32 0 0 1 44 0 38 38 0 0 1-44 0z" fill="#ff9db0"/><path d="M66 180h68v9H66z" fill="#fff"/>
      <path d="M68 164q10-18 20 0M112 164q10-18 20 0" stroke="#3a0d18" stroke-width="6" stroke-linecap="round" fill="none"/>`,
  },
  {
    name: 'romance', words: ['roman', 'amor'],
    art: `<path d="M100 238C40 196 34 164 42 146c10-24 44-24 58 4 14-28 48-28 58-4 8 18 2 50-58 92z" fill="#e3174f"/><path d="M58 158c2-12 12-18 22-16" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none"/>
      <path d="M168 122c-14-10-15-17-13-21 2-6 10-6 13 1 3-7 11-7 13-1 2 4 1 11-13 21z" fill="#fff"/><path d="M26 226c-12-8-13-14-11-18 2-5 8-5 11 1 3-6 9-6 11-1 2 4 1 10-11 18z" fill="#fff"/>`,
  },
  {
    name: 'accion', words: ['accion', 'belic', 'guerra', 'super'],
    art: `<path d="M100 88l14 40 36-24-10 42 46-4-34 30 36 26-46 2 12 42-38-22-16 38-16-38-38 22 12-42-46-2 36-26-34-30 46 4-10-42 36 24z" fill="#ffd21f"/>
      <path d="M100 124l8 26 22-14-6 26 26 0-20 16 22 16-28 0 6 24-22-14-8 22-8-22-22 14 6-24-28 0 22-16-20-16 26 0-6-26 22 14z" fill="#fff"/>`,
  },
  {
    name: 'aventura', words: ['aventur', 'western', 'viaje'],
    art: `<circle cx="140" cy="126" r="28" fill="#ff6b3d"/><path d="M0 250v-50l54-74 44 58 30-34 72 74v26z" fill="#0f6b62"/><path d="M54 126l20 27-12 8-9-9-9 10-10-9zM128 150l16 17-9 6-8-7-10 5-4-4z" fill="#fff"/>
      <path d="M0 250v-22q50-24 100-4t100-6v32z" fill="#073f3b"/><path d="M20 240q30-18 60-4t50 2" stroke="#ffd34e" stroke-width="4" stroke-dasharray="8 7" fill="none"/>`,
  },
  {
    name: 'drama', words: ['drama', 'histor', 'biogr'],
    art: `<path d="M34 120q38 14 76-6 6 70-32 86-40-8-44-80z" fill="#fff"/><path d="M50 146q8-8 16-1M80 142q8-9 16-3" stroke="#0d3b66" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M58 164q18 14 34-4 0 20-15 22-15 0-19-18z" fill="#0d3b66"/>
      <path d="M92 156q38 16 76-4 4 70-34 84-40-10-42-80z" fill="#ffc933"/><path d="M107 184q8-7 16-1M136 180q8-8 16-2" stroke="#0d3b66" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M116 214q14-16 30-4" stroke="#0d3b66" stroke-width="6" stroke-linecap="round" fill="none"/>`,
  },
  {
    name: 'musical', words: ['music', 'concierto', 'baile'],
    art: `<circle cx="100" cy="186" r="62" fill="#1c1030"/><g fill="none" stroke="#4b3470" stroke-width="2"><circle cx="100" cy="186" r="52"/><circle cx="100" cy="186" r="43"/><circle cx="100" cy="186" r="34"/></g><circle cx="100" cy="186" r="22" fill="#ffd34e"/><circle cx="100" cy="186" r="4" fill="#1c1030"/>
      <path d="M150 154V98l34-8v52" stroke="#fff" stroke-width="6" fill="none"/><ellipse cx="142" cy="156" rx="11" ry="8" fill="#fff"/><ellipse cx="176" cy="144" rx="11" ry="8" fill="#fff"/>`,
  },
];

const DEFAULT_SCENE = {
  name: 'cine',
  art: `<circle cx="100" cy="176" r="60" fill="#fff"/><g fill="#1f7a8c"><circle cx="100" cy="142" r="15"/><circle cx="132" cy="166" r="15"/><circle cx="120" cy="204" r="15"/><circle cx="80" cy="204" r="15"/><circle cx="68" cy="166" r="15"/><circle cx="100" cy="177" r="6"/></g>
    <path d="M100 236h100v14H92z" fill="#2a1038"/><path d="M112 240h7v6h-7zM130 240h7v6h-7zM148 240h7v6h-7zM166 240h7v6h-7zM184 240h7v6h-7z" fill="#fff"/>`,
};

const clean = (text) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

function findScene(genre) {
  const text = clean(genre);
  return SCENES.find(({ words }) => words.some((word) => text.includes(word))) ?? DEFAULT_SCENE;
}

function titleSize({ length }) {
  if (length <= 9) return 'short';
  if (length <= 14) return 'normal';
  return length <= 26 ? 'medium' : 'long';
}

// title es el nodo que lleva el nombre: un botón en la lista y un texto en la ficha.
export function cover(movie, title) {
  const scene = findScene(movie.genero);
  const art = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  art.setAttribute('viewBox', '0 0 200 250');
  art.setAttribute('aria-hidden', 'true');
  art.innerHTML = scene.art; // Dibujos fijos de este archivo, nunca datos del usuario.

  return element('div', { className: `cover ${scene.name} ${titleSize(movie.titulo)}` },
    art,
    element('p', { className: 'cover-meta' },
      element('span', { text: movie.genero }), element('span', { text: movie.anio })),
    title);
}
