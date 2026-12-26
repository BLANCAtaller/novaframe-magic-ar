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

/** Número de 0 a 1 que siempre sale igual para el mismo `n`. */
const azarFijo = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

/** La mirada: brinca de un punto a otro, como la de verdad. `a.miraX` y `a.miraY` la dirigen. */
function mirar(P, U, a, dt) {
  const t = a.t * 0.62 + (a.desfase || 0) * 5, n = Math.floor(t), libre = 1 - Math.min(1, (a.ataque || 0) * 3 + (a.carga || 0));
  // Dos de cada cinco veces regresa al frente.
  const suelto = azarFijo(n + 3) > 0.4 ? libre : 0;
  const x = clamp((a.miraX || 0) + (azarFijo(n) - 0.5) * 0.5 * suelto, -0.34, 0.34), y = clamp((a.miraY || 0) + (azarFijo(n + 9) - 0.5) * 0.26 * suelto, -0.2, 0.2);
  const G = U.gaze || (U.gaze = { x: 0, y: 0 }), k = Math.min(1, dt * 22);
  G.x += (x - G.x) * k; G.y += (y - G.y) * k;
  for (const o of P.ojos) if (o.userData.bola) o.userData.bola.rotation.set(-G.y, G.x, 0);
}

/** Gestos que acaban de empezar, para que el motor les ponga sonido: { cual, especie, x, z }. */
export const GESTOS_HECHOS = [];

// Ratitos de ocio: cada cual dura `DURA_GESTO` y sale cada `CADA_GESTO` segundos.
const CADA_GESTO = 6.4;
const DURA_GESTO = 2.3;
const GESTOS_PUG = ['ladea', 'olfatea', 'rasca', 'sacude', 'bosteza', 'ladea'];
const GESTOS_NUTRIA = ['ladea', 'olfatea', 'sacude', 'bosteza'];
const GESTOS_GATO = ['ladea', 'lame', 'estira', 'sacude', 'bosteza', 'lame'];

