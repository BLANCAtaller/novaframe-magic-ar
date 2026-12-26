/**
 * Motor de "Villa Pug: El Hechizo del Estambre Púrpura".
 *
 * Simulación pura en unidades de mundo (ver ARENA en datos.js). No dibuja
 * nada: cada cuadro le pasa el estado a la escena 3D y los eventos al sonido.
 *
 * Mecánica tipo Archero, para uno o dos jugadores en el mismo teléfono:
 *  - Te mueves con el dedo; al pararte, tu héroe dispara solo.
 *  - Los gatos no mueren: se LIBERAN del hechizo, recuperan su color y se van.
 *  - Al despejar una sala la Abuelita teje tres regalos; se elige uno.
 *  - Se abre la puerta de arriba y se camina hacia la siguiente sala.
 *  - Juntos y quietos, Matías y Gio activan la Runa de las Patas.
 *
 * Ver docs/JUEGO_MATIAS.md.
 */

import {
  TAU, rnd, clamp, corto, elegir, muelle, resolverMuelle,
  ARENA, PUERTA, HEROES, AYUDANTES, TIPOS, PELAJES, MUNDOS, CARTAS,
  INVUL, ZONA_MUERTA, RUNA_CARGA, RUNA_LIBERADOS, RUNA_DISTANCIA, REVIVIR,
  escoltaJefe, escalaSala, mejorasVacias, repartirCartas,
  leerRecord, guardarRecord, guardarProgreso, semilla, SALAS_TOTALES,
  DIFICULTADES, ELITE, POLLO, SUPER_CADA, CRITICO,
  DURA_DESENREDO, leerProgreso, leerPistas, guardarPista,
  HABILIDADES, leerArbol, guardarArbol, ganarXp, bonosArbol, puedeAprender, xpParaNivel,
} from './datos.js';
import { linea, PISTAS } from './guion.js';
import {
  prepararReglas, progresoObjetivo, bonoDano, avanzarHabilidades, avanzarLadron,
  ladronTocado, ladronLibre, avanzarMundo, avanzarActo, HILO,
} from './reglas-mundo.js';
import { JEFES } from './jefes.js';
import { manias, avanzarPeligros, avanzarTrampas, romperRed, tenderRed, dentroDePeligro } from './bestias.js';
import { fijarArena, medidaSala } from './salas.js';
import { crearEscena } from './escena.js';
import { crearSonido } from './sonido.js';
import { GESTOS_HECHOS } from './animacion.js';
import { crearAldea, DECOR_ALDEA } from './aldea.js';
import { TIERRAS, FAUNA } from './tierras.js';
import { leerBolsa, guardarBolsa, moverGalletas, anotarNivel } from './bolsa.js';
import { dibujarMapaPueblo } from './pueblo-natura.js';
import { montarHondo, pintarMapaHondo } from './arte-hondo.js';
import { montarCosta, pintarMapaCosta } from './arte-costa.js';
import { montarMedianoche, pintarMapaMedianoche } from './arte-medianoche.js';
import { crearVistaAldea } from './aldea-escena.js';

/** Pausa tras despejar una sala antes de que la Abuelita traiga regalos. */
const PAUSA_SALA = 1.2;
/** Cuánto tarda un gato en salir del portal de estambre. */
const APARICION = 0.7;
/** Anticipación del disparo, en segundos. */
const ANTICIPO = 0.12;
/** Hasta dónde apuntan: lo que se ve en pantalla. */
const ALCANCE = 12.5;
/** Con dos jugadores, lo más que se pueden separar para caber en la cámara. */
const CORREA = { x: 9, z: 9.5 };
/** Vida de un gato campeón que cierra una parte de la sala. */
const CAMPEON = { vida: 3.2 };

let contadorId = 1;
const nuevoId = () => contadorId++;

/**
 * @param {HTMLCanvasElement} lienzo  En position:absolute dentro de `contenedor`.
 * @param {{ onEstado?: (e: object) => void, contenedor?: HTMLElement }} op
 */
