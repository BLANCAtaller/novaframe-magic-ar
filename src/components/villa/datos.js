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
  // Se hace pasar por arbusto y brinca cuando alguien se acerca.
  acechador: {
    nombre: 'Gato acechador', r: 0.44, vel: 2.1, hp: 34, puntos: 26, dano: 12,
    escala: 1, peso: 1, acecha: 4.4,
    embiste: { cada: 2.1, vel: 9.5, dura: 0.36 },
  },
  // Lanza redes de estambre al piso: quien las pisa camina lento.
  trampero: {
    nombre: 'Gato trampero', r: 0.42, vel: 1.7, hp: 30, puntos: 26, dano: 7,
    escala: 1, peso: 0.9,
    rango: 7, recarga: 3.4, velBala: 5, danoBala: 6, red: true,
  },
  // Copia de sombra: al primer golpe y a media vida cambia de lugar.
  sombra: {
    nombre: 'Pug de niebla', r: 0.46, vel: 2.5, hp: 38, puntos: 30, dano: 12,
    escala: 1, peso: 1, brinca: true,
  },
  // Vuela por encima de todo, da vueltas y se deja caer.
  cuervo: {
    nombre: 'Cuervo de estambre', r: 0.4, vel: 3.4, hp: 24, puntos: 24, dano: 10,
    escala: 0.9, peso: 0.6, vuela: true,
  },
  // No es un gato: es un nudo de hechizo. De él salen gatos hasta que se corta.
  nudo: {
    nombre: 'Nudo de estambre', r: 0.62, vel: 0, hp: 105, puntos: 12, dano: 0,
    escala: 1.1, peso: 9, fijo: true, cosa: true,
  },
  rama: {
    nombre: 'La Rama Espinosa', r: 1.15, vel: 0, hp: 1150, puntos: 260, dano: 18,
    escala: 2.2, peso: 9, jefe: true, fijo: true, lugar: -5.4,
    velBala: 4.8, danoBala: 10, lema: '¡Las raíces avisan antes de salir!',
  },
  doble: {
    nombre: 'Los dobles de sombra', r: 0.5, vel: 4.2, hp: 620, puntos: 200, dano: 14,
    escala: 1.2, peso: 3, jefe: true, lugar: -4,
    velBala: 7, danoBala: 11, lema: '¡Juntos les pegan más fuerte!',
  },
  puerta: {
    nombre: 'La Puerta de Raíces', r: 1.35, vel: 0, hp: 1350, puntos: 320, dano: 18,
    escala: 2.4, peso: 9, jefe: true, fijo: true, lugar: -6.6,
    velBala: 5, danoBala: 11, lema: '¡Despierten las runas para abrirla!',
  },
  caldero: {
    nombre: 'El Caldero Rugiente', r: 1.3, vel: 0, hp: 1450, puntos: 420, dano: 20,
    escala: 2.2, peso: 9, jefe: true, fijo: true, lugar: -2.5,
    velBala: 5, danoBala: 12, lema: '¡Pasen por los cuatro puntos para tejer!',
  },
  espejo: {
    nombre: 'El Espejo Encantado', r: 1.3, vel: 0, hp: 1500, puntos: 700, dano: 20,
    escala: 2.4, peso: 9, jefe: true, fijo: true, lugar: -6.2,
    velBala: 5.4, danoBala: 12, lema: 'Cuando brilla, devuelve los tiros: ¡muévanse!',
  },
  guardian: {
    nombre: 'Gran Gato Ovillo', r: 1.15, vel: 0.95, hp: 1050, puntos: 180, dano: 18,
    escala: 2.5, peso: 3, jefe: true, lema: '¡Haz que se estrelle!',
    velBala: 4.6, danoBala: 10,
  },
  bruja: {
    nombre: 'La Bruja Mala del Este', r: 1.0, vel: 1.3, hp: 1100, puntos: 600, dano: 20,
    escala: 1, peso: 3, jefe: true, lema: 'Quieto con la lupa: ¡su rayo regresa!',
    velBala: 5, danoBala: 11,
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

// ─────────────────────────── Los siete mundos ───────────────────────────────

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
    jefe: 'rama',
    cautiva: null,
    tipos: ['hechizado', 'veloz', 'tejedor', 'acechador'],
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
    jefe: 'bruja',
    cautiva: 'chopper',
    tipos: ['tejedor', 'veloz', 'gordo', 'trampero'],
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
      ['abuelita', 'Esa risa… se le quebró al final. ¿Lo oyeron?'],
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
    jefe: 'doble',
    cautiva: 'topper',
    tipos: ['pug', 'sombra', 'veloz', 'sombra', 'cuervo'],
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
    clave: 'puerta',
    nombre: 'La Puerta de Raíces',
    salas: 3,
    jefe: 'puerta',
    cautiva: null,
    tipos: ['tejedor', 'gordo', 'trampero', 'sombra'],
    video: [290, 369],
    dialogo: [
      ['narra', 'La puerta de la cabaña no estaba cerrada con llave, sino con raíces mágicas y runas brillantes.'],
      ['abuelita', '¡Alto todos! La fuerza bruta no sirve aquí. Cada uno diga su habilidad especial.'],
      ['matias', 'Estas runas no son cerrojos: son un acertijo de flujo de energía. Necesitamos la vibración correcta.'],
      ['darwin', 'Las raíces huelen a savia de luna y polvo de hongo sombrío. Mis especias pueden anularlas.'],
      ['chuy', 'Mis patas conocen la piedra. Si encontramos los pilares de soporte, se debilitan.'],
      ['jesus', 'Yo desvío la energía como si fuera un río.'],
      ['gio', 'Yo siento la magia como un hilo… ¡y los hilos se desenredan!'],
      ['yoda', 'Proteger a quien desenrede, yo haré.'],
    ],
    dialogoCierre: [
      ['narra', 'Con un gran estruendo las raíces se marchitaron y la puerta se abrió, revelando un interior bañado en una extraña luz.'],
      ['chuy', '¿Ven esas marcas en el marco? Alguien midió ahí a dos niñas. Una dejó de crecer… o dejó de venir.'],
      ['abuelita', 'Yo conozco esas marcas. Luego les cuento. Primero, a casa.'],
      ['matias', 'Entonces la Abuelita sabe algo de la bruja. Lo anoto en el diario.'],
    ],
    historia: [
      'Raíces mágicas y runas brillantes cierran la puerta. La Abuelita Mona reúne a todos en un círculo: cada uno tiene una habilidad.',
      'Matías busca la vibración, Darwin neutraliza los ingredientes, Chuy y los gemelos atacan los pilares, Jesús desvía la energía y Gio desenreda el último hilo.',
    ],
    cierre: 'La puerta se abrió. Adentro, un caldero ruge solo, y en el marco hay marcas de dos niñas que crecieron juntas.',
  },
  {
    clave: 'caldero',
    nombre: 'El Caldero',
    salas: 3,
    jefe: 'caldero',
    cautiva: null,
    tipos: ['cuervo', 'gordo', 'trampero', 'pug', 'tejedor'],
    video: [369, 437],
    dialogo: [
      ['narra', '¡El caldero rugió, lanzando hilos salvajes por toda la cabaña!'],
      ['abuelita', '¡Rápido! Esa magia nos trajo y esa magia nos llevará. ¡Debemos tejer el camino a casa!'],
      ['matias', 'Yo dirijo el flujo. Darwin, los ingredientes. Chuy, ánclanos a la tierra.'],
      ['darwin', '¡Bellota, canela y tantito valor! Eso estabiliza lo que sea.'],
      ['jesus', 'Yo calmo las olas de hilo líquido. Gio, tú guía el hilo principal.'],
      ['gio', '¡Miau! Nadie suelte nada. Punto por punto.'],
    ],
    dialogoCierre: [
      ['narra', 'Con un último esfuerzo, el portal se estabilizó con los colores cálidos de Villa Pug. Uno por uno saltaron hacia la luz.'],
      ['narra', '¡Pasto suave bajo sus patas! El sol brillaba, los pájaros cantaban y el aire olía a hogar.'],
      ['yoda', '¡Sorpresa! Pug no ser. ¡Pero amigo fiel siempre!'],
      ['darwin', '¡Estofado de bellotas para todos! ¡A celebrar!'],
      ['narra', 'Mientras la fiesta seguía, una sombra de duda cruzó el rostro de la Abuelita Mona.'],
      ['abuelita', 'Matías, Chopper y Topper están demasiado callados… y sus sonrisas no llegan a sus ojos.'],
    ],
    historia: [
      'El caldero de la bruja está vivo y no quiere soltar su magia.',
      'Mona da forma a la energía con sus agujas; Matías dirige, Darwin estabiliza, Chuy ancla, Jesús calma las olas y Gio guía el hilo principal.',
    ],
    cierre: 'Volvieron a la plaza de Villa Pug. Pero la Abuelita sospecha: ¿y si esos no son sus nietos?',
  },
  {
    clave: 'espejo',
    nombre: 'La Jaula del Espejo',
    salas: 3,
    jefe: 'espejo',
    cautiva: null,
    tipos: ['sombra', 'pug', 'cuervo', 'gordo', 'sombra'],
    video: [437, 505],
    dialogo: [
      ['narra', 'Muy lejos de la celebración, en la oscura cabaña de la bruja…'],
      ['matias', 'Chopper, Topper, ¿están bien? Estamos en una jaula. Y ese espejo… muestra la plaza.'],
      ['chopper', '¡Ese soy yo! ¡Pero yo estoy aquí! ¿Quién es ese yo?'],
      ['topper', '¡Se está comiendo NUESTRO estofado!'],
      ['matias', 'Dobles de sombra. La bruja nos cambió cuando saltamos al portal. No vamos a quedarnos de patas cruzadas.'],
      ['gio', '¡Miau! Yo no me creí a ese Matías ni un minuto. Seguí el hilo hasta aquí. ¡Vámonos!'],
    ],
    dialogoCierre: [
      ['narra', 'Matías puso su lógica, Chopper su coraje y Topper su energía. Al unir sus patas, la runa estalló en luz y la jaula se deshizo.'],
      ['bruja', 'Ese espejo era mi única ventana… Desde ahí las oía cantar mientras tejían. Nadie tejía conmigo.'],
      ['matias', 'La próxima vez no mandes sombras. Toca la puerta.'],
      ['narra', 'El cuervo de tres ojos se fue sin contestar. Pero esta vez no se rio.'],
      ['narra', 'Libres al fin, salieron de la oscura bodega bajo la luna llena. Villa Pug estaba lejos y unos impostores vivían sus vidas.'],
      ['chopper', 'Vamos a recuperar nuestra casa. ¿Promesa?'],
      ['topper', '¡Promesa de pug!'],
      ['narra', 'Con la noche como testigo, los tres juraron recuperar su hogar. Fin del Capítulo 1.'],
    ],
    historia: [
      'Los verdaderos Matías, Chopper y Topper están atrapados en una jaula mágica, viendo por un espejo cómo sus dobles ocupan su lugar.',
      'La única salida es una runa oculta que pide tres cosas: lógica, coraje y energía.',
    ],
    cierre: 'Libres bajo la luna llena, los tres pugs juran recuperar su hogar. Fin del Capítulo 1.',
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
    cantidad: 0.85, vida: 0.9, dano: 0.8, vel: 0.95, recarga: 1.15, simultaneos: 6, ritmo: 0.75,
    elite: 0, pollo: 0.08, salvaciones: 2, aviso: 1.25, control: true,
  },
  aventura: {
    nombre: 'Aventura', texto: 'Un reto de verdad: esquiva, planea y no te confíes',
    cantidad: 1.2, vida: 1.25, dano: 1.3, vel: 1.1, recarga: 0.82, simultaneos: 10, ritmo: 0.5,
    elite: 0.09, pollo: 0.035, salvaciones: 1, aviso: 1, control: true,
  },
  leyenda: {
    nombre: 'Leyenda', texto: 'Sin piedad. Si caen, empieza el mundo otra vez',
    cantidad: 1.6, vida: 1.65, dano: 1.9, vel: 1.22, recarga: 0.62, simultaneos: 13, ritmo: 0.3,
    elite: 0.17, pollo: 0.02, salvaciones: 0, aviso: 0.82, control: false,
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

/** Qué gatos salen en una parte de la sala. `acto` es su entrada en salas.js. */
export function plantillaActo(mundo, acto, orden, indiceGlobal, dif = DIFICULTADES.aventura) {
  const tipos = acto.tipos || MUNDOS[mundo].tipos;
  const total = Math.min(34, Math.max(3, Math.round((8 + indiceGlobal * 0.42 + orden * 1.5) * dif.cantidad * (acto.gatos || 1))));
  return Array.from({ length: total }, (_, i) => (i < tipos.length ? tipos[i] : elegir(tipos)));
}

/** Escolta del jefe de cada mundo. */
export function escoltaJefe(mundo, dif = DIFICULTADES.aventura) {
  const M = MUNDOS[mundo];
  return Array.from({ length: Math.round((2 + mundo * 0.9) * dif.cantidad) }, () => elegir(M.tipos));
}

/** Vida y daño escalados por sala. */
export function escalaSala(indiceGlobal) {
  return { vida: 1 + indiceGlobal * 0.1 + indiceGlobal * indiceGlobal * 0.009, dano: 1 + indiceGlobal * 0.05 };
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
  vela: { nombre: 'Doña Vela', color: '#8a6428' },
  bruma: { nombre: 'Bruma, la loba', color: '#4a6a94' },
  roble: { nombre: 'Don Roble, el oso', color: '#7a4a24' },
  concha: { nombre: 'Doña Concha', color: '#2f7d5c' },
  pelayo: { nombre: 'Capitán Pelayo', color: '#2a6aa8' },
  xochi: { nombre: 'Xochi', color: '#c24a7c' },
  izel: { nombre: 'Izel', color: '#4a4560' },
  cempa: { nombre: 'Doña Cempa', color: '#b85a10' },
  descosido: { nombre: 'El Descosido', color: '#2a1a30' },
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
 * habilidad.
 *
 * Cuatro ramas con la misma forma: dos raíces, una bifurcación de dos caminos
 * y una corona arriba. `fila` 0 es la raíz y 4 la corona; `lado` es −1, 0 o 1.
 * `requiere` lista las habilidades que la abren: basta con tener UNA.
 * `mide(n)` dice en números lo que da el nivel n.
 */
export const RAMAS = [
  { clave: 'detective', nombre: 'Detective', quien: 'matias', color: '#f0ae35', texto: 'Matías pega más fuerte' },
  { clave: 'agilidad', nombre: 'Agilidad', quien: 'gio', color: '#ff8246', texto: 'Gio corre, enreda y esquiva' },
  { clave: 'cuidado', nombre: 'Cuidado', quien: 'abuelita', color: '#ee5c8c', texto: 'Más vida para los dos' },
  { clave: 'equipo', nombre: 'Equipo', quien: 'chopper', color: '#35b8ab', texto: 'La runa, los cachorros y los regalos' },
];

const pct = (n, uno) => `+${Math.round(n * uno)} %`;
export const HABILIDADES = {
  colmillos: { rama: 'detective', fila: 0, lado: 0, nombre: 'Colmillos afilados', texto: 'Todos los disparos hacen más daño.', icono: 'colmillo', costo: 1, max: 3, mide: (n) => `${pct(n, 8)} de daño` },
  ojo: { rama: 'detective', fila: 1, lado: 0, nombre: 'Ojo de detective', texto: 'Es más fácil dar golpes críticos.', icono: 'ojo', costo: 1, max: 3, requiere: ['colmillos'], mide: (n) => `${pct(n, 4)} de críticos` },
  lupa: { rama: 'detective', fila: 2, lado: -1, nombre: 'Lupa mágica', texto: 'Los golpes críticos pegan mucho más fuerte.', icono: 'olfato', costo: 2, max: 1, requiere: ['ojo'], mide: (n) => `Críticos ×${n ? '2.6' : '2'}` },
  ladrido: { rama: 'detective', fila: 3, lado: -1, nombre: 'Gran ladrido', texto: 'El disparo súper sale más seguido.', icono: 'ladrido', costo: 2, max: 2, requiere: ['lupa'], mide: (n) => `${n} tiro${n === 1 ? '' : 's'} antes` },
  firme: { rama: 'detective', fila: 2, lado: 1, nombre: 'Patas firmes', texto: 'Al quedarse quieto, Matías se concentra más rápido.', icono: 'foco', costo: 1, max: 2, requiere: ['ojo'], mide: (n) => `${pct(n, 25)} de rapidez` },
  reflejo: { rama: 'detective', fila: 3, lado: 1, nombre: 'Espejo de la verdad', texto: 'La lupa que regresa disparos se recarga antes y pega más.', icono: 'espejo', costo: 2, max: 2, requiere: ['firme'], mide: (n) => `${pct(n, 30)} de fuerza y recarga` },
  caso: { rama: 'detective', fila: 4, lado: 0, nombre: 'Caso resuelto', texto: 'Un gato al que casi no le queda hechizo se libera al siguiente golpe. No funciona con jefes.', icono: 'placa', costo: 3, max: 1, requiere: ['ladrido', 'reflejo'], mide: (n) => (n ? 'Libera con 20 % de vida' : 'Sin efecto') },

  patitas: { rama: 'agilidad', fila: 0, lado: 0, nombre: 'Patitas ligeras', texto: 'Matías y Gio corren más rápido.', icono: 'pata', costo: 1, max: 3, mide: (n) => `${pct(n, 5)} de velocidad` },
  reflejos: { rama: 'agilidad', fila: 1, lado: 0, nombre: 'Reflejos', texto: 'Disparan más seguido.', icono: 'rayo', costo: 1, max: 3, requiere: ['patitas'], mide: (n) => `${pct(n, 6)} de rapidez al disparar` },
  esquiva: { rama: 'agilidad', fila: 2, lado: -1, nombre: 'Esquiva felina', texto: 'A veces un golpe no les pega.', icono: 'esquiva', costo: 2, max: 2, requiere: ['reflejos'], mide: (n) => `${n * 8} % de esquivar` },
  arranque: { rama: 'agilidad', fila: 3, lado: -1, nombre: 'Doble desde el inicio', texto: 'Empiezan cada partida con Doble disparo.', icono: 'hueso', costo: 3, max: 1, requiere: ['esquiva'], mide: (n) => (n ? 'Doble disparo al empezar' : 'Un disparo al empezar') },
  hilo: { rama: 'agilidad', fila: 2, lado: 1, nombre: 'Hilo veloz', texto: 'Gio puede volver a enredar gatos más pronto.', icono: 'ovillo', costo: 1, max: 2, requiere: ['reflejos'], mide: (n) => `${pct(n, 20)} de recarga` },
  nudo: { rama: 'agilidad', fila: 3, lado: 1, nombre: 'Nudo ciego', texto: 'Los gatos enredados tardan más en soltarse.', icono: 'nudo', costo: 2, max: 2, requiere: ['hilo'], mide: (n) => `${pct(n, 35)} de tiempo enredados` },
  vidas: { rama: 'agilidad', fila: 4, lado: 0, nombre: 'Siete vidas', texto: 'Una vez por sala, quien fuera a caer se queda de pie.', icono: 'vidas', costo: 3, max: 1, requiere: ['arranque', 'nudo'], mide: (n) => (n ? 'Una salvada por sala' : 'Sin efecto') },

  estambre: { rama: 'cuidado', fila: 0, lado: 0, nombre: 'Suéter tejido', texto: 'Matías y Gio tienen más vida.', icono: 'sueter', costo: 1, max: 3, mide: (n) => `+${n * 10} de vida` },
  caldo: { rama: 'cuidado', fila: 1, lado: 0, nombre: 'Caldo de pollo', texto: 'Las piernas de pollo curan más.', icono: 'olla', costo: 1, max: 2, requiere: ['estambre'], mide: (n) => `${pct(n, 10)} de curación` },
  canasta: { rama: 'cuidado', fila: 2, lado: -1, nombre: 'Canasta llena', texto: 'Caen más piernas de pollo.', icono: 'pollo', costo: 2, max: 2, requiere: ['caldo'], mide: (n) => `${pct(n, 3)} de que caiga una` },
  abrazo: { rama: 'cuidado', fila: 3, lado: -1, nombre: 'Abrazo de abuela', texto: 'Cada sala empieza con un escudo.', icono: 'escudo', costo: 3, max: 1, requiere: ['canasta'], mide: (n) => (n ? '1 escudo por sala' : 'Sin escudo') },
  te: { rama: 'cuidado', fila: 2, lado: 1, nombre: 'Té de canela', texto: 'Al liberar una sala, los dos se curan un poco.', icono: 'te', costo: 1, max: 3, requiere: ['caldo'], mide: (n) => `${pct(n, 5)} de vida por sala` },
  remiendo: { rama: 'cuidado', fila: 3, lado: 1, nombre: 'Remiendo', texto: 'Cuando un escudo aguanta un golpe, también cura.', icono: 'aguja', costo: 2, max: 1, requiere: ['te'], mide: (n) => `+${n * 10} de vida por escudo` },
  cuna: { rama: 'cuidado', fila: 4, lado: 0, nombre: 'Canción de cuna', texto: 'Si alguien queda con poca vida, los gatos se adormecen 3 segundos. Una vez por sala.', icono: 'luna', costo: 3, max: 1, requiere: ['abrazo', 'remiendo'], mide: (n) => (n ? 'Una vez por sala' : 'Sin efecto') },

  unidos: { rama: 'equipo', fila: 0, lado: 0, nombre: 'Patas unidas', texto: 'La runa se carga liberando menos gatos.', icono: 'runa', costo: 1, max: 3, mide: (n) => `${n} gato${n === 1 ? '' : 's'} menos` },
  levantar: { rama: 'equipo', fila: 1, lado: 0, nombre: '¡Levántate!', texto: 'Levantan más rápido a quien se cayó.', icono: 'levantar', costo: 1, max: 2, requiere: ['unidos'], mide: (n) => `${pct(n, 25)} de rapidez` },
  generosa: { rama: 'equipo', fila: 2, lado: -1, nombre: 'Abuelita generosa', texto: 'Hay más regalos para escoger.', icono: 'regalo', costo: 2, max: 1, requiere: ['levantar'], mide: (n) => `${n ? 4 : 3} regalos` },
  fortuna: { rama: 'equipo', fila: 3, lado: -1, nombre: 'Fortuna', texto: 'Ganan más puntos y experiencia.', icono: 'trebol', costo: 2, max: 2, requiere: ['generosa'], mide: (n) => `${pct(n, 15)} de experiencia` },
  cachorros: { rama: 'equipo', fila: 2, lado: 1, nombre: 'Cachorros valientes', texto: 'Los amigos que rescatas pegan más fuerte.', icono: 'cachorro', costo: 1, max: 2, requiere: ['levantar'], mide: (n) => `${pct(n, 30)} de daño de los amigos` },
  bendita: { rama: 'equipo', fila: 3, lado: 1, nombre: 'Runa que cura', texto: 'Al usar la runa, los dos recuperan vida.', icono: 'corazon', costo: 2, max: 2, requiere: ['cachorros'], mide: (n) => `${pct(n, 15)} de vida` },
  manada: { rama: 'equipo', fila: 4, lado: 0, nombre: 'Mejor juntos', texto: 'Matías y Gio pegan más fuerte cuando están cerca.', icono: 'manada', costo: 3, max: 1, requiere: ['fortuna', 'bendita'], mide: (n) => (n ? '+15 % de daño juntos' : 'Sin efecto') },
};
export const CLAVES_HABILIDADES = Object.keys(HABILIDADES);

/** Experiencia total para llegar a un nivel (nivel 1 = 0). */
export function xpParaNivel(n) {
  return n <= 1 ? 0 : Math.round(50 * (n - 1) + 14 * (n - 1) * (n - 1));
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

/** Está abierta: es raíz o ya se tiene una de las que la abren. */
export function habilidadAbierta(a, clave) {
  const R = HABILIDADES[clave].requiere;
  return !R || (a.aprendidas[clave] || 0) > 0 || R.some((k) => (a.aprendidas[k] || 0) > 0);
}
/** Puede aprenderse (o subir) ahora: hay puntos, no está al máximo y su camino está abierto. */
export function puedeAprender(a, clave) {
  const H = HABILIDADES[clave];
  const ya = a.aprendidas[clave] || 0;
  if (ya >= H.max || a.puntos < H.costo) return false;
  return habilidadAbierta(a, clave);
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
    foco: 1 + n('firme') * 0.25,
    lupa: 1 + n('reflejo') * 0.3,
    caso: n('caso') ? 0.2 : 0,
    hiloPrisa: 1 + n('hilo') * 0.2,
    hiloDura: 1 + n('nudo') * 0.35,
    vidas: n('vidas') > 0,
    te: n('te') * 0.05,
    remiendo: n('remiendo') * 10,
    cuna: n('cuna') > 0,
    amigos: 1 + n('cachorros') * 0.3,
    runaCura: n('bendita') * 0.15,
    manada: n('manada') ? 0.15 : 0,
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
