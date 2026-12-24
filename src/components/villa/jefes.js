/**
 * Jefes con fases que se pueden leer: avisan, atacan y se cansan.
 *
 * Simulación pura. Cada jefe devuelve la velocidad que quiere llevar; el motor
 * lo mueve y revisa los choques.
 */

import { ARENA, clamp, corto } from './datos.js';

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
