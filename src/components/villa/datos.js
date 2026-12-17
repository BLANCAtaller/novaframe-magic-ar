/**
 * Datos de "Villa Pug: El Hechizo del Estambre Púrpura".
 *
 * Todo lo que se equilibra o se escribe vive aquí: personajes, enemigos,
 * mundos, regalos de la Abuelita y los textos de la historia. No hay ni una
 * llamada a three.js ni al DOM, así que se puede leer entero para entender el
 * juego sin ver cómo se pinta.
 *
 * Unidades: el mundo se mide en "metros" de juego. La arena mide
 * 2·ARENA.x de ancho por 2·ARENA.z de fondo; un pug mide ~0.9.
 */

export const TAU = Math.PI * 2;
export const rnd = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const elegir = (lista) => lista[Math.floor(Math.random() * lista.length)];
export const lerp = (a, b, k) => a + (b - a) * k;

/** Normaliza una diferencia de ángulos a (-π, π]. */
export function corto(a) {
  while (a > Math.PI) a -= TAU;
  while (a < -Math.PI) a += TAU;
  return a;
}

/** Generador pseudoaleatorio con semilla: cada sala se decora igual siempre. */
export function semilla(s) {
  let x = s >>> 0 || 1;
  return () => {
    x ^= x << 13; x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5; x >>>= 0;
    return x / 4294967296;
  };
}

// ─────────────────────────── Muelles amortiguados ───────────────────────────
// Toda la animación secundaria (orejas, cola, squash & stretch) sale de aquí.
// Paso fijo de 1/120 s: un muelle rígido integrado en un salto de 50 ms explota.

const PASO_MUELLE = 1 / 120;
export const muelle = (v = 0) => ({ v, vel: 0, obj: v });
export function resolverMuelle(m, dt, k, c) {
  let resto = dt;
  while (resto > 0) {
    const h = resto > PASO_MUELLE ? PASO_MUELLE : resto;
    resto -= h;
    m.vel += ((m.obj - m.v) * k - m.vel * c) * h;
    m.v += m.vel * h;
  }
  return m.v;
}

// ─────────────────────────────── La arena ───────────────────────────────────

/** Media arena. Vertical a propósito: el juego se piensa para el teléfono. */
export const ARENA = { x: 6.2, z: 9.2 };
/** Hueco de la puerta de salida, centrado arriba (z negativa). */
export const PUERTA = { ancho: 2.2 };

// ───────────────────────────── Los héroes ───────────────────────────────────

/**
 * Personajes jugables. Matías es el jugador 1; Gio el jugador 2 (o una aliada
 * con IA si se juega solo). Cada uno dispara algo distinto.
 */
export const HEROES = {
  matias: {
    nombre: 'Matías',
    titulo: 'el Pug Detective',
    vida: 100,
    vel: 4.3,
    radio: 0.46,
    cadencia: 0.46,      // segundos entre disparos
    proyectil: 'hueso',
    dano: 10,
    velProyectil: 12,
    color: '#e0b077',
  },
  gio: {
    nombre: 'Gio',
    titulo: 'la Gata Valiente',
    vida: 85,
    vel: 4.9,
    radio: 0.42,
    cadencia: 0.34,
    proyectil: 'ovillo',
    dano: 7,
    velProyectil: 13,
    color: '#f29a4a',
  },
};

/** Las nietas rescatadas. Al liberarlas acompañan y ayudan. */
export const AYUDANTES = {
  mona: { nombre: 'Mona', cadencia: 1.1, dano: 6, color: '#e7bd86', lazo: '#ff8fb1' },
  maya: { nombre: 'Maya', cadencia: 1.1, dano: 6, color: '#3a3330', lazo: '#ffd35c' },
};

