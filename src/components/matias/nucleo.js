/**
 * Núcleo de "Matías contra los gatos zombi": constantes, tablas de balance,
 * el solucionador de muelles y utilidades puras.
 *
 * No toca el DOM ni el canvas. Lo importan tanto el motor (engine.js) como
 * el pintor (dibujo.js) y la carcasa de React.
 *
 * Ver docs/JUEGO_MATIAS.md
 */

// ───────────────────────────── Utilidades ──────────────────────────────────

export const TAU = Math.PI * 2;
export const rnd = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const elegir = (lista) => lista[Math.floor(Math.random() * lista.length)];

/** Normaliza una diferencia de ángulos al rango (−π, π]. */
export function corto(a) {
  while (a > Math.PI) a -= TAU;
  while (a < -Math.PI) a += TAU;
  return a;
}

/** Interpola dos colores #rrggbb. Para apagar los restos sin saltos. */
export function mezclar(a, b, k) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - k) + ((pb >> 16) & 255) * k);
  const g = Math.round(((pa >> 8) & 255) * (1 - k) + ((pb >> 8) & 255) * k);
  const bl = Math.round((pa & 255) * (1 - k) + (pb & 255) * k);
  return `rgb(${r},${g},${bl})`;
}

// ─────────────────────────── Muelles amortiguados ───────────────────────────
//
// Toda la animación secundaria (orejas, papada, cola, inercia del cuerpo,
// squash & stretch) sale de aquí. Un muelle tiene posición, velocidad y
// objetivo; se le dan impulsos a `vel` y él solo hace el rebote y el
// sobretiro. Es lo que distingue una animación con peso de un `sin()`.

/** Paso fijo del integrador: por encima de esto se subdivide. */
const PASO_MUELLE = 1 / 120;

/** @returns {{v: number, vel: number, obj: number}} */
export function muelle(v = 0) {
  return { v, vel: 0, obj: v };
}

/**
 * Integra un muelle con paso fijo. El paso fijo importa: `dt` llega topado a
 * 50 ms y un muelle rígido integrado en un solo salto de 50 ms explota.
 */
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

// ───────────────────────── Constantes de diseño ─────────────────────────────

export const CLAVE_RECORD = 'matias.sala.v2';

/** Vida inicial y tope de Matías. Las croquetas suben el tope. */
export const VIDA_INICIAL = 100;
/** Velocidad de Matías en px/s, antes de escalar por pantalla. */
export const VEL_PUG = 158;
/** Radio de colisión de Matías, sin escalar. */
export const RADIO_PUG = 17;
/** Cadencia base de disparo en ms. */
export const CADENCIA = 430;
/** Velocidad del hueso en px/s. */
export const VEL_HUESO = 520;
/** Daño base de un hueso. */
export const DANO_HUESO = 10;
/** Invulnerabilidad tras recibir un golpe, en segundos. */
export const INVUL = 0.75;
/** Por debajo de esta magnitud del joystick se considera que está quieto. */
export const ZONA_MUERTA = 0.16;

/**
 * Gatos zombi.
 *
 * `vel` y `r` se escalan con la pantalla; `hp` y `dano` con la sala.
 * `zancada` es la amplitud del paso (cuánto estira la pata, no cada cuánto).
 * `peso` solo afecta a cómo sale despedido el cadáver.
 * `rango`/`recarga` solo los usan los que disparan.
 */
export const TIPOS = {
  corredor: {
    nombre: 'Corredor', r: 15, vel: 74, hp: 4, puntos: 10, dano: 9,
    cuerpo: '#6b9e4a', prof: '#3c5f2b', zancada: 1, peso: 1,
  },
  veloz: {
    nombre: 'Veloz', r: 12, vel: 126, hp: 3, puntos: 16, dano: 7,
    cuerpo: '#8fc25f', prof: '#4d7232', zancada: 0.8, peso: 0.7,
  },
  tirador: {
    nombre: 'Escupidor', r: 15, vel: 54, hp: 5, puntos: 24, dano: 6,
    cuerpo: '#b0a04e', prof: '#6a5c24', zancada: 1, peso: 0.9,
    rango: 250, recarga: 1750, velBala: 230, danoBala: 9,
  },
  tanque: {
    nombre: 'Tanque', r: 24, vel: 38, hp: 18, puntos: 34, dano: 17,
    cuerpo: '#587f3d', prof: '#2e4a22', zancada: 1.3, peso: 1.9,
  },
  jefe: {
    nombre: 'Jefe', r: 36, vel: 46, hp: 95, puntos: 180, dano: 24,
    cuerpo: '#7d5ba6', prof: '#3f2a58', zancada: 1.35, peso: 2.6,
    recarga: 2500, velBala: 205, danoBala: 11,
  },
};

