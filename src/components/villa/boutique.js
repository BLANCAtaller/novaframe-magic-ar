/**
 * "Estambres y Trapitos", la tienda de ropa de Villa Pug.
 *
 * A un lado, el probador: el personaje en 3D sobre su banquito. Al otro, las
 * prendas colgadas como etiquetas. Tocar una la prueba al momento; el botón de
 * abajo la compra o la pone. Lo que se guarda pasa siempre por bolsa.js.
 *
 * Un solo WebGLRenderer dibuja al personaje y también las miniaturas (una por
 * cuadro, para no trabar el teléfono). `destruir` lo suelta todo.
 */

import * as THREE from 'three';
import { GEO, LUZ_BORDE, toon, plano, pieza, eje, soltarModelo } from './modelos.js';
import { PRENDAS, HUELLAS_PATA, RAREZAS, buscarPrenda, tienePrenda, leQueda, prendasPuestas, tornear, geoHuella } from './ropa.js';
import { crearPrendaSola } from './personajes.js';
import { crearDelElenco } from './retratos.js';
import { posar } from './animacion.js';
import { leerBolsa, comprarPrenda, ponerPrenda, alCambiarBolsa } from './bolsa.js';

const HUECOS_BQ = [
  { clave: 'sombrero', nombre: 'Gorros', gira: 0.38, icono: '<path d="M2 17c3 2.6 17 2.6 20 0-1.6-1.5-3.5-2-5-2.2C17 8 15.5 5 12 5s-5 3-5 9.8C5.5 15 3.6 15.5 2 17Z"/>' },
  { clave: 'lentes', nombre: 'Lentes', gira: 0.2, icono: '<path d="M2 9.5h20M12 11c-.8 0-1.3.5-1.5 1.2M12 11c.8 0 1.3.5 1.5 1.2" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="6.5" cy="13" r="4.3"/><circle cx="17.5" cy="13" r="4.3"/>' },
  { clave: 'cuello', nombre: 'Cuello', gira: 0.28, icono: '<path d="M10 10 3 6v12l7-4ZM14 10l7-4v12l-7-4Z"/><rect x="9.5" y="9" width="5" height="6" rx="1.5"/>' },
  { clave: 'espalda', nombre: 'Espalda', gira: 2.55, icono: '<path d="M8 3h8l1 3c3 4 4 9 5 14-3-1-4 1-6 0s-3 1-4 1-2-2-4-1-3-1-6 0C3 15 4 10 7 6Z"/>' },
  { clave: 'pelaje', nombre: 'Pelaje', gira: 0.45, icono: '<path d="M5 3c2 0 3.5 1.5 4 3h6c.5-1.5 2-3 4-3 2 3 1.5 6 .5 8 1 6-3 10-7.5 10S3.5 17 4.5 11C3.5 9 3 6 5 3Z"/>' },
  { clave: 'huella', nombre: 'Huellas', gira: 1.25, icono: '<ellipse cx="12" cy="16" rx="5" ry="4.2"/><ellipse cx="5" cy="11" rx="2.1" ry="2.8"/><ellipse cx="9.3" cy="6.5" rx="2.1" ry="2.9"/><ellipse cx="14.7" cy="6.5" rx="2.1" ry="2.9"/><ellipse cx="19" cy="11" rx="2.1" ry="2.8"/>' },
];
/** Lo que traen puesto cuando nadie ha elegido nada: un texto propio o la prenda gratis que se ve igual. */
const DE_SIEMPRE_BQ = {
  matias: {
    sombrero: ['Gorra de detective', 'La de siempre, a cuadros. Trae buena suerte.'], lentes: ['Monóculo', 'El ojo que todo lo ve en Villa Pug.'],
    cuello: ['Mascada naranja', 'Regalo de Gio. Nunca falla.'], espalda: ['Gabardina', 'Con capita, insignia de alcalde y lupa.'], pelaje: 'leonado', huella: 'sinHuella',
  },
  gio: { sombrero: 'sinSombrero', lentes: 'sinLentes', cuello: ['Pañuelo turquesa', 'Su favorito para salir de aventura.'], espalda: ['Morral y aguja', 'La aguja es su espada. El morral, su despensa.'], huella: 'sinHuella' },
};
const GALLETA_BQ = '<svg class="bq-galleta" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#e2a95e" stroke="#1d1526" stroke-width="2"/><path d="M5 9.5A8 8 0 0 1 12 4.5" fill="none" stroke="#ffe0a8" stroke-width="2" stroke-linecap="round"/><g fill="#5a3018"><circle cx="9" cy="9.5" r="1.7"/><circle cx="15" cy="8.5" r="1.5"/><circle cx="14.5" cy="14.5" r="1.8"/><circle cx="8.5" cy="15" r="1.4"/></g></svg>';
const PALOMA_BQ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5.5 5.5L20 7" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const NADA_BQ = '<svg class="bq-nada" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 14a6 6 0 1 1 5 9c-3 .8-5 2-5 6L8 46c-3 2-2 6 2 6h44c4 0 5-4 2-6L32 29" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const LADO_MINI = 168;
/** Miniaturas ya tomadas: se quedan entre una visita y otra. */
const minisBq = new Map();

