/**
 * Dibujo del árbol de habilidades: cada rama es un arbolito de estambre que
 * crece de abajo hacia arriba y florece con lo que se aprende.
 *
 * Solo arma HTML a partir de los datos; la interfaz decide cuándo pintarlo.
 */

import { RAMAS, HABILIDADES, puedeAprender, habilidadAbierta } from './datos.js';

const LIENZO_ARBOL = { w: 340, h: 500 };
const FILA_Y = [438, 346, 250, 152, 58];
const LADO_XX = { '-1': 78, 0: 170, 1: 262 };
const posNodo = (H) => ({ x: LADO_XX[H.lado], y: FILA_Y[H.fila] });

/** Punto de una curva cúbica vertical entre dos nodos. */
function enCurva(a, b, k) {
  const m = (a.y + b.y) / 2, u = 1 - k;
  return {
    x: u * u * u * a.x + 3 * u * u * k * a.x + 3 * u * k * k * b.x + k * k * k * b.x,
    y: u * u * u * a.y + 3 * u * u * k * m + 3 * u * k * k * m + k * k * k * b.y,
  };
}

function hojas(a, b, viva, color, n) {
  let s = '';
  for (let i = 1; i <= n; i++) {
    const p = enCurva(a, b, i / (n + 1)), l = i % 2 ? 1 : -1;
    const giro = l * 58 + (b.x - a.x) * 0.12 - 90;
    s += `<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${giro.toFixed(0)})"><path d="M5 0C11-9 23-9 30 0 23 9 11 9 5 0Z" fill="${viva ? (i % 3 ? '#6fbf63' : '#a5d86a') : '#3a4a6b'}" stroke="#1a1630" stroke-width="2"/><path d="M9 0h14" stroke="${viva ? '#3f8a48' : '#2c3a58'}" stroke-width="1.6"/></g>`;
    if (viva && i === 2) s += `<g transform="translate(${(p.x - l * 17).toFixed(1)} ${p.y.toFixed(1)})">${[0, 72, 144, 216, 288].map((g) => `<circle r="4.6" cx="0" cy="-5.6" transform="rotate(${g})" fill="${color}" stroke="#1a1630" stroke-width="1.4"/>`).join('')}<circle r="3.4" fill="#fff3c4"/></g>`;
  }
  return s;
}

function dibujoRama(R, nodos, a) {
  const tiene = (k) => (a.aprendidas[k] || 0) > 0;
  let atras = '', cuerda = '', verde = '';
  const suelo = { x: 170, y: 492 };
  const tramos = [];
  for (const [clave, H] of nodos) {
    const p = posNodo(H);
    if (!H.requiere) tramos.push([suelo, p, tiene(clave), 0, clave]);
    else for (const k of H.requiere) tramos.push([posNodo(HABILIDADES[k]), p, tiene(clave) && tiene(k), H.fila, clave]);
    if (tiene(clave)) atras += `<circle cx="${p.x}" cy="${p.y}" r="${H.fila === 4 ? 78 : 62}" fill="${R.color}" opacity=".13"/>`;
  }
  for (const [p, q, viva, fila, clave] of tramos) {
    const m = (p.y + q.y) / 2, d = `M${p.x} ${p.y}C${p.x} ${m} ${q.x} ${m} ${q.x} ${q.y}`, g = [22, 18, 14, 12, 10][fila];
    cuerda += `<path d="${d}" stroke="#1a1630" stroke-width="${g + 5}"/><path d="${d}" stroke="${viva ? R.color : '#4d4a6e'}" stroke-width="${g}"/>`
      + `<path d="${d}" stroke="${viva ? '#fff' : '#8481a8'}" stroke-opacity="${viva ? 0.42 : 0.25}" stroke-width="${g}" stroke-dasharray="2.5 6.5"/>`
      + (viva ? `<path class="vp-savia" data-hacia="${clave}" d="${d}" stroke="#fff6cf" stroke-width="3" stroke-dasharray="10 60"/>` : '');
    if (fila) verde += hojas(p, q, viva, R.color, fila === 1 ? 2 : 3);
  }
  return `<svg class="vp-tronco" viewBox="0 0 ${LIENZO_ARBOL.w} ${LIENZO_ARBOL.h}" aria-hidden="true">${atras}
    <path d="M22 500C60 474 118 480 170 480s112-6 148 20Z" fill="#5c8f4c" stroke="#1a1630" stroke-width="3"/><path d="M60 494c30-10 60-8 100-8M210 488c30 0 50 2 72 8" stroke="#8cc46a" stroke-width="3" stroke-linecap="round" fill="none"/>
    <g fill="none" stroke-linecap="round">${cuerda}</g>${verde}</svg>`;
}

