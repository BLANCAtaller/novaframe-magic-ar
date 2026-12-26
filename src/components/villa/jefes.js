/**
 * Jefes con fases que se pueden leer: avisan, atacan y se cansan.
 *
 * Simulación pura. Cada jefe devuelve la velocidad que quiere llevar; el motor
 * lo mueve y revisa los choques.
 */

import { ARENA, HEROES, TIPOS, TAU, clamp, corto, rnd } from './datos.js';
import { avisarPeligro, miraA } from './bestias.js';

/**
 * El Gran Gato Ovillo.
 *   acecha → enrolla (aviso en el piso) → rueda (rebota) → mareado (débil) → acecha
 * Si se estrella contra una maceta la rompe y se marea más tiempo. Bajo la
 * mitad del hechizo rebota más veces y suelta hilos en cada rebote.
 */
export const GRAN_OVILLO = { acecha: 2.4, enrolla: 0.95, velRueda: 9.5, mareo: 2.6, mareoMaceta: 3.8, debil: 1.9, duro: 0.4 };

export function avanzarGranOvillo(E, g, dt, h, R) {
  const J = g.jefe || (g.jefe = { fase: 'acecha', t: 1.6, giro: 0, dx: 0, dz: 1, rebotes: 0 });
  const furia = g.hp < g.hpMax * 0.5;
  J.t -= dt;
  g.debil = 1;
  g.aviso = null;
  const dx = h.x - g.x, dz = h.z - g.z, d = Math.hypot(dx, dz) || 1;

  if (furia && !g.llamo) {
    g.llamo = 1;
    R.hablar('jefe-mitad');
    for (let i = 0; i < 3; i++) E.cola.push('veloz');
  }

  if (J.fase === 'acecha') {
    g.cargando = 0;
    if (J.t <= 0) { J.fase = 'enrolla'; J.t = GRAN_OVILLO.enrolla * (furia ? 0.8 : 1); E.eventos.push({ tipo: 'enrolla', x: g.x, z: g.z }); }
    return { vx: (dx / d) * g.vel * 1.25, vz: (dz / d) * g.vel * 1.25 };
  }
  if (J.fase === 'enrolla') {
    g.cargando = 1 - J.t / GRAN_OVILLO.enrolla;
    // Apunta hasta el último cuarto; luego la dirección queda fija y se puede esquivar.
    if (J.t > 0.25) { J.dx = dx / d; J.dz = dz / d; }
    J.giro += dt * (4 + g.cargando * 26);
    g.aviso = { dx: J.dx, dz: J.dz, largo: 9 };
    if (J.t <= 0) { J.fase = 'rueda'; J.t = 6; J.rebotes = furia ? 4 : 2; g.cargando = 0; E.eventos.push({ tipo: 'embiste', x: g.x, z: g.z }); }
    return { vx: -J.dx * 0.6, vz: -J.dz * 0.6 };
  }
  if (J.fase === 'rueda') {
    const v = GRAN_OVILLO.velRueda * (furia ? 1.12 : 1);
    g.debil = GRAN_OVILLO.duro;
    J.giro += (dt * v) / g.r;
    const ob = E.obstaculos.find((o) => Math.hypot(o.x - g.x, o.z - g.z) < o.r + g.r + 0.12);
    if (ob) {
      E.obstaculos.splice(E.obstaculos.indexOf(ob), 1);
      E.eventos.push({ tipo: 'rompe', id: ob.id, x: ob.x, z: ob.z });
      marear(E, g, J, GRAN_OVILLO.mareoMaceta, R);
      return { vx: 0, vz: 0 };
    }
    const mx = ARENA.x - g.r - 0.02, mz = ARENA.z - g.r - 0.02;
    const pegaX = Math.abs(g.x) >= mx && Math.sign(g.x) === Math.sign(J.dx);
    const pegaZ = Math.abs(g.z) >= mz && Math.sign(g.z) === Math.sign(J.dz);
    if (pegaX || pegaZ) {
      E.sacudida = Math.max(E.sacudida, 0.55);
      E.eventos.push({ tipo: 'rebote', x: g.x + Math.sign(J.dx) * g.r * pegaX, z: g.z + Math.sign(J.dz) * g.r * pegaZ });
      g.aplaste.vel -= 16;
      if (J.rebotes-- <= 0 || J.t <= 0) { marear(E, g, J, GRAN_OVILLO.mareo, R); return { vx: 0, vz: 0 }; }
      if (pegaX) J.dx *= -1;
      if (pegaZ) J.dz *= -1;
      // Cada rebote se tuerce un poco hacia el héroe.
      const act = Math.atan2(J.dz, J.dx);
      const a = act + clamp(corto(Math.atan2(dz, dx) - act), -0.45, 0.45);
      J.dx = Math.cos(a); J.dz = Math.sin(a);
      if (furia) R.rafaga(g, 6);
    }
    return { vx: J.dx * v, vz: J.dz * v };
  }
  // Mareado: quieto, con estrellas; recibe casi el doble.
  g.debil = GRAN_OVILLO.debil;
  if (J.t <= 0) {
    J.fase = 'acecha';
    J.t = GRAN_OVILLO.acecha * (furia ? 0.7 : 1);
    R.rafaga(g, furia ? 12 : 8);
    E.eventos.push({ tipo: 'escupe', x: g.x, z: g.z });
  }
  return { vx: 0, vz: 0 };
}