export const INVUL = 0.8;
export const ZONA_MUERTA = 0.16;
/** Segundos juntos y quietos para cargar la Runa de las Patas. */
export const RUNA_CARGA = 1.6;
/** Gatos liberados necesarios para que la runa esté lista. */
export const RUNA_LIBERADOS = 8;
/** Distancia máxima entre los dos héroes para activar la runa. */
export const RUNA_DISTANCIA = 1.9;
/** Segundos cerca de un compañero caído para levantarlo. */
export const REVIVIR = 1.8;

// ────────────────────────────── Enemigos ────────────────────────────────────

/**
 * No son malos: están hechizados por el estambre púrpura de la bruja. Al
 * vaciarles el hechizo (`hp`) se liberan, recuperan su color y se van.
 * `pelaje` es el color que tienen cuando se liberan.
 */
export const TIPOS = {
  hechizado: {
    nombre: 'Gato hechizado', r: 0.42, vel: 1.9, hp: 22, puntos: 10, dano: 9,
    escala: 1, peso: 1,
  },
  veloz: {
    nombre: 'Gato veloz', r: 0.36, vel: 3.2, hp: 14, puntos: 16, dano: 7,
    escala: 0.85, peso: 0.7,
  },
  tejedor: {
    nombre: 'Gato tejedor', r: 0.42, vel: 1.4, hp: 26, puntos: 24, dano: 6,
    escala: 1, peso: 0.9,
    rango: 6.2, recarga: 1.9, velBala: 5.2, danoBala: 9,
  },
  gordo: {
    nombre: 'Gato ovillo', r: 0.7, vel: 1.0, hp: 80, puntos: 34, dano: 15,
    escala: 1.55, peso: 1.9,
  },
  pug: {
    nombre: 'Pug hechizado', r: 0.46, vel: 1.6, hp: 34, puntos: 28, dano: 10,
    escala: 1, peso: 1.1,
    // Los pugs rígidos del cristal: se quedan quietos y embisten.
    embiste: { cada: 2.6, vel: 8.5, dura: 0.45 },
  },
  guardian: {
    nombre: 'Gran Gato Ovillo', r: 1.15, vel: 0.95, hp: 420, puntos: 180, dano: 18,
    escala: 2.5, peso: 3, jefe: true,
    recarga: 2.4, velBala: 4.6, danoBala: 10, rafaga: 10,
  },
  bruja: {
    nombre: 'La Bruja del Estambre', r: 1.0, vel: 1.3, hp: 900, puntos: 600, dano: 20,
    escala: 1, peso: 3, jefe: true,
    recarga: 1.7, velBala: 5, danoBala: 11, rafaga: 14,
  },
};

/** Colores que recuperan los gatos al quedar libres. */
export const PELAJES = [
  { base: '#f2a04c', raya: '#c56a22' },   // naranja atigrado, como Gio
  { base: '#9a9aa3', raya: '#6c6c76' },   // gris
  { base: '#f4efe6', raya: '#d8cdbd' },   // blanco
  { base: '#3b3433', raya: '#211d1c' },   // negro
  { base: '#d9b48a', raya: '#a8825a' },   // crema
];

// ─────────────────────────── Los cinco mundos ───────────────────────────────

/**
 * Capítulo 1. Cada mundo es una escena del video "Villa Pug: Un Cuento Mágico".
 * `video` son los segundos de inicio y fin de esa parte del video, sacados de
 * la transcripción con tiempos.
 */
export const VIDEO_ID = 'uhutFf_yuTA';

