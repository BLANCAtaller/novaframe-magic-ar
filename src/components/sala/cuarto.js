/**
 * Cómo se decora el cuarto en 3D: temas completos, y pared, sillón y luz por separado.
 * Sin three ni React, para poder probarlo.
 *
 * Lo que elige el cliente es { tema, pared, acabado, todas, sillon, luz, neon, cambia }.
 * Lo que no elige (null) lo pone el tema.
 */
export const FINISHES = {
  liso: { name: { es: 'Liso', en: 'Smooth' }, tile: 'plaster', scale: 0.8 },
  textura: { name: { es: 'Textura', en: 'Textured' }, tile: 'stucco', scale: 0.55 },
  concreto: { name: { es: 'Concreto', en: 'Concrete' }, tile: 'concrete', scale: 0.5 },
  ladrillo: { name: { es: 'Ladrillo', en: 'Brick' }, tile: 'bricks2', scale: 1.05, natural: { tile: 'bricks', color: '#ffffff', swatch: '#8f4f38', gain: 1 } },
  madera: { name: { es: 'Madera', en: 'Wood' }, tile: 'slats', scale: 1.1, natural: { tile: 'slats', color: '#a5774c', swatch: '#a5774c', gain: 2.6 } },
};

export const WALLS = [
  { hex: '#ece7dc', name: { es: 'Blanco hueso', en: 'Off-white' } },
  { hex: '#d8c7ac', name: { es: 'Arena', en: 'Sand' } },
  { hex: '#b9b7b2', name: { es: 'Gris claro', en: 'Light grey' } },
  { hex: '#4b4b4d', name: { es: 'Gris carbón', en: 'Charcoal' } },
  { hex: '#9aa88f', name: { es: 'Verde salvia', en: 'Sage green' } },
  { hex: '#2f4a3d', name: { es: 'Verde bosque', en: 'Forest green' } },
  { hex: '#a9c0cf', name: { es: 'Azul cielo', en: 'Sky blue' } },
  { hex: '#24344d', name: { es: 'Azul marino', en: 'Navy blue' } },
  { hex: '#b5694a', name: { es: 'Terracota', en: 'Terracotta' } },
  { hex: '#c99a3f', name: { es: 'Mostaza', en: 'Mustard' } },
  { hex: '#d9aaa0', name: { es: 'Rosa palo', en: 'Dusty pink' } },
  { hex: '#6a2a36', name: { es: 'Vino', en: 'Burgundy' } },
];

export const FABRICS = [
  { hex: '#6d6d70', name: { es: 'Gris', en: 'Grey' } },
  { hex: '#d9cfbf', name: { es: 'Arena', en: 'Sand' } },
  { hex: '#ece8e0', name: { es: 'Blanco', en: 'White' } },
  { hex: '#2b2c30', name: { es: 'Negro', en: 'Black' } },
  { hex: '#8a5534', name: { es: 'Café', en: 'Brown' } },
  { hex: '#2f5a4a', name: { es: 'Verde botella', en: 'Bottle green' } },
  { hex: '#28566b', name: { es: 'Azul petróleo', en: 'Teal blue' } },
  { hex: '#c9973a', name: { es: 'Mostaza', en: 'Mustard' } },
  { hex: '#b7603f', name: { es: 'Terracota', en: 'Terracotta' } },
  { hex: '#d29c96', name: { es: 'Rosa', en: 'Pink' } },
  { hex: '#5d4a8a', name: { es: 'Morado', en: 'Purple' } },
];

/** Cada par: la tira del muro del cuadro y la que sale de atrás de los muebles. */
export const NEONS = {
  nova: { name: { es: 'Cian y magenta', en: 'Cyan and magenta' }, colors: ['#00c8ff', '#ff1f9e'] },
  violeta: { name: { es: 'Violeta', en: 'Violet' }, colors: ['#8a3dff', '#3a5bff'] },
  rojo: { name: { es: 'Rojo', en: 'Red' }, colors: ['#ff2a2a', '#ff6a1f'] },
  verde: { name: { es: 'Verde', en: 'Green' }, colors: ['#2dff8a', '#00b8c8'] },
  ambar: { name: { es: 'Ámbar', en: 'Amber' }, colors: ['#ffa030', '#ff5a3c'] },
};

/**
 * `luz`: cuánto pesa cada capa horneada y de qué color. `arte` por `exposure` da casi lo mismo en las cuatro:
 * el cuadro se ve igual con cualquier luz, para no engañar con sus colores.
 */
