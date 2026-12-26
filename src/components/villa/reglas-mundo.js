/**
 * Lo que hace distinto a cada mundo: el objetivo de cada sala, el gato ladrón,
 * el rastro de migas con su pista y las habilidades propias de Matías y Gio.
 *
 * Simulación pura: cambia el estado `E` y avisa con eventos. No dibuja nada.
 * `R` son las utilidades que presta el motor (curar, soltar gatos, hablar…).
 */

import { ARENA, HEROES, TIPOS, MUNDOS, clamp, rnd, semilla, elegir, plantillaActo, TAU } from './datos.js';
import { SALAS, zonasDeSala } from './salas.js';
import { miraA } from './bestias.js';
import { PISTAS } from './guion.js';

const LADRON = { escapa: 24, suelta: 3 };
/** Matías: firme en su lugar afina la puntería y su lupa devuelve hilos. */
export const FOCO = { tarda: 1.7, dano: 0.5 };
export const LUPA = { alcance: 1.05, arco: 1.05, recarga: 2.4, espera: 0.35, dano: 22 };
/** Gio: corre dejando hilo; al frenar lo jala y junta a los gatos. */
export const HILO = { minimo: 3, alcance: 2.6, dura: 2.6, recarga: 4.5, bono: 1.35, lento: 0.45 };

/** Deja lista la sala: jefe, o la primera de sus tres partes. */
export function prepararReglas(E, R) {
  E.actos = E.esJefe ? null : SALAS[E.mundo][E.salaEnMundo - 1];
  E.zonas = E.actos ? zonasDeSala(E.actos.length) : [{ z0: -ARENA.z, z1: ARENA.z }];
  E.salaLista = false;
  E.objetivo = null;
  E.tope = -ARENA.z;
  E.peligros = [];
  E.trampas = [];
  limpiarActo(E);
  E.galletas = [];
  for (const h of E.heroes) { h.foco = 0; h.lupa = 0; h.hilo = []; h.corrido = 0; h.jalon = 0; h.pegado = false; }
  if (E.actos) abrirActo(E, R, 0);
}
function limpiarActo(E) { E.migas = []; E.pista = null; E.luces = []; E.circulo = null; }

/** Un lugar libre de obstáculos dentro de una parte de la sala. */
function lugarLibre(E, az, Z, r, otros = []) {
  let p = { x: 0, z: (Z.z0 + Z.z1) / 2 };
  for (let k = 0; k < 60; k++) {
    p = { x: (az() * 2 - 1) * (ARENA.x - r - 0.9), z: Z.z0 + r + 1.2 + az() * (Z.z1 - Z.z0 - r * 2 - 2.8) };
    if (!E.obstaculos.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < o.r + r) && !otros.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 3.1 - k * 0.03)) break;
  }
  return p;
}

/** Empieza una parte: sus gatos, sus cosas y lo que se dice. */
export function abrirActo(E, R, i) {
  const D = E.actos[i], Z = E.zonas[i], az = semilla(E.semilla * 3 + i * 41 + 1);
  E.acto = i;
  E.tope = Z.z0;
  limpiarActo(E);
  E.objetivo = { ...D, estado: 'luchando', reloj: 0 };
  E.cola = plantillaActo(E.mundo, D, i, E.fuerza ?? 0, R.dif());
  E.desdeSpawn = i ? 0.2 : 0;
  if (D.clave === 'ladron') E.cola.splice(1, 0, 'ladron');
  if (D.clave === 'campeon') E.cola.splice(1, 0, { tipo: D.campeon || elegir(['gordo', 'veloz', 'hechizado']), campeon: true });
  if (D.clave === 'nudos') {
    const puestos = [];
    for (let k = 0; k < D.n; k++) { const p = lugarLibre(E, az, Z, 0.9, puestos); puestos.push(p); E.cola.unshift({ tipo: 'nudo', ...p }); }
    E.objetivo.total = D.n;
    E.objetivo.reserva = Math.round(D.n * 2.5 * R.dif().cantidad);
  }
  if (D.clave === 'encender') for (let k = 0; k < D.n; k++) E.luces.push({ ...lugarLibre(E, az, Z, 0.8, E.luces), k: 0, hecha: false, cosa: D.cosa, tarda: 1.15 });
  if (D.clave === 'circulo') E.circulo = { ...lugarLibre(E, az, { z0: Z.z0 + 1.5, z1: Z.z1 - 1.5 }, 2.1), r: 2.7, quien: D.quien, t: 0, dura: D.dura, dentro: false };
  if (D.clave === 'migas' && PISTAS[E.mundo]) ponerMigas(E, az, Z);
  R.decir(D.dice);
  if (i) R.cartel('objetivo', D.titulo, D.texto);
  R.ensuciar();
}