export function montarBoutique(caja, { sonar = () => {}, calma = () => false, alCambiar = () => {}, alSalir = () => {} } = {}) {
  const enCalma = () => !!(typeof calma === 'function' ? calma() : calma) || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const raiz = document.createElement('div');
  raiz.className = 'bq';
  raiz.setAttribute('role', 'dialog');
  raiz.setAttribute('aria-label', 'Estambres y Trapitos, tienda de ropa');
  raiz.innerHTML = `
    <header class="bq-alto">
      <button class="bq-salir" data-bq="salir" aria-label="Salir de la tienda"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      <h2>Estambres y Trapitos</h2>
      <p class="bq-saldo" aria-live="polite">${GALLETA_BQ}<b data-bq-saldo></b><span class="bq-oculto"> galletas</span></p>
    </header>
    <section class="bq-probador" aria-label="Probador">
      <canvas tabindex="0" role="img" aria-label="Vista del personaje. Usa las flechas izquierda y derecha para girarlo."></canvas>
      <div class="bq-quien" role="group" aria-label="¿A quién vestimos?"><button data-quien="matias">Matías</button><button data-quien="gio">Gio</button></div>
      <div class="bq-girar"><button data-gira="-1" aria-label="Girar a la izquierda"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4 4 8l4 4M4.5 8H14a6 6 0 0 1 0 12H9" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button data-gira="1" aria-label="Girar a la derecha"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 4l4 4-4 4M19.5 8H10a6 6 0 0 0 0 12h5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
    </section>
    <section class="bq-ropero">
      <div class="bq-huecos" role="tablist" aria-label="Tipo de prenda"></div>
      <div class="bq-tendedero" role="tabpanel" id="bq-panel" tabindex="-1"></div>
      <div class="bq-mostrador"><div class="bq-dice" aria-live="polite"><h3 data-bq-nombre></h3><p data-bq-texto></p></div><button class="bq-lleva" data-bq="lleva"></button></div>
    </section>`;
  caja.append(raiz);
  const $ = (q) => raiz.querySelector(q);
  const lienzo = $('canvas'), tendedero = $('.bq-tendedero'), huecos = $('.bq-huecos'), lleva = $('.bq-lleva');

  let quien = 'matias', hueco = 'sombrero', elegida = null, vivo = true;

  // ── Catálogo a la vista ──
  const huecosDe = (q) => HUECOS_BQ.filter((h) => h.clave !== 'pelaje' || q === 'matias');
  /** Prendas del hueco: `null` es la de siempre. */
  function surtido() {
    const base = DE_SIEMPRE_BQ[quien][hueco], suyo = typeof base === 'string' ? [] : [null];
    const claves = Object.keys(hueco === 'huella' ? HUELLAS_PATA : PRENDAS).filter((k) => buscarPrenda(k).hueco === hueco && leQueda(k, quien));
    return [...suyo, ...claves];
  }
  const datosDe = (k) => {
    if (k) return buscarPrenda(k);
    const [nombre, texto] = DE_SIEMPRE_BQ[quien][hueco];
    return { nombre, texto, precio: 0, rareza: 'comun' };
  };
  function puestaAhora(h = hueco) {
    const base = DE_SIEMPRE_BQ[quien][h], k = leerBolsa().puesto[quien][h];
    return k && buscarPrenda(k) && tienePrenda(k) ? k : typeof base === 'string' ? base : null;
  }
  const mia = (k) => k === null || tienePrenda(k);

  // ── Dibujo de la interfaz ──
  function pintarHuecos() {
    huecos.innerHTML = huecosDe(quien).map((h) => `<button role="tab" id="bq-t-${h.clave}" aria-controls="bq-panel" aria-selected="${h.clave === hueco}" tabindex="${h.clave === hueco ? 0 : -1}" data-hueco="${h.clave}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${h.icono}</svg>${h.nombre}</button>`).join('');
    tendedero.setAttribute('aria-labelledby', `bq-t-${hueco}`);
    for (const b of raiz.querySelectorAll('[data-quien]')) b.setAttribute('aria-pressed', b.dataset.quien === quien);
  }
  /** Lo que dice la etiqueta de precio y su clase. */
  function estadoDe(k) {
    const X = datosDe(k), saldo = leerBolsa().galletas;
    if (puestaAhora() === k) return ['puesta', `${PALOMA_BQ}Puesta`];
    if (mia(k)) return ['tuya', 'Tuya'];
    if (saldo < X.precio) return ['falta', `${GALLETA_BQ}${X.precio}<small>Faltan ${X.precio - saldo}</small>`];
    return ['venta', `${GALLETA_BQ}${X.precio}`];
  }
  function pintarEtiquetas(nuevas) {
    if (nuevas) {
      tendedero.innerHTML = surtido().map((k) => {
        const X = datosDe(k);
        return `<button class="bq-prenda ${X.rareza}" data-clave="${k ?? ''}"><i class="bq-ojal"></i><span class="bq-foto">${X.nada ? NADA_BQ : `<canvas width="${LADO_MINI}" height="${LADO_MINI}"></canvas>`}</span><b>${X.nombre}</b><span class="bq-precio"></span></button>`;
      }).join('');
      tendedero.scrollTop = 0;
      pedirMinis();
    }
    for (const b of tendedero.children) {
      const k = b.dataset.clave || null, [clase, html] = estadoDe(k), X = datosDe(k);
      b.classList.remove('puesta', 'tuya', 'falta', 'venta');
      b.classList.add(clase);
      b.classList.toggle('elegida', k === elegida);
      b.setAttribute('aria-pressed', k === elegida);
      b.setAttribute('aria-label', `${X.nombre}, ${RAREZAS[X.rareza].toLowerCase()}, ${clase === 'puesta' ? 'puesta' : clase === 'tuya' ? 'ya es tuya' : `cuesta ${X.precio} galletas${clase === 'falta' ? `, te faltan ${X.precio - leerBolsa().galletas}` : ''}`}`);
      b.querySelector('.bq-precio').innerHTML = html;
    }
  }
  function pintarMostrador() {
    const X = datosDe(elegida), [clase] = estadoDe(elegida), saldo = leerBolsa().galletas;
    $('[data-bq-saldo]').textContent = saldo;
    $('[data-bq-nombre]').innerHTML = `${X.nombre}${X.rareza === 'comun' ? '' : ` <em class="${X.rareza}">${RAREZAS[X.rareza]}</em>`}`;
    $('[data-bq-texto]').textContent = X.texto;
    const base = DE_SIEMPRE_BQ[quien][hueco], esBase = elegida === (typeof base === 'string' ? base : null);
    lleva.className = `bq-lleva ${clase}`;
    lleva.setAttribute('aria-disabled', clase === 'falta' || (clase === 'puesta' && esBase));
    lleva.innerHTML = clase === 'venta' ? `Comprar<span>${GALLETA_BQ}${X.precio}</span>`
      : clase === 'falta' ? `Te faltan<span>${GALLETA_BQ}${X.precio - saldo}</span>`
        : clase === 'tuya' ? 'Poner' : esBase ? `${PALOMA_BQ}Puesta` : 'Quitar';
  }
  const pintarTodo = (nuevas) => { pintarHuecos(); pintarEtiquetas(nuevas); pintarMostrador(); };

  // ── Acciones ──
  function elegir(k, conRuido = true) {
    elegida = k;
    pintarEtiquetas();
    pintarMostrador();
    vestir();
    if (conRuido) sonar('bq-prueba');
  }
  function irA(h) {
    if (h === hueco) return;
    hueco = h;
    elegida = puestaAhora();
    sonar('boton');
    pintarTodo(true);
    vestir();
    mirarA(HUECOS_BQ.find((x) => x.clave === h).gira);
    huecos.querySelector('[aria-selected="true"]').scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function cambiarDe(q) {
    if (q === quien) return;
    quien = q;
    if (!huecosDe(q).some((h) => h.clave === hueco)) hueco = 'sombrero';
    elegida = puestaAhora();
    sonar('boton');
    pintarTodo(true);
    vestir();
    mirarA(HUECOS_BQ.find((x) => x.clave === hueco).gira);
  }
  function llevar() {
    const [clase] = estadoDe(elegida), base = DE_SIEMPRE_BQ[quien][hueco], deBase = typeof base === 'string' ? base : null;
    if (clase === 'falta') { sonar('bq-no'); lleva.classList.remove('no'); void lleva.offsetWidth; lleva.classList.add('no'); return; }
    if (clase === 'puesta' && elegida === deBase) return;
    if (clase === 'venta' && !comprarPrenda(elegida, buscarPrenda(elegida).precio)) { sonar('bq-no'); return; }
    const pone = clase === 'puesta' ? deBase : elegida;
    ponerPrenda(quien, hueco, pone === deBase ? null : pone);
    elegida = pone;
    sonar(clase === 'venta' ? 'bq-compra' : clase === 'puesta' ? 'boton' : 'bq-prueba');
    pintarEtiquetas();
    pintarMostrador();
    vestir();
    if (clase !== 'puesta') estrenar(clase === 'venta');
    alCambiar();
  }

  // ── Probador en 3D ──
  const render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  render.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  render.toneMapping = THREE.ACESFilmicToneMapping;
  render.autoClear = false;
  const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(24, 1, 0.1, 40);
  const sol = new THREE.DirectionalLight('#fff0d8', 2.7);
  sol.position.set(-3, 5, 5);
  escena.add(new THREE.HemisphereLight('#dfe6ff', '#8a5a62', 1.75), sol);
  const estudio = new THREE.Scene(), lente = new THREE.PerspectiveCamera(20, 1, 0.05, 40), sol2 = sol.clone();
  estudio.add(new THREE.HemisphereLight('#dfe6ff', '#8a5a62', 1.75), sol2);
  // Banquito de sastre, tapizado y con borlas.
  const banco = eje(escena);
  const tapiz = toon('#ffffff'); tapiz.vertexColors = true;
  pieza(banco, tornear([[0.74, -0.24, '#5b2f1c'], [0.78, -0.18, '#8a4a2a'], [0.76, -0.17, '#ffcb45'], [0.79, -0.14, '#ffcb45'], [0.77, -0.12, '#127a74'], [0.8, -0.06, '#1c958c'], [0.76, -0.01, '#1c958c'], [0.66, 0, '#f6f8f3'], [0.6, 0.001, '#f6f8f3'], [0.58, 0.002, '#1c958c'], [0, 0.002, '#1c958c']], { lados: 48 }), tapiz, { borde: 0.02 });
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; pieza(banco, GEO.esferaBaja(), toon(i % 2 ? '#ffb52e' : '#d9276f'), { p: [Math.cos(a) * 0.79, -0.2, Math.sin(a) * 0.79], s: 0.042, borde: 0.01 }); }
  const sombra = pieza(banco, GEO.disco(), plano('#0a2f36', 0.32), { p: [0, 0.006, 0], s: [0.42, 0.52, 1], r: [-Math.PI / 2, 0, 0], borde: 0 });
  const giro = eje(escena);
  let modelo = null, giroX = 0.35, giroMeta = 0.35, vel = 0, tocado = 0, alegria = 0, brinco = 0, andar = 0, reloj = 0, pasoHuella = 0;

  function vestir() {
    const ropa = { ...prendasPuestas(quien) };
    delete ropa.huella;
    if (hueco !== 'huella') { if (elegida) ropa[hueco] = elegida; else delete ropa[hueco]; }
    if (modelo) { giro.remove(modelo); soltarModelo(modelo); }
    modelo = crearDelElenco(quien, Object.keys(ropa).length ? ropa : undefined);
    giro.add(modelo);
  }
  const mirarA = (a) => { giroMeta = a; vel = 0; tocado = 0; };
  function estrenar(conBrillo) {
    alegria = 1.9;
    if (enCalma()) return;
    brinco = 0.7;
    if (conBrillo) for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; soltarChispa('estrella', ['#ffd84a', '#ff5d8f', '#5fe0d2'][i % 3], [0, 0.7, 0], [Math.cos(a) * 1.5, 1.4 + (i % 3) * 0.5, Math.sin(a) * 1.5], 0.085, 1.1); }
  }

  /** Chispas y huellas: se reciclan de una lista corta. */
  const chispas = [];
  function soltarChispa(forma, color, p, v, tam, dura) {
    let c = chispas.find((x) => x.t <= 0);
    if (!c) {
      if (chispas.length > 40) return;
      c = { malla: new THREE.Mesh(GEO.octa(), new THREE.MeshBasicMaterial()), t: 0 };
      escena.add(c.malla);
      chispas.push(c);
    }
    c.malla.geometry = geoHuella(forma);
    c.malla.material.color.set(color);
    c.malla.material.transparent = forma === 'burbuja';
    c.malla.material.opacity = forma === 'burbuja' ? 0.6 : 1;
    c.malla.position.set(...p);
    c.malla.visible = true;
    Object.assign(c, { v, tam, dura, t: dura, sube: forma === 'burbuja' });
  }

  let altura = 0.3;
  function medir() {
    const r = lienzo.parentElement.getBoundingClientRect(), w = Math.max(2, Math.round(r.width)), h = Math.max(2, Math.round(r.height));
    render.setSize(w, h, false);
    camara.aspect = w / h;
    encuadrar();
  }
  function encuadrar() {
    const t = Math.tan((camara.fov * Math.PI) / 360), alto = 2.1, ancho = 1.95;
    const d = Math.max(alto / 2 / t, ancho / 2 / t / camara.aspect);
    camara.position.set(0, 0.62 + d * altura, d * Math.sqrt(1 - altura * altura));
    camara.lookAt(0, 0.62, 0);
    camara.updateProjectionMatrix();
  }

  // ── Miniaturas: una por cuadro ──
  let cola = [];
  function pedirMinis() {
    cola = [];
    for (const b of tendedero.children) {
      const c = b.querySelector('canvas');
      if (!c) continue;
      const k = b.dataset.clave || null, id = `${quien}|${hueco}|${k}`;
      if (minisBq.has(id)) c.getContext('2d').drawImage(minisBq.get(id), 0, 0); else cola.push({ c, k, id, quien, hueco });
    }
  }
  const VISTAS_MINI = { sombrero: [0.42, 0.42, 1.12], lentes: [0.28, 0.16, 1.12], cuello: [0.3, 0.42, 1.1], espalda: [2.6, 0.5, 1.12], pelaje: [0.4, 0.2, 1.04], huella: [0, 0, 1.05] };
  function tomarMini({ c, k, id, quien: q, hueco: h }) {
    const pr = render.getPixelRatio(), lado = LADO_MINI / pr, [ry, sube, aire] = k === 'alas' ? [Math.PI, 0.95, 1.02] : VISTAS_MINI[h];
    let m, marco;
    if (h === 'huella') {
      const X = HUELLAS_PATA[k];
      m = new THREE.Group();
      [[-0.34, -0.26, 0.4], [0.32, 0.02, 0.5], [-0.16, 0.42, 0.32]].forEach(([x, y, s], i) => pieza(m, geoHuella(X.forma), toon(X.colores[i % X.colores.length], { brillo: 0.3 }), { p: [x, y, 0], s, r: [0, 0, x * (X.forma === 'miga' ? 2.5 : 0.6)], borde: 0.05 }));
      if (X.forma === 'miga') for (const [x, y] of [[-0.5, -0.2], [-0.3, -0.42], [-0.24, -0.12], [0.16, 0], [0.34, -0.22], [0.46, -0.02], [-0.24, 0.44], [-0.1, 0.32]]) pieza(m, GEO.esferaBaja(), toon('#5a3018'), { p: [x, y, 0.12], s: [0.055, 0.055, 0.03], borde: 0 });
      marco = m;
    } else if (h === 'pelaje') {
      m = crearDelElenco(q, { pelaje: k, sombrero: 'sinSombrero', lentes: 'sinLentes', cuello: 'sinCuello', espalda: 'sinEspalda' });
      posar(m, { andar: 0, moviendo: false, estira: 0, agacho: 0, orejaI: 0.1, orejaD: -0.1, cola: 0, golpe: 0, t: 1, feliz: true });
      marco = m.userData.partes.cabeza;
      for (const o of [m.userData.partes.torso, ...m.userData.partes.patas, ...m.userData.partes.cola]) if (o) o.visible = false;
    } else {
      marco = m = crearPrendaSola(q, h, k);
      // El chaleco es puro aro acolchado: con un relleno se lee como prenda.
      if (k === 'chaleco') { const b = new THREE.Box3().setFromObject(m), s = b.getSize(new THREE.Vector3()), o = b.getCenter(new THREE.Vector3()); pieza(m, GEO.esfera(), toon('#17306f'), { p: o.toArray(), s: [s.x * 0.44, s.y * 0.5, s.z * 0.46], borde: 0 }); }
    }
    m.rotation.y = ry;
    estudio.add(m);
    m.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(marco, true), s = new THREE.Vector3(), o = new THREE.Vector3();
    b.getCenter(o); b.getSize(s);
    const alto = Math.max(s.x, s.y * Math.cos(sube) + s.z * Math.sin(sube)) * aire, d = alto / 2 / Math.tan((lente.fov * Math.PI) / 360) + s.z / 2;
    lente.position.set(o.x, o.y + Math.sin(sube) * d, o.z + Math.cos(sube) * d);
    lente.lookAt(o);
    render.setScissorTest(true);
    render.setViewport(0, 0, lado, lado);
    render.setScissor(0, 0, lado, lado);
    render.setClearColor('#000000', 0);
    render.clear();
    render.render(estudio, lente);
    render.setScissorTest(false);
    const copia = document.createElement('canvas');
    copia.width = copia.height = LADO_MINI;
    copia.getContext('2d').drawImage(lienzo, 0, lienzo.height - LADO_MINI, LADO_MINI, LADO_MINI, 0, 0, LADO_MINI, LADO_MINI);
    minisBq.set(id, copia);
    if (c.isConnected) c.getContext('2d').drawImage(copia, 0, 0);
    estudio.remove(m);
    soltarModelo(m);
    const [w, a] = [lienzo.width / pr, lienzo.height / pr];
    render.setViewport(0, 0, w, a);
  }

  const luzAntes = [LUZ_BORDE.color.value.clone(), LUZ_BORDE.fuerza.value];
  let cuadro = 0, antes = performance.now();
  function pintar(ahora) {
    if (!vivo) return;
    cuadro = requestAnimationFrame(pintar);
    const dt = Math.min(0.05, (ahora - antes) / 1000);
    antes = ahora;
    reloj += dt;
    LUZ_BORDE.color.value.set('#ffd9a8');
    LUZ_BORDE.fuerza.value = 0.55;
    // Al abrir, el escaparate puede no tener tamaño todavía: las fotos esperan en la fila.
    if (cola.length && lienzo.width >= LADO_MINI && lienzo.height >= LADO_MINI) tomarMini(cola.shift());
    const quieto = enCalma(), X = hueco === 'huella' && elegida ? HUELLAS_PATA[elegida] : null, camina = !!X && !X.nada;
    tocado = Math.max(0, tocado - dt);
    if (!arrastre) {
      giroMeta += vel * dt;
      vel *= Math.exp(-dt * 3.5);
      giroX += (giroMeta + (tocado || quieto ? 0 : Math.sin(reloj * 0.7) * 0.16) - giroX) * Math.min(1, dt * 7);
    } else giroX = giroMeta;
    alegria = Math.max(0, alegria - dt);
    brinco = Math.max(0, brinco - dt);
    giro.rotation.y = giroX;
    if (camina) andar += dt * 9;
    const salto = brinco > 0 ? Math.abs(Math.sin((brinco / 0.7) * Math.PI * 2)) * 0.26 : 0;
    posar(modelo, { andar, moviendo: camina, estira: brinco > 0 ? Math.cos((brinco / 0.7) * Math.PI * 4) * 0.7 : 0, agacho: 0, orejaI: Math.sin(reloj * 1.7) * 0.12 + salto, orejaD: -Math.sin(reloj * 1.5) * 0.12 + salto, cola: Math.sin(reloj * (alegria ? 16 : 5)) * 0.5, golpe: 0, t: reloj, salto, contento: alegria > 0, feliz: true });
    sombra.scale.setScalar(1).set(0.42 * (1 - salto), 0.52 * (1 - salto), 1);
    sombra.rotation.z = giroX;
    if (camina && (pasoHuella -= dt) <= 0) {
      pasoHuella = quieto ? 0.4 : 0.16;
      const s = Math.sin(giroX), k = Math.cos(giroX), l = Math.random() < 0.5 ? -0.17 : 0.17, z = -0.28;
      soltarChispa(X.forma, X.colores[Math.floor(Math.random() * X.colores.length)], [l * k + z * s, 0.09, -l * s + z * k], [-s * 0.75, 0.25, -k * 0.75], X.forma === 'miga' ? 0.05 : 0.095, 1.3);
    }
    for (const c of chispas) {
      if (c.t <= 0) continue;
      c.t -= dt;
      c.malla.visible = c.t > 0;
      if (!c.sube) c.v[1] -= dt * (c.dura > 1.2 ? 0.7 : 3.2);
      c.malla.position.x += c.v[0] * dt; c.malla.position.z += c.v[2] * dt;
      c.malla.position.y = Math.max(0.06, c.malla.position.y + c.v[1] * dt);
      c.malla.quaternion.copy(camara.quaternion);
      c.malla.scale.setScalar(Math.max(0.001, c.tam * Math.min(1, (c.t / c.dura) * 2.4)));
    }
    // Lo de la espalda se luce desde más arriba, como en el juego.
    const sube = hueco === 'espalda' ? 0.56 : 0.3;
    if (Math.abs(sube - altura) > 0.002) { altura += (sube - altura) * (quieto ? 1 : Math.min(1, dt * 6)); encuadrar(); }
    render.setClearColor('#000000', 0);
    render.clear();
    render.render(escena, camara);
  }

  // ── Entradas ──
  let arrastre = null;
  const girar = (d) => { giroMeta += d; vel = 0; tocado = 6; };
  lienzo.addEventListener('pointerdown', (ev) => { arrastre = { id: ev.pointerId, x: ev.clientX, t: ev.timeStamp }; giroMeta = giroX; vel = 0; try { lienzo.setPointerCapture(ev.pointerId); } catch { /* puntero simulado */ } });
  lienzo.addEventListener('pointermove', (ev) => {
    if (arrastre?.id !== ev.pointerId) return;
    const dx = (ev.clientX - arrastre.x) * 0.011;
    giroMeta += dx;
    vel = Math.max(-9, Math.min(9, dx / Math.max(0.008, (ev.timeStamp - arrastre.t) / 1000)));
    arrastre.x = ev.clientX; arrastre.t = ev.timeStamp;
  });
  const soltar = (ev) => { if (arrastre?.id !== ev.pointerId) return; if (enCalma() || ev.timeStamp - arrastre.t > 90) vel = 0; arrastre = null; tocado = 6; };
  lienzo.addEventListener('pointerup', soltar);
  lienzo.addEventListener('pointercancel', soltar);
  raiz.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.hueco) irA(b.dataset.hueco);
    else if (b.dataset.quien) cambiarDe(b.dataset.quien);
    else if (b.dataset.gira) { sonar('boton'); girar(Number(b.dataset.gira) * 0.8); }
    else if (b.classList.contains('bq-prenda')) elegir(b.dataset.clave || null);
    else if (b.dataset.bq === 'lleva') llevar();
    else if (b.dataset.bq === 'salir') { sonar('boton'); alSalir(); }
  });
  const enfocables = () => [...raiz.querySelectorAll('button:not([tabindex="-1"]),canvas[tabindex="0"]')];
  function alTeclear(ev) {
    if (!vivo) return;
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); alSalir(); return; }
    const f = document.activeElement, dentro = raiz.contains(f);
    if (ev.key === 'Tab') {
      // El foco no se sale de la tienda.
      const L = enfocables(), i = L.indexOf(f), fin = ev.shiftKey ? 0 : L.length - 1;
      if (!dentro || i === fin) { ev.preventDefault(); L[ev.shiftKey ? L.length - 1 : 0].focus(); }
      return;
    }
    const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key] || [0, 0];
    if (!dentro || (!dx && !dy)) return;
    ev.stopPropagation();
    if (f === lienzo) { if (dx) { ev.preventDefault(); girar(dx * 0.35); } return; }
    if (f.dataset.hueco && dx) {
      ev.preventDefault();
      const L = huecosDe(quien), i = L.findIndex((h) => h.clave === hueco);
      irA(L[(i + dx + L.length) % L.length].clave);
      huecos.querySelector('[aria-selected="true"]').focus();
    } else if (f.classList.contains('bq-prenda')) {
      ev.preventDefault();
      const L = [...tendedero.children], cols = getComputedStyle(tendedero).gridTemplateColumns.split(' ').length;
      L[L.indexOf(f) + dx + dy * cols]?.focus();
    }
  }
  window.addEventListener('keydown', alTeclear, true);
  const dejarDeOirBolsa = alCambiarBolsa(() => { pintarEtiquetas(); pintarMostrador(); });
  const vigia = new ResizeObserver(medir);
  vigia.observe(lienzo.parentElement);

  elegida = puestaAhora();
  giroX = giroMeta = HUECOS_BQ[0].gira;
  pintarTodo(true);
  medir();
  vestir();
  cuadro = requestAnimationFrame(pintar);
  huecos.querySelector('[aria-selected="true"]').focus({ preventScroll: true });

  return {
    destruir() {
      if (!vivo) return;
      vivo = false;
      cancelAnimationFrame(cuadro);
      vigia.disconnect();
      dejarDeOirBolsa();
      window.removeEventListener('keydown', alTeclear, true);
      if (modelo) soltarModelo(modelo);
      soltarModelo(banco);
      for (const c of chispas) c.malla.material.dispose();
      LUZ_BORDE.color.value.copy(luzAntes[0]);
      LUZ_BORDE.fuerza.value = luzAntes[1];
      render.dispose();
      render.forceContextLoss();
      raiz.remove();
    },
  };
}