function marear(E, g, J, t, R) {
  J.fase = 'mareado';
  J.t = t;
  g.aplaste.vel -= 22;
  E.sacudida = Math.max(E.sacudida, 0.8);
  E.eventos.push({ tipo: 'mareado', x: g.x, z: g.z });
  R.congelar(0.12);
  R.hablar('jefe-mareado');
}

// ── Apoyos ──────────────────────────────────────────────────────────────────

const QUIETO = { vx: 0, vz: 0 };
const iniciar = (g, fase, t) => g.jefe || (g.jefe = { fase, t, giro: 0, n: 0 });
/** Una sola vez, al bajar de la mitad. */
function aMedias(E, g, R, alPasar) {
  if (g.hp >= g.hpMax * 0.5) return false;
  if (!g.llamo) { g.llamo = 1; R.hablar('jefe-mitad'); alPasar?.(); }
  return true;
}
const circulos = (E, R, n, op) => {
  for (const h of E.heroes) {
    if (h.caido) continue;
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU), r = i ? rnd(1.6, 3.4) : 0;
      avisarPeligro(E, R, { x: clamp(h.x + Math.cos(a) * r, -ARENA.x, ARENA.x), z: clamp(h.z + Math.sin(a) * r, -ARENA.z, ARENA.z), ...op, aviso: op.aviso + i * 0.18 });
    }
  }
};
function abanico(E, g, h, R, n, abre, op) {
  const a0 = Math.atan2(h.z - g.z, h.x - g.x);
  for (let i = 0; i < n; i++) {
    const a = a0 + (i - (n - 1) / 2) * abre;
    avisarPeligro(E, R, { forma: 'linea', x: g.x + Math.cos(a) * g.r, z: g.z + Math.sin(a) * g.r, dx: Math.cos(a), dz: Math.sin(a), largo: 15, ancho: 0.42, ...op });
  }
}
function cansar(E, g, J, fase, t, momento, R) {
  J.fase = fase; J.t = t;
  g.aplaste.vel -= 18;
  E.sacudida = Math.max(E.sacudida, 0.7);
  E.eventos.push({ tipo: 'mareado', x: g.x, z: g.z });
  R.congelar(0.12);
  R.hablar(momento, 2);
}

/**
 * La Rama Espinosa: no se mueve; saca raíces del piso, suelta hojas y se cansa.
 *   raices ×3 (abanico, círculos, abanico) → hojas → cansada (débil)
 */
