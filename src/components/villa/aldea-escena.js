/**
 * Escena 3D del pueblo (mundo abierto). Usa el mismo WebGLRenderer que el
 * combate, pero con su propia escena, cámara que sigue a Matías y una capa 2D
 * con nombres, marcadores de misión, flecha al objetivo y minimapa.
 *
 * Solo dibuja: lee el estado de `crearAldea` y nunca decide nada del juego.
 */

import * as THREE from 'three';
import { clamp, TAU, MUNDOS, AYUDANTES } from './datos.js';
import {
  crearPug, crearGato, crearNutria, crearProyectil, casita, arbolRedondo, pino, farol, hongo, roca, cristalGrande,
  caldero, cabana, portal, banca, fuente, jaula, toon, pieza, GEO, lienzoTextura, crearHalo,
} from './modelos.js';
import { crearParticulas } from './escena.js';
import { posar } from './animacion.js';
import { ALDEA, ZONAS_ALDEA, CAMINOS_ALDEA, PORTALES_ALDEA, VECINOS, DECOR_ALDEA } from './aldea.js';

const ESCALA_PERSONAJE = 1.55;
const INCLINA_ALDEA = (54 * Math.PI) / 180;
const FOV_ALDEA = 34;
/** Lado del piso: el pueblo más un margen de pasto. */
const LADO_PISO = (ALDEA.x + 8) * 2;

const COLOR_ZONA = {
  bosque: '#3d7448', raices: '#7d6a45', cristal: '#8c92cf', guarida: '#7a5a9e', casa: '#9fd27a', callejon: '#c9b89a',
};

/** Piso pintado a mano: pasto, tintes de cada zona, la plaza y los caminos. */
function pintarPisoAldea(c, w) {
  const k = w / LADO_PISO;
  const px = (x) => (x + LADO_PISO / 2) * k;
  c.fillStyle = '#5f9a48';
  c.fillRect(0, 0, w, w);
  c.fillStyle = '#7fbf5a';
  c.fillRect(px(-ALDEA.x), px(-ALDEA.z), ALDEA.x * 2 * k, ALDEA.z * 2 * k);
  // Tintes de zona, con borde suave.
  for (const Z of ZONAS_ALDEA) {
    const col = COLOR_ZONA[Z.clave];
    if (!col || Z.clave === 'callejon') continue;
    const g = c.createRadialGradient(px(Z.x), px(Z.z), 0, px(Z.x), px(Z.z), Z.r * 1.5 * k);
    g.addColorStop(0, col);
    g.addColorStop(0.6, `${col}cc`);
    g.addColorStop(1, `${col}00`);
    c.fillStyle = g;
    c.fillRect(0, 0, w, w);
  }
  // El bosque entero, más oscuro hacia el norte.
  const gb = c.createLinearGradient(0, px(-14), 0, px(-ALDEA.z));
  gb.addColorStop(0, 'rgba(47,105,62,0)');
  gb.addColorStop(1, 'rgba(38,88,52,0.85)');
  c.fillStyle = gb;
  c.fillRect(0, 0, w, px(-14));
  // Motitas de pasto.
  const al = (() => { let x = 7; return () => ((x = (x * 16807) % 2147483647) / 2147483647); })();
  for (let i = 0; i < 9000; i++) {
    c.fillStyle = al() < 0.5 ? 'rgba(255,255,220,0.10)' : 'rgba(20,60,20,0.10)';
    c.fillRect(al() * w, al() * w, 2 + al() * 3, 2 + al() * 3);
  }
  // Caminos de tierra con orilla.
  const trazo = (ancho, color) => {
    c.strokeStyle = color;
    c.lineWidth = ancho * k;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (const cam of CAMINOS_ALDEA) {
      c.beginPath();
      cam.forEach(([x, z], i) => (i ? c.lineTo(px(x), px(z)) : c.moveTo(px(x), px(z))));
      c.stroke();
    }
  };
  trazo(3.1, '#b38f62');
  trazo(2.5, '#dcbf8f');
  // Calle del Callejón.
  c.fillStyle = '#b8a487';
  c.fillRect(px(15), px(-1.4), 18 * k, 6.6 * k);
  // Plaza empedrada.
  c.fillStyle = '#c9b38f';
  c.beginPath(); c.arc(px(0), px(0), 8.6 * k, 0, TAU); c.fill();
  c.fillStyle = '#e2d2b2';
  c.beginPath(); c.arc(px(0), px(0), 8.1 * k, 0, TAU); c.fill();
  for (let i = 0; i < 900; i++) {
    const a = al() * TAU, r = Math.sqrt(al()) * 7.9;
    c.fillStyle = al() < 0.5 ? 'rgba(160,130,95,0.35)' : 'rgba(255,250,235,0.45)';
    c.beginPath();
    c.roundRect(px(Math.cos(a) * r) - 4, px(Math.sin(a) * r) - 3, 8 + al() * 5, 6 + al() * 3, 3);
    c.fill();
  }
  // Rosa de los vientos en el centro.
  c.strokeStyle = 'rgba(190,120,80,0.55)';
  c.lineWidth = 0.35 * k;
  c.beginPath(); c.arc(px(0), px(0), 3.2 * k, 0, TAU); c.stroke();
  // Jardín de la Abuelita.
  for (let i = 0; i < 26; i++) {
    const a = al() * TAU, r = 3 + al() * 4;
    c.fillStyle = ['#ff8fb1', '#ffd35c', '#ffffff', '#c99bff'][i % 4];
    c.beginPath(); c.arc(px(-17 + Math.cos(a) * r), px(15 + Math.sin(a) * r), 0.22 * k, 0, TAU); c.fill();
  }
  // Charcos del pantano.
  for (let i = 0; i < 9; i++) {
    c.fillStyle = 'rgba(120,60,190,0.55)';
    c.beginPath();
    c.ellipse(px(16 + al() * 16), px(19 + al() * 13), (1 + al() * 1.6) * k, (0.7 + al()) * k, al() * 3, 0, TAU);
    c.fill();
  }
}

