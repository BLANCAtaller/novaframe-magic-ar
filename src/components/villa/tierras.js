/**
 * Las tierras más allá de Villa Pug: Bosque Hondo, Costa Caracola y Valle de
 * Medianoche. Solo datos: lugares, vecinos, misiones, diálogos y lo que hay en
 * el suelo. `crearAldea({ mapa })` las simula y cada arte-*.js las dibuja.
 *
 * Tipos de misión además de los del pueblo: `ir` (llegar a un lugar), `escoltar`
 * (alguien camina contigo), `encender` (ofrendas), `canasta` (ganar un nivel del
 * minijuego) y `huir` (escapar de El Descosido).
 */

import { clamp, TAU, semilla } from './datos.js';
import { PUEBLO } from './aldea.js';

const siempre = () => true;
const LADO_TIERRA = { x: 36, z: 36 };
/** Arco de regreso: siempre al sur, por donde se llega. */
const REGRESO = [{ a: 'aldea', x: 0, z: 33, sale: [0, -2.8], nombre: 'Villa Pug', tono: '#ffc94d' }];

/** Reparte piezas sin estorbar caminos, vecinos ni objetos. */
function sembrador(T, numero) {
  const az = semilla(numero), lista = [];
  const quietos = [...T.pasajes.map((p) => [p.x, p.z, 3]), ...Object.values(T.vecinos).map((v) => [v.x, v.z, 2.6]), ...Object.values(T.objetos).flat().map((o) => [o.x, o.z, 1.2]),
    ...T.botones.map((o) => [o.x, o.z, 1]), ...T.sitios.map((o) => [o.x, o.z, 1.8]), ...T.luces.map((o) => [o.x, o.z, 2.4]), ...T.misiones.filter((m) => m.meta?.x !== undefined).map((m) => [m.meta.x, m.meta.z, 2.4]), ...T.zonas.map((q) => [q.llega[0], q.llega[1], 1.6])];
  const separa = (o, x, z) => (o.caja ? Math.hypot(Math.max(0, Math.abs(o.x - x) - o.caja[0]), Math.max(0, Math.abs(o.z - z) - o.caja[1])) : Math.hypot(o.x - x, o.z - z) - (o.r || 0.4));
  const camino = (x, z, m) => T.caminos.some((c) => c.some((p, i) => {
    if (!i) return false;
    const [ax, az2] = c[i - 1], vx = p[0] - ax, vz = p[1] - az2, k = clamp(((x - ax) * vx + (z - az2) * vz) / (vx * vx + vz * vz || 1), 0, 1);
    return Math.hypot(x - ax - vx * k, z - az2 - vz * k) < m;
  }));
  const poner = (o) => { lista.push({ rot: 0, tam: 1, ...o }); };
  const libre = (x, z, r, aire = 0.5) => Math.abs(x) < T.lado.x - 1 && Math.abs(z) < T.lado.z - 1 && !lista.some((o) => separa(o, x, z) < r + aire) && !quietos.some(([a, b, m]) => Math.hypot(a - x, b - z) < r + m);
  /** Riega `n` piezas en un rectángulo [x0, z0, x1, z1]. */
  const regar = (tipo, n, [x0, z0, x1, z1], { r = 0, tam = [0.85, 1.35], aire = 0.8, paso = 2, si = siempre, ...mas } = {}) => {
    for (let i = 0, k = 0; i < n * 14 && k < n; i++) {
      const x = x0 + az() * (x1 - x0), z = z0 + az() * (z1 - z0);
      if (!si(x, z) || camino(x, z, paso + r) || !libre(x, z, r, aire)) continue;
      k++;
      poner({ tipo: typeof tipo === 'string' ? tipo : tipo[Math.floor(az() * tipo.length)], x, z, r, tam: tam[0] + az() * (tam[1] - tam[0]), rot: az() * TAU, tono: Math.floor(az() * 3), ...mas });
    }
  };
  return { az, lista, poner, libre, camino, regar };
}
/** Círculos invisibles a lo largo de una línea: orillas de agua. */
function orillar(poner, puntos, r, abre = () => false) {
  for (let i = 1; i < puntos.length; i++) {
    const [ax, az] = puntos[i - 1], [bx, bz] = puntos[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / (r * 0.8));
    for (let k = 0; k < n; k++) { const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n; if (!abre(x, z)) poner({ tipo: 'choque', x, z, r }); }
  }
}
const puntosDe = (pre, lista, mas = {}) => lista.map(([x, z], i) => ({ id: `${pre}${i}`, x, z, rot: i * 0.9, ...mas }));
const tesoros = (lista) => lista.map(([x, z], id) => ({ id, x, z }));

// ───────────────────────────── Bosque Hondo ─────────────────────────────────

