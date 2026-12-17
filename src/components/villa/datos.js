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
    dialogo: [
      ['narra', 'Era una tarde tranquila en Villa Pug… o lo era. La banca de la Abuelita está vacía.'],
      ['matias', 'Hilos púrpura por toda la plaza. Esto no es un accidente: es una pista.'],
      ['gio', '¡Miau! Los gatos del barrio tienen los ojos brillando. ¡Alguien los hechizó!'],
      ['matias', 'Entonces deshagamos el hechizo. Un hueso bien lanzado rompe el estambre.'],
      ['gio', 'Yo no te dejo solo, detective. ¡Vamos!'],
    ],
    dialogoCierre: [
      ['narra', 'Del Gran Gato Ovillo cae un mensaje tejido con hilo púrpura…'],
      ['bruja', '«Mientras la Abuela Pug teje mi bufanda mágica, sus nietas caen en mi trampa de estambre.»'],
      ['matias', 'Sus nietas… ¡Mona y Maya! Hay que encontrar a la Abuelita, ya.'],
    ],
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
    dialogo: [
      ['abuelita', '¡Oh, no! ¡Mis pobres nietas!'],
      ['abuelita', 'Pero mis agujas de tejer son fuertes. Con ellas abriré el candado del portal.'],
      ['abuelita', 'Es hora de enseñarle modales a esa bruja.'],
      ['narra', 'El portal los lanza a un bosque oscuro. Entre las ramas brillan ojos púrpura.'],
      ['abuelita', 'No se separen. Síganme… y si ven caer un pollito, se los mando yo para que recuperen fuerzas.'],
    ],
    dialogoCierre: [
      ['mona', '¡Matías! ¡Gio! ¡Sabía que vendrían por mí!'],
      ['abuelita', 'Mona, mi niña… ¿y tu hermana?'],
      ['mona', 'La bruja se llevó a Maya más adentro. ¡Yo los ayudo: lanzo corazones!'],
    ],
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
    dialogo: [
      ['narra', 'La puerta de la cabaña no estaba cerrada con llave, sino con raíces.'],
      ['gio', '¡Yo las rasguño! …Uy. No se mueven ni un poquito.'],
      ['abuelita', 'Alto. La fuerza bruta no sirve. Necesitamos magia antigua.'],
      ['matias', 'Miren el suelo: runas. Es un acertijo de energía… la vida del bosque vive en estas raíces.'],
      ['mona', 'Y los gatos gordos las protegen. ¡Ojo con los que escupen estambre!'],
    ],
    dialogoCierre: [
      ['narra', 'Las raíces se aflojan. Dentro, un cristal mágico late con luz púrpura.'],
      ['mona', 'Ese brillo… ¡Maya está cerca, lo siento en mi colita!'],
    ],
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
    dialogo: [
      ['abuelita', 'La energía del portal se intensifica. ¡Debemos darnos prisa!'],
      ['narra', 'Entre el humo aparecen unos pugs que se mueven rígidos…'],
      ['matias', 'Su sonrisa no les llega a los ojos. Están hechizados.'],
      ['gio', 'Si se agachan y tiemblan, ¡a un lado! Embisten en línea recta.'],
      ['mona', '¡Maya está del otro lado del cristal! ¡Aguanta, hermanita!'],
    ],
    dialogoCierre: [
      ['maya', '¡Abuelita! ¡Mona! ¡Estaba tan asustada!'],
      ['abuelita', 'Ya pasó, mi cielo. Ya estamos todos juntos.'],
      ['bruja', '¿Todos? Todavía no han visto mi guarida…'],
    ],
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
    dialogo: [
      ['bruja', '¡A mí nadie me encierra! Mi estambre lo enreda todo.'],
      ['narra', 'Ninguna aguja ni herramienta sirve contra su hechizo… pero en el suelo brilla una runa.'],
      ['matias', 'Gio, ¿la ves? Es la Runa de las Patas.'],
      ['gio', 'Tenemos que juntar nuestras patas. ¡Juntos, como siempre!'],
      ['maya', '¡Nosotras les cubrimos la espalda!'],
    ],
    dialogoCierre: [
      ['narra', 'Al juntar sus patas, la runa estalló en luz y la jaula se deshizo.'],
      ['bruja', '¡Mi estambre! ¡Mi hermoso estambre…!'],
      ['abuelita', 'Villa Pug vuelve a ser Villa Pug. Y esta noche: chocolate caliente para todos.'],
    ],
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

// ─────────────────────────────── Dificultad ─────────────────────────────────