function texturaHuella() {
  return lienzoTextura(128, 128, (c) => {
    c.fillStyle = '#ffffff';
    c.beginPath(); c.ellipse(64, 82, 26, 22, 0, 0, TAU); c.fill();
    for (const [x, y] of [[30, 50], [50, 30], [78, 30], [98, 50]]) { c.beginPath(); c.ellipse(x, y, 11, 14, 0, 0, TAU); c.fill(); }
  });
}

/** Lo que se ve del pueblo. */
export function crearVistaAldea({ render, post, lienzo, caja, aldea }) {
  const escena = new THREE.Scene();
  escena.background = new THREE.Color('#bfe3a5');
  escena.fog = new THREE.Fog('#bfe3a5', 30, 70);
  const camara = new THREE.PerspectiveCamera(FOV_ALDEA, 1, 1, 200);

  const hemi = new THREE.HemisphereLight('#fff3dc', '#6a7a5a', 1.15);
  escena.add(hemi);
  const sol = new THREE.DirectionalLight('#fff1d6', 2.6);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1536, 1536);
  Object.assign(sol.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 70 });
  sol.shadow.bias = -0.0008;
  sol.shadow.normalBias = 0.02;
  escena.add(sol, sol.target);

  // ── Piso ──
  const texPiso = lienzoTextura(1536, 1536, pintarPisoAldea);
  texPiso.wrapS = texPiso.wrapT = THREE.ClampToEdgeWrapping;
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(LADO_PISO, LADO_PISO), toon('#ffffff', { mapa: texPiso }));
  piso.rotation.x = -Math.PI / 2;
  piso.receiveShadow = true;
  escena.add(piso);

  // ── Decoración ──
  const animables = [];
  for (const o of DECOR_ALDEA) {
    let m;
    switch (o.tipo) {
      case 'fuente': m = fuente(); animables.push(m); break;
      case 'banca': m = banca(); break;
      case 'farol': m = farol(); break;
      case 'casa': m = casita(o.color, o.techo); break;
      case 'cabana': m = cabana(); break;
      case 'arbol': m = arbolRedondo(o.verde || '#5cae4f', '#7a5233', o.tam); break;
      case 'pino': m = pino(o.borde ? '#2a6a4a' : '#2f7a55', o.tam); break;
      case 'hongo': m = hongo(o.tam, o.color, o.brillo); break;
      case 'roca': m = roca(o.color, o.tam); break;
      case 'cristal': m = cristalGrande(o.color, o.tam); break;
      case 'caldero': m = caldero(); animables.push(m); break;
      case 'jaula': m = jaula(); break;
      default: continue;
    }
    m.position.set(o.x, 0, o.z);
    m.rotation.y = o.rot || 0;
    escena.add(m);
  }

  // ── Portales ──
  const portales = PORTALES_ALDEA.map((p) => {
    const m = portal();
    m.position.set(p.x, 0, p.z);
    // Estambre que lo tapa mientras está cerrado.
    const enredo = new THREE.Group();
    const mat = toon('#9b4be0', { brillo: 0.9, emisivo: '#7a1fd6' });
    for (let i = 0; i < 5; i++) pieza(enredo, GEO.toroFino(), mat, { p: [0, 1.6, 0.05], s: [1.1 - i * 0.12, 1.3 - i * 0.1, 1], r: [0, 0, i * 0.7], borde: 0, sombra: false });
    m.add(enredo);
    const halo = crearHalo('#c9a4ff', 1.6);
    halo.position.y = 1.6;
    halo.scale.set(1.6, 2, 0.4);
    m.add(halo);
    escena.add(m);
    return { ...p, m, enredo, halo };
  });

  // ── Vecinos ──
  const vecinos = {
    abuelita: crearPug({ abuelita: true, pelo: '#d9c3a0', mascara: '#5a4a44' }),
    chopper: crearPug({ pelo: AYUDANTES.chopper.color, panoleta: AYUDANTES.chopper.panoleta, cachorro: true }),
    topper: crearPug({ pelo: AYUDANTES.topper.color, panoleta: AYUDANTES.topper.panoleta, cachorro: true }),
    darwin: crearPug({ pelo: '#dcae76', oficio: 'chef' }),
    chuy: crearPug({ pelo: '#d8a96f', oficio: 'minero' }),
    jesus: crearNutria(),
    maya: crearPug({ pelo: '#e9b877', mascara: '#6b4a34', lazo: '#ffd35c' }),
  };
  for (const [clave, m] of Object.entries(vecinos)) {
    const v = VECINOS[clave];
    m.scale.setScalar(ESCALA_PERSONAJE);
    m.position.set(v.x, 0, v.z);
    m.rotation.y = Math.PI / 2 - v.mira;
    escena.add(m);
  }

  // ── Héroes ──
  const matias = crearPug({ pelo: '#e0b077', detective: true });
  const gio = crearGato({ pelo: '#f29a4a', raya: '#c0621f', ojos: '#7bd65b', bufanda: '#33c0b0' });
  for (const m of [matias, gio]) { m.scale.setScalar(ESCALA_PERSONAJE); escena.add(m); }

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
  const texPata = texturaHuella();

  // ── Capa 2D ──
  const capa = document.createElement('canvas');
  Object.assign(capa.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', display: 'none' });
  if (lienzo.parentElement === caja) lienzo.after(capa); else caja.appendChild(capa);
  const c2 = capa.getContext('2d');
  let ancho = 1, alto = 1, dpr = 1;

  // Minimapa pre-pintado.
  const mini = document.createElement('canvas');
  mini.width = mini.height = 220;
  pintarPisoAldea(mini.getContext('2d'), 220);

  const textos = [];
  const tmp = new THREE.Vector3();
  const tamRender = new THREE.Vector2();
  let camX = 0, camZ = 0, primera = true;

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

  function poseDe(q, t, i) {
    return {
      andar: q.andar, moviendo: q.moviendo, estira: 0, agacho: 0, orejaI: q.moviendo ? -0.4 : 0.3, orejaD: q.moviendo ? -0.4 : -0.3,
      cola: Math.sin(t * (q.moviendo ? 9 : 3)) * 0.8, golpe: q.golpe || 0, t, desfase: i * 1.7,
      ataque: q.ataque || 0, estilo: q.clave === 'gio' ? 'zarpazo' : 'ladrido',
    };
  }

  function sincronizar(A, dt, t) {
    const h = A.heroe, gi = A.gio;
    for (const [m, q, i] of [[matias, h, 0], [gio, gi, 1]]) {
      m.position.set(q.x, 0, q.z);
      const objetivo = Math.PI / 2 - q.dir;
      let d = objetivo - m.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      m.rotation.y += d * Math.min(1, dt * 12);
      posar(m, poseDe(q, t, i));
      m.visible = q.invul <= 0 || Math.floor(t * 20) % 2 === 0;
      if (q.moviendo && Math.random() < dt * 8) polvo.emitir(q.x, 0.08, q.z, { n: 1, vel: 0.6, vy: 0.4, vida: 0.45, tam: 0.3, colores: ['#e3cfb0', '#cdb38f'], gravedad: 0.6, arrastre: 3 });
    }
    // Desmayado: Matías se acuesta.
    matias.rotation.z = A.desmayo > 0 ? Math.PI / 2 * 0.85 : 0;

    // Vecinos: miran a Matías si está cerca y respiran.
    for (const [clave, m] of Object.entries(vecinos)) {
      m.visible = aldea.presente(clave);
      if (!m.visible) continue;
      const v = VECINOS[clave];
      const dh = Math.hypot(h.x - v.x, h.z - v.z);
      const meta = dh < 5 ? Math.PI / 2 - Math.atan2(h.z - v.z, h.x - v.x) : Math.PI / 2 - v.mira;
      let d = meta - m.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      m.rotation.y += d * Math.min(1, dt * 4);
      posar(m, { andar: 0, moviendo: false, estira: 0, agacho: 0, orejaI: 0.3, orejaD: -0.3, cola: Math.sin(t * 2.5) * 0.6, golpe: 0, t, desfase: clave.length, feliz: dh < 3 });
    }

    // Gatos hechizados.
    for (const g of A.enemigos) {
      const m = obtenerActor(`g${g.id}`, () => {
        const o = crearGato({ hechizado: true, delgado: g.tipo === 'veloz', tam: g.tipo === 'veloz' ? 0.9 : 1 });
        o.scale.setScalar(ESCALA_PERSONAJE * 0.95);
        const aura = new THREE.Mesh(GEO.disco(), new THREE.MeshBasicMaterial({ color: '#b04cff', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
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
      posar(m, { andar: g.andar, moviendo: g.moviendo, estira: g.golpe * 0.8, agacho: 0, orejaI: -0.6, orejaD: -0.6, cola: Math.sin(t * 6 + g.id) * 0.5, golpe: g.golpe, t, desfase: g.id });
    }
    // Liberados: brincan y se desvanecen.
    for (const l of A.libres) {
      const m = obtenerActor(`l${l.id}`, () => {
        const pal = [['#f29a4a', '#c0621f'], ['#e9e3d8', '#b8ad9c'], ['#3a3330', '#1e1a18'], ['#d8b48a', '#a5825a']][l.id % 4];
        const o = crearGato({ pelo: pal[0], raya: pal[1], ojos: '#f2d14a', tam: 0.95 });
        o.scale.setScalar(ESCALA_PERSONAJE * 0.95);
        return o;
      });
      m.position.set(l.x, Math.abs(Math.sin(l.salto * 9)) * 0.35, l.z);
      m.rotation.y = Math.PI / 2 - l.dir;
      m.scale.setScalar(ESCALA_PERSONAJE * 0.95 * Math.min(1, l.vida * 1.2));
      posar(m, { andar: l.salto * 14, moviendo: true, estira: 0, agacho: 0, orejaI: 0.5, orejaD: 0.5, cola: 0.8, golpe: 0, t, desfase: l.id, contento: true, feliz: true });
    }
    // Proyectiles.
    A.proyectiles.forEach((p, i) => {
      const m = obtenerActor(`p${p.de}${i}`, () => { const o = crearProyectil(p.tipo); o.scale.setScalar(1.4); return o; });
      m.position.set(p.x, 0.65, p.z);
      m.rotation.y = p.giro;
    });
    // Objetos de misión.
    for (const o of aldea.objetosVisibles()) {
      const m = obtenerActor(`o${o.id}`, () => {
        const g = new THREE.Group();
        if (o.tipo === 'ovillo') {
          const mat = toon(o.color, { brillo: 0.5, emisivo: o.color });
          pieza(g, GEO.esfera(), mat, { p: [0, 0.6, 0], s: 0.3, borde: 0.025 });
          const hilo = toon('#ffffff', { brillo: 0.6 });
          pieza(g, GEO.toroFino(), hilo, { p: [0, 0.6, 0], s: 0.31, r: [0.5, 0.2, 0], borde: 0, sombra: false });
          pieza(g, GEO.toroFino(), hilo, { p: [0, 0.6, 0], s: 0.31, r: [1.4, 1.1, 0], borde: 0, sombra: false });
        } else if (o.tipo === 'hongo') {
          const h2 = hongo(1.5, '#5ef0ff', 1.6);
          g.add(h2);
        } else {
          const pata = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: texPata, color: '#c05cff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
          pata.rotation.x = -Math.PI / 2;
          pata.rotation.z = o.rot || 0;
          pata.position.y = 0.05;
          g.add(pata);
          g.userData.plana = true;
        }
        const halo = crearHalo(o.tipo === 'huella' ? '#c05cff' : '#ffe9a8', 0.5);
        halo.position.y = 0.6;
        g.add(halo);
        // Columna de luz: se ve desde lejos.
        const rayo = new THREE.Mesh(GEO.cilindro(), new THREE.MeshBasicMaterial({ color: o.tipo === 'huella' ? '#c05cff' : '#ffe9a8', transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending }));
        rayo.scale.set(0.35, 6, 0.35);
        rayo.position.y = 3;
        g.add(rayo);
        g.position.set(o.x, 0, o.z);
        return g;
      });
      if (!m.userData.plana) { m.children[0].position.y = Math.sin(t * 3 + o.x) * 0.12; m.rotation.y = t * 1.5; }
      if (Math.random() < dt * 3) brillo.emitir(o.x + (Math.random() - 0.5) * 0.6, 0.3, o.z + (Math.random() - 0.5) * 0.6, { n: 1, vel: 0, vy: 1.6, vida: 0.8, tam: 0.22, gravedad: 0, colores: o.tipo === 'huella' ? ['#c05cff', '#f3d6ff'] : ['#ffd36a', '#ffffff'] });
    }
    // Quitar lo que ya no existe.
    for (const [id, m] of mapaActores) {
      if (m.userData.visto) { m.userData.visto = false; continue; }
      actores.remove(m);
      mapaActores.delete(id);
    }

    // Portales: abiertos giran y brillan; cerrados, enredados.
    for (const p of portales) {
      const abierto = aldea.portalAbierto(p.mundo);
      p.enredo.visible = !abierto;
      p.enredo.rotation.z = Math.sin(t * 0.8 + p.mundo) * 0.1;
      p.halo.material.opacity = abierto ? 0.32 + Math.sin(t * 3 + p.mundo) * 0.12 : 0.06;
      if (p.m.userData.velo) p.m.userData.velo.rotation.z = abierto ? t * 1.5 : 0;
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
    for (const m of animables) {
      if (m.userData.chorro) m.userData.chorro.scale.y = 0.3 + Math.sin(t * 6) * 0.05;
      if (m.userData.sopa) m.userData.sopa.rotation.z = t;
    }
    if (Math.random() < dt * 4) brillo.emitir((Math.random() - 0.5) * 0.6, 1.7, (Math.random() - 0.5) * 0.6, { n: 1, vel: 0.8, vy: 1.5, vida: 0.6, tam: 0.2, colores: ['#a8e6ff', '#ffffff'], gravedad: 4 });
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
    c2.save();
    c2.translate(x0, y0);
    c2.scale(eu, eu);
    const x = 0, y = 0;
    c2.font = '600 12px Fredoka, system-ui, sans-serif';
    const w = c2.measureText(texto).width + 14;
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

    // Viñeta roja al recibir un golpe; negro al desmayarse.
    if (h.golpe > 0.02) {
      const v = c2.createRadialGradient(ancho / 2, alto / 2, Math.min(ancho, alto) * 0.35, ancho / 2, alto / 2, Math.max(ancho, alto) * 0.75);
      v.addColorStop(0, 'rgba(255,40,60,0)');
      v.addColorStop(1, `rgba(255,40,60,${h.golpe * 0.35})`);
      c2.fillStyle = v;
      c2.fillRect(0, 0, ancho, alto);
    }

    // Vecinos: nombre y marcador de misión.
    for (const [clave, m] of Object.entries(vecinos)) {
      if (!m.visible) continue;
      const v = VECINOS[clave];
      const p = aPantalla(v.x, 2.2, v.z);
      if (!p.delante || p.x < -40 || p.x > ancho + 40 || p.y < -40 || p.y > alto + 40) continue;
      const nombre = { abuelita: 'Abuelita Mona', chopper: 'Chopper', topper: 'Topper', darwin: 'Darwin', chuy: 'Chuy', jesus: 'Jesús', maya: 'Maya' }[clave];
      const pie = aPantalla(v.x, 0, v.z + 0.9);
      etiqueta(pie.x, pie.y, nombre);
      const mk = aldea.marcador(clave);
      if (mk) burbuja(p.x, p.y - 8 + Math.sin(t * 4) * 4, mk, mk === '!' ? '#ffc94d' : '#7be08a');
    }
    // Portales: nombre del mundo o candado.
    for (const P of PORTALES_ALDEA) {
      const p = aPantalla(P.x, 3.7, P.z);
      if (!p.delante || p.x < -60 || p.x > ancho + 60 || p.y < -40 || p.y > alto + 40) continue;
      const abierto = aldea.portalAbierto(P.mundo);
      etiqueta(p.x, p.y, `${abierto ? '' : '🔒 '}${MUNDOS[P.mundo].nombre}`, abierto ? 'rgba(122,63,184,0.85)' : 'rgba(32,18,40,0.6)');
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

    // Minimapa.
    const lado = Math.round(clamp(Math.min(ancho, alto) * 0.24, 88, 150));
    const mx = ancho - lado - 12, my = 112 * escalaUi;
    c2.save();
    c2.beginPath();
    c2.roundRect(mx - 4, my - 4, lado + 8, lado + 8, 14);
    c2.fillStyle = 'rgba(32,18,40,0.72)';
    c2.fill();
    c2.beginPath();
    c2.roundRect(mx, my, lado, lado, 10);
    c2.clip();
    c2.drawImage(mini, mx, my, lado, lado);
    const aMini = (x, z) => [mx + ((x + LADO_PISO / 2) / LADO_PISO) * lado, my + ((z + LADO_PISO / 2) / LADO_PISO) * lado];
    for (const P of PORTALES_ALDEA) {
      const [x, y] = aMini(P.x, P.z);
      c2.fillStyle = aldea.portalAbierto(P.mundo) ? '#c98cff' : 'rgba(80,60,100,0.8)';
      c2.beginPath(); c2.arc(x, y, 3.2, 0, TAU); c2.fill();
    }
    for (const [clave] of Object.entries(vecinos)) {
      if (!aldea.presente(clave)) continue;
      const v = VECINOS[clave];
      const [x, y] = aMini(v.x, v.z);
      c2.fillStyle = aldea.marcador(clave) ? '#ffc94d' : '#fff6e6';
      c2.beginPath(); c2.arc(x, y, 2.6, 0, TAU); c2.fill();
    }
    c2.fillStyle = '#ff5a8a';
    for (const g of A.enemigos) { const [x, y] = aMini(g.x, g.z); c2.fillRect(x - 1.2, y - 1.2, 2.4, 2.4); }
    if (obj) {
      const [x, y] = aMini(obj.x, obj.z);
      c2.fillStyle = '#ffc94d';
      c2.strokeStyle = '#2a1b2e';
      c2.lineWidth = 1.5;
      c2.beginPath();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 2.6 : 6 + Math.sin(t * 5); const a = (i / 10) * TAU - Math.PI / 2; c2.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
      c2.closePath(); c2.fill(); c2.stroke();
    }
    const [hx, hy] = aMini(h.x, h.z);
    c2.translate(hx, hy);
    c2.rotate(h.dir);
    c2.fillStyle = '#ffffff';
    c2.strokeStyle = '#2a1b2e';
    c2.lineWidth = 1.5;
    c2.beginPath(); c2.moveTo(6, 0); c2.lineTo(-4, -4); c2.lineTo(-2, 0); c2.lineTo(-4, 4); c2.closePath(); c2.fill(); c2.stroke();
    c2.restore();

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

    if (A.desmayo > 0) {
      c2.fillStyle = `rgba(20,10,26,${clamp((2.2 - A.desmayo) / 1.2, 0, 0.85)})`;
      c2.fillRect(0, 0, ancho, alto);
    }
  }

  /** Un cuadro del pueblo. */
  function pintar(dt, t, ui) {
    const A = aldea.A;
    if (!A.heroe) return;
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
    const d = distanciaAldea();
    const s = A.sacudida * A.sacudida * 0.35;
    const sx = s * Math.sin(t * 41), sz = s * Math.sin(t * 33 + 1.3);
    camara.position.set(camX + sx, Math.sin(INCLINA_ALDEA) * d, camZ + 1 + Math.cos(INCLINA_ALDEA) * d + sz);
    camara.lookAt(camX + sx * 0.5, 0, camZ + 1);
    sol.position.set(camX - 9, 20, camZ + 9);
    sol.target.position.set(camX, 0, camZ);
    escena.fog.near = d + 6;
    escena.fog.far = d + 40;

    (post ? post.dibujar(escena, camara) : render.render(escena, camara));
    pintarCapaAldea(A, ui, t, dt);
  }

  return {
    pintar,
    mostrar(si) {
      capa.style.display = si ? 'block' : 'none';
      if (si) primera = true;
      else { c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, capa.width, capa.height); }
    },
    destruir() { capa.remove(); texPiso.dispose(); },
  };
}