export const HONDO = {
  clave: 'hondo', nombre: 'Bosque Hondo', guardado: 'villapug.tierra.hondo.v1', inicio: [0, 29], primera: 'claro',
  lado: LADO_TIERRA, campo: { clave: 'campo', nombre: 'Entre los árboles viejos' }, portales: [], pasajes: REGRESO, luces: [], descosido: null,
  zonas: [
    { clave: 'claro', nombre: 'Claro de los Búhos', x: 0, z: 26, r: 8, llega: [0, 28.4] },
    { clave: 'penas', nombre: 'Peñas de la Luna', x: 24, z: 20, r: 9, llega: [18.4, 21] },
    { clave: 'colmenar', nombre: 'El Colmenar', x: -24, z: 21, r: 8.5, llega: [-18, 21.6] },
    { clave: 'arroyo', nombre: 'Arroyo Cantor', x: 0, z: 5, r: 7, llega: [0, 9.6] },
    { clave: 'cueva', nombre: 'Cueva de Don Roble', x: 24, z: -11, r: 9, llega: [20, -7] },
    { clave: 'anillo', nombre: 'Anillo de Hongos', x: -24, z: -10, r: 9, llega: [-19.5, -8] },
    { clave: 'hueco', nombre: 'El Árbol Hueco', x: 0, z: -27, r: 9, llega: [0, -19.6] },
  ],
  caminos: [
    [[0, 33], [0, 24], [0, 5], [0, -8], [0, -22]], [[0, 24], [12, 22], [24, 20]], [[0, 24], [-12, 22], [-24, 21]],
    [[0, -6], [12, -7], [24, -10]], [[0, -6], [-12, -7], [-24, -10]], [[24, 20], [27, 8], [24, -6]], [[-24, 21], [-27, 8], [-24, -6]],
  ],
  /** Arroyo que cruza el bosque, con tres puentes. */
  rio: { puntos: [[-38, 4], [-26, 6.4], [-13, 3.6], [0, 5], [13, 7], [26, 4.4], [38, 6.6]], ancho: 2.7, puentes: [{ x: 0, z: 5, rot: 0 }, { x: 27, z: 4.7, rot: 0 }, { x: -27, z: 6.2, rot: 0 }] },
  vecinos: {
    vela: { x: 3.4, z: 22.6, mira: 1.6 }, bruma: { x: 21.6, z: 17.2, mira: 1.8 }, roble: { x: 20.6, z: -10.4, mira: 1.6 }, abuelita: { x: 0.4, z: -22.6, mira: 1.6 },
  },
  nombres: { vela: 'Doña Vela', bruma: 'Bruma', roble: 'Don Roble', abuelita: 'la Abuelita Mona' },
  rutinas: {
    vela: { vel: 0.8, pasos: [[0, 0, 'mira', 6], [1.2, 0.8, 'saluda', 2]] }, bruma: { vel: 2.4, pasos: [[0, 0, 'mira', 5], [2, 1.2, 'mira', 2], [-1.6, 1.6, 'mira', 3]] },
    roble: { vel: 0.8, pasos: [[0, 0, 'mira', 8], [1.2, 1.4, 'mira', 3]] }, abuelita: { vel: 0.9, pasos: [[0, 0, 'teje', 9], [0.8, 1, 'mira', 3]] },
  },
  objetos: {
    pantufla: puntosDe('pa', [[1.4, 14], [-6, 11.4], [-1.6, 0.4], [6.4, -4.4], [-6.6, -12.6]]),
    panal: puntosDe('pn', [[-27.6, 24.6], [-20.4, 26.4], [-29.8, 17.4], [-19, 16.4]]),
    luciernaga: puntosDe('lu', [[-26, -13], [-20.6, -14.6], [-29.4, -6.6], [-22.4, -5], [-14.6, -14]], { color: '#e8ff6a' }),
  },
  nombresObjeto: { pantufla: 'Huella de pantufla', panal: 'Panal', luciernaga: 'Luciérnaga' },
  botones: tesoros([[9.4, 28.6], [30.4, 25.4], [-31, 27], [-12, 15.4], [12.6, 13], [31.6, -2.6], [29, -19.4], [13.4, -21.6], [-13.6, -23], [-31.6, -17]]),
  tesoro: { uno: 'Pluma', xp: 40, xpTodos: 450, titulo: '¡Todas las plumas doradas!', texto: 'Doña Vela ya puede volver a escribir la historia del bosque' },
  sitios: [
    { clave: 'puente', x: 3.2, z: 9, r: 1.5, accion: 'Escuchar el arroyo', dice: [[['narra', 'El arroyo canta bajito. Si te quedas quieto, casi se entiende la letra: habla de una casa con olor a canela.']], [['gio', 'Hay un pez que me está viendo feo.'], ['matias', 'Tú lo viste feo primero.']]] },
    { clave: 'runas', x: -24, z: -15.6, r: 1.8, accion: 'Leer la piedra', dice: [[['narra', '«Aquí bailaron los primeros hongos la noche en que el bosque aprendió a guardar secretos.»']], [['narra', '«Quien teja sin cariño tendrá hilo hermoso y manos frías.» Alguien rayó la piedra con una aguja, hace mucho.']]] },
    { clave: 'eco', x: 27.4, z: 24.6, r: 1.8, accion: 'Aullar a la luna', dice: [[['matias', '¡Auuu…guau!'], ['narra', 'De las peñas contestan siete aullidos. Uno se está riendo.']]] },
    { clave: 'nido', x: 5.6, z: 26.4, r: 1.6, accion: 'Asomarse al nido', dice: [[['narra', 'Tres tecolotitos dormidos. Uno abre un ojo, decide que eres un sueño y lo vuelve a cerrar.']]] },
  ],
  misiones: [
    { clave: 'ho-noche', titulo: 'La noche que no volvió', tipo: 'hablar', da: 'vela', xp: 60, texto: 'Pregunta a Doña Vela por la Abuelita', dar: [
      ['vela', 'Uuh… ¿Quién anda sin lámpara a estas horas? Ah. El pug de la lupa. Ya se habían tardado.'],
      ['matias', 'La Abuelita salió ayer por lana de musgo y no llegó a cenar. Ella nunca falta a la cena.'],
      ['vela', 'Pasó por aquí. Buscaba la lana que crece en el Árbol Hueco: es la única que guarda el calor de quien la teje.'],
      ['gio', '¿Y por qué no regresó?'],
      ['vela', 'Porque el bosque hondo se mueve de noche. Los caminos se acuestan a dormir donde quieren. Sigan sus pantuflas, no los caminos.'],
    ] },
    { clave: 'ho-pantuflas', titulo: 'Sigan sus pantuflas', tipo: 'recoger', objeto: 'pantufla', meta: 5, da: 'auto', entrega: null, xp: 110, texto: 'Sigue las huellas de pantufla de la Abuelita', fin: [
      ['matias', 'Aquí se detuvo… y aquí corrió. ¡La Abuelita no corre desde la feria del año pasado!'],
      ['gio', 'Mira el lodo. Patas grandes, muchas. Lobos.'],
      ['matias', 'Entonces vamos a hablar con los lobos.'],
      ['gio', 'Miau. Qué buen plan. Fue un gusto conocerte.'],
    ] },
    { clave: 'ho-manada', titulo: 'La manada de Bruma', tipo: 'liberar', zona: 'penas', meta: 5, da: 'bruma', entrega: 'bruma', xp: 190, texto: 'Libera a los lobos de las Peñas de la Luna', dar: [
      ['bruma', 'Ni un paso más. No estoy hechizado, así que esta mordida sería por decisión propia.'],
      ['matias', 'Buscamos a una abuelita con chongo, lentes y agujas de tejer.'],
      ['bruma', 'Mis lobos la siguieron, sí. Pero no para comerla. Tienen hilo púrpura en los ojos y no me reconocen. A mí, que los enseñé a aullar.'],
      ['bruma', 'No sé pedir ayuda. Así que esto no es pedir ayuda. Es… contarte algo mientras te vas para allá.'],
      ['gio', 'Está pidiendo ayuda.'],
    ], entregar: [
      ['bruma', 'Volvieron. El más chico me llamó «papá» y luego hizo como que tosía.'],
      ['bruma', 'La señora está viva. Los enredó a ellos con su propio estambre para escapar. La respeto mucho.'],
      ['bruma', 'Mientras estés en este bosque, correré a tu lado. No es amistad. Es… bueno. Es amistad.'],
    ] },
    { clave: 'ho-miel', titulo: 'Lo que huele Don Roble', tipo: 'recoger', objeto: 'panal', meta: 4, da: 'roble', entrega: 'roble', xp: 140, texto: 'Junta panales en el Colmenar para Don Roble', dar: [
      ['roble', 'Mmm… ¿Ya es primavera? ¿No? Entonces vuelvan en primavera.'],
      ['bruma', 'Oso. Necesitamos tu nariz. La mejor nariz del bosque.'],
      ['roble', 'La nariz funciona con miel. Yo no puse las reglas. …Bueno, sí las puse, pero hace mucho.'],
      ['matias', 'Cuatro panales. Trato hecho, Don Roble.'],
    ], entregar: [
      ['roble', 'Mmmm. Canela, lana mojada y pan de ayer. Esa abuelita está en el Árbol Hueco, al norte.'],
      ['roble', 'Pero adentro está oscuro. Oscuro de verdad, del que se come las lámparas. Sólo le tiene respeto a las luciérnagas del Anillo.'],
    ] },
    { clave: 'ho-luces', titulo: 'Cinco luciérnagas', tipo: 'recoger', objeto: 'luciernaga', meta: 5, da: 'auto', entrega: 'vela', xp: 140, texto: 'Pide cinco luciérnagas en el Anillo de Hongos', entregar: [
      ['vela', 'Uuh, qué honor. Ellas no van con cualquiera. Hace años no van con nadie.'],
      ['vela', 'La última que las llevó fue una muchacha que tejía precioso. Entró al Árbol Hueco buscando calor… y salió con más frío.'],
      ['gio', '¿Y quién era?'],
      ['vela', 'Un nombre que la Abuelita todavía dice dormida. Ahora vengan: la puerta del árbol está cerrada con un tejido. Hay que saber acomodarlo.'],
    ] },
    { clave: 'ho-puerta', titulo: 'La puerta tejida', tipo: 'canasta', nivel: 4, da: 'vela', con: 'vela', entrega: null, xp: 150, texto: 'Resuelve el tejido de Doña Vela en La Canasta', dar: [
      ['vela', 'Junta los hilos iguales, de tres en tres. Practica conmigo: el árbol siente cuando lo haces de prisa.'],
    ], fin: [['vela', '¡Uuh! ¿Oyeron? Crujió. El Árbol Hueco abrió la puerta. ¡Corran al norte!']] },
    { clave: 'ho-hallar', titulo: 'El Árbol Hueco', tipo: 'ir', meta: { x: 0, z: -20, r: 3, texto: 'El Árbol Hueco' }, da: 'auto', entrega: null, xp: 120, texto: 'Llega al Árbol Hueco', fin: [
      ['abuelita', '¿Matías? ¡Ay, mi niño! Mira nada más cómo vienes. ¿Ya cenaste?'],
      ['matias', '¡Abuelita! ¡Todo el bosque la está buscando!'],
      ['abuelita', 'Me torcí la patita huyendo de esos perros grandotes. Muy guapos, por cierto. Y me metí aquí a esperarlos tejiendo.'],
      ['gio', 'Tejió… dos bufandas. ¿Para quién es la segunda?'],
      ['abuelita', 'Para alguien que siempre tuvo las manos frías. Pero esa historia va con chocolate caliente. ¿Me acompañan a casa?'],
    ] },
    { clave: 'ho-escolta', titulo: 'Del brazo de la Abuelita', tipo: 'escoltar', quien: 'abuelita', meta: { x: 0, z: 27.6, texto: 'Claro de los Búhos' }, da: 'auto', entrega: 'vela', xp: 260, galletas: 120, texto: 'Acompaña a la Abuelita hasta el Claro de los Búhos', entregar: [
      ['vela', 'Uuh… Ahí van: una abuela, un pug, una gata, un lobo que no es su amigo y un oso que se despertó en invierno.'],
      ['roble', 'Sólo vine por si sobraba miel.'],
      ['abuelita', 'Sobra cena. Vénganse todos el domingo. Y tú, lobito: estás en los huesos.'],
      ['bruma', '…Sí, señora.'],
      ['vela', 'Esto lo voy a escribir. Falta pluma, eso sí. Se me cayeron diez, doradas, por todo el bosque.'],
    ] },
  ],
  charlas: {
    vela: [[['vela', 'Uuh. De noche se ve mejor. Lo que pasa es que de día nadie quiere admitirlo.']], [['vela', 'Diez plumas doradas, muchacho. Una por cada historia que se me olvidó.']]],
    bruma: [[['bruma', 'Un lobo solo aúlla. Una manada canta.']], [['bruma', 'Tu gata me quitó mi lugar junto al fuego. No voy a pelear por eso. …Mucho.']]],
    roble: [[['roble', 'Yo no duermo tanto. Descanso los ojos. Tres meses.']], [['roble', 'Si ves abejas, diles que lo siento. Ellas saben por qué.']]],
    abuelita: [[['abuelita', 'La lana de musgo no pica y no olvida. Por eso cuesta tanto trabajo.']]],
  },
  desmayo: { x: 1.6, z: 27.6, texto: 'Doña Vela te lleva al claro' },
  // Bruma deja su puesto cuando empieza a correr al lado de Matías.
  presente: (clave, P) => (clave === 'abuelita' ? P.mision >= 6 && !P.fin : clave !== 'bruma' || P.mision < 3),
  cupos: (P) => ({ penas: P.mision >= 2 ? (P.mision > 2 ? 2 : 4) : 0, anillo: P.mision >= 3 ? 4 : 0, cueva: 0, arroyo: P.mision >= 5 ? 3 : 0, hueco: P.mision >= 5 && !P.fin ? 4 : 2 }),
  clases: { penas: 'lobo', hueco: 'lobo' }, companero: { clave: 'bruma', desde: 3 },
};
HONDO.decor = (() => {
  const S = sembrador(HONDO, 7101), { poner, regar, az } = S, L = HONDO.lado, R = HONDO.rio;
  const lejosRio = (x, z) => R.puntos.every((p, i) => !i || distanciaRio(R.puntos[i - 1], p, x, z) > R.ancho + 1.2);
  orillar(poner, R.puntos, 1.9, (x, z) => R.puentes.some((p) => Math.abs(p.x - x) < 3.2));
  // Barandales: por el puente se pasa derecho.
  for (const p of R.puentes) for (const l of [-1, 1]) poner({ tipo: 'choque', x: p.x + l * 2.15, z: p.z, caja: [0.4, 2.6] });
  poner({ tipo: 'casabuho', x: 4.6, z: 20, r: 1.7 });
  poner({ tipo: 'cueva', x: 25.4, z: -15.4, caja: [4.2, 2.6] });
  poner({ tipo: 'arbolhueco', x: 0, z: -28.4, caja: [4, 3.4] });
  for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; poner({ tipo: 'hongote', x: -24 + Math.cos(a) * 6.2, z: -10 + Math.sin(a) * 6.2, r: i % 3 ? 0.55 : 0, tam: i % 3 ? 0.9 + az() * 0.7 : 0.4, tono: i % 3, rot: a }); }
  poner({ tipo: 'piedraruna', x: -24, z: -17.4, r: 1, tam: 1.3 });
  for (const [x, z] of [[-26.4, 26.8], [-21.6, 19], [-29.4, 21.2], [-18.4, 24.4]]) poner({ tipo: 'colmena', x, z, r: 0.6, rot: az() * 6 });
  for (const [x, z, t] of [[28.6, 18.4, 1.5], [22.4, 25.4, 1.3], [30.4, 21.8, 1.8], [17.6, 16.2, 1], [25.6, 27.6, 1.6]]) poner({ tipo: 'penasco', x, z, r: 1.15 * t, tam: t, rot: az() * 6 });
  for (const [x, z, g] of [[8.6, 14.4, 0.4], [-9.4, -14.6, 2.2], [13.6, -15.4, 1.1]]) poner({ tipo: 'tronco', x, z, r: 1.1, rot: g });
  regar('arbolviejo', 26, [-L.x, -L.z, L.x, L.z], { r: 1, tam: [0.9, 1.35], aire: 2.6, paso: 2.2, si: lejosRio });
  regar(['pinohondo', 'pinohondo', 'encino'], 74, [-L.x, -L.z, L.x, L.z], { r: 0.5, tam: [0.9, 1.6], aire: 1.5, paso: 2.1, si: lejosRio });
  regar('roca', 16, [-L.x, -L.z, L.x, L.z], { r: 0.75, tam: [0.8, 1.3], si: lejosRio });
  regar('tocon', 9, [-30, -30, 30, 30], { r: 0.55, si: lejosRio });
  regar('helecho', 130, [-L.x, -L.z, L.x, L.z], { aire: 0.15, paso: 1.3, si: lejosRio });
  regar('hongo', 70, [-L.x, -L.z, L.x, L.z], { tam: [0.5, 1.3], aire: 0.1, paso: 1.4, si: lejosRio });
  cercar(poner, az, L, ['pinohondo', 'arbolviejo']);
  return S.lista;
})();
function distanciaRio(a, b, x, z) {
  const vx = b[0] - a[0], vz = b[1] - a[1], k = clamp(((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz), 0, 1);
  return Math.hypot(x - a[0] - vx * k, z - a[1] - vz * k);
}
/** Dos filas de árboles que cierran la tierra. */
function cercar(poner, az, L, tipos, norte = true) {
  for (let k = -L.x - 2; k <= L.x + 2; k += 2.7) for (const [x, z] of [[k, -L.z - 1], [k, L.z + 1.5], [-L.x - 1, k], [L.x + 1, k]]) {
    if (!norte && z < -10) continue;
    poner({ tipo: az() < 0.75 ? tipos[0] : tipos[1], x: x * (1 + (az() < 0.5 ? 0.06 : 0)) + az() - 0.5, z: z * (1 + (az() < 0.5 ? 0.05 : 0)) + az() - 0.5, r: 0, tam: 1.1 + az() * 0.5, rot: az() * 6, tono: Math.floor(az() * 3), orilla: true });
  }
}

// ───────────────────────────── Costa Caracola ───────────────────────────────

/** Hasta dónde llega la arena hacia el norte; más allá es mar. */
const orillaCosta = (x) => -13 + Math.sin(x * 0.27) * 1.4 - 13.5 * Math.exp(-(((x - 23) / 6.5) ** 2));
export const COSTA = {
  clave: 'costa', nombre: 'Costa Caracola', guardado: 'villapug.tierra.costa.v1', inicio: [0, 29], primera: 'arena',
  lado: LADO_TIERRA, campo: { clave: 'campo', nombre: 'Arena tibia' }, portales: [], pasajes: REGRESO, luces: [], descosido: null, companero: null,
  orilla: orillaCosta,
  zonas: [
    { clave: 'arena', nombre: 'Playa del Arco', x: 0, z: 26, r: 7.5, llega: [0, 28.4] },
    { clave: 'caleta', nombre: 'Caleta de Pescadores', x: -6, z: 4, r: 9, llega: [-3, 8.4] },
    { clave: 'muelle', nombre: 'El Muelle Largo', x: 4, z: -14, r: 6, llega: [4, -9.4] },
    { clave: 'faro', nombre: 'Punta del Faro', x: 23, z: -17, r: 8, llega: [21.4, -11] },
    { clave: 'pozas', nombre: 'Pozas de Marea', x: 25, z: 4, r: 8, llega: [19.6, 5] },
    { clave: 'barco', nombre: 'El Barco Dormido', x: -25, z: -4, r: 8.5, llega: [-19, -1] },
    { clave: 'manglar', nombre: 'Manglar de Xochi', x: -24, z: 22, r: 9, llega: [-17.6, 22] },
    { clave: 'dunas', nombre: 'Dunas del Cangrejo', x: 23, z: 23, r: 9, llega: [17, 22] },
  ],
  caminos: [
    [[0, 33], [0, 22], [-3, 8], [2, -6], [4, -13]], [[0, 22], [-12, 22], [-24, 22]], [[0, 22], [12, 22], [23, 23]],
    [[-3, 8], [-14, 2], [-24, -1]], [[2, -4], [14, 2], [25, 4]], [[14, 1], [20, -8], [22, -16]],
  ],
  muelle: { x: 4, z0: -12, z1: -25, ancho: 1.7 },
  vecinos: { concha: { x: 18.6, z: -13.4, mira: 1.8 }, pelayo: { x: -4.6, z: 1.8, mira: 1.4 }, xochi: { x: -20.6, z: 19.6, mira: 1.5 } },
  nombres: { concha: 'la Capitana Concha', pelayo: 'Pelayo', xochi: 'Xochi' },
  rutinas: {
    concha: { vel: 0.6, pasos: [[0, 0, 'mira', 7], [1, 1, 'saluda', 2]] }, pelayo: { vel: 1.3, pasos: [[0, 0, 'cocina', 5], [2, 1, 'mira', 3], [-1.6, 1.2, 'mira', 3]] },
    xochi: { vel: 2, pasos: [[0, 0, 'mira', 2], [1.6, 1, 'juega', 2], [-1.4, 1.2, 'juega', 1.6]] },
  },
  objetos: {
    caracola: puntosDe('ca', [[8.6, 27], [-9.4, 14], [12.4, 10], [-14.6, -7], [28.6, -2.4], [13.4, -7]], { color: '#ffb3a0' }),
    botella: puntosDe('bo', [[-29.4, 1.4], [-20.4, -8.4], [4, -22.6], [29, 9]], { color: '#8fe8d0' }),
    perla: puntosDe('pe', [[22, 1], [28.4, 5.6], [24.6, 9.4]], { color: '#fff4fb' }),
  },
  nombresObjeto: { caracola: 'Caracola cantora', botella: 'Botella', perla: 'Perla de luz' },
  botones: tesoros([[-10, 29], [30.6, 29], [12.6, 16], [31.4, 14.6], [-31, 28.4], [-31.4, 12.6], [-12.4, -10.4], [9.4, -9.6], [27, -13], [-31, -8.6]]),
  tesoro: { uno: 'Estrella', xp: 35, xpTodos: 420, titulo: '¡Todas las estrellas de mar!', texto: 'La Capitana ya puede leer el cielo desde la arena' },
  sitios: [
    { clave: 'fogata', x: -8.6, z: 7, r: 1.7, accion: 'Asar un elote', dice: [[['narra', 'El elote queda dorado, con limón y chile. Gio se queda con el tuyo. Así es la vida.']]] },
    { clave: 'mirador', x: 4, z: -23, r: 1.8, accion: 'Mirar el horizonte', dice: [[['narra', 'Lejos, una ballena sopla. Si uno levanta la pata, ella levanta la cola.']], [['matias', 'El mar es como un plato de sopa que nunca se acaba.'], ['gio', 'Con peces. Una sopa perfecta.']]] },
    { clave: 'timon', x: -24, z: 1.6, r: 1.9, accion: 'Girar el timón', dice: [[['narra', 'El barco cruje, contento. Lleva cuarenta años varado, pero todavía sueña que navega.']]] },
    { clave: 'castillo', x: 9.6, z: 22.6, r: 1.6, accion: 'Mejorar el castillo', dice: [[['narra', 'Le pones una torre más. Un cangrejito te da la mano. Ahora eres arquitecto real.']]] },
  ],
  misiones: [
    { clave: 'co-faro', titulo: 'El faro que se quedó sin luz', tipo: 'hablar', da: 'concha', xp: 60, texto: 'Habla con la Capitana Concha en la Punta del Faro', dar: [
      ['concha', '¡Alto ahí, marineros de agua dulce! …Ah, son visitas. Pasen, pasen. Hace años que no hay visitas.'],
      ['matias', 'Soy el Alcalde Detective de Villa Pug. ¿Por qué está apagado el faro?'],
      ['concha', 'Porque la luz no era fuego, muchacho. Era una perla. Y una noche de tormenta se partió en tres y se fue al agua.'],
      ['concha', 'Desde entonces los barcos dan vueltas afuera, buscando una costa que no encuentran. Entre ellos, el de alguien que yo espero.'],
    ] },
    { clave: 'co-caracolas', titulo: 'La canción de las caracolas', tipo: 'recoger', objeto: 'caracola', meta: 6, da: 'xochi', entrega: 'xochi', xp: 130, texto: 'Junta las seis caracolas cantoras', dar: [
      ['xochi', '¡Hola hola hola! Soy Xochi. Si me quitas una patita, me sale otra. ¡No lo hagas! Pero me sale.'],
      ['xochi', 'La perla cantaba, ¿sabías? Y las caracolas se aprendieron su canción. Si juntamos seis, ¡nos dicen dónde cayó!'],
      ['gio', 'Me cae bien. Habla como Topper con azúcar.'],
    ], entregar: [
      ['xochi', 'Shhh… escuchen. «Donde el mar se queda a dormir en las piedras…» ¡Las Pozas de Marea!'],
      ['xochi', 'Pero nadie puede entrar sin las redes de Pelayo, y a Pelayo le robaron las redes. ¡Qué enredo! Literal.'],
    ] },
    { clave: 'co-cangrejos', titulo: 'Ladrones de ocho patas', tipo: 'liberar', zona: 'dunas', meta: 6, da: 'pelayo', entrega: 'pelayo', xp: 190, texto: 'Libera a los cangrejos de las Dunas', dar: [
      ['pelayo', 'Treinta años pescando y nunca me habían asaltado unos mariscos.'],
      ['pelayo', 'Traen los ojos púrpura y se llevaron todas mis redes a las dunas. Caminan de lado, pero roban derecho.'],
      ['matias', 'Un hilo púrpura hasta en la playa… La marea lo trae de lejos.'],
    ], entregar: [
      ['pelayo', 'Vinieron en fila a pedirme perdón. Uno me trajo una flor. ¿Cómo te enojas con eso?'],
      ['pelayo', 'Las redes están hechas un nudo, eso sí. Xochi tiene deditos para eso. Llévaselas.'],
    ] },
    { clave: 'co-redes', titulo: 'Deditos de ajolote', tipo: 'canasta', nivel: 7, da: 'xochi', con: 'xochi', entrega: null, xp: 150, texto: 'Desenreda las redes con Xochi en La Canasta', dar: [
      ['xochi', '¡Es como mi juego favorito! Juntas tres iguales y ¡pum!, se suelta el nudo. Tú primero.'],
    ], fin: [['xochi', '¡Lo logramos! Siempre quise decir eso. Oigan, había papelitos atorados en la red. ¡Son pedazos de una carta!']] },
    { clave: 'co-botellas', titulo: 'Cartas en botella', tipo: 'recoger', objeto: 'botella', meta: 4, da: 'auto', entrega: null, xp: 140, texto: 'Busca las cuatro botellas con cartas', fin: [
      ['matias', '«Concha: si lees esto, sigo dando vueltas. No es que me haya ido. Es que no encuentro la luz.»'],
      ['gio', '«Guárdame un lugar en el muelle. Llevo cuarenta años guardándote el mío.» Firma… Capitán Tadeo.'],
      ['matias', 'Me entró arena en el ojo.'],
      ['gio', 'A mí también. En los dos.'],
    ] },
    { clave: 'co-perlas', titulo: 'Tres pedazos de luna', tipo: 'recoger', objeto: 'perla', meta: 3, da: 'auto', entrega: 'concha', xp: 260, galletas: 120, texto: 'Saca los tres pedazos de perla de las Pozas de Marea', entregar: [
      ['matias', 'Capitana, encontramos la perla. Y esto. Son cartas. Son para usted.'],
      ['concha', '…Tadeo. Viejo terco. Cuarenta años creyendo que no quiso volver.'],
      ['concha', 'Ayúdenme con la perla, que me tiemblan las aletas. Una vuelta, otra… ¡Ahí está! ¡Que se vea hasta el fin del mundo!'],
      ['narra', 'El faro despierta. Muy lejos, en la orilla del cielo, una lucecita contesta: tres destellos cortos y uno largo.'],
      ['concha', 'Es él. Llegará con la marea. ¿Cómo me veo?'],
      ['xochi', '¡Como novia!'],
    ] },
  ],
  charlas: {
    concha: [[['concha', 'Una tortuga nunca llega tarde. Llega con buen paso.']], [['concha', 'Tadeo hace un caldo de pescado horrible. Me muero por probarlo otra vez.']]],
    pelayo: [[['pelayo', 'El secreto de la pesca es la paciencia. Y no traer una gata.'], ['gio', 'Qué grosero.']], [['pelayo', 'Me cabe un pescado de tres kilos en el pico. Dos si quiero platicar.']]],
    xochi: [[['xochi', '¿Sabías que nunca crezco? ¡Voy a ser niña para siempre! Mi mamá no sabe si reír o llorar.']], [['xochi', '¿Jugamos a que yo soy un pug? ¡Guau! ¿Así?'], ['matias', 'Casi. Le falta ronquido.']]],
  },
  desmayo: { x: 1.4, z: 27.4, texto: 'Una ola te deja en la Playa del Arco' },
  presente: siempre,
  cupos: (P) => ({ dunas: P.mision >= 2 ? 5 : 0, barco: P.mision >= 3 ? 4 : 0, pozas: P.mision >= 5 && !P.fin ? 4 : 2, manglar: 0 }),
  clases: { dunas: 'cangrejo', barco: 'cangrejo', pozas: 'cangrejo' },
};
COSTA.decor = (() => {
  const S = sembrador(COSTA, 8202), { poner, regar, az } = S, L = COSTA.lado, M = COSTA.muelle;
  const enArena = (x, z) => z > orillaCosta(x) + 2.6;
  // El mar no deja pasar, salvo por el muelle.
  const linea = [];
  for (let x = -L.x - 2; x <= L.x + 2; x += 1) linea.push([x, orillaCosta(x) - 1.6]);
  orillar(poner, linea, 1.8, (x) => Math.abs(x - M.x) < 2.6);
  for (const l of [-1, 1]) poner({ tipo: 'choque', x: M.x + l * (M.ancho + 0.5), z: (M.z0 + M.z1) / 2 - 0.6, caja: [0.5, (M.z0 - M.z1) / 2] });
  poner({ tipo: 'choque', x: M.x, z: M.z1 - 0.4, caja: [2.4, 0.5] });
  poner({ tipo: 'faro', x: 23.4, z: -20.4, r: 2.1 });
  poner({ tipo: 'barco', x: -25.6, z: -4.4, caja: [5, 2.5] });
  for (const [x, z, g, t] of [[-10.6, 2.4, 0, 0], [-1, 1.2, 0, 1], [-12.4, 9.6, 0, 2]]) poner({ tipo: 'cabanapesca', x, z: z - 1.6, caja: [1.9, 1.5], rot: g, tono: t });
  poner({ tipo: 'palapa', x: 5.4, z: 6.6, r: 0.5 });
  poner({ tipo: 'fogata', x: -8.8, z: 8.6, r: 0.6 });
  poner({ tipo: 'castillo', x: 10.4, z: 21, r: 0.9 });
  for (const [x, z, g] of [[-15.6, -4.4, 0.5], [9.6, -5.4, -0.4], [-1.4, -8.6, 1.2]]) poner({ tipo: 'barca', x, z, r: 1.1, rot: g, tono: Math.floor(az() * 3) });
  for (const [x, z] of [[1.6, 4.2], [-6.6, -2.4], [7.6, 1]]) poner({ tipo: 'redes', x, z, r: 0.5, rot: az() * 6 });
  for (const [x, z, w, d] of [[23, 3, 2.6, 1.9], [28.6, 7.4, 1.8, 2.2], [26.6, 0.2, 1.7, 1.2], [23, 8.6, 1.7, 1.3]]) poner({ tipo: 'poza', x, z, r: 0, w, d, rot: az() * 3 });
  regar('roca', 14, [18, -3, 34, 14], { r: 0.6, tam: [0.7, 1.4], aire: 0.8, si: enArena });
  regar('mangle', 24, [-35, 13, -15, 35], { r: 0.7, tam: [0.85, 1.4], aire: 1.1, paso: 2 });
  regar('charca', 7, [-34, 13, -15, 33], { w: 1.8, d: 1.3, aire: 0.3, paso: 1.6 });
  regar('palmera', 44, [-L.x, -14, L.x, L.z], { r: 0.4, tam: [0.85, 1.4], aire: 2.2, si: (x, z) => enArena(x, z) && !(x < -14 && z > 12) });
  regar('caracolota', 9, [-30, -12, 32, 30], { r: 0.55, tam: [0.7, 1.4], aire: 1.4, si: enArena });
  regar('pastoduna', 110, [-L.x, -10, L.x, L.z], { aire: 0.15, paso: 1.4, si: enArena });
  regar(['coral', 'conchita', 'conchita'], 70, [-L.x, -12, L.x, L.z], { tam: [0.6, 1.2], aire: 0.1, paso: 1.1, si: enArena });
  cercar(poner, az, L, ['palmera', 'mangle'], false);
  return S.lista;
})();

// ─────────────────────────── Valle de Medianoche ────────────────────────────

export const MEDIANOCHE = {
  clave: 'medianoche', nombre: 'Valle de Medianoche', guardado: 'villapug.tierra.medianoche.v1', inicio: [0, 29], primera: 'feria',
  lado: LADO_TIERRA, campo: { clave: 'campo', nombre: 'Neblina' }, portales: [], pasajes: REGRESO, companero: null,
  /** Después del primer aviso de Izel, El Descosido anda suelto. */
  descosido: { desde: 1, luz: 3.3, rapidez: 1.36 },
  zonas: [
    { clave: 'feria', nombre: 'Feria de las Ánimas', x: 0, z: 25.6, r: 8.4, llega: [0, 28.4], segura: true },
    { clave: 'cruce', nombre: 'Cruce de los Recuerdos', x: 0, z: 2, r: 7, llega: [0, 6.4] },
    { clave: 'panteon', nombre: 'Panteón Dormido', x: -23, z: 10, r: 9.5, llega: [-17, 12] },
    { clave: 'cempasal', nombre: 'Mar de Cempasúchil', x: 23, z: 12, r: 9.5, llega: [16.6, 13] },
    { clave: 'capilla', nombre: 'Capilla sin Campana', x: -23, z: -18, r: 9, llega: [-18, -13] },
    { clave: 'laguna', nombre: 'Laguna Quieta', x: 23, z: -16, r: 9, llega: [17.6, -12] },
    { clave: 'taller', nombre: 'El Taller sin Puerta', x: 0, z: -28, r: 8.5, llega: [0, -20.4] },
  ],
  caminos: [
    [[0, 33], [0, 22], [0, 2], [0, -12], [0, -24]], [[0, 18], [-12, 14], [-23, 11]], [[0, 18], [12, 14], [23, 12]],
    [[0, 0], [-12, -8], [-23, -16]], [[0, 0], [12, -8], [22, -13]], [[-23, 10], [-27, -4], [-23, -15]], [[23, 12], [27, -2], [23, -9]],
  ],
  vecinos: { izel: { x: -3.6, z: 23.6, mira: 1.4 }, cempa: { x: 4.4, z: 23.4, mira: 1.8 } },
  nombres: { izel: 'Izel', cempa: 'Doña Cempa' },
  rutinas: { izel: { vel: 1.8, pasos: [[0, 0, 'mira', 5], [-1.4, 1.2, 'saluda', 2]] }, cempa: { vel: 1.2, pasos: [[0, 0, 'mira', 3], [1.6, 0.8, 'juega', 2], [-1.2, 1.2, 'mira', 3]] } },
  /** Ofrendas: apagadas hasta que alguien las enciende. Su luz detiene a El Descosido. */
  luces: [[0, 14], [-13, 10.6], [13, 10.6], [0, -1.6], [-19.4, -9], [19.4, -8], [-9, -20], [9, -20], [-29.4, 2.6], [29.6, 3.4]].map(([x, z], id) => ({ id, x, z })),
  objetos: {
    retrato: puntosDe('re', [[-25.2, 14], [-19, 5.6], [27.6, 15.6], [19.4, 7], [-26.6, -13.4]], { color: '#ffb45a' }),
    ojo: puntosDe('oj', [[0, -21.6]], { color: '#fff2d0' }),
  },
  nombresObjeto: { retrato: 'Retrato', ojo: 'Botón cosido' },
  botones: tesoros([[-10.4, 28], [10.6, 28.4], [-31, 17.6], [31, 18.6], [-9.4, 4.6], [10, 5], [-30.6, -10], [30, -22.6], [-14.6, -28], [14.4, -28.6]]),
  tesoro: { uno: 'Vela', xp: 45, xpTodos: 500, titulo: '¡Todas las velas perdidas!', texto: 'Ningún nombre del valle se queda a oscuras' },
  sitios: [
    { clave: 'rueda', x: 7.6, z: 28, r: 2.2, accion: 'Subir a la rueda', dice: [[['narra', 'Desde arriba se ven todas las ofrendas. Y, entre dos árboles, algo muy alto que se agacha para que no lo veas.']], [['cempa', '¡Otra vuelta! Aquí el boleto se paga con un recuerdo bonito.']]] },
    { clave: 'altar', x: 0, z: 21, r: 1.5, accion: 'Dejar una galleta', dice: [[['narra', 'Dejas una galleta. Cuando volteas ya no está, y huele a pan recién hecho. Alguien, en algún lado, sonrió.']]] },
    { clave: 'espejo', x: 18.8, z: -14.6, r: 1.9, accion: 'Mirar la laguna', dice: [[['narra', 'Tu reflejo tarda un poquito en moverse. Detrás de él hay otro reflejo. Detrás de ti no hay nadie.']]] },
    { clave: 'puerta', x: -20.6, z: -15.6, r: 1.8, accion: 'Escuchar la capilla', dice: [[['narra', 'Adentro, alguien cose. Puntada, hilo, puntada. Cuando pegas la oreja, se detiene. Está escuchándote a ti.']]] },
  ],
  misiones: [
    { clave: 'me-llegada', titulo: 'Donde viven los recordados', tipo: 'hablar', da: 'izel', xp: 60, texto: 'Habla con Izel en la Feria de las Ánimas', dar: [
      ['izel', 'Bienvenidos al Valle de Medianoche. Aquí viven todos los que alguien recuerda. Es una fiesta larguísima.'],
      ['gio', 'Hay menos gente de la que esperaba.'],
      ['izel', '…Sí. Antes éramos muchos. Hay algo en la neblina que descose los nombres. Cuando te quita el tuyo, nadie vuelve a pensar en ti.'],
      ['matias', '¿Otro hechizo de la bruja?'],
      ['izel', 'No. La bruja le tiene miedo. Le decimos El Descosido. No le hables. No lo toques. No le lances nada, porque se lo queda.'],
      ['izel', 'Si oyes hilo que se arrastra, corre a una ofrenda encendida. Sólo a eso le tiene respeto: a la luz que alguien prendió por cariño.'],
    ] },
    { clave: 'me-velas', titulo: 'Luz para el camino', tipo: 'encender', meta: 4, da: 'cempa', entrega: 'cempa', xp: 170, texto: 'Enciende cuatro ofrendas del valle', dar: [
      ['cempa', '¡Ay, qué chulo sombrero! Yo soy Doña Cempa, tres veces reina de la feria y siete veces muerta. Soy gata, me sobran.'],
      ['cempa', 'Las ofrendas del valle se apagaron. Enciéndeme cuatro, corazón, y así tendrás a dónde correr.'],
      ['matias', '¿Correr de qué tan rápido?'],
      ['cempa', 'Más rápido que tú. Pero se tropieza con sus hilos. Cuando se enrede, no voltees a ver: aprovecha.'],
    ], entregar: [
      ['cempa', '¿Ya lo viste? Estás pálido, y eso que eres café.'],
      ['cempa', 'Así mira. Como si estuviera midiéndote para un traje.'],
    ] },
    { clave: 'me-animas', titulo: 'Las que se enredaron', tipo: 'liberar', zona: 'cempasal', meta: 5, da: 'cempa', entrega: 'cempa', xp: 210, texto: 'Libera a las ánimas del Mar de Cempasúchil', dar: [
      ['cempa', 'Mis bailarinas se perdieron en las flores. Traen hilo púrpura en el velo, de cuando la bruja pasó huyendo.'],
      ['cempa', 'Ésas sí se dejan ayudar. Con un huesito y buenos modales.'],
    ], entregar: [['cempa', '¡Mis niñas! Hoy hay baile. Y a ti, detective, te debo un danzón.'], ['izel', 'Aprovechando que hay música… necesito contarte algo. Faltan retratos.']] },
    { clave: 'me-retratos', titulo: 'Caras sin nombre', tipo: 'recoger', objeto: 'retrato', meta: 5, da: 'izel', entrega: 'izel', xp: 230, texto: 'Recupera los cinco retratos perdidos', dar: [
      ['izel', 'Cada retrato que falta es alguien que está a punto de olvidarse. Cinco, regados entre el panteón y las flores.'],
      ['izel', 'Él también los busca. Les saca los ojos y se los cose. A ver si con alguno, por fin, alguien lo reconoce.'],
      ['gio', 'Odio este lugar. Es precioso. Lo odio.'],
    ], entregar: [
      ['izel', 'Mira ésta: una señora con chongo, junto a otra muchacha. Las dos con agujas de tejer. Atrás dice «hermanas de estambre».'],
      ['matias', '¡Es la Abuelita! ¿Y la otra?'],
      ['izel', 'La otra no tiene cara. Alguien la descosió con muchísimo cuidado.'],
    ] },
    { clave: 'me-huir', titulo: 'No voltees', tipo: 'huir', meta: 2, da: 'izel', entrega: 'izel', xp: 260, texto: 'Escapa dos veces de El Descosido llegando a una ofrenda encendida', dar: [
      ['izel', 'Necesito que lo distraigas. Que te persiga, dos veces, mientras yo entro a su taller a ver qué está haciendo.'],
      ['matias', 'Cuando dices «que te persiga»…'],
      ['izel', 'Aléjate de la feria y espera. Él llega solo. Siempre llega solo.'],
      ['gio', 'Yo le aviento mi ovillo si se acerca. Nomás una vez, que no traigo tantos.'],
    ], entregar: [
      ['izel', 'Entré. Hay cientos de muñecos sin terminar. Todos con la misma cara. La tuya, Matías. La de Gio. La mía.'],
      ['izel', 'Está practicando.'],
      ['cempa', 'La salida del taller está cosida. Hay que descoserla con maña, no con fuerza. Ven, te enseño.'],
    ] },
    { clave: 'me-papel', titulo: 'Papel picado', tipo: 'canasta', nivel: 10, da: 'cempa', con: 'cempa', entrega: null, xp: 180, texto: 'Aprende el corte secreto de Doña Cempa en La Canasta', dar: [
      ['cempa', 'Tres iguales, mi vida, y se suelta la costura. Mi abuela lo hacía con papel de China y una vela en la mano.'],
    ], fin: [['cempa', '¡Eso! Ahora sí. El taller está al norte. No tardes adentro. Y no te pruebes nada.']] },
    { clave: 'me-ojo', titulo: 'El botón que le falta', tipo: 'recoger', objeto: 'ojo', meta: 1, da: 'auto', entrega: 'izel', xp: 340, galletas: 160, texto: 'Encuentra el botón cosido frente al Taller sin Puerta', entregar: [
      ['matias', 'Es un botón. Pesa como si trajera un año adentro. Tiene hilo rosa. Hilo de la Abuelita.'],
      ['izel', 'Entonces él fue el primero. Un muñeco que alguien empezó con cariño… y no terminó. Lo dejaron en una caja, esperando.'],
      ['gio', '¿Si le damos el botón se va?'],
      ['izel', 'Déjalo en la ofrenda. Vamos a ver.'],
      ['narra', 'La vela tiembla. Una mano larguísima sale de la neblina, toma el botón con dos agujas, y se queda quieta.'],
      ['descosido', '…to…da…ví…a… no.'],
      ['narra', 'Y sonríe. Y se va. Desde esa noche, a veces, falta un botón en alguna camisa de Villa Pug.'],
      ['izel', 'No se acabó, detective. Pero hoy nos dejó los nombres. Corre siempre hacia la luz.'],
    ] },
  ],
  charlas: {
    izel: [[['izel', 'Los xolos conocemos el camino de regreso. De ida va cualquiera.']], [['izel', 'Si lo ves quieto, muévete. Si lo ves moverse, ya vas tarde.']]],
    cempa: [[['cempa', 'Morirse no es nada, corazón. Lo feo es que no te inviten a la fiesta.']], [['cempa', '¿Ese pan es de muerto? ¡Qué coincidencia, yo también!']]],
  },
  desmayo: { x: 1.4, z: 27.2, texto: 'La música de la feria te despierta' },
  presente: siempre,
  cupos: (P) => ({ cempasal: P.mision >= 2 ? 5 : 0, panteon: P.mision >= 3 ? 3 : 0, laguna: P.mision >= 3 ? 3 : 0, capilla: P.mision >= 4 ? 3 : 0 }),
  clases: { cempasal: 'anima', panteon: 'anima', laguna: 'anima', capilla: 'anima' },
};
MEDIANOCHE.decor = (() => {
  const S = sembrador(MEDIANOCHE, 9303), { poner, regar, az } = S, L = MEDIANOCHE.lado;
  for (const l of MEDIANOCHE.luces) poner({ tipo: 'ofrenda', x: l.x, z: l.z - 0.9, r: 0.75, id: l.id });
  poner({ tipo: 'altar', x: 0, z: 19.4, r: 1 });
  poner({ tipo: 'rueda', x: 8.8, z: 31, r: 1.7 });
  for (const [x, z, t] of [[-8.4, 25.4, 0], [-7.6, 29.6, 1], [9.4, 24.6, 2]]) poner({ tipo: 'puestoferia', x, z, caja: [1.4, 0.9], tono: t });
  for (const [x, z, g] of [[0, 27.2, 0], [0, 23.2, 0.05], [0, 17, -0.04], [0, 7, 0.03]]) poner({ tipo: 'papelpicado', x, z, r: 0, rot: g });
  poner({ tipo: 'capilla', x: -24, z: -20.6, caja: [2.6, 3.2] });
  poner({ tipo: 'cripta', x: -28.4, z: 14.6, caja: [1.7, 1.5] });
  for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) {
    const x = -30 + i * 3.4 + az() * 0.7, z = 4.6 + j * 3.7 + az() * 0.6;
    if (S.libre(x, z, 0.6, 0.4) && !S.camino(x, z, 1.7)) poner({ tipo: 'tumba', x, z, caja: [0.55, 0.4], tono: Math.floor(az() * 4), tam: 0.9 + az() * 0.3 });
  }
  poner({ tipo: 'laguna', x: 25, z: -18.4, r: 4.8 });
  poner({ tipo: 'taller', x: 0, z: -30, caja: [4, 2.8] });
  for (const [x, z, g] of [[-5.6, -25.6, 0.5], [5.8, -25.4, -0.5], [-7.4, -29.4, 0.9], [7.6, -29, -0.9], [-4, -22.6, 0.2], [4.4, -22.2, -0.3]]) poner({ tipo: 'maniqui', x, z, r: 0.4, rot: g, tono: Math.floor(az() * 3) });
  for (const [x, z] of [[-10.4, -25], [11, -25.6], [3.6, -26]]) poner({ tipo: 'bobina', x, z, r: 0.8, rot: az() * 6 });
  for (const [x, z, w, d] of [[21, 9.4, 4.4, 3], [27.8, 12, 3.6, 3.6], [21.6, 17, 4, 2.6], [14.4, 7.4, 2.4, 2]]) poner({ tipo: 'cempasal', x, z, r: 0, w, d });
  for (const [x, z] of [[-2.6, 10], [2.6, 4], [-2.6, -6], [2.6, -14], [-9, 12], [9, 12], [-8, -4], [8, -4]]) poner({ tipo: 'farolcalaca', x, z, r: 0.25 });
  regar('arbolseco', 54, [-L.x, -L.z, L.x, 22], { r: 0.5, tam: [0.9, 1.6], aire: 2, paso: 1.9 });
  regar('roca', 12, [-L.x, -L.z, L.x, 20], { r: 0.7 });
  regar('calabaza', 34, [-L.x, -L.z, L.x, L.z], { tam: [0.6, 1.2], aire: 0.3, paso: 1.4 });
  regar('matadeflor', 90, [-L.x, -L.z, L.x, L.z], { aire: 0.15, paso: 1.3 });
  cercar(poner, az, L, ['arbolseco', 'arbolseco']);
  return S.lista;
})();

