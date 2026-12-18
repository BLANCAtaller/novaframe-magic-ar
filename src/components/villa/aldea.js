/**
 * Mundo abierto de Villa Pug: el pueblo que se explora entre aventuras.
 *
 * Solo simula (no dibuja): mapa, vecinos, misiones encadenadas, objetos que
 * se recogen, gatos hechizados que andan sueltos y un combate ligero con la
 * misma regla de siempre (quieto, Matías dispara solo). Los portales llevan a
 * los mundos de combate del motor; al volver, la misión avanza.
 *
 * El progreso se guarda en localStorage (`villapug.aldea.v1`).
 */

import { clamp, TAU, semilla, MUNDOS } from './datos.js';

/** Medio ancho y medio fondo del pueblo. */
export const ALDEA = { x: 34, z: 34 };
const CLAVE_ALDEA = 'villapug.aldea.v1';
const R_HEROE = 0.42;
const R_GATO = 0.4;
const DISTANCIA_HABLAR = 2.3;

// ───────────────────────────── Mapa ─────────────────────────────────────────

export const ZONAS_ALDEA = [
  { clave: 'plaza', nombre: 'Plaza de Villa Pug', x: 0, z: 0, r: 9 },
  { clave: 'casa', nombre: 'Casa de la Abuelita', x: -17, z: 14, r: 8 },
  { clave: 'callejon', nombre: 'El Callejón', x: 24, z: 2, r: 9 },
  { clave: 'bosque', nombre: 'Orilla del Bosque', x: 0, z: -26, r: 11 },
  { clave: 'raices', nombre: 'Camino de Raíces', x: -25, z: -20, r: 9 },
  { clave: 'cristal', nombre: 'Colina de Cristal', x: 25, z: -24, r: 9 },
  { clave: 'guarida', nombre: 'Pantano Púrpura', x: 23, z: 25, r: 9 },
];
const CAMPO = { clave: 'campo', nombre: 'Campos de Villa Pug' };

export function zonaAldea(x, z) {
  let mejor = null;
  let dm = Infinity;
  for (const Z of ZONAS_ALDEA) {
    const d = Math.hypot(x - Z.x, z - Z.z) / Z.r;
    if (d < 1 && d < dm) { dm = d; mejor = Z; }
  }
  return mejor || CAMPO;
}

/** Caminos de tierra: de la plaza a cada rincón. */
export const CAMINOS_ALDEA = [
  [[0, 0], [-8, 7], [-15, 12]],
  [[0, 0], [9, 1], [18, 2], [31, 2]],
  [[0, 0], [0, -12], [0, -27]],
  [[0, -12], [-12, -16], [-24, -21]],
  [[0, -12], [12, -18], [25, -25]],
  [[0, 0], [8, 10], [16, 19], [22, 26]],
  [[0, 0], [5, -6], [9, -12]],
];

/** Portales a los mundos de combate. */
export const PORTALES_ALDEA = [
  { mundo: 0, x: 9.5, z: -13.5 },
  { mundo: 1, x: 0, z: -30 },
  { mundo: 2, x: -27, z: -23 },
  { mundo: 3, x: 28, z: -28 },
  { mundo: 4, x: 25.5, z: 29 },
];

/** Vecinos. `aparece` decide si ya están en el pueblo. */
export const VECINOS = {
  abuelita: { x: -13.5, z: 15.5, mira: -2.2 },
  chopper: { x: -11.2, z: 12.8, mira: -2.6 },
  topper: { x: -9.8, z: 14.2, mira: -2.4 },
  darwin: { x: 0.2, z: 4.3, mira: -1.6 },
  chuy: { x: -4.2, z: -19.5, mira: 0.4 },
  jesus: { x: 3.6, z: -19.8, mira: -0.4 },
  maya: { x: -15.8, z: 18.6, mira: -1.6 },
};

/** Nombres para los avisos ("Vuelve con…"). */
const NOMBRES_VECINOS = {
  abuelita: 'la Abuelita Mona', chopper: 'Chopper', topper: 'Topper', darwin: 'Darwin',
  chuy: 'Chuy', jesus: 'Jesús', maya: 'Maya',
};

