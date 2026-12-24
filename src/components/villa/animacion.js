/**
 * Animación de personajes: cómo se mueve cada cuerpo, sin saber nada del juego.
 *
 * Recibe un modelo de modelos.js y una pose (velocidad, muelles, emoción) y
 * coloca sus partes. La usan el combate (escena.js) y el pueblo (aldea-escena.js).
 */

import { clamp } from './datos.js';

/** Pose de un personaje de cuatro patas: trote, respiración, cola, orejas y ataque. */
export function posar(m, a) {
  const P = m.userData.partes;
  const paso = Math.sin(a.andar);
  const mov = a.moviendo ? 1 : 0;
  // Rebote al andar y respiración en reposo.
  const rebote = mov * Math.abs(paso) * 0.07 + (1 - mov) * Math.sin(a.t * 2.4) * 0.012;
  const estira = clamp(a.estira * 0.12, -0.25, 0.3);
  const agacho = a.agacho * 0.08;
  P.cuerpo.position.y = rebote + (a.salto || 0);
  P.cuerpo.scale.y = P.cuerpo.scale.x * (1 + estira - agacho);
  // Inclinarse hacia delante al correr y hacia dentro en las curvas.
  P.cuerpo.rotation.x = mov * 0.12 + agacho * 0.6;
  P.cuerpo.rotation.z = a.inclina || 0;
  // Patas en diagonal (trote).
  P.patas.forEach((pt, i) => {
    const fase = i === 0 || i === 3 ? 0 : Math.PI;
    pt.rotation.x = mov * Math.sin(a.andar + fase) * 0.75;
  });
  if (P.cabeza) {
    P.cabeza.rotation.x = -mov * 0.08 + Math.sin(a.t * 1.7) * 0.03 * (1 - mov) - a.golpe * 0.3;
    P.cabeza.rotation.z = Math.sin(a.t * 1.1) * 0.04 * (1 - mov);
    P.cabeza.position.y = P.cabeza.userData.y0 ?? (P.cabeza.userData.y0 = P.cabeza.position.y);
    P.cabeza.position.y = P.cabeza.userData.y0 + mov * Math.abs(Math.cos(a.andar)) * 0.02;
  }
  if (P.orejaI) P.orejaI.rotation.x = clamp(a.orejaI, -0.9, 0.9) * 0.6;
  if (P.orejaD) P.orejaD.rotation.x = clamp(a.orejaD, -0.9, 0.9) * 0.6;
  // Cola: la del pug se menea; la del gato ondula segmento a segmento.
  if (P.cola.length === 1) {
    P.cola[0].rotation.y = a.cola * 0.6;
  } else {
    P.cola.forEach((s, i) => {
      if (i === 0) { s.rotation.z = a.cola * 0.35; return; }
      s.rotation.z = Math.sin(a.t * (mov ? 9 : 3.2) - i * 0.7) * (0.14 + mov * 0.1);
    });
  }
  // Ataque: Matías ladra (estira el cuello y abre el hocico); Gio lanza el
  // ovillo con un zarpazo de la pata delantera.
  const atk = a.ataque || 0;
  if (atk > 0 && P.cabeza) {
    const golpe = Math.sin(Math.min(1, (1 - atk) * 1.6) * Math.PI);
    if (a.estilo === 'zarpazo') {
      const pata = P.patas[1];
      pata.rotation.x = -2.3 * golpe;
      pata.rotation.z = -0.5 * golpe;
      P.cuerpo.rotation.y = -0.25 * golpe;
    } else {
      P.cabeza.rotation.x -= 0.35 * golpe;
      if (P.cabeza.userData.z0 === undefined) P.cabeza.userData.z0 = P.cabeza.position.z;
      P.cabeza.position.z = P.cabeza.userData.z0 + 0.1 * golpe;
    }
  } else {
    P.cuerpo.rotation.y = 0;
    if (P.cabeza?.userData.z0 !== undefined) P.cabeza.position.z = P.cabeza.userData.z0;
  }
  if (P.lengua) {
    P.lengua.visible = mov > 0 || a.feliz || atk > 0;
    P.lengua.scale.y = 0.02 * (1 + atk * 2.5);
  }
  if (P.extra.capa) P.extra.capa.rotation.x = -mov * 0.18 - Math.abs(Math.sin(a.andar)) * 0.08 * mov;
  // Parpadeo; los gatos liberados entrecierran los ojos de gusto.
  const parpado = a.contento ? 0.3 : (a.t + (a.desfase || 0)) % 3.6 < 0.12 ? 0.15 : 1;
  for (const o of P.ojos) o.scale.y = parpado;
  if (P.extra.bufanda) P.extra.bufanda.rotation.y = Math.sin(a.t * 6) * 0.2 * (0.3 + mov);
}