/**
 * Tres niveles. `cantidad` multiplica los gatos por sala, `simultaneos` es
 * cuántos puede haber a la vez y `ritmo` los segundos entre una aparición y la
 * siguiente. `elite` es la probabilidad base de un gato campeón. `pollo` es la
 * probabilidad de que un gato liberado deje caer un pollito, y `salvaciones`
 * cuántos pollitos de última salvación hay por sala.
 */
export const DIFICULTADES = {
  cuento: {
    nombre: 'Cuento', texto: 'Tranquilo, para disfrutar la historia',
    cantidad: 1, vida: 0.9, dano: 0.75, vel: 0.95, recarga: 1.15, simultaneos: 6, ritmo: 0.75,
    elite: 0, pollo: 0.1, salvaciones: 2,
  },
  aventura: {
    nombre: 'Aventura', texto: 'Más gatos, más rápidos y algunos campeones',
    cantidad: 1.45, vida: 1.15, dano: 1.1, vel: 1.08, recarga: 0.88, simultaneos: 9, ritmo: 0.5,
    elite: 0.07, pollo: 0.07, salvaciones: 1,
  },
  leyenda: {
    nombre: 'Leyenda', texto: 'Hordas sin piedad. Para pugs muy valientes',
    cantidad: 1.9, vida: 1.4, dano: 1.35, vel: 1.16, recarga: 0.72, simultaneos: 12, ritmo: 0.36,
    elite: 0.14, pollo: 0.05, salvaciones: 1,
  },
};
export const CLAVES_DIFICULTAD = Object.keys(DIFICULTADES);

/** Gato campeón: más grande, más duro y vale más. */
export const ELITE = { vida: 2.3, dano: 1.3, radio: 1.15, escala: 1.25, puntos: 3, pollo: 0.4 };

/** Pollito que cura: cae del cielo con un paracaídas y se recoge al pisarlo. */
export const POLLO = { cura: 0.4, curaCompanero: 0.15, radio: 0.95, dura: 14, caida: 1.1, altura: 7 };

/** Cada cuántos disparos sale uno súper (dorado, más daño, atraviesa). */
export const SUPER_CADA = 6;
export const CRITICO = { prob: 0.1, dano: 2 };

/** Qué gatos salen en una sala normal. Sube por número y variedad. */
export function plantillaSala(mundo, salaEnMundo, indiceGlobal, dif = DIFICULTADES.aventura) {
  const M = MUNDOS[mundo];
  const base = 5 + indiceGlobal * 0.8 + salaEnMundo;
  const total = Math.min(34, Math.round(base * dif.cantidad));
  const lista = [];
  for (let i = 0; i < total; i++) lista.push(elegir(M.tipos));
  return lista;
}

/** Escolta del jefe de cada mundo. */
export function escoltaJefe(mundo, dif = DIFICULTADES.aventura) {
  const M = MUNDOS[mundo];
  return Array.from({ length: Math.round((3 + mundo * 1.5) * dif.cantidad) }, () => elegir(M.tipos));
}

/** Vida y daño escalados por sala. */
export function escalaSala(indiceGlobal) {
  return { vida: 1 + indiceGlobal * 0.12, dano: 1 + indiceGlobal * 0.06 };
}

// ──────────────────────────────── Quién habla ───────────────────────────────

export const HABLANTES = {
  narra: { nombre: 'El cuento', color: '#7a3fb8' },
  matias: { nombre: 'Matías', color: '#b5782a' },
  gio: { nombre: 'Gio', color: '#d86a1c' },
  abuelita: { nombre: 'La Abuelita', color: '#c2456f' },
  mona: { nombre: 'Mona', color: '#d06a8c' },
  maya: { nombre: 'Maya', color: '#a07a10' },
  bruja: { nombre: 'La Bruja del Estambre', color: '#7b2cc9' },
  pelusa: { nombre: 'Pelusa', color: '#6a7d9a' },
};

// ───────────────────────── Regalos de la Abuelita ───────────────────────────

/**
 * Al despejar una sala, la Abuelita teje tres regalos y se elige uno. Se
 * acumulan para el resto de la partida. Afectan a los dos héroes.
 */
