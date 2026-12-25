/**
 * Escena 3D del pueblo (mundo abierto). Usa el mismo WebGLRenderer que el
 * combate, pero con su propia escena, cámara que sigue a Matías y una capa 2D
 * con nombres, marcadores de misión, flecha al objetivo y minimapa.
 *
 * Solo dibuja: lee el estado de `crearAldea` y nunca decide nada del juego.
 * Sirve para cualquier tierra: `arte(mapa)` trae su suelo, luz y construcciones
 * (contrato en docs/PLAN_TIERRAS.md). `montarPueblo` es el arte de Villa Pug.
 */

import { crearOrillas } from './arte-caminos.js';
import { fotoMapa } from './mapa-vista.js';
import * as THREE from 'three';
import { clamp, corto, muelle, resolverMuelle, TAU, MUNDOS } from './datos.js';
import { conSilueta, crearProyectil, GEO, crearGalleta, LUZ_BORDE, soltarModelo } from './modelos.js';
import { crearGato } from './personajes.js';
import { crearParticulas } from './escena.js';
import { posar } from './animacion.js';
import { crearDelElenco, RETRATOS } from './retratos.js';
import { crearLobo, crearCangrejo, crearAnima, crearDescosido, moverCriatura } from './criaturas.js';
import { FAUNA } from './tierras.js';
import { prendasPuestas, huellaPuesta } from './ropa.js';
import { alCambiarBolsa } from './bolsa.js';
import { crearObjetoMision, crearTesoro } from './objetos-arte.js';
import { VIENTO, crearArbolado, crearPasto, crearCempasuchil, crearMilpa, crearPiso, crearCerros, dibujarMapaPueblo, recortarPlantas, soltarPlantas } from './pueblo-natura.js';
import { crearConstrucciones, crearPortalPueblo, crearAnimalito } from './pueblo-arte.js';

const ESCALA_PERSONAJE = 1.55;
const INCLINA_ALDEA = (48 * Math.PI) / 180;
const FOV_ALDEA = 34;
const TONO_PORTAL = ['#ffb347', '#4fd08a', '#ff7fb0', '#6fa8ff', '#b562f0', '#7dff6a', '#8f9bff'];

/** El arte de Villa Pug: hora dorada, sol cálido y bajo, sombras violetas. */
export function montarPueblo(mapa) {
  const raiz = new THREE.Group(), decor = mapa.decor;
  raiz.add(crearPiso(), crearCerros(), crearArbolado(decor));
  const pasto = crearPasto(decor);
  // El pasto va al final: sus hojas no deben encender la silueta de nadie.
  pasto.traverse((n) => { n.renderOrder = 4; });
  raiz.add(pasto);
  for (const o of decor) {
    if (o.tipo === 'cempasuchil') raiz.add(crearCempasuchil(o));
    if (o.tipo === 'milpa') raiz.add(crearMilpa(o));
  }
  const { raiz: construido, vivo } = crearConstrucciones(decor);
  raiz.add(construido);
  let repique = 0;
  return {
    raiz,
    luz: { aire: '#f3cfa2', cielo: '#ffe9cf', suelo: '#7a6a9c', ambiente: 1.35, sol: '#ffd9a0', solFuerza: 2.9, solDir: [-14, 19, 9], borde: '#ffe0b0', bordeFuerza: 0.42, neblina: [6, 40] },
    repicar: () => { repique = 4; },
    aligerar: () => { pasto.visible = false; },
    recortar: recortarPlantas,
    soltar: soltarPlantas,
    avanzar(dt, t, { x: camX, z: camZ, zona, brillo, polvo }) {
      if (vivo.aspas) vivo.aspas.rotation.z = t * 0.55;
      if (vivo.caldero?.userData.sopa) vivo.caldero.userData.sopa.rotation.z = t;
      repique = Math.max(0, repique - dt);
      vivo.campanas.forEach((c, i) => { c.rotation.z = Math.sin(t * 7 + i * 1.3) * Math.min(1, repique / 2) * 0.75; });
      const cerca = (x, z, d) => Math.abs(x - camX) < d && Math.abs(z - camZ) < d;
      for (const [x, y, z] of vivo.humos) if (cerca(x, z, 22) && Math.random() < dt * 2.2) polvo.emitir(x, y, z, { n: 1, vel: 0.25, vy: 0.9, vida: 2.4, tam: 0.75, colores: ['#fff3e2', '#eadbd6'], gravedad: -0.15 });
      if (vivo.fuente && cerca(...vivo.fuente, 18)) for (let i = 0; i < 2; i++) if (Math.random() < dt * 26) { const a = Math.random() * TAU; brillo.emitir(vivo.fuente[0] + Math.cos(a) * 0.1, 2.35, vivo.fuente[1] + Math.sin(a) * 0.1, { n: 1, vel: 1.1, vy: 1.7, vida: 0.75, tam: 0.17, colores: ['#c6f4ff', '#ffffff'], gravedad: 6.5, dir: a, abanico: 0.2 }); }
      // Lo que flota en el aire de cada zona: pétalos, hojas, luciérnagas, destellos, esporas.
      if (Math.random() < dt * 7) {
        const x = camX + (Math.random() - 0.5) * 20, z = camZ + (Math.random() - 0.5) * 16;
        if (zona === 'bosque') brillo.emitir(x, 0.5 + Math.random() * 1.6, z, { n: 1, vel: 0.3, vy: 0.25, vida: 2, tam: 0.24, colores: ['#e8ff8a', '#fff2a8'], gravedad: 0 });
        else if (zona === 'cristal') brillo.emitir(x, 0.3 + Math.random() * 2, z, { n: 1, vel: 0.1, vy: 0.4, vida: 1.2, tam: 0.26, colores: ['#cfe6ff', '#e6ccff', '#ffffff'], gravedad: 0 });
        else if (zona === 'guarida') brillo.emitir(x, 0.1, z, { n: 1, vel: 0.2, vy: 0.9, vida: 2, tam: 0.24, colores: ['#c05cff', '#8a4dff'], gravedad: 0 });
        else if (zona === 'raices') polvo.emitir(x, 3.4, z, { n: 1, vel: 0.5, vy: -0.4, vida: 3, tam: 0.2, colores: ['#d98a3a', '#b5a03e'], gravedad: 0.2, arrastre: 0.6 });
        else polvo.emitir(x, 3.4, z, { n: 1, vel: 0.6, vy: -0.4, vida: 3, tam: 0.17, colores: ['#cfc4ff', '#ff9cc0', '#ffd0a0'], gravedad: 0.2, arrastre: 0.6 });
      }
    },
  };
}

/** Qué modelo le toca a cada enemigo suelto, y a él mismo ya libre. */
function crearSuelto(clase, hechizado, id) {
  if (clase === 'lobo') return crearLobo({ hechizado });
  if (clase === 'cangrejo') return crearCangrejo({ hechizado });
  if (clase === 'anima') return crearAnima({ hechizado });
  if (hechizado) return crearGato({ hechizado: true, delgado: clase === 'veloz', tam: clase === 'veloz' ? 0.9 : 1 });
  const pal = [['#f29a4a', '#c0621f'], ['#e9e3d8', '#b8ad9c'], ['#3a3330', '#1e1a18'], ['#d8b48a', '#a5825a']][id % 4];
  return crearGato({ pelo: pal[0], raya: pal[1], ojos: '#f2d14a', tam: 0.95 });
}
const moverSuelto = (m, pose, clase) => (clase === 'gato' || clase === 'veloz' ? posar : moverCriatura)(m, pose);
const TIMIDOS = ['gallina', 'pollito', 'gallo', 'ardilla', 'conejo', 'rana', 'cangrejito'], SALTONES = { rana: 0.34, conejo: 0.26, ardilla: 0.12 };
const ESCALA_VECINO = { abuelita: 1.06, roble: 1, vela: 1 };

