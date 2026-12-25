/**
 * Interfaz de Villa Pug en DOM puro: HUD, historia, regalos y pantallas.
 *
 * Es la misma para la página de Next.js y para el artifact de claude.ai, así
 * que solo hay un lugar donde se cambia. `montarVillaPug(contenedor)` crea
 * todo dentro del contenedor y devuelve una función para desmontarlo.
 */

import { crearCine } from './cine.js';
import { montarCanasta, CSS_CANASTA } from './canasta-vista.js';
import { montarBoutique, CSS_BOUTIQUE } from './boutique.js';
import { crearJuego } from './motor.js';
import { CSS } from './estilo.js';
import { CSS_FUENTES } from './fuentes.js';
import { AYUDANTES, CARTAS, VIDEO_ID, MUNDOS, DIFICULTADES, CLAVES_DIFICULTAD, HABLANTES, RAMAS, HABILIDADES, puedeAprender } from './datos.js';
import { PISTAS } from './guion.js';
import { crearRetratos } from './retratos.js';
import { fotoMapa, pintarMapaIlustrado } from './mapa-vista.js';
import { htmlRamas, htmlPestanas, htmlDetalle } from './arbol-vista.js';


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

// Los de otras tierras: un color mientras llega la foto de su modelo 3D.
for (const [k, c] of Object.entries({ vela: '#c9a06a', bruma: '#8fa3bd', roble: '#8a5a34', concha: '#5fae8a', pelayo: '#f4f0e4', xochi: '#ff9ec0', izel: '#4a4550', cempa: '#fff3e0', descosido: '#120d18' })) {
  CARAS[k] = `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#f6e3c0"/><circle cx="30" cy="34" r="20" fill="${c}"/><circle cx="23" cy="32" r="3" fill="#1a1210"/><circle cx="37" cy="32" r="3" fill="#1a1210"/></svg>`;
}
for (const k of Object.keys(CARAS)) if (k !== 'narra') CARAS[k] = `<span class="vp-r3" data-r="${k}">${CARAS[k]}</span>`;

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
  ojo: '<path d="M1.8 12C5 6.6 8.300 4.600 12 4.600S19 6.600 22.200 12C19 17.400 15.700 19.400 12 19.400S5 17.400 1.800 12z"/>',
  ladrido: '<path d="M3 9.200h4.200L13 4.200v15.600l-5.800-5H3z"/><path d="M15 8.200q3.200 3.800 0 7.600l1.500 1.200q4.200-5 0-10zM18.200 5.200q5.400 6.800 0 13.600l1.500 1.200q6.400-8 0-16z"/>',
  foco: '<path fill-rule="evenodd" d="M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zm0 3.200a6.300 6.300 0 1 1 0 12.600 6.300 6.300 0 0 1 0-12.600z"/><circle cx="12" cy="12" r="3.200"/>',
  espejo: '<path d="M12 2a7 7 0 0 1 2 13.700V22h-4v-6.300A7 7 0 0 1 12 2z"/>',
  placa: '<path d="M12 1.800l3 2.700 4-.3.3 4 2.700 3-2.700 3-.3 4-4-.3-3 2.700-3-2.700-4 .3-.3-4-2.700-3 2.700-3 .3-4 4 .3z"/>',
  esquiva: '<path d="M10.500 3.500c5.800 0 9.500 3.700 9.500 8.700s-4 8.300-9 8.300c-3 0-5-1-6.500-2.700l2.700-2.200c1 1 2.200 1.500 3.800 1.500 3 0 5.200-2 5.200-4.900S14 7 10.500 7v3.300L4 5.300 10.500.500z"/>',
  ovillo: '<circle cx="11" cy="11" r="8.600"/><path d="M12 18.200c4 2.800 7 2.600 10 1.200l.6 2.200c-4 1.800-8 1.600-12-1.200z"/>',
  nudo: '<path fill-rule="evenodd" d="M7.500 6.500A5.500 5.500 0 0 1 12 9a5.500 5.500 0 1 1 0 6 5.500 5.500 0 1 1-4.500-8.500zm0 3.200a2.300 2.300 0 1 0 0 4.600 2.300 2.300 0 0 0 0-4.600zm9 0a2.300 2.300 0 1 0 0 4.600 2.300 2.300 0 0 0 0-4.600z"/>',
  vidas: '<path d="M3.500 2.800 8.800 6a11 11 0 0 1 6.400 0l5.300-3.200v9.700c0 5-3.700 8.300-8.500 8.300S3.500 17.500 3.500 12.500z"/>',
  sueter: '<path d="M8 3.200q4 2.600 8 0l6 4.300-2.800 5-2.200-1.300v9.600H7v-9.600l-2.200 1.300-2.800-5z"/>',
  olla: '<path d="M3 9.500h18V12h1.500v2.500H20.500a7 7 0 0 1-6.500 6h-4a7 7 0 0 1-6.500-6H1.500V12H3zM4.500 5.800h15v2.500h-15zM10.400 3h3.200v2.200h-3.200z"/>',
  pollo: '<path d="M14.500 2.500c4.200 0 7 2.900 7 6.600 0 4.200-3.500 6.700-7.300 6.700-1.200 0-2.300 0-3.300.8l-2.700 2.200c.3 1.700-.6 3-2 3s-2-.8-2-1.900c-1.200 0-2-.8-2-2 0-1.500 1.500-2.300 3-1.900l2.200-2.700c.8-1 .8-2 .8-3.300 0-4.200 2.300-7.500 6.300-7.500z"/>',
  te: '<path fill-rule="evenodd" d="M3 9h14v1.500h1.500a3.700 3.700 0 0 1 0 7.400h-2.200A6 6 0 0 1 11 21H9a6 6 0 0 1-6-6zm14 3.500v3.400h1.400a1.700 1.700 0 0 0 0-3.400z"/><path d="M6.800 2.500q2 2.200 0 5H8.800q2-2.800 0-5zM11.300 2.500q2 2.200 0 5h2q2-2.800 0-5z"/>',
  aguja: '<path fill-rule="evenodd" d="M21.500 2.500c1.600 1.600 1 4-1 6L5.500 21.200 2 22l.8-3.500L15.500 3.500c2-2 4.400-2.600 6-1zm-2 2c-.6-.6-1.600-.2-2.300.6s-1.200 1.700-.600 2.300 1.500.100 2.300-.600 1.200-1.700.600-2.300z"/>',
  luna: '<path d="M15.500 2.500a9.700 9.700 0 1 0 6.300 13.300A8 8 0 0 1 15.500 2.500z"/>',
  runa: '<path fill-rule="evenodd" d="M12 1.500a10.500 10.500 0 1 0 0 21 10.500 10.500 0 0 0 0-21zm0 2.600a7.900 7.900 0 1 1 0 15.800 7.900 7.900 0 0 1 0-15.800z"/><ellipse cx="12" cy="14.300" rx="3.300" ry="2.700"/><circle cx="8.200" cy="10.700" r="1.500"/><circle cx="10.700" cy="8.500" r="1.500"/><circle cx="13.300" cy="8.500" r="1.500"/><circle cx="15.800" cy="10.700" r="1.500"/>',
  levantar: '<path d="M12 2 20 10h-4.500v6h-7v-6H4z"/><rect x="5" y="18" width="14" height="3.600" rx="1.800"/>',
  regalo: '<path d="M3 7.500h18v4.200H3zM4.500 12.700h15V21h-15zM12 7c-5 0-7-1.500-6.500-3.700S9.500 1 12 7c2.500-6 6-5.900 6.500-3.700S17 7 12 7z"/>',
  trebol: '<circle cx="8" cy="8" r="4.300"/><circle cx="16" cy="8" r="4.300"/><circle cx="8" cy="15" r="4.300"/><circle cx="16" cy="15" r="4.300"/><path d="M11 12h2.200q0 6 3 9.500l-2 .800q-3-3.800-3.200-10.300z"/>',
  cachorro: '<path d="M5 3.500c2 0 3.300.8 4 1.800a10 10 0 0 1 6 0c.7-1 2-1.800 4-1.800 2.200 0 3 2.500 2.500 5-.4 2-1.300 3.300-2.300 3.700.2 5.300-3 8.600-7.200 8.600s-7.400-3.300-7.200-8.600c-1-.4-1.900-1.700-2.300-3.700-.5-2.500.3-5 2.500-5z"/>',
  manada: '<path d="M9 18.500S1.500 14 1.500 8.700A4 4 0 0 1 9 6.500a4 4 0 0 1 5-2c-2.700 2.500-3.700 7-1.700 11.200z"/><path d="M16.300 21.500s-6.300-3.800-6.300-8.200a3.400 3.400 0 0 1 6.300-1.800 3.400 3.400 0 0 1 6.200 1.800c0 4.400-6.200 8.200-6.200 8.200z"/>',
};
/** Detalles de color encima del blanco. */
const DETALLES = {
  croqueta: '<circle cx="9" cy="10" r="1.3"/><circle cx="14.5" cy="9" r="1.3"/><circle cx="12" cy="14.5" r="1.3"/>',
  olfato: '<circle cx="10" cy="10" r="4.2"/>',
  escudo: '<path d="M12 6v12c-3-1.2-5-3.8-5-7V7.8z"/>',
  corazon: '<circle cx="8.6" cy="10" r="1.6" fill="#fff"/>',
  ojo: '<circle cx="12" cy="12" r="4.600"/><circle cx="12" cy="12" r="2" fill="#2a1b2e"/>',
  foco: '<circle cx="12" cy="12" r="2.600"/>',
  espejo: '<circle cx="12" cy="9" r="4.700"/>',
  placa: '<path d="M12 7l1.500 3.200 3.500.4-2.600 2.400.700 3.500-3.100-1.700-3.100 1.700.700-3.500L7 10.600l3.500-.4z"/>',
  ovillo: '<path d="M5 8q6-3 12 2M4 12q7-3 13 3M7 4.500q7 1 10 9M5 15.500q5-1 9 3" fill="none" stroke="#2a1b2e" stroke-width="1.300"/>',
  vidas: '<circle cx="8.700" cy="12" r="1.500" fill="#2a1b2e"/><circle cx="15.300" cy="12" r="1.500" fill="#2a1b2e"/><path d="M10.800 15h2.400L12 16.600z"/>',
  sueter: '<path d="M7 12.500h10M7 16h10" stroke="#2a1b2e" stroke-width="1.600" stroke-dasharray="1.800 1.500"/>',
  regalo: '<path d="M10.600 7.500h2.800V21h-2.800z"/>',
  cachorro: '<circle cx="8.800" cy="11.500" r="1.400" fill="#2a1b2e"/><circle cx="15.200" cy="11.500" r="1.400" fill="#2a1b2e"/><ellipse cx="12" cy="15" rx="3.200" ry="2.300"/>',
};
/** Volumen de música y efectos por separado, y silencio total. */
const AJUSTE_SONIDO = `<fieldset class="vp-sonido"><legend>Sonido</legend>
  <button class="vp-boton-hud" data-mudo aria-label="Sonido"></button>
  <label><span>Música</span><input type="range" min="0" max="100" step="5" data-vol="musica"></label>
  <label><span>Efectos</span><input type="range" min="0" max="100" step="5" data-vol="efectos"></label></fieldset>`;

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
const SVG_MAPA_OSCURO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/></svg>';
const SVG_MAPA = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="#fff" fill-opacity=".25"/><path d="M9 4v14M15 6v14"/><circle cx="17.5" cy="9" r="1.6" fill="#fff"/></svg>';
const SVG_GALLETA = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#e2a95e" stroke="#1f2440" stroke-width="2"/><g fill="#5a3216"><circle cx="8.5" cy="9" r="1.7"/><circle cx="14.5" cy="8" r="1.4"/><circle cx="15.5" cy="14" r="1.8"/><circle cx="9.5" cy="15" r="1.5"/></g></svg>';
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
const PARTES_CUENTO = MUNDOS.map((m, i) => [i === MUNDOS.length - 1 ? 'epilogo' : `mundo${i + 1}`, m.nombre]);
/** Quien terminó el capítulo cuando tenía cinco mundos conserva todos sus videos. */
const CLAVE_CAPITULOS = 'villapug.capitulos.v2';