export function crearJuego(lienzo, { onEstado, contenedor } = {}) {
  const caja = contenedor || lienzo.parentElement || lienzo;
  const escena = crearEscena(lienzo, caja);
  const sonido = crearSonido();

  let E = null;
  /** inicio | historia | jugando | pausa | carta | fin | victoria */
  let fase = 'inicio';
  let modo = 1;
  let record = leerRecord();
  let claveDif = 'aventura';
  try { const d = localStorage.getItem('villapug.dificultad.v1'); if (DIFICULTADES[d]) claveDif = d; } catch { /* sin almacenamiento */ }
  let dif = DIFICULTADES[claveDif];
  let contadorBanner = 0;
  /** Progreso de RPG guardado y los bonos que da en esta partida. */
  let arbol = leerArbol();
  let B = bonosArbol(arbol);
  const runaMeta = () => Math.max(3, RUNA_LIBERADOS - B.runaMenos);
  let rafId = 0;
  let faseAntesArbol = 'inicio';
  let vivo = true;
  let hudSucio = true;
  let relojHud = 0;
  /** Mundo abierto: el pueblo, y la expedición en curso si se cruzó un portal. */
  const pueblo = crearAldea({ alXp: xpDeAldea });
  const calmado = () => escena.calmado();
  const vistaPueblo = crearVistaAldea({ render: escena.render, post: escena.post, lienzo, caja, aldea: pueblo, calmado });
  /** La tierra donde se anda. El pueblo siempre está armado; las demás se arman al llegar y se sueltan al irse. */
  let aldea = pueblo;
  let vistaAldea = vistaPueblo;
  const ARTE_TIERRAS = { hondo: [montarHondo, pintarMapaHondo], costa: [montarCosta, pintarMapaCosta], medianoche: [montarMedianoche, pintarMapaMedianoche] };
  let expedicion = null;
  let ultimaExpedicion = null;
  let idCharla = 0;
  const FASES_ALDEA = ['aldea', 'charla', 'diario', 'viaje', 'boutique', 'canasta'];
  let destino = null, nivelCanasta = 1;
  const enAldea = () => FASES_ALDEA.includes(fase) || (fase === 'arbol' && faseAntesArbol === 'diario');

  // ── Entrada ───────────────────────────────────────────────────────────────

  /** Un joystick flotante por jugador. En modo 2, cada uno su mitad de pantalla. */
  const sticks = [crearStick(), crearStick()];
  const teclas = new Set();
  let radioStick = 56;

  function crearStick() {
    return { activo: false, id: null, ox: 0, oy: 0, dx: 0, dy: 0, mag: 0 };
  }

  function medir() {
    const r = caja.getBoundingClientRect();
    radioStick = clamp(Math.min(r.width, r.height) * 0.11, 40, 74);
    escena.medir();
  }
  const observador = new ResizeObserver(medir);
  observador.observe(caja);

  function puntoLocal(ev) {
    const r = caja.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top, w: r.width };
  }

  function alPulsar(ev) {
    if (fase !== 'jugando' && fase !== 'aldea') return;
    const p = puntoLocal(ev);
    // Solo: cualquier toque mueve a Matías. Dos jugadores: mitad izquierda
    // para Matías, mitad derecha para Gio.
    const i = modo === 2 && p.x > p.w / 2 ? 1 : 0;
    const s = sticks[i];
    if (s.id !== null) return;
    Object.assign(s, { activo: true, id: ev.pointerId, ox: p.x, oy: p.y, dx: 0, dy: 0, mag: 0 });
    sonido.despertar();
  }

  function alMover(ev) {
    for (const s of sticks) {
      if (!s.activo || s.id !== ev.pointerId) continue;
      const p = puntoLocal(ev);
      const dx = p.x - s.ox, dy = p.y - s.oy;
      const d = Math.hypot(dx, dy);
      if (d < 0.001) { s.dx = 0; s.dy = 0; s.mag = 0; return; }
      // Si el dedo se va muy lejos, el centro lo persigue: no hay que volver
      // al punto de partida para cambiar de dirección.
      if (d > radioStick * 1.4) {
        s.ox = p.x - (dx / d) * radioStick * 1.4;
        s.oy = p.y - (dy / d) * radioStick * 1.4;
      }
      s.mag = Math.min(1, d / radioStick);
      s.dx = dx / d;
      s.dy = dy / d;
    }
  }

  function alSoltar(ev) {
    for (const s of sticks) {
      if (ev && s.id !== ev.pointerId) continue;
      Object.assign(s, crearStick());
    }
  }

  const TECLAS = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
  function alTecla(ev) {
    const k = ev.key.toLowerCase();
    if (!TECLAS.has(k)) return;
    ev.preventDefault();
    teclas.add(k);
  }
  const alSoltarTecla = (ev) => teclas.delete(ev.key.toLowerCase());
  function alPerderFoco() { teclas.clear(); alSoltar(null); }

  // Sin setPointerCapture: se tragaba el `click` de los botones del HUD.
  lienzo.addEventListener('pointerdown', alPulsar);
  lienzo.addEventListener('pointermove', alMover);
  lienzo.addEventListener('pointerup', alSoltar);
  lienzo.addEventListener('pointercancel', alSoltar);
  lienzo.addEventListener('pointerleave', alSoltar);
  const sinScroll = (ev) => ev.preventDefault();
  lienzo.addEventListener('touchmove', sinScroll, { passive: false });
  window.addEventListener('keydown', alTecla, { passive: false });
  window.addEventListener('keyup', alSoltarTecla);
  window.addEventListener('blur', alPerderFoco);

  /** Solo pruebas: función que mueve a los jugadores en lugar de los controles. */
  let piloto = null;

  /** Dirección pedida para el jugador i (0 = Matías, 1 = Gio). */
  function direccion(i) {
    if (piloto) return piloto(i);
    let x = 0, z = 0;
    // Solo: WASD y flechas mueven a Matías. Dos jugadores: WASD Matías, flechas Gio.
    const usaWasd = i === 0;
    const usaFlechas = modo === 1 ? i === 0 : i === 1;
    if ((usaWasd && teclas.has('w')) || (usaFlechas && teclas.has('arrowup'))) z -= 1;
    if ((usaWasd && teclas.has('s')) || (usaFlechas && teclas.has('arrowdown'))) z += 1;
    if ((usaWasd && teclas.has('a')) || (usaFlechas && teclas.has('arrowleft'))) x -= 1;
    if ((usaWasd && teclas.has('d')) || (usaFlechas && teclas.has('arrowright'))) x += 1;
    if (x || z) { const d = Math.hypot(x, z); return { x: x / d, z: z / d, mag: 1 }; }
    const s = sticks[i];
    if (s.activo && s.mag > ZONA_MUERTA) return { x: s.dx, z: s.dy, mag: s.mag };
    return { x: 0, z: 0, mag: 0 };
  }

  /** En combate: solo, los controles son de quien esté en pie; de a dos, quien cayó también puede ayudar. */
  function mando(i) {
    if (piloto) return piloto(i);
    if (modo === 1) return direccion(0);
    const d = direccion(i);
    return !d.mag && E.heroes[1 - i].caido ? direccion(1 - i) : d;
  }

  /** Jugando solo: si Matías cae, los controles pasan a Gio; al levantarlo regresan a él. */
  function repartirMandos() {
    if (modo !== 1) return;
    const [m, g] = E.heroes, conGio = m.caido && !g.caido;
    if (g.ia === !conGio) return;
    g.ia = !conGio; m.ia = conGio;
    if (conGio) {
      g.invul = Math.max(g.invul, 1.8);
      g.relevo = 1.8;
      g.vida = Math.max(g.vida, g.vidaMax * 0.35);
      lanzarBanner('objetivo', '¡Ahora eres Gio!', 'Párate junto a Matías para levantarlo');
      E.eventos.push({ tipo: 'texto', x: g.x, z: g.z, texto: '¡Muéveme a mí!' });
    }
    ensuciar();
  }

  // ── Notificación al HUD ───────────────────────────────────────────────────

  function estadoHud() {
    const M = E ? MUNDOS[E.mundo] : MUNDOS[0];
    const jefes = E ? E.enemigos.filter((g) => TIPOS[g.tipo].jefe && !g.aparece) : [];
    const jefe = jefes.length ? { tipo: jefes[0].tipo, hp: jefes.reduce((n, g) => n + Math.max(0, g.hp), 0), hpMax: Math.max(E.jefeMax || 0, jefes.reduce((n, g) => n + g.hpMax, 0)) } : null;
    return {
      fase, modo, record,
      puntos: E ? E.puntos : 0,
      mundo: E ? E.mundo : 0,
      nombreMundo: M.nombre,
      sala: E ? E.salaEnMundo : 1,
      salasMundo: M.salas + 1,
      salaGlobal: E ? E.salaGlobal : 0,
      salasTotales: SALAS_TOTALES,
      esJefe: E ? E.esJefe : false,
      acto: E?.actos ? E.acto + 1 : 0,
      actos: E?.actos ? E.actos.length : 0,
      quedan: E ? E.enemigos.length + E.cola.length : 0,
      heroes: E
        ? E.heroes.map((h) => ({
            clave: h.clave, nombre: HEROES[h.clave].nombre, ia: h.ia,
            vida: Math.max(0, Math.round(h.vida)), vidaMax: h.vidaMax,
            caido: h.caido, revivir: h.revivir / (REVIVIR / B.revivir), escudo: h.escudo,
          }))
        : [],
      ayudantes: E ? E.ayudantes.map((a) => a.clave) : [],
      runa: E
        ? { progreso: Math.min(1, E.runa.liberados / runaMeta()), lista: E.runa.liberados >= runaMeta(), carga: E.runa.carga / RUNA_CARGA }
        : { progreso: 0, lista: false, carga: 0 },
      jefe: jefe ? { nombre: TIPOS[jefe.tipo].nombre, hp: Math.max(0, jefe.hp), hpMax: jefe.hpMax } : null,
      control: !!(control && dif.control),
      puerta: E ? E.estadoSala === 'puerta' : false,
      objetivo: E ? progresoObjetivo(E) : '',
      globo: E ? E.globo : null,
      pistas: leerPistas(),
      progreso: leerProgreso(),
      mejoras: E ? { ...E.mejoras } : mejorasVacias(),
      cartas: E ? [...E.cartas] : [],
      historia: E ? E.historia : null,
      liberados: E ? E.liberadosTotal : 0,
      dificultad: claveDif,
      arbol: { ...arbol, aprendidas: { ...arbol.aprendidas }, xpNivel: xpParaNivel(arbol.nivel), xpSiguiente: xpParaNivel(arbol.nivel + 1) },
      xpPartida: E ? E.xpPartida : 0,
      banner: E ? E.banner : null,
      // Los videos del cuento dependen siempre de lo hecho en el pueblo.
      aldea: enAldea() ? { ...aldea.hud(), mundosHechos: pueblo.hud().mundosHechos } : null,
      charla: fase === 'charla' && aldea.A.charla ? { id: idCharla, lineas: aldea.A.charla.lineas, zona: aldea.A.zona.nombre } : null,
      expedicion: expedicion ? expedicion.mundo : null,
      galletas: leerBolsa().galletas,
      viaje: fase === 'viaje' ? { clave: destino, nombre: TIERRAS[destino].nombre } : null,
      nivelCanasta,
    };
  }

  function notificar() { onEstado?.(estadoHud()); hudSucio = false; relojHud = 0; }
  const ensuciar = () => { hudSucio = true; };

  // ── Partida ───────────────────────────────────────────────────────────────

  function crearHeroe(clave, x, z, ia) {
    const H = HEROES[clave];
    return {
      id: nuevoId(), clave, ia,
      x, z, angulo: -Math.PI / 2, velAngulo: 0,
      vida: H.vida + B.vida, vidaMax: H.vida + B.vida,
      moviendo: false, andar: 0, invul: 0, escudo: 0,
      desde: 0, carga: 0, retroceso: 0, golpe: 0, ataque: 0, tiros: 0, superListo: false,
      caido: false, revivir: 0,
      rig: {
        cuerpo: muelle(-Math.PI / 2), estira: muelle(0), agacho: muelle(0),
        orejaI: muelle(0), orejaD: muelle(0), cola: muelle(0), salto: muelle(0),
      },
    };
  }

  function nuevaPartida() {
    E = {
      bonos: B,
      heroes: [crearHeroe('matias', -0.9, ARENA.z - 2.2, false), crearHeroe('gio', 0.9, ARENA.z - 2.2, modo === 1)],
      ayudantes: [],
      enemigos: [], disparos: [], balas: [], libres: [], obstaculos: [], premios: [],
      eventos: [],
      cola: [], desdeSpawn: 0,
      mejoras: mejorasVacias(), cartas: [],
      puntos: 0, liberadosTotal: 0,
      mundo: 0, salaEnMundo: 0, salaGlobal: 0, esJefe: false,
      estadoSala: 'luchando', relojSala: 0,
      runa: { liberados: 0, carga: 0, onda: 0 },
      cautiva: null,
      historia: null,
      banner: null,
      globo: null, dichos: {}, porDecir: [], relojGlobo: 0,
      peligros: [], trampas: [], luces: [], zonas: [], actos: null, acto: 0, tope: -ARENA.z, circulo: null, salaLista: false,
      runaMeta: runaMeta(),
      xpPartida: 0,
      salvaciones: 0,
      liberadosSala: 0,
      stats: nuevasStats(),
      sacudida: 0, congelado: 0, reloj: 0, transicion: 0,
      semilla: 1,
    };
  }

  function nuevasStats() { return { liberados: 0, golpes: 0, pollos: 0, tiempo: 0, criticos: 0 }; }

  function lanzarBanner(tipo, titulo, sub) {
    E.banner = { id: ++contadorBanner, tipo, titulo, sub };
    ensuciar();
  }

  // ── Globos: lo que dicen mientras se juega ──

  /** Dice la línea de ese momento. `maximo` limita cuántas veces por partida. */
  function hablar(momento, maximo = 3) {
    if (!E) return;
    const veces = E.dichos[momento] || 0;
    if (veces >= maximo) return;
    const l = linea(E.mundo, momento, veces);
    if (!l) return;
    E.dichos[momento] = veces + 1;
    mostrarGlobo(l);
  }
  function mostrarGlobo([quien, texto]) {
    E.globo = { id: ++contadorBanner, quien, texto };
    E.relojGlobo = 1.5 + texto.length * 0.045;
    ensuciar();
  }
  /** Pone en fila varias líneas: cada una espera a que se lea la anterior. */
  function decir(lineas) { if (lineas?.length) E.porDecir.push(...lineas); }
  function avanzarGlobos(dt) {
    E.relojGlobo -= dt;
    if (E.relojGlobo <= 0 && E.porDecir.length) mostrarGlobo(E.porDecir.shift());
  }

  /** Lo que el motor les presta a las reglas de cada mundo y a los jefes. */
  const prestado = {
    nuevoId: () => nuevoId(), hablar, decir, dif: () => dif, herir: (h, d) => herir(h, d * escalaSala(E.fuerza).dano * dif.dano),
    cartel: (tipo, titulo, sub) => lanzarBanner(tipo, titulo, sub),
    choca: (x, z, r) => chocaObstaculo(x, z, r),
    tapado: (x0, z0, x1, z1) => !!tapadoPor(x0, z0, x1, z1),
    escupir: (g, giro) => { const h = heroeMasCercano(g.x, g.z); if (h) escupir(g, TIPOS[g.tipo], Math.atan2(h.z - g.z, h.x - g.x) + giro); },
    liberarTodos: (x, z) => { for (const g of E.enemigos.splice(0)) liberar(g, Math.atan2(g.z - z, g.x - x), true); },
    premioActo: (i) => {
      const n = Math.round((18 + E.salaGlobal * 3 + i * 6) * B.fortuna);
      ganarExperiencia(n);
      E.eventos.push({ tipo: 'texto', x: E.heroes[0].x, z: E.heroes[0].z, texto: `+${n} de experiencia` });
      for (const h of E.heroes) if (h.caido) { h.caido = false; h.revivir = 0; h.vida = h.vidaMax * 0.4; h.invul = 1.5; }
    }, congelar: (s) => congelar(s), curar: (h, n) => curar(h, n), ensuciar: () => ensuciar(),
    rafaga: (g, n) => rafaga(g, TIPOS[g.tipo], n),
    pista: (m) => {
      const nueva = guardarPista(m);
      lanzarBanner('pista', nueva ? '¡Nueva pista!' : 'La pista', PISTAS[m][0]);
      hablar('pista');
    },
  };

  function fijarDificultad(clave) {
    if (!DIFICULTADES[clave]) return;
    claveDif = clave;
    dif = DIFICULTADES[clave];
    try { localStorage.setItem('villapug.dificultad.v1', clave); } catch { /* sin almacenamiento */ }
    notificar();
  }

  function empezar(modoElegido = modo, claveElegida, mundoInicial = 0) {
    modo = modoElegido === 2 ? 2 : 1;
    if (claveElegida) fijarDificultad(claveElegida);
    if (!expedicion) ultimaExpedicion = null;
    sonido.despertar();
    vistaAldea.mostrar(false);
    arbol = leerArbol();
    B = bonosArbol(arbol);
    nuevaPartida();
    E.mundo = clamp(mundoInicial, 0, MUNDOS.length - 1);
    if (B.arranque) E.mejoras.multi = 1;
    animo = 0;
    E.salaGlobal = salasAntes(E.mundo);
    // Quien empieza más adelante trae los regalos que habría juntado.
    equipar(E.mundo * 2);
    prepararSala();
    mostrarHistoria('intro');
    sonido.musica(E.mundo);
  }

  /** Cuántas salas hay antes de un mundo: de ahí sale qué tan duro es. */
  const salasAntes = (m) => MUNDOS.slice(0, m).reduce((n, q) => n + q.salas + 1, 0);

  // ── Punto de control ──
  // Al caer se vuelve a la misma sala con los mismos regalos (en Leyenda no).
  let control = null;
  // Caer varias veces en la misma sala da ánimo: un poco más de fuerza y vida.
  const ANIMO = { tope: 4, dano: 0.12, vida: 0.1 };
  let animo = 0;
  function guardarControl() {
    if (control?.mundo !== E.mundo || control?.sala !== E.salaEnMundo) animo = 0;
    control = { mundo: E.mundo, sala: E.salaEnMundo, mejoras: { ...E.mejoras }, vidas: E.heroes.map((h) => h.vidaMax), ayudantes: E.ayudantes.map((a) => a.clave), puntos: E.puntos, stats: { ...E.stats } };
  }
  function volverAlControl() {
    const c = control;
    sonido.despertar();
    arbol = leerArbol(); B = bonosArbol(arbol);
    nuevaPartida();
    E.mundo = c.mundo; E.salaEnMundo = c.sala - 1; E.salaGlobal = salasAntes(c.mundo) + c.sala - 1;
    E.mejoras = { ...c.mejoras }; E.puntos = c.puntos; E.stats = { ...c.stats };
    animo = Math.min(ANIMO.tope, animo + 1);
    E.heroes.forEach((h, i) => { h.vidaMax = Math.round(Math.max(h.vidaMax, c.vidas[i])); h.vida = h.vidaMax; h.animo = 1 - 1 / (1 + ANIMO.vida * animo); });
    for (const clave of c.ayudantes) unir(clave, 0, 0);
    fase = 'jugando';
    prepararSala();
    anunciarSala();
    alSoltar(null);
    sonido.musica(E.mundo);
    E.eventos.push({ tipo: 'texto', x: E.heroes[0].x, z: E.heroes[0].z, texto: `Ánimo de la Abuelita +${Math.round(ANIMO.dano * animo * 100)} %` });
    notificar();
  }
  function unir(clave, x, z) {
    if (E.ayudantes.some((a) => a.clave === clave)) return;
    E.ayudantes.push({ id: nuevoId(), clave, x, z, angulo: Math.PI / 2, andar: 0, desde: 0, moviendo: false, salto: muelle(0) });
  }

  /** Quien continúa más adelante recibe los regalos que habría juntado. */
  function equipar(n) {
    for (let i = 0; i < n; i++) {
      const [clave] = repartirCartas(E.mejoras, 1);
      if (!clave) return;
      E.mejoras[clave]++;
      if (clave === 'croqueta') for (const h of E.heroes) { h.vidaMax += 12; h.vida = h.vidaMax; }
    }
  }

  // ── Mundo abierto ────────────────────────────────────────────────────────

  /** Entra al pueblo; `desde` es el mundo del que se vuelve (si se vuelve). */
  function explorar(desde) {
    sonido.despertar();
    arbol = leerArbol();
    B = bonosArbol(arbol);
    E = null;
    cambiarTierra('aldea');
    regaloAtrasado();
    aldea.entrar(B, desde);
    if (regaloVisto && !aldea.A.charla) {
      const n = regaloVisto;
      regaloVisto = 0;
      aldea.A.charla = { lineas: [['narra', `En la alacena de la Abuelita hay un frasco con tu nombre: ${n} galletas guardadas por todo lo que has ayudado.`], ['gio', '¡Miau! Con eso alcanza para un sombrero en Estambres y Trapitos, la tienda que está junto a la plaza.']], alTerminar: null };
      idCharla++;
    }
    fase = aldea.A.charla ? 'charla' : 'aldea';
    escena.limpiarCapa();
    vistaAldea.mostrar(true);
    alSoltar(null);
    sonido.musica('aldea');
    notificar();
  }

  /** Quien ya había jugado antes de que las galletas valieran, no empieza en cero. */
  function regaloAtrasado() {
    const b = leerBolsa();
    if (b.regalo) return;
    b.regalo = true;
    const n = 40 + pueblo.progreso().mision * 25;
    b.galletas += n;
    guardarBolsa();
    // A quien apenas empieza no se le cuenta: son sus primeras galletas.
    if (pueblo.progreso().mision > 0) regaloVisto = n;
  }

  let regaloVisto = 0;

  function cambiarTierra(clave) {
    if (aldea.mapa.clave === clave) return;
    vistaAldea.mostrar(false);
    if (vistaAldea !== vistaPueblo) vistaAldea.destruir();
    if (clave === 'aldea') { aldea = pueblo; vistaAldea = vistaPueblo; return; }
    aldea = crearAldea({ alXp: xpDeAldea, mapa: TIERRAS[clave] });
    const [arte, pintarMapa] = ARTE_TIERRAS[clave];
    vistaAldea = crearVistaAldea({ render: escena.render, post: escena.post, lienzo, caja, aldea, arte, pintarMapa, calmado });
  }

  /** Cruza un arco. Primero se avisa (la interfaz pone el letrero) y luego se arma la tierra. */
  function viajarATierra(clave) {
    const desde = aldea.mapa.clave;
    destino = clave;
    fase = 'viaje';
    alSoltar(null);
    sonido.latido(0);
    sonido.evento({ tipo: 'viaje' });
    notificar();
    setTimeout(() => {
      if (!vivo || fase !== 'viaje') return;
      const vida = aldea.A.heroe?.vida;
      cambiarTierra(clave);
      aldea.entrar(B, desde);
      if (vida) aldea.A.heroe.vida = Math.min(aldea.A.heroe.vidaMax, vida);
      vistaAldea.mostrar(true);
      fase = aldea.A.charla ? 'charla' : 'aldea';
      if (aldea.A.charla) idCharla++;
      sonido.musica(clave);
      anterior = performance.now();
      notificar();
    }, 650);
  }

  /** Paga el minijuego: más si mejoras tus estrellas. Devuelve cuántas galletas. */
  function terminarCanasta({ nivel, gano, estrellas: ganadas }) {
    if (!gano) return { galletas: 0 };
    const antes = anotarNivel(nivel, ganadas);
    const galletas = Math.max(5, (ganadas - antes) * 12);
    moverGalletas(galletas);
    xpDeAldea(15 + nivel * 2);
    canastaGanada = true;
    return { galletas };
  }
  let canastaGanada = false;
  const siguienteCanasta = () => Object.keys(leerBolsa().niveles).reduce((a, k) => Math.max(a, Number(k)), 0) + 1;
  function cerrarLocal() {
    if (fase !== 'boutique' && fase !== 'canasta') return;
    const eraCanasta = fase === 'canasta';
    fase = 'aldea';
    sonido.musica(aldea.mapa.clave);
    if (!eraCanasta) escena.estrenarRopa();
    if (eraCanasta && canastaGanada) { canastaGanada = false; aldea.ganoCanasta(); if (aldea.A.charla) { idCharla++; fase = 'charla'; } }
    notificar();
  }

  function xpDeAldea(n) {
    arbol = leerArbol();
    const subio = ganarXp(arbol, n);
    guardarArbol(arbol);
    if (subio) {
      B = bonosArbol(arbol);
      const A = aldea.A;
      A.eventos.push({ tipo: 'nivel' });
      A.banner = { id: 90000 + arbol.nivel, tipo: 'nivel', titulo: `¡Nivel ${arbol.nivel}!`, sub: `+${subio} punto${subio > 1 ? 's' : ''} de habilidad para el árbol` };
      if (A.heroe) A.heroe.vida = Math.min(A.heroe.vidaMax, A.heroe.vida + A.heroe.vidaMax * 0.25);
    }
  }

  /** Botón de acción del pueblo: hablar o cruzar un portal. */
  function interactuar() {
    if (fase !== 'aldea') return;
    const r = aldea.interactuar();
    if (r?.tierra) { viajarATierra(r.tierra); return; }
    if (r?.abrir) {
      alSoltar(null);
      fase = r.abrir;
      nivelCanasta = r.nivel || siguienteCanasta();
      canastaGanada = false;
      sonido.musica(r.abrir);
      notificar();
      return;
    }
    if (r && r.expedicion !== undefined) { iniciarExpedicion(r.expedicion); return; }
    if (aldea.A.charla) { idCharla++; fase = 'charla'; alSoltar(null); }
    notificar();
  }

  function iniciarExpedicion(mundo) {
    expedicion = { mundo };
    ultimaExpedicion = mundo;
    empezar(modo, undefined, mundo);
  }

  /** Al terminar (o perder) una expedición se vuelve al pueblo, junto al portal. */
  function regresarAldea(exito) {
    const m = expedicion ? expedicion.mundo : ultimaExpedicion;
    expedicion = null;
    if (m !== null && m !== undefined) pueblo.volverDeExpedicion(m, exito);
    explorar(m ?? undefined);
  }


  function mostrarHistoria(tipo) {
    if (tipo === 'cierre') moverGalletas(60);
    const M = MUNDOS[E.mundo];
    E.historia = {
      tipo,
      mundo: E.mundo,
      titulo: M.nombre,
      parrafos: tipo === 'intro' ? M.historia : [M.cierre],
      dialogo: (tipo === 'intro' ? M.dialogo : M.dialogoCierre) || [],
      video: M.video,
      stats: tipo === 'cierre' ? { ...E.stats, estrellas: estrellas(E.stats) } : null,
    };
    fase = 'historia';
    alSoltar(null);
    notificar();
  }

  /** 3 estrellas si casi no recibieron golpes; el pollito no cuenta en contra. */
  function estrellas(st) {
    const limite = claveDif === 'leyenda' ? 1.4 : claveDif === 'cuento' ? 0.8 : 1;
    if (st.golpes <= 4 * limite) return 3;
    if (st.golpes <= 11 * limite) return 2;
    return 1;
  }

  /** Cierra el panel de historia y sigue con lo que tocaba. */
  function continuar() {
    if (fase === 'charla') {
      aldea.cerrarCharla();
      if (aldea.A.charla) idCharla++;
      fase = aldea.A.charla ? 'charla' : 'aldea';
      notificar();
      return;
    }
    if (fase !== 'historia' || !E) return;
    const tipo = E.historia?.tipo;
    if (tipo === 'cierre' && expedicion) {
      E.historia = null;
      guardarArbol(arbol);
      if (E.puntos > record) { record = E.puntos; guardarRecord(record); }
      if (expedicion.mundo === MUNDOS.length - 1) guardarProgreso(MUNDOS.length);
      regresarAldea(true);
      return;
    }
    E.historia = null;
    if (tipo === 'intro') {
      anunciarSala();
      fase = 'jugando';
      E.stats = nuevasStats();
      guardarProgreso(E.mundo);
      E.eventos.push({ tipo: 'aviso', texto: MUNDOS[E.mundo].nombre });
    } else if (E.mundo === MUNDOS.length - 1) {
      // El cierre del último mundo es el final del capítulo.
      ganar();
      return;
    } else {
      ofrecerCartas();
      return;
    }
    notificar();
  }

  function alternarPausa() {
    if (fase === 'jugando') fase = 'pausa';
    else if (fase === 'pausa') fase = 'jugando';
    else if (fase === 'aldea') fase = 'diario';
    else if (fase === 'diario') fase = 'aldea';
    else return;
    alSoltar(null);
    notificar();
  }

  function terminar() {
    fase = 'fin';
    guardarArbol(arbol);
    if (E.puntos > record) { record = E.puntos; guardarRecord(record); }
    sonido.evento({ tipo: 'derrota' });
    notificar();
  }

  function ganar() {
    fase = 'victoria';
    guardarArbol(arbol);
    if (E.puntos > record) { record = E.puntos; guardarRecord(record); }
    guardarProgreso(MUNDOS.length);
    sonido.evento({ tipo: 'victoria' });
    notificar();
  }

  // ── Salas ─────────────────────────────────────────────────────────────────

  /** Monta la sala actual: obstáculos, gatos en cola, posición de los héroes. */
  function prepararSala() {
    const M = MUNDOS[E.mundo];
    E.salaEnMundo++;
    E.salaGlobal++;
    E.esJefe = E.salaEnMundo > M.salas;
    E.estadoSala = 'luchando';
    E.relojSala = 0;
    E.cartas = [];
    E.enemigos.length = 0;
    E.disparos.length = 0;
    E.balas.length = 0;
    E.libres.length = 0;
    E.premios.length = 0;
    E.salvaciones = dif.salvaciones;
    E.arrullo = false;
    E.liberadosSala = 0;
    E.runa.carga = 0;
    E.semilla = E.mundo * 97 + E.salaEnMundo * 13 + 7;
    E.jefeMax = 0;
    // Qué tan duro pega la sala: cada mundo arranca más suave de lo que acabó el anterior,
    // porque los regalos de la Abuelita se juntan de nuevo en cada expedición.
    E.fuerza = E.mundo * 2.6 + Math.max(0, E.mundo - 4) * 4 + (E.salaEnMundo - 1) * 1.7;
    E.porDecir.length = 0;
    fijarArena(medidaSala(E.esJefe));
    guardarControl();

    for (const h of E.heroes) {
      h.escudo = E.mejoras.bufanda + B.escudoSala;
      h.salvada = false;
      h.z = ARENA.z - 2;
      h.x = h.clave === 'matias' ? -0.9 : 0.9;
      h.angulo = -Math.PI / 2;
      if (h.caido) { h.caido = false; h.vida = h.vidaMax * 0.4; }
    }
    // En el último mundo los gemelos pelean junto a Matías desde el principio.
    if (MUNDOS[E.mundo].clave === 'espejo') { unir('chopper', 0, 0); unir('topper', 0, 0); }
    E.ayudantes.forEach((a, i) => { a.x = (i ? 1.8 : -1.8); a.z = ARENA.z - 1.4; });

    generarObstaculos();

    if (E.esJefe) {
      E.cola = [...(M.jefe === 'doble' ? [M.jefe, M.jefe] : [M.jefe]), ...escoltaJefe(E.mundo, dif)];
      E.cautiva = M.cautiva ? { clave: M.cautiva, x: 0, z: -ARENA.z + 1.6, libre: false, salto: 0 } : null;
    } else {
      E.cola = [];
      E.cautiva = null;
    }
    prepararReglas(E, prestado);
    E.desdeSpawn = 0.6;
    escena.montarSala(E);
    ensuciar();
  }

  /** Obstáculos según el mundo. Con semilla: la misma sala sale igual siempre. */
  function generarObstaculos() {
    E.obstaculos = [];
    const azar = semilla(E.semilla);
    const M0 = E.mundo;
    const clave = MUNDOS[M0].clave;
    const tipoObs = { plaza: 'barril', bosque: 'tocon', raices: 'canasto', cristal: 'tronco', puerta: 'raiz', caldero: 'olla', espejo: 'baul' }[clave];
    const cuantos = E.esJefe ? (M0 === 0 ? 4 : 2) : 8 + Math.floor(azar() * 3);
    let intentos = 0;
    while (E.obstaculos.length < cuantos && intentos++ < 400) {
      const r = 0.45 + azar() * 0.4;
      const x = (azar() * 2 - 1) * (ARENA.x - r - 0.8);
      const z = (azar() * 2 - 1) * (ARENA.z - r - 2.2);
      // Deja libre la entrada de abajo, la puerta de arriba y el centro del jefe.
      if (z > ARENA.z - 4 || z < -ARENA.z + 2.5) continue;
      if (E.esJefe && (Math.hypot(x, z + 3) < 3 || (M0 > 0 && z < 0))) continue;
      // Libres también las barreras entre partes.
      if (!E.esJefe && [-ARENA.z / 3, ARENA.z / 3].some((q) => Math.abs(z - q) < r + 1.4)) continue;
      if (E.obstaculos.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r + 1.4)) continue;
      E.obstaculos.push({ id: nuevoId(), x, z, r, tipo: tipoObs, giro: azar() * TAU });
    }
  }

  /** `pedido`: el tipo, o { tipo, campeon, x, z } si va en un lugar fijo. */
  function soltarGato(pedido) {
    const { tipo, campeon = false, x: fx, z: fz } = typeof pedido === 'string' ? { tipo: pedido } : pedido;
    const T = TIPOS[tipo];
    const Z = E.actos ? E.zonas[E.acto] : { z0: -ARENA.z, z1: 3 };
    let x, z, intentos = 0;
    do {
      x = rnd(-ARENA.x + 1, ARENA.x - 1);
      z = rnd(Z.z0 + 1.2, Z.z1 - 1);
      intentos++;
    } while (
      intentos < 40 &&
      (E.heroes.some((h) => Math.hypot(h.x - x, h.z - z) < 4) || chocaObstaculo(x, z, T.r + 0.3))
    );
    if (fx !== undefined) { x = clamp(fx, -ARENA.x + 0.8, ARENA.x - 0.8); z = clamp(fz, Z.z0 + 0.8, ARENA.z - 0.8); }
    if (T.jefe) { x = tipo === 'doble' ? (E.enemigos.some((g) => g.tipo === 'doble') ? 2 : -2) : 0; z = T.lugar ?? -3.5; }

    const esc = escalaSala(E.fuerza);
    const elite = campeon || !T.jefe && !T.huye && !T.cosa && Math.random() < dif.elite + E.salaGlobal * 0.004 * (dif.elite > 0 ? 1 : 0);
    const hp = Math.round(T.hp * (T.jefe ? 1 + E.mundo * 0.45 + E.mundo * E.mundo * 0.14 : esc.vida) * dif.vida * (campeon ? CAMPEON.vida : elite ? ELITE.vida : 1));
    E.enemigos.push({
      id: nuevoId(), tipo, x, z, r: T.r * (elite ? ELITE.radio : 1), elite, campeon,
      vel: T.vel * dif.vel, hp, hpMax: hp, dano: T.dano * esc.dano * dif.dano * (elite ? ELITE.dano : 1),
      angulo: Math.PI / 2, paso: Math.random() * 10, golpe: 0,
      recarga: (T.recarga || 0) * rnd(0.5, 1), cargando: 0,
      aparece: APARICION,
      embiste: T.embiste ? { reloj: rnd(1, T.embiste.cada), fase: 'anda', t: 0, dx: 0, dz: 0 } : null,
      pelaje: elegir(PELAJES),
      aplaste: muelle(0), giro: muelle(0),
      llamo: 0,
      copia: tipo === 'doble' ? (E.enemigos.some((g) => g.tipo === 'doble') ? 'gio' : 'matias') : undefined,
    });
    E.eventos.push({ tipo: 'aparece', x, z, jefe: !!T.jefe });
    if (T.jefe) {
      E.jefeMax += hp;
      E.eventos.push({ tipo: 'jefe', nombre: T.nombre, x, z });
      if (E.jefeMax === hp) { lanzarBanner('jefe', T.nombre, T.lema || ''); hablar('jefe-sala', 1); }
      E.sacudida = Math.max(E.sacudida, 0.6);
    }
  }

  function ofrecerCartas() {
    const cartas = repartirCartas(E.mejoras, B.cartas);
    if (!cartas.length) { abrirPuerta(); return; }
    E.cartas = cartas;
    E.estadoSala = 'eligiendo';
    fase = 'carta';
    alSoltar(null);
    sonido.evento({ tipo: 'regalo' });
    notificar();
  }

  function elegirCarta(i) {
    if (fase !== 'carta' || !E) return;
    const clave = E.cartas[i];
    if (!clave) return;
    E.mejoras[clave] = Math.min(CARTAS[clave].max, E.mejoras[clave] + 1);
    if (clave === 'croqueta') {
      for (const h of E.heroes) { h.vidaMax += 12; curar(h, 35); }
    }
    if (clave === 'bufanda') for (const h of E.heroes) h.escudo = E.mejoras.bufanda + B.escudoSala;
    E.cartas = [];
    fase = 'jugando';
    sonido.evento({ tipo: 'carta' });
    abrirPuerta();
    notificar();
  }

  function abrirPuerta() {
    E.estadoSala = 'puerta';
    fase = 'jugando';
    E.eventos.push({ tipo: 'puerta' });
    ensuciar();
  }

  /** Alguien cruzó la puerta: siguiente sala, o siguiente mundo. */
  function cruzarPuerta() {
    const M = MUNDOS[E.mundo];
    if (E.salaEnMundo > M.salas) {
      E.mundo++;
      E.salaEnMundo = 0;
      E.transicion = 1;
      prepararSala();
      sonido.musica(E.mundo);
      mostrarHistoria('intro');
      return;
    }
    E.transicion = 1;
    prepararSala();
    anunciarSala();
    E.eventos.push({ tipo: 'aviso', texto: E.esJefe ? '¡CUIDADO!' : `Sala ${E.salaEnMundo}` });
    notificar();
  }

  /** Cartel con el objetivo de la sala y la línea de quien la abre. */
  function anunciarSala() {
    if (E.esJefe) return;
    if (E.objetivo) lanzarBanner('objetivo', E.objetivo.titulo, E.objetivo.texto);
  }

  // ── Disparo ───────────────────────────────────────────────────────────────

  function cadencia(h) {
    return HEROES[h.clave].cadencia * Math.pow(0.84, E.mejoras.rafaga) * B.cadencia;
  }

  function cadaSuper() { return Math.max(2, SUPER_CADA - E.mejoras.estrella - B.superMenos); }

  function disparar(h) {
    const H = HEROES[h.clave];
    const m = E.mejoras;
    h.tiros++;
    romperRed(E, h);
    const esSuper = h.tiros % cadaSuper() === 0;
    h.superListo = (h.tiros + 1) % cadaSuper() === 0;
    const dano = H.dano * (1 + m.mordida * 0.22) * (esSuper ? 2.5 : 1) * B.dano;
    const n = 1 + m.multi;
    const angulos = [];
    for (let i = 0; i < n; i++) angulos.push(h.angulo + (i - (n - 1) / 2) * 0.16);
    if (m.lateral) angulos.push(h.angulo + Math.PI / 2, h.angulo - Math.PI / 2);
    if (m.trasero) angulos.push(h.angulo + Math.PI);
    for (const a of angulos) {
      E.disparos.push({
        id: nuevoId(), tipo: H.proyectil,
        x: h.x + Math.cos(a) * 0.55, z: h.z + Math.sin(a) * 0.55,
        vx: Math.cos(a) * H.velProyectil, vz: Math.sin(a) * H.velProyectil,
        dano, perfora: m.perfora + (esSuper ? 2 : 0), rebotes: m.rebote, tocados: [], vida: 2.2, giro: 0,
        super: esSuper, heroe: h.clave,
      });
    }
    const R = h.rig;
    h.retroceso = 1;
    h.ataque = 1;
    R.estira.vel += 16;
    R.agacho.vel -= 12;
    R.orejaI.vel += 7;
    R.orejaD.vel += 7;
    E.eventos.push({ tipo: 'disparo', heroe: h.clave, x: h.x, z: h.z, a: h.angulo, super: esSuper });
    if (esSuper) E.sacudida = Math.max(E.sacudida, 0.25);
  }

  // ── Colisiones de apoyo ───────────────────────────────────────────────────

  /** Empuja un círculo fuera de los obstáculos y lo deja dentro de la arena. */
  function despejar(o, r, puedeSalir = false, vuela = false) {
    if (!vuela) for (const ob of E.obstaculos) {
      const dx = o.x - ob.x, dz = o.z - ob.z;
      const d = Math.hypot(dx, dz);
      const min = r + ob.r;
      if (d < min && d > 0.0001) { o.x = ob.x + (dx / d) * min; o.z = ob.z + (dz / d) * min; }
    }
    o.x = clamp(o.x, -ARENA.x + r, ARENA.x - r);
    // La puerta abierta deja pasar por arriba, solo por el hueco.
    const porPuerta = puedeSalir && Math.abs(o.x) < PUERTA.ancho / 2 - r * 0.5;
    o.z = clamp(o.z, porPuerta ? -ARENA.z - 1.5 : E.tope + r, ARENA.z - r);
  }

  const chocaObstaculo = (x, z, r) => E.obstaculos.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r);

  const vivos = () => E.heroes.filter((h) => !h.caido);

  function heroeMasCercano(x, z) {
    let mejor = null, dm = Infinity;
    for (const h of E.heroes) {
      if (h.caido) continue;
      const d = Math.hypot(h.x - x, h.z - z);
      if (d < dm) { dm = d; mejor = h; }
    }
    return mejor;
  }

  /** Obstáculo que tapa la línea entre dos puntos, o null. */
  function tapadoPor(x0, z0, x1, z1) {
    const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1;
    for (const o of E.obstaculos) {
      const t = clamp(((o.x - x0) * dx + (o.z - z0) * dz) / l2, 0, 1);
      if (Math.hypot(x0 + dx * t - o.x, z0 + dz * t - o.z) < o.r + 0.2) return o;
    }
    return null;
  }

  /** El más cercano; quien está detrás de un obstáculo queda al final de la lista. */
  function enemigoMasCercano(x, z, excluir) {
    let mejor = null, dm = Infinity;
    for (const g of E.enemigos) {
      if (g.aparece > 0 || g.oculto || (excluir && excluir.includes(g))) continue;
      const lejos = Math.hypot(g.x - x, g.z - z);
      if (lejos > ALCANCE) continue;
      const d = lejos + (g.refleja ? 30 : 0) + (tapadoPor(x, z, g.x, g.z) ? 20 : 0);
      if (d < dm) { dm = d; mejor = g; }
    }
    return mejor;
  }

  // ── IA de Gio cuando se juega solo ────────────────────────────────────────

  function direccionIA(h) {
    const otro = E.heroes.find((o) => o !== h);
    let tx = h.x, tz = h.z;

    if (E.estadoSala === 'puerta') {
      tx = 0; tz = -ARENA.z - 1;
    } else if (E.runa.liberados >= runaMeta() && E.enemigos.length) {
      tx = otro.x + 0.9; tz = otro.z + 0.2;         // ir a juntar patas
    } else {
      // Acompaña a Matías por un costado. Cuando su hilo está listo y hay varios
      // gatos, cruza al otro lado: al frenar los junta.
      if (h.lado === undefined) h.lado = otro.x > 0 ? -1 : 1;
      if (h.jalon <= 0 && E.enemigos.length > 2 && !h.moviendo && h.desde < 0.2) h.lado *= -1;
      const ancho = E.enemigos.length > 2 ? 2.5 : 1.7;
      if (Math.abs(otro.x + h.lado * ancho) > ARENA.x - 0.6) h.lado *= -1;
      tx = otro.x + h.lado * ancho;
      // Al cruzar pasa por delante de Matías, nunca encima.
      tz = Math.abs(h.x - tx) > 1 ? Math.max(otro.z - 1.7, E.tope + 1) : otro.z + 0.5;
    }

    // Esquiva: si un gato o una bola se le echa encima, se aparta.
    let ex = 0, ez = 0;
    for (const g of E.enemigos) {
      const d = Math.hypot(g.x - h.x, g.z - h.z);
      if (d < 1.6 + g.r) { ex += (h.x - g.x) / (d || 1); ez += (h.z - g.z) / (d || 1); }
    }
    for (const b of E.balas) {
      const d = Math.hypot(b.x - h.x, b.z - h.z);
      if (d < 1.4) { ex += (h.x - b.x) / (d || 1) * 1.4; ez += (h.z - b.z) / (d || 1) * 1.4; }
    }
    for (const p of E.peligros) {
      if (!dentroDePeligro(p, h.x, h.z, 0.7)) continue;
      const nx = p.forma === 'linea' ? -p.dz * Math.sign((h.x - p.x) * -p.dz + (h.z - p.z) * p.dx || 1) : (h.x - p.x) / (Math.hypot(h.x - p.x, h.z - p.z) || 1);
      const nz = p.forma === 'linea' ? p.dx * Math.sign((h.x - p.x) * -p.dz + (h.z - p.z) * p.dx || 1) : (h.z - p.z) / (Math.hypot(h.x - p.x, h.z - p.z) || 1);
      ex += nx * 1.6; ez += nz * 1.6;
    }
    let dx = tx - h.x + ex * 2.2, dz = tz - h.z + ez * 2.2;
    const d = Math.hypot(dx, dz);
    // Margen amplio para que se quede quieta y dispare.
    if (d < 0.45 && !ex && !ez) return { x: 0, z: 0, mag: 0 };
    return { x: dx / d, z: dz / d, mag: clamp(d / 1.2, 0.35, 1) };
  }

  // ── Héroes ────────────────────────────────────────────────────────────────

  function avanzarHeroe(h, i, dt, t) {
    const H = HEROES[h.clave];
    const m = E.mejoras;
    const R = h.rig;
    h.retroceso = Math.max(0, h.retroceso - dt * 7);
    h.ataque = Math.max(0, h.ataque - dt * 3.6);
    h.invul = Math.max(0, h.invul - dt);
    h.relevo = Math.max(0, (h.relevo || 0) - dt);
    h.golpe = Math.max(0, h.golpe - dt * 4);

    if (h.caido) {
      // Un compañero cerca lo levanta poco a poco.
      const ayuda = E.heroes.find((o) => o !== h && !o.caido && Math.hypot(o.x - h.x, o.z - h.z) < 1.6);
      if (ayuda) {
        h.revivir += dt;
        if (h.revivir >= REVIVIR / B.revivir) {
          h.caido = false; h.revivir = 0; h.vida = h.vidaMax * 0.45; h.invul = 1.5;
          E.eventos.push({ tipo: 'revive', x: h.x, z: h.z, heroe: h.clave });
          ensuciar();
        }
      } else {
        h.revivir = Math.max(0, h.revivir - dt * 0.5);
      }
      R.estira.obj = -0.3;
      resolverMuelle(R.estira, dt, 120, 12);
      return;
    }

    const dir = h.ia ? direccionIA(h) : mando(i);
    h.moviendo = dir.mag > ZONA_MUERTA;
    if (h.moviendo) {
      const vel = H.vel * (1 + m.patas * 0.11) * B.vel * Math.min(1, dir.mag / 0.9) * (h.pegado ? 0.5 : 1);
      h.x += dir.x * vel * dt;
      h.z += dir.z * vel * dt;
      h.andar += dt * (h.clave === 'gio' ? 13 : 11);
    }
    despejar(h, H.radio, E.estadoSala === 'puerta');
    if (modo === 2) {
      // La correa: nadie deja a su compañero fuera de la pantalla.
      const o = E.heroes[1 - i];
      if (o && !o.caido) { h.x = clamp(h.x, o.x - CORREA.x, o.x + CORREA.x); h.z = clamp(h.z, o.z - CORREA.z, o.z + CORREA.z); }
    }

    // Puntería: quieto apunta al gato más cercano; corriendo mira a donde va.
    const objetivo = enemigoMasCercano(h.x, h.z);
    let deseado = h.angulo;
    if (h.moviendo) deseado = Math.atan2(dir.z, dir.x);
    else if (objetivo) deseado = Math.atan2(objetivo.z - h.z, objetivo.x - h.x);
    const giro = corto(deseado - h.angulo) * Math.min(1, dt * 15);
    h.angulo += giro;
    h.velAngulo += ((dt > 0 ? giro / dt : 0) - h.velAngulo) * Math.min(1, dt * 12);

    // Disparo: SOLO quieto. Es la regla que define el juego.
    h.desde += dt;
    const c = cadencia(h);
    const puede = !h.moviendo && objetivo && E.estadoSala === 'luchando';
    h.carga = puede ? clamp((h.desde - (c - ANTICIPO)) / ANTICIPO, 0, 1) : 0;
    if (puede && h.desde >= c) { h.desde = 0; disparar(h); }

    // Rig.
    R.cuerpo.v = h.angulo - corto(h.angulo - R.cuerpo.v);
    R.cuerpo.obj = h.angulo;
    resolverMuelle(R.cuerpo, dt, 90, 14);
    const inercia = clamp(-h.velAngulo * 0.05, -1, 1);
    R.orejaI.obj = inercia + (h.moviendo ? Math.sin(h.andar) * 0.25 : 0);
    R.orejaD.obj = -inercia - (h.moviendo ? Math.sin(h.andar) * 0.25 : 0);
    resolverMuelle(R.orejaI, dt, 150, 7.5);
    resolverMuelle(R.orejaD, dt, 150, 7.5);
    R.agacho.obj = h.carga * 0.9;
    resolverMuelle(R.agacho, dt, 420, 24);
    R.estira.obj = 0;
    resolverMuelle(R.estira, dt, 260, 16);
    R.cola.obj = Math.sin(t * (h.moviendo ? 12 : 5)) * (h.moviendo ? 1 : 0.5);
    resolverMuelle(R.cola, dt, 300, 12);
    R.salto.obj = 0;
    resolverMuelle(R.salto, dt, 160, 10);

    // Cruzar la puerta.
    if (E.estadoSala === 'puerta' && h.z < -ARENA.z - 0.6) cruzarPuerta();
  }

  // ── Ayudantes (Mona y Maya) ───────────────────────────────────────────────

  function avanzarAyudantes(dt, t) {
    const lider = vivos()[0];
    E.ayudantes.forEach((a, i) => {
      const A = AYUDANTES[a.clave];
      if (lider) {
        // Siguen al grupo a una distancia corta, cada una a un lado.
        const tx = lider.x + (i ? 1.3 : -1.3);
        const tz = lider.z + 1.1;
        const dx = tx - a.x, dz = tz - a.z;
        const d = Math.hypot(dx, dz);
        a.moviendo = d > 0.35;
        if (a.moviendo) {
          const v = Math.min(5.2, d * 3);
          a.x += (dx / d) * v * dt; a.z += (dz / d) * v * dt;
          a.andar += dt * 14;
          a.angulo += corto(Math.atan2(dz, dx) - a.angulo) * Math.min(1, dt * 10);
        }
      }
      despejar(a, 0.3, E.estadoSala === 'puerta');
      a.desde += dt;
      const obj = enemigoMasCercano(a.x, a.z);
      if (!a.moviendo && obj) {
        a.angulo += corto(Math.atan2(obj.z - a.z, obj.x - a.x) - a.angulo) * Math.min(1, dt * 12);
        if (a.desde >= A.cadencia && E.estadoSala === 'luchando') {
          a.desde = 0;
          const ang = Math.atan2(obj.z - a.z, obj.x - a.x);
          E.disparos.push({
            id: nuevoId(), tipo: 'corazon', x: a.x, z: a.z,
            vx: Math.cos(ang) * 9, vz: Math.sin(ang) * 9,
            dano: A.dano * (1 + E.mejoras.mordida * 0.22) * B.amigos, perfora: 0, rebotes: 0, tocados: [], vida: 1.8, giro: 0,
          });
          a.salto.vel += 6;
        }
      }
      a.salto.obj = 0;
      resolverMuelle(a.salto, dt, 180, 10);
    });
  }

  // ── Runa de las Patas ─────────────────────────────────────────────────────

  function avanzarRuna(dt) {
    const R = E.runa;
    R.onda = Math.max(0, R.onda - dt);
    const lista = R.liberados >= runaMeta();
    const [a, b] = E.heroes;
    const juntos =
      lista && !a.caido && !b.caido && !a.moviendo && !b.moviendo &&
      Math.hypot(a.x - b.x, a.z - b.z) < RUNA_DISTANCIA && E.enemigos.length > 0;
    const antes = R.carga;
    R.carga = juntos ? R.carga + dt : Math.max(0, R.carga - dt * 2);
    if (Math.floor(antes * 5) !== Math.floor(R.carga * 5)) ensuciar();
    if (R.carga >= RUNA_CARGA) {
      R.carga = 0;
      R.liberados = 0;
      R.onda = 1.2;
      const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2;
      E.eventos.push({ tipo: 'runa', x: cx, z: cz });
      E.sacudida = 1;
      congelar(0.25);
      for (let j = E.enemigos.length - 1; j >= 0; j--) {
        const g = E.enemigos[j];
        const T = TIPOS[g.tipo];
        if (T.jefe || T.cosa || g.campeon) {
          g.hp -= g.hpMax * (T.jefe ? 0.16 : 0.6);
          g.golpe = 1;
          if (g.hp <= 0) { E.enemigos.splice(j, 1); liberar(g, 0); }
        } else {
          E.enemigos.splice(j, 1);
          liberar(g, Math.atan2(g.z - cz, g.x - cx), true);
        }
      }
      E.balas.length = 0;
      if (B.runaCura) for (const h of E.heroes) curar(h, h.vidaMax * B.runaCura);
      ensuciar();
    }
  }

  // ── Simulación ────────────────────────────────────────────────────────────

  function congelar(s) { E.congelado = Math.max(E.congelado, s); }
  function curar(h, n) {
    if (h.caido) return;
    const antes = h.vida;
    h.vida = Math.min(h.vidaMax, h.vida + n);
    const sano = Math.round(h.vida - antes);
    if (sano >= 5) E.eventos.push({ tipo: 'cura', x: h.x, z: h.z, cura: sano });
  }

  /** @returns {boolean} si el golpe llegó a contar. */
  function herir(h, dano) {
    if (h.caido || h.invul > 0) return false;
    if (B.esquiva && Math.random() < B.esquiva) {
      h.invul = INVUL * 0.5;
      E.eventos.push({ tipo: 'esquiva', x: h.x, z: h.z });
      return false;
    }
    dano *= 1 - (h.animo || 0);
    h.invul = INVUL;
    if (h.escudo > 0) {
      h.escudo--;
      curar(h, B.remiendo);
      E.eventos.push({ tipo: 'escudo', x: h.x, z: h.z });
      congelar(0.06);
      ensuciar();
      return true;
    }
    h.vida -= dano;
    h.golpe = 1;
    E.stats.golpes++;
    E.sacudida = Math.max(E.sacudida, 0.7);
    h.rig.estira.vel -= 22;
    h.rig.orejaI.vel -= 12;
    h.rig.orejaD.vel += 12;
    congelar(0.09);
    E.eventos.push({ tipo: 'herido', x: h.x, z: h.z, heroe: h.clave });
    if (h.vida <= 0 && B.vidas && !h.salvada) {
      h.salvada = true;
      h.vida = 1;
      h.invul = INVUL * 2;
      E.eventos.push({ tipo: 'revive', x: h.x, z: h.z, heroe: h.clave, texto: '¡Siete vidas!' });
    }
    if (B.cuna && !E.arrullo && h.vida > 0 && h.vida < h.vidaMax * 0.3) {
      E.arrullo = true;
      for (const g of E.enemigos) if (!TIPOS[g.tipo].jefe) g.enredado = Math.max(g.enredado || 0, 3);
      E.eventos.push({ tipo: 'cuna', x: h.x, z: h.z });
    }
    if (h.vida <= 0) {
      h.vida = 0;
      h.caido = true;
      h.revivir = 0;
      E.eventos.push({ tipo: 'caido', x: h.x, z: h.z, heroe: h.clave });
      hablar('caido');
    }
    ensuciar();
    return true;
  }

  /** El gato queda libre: suelta el estambre, recupera su color y se va. */
  function liberar(g, dir, porRuna = false) {
    const T = TIPOS[g.tipo];
    const puntos = T.puntos * (g.elite ? ELITE.puntos : 1);
    if (T.cosa) {
      E.puntos += puntos;
      ganarExperiencia(puntos);
      congelar(0.08);
      E.sacudida = Math.max(E.sacudida, 0.4);
      E.eventos.push({ tipo: 'corte', x: g.x, z: g.z });
      if (dif.pollo > 0 && Math.random() < dif.pollo * 4) soltarPollo(g.x, g.z);
      ensuciar();
      return;
    }
    E.puntos += Math.round(puntos * B.fortuna);
    ganarExperiencia(Math.round(puntos * B.fortuna));
    E.liberadosTotal++;
    E.liberadosSala++;
    E.stats.liberados++;
    // A veces cae un pollito; los campeones y los jefes sueltan más.
    if (T.jefe) { soltarPollo(g.x - 1, g.z); soltarPollo(g.x + 1, g.z); }
    else if (Math.random() < (g.elite ? ELITE.pollo : dif.pollo + B.probPollo)) soltarPollo(g.x, g.z);
    if (!porRuna) E.runa.liberados++;
    if (E.mejoras.abrazo) for (const h of E.heroes) curar(h, 3 * E.mejoras.abrazo);
    congelar(T.jefe ? 0.3 : 0.05);
    if (T.jefe) E.sacudida = 1;
    if (g.tipo === 'ladron') ladronLibre(E, g, prestado);

    if (T.jefe && !E.enemigos.some((o) => o !== g && TIPOS[o.tipo].jefe)) {
      // Sin jefe se deshace el hechizo de toda la sala.
      E.cola.length = 0; E.balas.length = 0; E.peligros.length = 0; E.luces = [];
      const resto = E.enemigos.filter((o) => o !== g);
      E.enemigos.length = 0;
      for (const o of resto) liberar(o, Math.atan2(o.z - g.z, o.x - g.x), true);
    } else if (T.jefe) E.liberadosDoble = true;
    if (!T.jefe || g.tipo === 'guardian') {
      // Huye hacia el borde más cercano dando saltitos de alegría.
      const huye = Math.abs(g.x) > Math.abs(g.z) * 0.6 ? { x: Math.sign(g.x || 1), z: 0 } : { x: 0, z: Math.sign(g.z || 1) };
      E.libres.push({
        id: nuevoId(), tipo: g.tipo, x: g.x, z: g.z, r: g.r, pelaje: g.pelaje, elite: g.elite,
        vx: huye.x * 3.2 + Math.cos(dir) * 1.5, vz: huye.z * 3.2 + Math.sin(dir) * 1.5,
        vida: 3.8, salto: 0, angulo: Math.atan2(huye.z, huye.x), paso: g.paso,
      });
    }
    E.eventos.push({ tipo: 'liberado', x: g.x, z: g.z, jefe: !!T.jefe, gatoTipo: g.tipo, puntos, elite: !!g.elite });
    ensuciar();
  }

  // ── Pollitos que curan ────────────────────────────────────────────────────

  function soltarPollo(x, z, salvacion = false) {
    x = clamp(x, -ARENA.x + 0.8, ARENA.x - 0.8);
    z = clamp(z, E.tope + 1.2, ARENA.z - 0.8);
    for (let k = 0; k < 8 && chocaObstaculo(x, z, 0.5); k++) { x += rnd(-1, 1); z += rnd(-1, 1); }
    E.premios.push({ id: nuevoId(), x, z, alto: POLLO.altura, cae: 0, vida: POLLO.dura, salvacion, giro: Math.random() * TAU });
    E.eventos.push({ tipo: 'pollocae', x, z, salvacion });
    if (salvacion) E.eventos.push({ tipo: 'aviso', texto: '¡La Abuelita lanza un pollito!' });
  }

  function avanzarPremios(dt) {
    // Última salvación: si alguien está a punto de caer, la Abuelita lanza uno cerca.
    if (E.salvaciones > 0 && E.estadoSala === 'luchando') {
      for (const h of E.heroes) {
        if (h.caido || h.vida > h.vidaMax * 0.25) continue;
        if (E.premios.some((p) => Math.hypot(p.x - h.x, p.z - h.z) < 4)) continue;
        E.salvaciones--;
        const a = Math.random() * TAU;
        soltarPollo(h.x + Math.cos(a) * 1.6, h.z + Math.sin(a) * 1.6, true);
        break;
      }
    }
    for (let i = E.premios.length - 1; i >= 0; i--) {
      const p = E.premios[i];
      p.giro += dt * 2;
      if (p.alto > 0) {
        p.cae += dt;
        const k = Math.min(1, p.cae / POLLO.caida);
        p.alto = POLLO.altura * (1 - k) * (1 - k);
        if (k >= 1) { p.alto = 0; E.eventos.push({ tipo: 'pollosuelo', x: p.x, z: p.z }); }
        continue;
      }
      p.vida -= dt;
      if (p.vida <= 0) { E.premios.splice(i, 1); continue; }
      const h = E.heroes.find((o) => !o.caido && Math.hypot(o.x - p.x, o.z - p.z) < POLLO.radio + HEROES[o.clave].radio);
      if (!h) continue;
      const antes = h.vida;
      curar(h, h.vidaMax * (POLLO.cura + B.curaPollo));
      for (const o of E.heroes) if (o !== h) curar(o, o.vidaMax * POLLO.curaCompanero);
      h.rig.salto.vel += 8;
      E.stats.pollos++;
      E.premios.splice(i, 1);
      E.eventos.push({ tipo: 'pollo', x: p.x, z: p.z, heroe: h.clave, cura: Math.round(h.vida - antes) });
      ensuciar();
    }
  }

  // ── Experiencia (RPG) ──────────────────────────────────────────────────────

  function ganarExperiencia(n) {
    E.xpPartida += n;
    const subio = ganarXp(arbol, n);
    if (subio) {
      E.eventos.push({ tipo: 'nivel', nivel: arbol.nivel, x: E.heroes[0].x, z: E.heroes[0].z });
      lanzarBanner('nivel', `¡Nivel ${arbol.nivel}!`, `+${subio} punto${subio > 1 ? 's' : ''} de habilidad para el árbol`);
      for (const h of E.heroes) curar(h, h.vidaMax * 0.25);
      guardarArbol(arbol);
    }
  }

  /** Aprende o sube una habilidad del árbol (fuera de la partida). */
  function aprender(clave) {
    arbol = leerArbol();
    if (!HABILIDADES[clave] || !puedeAprender(arbol, clave)) return false;
    arbol.puntos -= HABILIDADES[clave].costo;
    arbol.aprendidas[clave] = (arbol.aprendidas[clave] || 0) + 1;
    guardarArbol(arbol);
    B = bonosArbol(arbol);
    sonido.despertar();
    sonido.evento({ tipo: 'aprende' });
    notificar();
    return true;
  }

  /** Devuelve todos los puntos gastados para repartirlos otra vez. */
  function reiniciarArbol() {
    arbol = leerArbol();
    for (const [k, n] of Object.entries(arbol.aprendidas)) arbol.puntos += (HABILIDADES[k]?.costo || 0) * n;
    arbol.aprendidas = {};
    guardarArbol(arbol);
    B = bonosArbol(arbol);
    notificar();
  }

  function rafaga(g, T, n) {
    const base = Math.random() * TAU;
    for (let i = 0; i < n; i++) escupir(g, T, base + (i / n) * TAU);
    E.sacudida = Math.max(E.sacudida, 0.35);
  }

  function escupir(g, T, a) {
    E.balas.push({
      id: nuevoId(),
      x: g.x + Math.cos(a) * g.r, z: g.z + Math.sin(a) * g.r,
      vx: Math.cos(a) * T.velBala, vz: Math.sin(a) * T.velBala,
      r: 0.2, dano: T.danoBala * escalaSala(E.fuerza).dano * dif.dano, vida: 4.5,
    });
  }

  function avanzarEnemigo(g, dt) {
    const T = TIPOS[g.tipo];
    g.golpe = Math.max(0, g.golpe - dt * 5);
    g.aplaste.obj = 0;
    resolverMuelle(g.aplaste, dt, 240, 12);
    if (g.aparece > 0) { g.aparece = Math.max(0, g.aparece - dt); return; }

    const h = heroeMasCercano(g.x, g.z);
    if (!h) return;
    const dx = h.x - g.x, dz = h.z - g.z;
    const dist = Math.hypot(dx, dz) || 1;
    const hacia = Math.atan2(dz, dx);

    let avance = g.enredado > 0 ? HILO.lento : 1;
    if (T.rango) {
      // Los tejedores guardan distancia y lanzan ovillos.
      if (dist > T.rango * 0.9) avance = 1;
      else if (dist < T.rango * 0.5) avance = -1;
      else avance = 0;
    }

    let vx = 0, vz = 0;
    const lento = g.enredado > 0 ? HILO.lento : 1;
    const propia = manias(E, g, dt, h, dist, prestado);
    if (propia) {
      vx = propia.vx * lento; vz = propia.vz * lento;
    } else if (g.embiste) {
      const B = g.embiste, P = T.embiste;
      B.reloj -= dt;
      if (B.fase === 'anda') {
        vx = (dx / dist) * g.vel; vz = (dz / dist) * g.vel;
        if (B.reloj <= 0) { B.fase = 'carga'; B.t = 0.55; g.cargando = 1; }
      } else if (B.fase === 'carga') {
        B.t -= dt;
        g.cargando = 1;
        B.dx = dx / dist; B.dz = dz / dist;
        if (B.t <= 0) { B.fase = 'embiste'; B.t = P.dura; E.eventos.push({ tipo: 'embiste', x: g.x, z: g.z }); }
      } else {
        B.t -= dt;
        g.cargando = 0;
        vx = B.dx * P.vel; vz = B.dz * P.vel;
        if (B.t <= 0) { B.fase = 'anda'; B.reloj = P.cada * rnd(0.8, 1.2); }
      }
    } else if (avance) {
      vx = (dx / dist) * g.vel * avance;
      vz = (dz / dist) * g.vel * avance;
    } else if (T.rango) {
      // Con algo enfrente ni él ni los héroes atinan: rodea por el lado más corto.
      const o = tapadoPor(g.x, g.z, h.x, h.z);
      if (o) {
        const lado = dx * (o.z - g.z) - dz * (o.x - g.x) > 0 ? 1 : -1;
        vx = (dz / dist) * g.vel * lado;
        vz = (-dx / dist) * g.vel * lado;
      }
    }

    if (g.tipo === 'ladron') {
      const v = avanzarLadron(E, g, dt, h, prestado);
      if (!v) return;
      vx = v.vx * (g.enredado > 0 ? HILO.lento : 1); vz = v.vz * (g.enredado > 0 ? HILO.lento : 1);
    } else if (JEFES[g.tipo]) {
      ({ vx, vz } = JEFES[g.tipo](E, g, dt, h, prestado));
    }

    g.x += vx * dt; g.z += vz * dt;
    if (vx || vz) g.paso += dt * clamp((TAU * Math.hypot(vx, vz)) / (g.r * 4.2), 3, 16);
    const mira = g.oculto ? g.angulo : T.fijo || (g.tipo === 'bruja' && !g.rayo) ? Math.PI / 2 : g.vuelo?.fase === 'picada' ? Math.atan2(vz, vx) : T.huye && (vx || vz) ? Math.atan2(vz, vx) : hacia;
    if (g.jefe?.fase !== 'mareado') g.angulo += corto(mira - g.angulo) * Math.min(1, dt * (T.huye ? 12 : 6));
    const tasa = dt > 0 ? corto(hacia - g.angulo) / dt : 0;
    g.giro.obj = clamp(tasa * 0.08, -0.4, 0.4);
    resolverMuelle(g.giro, dt, 120, 11);

    // Separación: si no, se apilan en una sola bola encima del héroe.
    for (const o of E.enemigos) {
      if (o === g || o.aparece > 0) continue;
      const sx = g.x - o.x, sz = g.z - o.z;
      const sd = Math.hypot(sx, sz);
      const min = (g.r + o.r) * 0.9;
      if (sd < min && sd > 0.001 && !T.fijo && !T.vuela) {
        const e = ((min - sd) / min) * 3 * dt;
        g.x += (sx / sd) * e; g.z += (sz / sd) * e;
      }
    }
    if (!T.fijo) despejar(g, g.r, false, T.vuela);

    if (T.recarga) {
      g.recarga -= dt;
      g.cargando = clamp(1 - g.recarga / 0.45, 0, 1);
      if (g.recarga <= 0) {
        g.recarga = T.recarga * dif.recarga;
        g.cargando = 0;
        if (T.red) tenderRed(E, prestado, h.x + (h.moviendo ? Math.cos(h.angulo) * 1.3 : 0), h.z + (h.moviendo ? Math.sin(h.angulo) * 1.3 : 0));
        else if (dist < T.rango * 1.2) {
          escupir(g, T, hacia);
        }
        E.eventos.push({ tipo: 'escupe', x: g.x, z: g.z });
      }
    }
  }

  function avanzar(dtReal) {
    let dt = dtReal;
    if (E.congelado > 0) { E.congelado = Math.max(0, E.congelado - dtReal); dt = dtReal * 0.15; }
    E.reloj += dt;
    const t = E.reloj;
    E.sacudida = Math.max(0, E.sacudida - dt * 2.6);
    E.transicion = Math.max(0, E.transicion - dtReal * 1.6);

    repartirMandos();
    E.heroes.forEach((h, i) => avanzarHeroe(h, i, dt, t));
    if (fase !== 'jugando') return; // cruzar la puerta puede abrir la historia
    avanzarAyudantes(dt, t);
    avanzarRuna(dt);
    avanzarPremios(dt);
    avanzarGlobos(dtReal);
    E.stats.tiempo += dt;

    // ── Disparos de los héroes ──
    const m = E.mejoras;
    for (let i = E.disparos.length - 1; i >= 0; i--) {
      const d = E.disparos[i];
      d.vida -= dt;
      if (m.olfato > 0) {
        const c = enemigoMasCercano(d.x, d.z, d.tocados);
        if (c) {
          const act = Math.atan2(d.vz, d.vx);
          const nuevo = act + corto(Math.atan2(c.z - d.z, c.x - d.x) - act) * Math.min(1, dt * m.olfato * 2.8);
          const v = Math.hypot(d.vx, d.vz);
          d.vx = Math.cos(nuevo) * v; d.vz = Math.sin(nuevo) * v;
        }
      }
      d.x += d.vx * dt; d.z += d.vz * dt; d.giro += dt * 14;
      let fuera = false;
      if (Math.abs(d.x) > ARENA.x - 0.1) {
        if (d.rebotes > 0) { d.rebotes--; d.vx *= -1; d.tocados.length = 0; d.x = clamp(d.x, -ARENA.x + 0.1, ARENA.x - 0.1); }
        else fuera = true;
      }
      const topeZ = E.tope + 0.1;
      if (d.z < topeZ || d.z > ARENA.z - 0.1) {
        if (d.rebotes > 0) { d.rebotes--; d.vz *= -1; d.tocados.length = 0; d.z = clamp(d.z, topeZ, ARENA.z - 0.1); }
        else fuera = true;
      }
      if (fuera || d.vida <= 0 || chocaObstaculo(d.x, d.z, 0.12)) {
        E.eventos.push({ tipo: 'choque', x: d.x, z: d.z, proyectil: d.tipo });
        E.disparos.splice(i, 1);
        continue;
      }
      for (let j = E.enemigos.length - 1; j >= 0; j--) {
        const g = E.enemigos[j];
        if (g.aparece > 0 || d.tocados.includes(g)) continue;
        if (Math.hypot(d.x - g.x, d.z - g.z) > g.r + 0.15) continue;
        if (g.refleja) {
          // El espejo devuelve el tiro hacia quien lo lanzó.
          const o = E.heroes.find((k) => k.clave === d.heroe && !k.caido) || heroeMasCercano(d.x, d.z);
          if (o) {
            const a = Math.atan2(o.z - g.z, o.x - g.x) + rnd(-0.12, 0.12);
            if (E.balas.length < 40) escupir(g, TIPOS[g.tipo], a);
          }
          E.eventos.push({ tipo: 'refleja', x: d.x, z: d.z });
          E.disparos.splice(i, 1);
          break;
        }
        d.tocados.push(g);
        const critico = !d.super && Math.random() < CRITICO.prob + B.critico;
        const golpeDano = d.dano * (critico ? (B.critDano || CRITICO.dano) : 1) * bonoDano(E, d.heroe, g) * (1 + ANIMO.dano * animo);
        g.hp -= golpeDano;
        if (B.caso && g.hp > 0 && g.hp < g.hpMax * B.caso && !TIPOS[g.tipo].jefe && !g.campeon) g.hp = 0;
        g.golpe = 1;
        if (g.tipo === 'ladron') ladronTocado(E, g);
        g.aplaste.vel -= critico || d.super ? 20 : 12;
        // Empujón hacia atrás (los jefes casi no se mueven).
        const vd = Math.hypot(d.vx, d.vz) || 1;
        const emp = TIPOS[g.tipo].fijo ? 0 : TIPOS[g.tipo].jefe ? 0.02 : (d.super ? 0.35 : critico ? 0.25 : 0.12) / (g.elite ? 1.6 : 1);
        g.x = clamp(g.x + (d.vx / vd) * emp, -ARENA.x + g.r, ARENA.x - g.r);
        g.z = clamp(g.z + (d.vz / vd) * emp, E.tope + g.r, ARENA.z - g.r);
        if (critico) { E.stats.criticos++; congelar(0.035); }
        if (d.super) congelar(0.03);
        E.eventos.push({ tipo: 'impacto', x: d.x, z: d.z, proyectil: d.tipo, dano: Math.round(golpeDano), critico, super: !!d.super, a: Math.atan2(d.vz, d.vx), duro: (g.debil || 1) < 1 });
        if (g.hp <= 0) {
          E.enemigos.splice(j, 1);
          liberar(g, Math.atan2(d.vz, d.vx));
        } else {
          congelar(0.018);
          if (TIPOS[g.tipo].jefe) ensuciar();
        }
        if (d.perfora > 0) d.perfora--;
        else { E.disparos.splice(i, 1); break; }
      }
    }

    // ── Gatos ──
    for (const g of [...E.enemigos]) avanzarEnemigo(g, dt);
    avanzarHabilidades(E, dt, prestado);
    avanzarMundo(E, dt, prestado);
    avanzarPeligros(E, dt, prestado);
    avanzarTrampas(E, dt);
    avanzarActo(E, dt, prestado);

    // ── Ovillos púrpura de los tejedores ──
    for (let i = E.balas.length - 1; i >= 0; i--) {
      const b = E.balas[i];
      b.x += b.vx * dt; b.z += b.vz * dt; b.vida -= dt;
      const fuera = Math.abs(b.x) > ARENA.x || b.z > ARENA.z || b.z < E.tope;
      if (b.vida <= 0 || fuera || chocaObstaculo(b.x, b.z, b.r)) {
        E.eventos.push({ tipo: 'choque', x: b.x, z: b.z, proyectil: 'estambre' });
        E.balas.splice(i, 1);
        continue;
      }
      for (const h of E.heroes) {
        if (h.caido) continue;
        if (Math.hypot(b.x - h.x, b.z - h.z) < b.r + HEROES[h.clave].radio) {
          E.balas.splice(i, 1);
          herir(h, b.dano);
          break;
        }
      }
    }

    // ── Contacto gato-héroe ──
    for (const g of E.enemigos) {
      if (g.aparece > 0 || TIPOS[g.tipo].rango || TIPOS[g.tipo].huye || TIPOS[g.tipo].cosa || g.oculto || g.aturdida > 0 || ['mareado', 'mareada'].includes(g.jefe?.fase) || (g.vuelo && g.vuelo.fase !== 'picada')) continue;
      for (const h of E.heroes) {
        if (h.caido) continue;
        if (Math.hypot(g.x - h.x, g.z - h.z) < g.r + HEROES[h.clave].radio) herir(h, g.dano);
      }
    }

    // ── Gatos liberados que se van ──
    for (let i = E.libres.length - 1; i >= 0; i--) {
      const l = E.libres[i];
      l.vida -= dt;
      l.salto += dt;
      // Primero se desenreda en su lugar; luego se va dando saltitos.
      if (l.salto > DURA_DESENREDO) { l.x += l.vx * dt; l.z += l.vz * dt; l.paso += dt * 16; }
      if (l.vida <= 0) E.libres.splice(i, 1);
    }

    // ── Cautiva del jefe ──
    if (E.cautiva && !E.cautiva.libre && E.esJefe && E.estadoSala === 'luchando') {
      E.cautiva.salto += dt;
    }

    if (E.heroes.every((h) => h.caido)) { terminar(); return; }

    // ── Aparición escalonada y fin de sala ──
    if (E.cola.length > 0) {
      E.desdeSpawn += dt;
      const max = dif.simultaneos + (E.esJefe ? 1 : 0);
      const son = E.enemigos.reduce((n, g) => n + (TIPOS[g.tipo].cosa ? 0 : 1), 0);
      if (E.desdeSpawn >= (E.cola[0].tipo === 'nudo' ? 0.12 : dif.ritmo) && (son < max || E.cola[0].tipo === 'nudo')) {
        E.desdeSpawn = 0;
        soltarGato(E.cola.shift());
        ensuciar();
      }
    } else if (E.enemigos.length === 0 && E.estadoSala === 'luchando' && (!E.actos || E.salaLista)) {
      E.estadoSala = 'despejada';
      E.relojSala = 0;
      E.eventos.push({ tipo: 'despejada' });
      if (B.te) for (const h of E.heroes) curar(h, h.vidaMax * B.te);
      if (E.esJefe) lanzarBanner('jefe-vencido', '¡Jefe liberado!', MUNDOS[E.mundo].cautiva ? '¡Rescataron a alguien!' : 'El estambre se deshace');
      else lanzarBanner('sala', '¡Sala liberada!', `${E.liberadosSala} gatos libres · sala ${E.salaEnMundo} de ${MUNDOS[E.mundo].salas}`);
      if (E.cautiva) {
        E.cautiva.libre = true;
        E.eventos.push({ tipo: 'rescate', clave: E.cautiva.clave, x: E.cautiva.x, z: E.cautiva.z });
      }
      ensuciar();
    }

    if (E.estadoSala === 'despejada') {
      E.relojSala += dt;
      if (E.relojSala >= PAUSA_SALA) {
        // La cautiva rescatada se une al grupo.
        if (E.cautiva && E.cautiva.libre && !E.ayudantes.some((a) => a.clave === E.cautiva.clave)) {
          unir(E.cautiva.clave, E.cautiva.x, E.cautiva.z);
          E.cautiva = null;
        }
        for (const h of E.heroes) {
          if (h.caido) { h.caido = false; h.vida = h.vidaMax * 0.35; h.revivir = 0; }
        }
        if (E.esJefe) mostrarHistoria('cierre');
        else ofrecerCartas();
        return;
      }
    }

    if (hudSucio) {
      relojHud += dtReal;
      if (relojHud > 0.08) notificar();
    }
  }

  // ── Bucle ─────────────────────────────────────────────────────────────────

  medir();
  notificar();

  // Lo que se oye de fondo según dónde anda el jugador: pasos, agua, pájaros
  // y qué tan tensa va la música.
  let relojFondo = 0;
  const zancada = {};
  function pasos(h, dt, suelo, largo) {
    if (!h || h.caido || !h.moviendo) { if (h) zancada[h.clave] = largo * 0.6; return; }
    zancada[h.clave] = (zancada[h.clave] || 0) + dt;
    if (zancada[h.clave] < largo) return;
    zancada[h.clave] = 0;
    sonido.evento({ tipo: 'paso', suelo, quien: h.clave });
  }
  /** Animales que se oyen al pasar cerca, y los comentarios de los héroes. */
  let relojVoces = 1.5, relojHeroes = 8;
  const VOZ_VECINO = { bruma: 'lobogrunido', roble: 'oso', vela: 'buho', izel: 'xolo', cempa: 'calaca', pelayo: 'pelicano', chopper: 'cachorro', topper: 'cachorro', darwin: 'darwin', maya: 'maya', abuelita: 'abuelita', chuy: 'chuy', jesus: 'nutria' };
  const VOZ_FAUNA = { cangrejito: 'cangrejo', conejo: null, mariposa: null };
  function voces(dt) {
    const h = aldea.A.heroe, A = aldea.A;
    relojVoces -= dt; relojHeroes -= dt;
    if (relojVoces <= 0) {
      const cerca = [];
      for (const [tipo, x, z] of FAUNA[aldea.mapa.clave] || []) { const cual = tipo in VOZ_FAUNA ? VOZ_FAUNA[tipo] : tipo; if (cual) cerca.push([cual, x, z]); }
      for (const v of Object.values(A.vecinos)) if (VOZ_VECINO[v.clave] && aldea.presente(v.clave)) cerca.push([VOZ_VECINO[v.clave], v.x, v.z]);
      for (const g of A.enemigos) cerca.push([{ lobo: 'lobogrunido', cangrejo: 'cangrejo', anima: 'calaca' }[g.clase] || 'gato', g.x, g.z]);
      const oidos = cerca.filter(([, x, z]) => Math.hypot(x - h.x, z - h.z) < 11);
      if (oidos.length) {
        const [cual, x, z] = oidos[Math.floor(Math.random() * oidos.length)], d = Math.hypot(x - h.x, z - h.z);
        sonido.evento({ tipo: 'animal', cual, vol: clamp(1.1 - d / 11, 0.08, 1) * 0.8, pan: clamp((x - h.x) / 9, -0.8, 0.8) });
      }
      relojVoces = 1.6 + Math.random() * 3.4;
    }
    if (relojHeroes <= 0) {
      relojHeroes = 11 + Math.random() * 16;
      const gato = Math.random() < 0.45, q = gato ? A.gio : h;
      sonido.evento({ tipo: 'animal', cual: gato ? 'gato' : 'pug', vol: 0.7, pan: 0 });
      A.eventos.push({ tipo: 'dice', x: q.x, z: q.z, texto: gato ? ['¡Miau!', 'Prrr…', '¿Miau?'][Math.floor(Math.random() * 3)] : ['¡Guau!', '¡Guau, guau!', '*snif snif*'][Math.floor(Math.random() * 3)] });
    }
  }
  const LAGUNA = DECOR_ALDEA.find((d) => d.tipo === 'laguna'), FUENTE = DECOR_ALDEA.find((d) => d.tipo === 'fuente');
  function ambientar(dt) {
    const afuera = enAldea();
    if (fase === 'aldea') {
      const piso = ['plaza', 'callejon', 'feria'].includes(aldea.A.zona.clave) ? 'piedra' : 'tierra';
      voces(dt);
      pasos(aldea.A.heroe, dt, piso, 0.24);
    } else if (fase === 'jugando' && E) {
      for (const h of E.heroes) if (!h.ia) pasos(h, dt, MUNDOS[E.mundo].clave === 'plaza' ? 'piedra' : 'tierra', 0.22);
    }
    // Los gestos de ocio también se oyen, más quedito mientras más lejos.
    const oyente = fase === 'aldea' ? aldea.A.heroe : fase === 'jugando' && E ? E.heroes[0] : null;
    for (const G of GESTOS_HECHOS) if (oyente) {
      const lejos = Math.hypot(G.x - oyente.x, G.z - oyente.z);
      if (lejos < 11) sonido.evento({ tipo: 'gesto', gesto: G.cual, especie: G.especie, cachorro: G.cachorro, vol: 0.75 * (1 - lejos / 11), pan: clamp((G.x - oyente.x) / 9, -0.8, 0.8) });
    }
    GESTOS_HECHOS.length = 0;
    relojFondo += dt;
    if (relojFondo < 0.15) return;
    relojFondo = 0;
    if (afuera && aldea.A.heroe && aldea !== pueblo) {
      const h = aldea.A.heroe, T = aldea.mapa, D = aldea.A.descosido;
      const rio = T.rio ? clamp(1 - (Math.abs(h.z - 5) - T.rio.ancho) / 9, 0, 1) : 0, mar = T.orilla ? clamp(1 - (h.z - T.orilla(h.x)) / 30, 0.12, 1) : 0;
      sonido.ambiente({ lugar: T.clave, agua: rio, mar, arboles: T.clave === 'hondo' ? 1 : 0.35, oscuro: T.clave === 'medianoche' ? 1 : 0, nieblina: T.clave === 'medianoche' ? 1 : 0 });
      const corre = fase === 'aldea' && !!D && ['corre', 've'].includes(D.estado);
      if (fase === 'aldea' || fase === 'charla') sonido.musica(corre ? 'persecucion' : T.clave);
      sonido.latido(fase === 'aldea' && D ? D.peligro || 0 : 0);
      sonido.tension(corre ? 1 : aldea.A.enemigos.some((g) => g.estado === 'persigue') ? 0.7 : 0);
    } else if (afuera && aldea.A.heroe) {
      const h = aldea.A.heroe, z = aldea.A.zona.clave;
      sonido.latido(0);
      const orilla = (d, r) => clamp(1 - (Math.hypot(d.x - h.x, d.z - h.z) - d.r) / r, 0, 1);
      sonido.ambiente({
        lugar: 'aldea',
        agua: Math.max(orilla(LAGUNA, 9), orilla(FUENTE, 6)),
        arboles: ['bosque', 'raices'].includes(z) ? 1 : 0.5,
        oscuro: ['guarida', 'raices'].includes(z) ? 1 : 0,
      });
      sonido.tension(aldea.A.enemigos.some((g) => g.estado === 'persigue') ? 0.7 : 0);
    } else if (E && !['inicio', 'fin', 'victoria'].includes(fase)) {
      sonido.ambiente({ agua: 0, arboles: ['bosque', 'cristal'].includes(MUNDOS[E.mundo].clave) ? 0.8 : 0.2, oscuro: 1 });
      sonido.tension(fase === 'jugando' && E.estadoSala === 'luchando' ? (E.esJefe ? 1 : 0.65) : 0);
    } else { sonido.ambiente(null); sonido.tension(0); }
  }

  let anterior = performance.now(), turnoPapel = 0;
  function cuadro(ahora) {
    if (!vivo) return;
    // Nunca hacia atrás: tras armar una tierra, el cuadro puede traer una hora anterior.
    const dt = clamp((ahora - anterior) / 1000, 0, 0.05);
    anterior = ahora;
    if (enAldea()) {
      if (fase === 'aldea') {
        aldea.avanzar(dt, [direccion(0), direccion(1)], modo === 2);
        if (aldea.A.charla) { idCharla++; fase = 'charla'; alSoltar(null); notificar(); }
      }
      for (const ev of aldea.A.eventos) sonido.evento(ev);
      ambientar(dt);
      // En la tienda y en la canasta el mundo descansa: así el teléfono no dibuja dos escenas.
      // Detrás del diario y del árbol basta con un cuadro de vez en cuando.
      const tapado = fase === 'diario' || fase === 'arbol';
      turnoPapel = tapado ? turnoPapel + 1 : 0;
      if (!['boutique', 'canasta', 'viaje'].includes(fase) && (!tapado || turnoPapel === 1 || turnoPapel % 40 === 0)) vistaAldea.pintar(dt, ahora / 1000, { sticks, modo, fase, radioStick });
      aldea.A.eventos.length = 0;
      relojHud += dt;
      if (relojHud > 0.1) notificar();
      rafId = requestAnimationFrame(cuadro);
      return;
    }
    if (fase === 'jugando' && E) avanzar(dt);
    if (E && E.eventos.length) {
      for (const ev of E.eventos) {
        sonido.evento(ev);
        if (ev.tipo === 'galleta') moverGalletas(2);
        else if (ev.tipo === 'despejada') moverGalletas(10);
      }
    }
    ambientar(dt);
    escena.pintar(E, dt, ahora / 1000, { sticks, modo, fase, radioStick });
    if (E) E.eventos.length = 0;
    rafId = requestAnimationFrame(cuadro);
  }
  rafId = requestAnimationFrame(cuadro);

  function destruir() {
    vivo = false;
    cancelAnimationFrame(rafId);
    observador.disconnect();
    lienzo.removeEventListener('pointerdown', alPulsar);
    lienzo.removeEventListener('pointermove', alMover);
    lienzo.removeEventListener('pointerup', alSoltar);
    lienzo.removeEventListener('pointercancel', alSoltar);
    lienzo.removeEventListener('pointerleave', alSoltar);
    lienzo.removeEventListener('touchmove', sinScroll);
    window.removeEventListener('keydown', alTecla);
    window.removeEventListener('keyup', alSoltarTecla);
    window.removeEventListener('blur', alPerderFoco);
    if (vistaAldea !== vistaPueblo) vistaAldea.destruir();
    vistaPueblo.destruir();
    escena.destruir();
    sonido.destruir();
  }

  return {
    empezar: (m, d, desde = 0) => { expedicion = null; ultimaExpedicion = null; empezar(m, d, desde); },
    jugadores: (n) => { modo = n === 2 ? 2 : 1; },
    continuar,
    explorar: () => explorar(),
    interactuar,
    /** Desde el mapa del diario: ir directo a un lugar ya visitado. */
    viajar: (clave) => { if (fase === 'diario' && aldea.viajar(clave)) { fase = 'aldea'; alSoltar(null); notificar(); } },
    /** Volver al pueblo tras perder una expedición. */
    volverAldea: () => { if (fase === 'fin' && ultimaExpedicion !== null) regresarAldea(false); },
    /** "Otra vez": repite la expedición si venía de una, si no, partida nueva. */
    otra: () => {
      if (fase === 'fin' && control && dif.control) { expedicion = ultimaExpedicion !== null ? { mundo: ultimaExpedicion } : null; volverAlControl(); return; }
      if (ultimaExpedicion !== null) iniciarExpedicion(ultimaExpedicion);
      else { expedicion = null; empezar(modo); }
    },
    /** Sale del pueblo a la pantalla de inicio. */
    salirAldea: () => { if (enAldea()) { aldea.guardar(); fase = 'inicio'; vistaAldea.mostrar(false); cambiarTierra('aldea'); sonido.latido(0); sonido.musica('aldea'); alSoltar(null); notificar(); } },
    /** Solo pruebas: da por superado el mundo actual (abre su cierre). */
    terminarMundo: () => { if (E && fase === 'jugando') mostrarHistoria('cierre'); },
    cerrarLocal,
    abrirLocal: (cual) => {
      if (fase !== 'diario' || !['boutique', 'canasta'].includes(cual)) return;
      fase = cual;
      nivelCanasta = siguienteCanasta();
      canastaGanada = false;
      sonido.musica(cual);
      notificar();
    },
    pintarMapa: (c, w) => (aldea === pueblo ? dibujarMapaPueblo(c, w) : ARTE_TIERRAS[aldea.mapa.clave][1](c, w, aldea.mapa)),
    ladoMapa: () => (aldea.mapa.lado.x + 8) * 2,
    terminarCanasta,
    /** Solo pruebas: ir directo a una tierra. */
    irATierra: (clave) => { if (enAldea()) viajarATierra(clave); },
    /** Solo pruebas: la tierra cruda donde se anda. */
    aldea: () => aldea,
    alternarPausa,
    elegirCarta,
    /** Solo para pruebas: deja caer un pollito junto a Matías. */
    pollo: () => { if (E) soltarPollo(E.heroes[0].x + 1.2, E.heroes[0].z); },
    destruir,
    fase: () => fase,
    aprender,
    reiniciarArbol,
    /** Abre o cierra la pantalla del árbol (solo desde el inicio o al terminar). */
    arbol: (abrir) => {
      if (abrir && ['inicio', 'fin', 'victoria', 'diario'].includes(fase)) { faseAntesArbol = fase; fase = 'arbol'; arbol = leerArbol(); notificar(); }
      else if (!abrir && fase === 'arbol') { fase = faseAntesArbol; notificar(); }
    },
    /** Solo para pruebas: suma experiencia. */
    xp: (n) => { arbol = leerArbol(); ganarXp(arbol, n); guardarArbol(arbol); notificar(); },
    dificultad: (clave) => { if (clave) fijarDificultad(clave); return claveDif; },
    pausar: () => {
      if (fase === 'jugando') { fase = 'pausa'; alSoltar(null); notificar(); }
      else if (fase === 'aldea') { fase = 'diario'; alSoltar(null); notificar(); }
    },
    silenciar: (s) => sonido.silenciar(s),
    silenciado: () => sonido.silenciado(),
    callar: (s) => sonido.callar(s),
    volumen: (cual, v) => sonido.volumen(cual, v),
    voz: (quien, vocal) => sonido.voz(quien, vocal),
    sonar: (tipo, dato) => sonido.evento({ tipo, dato }),
    despertar: () => sonido.despertar(),
    /** Movimiento reducido: sin sacudida de cámara y destellos suaves. */
    calma: (s) => escena.calma(s),
    calmado: () => escena.calmado(),
    /** Solo para pruebas: salta a un mundo concreto. */
    irAMundo: (n, sala = 1) => {
      if (!E) return;
      E.mundo = clamp(n, 0, MUNDOS.length - 1);
      E.salaEnMundo = clamp(sala, 1, MUNDOS[E.mundo].salas + 1) - 1;
      E.salaGlobal = salasAntes(E.mundo) + E.salaEnMundo;
      prepararSala();
      mostrarHistoria('intro');
    },
    /** Solo para pruebas: estado crudo. */
    estado: () => E,
    /** Solo para scripts/hornear-mapas.mjs. */
    retratarMundo: (clave, lado) => { cambiarTierra(clave); return vistaAldea.retratarMundo(lado); },
    medidas: () => (enAldea() ? vistaAldea.peso() : escena.peso()),
    /** Solo pruebas: simula `s` segundos de golpe, sin dibujar, con ese piloto. Devuelve los eventos. */
    adelantar: (s2, fn) => {
      const vistos = [];
      piloto = fn;
      for (let k = 0; k < s2 * 60 && fase === 'jugando'; k++) { avanzar(1 / 60); vistos.push(...E.eventos.map((e) => e.tipo)); E.eventos.length = 0; }
      piloto = null;
      return vistos;
    },
  };
}
