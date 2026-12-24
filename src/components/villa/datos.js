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

/**
 * Los gemelos traviesos, nietos de la Abuelita Mona. La bruja los atrapa en
 * una red de estambre; al rescatarlos acompañan y lanzan corazones.
 */
export const AYUDANTES = {
  chopper: { nombre: 'Chopper', titulo: 'el Intrépido', cadencia: 1.1, dano: 6, color: '#e3b47c', panoleta: '#e04b3c' },
  topper: { nombre: 'Topper', titulo: 'el Inquieto', cadencia: 1.1, dano: 6, color: '#d9a873', panoleta: '#3aa0e0' },
};

/** Segundos que tarda un gato en desenredarse antes de irse. */
export const DURA_DESENREDO = 0.62;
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
    nombre: 'Pug de sombra', r: 0.46, vel: 1.6, hp: 34, puntos: 28, dano: 10,
    escala: 1, peso: 1.1,
    // Los pugs rígidos del cristal: se quedan quietos y embisten.
    embiste: { cada: 2.6, vel: 8.5, dura: 0.45 },
  },
  ladron: {
    nombre: 'Gato ladrón', r: 0.4, vel: 4.1, hp: 60, puntos: 40, dano: 0,
    escala: 1, peso: 0.7, huye: true,
  },
  guardian: {
    nombre: 'Gran Gato Ovillo', r: 1.15, vel: 0.95, hp: 1050, puntos: 180, dano: 18,
    escala: 2.5, peso: 3, jefe: true,
    velBala: 4.6, danoBala: 10,
  },
  bruja: {
    nombre: 'La Bruja Mala del Este', r: 1.0, vel: 1.3, hp: 900, puntos: 600, dano: 20,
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
    nombre: 'La Banca de la Abuelita',
    salas: 3,
    jefe: 'guardian',
    cautiva: null,
    tipos: ['hechizado', 'hechizado', 'veloz'],
    video: [0, 60],
    dialogo: [
      ['narra', 'El Alcalde Detective y sus amigos corrieron a la Banca de la Abuelita, su lugar favorito para tejer y contar historias.'],
      ['matias', '¡Vacía! Solo hay una bufanda a medio terminar… y un rastro de migas de galleta.'],
      ['chopper', '¡No fuimos nosotros! Solo encontramos las galletas que dejó.'],
      ['topper', '¡Y estaban riquísimas! …Digo, ¡qué misterio!'],
      ['gio', '¡Miau! Los gatos de la plaza tienen los ojos púrpura. Alguien los hechizó con estambre.'],
      ['matias', 'Entonces el rastro sigue. Primero liberamos la plaza; luego, al Bosque de los Susurros.'],
    ],
    dialogoCierre: [
      ['narra', 'El rastro de migas no terminaba en el arbusto: seguía hacia el Bosque de los Susurros.'],
      ['matias', 'Y ahí, en una rama espinosa… un hilo de su lana púrpura favorita.'],
      ['gio', 'La búsqueda se adentra en lo desconocido. ¡Vamos!'],
    ],
    historia: [
      'La Banca de la Abuelita está vacía: solo quedan una bufanda a medio terminar y un rastro de migas de galleta.',
      'Los gemelos traviesos, Chopper y Topper, juran que no fueron ellos… con la boca llena de migas.',
      'Hilos púrpura por toda la plaza, y los gatos del barrio con los ojos brillando. El Alcalde Detective Matías toma su lupa.',
    ],
    cierre: 'El rastro sigue hacia el Bosque de los Susurros, donde brilla un hilo de lana púrpura enganchado en una rama.',
  },
  {
    clave: 'bosque',
    nombre: 'El Bosque de los Susurros',
    salas: 3,
    jefe: 'guardian',
    cautiva: null,
    tipos: ['hechizado', 'veloz', 'tejedor'],
    video: [60, 103],
    dialogo: [
      ['narra', 'Siguiendo el hilo de lana llegaron a un claro donde un aroma delicioso los detuvo.'],
      ['darwin', '¡Estofado de bellotas para los valientes! Pero cuidado: este bosque está lleno de gatos hechizados.'],
      ['chuy', 'Jesús y yo encontramos más hilos púrpura escarbando junto a ese árbol.'],
      ['jesus', 'Van hacia el fondo del bosque, como un río de estambre.'],
      ['gio', '¡Miau! ¡Por aquí! Conozco el camino. La Abuelita está cerca.'],
    ],
    dialogoCierre: [
      ['narra', 'Ante sus ojos apareció una cabaña encantadora, tejida casi enteramente con lana de colores.'],
      ['narra', 'El humo olía a galletas recién horneadas, y desde dentro se escuchaba un suave tarareo conocido.'],
      ['matias', '¿Habremos llegado al final del misterio?'],
    ],
    historia: [
      'En un claro del Bosque de los Susurros, el Pug Chef Darwin prepara estofado de bellotas en una olla gigante.',
      'El Pug Minero Chuy y su amiga, la Nutria Minera Jesús, escarban y encuentran más hilos púrpura.',
      'Desde una rama, una gatita naranja aventurera les maúlla: es Gio. «¡Por aquí!», parecen decir sus ojos.',
    ],
    cierre: 'Gio los guía hasta una cabaña tejida con lana de colores. Huele a galletas… y alguien tararea adentro.',
  },
  {
    clave: 'raices',
    nombre: 'La Cabaña de Lana',
    salas: 3,
    jefe: 'guardian',
    cautiva: 'chopper',
    tipos: ['tejedor', 'veloz', 'gordo'],
    video: [103, 240],
    dialogo: [
      ['narra', 'Con un crujido, la puerta se abrió de golpe. No era la Abuelita, sino una figura con sombrero puntiagudo.'],
      ['bruja', '¡Por fin visitas, Alcalde! Tu abuela está muy ocupada tejiéndome una bufanda mágica para el invierno.'],
      ['bruja', 'Y esas galletas… ¡eran solo para atraerlos a mi trampa de estambre!'],
      ['abuelita', '¡Mis pobres nietos! ¡No les hagas daño!'],
      ['matias', 'Mi lupa desvía sus rayos. Darwin, tu cucharón. ¡Liberemos a los gemelos de esa red!'],
    ],
    dialogoCierre: [
      ['chopper', '¡Mordimos la red hasta romperla! ¿Vieron? ¡Somos intrépidos!'],
      ['abuelita', 'Mis agujas no son solo para bufandas: abrieron el candado. ¡Es hora de enseñarle modales a esta bruja!'],
      ['narra', 'Un golpe de aguja desató una explosión de magia pura. Pero la bruja, astuta, se convirtió en un cuervo de tres ojos.'],
      ['bruja', '¡Jajaja! ¡Necios! Al pisar mi casa mágica sellaron su destino. ¡Ya no están en Villa Pug!'],
    ],
    historia: [
      '¡Era la Bruja Mala del Este! La Abuelita Mona teje sin parar, porque cada puntada es un segundo más de vida para sus nietos.',
      'Un rayo verde le vuela el casco a Chuy. Matías desvía el siguiente hechizo con su lupa y Darwin hace resbalar a la bruja con un cucharón de estofado.',
      'Pero la trampa de estambre se cierra: los gemelos quedan atrapados en una red mágica, y Gio en una jaula.',
    ],
    cierre: 'La Abuelita libera a Gio con sus agujas y la bruja huye convertida en cuervo… pero la cabaña los ha transportado lejos de Villa Pug.',
  },
  {
    clave: 'cristal',
    nombre: 'El Bosque Lejano',
    salas: 3,
    jefe: 'guardian',
    cautiva: 'topper',
    tipos: ['pug', 'tejedor', 'veloz', 'pug'],
    video: [240, 290],
    dialogo: [
      ['narra', 'El nuevo bosque era oscuro y silencioso. Árboles retorcidos con ramas como garras, y una niebla fría en el suelo.'],
      ['abuelita', '¡Manténganse juntos! Encontraremos el camino a casa, pase lo que pase.'],
      ['chopper', '¿Topper? ¿Dónde está Topper? ¡Estaba aquí hace un segundo!'],
      ['matias', 'Miren esos pugs: se mueven rígidos y su sonrisa no les llega a los ojos. Son sombras de la bruja.'],
      ['gio', 'Si se agachan y tiemblan, ¡a un lado! Embisten en línea recta.'],
    ],
    dialogoCierre: [
      ['topper', '¡Me perdí en la niebla y esas sombras me rodearon! ¡Gracias por venir!'],
      ['matias', 'La magia que nos trajo vino de la casa de la bruja. Si queremos volver, hay que regresar a esa cabaña.'],
      ['abuelita', 'La idea es aterradora… pero es nuestra mejor opción. Vamos.'],
    ],
    historia: [
      'Están en un bosque lejano, lleno de peligros desconocidos. «¡Manténganse juntos!», ordena la Abuelita levantando su aguja brillante.',
      'En la niebla, Topper el Inquieto se separa del grupo.',
      'Y entre los árboles aparecen pugs que se mueven rígidos… como sombras que alguien copió.',
    ],
    cierre: '¡Topper está a salvo! El Detective lo deduce: para volver a casa hay que regresar a la cabaña de la bruja.',
  },
  {
    clave: 'guarida',
    nombre: 'La Puerta de Raíces y el Caldero',
    salas: 2,
    jefe: 'bruja',
    cautiva: null,
    tipos: ['tejedor', 'gordo', 'pug', 'veloz'],
    video: [290, 437],
    dialogo: [
      ['narra', 'La puerta de la cabaña no estaba cerrada con llave, sino con raíces mágicas y runas brillantes.'],
      ['abuelita', '¡Alto todos! La fuerza bruta no sirve aquí. Cada uno diga su habilidad especial.'],
      ['matias', 'Estas runas no son cerrojos: son un acertijo de flujo de energía. Necesitamos la vibración correcta.'],
      ['darwin', 'Las raíces huelen a savia de luna y polvo de hongo sombrío. Mis especias pueden anularlas.'],
      ['chuy', 'Mis patas conocen la piedra. Si encontramos los pilares de soporte, se debilitan.'],
      ['jesus', 'Yo desvío la energía como si fuera un río.'],
      ['gio', 'Yo siento la magia como un hilo… ¡y los hilos se desenredan!'],
      ['bruja', '¿Creían que dejaría mi caldero sin vigilar? ¡Graaa!'],
    ],
    dialogoCierre: [
      ['narra', 'El caldero rugió lanzando hilos salvajes. «¡Debemos tejer el camino a casa!», gritó la Abuelita Mona.'],
      ['narra', 'Todos trabajaron juntos, y el portal se estabilizó con los colores cálidos de Villa Pug. ¡Pasto suave bajo sus patas!'],
      ['yoda', '¡Sorpresa! No ser pug serio bajo el casco. ¡Pero amigo fiel siempre!'],
      ['abuelita', 'Villa Pug vuelve a ser Villa Pug. ¡A celebrar!'],
      ['narra', 'Epílogo. Mientras la fiesta continuaba, una sombra de duda cruzó el rostro de la Abuelita Mona.'],
      ['abuelita', 'Matías, Chopper y Topper están demasiado callados… y sus sonrisas no llegan a sus ojos.'],
      ['narra', 'Muy lejos, en la oscura cabaña, los verdaderos Matías, Chopper y Topper miraban todo desde una jaula mágica.'],
      ['matias', '¡Una runa de desactivación! Requiere la unión de nuestros espíritus: mi lógica, tu coraje y tu energía.'],
      ['narra', 'La runa estalló en luz y la jaula se deshizo. Villa Pug estaba lejos… y unos impostores vivían sus vidas. Fin del Capítulo 1.'],
    ],
    historia: [
      'Raíces mágicas y runas brillantes cierran la puerta. La Abuelita Mona reúne a todos en un círculo: cada uno tiene una habilidad.',
      'Matías busca la vibración, Darwin neutraliza los ingredientes, Chuy y los gemelos atacan los pilares, Jesús desvía la energía y Gio desenreda el último hilo.',
      'Las raíces se marchitan… pero el cuervo de tres ojos vuelve a ser bruja para defender su caldero.',
    ],
    cierre: 'Tejieron el camino a casa y volvieron a la plaza de Villa Pug. Pero la Abuelita sospecha: ¿y si esos no son sus nietos?',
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
  matias: { nombre: 'Matías, el Alcalde Detective', color: '#b5782a' },
  gio: { nombre: 'Gio', color: '#d86a1c' },
  abuelita: { nombre: 'La Abuelita Mona', color: '#c2456f' },
  chopper: { nombre: 'Chopper', color: '#c9473b' },
  topper: { nombre: 'Topper', color: '#2f86c4' },
  darwin: { nombre: 'Darwin, el Pug Chef', color: '#a0623a' },
  chuy: { nombre: 'Chuy, el Pug Minero', color: '#b58a10' },
  jesus: { nombre: 'Jesús, la Nutria Minera', color: '#6b4a2e' },
  yoda: { nombre: 'Yoda, el Guardia Real', color: '#4f8a3a' },
  maya: { nombre: 'Maya', color: '#b06a28' },
  bruja: { nombre: 'La Bruja Mala del Este', color: '#3f8a2a' },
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
  { clave: 'equipo', nombre: 'Equipo', quien: 'chopper', color: '#9a5ae8', texto: 'Runa y regalos' },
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
/** Pistas de la bruja que ya se encontraron (números de mundo). Clave nueva: quien no la tiene, empieza vacío. */
export function leerPistas() {
  try { const p = JSON.parse(window.localStorage.getItem('villapug.pistas.v1') || '[]'); return Array.isArray(p) ? p.filter(Number.isInteger) : []; } catch { return []; }
}
export function guardarPista(mundo) {
  const p = leerPistas();
  if (p.includes(mundo)) return false;
  try { window.localStorage.setItem('villapug.pistas.v1', JSON.stringify([...p, mundo])); } catch { /* sin almacenamiento */ }
  return true;
}

export function leerProgreso() {
  try { return parseInt(window.localStorage.getItem(CLAVE_PROGRESO) || '0', 10) || 0; } catch { return 0; }
}
export function guardarProgreso(v) {
  try {
    if (v > leerProgreso()) window.localStorage.setItem(CLAVE_PROGRESO, String(v));
  } catch { /* sin almacenamiento */ }
}
