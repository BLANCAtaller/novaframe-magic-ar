/**
 * Motor de "Matías contra los gatos zombi".
 *
 * Mecánica tipo Archero: Matías se MUEVE por el patio y dispara solo cuando
 * está quieto. Cada sala se despeja matando a todos los gatos; al despejarla
 * se eligen mejoras que se acumulan durante la partida.
 *
 * Es JavaScript puro sobre <canvas>: no sabe nada de React ni de Next.js.
 * El componente que lo monta le pasa el canvas y recibe el estado del HUD por
 * callback, así el mismo motor sirve para la página de Next.js y para la
 * versión publicada como artifact.
 *
 * Ver docs/JUEGO_MATIAS.md para el diseño, el balance y la hoja de ruta.
 */

import {
  TAU, rnd, clamp, corto, mezclar, muelle, resolverMuelle,
  TIPOS, CARTAS, VIDA_INICIAL, VEL_PUG, RADIO_PUG, CADENCIA, VEL_HUESO,
  DANO_HUESO, INVUL, ZONA_MUERTA,
  mejorasVacias, repartirCartas, plantillaSala, escalaSala,
  leerRecord, guardarRecord,
} from './nucleo.js';
import { crearPintor } from './dibujo.js';

/** Cuánto antes del disparo empieza Matías a agazaparse (anticipación). */
const ANTICIPO_MS = 150;
/** Pausa tras despejar una sala, antes de ofrecer las cartas. */
const PAUSA_SALA = 1.1;

/**
 * @param {HTMLCanvasElement} lienzo  Debe estar posicionado en absoluto dentro
 *   de `contenedor`, para que cambiar sus atributos width/height no realimente
 *   el layout. Si el canvas se mide a sí mismo mientras define la altura de su
 *   padre, el mundo se queda con la altura inicial y el fondo no cubre todo.
 * @param {{ onEstado?: (e: object) => void, contenedor?: HTMLElement }} opciones
 */