export const LIGHTS = {
  dia: { name: { es: 'Día', en: 'Day' }, view: 'dia', outside: 2.4, arte: 0.95, exposure: 0.62, luz: { dia: [1, 1, 1], focos: [0.45, 0.45, 0.45], led: [0, 0, 0], led2: [0, 0, 0] } },
  tarde: { name: { es: 'Atardecer', en: 'Sunset' }, view: 'tarde', outside: 1.35, arte: 0.83, exposure: 0.74, luz: { dia: [0.62, 0.42, 0.27], focos: [0.7, 0.66, 0.6], led: [0.1, 0.06, 0.03], led2: [0, 0, 0] } },
  noche: { name: { es: 'Noche cálida', en: 'Warm night' }, view: 'noche', outside: 1.1, arte: 0.76, exposure: 0.8, luz: { dia: [0.012, 0.018, 0.035], focos: [2, 1.9, 1.75], led: [0.75, 0.5, 0.28], led2: [0.45, 0.28, 0.15] } },
  neon: { name: { es: 'Neón', en: 'Neon' }, view: 'noche', outside: 1.1, arte: 0.65, exposure: 0.95, luz: { dia: [0.012, 0.016, 0.04], focos: [0.16, 0.15, 0.15], led: 1.15, led2: 1.6 } },
};

const WOOD_FLOOR = { tile: 'planks', scale: 0.6 };
const STONE_FLOOR = { tile: 'floor', scale: 0.42 };

export const THEMES = {
  moderno: {
    name: { es: 'Moderno gris', en: 'Modern grey' }, luz: 'dia', acabado: 'liso',
    muro: '#5f5f60', lados: '#b7b0a6', tela: '#6d6d70', acento: '#33343a', claro: '#d3c6af', tapete: '#c2b8a8', cortina: '#cfc8bc',
    piso: { ...WOOD_FLOOR, color: '#a9835c' }, madera: '#a5774c', moldura: '#dcd8d0', techo: '#dedbd4',
  },
  nordico: {
    name: { es: 'Nórdico claro', en: 'Light Nordic' }, luz: 'dia', acabado: 'liso',
    muro: '#dcd8cd', lados: '#ebe8e0', tela: '#cfc9bd', acento: '#8b9f90', claro: '#f0eadd', tapete: '#e6dfd2', cortina: '#f0ece4',
    piso: { ...WOOD_FLOOR, color: '#d2b48f' }, madera: '#cfa878', moldura: '#f3f1ec', techo: '#f1efea',
  },
  terracota: {
    name: { es: 'Cálido terracota', en: 'Warm terracotta' }, luz: 'tarde', acabado: 'textura',
    muro: '#b0745c', lados: '#e3cfb6', tela: '#dcc6a6', acento: '#7d4a3a', claro: '#f0e2cb', tapete: '#d8b995', cortina: '#e9d8bf',
    piso: { ...WOOD_FLOOR, color: '#9c6a44' }, madera: '#8a5a37', moldura: '#efe3d2', techo: '#efe6d8',
  },
  industrial: {
    name: { es: 'Industrial ladrillo', en: 'Industrial brick' }, luz: 'dia', acabado: 'ladrillo',
    muro: null, lados: '#9b9791', tela: '#7a4a2e', acento: '#2c2f33', claro: '#bcae96', tapete: '#7b766e', cortina: '#55524e',
    piso: { ...STONE_FLOOR, color: '#8d8983' }, madera: '#7a5136', moldura: '#2b2b2e', techo: '#aeaaa4', ladosAcabado: 'concreto',
  },
  noche: {
    name: { es: 'Noche elegante', en: 'Elegant night' }, luz: 'noche', acabado: 'liso',
    muro: '#2e4666', lados: '#4d5f79', tela: '#456088', acento: '#b88a3c', claro: '#dccfb8', tapete: '#6b7080', cortina: '#2d3a4e',
    piso: { ...WOOD_FLOOR, color: '#6b4a33' }, madera: '#5e402b', moldura: '#46536a', techo: '#b9bcc4',
  },
  neon: {
    name: { es: 'Neón NovaFrame', en: 'NovaFrame neon' }, luz: 'neon', acabado: 'liso', neon: 'nova', cambia: true,
    muro: '#8d8a9c', lados: '#7d7a90', tela: '#6f5fa8', acento: '#e0459f', claro: '#7fd8e6', tapete: '#8a84a3', cortina: '#6a6584',
    piso: { ...STONE_FLOOR, color: '#6f6d7a' }, madera: '#4a3d52', moldura: '#55526a', techo: '#a5a3b3',
  },
};