function distSeg(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const k = clamp(((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz || 1), 0, 1);
  return Math.hypot(px - (ax + vx * k), pz - (az + vz * k));
}
function cercaDeCamino(x, z, margen) {
  for (const c of CAMINOS_ALDEA) {
    for (let i = 0; i < c.length - 1; i++) {
      if (distSeg(x, z, c[i][0], c[i][1], c[i + 1][0], c[i + 1][1]) < margen) return true;
    }
  }
  return false;
}

/** Objetos que se recogen en las misiones. */
export const OBJETOS_ALDEA = {
  ovillo: [[-6, 9], [14, 14], [-9, -8], [27, 10], [-28, 3], [6, 19]].map(([x, z], i) => ({ id: `ov${i}`, x, z, color: ['#ff8fb1', '#7fd8ff', '#ffd35c', '#9be07a', '#c99bff', '#ff9a3d'][i] })),
  huella: [[19, -5.5], [16, -8.5], [13.5, -10.5], [11.5, -12]].map(([x, z], i) => ({ id: `hu${i}`, x, z, rot: Math.atan2(-2.5, -2.5) + i * 0.15 })),
  hongo: [[-8, -21], [7, -24], [-14, -29], [15, -20], [3, -32.5]].map(([x, z], i) => ({ id: `ho${i}`, x, z })),
};

/**
 * Decoración del pueblo, la misma para la simulación (choques) y la escena.
 * Cada pieza: { tipo, x, z, r (radio de choque, 0 si se atraviesa), rot, tam, … }.
 */
function construirDecorAldea() {
  const al = semilla(20240611);
  const lista = [];
  const libre = (x, z, r) =>
    Math.abs(x) < ALDEA.x - 1 && Math.abs(z) < ALDEA.z - 1 &&
    !lista.some((o) => Math.hypot(o.x - x, o.z - z) < (o.r || 0.6) + r + 0.4) &&
    !PORTALES_ALDEA.some((p) => Math.hypot(p.x - x, p.z - z) < r + 2.6) &&
    !Object.values(VECINOS).some((v) => Math.hypot(v.x - x, v.z - z) < r + 1.6) &&
    !Object.values(OBJETOS_ALDEA).flat().some((o) => Math.hypot(o.x - x, o.z - z) < r + 1.2);
  const poner = (o) => { lista.push({ rot: 0, tam: 1, ...o }); };

  // Plaza: fuente al centro, bancas y faroles alrededor.
  poner({ tipo: 'fuente', x: 0, z: 0, r: 1.7 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + TAU / 8;
    poner({ tipo: 'banca', x: Math.cos(a) * 4.6, z: Math.sin(a) * 4.6, r: 0.6, rot: -a + Math.PI / 2 });
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    poner({ tipo: 'farol', x: Math.cos(a) * 7.4, z: Math.sin(a) * 7.4, r: 0.3 });
  }
  // Casitas alrededor de la plaza, sin tapar los caminos.
  const colores = [['#ffe1b8', '#e0583c'], ['#ffd6e6', '#7b5ce0'], ['#d9f1ff', '#3a8fd8'], ['#fff2c2', '#e89a2c'], ['#e5ffd9', '#4caf6a'], ['#ffe0d0', '#c2456f']];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    const x = Math.cos(a) * 12.5, z = Math.sin(a) * 12.5;
    if (cercaDeCamino(x, z, 3.2) || !libre(x, z, 1.9)) continue;
    const [pared, techo] = colores[i % colores.length];
    poner({ tipo: 'casa', x, z, r: 1.9, rot: -a - Math.PI / 2, color: pared, techo });
  }
  // Casa de la Abuelita (cabaña) con su jardín.
  poner({ tipo: 'cabana', x: -18.5, z: 13, r: 2.4, rot: 0.6 });
  for (const [x, z] of [[-22, 17], [-21, 9], [-15, 20], [-24, 12]]) poner({ tipo: 'arbol', x, z, r: 0.9, tam: 1 + al() * 0.3 });
  // El Callejón: dos filas de casas con la calle en medio.
  for (let x = 17; x <= 31; x += 4.2) {
    poner({ tipo: 'casa', x, z: -3.4, r: 1.8, rot: 0, color: colores[Math.floor(x) % 6][0], techo: '#8a5a9a' });
    poner({ tipo: 'casa', x: x + 2, z: 7.4, r: 1.8, rot: Math.PI, color: colores[(Math.floor(x) + 3) % 6][0], techo: '#6a4a8a' });
  }
  for (let x = 18; x <= 31; x += 6) poner({ tipo: 'farol', x, z: 2 + (x % 12 ? 2.6 : -2.4), r: 0.3 });
  // Bosque al norte: pinos espesos con un claro para el portal.
  for (let i = 0; i < 420 && lista.filter((o) => o.tipo === 'pino').length < 95; i++) {
    const x = (al() * 2 - 1) * (ALDEA.x - 1.5);
    const z = -17 - al() * (ALDEA.z - 18.5);
    if (cercaDeCamino(x, z, 2.4) || !libre(x, z, 0.9)) continue;
    poner({ tipo: 'pino', x, z, r: 0.8, tam: 0.9 + al() * 0.6 });
  }
  for (let i = 0; i < 40; i++) {
    const x = (al() * 2 - 1) * 20, z = -16 - al() * 16;
    if (!libre(x, z, 0.3)) continue;
    poner({ tipo: 'hongo', x, z, r: 0, tam: 0.6 + al() * 0.6, color: al() < 0.5 ? '#e84b4b' : '#4bc8e8', brillo: 0.6 });
  }
  // Camino de Raíces: árboles oscuros y rocas.
  for (let i = 0; i < 60; i++) {
    const x = -16 - al() * 17, z = -9 - al() * 20;
    if (cercaDeCamino(x, z, 2.2) || !libre(x, z, 0.9)) continue;
    poner(al() < 0.6 ? { tipo: 'arbol', x, z, r: 0.9, tam: 1 + al() * 0.5, verde: '#3f6e3a' } : { tipo: 'roca', x, z, r: 0.8, tam: 0.8 + al() * 0.7 });
  }
  poner({ tipo: 'caldero', x: -22, z: -16, r: 0.7 });
  // Colina de Cristal.
  for (let i = 0; i < 40; i++) {
    const x = 15 + al() * 18, z = -12 - al() * 20;
    if (cercaDeCamino(x, z, 2.2) || !libre(x, z, 0.8)) continue;
    poner(al() < 0.55 ? { tipo: 'cristal', x, z, r: 0.7, tam: 0.7 + al() * 0.8, color: al() < 0.5 ? '#a9b8ff' : '#e0a9ff' } : { tipo: 'roca', x, z, r: 0.7, tam: 0.7 + al() * 0.5, color: '#7d7aa0' });
  }
  // Pantano Púrpura.
  for (let i = 0; i < 40; i++) {
    const x = 13 + al() * 20, z = 15 + al() * 18;
    if (cercaDeCamino(x, z, 2.2) || !libre(x, z, 0.6)) continue;
    poner(al() < 0.55 ? { tipo: 'hongo', x, z, r: 0, tam: 0.8 + al() * 0.9, color: '#b04cff', brillo: 1 } : { tipo: 'roca', x, z, r: 0.7, tam: 0.7 + al() * 0.6, color: '#6a5a7a' });
  }
  poner({ tipo: 'jaula', x: 29, z: 23, r: 0.9 });
  // Campos: árboles sueltos.
  for (let i = 0; i < 160 && lista.filter((o) => o.tipo === 'arbol').length < 80; i++) {
    const x = (al() * 2 - 1) * (ALDEA.x - 2), z = (al() * 2 - 1) * (ALDEA.z - 2);
    if (z < -16 || Math.hypot(x, z) < 15 || cercaDeCamino(x, z, 2.6) || !libre(x, z, 0.9)) continue;
    if (zonaAldea(x, z).clave !== 'campo') continue;
    poner({ tipo: 'arbol', x, z, r: 0.9, tam: 0.9 + al() * 0.5 });
  }
  // Borde: una fila de pinos que cierra el pueblo.
  for (let k = -ALDEA.x; k <= ALDEA.x; k += 2.6) {
    for (const [x, z] of [[k, -ALDEA.z], [k, ALDEA.z], [-ALDEA.x, k], [ALDEA.x, k]]) {
      poner({ tipo: 'pino', x: x + (al() - 0.5), z: z + (al() - 0.5), r: 0, tam: 1.2 + al() * 0.5, borde: true });
    }
  }
  return lista;
}
export const DECOR_ALDEA = construirDecorAldea();
const CHOQUES = DECOR_ALDEA.filter((o) => o.r > 0);

// ───────────────────────────── Misiones ─────────────────────────────────────

/**
 * Cadena de misiones. Tipos: hablar · recoger (objeto, meta) · liberar (zona,
 * meta) · expedicion (mundo). `da` es quien la ofrece ('auto' si empieza sola)
 * y `entrega` a quién se le reporta (null: se cumple al terminar el objetivo).
 */
export const MISIONES = [
  {
    clave: 'bienvenida', titulo: 'La banca vacía', tipo: 'hablar', da: 'chopper', xp: 30,
    texto: 'Habla con los gemelos junto a la casa de la Abuelita',
    dar: [
      ['chopper', '¡Alcalde Detective! La Banca de la Abuelita está vacía. ¡Solo dejó una bufanda a medio terminar!'],
      ['matias', '¿Y ese rastro de migas de galleta que sale de tu boca, Chopper?'],
      ['topper', '¡No fuimos nosotros! Solo encontramos las galletas que dejó. …Bueno, nos comimos dos.'],
      ['gio', '¡Miau! Y hay hilos púrpura por todo el pueblo. Esto huele a hechizo.'],
      ['matias', 'Un caso para el Alcalde Detective. Lo vamos a resolver.'],
    ],
  },
  {
    clave: 'ovillos', titulo: 'La bufanda a medio terminar', tipo: 'recoger', objeto: 'ovillo', meta: 6, da: 'topper', entrega: 'topper', xp: 90,
    texto: 'Recoge los ovillos de la Abuelita que el viento regó por el pueblo',
    dar: [
      ['topper', 'El viento regó los ovillos de la bufanda por todo el pueblo. Si los juntamos, la Abuelita podrá terminarla cuando vuelva.'],
      ['gio', '¡Yo los huelo desde aquí! Hay uno cerca de la plaza.'],
    ],
    entregar: [
      ['topper', '¡Todos! Los guardo en la canasta de la Abuelita.'],
      ['chopper', 'Darwin, el chef de la plaza, estaba muy enojado esta mañana. Pregúntenle.'],
    ],
  },
  {
    clave: 'callejon', titulo: 'Ojos púrpura', tipo: 'liberar', zona: 'callejon', meta: 5, da: 'darwin', entrega: 'darwin', xp: 120,
    texto: 'Libera a los gatos hechizados del Callejón',
    dar: [
      ['darwin', '¡Unos gatos con los ojos púrpura se llevaron mi bandeja de galletas! Se escondieron en el Callejón.'],
      ['darwin', 'Tienen estambre enredado en las patas. Eso no es normal, ni siquiera para un gato.'],
      ['matias', 'Un hueso bien lanzado rompe el estambre. Ahorita volvemos, Darwin.'],
    ],
    entregar: [
      ['darwin', '¡Volvieron a ser ellos! Me contaron que una señora con sombrero picudo les dio galletas… y luego el hechizo.'],
      ['darwin', 'Dejó huellas púrpura detrás de las casas del Callejón. ¡Síguelas, detective!'],
    ],
  },
  {
    clave: 'huellas', titulo: 'Huellas púrpura', tipo: 'recoger', objeto: 'huella', meta: 4, da: 'auto', entrega: null, xp: 80,
    texto: 'Sigue las huellas con la lupa del detective',
    fin: [
      ['matias', 'Las huellas terminan aquí… ¡en un portal tejido con estambre!'],
      ['gio', 'Del otro lado se ve la Banca de la Abuelita, rodeada de gatos hechizados.'],
    ],
  },
  {
    clave: 'exp1', titulo: 'La Banca de la Abuelita', tipo: 'expedicion', mundo: 0, da: 'auto', entrega: 'chopper', xp: 200,
    texto: 'Entra al portal y libera la Banca de la Abuelita',
    entregar: [
      ['chopper', '¿Un hilo de lana púrpura en una rama espinosa? ¡Es el favorito de la Abuelita!'],
      ['matias', 'El rastro va al Bosque de los Susurros. Su portal acaba de encenderse.'],
    ],
  },
  {
    clave: 'exp2', titulo: 'El Bosque de los Susurros', tipo: 'expedicion', mundo: 1, da: 'chopper', entrega: 'chuy', xp: 250,
    texto: 'Cruza el portal del bosque y sigue el hilo de lana',
    dar: [['topper', 'Nosotros vamos detrás de ustedes. ¡Somos expertos en encontrar grietas!']],
    entregar: [
      ['chuy', 'Gracias por acompañarnos en el claro. Esa cabaña tejida de lana… huele a galletas, pero me da escalofríos.'],
      ['jesus', 'Antes de entrar, hablen conmigo. Sé cómo debilitar una trampa de estambre.'],
    ],
  },
  {
    clave: 'hongos', titulo: 'Luz del bosque', tipo: 'recoger', objeto: 'hongo', meta: 5, da: 'jesus', entrega: 'jesus', xp: 150,
    texto: 'Busca los hongos luminosos en la orilla del bosque',
    dar: [
      ['jesus', 'Los hongos que brillan tienen una luz que afloja el estambre de la bruja.'],
      ['jesus', 'Tráiganme cinco y abriré el camino de raíces que lleva a la cabaña.'],
    ],
    entregar: [
      ['jesus', '¡Qué bonitos! Mira cómo se encendió el portal del Camino de Raíces.'],
      ['narra', 'Desde la cabaña de lana se escucha un tarareo conocido. ¿La Abuelita?'],
    ],
  },
  {
    clave: 'exp3', titulo: 'La Cabaña de Lana', tipo: 'expedicion', mundo: 2, da: 'auto', entrega: 'abuelita', xp: 280,
    texto: 'Entra a la cabaña, rescata a la Abuelita y libera a los gemelos de la red',
    entregar: [
      ['abuelita', '¡Mis niños! Sabía que vendrían. Mis agujas no son solo para bufandas.'],
      ['abuelita', 'Pero esa bruja se volvió cuervo y la cabaña nos mandó lejos… ¡y Topper se perdió en la niebla!'],
    ],
  },
  {
    clave: 'exp4', titulo: 'El Bosque Lejano', tipo: 'expedicion', mundo: 3, da: 'auto', entrega: 'abuelita', xp: 320,
    texto: 'Cruza el portal de la Colina de Cristal y encuentra a Topper',
    entregar: [
      ['topper', '¡Unas sombras con nuestra cara me rodearon! ¡Daban mucho miedo!'],
      ['abuelita', 'Para volver del todo hay que regresar a la cabaña de la bruja. Raíces, runas… y su caldero.'],
    ],
  },
  {
    clave: 'bosque', titulo: 'Bosque libre', tipo: 'liberar', zona: 'bosque', meta: 8, da: 'maya', entrega: 'maya', xp: 200,
    texto: 'Libera a los gatos que rondan la orilla del bosque',
    dar: [
      ['maya', 'Antes de ir por el caldero, hay gatos hechizados rondando el bosque. No los dejemos así.'],
      ['gio', 'Yo te cubro, Matías. ¡Miau!'],
    ],
    entregar: [
      ['maya', 'El bosque ya está tranquilo. El Pantano Púrpura brilla más que nunca: ahí está el caldero de la bruja.'],
    ],
  },
  {
    clave: 'exp5', titulo: 'La Puerta de Raíces y el Caldero', tipo: 'expedicion', mundo: 4, da: 'auto', entrega: 'abuelita', xp: 500,
    texto: 'Abre la puerta de raíces y teje el camino a casa',
    entregar: [
      ['abuelita', '¡Lo lograron! Tejimos el camino a casa entre todos, punto por punto.'],
      ['darwin', '¡Estofado de bellotas para todo Villa Pug! ¡A celebrar!'],
      ['abuelita', '…Aunque, Matías, Chopper, Topper… están muy callados hoy. ¿Les pasa algo?'],
      ['narra', 'Fin del Capítulo 1. Puedes seguir explorando y volver a cualquier portal.'],
    ],
  },
];
const INDICE_EXP = Object.fromEntries(MISIONES.map((m, i) => [m.tipo === 'expedicion' ? m.mundo : -1, i]).filter(([k]) => k >= 0));

const CHARLAS_SUELTAS = {
  abuelita: [
    [['abuelita', 'Punto por punto, con amor. Así se teje y así se arregla todo.']],
    [['abuelita', 'Si te lastimas, ven a casa. Siempre tengo caldito de pollo.']],
  ],
  chopper: [[['chopper', '¡Soy Chopper el Intrépido! Topper es el inquieto. Bueno, los dos somos un poco las dos cosas.']]],
  topper: [[['topper', '¿Tienes galletas? …Pregunto por una investigación.']]],
  darwin: [
    [['darwin', 'Un buen estofado lleva bellotas, paciencia y una pizca de valentía.']],
    [['darwin', 'Mis especias anulan hasta la savia de luna. Pregúntale a cualquier bruja.']],
  ],
  chuy: [[['chuy', 'Mis patas conocen la piedra y la tierra. Todo tiene un punto débil, como una mina.']]],
  jesus: [[['jesus', 'Yo conozco el flujo del agua. La magia, a veces, corre igualito.']]],
  maya: [[['maya', 'El Alcalde Detective siempre resuelve el caso. Yo le cuido la espalda.']]],
};

// ───────────────────────────── Guardado ─────────────────────────────────────

function progresoVacio() {
  return { mision: 0, paso: 'dar', cuenta: 0, recogidos: [], x: -11, z: 13, fin: false };
}
function leerAldea() {
  try {
    const d = JSON.parse(window.localStorage.getItem(CLAVE_ALDEA) || 'null');
    if (d && typeof d.mision === 'number') return { ...progresoVacio(), ...d };
  } catch { /* sin almacenamiento */ }
  return progresoVacio();
}
function guardarAldea(P) {
  try { window.localStorage.setItem(CLAVE_ALDEA, JSON.stringify(P)); } catch { /* sin almacenamiento */ }
}

// ───────────────────────────── Simulación ───────────────────────────────────

/**
 * @param {{ alXp: (n:number)=>void }} op El motor suma la experiencia al árbol.
 */
export function crearAldea({ alXp } = {}) {
  let P = leerAldea();
  let B = { vida: 0, dano: 1, cadencia: 1, vel: 1, critico: 0, critDano: null };
  let idBanner = 50000;
  let relojGuardar = 0;
  let siguienteId = 1;

  const A = {
    heroe: null, gio: null,
    enemigos: [], libres: [], proyectiles: [],
    eventos: [], banner: null, charla: null,
    reloj: 0, desmayo: 0, zona: CAMPO, sacudida: 0,
  };

  function nuevoHeroe(clave, x, z) {
    return { clave, x, z, dir: 0, vida: 100, vidaMax: 100, invul: 0, golpe: 0, recarga: 0.4, quieto: 0, andar: 0, moviendo: false, ataque: 0, vx: 0, vz: 0 };
  }

  function mision() { return MISIONES[P.mision] || null; }
  function guardar() { P.x = A.heroe.x; P.z = A.heroe.z; guardarAldea(P); }
  function banner(titulo, sub, tipo = 'mision') { A.banner = { id: ++idBanner, tipo, titulo, sub }; }

  /** Entra al pueblo (al abrir el modo o al volver de una expedición). */
  function entrar(bonos, desde) {
    B = bonos || B;
    P = leerAldea();
    const vidaMax = 100 + (B.vida || 0);
    let x = P.x, z = P.z;
    if (desde !== undefined) {
      const p = PORTALES_ALDEA.find((q) => q.mundo === desde);
      if (p) { x = p.x; z = p.z + 2.6; }
    }
    A.heroe = nuevoHeroe('matias', x, z);
    A.heroe.vida = A.heroe.vidaMax = vidaMax;
    A.gio = nuevoHeroe('gio', x + 1.2, z + 0.8);
    A.enemigos.length = 0; A.libres.length = 0; A.proyectiles.length = 0;
    A.charla = null; A.desmayo = 0;
    poblar(true);
    A.zona = zonaAldea(x, z);
    banner(A.zona.nombre, mision() ? `Misión: ${mision().titulo}` : 'Explora libremente', 'zona');
  }

  // ── Misiones ──
  function completar() {
    const M = mision();
    if (!M) return;
    alXp?.(M.xp);
    A.eventos.push({ tipo: 'despejada' });
    banner('¡Misión cumplida!', `${M.titulo} · +${M.xp} de experiencia`);
    P.mision++;
    P.cuenta = 0;
    P.recogidos = [];
    const sig = mision();
    if (!sig) { P.fin = true; P.paso = 'hecha'; }
    else P.paso = sig.da === 'auto' ? 'objetivo' : 'dar';
    guardar();
  }

  function objetivoCumplido() {
    const M = mision();
    if (M.fin && !M.entrega) {
      abrirCharla(M.fin, completar);
      return;
    }
    if (M.entrega) {
      P.paso = 'entregar';
      banner('¡Objetivo cumplido!', `Vuelve con ${nombreVecino(M.entrega)}`);
      A.eventos.push({ tipo: 'regalo' });
      guardar();
    } else completar();
  }

  function nombreVecino(clave) {
    return NOMBRES_VECINOS[clave] || clave;
  }

  /** ¿Ya terminó (o está por entregar) la expedición a ese mundo? */
  function rescatado(mundo) {
    return P.mision > INDICE_EXP[mundo] || (P.mision === INDICE_EXP[mundo] && P.paso === 'entregar');
  }

  /**
   * Quién está en el pueblo. La Abuelita vuelve al rescatarla en la Cabaña de
   * Lana; los gemelos se van con el grupo a la cabaña (Chopper vuelve con ella
   * y Topper hasta que lo encuentran en el Bosque Lejano).
   */
  function presente(clave) {
    const enCabana = P.mision >= INDICE_EXP[2];
    if (clave === 'abuelita') return rescatado(2);
    if (clave === 'chopper') return !enCabana || rescatado(2);
    if (clave === 'topper') return !enCabana || rescatado(3);
    return true;
  }

  function portalAbierto(mundo) {
    const i = INDICE_EXP[mundo];
    return P.mision > i || (P.mision === i && P.paso !== 'dar');
  }

  function abrirCharla(lineas, alTerminar) {
    A.charla = { lineas, alTerminar };
    detener();
  }
  function cerrarCharla() {
    const c = A.charla;
    A.charla = null;
    c?.alTerminar?.();
  }
  function detener() {
    for (const h of [A.heroe, A.gio]) { h.vx = 0; h.vz = 0; h.moviendo = false; }
  }

  /** Lo más cercano con lo que se puede interactuar. */
  function cercano() {
    const h = A.heroe;
    if (!h) return null;
    let mejor = null, dm = DISTANCIA_HABLAR;
    for (const [clave, v] of Object.entries(VECINOS)) {
      if (!presente(clave)) continue;
      const d = Math.hypot(v.x - h.x, v.z - h.z);
      if (d < dm) { dm = d; mejor = { tipo: 'vecino', clave }; }
    }
    for (const p of PORTALES_ALDEA) {
      const d = Math.hypot(p.x - h.x, p.z - h.z);
      if (d < dm + 0.4) { dm = d; mejor = { tipo: 'portal', mundo: p.mundo, abierto: portalAbierto(p.mundo) }; }
    }
    return mejor;
  }

  /** Hablar o entrar. Devuelve { expedicion: n } si hay que ir a un mundo. */
  function interactuar() {
    if (A.charla || A.desmayo > 0) return null;
    const c = cercano();
    if (!c) return null;
    const M = mision();
    if (c.tipo === 'portal') {
      if (!c.abierto) {
        abrirCharla([['narra', 'El portal está enredado en estambre púrpura. Todavía no se puede cruzar.']]);
        return null;
      }
      guardar();
      return { expedicion: c.mundo };
    }
    const quien = c.clave;
    if (M && P.paso === 'dar' && M.da === quien) {
      abrirCharla(M.dar || [], () => {
        if (M.tipo === 'hablar') completar();
        else { P.paso = 'objetivo'; banner('Nueva misión', M.titulo); A.eventos.push({ tipo: 'carta' }); guardar(); }
      });
    } else if (M && P.paso === 'entregar' && M.entrega === quien) {
      abrirCharla(M.entregar || [], completar);
    } else {
      const opciones = CHARLAS_SUELTAS[quien] || [[['narra', '…']]];
      const pista = M && P.paso !== 'dar' ? [[quien, `¿${M.titulo}? ${M.texto}.`]] : null;
      abrirCharla(pista && Math.random() < 0.5 ? pista : opciones[Math.floor(Math.random() * opciones.length)]);
    }
    return null;
  }

  /** Al volver de un mundo de combate. */
  function volverDeExpedicion(mundo, exito) {
    const M = mision();
    if (exito && M && M.tipo === 'expedicion' && M.mundo === mundo && P.paso === 'objetivo') {
      P.paso = 'entregar';
      guardar();
      banner('¡Mundo superado!', `Vuelve con ${nombreVecino(M.entrega)}`);
    }
  }

  // ── Objetos visibles según la misión ──
  function objetosVisibles() {
    const M = mision();
    if (!M || M.tipo !== 'recoger' || P.paso !== 'objetivo') return [];
    return OBJETOS_ALDEA[M.objeto].filter((o) => !P.recogidos.includes(o.id)).map((o) => ({ ...o, tipo: M.objeto }));
  }

  /** Hacia dónde apunta la flecha de la misión. */
  function objetivo() {
    const M = mision();
    if (!M) return null;
    if (P.paso === 'dar') return M.da === 'auto' ? null : { ...VECINOS[M.da], texto: nombreVecino(M.da) };
    if (P.paso === 'entregar') return { ...VECINOS[M.entrega], texto: nombreVecino(M.entrega) };
    if (M.tipo === 'recoger') {
      const h = A.heroe;
      const lista = objetosVisibles();
      if (!lista.length) return null;
      const o = lista.reduce((a, b) => (Math.hypot(a.x - h.x, a.z - h.z) < Math.hypot(b.x - h.x, b.z - h.z) ? a : b));
      return { x: o.x, z: o.z, texto: { ovillo: 'Ovillo', huella: 'Huella', hongo: 'Hongo' }[M.objeto] };
    }
    if (M.tipo === 'liberar') {
      const Z = ZONAS_ALDEA.find((q) => q.clave === M.zona);
      const h = A.heroe;
      const cerca = A.enemigos.filter((g) => g.zona === M.zona);
      if (Math.hypot(h.x - Z.x, h.z - Z.z) < Z.r && cerca.length) {
        const g = cerca.reduce((a, b) => (Math.hypot(a.x - h.x, a.z - h.z) < Math.hypot(b.x - h.x, b.z - h.z) ? a : b));
        return { x: g.x, z: g.z, texto: 'Gato hechizado' };
      }
      return { x: Z.x, z: Z.z, texto: Z.nombre };
    }
    if (M.tipo === 'expedicion') {
      const p = PORTALES_ALDEA.find((q) => q.mundo === M.mundo);
      return { x: p.x, z: p.z, texto: MUNDOS[M.mundo].nombre };
    }
    return null;
  }

  // ── Gatos sueltos ──
  /** Cuántos gatos ronda cada zona según el avance de la historia. */
  function cupos() {
    const c = { callejon: P.mision >= 1 ? 5 : 0, bosque: P.mision >= INDICE_EXP[1] ? 5 : 0, raices: P.mision >= INDICE_EXP[2] ? 3 : 0, cristal: P.mision >= INDICE_EXP[3] ? 3 : 0, guarida: P.mision >= INDICE_EXP[4] && !P.fin ? 4 : 0 };
    const M = mision();
    if (M?.tipo === 'liberar' && P.paso === 'objetivo') c[M.zona] = Math.max(c[M.zona], M.zona === 'bosque' ? 7 : 5);
    return c;
  }
  let relojSpawn = 0;
  function poblar(inmediato = false) {
    const c = cupos();
    for (const [zona, n] of Object.entries(c)) {
      const hay = A.enemigos.filter((g) => g.zona === zona).length;
      const faltan = inmediato ? n - hay : Math.min(1, n - hay);
      for (let i = 0; i < faltan; i++) soltarGatoAldea(zona);
    }
  }
  function soltarGatoAldea(zona) {
    const Z = ZONAS_ALDEA.find((q) => q.clave === zona);
    for (let k = 0; k < 20; k++) {
      const a = Math.random() * TAU, r = Math.random() * Z.r * 0.8;
      const x = Z.x + Math.cos(a) * r, z = Z.z + Math.sin(a) * r;
      if (choca(x, z, R_GATO + 0.2)) continue;
      if (A.heroe && Math.hypot(x - A.heroe.x, z - A.heroe.z) < 7) continue;
      const veloz = zona !== 'callejon' && Math.random() < 0.3;
      const hp = (veloz ? 16 : 24) * (1 + Object.keys(cupos()).indexOf(zona) * 0.25);
      A.enemigos.push({
        id: siguienteId++, tipo: veloz ? 'veloz' : 'normal', zona, x, z, dir: a, hp, hpMax: hp,
        vel: veloz ? 3.3 : 2.4, estado: 'pasea', meta: null, reloj: Math.random() * 2, golpe: 0, recarga: 0, andar: 0, moviendo: false, vx: 0, vz: 0, aparece: 1,
      });
      A.eventos.push({ tipo: 'aparece', x, z });
      return;
    }
  }

  // ── Choques ──
  function choca(x, z, r) {
    for (const o of CHOQUES) if (Math.hypot(o.x - x, o.z - z) < o.r + r) return true;
    return false;
  }
  function empujar(a, r) {
    for (const o of CHOQUES) {
      const dx = a.x - o.x, dz = a.z - o.z;
      const d = Math.hypot(dx, dz);
      const min = o.r + r;
      if (d < min && d > 0.0001) { a.x = o.x + (dx / d) * min; a.z = o.z + (dz / d) * min; }
    }
    a.x = clamp(a.x, -ALDEA.x + 1.5, ALDEA.x - 1.5);
    a.z = clamp(a.z, -ALDEA.z + 1.5, ALDEA.z - 1.5);
  }

  function masCercano(x, z, rango) {
    let mejor = null, dm = rango;
    for (const g of A.enemigos) {
      if (g.aparece > 0.6) continue;
      const d = Math.hypot(g.x - x, g.z - z);
      if (d < dm) { dm = d; mejor = g; }
    }
    return mejor;
  }

  function lanzar(h, g, tipo) {
    const a = Math.atan2(g.z - h.z, g.x - h.x);
    h.dir = a;
    h.ataque = 1;
    const critico = tipo === 'hueso' && Math.random() < 0.08 + (B.critico || 0);
    const dano = (tipo === 'hueso' ? 10 * (B.dano || 1) : 6) * (critico ? (B.critDano || 2) : 1);
    A.proyectiles.push({ tipo, x: h.x + Math.cos(a) * 0.5, z: h.z + Math.sin(a) * 0.5, vx: Math.cos(a) * 13, vz: Math.sin(a) * 13, vida: 0.9, dano, critico, de: h.clave, giro: 0 });
    A.eventos.push({ tipo: 'disparo', heroe: h.clave, x: h.x, z: h.z, a });
  }

  function liberarGato(g, a) {
    A.enemigos.splice(A.enemigos.indexOf(g), 1);
    A.libres.push({ id: g.id, tipo: g.tipo, x: g.x, z: g.z, dir: a, vida: 2.6, salto: 0 });
    A.eventos.push({ tipo: 'liberado', x: g.x, z: g.z });
    alXp?.(g.tipo === 'veloz' ? 14 : 10);
    const M = mision();
    if (M?.tipo === 'liberar' && P.paso === 'objetivo' && g.zona === M.zona) {
      P.cuenta++;
      A.eventos.push({ tipo: 'texto', x: g.x, z: g.z, texto: `${P.cuenta}/${M.meta}` });
      if (P.cuenta >= M.meta) objetivoCumplido();
      else guardar();
    }
  }

  function herirHeroe(h, dano, desdeX, desdeZ) {
    if (h.invul > 0 || A.desmayo > 0) return;
    h.vida -= dano;
    h.invul = 1;
    h.golpe = 1;
    A.sacudida = Math.min(1, A.sacudida + 0.45);
    const a = Math.atan2(h.z - desdeZ, h.x - desdeX);
    h.x += Math.cos(a) * 0.8; h.z += Math.sin(a) * 0.8;
    A.eventos.push({ tipo: 'herido', x: h.x, z: h.z });
    if (h.vida <= 0) {
      h.vida = 0;
      A.desmayo = 2.2;
      A.eventos.push({ tipo: 'caido' });
      banner('Matías se desmayó…', 'La Abuelita lo cuidará en casa', 'jefe');
    }
  }

  // ── Movimiento ──
  function mover(h, d, dt, vel) {
    const quiere = d && d.mag > 0;
    const objetivoVx = quiere ? d.x * vel * d.mag : 0;
    const objetivoVz = quiere ? d.z * vel * d.mag : 0;
    const k = Math.min(1, dt * (quiere ? 12 : 16));
    h.vx += (objetivoVx - h.vx) * k;
    h.vz += (objetivoVz - h.vz) * k;
    h.x += h.vx * dt;
    h.z += h.vz * dt;
    const rapidez = Math.hypot(h.vx, h.vz);
    h.moviendo = rapidez > 0.4;
    if (h.moviendo) { h.dir = Math.atan2(h.vz, h.vx); h.andar += dt * rapidez * 3.2; h.quieto = 0; } else h.quieto += dt;
  }

  /**
   * Un paso de simulación. `dirs[0]` mueve a Matías; `dirs[1]` a Gio si lo
   * controla una persona (si no, Gio lo sigue solo).
   */
  function avanzar(dt, dirs, gioManual) {
    A.reloj += dt;
    A.sacudida = Math.max(0, A.sacudida - dt * 2.4);
    const h = A.heroe, gi = A.gio;
    if (A.charla) return;

    // Desmayo: volver a casa con la vida llena.
    if (A.desmayo > 0) {
      A.desmayo -= dt;
      if (A.desmayo <= 0) {
        h.x = VECINOS.abuelita.x + 1.6; h.z = VECINOS.abuelita.z - 1.2;
        gi.x = h.x + 1; gi.z = h.z + 0.8;
        h.vida = h.vidaMax; h.invul = 2;
        A.enemigos = A.enemigos.filter((g) => Math.hypot(g.x - h.x, g.z - h.z) > 10);
      }
      return;
    }

    const vel = 4.6 * (B.vel || 1);
    mover(h, dirs[0], dt, vel);
    empujar(h, R_HEROE);
    for (const q of [h, gi]) {
      q.invul = Math.max(0, q.invul - dt);
      q.golpe = Math.max(0, q.golpe - dt * 3);
      q.ataque = Math.max(0, q.ataque - dt * 4);
      q.recarga -= dt;
    }

    // Gio: la controla una persona o sigue a Matías y lo cubre.
    if (gioManual) mover(gi, dirs[1], dt, vel);
    else {
      const tx = h.x - Math.cos(h.dir) * 1.3 + Math.cos(h.dir + Math.PI / 2) * 0.9;
      const tz = h.z - Math.sin(h.dir) * 1.3 + Math.sin(h.dir + Math.PI / 2) * 0.9;
      const dx = tx - gi.x, dz = tz - gi.z;
      const d = Math.hypot(dx, dz);
      if (d > 12) { gi.x = tx; gi.z = tz; }
      mover(gi, d > 0.5 ? { x: dx / d, z: dz / d, mag: clamp(d / 2.2, 0, 1) } : null, dt, vel * 1.08);
    }
    empujar(gi, R_HEROE);

    // Disparo automático: quieto y con un gato cerca.
    const objetivoH = masCercano(h.x, h.z, 7.5);
    if (objetivoH && h.quieto > 0.12 && h.recarga <= 0) { lanzar(h, objetivoH, 'hueso'); h.recarga = 0.5 * (B.cadencia || 1); }
    const objetivoG = masCercano(gi.x, gi.z, 6.5);
    if (objetivoG && gi.quieto > 0.12 && gi.recarga <= 0) { lanzar(gi, objetivoG, 'ovillo'); gi.recarga = 0.85; }

    // Proyectiles.
    for (let i = A.proyectiles.length - 1; i >= 0; i--) {
      const p = A.proyectiles[i];
      p.vida -= dt;
      p.x += p.vx * dt; p.z += p.vz * dt;
      p.giro += dt * 18;
      let fuera = p.vida <= 0 || choca(p.x, p.z, 0.05);
      if (!fuera) {
        for (const g of A.enemigos) {
          if (Math.hypot(g.x - p.x, g.z - p.z) > R_GATO + 0.2) continue;
          g.hp -= p.dano;
          g.golpe = 1;
          const a = Math.atan2(p.vz, p.vx);
          g.x += Math.cos(a) * 0.35; g.z += Math.sin(a) * 0.35;
          g.estado = 'persigue';
          A.eventos.push({ tipo: 'impacto', x: g.x, z: g.z, critico: p.critico, arma: p.tipo, a });
          A.eventos.push({ tipo: 'numero', x: g.x, z: g.z, n: Math.round(p.dano), critico: p.critico });
          if (g.hp <= 0) liberarGato(g, a);
          fuera = true;
          break;
        }
      }
      if (fuera) A.proyectiles.splice(i, 1);
    }

    // Gatos hechizados: pasean por su zona y persiguen a Matías si lo ven.
    for (const g of A.enemigos) {
      g.aparece = Math.max(0, g.aparece - dt * 1.5);
      g.golpe = Math.max(0, g.golpe - dt * 4);
      g.recarga = Math.max(0, g.recarga - dt);
      const Z = ZONAS_ALDEA.find((q) => q.clave === g.zona);
      const dh = Math.hypot(h.x - g.x, h.z - g.z);
      const lejosCasa = Math.hypot(g.x - Z.x, g.z - Z.z) > Z.r + 6;
      if (dh < 6.5 && !lejosCasa) g.estado = 'persigue';
      else if (g.estado === 'persigue' && (dh > 11 || lejosCasa)) { g.estado = 'pasea'; g.meta = null; }
      let tx, tz, v;
      if (g.estado === 'persigue') { tx = h.x; tz = h.z; v = g.vel; }
      else {
        g.reloj -= dt;
        if (!g.meta || g.reloj <= 0 || Math.hypot(g.meta.x - g.x, g.meta.z - g.z) < 0.5) {
          const a = Math.random() * TAU, r = Math.random() * Z.r * 0.8;
          g.meta = { x: Z.x + Math.cos(a) * r, z: Z.z + Math.sin(a) * r };
          g.reloj = 2 + Math.random() * 3;
        }
        tx = g.meta.x; tz = g.meta.z; v = g.vel * 0.45;
      }
      if (g.aparece > 0.4) v = 0;
      const dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz) || 1;
      mover(g, { x: dx / d, z: dz / d, mag: d > 0.6 ? 1 : 0 }, dt, v);
      empujar(g, R_GATO);
      if (dh < R_HEROE + R_GATO + 0.15 && g.recarga <= 0) {
        herirHeroe(h, g.tipo === 'veloz' ? 7 : 9, g.x, g.z);
        g.recarga = 0.9;
      }
    }
    // Que no se encimen.
    for (let i = 0; i < A.enemigos.length; i++) {
      for (let j = i + 1; j < A.enemigos.length; j++) {
        const a = A.enemigos[i], b = A.enemigos[j];
        const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
        if (d > 0 && d < R_GATO * 2) { const k = (R_GATO * 2 - d) / 2; a.x -= (dx / d) * k; a.z -= (dz / d) * k; b.x += (dx / d) * k; b.z += (dz / d) * k; }
      }
    }

    // Gatos liberados: se van brincando.
    for (let i = A.libres.length - 1; i >= 0; i--) {
      const l = A.libres[i];
      l.vida -= dt;
      l.salto += dt;
      l.x += Math.cos(l.dir) * dt * 2.4; l.z += Math.sin(l.dir) * dt * 2.4;
      if (l.vida <= 0) A.libres.splice(i, 1);
    }

    // Vida: se recupera lejos del peligro.
    if (!A.enemigos.some((g) => Math.hypot(g.x - h.x, g.z - h.z) < 9)) h.vida = Math.min(h.vidaMax, h.vida + dt * 7);

    // Recoger objetos.
    const M = mision();
    if (M?.tipo === 'recoger' && P.paso === 'objetivo') {
      for (const o of objetosVisibles()) {
        if (Math.hypot(o.x - h.x, o.z - h.z) > 1.1) continue;
        P.recogidos.push(o.id);
        P.cuenta = P.recogidos.length;
        A.eventos.push({ tipo: 'recoge', x: o.x, z: o.z, objeto: o.tipo, color: o.color });
        A.eventos.push({ tipo: 'aprende' });
        A.eventos.push({ tipo: 'texto', x: o.x, z: o.z, texto: `${P.cuenta}/${M.meta}` });
        if (P.cuenta >= M.meta) objetivoCumplido();
        else guardar();
      }
    }

    // Zona actual (cambia el letrero).
    const zona = zonaAldea(h.x, h.z);
    if (zona.clave !== A.zona.clave) { A.zona = zona; banner(zona.nombre, '', 'zona'); }

    relojSpawn -= dt;
    if (relojSpawn <= 0) { relojSpawn = 6; poblar(); }
    relojGuardar += dt;
    if (relojGuardar > 5) { relojGuardar = 0; guardar(); }
  }

  /** Lo que la interfaz necesita para el HUD del pueblo. */
  function hud() {
    const M = mision();
    const c = cercano();
    let accion = null;
    if (c?.tipo === 'vecino') accion = { texto: `Hablar con ${nombreVecino(c.clave).replace(/^la /, '')}`, clave: c.clave };
    else if (c?.tipo === 'portal') accion = { texto: c.abierto ? `Entrar: ${MUNDOS[c.mundo].nombre}` : 'Portal enredado', portal: true, abierto: c.abierto };
    let progreso = '';
    if (M && P.paso === 'objetivo' && (M.tipo === 'recoger' || M.tipo === 'liberar')) progreso = `${P.cuenta}/${M.meta}`;
    const pasoTexto = !M ? '' : P.paso === 'dar' ? `Habla con ${nombreVecino(M.da)}` : P.paso === 'entregar' ? `Vuelve con ${nombreVecino(M.entrega)}` : M.texto;
    return {
      zona: A.zona.nombre,
      vida: Math.ceil(A.heroe?.vida || 0), vidaMax: A.heroe?.vidaMax || 100,
      mision: M ? { titulo: M.titulo, texto: pasoTexto, progreso, paso: P.paso, numero: P.mision + 1 } : null,
      total: MISIONES.length,
      fin: P.fin,
      accion,
      banner: A.banner,
      charla: A.charla ? A.charla.lineas : null,
      diario: MISIONES.map((m, i) => ({
        titulo: m.titulo, texto: m.texto,
        estado: i < P.mision ? 'hecha' : i === P.mision ? (P.paso === 'dar' ? 'nueva' : 'activa') : 'bloqueada',
      })),
    };
  }

  return {
    A, entrar, avanzar, interactuar, cerrarCharla, volverDeExpedicion, hud,
    objetosVisibles, objetivo, presente, portalAbierto, guardar,
    /** '!' si tiene misión para dar, '?' si espera una entrega. */
    marcador: (clave) => {
      const M = mision();
      if (!M) return null;
      if (P.paso === 'dar' && M.da === clave) return '!';
      if (P.paso === 'entregar' && M.entrega === clave) return '?';
      return null;
    },
    progreso: () => P,
    /** Solo pruebas: salta a una misión. */
    saltar: (i, paso = 'objetivo') => { P.mision = clamp(i, 0, MISIONES.length); P.paso = paso; P.cuenta = 0; P.recogidos = []; guardar(); poblar(true); },
    /** Solo pruebas: lleva a Matías a un punto. */
    teletransportar: (x, z) => { A.heroe.x = x; A.heroe.z = z; A.gio.x = x + 1; A.gio.z = z + 0.8; },
    reiniciar: () => { P = progresoVacio(); guardarAldea(P); },
  };
}