export const CARTAS = {
  multi: { nombre: 'Doble disparo', texto: '+1 proyectil hacia el frente', color: '#ffc14d', icono: 'hueso', max: 4, rareza: 'epica' },
  lateral: { nombre: 'A los lados', texto: 'También disparan a los costados', color: '#58c6e8', icono: 'lados', max: 1, rareza: 'rara' },
  trasero: { nombre: 'Cola de ojo', texto: 'También disparan hacia atrás', color: '#58c6e8', icono: 'atras', max: 1, rareza: 'rara' },
  rebote: { nombre: 'Rebote', texto: 'Los disparos rebotan en los muros', color: '#a8e063', icono: 'rebote', max: 3, rareza: 'rara' },
  perfora: { nombre: 'Aguja fina', texto: 'Atraviesan a un gato más', color: '#8fd3ff', icono: 'flecha', max: 3 },
  rafaga: { nombre: 'Patitas veloces', texto: 'Disparan un 16 % más rápido', color: '#ffc14d', icono: 'rayo', max: 5 },
  mordida: { nombre: 'Mordisco', texto: '+22 % de daño', color: '#ff7b6b', icono: 'colmillo', max: 5 },
  patas: { nombre: 'Zapatitos', texto: '+11 % de velocidad', color: '#a8e063', icono: 'pata', max: 4 },
  croqueta: { nombre: 'Croquetas', texto: 'Curan 35 y suben 12 la vida máxima', color: '#ff7b6b', icono: 'croqueta', max: 9 },
  olfato: { nombre: 'Olfato de detective', texto: 'Los disparos persiguen al gato', color: '#c79bf0', icono: 'olfato', max: 2, rareza: 'epica' },
  bufanda: { nombre: 'Bufanda mágica', texto: 'Aguanta un golpe en cada sala', color: '#58c6e8', icono: 'escudo', max: 3 },
  abrazo: { nombre: 'Abrazo', texto: 'Recuperan 3 de vida por gato liberado', color: '#ff9fc0', icono: 'corazon', max: 3 },
  estrella: { nombre: 'Disparo estelar', texto: 'El disparo súper dorado sale más seguido', color: '#ffd36a', icono: 'estrella', max: 3, rareza: 'rara' },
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

// ─────────────────────────── Árbol de habilidades ───────────────────────────

/**
 * Progresión de RPG que se guarda entre partidas. Liberar gatos da
 * experiencia (la misma cantidad que sus puntos); cada nivel da 1 punto de
 * habilidad. Cuatro ramas de cuatro filas: para aprender una habilidad hace
 * falta al menos un nivel en la de arriba (`requiere`).
 */
export const RAMAS = [
  { clave: 'detective', nombre: 'Detective', quien: 'matias', color: '#e0a030', texto: 'Daño y críticos' },
  { clave: 'agilidad', nombre: 'Agilidad', quien: 'gio', color: '#ff8a3d', texto: 'Velocidad y esquiva' },
  { clave: 'cuidado', nombre: 'Cuidado', quien: 'abuelita', color: '#e0507f', texto: 'Vida y pollitos' },
  { clave: 'equipo', nombre: 'Equipo', quien: 'mona', color: '#9a5ae8', texto: 'Runa y regalos' },
];

export const HABILIDADES = {
  colmillos: { rama: 'detective', fila: 0, nombre: 'Colmillos afilados', texto: '+8 % de daño por nivel', icono: 'colmillo', costo: 1, max: 3 },
  ojo: { rama: 'detective', fila: 1, nombre: 'Ojo de detective', texto: '+4 % de probabilidad de crítico por nivel', icono: 'olfato', costo: 1, max: 3, requiere: 'colmillos' },
  lupa: { rama: 'detective', fila: 2, nombre: 'Lupa mágica', texto: 'Los críticos hacen ×2.6 en vez de ×2', icono: 'estrella', costo: 2, max: 1, requiere: 'ojo' },
  ladrido: { rama: 'detective', fila: 3, nombre: 'Gran ladrido', texto: 'El disparo súper sale 1 tiro antes por nivel', icono: 'rayo', costo: 2, max: 2, requiere: 'lupa' },

  patitas: { rama: 'agilidad', fila: 0, nombre: 'Patitas ligeras', texto: '+5 % de velocidad por nivel', icono: 'pata', costo: 1, max: 3 },
  reflejos: { rama: 'agilidad', fila: 1, nombre: 'Reflejos', texto: 'Disparan 6 % más rápido por nivel', icono: 'rayo', costo: 1, max: 3, requiere: 'patitas' },
  esquiva: { rama: 'agilidad', fila: 2, nombre: 'Esquiva felina', texto: '8 % de esquivar un golpe por nivel', icono: 'lados', costo: 2, max: 2, requiere: 'reflejos' },
  arranque: { rama: 'agilidad', fila: 3, nombre: 'Doble desde el inicio', texto: 'Empiezan cada partida con Doble disparo', icono: 'hueso', costo: 3, max: 1, requiere: 'esquiva' },

  estambre: { rama: 'cuidado', fila: 0, nombre: 'Suéter tejido', texto: '+10 de vida máxima por nivel', icono: 'corazon', costo: 1, max: 3 },
  caldo: { rama: 'cuidado', fila: 1, nombre: 'Caldo de pollo', texto: 'Los pollitos curan 10 % más por nivel', icono: 'croqueta', costo: 1, max: 2, requiere: 'estambre' },
  canasta: { rama: 'cuidado', fila: 2, nombre: 'Canasta llena', texto: '+3 % de que caiga un pollito por nivel', icono: 'croqueta', costo: 2, max: 2, requiere: 'caldo' },
  abrazo: { rama: 'cuidado', fila: 3, nombre: 'Abrazo de abuela', texto: 'Cada sala empieza con un escudo extra', icono: 'escudo', costo: 3, max: 1, requiere: 'canasta' },

  unidos: { rama: 'equipo', fila: 0, nombre: 'Patas unidas', texto: 'La runa necesita 1 gato menos por nivel', icono: 'pata', costo: 1, max: 3 },
  levantar: { rama: 'equipo', fila: 1, nombre: '¡Levántate!', texto: 'Levantan al compañero 25 % más rápido por nivel', icono: 'corazon', costo: 1, max: 2, requiere: 'unidos' },
  generosa: { rama: 'equipo', fila: 2, nombre: 'Abuelita generosa', texto: 'Eligen entre 4 regalos en vez de 3', icono: 'estrella', costo: 2, max: 1, requiere: 'levantar' },
  fortuna: { rama: 'equipo', fila: 3, nombre: 'Fortuna', texto: '+15 % de puntos y experiencia por nivel', icono: 'estrella', costo: 2, max: 2, requiere: 'generosa' },
};
export const CLAVES_HABILIDADES = Object.keys(HABILIDADES);

/** Experiencia total para llegar a un nivel (nivel 1 = 0). */
export function xpParaNivel(n) {
  return n <= 1 ? 0 : Math.round(60 * (n - 1) + 35 * (n - 1) * (n - 1));
}

const CLAVE_ARBOL = 'villapug.arbol.v1';

/** { xp, nivel, puntos, aprendidas: { clave: nivel } } */
export function leerArbol() {
  const vacio = { xp: 0, nivel: 1, puntos: 0, aprendidas: {} };
  try {
    const d = JSON.parse(window.localStorage.getItem(CLAVE_ARBOL) || 'null');
    if (!d || typeof d !== 'object') return vacio;
    return { ...vacio, ...d, aprendidas: { ...(d.aprendidas || {}) } };
  } catch { return vacio; }
}
export function guardarArbol(a) {
  try { window.localStorage.setItem(CLAVE_ARBOL, JSON.stringify(a)); } catch { /* sin almacenamiento */ }
}

/** Puede aprenderse (o subir) ahora: hay puntos, no está al máximo y la de arriba tiene nivel. */
export function puedeAprender(a, clave) {
  const H = HABILIDADES[clave];
  const ya = a.aprendidas[clave] || 0;
  if (ya >= H.max || a.puntos < H.costo) return false;
  return !H.requiere || (a.aprendidas[H.requiere] || 0) > 0;
}

/** Suma experiencia y sube los niveles que toquen. Devuelve cuántos niveles subió. */
export function ganarXp(a, n) {
  a.xp += n;
  let subio = 0;
  while (a.xp >= xpParaNivel(a.nivel + 1)) { a.nivel++; a.puntos++; subio++; }
  return subio;
}

/** Lo que el árbol aporta a una partida. */
export function bonosArbol(a) {
  const n = (k) => a.aprendidas[k] || 0;
  return {
    dano: 1 + n('colmillos') * 0.08,
    critico: n('ojo') * 0.04,
    critDano: n('lupa') ? 2.6 : null,
    superMenos: n('ladrido'),
    vel: 1 + n('patitas') * 0.05,
    cadencia: Math.pow(0.94, n('reflejos')),
    esquiva: n('esquiva') * 0.08,
    arranque: n('arranque') > 0,
    vida: n('estambre') * 10,
    curaPollo: n('caldo') * 0.1,
    probPollo: n('canasta') * 0.03,
    escudoSala: n('abrazo'),
    runaMenos: n('unidos'),
    revivir: 1 + n('levantar') * 0.25,
    cartas: n('generosa') ? 4 : 3,
    fortuna: 1 + n('fortuna') * 0.15,
  };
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