export const CSS_BOUTIQUE = /* css */ `
.bq{--bt:var(--tinta,#1d1526);--bl:var(--linea,2.5px solid #1d1526);--b-cal:var(--cal,#f6f8f3);--b-oro:var(--cempa,#ffb52e);--b-rosa:var(--bugambilia,#d9276f);--b-agua:var(--turquesa,#127a74);--b-azul:var(--talavera,#2446a6);
  position:absolute;inset:0;z-index:40;box-sizing:border-box;display:grid;grid-template:auto minmax(0,.72fr) minmax(0,1fr)/minmax(0,1fr);overflow:hidden;color:var(--bt);background:#0e4c4e;
  font-family:'Fredoka',ui-rounded,system-ui,sans-serif;user-select:none;-webkit-user-select:none;animation:bq-abre .25s ease-out}
@keyframes bq-abre{from{opacity:0}}
.bq *{box-sizing:border-box}
.bq button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;margin:0}
.bq-oculto{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.bq button:focus-visible,.bq canvas:focus-visible{outline:3px solid #fff;outline-offset:2px;box-shadow:0 0 0 6px var(--b-azul)}
/* Letrero */
.bq-alto{z-index:2;display:flex;align-items:center;gap:10px;padding:max(8px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) 8px max(10px,env(safe-area-inset-left));background:var(--b-rosa);border-bottom:var(--bl)}
.bq-alto h2{flex:1;min-width:0;margin:0;font:400 clamp(19px,5.6vw,28px)/1.05 var(--titulo,'Caprasimo',Georgia,serif);color:#fff;text-wrap:balance}
.bq button.bq-salir{width:44px;height:44px;flex:none;display:grid;place-items:center;padding:0;border-radius:13px;background:var(--b-cal);border:var(--bl);box-shadow:0 3px 0 var(--bt)}
.bq-salir svg{width:24px;height:24px}
.bq-galleta{width:1.25em;height:1.25em;flex:none;display:block}
.bq-saldo{position:relative;flex:none;display:flex;align-items:center;gap:6px;margin:0;height:44px;padding:0 13px 0 9px;border-radius:22px;background:var(--b-cal);border:var(--bl);font-size:20px;font-weight:700;font-variant-numeric:tabular-nums}
/* Probador: cortinas a los lados y el banquito al centro */
.bq-probador{position:relative;min-height:0;background:
  radial-gradient(ellipse 60% 46% at 50% 60%,rgba(255,236,180,.62),transparent 72%),
  linear-gradient(90deg,rgba(29,21,38,.4),transparent 5% 13%,rgba(29,21,38,.55) 17%,transparent 17.5% 82.5%,rgba(29,21,38,.55) 83%,transparent 87% 95%,rgba(29,21,38,.4)),
  linear-gradient(90deg,transparent 17%,#1b7f79 17% 83%,transparent 83%),
  repeating-linear-gradient(90deg,#d9276f 0 14px,#b41b59 14px 22px,#e8508b 22px 30px)}
.bq-probador::before{content:'';position:absolute;inset:0 0 auto;height:20px;background:radial-gradient(circle at 14px 2px,var(--b-oro) 0 13px,var(--bt) 13px 15.5px,transparent 16px) 0 0/28px 20px repeat-x;pointer-events:none}
.bq-probador canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}
.bq-probador canvas:active{cursor:grabbing}.bq-probador canvas:focus-visible{outline-offset:-6px;box-shadow:none}
.bq-quien{position:absolute;left:max(10px,env(safe-area-inset-left));bottom:10px;display:flex;border:var(--bl);border-radius:14px;overflow:hidden;background:var(--b-cal);box-shadow:0 3px 0 var(--bt)}
.bq .bq-quien button{min-height:44px;padding:0 13px;border:0;background:none;font-size:16px;font-weight:600}
.bq-quien button + button{border-left:var(--bl)!important}
.bq .bq-quien button[aria-pressed=true]{background:var(--b-oro)}
.bq-quien button:focus-visible{outline-offset:-5px!important;outline-color:var(--b-azul)!important;box-shadow:none!important}
.bq-girar{position:absolute;right:max(10px,env(safe-area-inset-right));bottom:10px;display:flex;gap:8px}
.bq .bq-girar button{width:44px;height:44px;display:grid;place-items:center;padding:0;border-radius:50%;background:var(--b-cal);border:var(--bl);box-shadow:0 3px 0 var(--bt)}
.bq-girar svg{width:24px;height:24px}
.bq .bq-salir:active,.bq .bq-girar button:active{transform:translateY(3px);box-shadow:none}
/* Ropero */
.bq-ropero{min-height:0;display:grid;grid-template-rows:auto minmax(0,1fr) auto;border-top:var(--bl);background:#0e4c4e}
.bq-huecos{display:flex;overflow-x:auto;scrollbar-width:none;background:var(--bt);padding-top:4px;touch-action:pan-x}
.bq-huecos::-webkit-scrollbar{display:none}
.bq .bq-huecos button{flex:1 0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:52px;padding:4px 5px 5px;border:0;border-radius:12px 12px 0 0;background:none;color:#d8ecea;font-size:14px;font-weight:600;line-height:1.1}
.bq-huecos svg{width:23px;height:23px}
.bq .bq-huecos button[aria-selected=true]{background:#0e4c4e;color:#ffd277}
.bq-huecos button:focus-visible{outline-offset:-4px!important;box-shadow:none!important}
/* Las prendas cuelgan de un cordón, cada una con su etiqueta de papel */
.bq-tendedero{min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;display:grid;grid-template-columns:repeat(auto-fill,minmax(102px,1fr));align-content:start;gap:22px 10px;padding:20px max(12px,env(safe-area-inset-right)) 18px max(12px,env(safe-area-inset-left));scrollbar-width:thin;scrollbar-color:#6fb7b0 transparent;outline:none}
.bq .bq-prenda{--papel:#fbf3df;position:relative;display:flex;flex-direction:column;align-items:center;min-width:0;padding:13px 5px 6px;border:0;background:none;text-align:center;isolation:isolate;transform-origin:50% -6px;transition:transform .16s cubic-bezier(.2,1.5,.4,1)}
/* La orilla es una silueta de tinta debajo del papel: así el corte de las esquinas también lleva contorno. */
.bq-prenda::before,.bq-prenda::after{content:'';position:absolute;z-index:-1;clip-path:polygon(16px 0,calc(100% - 16px) 0,100% 16px,100% calc(100% - 7px),calc(100% - 7px) 100%,7px 100%,0 calc(100% - 7px),0 16px)}
.bq-prenda::before{inset:0;background:var(--bt)}
.bq-prenda::after{inset:2.5px;background:var(--papel)}
.bq-prenda.rara{--papel:#cfeeea}
.bq-prenda.epica{--papel:linear-gradient(150deg,#ffe9a6,#ffc64a 45%,#fff0bd 58%,#ffb52e)}
.bq-ojal{position:absolute;top:6px;left:50%;width:10px;height:10px;margin-left:-5px;border-radius:50%;background:#0e4c4e;border:2px solid var(--bt)}
.bq-ojal::before{content:'';position:absolute;left:50%;bottom:4px;width:2.5px;height:21px;margin-left:-1.25px;background:var(--b-oro);border-radius:2px}
.bq-foto{position:relative;display:grid;place-items:center;width:100%;height:80px;margin-top:3px}
.bq .bq-foto canvas{position:static;width:88px;height:88px;display:block}
.bq-nada{width:46px;height:46px;color:#8a7a68}
.bq-prenda b{display:grid;place-items:center;min-height:32px;font-size:14px;font-weight:600;line-height:1.1;text-wrap:balance;overflow-wrap:anywhere}
.bq-precio{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:0 4px;min-height:25px;margin-top:3px;font-size:16px;font-weight:700;font-variant-numeric:tabular-nums}
.bq-precio small{flex-basis:100%;font-size:14px;font-weight:600;line-height:1.1;color:#8c1d2f}
.bq-precio svg:not(.bq-galleta){width:17px;height:17px}
.bq-prenda.tuya .bq-precio{color:#0d625d}
.bq-prenda.puesta .bq-precio{padding:0 10px;border-radius:13px;background:var(--b-agua);color:#fff;font-size:15px}
.bq-prenda.elegida{transform:rotate(-2.5deg) scale(1.04)}
.bq-prenda.elegida::before{inset:-3px;background:#fff}
.bq-prenda:hover:not(.elegida){transform:rotate(1.5deg)}
.bq .bq-prenda:focus-visible{outline-offset:4px;box-shadow:none}
/* Mostrador: qué es y qué hacer con ella */
.bq-mostrador{display:flex;align-items:center;gap:12px;padding:10px max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));background:var(--b-cal);border-top:var(--bl)}
.bq-dice{flex:1;min-width:0;min-height:60px}
.bq-dice h3{margin:0;font:400 19px/1.15 var(--titulo,'Caprasimo',Georgia,serif);color:var(--b-azul)}
.bq-dice em{display:inline-block;vertical-align:2px;padding:1px 8px 2px;border-radius:9px;font:600 14px/1.2 'Fredoka',ui-rounded,system-ui,sans-serif;color:var(--bt)}
.bq-dice em.rara{background:#a9e2dc}.bq-dice em.epica{background:#ffc64a}
.bq-dice p{margin:2px 0 0;font-size:15px;line-height:1.25;color:#33304a}
.bq button.bq-lleva{flex:none;min-width:116px;min-height:56px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:5px 14px;border-radius:14px;border:var(--bl);background:var(--b-oro);box-shadow:0 4px 0 var(--bt);font-size:18px;font-weight:600;line-height:1.15}
.bq-lleva span{display:flex;align-items:center;gap:5px;font-weight:700;font-variant-numeric:tabular-nums}
.bq-lleva svg:not(.bq-galleta){width:20px;height:20px}
.bq button.bq-lleva.tuya{background:var(--b-agua);color:#fff}
.bq button.bq-lleva.puesta{background:#fff}
.bq button.bq-lleva[aria-disabled=true]{background:#d9dfdc;box-shadow:none;cursor:default}
.bq button.bq-lleva:not([aria-disabled=true]):active{transform:translateY(4px);box-shadow:none}
.bq-lleva.no{animation:bq-no .3s}
@keyframes bq-no{25%{transform:translateX(-5px)}50%{transform:translateX(5px)}75%{transform:translateX(-3px)}}
@media (max-height:700px) and (orientation:portrait){.bq{grid-template-rows:auto minmax(0,.55fr) minmax(0,1fr)}}
/* Acostado o en pantalla ancha: probador a la izquierda y ropero a la derecha */
@media (min-width:700px) and (orientation:portrait){
  .bq-tendedero{grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:26px 16px;padding:24px 20px}
  .bq-foto{height:104px}.bq .bq-foto canvas{width:112px;height:112px}.bq-prenda b{font-size:16px}
}
@media (orientation:landscape){
  .bq{grid-template:auto minmax(0,1fr)/minmax(0,.82fr) minmax(0,1fr)}
  .bq-alto{grid-column:1/-1}
  .bq-ropero{border-top:0;border-left:var(--bl)}
}
@media (max-height:480px) and (orientation:landscape){
  .bq-alto{padding-top:max(5px,env(safe-area-inset-top));padding-bottom:5px}
  .bq .bq-huecos button{flex-direction:row;gap:4px;min-height:44px}.bq-huecos svg{width:18px;height:18px}
  .bq-mostrador{padding-top:6px;padding-bottom:max(7px,env(safe-area-inset-bottom))}.bq-dice{min-height:52px}.bq-dice p{font-size:14px;line-height:1.15}
  .bq button.bq-lleva{min-height:48px}
}
@media (min-width:1000px) and (min-height:620px){
  .bq-tendedero{grid-template-columns:repeat(auto-fill,minmax(138px,1fr));gap:26px 16px;padding:24px 22px}
  .bq-foto{height:104px}.bq .bq-foto canvas{width:112px;height:112px}.bq-prenda b{font-size:16px;min-height:36px}.bq-precio{font-size:18px}
  .bq .bq-huecos button{font-size:16px;min-height:62px}.bq-huecos svg{width:28px;height:28px}
  .bq-mostrador{padding:16px 22px}.bq-dice h3{font-size:25px}.bq-dice p{font-size:17px}.bq button.bq-lleva{min-width:170px;min-height:64px;font-size:21px}
}
@media (prefers-reduced-motion:reduce){.bq,.bq-lleva.no{animation:none}.bq .bq-prenda{transition:none}}
`;