function ponerMigas(E, az, Z) {
  // El rastro serpentea desde la entrada hasta la pista, esquivando obstáculos.
  const n = 15, lado = az() < 0.5 ? -1 : 1, largo = Z.z1 - Z.z0;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    const p = { x: Math.sin(k * Math.PI * 2.1) * 4.2 * lado * (1 - k) + (ARENA.x - 2) * k * k, z: Z.z1 - 1.6 - k * (largo - 3.2) };
    for (const ob of E.obstaculos) {
      const dx = p.x - ob.x, dz = p.z - ob.z, d = Math.hypot(dx, dz) || 0.01, min = ob.r + 0.6;
      if (d < min) { p.x = ob.x + (dx / d) * min; p.z = ob.z + (dz / d) * min; }
    }
    p.x = clamp(p.x, -ARENA.x + 0.6, ARENA.x - 0.6);
    E.migas.push({ ...p, comida: false });
  }
  E.pista = { x: ARENA.x - 2, z: Z.z0 + 1.6, hallada: false };
}

/** ¿Ya se cumplió lo de esta parte (además de liberar a los gatos)? */
function cumplido(E) {
  const O = E.objetivo;
  if (O.clave === 'migas') return !E.pista || E.pista.hallada;
  if (O.clave === 'encender') return E.luces.every((l) => l.hecha);
  if (O.clave === 'circulo') return E.circulo.t >= E.circulo.dura;
  return true;
}

const lucha = (E) => E.enemigos.filter((g) => !TIPOS[g.tipo].cosa).length;

/** Avanza la parte actual. Al cumplir la última deja `E.salaLista`. */
export function avanzarActo(E, dt, R) {
  if (!E.actos || E.salaLista || E.estadoSala !== 'luchando') return;
  const O = E.objetivo, dif = R.dif();
  if (O.estado === 'pasar') {
    const sig = E.zonas[E.acto + 1];
    if (E.heroes.some((h) => !h.caido && !h.ia && h.z < sig.z1 - 0.9)) abrirActo(E, R, E.acto + 1);
    return;
  }
  O.reloj += dt;
  if (O.clave === 'nudos') {
    // Mientras quede un nudo, de él siguen saliendo gatos.
    const nudos = E.enemigos.filter((g) => g.tipo === 'nudo' && !(g.aparece > 0));
    O.quedan = nudos.length + E.cola.filter((c) => c.tipo === 'nudo').length;
    O.sale = (O.sale ?? 3.4) - dt;
    if (nudos.length && O.sale <= 0 && O.reserva > 0 && lucha(E) < dif.simultaneos * 0.7) {
      O.sale = 3 * dif.ritmo * 2;
      O.reserva--;
      const n = elegir(nudos), a = rnd(0, TAU);
      n.aplaste.vel -= 12;
      E.cola.push({ tipo: elegir(O.tipos || MUNDOS[E.mundo].tipos), x: n.x + Math.cos(a) * 1.3, z: n.z + Math.sin(a) * 1.3 });
    }
  }
  if (O.clave === 'circulo') {
    const C = E.circulo;
    C.dentro = E.heroes.some((h) => !h.caido && !h.ia && Math.hypot(h.x - C.x, h.z - C.z) < C.r);
    const antes = Math.floor(C.t);
    // Pasado un buen rato el amigo termina solo, más despacio: la parte nunca es eterna.
    const paso = C.dentro ? dt : O.reloj > C.dura * 2 ? dt * 0.4 : 0;
    C.t = Math.min(C.dura, C.t + paso);
    if (Math.floor(C.t) !== antes) R.ensuciar();
    if (C.t < C.dura && E.cola.length < 2 && lucha(E) < dif.simultaneos * 0.5) E.cola.push(elegir(O.tipos || MUNDOS[E.mundo].tipos));
    if (C.t >= C.dura && !O.suelta) {
      // Terminó su tarea: la magia del amigo libera a los que quedaban.
      O.suelta = true;
      E.cola.length = 0;
      E.eventos.push({ tipo: 'amigo', x: C.x, z: C.z, quien: C.quien });
      if (O.cura) for (const h of E.heroes) R.curar(h, h.vidaMax * O.cura);
      R.liberarTodos(C.x, C.z);
    }
  }
  if (O.clave === 'encender') avanzarLuces(E, dt, R);
  buscarPerdidos(E, dt, R);
  if (E.cola.length || E.enemigos.length) { O.falta = 0; return; }
  if (!cumplido(E)) {
    // Ya no hay gatos pero falta el encargo: se recuerda, para que nadie crea que se trabó.
    O.falta = (O.falta || 0) + dt;
    if (O.falta > 1.2 && !O.recordado) { O.recordado = true; R.cartel('objetivo', '¡Ya casi! Falta algo', O.texto); }
    return;
  }

  // Parte cumplida.
  R.decir(O.fin);
  R.premioActo(E.acto);
  E.balas.length = 0;
  E.trampas.length = 0;
  if (E.acto >= E.actos.length - 1) { E.salaLista = true; return; }
  O.estado = 'pasar';
  const z = E.tope;
  E.tope = E.zonas[E.acto + 1].z0;
  E.eventos.push({ tipo: 'barrera', z });
  R.ensuciar();
}

