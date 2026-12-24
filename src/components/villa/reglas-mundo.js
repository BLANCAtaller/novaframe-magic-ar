/**
 * Lo que hace distinto a cada mundo: el objetivo de cada sala, el gato ladrón,
 * el rastro de migas con su pista y las habilidades propias de Matías y Gio.
 *
 * Simulación pura: cambia el estado `E` y avisa con eventos. No dibuja nada.
 * `R` son las utilidades que presta el motor (curar, soltar gatos, hablar…).
 */

import { ARENA, HEROES, TIPOS, clamp, corto, rnd, semilla, TAU } from './datos.js';
import { PISTAS } from './guion.js';

/** Objetivo por sala normal de cada mundo. Sin entrada: liberar a todos. */
const OBJETIVOS = [
  [
    { clave: 'liberar', titulo: 'Libera la plaza', texto: 'Quieto disparas; corriendo esquivas' },
    { clave: 'ladron', titulo: '¡Atrapa al ladrón!', texto: 'Libera al gato de la canasta antes de que escape' },
    { clave: 'migas', titulo: 'Sigue las migas', texto: 'Pisa el rastro: lleva a una pista' },
  ],
];

const LADRON = { escapa: 24, suelta: 3 };
/** Matías: firme en su lugar afina la puntería y su lupa devuelve hilos. */
export const FOCO = { tarda: 1.7, dano: 0.5 };
export const LUPA = { alcance: 1.05, arco: 1.05, recarga: 2.4, espera: 0.35, dano: 22 };
/** Gio: corre dejando hilo; al frenar lo jala y junta a los gatos. */
export const HILO = { minimo: 3, alcance: 2.6, dura: 2.6, recarga: 4.5, bono: 1.35, lento: 0.45 };

export function prepararReglas(E, R) {
  const O = E.esJefe ? null : OBJETIVOS[E.mundo]?.[E.salaEnMundo - 1];
  E.objetivo = O ? { ...O } : null;
  E.migas = [];
  E.galletas = [];
  E.pista = null;
  for (const h of E.heroes) { h.foco = 0; h.lupa = 0; h.hilo = []; h.corrido = 0; h.jalon = 0; }

  if (O?.clave === 'ladron') E.cola.splice(1, 0, 'ladron');
  if (O?.clave === 'migas' && PISTAS[E.mundo]) {
    // El rastro serpentea desde la entrada hasta la banca, esquivando macetas.
    const az = semilla(E.semilla * 3 + 1);
    const n = 15, lado = az() < 0.5 ? -1 : 1;
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1);
      const p = {
        x: Math.sin(k * Math.PI * 2.1) * 3.6 * lado * (1 - k) + (ARENA.x - 2) * k * k,
        z: ARENA.z - 3.4 - k * (ARENA.z * 2 - 5),
      };
      for (const ob of E.obstaculos) {
        const dx = p.x - ob.x, dz = p.z - ob.z, d = Math.hypot(dx, dz) || 0.01, min = ob.r + 0.6;
        if (d < min) { p.x = ob.x + (dx / d) * min; p.z = ob.z + (dz / d) * min; }
      }
      E.migas.push({ ...p, comida: false });
    }
    E.pista = { x: ARENA.x - 2, z: -ARENA.z + 1.5, hallada: false };
  }
}

/** Texto corto del objetivo para el HUD. */
export function progresoObjetivo(E) {
  const O = E.objetivo;
  if (E.esJefe) return 'Libera al jefe';
  if (!O) return 'Libera a los gatos';
  if (O.clave === 'ladron') {
    const l = E.enemigos.find((g) => g.tipo === 'ladron');
    if (l) return `Atrapa al ladrón · ${Math.max(0, Math.ceil(l.escapa))} s`;
    if (O.hecho) return O.hecho === 'bien' ? 'Galletas a salvo' : 'El ladrón escapó';
  }
  if (O.clave === 'migas') return E.pista?.hallada ? 'Pista encontrada' : `Migas ${E.migas.filter((m) => m.comida).length} de ${E.migas.length}`;
  return O.titulo;
}

// ── Héroes ──────────────────────────────────────────────────────────────────

/** Bono de daño de un héroe contra un gato. */
export function bonoDano(E, clave, g) {
  const h = E.heroes.find((o) => o.clave === clave);
  let k = 1;
  if (clave === 'matias' && h) k += h.foco * FOCO.dano;
  if (g.enredado > 0 && clave === 'matias') k *= HILO.bono;
  if (E.bonos?.manada) {
    const [a, b] = E.heroes;
    if (a && b && !a.caido && !b.caido && Math.hypot(a.x - b.x, a.z - b.z) < 3.4) k *= 1 + E.bonos.manada;
  }
  return k * (g.debil || 1);
}

