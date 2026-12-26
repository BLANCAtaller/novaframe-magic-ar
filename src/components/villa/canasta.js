/**
 * "La Canasta de la Abuelita": reglas del juego de combinar tres.
 *
 * Aquí no se dibuja nada. Un tablero de 7 columnas por 8 filas se guarda en
 * arreglos planos (casilla = fila * 7 + columna) y todo el azar sale de una
 * semilla, así la misma partida siempre se repite igual. `jugarCanasta` aplica
 * una jugada completa, con sus cascadas, y devuelve los pasos en orden para que
 * la vista los anime.
 */

export const COLS_CANASTA = 7;
export const FILAS_CANASTA = 8;
const CASILLAS_CN = COLS_CANASTA * FILAS_CANASTA;

/** Las seis piezas; el lugar en la lista es su número de tipo. */
export const PIEZAS_CANASTA = [
  { clave: 'madeja', uno: 'Ovillo', varios: 'ovillos', color: '#ff6fa3' },
  { clave: 'hueso', uno: 'Hueso', varios: 'huesos', color: '#ffe9bd' },
  { clave: 'galleta', uno: 'Galleta', varios: 'galletas', color: '#c27a3d' },
  { clave: 'boton', uno: 'Botón', varios: 'botones', color: '#3c8df0' },
  { clave: 'hongo', uno: 'Hongo', varios: 'hongos', color: '#ee4338' },
  { clave: 'pescado', uno: 'Pescadito', varios: 'pescaditos', color: '#5fcb5a' },
];
/** Piezas especiales. El ovillo de la Abuelita no tiene tipo (es -1). */
export const ESP_CANASTA = { nada: 0, fila: 1, columna: 2, bomba: 3, abuelita: 4 };
const esAguja = (p) => p.esp === 1 || p.esp === 2;

const PUNTOS_CN = { pieza: 20, enredo: 60, miga: 40, crea: 60, sobra: 250 };
const OLA_TOPE = 20;