export function crearJuego(lienzo, { onEstado, contenedor } = {}) {
  const ctx = lienzo.getContext('2d');
  if (!ctx) throw new Error('No se pudo obtener el contexto 2D del canvas');

  const caja = contenedor || lienzo.parentElement || lienzo;
  const pintor = crearPintor(ctx);

  let W = 800;
  let H = 600;
  let dpr = 1;
  let ESC = 1;
  let MARGEN = 18;
  let rafId = 0;
  let vivo = true;

  let E = null;
  /** inicio | jugando | pausa | carta | fin */
  let fase = 'inicio';
  let record = leerRecord();

  /** Joystick flotante. En escritorio lo sustituye el teclado. */
  const joystick = { activo: false, ox: 0, oy: 0, dx: 0, dy: 0, mag: 0, radio: 46, id: null };
  const teclas = new Set();

  const rPug = () => RADIO_PUG * ESC;

  function notificar() {
    onEstado?.({
      fase,
      record,
      puntos: E ? E.puntos : 0,
      sala: E ? E.sala : 1,
      vida: E ? Math.max(0, Math.round(E.pug.vida)) : VIDA_INICIAL,
      vidaMax: E ? E.pug.vidaMax : VIDA_INICIAL,
      escudo: E ? E.pug.escudo : 0,
      quedan: E ? E.enemigos.length + E.porSalir : 0,
      mejoras: E ? { ...E.mejoras } : mejorasVacias(),
      cartas: E ? [...E.cartas] : [],
    });
  }

  // ── Dimensionado ──────────────────────────────────────────────────────────

  function medir() {
    const r = caja.getBoundingClientRect();
    W = Math.max(280, Math.round(r.width));
    H = Math.max(320, Math.round(r.height));
    // Los personajes crecen con el patio: en un monitor grande se verían
    // diminutos, y en un teléfono no se distinguirían.
    ESC = clamp(Math.min(W, H) / 470, 0.95, 1.75);
    MARGEN = 16 * ESC;
    joystick.radio = clamp(Math.min(W, H) * 0.11, 38, 74);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    lienzo.width = Math.round(W * dpr);
    lienzo.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pintor.medir(W, H, ESC, dpr, MARGEN);
    if (E) recolocar();
  }

  /** Tras un cambio de tamaño, devuelve a todos dentro del patio. */
  function recolocar() {
    const dentro = (o, r) => {
      o.x = clamp(o.x, MARGEN + r, W - MARGEN - r);
      o.y = clamp(o.y, MARGEN + r, H - MARGEN - r);
    };
    dentro(E.pug, rPug());
    for (const g of E.enemigos) dentro(g, g.r);
    for (const r of E.rocas) dentro(r, r.r);
  }

  const observador = new ResizeObserver(medir);
  observador.observe(caja);

  // ── Ciclo de vida ─────────────────────────────────────────────────────────

  function nuevaPartida() {
    E = {
      pug: {
        x: W / 2, y: H / 2, vida: VIDA_INICIAL, vidaMax: VIDA_INICIAL,
        angulo: -Math.PI / 2, velAngulo: 0,
        moviendo: false, andar: 0, invul: 0, escudo: 0,
        desdeDisparo: 9999, carga: 0, retroceso: 0,
        // Rig: cada muelle es una articulación con inercia propia.
        rig: {
          cuerpo: muelle(-Math.PI / 2), // el torso persigue al frente, con retraso
          agacho: muelle(0),            // anticipación antes de disparar
          estira: muelle(0),            // squash & stretch
          orejaI: muelle(0),
          orejaD: muelle(0),
          papada: muelle(0),
          cola: muelle(0),
        },
      },
      enemigos: [], huesos: [], balas: [], rocas: [],
      chispas: [], restos: [], avisos: [], botines: [],
      mejoras: mejorasVacias(),
      cartas: [],
      puntos: 0, sala: 0,
      porSalir: 0, colaSpawn: [], desdeSpawn: 0,
      estadoSala: 'luchando', relojSala: 0,
      sacudida: 0, congelado: 0, reloj: 0,
    };
    pintor.limpiarManchas();
  }

  function empezar() {
    nuevaPartida();
    fase = 'jugando';
    siguienteSala();
    notificar();
  }

  function alternarPausa() {
    if (fase === 'jugando') fase = 'pausa';
    else if (fase === 'pausa') fase = 'jugando';
    else return;
    notificar();
  }

  function terminar() {
    fase = 'fin';
    if (E.puntos > record) {
      record = E.puntos;
      guardarRecord(record);
    }
    notificar();
  }

  // ── Salas ─────────────────────────────────────────────────────────────────

  function siguienteSala() {
    E.sala++;
    E.estadoSala = 'luchando';
    E.relojSala = 0;
    E.cartas = [];
    E.balas.length = 0;
    E.huesos.length = 0;

    // El collar antipulgas se recarga en cada sala: es su gracia.
    E.pug.escudo = E.mejoras.collar;

    const plan = plantillaSala(E.sala);
    E.colaSpawn = [...plan.lista];
    for (let i = 0; i < plan.escolta; i++) E.colaSpawn.push('veloz');
    E.porSalir = E.colaSpawn.length;
    E.desdeSpawn = 0;

    generarRocas();
    aviso(plan.jefe ? '¡GATO JEFE!' : 'SALA ' + E.sala, plan.jefe ? '#c79bf0' : '#ffc14d');
    notificar();
  }

  /** Obstáculos de la sala. Nunca encima de Matías ni pegados al muro. */
  function generarRocas() {
    E.rocas = [];
    const cuantas = Math.min(5, 1 + Math.floor(E.sala / 2));
    let intentos = 0;
    while (E.rocas.length < cuantas && intentos < 120) {
      intentos++;
      const r = rnd(18, 34) * ESC;
      const x = rnd(MARGEN + r + 10, W - MARGEN - r - 10);
      const y = rnd(MARGEN + r + 10, H - MARGEN - r - 10);
      // Deja libre el centro: Matías aparece ahí y no puede nacer atrapado.
      if (Math.hypot(x - W / 2, y - H / 2) < r + rPug() * 4) continue;
      if (E.rocas.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r + 26 * ESC)) continue;
      const perfil = [];
      const lados = 9;
      for (let i = 0; i < lados; i++) {
        perfil.push([(i / lados) * TAU, rnd(0.82, 1.12)]);
      }
      E.rocas.push({ x, y, r, giro: rnd(0, TAU), perfil });
    }
  }

  function soltarGato(tipo) {
    const T = TIPOS[tipo];
    const r = T.r * ESC;
    // Entran por los bordes, lejos de Matías, para que nunca aparezcan encima.
    let x, y, intentos = 0;
    do {
      const lado = Math.floor(Math.random() * 4);
      if (lado === 0) { x = rnd(MARGEN + r, W - MARGEN - r); y = MARGEN + r; }
      else if (lado === 1) { x = W - MARGEN - r; y = rnd(MARGEN + r, H - MARGEN - r); }
      else if (lado === 2) { x = rnd(MARGEN + r, W - MARGEN - r); y = H - MARGEN - r; }
      else { x = MARGEN + r; y = rnd(MARGEN + r, H - MARGEN - r); }
      intentos++;
    } while (intentos < 30 && Math.hypot(x - E.pug.x, y - E.pug.y) < 150 * ESC);

    const esc = escalaSala(E.sala);
    const hp = Math.round(T.hp * (tipo === 'jefe' ? 1 + (E.sala / 5 - 1) * 0.55 : esc.vida));
    E.enemigos.push({
      tipo, x, y, r,
      vel: T.vel * ESC,
      hp, hpMax: hp,
      dano: T.dano * esc.dano,
      angulo: Math.atan2(E.pug.y - y, E.pug.x - x),
      paso: Math.random() * 10, golpe: 0,
      recarga: (T.recarga || 0) * rnd(0.4, 1),
      cargando: 0,
      // Rig: el cuerpo gira con retraso y la cabeza queda más fija que el
      // torso, igual que un felino al corregir el rumbo.
      giro: muelle(0),
      cabeza: muelle(0),
      aplaste: muelle(0),
    });
  }

  // ── Efectos ───────────────────────────────────────────────────────────────

  function chispas(x, y, color, n, fuerza = 150) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const v = rnd(fuerza * 0.3, fuerza);
      E.chispas.push({
        x, y,
        vx: Math.cos(a) * v * ESC, vy: Math.sin(a) * v * ESC,
        r: rnd(1.6, 4.2) * ESC, color,
        vida: rnd(0.3, 0.75), total: 0.75,
      });
    }
  }

  function aviso(texto, color) {
    E.avisos.push({ texto, color, vida: 1.7, total: 1.7 });
  }

  /**
   * Hit-stop: ralentiza el tiempo unos cuadros al conectar un golpe fuerte.
   * No se para el bucle, se ralentiza `dt`; parar en seco se siente a cuelgue.
   */
  function congelar(segundos) {
    E.congelado = Math.max(E.congelado, segundos);
  }

  // ── Entrada ───────────────────────────────────────────────────────────────

  /** Dirección pedida por el jugador, ya normalizada. */
  function direccion() {
    let x = 0, y = 0;
    if (teclas.has('w') || teclas.has('arrowup')) y -= 1;
    if (teclas.has('s') || teclas.has('arrowdown')) y += 1;
    if (teclas.has('a') || teclas.has('arrowleft')) x -= 1;
    if (teclas.has('d') || teclas.has('arrowright')) x += 1;
    if (x || y) {
      const d = Math.hypot(x, y);
      return { x: x / d, y: y / d, mag: 1 };
    }
    if (joystick.activo && joystick.mag > ZONA_MUERTA) {
      return { x: joystick.dx, y: joystick.dy, mag: joystick.mag };
    }
    return { x: 0, y: 0, mag: 0 };
  }

  function puntoLocal(ev) {
    const r = caja.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }

  function alPulsar(ev) {
    if (fase !== 'jugando') return;
    if (joystick.id !== null) return;
    const p = puntoLocal(ev);
    joystick.id = ev.pointerId;
    joystick.activo = true;
    joystick.ox = p.x;
    joystick.oy = p.y;
    joystick.dx = 0; joystick.dy = 0; joystick.mag = 0;
  }

  function alMover(ev) {
    if (!joystick.activo || ev.pointerId !== joystick.id) return;
    const p = puntoLocal(ev);
    const dx = p.x - joystick.ox;
    const dy = p.y - joystick.oy;
    const d = Math.hypot(dx, dy);
    if (d < 0.001) { joystick.dx = 0; joystick.dy = 0; joystick.mag = 0; return; }
    joystick.mag = Math.min(1, d / joystick.radio);
    joystick.dx = dx / d;
    joystick.dy = dy / d;
  }

  function alSoltar(ev) {
    if (ev && ev.pointerId !== joystick.id) return;
    joystick.activo = false;
    joystick.id = null;
    joystick.mag = 0;
    joystick.dx = 0;
    joystick.dy = 0;
  }

  const DIRECCIONALES = new Set([
    'w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright',
  ]);

  function alTecla(ev) {
    const k = ev.key.toLowerCase();
    if (!DIRECCIONALES.has(k)) return;
    // Sin esto, las flechas hacen scroll de la página mientras se juega.
    ev.preventDefault();
    teclas.add(k);
  }
  function alSoltarTecla(ev) {
    teclas.delete(ev.key.toLowerCase());
  }
  /** Al perder el foco se quedarían teclas "pegadas" y Matías correría solo. */
  function alPerderFoco() {
    teclas.clear();
    alSoltar(null);
  }

  // Sin setPointerCapture: capturaría el puntero en el canvas y los clics de
  // los botones del HUD que están encima nunca llegarían a su destino.
  lienzo.addEventListener('pointerdown', alPulsar);
  lienzo.addEventListener('pointermove', alMover);
  lienzo.addEventListener('pointerup', alSoltar);
  lienzo.addEventListener('pointercancel', alSoltar);
  lienzo.addEventListener('pointerleave', alSoltar);
  lienzo.addEventListener('touchmove', (ev) => ev.preventDefault(), { passive: false });
  window.addEventListener('keydown', alTecla, { passive: false });
  window.addEventListener('keyup', alSoltarTecla);
  window.addEventListener('blur', alPerderFoco);

  // ── Disparo ───────────────────────────────────────────────────────────────

  function cadenciaActual() {
    return CADENCIA * Math.pow(0.84, E.mejoras.rafaga);
  }

  function disparar() {
    const P = E.pug;
    const m = E.mejoras;
    const salida = 46 * ESC;
    const dano = DANO_HUESO * (1 + m.mordida * 0.22);

    // Abanico frontal, más los extras que den las cartas.
    const n = 1 + m.multi;
    const angulos = [];
    for (let i = 0; i < n; i++) angulos.push(P.angulo + (i - (n - 1) / 2) * 0.15);
    if (m.lateral) angulos.push(P.angulo + Math.PI / 2, P.angulo - Math.PI / 2);
    if (m.trasero) angulos.push(P.angulo + Math.PI);

    for (const a of angulos) {
      E.huesos.push({
        x: P.x + Math.cos(a) * salida,
        y: P.y + Math.sin(a) * salida,
        vx: Math.cos(a) * VEL_HUESO * ESC,
        vy: Math.sin(a) * VEL_HUESO * ESC,
        giro: Math.random() * Math.PI,
        dano,
        perfora: m.perfora,
        rebotes: m.rebote,
        tocados: [],
      });
    }

    // Follow-through: el cuerpo se estira, se endereza de golpe, las orejas
    // salen despedidas hacia delante y la papada rebota.
    const R = P.rig;
    P.retroceso = 1;
    R.estira.vel += 17;
    R.agacho.vel -= 13;
    R.orejaI.vel += 7;
    R.orejaD.vel += 7;
    R.papada.vel += 9;

    chispas(P.x + Math.cos(P.angulo) * salida, P.y + Math.sin(P.angulo) * salida, '#ffd98a', 3, 90);
  }

  // ── Rig de Matías ─────────────────────────────────────────────────────────

  function avanzarRigPug(dt, t) {
    const P = E.pug;
    const R = P.rig;

    // El torso persigue al frente. Desenrollar antes de fijar el objetivo
    // evita que el muelle dé la vuelta larga cuando el ángulo cruza ±π.
    R.cuerpo.v = P.angulo - corto(P.angulo - R.cuerpo.v);
    R.cuerpo.obj = P.angulo;
    resolverMuelle(R.cuerpo, dt, 95, 15);

    // Las orejas se quedan atrás al girar: la inercia las lanza al contrario.
    const inercia = clamp(-P.velAngulo * 0.055, -1, 1);
    R.orejaI.obj = inercia;
    R.orejaD.obj = -inercia;
    resolverMuelle(R.orejaI, dt, 150, 7.5);
    resolverMuelle(R.orejaD, dt, 150, 7.5);

    R.agacho.obj = P.carga * 0.9;
    resolverMuelle(R.agacho, dt, 420, 24);
    R.estira.obj = 0;
    resolverMuelle(R.estira, dt, 260, 17);
    // Al correr, los cachetes botan con cada zancada.
    R.papada.obj = P.moviendo ? Math.sin(P.andar * 2) * 0.22 : 0;
    resolverMuelle(R.papada, dt, 190, 9);

    // La cola mueve más rápido cuando corre y cuando la sala está limpia.
    const ritmo = P.moviendo ? 11 : 6;
    R.cola.obj = Math.sin(t * ritmo) * (P.moviendo ? 1.1 : 0.55);
    resolverMuelle(R.cola, dt, 320, 13);
  }

  // ── Colisiones de apoyo ───────────────────────────────────────────────────

  /** Empuja un círculo fuera de las rocas y de los muros del patio. */
  function despejar(o, r) {
    for (const roca of E.rocas) {
      const dx = o.x - roca.x, dy = o.y - roca.y;
      const d = Math.hypot(dx, dy);
      const min = r + roca.r;
      if (d < min && d > 0.001) {
        o.x = roca.x + (dx / d) * min;
        o.y = roca.y + (dy / d) * min;
      }
    }
    o.x = clamp(o.x, MARGEN + r, W - MARGEN - r);
    o.y = clamp(o.y, MARGEN + r, H - MARGEN - r);
  }

  const chocaRoca = (x, y, r) =>
    E.rocas.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r);

  // ── Simulación ────────────────────────────────────────────────────────────

  function avanzar(dtReal) {
    // Hit-stop: el tiempo de juego se ralentiza, el real sigue corriendo.
    let dt = dtReal;
    if (E.congelado > 0) {
      E.congelado = Math.max(0, E.congelado - dtReal);
      dt = dtReal * 0.14;
    }

    E.reloj += dt;
    const t = E.reloj;
    const P = E.pug;
    const m = E.mejoras;

    E.sacudida = Math.max(0, E.sacudida - dt * 2.6);
    P.retroceso = Math.max(0, P.retroceso - dt * 7);
    P.invul = Math.max(0, P.invul - dt);

    // ── Movimiento de Matías ──
    const dir = direccion();
    P.moviendo = dir.mag > ZONA_MUERTA;
    if (P.moviendo) {
      const vel = VEL_PUG * ESC * (1 + m.patas * 0.11) * Math.min(1, dir.mag / 0.9);
      P.x += dir.x * vel * dt;
      P.y += dir.y * vel * dt;
      P.andar += dt * 11;
    }
    despejar(P, rPug());

    // ── Puntería ──
    // Quieto apunta al gato más cercano; corriendo mira hacia donde va.
    let objetivo = null;
    let mejor = Infinity;
    for (const g of E.enemigos) {
      const d = Math.hypot(g.x - P.x, g.y - P.y);
      if (d < mejor) { mejor = d; objetivo = g; }
    }
    let deseado = P.angulo;
    if (P.moviendo) deseado = Math.atan2(dir.y, dir.x);
    else if (objetivo) deseado = Math.atan2(objetivo.y - P.y, objetivo.x - P.x);

    const giro = corto(deseado - P.angulo) * Math.min(1, dt * 16);
    P.angulo += giro;
    P.velAngulo += ((dt > 0 ? giro / dt : 0) - P.velAngulo) * Math.min(1, dt * 12);

    // ── Disparo: SOLO estando quieto. Es la regla que define el juego. ──
    P.desdeDisparo += dt * 1000;
    const cadencia = cadenciaActual();
    const puedeTirar = !P.moviendo && objetivo && fase === 'jugando';
    const anticipo = Math.min(ANTICIPO_MS, cadencia * 0.6);
    P.carga = puedeTirar
      ? clamp((P.desdeDisparo - (cadencia - anticipo)) / anticipo, 0, 1)
      : 0;
    if (puedeTirar && P.desdeDisparo >= cadencia) {
      P.desdeDisparo = 0;
      disparar();
    }

    avanzarRigPug(dt, t);

    // ── Huesos ──
    for (let i = E.huesos.length - 1; i >= 0; i--) {
      const h = E.huesos[i];

      // Olfato: corrigen el rumbo hacia el gato vivo más cercano.
      if (m.olfato > 0) {
        let cerca = null, dm = Infinity;
        for (const g of E.enemigos) {
          const d = Math.hypot(g.x - h.x, g.y - h.y);
          if (d < dm && !h.tocados.includes(g)) { dm = d; cerca = g; }
        }
        if (cerca) {
          const act = Math.atan2(h.vy, h.vx);
          const quiere = Math.atan2(cerca.y - h.y, cerca.x - h.x);
          const nuevo = act + corto(quiere - act) * Math.min(1, dt * m.olfato * 2.6);
          const v = Math.hypot(h.vx, h.vy);
          h.vx = Math.cos(nuevo) * v;
          h.vy = Math.sin(nuevo) * v;
        }
      }

      h.x += h.vx * dt; h.y += h.vy * dt; h.giro += dt * 13;

      // Muros: rebotan si hay cartas de rebote, si no desaparecen.
      const r = 5 * ESC;
      let fuera = false;
      if (h.x < MARGEN + r || h.x > W - MARGEN - r) {
        if (h.rebotes > 0) { h.rebotes--; h.vx *= -1; h.tocados.length = 0; h.x = clamp(h.x, MARGEN + r, W - MARGEN - r); }
        else fuera = true;
      }
      if (h.y < MARGEN + r || h.y > H - MARGEN - r) {
        if (h.rebotes > 0) { h.rebotes--; h.vy *= -1; h.tocados.length = 0; h.y = clamp(h.y, MARGEN + r, H - MARGEN - r); }
        else fuera = true;
      }
      if (fuera || chocaRoca(h.x, h.y, r)) {
        if (!fuera) chispas(h.x, h.y, '#9aa394', 4, 90);
        E.huesos.splice(i, 1);
      }
    }

    // ── Gatos ──
    for (const g of E.enemigos) {
      const T = TIPOS[g.tipo];
      const dx = P.x - g.x, dy = P.y - g.y;
      const dist = Math.hypot(dx, dy) || 1;
      const haciaPug = Math.atan2(dy, dx);

      let avance = 1; // 1 = acercarse, −1 = alejarse, 0 = quedarse
      if (g.tipo === 'tirador') {
        // Mantiene la distancia: se acerca si está lejos y retrocede si Matías
        // se le echa encima. Así obliga a esquivar en vez de a tanquear.
        if (dist > T.rango * ESC * 0.92) avance = 1;
        else if (dist < T.rango * ESC * 0.55) avance = -1;
        else avance = 0;
      }

      g.angulo += corto(haciaPug - g.angulo) * Math.min(1, dt * 6);

      if (avance !== 0) {
        const vx = (dx / dist) * g.vel * avance;
        const vy = (dy / dist) * g.vel * avance;
        g.x += vx * dt;
        g.y += vy * dt;
        // El ciclo de marcha sale de la distancia recorrida, no del reloj: la
        // frecuencia es velocidad/tamaño, así las patas no patinan. Topado por
        // arriba para que el veloz no estrobe a 60 fps, y por abajo para que
        // el tanque no parezca deslizarse sin mover las patas.
        g.paso += dt * clamp((TAU * g.vel) / (g.r * 1.7), 3.2, 15);
      }

      // Separación: sin esto se apilan en una sola mancha encima de Matías.
      for (const o of E.enemigos) {
        if (o === g) continue;
        const sx = g.x - o.x, sy = g.y - o.y;
        const sd = Math.hypot(sx, sy);
        const min = (g.r + o.r) * 0.85;
        if (sd < min && sd > 0.001) {
          const empuje = ((min - sd) / min) * 60 * ESC * dt;
          g.x += (sx / sd) * empuje;
          g.y += (sy / sd) * empuje;
        }
      }
      despejar(g, g.r);

      g.golpe = Math.max(0, g.golpe - dt * 5);

      // Al virar, el cuerpo se inclina y la cabeza se retrasa.
      const tasa = dt > 0 ? corto(haciaPug - g.angulo) / dt : 0;
      g.giro.obj = clamp(tasa * 0.1, -0.5, 0.5);
      g.cabeza.obj = clamp(-tasa * 0.07, -0.4, 0.4);
      resolverMuelle(g.giro, dt, 120, 11);
      resolverMuelle(g.cabeza, dt, 170, 9);
      g.aplaste.obj = 0;
      resolverMuelle(g.aplaste, dt, 240, 12);

      // Los que escupen: cargan, avisan y disparan.
      if (T.recarga) {
        g.recarga -= dt * 1000;
        g.cargando = clamp(1 - g.recarga / 420, 0, 1);
        if (g.recarga <= 0) {
          g.recarga = T.recarga;
          g.cargando = 0;
          if (g.tipo === 'jefe') rafagaJefe(g, T);
          else if (dist < T.rango * ESC * 1.15) escupir(g, T, haciaPug);
        }
      }
    }

    // ── Escupitajos ──
    for (let i = E.balas.length - 1; i >= 0; i--) {
      const b = E.balas[i];
      b.x += b.vx * dt; b.y += b.vy * dt;
      b.vida -= dt;
      const fuera =
        b.x < MARGEN || b.x > W - MARGEN || b.y < MARGEN || b.y > H - MARGEN;
      if (b.vida <= 0 || fuera || chocaRoca(b.x, b.y, b.r)) {
        if (!fuera) chispas(b.x, b.y, '#bdf06a', 4, 80);
        E.balas.splice(i, 1);
        continue;
      }
      if (Math.hypot(b.x - P.x, b.y - P.y) < b.r + rPug()) {
        E.balas.splice(i, 1);
        herirPug(b.dano);
      }
    }

    // ── Restos ──
    for (let i = E.restos.length - 1; i >= 0; i--) {
      const c = E.restos[i];
      c.vida -= dt;
      if (c.vida <= 0) { E.restos.splice(i, 1); continue; }
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vx *= 1 - Math.min(1, dt * 3.4);
      c.vy *= 1 - Math.min(1, dt * 3.4);
      c.rot += c.velRot * dt;
      c.velRot *= 1 - Math.min(1, dt * 2.2);
      // Rebote vertical: un salto corto y un segundo más pequeño.
      c.velAlto -= 26 * dt;
      c.alto += c.velAlto * dt;
      if (c.alto <= 0) {
        c.alto = 0;
        if (c.velAlto < -2) {
          c.velAlto = -c.velAlto * 0.34;
          c.aplaste.vel -= 9; // golpe contra el suelo: se achata
        } else {
          c.velAlto = 0;
        }
      }
      c.aplaste.obj = 0;
      resolverMuelle(c.aplaste, dt, 210, 11);
    }

    let cambioHud = false;

    // ── Huesos contra gatos ──
    for (let i = E.huesos.length - 1; i >= 0; i--) {
      const h = E.huesos[i];
      for (let j = E.enemigos.length - 1; j >= 0; j--) {
        const g = E.enemigos[j];
        if (h.tocados.includes(g)) continue;
        if (Math.hypot(h.x - g.x, h.y - g.y) > g.r + 5 * ESC) continue;

        h.tocados.push(g);
        g.hp -= h.dano;
        g.golpe = 1;
        g.aplaste.vel -= 13; // el impacto lo comprime en el eje del hueso
        chispas(h.x, h.y, TIPOS[g.tipo].cuerpo, 5, 130);

        if (g.hp <= 0) {
          E.enemigos.splice(j, 1);
          matar(g, Math.atan2(h.vy, h.vx));
          E.puntos += TIPOS[g.tipo].puntos;
          if (m.sed > 0) curar(4 * m.sed);
          cambioHud = true;
        } else {
          congelar(0.02);
        }

        if (h.perfora > 0) h.perfora--;
        else { E.huesos.splice(i, 1); break; }
      }
    }

    // ── Botines (croquetas sueltas) ──
    for (let i = E.botines.length - 1; i >= 0; i--) {
      const b = E.botines[i];
      b.vida -= dt;
      b.giro += dt * 2.4;
      if (b.vida <= 0) { E.botines.splice(i, 1); continue; }
      if (Math.hypot(b.x - P.x, b.y - P.y) < rPug() + 22 * ESC) {
        E.botines.splice(i, 1);
        curar(25);
        cambioHud = true;
        aviso('CROQUETA', '#ff7b6b');
        chispas(P.x, P.y, '#ff7b6b', 14, 170);
        E.pug.rig.estira.vel += 8; // saltito de alegría al recogerla
      }
    }

    // ── Gatos contra Matías ──
    for (const g of E.enemigos) {
      if (g.tipo === 'tirador') continue; // ese hace daño con el escupitajo
      if (Math.hypot(g.x - P.x, g.y - P.y) > g.r + rPug()) continue;
      if (herirPug(g.dano)) cambioHud = true;
    }

    if (P.vida <= 0) { terminar(); return; }

    // ── Spawns escalonados y fin de sala ──
    if (E.porSalir > 0) {
      E.desdeSpawn += dt * 1000;
      // Nunca más de seis a la vez en pantalla: con más, el patio es un muro.
      if (E.desdeSpawn >= 620 && E.enemigos.length < 6) {
        E.desdeSpawn = 0;
        soltarGato(E.colaSpawn.shift());
        E.porSalir--;
        cambioHud = true;
      }
    } else if (E.enemigos.length === 0 && E.estadoSala === 'luchando') {
      E.estadoSala = 'despejada';
      E.relojSala = 0;
      aviso('¡SALA DESPEJADA!', '#7ddc5c');
      // Una croqueta de regalo si Matías llegó tocado.
      if (P.vida < P.vidaMax * 0.55) {
        E.botines.push({ x: P.x + rnd(-60, 60) * ESC, y: P.y - 60 * ESC, vida: 14, giro: 0 });
      }
    }

    if (E.estadoSala === 'despejada') {
      E.relojSala += dt;
      if (E.relojSala >= PAUSA_SALA) {
        const cartas = repartirCartas(E.mejoras);
        if (cartas.length) {
          E.cartas = cartas;
          E.estadoSala = 'eligiendo';
          fase = 'carta';
          notificar();
          return;
        }
        siguienteSala();
      }
    }

    // ── Partículas y avisos ──
    for (let i = E.chispas.length - 1; i >= 0; i--) {
      const p = E.chispas[i];
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.94; p.vy *= 0.94;
      p.vida -= dt;
      if (p.vida <= 0) E.chispas.splice(i, 1);
    }
    for (let i = E.avisos.length - 1; i >= 0; i--) {
      E.avisos[i].vida -= dt;
      if (E.avisos[i].vida <= 0) E.avisos.splice(i, 1);
    }

    pintor.envejecerManchas(dt);
    if (cambioHud) notificar();
  }

  function escupir(g, T, angulo) {
    E.balas.push({
      x: g.x + Math.cos(angulo) * g.r,
      y: g.y + Math.sin(angulo) * g.r,
      vx: Math.cos(angulo) * T.velBala * ESC,
      vy: Math.sin(angulo) * T.velBala * ESC,
      r: 5 * ESC,
      dano: T.danoBala * escalaSala(E.sala).dano,
      vida: 4,
    });
  }

  function rafagaJefe(g, T) {
    const base = Math.random() * TAU;
    for (let i = 0; i < 10; i++) escupir(g, T, base + (i / 10) * TAU);
    E.sacudida = Math.max(E.sacudida, 0.4);
  }

  function curar(cuanto) {
    E.pug.vida = Math.min(E.pug.vidaMax, E.pug.vida + cuanto);
  }

  /** @returns {boolean} true si el golpe llegó a tocar la vida. */
  function herirPug(dano) {
    const P = E.pug;
    if (P.invul > 0) return false;
    P.invul = INVUL;

    if (P.escudo > 0) {
      P.escudo--;
      aviso('¡COLLAR!', '#58c6e8');
      chispas(P.x, P.y, '#58c6e8', 18, 200);
      congelar(0.07);
      notificar();
      return true;
    }

    P.vida -= dano;
    E.sacudida = 1;
    // Matías encaja el golpe: se aplasta y las orejas salen volando.
    P.rig.estira.vel -= 24;
    P.rig.papada.vel -= 16;
    P.rig.orejaI.vel -= 12;
    P.rig.orejaD.vel += 12;
    congelar(0.1);
    chispas(P.x, P.y, '#e4443a', 20, 220);
    return true;
  }

  /** Convierte un gato abatido en resto y reparte el espectáculo. */
  function matar(g, dirGolpe) {
    const T = TIPOS[g.tipo];
    const jefe = g.tipo === 'jefe';
    const empuje = (jefe ? 40 : 150) / T.peso;

    E.restos.push({
      tipo: g.tipo, r: g.r, paso: g.paso,
      x: g.x, y: g.y,
      vx: Math.cos(dirGolpe) * empuje * ESC,
      vy: Math.sin(dirGolpe) * empuje * ESC,
      rot: g.angulo,
      velRot: rnd(-7, 7) / T.peso,
      alto: 0,
      velAlto: rnd(7, 13) / T.peso,
      aplaste: muelle(0),
      vida: 2.4, total: 2.4,
    });

    // Muy oscurecido: el verde del gato tal cual se veía demasiado vivo.
    pintor.mancharSuelo(g.x, g.y, g.r, mezclar(T.prof, '#090f07', 0.6));
    chispas(g.x, g.y, T.prof, jefe ? 44 : 16, jefe ? 320 : 190);
    congelar(jefe ? 0.22 : 0.055);
    if (jefe) { E.sacudida = 1; aviso('¡JEFE ABATIDO!', '#c79bf0'); }
  }

  // ── Cartas ────────────────────────────────────────────────────────────────

  /** Aplica la carta elegida y pasa a la sala siguiente. */
  function elegirCarta(indice) {
    if (fase !== 'carta' || !E) return;
    const clave = E.cartas[indice];
    if (!clave) return;

    E.mejoras[clave] = Math.min(CARTAS[clave].max, E.mejoras[clave] + 1);
    if (clave === 'croqueta') {
      E.pug.vidaMax += 12;
      curar(35);
    }

    E.cartas = [];
    fase = 'jugando';
    siguienteSala();
  }

  // ── Bucle ─────────────────────────────────────────────────────────────────

  medir();
  notificar();

  let anterior = performance.now();
  function cuadro(ahora) {
    if (!vivo) return;
    const dt = Math.min(0.05, (ahora - anterior) / 1000);
    anterior = ahora;
    if (fase === 'jugando' && E) avanzar(dt);
    pintor.pintar(E, ahora / 1000, { joystick });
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
    window.removeEventListener('keydown', alTecla);
    window.removeEventListener('keyup', alSoltarTecla);
    window.removeEventListener('blur', alPerderFoco);
  }

  return {
    empezar,
    alternarPausa,
    elegirCarta,
    destruir,
    fase: () => fase,
    pausar: () => {
      if (fase === 'jugando') { fase = 'pausa'; alSoltar(null); notificar(); }
    },

    /**
     * Estado crudo de la partida, para que el anfitrión pueda guardarlo y
     * devolverlo (lo usa el artifact al republicarse en caliente). Todo lo
     * que hay dentro son objetos planos, así que se clona sin problema.
     */
    instantanea: () => (fase === 'jugando' && E ? { E, fase } : null),
    restaurar: (datos) => {
      if (!datos || !datos.E || datos.fase !== 'jugando') return false;
      E = datos.E;
      fase = 'jugando';
      notificar();
      return true;
    },
  };
}