export const MUNDOS = [
  {
    clave: 'plaza',
    nombre: 'La Plaza de Villa Pug',
    salas: 3,
    jefe: 'guardian',
    cautiva: null,
    tipos: ['hechizado', 'hechizado', 'veloz'],
    video: [0, 136],
    historia: [
      'La banca de la abuelita está vacía.',
      'Alguien dejó hilos púrpuras por toda la plaza… y los gatos del barrio ya no son los mismos: tienen los ojos brillando y el estambre enredado en las patas.',
      'El detective Matías olfatea una pista. Desde una rama, una gatita naranja muy valiente le maúlla: es Gio, y no piensa dejarlo solo.',
    ],
    cierre: 'Del Gran Gato Ovillo cae un mensaje tejido: «Mientras la Abuela Pug teje mi bufanda mágica, sus nietas caen en mi trampa de estambre».',
  },
  {
    clave: 'bosque',
    nombre: 'El Bosque Peligroso',
    salas: 3,
    jefe: 'guardian',
    cautiva: 'mona',
    tipos: ['hechizado', 'veloz', 'tejedor'],
    video: [136, 272],
    historia: [
      '«¡Oh, no! ¡Mis pobres nietas!» La Abuelita seca sus lágrimas y recuerda que sus agujas de tejer son fuertes.',
      'Con ellas abre el candado del portal. «Es hora de enseñarle modales a esa bruja.»',
      'El portal los lanza a un bosque oscuro y lleno de peligros. «No se separen. Síganme.»',
    ],
    cierre: '¡Mona está libre! Corre a abrazar a Matías y a Gio, y desde ahora los acompaña.',
  },
  {
    clave: 'raices',
    nombre: 'La Cabaña de Raíces',
    salas: 3,
    jefe: 'guardian',
    cautiva: null,
    tipos: ['tejedor', 'veloz', 'gordo'],
    video: [272, 338],
    historia: [
      'La puerta de la cabaña no estaba cerrada con llave, sino con raíces.',
      '«Alto. La fuerza bruta no sirve. Necesitamos magia antigua.»',
      'En el suelo brillan runas. Son un acertijo de energía: la vida del bosque vive en estas raíces.',
    ],
    cierre: 'Las raíces se aflojan. Dentro de la cabaña, un cristal mágico late con luz púrpura.',
  },
  {
    clave: 'cristal',
    nombre: 'El Cristal y el Portal',
    salas: 3,
    jefe: 'guardian',
    cautiva: 'maya',
    tipos: ['pug', 'tejedor', 'veloz', 'pug'],
    video: [338, 486],
    historia: [
      '«La energía del portal se intensifica. ¡Debemos darnos prisa!»',
      'Entre el humo, el detective Matías descubre algo peculiar: unos pugs que se mueven rígidos… y cuya sonrisa no llega a los ojos.',
      'Algo anda terriblemente mal. Maya está atrapada al otro lado del cristal.',
    ],
    cierre: '¡Maya está libre! Ya son cuatro… y la bruja lo sabe.',
  },
  {
    clave: 'guarida',
    nombre: 'La Guarida de la Bruja',
    salas: 2,
    jefe: 'bruja',
    cautiva: null,
    tipos: ['tejedor', 'gordo', 'pug', 'veloz'],
    video: [486, 520],
    historia: [
      '«¡A mí nadie me encierra!» La Bruja del Estambre los espera rodeada de hilos.',
      'Ninguna herramienta sirve contra su hechizo… pero en el suelo hay una runa.',
      'Matías y Gio lo entienden a la vez: tienen que juntar sus patas.',
    ],
    cierre: 'Al juntar sus patas, la runa estalló en luz y la jaula se deshizo. Villa Pug vuelve a ser Villa Pug.',
  },
];

/** Total de salas del capítulo, contando las de jefe. */
export const SALAS_TOTALES = MUNDOS.reduce((n, m) => n + m.salas + 1, 0);

/** Qué gatos salen en una sala normal. Sube por número y variedad. */
export function plantillaSala(mundo, salaEnMundo, indiceGlobal) {
  const M = MUNDOS[mundo];
  const total = Math.min(13, 4 + Math.round(indiceGlobal * 0.75) + salaEnMundo);
  const lista = [];
  for (let i = 0; i < total; i++) lista.push(elegir(M.tipos));
  return lista;
}

/** Escolta del jefe de cada mundo. */
export function escoltaJefe(mundo) {
  const M = MUNDOS[mundo];
  return Array.from({ length: 2 + mundo }, () => elegir(M.tipos));
}