export function avanzarHabilidades(E, dt, R) {
  for (const h of E.heroes) {
    if (h.caido) { h.foco = 0; h.hilo.length = 0; h.corrido = 0; continue; }
    if (h.clave === 'matias') {
      h.foco = h.moviendo ? Math.max(0, h.foco - dt * 5) : Math.min(1, h.foco + (dt * (E.bonos?.foco || 1)) / FOCO.tarda);
      h.lupa = Math.max(0, h.lupa - dt);
      if (!h.moviendo && h.lupa <= 0 && h.foco > LUPA.espera / FOCO.tarda) usarLupa(E, h, R);
    } else {
      h.jalon = Math.max(0, h.jalon - dt);
      if (h.moviendo && h.jalon <= 0) {
        const u = h.hilo[h.hilo.length - 1];
        const d = u ? Math.hypot(h.x - u.x, h.z - u.z) : 1;
        if (d > 0.3) {
          h.hilo.push({ x: h.x, z: h.z });
          h.corrido += u ? d : 0;
          if (h.hilo.length > 26) h.hilo.shift();
        }
      } else if (h.hilo.length) {
        if (h.corrido >= HILO.minimo && E.enemigos.length) jalarHilo(E, h, R);
        h.hilo.length = 0;
        h.corrido = 0;
      }
    }
  }
  for (const g of E.enemigos) {
    if (!(g.enredado > 0)) continue;
    g.enredado -= dt;
    if (g.tiron > 0) {
      // Se deslizan hacia el centro del hilo durante el tirón.
      g.tiron -= dt;
      const k = Math.min(1, dt * 7);
      g.x += (g.jx - g.x) * k; g.z += (g.jz - g.z) * k;
    }
  }
}

function usarLupa(E, h, R) {
  for (let i = E.balas.length - 1; i >= 0; i--) {
    const b = E.balas[i];
    if (Math.hypot(b.x - h.x, b.z - h.z) > LUPA.alcance + b.r) continue;
    if (Math.abs(corto(Math.atan2(b.z - h.z, b.x - h.x) - h.angulo)) > LUPA.arco) continue;
    E.balas.splice(i, 1);
    const a = h.angulo, v = HEROES.matias.velProyectil * 1.1;
    E.disparos.push({
      id: R.nuevoId(), tipo: 'estambre', x: h.x + Math.cos(a) * 0.9, z: h.z + Math.sin(a) * 0.9,
      vx: Math.cos(a) * v, vz: Math.sin(a) * v, dano: LUPA.dano * (E.bonos?.lupa || 1), perfora: 1, rebotes: 0, tocados: [], vida: 2.2, giro: 0, super: true, heroe: 'matias',
    });
    h.lupa = LUPA.recarga / (E.bonos?.lupa || 1);
    E.eventos.push({ tipo: 'lupa', x: h.x + Math.cos(a) * 0.8, z: h.z + Math.sin(a) * 0.8, a });
    R.congelar(0.07);
    R.hablar('lupa', 1);
    return;
  }
}

function jalarHilo(E, h, R) {
  // Centro del recorrido: ahí se amontonan los gatos que tocó o casi tocó.
  const cx = h.hilo.reduce((s, p) => s + p.x, 0) / h.hilo.length;
  const cz = h.hilo.reduce((s, p) => s + p.z, 0) / h.hilo.length;
  const presos = E.enemigos.filter((g) => g.aparece <= 0 && !TIPOS[g.tipo].jefe
    && h.hilo.some((p) => Math.hypot(p.x - g.x, p.z - g.z) < HILO.alcance));
  if (!presos.length) return;
  presos.forEach((g, i) => {
    const a = (i / presos.length) * TAU, r = presos.length > 1 ? 0.45 + presos.length * 0.09 : 0;
    g.jx = clamp(cx + Math.cos(a) * r, -ARENA.x + 1, ARENA.x - 1);
    g.jz = clamp(cz + Math.sin(a) * r, -ARENA.z + 1, ARENA.z - 1);
    g.tiron = 0.35;
    g.enredado = HILO.dura * (E.bonos?.hiloDura || 1);
    if (g.embiste) Object.assign(g.embiste, { fase: 'anda', reloj: 1.2 });
    g.cargando = 0;
  });
  h.jalon = HILO.recarga / (E.bonos?.hiloPrisa || 1);
  h.rig.estira.vel += 14;
  h.ataque = 1;
  E.eventos.push({ tipo: 'hilo', x: cx, z: cz, puntos: h.hilo.map((p) => ({ ...p })), presos: presos.length });
  E.sacudida = Math.max(E.sacudida, 0.2);
  if (presos.length > 1) R.hablar('hilo', 1);
}

// ── Mundo ───────────────────────────────────────────────────────────────────