/** Animales de cada tierra: [tipo, x, z, qué tan lejos andan, cuántos]. La escena los mueve y se oyen al pasar. */
export const FAUNA = {
  aldea: [
    ['gallina', -19, 17.6, 2.6, 3], ['pollito', -19.6, 18.4, 2, 5], ['gallo', -22.4, 18.4, 2.2, 1], ['gallina', -26.6, 9.6, 1.8, 2], ['pollito', -26.4, 10, 1.4, 3], ['gallo', 12.4, 23.4, 2, 1], ['pato', -4, 23.4, 2.6, 3], ['rana', -8.6, 21.4, 1, 1],
    ['paloma', 2.4, 5.4, 1.9, 5], ['paloma', -17.4, 7.6, 1.6, 4], ['ardilla', -3.4, -15.6, 2.6, 2], ['conejo', 14.6, -14, 2.4, 2],
    ['mariposa', -28, 4, 3, 3], ['mariposa', -18, 16, 3, 3], ['mariposa', 6, 16, 3, 2], ['mariposa', 26, -24, 3, 2],
  ],
  hondo: [
    ['ardilla', 8, 25, 2.6, 2], ['conejo', -8, 20, 2.6, 3], ['conejo', 14, 24, 2.2, 2], ['rana', -4.4, 8.2, 1.2, 2], ['rana', 22.4, 8.4, 1.2, 2], ['rana', -22, 9.6, 1.2, 1], ['ardilla', -12, -8, 2.6, 2], ['ardilla', 13, -9, 2.6, 2],
    ['mariposa', -24, 21, 4, 4], ['mariposa', 0, 27, 4, 3], ['mariposa', -24, -10, 4, 3], ['conejo', 4, -18, 2.4, 2],
  ],
  costa: [
    ['cangrejito', 8, 26, 2.6, 3], ['cangrejito', -14, 6, 2.4, 2], ['cangrejito', 22, 18, 2.6, 3], ['cangrejito', 14, -4, 2.4, 2], ['paloma', -5, 7, 2, 4], ['rana', -22, 25, 2, 3], ['mariposa', -25, 21, 3.4, 3], ['cangrejito', -20, -8.4, 2.4, 2],
  ],
  medianoche: [['mariposa', 0, 26, 4, 5], ['mariposa', 23, 12, 5, 5], ['conejo', -14, 13, 2.4, 2], ['paloma', -20, -12, 2, 3], ['rana', 19.6, -13, 1.6, 2]],
};

export const TIERRAS = { aldea: PUEBLO, hondo: HONDO, costa: COSTA, medianoche: MEDIANOCHE };