/** Un gato que nadie ha podido tocar en un buen rato (tapado o muy lejos) reaparece cerca. */
const PERDIDO = 20;
function buscarPerdidos(E, dt, R) {
  for (const g of E.enemigos) {
    const T = TIPOS[g.tipo];
    // Los nudos no caminan: solo cuentan cuando ya casi no queda nadie.
    if (T.jefe || T.huye || g.aparece > 0 || g.oculto || (T.cosa && E.enemigos.length > 2)) continue;
    if (g.hpVisto !== g.hp) { g.hpVisto = g.hp; g.solo = 0; }
    g.solo += dt;
    if (g.solo < PERDIDO) continue;
    const h = E.heroes.find((o) => !o.caido && !o.ia) || E.heroes.find((o) => !o.caido);
    if (!h) return;
    for (let k = 0; k < 24; k++) {
      const a = rnd(0, TAU), x = h.x + Math.cos(a) * 4, z = h.z + Math.sin(a) * 4;
      if (Math.abs(x) > ARENA.x - 0.9 || z < E.tope + 0.9 || z > ARENA.z - 0.9 || R.choca(x, z, g.r + 0.2) || R.tapado(x, z, h.x, h.z)) continue;
      E.eventos.push({ tipo: 'niebla', x: g.x, z: g.z }, { tipo: 'niebla', x, z });
      g.x = x; g.z = z; g.solo = 0;
      break;
    }
  }
}

/** Hacia dónde ir ahora, para la flecha junto al héroe: { x, z, texto } o null. */
export function guiaSala(E, tapado = () => false) {
  const h = E.heroes.find((o) => !o.caido && !o.ia);
  if (!h) return null;
  const caido = E.heroes.find((o) => o.caido);
  if (caido) return { x: caido.x, z: caido.z, texto: `Levanta a ${HEROES[caido.clave].nombre}`, urge: true };
  if (E.estadoSala === 'puerta') return { x: 0, z: -ARENA.z - 1, texto: 'Por aquí' };
  if (E.estadoSala !== 'luchando' || !E.objetivo) return null;
  const O = E.objetivo;
  if (O.estado === 'pasar') return { x: 0, z: E.zonas[E.acto + 1].z1 - 1.5, texto: 'Por aquí' };
  const cerca = (L) => L.reduce((m, o) => (!m || Math.hypot(o.x - h.x, o.z - h.z) < Math.hypot(m.x - h.x, m.z - h.z) ? o : m), null);
  if (O.clave === 'circulo' && E.circulo.t < E.circulo.dura) return E.circulo.dentro ? null : { x: E.circulo.x, z: E.circulo.z, texto: 'Al círculo' };
  const gatos = E.enemigos.filter((g) => !(g.aparece > 0));
  if (gatos.length > 2 || E.cola.length) return null;
  if (O.clave === 'encender' && !cumplido(E)) { const l = cerca(E.luces.filter((q) => !q.hecha)); return { x: l.x, z: l.z, texto: 'Enciende esto' }; }
  if (O.clave === 'migas' && !cumplido(E)) { const m = E.migas.find((q) => !q.comida) || E.pista; return { x: m.x, z: m.z, texto: m === E.pista ? 'La pista' : 'Sigue las migas' }; }
  const g = cerca(gatos);
  return g && (Math.hypot(g.x - h.x, g.z - h.z) > 7 || tapado(h, g)) ? { x: g.x, z: g.z, texto: g.tipo === 'nudo' ? 'Falta un nudo' : 'Falta un gato' } : null;
}