export function avanzarRama(E, g, dt, h, R) {
  const J = iniciar(g, 'raices', 1.4);
  const furia = aMedias(E, g, R, () => E.cola.push('acechador', 'acechador', 'acechador'));
  J.t -= dt;
  g.debil = J.fase === 'cansada' ? 1.8 : 0.75;
  g.cargando = J.fase === 'raices' ? clamp(1 - J.t / 0.6, 0, 1) : 0;
  if (J.t > 0) return QUIETO;
  if (J.fase === 'raices') {
    J.n++;
    if (J.n % 2) abanico(E, g, h, R, furia ? 5 : 3, 0.36, { aviso: 0.95, dano: g.dano, clase: 'raiz' });
    else circulos(E, R, furia ? 4 : 3, { r: 1.05, aviso: 0.9, dano: g.dano, clase: 'raiz' });
    E.eventos.push({ tipo: 'enrolla', x: g.x, z: g.z });
    J.t = furia ? 1.25 : 1.6;
    if (J.n >= 4) { J.n = 0; J.fase = 'hojas'; J.t = 1.3; }
  } else if (J.fase === 'hojas') {
    J.n++;
    R.rafaga(g, furia ? 16 : 12);
    J.t = 0.75;
    if (J.n >= 3) { J.n = 0; cansar(E, g, J, 'cansada', 3.4, 'jefe-mareado', R); }
  } else {
    J.fase = 'raices'; J.t = 0.8;
    if (E.enemigos.length + E.cola.length < 4) E.cola.push('acechador', 'veloz');
  }
  return QUIETO;
}

/**
 * La bruja vuela en ocho y apunta su rayo verde. Si Matías está quieto, de
 * frente y con la lupa lista, el rayo regresa y ella queda aturdida. Darwin
 * tira estofado: si pasa por encima, resbala.
 */