const urlVideo = (inicio) => `https://www.youtube.com/watch?v=${VIDEO_ID}&t=${inicio}s`;

/**
 * @param {HTMLElement} contenedor Con alto definido. Se llena por completo.
 * @returns {() => void} desmontar
 */
export function montarVillaPug(contenedor) {
  if (!document.getElementById('vp-estilos')) {
    const st = document.createElement('style');
    st.id = 'vp-estilos';
    st.textContent = CSS_FUENTES + CSS + CSS_CANASTA + CSS_BOUTIQUE;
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
        <div class="vp-chip vp-nivel-hud" title="Nivel"><div class="vp-insignia" data-niv-n>1</div><div class="vp-tubo xp"><i data-niv-xp></i></div></div>
        <div class="vp-chip vp-galletas" title="Galletas">${SVG_GALLETA}<b data-galletas>0</b></div></div>
      <div class="vp-huye" data-huye role="alert" hidden><b data-huye-titulo></b><span data-huye-texto></span></div>
      <button class="vp-mision" data-al-mision data-diario><span class="vp-cara" data-al-quien></span><span class="vp-mision-texto"><small data-al-num>Misión</small><b data-al-titulo></b><span data-al-texto></span></span><em data-al-progreso hidden></em></button>
      <div class="vp-abajo"><button class="vp-accion" data-interactuar hidden><span data-al-icono></span><span data-al-accion></span></button></div>
    </div>
    <div class="vp-aviso" data-aviso></div>
    <div class="vp-banner" data-banner hidden><div class="vp-rayos"></div><div class="vp-cinta"><b data-banner-titulo></b><small data-banner-sub></small></div></div>
    <div class="vp-confeti" data-confeti></div>
    <div class="vp-telon" data-telon aria-hidden="true" hidden><i></i></div>
    <div class="vp-pantalla" data-p="inicio">
      <video class="vp-fondo-video" data-fondo-video muted loop playsinline preload="none" aria-hidden="true"></video>
      <div class="vp-picado" aria-hidden="true"></div>
      <button class="vp-chip vp-boton-hud vp-mudo-inicio" data-mudo aria-label="Sonido"></button>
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
        <div class="vp-ar-cabeza"><div class="vp-ar-puntos"><b data-ar-puntos>0</b> <span data-ar-palabra>puntos</span></div>
        <div class="vp-nivelbar"><div class="vp-insignia" data-niv-n>1</div><div class="vp-col2"><small data-niv-texto>Nivel 1</small><div class="vp-tubo xp"><i data-niv-xp></i></div></div></div></div>
        <div class="vp-pestanas" role="tablist" aria-label="Ramas" data-pestanas></div>
        <div class="vp-ramas" data-ramas></div>
        <div class="vp-ar-detalle" data-ar-detalle aria-live="polite"></div>
        <div class="vp-acciones"><button class="vp-btn" data-cerrar-arbol>Listo</button><button class="vp-btn suave" data-reiniciar-arbol>Devolver todos los puntos</button></div>
        <p class="vp-nota">Liberar gatos y cumplir misiones da experiencia. Cada nivel da 1 punto. Lo aprendido se guarda en este dispositivo.</p>
      </div>
    </div>
    <div class="vp-pantalla" data-p="pausa" hidden>
      <div class="vp-panel"><h2>Pausa</h2><p data-pausa-info style="margin:0"></p>
        <div class="vp-pausa-stats"><div><b data-pa-gatos>0</b><span>gatos libres</span></div><div><b data-pa-puntos>0</b><span>puntos</span></div><div><b data-pa-dif></b><span>dificultad</span></div></div>
        <div class="vp-nivelbar"><div class="vp-insignia" data-niv-n>1</div><div class="vp-col2"><small data-niv-texto>Nivel 1</small><div class="vp-tubo xp"><i data-niv-xp></i></div></div></div>
        <p class="vp-nota">Arrastra el dedo para moverte. Quieto, disparas solo.<br>Con teclado: <span class="vp-tecla">WASD</span> Matías, <span class="vp-tecla">flechas</span> Gio, <span class="vp-tecla">P</span> pausa.</p>
        ${AJUSTE_SONIDO}
        <div class="vp-acciones"><button class="vp-btn" data-seguir>Seguir jugando</button><button class="vp-btn suave" data-calma></button><button class="vp-btn suave" data-salir>Volver al inicio</button></div></div>
    </div>
    <div class="vp-pantalla" data-p="diario" hidden>
      <div class="vp-panel">
        <h2>Diario del detective</h2>
        <p class="vp-sub" data-di-progreso></p>
        <div class="vp-nivelbar"><div class="vp-insignia" data-niv-n>1</div><div class="vp-col2"><small data-niv-texto>Nivel 1</small><div class="vp-tubo xp"><i data-niv-xp></i></div></div>
          <button class="vp-btn-arbol" data-abrir-arbol>${SVG_ARBOL}Árbol<em data-niv-puntos></em></button></div>
        ${AJUSTE_SONIDO}
        <div class="vp-locales"><button class="vp-btn rosa" data-local="boutique">Vestir a Matías y Gio</button><button class="vp-btn verde" data-local="canasta">Jugar La Canasta</button><p class="vp-nota">Tienes <b data-galletas>0</b> galletas. Se ganan con misiones, canastas y salas, o tiradas en el camino.</p></div>
        <h3 class="vp-seccion" data-mapa-titulo>Mapa de Villa Pug</h3>
        <div class="vp-mapa-lugar" data-mapa-lugar><div class="vp-mapa-marco" data-mapa-marco><div class="vp-mapa"><canvas width="1200" height="1200" data-mapa role="img" aria-label="Mapa del pueblo"></canvas><div data-mapa-pines></div></div></div></div>
        <button class="vp-btn suave vp-ver-mapa" data-mapa-grande>${SVG_MAPA_OSCURO}Ver el mapa en grande</button>
        <p class="vp-nota" data-mapa-nota></p>
        <h3 class="vp-seccion">Misiones</h3>
        <ol class="vp-diario" data-diario-lista></ol>
        <h3 class="vp-seccion">El cuento en video</h3>
        <div class="vp-partes" data-partes></div>
        <h3 class="vp-seccion">Pistas de la bruja</h3>
        <ol class="vp-diario" data-pistas></ol>
        <div class="vp-acciones"><button class="vp-btn" data-cerrar-diario>Seguir explorando</button><button class="vp-btn suave" data-regresar-pueblo hidden>Regresar a Villa Pug</button><button class="vp-btn suave" data-calma></button><button class="vp-btn suave" data-salir-aldea>Volver al inicio</button></div>
      </div>
    </div>
    <div class="vp-mapa-sala" data-mapa-sala hidden><button class="vp-btn-ico vp-cerrar-mapa" data-mapa-cerrar aria-label="Cerrar el mapa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="vp-pantalla vp-viaje" data-p="viaje" hidden><span class="vp-viaje-mapa" data-viaje-mapa></span><div><i></i><small>Rumbo a</small><b data-viaje-nombre></b><p data-viaje-dice></p></div></div>
    <div class="vp-local" data-p="local" hidden></div>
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
    alAbrir: () => juego.callar(true),
    alCerrar: () => juego.callar(false),
  });
  function verParte(i) {
    const [nombre, titulo] = PARTES_CUENTO[i];
    cineGrande.abrir({ hd: clip(`${nombre}-hd`), sd: clip(nombre), titulo });
  }
  function mostrar(cual) {
    for (const [n, el] of Object.entries(pantallas)) el.hidden = n !== cual;
    if (cual !== 'diario') agrandarMapa(false);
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
    const quien = $('[data-quien]'), voz = lineas[lineaActual]?.[0];
    quien.classList.remove('habla');
    if (ultimoCalma()) { el.textContent = texto; escribiendo = 0; juego.voz(voz); return; }
    quien.classList.add('habla');
    escribiendo = setInterval(() => {
      n += 2;
      el.textContent = texto.slice(0, n);
      // Una sílaba cada pocas letras; en los espacios y puntos se respira.
      const vocal = texto.slice(Math.max(0, n - 6), n).match(/[aeiouáéíóúü](?=[^aeiouáéíóúü]*$)/i)?.[0];
      if (n % 6 === 0 && vocal) juego.voz(voz, vocal);
      quien.classList.toggle('abre', n % 8 < 4 && /[a-záéíóúñü]/i.test(texto[n - 1] || ''));
      if (n >= texto.length) callarLinea();
    }, 22);
  }
  function callarLinea() { clearInterval(escribiendo); escribiendo = 0; $('[data-quien]').classList.remove('habla', 'abre'); }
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
    if (escribiendo) { callarLinea(); $('[data-linea]').textContent = textoCompleto; return false; }
    if (lineaActual < lineas.length - 1) { mostrarLinea(lineaActual + 1); return false; }
    return true;
  }

  let histActual = null;
  function pintarHistoria(h) {
    const firma = `${h.tipo}-${h.mundo}`;
    if (firma === firmaHistoria) return;
    firmaHistoria = firma;
    histActual = h;
    // En el pueblo se platica viendo el pueblo; el cuento lleva su ilustración.
    pantallas.historia.classList.toggle('en-pueblo', h.tipo === 'charla');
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
    ambiente(cine.querySelector('video'), clip(PARTES_CUENTO[h.mundo]?.[0] || 'mundo1'), conCine);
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
    if (VECINOS_DE[e.aldea?.tierra]) { retratar(VECINOS_DE[e.aldea.tierra]); delete VECINOS_DE[e.aldea.tierra]; }
    $$('[data-galletas]').forEach((x) => fijar(x, e.galletas));
    if (antes && e.galletas > antes.galletas && e.fase === 'aldea') { const g = $('.vp-galletas'); g.classList.remove('suma'); void g.offsetWidth; g.classList.add('suma'); }
    atenderLocal(e);
    if (e.fase === 'aldea') { pintarAldea(e.aldea); mostrar(null); banner(e.aldea.banner); }
    else if (e.fase === 'charla' && e.charla) {
      pintarHistoria({ tipo: 'charla', mundo: e.charla.id, titulo: e.charla.zona, dialogo: e.charla.lineas, parrafos: [], video: [0, 0], stats: null });
      mostrar('historia');
    } else if (e.fase === 'diario') { pintarDiario(e.aldea); mostrar('diario'); }
    else if (e.fase === 'viaje') { fijar($('[data-viaje-nombre]'), e.viaje.nombre); const vm = $('[data-viaje-mapa]'); if (vm.dataset.de !== e.viaje.clave) { vm.dataset.de = e.viaje.clave; vm.style.backgroundImage = ''; fotoMapa(e.viaje.clave, (f) => { if (vm.dataset.de === e.viaje.clave) vm.style.backgroundImage = `url(${f.src})`; }); } fijar($('[data-viaje-dice]'), DICHOS_VIAJE[e.viaje.clave]); $('[data-p="viaje"]').dataset.tierra = e.viaje.clave; mostrar('viaje'); }
    else if (e.fase === 'boutique' || e.fase === 'canasta') mostrar('local');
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
      fijar($('[data-otra-texto]'), e.control ? 'Reintentar esta sala' : deExpedicion ? 'Reintentar el portal' : 'Intentar otra vez');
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
      if (!antes.runa.lista && e.runa.lista && $('[data-banner]').hidden) aviso('¡Runa lista!');
      else if (antes.ayudantes.length < e.ayudantes.length) aviso(`¡${AYUDANTES[e.ayudantes.at(-1)]?.nombre || 'Alguien'} se une!`);
    }
  }

  // ── La tienda y la canasta: viven en su propia caja mientras dura la visita ──
  const DICHOS_VIAJE = {
    aldea: 'Huele a pan dulce. Ya casi llegan a casa.', hondo: 'Los árboles más viejos guardan los secretos más largos.',
    costa: 'Primero se oye el mar. Después se ve.', medianoche: 'Quédense cerca de las velas. Lo demás no es suyo.',
  };
  // Las fotos de los vecinos de cada tierra se toman al llegar, para no alargar el arranque.
  const VECINOS_DE = { hondo: ['vela', 'bruma', 'roble'], costa: ['concha', 'pelayo', 'xochi'], medianoche: ['izel', 'cempa', 'descosido'] };
  let local = null, localDe = '';
  function atenderLocal(e) {
    const cual = e.fase === 'boutique' || e.fase === 'canasta' ? e.fase : '';
    if (cual === localDe) return;
    local?.destruir();
    local = null;
    const venia = localDe;
    localDe = cual;
    if (venia === 'boutique') retratar(['matias', 'gio']);
    if (!cual) return;
    const caja = pantallas.local, op = { sonar: juego.sonar, calma: () => juego.calmado(), alSalir: () => juego.cerrarLocal() };
    if (cual === 'boutique') local = montarBoutique(caja, op);
    else {
      const abrir = (nivel) => {
        local?.destruir();
        local = montarCanasta(caja, { ...op, nivel, alTerminar: (r) => juego.terminarCanasta(r) });
      };
      abrir(e.nivelCanasta);
    }
  }

  // ── Mundo abierto ──
  const todosLosVideos = (() => {
    try {
      let v = window.localStorage.getItem(CLAVE_CAPITULOS);
      if (v === null) {
        const pueblo = JSON.parse(window.localStorage.getItem('villapug.aldea.v1') || 'null');
        v = Number(window.localStorage.getItem('villapug.mundo.v1')) >= 5 || (pueblo?.mision >= 11) ? '1' : '0';
        window.localStorage.setItem(CLAVE_CAPITULOS, v);
      }
      return v === '1';
    } catch { return false; }
  })();
  let firmaMision = '';
  let vidaAldea = null;
  function pintarAldea(a) {
    fijar($('[data-al-zona]'), a.zona);
    const H = $('[data-huye]');
    $('[data-hud-aldea]').classList.toggle('huyendo', !!a.persigue);
    $('[data-hud-aldea]').classList.toggle('atrapado', !!a.atrapado);
    H.hidden = !a.persigue;
    if (a.persigue) {
      fijar($('[data-huye-titulo]'), a.persigue === 've' ? 'Te vio.' : '¡CORRE!');
      fijar($('[data-huye-texto]'), a.persigue === 've' ? 'No dejes que se acerque.' : 'En la luz de una ofrenda no puede entrar.');
    }
    fijar($('[data-al-sub]'), a.fin ? (a.tierra === 'aldea' ? '¡Capítulo 1 completo!' : '¡Historia completa!') : `Misión ${Math.min(a.mision?.numero || a.total, a.total)} de ${a.total}`);
    const m = a.mision;
    const tarjeta = $('[data-al-mision]');
    tarjeta.hidden = !m;
    if (m) {
      fijar($('[data-al-num]'), m.paso === 'entregar' ? '¡Misión cumplida!' : m.paso === 'dar' ? 'Nueva misión' : 'Tu misión');
      fijar($('[data-al-titulo]'), m.titulo);
      fijar($('[data-al-texto]'), m.texto);
      const pr = $('[data-al-progreso]');
      pr.hidden = !m.progreso;
      fijar(pr, m.progreso);
      tarjeta.classList.toggle('lista', m.paso === 'entregar');
      const cq = $('[data-al-quien]');
      if (cq.dataset.de !== m.quien) { cq.dataset.de = m.quien; cq.innerHTML = CARAS[m.quien] || CARAS.narra; }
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
      b.classList.toggle('urge', !!a.accion.urge);
      const ic = $('[data-al-icono]');
      if (ic.dataset.tipo !== String(!!a.accion.portal)) { ic.innerHTML = icono; ic.dataset.tipo = String(!!a.accion.portal); }
      b.classList.toggle('cerrado', !!a.accion.portal && !a.accion.abierto);
    }
  }

  /** Íconos y barras de sonido. Solo tocan la página si algo cambió. */
  function pintarSonido() {
    const mudo = juego.silenciado();
    for (const x of $$('[data-mudo]')) {
      if (x.dataset.va === String(mudo)) continue;
      x.dataset.va = String(mudo);
      x.innerHTML = mudo ? SVG_MUDO : SVG_SONIDO;
      x.setAttribute('aria-label', mudo ? 'Activar el sonido' : 'Silenciar');
      x.setAttribute('aria-pressed', String(mudo));
    }
    for (const x of $$('[data-vol]')) {
      const v = Math.round(juego.volumen(x.dataset.vol) * 100);
      if (Number(x.value) !== v) x.value = v;
      x.style.setProperty('--va', `${v}%`);
      x.closest('fieldset').classList.toggle('mudo', mudo);
    }
  }

  function pintarDiario(a) {
    if (!a) return;
    const hechas = a.diario.filter((d) => d.estado === 'hecha').length;
    fijar($('[data-di-progreso]'), a.fin ? (a.tierra === 'aldea' ? '¡Capítulo 1 completo! Puedes seguir explorando.' : `¡Terminaste la historia de ${a.tierraNombre}!`) : `${hechas} de ${a.total} misiones cumplidas`);
    pintarMapa(a);
    const lista = $('[data-diario-lista]');
    fijar($('[data-mapa-titulo]'), `Mapa de ${a.tierraNombre}`);
    $('[data-regresar-pueblo]').hidden = a.tierra === 'aldea';
    const firma = a.tierra + a.diario.map((d) => d.estado).join() + (ultimo?.pistas || []).join();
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
    $('[data-partes]').innerHTML = PARTES_CUENTO.map(([, t], i) => (i < vistas || todosLosVideos
      ? `<button class="vp-parte" data-parte="${i}"><i>${i + 1}</i><span>${t}</span></button>`
      : `<div class="vp-parte cerrada"><i>${i + 1}</i><span>Termina este mundo para verla</span></div>`)).join('');
    const activa = lista.querySelector('.activa,.nueva');
    if (activa) activa.scrollIntoView({ block: 'nearest' });
    textoCalma();
  }

  /** Dos letreros vecinos no se enciman: se empujan hacia arriba y hacia abajo, sin salirse del mapa. */
  function separarPines(pines) {
    const M = pines.parentElement.getBoundingClientRect(), els = [...pines.querySelectorAll('.vp-pin,.vp-pin-yo,.vp-pin-meta,.vp-pin-vecino')].filter((el) => el.offsetWidth);
    if (!M.width) return;
    const zoom = M.height / pines.parentElement.offsetHeight || 1;
    const c = els.map((el) => { const r = el.getBoundingClientRect(); return { el, l: r.left, r: r.right, t: r.top, b: r.bottom, y: 0, fijo: !el.classList.contains('vp-pin') || el.classList.contains('cerrado') }; });
    for (let v = 0; v < 60; v++) {
      let quieto = true;
      for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) {
        if (c[i].fijo && c[j].fijo) continue;
        const [a, b] = c[i].t + c[i].y <= c[j].t + c[j].y ? [c[i], c[j]] : [c[j], c[i]];
        const encima = a.b + a.y + 2 - (b.t + b.y);
        if (encima <= 0.5 || a.l >= b.r || b.l >= a.r) continue;
        if (a.fijo) b.y += encima; else if (b.fijo) a.y -= encima; else { a.y -= encima / 2; b.y += encima / 2; }
        quieto = false;
      }
      for (const q of c) if (!q.fijo) q.y = Math.max(M.top + 4 - q.t, Math.min(M.bottom - 4 - q.b, q.y));
      if (quieto) break;
    }
    for (const q of c) if (Math.abs(q.y) > 0.5) q.el.style.marginTop = `${parseFloat(getComputedStyle(q.el).marginTop) + q.y / zoom}px`;
  }

  /** Mapa grande: los lugares ya visitados son botones que llevan ahí. */
  function pintarMapa(a) {
    const lienzo = $('[data-mapa]'), visto = a.tierra + a.mapa.zonas.map((z) => (z.visitada ? 1 : 0)).join('');
    if (lienzo.dataset.listo !== visto) {
      lienzo.dataset.listo = visto;
      const datos = { clave: a.tierra, nombre: a.tierraNombre, zonas: a.mapa.zonas, lado: juego.ladoMapa() }, c = lienzo.getContext('2d');
      const pinta = (foto) => { if (lienzo.dataset.listo !== visto) return; if (!foto) juego.pintarMapa(c, lienzo.width); pintarMapaIlustrado(c, lienzo.width, { ...datos, foto }); };
      if (!fotoMapa(a.tierra, pinta)) pinta(null);
      document.fonts?.load('46px Caprasimo').then(() => { const f = fotoMapa(a.tierra); if (f) pinta(f); }).catch(() => {});
    }
    const LADO_PISO = juego.ladoMapa();
    const lugar = (q) => `left:${(((q.x + LADO_PISO / 2) / LADO_PISO) * 100).toFixed(1)}%;top:${(((q.z + LADO_PISO / 2) / LADO_PISO) * 100).toFixed(1)}%`;
    const M = a.mapa, pines = $('[data-mapa-pines]');
    const firma = JSON.stringify(M);
    if (pines.dataset.firma === firma) return;
    pines.dataset.firma = firma;
    pines.innerHTML = M.zonas.map((z) => (z.visitada
      ? `<button class="vp-pin" style="${lugar(z)}" data-viajar="${z.clave}" aria-label="Ir a ${z.nombre}">${z.nombre}</button>`
      : `<span class="vp-pin cerrado" style="${lugar(z)}" aria-label="Lugar sin descubrir">?</span>`)).join('')
      + (M.vecinos || []).map((v) => `<span class="vp-pin-vecino vp-cara" style="${lugar(v)}">${CARAS[v.clave] || ''}</span>`).join('')
      + (M.objetivo ? `<i class="vp-pin-meta" style="${lugar(M.objetivo)}" title="Tu misión"></i>` : '')
      + (M.heroe ? `<div class="vp-pin-yo vp-cara" style="${lugar(M.heroe)}" title="Estás aquí">${CARAS.matias}</div>` : '');
    requestAnimationFrame(() => separarPines(pines));
    fijar($('[data-mapa-nota]'), `Toca un lugar para ir directo. ${{ Botón: 'Botones de la Abuelita', Pluma: 'Plumas doradas', Estrella: 'Estrellas de mar', Vela: 'Velas perdidas' }[a.tesoro]}: ${a.botones} de ${a.botonesTotal}.`);
  }

  /** El mapa se muda a pantalla completa y regresa a su página del diario. */
  function agrandarMapa(si) {
    const sala = $('[data-mapa-sala]'), marco = $('[data-mapa-marco]');
    if (si === !sala.hidden) return;
    if (si) sala.prepend(marco); else $('[data-mapa-lugar]').append(marco);
    sala.hidden = !si;
    const pines = $('[data-mapa-pines]');
    for (const p of pines.querySelectorAll('.vp-pin')) p.style.marginTop = '';
    requestAnimationFrame(() => {
      separarPines(pines);
      if (!si) return;
      // Se abre centrado en Matías.
      const yo = pines.querySelector('.vp-pin-yo');
      if (yo) { marco.scrollLeft = yo.offsetLeft - marco.clientWidth / 2; marco.scrollTop = yo.offsetTop - marco.clientHeight / 2; }
      $('[data-mapa-cerrar]').focus({ preventScroll: true });
    });
    if (!si) $('[data-mapa-grande]').focus({ preventScroll: true });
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

  let ramaVer = RAMAS[0].clave;
  let firmaArbol = '';
  /** Se repinta solo si algo cambió: rehacer los botones a cada rato se come los toques. */
  function pintarArbol(a) {
    if (!habSel) habSel = Object.keys(HABILIDADES).find((k) => HABILIDADES[k].rama === ramaVer && puedeAprender(a, k)) || Object.keys(HABILIDADES).find((k) => HABILIDADES[k].rama === ramaVer);
    const firma = JSON.stringify([a.aprendidas, a.puntos, habSel, ramaVer]);
    if (firma === firmaArbol) return;
    firmaArbol = firma;
    fijar($('[data-ar-puntos]'), a.puntos);
    fijar($('[data-ar-palabra]'), a.puntos === 1 ? 'punto' : 'puntos');
    $('[data-pestanas]').innerHTML = htmlPestanas(a, ramaVer, CARAS);
    $('[data-ramas]').innerHTML = htmlRamas(a, { rama: ramaVer, elegida: habSel, recien, icono });
    recien = null;
    const det = $('[data-ar-detalle]');
    det.style.setProperty('--rama', RAMAS.find((r) => r.clave === HABILIDADES[habSel].rama).color);
    det.innerHTML = htmlDetalle(a, habSel, icono);
    // Si la tarjeta tapa la habilidad elegida, se desliza lo justo.
    const nodo = $('.vp-arbolito .vp-hab.elegida');
    if (nodo?.offsetParent) {
      const N = nodo.getBoundingClientRect(), T = det.getBoundingClientRect();
      const tapa = N.left < T.right && N.right > T.left ? N.bottom + 6 - T.top : 0;
      if (tapa > 0) pantallas.arbol.scrollBy({ top: tapa, behavior: ultimoCalma() ? 'auto' : 'smooth' });
    }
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
    pintarSonido();
    $$('[data-calma]').forEach((el) => { el.textContent = juego.calmado() ? 'Movimiento reducido: sí' : 'Movimiento reducido: no'; });
  }
  textoCalma();

  // Las fotos de los personajes 3D reemplazan a los dibujos en cuanto están.
  const hojaRetratos = document.createElement('style');
  raiz.appendChild(hojaRetratos);
  const fotos = {};
  const soltarFotos = [];
  const retratar = (claves) => soltarFotos.push(crearRetratos((urls) => {
    Object.assign(fotos, urls);
    hojaRetratos.textContent = Object.entries(fotos).map(([k, u]) => k.endsWith('~') ? `.vp-quien .vp-r3[data-r="${k.slice(0, -1)}"]::after{background-image:url("${u}")}` : `.vp-r3[data-r="${k}"]{background-image:url("${u}")}.vp-r3[data-r="${k}"]>svg{display:none}`).join('');
    raiz.classList.toggle('con-retratos', Object.keys(fotos).length > 0);
  }, claves));
  retratar();

  // Botones.
  function seguirCuento() {
    if (!avanzarCuento()) return;
    if (juego.fase() === 'charla') juego.continuar();
    else telon(() => juego.continuar());
  }

  // El navegador solo deja sonar después de un toque; el iPhone además exige
  // que sea al soltar el dedo. Se intenta en todos: despertar de más no cuesta.
  const despierta = () => juego.despertar();
  for (const g of ['pointerdown', 'pointerup', 'touchend']) raiz.addEventListener(g, despierta, { passive: true });
  raiz.addEventListener('input', (ev) => {
    const v = ev.target.dataset?.vol;
    if (!v) return;
    juego.volumen(v, Number(ev.target.value) / 100);
    pintarSonido();
    if (v === 'efectos') juego.sonar('ladra');
  });
  raiz.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) {
      if (ev.target.closest('[data-dialogo]')) seguirCuento();
      return;
    }
    if (b.closest('.vp-local')) return; // la tienda y la canasta también
    if (b.closest('.vp-sala-cine')) return; // el cine atiende sus propios botones
    if (!b.hasAttribute('data-mudo') && !b.hasAttribute('data-aprender')) juego.sonar('boton');
    if (b.dataset.jugar) telon(() => juego.empezar(jugadores, undefined, Number(b.dataset.desde)));
    else if (b.hasAttribute('data-desde-cero')) telon(() => juego.empezar(jugadores, undefined, 0));
    else if (b.dataset.jugadores) { jugadores = Number(b.dataset.jugadores); juego.jugadores(jugadores); pintarPortada(ultimo); }
    else if (b.hasAttribute('data-explorar')) telon(() => juego.explorar());
    else if (b.hasAttribute('data-interactuar')) juego.interactuar();
    else if (b.dataset.viajar) { agrandarMapa(false); juego.viajar(b.dataset.viajar); }
    else if ('mapaGrande' in b.dataset) agrandarMapa(true);
    else if ('mapaCerrar' in b.dataset) agrandarMapa(false);
    else if (b.dataset.local) juego.abrirLocal(b.dataset.local);
    else if (b.hasAttribute('data-regresar-pueblo')) juego.irATierra('aldea');
    else if (b.hasAttribute('data-diario') || b.hasAttribute('data-cerrar-diario')) juego.alternarPausa();
    else if (b.hasAttribute('data-salir-aldea')) telon(() => juego.salirAldea());
    else if (b.hasAttribute('data-volver-aldea')) telon(() => juego.volverAldea());
    else if (b.hasAttribute('data-abrir-arbol')) { habSel = null; firmaArbol = ''; juego.arbol(true); }
    else if (b.hasAttribute('data-cerrar-arbol')) juego.arbol(false);
    else if (b.dataset.rama) { ramaVer = b.dataset.rama; habSel = null; pintarArbol(ultimo.arbol); }
    else if (b.dataset.hab) { habSel = b.dataset.hab; ramaVer = HABILIDADES[habSel].rama; if (ultimo) pintarArbol(ultimo.arbol); }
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
    else if (b.hasAttribute('data-mudo')) { juego.silenciar(!juego.silenciado()); pintarSonido(); }
  });

  function alTecla(ev) {
    despierta();
    if (cineGrande.tecla(ev)) return;
    const f = juego.fase();
    if (f === 'boutique' || f === 'canasta') return;
    const k = ev.key.toLowerCase();
    if (!$('[data-mapa-sala]').hidden) { if (k === 'escape') { ev.preventDefault(); ev.stopImmediatePropagation(); agrandarMapa(false); } return; }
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
      local?.destruir();
      soltarFotos.forEach((f) => f());
      juego.destruir();
      raiz.remove();
    },
    { juego },
  );
}