/**
 * Cartas de mejora. Al despejar una sala se ofrecen tres al azar y se elige
 * una; son acumulables hasta `max`. `aplicar` existe solo para las que hacen
 * algo de inmediato (curar); el resto las lee el motor al disparar o al moverse.
 */
export const CARTAS = {
  multi: {
    nombre: 'Hueso extra', texto: '+1 hueso hacia el frente',
    color: '#ffc14d', icono: 'hueso', max: 4,
  },
  lateral: {
    nombre: 'Huesos laterales', texto: 'También dispara a los lados',
    color: '#58c6e8', icono: 'lados', max: 1,
  },
  trasero: {
    nombre: 'Hueso trasero', texto: 'También dispara hacia atrás',
    color: '#58c6e8', icono: 'atras', max: 1,
  },
  rebote: {
    nombre: 'Rebote', texto: 'Los huesos rebotan en los muros',
    color: '#a8e063', icono: 'rebote', max: 3,
  },
  perfora: {
    nombre: 'Perforante', texto: 'Atraviesan un gato más',
    color: '#f2ece0', icono: 'flecha', max: 3,
  },
  rafaga: {
    nombre: 'Ráfaga', texto: 'Dispara un 16 % más rápido',
    color: '#ffc14d', icono: 'rayo', max: 5,
  },
  mordida: {
    nombre: 'Mordisco', texto: '+22 % de daño',
    color: '#e4443a', icono: 'colmillo', max: 5,
  },
  patas: {
    nombre: 'Patas rápidas', texto: '+11 % de velocidad al correr',
    color: '#a8e063', icono: 'pata', max: 4,
  },
  croqueta: {
    nombre: 'Croqueta', texto: 'Cura 35 y sube 12 la vida máxima',
    color: '#ff7b6b', icono: 'croqueta', max: 9,
  },
  olfato: {
    nombre: 'Olfato', texto: 'Los huesos persiguen al gato',
    color: '#c79bf0', icono: 'olfato', max: 2,
  },
  collar: {
    nombre: 'Collar antipulgas', texto: 'Aguanta un golpe en cada sala',
    color: '#58c6e8', icono: 'escudo', max: 3,
  },
  sed: {
    nombre: 'Sed de hueso', texto: 'Recupera 4 de vida por gato',
    color: '#ff7b6b', icono: 'gota', max: 3,
  },
};

export const CLAVES_CARTAS = Object.keys(CARTAS);

/** Mejoras a cero, para empezar una partida. */
export function mejorasVacias() {
  const m = {};
  for (const k of CLAVES_CARTAS) m[k] = 0;
  return m;
}

/**
 * Tres cartas distintas que aún no estén al máximo. Si se agotan las opciones
 * (partida muy larga) se rellena con las que sí tengan hueco, y si no queda
 * ninguna se devuelve lo que haya: el motor salta el draft si viene vacío.
 */
export function repartirCartas(mejoras, cuantas = 3) {
  const disponibles = CLAVES_CARTAS.filter((k) => mejoras[k] < CARTAS[k].max);
  const sacadas = [];
  while (sacadas.length < cuantas && sacadas.length < disponibles.length) {
    const k = elegir(disponibles);
    if (!sacadas.includes(k)) sacadas.push(k);
  }
  return sacadas;
}

// ───────────────────────────── Récord ───────────────────────────────────────

export function leerRecord() {
  try {
    return parseInt(window.localStorage.getItem(CLAVE_RECORD) || '0', 10) || 0;
  } catch {
    return 0;
  }
}

export function guardarRecord(valor) {
  try {
    window.localStorage.setItem(CLAVE_RECORD, String(valor));
  } catch {
    /* modo privado o almacenamiento bloqueado: el récord solo vive esta sesión */
  }
}

// ─────────────────────── Composición de las salas ───────────────────────────

/**
 * Qué gatos salen en cada sala y cuántos. La dificultad sube por número y por
 * variedad, no solo por vida: una sala de ocho corredores se despeja sola,
 * una de dos escupidores y un tanque obliga a moverse.
 */
export function plantillaSala(n) {
  if (n % 5 === 0) {
    return { jefe: true, lista: ['jefe'], escolta: Math.min(4, 1 + Math.floor(n / 5)) };
  }
  const lista = [];
  const total = Math.min(14, 3 + Math.round(n * 1.25));
  for (let i = 0; i < total; i++) {
    const d = Math.random();
    if (n >= 7 && d < 0.16) lista.push('tanque');
    else if (n >= 3 && d < 0.42) lista.push('tirador');
    else if (n >= 2 && d < 0.66) lista.push('veloz');
    else lista.push('corredor');
  }
  return { jefe: false, lista, escolta: 0 };
}

/** Vida y daño escalados por sala. */
export function escalaSala(n) {
  return { vida: 1 + (n - 1) * 0.17, dano: 1 + (n - 1) * 0.06 };
}
