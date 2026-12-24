/**
 * Animación de personajes: cómo se mueve cada cuerpo, sin saber nada del juego.
 *
 * Recibe un modelo de modelos.js y una pose (velocidad, muelles, emoción) y
 * coloca sus partes. La usan el combate (escena.js) y el pueblo (aldea-escena.js).
 *
 * Tres reglas: todo golpe tiene preparación, golpe y regreso; al aplastarse un
 * cuerpo se ensancha (no pierde volumen); y un pug no se mueve como un gato.
 */

import { clamp, TAU } from './datos.js';

const suave = (k) => { const x = clamp(k, 0, 1); return x * x * (3 - 2 * x); };

/** De 0 a 1 de golpe y regreso con un rebote pequeño. `k` va de 0 a 1. */
function latigazo(k) {
  if (k <= 0 || k >= 1) return 0;
  if (k < 0.2) return Math.sin((k / 0.2) * Math.PI * 0.5);
  const e = (k - 0.2) / 0.8;
  return (1 - e) * (1 - e) * Math.cos(e * 5.5);
}

/** Cara: qué ojos se ven, cuánto se abren y qué dicen las cejas (−1 preocupado … 1 enojado). */
export function gesticular(P, { ojos = 'abierto', parpado = 1, ceja = 0, alza = 0, boca = 0 } = {}) {
  for (const o of P.ojos) {
    const U = o.userData;
    if (!U.abierto) continue;
    U.abierto.visible = ojos === 'abierto';
    U.feliz.visible = ojos === 'feliz';
    U.apretado.visible = ojos === 'apretado';
    // El párpado baja de verdad: abierto queda atrás, cerrado cubre el ojo.
    const cierra = clamp(1 - parpado, 0, 1) + Math.max(0, ceja) * 0.22;
    U.parpado.visible = ojos === 'abierto';
    U.parpado.rotation.x = -1.05 + cierra * 2.1;
    U.parpado.rotation.z = -U.lado * ceja * 0.28;
  }
  for (const c of P.cejas) {
    c.rotation.z = c.userData.lado * ceja * 0.5;
    c.position.y = c.userData.y + alza * 0.035 - Math.max(0, ceja) * 0.02;
  }
  if (P.boca) {
    P.boca.visible = boca > 0.06;
    P.boca.scale.y = 0.015 + boca * 0.075;
  }
}