/** Puntos que se encienden al quedarse cerca. También los usan dos jefes. */
export function avanzarLuces(E, dt, R) {
  for (const l of E.luces) {
    if (l.hecha) continue;
    const cerca = E.heroes.some((h) => !h.caido && Math.hypot(h.x - l.x, h.z - l.z) < 1.25);
    l.k = clamp(l.k + (cerca ? dt / l.tarda : -dt * 0.4), 0, 1);
    if (l.k >= 1) {
      l.hecha = true;
      E.puntos += 10;
      E.eventos.push({ tipo: 'enciende', x: l.x, z: l.z, cosa: l.cosa, k: E.luces.filter((o) => o.hecha).length / E.luces.length });
      R.ensuciar();
    }
  }
}

const COSAS = { farol: 'Faroles', hongo: 'Hongos', vela: 'Velas', runa: 'Runas', ancla: 'Puntos tejidos' };

/** Texto corto del objetivo para el HUD. */
export function progresoObjetivo(E) {
  const O = E.objetivo;
  const luces = () => `${COSAS[E.luces[0].cosa]} ${E.luces.filter((l) => l.hecha).length} de ${E.luces.length}`;
  if (E.esJefe) return E.luces?.length ? luces() : 'Libera al jefe';
  if (!O) return 'Libera a los gatos';
  if (O.estado === 'pasar') return 'Sigan adelante';
  if (O.clave === 'ladron') {
    const l = E.enemigos.find((g) => g.tipo === 'ladron');
    if (l) return `Atrapa al ladrón · ${Math.max(0, Math.ceil(l.escapa ?? LADRON.escapa))} s`;
    if (O.hecho) return O.hecho === 'bien' ? 'Galletas a salvo' : 'El ladrón escapó';
  }
  if (O.clave === 'migas' && E.pista) return E.pista.hallada ? 'Pista encontrada' : `Migas ${E.migas.filter((m) => m.comida).length} de ${E.migas.length}`;
  if (O.clave === 'encender' && !cumplido(E)) return luces();
  if (O.clave === 'nudos' && O.quedan) return `Nudos por cortar: ${O.quedan}`;
  if (O.clave === 'circulo' && E.circulo.t < E.circulo.dura) return `${E.circulo.dentro ? 'Aguanten' : 'Vuelvan al círculo'} · ${Math.ceil(E.circulo.dura - E.circulo.t)} s`;
  return O.clave === 'liberar' || O.clave === 'campeon' ? O.titulo : 'Libera a los que faltan';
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
    if (!miraA(h, b.x, b.z, LUPA.arco)) continue;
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
  const presos = E.enemigos.filter((g) => g.aparece <= 0 && !TIPOS[g.tipo].jefe && !TIPOS[g.tipo].fijo && !g.oculto
    && h.hilo.some((p) => Math.hypot(p.x - g.x, p.z - g.z) < HILO.alcance));
  if (!presos.length) return;
  presos.forEach((g, i) => {
    const a = (i / presos.length) * TAU, r = presos.length > 1 ? 0.45 + presos.length * 0.09 : 0;
    g.jx = clamp(cx + Math.cos(a) * r, -ARENA.x + 1, ARENA.x - 1);
    g.jz = clamp(cz + Math.sin(a) * r, E.tope + 1, ARENA.z - 1);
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
  const px = Math.max(0, Math.abs(g.x) - (ARENA.x - 2)) / 2, zc = (E.tope + ARENA.z) / 2, mz = (ARENA.z - E.tope) / 2, pz = Math.max(0, Math.abs(g.z - zc) - (mz - 2.4)) / 2.4;
  vx -= Math.sign(g.x) * px * 1.9; vz -= Math.sign(g.z - zc) * pz * 1.9;
  vx += -Math.sign(g.z - zc || 1) * pz * 1.3 * (g.id % 2 ? 1 : -1);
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
      q.z = clamp(q.z + q.vz * dt, E.tope + 0.4, ARENA.z - 0.4);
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

  if (E.esJefe && E.luces.length) avanzarLuces(E, dt, R);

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