// ───────────────────────── Niveles ───────────────────────────
// Mapa: . libre · 1/2 enredo · m/M migas (1 o 2 capas) · e/E enredo de 1/2 con miga debajo · # hueco
// `movs` y `estrellas` salen de scripts/pruebas/canasta.test.mjs (jugador sencillo).
export const NIVELES_CANASTA = [
  { nombre: 'Primeras puntadas', quien: 'abuelita', texto: 'Cambia dos piezas vecinas y junta tres iguales. Empecemos con mis ovillos, mijo.', piezas: [0, 1, 2, 3, 4], movs: 22, estrellas: [8500, 11500], metas: [['madeja', 24]] },
  { nombre: 'Huesos para dos', quien: 'chopper', texto: '¡Guau! Si juntas cuatro en línea sale una aguja que limpia todo el renglón.', piezas: [0, 1, 2, 3, 4], movs: 20, estrellas: [8500, 11500], metas: [['hueso', 24], ['boton', 20]] },
  { nombre: 'Merienda en la mesa', quien: 'darwin', texto: 'Cocinar deja migas. Junta piezas encima de ellas y quedará limpio.', piezas: [0, 1, 2, 3, 4], movs: 17, estrellas: [8000, 10000], metas: [['migas'], ['galleta', 20]],
    mapa: ['.......', '.......', '.......', '..mmm..', '..mmm..', '..mmm..', '.......', '.......'] },
  { nombre: 'El primer enredo', quien: 'matias', texto: 'Ese estambre morado es de la Bruja. Junta piezas a su lado para romperlo.', piezas: [0, 1, 2, 3, 4], movs: 25, estrellas: [10000, 13500], metas: [['enredo'], ['boton', 20]],
    mapa: ['.......', '.......', '.......', '.......', '.......', '.1...1.', '.......', '1.1.1.1'] },
  { nombre: 'Hongos del bosque', quien: 'topper', texto: 'En forma de L o de T sale una bomba de estambre. ¡Pum, puros hongos!', piezas: [0, 1, 2, 3, 4], movs: 20, estrellas: [8500, 11500], metas: [['hongo', 28], ['galleta', 24]] },
  { nombre: 'La pesca de Gio', quien: 'gio', texto: 'Miau. Los pescaditos son para mí. Los botones te los puedes quedar.', piezas: [1, 2, 3, 4, 5], movs: 21, estrellas: [9000, 12000], metas: [['pescado', 30], ['boton', 24]],
    mapa: ['#.....#', '.......', '.......', '.......', '.......', '.......', '.......', '#.....#'] },
  { nombre: 'La mina de Chuy', quien: 'chuy', texto: 'Hay enredos tapando el túnel. Pica al lado y se abre el camino.', piezas: [0, 1, 2, 3, 4], movs: 21, estrellas: [9500, 13000], metas: [['enredo'], ['hueso', 26]],
    mapa: ['.......', '.......', '.......', '.......', '1.....1', '11...11', '111.111', '.......'] },
  { nombre: 'Orilla del río', quien: 'jesus', texto: 'La corriente trajo migas a las dos orillas. Yo limpio nadando; tú, jugando.', piezas: [0, 2, 3, 4, 5], movs: 29, estrellas: [12500, 17000], metas: [['migas']],
    mapa: ['m.....m', 'm.....m', 'm.....m', 'mm...mm', 'mm...mm', 'm.....m', 'm.....m', 'm.....m'] },
  { nombre: 'Moño de Maya', quien: 'maya', texto: 'Mi moño está lleno de nudos. Con cinco en línea sale el ovillo de la Abuelita.', piezas: [0, 1, 2, 3, 4], movs: 22, estrellas: [10500, 13500], metas: [['enredo'], ['madeja', 20]],
    mapa: ['.......', '.......', '11...11', '111.111', '..121..', '111.111', '11...11', '.......'] },
  { nombre: 'Hora de la siesta', quien: 'abuelita', texto: 'Junta muchos puntos antes de que me despierte. Las cascadas valen más.', piezas: [0, 1, 2, 3, 4], movs: 22, estrellas: [12000, 14500], metas: [['puntos', 9000]] },
  { nombre: 'Dos islas', quien: 'jesus', texto: 'Un puente de botones une las islas. Busca de los dos lados.', piezas: [0, 1, 3, 4, 5], movs: 17, estrellas: [6500, 9000], metas: [['boton', 24], ['migas']],
    mapa: ['...#...', '...#...', '.m...m.', '.mm.mm.', '.mm.mm.', '.m...m.', '...#...', '...#...'] },
  { nombre: 'Cocina patas arriba', quien: 'darwin', texto: 'Nadie toca mi postre… hasta que quites los enredos de la charola.', piezas: [0, 1, 2, 3, 4], movs: 20, estrellas: [10000, 13500], metas: [['enredo'], ['galleta', 30]],
    mapa: ['.......', '.......', '.......', '.22222.', '.2...2.', '.2...2.', '.......', '.......'] },
  { nombre: 'Rastro de migas', quien: 'matias', texto: 'Un detective sigue las migas hasta el final. Algunas tienen dos capas.', piezas: [0, 1, 2, 3, 4, 5], movs: 21, estrellas: [6000, 8500], metas: [['migas']],
    mapa: ['.......', 'mm.....', '.mm....', '..mM...', '...Mm..', '....mm.', '.....mm', '.......'] },
  { nombre: 'Tejado resbaloso', quien: 'gio', texto: 'Arriba es estrecho y abajo ancho. Haz caer todo, como yo los floreros.', piezas: [0, 1, 2, 3, 5], movs: 17, estrellas: [8000, 10500], metas: [['pescado', 24], ['enredo']],
    mapa: ['##...##', '#.....#', '.......', '.......', '.......', '1.1.1.1', '.1.1.1.', '1.1.1.1'] },
  { nombre: 'Fiesta de cachorros', quien: 'chopper', texto: 'Topper y yo queremos tres premios. ¡Y rapidito, que hay hambre!', piezas: [0, 1, 2, 3, 4, 5], movs: 23, estrellas: [6500, 8500], metas: [['hueso', 20], ['galleta', 20], ['hongo', 20]] },
  { nombre: 'Veta profunda', quien: 'chuy', texto: 'Los enredos de dos capas necesitan dos golpes. Usa agujas para llegar.', piezas: [0, 1, 2, 3, 4], movs: 22, estrellas: [13000, 16500], metas: [['enredo'], ['migas']],
    mapa: ['.......', '.......', '.......', '2.....2', '22...22', 'eE...Ee', 'mmmmmmm', 'mmmmmmm'] },
  { nombre: 'El vestido de Maya', quien: 'maya', texto: 'Faltan botones, estambre y quitar nudos. La fiesta empieza en un ratito.', piezas: [0, 1, 2, 3, 4, 5], movs: 25, estrellas: [7500, 10000], metas: [['boton', 22], ['madeja', 22], ['enredo']],
    mapa: ['.......', '.......', '...1...', '..121..', '.12.21.', '..121..', '...1...', '.......'] },
  { nombre: 'Carrera de Topper', quien: 'topper', texto: '¡Muchos puntos en pocas jugadas! Junta dos especiales y verás qué guau.', piezas: [0, 1, 2, 3, 5], movs: 26, estrellas: [14500, 17000], metas: [['puntos', 12000], ['hueso', 18]],
    mapa: ['.......', '.......', '.......', '#.....#', '#.....#', '.......', '.......', '.......'] },
  { nombre: 'Nudo ciego', quien: 'matias', texto: 'Este lo apretó la Bruja en persona. Respira, mira dos veces y jala el hilo.', piezas: [0, 1, 2, 3, 4], movs: 29, estrellas: [15000, 20000], metas: [['enredo'], ['migas']],
    mapa: ['.......', '.......', '.......', '.EEEEE.', '.E...E.', '.E.M.E.', '.E...E.', '.EEEEE.'] },
  { nombre: 'La gran cobija', quien: 'abuelita', texto: 'Con esto termino la cobija para todo el pueblo. Teje con el corazón.', piezas: [0, 1, 2, 3, 4, 5], movs: 26, estrellas: [8500, 11000], metas: [['madeja', 24], ['enredo'], ['migas']],
    mapa: ['.......', '.......', 'm.1.1.m', '.m.2.m.', '..eEe..', '.m.2.m.', 'm.1.1.m', '.......'] },
];