/** Pose de un personaje de cuatro patas. */
export function posar(m, a) {
  const U = m.userData;
  const P = U.partes;
  const C = P.cuerpo;
  const gato = U.especie === 'gato';
  if (U.base === undefined) { U.base = C.scale.x; U.t = a.t; U.sentado = 0; U.marcha = 0; }
  const dt = clamp(a.t - U.t, 0, 0.1);
  U.t = a.t;

  // Arrancar y frenar toma un instante: nada salta de una pose a otra.
  U.marcha += ((a.moviendo ? 1 : 0) - U.marcha) * Math.min(1, dt * 14);
  U.sentado += ((a.tranquilo && !a.moviendo ? 1 : 0) - U.sentado) * Math.min(1, dt * 7);
  const mov = U.marcha, quieto = 1 - mov, sent = suave(U.sentado);
  const s = Math.sin(a.andar), c = Math.cos(a.andar);

  const atk = a.ataque || 0;
  const golpe = latigazo(1 - atk);
  const carga = a.moviendo ? 0 : a.carga || 0;
  const dolor = a.golpe || 0;
  const respira = Math.sin(a.t * 2.6 + (a.desfase || 0));

  // ── Cuerpo ──
  let y = 0, z = 0, rx = 0, ry = 0, rz = a.inclina || 0;
  let alto = 1 + clamp(a.estira * 0.12, -0.28, 0.32) - a.agacho * 0.13 + respira * 0.014 * quieto;
  let largo = 1;
  if (gato) {
    // Galope: el lomo se arquea y se estira, y el cuerpo cabecea.
    y += mov * Math.max(0, s) * 0.13;
    rx += mov * (0.05 + c * 0.13);
    largo += mov * c * 0.1;
    alto -= mov * Math.max(0, -s) * 0.09;
  } else {
    // Pug: trotecito corto, bamboleo de lado a lado y panza que rebota.
    y += mov * Math.abs(s) * 0.09;
    rz += mov * s * 0.1;
    ry += mov * c * 0.07;
    rx += mov * 0.09;
    alto += mov * (Math.abs(s) - 0.55) * 0.13;
  }
  y += a.salto || 0;

  // Ataque: se echa atrás, se lanza y regresa.
  z += -carga * 0.12 + golpe * (gato ? 0.13 : 0.2);
  rx += carga * (gato ? 0.1 : -0.1) + golpe * (gato ? 0.06 : 0.14);
  ry += gato ? carga * 0.3 - golpe * 0.5 : 0;
  // Golpe recibido: se encoge hacia atrás.
  z -= dolor * 0.16;
  rx -= dolor * 0.22;

  // Sentado: levanta el pecho y dobla las patas de atrás.
  rx -= sent * 0.42;
  y += sent * 0.03;

  C.position.set(0, y, z);
  C.rotation.set(rx, ry, rz);
  const ancho = 1 / Math.sqrt(Math.max(0.5, alto));
  C.scale.set(U.base * ancho, U.base * alto, U.base * ancho * largo);

  // ── Patas: 0 y 1 delanteras, 2 y 3 traseras ──
  P.patas.forEach((pt, i) => {
    const delante = i < 2;
    let fase;
    if (gato) fase = (delante ? 0 : Math.PI * 0.9) + (i % 2) * 0.45;
    else fase = i === 0 || i === 3 ? 0 : Math.PI;
    const w = Math.sin(a.andar + fase);
    pt.rotation.set(mov * w * (gato ? 1.05 : 0.85) + (delante ? sent * 0.42 : -sent * 1.05) - rx * 0.4 * quieto * (1 - sent), 0, 0);
    // Al ir hacia delante la pata se recoge; al apoyar se estira.
    pt.scale.y = 1 - mov * Math.max(0, Math.cos(a.andar + fase)) * 0.32 + (delante ? sent * 0.32 : -sent * 0.25);
  });
  if (gato && (carga > 0 || golpe !== 0)) {
    const pata = P.patas[1];
    pata.rotation.x = -1.9 * carga - 2.5 * Math.max(0, golpe);
    pata.rotation.z = 0.5 * carga - 0.9 * golpe;
    pata.scale.y = 1 + 0.45 * Math.max(0, golpe);
  }

  // ── Cabeza: va un poco tarde y conserva el nivel, como la de un animal ──
  const K = P.cabeza;
  if (K) {
    const k0 = U.k0 ?? (U.k0 = { y: K.position.y, z: K.position.z });
    const mira = Math.sin(a.t * 0.9 + (a.desfase || 0) * 2) * 0.22 * sent;
    K.rotation.x = -rx * 0.55 + respira * 0.025 * quieto + (gato ? 0 : carga * 0.32 - golpe * 0.5) - dolor * 0.35;
    K.rotation.y = -ry * 0.6 + mira;
    K.rotation.z = -rz * 0.5 + Math.sin(a.t * 1.1 + (a.desfase || 0)) * 0.04 * quieto + mira * 0.4;
    K.position.y = k0.y + mov * (gato ? -Math.max(0, s) * 0.03 : Math.abs(Math.sin(a.andar - 0.6)) * 0.035) - carga * 0.05;
    K.position.z = k0.z + (gato ? golpe * 0.04 : golpe * 0.12) - carga * 0.04;
  }
  const miedo = dolor * 0.8;
  if (P.orejaI) P.orejaI.rotation.x = clamp(a.orejaI, -0.9, 0.9) * 0.7 - miedo - carga * 0.25;
  if (P.orejaD) P.orejaD.rotation.x = clamp(a.orejaD, -0.9, 0.9) * 0.7 - miedo - carga * 0.25;

  // ── Cola ──
  if (P.cola.length === 1) {
    P.cola[0].rotation.y = a.cola * 0.7;
    P.cola[0].rotation.z = a.cola * 0.25;
  } else {
    P.cola.forEach((seg, i) => {
      if (i === 0) { seg.rotation.z = a.cola * 0.35; return; }
      // Al correr la cola se tiende hacia atrás y ondula; quieta, se mece.
      seg.rotation.z = Math.sin(a.t * (3 + mov * 7) - i * 0.75) * (0.13 + mov * 0.1);
      seg.rotation.x = 0.24 - mov * 0.2 + Math.sin(a.t * 2 - i * 0.6) * 0.06 + sent * 0.1;
    });
  }

  // ── Cara ──
  const ladra = Math.max(0, golpe);
  if (P.lengua) {
    P.lengua.visible = !dolor && (mov > 0.4 || !!a.feliz || ladra > 0.2 || sent > 0.6);
    P.lengua.scale.y = 0.02 * (1 + ladra * 2.5);
    P.lengua.rotation.x = 0.35 + Math.sin(a.t * 11) * 0.18;
  }
  const guino = (a.t + (a.desfase || 0)) % 3.6 < 0.13 ? 0.12 : 1;
  const enojo = U.hechizado ? 1 : 0;
  gesticular(P, a.mareado || dolor > 0.35 ? { ojos: 'apretado', ceja: -0.8, boca: dolor }
    : a.contento ? { ojos: 'feliz', alza: 1, boca: 0.6 }
      : {
        parpado: Math.min(guino, 1 - carga * 0.35),
        ceja: Math.max(enojo, carga, ladra) - (enojo ? 0 : sent * 0.2),
        alza: a.feliz ? 0.7 : 0,
        boca: ladra + (a.feliz ? 0.35 : 0),
      });

  if (P.extra.capa) {
    P.extra.capa.rotation.x = -mov * 0.2 - Math.abs(s) * 0.1 * mov + golpe * 0.25 - carga * 0.1;
    P.extra.capa.rotation.z = -rz * 0.8;
  }
  if (P.extra.bufanda) P.extra.bufanda.rotation.set(-mov * 0.35, Math.sin(a.t * (4 + mov * 9)) * (0.12 + mov * 0.25), 0);
}