/** El ladrón huye del héroe más cercano sin quedarse atorado en las esquinas. */
export function avanzarLadron(E, g, dt, h, R) {
  g.escapa = (g.escapa ?? LADRON.escapa) - dt;
  let vx = 0, vz = 0;
  if (h) {
    const dx = g.x - h.x, dz = g.z - h.z, d = Math.hypot(dx, dz) || 1;
    if (d < 5.2) { vx = dx / d; vz = dz / d; }
    else { g.vaga = (g.vaga || 0) + dt; vx = Math.cos(g.vaga * 1.3) * 0.5; vz = Math.sin(g.vaga * 0.9) * 0.5; }
  }
  // Las paredes empujan hacia dentro y un poco de lado: corre en círculos.
  const px = Math.max(0, Math.abs(g.x) - (ARENA.x - 2)) / 2, pz = Math.max(0, Math.abs(g.z) - (ARENA.z - 2.4)) / 2.4;
  vx -= Math.sign(g.x) * px * 1.9; vz -= Math.sign(g.z) * pz * 1.9;
  vx += -Math.sign(g.z || 1) * pz * 1.3 * (g.id % 2 ? 1 : -1);
  vz += Math.sign(g.x || 1) * px * 1.3 * (g.id % 2 ? 1 : -1);
  const m = Math.hypot(vx, vz) || 1;
  const v = Math.min(1, m) * g.vel;
  if (g.escapa <= 0) {
    E.enemigos.splice(E.enemigos.indexOf(g), 1);
    E.eventos.push({ tipo: 'escapo', x: g.x, z: g.z });
    if (E.objetivo) E.objetivo.hecho = 'mal';
    R.hablar('ladron-escapo');
    R.ensuciar();
    return null;
  }
  return { vx: (vx / m) * v, vz: (vz / m) * v };
}

/** Cada golpe le saca galletas; al liberarlo, caen todas. */
export function soltarGalletas(E, x, z, n) {
  for (let i = 0; i < n; i++) {
    const a = rnd(0, TAU), v = rnd(1.6, 3.4);
    E.galletas.push({ id: `g${E.reloj.toFixed(3)}-${E.galletas.length}-${i}`, x, z, y: 0.6, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(3, 5), vida: 12 });
  }
}

export function ladronTocado(E, g) {
  const nivel = Math.floor((1 - g.hp / g.hpMax) * (LADRON.suelta + 1));
  if (nivel > (g.tirado || 0)) { g.tirado = nivel; soltarGalletas(E, g.x, g.z, 1); }
}
export function ladronLibre(E, g, R) {
  soltarGalletas(E, g.x, g.z, 6);
  if (E.objetivo) E.objetivo.hecho = 'bien';
  R.hablar('ladron-libre');
}

export function avanzarMundo(E, dt, R) {
  // Galletas: saltan, caen y se van solas con quien pase cerca.
  for (let i = E.galletas.length - 1; i >= 0; i--) {
    const q = E.galletas[i];
    q.vida -= dt;
    if (q.y > 0 || q.vy > 0) {
      q.vy -= 14 * dt; q.y = Math.max(0, q.y + q.vy * dt);
      q.x = clamp(q.x + q.vx * dt, -ARENA.x + 0.4, ARENA.x - 0.4);
      q.z = clamp(q.z + q.vz * dt, -ARENA.z + 0.4, ARENA.z - 0.4);
      if (q.y === 0) q.vy = q.vy < -2.5 ? -q.vy * 0.4 : 0;
    }
    let cerca = null, dm = 2.1;
    for (const h of E.heroes) { const d = Math.hypot(h.x - q.x, h.z - q.z); if (!h.caido && d < dm) { dm = d; cerca = h; } }
    if (cerca && q.vida < 11.4) {
      const k = Math.min(1, dt * (12 - dm * 3));
      q.x += (cerca.x - q.x) * k; q.z += (cerca.z - q.z) * k;
      if (dm < 0.7) {
        E.galletas.splice(i, 1);
        E.puntos += 5;
        R.curar(cerca, 4);
        E.eventos.push({ tipo: 'galleta', x: cerca.x, z: cerca.z });
        R.ensuciar();
        continue;
      }
    }
    if (q.vida <= 0) E.galletas.splice(i, 1);
  }

  // Migas: se siguen en orden (se perdona saltarse alguna).
  if (E.migas.length && !E.pista.hallada) {
    const sig = E.migas.findIndex((m) => !m.comida);
    for (let i = Math.max(0, sig); i < Math.min(E.migas.length, sig + 4) && sig >= 0; i++) {
      if (!E.heroes.some((h) => !h.caido && !h.ia && Math.hypot(h.x - E.migas[i].x, h.z - E.migas[i].z) < 0.95)) continue;
      for (let k = sig; k <= i; k++) {
        E.migas[k].comida = true;
        E.puntos += 2;
        E.eventos.push({ tipo: 'miga', x: E.migas[k].x, z: E.migas[k].z, k: k / E.migas.length });
      }
      R.ensuciar();
      break;
    }
    const todas = E.migas.every((m) => m.comida);
    if (todas && E.heroes.some((h) => !h.caido && Math.hypot(h.x - E.pista.x, h.z - E.pista.z) < 1.5)) {
      E.pista.hallada = true;
      E.puntos += 50;
      E.eventos.push({ tipo: 'pista', x: E.pista.x, z: E.pista.z });
      R.pista(E.mundo);
    }
  }
}