/** Lo que se ve del pueblo. */
export function crearVistaAldea({ render, post, lienzo, caja, aldea, arte = montarPueblo, pintarMapa = dibujarMapaPueblo, calmado }) {
  const T = aldea.mapa, LADO_MAPA = (T.lado.x + 8) * 2;
  const escena = new THREE.Scene();
  const suelo = arte(T), L = suelo.luz;
  escena.background = new THREE.Color(L.aire);
  escena.fog = new THREE.Fog(L.aire, 30, 70);
  const camara = new THREE.PerspectiveCamera(FOV_ALDEA, 1, 1, 200);

  escena.add(new THREE.HemisphereLight(L.cielo, L.suelo, L.ambiente));
  const sol = new THREE.DirectionalLight(L.sol, L.solFuerza);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, near: 1, far: 80 });
  sol.shadow.bias = -0.0008;
  sol.shadow.normalBias = 0.03;
  escena.add(sol, sol.target);

  escena.add(suelo.raiz);
  const orillas = crearOrillas(T);
  escena.add(orillas.raiz);

  // ── Portales ──
  const seAbre = (p) => (p.a ? aldea.pasajeAbierto(p.a) : aldea.portalAbierto(p.mundo));
  const ARCOS = [...T.portales.map((p) => ({ ...p, nombre: MUNDOS[p.mundo].nombre, tono: TONO_PORTAL[p.mundo] })), ...T.pasajes];
  const portales = ARCOS.map((p, i) => {
    const m = crearPortalPueblo(p.tono);
    m.position.set(p.x, 0, p.z);
    escena.add(m);
    return { ...p, fase: i, m, ...m.userData, abre: seAbre(p) ? 1 : 0 };
  });

  // ── Animales ──
  const fauna = [];
  const suelta = (tipo, x, z, r, n) => { for (let i = 0; i < n; i++) { const m = crearAnimalito(tipo, i); m.scale.setScalar(tipo === 'mariposa' ? 1.5 : tipo === 'pollito' ? 1.1 : 1.25); escena.add(m); const a = Math.random() * TAU; fauna.push({ tipo, m, cx: x, cz: z, r, x: x + Math.cos(a) * r * 0.6, z: z + Math.sin(a) * r * 0.6, dir: a, reloj: Math.random() * 3, i, vuela: 0, andar: 0 }); } };
  for (const [tipo, x, z, r, n] of FAUNA[T.clave] || []) suelta(tipo, x, z, r, n);

  // ── Vecinos ──
  const vecinos = Object.fromEntries(Object.keys(T.vecinos).map((k) => [k, crearDelElenco(k)]));
  for (const [clave, m] of Object.entries(vecinos)) {
    m.scale.setScalar(ESCALA_PERSONAJE * (ESCALA_VECINO[clave] || 1));
    m.userData.clave = clave;
    escena.add(m);
  }

  // ── Héroes ──
  const firmaDeRopa = () => JSON.stringify([prendasPuestas('matias'), prendasPuestas('gio'), huellaPuesta('matias')?.forma]);
  let matias, gio, huella = null;
  /** Se rehacen al cambiar de ropa. */
  function vestirHeroes() {
    for (const m of [matias, gio]) if (m) { escena.remove(m); soltarModelo(m); }
    matias = conSilueta(crearDelElenco('matias', prendasPuestas('matias')), '#ffcf5c');
    gio = conSilueta(crearDelElenco('gio', prendasPuestas('gio')), '#5fe0d2');
    huella = huellaPuesta('matias');
    for (const m of [matias, gio]) { m.scale.setScalar(ESCALA_PERSONAJE); escena.add(m); }
    firmaRopa = firmaDeRopa();
  }
  let firmaRopa = '';
  vestirHeroes();
  const dejarDeOir = alCambiarBolsa(() => { if (firmaDeRopa() !== firmaRopa) vestirHeroes(); });

  // ── Compañía y El Descosido ──
  const amigo = T.companero ? conSilueta(crearDelElenco(T.companero.clave), '#9fd0ff') : null;
  if (amigo) { amigo.scale.setScalar(ESCALA_PERSONAJE); amigo.visible = false; escena.add(amigo); }
  const coco = T.descosido ? crearDescosido() : null;
  if (coco) { coco.scale.setScalar(1.35); coco.visible = false; escena.add(coco); }
  let miedo = 0, velo = 0;
  const rostro = new THREE.Vector3();

  // ── Galletas tiradas: unas cuantas que se acomodan donde hagan falta ──
  const galletas = Array.from({ length: 18 }, () => { const m = crearGalleta(); m.visible = false; escena.add(m); return m; });

  // ── Actores que van y vienen ──
  const actores = new THREE.Group();
  escena.add(actores);
  const mapaActores = new Map();
  function obtenerActor(id, crear) {
    let m = mapaActores.get(id);
    if (!m) { m = crear(); actores.add(m); mapaActores.set(id, m); }
    m.userData.visto = true;
    return m;
  }

  const brillo = crearParticulas(500, true);
  const polvo = crearParticulas(300, false);
  escena.add(brillo.objeto, polvo.objeto);

  // Aros que se abren en el piso.
  const ondas = [];
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(GEO.anillo(), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    m.userData = { t: 1, dur: 1, r: 1 };
    escena.add(m);
    ondas.push(m);
  }
  function onda(x, z, color, r = 1.4, dur = 0.5) {
    const m = ondas.find((o) => !o.visible) || ondas[0];
    m.visible = true;
    m.position.set(x, 0.06, z);
    m.material.color.set(color);
    Object.assign(m.userData, { t: 0, dur, r });
  }

  // Marca del objetivo en el piso.
  const marca = new THREE.Mesh(GEO.anillo(), new THREE.MeshBasicMaterial({ color: '#ffd36a', transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
  marca.rotation.x = -Math.PI / 2;
  escena.add(marca);
  const ctxArte = { x: 0, z: 0, heroe: null, zona: null, brillo, polvo, calma: false, mision: 0, fin: false, encendida: aldea.encendida };

  // ── Capa 2D ──
  const capa = document.createElement('canvas');
  Object.assign(capa.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', display: 'none' });
  if (lienzo.parentElement === caja) lienzo.after(capa); else caja.appendChild(capa);
  const c2 = capa.getContext('2d');
  let ancho = 1, alto = 1, dpr = 1;

  // Minimapa pre-pintado.
  const mini = document.createElement('canvas');
  mini.width = mini.height = 1100;
  pintarMapa(mini.getContext('2d'), 1100, T);
  // En cuanto carga, el retrato de verdad toma el lugar del dibujo.
  fotoMapa(T.clave, (f) => mini.getContext('2d').drawImage(f, 0, 0, 1100, 1100));

  const textos = [];
  const tmp = new THREE.Vector3();
  const tamRender = new THREE.Vector2();
  let camX = 0, camZ = 0, acerca = 0, primera = true, recorteX = 1e9, recorteZ = 0, recorteM = 0;
  const gasto = { mallas: 0, triangulos: 0 };

  function aPantalla(x, y, z) {
    tmp.set(x, y, z).project(camara);
    return { x: (tmp.x * 0.5 + 0.5) * ancho, y: (-tmp.y * 0.5 + 0.5) * alto, delante: tmp.z < 1 };
  }

  function distanciaAldea() {
    const tv = Math.tan((FOV_ALDEA * Math.PI) / 360);
    const dAncho = 13 / (2 * tv * camara.aspect);
    // En pantallas altas (tablet, PC) se ve más pueblo; en el teléfono manda el ancho.
    const fondo = clamp(alto / 40, 17, 26);
    const dFondo = (fondo * Math.sin(INCLINA_ALDEA)) / (2 * tv);
    return clamp(Math.max(dAncho, dFondo), 18, 46);
  }

  function medir() {
    render.getSize(tamRender);
    ancho = Math.max(1, tamRender.x);
    alto = Math.max(1, tamRender.y);
    dpr = render.getPixelRatio();
    const w = Math.round(ancho * dpr), h = Math.round(alto * dpr);
    if (capa.width !== w || capa.height !== h) { capa.width = w; capa.height = h; }
    camara.aspect = ancho / alto;
    camara.updateProjectionMatrix();
    brillo.material.uniforms.escala.value = alto * dpr * 0.9;
    polvo.material.uniforms.escala.value = alto * dpr * 0.9;
  }

  // ── Efectos por evento ──
  function efectos(A) {
    for (const ev of A.eventos) {
      switch (ev.tipo) {
        case 'disparo':
          polvo.emitir(ev.x, 0.1, ev.z, { n: 3, vel: 1, vy: 0.6, vida: 0.4, tam: 0.3, colores: ['#e3cfb0'], gravedad: 0.5 });
          break;
        case 'impacto':
          brillo.emitir(ev.x, 0.6, ev.z, { n: ev.critico ? 16 : 8, vel: ev.critico ? 5 : 3, vy: 2, vida: 0.4, tam: ev.critico ? 0.4 : 0.28, colores: ev.arma === 'ovillo' ? ['#ffb35c', '#ffe1b0'] : ['#fff4c4', '#ffffff', '#ffd36a'], dir: ev.a, abanico: 2.4 });
          if (ev.critico) onda(ev.x, ev.z, '#ffb03a', 1.2, 0.35);
          break;
        case 'numero':
          textos.push({ x: ev.x, z: ev.z, y: 1.3, texto: String(ev.n), color: ev.critico ? '#ffb03a' : '#ffffff', t: 0, dur: 0.8, grande: ev.critico });
          break;
        case 'liberado':
          brillo.emitir(ev.x, 0.6, ev.z, { n: 22, vel: 4, vy: 3.5, vida: 0.8, tam: 0.35, colores: ['#ff8fb1', '#ffd36a', '#b8f0ff', '#ffffff'] });
          onda(ev.x, ev.z, '#ff8fb1', 1.8, 0.5);
          textos.push({ x: ev.x, z: ev.z, y: 1.6, texto: '♥', color: '#ff6f9f', t: 0, dur: 1, grande: true });
          break;
        case 'aparece':
          brillo.emitir(ev.x, 0.4, ev.z, { n: 14, vel: 2.5, vy: 2, vida: 0.6, tam: 0.35, colores: ['#c05cff', '#7a2cff', '#f3d6ff'] });
          onda(ev.x, ev.z, '#b04cff', 1.2, 0.6);
          break;
        case 'herido':
          brillo.emitir(ev.x, 0.6, ev.z, { n: 10, vel: 3, vy: 2, vida: 0.4, tam: 0.3, colores: ['#ff6b6b', '#ffd0d0'] });
          break;
        case 'recoge':
          brillo.emitir(ev.x, 0.6, ev.z, { n: 26, vel: 3, vy: 4.5, vida: 0.9, tam: 0.38, colores: [ev.color || '#ffd36a', '#ffffff', '#ffd36a'], gravedad: 3 });
          onda(ev.x, ev.z, ev.color || '#ffd36a', 1.6, 0.5);
          break;
        case 'sitio':
          if (ev.sitio === 'campana') { suelo.repicar?.(); onda(ev.x, ev.z, '#ffd36a', 3, 1); for (const f of fauna) if (f.tipo === 'paloma' && f.vuela <= 0 && f.cx < -10) { f.dura = f.vuela = 5 + Math.random() * 2; f.dir = Math.random() * TAU; } }
          else if (ev.sitio === 'fuente') brillo.emitir(A.heroe.x, 0.8, A.heroe.z, { n: 30, vel: 2.5, vy: 4, vida: 0.9, tam: 0.3, colores: ['#8fe0ff', '#ffffff', '#6ee07a'], gravedad: 4 });
          else if (ev.sitio === 'kiosco') { onda(0, 0, '#ff8fb1', 5, 1); brillo.emitir(0, 2.8, 0, { n: 46, vel: 4, vy: 4, vida: 1.5, tam: 0.3, colores: ['#ff5d8f', '#ffd36a', '#33c0b0', '#ffffff'], gravedad: 3.5 }); }
          else if (ev.sitio === 'panaderia') brillo.emitir(A.heroe.x, 0.8, A.heroe.z, { n: 16, vel: 2.4, vy: 2.5, vida: 0.7, tam: 0.24, colores: ['#e2a95e', '#ffe0a8'], gravedad: 5 });
          else if (ev.sitio === 'pozo') brillo.emitir(ev.x, 0.9, ev.z, { n: 18, vel: 1, vy: 3.5, vida: 1, tam: 0.3, colores: ['#ffd36a', '#8fe0ff'], gravedad: 3 });
          break;
        case 'dinero':
          brillo.emitir(ev.x, 0.5, ev.z, { n: 6, vel: 2, vy: 3, vida: 0.5, tam: 0.24, colores: ['#ffd36a', '#e2a95e', '#fff4c4'], gravedad: 5 });
          textos.push({ x: ev.x, z: ev.z, y: 1.2, texto: `+${ev.n}`, color: '#ffd36a', t: 0, dur: 0.7, grande: ev.n > 4 });
          break;
        case 'enciende':
          brillo.emitir(ev.x, 0.8, ev.z, { n: 50, vel: 3, vy: 5, vida: 1.3, tam: 0.36, colores: ['#ff9a3d', '#ffd36a', '#fff4c4'], gravedad: 1.5 });
          onda(ev.x, ev.z, '#ffb03a', 3.3, 0.9);
          break;
        case 'dz-salvo':
          if (A.heroe) onda(A.heroe.x, A.heroe.z, '#ffd36a', 3, 0.8);
          break;
        case 'dz-paso':
          polvo.emitir(ev.x, 0.1, ev.z, { n: 5, vel: 1.6, vy: 0.8, vida: 0.7, tam: 0.45, colores: ['#1a141c', '#3a2c30'], gravedad: 0.4 });
          break;
        case 'viaje':
          primera = true;
          brillo.emitir(ev.x, 0.4, ev.z, { n: 34, vel: 2.4, vy: 5, vida: 1, tam: 0.36, colores: ['#ffd36a', '#c9a4ff', '#ffffff'], gravedad: 2 });
          onda(ev.x, ev.z, '#ffd36a', 2.6, 0.7);
          break;
        case 'dice':
          hablando.push({ x: ev.x, z: ev.z, hasta: relojAldea + 0.5 + (ev.texto || '').length * 0.045 });
          textos.push({ x: ev.x, z: ev.z, y: 2.1, texto: ev.texto, color: '#fff6e6', t: 0, dur: 1.6 });
          break;
        case 'texto':
          textos.push({ x: ev.x, z: ev.z, y: 2, texto: ev.texto, color: '#ffd36a', t: 0, dur: 1.3, grande: true });
          break;
        case 'despejada':
          if (A.heroe) for (let i = 0; i < 4; i++) brillo.emitir(A.heroe.x, 1, A.heroe.z, { n: 18, vel: 5, vy: 6, vida: 1.2, tam: 0.4, colores: ['#ffd36a', '#ff8fb1', '#7fd8ff', '#9be07a'], gravedad: 4 });
          break;
        case 'nivel':
          if (A.heroe) { brillo.emitir(A.heroe.x, 0.2, A.heroe.z, { n: 40, vel: 1.5, vy: 7, vida: 1.2, tam: 0.4, colores: ['#ffd36a', '#fff4c4'], gravedad: -1 }); onda(A.heroe.x, A.heroe.z, '#ffd36a', 2.6, 0.7); }
          break;
        default:
      }
    }
  }

  // Resortes de cada héroe: arrancar estira, frenar aplasta y levanta polvo,
  // girar ladea el cuerpo, y las orejas y la cola llegan tarde.
  const resortes = [0, 1].map(() => ({ estira: muelle(0), ladeo: muelle(0), oreja: muelle(0), cola: muelle(0), antes: false, giro: 0 }));
  /** Quién está diciendo algo ahora: el globo guarda dónde salió. */
  const hablando = [];
  let relojAldea = 0;
  const diceAlgo = (x, z) => (hablando.some((d) => Math.hypot(d.x - x, d.z - z) < 0.7) ? 1 : 0);
  function poseDe(q, t, i, dt) {
    const R = resortes[i], paso = Math.max(dt, 0.001);
    const vuelta = clamp(corto(q.dir - R.giro) / paso, -9, 9);
    R.giro = q.dir;
    if (q.moviendo !== R.antes) {
      R.antes = q.moviendo;
      R.estira.vel += q.moviendo ? 9 : -12;
      R.oreja.vel += q.moviendo ? -7 : 9;
      polvo.emitir(q.x, 0.08, q.z, { n: q.moviendo ? 4 : 7, vel: 1.5, vy: 0.5, vida: 0.5, tam: 0.32, colores: ['#e3cfb0', '#cdb38f'], gravedad: 0.6, arrastre: 3, dir: q.moviendo ? q.dir + Math.PI : q.dir, abanico: 1.4 });
    }
    R.ladeo.obj = q.moviendo ? -vuelta * 0.035 : 0;
    R.oreja.obj = q.moviendo ? -0.45 : 0.1;
    R.cola.obj = Math.sin(t * (q.moviendo ? 11 : 4)) * (q.moviendo ? 1 : 0.6) - vuelta * 0.06;
    resolverMuelle(R.estira, paso, 230, 13);
    resolverMuelle(R.ladeo, paso, 120, 13);
    resolverMuelle(R.oreja, paso, 130, 7);
    resolverMuelle(R.cola, paso, 220, 12);
    return {
      andar: q.andar, moviendo: q.moviendo, estira: R.estira.v, agacho: 0, inclina: clamp(R.ladeo.v, -0.3, 0.3), orejaI: R.oreja.v + R.ladeo.v, orejaD: R.oreja.v - R.ladeo.v,
      tranquilo: !q.moviendo && q.quieto > 6 && !q.ataque, cola: R.cola.v, golpe: q.golpe || 0, t, desfase: i * 1.7,
      ataque: q.ataque || 0, estilo: q.clave === 'gio' ? 'zarpazo' : 'ladrido', habla: diceAlgo(q.x, q.z), serio: q.invul > 0,
    };
  }

  /** Actuación de un vecino según lo que la simulación dice que hace. */
  function actuar(m, v, t, dt, n) {
    const acto = v.acto, E = m.userData.partes?.extra || {};
    const pose = { andar: v.andar, moviendo: v.moviendo, estira: 0, agacho: 0, orejaI: 0.3, orejaD: -0.3, cola: Math.sin(t * 2.5 + n) * 0.6, golpe: 0, t, desfase: n, habla: diceAlgo(v.x, v.z), serio: ['atiende', 'saluda', 'cocina', 'teje', 'riega', 'pica'].includes(acto) };
    if (acto === 'atiende' || acto === 'saluda') Object.assign(pose, { feliz: true, cola: Math.sin(t * 9) * 0.9 });
    if (acto === 'baila') Object.assign(pose, { contento: true, salto: Math.abs(Math.sin(t * 6 + n)) * 0.22, inclina: Math.sin(t * 6 + n) * 0.2, estira: Math.sin(t * 12 + n * 2) * 0.6 });
    if (acto === 'juega') Object.assign(pose, { feliz: true, salto: Math.abs(Math.sin(t * 8 + n)) * 0.3, estira: Math.cos(t * 16 + n * 2) * 0.7 });
    if (acto === 'teje' || (acto === 'mira' && n % 2)) pose.tranquilo = true;
    if (acto === 'pica') { const k = (t * 0.8 + n) % 1; pose.agacho = k > 0.6 ? 0.9 : 0; pose.estira = k < 0.6 ? k * 1.2 : -0.8; }
    if (acto === 'riega') pose.inclina = 0.1 + Math.sin(t * 2) * 0.05;
    if (m.userData.especie === 'pug' || m.userData.especie === 'nutria') posar(m, pose); else moverCriatura(m, pose);
    const P = m.userData.partes || {};
    // Si Matías anda cerca, lo siguen con la mirada.
    const he = aldea.A.heroe, dhe = Math.hypot(he.x - v.x, he.z - v.z), K = P.cabeza;
    if (K) {
      const hacia = dhe < 4.5 ? clamp(corto(v.dir - Math.atan2(he.z - v.z, he.x - v.x)), -0.95, 0.95) : 0;
      const g = m.userData.mirada = (m.userData.mirada || 0) + (hacia - (m.userData.mirada || 0)) * Math.min(1, dt * 5);
      K.rotation.y += g;
    }
    if (acto === 'saluda' && P.patas?.[1]) { P.patas[1].rotation.x = -1.9 + Math.sin(t * 11) * 0.35; P.patas[1].scale.y = 1.35; }
    if (E.tejido) { E.tejido.rotation.z = acto === 'teje' ? Math.sin(t * 9) * 0.22 : 0; E.tejido.rotation.x = acto === 'teje' ? Math.sin(t * 9 + 1.4) * 0.14 : 0; }
    if (E.herramienta) {
      const H = E.herramienta, b = H.userData.r0 || (H.userData.r0 = H.rotation.clone());
      H.rotation.copy(b);
      if (acto === 'pica') {
        const k = (t * 0.8 + n) % 1, g = k < 0.6 ? -k * 1.4 : -0.84 + Math.min(1, (k - 0.6) / 0.09) * 1.9 * (1 - Math.max(0, k - 0.7) * 1.8);
        H.rotation.x += g;
        if (k > 0.68 && (H.userData.k ?? 1) <= 0.68) { const fx = v.x + Math.cos(v.dir) * 0.9, fz = v.z + Math.sin(v.dir) * 0.9; brillo.emitir(fx, 0.25, fz, { n: 7, vel: 2.4, vy: 2.4, vida: 0.35, tam: 0.2, colores: ['#ffe08a', '#ffffff'], gravedad: 7 }); polvo.emitir(fx, 0.12, fz, { n: 4, vel: 0.8, vy: 0.7, vida: 0.5, tam: 0.3, colores: ['#cdb38f'], gravedad: 0.6 }); }
        H.userData.k = k;
      } else if (acto === 'cocina') { H.rotation.y += t * 3.2; H.rotation.z += 0.25; }
    }
    if (acto === 'cocina' && Math.random() < dt * 5) polvo.emitir(v.x + Math.cos(v.dir) * 0.7, 0.9, v.z + Math.sin(v.dir) * 0.7, { n: 1, vel: 0.2, vy: 1, vida: 1.1, tam: 0.4, colores: ['#fff7ea'], gravedad: -0.3 });
    if (acto === 'riega' && Math.random() < dt * 16) brillo.emitir(v.x + Math.cos(v.dir) * 0.75, 0.7, v.z + Math.sin(v.dir) * 0.75, { n: 1, vel: 0.5, vy: 0.5, vida: 0.45, tam: 0.16, colores: ['#8fe0ff', '#ffffff'], gravedad: 6, dir: v.dir, abanico: 0.7 });
    if (acto === 'baila' && Math.random() < dt * 2) textos.push({ x: v.x, z: v.z, y: 1.9, texto: Math.random() < 0.5 ? '♪' : '♫', color: '#ffd36a', t: 0, dur: 1, grande: true });
    if (v.moviendo && Math.random() < dt * 5) polvo.emitir(v.x, 0.08, v.z, { n: 1, vel: 0.5, vy: 0.4, vida: 0.4, tam: 0.26, colores: ['#e3cfb0'], gravedad: 0.6, arrastre: 3 });
  }

  /** Gallinas que picotean, palomas que se espantan, patos y mariposas. */
  function moverFauna(A, dt, t) {
    const h = A.heroe;
    for (const f of fauna) {
      const m = f.m, dh = Math.hypot(h.x - f.x, h.z - f.z);
      m.visible = dh < 30;
      if (!m.visible) continue;
      f.reloj -= dt;
      if (f.tipo === 'mariposa') {
        const a = t * 0.5 + f.i * 2.1 + f.cx;
        m.position.set(f.cx + Math.sin(a) * f.r * 0.7 + Math.sin(a * 2.3) * 0.8, 0.9 + Math.sin(a * 3.1) * 0.35, f.cz + Math.cos(a * 1.3) * f.r * 0.7);
        m.rotation.y = a * 1.4;
        m.userData.alas.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.abs(Math.sin(t * 13 + f.i)) * 1.2; });
        f.x = m.position.x; f.z = m.position.z;
        continue;
      }
      if (f.tipo === 'paloma') {
        // Se espantan si alguien se acerca corriendo y regresan al rato.
        if (f.vuela <= 0 && dh < 1.9 && h.moviendo) { f.vuela = 5 + Math.random() * 2; f.dir = Math.atan2(f.z - h.z, f.x - h.x) + (Math.random() - 0.5); polvo.emitir(f.x, 0.3, f.z, { n: 3, vel: 1, vy: 1.4, vida: 0.7, tam: 0.18, colores: ['#ffffff', '#dfe1ea'], gravedad: 1.4 }); f.dura = f.vuela; }
        if (f.vuela > 0) {
          f.vuela -= dt;
          const k = 1 - Math.max(0, f.vuela) / f.dura, arco = Math.sin(k * Math.PI), a = f.dir + k * TAU;
          m.position.set(f.x + (Math.cos(a) - Math.cos(f.dir)) * 4 * arco, arco * 5.5, f.z + (Math.sin(a) - Math.sin(f.dir)) * 4 * arco);
          m.rotation.y = -a; m.rotation.x = 0;
          m.userData.alas.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(t * 26 + f.i) * 1.1; });
          continue;
        }
        m.userData.alas.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * 1.1; });
      }
      const pica = f.reloj < 0.9;
      if (f.reloj <= 0) { f.reloj = 1.6 + Math.random() * 2.6; const lejos = Math.hypot(f.cx - f.x, f.cz - f.z) > f.r; f.dir = lejos ? Math.atan2(f.cz - f.z, f.cx - f.x) : Math.random() * TAU; }
      const huye = TIMIDOS.includes(f.tipo) && dh < (f.tipo === 'conejo' || f.tipo === 'ardilla' ? 2.8 : 1.5);
      if (huye) f.dir = Math.atan2(f.z - h.z, f.x - h.x);
      const vel = huye ? (f.tipo === 'conejo' || f.tipo === 'ardilla' ? 5 : 3) : f.tipo === 'pato' ? 0.35 : pica ? 0 : 0.6;
      const nx = f.x + Math.cos(f.dir) * vel * dt, nz = f.z + Math.sin(f.dir) * vel * dt;
      if (Math.hypot(nx - f.cx, nz - f.cz) < f.r * 1.3) { f.x = nx; f.z = nz; f.andar += vel * dt * 14; }
      const g = Math.PI / 2 - f.dir + (f.tipo === 'cangrejito' ? Math.PI / 2 : 0), d = Math.atan2(Math.sin(g - m.rotation.y), Math.cos(g - m.rotation.y));
      m.rotation.y += d * Math.min(1, dt * 6);
      m.position.set(f.x, f.tipo === 'pato' ? 0.0 + Math.sin(t * 2 + f.i) * 0.02 : Math.abs(Math.sin(f.andar * (SALTONES[f.tipo] ? 0.32 : 1))) * (SALTONES[f.tipo] || 0.05), f.z);
      if (f.tipo === 'pato') m.rotation.z = Math.sin(t * 1.7 + f.i) * 0.04;
      else {
        const baja = pica && !huye ? Math.max(0, Math.sin(t * 9 + f.i)) : 0, K = m.userData.cabeza;
        if (K) K.rotation.x = baja * 0.9; else m.rotation.x = baja * 0.5;
        if (m.userData.alas) m.userData.alas.forEach((w, i) => { w.rotation.z = huye ? (i ? 1 : -1) * Math.abs(Math.sin(t * 26 + f.i)) * 0.9 : 0; });
      }
    }
  }

  /** Huella comprada en la tienda: estrellas, corazones, flores… */
  let pisada = 0;
  function pisar(q, dt) {
    pisada += dt;
    if (pisada < 0.13) return;
    pisada = 0;
    brillo.emitir(q.x - Math.cos(q.dir) * 0.4, 0.15, q.z - Math.sin(q.dir) * 0.4, { n: 2, vel: 0.5, vy: 0.8, vida: 0.9, tam: 0.32, colores: huella.colores, gravedad: huella.forma === 'burbuja' ? -0.6 : 0.6, arrastre: 2 });
    const signo = { flor: '✿', corazon: '♥', estrella: '★' }[huella.forma];
    if (signo && Math.random() < 0.5) textos.push({ x: q.x - Math.cos(q.dir) * 0.6 + (Math.random() - 0.5) * 0.5, z: q.z - Math.sin(q.dir) * 0.6, y: 0.2, texto: signo, color: huella.colores[0], t: 0, dur: 0.8 });
  }

  /** Quien acompaña, El Descosido y las galletas. */
  function moverExtras(A, dt, t) {
    const h = A.heroe, q = A.amigo;
    if (amigo) {
      amigo.visible = !!q;
      if (q) {
        amigo.position.set(q.x, 0, q.z);
        amigo.rotation.y += corto(Math.PI / 2 - q.dir - amigo.rotation.y) * Math.min(1, dt * 10);
        moverCriatura(amigo, { andar: q.andar, moviendo: q.moviendo, estira: 0, agacho: 0, orejaI: 0.2, orejaD: 0.2, cola: Math.sin(t * 5) * 0.5, golpe: 0, ataque: q.ataque, tranquilo: q.quieto > 5, t, desfase: 2 });
        if (q.moviendo && Math.random() < dt * 7) polvo.emitir(q.x, 0.08, q.z, { n: 1, vel: 0.6, vy: 0.4, vida: 0.45, tam: 0.3, colores: ['#cdbfa0'], gravedad: 0.6, arrastre: 3 });
      }
    }
    const D = A.descosido;
    if (coco && D) {
      const fuera = D.estado === 'lejos';
      // Se desdibuja al irse: retrocede hacia lo oscuro sin dejar de verte.
      velo = clamp(velo + (fuera ? -dt * 1.4 : dt * 2.5), 0, 1);
      coco.visible = velo > 0.02;
      if (coco.visible) {
        const atras = fuera ? (1 - velo) * 5 : 0;
        coco.position.set(D.x - Math.cos(D.dir) * atras, 0, D.z - Math.sin(D.dir) * atras);
        coco.rotation.y += corto(Math.PI / 2 - D.dir - coco.rotation.y) * Math.min(1, dt * (D.estado === 'corre' ? 9 : 4));
        coco.scale.setScalar(1.35 * (0.6 + velo * 0.4));
        const estado = { ve: 'acecha', corre: D.enredo > 0 ? 'busca' : 'corre', lejos: 'busca' }[D.estado] || D.estado;
        moverCriatura(coco, { estado, t, calma: ctxArte.calma, andar: D.andar, moviendo: D.moviendo, boca: D.estado === 've' ? clamp(D.t, 0, 1) : D.estado === 'corre' ? 0.7 : D.estado === 'atrapa' ? 1 : 0.1 });
        if (Math.random() < dt * 14) polvo.emitir(D.x + (Math.random() - 0.5), 0.3 + Math.random() * 3, D.z + (Math.random() - 0.5), { n: 1, vel: 0.4, vy: 0.2, vida: 1.2, tam: 0.7, colores: ['#0d0a12', '#1c1420'], gravedad: -0.1 });
      }
      miedo += ((D.peligro || 0) - miedo) * Math.min(1, dt * 3);
    }
    let n = 0;
    for (const g of A.galletas) {
      if (g.vuelve > 0 || n >= galletas.length || Math.abs(g.x - h.x) > 13 || Math.abs(g.z - h.z) > 15) continue;
      const m = galletas[n++];
      m.visible = true;
      m.position.set(g.x, 0.42 + Math.sin(t * 3 + g.id) * 0.07, g.z);
      m.rotation.y = t * 1.8 + g.id;
    }
    for (; n < galletas.length; n++) galletas[n].visible = false;
  }

  function sincronizar(A, dt, t) {
    relojAldea = t;
    for (let i = hablando.length - 1; i >= 0; i--) if (hablando[i].hasta < t) hablando.splice(i, 1);
    moverExtras(A, dt, t);
    moverFauna(A, dt, t);
    const h = A.heroe, gi = A.gio;
    for (const [m, q, i] of [[matias, h, 0], [gio, gi, 1]]) {
      m.position.set(q.x, 0, q.z);
      const objetivo = Math.PI / 2 - q.dir;
      let d = objetivo - m.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      m.rotation.y += d * Math.min(1, dt * 12);
      posar(m, poseDe(q, t, i, dt));
      m.visible = q.invul <= 0 || Math.floor(t * 20) % 2 === 0;
      if (q.moviendo && huella && q === h) pisar(q, dt);
      if (q.moviendo && Math.random() < dt * 8) polvo.emitir(q.x, 0.08, q.z, { n: 1, vel: 0.6, vy: 0.4, vida: 0.45, tam: 0.3, colores: ['#e3cfb0', '#cdb38f'], gravedad: 0.6, arrastre: 3 });
    }
    // Desmayado: Matías se acuesta.
    matias.rotation.z = A.desmayo > 0 ? Math.PI / 2 * 0.85 : 0;

    // Vecinos: la simulación dice dónde andan y qué hacen; aquí se actúa.
    for (const [clave, m] of Object.entries(vecinos)) {
      m.visible = aldea.presente(clave);
      if (!m.visible) continue;
      const v = A.vecinos[clave], n = clave.length;
      m.position.set(v.x, 0, v.z);
      const meta = Math.PI / 2 - v.dir - (v.acto === 'baila' ? Math.sin(t * 2.4 + n) * 0.9 : 0);
      const d = Math.atan2(Math.sin(meta - m.rotation.y), Math.cos(meta - m.rotation.y));
      m.rotation.y += d * Math.min(1, dt * 7);
      actuar(m, v, t, dt, n);
    }

    // Gatos hechizados.
    for (const g of A.enemigos) {
      const m = obtenerActor(`g${g.id}`, () => {
        const o = crearSuelto(g.clase, true, g.id);
        o.scale.setScalar(ESCALA_PERSONAJE * 0.95);
        const aura = new THREE.Mesh(GEO.disco(), new THREE.MeshBasicMaterial({ color: '#b04cff', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
        conSilueta(o, '#b46cff');
        aura.rotation.x = -Math.PI / 2;
        aura.position.y = 0.03;
        aura.scale.setScalar(0.55);
        o.add(aura);
        return o;
      });
      m.position.set(g.x, 0, g.z);
      m.rotation.y = Math.PI / 2 - g.dir;
      const k = 1 - g.aparece;
      m.scale.setScalar(ESCALA_PERSONAJE * 0.95 * Math.max(0.05, k));
      moverSuelto(m, { andar: g.andar, moviendo: g.moviendo, estira: g.golpe * 0.8, agacho: 0, orejaI: -0.6, orejaD: -0.6, cola: Math.sin(t * 6 + g.id) * 0.5, golpe: g.golpe, t, desfase: g.id }, g.clase);
    }
    // Liberados: brincan y se desvanecen.
    for (const l of A.libres) {
      const m = obtenerActor(`l${l.id}`, () => {
        const o = crearSuelto(l.clase, false, l.id);
        o.scale.setScalar(ESCALA_PERSONAJE * 0.95);
        return o;
      });
      m.position.set(l.x, Math.abs(Math.sin(l.salto * 9)) * 0.35, l.z);
      m.rotation.y = Math.PI / 2 - l.dir;
      m.scale.setScalar(ESCALA_PERSONAJE * 0.95 * Math.min(1, l.vida * 1.2));
      moverSuelto(m, { andar: l.salto * 14, moviendo: true, estira: 0, agacho: 0, orejaI: 0.5, orejaD: 0.5, cola: 0.8, golpe: 0, t, desfase: l.id, contento: true, feliz: true }, l.clase);
    }
    // Proyectiles.
    A.proyectiles.forEach((p, i) => {
      const m = obtenerActor(`p${p.de}${i}`, () => { const o = crearProyectil(p.tipo); o.scale.setScalar(1.4); return o; });
      m.position.set(p.x, 0.65, p.z);
      m.rotation.y = p.giro;
    });
    // Objetos de misión.
    for (const o of aldea.objetosVisibles()) {
      const m = obtenerActor(`o${o.id}`, () => crearObjetoMision(o));
      if (!m.userData.plana) { m.children[0].position.y = Math.sin(t * 3 + o.x) * 0.12; m.rotation.y = t * 1.5; }
      if (Math.random() < dt * 3) brillo.emitir(o.x + (Math.random() - 0.5) * 0.6, 0.3, o.z + (Math.random() - 0.5) * 0.6, { n: 1, vel: 0, vy: 1.6, vida: 0.8, tam: 0.22, gravedad: 0, colores: [m.userData.luz, '#ffffff'] });
    }
    // Botones perdidos: giran y brillan, pero sin columna de luz (hay que buscarlos).
    for (const b of aldea.botonesVisibles()) {
      if (Math.hypot(b.x - h.x, b.z - h.z) > 26) continue;
      const m = obtenerActor(`b${b.id}`, () => crearTesoro(T.tesoro.uno, b.id));
      m.position.set(b.x, 0.6 + Math.sin(t * 2.4 + b.id) * 0.1, b.z);
      m.rotation.y = t * 2 + b.id;
      if (Math.random() < dt * 2.5) brillo.emitir(b.x + (Math.random() - 0.5) * 0.6, 0.5 + Math.random() * 0.5, b.z, { n: 1, vel: 0.1, vy: 0.5, vida: 0.7, tam: 0.26, gravedad: 0, colores: ['#ffe9a8', '#ffffff'] });
    }
    // Quitar lo que ya no existe.
    for (const [id, m] of mapaActores) {
      if (m.userData.visto) { m.userData.visto = false; continue; }
      actores.remove(m);
      mapaActores.delete(id);
    }

    // Portales: abiertos giran y brillan; cerrados, enredados.
    for (const p of portales) {
      const abierto = seAbre(p);
      // Al abrirse, el enredo se afloja y desaparece.
      p.abre = clamp(p.abre + (abierto ? dt * 0.8 : -dt), 0, 1);
      p.enredo.visible = p.abre < 1;
      p.enredo.scale.setScalar(1 + p.abre * 0.5);
      p.enredo.rotation.z = Math.sin(t * 0.8 + p.fase) * 0.03 + p.abre * 2;
      p.velo.material.uniforms.abierto.value = p.abre;
      p.luz.material.opacity = 0.12 + p.abre * (0.4 + Math.sin(t * 3 + p.fase) * 0.1);
      if (abierto && Math.random() < dt * 6) brillo.emitir(p.x + (Math.random() - 0.5) * 2, 0.3 + Math.random() * 2.6, p.z, { n: 1, vel: 0.3, vy: 0.6, vida: 0.9, tam: 0.3, gravedad: 0, colores: ['#c9a4ff', '#ffffff', '#7fd8ff'] });
    }

    // Marca del objetivo.
    const obj = aldea.objetivo();
    marca.visible = !!obj;
    if (obj) {
      marca.position.set(obj.x, 0.05, obj.z);
      marca.scale.setScalar(1.1 + Math.sin(t * 4) * 0.12);
      marca.material.opacity = 0.45 + Math.sin(t * 4) * 0.2;
    }
  }

  function animarDecor(t, dt) {
    Object.assign(ctxArte, { x: camX, z: camZ, heroe: aldea.A.heroe, zona: aldea.A.zona?.clave, calma: calmado?.() || false, mision: aldea.progreso().mision, fin: aldea.progreso().fin });
    suelo.avanzar(dt, t, ctxArte);
    orillas.avanzar(t, camX, camZ, ctxArte.calma);
    for (const m of ondas) {
      if (!m.visible) continue;
      const U = m.userData;
      U.t += dt / U.dur;
      if (U.t >= 1) { m.visible = false; continue; }
      m.scale.setScalar(0.2 + U.r * U.t);
      m.material.opacity = (1 - U.t) * 0.9;
    }
  }

  // ── Capa 2D ──
  let eu = 1;
  function burbuja(x0, y0, texto, color) {
    c2.save();
    c2.translate(x0, y0);
    c2.scale(eu, eu);
    const x = 0, y = 0;
    c2.fillStyle = color;
    c2.strokeStyle = '#2a1b2e';
    c2.lineWidth = 3;
    c2.beginPath();
    c2.arc(x, y, 15, 0, TAU);
    c2.fill();
    c2.stroke();
    c2.beginPath();
    c2.moveTo(x - 6, y + 12); c2.lineTo(x, y + 22); c2.lineTo(x + 6, y + 12);
    c2.fill();
    c2.fillStyle = '#2a1b2e';
    c2.font = '700 20px Fredoka, system-ui, sans-serif';
    c2.textAlign = 'center';
    c2.textBaseline = 'middle';
    c2.fillText(texto, x, y + 1);
    c2.restore();
  }

  function etiqueta(x0, y0, texto, fondo = 'rgba(32,18,40,0.72)', color = '#fff6e6') {
    texto = texto[0].toUpperCase() + texto.slice(1);
    c2.save();
    c2.font = '600 12px Fredoka, system-ui, sans-serif';
    const x = 0, y = 0, w = c2.measureText(texto).width + 14, medio = (w / 2) * eu + 4;
    // Nunca se sale por un lado, salvo que su dueño ya esté fuera de la vista.
    c2.translate(x0 > -20 && x0 < ancho + 20 ? clamp(x0, medio, ancho - medio) : x0, y0);
    c2.scale(eu, eu);
    c2.fillStyle = fondo;
    c2.beginPath();
    c2.roundRect(x - w / 2, y - 10, w, 20, 10);
    c2.fill();
    c2.fillStyle = color;
    c2.textAlign = 'center';
    c2.textBaseline = 'middle';
    c2.fillText(texto, x, y + 0.5);
    c2.restore();
  }

  function barraVida(x, y, w, k, color) {
    c2.fillStyle = 'rgba(30,18,40,0.75)';
    c2.beginPath(); c2.roundRect(x - w / 2 - 1.5, y - 1.5, w + 3, 8, 4); c2.fill();
    c2.fillStyle = color;
    c2.beginPath(); c2.roundRect(x - w / 2, y, Math.max(0, w * k), 5, 3); c2.fill();
  }

  function pintarCapaAldea(A, ui, t, dt) {
    c2.setTransform(dpr, 0, 0, dpr, 0, 0);
    c2.clearRect(0, 0, ancho, alto);
    const h = A.heroe;
    if (!h) return;
    const escalaUi = clamp(Math.min(ancho, alto) / 420, 1, 1.5);
    eu = escalaUi;

    // Cara a cara con El Descosido: nada más en pantalla, y de golpe, negro.
    if (A.descosido?.estado === 'atrapa' && A.desmayo > 0) {
      c2.fillStyle = `rgba(8,4,12,${clamp((1.35 - A.desmayo) / 0.12, 0, 1)})`;
      c2.fillRect(0, 0, ancho, alto);
      return;
    }
    // Viñeta roja al recibir un golpe; negro al desmayarse.
    if (h.golpe > 0.02) {
      const v = c2.createRadialGradient(ancho / 2, alto / 2, Math.min(ancho, alto) * 0.35, ancho / 2, alto / 2, Math.max(ancho, alto) * 0.75);
      v.addColorStop(0, 'rgba(255,40,60,0)');
      v.addColorStop(1, `rgba(255,40,60,${h.golpe * 0.35})`);
      c2.fillStyle = v;
      c2.fillRect(0, 0, ancho, alto);
    }

    if (ui.fase === 'charla') return; // platicando, solo se ve la escena

    // Vecinos: nombre y marcador de misión.
    for (const [clave, m] of Object.entries(vecinos)) {
      if (!m.visible) continue;
      const v = A.vecinos[clave];
      const p = aPantalla(v.x, 2.5, v.z);
      if (!p.delante || p.x < -40 || p.x > ancho + 40 || p.y < -40 || p.y > alto + 40) continue;
      const nombre = T.nombres[clave].replace(/^la /, '');
      const pie = aPantalla(v.x, 0, v.z + 0.9);
      if (Math.hypot(v.x - h.x, v.z - h.z) < 9) etiqueta(pie.x, pie.y, nombre);
      const mk = aldea.marcador(clave);
      if (mk) burbuja(p.x, p.y - 8 + Math.sin(t * 4) * 4, mk, mk === '!' ? '#ffc94d' : '#7be08a');
    }
    // Portales: nombre del mundo o candado.
    for (const P of ARCOS) {
      const p = aPantalla(P.x, 4.5, P.z);
      if (!p.delante || p.x < -60 || p.x > ancho + 60 || p.y < -40 || p.y > alto + 40) continue;
      if (p.y < 118 * escalaUi) continue; // ahí van los datos de la partida
      const abierto = seAbre(P);
      etiqueta(p.x, p.y, `${abierto ? '' : '🔒 '}${P.nombre}`, abierto ? 'rgba(122,63,184,0.85)' : 'rgba(32,18,40,0.6)');
    }
    // Lugares que se pueden usar: un rombito que avisa sin estorbar.
    for (const s of T.sitios) {
      const d = Math.hypot(s.x - h.x, s.z - h.z);
      if (d > 7 || d < s.r) continue;
      const p = aPantalla(s.x, s.clave === 'kiosco' ? 3.2 : 2.7, s.z), r = 7 * escalaUi * (1 + Math.sin(t * 3) * 0.12);
      c2.globalAlpha = clamp((7 - d) / 2, 0, 1);
      c2.fillStyle = '#fff6e6'; c2.strokeStyle = '#2a1b2e'; c2.lineWidth = 2.5;
      c2.beginPath(); c2.moveTo(p.x, p.y - r); c2.lineTo(p.x + r, p.y); c2.lineTo(p.x, p.y + r); c2.lineTo(p.x - r, p.y); c2.closePath(); c2.fill(); c2.stroke();
      c2.globalAlpha = 1;
    }
    // Vida de los gatos tocados y de Matías.
    for (const g of A.enemigos) {
      if (g.hp >= g.hpMax) continue;
      const p = aPantalla(g.x, 1.5, g.z);
      barraVida(p.x, p.y, 34, g.hp / g.hpMax, '#c05cff');
    }
    if (h.vida < h.vidaMax) {
      const p = aPantalla(h.x, 0, h.z + 0.75);
      const k = h.vida / h.vidaMax;
      barraVida(p.x, p.y, 40, k, k < 0.3 ? '#ff5a6a' : '#6ee07a');
    }
    // Textos que flotan.
    for (let i = textos.length - 1; i >= 0; i--) {
      const x = textos[i];
      x.t += dt / x.dur;
      if (x.t >= 1) { textos.splice(i, 1); continue; }
      const p = aPantalla(x.x, x.y + x.t * 1.2, x.z);
      c2.globalAlpha = Math.min(1, (1 - x.t) * 2);
      c2.font = `700 ${x.grande ? 24 : 16}px Fredoka, system-ui, sans-serif`;
      c2.textAlign = 'center';
      c2.lineWidth = 4;
      c2.strokeStyle = 'rgba(42,27,46,0.85)';
      c2.strokeText(x.texto, p.x, p.y);
      c2.fillStyle = x.color;
      c2.fillText(x.texto, p.x, p.y);
      c2.globalAlpha = 1;
    }

    // Flecha al objetivo cuando está fuera de la pantalla.
    const obj = aldea.objetivo();
    if (obj) {
      const p = aPantalla(obj.x, 0.5, obj.z);
      const margen = 46 * escalaUi;
      const dentro = p.delante && p.x > margen && p.x < ancho - margen && p.y > margen + 110 && p.y < alto - margen;
      const dist = Math.round(Math.hypot(obj.x - h.x, obj.z - h.z));
      if (!dentro) {
        const cx = ancho / 2, cy = alto / 2;
        let dx = p.x - cx, dy = p.y - cy;
        if (!p.delante) { dx = -dx; dy = -dy; }
        const a = Math.atan2(dy, dx);
        const kx = (ancho / 2 - margen) / Math.abs(Math.cos(a) || 1e-3);
        const ky = (alto / 2 - margen - 40) / Math.abs(Math.sin(a) || 1e-3);
        const r = Math.min(kx, ky);
        const fx = cx + Math.cos(a) * r, fy = cy + 20 + Math.sin(a) * r;
        c2.save();
        c2.translate(fx, fy);
        c2.scale(escalaUi, escalaUi);
        c2.rotate(a);
        c2.fillStyle = '#ffc94d';
        c2.strokeStyle = '#2a1b2e';
        c2.lineWidth = 3;
        const pulso = 1 + Math.sin(t * 6) * 0.08;
        c2.scale(pulso, pulso);
        c2.beginPath();
        c2.moveTo(20, 0); c2.lineTo(-8, -14); c2.lineTo(-2, 0); c2.lineTo(-8, 14); c2.closePath();
        c2.fill(); c2.stroke();
        c2.restore();
        etiqueta(fx - Math.cos(a) * 34 * escalaUi, fy - Math.sin(a) * 30 * escalaUi, `${obj.texto} · ${dist} m`, 'rgba(255,201,77,0.92)', '#2a1b2e');
      } else if (dist > 2.5) {
        const q = aPantalla(obj.x, 2.4 + Math.sin(t * 5) * 0.2, obj.z);
        c2.fillStyle = '#ffc94d';
        c2.strokeStyle = '#2a1b2e';
        c2.lineWidth = 3;
        c2.beginPath();
        c2.moveTo(q.x, q.y + 14); c2.lineTo(q.x - 11, q.y - 2); c2.lineTo(q.x + 11, q.y - 2); c2.closePath();
        c2.fill(); c2.stroke();
      }
    }

    pintarMinimapa(A, obj, t, escalaUi);

    // Joysticks.
    for (const s of ui.sticks) {
      if (!s.activo) continue;
      const r = ui.radioStick;
      c2.fillStyle = 'rgba(255,246,230,0.14)';
      c2.strokeStyle = 'rgba(255,246,230,0.45)';
      c2.lineWidth = 2;
      c2.beginPath(); c2.arc(s.ox, s.oy, r, 0, TAU); c2.fill(); c2.stroke();
      c2.fillStyle = 'rgba(255,201,77,0.85)';
      c2.beginPath(); c2.arc(s.ox + s.dx * s.mag * r, s.oy + s.dy * s.mag * r, r * 0.42, 0, TAU); c2.fill();
    }

    pintarMiedo(A, t);
    if (A.desmayo > 0) {
      const cara = A.descosido?.estado === 'atrapa';
      c2.fillStyle = `rgba(8,4,12,${cara ? clamp((1.5 - A.desmayo) / 0.12, 0, 1) : clamp((2.2 - A.desmayo) / 1.2, 0, 0.85)})`;
      c2.fillRect(0, 0, ancho, alto);
    }
  }

  /** La orilla se oscurece y se llena de hilos cuando El Descosido anda cerca. */
  function pintarMiedo(A, t) {
    if (miedo < 0.03) return;
    const calma = ctxArte.calma, late = calma ? 1 : 0.86 + 0.14 * Math.max(0, Math.sin(t * (5 + miedo * 7)));
    const R = Math.hypot(ancho, alto) / 2, g = c2.createRadialGradient(ancho / 2, alto / 2, R * (1 - miedo * 0.62), ancho / 2, alto / 2, R);
    g.addColorStop(0, 'rgba(6,3,10,0)');
    g.addColorStop(1, `rgba(6,3,10,${0.92 * miedo * late})`);
    c2.fillStyle = g;
    c2.fillRect(0, 0, ancho, alto);
    c2.strokeStyle = `rgba(4,2,8,${Math.min(0.9, miedo)})`;
    c2.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU + Math.sin(i * 7) * 0.12, largo = R * (0.16 + 0.3 * miedo * (0.5 + 0.5 * Math.sin(i * 3.7 + (calma ? 0 : t * 1.3))));
      const x0 = ancho / 2 + Math.cos(a) * R, y0 = alto / 2 + Math.sin(a) * R, x1 = ancho / 2 + Math.cos(a) * (R - largo), y1 = alto / 2 + Math.sin(a) * (R - largo), n = Math.sin(i * 5 + t * 0.9) * 34;
      c2.lineWidth = 1.5 + (i % 3);
      c2.beginPath(); c2.moveTo(x0, y0); c2.quadraticCurveTo((x0 + x1) / 2 - Math.sin(a) * n, (y0 + y1) / 2 + Math.cos(a) * n, x1, y1); c2.stroke();
    }
  }

  /**
   * Minimapa redondo: lo que hay alrededor de Matías, con caras en vez de
   * puntos. La misión que queda fuera se asoma por la orilla.
   */
  function pintarMinimapa(A, obj, t, escalaUi) {
    const h = A.heroe, r = clamp(Math.min(ancho, alto) * 0.135, 50, 84);
    const cx = ancho - r - 16, cy = 118 * escalaUi + r, ALCANCE = 15, k = r / ALCANCE;
    const aMini = (x, z) => [cx + (x - h.x) * k, cy + (z - h.z) * k];
    c2.save();
    c2.fillStyle = 'rgba(20,16,40,0.35)';
    c2.beginPath(); c2.arc(cx, cy + 4, r + 5, 0, TAU); c2.fill();
    c2.beginPath(); c2.arc(cx, cy, r, 0, TAU); c2.clip();
    c2.fillStyle = L.mapa || '#86a85a'; c2.fillRect(cx - r, cy - r, r * 2, r * 2);
    const [ox, oy] = aMini(-LADO_MAPA / 2, -LADO_MAPA / 2);
    c2.drawImage(mini, ox, oy, LADO_MAPA * k, LADO_MAPA * k);
    const cara = (clave, x, y, q, aro) => {
      c2.fillStyle = '#fdf6e6'; c2.beginPath(); c2.arc(x, y, q, 0, TAU); c2.fill();
      if (RETRATOS[clave]?.complete) { c2.save(); c2.clip(); c2.drawImage(RETRATOS[clave], x - q, y - q, q * 2, q * 2); c2.restore(); }
      c2.strokeStyle = aro; c2.lineWidth = 2; c2.beginPath(); c2.arc(x, y, q, 0, TAU); c2.stroke();
    };
    for (const l of T.luces) { const [x, y] = aMini(l.x, l.z), si = aldea.encendida(l.id); c2.fillStyle = si ? '#ffb03a' : '#5a5f7a'; c2.beginPath(); c2.arc(x, y, si ? 6 : 4, 0, TAU); c2.fill(); if (si) { c2.globalAlpha = 0.35; c2.beginPath(); c2.arc(x, y, 3.3 * k, 0, TAU); c2.fill(); c2.globalAlpha = 1; } }
    for (const P of ARCOS) {
      const [x, y] = aMini(P.x, P.z), abierto = seAbre(P);
      c2.fillStyle = !abierto ? '#5a5270' : P.a ? P.tono : '#9b4be0'; c2.strokeStyle = abierto ? '#f0dcff' : '#a9a2bd'; c2.lineWidth = 2.5;
      c2.beginPath(); c2.arc(x, y, 6, 0, TAU); c2.fill(); c2.stroke();
    }
    c2.fillStyle = '#ff4f8a'; c2.strokeStyle = '#2a1b2e'; c2.lineWidth = 1.5;
    for (const g of A.enemigos) { const [x, y] = aMini(g.x, g.z); c2.beginPath(); c2.arc(x, y, 3.4, 0, TAU); c2.fill(); c2.stroke(); }
    for (const clave of Object.keys(vecinos)) {
      if (!aldea.presente(clave)) continue;
      const v = A.vecinos[clave], [x, y] = aMini(v.x, v.z);
      cara(clave, x, y, r * 0.17, aldea.marcador(clave) ? '#ffb020' : '#2a1b2e');
    }
    c2.restore();
    // Orilla de talavera.
    c2.strokeStyle = '#fdf6e6'; c2.lineWidth = 6; c2.beginPath(); c2.arc(cx, cy, r, 0, TAU); c2.stroke();
    c2.strokeStyle = '#2f5fb3'; c2.lineWidth = 2.5; c2.setLineDash([3, 5]); c2.beginPath(); c2.arc(cx, cy, r, 0, TAU); c2.stroke(); c2.setLineDash([]);
    c2.strokeStyle = '#2a1b2e'; c2.lineWidth = 2; c2.beginPath(); c2.arc(cx, cy, r + 4, 0, TAU); c2.stroke();
    // Hacia dónde mira Matías, y él al centro.
    c2.save();
    c2.translate(cx, cy); c2.rotate(h.dir);
    c2.fillStyle = '#ffc94d'; c2.strokeStyle = '#2a1b2e'; c2.lineWidth = 2; c2.lineJoin = 'round';
    c2.beginPath(); c2.moveTo(r * 0.36, 0); c2.lineTo(r * 0.12, -r * 0.16); c2.lineTo(r * 0.12, r * 0.16); c2.closePath(); c2.fill(); c2.stroke();
    c2.restore();
    cara('matias', cx, cy, r * 0.2, '#2a1b2e');
    if (obj) {
      let [x, y] = aMini(obj.x, obj.z);
      const d = Math.hypot(x - cx, y - cy), tope = r - 1;
      if (d > tope) { x = cx + ((x - cx) / d) * tope; y = cy + ((y - cy) / d) * tope; }
      const q = (d > tope ? 9 : 8) + Math.sin(t * 5);
      c2.fillStyle = '#ffc94d'; c2.strokeStyle = '#2a1b2e'; c2.lineWidth = 2.5; c2.lineJoin = 'round';
      c2.beginPath();
      for (let i = 0; i < 10; i++) { const l = i % 2 ? q * 0.45 : q, a = (i / 10) * TAU - Math.PI / 2; c2.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); }
      c2.closePath(); c2.stroke(); c2.fill();
    }
  }

  // Si el equipo no alcanza a dibujar fluido, baja la calidad en dos pasos.
  // En pruebas automáticas (sin tarjeta gráfica) no aplica: siempre bajaría.
  let nivel = 0, sumaMs = 0, cuadros = 0, ultimoMs = 0, nitidez = 0;
  function cuidarFluidez() {
    const ya = performance.now(), ms = ya - ultimoMs;
    ultimoMs = ya;
    if (navigator.webdriver || nivel > 1 || ms > 1500) return;
    sumaMs += ms; cuadros++;
    if (sumaMs < 4000) return;
    const media = sumaMs / cuadros;
    sumaMs = cuadros = 0;
    if (media < 30) return;
    nivel++;
    if (!nitidez) nitidez = render.getPixelRatio();
    render.setPixelRatio(nivel === 1 ? Math.max(1, nitidez * 0.7) : 1);
    sol.shadow.mapSize.set(1024, 1024);
    sol.shadow.map?.dispose();
    sol.shadow.map = null;
    if (nivel === 2) suelo.aligerar?.();
  }

  /** Un cuadro del pueblo. */
  function pintar(dt, t, ui) {
    VIENTO.value = t;
    LUZ_BORDE.color.value.set(L.borde || '#ffe0b0');
    LUZ_BORDE.fuerza.value = L.bordeFuerza ?? 0.42;
    const A = aldea.A;
    if (!A.heroe) return;
    cuidarFluidez();
    medir();
    sincronizar(A, dt, t);
    efectos(A);
    animarDecor(t, dt);
    brillo.avanzar(dt);
    polvo.avanzar(dt);

    // Cámara: sigue a Matías con suavidad.
    const h = A.heroe;
    if (primera) { camX = h.x; camZ = h.z; primera = false; }
    const k = Math.min(1, dt * 5);
    camX += (h.x - camX) * k;
    camZ += (h.z - camZ) * k;
    // Al platicar la cámara se acerca y encuadra a los dos.
    const platica = ui.fase === 'charla';
    acerca += ((platica ? 1 : 0) - acerca) * Math.min(1, dt * 4);
    const d = distanciaAldea() * (1 - acerca * 0.42);
    let ex = 0, ez = acerca * 1.1;
    if (acerca > 0.01) {
      const v = Object.entries(A.vecinos).filter(([c]) => aldea.presente(c)).map(([, q]) => q).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0];
      if (v && Math.hypot(v.x - h.x, v.z - h.z) < 4) { ex = ((v.x - h.x) / 2) * acerca; ez += ((v.z - h.z) / 2) * acerca; }
    }
    const s = A.sacudida * A.sacudida * 0.35;
    const sx = s * Math.sin(t * 41), sz = s * Math.sin(t * 33 + 1.3);
    camara.position.set(camX + ex + sx, Math.sin(INCLINA_ALDEA) * d, camZ + ez + 1 + Math.cos(INCLINA_ALDEA) * d + sz);
    camara.lookAt(camX + ex + sx * 0.5, 0, camZ + ez + 1);
    // Cuando El Descosido te alcanza, la cámara se le va a la cara.
    const D = A.descosido;
    if (coco && D?.estado === 'atrapa' && A.desmayo > 0) {
      const k = clamp((2.6 - A.desmayo) / 0.5, 0, 1), e = k * k * (3 - 2 * k);
      // Se mira de frente la cabeza, donde esté: al atrapar se agacha hacia ti.
      const c = coco.userData.partes.cabeza.getWorldPosition(rostro), lejos = 4.6 - k * 0.9;
      camara.position.lerp(tmp.set(c.x + Math.cos(D.dir) * lejos, Math.max(1, c.y - 0.35), c.z + Math.sin(D.dir) * lejos), e);
      camara.lookAt(c.x * e + camX * (1 - e), c.y * e, c.z * e + (camZ + 1) * (1 - e));
    }
    sol.position.set(camX + L.solDir[0], L.solDir[1], camZ + L.solDir[2]);
    sol.target.position.set(camX, 0, camZ);
    escena.fog.near = d + (L.neblina?.[0] ?? 6);
    escena.fog.far = d + (L.neblina?.[1] ?? 40);

    // Plantas cercanas: se vuelve a elegir cada tres pasos, no en cada cuadro.
    const medio = Math.min(60, d * 0.62 * camara.aspect + 9);
    if (Math.hypot(camX - recorteX, camZ - recorteZ) > 3 || Math.abs(medio - recorteM) > 1) { recorteX = camX; recorteZ = camZ; recorteM = medio; suelo.recortar(camX, camZ, medio); orillas.recortar(camX, camZ, medio); }
    render.info.autoReset = false;
    render.info.reset();
    (post ? post.dibujar(escena, camara) : render.render(escena, camara));
    gasto.mallas = render.info.render.calls; gasto.triangulos = render.info.render.triangles;
    render.info.autoReset = true;
    pintarCapaAldea(A, ui, t, dt);
  }

  /**
   * Retrato del mundo entero visto desde arriba, inclinado como maqueta, para
   * el mapa del diario (lo usa scripts/hornear-mapas.mjs; el juego no lo llama).
   * El piso queda a escala exacta: un punto (x, z) cae en el mismo lugar del mapa.
   */
  function retratarMundo(lado = 1024, n = 4) {
    const G = 0.98, cam = new THREE.OrthographicCamera(-LADO_MAPA / 2, LADO_MAPA / 2, (LADO_MAPA / 2) * Math.sin(G), (-LADO_MAPA / 2) * Math.sin(G), 1, 300), fuera = [];
    cam.position.set(0, Math.sin(G) * 120, Math.cos(G) * 120); cam.lookAt(0, 0, 0);
    for (const m of [matias, gio, amigo, coco, actores, marca, brillo.objeto, polvo.objeto, ...ondas, ...galletas, ...Object.values(vecinos), ...fauna.map((f) => f.m)]) if (m?.visible) { m.visible = false; fuera.push(m); }
    const niebla = escena.fog, dprAntes = render.getPixelRatio(), antes = render.getSize(new THREE.Vector2()), hoja = document.createElement('canvas'), c = hoja.getContext('2d');
    LUZ_BORDE.color.value.set(L.borde || '#ffe0b0'); LUZ_BORDE.fuerza.value = L.bordeFuerza ?? 0.42;
    // En el mapa los arcos se ven abiertos.
    for (const p of portales) { p.enredo.visible = false; p.velo.material.uniforms.abierto.value = 1; }
    escena.fog = null; hoja.width = hoja.height = lado;
    render.setPixelRatio(1); render.setSize(lado, lado, false); render.setScissorTest(true);
    const q = lado / n, m = LADO_MAPA / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * m - LADO_MAPA / 2, z = (j + 0.5) * m - LADO_MAPA / 2;
      sol.position.set(x + L.solDir[0], L.solDir[1], z + L.solDir[2]); sol.target.position.set(x, 0, z);
      suelo.recortar(x, z + 4, 999); orillas.recortar(x, z + 4, 999);
      render.setScissor(i * q, lado - (j + 1) * q, q, q);
      render.render(escena, cam);
      c.drawImage(render.domElement, i * q, j * q, q, q, i * q, j * q, q, q);
    }
    render.setScissorTest(false); render.setPixelRatio(dprAntes); render.setSize(antes.x, antes.y, false);
    escena.fog = niebla; recorteX = 1e9;
    for (const x of fuera) x.visible = true;
    return hoja.toDataURL('image/png');
  }

  return {
    pintar, retratarMundo,
    /** Lo que costó el último cuadro, con sombras y acabado. */
    peso: () => ({ ...gasto, nivel }),
    mostrar(si) {
      capa.style.display = si ? 'block' : 'none';
      if (si) primera = true;
      if (si && nivel) render.setPixelRatio(nivel === 1 ? Math.max(1, nitidez * 0.7) : 1);
      if (!si && nitidez) render.setPixelRatio(nitidez);
      if (!si) { c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, capa.width, capa.height); }
    },
    destruir() {
      capa.remove();
      dejarDeOir();
      suelo.soltar();
      orillas.soltar();
      for (const m of [matias, gio, amigo, coco, ...galletas, ...Object.values(vecinos), ...fauna.map((f) => f.m)]) if (m) soltarModelo(m);
      sol.shadow.map?.dispose();
    },
  };
}