export const RAYO = { apunta: 1.35, fija: 0.32, ancho: 0.5, vuelve: 0.055 };
export function avanzarBruja(E, g, dt, h, R) {
  const J = iniciar(g, 'vuela', 2.2);
  const furia = aMedias(E, g, R, () => E.cola.push('cuervo', 'cuervo', 'trampero'));
  J.t -= dt;
  J.sopa = (J.sopa ?? 7) - dt;
  g.debil = J.fase === 'mareada' ? 1.8 : 0.8;
  g.rayo = null;
  if (J.sopa <= 0) {
    J.sopa = 13;
    E.trampas.push({ id: R.nuevoId(), x: rnd(-ARENA.x + 2.4, ARENA.x - 2.4), z: rnd(-6, -1.5), r: 1.5, vida: 9, cae: 0.8, tiros: 99, bueno: true });
    E.eventos.push({ tipo: 'estofado' });
  }
  if (J.fase === 'mareada') {
    g.cargando = 0;
    if (J.t <= 0) { J.fase = 'vuela'; J.t = 1.2; }
    return QUIETO;
  }
  const sopa = E.trampas.find((q) => q.bueno && q.cae <= 0 && Math.hypot(q.x - g.x, q.z - g.z) < q.r);
  if (sopa && J.fase === 'vuela') {
    sopa.vida = 0;
    cansar(E, g, J, 'mareada', 2.8, 'resbala', R);
    return QUIETO;
  }
  if (J.fase === 'apunta') {
    const M = E.heroes.find((o) => o.clave === 'matias' && !o.caido) || h;
    g.cargando = clamp(1 - J.t / RAYO.apunta, 0, 1);
    if (J.t > RAYO.fija || J.dx === undefined) {
      const dx = M.x - g.x, dz = M.z - g.z, d = Math.hypot(dx, dz) || 1;
      J.dx = dx / d; J.dz = dz / d;
    }
    g.rayo = { dx: J.dx, dz: J.dz, largo: 24, listo: J.t <= RAYO.fija };
    if (J.t <= 0) {
      lanzarRayo(E, g, J, R);
      if (J.fase === 'apunta') { J.n++; J.fase = furia && J.n % 3 ? 'apunta' : 'vuela'; J.t = J.fase === 'apunta' ? 0.95 : 2.3; }
    }
    return QUIETO;
  }
  // Vuela en ocho y va soltando estambre.
  J.giro += dt * (furia ? 0.62 : 0.48);
  J.bala = (J.bala ?? 1.2) - dt;
  if (J.bala <= 0) { J.bala = (furia ? 0.95 : 1.3) * R.dif().recarga; R.escupir(g, 0); if (furia) { R.escupir(g, 0.3); R.escupir(g, -0.3); } E.eventos.push({ tipo: 'escupe', x: g.x, z: g.z }); }
  if (J.t <= 0) { J.fase = 'apunta'; J.t = RAYO.apunta; J.dx = undefined; R.hablar('rayo', 2); E.eventos.push({ tipo: 'enrolla', x: g.x, z: g.z }); }
  return { vx: (Math.sin(J.giro) * (ARENA.x - 2) - g.x) * 1.5, vz: (-4.4 + Math.sin(J.giro * 2) * 2.4 - g.z) * 1.5 };
}
function lanzarRayo(E, g, J, R) {
  let largo = 24;
  const M = E.heroes.find((o) => o.clave === 'matias' && !o.caido);
  const toca = (o) => { const k = (o.x - g.x) * J.dx + (o.z - g.z) * J.dz; return k > 0 && k < largo && Math.hypot(g.x + J.dx * k - o.x, g.z + J.dz * k - o.z) < RAYO.ancho + HEROES[o.clave].radio * 0.7; };
  const vuelve = M && toca(M) && !M.moviendo && M.lupa <= 0 && miraA(M, g.x, g.z, 1.9);
  if (vuelve) {
    largo = Math.hypot(M.x - g.x, M.z - g.z);
    M.lupa = 1.2;
    g.hp = Math.max(1, g.hp - g.hpMax * RAYO.vuelve);
    g.golpe = 1;
  } else for (const o of E.heroes) if (!o.caido && toca(o)) R.herir(o, g.dano * 1.35);
  E.eventos.push({ tipo: 'rayo', x: g.x, z: g.z, x2: g.x + J.dx * largo, z2: g.z + J.dz * largo, vuelve });
  E.sacudida = Math.max(E.sacudida, 0.6);
  if (vuelve) {
    E.eventos.push({ tipo: 'lupa', x: M.x + J.dx * -0.8, z: M.z + J.dz * -0.8, a: Math.atan2(-J.dz, -J.dx) });
    cansar(E, g, J, 'mareada', 3.2, 'rayo-vuelve', R);
  }
}

/**
 * Los dobles: cada uno imita al revés a su original. Disparan cuando él se
 * planta y cruzan la sala corriendo. Con los héroes juntos reciben de más.
 */