export const START = { tema: 'moderno', pared: null, acabado: null, todas: false, sillon: null, luz: null, neon: null, cambia: null };
/** Elegir un tema limpia lo que se cambió por separado: así el tema siempre se ve como en su muestra. */
export const themed = (tema) => ({ ...START, tema });
/** El acabado natural (tabique, madera) se pide con la palabra, no con un color. */
export const NATURAL = 'natural';

const HEX = /^#[0-9a-f]{6}$/i;
const KEY = 'novaframe-cuarto';

/** Lo guardado puede ser de una versión vieja o estar dañado: solo pasa lo que se reconoce. */
export function clean(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const one = (table, v) => (typeof v === 'string' && Object.hasOwn(table, v) ? v : null);
  const color = (v) => (HEX.test(v) ? v : null);
  return {
    tema: one(THEMES, r.tema) ?? START.tema,
    acabado: one(FINISHES, r.acabado), pared: r.pared === NATURAL ? NATURAL : color(r.pared), todas: r.todas === true,
    sillon: color(r.sillon), luz: one(LIGHTS, r.luz), neon: one(NEONS, r.neon), cambia: typeof r.cambia === 'boolean' ? r.cambia : null,
  };
}

export function readRoom() {
  try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch { return START; }
}
export function saveRoom(choice) {
  try { localStorage.setItem(KEY, JSON.stringify(choice)); } catch { /* navegación privada: se queda solo mientras está abierta */ }
}

/** Lo que de verdad está puesto, ya con lo que decide el tema. */
export function chosen(choice) {
  const theme = THEMES[choice.tema];
  const acabado = choice.acabado ?? theme.acabado;
  const natural = Boolean(FINISHES[acabado].natural);
  // Sin color elegido: el natural del acabado si lo tiene, o el del tema. Un liso nunca es "natural".
  let pared = choice.pared ?? (natural ? NATURAL : theme.muro ?? theme.lados);
  if (pared === NATURAL && !natural) pared = theme.muro ?? theme.lados;
  return {
    pared, acabado, todas: choice.todas, sillon: choice.sillon ?? theme.tela,
    luz: choice.luz ?? theme.luz, neon: choice.neon ?? theme.neon ?? 'nova', cambia: choice.cambia ?? theme.cambia ?? false,
  };
}

const rgb = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });

function wall(finish, color) {
  const { natural, tile, scale } = FINISHES[finish];
  return color === NATURAL ? { tile: natural.tile, scale, color: natural.color, gain: natural.gain } : { tile, scale, color, gain: finish === 'madera' ? 2.6 : 2 };
}

/** Oficina y cafetería reciben menos luz y dan a una ciudad muy clara: la "cámara" abre más y el cielo baja, para que no se queme. */
const ROOMS = {
  oficina: { abre: 1.45, cielo: { dia: 0.3, tarde: 0.42, noche: 0.8 } },
  cafe: { abre: 1.28, cielo: { dia: 0.36, tarde: 0.48, noche: 0.85 } },
};

/** De lo elegido a lo que pinta el cuarto: color y textura por material, peso de cada luz y paisaje. */
export function lookOf(choice, room) {
  const { abre = 1, cielo } = ROOMS[room] ?? {};
  const theme = THEMES[choice.tema];
  const c = chosen(choice);
  const muro = wall(c.acabado, c.pared);
  const light = LIGHTS[c.luz];
  const neon = NEONS[c.neon].colors.map(rgb);
  const luz = Object.fromEntries(Object.entries(light.luz).map(([k, v]) => [k, Array.isArray(v) ? v : neon[k === 'led' ? 0 : 1].map((x) => x * v)]));
  return {
    paint: {
      muro, muro2: c.todas ? muro : wall(theme.ladosAcabado ?? 'liso', theme.lados),
      tela: { color: c.sillon }, acento: { color: theme.acento }, claro: { color: theme.claro }, manta: { color: theme.acento },
      tapete: { color: theme.tapete }, cortina: { color: theme.cortina }, moldura: { color: theme.moldura }, techo: { color: theme.techo },
      piso: theme.piso, roble: { color: theme.madera }, nogal: { color: theme.madera }, madera: { color: theme.madera }, pata: { color: theme.madera },
    },
    luz, view: light.view, outside: light.outside * (cielo?.[light.view] ?? 1), exposure: light.exposure * abre, arte: light.arte / abre,
    cambia: c.luz === 'neon' && c.cambia,
  };
}
