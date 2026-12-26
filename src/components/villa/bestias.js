/**
 * Enemigos con maña propia: el que se esconde, el que tiende redes, la copia
 * de sombra y el cuervo. También los peligros del piso, que siempre avisan
 * antes de pegar. Simulación pura; `R` son las utilidades del motor.
 */

import { ARENA, HEROES, TIPOS, clamp, corto, rnd, TAU } from './datos.js';

// ── Peligros del piso ───────────────────────────────────────────────────────

/**
 * Un golpe avisado. `forma` 'circulo' (r) o 'linea' (dx, dz, largo, ancho).
 * Durante `aviso` segundos solo se pinta; luego pega una vez y se va.
 */
export function avisarPeligro(E, R, p) {
  const aviso = (p.aviso || 1) * (R.dif?.().aviso || 1);
  E.peligros.push({ id: R.nuevoId(), forma: 'circulo', r: 1.2, ancho: 0.5, dano: 14, clase: 'raiz', ...p, aviso, t: aviso });
}
/** ¿El punto está dentro del peligro? (`m` es el radio de quien lo pisa) */
export function dentroDePeligro(p, x, z, m = 0) {
  if (p.forma === 'circulo') return Math.hypot(x - p.x, z - p.z) < p.r + m;
  const k = clamp((x - p.x) * p.dx + (z - p.z) * p.dz, 0, p.largo);
  return Math.hypot(p.x + p.dx * k - x, p.z + p.dz * k - z) < p.ancho + m;
}
export function avanzarPeligros(E, dt, R) {
  for (let i = E.peligros.length - 1; i >= 0; i--) {
    const p = E.peligros[i];
    p.t -= dt;
    if (p.t > 0) continue;
    E.peligros.splice(i, 1);
    E.eventos.push({ tipo: 'golpepiso', ...p });
    E.sacudida = Math.max(E.sacudida, 0.3);
    for (const h of E.heroes) if (!h.caido && dentroDePeligro(p, h.x, h.z, HEROES[h.clave].radio * 0.6)) R.herir(h, p.dano);
  }
}

// ── Redes de estambre ───────────────────────────────────────────────────────

export const RED = { r: 1.25, vida: 7, lento: 0.45, tiros: 3, cae: 0.9 };

export function tenderRed(E, R, x, z) {
  E.trampas.push({ id: R.nuevoId(), x: clamp(x, -ARENA.x + 1, ARENA.x - 1), z: clamp(z, E.tope + 1, ARENA.z - 1), r: RED.r, vida: RED.vida, cae: RED.cae, tiros: RED.tiros });
}
export function avanzarTrampas(E, dt) {
  for (const h of E.heroes) h.pegado = false;
  for (let i = E.trampas.length - 1; i >= 0; i--) {
    const q = E.trampas[i];
    if (q.cae > 0) { q.cae -= dt; continue; }
    q.vida -= dt;
    if (q.vida <= 0 || q.tiros <= 0) { E.trampas.splice(i, 1); if (q.tiros <= 0) E.eventos.push({ tipo: 'redrota', x: q.x, z: q.z }); continue; }
    if (!q.bueno) for (const h of E.heroes) if (!h.caido && Math.hypot(h.x - q.x, h.z - q.z) < q.r) h.pegado = true;
  }
}
/** Disparar parado sobre una red la va rompiendo. */
export function romperRed(E, h) {
  for (const q of E.trampas) if (!q.bueno && q.cae <= 0 && Math.hypot(h.x - q.x, h.z - q.z) < q.r) q.tiros--;
}

// ── Cómo se mueve cada uno ──────────────────────────────────────────────────

/** Quieto como un arbusto hasta que alguien se acerca (o se cansa de esperar). */
function acechar(E, g, dt, h, d) {
  if (g.oculto === undefined) { g.oculto = true; g.espera = rnd(5, 9); }
  if (!g.oculto) return null;
  g.espera -= dt;
  if (d < TIPOS.acechador.acecha || g.espera <= 0 || g.hp < g.hpMax) {
    g.oculto = false;
    Object.assign(g.embiste, { fase: 'carga', t: 0.6 });
    g.cargando = 1;
    g.aplaste.vel += 14;
    E.eventos.push({ tipo: 'brinco', x: g.x, z: g.z });
    return null;
  }
  return { vx: 0, vz: 0 };
}