export function avanzarDoble(E, g, dt, h, R) {
  const J = iniciar(g, 'copia', rnd(3, 5));
  if (!g.copia) g.copia = E.enemigos.some((o) => o !== g && o.tipo === 'doble' && o.copia === 'matias') ? 'gio' : 'matias';
  const O = E.heroes.find((o) => o.clave === g.copia && !o.caido) || h;
  const solo = !E.enemigos.some((o) => o !== g && o.tipo === 'doble');
  if (solo && E.liberadosDoble && !g.llamo) { g.llamo = 1; R.hablar('jefe-mitad'); }
  const [a, b] = E.heroes;
  const juntos = !a.caido && !b.caido && Math.hypot(a.x - b.x, a.z - b.z) < 3.6;
  g.debil = juntos ? 1.2 : 0.55;
  J.t -= dt;
  J.tiro = (J.tiro ?? 1.5) - dt;
  if (J.fase === 'aviso') {
    g.cargando = 1;
    if (J.t <= 0) { J.fase = 'cruza'; J.t = J.largo / 13; g.cargando = 0; E.eventos.push({ tipo: 'embiste', x: g.x, z: g.z }); }
    return QUIETO;
  }
  if (J.fase === 'cruza') {
    if (J.t <= 0) { J.fase = 'copia'; J.t = rnd(3.2, 5) * (solo ? 0.7 : 1); }
    return { vx: J.dx * 13, vz: J.dz * 13 };
  }
  g.cargando = clamp(1 - J.tiro / 0.4, 0, 1);
  if (J.tiro <= 0) {
    J.tiro = (O.moviendo ? 1.7 : 0.95) * R.dif().recarga * (solo ? 0.75 : 1);
    for (const d of solo ? [-0.22, 0, 0.22] : [0]) R.escupir(g, d);
    E.eventos.push({ tipo: 'escupe', x: g.x, z: g.z });
  }
  if (J.t <= 0) {
    const dx = O.x - g.x, dz = O.z - g.z, d = Math.hypot(dx, dz) || 1;
    Object.assign(J, { fase: 'aviso', t: 0.7, dx: dx / d, dz: dz / d, largo: Math.min(12, d + 3) });
    avisarPeligro(E, R, { forma: 'linea', x: g.x, z: g.z, dx: J.dx, dz: J.dz, largo: J.largo, ancho: 0.5, aviso: 0.7, dano: 0, clase: 'picada' });
    return QUIETO;
  }
  const tx = clamp(-O.x + (g.copia === 'gio' ? 0.8 : -0.8), -ARENA.x + 0.7, ARENA.x - 0.7), tz = clamp(-O.z * 0.75 - 1, -ARENA.z + 1.2, 3);
  const dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz) || 1, v = Math.min(g.vel, d * 4);
  return { vx: (dx / d) * v, vz: (dz / d) * v };
}

/** Pone en la sala los puntos que hay que despertar o tejer. */
function ponerPuntos(E, n, cosa, tarda) {
  E.luces = [];
  const giro = rnd(0, TAU), jefe = E.enemigos.find((g) => TIPOS[g.tipo].jefe);
  const libre = (x, z) => !E.obstaculos.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 0.9)
    && !(jefe && Math.hypot(jefe.x - x, jefe.z - z) < jefe.r + 1.3);
  for (let i = 0; i < n; i++) {
    let x = 0, z = 6;
    for (let k = 0; k < 12; k++) {
      const a = giro + (i / n) * TAU + k * 0.12;
      x = Math.cos(a) * (ARENA.x - 1.8 - k * 0.12); z = 1.6 + Math.sin(a) * 5.4;
      if (libre(x, z)) break;
    }
    E.luces.push({ x, z, k: 0, hecha: false, cosa, tarda });
  }
}

/** Tapada hasta que todas las runas se encienden; luego queda abierta un rato. */
function conPuntos(ataque, { n, cosa, tarda, abre }) {
  return (E, g, dt, h, R) => {
    const J = iniciar(g, 'cerrado', 1.6);
    const furia = aMedias(E, g, R, () => E.cola.push(...Array(3).fill(TIPOS[g.tipo] === TIPOS.puerta ? 'trampero' : 'cuervo')));
    J.t -= dt;
    if (J.fase === 'abierto') {
      g.debil = 1.7; g.cargando = 0;
      if (J.t <= 0) { J.fase = 'cerrado'; J.t = 1.2; ponerPuntos(E, n + (furia ? 1 : 0), cosa, tarda); }
      return QUIETO;
    }
    if (!E.luces.length) ponerPuntos(E, n, cosa, tarda);
    g.debil = 0.22;
    if (E.luces.every((l) => l.hecha)) { E.luces = []; cansar(E, g, J, 'abierto', abre, 'abierta', R); return QUIETO; }
    g.cargando = clamp(1 - J.t / 0.6, 0, 1);
    if (J.t <= 0) { J.n++; J.t = ataque(E, g, h, R, furia, J.n); }
    return QUIETO;
  };
}