/** Vida y daño escalados por sala. */
export function escalaSala(indiceGlobal) {
  return { vida: 1 + indiceGlobal * 0.11, dano: 1 + indiceGlobal * 0.05 };
}

// ───────────────────────── Regalos de la Abuelita ───────────────────────────

/**
 * Al despejar una sala, la Abuelita teje tres regalos y se elige uno. Se
 * acumulan para el resto de la partida. Afectan a los dos héroes.
 */
export const CARTAS = {
  multi: { nombre: 'Doble disparo', texto: '+1 proyectil hacia el frente', color: '#ffc14d', icono: 'hueso', max: 4 },
  lateral: { nombre: 'A los lados', texto: 'También disparan a los costados', color: '#58c6e8', icono: 'lados', max: 1 },
  trasero: { nombre: 'Cola de ojo', texto: 'También disparan hacia atrás', color: '#58c6e8', icono: 'atras', max: 1 },
  rebote: { nombre: 'Rebote', texto: 'Los disparos rebotan en los muros', color: '#a8e063', icono: 'rebote', max: 3 },
  perfora: { nombre: 'Aguja fina', texto: 'Atraviesan a un gato más', color: '#f2ece0', icono: 'flecha', max: 3 },
  rafaga: { nombre: 'Patitas veloces', texto: 'Disparan un 16 % más rápido', color: '#ffc14d', icono: 'rayo', max: 5 },
  mordida: { nombre: 'Mordisco', texto: '+22 % de daño', color: '#ff7b6b', icono: 'colmillo', max: 5 },
  patas: { nombre: 'Zapatitos', texto: '+11 % de velocidad', color: '#a8e063', icono: 'pata', max: 4 },
  croqueta: { nombre: 'Croquetas', texto: 'Curan 35 y suben 12 la vida máxima', color: '#ff7b6b', icono: 'croqueta', max: 9 },
  olfato: { nombre: 'Olfato de detective', texto: 'Los disparos persiguen al gato', color: '#c79bf0', icono: 'olfato', max: 2 },
  bufanda: { nombre: 'Bufanda mágica', texto: 'Aguanta un golpe en cada sala', color: '#58c6e8', icono: 'escudo', max: 3 },
  abrazo: { nombre: 'Abrazo', texto: 'Recuperan 3 de vida por gato liberado', color: '#ff9fc0', icono: 'corazon', max: 3 },
};

export const CLAVES_CARTAS = Object.keys(CARTAS);

export function mejorasVacias() {
  const m = {};
  for (const k of CLAVES_CARTAS) m[k] = 0;
  return m;
}

export function repartirCartas(mejoras, cuantas = 3) {
  const disponibles = CLAVES_CARTAS.filter((k) => mejoras[k] < CARTAS[k].max);
  const sacadas = [];
  while (sacadas.length < cuantas && sacadas.length < disponibles.length) {
    const k = elegir(disponibles);
    if (!sacadas.includes(k)) sacadas.push(k);
  }
  return sacadas;
}

// ──────────────────────────────── Récord ────────────────────────────────────

const CLAVE_RECORD = 'villapug.record.v1';
const CLAVE_PROGRESO = 'villapug.mundo.v1';

export function leerRecord() {
  try { return parseInt(window.localStorage.getItem(CLAVE_RECORD) || '0', 10) || 0; } catch { return 0; }
}
export function guardarRecord(v) {
  try { window.localStorage.setItem(CLAVE_RECORD, String(v)); } catch { /* sin almacenamiento */ }
}
/** Mundo más lejano al que se ha llegado, para poder ver sus partes del video. */
export function leerProgreso() {
  try { return parseInt(window.localStorage.getItem(CLAVE_PROGRESO) || '0', 10) || 0; } catch { return 0; }
}
export function guardarProgreso(v) {
  try {
    if (v > leerProgreso()) window.localStorage.setItem(CLAVE_PROGRESO, String(v));
  } catch { /* sin almacenamiento */ }
}