/**
 * Desenredo: lo que pasa cuando un gato queda libre. `k` va de 0 a 1.
 * El estambre aprieta, el gato gira como trompo, el hilo sale volando y el
 * pelo recupera su color. Se llama después de `posar`.
 */
export function desenredar(m, k) {
  const U = m.userData;
  const P = U.partes;
  const aprieta = suave(k / 0.28);
  const suelta = suave((k - 0.28) / 0.72);
  // Tres vueltas que arrancan despacio y frenan solas.
  P.cuerpo.rotation.y = suave(k) * TAU * 3;
  const y = 1 - aprieta * 0.24 * (1 - suelta) + Math.sin(suelta * Math.PI) * 0.3;
  P.cuerpo.scale.y *= y;
  P.cuerpo.scale.x *= 2 - y > 0 ? 1 / Math.sqrt(y) : 1;
  P.cuerpo.scale.z *= 1 / Math.sqrt(y);
  P.cuerpo.position.y += Math.sin(suelta * Math.PI) * 0.55;
  P.hilos.forEach((h, i) => {
    if (!h.userData.s0) h.userData.s0 = h.scale.clone();
    h.visible = k < 0.98;
    h.scale.copy(h.userData.s0).multiplyScalar(1 - aprieta * 0.1 + suelta * (1.6 + i * 0.5));
    h.rotation.y += 0.3 + i * 0.1;
    h.position.y = 0.42 + suelta * (0.25 + i * 0.22);
    h.material.opacity = 1 - suelta;
  });
  // El color vuelve del púrpura al natural.
  const tinte = suelta;
  for (const mat of U.mats) {
    if (!mat.vertexColors) continue;
    mat.color.setRGB(0.5 + 0.5 * tinte, 0.36 + 0.64 * tinte, 0.72 + 0.28 * tinte);
  }
  gesticular(P, k < 0.6 ? { ojos: 'apretado', ceja: -0.6 } : { ojos: 'feliz', alza: 1, boca: 0.8 });
}