/** Medallón con un aro partido en tantos pedazos como niveles tiene. */
function medallon(clave, H, R, a, { elegida, recien, icono }) {
  const n = a.aprendidas[clave] || 0, abierta = habilidadAbierta(a, clave), puede = puedeAprender(a, clave);
  const p = posNodo(H), corona = H.fila === 4, r = 31, vuelta = 2 * Math.PI * r, parte = vuelta / H.max, hueco = H.max > 1 ? 7 : 0;
  const aro = Array.from({ length: H.max }, (_, i) => `<circle cx="36" cy="36" r="${r}" stroke="${i < n ? R.color : '#59577d'}" stroke-width="6" stroke-dasharray="${(parte - hueco).toFixed(1)} ${vuelta.toFixed(1)}" stroke-dashoffset="${(-(i * parte + hueco / 2)).toFixed(1)}"/>`).join('');
  const estado = n >= H.max ? 'llena' : n > 0 ? 'aprendida' : abierta ? 'abierta' : 'cerrada';
  const dice = n >= H.max ? 'al máximo' : puede ? 'se puede aprender' : abierta ? 'faltan puntos' : 'cerrada';
  return `<button class="vp-hab ${estado}${puede ? ' puede' : ''}${corona ? ' corona' : ''}${elegida ? ' elegida' : ''}${recien ? ' recien' : ''}" style="left:${(p.x / LIENZO_ARBOL.w) * 100}%;top:${(p.y / LIENZO_ARBOL.h) * 100}%" data-hab="${clave}" aria-pressed="${!!elegida}" aria-label="${H.nombre}, nivel ${n} de ${H.max}, ${dice}">
    <span class="vp-medalla"><svg class="vp-aro" viewBox="0 0 72 72"><circle cx="36" cy="36" r="35" fill="#1a1630"/><g fill="none" transform="rotate(-90 36 36)">${aro}</g><circle cx="36" cy="36" r="26" fill="${n ? R.color : abierta ? '#fdf6e6' : '#34325a'}"/><path d="M16 30a21 21 0 0 1 40 0" fill="none" stroke="#fff" stroke-opacity="${abierta ? 0.55 : 0.1}" stroke-width="4" stroke-linecap="round"/></svg>
    ${icono(H.icono, R.color)}${puede ? '<i class="vp-mas">+</i>' : ''}${abierta ? '' : '<svg class="vp-cerrojo" viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#1a1630" stroke-width="3"/><rect x="4.5" y="10.5" width="15" height="11" rx="3" fill="#c9c3e0" stroke="#1a1630" stroke-width="2"/></svg>'}</span>
    <b>${H.nombre}</b></button>`;
}

const deRama = (R) => Object.entries(HABILIDADES).filter(([, H]) => H.rama === R.clave);

/** Las cuatro ramas. En pantallas angostas solo se ve la elegida (`ver`). */
export function htmlRamas(a, { rama, elegida, recien, icono }) {
  return RAMAS.map((R) => {
    const nodos = deRama(R);
    return `<section class="vp-arbolito${R.clave === rama ? ' ver' : ''}" style="--rama:${R.color}" aria-label="${R.nombre}"><header><b>${R.nombre}</b><span>${R.texto}</span></header>
      <div class="vp-copa">${dibujoRama(R, nodos, a)}${nodos.map(([k, H]) => medallon(k, H, R, a, { elegida: k === elegida, recien: k === recien, icono })).join('')}</div></section>`;
  }).join('');
}

/** Pestañas con la cara de cada rama y cuánto lleva aprendido. */
export function htmlPestanas(a, rama, caras) {
  return RAMAS.map((R) => {
    const nodos = deRama(R);
    const van = nodos.reduce((s, [k]) => s + (a.aprendidas[k] || 0), 0), total = nodos.reduce((s, [, H]) => s + H.max, 0);
    const hay = nodos.some(([k]) => puedeAprender(a, k));
    return `<button role="tab" aria-selected="${R.clave === rama}" class="${R.clave === rama ? 'si' : ''}" style="--rama:${R.color}" data-rama="${R.clave}"><span class="vp-cara">${caras[R.quien]}</span><b>${R.nombre}</b><small>${van}/${total}</small>${hay ? '<i aria-label="Hay algo que aprender"></i>' : ''}</button>`;
  }).join('');
}

/** Qué hace la habilidad elegida: lo que da hoy y lo que daría al aprenderla. */
export function htmlDetalle(a, clave, icono) {
  const H = HABILIDADES[clave], R = RAMAS.find((r) => r.clave === H.rama), n = a.aprendidas[clave] || 0;
  const puntos = (k) => `${k} punto${k === 1 ? '' : 's'}`;
  let pie = '';
  if (n >= H.max) pie = 'Ya está al máximo';
  else if (!habilidadAbierta(a, clave)) pie = `Primero aprende ${H.requiere.map((k) => HABILIDADES[k].nombre).join(' o ')}`;
  else if (a.puntos < H.costo) pie = H.costo - a.puntos === 1 ? 'Te falta 1 punto' : `Te faltan ${puntos(H.costo - a.puntos)}`;
  return `<div class="vp-det-icono" style="background:${R.color}">${icono(H.icono, R.color)}</div>
    <div class="vp-det-texto"><h3>${H.nombre}</h3><p>${H.texto}</p>
      <div class="vp-cambio"><span><small>${n ? `Nivel ${n}` : 'Ahora'}</small>${H.mide(n)}</span>${n < H.max ? `<svg viewBox="0 0 24 24"><path d="M4 12h14M12 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="nuevo"><small>Nivel ${n + 1}</small>${H.mide(n + 1)}</span>` : ''}</div></div>
    ${pie ? `<p class="vp-det-pie">${pie}</p>` : `<button class="vp-btn verde" data-aprender>${n ? 'Mejorar' : 'Aprender'}<small>${puntos(H.costo)}</small></button>`}`;
}