/** La Puerta de Raíces: filas de raíces y golpes bajo los pies. */
export const avanzarPuertaJefe = conPuntos((E, g, h, R, furia, n) => {
  if (n % 3 === 0) {
    // Rejas de lado a lado con huecos: hay que leer por dónde pasar.
    const libre = Math.floor(rnd(0, 4));
    for (let i = 0; i < 5; i++) if (i !== libre && (furia || i !== libre + 1)) {
      avisarPeligro(E, R, { forma: 'linea', x: -ARENA.x + 1.4 + i * ((ARENA.x * 2 - 2.8) / 4), z: -ARENA.z + 2, dx: 0, dz: 1, largo: 20, ancho: 0.5, aviso: 1.25, dano: g.dano, clase: 'raiz' });
    }
    return 2.1;
  }
  if (n % 3 === 1) circulos(E, R, furia ? 4 : 3, { r: 1.1, aviso: 0.95, dano: g.dano, clase: 'raiz' });
  else R.rafaga(g, furia ? 16 : 11);
  return furia ? 1.25 : 1.6;
}, { n: 3, cosa: 'runa', tarda: 0.9, abre: 6.5 });

/** El Caldero: olas de hilo en anillos y goterones; se teje pasando por los puntos. */
export const avanzarCaldero = conPuntos((E, g, h, R, furia, n) => {
  if (n % 4 === 0) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + n, r = 4.4;
      avisarPeligro(E, R, { x: g.x + Math.cos(a) * r, z: g.z + Math.sin(a) * r, r: 1, aviso: 1 + i * 0.06, dano: g.dano, clase: 'ola' });
    }
    return 1.9;
  }
  if (n % 2) { R.rafaga(g, furia ? 14 : 10); return furia ? 0.95 : 1.2; }
  circulos(E, R, furia ? 4 : 3, { r: 1.2, aviso: 0.95, dano: g.dano, clase: 'ola' });
  return furia ? 1.1 : 1.45;
}, { n: 4, cosa: 'ancla', tarda: 0.12, abre: 6.5 });

/**
 * El Espejo: manda sombras, luego brilla y devuelve los tiros (hay que correr
 * para no disparar) y al final se cuartea.
 */
export function avanzarEspejo(E, g, dt, h, R) {
  const J = iniciar(g, 'llama', 1.2);
  const furia = aMedias(E, g, R, () => E.cola.push('sombra', 'sombra', 'cuervo', 'cuervo'));
  J.t -= dt;
  g.refleja = J.fase === 'brilla';
  g.debil = J.fase === 'cuarteado' ? 1.8 : 0.7;
  g.cargando = J.fase === 'llama' ? clamp(1 - J.t / 0.6, 0, 1) : 0;
  if (J.fase === 'brilla') {
    J.rayo = (J.rayo ?? 0.4) - dt;
    if (J.rayo <= 0) { J.rayo = furia ? 0.8 : 1.15; circulos(E, R, furia ? 2 : 1, { r: 1.15, aviso: 0.8, dano: g.dano, clase: 'luz' }); }
  }
  if (J.t > 0) return QUIETO;
  if (J.fase === 'llama') {
    J.n++;
    if (J.n === 1 && E.enemigos.length < 5) E.cola.push('sombra', furia ? 'pug' : 'sombra');
    if (J.n % 2) abanico(E, g, h, R, furia ? 5 : 3, 0.3, { aviso: 0.9, dano: g.dano, clase: 'luz' });
    else R.rafaga(g, furia ? 16 : 12);
    J.t = furia ? 1.15 : 1.5;
    if (J.n >= 4) { J.n = 0; J.fase = 'brilla'; J.t = furia ? 3.6 : 3; R.hablar('refleja', 3); E.eventos.push({ tipo: 'espejo', x: g.x, z: g.z }); }
  } else if (J.fase === 'brilla') cansar(E, g, J, 'cuarteado', furia ? 4.4 : 5, 'abierta', R);
  else { J.fase = 'llama'; J.t = 0.9; }
  return QUIETO;
}

/** Quién mueve a cada jefe. */
export const JEFES = {
  guardian: avanzarGranOvillo, rama: avanzarRama, bruja: avanzarBruja, doble: avanzarDoble,
  puerta: avanzarPuertaJefe, caldero: avanzarCaldero, espejo: avanzarEspejo,
};