/** Al primer golpe y a media vida se deshace y sale por otro lado. */
function brincarSombra(E, g, h, R) {
  const toca = g.hp < g.hpMax * 0.5 ? 2 : g.hp < g.hpMax ? 1 : 0;
  if (toca <= (g.saltos || 0)) return;
  g.saltos = toca;
  E.eventos.push({ tipo: 'niebla', x: g.x, z: g.z });
  for (let k = 0; k < 14; k++) {
    const a = rnd(0, TAU), r = rnd(2.4, 3.6);
    const x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r;
    if (Math.abs(x) > ARENA.x - 0.8 || z < E.tope + 0.8 || z > ARENA.z - 0.8 || R.choca(x, z, g.r + 0.1)) continue;
    g.x = x; g.z = z;
    break;
  }
  g.aturdida = 0.45;
  E.eventos.push({ tipo: 'niebla', x: g.x, z: g.z });
}

/** Da vueltas en lo alto, avisa con su sombra y se deja caer. */
function volar(E, g, dt, h, R) {
  const V = g.vuelo || (g.vuelo = { fase: 'ronda', t: rnd(1.4, 3), a: rnd(0, TAU), lado: g.id % 2 ? 1 : -1, dx: 0, dz: 0 });
  V.t -= dt;
  const v = g.vel;
  if (V.fase === 'ronda') {
    V.a += dt * 1.1 * V.lado;
    const tx = clamp(h.x + Math.cos(V.a) * 3.8, -ARENA.x + 0.6, ARENA.x - 0.6), tz = clamp(h.z + Math.sin(V.a) * 3.4, E.tope + 0.6, ARENA.z - 0.6);
    const dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz) || 1;
    if (V.t <= 0) {
      const ex = h.x - g.x, ez = h.z - g.z, e = Math.hypot(ex, ez) || 1;
      Object.assign(V, { fase: 'apunta', t: 0.62, dx: ex / e, dz: ez / e, largo: Math.min(9, e + 2.6) });
      avisarPeligro(E, R, { forma: 'linea', x: g.x, z: g.z, dx: V.dx, dz: V.dz, largo: V.largo, ancho: 0.34, aviso: 0.62, dano: 0, clase: 'picada' });
    }
    return { vx: (dx / d) * Math.min(v, d * 3), vz: (dz / d) * Math.min(v, d * 3) };
  }
  if (V.fase === 'apunta') {
    g.cargando = 1;
    if (V.t <= 0) { V.fase = 'picada'; V.t = V.largo / 11; g.cargando = 0; E.eventos.push({ tipo: 'embiste', x: g.x, z: g.z }); }
    return { vx: -V.dx * 0.8, vz: -V.dz * 0.8 };
  }
  if (V.t <= 0) { V.fase = 'ronda'; V.t = rnd(1.8, 3.2); V.lado *= -1; V.a = Math.atan2(g.z - h.z, g.x - h.x); }
  return { vx: V.dx * 11, vz: V.dz * 11 };
}

/** Velocidad que quiere llevar un enemigo con maña, o null si se mueve como los demás. */
export function manias(E, g, dt, h, d, R) {
  if (g.tipo === 'acechador') return acechar(E, g, dt, h, d);
  if (g.tipo === 'cuervo') return volar(E, g, dt, h, R);
  if (g.tipo === 'nudo') return { vx: 0, vz: 0 };
  if (g.tipo === 'sombra') {
    brincarSombra(E, g, h, R);
    if (g.aturdida > 0) { g.aturdida -= dt; return { vx: 0, vz: 0 }; }
    // Nunca viene de frente: se acerca en espiral.
    const a = Math.atan2(h.z - g.z, h.x - g.x) + clamp(d / 6, 0, 0.9) * (g.id % 2 ? 1 : -1);
    return { vx: Math.cos(a) * g.vel, vz: Math.sin(a) * g.vel };
  }
  return null;
}

export const miraA = (h, x, z, arco) => Math.abs(corto(Math.atan2(z - h.z, x - h.x) - h.angulo)) < arco;
