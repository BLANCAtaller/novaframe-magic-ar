/**
 * Interfaz de Villa Pug en DOM puro: HUD, historia, regalos y pantallas.
 *
 * Es la misma para la página de Next.js y para el artifact de claude.ai, así
 * que solo hay un lugar donde se cambia. `montarVillaPug(contenedor)` crea
 * todo dentro del contenedor y devuelve una función para desmontarlo.
 */

import { crearCine } from './cine.js';
import { dibujarMapaPueblo, LADO_PISO } from './pueblo-natura.js';
import { crearJuego } from './motor.js';
import { CSS } from './estilo.js';
import { CSS_FUENTES } from './fuentes.js';
import { AYUDANTES, CARTAS, VIDEO_ID, MUNDOS, DIFICULTADES, CLAVES_DIFICULTAD, HABLANTES, RAMAS, HABILIDADES, puedeAprender } from './datos.js';
import { PISTAS } from './guion.js';


/** Caritas para el HUD y los paneles. */
const CARAS = {
  matias: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#f6d9a8"/><ellipse cx="30" cy="36" rx="22" ry="20" fill="#e0b077"/>
    <ellipse cx="12" cy="24" rx="7" ry="9" fill="#2f2622" transform="rotate(-30 12 24)"/><ellipse cx="48" cy="24" rx="7" ry="9" fill="#2f2622" transform="rotate(30 48 24)"/>
    <path d="M10 22 Q30 2 50 22 Z" fill="#c69a62"/><path d="M14 20 Q30 14 46 20" stroke="#7c5530" stroke-width="3" fill="none"/>
    <circle cx="22" cy="32" r="5.5" fill="#fff"/><circle cx="38" cy="32" r="5.5" fill="#fff"/><circle cx="23" cy="33" r="3.4" fill="#1a1210"/><circle cx="39" cy="33" r="3.4" fill="#1a1210"/>
    <ellipse cx="30" cy="44" rx="10" ry="7" fill="#2f2622"/><ellipse cx="30" cy="40" rx="4" ry="2.6" fill="#0e0909"/></svg>`,
  gio: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#ffe0bd"/><path d="M10 26 L14 6 L26 18 Z" fill="#f29a4a"/><path d="M50 26 L46 6 L34 18 Z" fill="#f29a4a"/>
    <ellipse cx="30" cy="36" rx="21" ry="18" fill="#f29a4a"/><path d="M30 18 v8 M23 19 l2 6 M37 19 l-2 6" stroke="#c0621f" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="30" cy="44" rx="9" ry="6" fill="#fff3e2"/><ellipse cx="22" cy="34" rx="4.6" ry="5.2" fill="#7bd65b"/><ellipse cx="38" cy="34" rx="4.6" ry="5.2" fill="#7bd65b"/>
    <ellipse cx="22" cy="34" rx="1.4" ry="4" fill="#120c10"/><ellipse cx="38" cy="34" rx="1.4" ry="4" fill="#120c10"/><path d="M28 41 h4 l-2 2 z" fill="#ff9db4"/>
    <path d="M10 52 Q30 60 50 52 L50 60 L10 60 Z" fill="#33c0b0"/></svg>`,
  abuelita: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#ffe3ec"/><ellipse cx="30" cy="12" rx="9" ry="7" fill="#e9e2d8"/><ellipse cx="30" cy="34" rx="22" ry="20" fill="#d9c3a0"/>
    <ellipse cx="12" cy="24" rx="7" ry="9" fill="#5a4a44" transform="rotate(-30 12 24)"/><ellipse cx="48" cy="24" rx="7" ry="9" fill="#5a4a44" transform="rotate(30 48 24)"/>
    <circle cx="22" cy="31" r="6.5" fill="#e9f6ff" stroke="#c9a14a" stroke-width="2"/><circle cx="38" cy="31" r="6.5" fill="#e9f6ff" stroke="#c9a14a" stroke-width="2"/>
    <circle cx="22" cy="32" r="2.6" fill="#1a1210"/><circle cx="38" cy="32" r="2.6" fill="#1a1210"/><ellipse cx="30" cy="43" rx="9" ry="6" fill="#5a4a44"/>
    <path d="M6 60 Q30 44 54 60 Z" fill="#d4587f"/></svg>`,
  maya: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#fff3c4"/><ellipse cx="30" cy="34" rx="22" ry="20" fill="#e9b877"/>
    <ellipse cx="12" cy="26" rx="7" ry="9" fill="#6b4a34" transform="rotate(-30 12 26)"/><ellipse cx="48" cy="26" rx="7" ry="9" fill="#6b4a34" transform="rotate(30 48 26)"/>
    <circle cx="22" cy="32" r="6" fill="#fff"/><circle cx="38" cy="32" r="6" fill="#fff"/><circle cx="23" cy="33" r="4" fill="#1a1210"/><circle cx="39" cy="33" r="4" fill="#1a1210"/>
    <ellipse cx="30" cy="43" rx="9" ry="6" fill="#6b4a34"/><path d="M38 12 l-7 -5 v10 z M38 12 l7 -5 v10 z" fill="#ffd35c"/></svg>`,
  chopper: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#ffe2dc"/><ellipse cx="30" cy="34" rx="22" ry="20" fill="#e3b47c"/>
    <ellipse cx="12" cy="26" rx="7" ry="9" fill="#2f2622" transform="rotate(-30 12 26)"/><ellipse cx="48" cy="26" rx="7" ry="9" fill="#2f2622" transform="rotate(30 48 26)"/>
    <circle cx="22" cy="32" r="6" fill="#fff"/><circle cx="38" cy="32" r="6" fill="#fff"/><circle cx="23" cy="33" r="4" fill="#1a1210"/><circle cx="39" cy="33" r="4" fill="#1a1210"/>
    <ellipse cx="30" cy="43" rx="9" ry="6" fill="#2f2622"/><path d="M14 54 L30 60 L46 54 L30 50 Z" fill="#e04b3c"/></svg>`,
  topper: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#dcefff"/><ellipse cx="30" cy="34" rx="22" ry="20" fill="#d9a873"/>
    <ellipse cx="12" cy="26" rx="7" ry="9" fill="#2f2622" transform="rotate(-30 12 26)"/><ellipse cx="48" cy="26" rx="7" ry="9" fill="#2f2622" transform="rotate(30 48 26)"/>
    <circle cx="22" cy="32" r="6" fill="#fff"/><circle cx="38" cy="32" r="6" fill="#fff"/><circle cx="23" cy="33" r="4" fill="#1a1210"/><circle cx="39" cy="33" r="4" fill="#1a1210"/>
    <ellipse cx="30" cy="43" rx="9" ry="6" fill="#2f2622"/><path d="M14 54 L30 60 L46 54 L30 50 Z" fill="#3aa0e0"/></svg>`,
  darwin: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#fff6e6"/><ellipse cx="30" cy="34" rx="22" ry="20" fill="#dcae76"/>
    <ellipse cx="12" cy="26" rx="7" ry="9" fill="#2f2622" transform="rotate(-30 12 26)"/><ellipse cx="48" cy="26" rx="7" ry="9" fill="#2f2622" transform="rotate(30 48 26)"/>
    <circle cx="22" cy="32" r="6" fill="#fff"/><circle cx="38" cy="32" r="6" fill="#fff"/><circle cx="23" cy="33" r="4" fill="#1a1210"/><circle cx="39" cy="33" r="4" fill="#1a1210"/>
    <ellipse cx="30" cy="43" rx="9" ry="6" fill="#2f2622"/><path d="M16 16 Q12 2 24 4 Q30 -2 36 4 Q48 2 44 16 Z" fill="#fbf7ef" stroke="#d8d0c0"/><rect x="16" y="14" width="28" height="5" fill="#ece4d4"/></svg>`,
  chuy: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#e8eefc"/><ellipse cx="30" cy="34" rx="22" ry="20" fill="#d8a96f"/>
    <ellipse cx="12" cy="26" rx="7" ry="9" fill="#2f2622" transform="rotate(-30 12 26)"/><ellipse cx="48" cy="26" rx="7" ry="9" fill="#2f2622" transform="rotate(30 48 26)"/>
    <circle cx="22" cy="32" r="6" fill="#fff"/><circle cx="38" cy="32" r="6" fill="#fff"/><circle cx="23" cy="33" r="4" fill="#1a1210"/><circle cx="39" cy="33" r="4" fill="#1a1210"/>
    <ellipse cx="30" cy="43" rx="9" ry="6" fill="#2f2622"/><path d="M10 20 Q30 0 50 20 Z" fill="#f2c230"/><rect x="8" y="18" width="44" height="4" rx="2" fill="#d9a51c"/><circle cx="30" cy="11" r="3.5" fill="#fff6b0"/></svg>`,
  jesus: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#dff3ee"/><ellipse cx="30" cy="36" rx="19" ry="17" fill="#7a5536"/>
    <circle cx="15" cy="24" r="5" fill="#7a5536"/><circle cx="45" cy="24" r="5" fill="#7a5536"/><ellipse cx="30" cy="44" rx="11" ry="7" fill="#d9b48a"/>
    <circle cx="23" cy="33" r="3.2" fill="#1d140f"/><circle cx="37" cy="33" r="3.2" fill="#1d140f"/><ellipse cx="30" cy="40" rx="3.5" ry="2.5" fill="#1a1210"/>
    <path d="M18 44 h-12 M18 47 h-11 M42 44 h12 M42 47 h11" stroke="#f4ead8" stroke-width="1"/><path d="M14 22 Q30 6 46 22 Z" fill="#f2c230"/></svg>`,
  bruja: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#3a1d52"/><ellipse cx="30" cy="40" rx="18" ry="16" fill="#9a8ab0"/>
    <path d="M14 30 L22 14 L28 28 Z M46 30 L38 14 L32 28 Z" fill="#9a8ab0"/><path d="M4 24 Q30 30 56 24 L30 -2 Z" fill="#5a2d8a"/><rect x="12" y="20" width="36" height="5" rx="2" fill="#ffb347"/>
    <ellipse cx="23" cy="38" rx="4.5" ry="5" fill="#d8ff5a"/><ellipse cx="37" cy="38" rx="4.5" ry="5" fill="#d8ff5a"/><ellipse cx="23" cy="38" rx="1.3" ry="4" fill="#120c10"/><ellipse cx="37" cy="38" rx="1.3" ry="4" fill="#120c10"/>
    <path d="M18 31 l8 3 M42 31 l-8 3" stroke="#24102c" stroke-width="2.4" stroke-linecap="round"/><path d="M25 48 q5 3 10 0" stroke="#24102c" stroke-width="2" fill="none" stroke-linecap="round"/>
    <circle cx="50" cy="50" r="7" fill="#c05cff"/><path d="M44 48 q6 -4 12 2 M45 53 q6 -3 11 1" stroke="#f3d6ff" stroke-width="1.4" fill="none"/></svg>`,
  narra: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#f4e4ff"/><path d="M8 18 Q19 13 30 19 L30 48 Q19 42 8 47 Z" fill="#fff" stroke="#7a3fb8" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M52 18 Q41 13 30 19 L30 48 Q41 42 52 47 Z" fill="#fffaf0" stroke="#7a3fb8" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M13 24 h11 M13 29 h11 M13 34 h8 M36 24 h11 M36 29 h11 M36 34 h8" stroke="#c9a4ff" stroke-width="2" stroke-linecap="round"/>
    <path d="M44 6 l2 4 4 1 -4 2 -2 4 -2 -4 -4 -2 4 -1z" fill="#ffc94d"/><path d="M14 8 l1.3 2.6 2.6.7 -2.6 1.3 -1.3 2.6 -1.3 -2.6 -2.6 -1.3 2.6 -.7z" fill="#ff8fb1"/></svg>`,
};

const SVG_ESTRELLA = (llena) => `<svg viewBox="0 0 24 24"><path d="M12 2.2l2.9 6.2 6.7.8-5 4.6 1.4 6.6L12 17.1l-6 3.3 1.4-6.6-5-4.6 6.7-.8z"
  fill="${llena ? '#ffc94d' : '#e6d2b6'}" stroke="${llena ? '#c9871b' : '#cdb594'}" stroke-width="1.6" stroke-linejoin="round"/>${llena ? '<path d="M8.5 8.8l2-.3" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>' : ''}</svg>`;

const FRASES_ABUELITA = [
  '¡Les tejí algo especial!', 'Recién salidos de mis agujas', 'Escojan con cariño, mis niños',
  'Un regalito para mis valientes', '¡Con esto la bruja no podrá!', 'Punto por punto, con amor',
];

/**
 * Íconos de los regalos, estilo calcomanía: la figura se pinta dos veces,
 * primero gruesa y oscura (el contorno) y encima en blanco, más un brillo.
 */
const ICONOS = {
  hueso: '<rect x="6" y="10.4" width="12" height="3.2" rx="1.4"/><circle cx="6" cy="9.8" r="2.5"/><circle cx="6" cy="14.2" r="2.5"/><circle cx="18" cy="9.8" r="2.5"/><circle cx="18" cy="14.2" r="2.5"/>',
  lados: '<path d="M2.5 12 8 7v3.2h8V7l5.5 5-5.5 5v-3.2H8V17z"/>',
  atras: '<path d="M12 2.8 18 9h-3.8v6.6H9.8V9H6z"/><rect x="5.5" y="17.6" width="13" height="3.4" rx="1.7"/>',
  rebote: '<rect x="2.6" y="3.5" width="3.2" height="17" rx="1.6"/><rect x="18.2" y="3.5" width="3.2" height="17" rx="1.6"/><path d="M7.5 6.5 16 12l-8.5 5.5 2.4-5.5z"/>',
  flecha: '<path d="M2.5 10.4h11.2V6.6L21.5 12l-7.8 5.4v-3.8H2.5z"/><rect x="7" y="5" width="2.6" height="14" rx="1.3"/>',
  rayo: '<path d="M14 1.8 4.6 13.6h6.2l-1.6 8.6L19.4 10h-6.6z"/>',
  colmillo: '<path d="M3.8 4.5h16.4V9a8 8 0 0 1-3.8 6.8l-1.2 5.4-3.2-4.4-3.2 4.4-1.2-5.4A8 8 0 0 1 3.8 9z"/>',
  pata: '<ellipse cx="12" cy="15.6" rx="5.2" ry="4.4"/><ellipse cx="5.2" cy="10.2" rx="2.2" ry="2.7"/><ellipse cx="9.4" cy="5.8" rx="2.2" ry="2.7"/><ellipse cx="14.6" cy="5.8" rx="2.2" ry="2.7"/><ellipse cx="18.8" cy="10.2" rx="2.2" ry="2.7"/>',
  croqueta: '<path d="M12 3.2c4.6 0 8.4 3.6 8.4 8.6S16.4 20.8 12 20.8s-8.4-4-8.4-9S7.4 3.2 12 3.2z"/>',
  olfato: '<circle cx="10" cy="10" r="6.8"/><rect x="13.6" y="15.4" width="8.4" height="3.6" rx="1.8" transform="rotate(45 17.8 17.2)"/>',
  escudo: '<path d="M12 2.4 20.2 5.6v6.2c0 5-3.6 8.6-8.2 10-4.6-1.4-8.2-5-8.2-10V5.6z"/>',
  corazon: '<path d="M12 21.2S3.2 15.8 3.2 9.6A4.8 4.8 0 0 1 12 7a4.8 4.8 0 0 1 8.8 2.6c0 6.2-8.8 11.6-8.8 11.6z"/>',
  estrella: '<path d="M12 2.2l2.9 6.2 6.7.8-5 4.6 1.4 6.6L12 17.1l-6 3.3 1.4-6.6-5-4.6 6.7-.8z"/>',
};
/** Detalles de color encima del blanco. */
const DETALLES = {
  croqueta: '<circle cx="9" cy="10" r="1.3"/><circle cx="14.5" cy="9" r="1.3"/><circle cx="12" cy="14.5" r="1.3"/>',
  olfato: '<circle cx="10" cy="10" r="4.2"/>',
  escudo: '<path d="M12 6v12c-3-1.2-5-3.8-5-7V7.8z"/>',
  corazon: '<circle cx="8.6" cy="10" r="1.6" fill="#fff"/>',
};
const icono = (tipo, color = '#ff8fb1') =>
  `<svg viewBox="0 0 24 24"><g fill="#2a1b2e" stroke="#2a1b2e" stroke-width="3.4" stroke-linejoin="round">${ICONOS[tipo] || ''}</g>` +
  `<g fill="#fffaf0">${ICONOS[tipo] || ''}</g><g fill="${color}" opacity=".85">${DETALLES[tipo] || ''}</g>` +
  '<path d="M6 5.5c1.5-1.2 3.4-1.6 5-1.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".9"/></svg>';

const SVG_PATA = (c = '#4a2a10') => `<svg viewBox="0 0 24 24" fill="${c}"><ellipse cx="12" cy="15.6" rx="5.2" ry="4.4"/><ellipse cx="5.2" cy="10.2" rx="2.2" ry="2.7"/><ellipse cx="9.4" cy="5.8" rx="2.2" ry="2.7"/><ellipse cx="14.6" cy="5.8" rx="2.2" ry="2.7"/><ellipse cx="18.8" cy="10.2" rx="2.2" ry="2.7"/></svg>`;
const SVG_DOS_PATAS = `<svg viewBox="0 0 32 24" fill="#fff"><g transform="translate(0 4) scale(.7)"><ellipse cx="12" cy="15.6" rx="5.2" ry="4.4"/><ellipse cx="5.2" cy="10.2" rx="2.2" ry="2.7"/><ellipse cx="9.4" cy="5.8" rx="2.2" ry="2.7"/><ellipse cx="14.6" cy="5.8" rx="2.2" ry="2.7"/><ellipse cx="18.8" cy="10.2" rx="2.2" ry="2.7"/></g><g transform="translate(14 0) scale(.7)" opacity=".85"><ellipse cx="12" cy="15.6" rx="5.2" ry="4.4"/><ellipse cx="5.2" cy="10.2" rx="2.2" ry="2.7"/><ellipse cx="9.4" cy="5.8" rx="2.2" ry="2.7"/><ellipse cx="14.6" cy="5.8" rx="2.2" ry="2.7"/><ellipse cx="18.8" cy="10.2" rx="2.2" ry="2.7"/></g></svg>`;
const SVG_HUESO = '<svg viewBox="0 0 24 24"><g fill="#fff3dc" stroke="#8a5a20" stroke-width="1.6"><rect x="6" y="10.2" width="12" height="3.6" rx="1.6"/><circle cx="6" cy="9.6" r="2.6"/><circle cx="6" cy="14.4" r="2.6"/><circle cx="18" cy="9.6" r="2.6"/><circle cx="18" cy="14.4" r="2.6"/></g></svg>';
/**
 * Ilustraciones del autor. En Next salen de /public/villa; el artifact las trae
 * incrustadas en `globalThis.VILLA_ARTE` (ver scripts/armar-artifact.mjs).
 */
function arte(clave) {
  return globalThis.VILLA_ARTE?.[clave] || `/villa/${clave}.webp`;
}

const SVG_ARBOL = '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8" r="6"/><circle cx="7" cy="11" r="4"/><circle cx="17" cy="11" r="4"/><rect x="10.6" y="12" width="2.8" height="9" rx="1.2"/></svg>';
const SVG_LIBRO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5z" fill="currentColor" fill-opacity=".25"/><path d="M12 6v13.5"/></svg>';
const SVG_MAPA = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="#fff" fill-opacity=".25"/><path d="M9 4v14M15 6v14"/><circle cx="17.5" cy="9" r="1.6" fill="#fff"/></svg>';
const SVG_HABLAR = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 5h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8l-5 4v-4H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" opacity=".9"/><circle cx="8" cy="11" r="1.4" fill="#ffd76a"/><circle cx="12" cy="11" r="1.4" fill="#ffd76a"/><circle cx="16" cy="11" r="1.4" fill="#ffd76a"/></svg>';
const SVG_PORTAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><ellipse cx="12" cy="12" rx="7" ry="9"/><path d="M12 7c2.5 1 3 4 1 6s-4 1-3-1" stroke-linecap="round"/></svg>';
const SVG_PAUSA = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg>';
const SVG_SONIDO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/></svg>';
const SVG_MUDO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="m17 9 5 6M22 9l-5 6"/></svg>';
const SVG_RUNA = '<svg viewBox="0 0 24 24" fill="#ffc94d"><ellipse cx="12" cy="15" rx="5" ry="4.5"/><circle cx="6" cy="9" r="2"/><circle cx="10" cy="5.5" r="2"/><circle cx="14" cy="5.5" r="2"/><circle cx="18" cy="9" r="2"/></svg>';

/** Clips del cuento (del video del autor). En Next viven en /villa/clips; en el artifact, junto a la página. */
const CLIPS = globalThis.VILLA_CLIPS ?? '/villa/clips/';
const clip = (nombre) => `${CLIPS}${nombre}.mp4`;
/** Partes del cuento que se pueden ver en grande: [clip, título]. */
const PARTES_CUENTO = [...MUNDOS.map((m, i) => [`mundo${i + 1}`, m.nombre]), ['epilogo', 'De vuelta en Villa Pug']];

const urlVideo = (inicio) => `https://www.youtube.com/watch?v=${VIDEO_ID}&t=${inicio}s`;

/**
 * @param {HTMLElement} contenedor Con alto definido. Se llena por completo.
 * @returns {() => void} desmontar
 */
export function montarVillaPug(contenedor) {
  if (!document.getElementById('vp-estilos')) {
    const st = document.createElement('style');
    st.id = 'vp-estilos';
    st.textContent = CSS_FUENTES + CSS;
    document.head.appendChild(st);
  }
  const raiz = document.createElement('div');
  raiz.className = 'vp';
  raiz.innerHTML = `
    <canvas></canvas>
    <div class="vp-hud" data-hud hidden>
      <div class="vp-barra">
        <div class="vp-heroes" data-heroes></div>
        <div class="vp-chip vp-marcador" data-marcador aria-label="Puntos">${SVG_HUESO}<span data-puntos>0</span></div>
        <button class="vp-chip vp-boton-hud" data-pausa aria-label="Pausa">${SVG_PAUSA}</button>
      </div>
      <div class="vp-chip vp-objetivo" data-objetivo><b data-objetivo-texto></b><div class="vp-puntos" data-salas></div></div>
      <div class="vp-jefe" data-jefe hidden><b data-jefe-nombre></b><div class="vp-tubo"><s data-jefe-rastro></s><i data-jefe-vida></i></div></div>
      <div class="vp-dicho" data-dicho role="status" hidden><div class="vp-cara" data-dicho-cara></div><p data-dicho-texto></p></div>
      <div class="vp-abajo"><div class="vp-runa" data-runa><span data-runa-texto></span><div class="vp-runa-aro">${SVG_RUNA}</div></div></div>
    </div>
    <div class="vp-hud vp-hud-aldea" data-hud-aldea hidden>
      <div class="vp-barra">
        <div class="vp-chip vp-mundo"><b data-al-zona>Villa Pug</b><small data-al-sub></small></div>
        <button class="vp-chip vp-boton-hud" data-diario aria-label="Diario de misiones">${SVG_LIBRO}</button>
        <button class="vp-chip vp-boton-hud" data-mudo aria-label="Sonido"></button>
      </div>
      <div class="vp-fila-hud"><div class="vp-heroes">
        <div class="vp-chip vp-heroe" data-al-heroe><div class="vp-cara">${CARAS.matias}</div>
          <div class="vp-vida"><span>Matías<em data-al-vida></em></span><div class="vp-tubo"><s data-al-rastro></s><i data-al-barra></i></div></div></div></div>
        <div class="vp-chip vp-nivel-hud" title="Nivel"><div class="vp-insignia" data-niv-n>1</div><div class="vp-tubo xp"><i data-niv-xp></i></div></div></div>
      <button class="vp-mision" data-al-mision data-diario><small data-al-num>MISIÓN</small><b data-al-titulo></b><span data-al-texto></span><em data-al-progreso hidden></em></button>
      <div class="vp-abajo"><button class="vp-accion" data-interactuar hidden><span data-al-icono></span><span data-al-accion></span></button></div>
    </div>
    <div class="vp-aviso" data-aviso></div>
    <div class="vp-banner" data-banner hidden><div class="vp-rayos"></div><div class="vp-cinta"><b data-banner-titulo></b><small data-banner-sub></small></div></div>
    <div class="vp-confeti" data-confeti></div>
    <div class="vp-telon" data-telon aria-hidden="true" hidden><i></i></div>
    <div class="vp-pantalla" data-p="inicio">
      <video class="vp-fondo-video" data-fondo-video muted loop playsinline preload="none" aria-hidden="true"></video>
      <div class="vp-picado" aria-hidden="true"></div>
      <div class="vp-portada">
        <h1 class="vp-logo"><span>Villa</span><span>Pug</span></h1>
        <p class="vp-capitulo">Capítulo 1: El hechizo del estambre púrpura</p>
        <button class="vp-btn vp-principal" data-jugar="1">${SVG_PATA()}<span class="vp-col"><span data-jugar-titulo>Empezar el cuento</span><small data-jugar-sub></small></span></button>
        <div class="vp-par">
          <button class="vp-btn verde" data-explorar>${SVG_MAPA}<span>Explorar el pueblo</span></button>
          <button class="vp-btn suave" data-abrir-arbol>${SVG_ARBOL}<span>Habilidades</span><em data-niv-puntos></em></button>
        </div>
        <div class="vp-ajustes">
          <div class="vp-opcion" role="radiogroup" aria-label="Jugadores"><button role="radio" data-jugadores="1">1 jugador</button><button role="radio" data-jugadores="2">2 en este teléfono</button></div>
          <div class="vp-opcion" role="radiogroup" aria-label="Dificultad">${CLAVES_DIFICULTAD.map((k) => `<button role="radio" data-dif="${k}">${DIFICULTADES[k].nombre}</button>`).join('')}</div>
          <p class="vp-nota" data-dif-texto></p>
        </div>
        <button class="vp-reinicio" data-desde-cero hidden>Empezar desde el principio</button>
        <p class="vp-nota" data-record></p>
      </div>
    </div>
    <div class="vp-pantalla" data-p="historia" hidden>
      <div class="vp-panel vp-cuento">
        <h2 data-h-titulo></h2>
        <div class="vp-premio" data-h-premio hidden></div>
        <div class="vp-dialogo" data-dialogo>
          <button class="vp-saltar" data-saltar>Saltar</button>
          <div class="vp-quien" data-quien><div class="vp-cara" data-quien-cara></div><b data-quien-nombre></b></div>
          <p class="vp-linea" data-linea></p>
          <div class="vp-pasos" data-pasos></div>
        </div>
        <button class="vp-cine" data-h-cine hidden aria-label="Ver esta parte del cuento en pantalla completa"><video muted loop playsinline preload="none" aria-hidden="true"></video><span>Ver en grande</span></button>
        <div class="vp-acciones">
          <button class="vp-btn" data-continuar>Continuar</button>
          <button class="vp-btn suave" data-ver-video>Ver esta parte del cuento</button>
          <a class="vp-enlace" data-h-enlace target="_blank" rel="noopener">Verlo también en YouTube</a>
        </div>
      </div>
    </div>
    <div class="vp-pantalla" data-p="carta" hidden>
      <div class="vp-panel">
        <div class="vp-retrato"><div class="vp-cara">${CARAS.abuelita}</div></div>
        <div class="vp-globo" data-globo>¡Les tejí algo especial!</div>
        <h2 data-cartas-titulo>La Abuelita tejió tres regalos</h2>
        <p class="vp-sub" style="margin:0">Elige uno para el equipo</p>
        <div class="vp-cartas" data-cartas></div>
      </div>
    </div>
    <div class="vp-pantalla" data-p="arbol" hidden>
      <div class="vp-panel vp-arbol">
        <h2>Árbol de habilidades</h2>
        <div class="vp-nivelbar"><div class="vp-insignia" data-niv-n>1</div><div class="vp-col2"><small data-niv-texto>Nivel 1</small><div class="vp-tubo xp"><i data-niv-xp></i></div></div></div>
        <div class="vp-ar-puntos">✦ <b data-ar-puntos>0</b> puntos para aprender</div>
        <div class="vp-ramas" data-ramas></div>
        <div class="vp-ar-detalle" data-ar-detalle></div>
        <div class="vp-acciones"><button class="vp-btn" data-cerrar-arbol>Listo</button><button class="vp-btn suave" data-reiniciar-arbol>Devolver todos los puntos</button></div>
        <p class="vp-nota">Liberar gatos da experiencia. Cada nivel da 1 punto. Lo aprendido se queda para siempre (en este teléfono).</p>
      </div>
    </div>
    <div class="vp-pantalla" data-p="pausa" hidden>
      <div class="vp-panel"><h2>Pausa</h2><p data-pausa-info style="margin:0"></p>
        <div class="vp-pausa-stats"><div><b data-pa-gatos>0</b><span>gatos libres</span></div><div><b data-pa-puntos>0</b><span>puntos</span></div><div><b data-pa-dif></b><span>dificultad</span></div></div>
        <div class="vp-nivelbar"><div class="vp-insignia" data-niv-n>1</div><div class="vp-col2"><small data-niv-texto>Nivel 1</small><div class="vp-tubo xp"><i data-niv-xp></i></div></div></div>
        <p class="vp-nota">Arrastra el dedo para moverte. Quieto, disparas solo.<br>Con teclado: <span class="vp-tecla">WASD</span> Matías, <span class="vp-tecla">flechas</span> Gio, <span class="vp-tecla">P</span> pausa.</p>
        <div class="vp-acciones"><button class="vp-btn" data-seguir>Seguir jugando</button><button class="vp-btn suave" data-mudo-texto></button><button class="vp-btn suave" data-calma></button><button class="vp-btn suave" data-salir>Volver al inicio</button></div></div>
    </div>
    <div class="vp-pantalla" data-p="diario" hidden>
      <div class="vp-panel">
        <h2>Diario del detective</h2>
        <p class="vp-sub" data-di-progreso></p>
        <div class="vp-nivelbar"><div class="vp-insignia" data-niv-n>1</div><div class="vp-col2"><small data-niv-texto>Nivel 1</small><div class="vp-tubo xp"><i data-niv-xp></i></div></div>
          <button class="vp-btn-arbol" data-abrir-arbol>${SVG_ARBOL}Árbol<em data-niv-puntos></em></button></div>
        <h3 class="vp-seccion">Mapa de Villa Pug</h3>
        <div class="vp-mapa"><canvas width="720" height="720" data-mapa role="img" aria-label="Mapa del pueblo"></canvas><div data-mapa-pines></div></div>
        <p class="vp-nota" data-mapa-nota></p>
        <h3 class="vp-seccion">Misiones</h3>
        <ol class="vp-diario" data-diario-lista></ol>
        <h3 class="vp-seccion">El cuento en video</h3>
        <div class="vp-partes" data-partes></div>
        <h3 class="vp-seccion">Pistas de la bruja</h3>
        <ol class="vp-diario" data-pistas></ol>
        <div class="vp-acciones"><button class="vp-btn" data-cerrar-diario>Seguir explorando</button><button class="vp-btn suave" data-calma></button><button class="vp-btn suave" data-salir-aldea>Volver al inicio</button></div>
      </div>
    </div>
    <div class="vp-pantalla" data-p="fin" hidden>
      <div class="vp-panel">
        <div class="vp-retrato vp-triste"><div class="vp-cara">${CARAS.matias}</div><div class="vp-cara">${CARAS.gio}</div></div>
        <h2>¡Uy! El estambre ganó esta vez</h2>
        <p data-fin-texto></p>
        <p class="vp-sub" data-xp-ganada></p>
        <div class="vp-nivelbar"><div class="vp-insignia" data-niv-n>1</div><div class="vp-col2"><small data-niv-texto>Nivel 1</small><div class="vp-tubo xp"><i data-niv-xp></i></div></div>
          <button class="vp-btn-arbol" data-abrir-arbol>${SVG_ARBOL}Árbol<em data-niv-puntos></em></button></div>
        <div class="vp-acciones"><button class="vp-btn verde" data-volver-aldea hidden>Volver al pueblo</button><button class="vp-btn" data-otra data-otra-texto>Intentar otra vez</button><button class="vp-btn suave" data-salir>Volver al inicio</button></div>
      </div>
    </div>
    <div class="vp-pantalla" data-p="victoria" hidden>
      <div class="vp-panel">
        <div class="vp-retrato"><div class="vp-cara">${CARAS.matias}</div><div class="vp-cara">${CARAS.gio}</div><div class="vp-cara">${CARAS.abuelita}</div><div class="vp-cara">${CARAS.chopper}</div><div class="vp-cara">${CARAS.topper}</div></div>
        <h1>¡De vuelta en Villa Pug!</h1>
        <p>Tejieron el camino a casa entre todos y la plaza estalló en una fiesta. Pero la Abuelita Mona sospecha: Matías, Chopper y Topper están demasiado callados…</p>
        <p data-vic-texto></p>
        <button class="vp-btn lila" data-ver-epilogo>Ver el epílogo del cuento</button>
        <p class="vp-sub" data-xp-ganada></p>
        <div class="vp-nivelbar"><div class="vp-insignia" data-niv-n>1</div><div class="vp-col2"><small data-niv-texto>Nivel 1</small><div class="vp-tubo xp"><i data-niv-xp></i></div></div>
          <button class="vp-btn-arbol" data-abrir-arbol>${SVG_ARBOL}Árbol<em data-niv-puntos></em></button></div>
        <div class="vp-acciones"><button class="vp-btn" data-otra>Jugar de nuevo</button>
          <a class="vp-btn suave" href="${urlVideo(0)}" target="_blank" rel="noopener">Cuento completo en YouTube</a></div>
        <div class="vp-avance" role="img" aria-label="Avance del Capítulo 2: un cañón minero al atardecer"><div><small>Próximamente · Capítulo 2</small><b>La Fuga y la Promesa</b><span>Los verdaderos Matías, Chopper y Topper escaparon bajo la luna llena. Villa Pug está lejos… y unos impostores viven sus vidas.</span></div></div>
        <p class="vp-nota">Fin del Capítulo 1</p>
      </div>
    </div>`;
  for (const k of ['portada', 'plaza', 'canon']) raiz.style.setProperty('--arte-' + k, `url("${arte(k)}")`);
  contenedor.appendChild(raiz);

  const $ = (s) => raiz.querySelector(s);
  const $$ = (s) => [...raiz.querySelectorAll(s)];
  const lienzo = $('canvas');
  const pantallas = Object.fromEntries($$('[data-p]').map((el) => [el.dataset.p, el]));

  let ultimo = null;
  let modoActual = 1;
  let firmaCartas = '';
  let firmaHistoria = '';
  let firmaHeroes = '';
  let avisoReloj = 0;
  /** Mientras suena el video, el juego se calla; al seguir se restaura. */
  let mudoAntesVideo = null;

  const fijar = (el, v) => { if (el && el.textContent !== String(v)) el.textContent = v; };

  let enPueblo = false;
  /** Reproduce un video mudo de ambiente solo si se ve y no se pidió movimiento reducido. */
  function ambiente(video, src, activo) {
    if (!video) return;
    if (!activo || ultimoCalma()) { video.pause(); return; }
    if (!video.src.endsWith(src)) {
      video.classList.remove('lista');
      video.src = src;
      video.addEventListener('playing', () => video.classList.add('lista'), { once: true });
    }
    video.play().catch(() => {});
  }
  /** El cuento a pantalla completa. Mientras se ve, el juego se calla. */
  const cineGrande = crearCine(raiz, {
    alAbrir: () => { if (mudoAntesVideo === null) mudoAntesVideo = juego.silenciado(); juego.silenciar(true); },
    alCerrar: () => { if (mudoAntesVideo !== null) { juego.silenciar(mudoAntesVideo); mudoAntesVideo = null; } },
  });
  function verParte(i) {
    const [nombre, titulo] = PARTES_CUENTO[i];
    cineGrande.abrir({ hd: clip(`${nombre}-hd`), sd: clip(nombre), titulo });
  }
  function mostrar(cual) {
    for (const [n, el] of Object.entries(pantallas)) el.hidden = n !== cual;
    ambiente($('[data-fondo-video]'), clip('fondo'), cual === 'inicio');
    $('[data-hud]').hidden = enPueblo || (!['jugando', 'carta', 'pausa'].includes(cual) && cual !== null);
    $('[data-hud-aldea]').hidden = !enPueblo || cual !== null;
  }

  function aviso(texto) {
    const el = $('[data-aviso]');
    el.textContent = texto;
    el.classList.add('ver');
    clearTimeout(avisoReloj);
    avisoReloj = setTimeout(() => el.classList.remove('ver'), 1400);
  }

  // ── Cuento con diálogos: una línea a la vez, escrita letra por letra ──
  let lineas = [];
  let lineaActual = 0;
  let escribiendo = 0;
  let textoCompleto = '';

  function escribir(texto) {
    clearInterval(escribiendo);
    const el = $('[data-linea]');
    textoCompleto = texto;
    let n = 0;
    el.textContent = '';
    if (ultimoCalma()) { el.textContent = texto; escribiendo = 0; return; }
    escribiendo = setInterval(() => {
      n += 2;
      el.textContent = texto.slice(0, n);
      if (n >= texto.length) { clearInterval(escribiendo); escribiendo = 0; }
    }, 22);
  }
  const ultimoCalma = () => { try { return juego.calmado(); } catch { return false; } };

  function mostrarLinea(i) {
    lineaActual = i;
    const [quien, texto] = lineas[i];
    const H = HABLANTES[quien] || HABLANTES.narra;
    const caja = $('[data-dialogo]');
    caja.style.setProperty('--quien', H.color);
    const q = $('[data-quien]');
    q.className = `vp-quien ${quien}`;
    const cara = $('[data-quien-cara]');
    cara.innerHTML = CARAS[quien] || CARAS.narra;
    // Reinicia la animación de entrada del retrato.
    cara.style.animation = 'none'; void cara.offsetWidth; cara.style.animation = '';
    $('[data-quien-nombre]').textContent = H.nombre;
    $('[data-linea]').className = `vp-linea ${quien === 'narra' ? 'narra' : ''}`;
    escribir(texto);
    $('[data-pasos]').innerHTML = lineas.map((_, k) => `<i class="${k < i ? 'ya' : k === i ? 'ahora' : ''}"></i>`).join('');
    const ultima = i === lineas.length - 1;
    $('[data-saltar]').hidden = ultima;
    const h = histActual;
    const vuelta = ultimo?.expedicion !== null && ultimo?.expedicion !== undefined;
    $('[data-continuar]').textContent = !ultima ? 'Siguiente'
      : h?.tipo === 'charla' ? 'Entendido'
      : h?.tipo === 'intro' ? '¡Vamos!' : vuelta ? 'Volver al pueblo' : (h?.mundo === MUNDOS.length - 1 ? 'Ver el final' : 'Seguir la aventura');
    const fin = ultima && h?.tipo === 'cierre';
    $('[data-ver-video]').hidden = !fin;
    $('[data-h-enlace]').hidden = !fin;
  }

  /** Avanza el cuento. Devuelve true si ya no quedan líneas. */
  function avanzarCuento() {
    if (escribiendo) { clearInterval(escribiendo); escribiendo = 0; $('[data-linea]').textContent = textoCompleto; return false; }
    if (lineaActual < lineas.length - 1) { mostrarLinea(lineaActual + 1); return false; }
    return true;
  }

  let histActual = null;
  function pintarHistoria(h) {
    const firma = `${h.tipo}-${h.mundo}`;
    if (firma === firmaHistoria) return;
    firmaHistoria = firma;
    histActual = h;
    $('[data-h-titulo]').textContent = h.tipo === 'intro' || h.tipo === 'charla' ? h.titulo : '¡Mundo superado!';
    lineas = h.dialogo?.length ? h.dialogo : h.parrafos.map((p) => ['narra', p]);
    const premio = $('[data-h-premio]');
    premio.hidden = !h.stats;
    if (h.stats) {
      const st = h.stats;
      const min = Math.floor(st.tiempo / 60), seg = String(Math.floor(st.tiempo % 60)).padStart(2, '0');
      premio.innerHTML = `<div class="vp-estrellas">${[1, 2, 3].map((k) => SVG_ESTRELLA(k <= st.estrellas)).join('')}</div>
        <div class="vp-stats"><div><b>${st.liberados}</b><span>gatos libres</span></div><div><b>${st.golpes}</b><span>golpes</span></div>
        <div><b>${st.pollos}</b><span>pollitos</span></div><div><b>${min}:${seg}</b><span>tiempo</span></div></div>`;
      if (st.estrellas === 3) confeti(40);
    }
    // Al empezar un mundo, un avance mudo del cuento acompaña la charla.
    const cine = $('[data-h-cine]');
    const conCine = h.tipo === 'intro' && h.mundo >= 0 && !ultimoCalma();
    cine.hidden = !conCine;
    ambiente(cine.querySelector('video'), clip(`mundo${h.mundo + 1}`), conCine);
    // El video de cada mundo se ofrece al terminarlo, como premio.
    $('[data-h-enlace]').href = urlVideo(h.video[0]);
    mostrarLinea(0);
  }

  // ── Banner y confeti ──
  let firmaBanner = 0;
  let relojBanner = 0;
  function banner(b) {
    if (!b || b.id === firmaBanner) return;
    firmaBanner = b.id;
    // Cambiar de zona en el pueblo: solo un aviso discreto.
    if (b.tipo === 'zona') { aviso(b.titulo); return; }
    const el = $('[data-banner]');
    el.className = `vp-banner ${b.tipo}`;
    $('[data-banner-titulo]').textContent = b.titulo;
    $('[data-banner-sub]').textContent = b.sub || '';
    el.hidden = true; void el.offsetWidth; el.hidden = false;
    // Se esconde al terminar su animación (con respaldo por si no corre).
    clearTimeout(relojBanner);
    const id = b.id;
    const esconder = () => { if (firmaBanner === id) el.hidden = true; };
    el.querySelector('.vp-cinta').addEventListener('animationend', esconder, { once: true });
    relojBanner = setTimeout(esconder, 3500);
    if (!['jefe', 'objetivo'].includes(b.tipo)) confeti(b.tipo === 'jefe-vencido' ? 60 : 30);
  }

  function confeti(n) {
    if (ultimoCalma()) return;
    const caja = $('[data-confeti]');
    const colores = ['#ffc94d', '#ff8fb1', '#9fe0ff', '#9dff8a', '#c79bf0', '#fff6e6'];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('i');
      const dur = 1.4 + Math.random() * 1.2;
      c.style.cssText = `left:${Math.random() * 100}%;background:${colores[i % colores.length]};--dx:${(Math.random() - 0.5) * 160}px;--r:${(Math.random() - 0.5) * 1080}deg;animation-duration:${dur}s;animation-delay:${Math.random() * 0.3}s;${Math.random() < 0.4 ? 'border-radius:50%;width:9px;height:9px;' : ''}`;
      caja.appendChild(c);
      setTimeout(() => c.remove(), (dur + 0.4) * 1000);
    }
  }

  function pintarCartas(e) {
    const firma = e.cartas.join(',');
    if (firma === firmaCartas) return;
    firmaCartas = firma;
    const numeros = ['', 'un regalo', 'dos regalos', 'tres regalos', 'cuatro regalos'];
    $('[data-cartas-titulo]').textContent = `La Abuelita tejió ${numeros[e.cartas.length] || 'regalos'}`;
    const caja = $('[data-cartas]');
    caja.innerHTML = '';
    e.cartas.forEach((clave, i) => {
      const c = CARTAS[clave];
      const nivel = e.mejoras[clave] || 0;
      const b = document.createElement('button');
      b.className = `vp-carta ${c.rareza || ''}`;
      b.style.color = c.color;
      const pips = c.max > 1
        ? `<div class="vp-pips">${Array.from({ length: c.max }, (_, k) => `<i class="${k < nivel ? 'ya' : k === nivel ? 'nuevo' : ''}"></i>`).join('')}</div>`
        : '';
      const tag = c.rareza ? `<i class="vp-rareza">${c.rareza === 'epica' ? 'Épica' : 'Rara'}</i>` : '';
      b.innerHTML = `${tag}<div class="vp-icono">${icono(c.icono, c.color)}</div><div><b>${c.nombre}</b><span>${c.texto}</span>${pips}</div>`;
      b.addEventListener('click', () => elegir(i));
      caja.appendChild(b);
    });
    const globo = $('[data-globo]');
    globo.textContent = FRASES_ABUELITA[Math.floor(Math.random() * FRASES_ABUELITA.length)];
    globo.style.animation = 'none'; void globo.offsetWidth; globo.style.animation = '';
    eligiendo = false;
  }

  /** La carta elegida brilla, las otras se van, confeti, y luego se aplica. */
  let eligiendo = false;
  function elegir(i) {
    if (eligiendo) return;
    const cartas = $$('.vp-carta');
    if (!cartas[i]) return;
    eligiendo = true;
    cartas.forEach((c, k) => c.classList.add(k === i ? 'elegida' : 'fuera'));
    confeti(26);
    setTimeout(() => juego.elegirCarta(i), ultimoCalma() ? 120 : 560);
  }

  function pintarHud(e) {
    fijar($('[data-objetivo-texto]'), e.objetivo);
    const ob = $('[data-objetivo]');
    ob.hidden = !!e.jefe;
    ob.classList.toggle('bien', /a salvo|encontrada/.test(e.objetivo));
    ob.classList.toggle('urge', /ladrón · [1-8] s$/.test(e.objetivo));
    const pts = $('[data-puntos]');
    if (pts.textContent !== String(e.puntos)) {
      pts.textContent = e.puntos;
      const m = $('[data-marcador]');
      m.classList.remove('sube'); void m.offsetWidth; m.classList.add('sube');
    }
    const salas = $('[data-salas]');
    if (salas.childElementCount !== e.salasMundo) {
      salas.innerHTML = Array.from({ length: e.salasMundo }, (_, i) => `<i class="vp-punto${i === e.salasMundo - 1 ? ' jefe' : ''}"></i>`).join('');
    }
    [...salas.children].forEach((p, i) => {
      p.classList.toggle('ya', i < e.sala - 1);
      p.classList.toggle('ahora', i === e.sala - 1);
    });

    const firma = e.heroes.map((h) => h.clave + h.ia).join() + '|' + e.ayudantes.join();
    const caja = $('[data-heroes]');
    if (firma !== firmaHeroes) {
      firmaHeroes = firma;
      caja.innerHTML = e.heroes.map((h) => `
        <div class="vp-chip vp-heroe" data-h="${h.clave}"><div class="vp-cara">${CARAS[h.clave]}</div>
          <div class="vp-vida"><span>${h.nombre}<em></em></span><div class="vp-tubo"><s></s><i></i></div></div></div>`).join('') +
        e.ayudantes.map((a) => `<div class="vp-chip vp-heroe vp-ayudante"><div class="vp-cara">${CARAS[a]}</div></div>`).join('');
    }
    for (const h of e.heroes) {
      const el = caja.querySelector(`[data-h="${h.clave}"]`);
      if (!el) continue;
      el.classList.toggle('caido', h.caido);
      // Sacudida roja de la ficha cuando baja la vida.
      if (el.dataset.vida && h.vida < Number(el.dataset.vida)) {
        el.classList.remove('golpe');
        void el.offsetWidth;
        el.classList.add('golpe');
      }
      el.dataset.vida = h.vida;
      const k = h.vida / h.vidaMax;
      el.classList.toggle('peligro', !h.caido && k < 0.25);
      const barra = el.querySelector('i');
      barra.style.width = `${Math.round(k * 100)}%`;
      el.querySelector('s').style.width = `${Math.round(k * 100)}%`;
      el.querySelector('.vp-tubo').classList.toggle('bajo', k <= 0.35);
      fijar(el.querySelector('em'), h.caido ? '' : Math.ceil(h.vida));
    }

    const jefe = $('[data-jefe]');
    jefe.hidden = !e.jefe;
    if (e.jefe) {
      fijar($('[data-jefe-nombre]'), e.jefe.nombre);
      const kj = `${Math.round((e.jefe.hp / e.jefe.hpMax) * 100)}%`;
      $('[data-jefe-vida]').style.width = kj;
      $('[data-jefe-rastro]').style.width = kj;
    }

    const runa = $('[data-runa]');
    runa.classList.toggle('lista', e.runa.lista);
    runa.style.setProperty('--k', e.runa.lista ? Math.max(e.runa.carga, 0.001) : e.runa.progreso);
    fijar($('[data-runa-texto]'), e.runa.lista ? (e.runa.carga > 0 ? '¡No se separen!' : '¡Junten sus patas!') : '');

    decir(e.globo);
  }

  // ── Globo: quién habla durante la partida ──
  let firmaDicho = 0;
  let relojDicho = 0;
  function decir(g) {
    const el = $('[data-dicho]');
    if (!g) { el.hidden = true; return; }
    if (g.id === firmaDicho) return;
    firmaDicho = g.id;
    $('[data-dicho-cara]').innerHTML = CARAS[g.quien] || CARAS.narra;
    $('[data-dicho-texto]').textContent = g.texto;
    el.hidden = true; void el.offsetWidth; el.hidden = false;
    clearTimeout(relojDicho);
    relojDicho = setTimeout(() => { el.hidden = true; }, 2600 + g.texto.length * 38);
  }

  // ── Telón: un ovillo rueda por la pantalla y al cubrirla cambia la escena ──
  let telonOcupado = false, telonEntrando = false;
  function telon(accion) {
    // Un doble toque mientras entra no repite la acción (se saltaba la historia siguiente).
    if (telonEntrando) return;
    if (ultimoCalma() || telonOcupado || !raiz.animate) { accion?.(); return; }
    telonOcupado = telonEntrando = true;
    const caja = $('[data-telon]');
    const bola = caja.firstElementChild;
    const w = raiz.clientWidth, h = raiz.clientHeight, d = Math.hypot(w, h) * 1.3;
    bola.style.cssText = `width:${d}px;height:${d}px;margin-top:${-d / 2}px`;
    caja.hidden = false;
    const medio = (w - d) / 2;
    const rueda = (de, a, giro) => [{ transform: `translateX(${de}px) rotate(${giro}deg)` }, { transform: `translateX(${a}px) rotate(${giro + 70}deg)` }];
    const salir = () => {
      const s2 = bola.animate(rueda(medio, w + 20, 70), { duration: 380, delay: 60, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'both' });
      s2.onfinish = s2.oncancel = () => { caja.hidden = true; telonOcupado = false; };
    };
    const entra = bola.animate(rueda(-d - 20, medio, 0), { duration: 340, easing: 'cubic-bezier(.2,.5,.4,1)', fill: 'both' });
    entra.onfinish = () => { telonEntrando = false; accion?.(); salir(); };
    entra.oncancel = () => { telonEntrando = telonOcupado = false; caja.hidden = true; };
  }

  function alEstado(e) {
    const antes = ultimo;
    ultimo = e;
    modoActual = e.modo;
    fijar($('[data-record]'), e.record ? `Tu récord: ${e.record} puntos` : '');

    pintarNivel(e.arbol);
    enPueblo = !!e.aldea;
    if (e.fase === 'aldea') { pintarAldea(e.aldea); mostrar(null); banner(e.aldea.banner); }
    else if (e.fase === 'charla' && e.charla) {
      pintarHistoria({ tipo: 'charla', mundo: e.charla.id, titulo: e.charla.zona, dialogo: e.charla.lineas, parrafos: [], video: [0, 0], stats: null });
      mostrar('historia');
    } else if (e.fase === 'diario') { pintarDiario(e.aldea); mostrar('diario'); }
    else if (e.fase === 'inicio') mostrar('inicio');
    else if (e.fase === 'arbol') { pintarArbol(e.arbol); mostrar('arbol'); }
    else if (e.fase === 'historia') { pintarHistoria(e.historia); mostrar('historia'); }
    else if (e.fase === 'carta') { pintarCartas(e); mostrar('carta'); }
    else if (e.fase === 'pausa') {
      fijar($('[data-pausa-info]'), `${e.nombreMundo}, sala ${e.sala} de ${e.salasMundo}`);
      fijar($('[data-pa-gatos]'), e.liberados);
      fijar($('[data-pa-puntos]'), e.puntos);
      fijar($('[data-pa-dif]'), DIFICULTADES[e.dificultad]?.nombre || '');
      mostrar('pausa');
    }
    else if (e.fase === 'fin') {
      fijar($('[data-fin-texto]'), `Liberaron ${e.liberados} gatos y llegaron al mundo ${e.mundo + 1}. Puntos: ${e.puntos}${e.puntos >= e.record && e.puntos ? ' · ¡nuevo récord!' : ''}`);
      const deExpedicion = e.expedicion !== null && e.expedicion !== undefined;
      $('[data-volver-aldea]').hidden = !deExpedicion;
      fijar($('[data-otra-texto]'), deExpedicion ? 'Reintentar el portal' : 'Intentar otra vez');
      $$('[data-xp-ganada]').forEach((el) => fijar(el, e.xpPartida ? `+${e.xpPartida} de experiencia` : ''));
      mostrar('fin');
    } else if (e.fase === 'victoria') {
      fijar($('[data-vic-texto]'), `Liberaron ${e.liberados} gatos · ${e.puntos} puntos · ${DIFICULTADES[e.dificultad]?.nombre || ''}.`);
      if (antes?.fase !== 'victoria') confeti(80);
      $$('[data-xp-ganada]').forEach((el) => fijar(el, e.xpPartida ? `+${e.xpPartida} de experiencia` : ''));
      mostrar('victoria');
    } else mostrar(null);

    if (e.fase !== 'carta') firmaCartas = '';
    if (e.fase !== 'historia' && e.fase !== 'charla') firmaHistoria = '';
    if (e.fase === 'jugando' || e.fase === 'carta' || e.fase === 'pausa') pintarHud(e);
    if (e.fase === 'jugando') banner(e.banner);
    if (e.fase === 'inicio') { pintarDificultad(e.dificultad); pintarPortada(e); }

    // Avisos grandes.
    if (antes && e.fase === 'jugando') {
      if (!antes.puerta && e.puerta) aviso('¡La puerta se abrió!');
      else if (!antes.runa.lista && e.runa.lista) aviso('¡Runa lista!');
      else if (antes.ayudantes.length < e.ayudantes.length) aviso(`¡${AYUDANTES[e.ayudantes.at(-1)]?.nombre || 'Alguien'} se une!`);
    }
  }

  // ── Mundo abierto ──
  let firmaMision = '';
  let vidaAldea = null;
  function pintarAldea(a) {
    fijar($('[data-al-zona]'), a.zona);
    fijar($('[data-al-sub]'), a.fin ? '¡Capítulo 1 completo!' : `Misión ${Math.min(a.mision?.numero || a.total, a.total)} de ${a.total}`);
    const m = a.mision;
    const tarjeta = $('[data-al-mision]');
    tarjeta.hidden = !m;
    if (m) {
      fijar($('[data-al-num]'), m.paso === 'entregar' ? '¡Lista! Ve a contarlo' : m.paso === 'dar' ? 'Nueva misión' : 'Tu misión');
      fijar($('[data-al-titulo]'), m.titulo);
      fijar($('[data-al-texto]'), m.texto);
      const pr = $('[data-al-progreso]');
      pr.hidden = !m.progreso;
      fijar(pr, m.progreso);
      const firma = `${m.titulo}|${m.paso}`;
      if (firma !== firmaMision) {
        firmaMision = firma;
        tarjeta.classList.remove('nueva'); void tarjeta.offsetWidth; tarjeta.classList.add('nueva');
      }
    }
    const el = $('[data-al-heroe]');
    const k = a.vida / a.vidaMax;
    if (vidaAldea !== null && a.vida < vidaAldea) { el.classList.remove('golpe'); void el.offsetWidth; el.classList.add('golpe'); }
    vidaAldea = a.vida;
    $('[data-al-barra]').style.width = `${Math.round(k * 100)}%`;
    $('[data-al-rastro]').style.width = `${Math.round(k * 100)}%`;
    el.querySelector('.vp-tubo').classList.toggle('bajo', k <= 0.35);
    el.classList.toggle('peligro', k < 0.25);
    fijar($('[data-al-vida]'), a.vida);
    const b = $('[data-interactuar]');
    b.hidden = !a.accion;
    if (a.accion) {
      fijar($('[data-al-accion]'), a.accion.texto);
      const icono = a.accion.portal ? SVG_PORTAL : SVG_HABLAR;
      const ic = $('[data-al-icono]');
      if (ic.dataset.tipo !== String(!!a.accion.portal)) { ic.innerHTML = icono; ic.dataset.tipo = String(!!a.accion.portal); }
      b.classList.toggle('cerrado', !!a.accion.portal && !a.accion.abierto);
    }
    $$('[data-mudo]').forEach((x) => { x.innerHTML = juego.silenciado() ? SVG_MUDO : SVG_SONIDO; });
  }

  function pintarDiario(a) {
    if (!a) return;
    const hechas = a.diario.filter((d) => d.estado === 'hecha').length;
    fijar($('[data-di-progreso]'), a.fin ? '¡Capítulo 1 completo! Puedes seguir explorando.' : `${hechas} de ${a.total} misiones cumplidas`);
    pintarMapa(a);
    const lista = $('[data-diario-lista]');
    const firma = a.diario.map((d) => d.estado).join() + (ultimo?.pistas || []).join();
    if (lista.dataset.firma === firma) return;
    lista.dataset.firma = firma;
    lista.innerHTML = a.diario.map((d, i) => `<li class="${d.estado}"><i>${d.estado === 'hecha' ? '✓' : d.estado === 'bloqueada' ? '?' : i + 1}</i>
      <div><b>${d.estado === 'bloqueada' ? '???' : d.titulo}</b><span>${d.texto}</span></div></li>`).join('');
    const halladas = ultimo?.pistas || [];
    $('[data-pistas]').innerHTML = halladas.length
      ? halladas.filter((m) => PISTAS[m]).map((m) => `<li class="pista"><i>?</i><div><b>${PISTAS[m][0]}</b><span>${PISTAS[m][1]}</span></div></li>`).join('')
      : '<li><i>?</i><div><span>Todavía ninguna. Sigue las migas de galleta en la Banca de la Abuelita.</span></div></li>';
    // Las partes del cuento se abren al llegar a cada mundo, por el pueblo o por el cuento.
    const vistas = Math.max(ultimo?.progreso || 0, a.mundosHechos);
    $('[data-partes]').innerHTML = PARTES_CUENTO.map(([, t], i) => (i < vistas || (i === PARTES_CUENTO.length - 1 && vistas >= MUNDOS.length)
      ? `<button class="vp-parte" data-parte="${i}"><i>${i + 1}</i><span>${t}</span></button>`
      : `<div class="vp-parte cerrada"><i>${i + 1}</i><span>Termina este mundo para verla</span></div>`)).join('');
    const activa = lista.querySelector('.activa,.nueva');
    if (activa) activa.scrollIntoView({ block: 'nearest' });
    textoCalma();
  }

  /** Mapa grande: los lugares ya visitados son botones que llevan ahí. */
  function pintarMapa(a) {
    const lienzo = $('[data-mapa]');
    if (!lienzo.dataset.listo) { dibujarMapaPueblo(lienzo.getContext('2d'), lienzo.width); lienzo.dataset.listo = '1'; }
    const lugar = (q) => `left:${(((q.x + LADO_PISO / 2) / LADO_PISO) * 100).toFixed(1)}%;top:${(((q.z + LADO_PISO / 2) / LADO_PISO) * 100).toFixed(1)}%`;
    const M = a.mapa;
    $('[data-mapa-pines]').innerHTML = M.zonas.map((z) => (z.visitada
      ? `<button class="vp-pin" style="${lugar(z)}" data-viajar="${z.clave}" aria-label="Ir a ${z.nombre}">${z.nombre}</button>`
      : `<span class="vp-pin cerrado" style="${lugar(z)}" aria-label="Lugar sin descubrir">?</span>`)).join('')
      + (M.objetivo ? `<i class="vp-pin-meta" style="${lugar(M.objetivo)}" title="Tu misión"></i>` : '')
      + (M.heroe ? `<div class="vp-pin-yo vp-cara" style="${lugar(M.heroe)}" title="Estás aquí">${CARAS.matias}</div>` : '');
    fijar($('[data-mapa-nota]'), `Toca un lugar para ir directo. Botones de la Abuelita: ${a.botones} de ${a.botonesTotal}.`);
  }

  // ── Nivel y árbol de habilidades ──
  let habSel = null;
  let recien = null;
  function pintarNivel(a) {
    if (!a) return;
    const k = Math.max(0, Math.min(1, (a.xp - a.xpNivel) / Math.max(1, a.xpSiguiente - a.xpNivel)));
    $$('[data-niv-n]').forEach((el) => fijar(el, a.nivel));
    $$('[data-niv-texto]').forEach((el) => fijar(el, `Nivel ${a.nivel} · ${a.xp - a.xpNivel}/${a.xpSiguiente - a.xpNivel} XP`));
    $$('[data-niv-xp]').forEach((el) => { el.style.width = `${Math.round(k * 100)}%`; });
    $$('[data-niv-puntos]').forEach((el) => fijar(el, a.puntos > 0 ? a.puntos : ''));
  }

  function pintarArbol(a) {
    fijar($('[data-ar-puntos]'), a.puntos);
    const caja = $('[data-ramas]');
    caja.innerHTML = RAMAS.map((R) => {
      const nodos = Object.entries(HABILIDADES).filter(([, H]) => H.rama === R.clave).sort((x, y) => x[1].fila - y[1].fila);
      return `<div class="vp-rama" style="--rama:${R.color}"><div class="vp-rama-cab"><div class="vp-cara">${CARAS[R.quien]}</div><b>${R.nombre}</b><span>${R.texto}</span></div>` +
        nodos.map(([clave, H]) => {
          const n = a.aprendidas[clave] || 0;
          const abierta = !H.requiere || (a.aprendidas[H.requiere] || 0) > 0;
          const estado = n > 0 ? 'aprendida' : puedeAprender(a, clave) ? 'disponible' : abierta ? '' : 'bloqueada';
          const pips = `<div class="vp-pips">${Array.from({ length: H.max }, (_, i) => `<i class="${i < n ? 'ya' : ''}"></i>`).join('')}</div>`;
          return `<button class="vp-nodo ${estado} ${abierta && H.requiere ? 'conectado' : ''} ${habSel === clave ? 'elegido' : ''} ${recien === clave ? 'recien' : ''}" data-hab="${clave}" aria-label="${H.nombre}">
            <div class="vp-circulo">${icono(H.icono, R.color)}</div>${abierta ? '' : '<span class="vp-candado">🔒</span>'}${pips}</button>`;
        }).join('') + '</div>';
    }).join('');
    recien = null;
    const det = $('[data-ar-detalle]');
    if (!habSel) {
      det.style.removeProperty('--rama');
      det.innerHTML = '<p style="text-align:center;margin:18px 0!important">Toca una habilidad para ver qué hace.</p>';
      return;
    }
    const H = HABILIDADES[habSel];
    const R = RAMAS.find((r) => r.clave === H.rama);
    const n = a.aprendidas[habSel] || 0;
    let motivo = '';
    if (n >= H.max) motivo = '¡Al máximo!';
    else if (H.requiere && !(a.aprendidas[H.requiere] > 0)) motivo = `Primero aprende «${HABILIDADES[H.requiere].nombre}»`;
    else if (a.puntos < H.costo) motivo = `Te ${H.costo - a.puntos === 1 ? 'falta 1 punto' : `faltan ${H.costo - a.puntos} puntos`}`;
    det.style.setProperty('--rama', R.color);
    det.innerHTML = `<h3>${H.nombre}</h3><p>${H.texto}</p>
      <div class="vp-fila"><small>Nivel ${n} de ${H.max} · cuesta ${H.costo} ✦${motivo ? `<br>${motivo}` : ''}</small>
      <button class="vp-aprender" data-aprender ${puedeAprender(a, habSel) ? '' : 'disabled'}>${n ? 'Mejorar' : 'Aprender'}</button></div>`;
  }

  function pintarDificultad(clave) {
    $$('[data-dif]').forEach((b) => { b.classList.toggle('si', b.dataset.dif === clave); b.setAttribute('aria-checked', String(b.dataset.dif === clave)); });
    fijar($('[data-dif-texto]'), DIFICULTADES[clave]?.texto || '');
  }

  /** El botón grande siempre dice qué va a pasar: empezar, continuar o repetir. */
  let jugadores = 1;
  function pintarPortada(e) {
    const p = e.progreso;
    const sigue = p > 0 && p < MUNDOS.length;
    const b = $('[data-jugar]');
    b.dataset.jugar = jugadores;
    b.dataset.desde = sigue ? p : 0;
    fijar($('[data-jugar-titulo]'), sigue ? 'Continuar el cuento' : p ? 'Jugar otra vez' : 'Empezar el cuento');
    fijar($('[data-jugar-sub]'), MUNDOS[sigue ? p : 0].nombre);
    $('[data-desde-cero]').hidden = !sigue;
    $$('[data-jugadores]').forEach((x) => { const si = Number(x.dataset.jugadores) === jugadores; x.classList.toggle('si', si); x.setAttribute('aria-checked', String(si)); });
  }

  const juego = crearJuego(lienzo, { onEstado: alEstado, contenedor: raiz });
  function textoCalma() {
    raiz.classList.toggle('vp-calma', juego.calmado());
    fijar($('[data-mudo-texto]'), juego.silenciado() ? 'Sonido: no' : 'Sonido: sí');
    $$('[data-calma]').forEach((el) => { el.textContent = juego.calmado() ? 'Movimiento reducido: sí' : 'Movimiento reducido: no'; });
  }
  textoCalma();

  // Botones.
  function seguirCuento() {
    if (!avanzarCuento()) return;
    if (juego.fase() === 'charla') juego.continuar();
    else telon(() => juego.continuar());
  }

  raiz.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) {
      if (ev.target.closest('[data-dialogo]')) seguirCuento();
      return;
    }
    if (b.closest('.vp-sala-cine')) return; // el cine atiende sus propios botones
    if (b.dataset.jugar) telon(() => juego.empezar(jugadores, undefined, Number(b.dataset.desde)));
    else if (b.hasAttribute('data-desde-cero')) telon(() => juego.empezar(jugadores, undefined, 0));
    else if (b.dataset.jugadores) { jugadores = Number(b.dataset.jugadores); juego.jugadores(jugadores); pintarPortada(ultimo); }
    else if (b.hasAttribute('data-explorar')) telon(() => juego.explorar());
    else if (b.hasAttribute('data-mudo-texto')) { juego.silenciar(!juego.silenciado()); textoCalma(); }
    else if (b.hasAttribute('data-interactuar')) juego.interactuar();
    else if (b.dataset.viajar) juego.viajar(b.dataset.viajar);
    else if (b.hasAttribute('data-diario') || b.hasAttribute('data-cerrar-diario')) juego.alternarPausa();
    else if (b.hasAttribute('data-salir-aldea')) telon(() => juego.salirAldea());
    else if (b.hasAttribute('data-volver-aldea')) telon(() => juego.volverAldea());
    else if (b.hasAttribute('data-abrir-arbol')) { habSel = null; juego.arbol(true); }
    else if (b.hasAttribute('data-cerrar-arbol')) juego.arbol(false);
    else if (b.dataset.hab) { habSel = b.dataset.hab; if (ultimo) pintarArbol(ultimo.arbol); }
    else if (b.hasAttribute('data-aprender')) {
      recien = habSel; // antes de aprender: el motor repinta al avisar
      if (juego.aprender(habSel)) confeti(18); else recien = null;
    }
    else if (b.hasAttribute('data-reiniciar-arbol')) juego.reiniciarArbol();
    else if (b.dataset.dif) { juego.dificultad(b.dataset.dif); pintarDificultad(b.dataset.dif); }
    else if (b.hasAttribute('data-saltar')) { clearInterval(escribiendo); escribiendo = 0; mostrarLinea(lineas.length - 1); }
    else if (b.hasAttribute('data-continuar')) seguirCuento();
    else if (b.hasAttribute('data-ver-video') || b.hasAttribute('data-h-cine')) verParte(histActual.mundo);
    else if (b.hasAttribute('data-ver-epilogo')) verParte(PARTES_CUENTO.length - 1);
    else if (b.hasAttribute('data-pausa') || b.hasAttribute('data-seguir')) juego.alternarPausa();
    else if (b.hasAttribute('data-otra')) telon(() => juego.otra());
    else if (b.dataset.parte) verParte(Number(b.dataset.parte));
    else if (b.hasAttribute('data-salir')) location.reload();
    else if (b.hasAttribute('data-calma')) { juego.calma(!juego.calmado()); textoCalma(); }
    else if (b.hasAttribute('data-mudo')) { juego.silenciar(!juego.silenciado()); $$('[data-mudo]').forEach((x) => { x.innerHTML = juego.silenciado() ? SVG_MUDO : SVG_SONIDO; }); }
  });

  function alTecla(ev) {
    if (cineGrande.tecla(ev)) return;
    const f = juego.fase();
    const k = ev.key.toLowerCase();
    if (k === 'p' || k === 'escape') { if (['jugando', 'pausa', 'aldea', 'diario'].includes(f)) { ev.preventDefault(); juego.alternarPausa(); } return; }
    if (f === 'aldea' && (k === 'e' || k === ' ' || k === 'enter')) { ev.preventDefault(); juego.interactuar(); return; }
    if (k === ' ' || k === 'enter') {
      if (f === 'inicio') { ev.preventDefault(); $('[data-jugar]').click(); }
      else if (f === 'historia' || f === 'charla') { ev.preventDefault(); seguirCuento(); }
      else if (f === 'fin' || f === 'victoria') { ev.preventDefault(); juego.otra(); }
      return;
    }
    if (f === 'carta' && ['1', '2', '3', '4'].includes(k)) elegir(Number(k) - 1);
  }
  window.addEventListener('keydown', alTecla);
  const alOcultar = () => { if (document.hidden) juego.pausar(); };
  document.addEventListener('visibilitychange', alOcultar);

  return Object.assign(
    function desmontar() {
      window.removeEventListener('keydown', alTecla);
      document.removeEventListener('visibilitychange', alOcultar);
      clearTimeout(avisoReloj);
      clearTimeout(relojBanner);
      clearTimeout(relojDicho);
      clearInterval(escribiendo);
      cineGrande.cerrar();
      juego.destruir();
      raiz.remove();
    },
    { juego },
  );
}