// ───────────────────────── Azar con semilla ───────────────────────────
function azarCanasta(e) {
  e.azar = (e.azar + 0x6d2b79f5) | 0;
  let t = Math.imul(e.azar ^ (e.azar >>> 15), 1 | e.azar);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const enteroCanasta = (e, n) => Math.floor(azarCanasta(e) * n);
const tipoAlAzarCn = (e) => e.piezas[enteroCanasta(e, e.piezas.length)];
const nuevaPiezaCn = (e, tipo, esp = 0) => ({ id: e.sigId++, tipo, esp });

// ───────────────────────── Tablero ───────────────────────────
/** Arma un tablero listo para jugar a partir de la definición de un nivel. */
export function crearCanasta(def, semilla = 1) {
  const e = {
    def, azar: semilla | 0, sigId: 1, piezas: def.piezas, movs: def.movs, puntos: 0, estado: 'jugando',
    celdas: new Array(CASILLAS_CN).fill(null), hueco: new Uint8Array(CASILLAS_CN), enredo: new Uint8Array(CASILLAS_CN), migas: new Uint8Array(CASILLAS_CN),
    boca: new Array(COLS_CANASTA).fill(0),
  };
  const mapa = (def.mapa || []).join('');
  for (let i = 0; i < mapa.length; i++) {
    const c = mapa[i];
    if (c === '#') e.hueco[i] = 1;
    if (c === '1' || c === 'e') e.enredo[i] = 1;
    if (c === '2' || c === 'E') e.enredo[i] = 2;
    if (c === 'm' || c === 'e' || c === 'E') e.migas[i] = 1;
    if (c === 'M') e.migas[i] = 2;
  }
  // La boca es la primera casilla de cada columna: por ahí entran las piezas.
  for (let c = 0; c < COLS_CANASTA; c++) { let f = 0; while (f < FILAS_CANASTA && e.hueco[f * COLS_CANASTA + c]) f++; e.boca[c] = f; }
  e.metas = def.metas.map(([clase, n]) => {
    const total = clase === 'enredo' ? sumaCn(e.enredo) : clase === 'migas' ? sumaCn(e.migas) : n;
    return { clase, tipo: PIEZAS_CANASTA.findIndex((p) => p.clave === clase), total, falta: total };
  });
  llenarCanasta(e);
  return e;
}
const sumaCn = (a) => a.reduce((s, x) => s + x, 0);
export function copiarCanasta(e) {
  return { ...e, celdas: e.celdas.slice(), enredo: e.enredo.slice(), migas: e.migas.slice(), metas: e.metas.map((m) => ({ ...m })) };
}
const abiertaCn = (e, i) => !e.hueco[i] && !e.enredo[i];
/** Tipo que hay en una casilla para formar línea; -1 si no cuenta. */
const tipoEnCn = (e, i) => { const p = e.celdas[i]; return p && !e.enredo[i] ? p.tipo : -1; };

/** Reparte piezas nuevas sin líneas hechas y con al menos una jugada. */
function llenarCanasta(e) {
  for (let intento = 0; ; intento++) {
    for (let i = 0; i < CASILLAS_CN; i++) {
      if (!abiertaCn(e, i)) { e.celdas[i] = null; continue; }
      const c = i % COLS_CANASTA, vetado = [];
      if (c > 1 && tipoEnCn(e, i - 1) >= 0 && tipoEnCn(e, i - 1) === tipoEnCn(e, i - 2)) vetado.push(tipoEnCn(e, i - 1));
      if (i >= COLS_CANASTA * 2 && tipoEnCn(e, i - COLS_CANASTA) >= 0 && tipoEnCn(e, i - COLS_CANASTA) === tipoEnCn(e, i - COLS_CANASTA * 2)) vetado.push(tipoEnCn(e, i - COLS_CANASTA));
      const libres = e.piezas.filter((t) => !vetado.includes(t));
      e.celdas[i] = nuevaPiezaCn(e, libres[enteroCanasta(e, libres.length)]);
    }
    if (hayJugadaCanasta(e)) return;
    if (intento > 60) aflojarCn(e);
  }
}
/** Último recurso: si el tablero está tan enredado que no hay cómo jugar, se afloja un nudo. */
function aflojarCn(e) {
  const nudos = [];
  for (let i = 0; i < CASILLAS_CN; i++) if (e.enredo[i]) nudos.push(i);
  if (!nudos.length) throw new Error('Tablero sin jugadas posibles');
  const i = nudos[enteroCanasta(e, nudos.length)];
  avanzarMetaCn(e, 'enredo', e.enredo[i]);
  e.enredo[i] = 0;
}

// ───────────────────────── Líneas y jugadas ───────────────────────────
function largoCn(e, i, paso) {
  // Cuántas iguales hay seguidas pasando por i en una dirección (1 o 7).
  const t = tipoEnCn(e, i);
  if (t < 0) return 0;
  let n = 1;
  for (const s of [-1, 1]) {
    for (let j = i; ;) {
      const c = (j % COLS_CANASTA) + (paso === 1 ? s : 0);
      j += s * paso;
      if (c < 0 || c >= COLS_CANASTA || j < 0 || j >= CASILLAS_CN || tipoEnCn(e, j) !== t) break;
      n++;
    }
  }
  return n;
}
const enLineaCn = (e, i) => largoCn(e, i, 1) >= 3 || largoCn(e, i, COLS_CANASTA) >= 3;

export function vecinasCanasta(a, b) {
  const d = Math.abs(a - b);
  return d === COLS_CANASTA || (d === 1 && Math.floor(a / COLS_CANASTA) === Math.floor(b / COLS_CANASTA));
}
/** ¿Se vale cambiar a con b? */
export function valeJugada(e, a, b) {
  if (a < 0 || b < 0 || a >= CASILLAS_CN || b >= CASILLAS_CN || !vecinasCanasta(a, b)) return false;
  const p = e.celdas[a], q = e.celdas[b];
  if (!p || !q || !abiertaCn(e, a) || !abiertaCn(e, b)) return false;
  if (p.esp === 4 || q.esp === 4 || (p.esp && q.esp)) return true;
  if (p.tipo === q.tipo) return false;
  e.celdas[a] = q; e.celdas[b] = p;
  const si = enLineaCn(e, a) || enLineaCn(e, b);
  e.celdas[a] = p; e.celdas[b] = q;
  return si;
}
export function jugadasCanasta(e, soloUna = false) {
  const L = [];
  for (let i = 0; i < CASILLAS_CN; i++) {
    for (const j of [i + 1, i + COLS_CANASTA]) {
      if (valeJugada(e, i, j)) { L.push([i, j]); if (soloUna) return L; }
    }
  }
  return L;
}
export const hayJugadaCanasta = (e) => jugadasCanasta(e, true).length > 0;

/** Grupos de piezas iguales en línea, unidos cuando se cruzan. */
export function gruposCanasta(e) {
  const horiz = new Uint8Array(CASILLAS_CN), vert = new Uint8Array(CASILLAS_CN);
  let hay = false;
  for (const [paso, marca] of [[1, horiz], [COLS_CANASTA, vert]]) {
    for (let i = 0; i < CASILLAS_CN; i++) {
      const t = tipoEnCn(e, i);
      if (t < 0 || marca[i]) continue;
      let n = 1;
      for (let j = i + paso; j < CASILLAS_CN && (paso !== 1 || j % COLS_CANASTA) && tipoEnCn(e, j) === t; j += paso) n++;
      if (n >= 3) { hay = true; for (let k = 0; k < n; k++) marca[i + k * paso] = n; }
    }
  }
  if (!hay) return [];
  const visto = new Uint8Array(CASILLAS_CN), G = [];
  for (let i = 0; i < CASILLAS_CN; i++) {
    if (visto[i] || !(horiz[i] || vert[i])) continue;
    const g = { tipo: tipoEnCn(e, i), casillas: [], cruces: [], maxH: 0, maxV: 0 }, cola = [i];
    visto[i] = 1;
    while (cola.length) {
      const k = cola.pop();
      g.casillas.push(k);
      if (horiz[k] && vert[k]) g.cruces.push(k);
      g.maxH = Math.max(g.maxH, horiz[k]); g.maxV = Math.max(g.maxV, vert[k]);
      // Solo se avanza a lo largo de una línea ya hecha.
      const c = k % COLS_CANASTA;
      const junto = [];
      if (horiz[k]) { if (c) junto.push([k - 1, horiz]); if (c < COLS_CANASTA - 1) junto.push([k + 1, horiz]); }
      if (vert[k]) junto.push([k - COLS_CANASTA, vert], [k + COLS_CANASTA, vert]);
      for (const [j, m] of junto) if (j >= 0 && j < CASILLAS_CN && !visto[j] && m[j] && tipoEnCn(e, j) === g.tipo) { visto[j] = 1; cola.push(j); }
    }
    g.casillas.sort((a, b) => a - b);
    G.push(g);
  }
  return G;
}

// ───────────────────────── Una ola: qué revienta ───────────────────────────
const filaCn = (i) => Array.from({ length: COLS_CANASTA }, (_, c) => Math.floor(i / COLS_CANASTA) * COLS_CANASTA + c);
const columnaCn = (i) => Array.from({ length: FILAS_CANASTA }, (_, f) => f * COLS_CANASTA + (i % COLS_CANASTA));
function cuadroCn(i, r) {
  const f0 = Math.floor(i / COLS_CANASTA), c0 = i % COLS_CANASTA, L = [];
  for (let f = Math.max(0, f0 - r); f <= Math.min(FILAS_CANASTA - 1, f0 + r); f++) for (let c = Math.max(0, c0 - r); c <= Math.min(COLS_CANASTA - 1, c0 + r); c++) L.push(f * COLS_CANASTA + c);
  return L;
}
const distCn = (a, b) => Math.max(Math.abs(Math.floor(a / COLS_CANASTA) - Math.floor(b / COLS_CANASTA)), Math.abs((a % COLS_CANASTA) - (b % COLS_CANASTA)));
function tipoMasVistoCn(e, menos) {
  const n = new Array(PIEZAS_CANASTA.length).fill(0);
  for (let i = 0; i < CASILLAS_CN; i++) if (!menos.has(i) && tipoEnCn(e, i) >= 0) n[e.celdas[i].tipo]++;
  return n.indexOf(Math.max(...n));
}

/**
 * Calcula, sin cambiar nada, lo que pasa en una ola.
 * `foco`: casillas recién movidas (ahí nace la pieza especial).
 * `cambio`: [a, b] cuando el jugador juntó especiales o usó el ovillo.
 * `detona`: casillas con especiales que estallan solas (fiesta final).
 */
function calcularOlaCn(e, { foco = [], cambio = null, detona = [] } = {}) {
  const quita = new Map(), rayos = [], crea = [], directos = new Set(), junto = new Set(), cola = [];
  const golpear = (i, d) => {
    if (e.hueco[i]) return;
    if (e.enredo[i]) { directos.add(i); return; }
    const p = e.celdas[i];
    if (!p || quita.has(i)) return;
    quita.set(i, d);
    if (p.esp) cola.push([i, p.esp, d]);
  };
  const lanzar = (clase, i, blancos, d, extra) => { rayos.push({ clase, i, d, ...extra }); for (const j of blancos) golpear(j, d + distCn(i, j)); };
  const todasDe = (i, tipo, d) => {
    const L = [];
    for (let j = 0; j < CASILLAS_CN; j++) if (tipoEnCn(e, j) === tipo && !quita.has(j)) L.push(j);
    rayos.push({ clase: 'tipo', i, d, tipo, blancos: L });
    for (const j of L) { golpear(j, d + 2); junto.add(j); }
  };

  if (cambio) {
    const [a, b] = cambio, p = e.celdas[a], q = e.celdas[b]; // ya cambiadas
    const ovillos = (p.esp === 4) + (q.esp === 4);
    if (ovillos) {
      const o = q.esp === 4 ? b : a, otra = o === b ? a : b, x = e.celdas[otra];
      quita.set(o, 0);
      if (ovillos === 2) { quita.set(otra, 0); lanzar('todo', o, e.celdas.map((_, i) => i), 0); } else if (x.esp) {
        // Todas las de su tipo se vuelven como ella y estallan.
        const L = [];
        for (let j = 0; j < CASILLAS_CN; j++) if (tipoEnCn(e, j) === x.tipo) L.push(j);
        const vuelve = L.map((j, n) => e.celdas[j].esp || (x.esp === 3 ? 3 : 1 + (n % 2)));
        rayos.push({ clase: 'siembra', i: o, d: 0, tipo: x.tipo, blancos: L, vuelve });
        L.forEach((j, n) => { if (!quita.has(j)) { quita.set(j, 7); cola.push([j, vuelve[n], 7]); } });
      } else todasDe(o, x.tipo, 0);
    } else {
      quita.set(a, 0); quita.set(b, 0);
      if (p.esp === 3 && q.esp === 3) lanzar('bomba', b, cuadroCn(b, 2), 0, { r: 2 });
      else if (p.esp === 3 || q.esp === 3) {
        const f0 = Math.floor(b / COLS_CANASTA), c0 = b % COLS_CANASTA;
        for (const k of [-1, 0, 1]) {
          if (f0 + k >= 0 && f0 + k < FILAS_CANASTA) lanzar('fila', b + k * COLS_CANASTA, filaCn(b + k * COLS_CANASTA), 0);
          if (c0 + k >= 0 && c0 + k < COLS_CANASTA) lanzar('columna', b + k, columnaCn(b + k), 0);
        }
      } else { lanzar('fila', b, filaCn(b), 0); lanzar('columna', b, columnaCn(b), 0); }
    }
  } else {
    for (const g of gruposCanasta(e)) {
      const n = Math.max(g.maxH, g.maxV);
      let esp = 0;
      if (n >= 5) esp = 4; else if (g.cruces.length) esp = 3; else if (n === 4) esp = g.maxH === 4 ? 1 : 2;
      if (esp) {
        const enFoco = foco.find((i) => g.casillas.includes(i));
        const i = enFoco ?? g.cruces[0] ?? g.casillas[Math.floor(g.casillas.length / 2)];
        crea.push({ i, tipo: esp === 4 ? -1 : g.tipo, esp, de: g.casillas });
      }
      for (const i of g.casillas) { golpear(i, 0); junto.add(i); }
    }
  }
  for (const i of detona) golpear(i, 0);
  while (cola.length) {
    const [i, esp, d] = cola.shift();
    if (esp === 1) lanzar('fila', i, filaCn(i), d);
    else if (esp === 2) lanzar('columna', i, columnaCn(i), d);
    else if (esp === 3) lanzar('bomba', i, cuadroCn(i, 1), d, { r: 1 });
    else if (esp === 4) todasDe(i, tipoMasVistoCn(e, quita), d);
  }
  const rompe = new Set(directos);
  for (const i of junto) {
    const c = i % COLS_CANASTA;
    for (const j of [c ? i - 1 : -1, c < COLS_CANASTA - 1 ? i + 1 : -1, i - COLS_CANASTA, i + COLS_CANASTA]) if (j >= 0 && j < CASILLAS_CN && e.enredo[j]) rompe.add(j);
  }
  return { quita, rayos, crea, rompe };
}

function avanzarMetaCn(e, clase, n) {
  for (const m of e.metas) if (m.clase === clase) m.falta = Math.max(0, m.falta - n);
}
export const metasCumplidas = (e) => e.metas.every((m) => m.falta <= 0);
const resumenCn = (e) => ({ puntos: e.puntos, metas: e.metas.map((m) => m.falta) });

/** Aplica la ola al tablero y devuelve el paso para la vista. */
function aplicarOlaCn(e, ola, num) {
  let suma = 0;
  const quitadas = [], migas = [], enredos = [];
  for (const [i, d] of ola.quita) {
    const p = e.celdas[i];
    quitadas.push({ i, id: p.id, tipo: p.tipo, esp: p.esp, d });
    if (p.tipo >= 0) avanzarMetaCn(e, PIEZAS_CANASTA[p.tipo].clave, 1);
    suma += PUNTOS_CN.pieza;
    e.celdas[i] = null;
    if (e.migas[i]) { e.migas[i]--; suma += PUNTOS_CN.miga; avanzarMetaCn(e, 'migas', 1); migas.push({ i, queda: e.migas[i], d }); }
  }
  for (const i of ola.rompe) {
    e.enredo[i]--; suma += PUNTOS_CN.enredo; avanzarMetaCn(e, 'enredo', 1);
    enredos.push({ i, queda: e.enredo[i] });
  }
  const creadas = ola.crea.map(({ i, tipo, esp, de }) => {
    const p = nuevaPiezaCn(e, tipo, esp);
    e.celdas[i] = p;
    suma += PUNTOS_CN.crea * esp;
    return { i, de, pieza: { ...p } };
  });
  suma *= Math.min(num, 8);
  e.puntos += suma;
  avanzarMetaCn(e, 'puntos', suma);
  return { tipo: 'junta', ola: num, quitadas, rayos: ola.rayos, creadas, enredos, migas, suma, ...resumenCn(e) };
}

// ───────────────────────── Caída y relleno ───────────────────────────
/**
 * Todas las piezas bajan una casilla por tic. Donde un enredo o un hueco tapa la
 * columna, se deslizan en diagonal. Devuelve el camino de cada pieza.
 */
function caerCn(e, num) {
  const caminos = new Map(), nuevas = [];
  const anotar = (p, t, desde, hasta) => {
    let c = caminos.get(p.id);
    if (!c) { c = { id: p.id, pieza: p, nueva: false, camino: [] }; caminos.set(p.id, c); }
    const u = c.camino[c.camino.length - 1];
    if (!u || u[0] < t) c.camino.push([t, desde % COLS_CANASTA, Math.floor(desde / COLS_CANASTA)]);
    c.camino.push([t + 1, hasta % COLS_CANASTA, Math.floor(hasta / COLS_CANASTA)]);
  };
  const seca = (i) => { // ¿por arriba de i ya no puede bajar nada?
    for (let j = i - COLS_CANASTA; j >= 0; j -= COLS_CANASTA) { if (!abiertaCn(e, j)) return Math.floor(j / COLS_CANASTA) >= e.boca[j % COLS_CANASTA]; if (e.celdas[j]) return false; }
    return false;
  };
  let t = 0;
  for (; t < 200; t++) {
    let movio = false;
    const yaMovio = new Set();
    for (let i = CASILLAS_CN - 1; i >= 0; i--) {
      if (!abiertaCn(e, i) || e.celdas[i]) continue;
      const c = i % COLS_CANASTA, f = Math.floor(i / COLS_CANASTA);
      if (f === e.boca[c]) {
        const p = nuevaPiezaCn(e, tipoAlAzarCn(e));
        e.celdas[i] = p; nuevas.push(p); yaMovio.add(p.id);
        caminos.set(p.id, { id: p.id, pieza: p, nueva: true, camino: [[t, c, f - 1], [t + 1, c, f]] });
        movio = true;
        continue;
      }
      let de = i - COLS_CANASTA;
      if (!e.celdas[de] || !abiertaCn(e, de)) {
        de = -1;
        if (seca(i)) for (const s of (f + t) % 2 ? [-1, 1] : [1, -1]) {
          const j = i - COLS_CANASTA + s, abajo = i + s;
          if (c + s < 0 || c + s >= COLS_CANASTA || !e.celdas[j] || !abiertaCn(e, j) || yaMovio.has(e.celdas[j].id)) continue;
          // Si puede caer derecho, que caiga derecho.
          if (abiertaCn(e, abajo) && !e.celdas[abajo]) continue;
          de = j; break;
        }
      }
      if (de < 0 || yaMovio.has(e.celdas[de].id)) continue;
      const p = e.celdas[de];
      e.celdas[i] = p; e.celdas[de] = null; yaMovio.add(p.id); movio = true;
      anotar(p, t, de, i);
    }
    if (!movio) break;
  }
  if (num >= OLA_TOPE) calmarCn(e, nuevas);
  return { tipo: 'cae', ticks: t, piezas: [...caminos.values()].map((c) => ({ ...c, pieza: { ...c.pieza } })) };
}
/** Tras muchas olas seguidas, las piezas nuevas dejan de hacer línea: así toda cascada termina. */
function calmarCn(e, nuevas) {
  const donde = new Map(e.celdas.map((p, i) => [p?.id, i]));
  for (let pasada = 0; pasada < 6; pasada++) {
    let cambio = false;
    for (const p of nuevas) {
      const i = donde.get(p.id);
      if (p.esp || i === undefined || !enLineaCn(e, i)) continue;
      const t = p.tipo;
      for (const x of e.piezas) { p.tipo = x; if (!enLineaCn(e, i)) break; }
      if (enLineaCn(e, i)) p.tipo = t; else cambio = true;
    }
    if (!cambio) break;
  }
}

/** Cambia de lugar las piezas hasta que haya jugada y ninguna línea hecha. */
export function revolverCanasta(e) {
  const lugares = [];
  for (let i = 0; i < CASILLAS_CN; i++) if (abiertaCn(e, i) && e.celdas[i]) lugares.push(i);
  const antes = new Map(lugares.map((i) => [e.celdas[i].id, i]));
  for (let intento = 0; intento < 80; intento++) {
    for (let k = lugares.length - 1; k > 0; k--) {
      const j = enteroCanasta(e, k + 1), a = lugares[k], b = lugares[j];
      [e.celdas[a], e.celdas[b]] = [e.celdas[b], e.celdas[a]];
    }
    if (!gruposCanasta(e).length && hayJugadaCanasta(e)) {
      return { tipo: 'revuelve', piezas: lugares.map((i) => ({ i, de: antes.get(e.celdas[i].id), pieza: { ...e.celdas[i] } })), ...resumenCn(e) };
    }
  }
  // Con lo que hay no se puede: se cambian las piezas por otras.
  const guardadas = e.celdas.filter((p) => p?.esp).slice(0, 6);
  llenarCanasta(e);
  let n = 0;
  for (let i = 0; i < CASILLAS_CN && n < guardadas.length; i++) if (e.celdas[i]) {
    const p = e.celdas[i], g = guardadas[n];
    const nueva = { ...p, esp: g.esp, tipo: g.esp === 4 ? -1 : p.tipo };
    e.celdas[i] = nueva; n++;
  }
  const enredos = Array.from(e.enredo);
  return { tipo: 'revuelve', enredos, piezas: e.celdas.flatMap((p, i) => (p ? [{ i, de: i, pieza: { ...p } }] : [])), ...resumenCn(e) };
}

// ───────────────────────── Jugar ───────────────────────────
function cascadaCn(e, pasos, primera) {
  let op = primera;
  for (let num = 1; ; num++) {
    const ola = calcularOlaCn(e, op);
    if (!ola.quita.size && !ola.rompe.size) return;
    pasos.push(aplicarOlaCn(e, ola, num));
    const caida = caerCn(e, num);
    if (caida.piezas.length) pasos.push(caida);
    op = {};
  }
}
/** Con las metas listas, cada movimiento que sobra se vuelve una pieza especial que estalla. */
function fiestaCn(e, pasos) {
  const sobran = e.movs, casas = [], piezas = [];
  for (let i = 0; i < CASILLAS_CN; i++) if (e.celdas[i] && !e.celdas[i].esp) casas.push(i);
  for (let n = 0; n < Math.min(sobran, 10) && casas.length; n++) {
    const i = casas.splice(enteroCanasta(e, casas.length), 1)[0];
    e.celdas[i] = { ...e.celdas[i], esp: 1 + enteroCanasta(e, 3) };
    piezas.push({ i, pieza: { ...e.celdas[i] } });
  }
  const extra = sobran * PUNTOS_CN.sobra;
  e.puntos += extra; e.movs = 0;
  if (piezas.length) pasos.push({ tipo: 'fiesta', piezas, suma: extra, ...resumenCn(e) });
  const detona = [];
  for (let i = 0; i < CASILLAS_CN; i++) if (e.celdas[i]?.esp) detona.push(i);
  if (detona.length) cascadaCn(e, pasos, { detona });
}

/**
 * Hace una jugada completa. Cambia `e` y devuelve `{ vale, pasos }`.
 * Pasos: no · cambia · junta · cae · revuelve · fiesta · fin.
 */
export function jugarCanasta(e, a, b) {
  if (e.estado !== 'jugando') return { vale: false, pasos: [] };
  if (!valeJugada(e, a, b)) return { vale: false, pasos: [{ tipo: 'no', a, b }] };
  const p = e.celdas[a], q = e.celdas[b];
  e.celdas[a] = q; e.celdas[b] = p;
  e.movs--;
  const pasos = [{ tipo: 'cambia', a, b, movs: e.movs }];
  const especial = p.esp === 4 || q.esp === 4 || (p.esp && q.esp);
  cascadaCn(e, pasos, especial ? { cambio: [a, b] } : { foco: [b, a] });
  if (metasCumplidas(e)) {
    e.estado = 'gano';
    fiestaCn(e, pasos);
  } else if (e.movs <= 0) e.estado = 'perdio';
  else if (!hayJugadaCanasta(e)) pasos.push(revolverCanasta(e));
  if (e.estado !== 'jugando') pasos.push({ tipo: 'fin', gano: e.estado === 'gano', estrellas: estrellasCanasta(e), puntos: e.puntos });
  return { vale: true, pasos };
}
export function estrellasCanasta(e) {
  if (e.estado !== 'gano') return 0;
  const [dos, tres] = e.def.estrellas;
  return e.puntos >= tres ? 3 : e.puntos >= dos ? 2 : 1;
}

// ───────────────────────── Pista y jugador sencillo ───────────────────────────
/** Qué tan buena se ve una jugada mirando solo su primera ola. */
export function valorJugada(e, a, b) {
  const p = e.celdas[a], q = e.celdas[b];
  e.celdas[a] = q; e.celdas[b] = p;
  const especial = p.esp === 4 || q.esp === 4 || (p.esp && q.esp);
  const ola = calcularOlaCn(e, especial ? { cambio: [a, b] } : { foco: [b, a] });
  e.celdas[a] = p; e.celdas[b] = q;
  const falta = {}, da = { migas: 0 };
  for (const m of e.metas) falta[m.clase] = m.falta;
  for (const i of ola.quita.keys()) {
    const x = p.id === e.celdas[i].id ? q : q.id === e.celdas[i].id ? p : e.celdas[i];
    if (x.tipo >= 0) { const k = PIEZAS_CANASTA[x.tipo].clave; da[k] = (da[k] || 0) + 1; }
    if (e.migas[i]) da.migas++;
  }
  let v = ola.quita.size + Math.max(a, b) / CASILLAS_CN;
  for (const k of Object.keys(da)) if (falta[k]) v += Math.min(da[k], falta[k]) * (k === 'migas' ? 6 : 3);
  v += ola.rompe.size * (falta.enredo ? 6 : 2);
  for (const c of ola.crea) v += [0, 6, 6, 8, 14][c.esp];
  return v;
}
export function mejorJugada(e) {
  let mejor = null, v = -1;
  for (const [a, b] of jugadasCanasta(e)) { const x = valorJugada(e, a, b); if (x > v) { v = x; mejor = [a, b]; } }
  return mejor;
}
/**
 * Un jugador sencillo: casi siempre ve la mejor jugada a simple vista, pero se
 * distrae una de cada `1/distraido` veces y mueve lo primero que encuentra.
 */
export function partidaSencilla(def, semilla, distraido = 0.3) {
  const e = crearCanasta(def, semilla), yo = { azar: semilla ^ 0x5bd1e995 };
  let jugadas = 0;
  while (e.estado === 'jugando') {
    const L = jugadasCanasta(e);
    const j = azarCanasta(yo) < distraido ? L[enteroCanasta(yo, L.length)] : mejorJugada(e);
    jugarCanasta(e, j[0], j[1]);
    jugadas++;
  }
  return { gano: e.estado === 'gano', jugadas, puntos: e.puntos, metas: e.metas };
}

// ───────────────────────── Niveles sin fin ───────────────────────────
const QUIENES_CN = ['matias', 'gio', 'abuelita', 'chopper', 'topper', 'darwin', 'chuy', 'jesus', 'maya'];
const DICHOS_CN = {
  matias: 'Encontré otra canasta revuelta. Este caso se resuelve juntando piezas.', gio: 'Miau. Yo empujo, tú juntas. Es un trato justo.',
  abuelita: 'Siempre queda algo por tejer, corazón. ¿Me ayudas con otra?', chopper: '¡Otra, otra, otra! ¡Guau!', topper: 'A que esta no la terminas… ¡Sí, sí puedes!',
  darwin: 'Se me cayó la charola otra vez. No le digas a nadie.', chuy: 'Encontré esta canasta en el fondo de la mina.', jesus: 'La trajo el río. Vamos a dejarla como nueva.', maya: 'Con esto hago adornos para todo el pueblo.',
};
const TRAMAS_CN = [
  null,
  ['.......', '.......', '...a...', '..aba..', '.ab.ba.', '..aba..', '...a...', '.......'],
  ['#.....#', '.......', '.......', 'a.....a', 'ab...ba', 'a.....a', '.......', '#.....#'],
  ['.......', '.......', '.......', '.a.a.a.', 'b.b.b.b', '.a.a.a.', '.......', '.......'],
  ['...#...', '.......', '.......', '.aa.aa.', '.b...b.', '.aa.aa.', '.......', '...#...'],
  ['.......', '.......', '.......', '.......', '.......', 'aabbbaa', 'bb...bb', 'aabbbaa'],
  ['##...##', '#.....#', '.......', '.a...a.', '.ab.ba.', '.a...a.', '.......', '.......'],
];
const nivelesHechosCn = new Map();

/** Definición del nivel n (1, 2, 3…). Después del 20 se inventan, siempre iguales para el mismo n. */
export function nivelCanasta(n) {
  if (n <= NIVELES_CANASTA.length) return { n, ...NIVELES_CANASTA[n - 1] };
  if (nivelesHechosCn.has(n)) return nivelesHechosCn.get(n);
  const a = { azar: Math.imul(n, 2654435761) | 0 };
  const quien = QUIENES_CN[(n * 4) % QUIENES_CN.length];
  const trama = TRAMAS_CN[n % TRAMAS_CN.length], modo = enteroCanasta(a, 3); // 0 enredo, 1 migas, 2 los dos
  const letras = [{ a: '1', b: '2' }, { a: 'm', b: 'M' }, { a: '1', b: 'm' }][modo];
  const seis = [0, 1, 2, 3, 4, 5], fuera = enteroCanasta(a, 8);
  const def = { n, nombre: `Canasta ${n}`, quien, texto: DICHOS_CN[quien], piezas: seis.filter((t) => t !== fuera), movs: 60, metas: [], estrellas: [0, 0] };
  if (trama) {
    def.mapa = trama.map((r) => r.replace(/[ab]/g, (x) => letras[x]));
    if (modo !== 1) def.metas.push(['enredo']);
    if (modo !== 0) def.metas.push(['migas']);
  }
  const cuantas = trama ? 1 : 3, bolsa = def.piezas.slice();
  for (let k = 0; k < cuantas; k++) {
    const t = bolsa.splice(enteroCanasta(a, bolsa.length), 1)[0];
    def.metas.push([PIEZAS_CANASTA[t].clave, (trama ? 24 : 22) + 2 * enteroCanasta(a, 5)]);
  }
  afinarNivelCn(def, n);
  nivelesHechosCn.set(n, def);
  return def;
}
/** Un jugador sencillo prueba el nivel y de ahí salen los movimientos y las estrellas. */
function afinarNivelCn(def, n) {
  const enOrden = (L) => L.sort((x, y) => x - y);
  const usadas = enOrden(Array.from({ length: 15 }, (_, k) => partidaSencilla(def, n * 101 + k).jugadas));
  def.movs = Math.max(12, Math.min(45, usadas[n % 5 ? 7 : 5]));
  const p = enOrden(Array.from({ length: 11 }, (_, k) => partidaSencilla(def, n * 977 + k)).filter((r) => r.gano).map((r) => r.puntos));
  const base = p[Math.floor(p.length / 2)] || def.movs * 400;
  def.estrellas = [Math.round(base / 100) * 100, Math.round((base * 1.35) / 100) * 100];
}