/** Qué gesto toca y cuánto pesa (entra y sale suave). `null` si anda ocupado. */
function gestoDeOcio(U, a, gato, dt) {
  const ocupado = a.moviendo || a.serio || a.mareado || a.contento || U.hechizado || (a.ataque || 0) > 0 || (a.carga || 0) > 0 || (a.golpe || 0) > 0.05 || (a.salto || 0) > 0.03 || (a.agacho || 0) > 0.2;
  U.ocio = clamp((U.ocio || 0) + (ocupado ? -dt * 9 : dt * 2.5), 0, 1);
  const t = a.t + (a.desfase || 0) * 3.7, n = Math.floor(t / CADA_GESTO), k = (t - n * CADA_GESTO - (CADA_GESTO - DURA_GESTO)) / DURA_GESTO;
  if (k <= 0 || U.ocio <= 0) return null;
  const lista = gato ? GESTOS_GATO : U.especie === 'nutria' ? GESTOS_NUTRIA : GESTOS_PUG;
  const cual = lista[Math.floor(azarFijo(n + (a.desfase || 0) * 13) * lista.length)];
  return { cual, k, w: suave(k / 0.16) * suave((1 - k) / 0.2) * U.ocio, lado: azarFijo(n + 40) > 0.5 ? 1 : -1 };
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
  const mov = U.marcha, quieto = 1 - mov, peso = U.peso || 0;
  const G = gestoDeOcio(U, a, gato, dt);
  if (!G) U.gestoYa = false;
  else if (!U.gestoYa && G.w > 0.3) { U.gestoYa = true; if (GESTOS_HECHOS.length < 12) GESTOS_HECHOS.push({ cual: G.cual, especie: U.especie, cachorro: U.base < 0.9, x: m.position.x, z: m.position.z }); }
  // Cada ataque sale del lado contrario al anterior.
  if ((a.ataque || 0) > (U.atk0 || 0) + 0.25) U.zurdo = !U.zurdo;
  U.atk0 = a.ataque || 0;
  const mano = U.zurdo ? -1 : 1, w = G ? G.w : 0, es = (n) => (G && G.cual === n ? w : 0);
  // Para rascarse y para lamerse la pata, primero se sienta.
  const sent = Math.max(suave(U.sentado), es('rasca') * 0.9, es('lame') * 0.9);
  const s = Math.sin(a.andar), c = Math.cos(a.andar);

  const atk = a.ataque || 0;
  const golpe = latigazo(1 - atk);
  const carga = a.moviendo ? 0 : a.carga || 0;
  const dolor = a.golpe || 0;
  // Entre más llenito, más hondo y despacio respira.
  const respira = Math.sin(a.t * (2.6 - peso * 0.7) + (a.desfase || 0));

  // ── Cuerpo ──
  let y = 0, z = 0, rx = 0, ry = 0, rz = a.inclina || 0;
  let alto = 1 + clamp(a.estira * 0.12, -0.28, 0.32) - a.agacho * 0.13 + respira * (0.014 + peso * 0.012) * quieto;
  let largo = 1;
  if (gato && peso < 0.4) {
    // Galope: el lomo se arquea y se estira, y el cuerpo cabecea.
    y += mov * Math.max(0, s) * 0.13;
    rx += mov * (0.05 + c * 0.13);
    largo += mov * c * 0.1;
    alto -= mov * Math.max(0, -s) * 0.09;
  } else {
    // Pug: trotecito corto, bamboleo de lado a lado y panza que rebota.
    y += mov * Math.abs(s) * (0.09 - peso * 0.035);
    rz += mov * s * (0.1 + peso * 0.055);
    ry += mov * c * 0.07;
    rx += mov * 0.09;
    alto += mov * (Math.abs(s) - 0.55) * 0.13;
  }
  y += a.salto || 0;
  // La panza llega tarde: rebota a cada paso y sigue temblando al frenar.
  if (a.moviendo) U.freno = 0; else U.freno = Math.min(3, (U.freno ?? 3) + dt);
  const gelatina = (mov * Math.sin(a.andar * 2 - 1.3) * 0.035 + (1 - mov) * Math.exp(-U.freno * 3.6) * Math.sin(U.freno * 21) * 0.09) * ((gato ? 0.35 : 0.6) + peso * 1.1);
  alto -= gelatina;
  // Quieto cambia el peso de una pata a otra.
  rz += quieto * (1 - sent) * Math.sin(a.t * 0.7 + (a.desfase || 0) * 2) * 0.022;
  // Gestos que mueven todo el cuerpo.
  const tiembla = Math.sin(a.t * 38);
  rz += es('sacude') * tiembla * 0.13 + es('rasca') * (0.16 + Math.sin(a.t * 30) * 0.02) * -(G?.lado || 0);
  ry += es('sacude') * Math.cos(a.t * 38) * 0.1;
  rx += es('olfatea') * 0.12 + es('estira') * 0.3 - es('bosteza') * 0.05;
  z -= es('estira') * 0.12;
  largo += es('estira') * 0.13;

  // Ataque: se echa atrás, se lanza y regresa.
  z += -carga * 0.12 + golpe * (gato ? 0.13 : 0.2);
  rx += carga * (gato ? 0.1 : -0.1) + golpe * (gato ? 0.06 : 0.14);
  ry += gato ? (carga * 0.3 - golpe * 0.5) * mano : 0;
  // El ladrido sale con un meneo: cada vez hacia un lado.
  rz += gato ? 0 : (golpe * 0.13 - carga * 0.05) * mano;
  // Golpe recibido: se encoge hacia atrás.
  z -= dolor * 0.16;
  rx -= dolor * 0.22;

  // Fiesta al despejar: dos brincos, el segundo con vuelta completa.
  const fk = a.fiesta > 0 ? clamp(1 - a.fiesta / 1.5, 0, 1) : 0, fiesta = fk > 0 && fk < 1;
  if (fiesta) {
    const brinco = Math.abs(Math.sin(fk * TAU)), aire = suave((fk - 0.5) / 0.5);
    y += brinco * (fk > 0.5 ? 0.62 : 0.34) * (1 - peso * 0.4);
    ry += aire * TAU * mano;
    alto += (brinco - 0.45) * 0.24;
    rx -= brinco * 0.18;
  }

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
  if (G && w > 0.01) {
    const atras = P.patas[G.lado > 0 ? 3 : 2], garra = P.patas[G.lado > 0 ? 1 : 0];
    if (G.cual === 'rasca') { atras.rotation.x = -1.05 - w * (0.75 + Math.sin(a.t * 30) * 0.35); atras.rotation.z = G.lado * w * 0.55; }
    if (G.cual === 'lame') { garra.rotation.x += -w * (1.75 + Math.sin(a.t * 8) * 0.12); garra.rotation.z = -G.lado * w * 0.35; garra.scale.y = 1 + w * 0.3; }
    if (G.cual === 'estira') for (const i of [0, 1]) { P.patas[i].rotation.x -= w * 0.75; P.patas[i].scale.y = 1 + w * 0.18; }
  }
  if (gato && (carga > 0 || golpe !== 0)) {
    const pata = P.patas[mano > 0 ? 1 : 0];
    pata.rotation.x = -1.9 * carga - 2.5 * Math.max(0, golpe);
    pata.rotation.z = (0.5 * carga - 0.9 * golpe) * mano;
    pata.scale.y = 1 + 0.45 * Math.max(0, golpe);
  }

  // ── Cabeza: va un poco tarde y conserva el nivel, como la de un animal ──
  const K = P.cabeza;
  if (K) {
    const k0 = U.k0 ?? (U.k0 = { y: K.position.y, z: K.position.z, s: K.scale.x });
    const mira = Math.sin(a.t * 0.9 + (a.desfase || 0) * 2) * 0.22 * sent;
    K.rotation.x = -rx * 0.55 + respira * 0.025 * quieto + (gato ? 0 : carga * 0.42 - golpe * 0.6) - dolor * 0.35;
    K.rotation.y = (fiesta ? 0 : -ry * 0.6) + mira;
    K.rotation.z = -rz * 0.5 + Math.sin(a.t * 1.1 + (a.desfase || 0)) * 0.04 * quieto + mira * 0.4;
    K.position.y = k0.y + mov * (gato ? -Math.max(0, s) * 0.03 : Math.abs(Math.sin(a.andar - 0.6)) * 0.035) - carga * 0.05;
    K.position.z = k0.z + (gato ? golpe * 0.04 : golpe * 0.12) - carga * 0.04;
  }
  // Hablar mueve la quijada y la cabeza; `habla` va de 0 a 1.
  const habla = a.habla ? a.habla * clamp(0.5 + Math.sin(a.t * 17 + (a.desfase || 0)) * 0.42 + Math.sin(a.t * 27) * 0.24, 0, 1) : 0;
  if (K) {
    const huele = es('olfatea'), lado = G?.lado || 0;
    K.rotation.z += es('ladea') * lado * 0.42 + es('sacude') * tiembla * -0.3 + es('rasca') * lado * -0.4;
    K.rotation.x += huele * (0.42 + Math.sin(a.t * 24) * 0.05) - es('bosteza') * 0.34 - es('estira') * 0.35 + es('lame') * (0.36 + Math.sin(a.t * 8) * 0.12) - habla * 0.07;
    K.rotation.y += huele * Math.sin(a.t * 2.6) * 0.35 + es('lame') * -lado * 0.25;
    // El temblor de la panza no le llega a la cabeza.
    K.scale.set(U.k0.s, U.k0.s / (1 - gelatina * 0.8), U.k0.s);
  }
  const miedo = dolor * 0.8;
  if (P.orejaI) P.orejaI.rotation.x = clamp(a.orejaI, -0.9, 0.9) * 0.7 - miedo - carga * 0.25;
  if (P.orejaD) P.orejaD.rotation.x = clamp(a.orejaD, -0.9, 0.9) * 0.7 - miedo - carga * 0.25;

  // Las orejas pesan: aletean con el paso, con la sacudida y se paran de curiosidad.
  const aleteo = mov * Math.abs(Math.sin(a.andar - 0.7)) * (gato ? 0.06 : 0.2) + es('sacude') * Math.abs(tiembla) * 0.5 + es('ladea') * 0.16;
  [P.orejaI, P.orejaD].forEach((o, i) => {
    if (!o) return;
    const b = o.userData.z0 ?? (o.userData.z0 = o.rotation.z);
    // Los gatos mueven una oreja sola de vez en cuando.
    const tic = gato && quieto > 0.9 && azarFijo(Math.floor(a.t * 0.8 + i * 5 + (a.desfase || 0))) > 0.78 ? Math.sin(a.t * 34) * 0.1 : 0;
    o.rotation.z = b + (i ? 1 : -1) * (gato ? -aleteo : aleteo) + tic;
  });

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
    P.lengua.visible = !dolor && !es('olfatea') && (mov > 0.4 || !!a.feliz || ladra > 0.2 || sent > 0.6 || es('bosteza') > 0.4);
    P.lengua.scale.y = 0.02 * (1 + ladra * 2.5);
    P.lengua.rotation.x = 0.35 + Math.sin(a.t * 11) * 0.18;
  }
  const guino = (a.t + (a.desfase || 0)) % 3.6 < 0.13 ? 0.12 : 1;
  const enojo = U.hechizado ? 1 : 0;
  const bosteza = es('bosteza');
  mirar(P, U, a, dt);
  gesticular(P, a.mareado || dolor > 0.35 ? { ojos: 'apretado', ceja: -0.8, boca: dolor }
    : a.contento || fiesta ? { ojos: 'feliz', alza: 1, boca: Math.max(0.6 * (a.habla ? 0.4 : 1), habla) }
      : bosteza > 0.35 || es('rasca') > 0.4 || es('sacude') > 0.4 ? { ojos: bosteza ? 'apretado' : 'feliz', alza: 0.6, boca: bosteza * (gato ? 0.62 : 1.2) }
      : {
        parpado: Math.min(guino, 1 - carga * 0.35, 1 - es('lame') * 0.75),
        ceja: Math.max(enojo, carga, ladra) - (enojo ? 0 : sent * 0.2),
        alza: (a.feliz ? 0.7 : 0) + es('ladea') * 0.9 + habla * 0.4,
        boca: Math.max(ladra + (a.feliz && !a.habla ? 0.35 : 0), habla),
      });

  // La hélice de Topper gira más rápido cuando corre o brinca.
  if (P.extra.helice) P.extra.helice.rotation.y += dt * (2.5 + mov * 22 + (a.salto || 0) * 60);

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
