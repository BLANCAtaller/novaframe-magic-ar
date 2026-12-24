/**
 * Escena 3D de Villa Pug (three.js).
 *
 * Lee el estado del motor cada cuadro y lo pinta: no decide nada del juego.
 * Cámara inclinada sobre la arena (vista casi cenital, como Archero), luz de
 * cuento por mundo, sombras suaves, contornos y partículas.
 *
 * Una capa 2D encima dibuja lo que se lee mejor plano: barras de vida de los
 * gatos, joysticks, etiquetas P1/P2 y el aro para levantar al compañero.
 */

import { crearPosproceso } from './posproceso.js';
import { posar, desenredar, gesticular } from './animacion.js';
import { crearPlaza, pintarPisoPlaza, texturaCalle, macetaTalavera, charcoDeLuz } from './plaza.js';
import * as THREE from 'three';
import { ARENA, PUERTA, MUNDOS, TIPOS, AYUDANTES, REVIVIR, RUNA_DISTANCIA, DURA_DESENREDO, clamp, semilla, TAU } from './datos.js';
import {
  crearProyectil, crearObstaculo, soltarModelo, crearEstela, crearHalo, crearPollo,
  arbolRedondo, pino, hongo, roca, cristalGrande, caldero, cabana, portal, jaula,
  toon, plano, pieza, GEO, lienzoTextura, LUZ_BORDE,
  crearGalleta, crearMigaja, crearBolaGigante,
} from './modelos.js';
import { crearPug, crearGato, crearBruja } from './personajes.js';

/** Escala visual de los personajes respecto a su radio de choque. */
const ESCALA_HEROE = 1.55;
/** Más baja que antes (58°): se ven las caras y las fachadas, no solo los sombreros. */
const INCLINACION = (50 * Math.PI) / 180;
const FOV = 30;

// ───────────────────────────── Ambientes ────────────────────────────────────

const AMBIENTES = {
  plaza: { cielo: '#2a2358', niebla: '#2f2a66', sol: '#dcdcff', hemi: ['#a6b4ea', '#7a4c50'], intensidad: 2.2, relleno: 1.4, borde: ['#ffc488', 0.6], piso: 'plaza', afuera: '#33475a', polvo: ['#9fc4b8', '#7fa8a0'] },
  bosque: { cielo: '#20403a', niebla: '#244a40', sol: '#d8ffd0', hemi: ['#a8e0c0', '#2a2a30'], intensidad: 2.1, piso: 'pasto', afuera: '#244d33', polvo: ['#8fc27a', '#6aa35a'] },
  raices: { cielo: '#3c2c24', niebla: '#46332a', sol: '#ffd9a8', hemi: ['#ffd7b0', '#2c2424'], intensidad: 2.2, piso: 'tierra', afuera: '#3b4a2c', polvo: ['#b08a64', '#8d6a4c'] },
  cristal: { cielo: '#241f4a', niebla: '#2c2658', sol: '#cfe0ff', hemi: ['#c9c2ff', '#2a2440'], intensidad: 2.2, piso: 'cristal', afuera: '#3a3470', polvo: ['#cfc8ff', '#a9b8ff'] },
  guarida: { cielo: '#1a1024', niebla: '#22142e', sol: '#ffc2f2', hemi: ['#d9a8ff', '#1a1020'], intensidad: 2.0, piso: 'guarida', afuera: '#2a1838', polvo: ['#9a7ab8', '#7a5a98'] },
};

// ───────────────────────────── Pisos ────────────────────────────────────────

function texturaPiso(tipo) {
  if (tipo === 'plaza') return lienzoTextura(1024, 1518, pintarPisoPlaza);
  const W = 512, H = 768;
  return lienzoTextura(W, H, (c) => {
    const az = semilla(tipo.length * 31 + 7);
    const manchas = (colores, n, rmin, rmax, alfa = 0.25) => {
      for (let i = 0; i < n; i++) {
        c.globalAlpha = alfa * (0.4 + az() * 0.6);
        c.fillStyle = colores[Math.floor(az() * colores.length)];
        c.beginPath();
        c.ellipse(az() * W, az() * H, rmin + az() * (rmax - rmin), rmin + az() * (rmax - rmin), az() * 3, 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;
    };
    if (tipo === 'pasto') {
      c.fillStyle = '#3f7d4a';
      c.fillRect(0, 0, W, H);
      manchas(['#4f9a56', '#356b40', '#5aa960'], 160, 20, 70, 0.35);
      for (let i = 0; i < 1400; i++) {
        c.strokeStyle = az() < 0.5 ? '#6cc070' : '#2f6038';
        c.globalAlpha = 0.5;
        const x = az() * W, y = az() * H;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + (az() - 0.5) * 6, y - 6 - az() * 6);
        c.stroke();
      }
      c.globalAlpha = 1;
      manchas(['#c76b3a', '#e0a050', '#a0523a'], 40, 4, 8, 0.7); // hojitas
      // Sendero de tierra.
      c.fillStyle = 'rgba(140,100,60,0.35)';
      c.beginPath();
      c.ellipse(W / 2, H / 2, 90, H / 2, 0, 0, TAU);
      c.fill();
    } else if (tipo === 'tierra') {
      c.fillStyle = '#7a5a40';
      c.fillRect(0, 0, W, H);
      manchas(['#8d6a4c', '#6a4a34', '#94704e'], 140, 20, 60, 0.4);
      c.strokeStyle = '#4e3322';
      c.lineCap = 'round';
      for (let i = 0; i < 14; i++) {
        c.lineWidth = 6 + az() * 8;
        c.beginPath();
        let x = az() * W, y = az() * H;
        c.moveTo(x, y);
        for (let k = 0; k < 6; k++) { x += (az() - 0.5) * 120; y += (az() - 0.5) * 120; c.lineTo(x, y); }
        c.stroke();
      }
      // Runas que brillan.
      c.strokeStyle = '#ffd27a';
      c.lineWidth = 4;
      c.globalAlpha = 0.6;
      c.beginPath();
      c.arc(W / 2, H / 2, 120, 0, TAU);
      c.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        const x = W / 2 + Math.cos(a) * 120, y = H / 2 + Math.sin(a) * 120;
        c.beginPath();
        c.moveTo(x - 10, y - 12); c.lineTo(x + 10, y); c.lineTo(x - 10, y + 12);
        c.stroke();
      }
      c.globalAlpha = 1;
    } else if (tipo === 'cristal') {
      c.fillStyle = '#5a54a0';
      c.fillRect(0, 0, W, H);
      const lado = 64;
      for (let y = 0; y < H; y += lado) {
        for (let x = 0; x < W; x += lado) {
          const t = az();
          c.fillStyle = t < 0.5 ? '#6a64b4' : '#625cab';
          c.fillRect(x + 3, y + 3, lado - 6, lado - 6);
          c.fillStyle = 'rgba(255,255,255,0.12)';
          c.fillRect(x + 6, y + 6, lado - 20, 4);
        }
      }
      c.strokeStyle = '#a9e0ff';
      c.globalAlpha = 0.5;
      c.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        c.beginPath();
        let x = az() * W, y = az() * H;
        c.moveTo(x, y);
        for (let k = 0; k < 4; k++) { x += (az() - 0.5) * 80; y += (az() - 0.5) * 80; c.lineTo(x, y); }
        c.stroke();
      }
      c.globalAlpha = 1;
    } else {
      c.fillStyle = '#3a2848';
      c.fillRect(0, 0, W, H);
      const fil = 48;
      for (let y = 0, k = 0; y < H; y += fil, k++) {
        for (let x = (k % 2) * 40 - 40; x < W + 80; x += 80) {
          c.fillStyle = az() < 0.5 ? '#46325a' : '#40304f';
          c.beginPath();
          c.roundRect(x + 3, y + 3, 74, fil - 6, 6);
          c.fill();
        }
      }
      c.strokeStyle = '#b25cff';
      c.globalAlpha = 0.45;
      c.lineWidth = 3;
      for (let i = 0; i < 9; i++) {
        c.beginPath();
        c.moveTo(az() * W, az() * H);
        c.bezierCurveTo(az() * W, az() * H, az() * W, az() * H, az() * W, az() * H);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    // Viñeta suave hacia los bordes.
    const v = c.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.7);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.25)');
    c.fillStyle = v;
    c.fillRect(0, 0, W, H);
  });
}

// ───────────────────────────── Partículas ───────────────────────────────────

const VERT = /* glsl */ `
  attribute float tam;
  attribute vec4 tinte;
  varying vec4 vTinte;
  uniform float escala;
  void main() {
    vTinte = tinte;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = tam * escala / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
const FRAG = /* glsl */ `
  varying vec4 vTinte;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p);
    if (vTinte.a <= 0.0 || d > 0.5) discard;
    float a = smoothstep(0.5, 0.1, d);
    gl_FragColor = vec4(vTinte.rgb, vTinte.a * a);
  }
`;

/** Un sistema de partículas en un solo dibujo. `aditivo` = luz que suma. */
export function crearParticulas(max, aditivo) {
  const pos = new Float32Array(max * 3);
  const tin = new Float32Array(max * 4);
  const tam = new Float32Array(max);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('tinte', new THREE.BufferAttribute(tin, 4).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('tam', new THREE.BufferAttribute(tam, 1).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({
    uniforms: { escala: { value: 300 } },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    blending: aditivo ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const puntos = new THREE.Points(geo, mat);
  puntos.frustumCulled = false;
  puntos.renderOrder = aditivo ? 10 : 9;
  const vivas = [];
  const color = new THREE.Color();

  return {
    objeto: puntos,
    material: mat,
    emitir(x, y, z, { n = 8, vel = 3, vy = 2, vida = 0.7, tam: t = 0.25, colores = ['#ffffff'], gravedad = 6, abanico = TAU, dir = 0, arrastre = 1.5 }) {
      for (let i = 0; i < n; i++) {
        if (vivas.length >= max) vivas.shift();
        const a = dir + (Math.random() - 0.5) * abanico;
        const v = vel * (0.35 + Math.random() * 0.65);
        color.set(colores[Math.floor(Math.random() * colores.length)]);
        vivas.push({
          x, y, z, vx: Math.cos(a) * v, vy: vy * (0.5 + Math.random()), vz: Math.sin(a) * v,
          vida: vida * (0.6 + Math.random() * 0.4), max: vida, tam: t * (0.6 + Math.random() * 0.8),
          r: color.r, g: color.g, b: color.b, gravedad, arrastre,
        });
      }
    },
    avanzar(dt) {
      let n = 0;
      for (let i = vivas.length - 1; i >= 0; i--) {
        const p = vivas[i];
        p.vida -= dt;
        if (p.vida <= 0) { vivas.splice(i, 1); continue; }
        p.vy -= p.gravedad * dt;
        const k = Math.exp(-p.arrastre * dt);
        p.vx *= k; p.vz *= k;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < 0.03) { p.y = 0.03; p.vy *= -0.3; }
      }
      for (const p of vivas) {
        const f = p.vida / p.max;
        pos[n * 3] = p.x; pos[n * 3 + 1] = p.y; pos[n * 3 + 2] = p.z;
        tin[n * 4] = p.r; tin[n * 4 + 1] = p.g; tin[n * 4 + 2] = p.b; tin[n * 4 + 3] = Math.min(1, f * 2);
        tam[n] = p.tam * (0.4 + f * 0.6);
        n++;
      }
      for (let i = n; i < max; i++) tin[i * 4 + 3] = 0;
      geo.setDrawRange(0, n);
      geo.attributes.position.needsUpdate = true;
      geo.attributes.tinte.needsUpdate = true;
      geo.attributes.tam.needsUpdate = true;
    },
    vaciar() { vivas.length = 0; },
  };
}

// ───────────────────────────── Escena ───────────────────────────────────────

export function crearEscena(lienzo, caja) {
  const render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  const post = crearPosproceso(render);
  render.outputColorSpace = THREE.SRGBColorSpace;
  render.toneMapping = THREE.ACESFilmicToneMapping;
  render.toneMappingExposure = 0.98;
  render.shadowMap.enabled = true;
  render.shadowMap.type = THREE.PCFSoftShadowMap;

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(FOV, 1, 1, 160);

  const hemi = new THREE.HemisphereLight('#ffffff', '#444444', 1.05);
  escena.add(hemi);
  const sol = new THREE.DirectionalLight('#ffffff', 2.5);
  sol.position.set(-7, 16, 8);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  sol.shadow.camera.left = -ARENA.x - 3;
  sol.shadow.camera.right = ARENA.x + 3;
  sol.shadow.camera.top = ARENA.z + 3;
  sol.shadow.camera.bottom = -ARENA.z - 3;
  sol.shadow.camera.near = 1;
  sol.shadow.camera.far = 50;
  sol.shadow.bias = -0.0008;
  sol.shadow.normalBias = 0.02;
  escena.add(sol);
  escena.add(sol.target);

  // Capas: mundo (se rehace al cambiar de mundo) y actores (se sincronizan).
  const mundo = new THREE.Group();
  const actores = new THREE.Group();
  escena.add(mundo, actores);

  const brillo = crearParticulas(700, true);
  const polvo = crearParticulas(400, false);
  escena.add(brillo.objeto, polvo.objeto);

  // Ondas: aros que se abren en el piso (impactos, liberaciones, la runa…).
  const ondas = [];
  const brilloOndas = new THREE.Group();
  for (let i = 0; i < 28; i++) {
    const m = new THREE.Mesh(GEO.anillo(), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    m.userData = { t: 1, dur: 1, r: 1, inverso: false, alfa: 1 };
    brilloOndas.add(m);
    ondas.push(m);
  }
  escena.add(brilloOndas);

  function onda(x, z, { color = '#ffffff', r = 1, dur = 0.4, y = 0.06, inverso = false, alfa = 0.9 } = {}) {
    const m = ondas.find((o) => !o.visible) || ondas.reduce((a, b) => (a.userData.t > b.userData.t ? a : b));
    m.position.set(x, y, z);
    m.material.color.set(color);
    Object.assign(m.userData, { t: 0, dur, r, inverso, alfa });
    m.visible = true;
  }

  function avanzarOndas(dt) {
    for (const m of ondas) {
      if (!m.visible) continue;
      const U = m.userData;
      U.t += dt / U.dur;
      if (U.t >= 1) { m.visible = false; continue; }
      // Sale rápido y frena (ease-out); la inversa se cierra hacia el centro.
      const k = 1 - Math.pow(1 - U.t, 3);
      m.scale.setScalar(Math.max(0.01, U.r * (U.inverso ? 1 - k * 0.9 : 0.15 + k * 0.85)));
      m.material.opacity = U.alfa * (U.inverso ? k : 1 - U.t);
    }
  }

  /** grande: true | false | 'chico' (números de daño). */
  function saltar(x, y, z, texto, color, grande = false) {
    saltos.push({ x, y, z, texto, color, t0: tiempo, grande, dx: grande === 'chico' ? (Math.random() - 0.5) * 30 : 0 });
    if (saltos.length > 40) saltos.shift();
  }

  // Capa 2D encima.
  const capa = document.createElement('canvas');
  Object.assign(capa.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none' });
  // Justo encima del 3D y debajo del HUD y las pantallas.
  if (lienzo.parentElement === caja) lienzo.after(capa); else caja.appendChild(capa);
  const c2 = capa.getContext('2d');

  let ancho = 1, alto = 1, dpr = 1;
  let mundoActual = -1;
  let ambiente = AMBIENTES.plaza;
  let decoAnimada = [];
  let puerta = null;
  let runaPiso = null, ondaRuna = null;
  const modelos = new Map();   // id → modelo
  let vistos = new Set();
  const camZ = { v: 0 };
  let calma = false;
  try { calma = localStorage.getItem('villapug.calma.v1') === '1'; } catch { /* sin almacenamiento */ }
  /** Números y palabras que saltan sobre la acción (se dibujan en la capa 2D). */
  const saltos = [];
  /** Efectos de cómic en la capa 2D: ondas de ladrido, zarpazos, estrellas de golpe… */
  const fx = [];
  /** Últimas posiciones de cada ovillo/estambre para dibujar el hilo que se desenrolla. */
  const rastros = new Map();
  function fx2d(tipo, x, y, z, op = {}) {
    fx.push({ tipo, x, y, z, t0: tiempo, dur: 0.3, color: '#ffffff', tam: 1, a: 0, giro: Math.random() * TAU, ...op });
    if (fx.length > 70) fx.shift();
  }
  let tiempo = 0;
  const sacudidaVec = new THREE.Vector3();
  const tmp = new THREE.Vector3();

  function medir() {
    const r = caja.getBoundingClientRect();
    ancho = Math.max(1, Math.round(r.width));
    alto = Math.max(1, Math.round(r.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    render.setPixelRatio(dpr);
    render.setSize(ancho, alto, false);
    capa.width = Math.round(ancho * dpr);
    capa.height = Math.round(alto * dpr);
    camara.aspect = ancho / alto;
    camara.updateProjectionMatrix();
    brillo.material.uniforms.escala.value = alto * dpr * 0.9;
    polvo.material.uniforms.escala.value = alto * dpr * 0.9;
  }

  /** Distancia de cámara para que quepa la arena entera a lo ancho (y a lo alto si sobra). */
  function distanciaCamara() {
    const tv = Math.tan((FOV * Math.PI) / 360);
    const th = tv * camara.aspect;
    const anchoVer = ARENA.x * 2 + 0.5;
    const dAncho = anchoVer / 2 / th;
    // Profundidad visible en el piso ≈ alto de la vista / sen(inclinación).
    const dFondo = ((ARENA.z * 2 + 2.4) * Math.sin(INCLINACION)) / (2 * tv);
    return Math.max(dAncho, Math.min(dFondo, 60));
  }

  // ── Construcción del mundo ──────────────────────────────────────────────

  function limpiarGrupo(gr) {
    for (let i = gr.children.length - 1; i >= 0; i--) {
      const o = gr.children[i];
      gr.remove(o);
      o.traverse((n) => {
        if (n.isMesh && !n.userData.esBorde) {
          if (n.material.map && n.material.map.userData?.propia) n.material.map.dispose();
        }
      });
      soltarModelo(o);
    }
  }

  function calleNoche() {
    const t = texturaCalle();
    t.userData.propia = true;
    return t;
  }

  function construirMundo(indice) {
    limpiarGrupo(mundo);
    decoAnimada = [];
    const M = MUNDOS[indice];
    const A = AMBIENTES[M.clave];
    ambiente = A;
    escena.background = new THREE.Color(A.cielo);
    escena.fog = new THREE.Fog(A.niebla, 60, 120);
    hemi.color.set(A.hemi[0]);
    hemi.groundColor.set(A.hemi[1]);
    sol.color.set(A.sol);
    sol.intensity = A.intensidad;
    hemi.intensity = A.relleno || 1.05;
    const [colorBorde, fuerzaBorde] = A.borde || ['#ffffff', 0.3];
    LUZ_BORDE.color.value.set(colorBorde);
    LUZ_BORDE.fuerza.value = fuerzaBorde;

    // Terreno exterior.
    const exterior = new THREE.Mesh(new THREE.PlaneGeometry(80, 90), M.clave === 'plaza' ? toon('#ffffff', { mapa: calleNoche() }) : toon(A.afuera));
    exterior.rotation.x = -Math.PI / 2;
    exterior.position.y = -0.02;
    exterior.receiveShadow = true;
    mundo.add(exterior);

    // Piso de la arena.
    const tex = texturaPiso(A.piso);
    tex.userData.propia = true;
    tex.repeat.set(1, 1);
    const piso = new THREE.Mesh(new THREE.PlaneGeometry(ARENA.x * 2, ARENA.z * 2), toon('#ffffff', { mapa: tex }));
    piso.rotation.x = -Math.PI / 2;
    piso.receiveShadow = true;
    mundo.add(piso);

    construirMuros(M.clave);
    construirDecoracion(M.clave, indice);

    // Runa de las patas en el piso (se ilumina cuando está lista).
    runaPiso = new THREE.Group();
    const mR = new THREE.MeshBasicMaterial({ color: '#ffd36a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const aro = new THREE.Mesh(GEO.anillo(), mR);
    aro.rotation.x = -Math.PI / 2;
    runaPiso.add(aro);
    const relleno = new THREE.Mesh(GEO.disco(), new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    relleno.rotation.x = -Math.PI / 2;
    runaPiso.add(relleno);
    // Huellitas alrededor.
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      const h = new THREE.Mesh(GEO.disco(), mR);
      h.rotation.x = -Math.PI / 2;
      h.position.set(Math.cos(a) * 1.25, 0.02, Math.sin(a) * 1.25);
      h.scale.setScalar(0.12);
      runaPiso.add(h);
    }
    runaPiso.position.y = 0.04;
    runaPiso.userData = { aro, relleno, mR };
    mundo.add(runaPiso);

    ondaRuna = new THREE.Mesh(GEO.anillo(), new THREE.MeshBasicMaterial({ color: '#fff0b0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    ondaRuna.rotation.x = -Math.PI / 2;
    ondaRuna.position.y = 0.08;
    mundo.add(ondaRuna);

    mundoActual = indice;
  }

  function construirMuros(clave) {
    const colores = {
      plaza: ['#cdb08c', '#9c7f6c'], bosque: ['#3f8a4a', '#2f6b3a'], raices: ['#7a5233', '#5f3e24'],
      cristal: ['#8f9cff', '#6f78d8'], guarida: ['#4a3460', '#3a2650'],
    }[clave];
    const mA = toon(colores[0]);
    const mB = toon(colores[1]);
    const alto = 0.7;
    const grosor = 0.5;
    // Laterales e inferior como tramos; arriba deja el hueco de la puerta.
    const tramos = [
      { x: -ARENA.x - grosor / 2, z: 0, w: grosor, d: ARENA.z * 2 + grosor * 2 },
      { x: ARENA.x + grosor / 2, z: 0, w: grosor, d: ARENA.z * 2 + grosor * 2 },
      { x: 0, z: ARENA.z + grosor / 2, w: ARENA.x * 2, d: grosor },
    ];
    const mitad = (ARENA.x - PUERTA.ancho / 2) / 2;
    tramos.push({ x: -PUERTA.ancho / 2 - mitad, z: -ARENA.z - grosor / 2, w: mitad * 2, d: grosor });
    tramos.push({ x: PUERTA.ancho / 2 + mitad, z: -ARENA.z - grosor / 2, w: mitad * 2, d: grosor });

    // La plaza trae su propia arquitectura (plaza.js): solo falta la puerta.
    for (const t of clave === 'plaza' ? [] : tramos) {
      if (clave === 'bosque') {
        // Seto de arbustos redondos.
        const largo = Math.max(t.w, t.d);
        const n = Math.ceil(largo / 0.8);
        for (let i = 0; i < n; i++) {
          const k = (i + 0.5) / n - 0.5;
          const x = t.w > t.d ? t.x + k * t.w : t.x;
          const z = t.w > t.d ? t.z : t.z + k * t.d;
          const s = 0.5 + ((i * 7) % 3) * 0.08;
          pieza(mundo, GEO.esfera(), i % 2 ? mA : mB, { p: [x, 0.35, z], s: [s, s * 0.9, s], borde: 0.03 });
        }
        continue;
      }
      const muro = pieza(mundo, GEO.caja(), mA, { p: [t.x, alto / 2, t.z], s: [t.w, alto, t.d], borde: 0.03 });
      muro.receiveShadow = true;
      // Remate y postes.
      pieza(mundo, GEO.caja(), mB, { p: [t.x, alto + 0.06, t.z], s: [t.w + 0.08, 0.12, t.d + 0.08], borde: 0.02 });
      const largo = Math.max(t.w, t.d);
      const n = Math.floor(largo / 2.4);
      for (let i = 0; i <= n; i++) {
        const k = n ? i / n - 0.5 : 0;
        const x = t.w > t.d ? t.x + k * t.w : t.x;
        const z = t.w > t.d ? t.z : t.z + k * t.d;
        if (clave === 'cristal') {
          pieza(mundo, GEO.octa(), toon('#bfe6ff', { brillo: 0.6 }), { p: [x, alto + 0.4, z], s: [0.22, 0.5, 0.22], borde: 0.02 });
        } else if (clave === 'guarida') {
          pieza(mundo, GEO.cono(), mB, { p: [x, alto + 0.35, z], s: [0.2, 0.6, 0.2], borde: 0.02 });
        } else {
          pieza(mundo, GEO.cilindro(), mB, { p: [x, alto + 0.25, z], s: [0.18, 0.5, 0.18], borde: 0.02 });
        }
      }
    }

    // La puerta de arriba: dos hojas que giran y una telaraña de estambre.
    puerta = new THREE.Group();
    puerta.position.set(0, 0, -ARENA.z - 0.25);
    const mHoja = toon(clave === 'plaza' ? '#7a4a2e' : clave === 'cristal' ? '#7b86e8' : clave === 'guarida' ? '#3a2650' : '#7a5233');
    const hojas = [];
    for (const lado of [-1, 1]) {
      const bisagra = new THREE.Group();
      bisagra.position.x = lado * PUERTA.ancho / 2;
      // En la plaza, portón alto de madera con tableros y clavos; en los demás, hojas bajas.
      const hp = clave === 'plaza' ? 2.5 : 1.1;
      pieza(bisagra, GEO.caja(), mHoja, { p: [-lado * PUERTA.ancho / 4, hp / 2, 0], s: [PUERTA.ancho / 2 - 0.05, hp, 0.12], borde: 0.02 });
      if (clave === 'plaza') {
        for (let k = 0; k < 3; k++) {
          pieza(bisagra, GEO.caja(), toon('#93603c'), { p: [-lado * PUERTA.ancho / 4, 0.42 + k * 0.72, 0.07], s: [PUERTA.ancho / 2 - 0.32, 0.54, 0.05], borde: 0.012 });
          for (const c of [-1, 1]) pieza(bisagra, GEO.esferaBaja(), toon('#d9a441'), { p: [-lado * PUERTA.ancho / 4 + c * 0.42, 0.06 + k * 0.72, 0.08], s: 0.035, borde: 0, sombra: false });
        }
      }
      pieza(bisagra, GEO.esfera(), toon('#ffd24a', { brillo: 0.4 }), { p: [-lado * (PUERTA.ancho / 2 - 0.2), 0.6, 0.08], s: 0.06, borde: 0.01 });
      puerta.add(bisagra);
      hojas.push(bisagra);
    }
    for (const lado of clave === 'plaza' ? [] : [-1, 1]) {
      pieza(puerta, GEO.cilindro(), mB, { p: [lado * (PUERTA.ancho / 2 + 0.15), 0.8, 0], s: [0.2, 1.6, 0.2], borde: 0.02 });
      pieza(puerta, GEO.esfera(), toon('#ffd36a', { brillo: 1.2 }), { p: [lado * (PUERTA.ancho / 2 + 0.15), 1.7, 0], s: 0.14, borde: 0.015 });
    }
    // Telaraña de estambre (el hechizo que la mantiene cerrada).
    const tela = new THREE.Group();
    const mTela = toon('#b25cff', { brillo: 1, emisivo: '#8a2be2' });
    for (let i = 0; i < 5; i++) {
      pieza(tela, GEO.cilindroBajo(), mTela, { p: [0, 0.55, 0.12], s: [0.025, PUERTA.ancho * 1.05, 0.025], r: [0, 0, (i / 5) * Math.PI], borde: 0, sombra: false });
    }
    pieza(tela, GEO.toroFino(), mTela, { p: [0, 0.55, 0.12], s: 0.35, borde: 0, sombra: false });
    pieza(tela, GEO.toroFino(), mTela, { p: [0, 0.55, 0.12], s: 0.65, borde: 0, sombra: false });
    if (clave === 'plaza') { tela.scale.setScalar(1.25); tela.position.set(0, 0.55, 0.16); }
    puerta.add(tela);
    // Flecha de luz que invita a salir.
    const flecha = pieza(puerta, GEO.cono(), new THREE.MeshBasicMaterial({ color: '#fff0a8', transparent: true, opacity: 0 }), { p: [0, 0.1, 1.2], s: [0.35, 0.6, 0.12], r: [-Math.PI / 2, 0, 0], borde: 0, sombra: false });
    puerta.userData = { hojas, tela, flecha, abierta: 0 };
    mundo.add(puerta);
  }

  /** Coloca decoración fuera de la arena, con semilla para que siempre salga igual. */
  function construirDecoracion(clave, indice) {
    const az = semilla(indice * 1013 + 17);
    const libre = (x, z) => Math.abs(x) > ARENA.x + 1.3 || z < -ARENA.z - 1.6 || z > ARENA.z + 1.3;
    const lugar = (zona) => {
      for (let k = 0; k < 30; k++) {
        let x, z;
        if (zona === 'lado') { x = (az() < 0.5 ? -1 : 1) * (ARENA.x + 1.6 + az() * 5); z = (az() * 2 - 1) * (ARENA.z + 3); }
        else if (zona === 'arriba') { x = (az() * 2 - 1) * (ARENA.x + 5); z = -ARENA.z - 2.2 - az() * 6; }
        else { x = (az() * 2 - 1) * (ARENA.x + 5); z = ARENA.z + 1.8 + az() * 5; }
        if (libre(x, z) && Math.abs(x) > (zona === 'arriba' ? PUERTA.ancho : 0)) return [x, z];
      }
      return null;
    };
    const poner = (obj, zona, giro = true) => {
      const p = lugar(zona);
      if (!p) return null;
      obj.position.set(p[0], 0, p[1]);
      if (giro) obj.rotation.y = az() * TAU;
      mundo.add(obj);
      return obj;
    };

    if (clave === 'plaza') {
      const P = crearPlaza();
      P.estatico.traverse((n) => { if (n.isMesh && n.material.isMeshToonMaterial) n.receiveShadow = true; });
      mundo.add(P.estatico);
      for (const [x, y, z] of P.luces) {
        const luz = new THREE.PointLight('#ff9a3c', 17, 9, 1.7);
        luz.position.set(x, y, z);
        mundo.add(luz);
      }
      decoAnimada.push({ tipo: 'luciernagas', color: ['#ffd27a', '#ffb36a'] });
    } else if (clave === 'bosque') {
      for (let i = 0; i < 26; i++) {
        const o = az() < 0.6 ? pino(['#2f7a55', '#24614a', '#3a8a5a'][i % 3], 1 + az() * 0.8) : arbolRedondo('#3f8a4a', '#5b3b24', 1 + az() * 0.4);
        poner(o, i < 16 ? 'lado' : i < 22 ? 'arriba' : 'abajo');
      }
      for (let i = 0; i < 12; i++) {
        const h = hongo(0.8 + az() * 1.4, az() < 0.5 ? '#e84b4b' : '#4ad4ff', az() < 0.4 ? 0.8 : 0);
        poner(h, i % 3 === 0 ? 'abajo' : 'lado');
      }
      for (let i = 0; i < 6; i++) poner(roca('#7a7f88', 0.8 + az()), 'lado');
      decoAnimada.push({ tipo: 'luciernagas', color: ['#d8ff7a', '#fff6a8'] });
    } else if (clave === 'raices') {
      const c = cabana();
      c.position.set(0, 0, -ARENA.z - 4.6);
      c.scale.setScalar(1.15);
      mundo.add(c);
      for (let i = 0; i < 18; i++) {
        const o = az() < 0.5 ? pino('#3a5a35', 1 + az() * 0.6) : arbolRedondo('#5a6a3a', '#4e3322', 1 + az() * 0.3);
        poner(o, i < 13 ? 'lado' : 'abajo');
      }
      for (let i = 0; i < 10; i++) {
        const r = new THREE.Group();
        pieza(r, GEO.medioToro(), toon('#5f3e24'), { s: [0.8 + az(), 0.8 + az(), 2.4], borde: 0.03 });
        poner(r, i % 2 ? 'lado' : 'abajo');
      }
      for (let i = 0; i < 8; i++) poner(hongo(0.8 + az(), '#ffb84a', 0.6), 'lado');
      decoAnimada.push({ tipo: 'luciernagas', color: ['#ffd27a', '#ffb36a'] });
    } else if (clave === 'cristal') {
      const p = portal();
      p.position.set(0, 0, -ARENA.z - 4.5);
      mundo.add(p);
      decoAnimada.push({ tipo: 'portal', obj: p });
      for (let i = 0; i < 18; i++) {
        const o = cristalGrande(['#a9b8ff', '#9fe0ff', '#d6a8ff', '#ffb8e6'][i % 4], 0.8 + az() * 1.1);
        poner(o, i < 12 ? 'lado' : i < 15 ? 'arriba' : 'abajo');
      }
      for (let i = 0; i < 8; i++) poner(roca('#5a5490', 0.8 + az()), 'lado');
      decoAnimada.push({ tipo: 'luciernagas', color: ['#a9e0ff', '#e0c8ff'] });
    } else {
      const cal = caldero();
      cal.position.set(0, 0, -ARENA.z - 4.2);
      cal.scale.setScalar(1.4);
      mundo.add(cal);
      decoAnimada.push({ tipo: 'caldero', obj: cal });
      for (let i = 0; i < 16; i++) {
        const o = new THREE.Group();
        const h = 1 + az() * 2;
        pieza(o, GEO.conoBajo(), toon('#3a2650'), { p: [0, h / 2, 0], s: [0.5, h, 0.5], borde: 0.03 });
        poner(o, i < 11 ? 'lado' : 'abajo');
      }
      for (let i = 0; i < 9; i++) {
        const o = crearObstaculo('ovillo');
        o.scale.setScalar(0.8 + az() * 0.8);
        poner(o, i % 3 === 0 ? 'arriba' : 'lado');
      }
      decoAnimada.push({ tipo: 'luciernagas', color: ['#d98cff', '#ff8ce0'] });
    }
  }

  // ── Sala ────────────────────────────────────────────────────────────────

  const obstaculos = [];
  let cautiva = null;

  function montarSala(E) {
    if (E.mundo !== mundoActual) construirMundo(E.mundo);
    for (const o of obstaculos) { mundo.remove(o); soltarModelo(o); }
    obstaculos.length = 0;
    for (const ob of E.obstaculos) {
      const o = ob.tipo === 'barril' ? macetaTalavera(obstaculos.length) : crearObstaculo(ob.tipo);
      o.position.set(ob.x, 0, ob.z);
      o.rotation.y = ob.giro;
      o.scale.setScalar(ob.r);
      o.traverse((n) => { if (n.isMesh) n.receiveShadow = true; });
      o.userData.idObstaculo = ob.id;
      mundo.add(o);
      obstaculos.push(o);
    }
    // Limpia actores viejos.
    for (const [id, m] of modelos) {
      if (m.userData.persiste) continue;
      actores.remove(m);
      soltarModelo(m);
      modelos.delete(id);
    }
    if (cautiva) { actores.remove(cautiva); soltarModelo(cautiva); cautiva = null; }
    if (E.cautiva) {
      cautiva = new THREE.Group();
      const A = AYUDANTES[E.cautiva.clave];
      const perrita = crearPug({ pelo: A.color, panoleta: A.panoleta, cachorro: true });
      perrita.scale.setScalar(ESCALA_HEROE);
      cautiva.add(perrita);
      const j = jaula();
      cautiva.add(j);
      cautiva.userData = { perrita, jaula: j, deshacer: 0 };
      cautiva.position.set(E.cautiva.x, 0, E.cautiva.z);
      actores.add(cautiva);
    }
    if (puerta) puerta.userData.abierta = 0;
    brillo.vaciar();
    polvo.vaciar();
  }

  // ── Modelos de actores ──────────────────────────────────────────────────

  function modeloHeroe(clave) {
    const m = clave === 'matias'
      ? crearPug({ pelo: '#e0b077', detective: true })
      : crearGato({ pelo: '#f29a4a', raya: '#c0621f', ojos: '#7bd65b', bufanda: '#33c0b0' });
    m.scale.setScalar(ESCALA_HEROE);
    if (clave === 'matias') {
      // Foco del detective: círculo de luz que se cierra mientras está firme.
      const foco = charcoDeLuz('#ffe08a', 1, 0);
      const cerco = new THREE.Mesh(GEO.anillo(), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      cerco.rotation.x = -Math.PI / 2;
      foco.position.y = 0.03; cerco.position.y = 0.04;
      m.add(foco, cerco);
      m.userData.foco = foco;
      m.userData.cerco = cerco;
    }
    // Burbuja de la Bufanda mágica: se ve mientras queda un golpe por aguantar.
    const burbuja = new THREE.Mesh(GEO.esferaBaja(), new THREE.MeshBasicMaterial({ color: '#7fd8ff', transparent: true, opacity: 0.15, depthWrite: false, blending: THREE.AdditiveBlending }));
    burbuja.position.y = 0.55;
    burbuja.scale.setScalar(0.72);
    burbuja.visible = false;
    const aro = new THREE.Mesh(GEO.toroFino(), burbuja.material);
    aro.rotation.x = Math.PI / 2;
    burbuja.add(aro);
    m.add(burbuja);
    m.userData.burbuja = burbuja;
    // Aro dorado a los pies: el siguiente disparo es súper.
    const aroSuper = new THREE.Mesh(GEO.anillo(), new THREE.MeshBasicMaterial({ color: '#ffd36a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    aroSuper.rotation.x = -Math.PI / 2;
    aroSuper.position.y = 0.03;
    aroSuper.scale.setScalar(0.5);
    m.add(aroSuper);
    m.userData.aroSuper = aroSuper;
    return m;
  }

  function modeloEnemigo(g) {
    let m;
    switch (g.tipo) {
      case 'veloz': m = crearGato({ hechizado: true, delgado: true, tam: 0.9 }); break;
      case 'ladron': m = crearGato({ hechizado: true, delgado: true, canasta: true }); break;
      case 'tejedor': m = crearGato({ hechizado: true, tejedor: true, traje: 'capucha' }); break;
      case 'gordo': m = crearGato({ hechizado: true, ovillo: 1, tam: 1.45 }); break;
      case 'pug': m = crearPug({ hechizado: true }); break;
      case 'guardian': m = crearGato({ hechizado: true, ovillo: 1, corona: true, tam: 2.4 }); break;
      case 'bruja': m = crearBruja(); break;
      default: m = crearGato({ hechizado: true });
    }
    if (g.tipo !== 'guardian' && g.tipo !== 'bruja' && g.tipo !== 'gordo') m.scale.setScalar(ESCALA_HEROE * 0.95);
    if (g.tipo === 'guardian') {
      const bola = new THREE.Group();
      bola.add(crearBolaGigante());
      bola.scale.setScalar(g.r);
      bola.position.y = g.r * 0.95;
      bola.visible = false;
      m.add(bola);
      m.userData.bola = bola;
    }
    // Aura púrpura en el piso: se lee de un vistazo quién está hechizado.
    const aura = new THREE.Mesh(GEO.disco(), new THREE.MeshBasicMaterial({ color: '#b04cff', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.03;
    aura.scale.setScalar(g.tipo === 'bruja' ? 0.9 : 0.55);
    m.add(aura);
    m.userData.aura = aura;
    if (g.elite) {
      // Campeón: más grande, aura roja y una estrella flotando encima.
      m.scale.multiplyScalar(1.25);
      aura.material.color.set('#ff3b6b');
      aura.scale.setScalar(0.7);
      const aro2 = new THREE.Mesh(GEO.anillo(), aura.material);
      aro2.rotation.x = -Math.PI / 2;
      aro2.position.y = 0.04;
      aro2.scale.setScalar(0.8);
      m.add(aro2);
      const estrella = new THREE.Group();
      const mat = toon('#ffd36a', { brillo: 0.8, emisivo: '#ff9a00' });
      pieza(estrella, GEO.octa(), mat, { s: [0.12, 0.16, 0.05], borde: 0.012, sombra: false });
      estrella.position.y = 1.35;
      m.add(estrella);
      m.userData.estrella = estrella;
    }
    return m;
  }

  function modeloLibre(l) {
    const m = l.tipo === 'pug'
      ? crearPug({ pelo: '#d9b48a' })
      : crearGato({ pelo: l.pelaje.base, raya: l.pelaje.raya, ojos: '#f2d14a', tam: l.tipo === 'gordo' ? 1.3 : l.tipo === 'guardian' ? 2 : 0.95, enredado: true });
    m.scale.multiplyScalar(ESCALA_HEROE * 0.95);
    return m;
  }

  function obtener(id, crear) {
    let m = modelos.get(id);
    if (!m) {
      m = crear();
      m.traverse((n) => { if (n.isMesh && !n.userData.esBorde) n.receiveShadow = false; });
      modelos.set(id, m);
      actores.add(m);
    }
    vistos.add(id);
    return m;
  }

  // ── Animación de cuadrúpedos ────────────────────────────────────────────

  /**
   * Postura de pug o gato. `a` = { andar, moviendo, estira, agacho, orejaI,
   * orejaD, cola, golpe, salto, t, ritmo }.
   */
  /** Polvito en el piso cada vez que una pata toca el suelo al correr. */
  function pisadas(m, andar, moviendo, x, z, fuerza) {
    const fase = Math.floor(andar / Math.PI);
    const U = m.userData;
    if (U.fasePaso === undefined) U.fasePaso = fase;
    if (!moviendo || fase === U.fasePaso) { U.fasePaso = fase; return; }
    U.fasePaso = fase;
    polvo.emitir(x + (Math.random() - 0.5) * 0.3, 0.08, z + (Math.random() - 0.5) * 0.3, {
      n: 2, vel: 0.7 * fuerza, vy: 0.5, vida: 0.45, tam: 0.3 * Math.max(0.7, fuerza), colores: ambiente.polvo, gravedad: 0.6, arrastre: 3,
    });
  }

  function destellar(m, k, color = '#ffffff') {
    for (const mat of m.userData.mats) {
      if (!mat.emissive) continue;
      if (mat.userData.e0 === undefined) {
        mat.userData.e0 = mat.emissiveIntensity;
        mat.userData.c0 = mat.emissive.clone();
      }
      // Destello corto: solo la primera parte del golpe, si no un gato que
      // recibe disparos seguidos se queda blanco todo el rato.
      const f = clamp(k * 2.5 - 1.5, 0, 1) * (calma ? 0.4 : 1);
      if (f > 0.01) {
        mat.emissive.set(color);
        mat.emissiveIntensity = Math.max(mat.userData.e0, f * 0.7);
      } else {
        mat.emissive.copy(mat.userData.c0);
        mat.emissiveIntensity = mat.userData.e0;
      }
    }
  }

  // ── Eventos → efectos ───────────────────────────────────────────────────

  function efectos(E) {
    for (const ev of E.eventos) {
      switch (ev.tipo) {
        case 'disparo': {
          const bx = ev.x + Math.cos(ev.a) * 0.7, bz = ev.z + Math.sin(ev.a) * 0.7;
          const cols = ev.heroe === 'gio' ? ['#ffb46a', '#ffe0a8'] : ['#fff2c4', '#ffd36a'];
          // Fogonazo: un destello grande y breve, chispas hacia delante y un aro.
          brillo.emitir(bx, 0.62, bz, { n: 1, vel: 0, vy: 0, vida: 0.09, tam: 1.1, gravedad: 0, colores: [cols[1]] });
          brillo.emitir(bx, 0.6, bz, { n: 5, vel: 4, vy: 0.6, vida: 0.22, tam: 0.3, dir: ev.a, abanico: 0.9, gravedad: 0, colores: cols });
          onda(bx, bz, { color: cols[0], r: 0.55, dur: 0.22, y: 0.4, alfa: 0.7 });
          // Cada héroe ataca a su manera: Matías ladra (ondas de sonido) y Gio da un zarpazo.
          if (ev.heroe === 'gio') fx2d('zarpazo', bx, 0.65, bz, { a: ev.a, dur: 0.24, color: ev.super ? '#ffd36a' : '#ffb46a', tam: ev.super ? 1.5 : 1 });
          else fx2d('ladrido', ev.x + Math.cos(ev.a) * 0.55, 0.85, ev.z + Math.sin(ev.a) * 0.55, { a: ev.a, dur: 0.34, color: ev.super ? '#ffd36a' : '#fff2c4', tam: ev.super ? 1.5 : 1 });
          if (ev.super) {
            // Súper: destello dorado grande, abanico de estrellas y dos aros.
            brillo.emitir(bx, 0.62, bz, { n: 1, vel: 0, vy: 0, vida: 0.16, tam: 2.4, gravedad: 0, colores: ['#fff4c4'] });
            brillo.emitir(bx, 0.6, bz, { n: 14, vel: 7, vy: 1, vida: 0.4, tam: 0.42, dir: ev.a, abanico: 0.6, gravedad: 0, arrastre: 3, colores: ['#ffd36a', '#ffffff', '#ffb84d'] });
            onda(ev.x, ev.z, { color: '#ffd36a', r: 1.6, dur: 0.35, y: 0.08 });
            onda(bx, bz, { color: '#fff4c4', r: 1, dur: 0.3, y: 0.6 });
          }
          break;
        }
        case 'impacto': {
          const fuerte = ev.critico || ev.super;
          const col = ev.super ? '#ffd36a' : ev.critico ? '#ff9a4a' : '#ffffff';
          brillo.emitir(ev.x, 0.6, ev.z, { n: 1, vel: 0, vy: 0, vida: fuerte ? 0.14 : 0.08, tam: fuerte ? 2.2 : 1.3, gravedad: 0, colores: [col] });
          // Chispas que salen en la dirección del golpe.
          brillo.emitir(ev.x, 0.55, ev.z, { n: fuerte ? 16 : 8, vel: fuerte ? 6 : 4, vy: 2.2, vida: 0.35, tam: 0.3, dir: ev.a, abanico: 1.4, colores: ['#ffffff', '#ffe08a', '#e0b4ff'] });
          polvo.emitir(ev.x, 0.6, ev.z, { n: fuerte ? 6 : 3, vel: 2.5, vy: 2, vida: 0.5, tam: 0.18, colores: ['#b25cff', '#d9a8ff'], gravedad: 8 });
          // Rayas de fuerza que atraviesan al gato en la dirección del golpe.
          fx2d('tajo', ev.x, 0.65, ev.z, { a: ev.a || 0, dur: fuerte ? 0.26 : 0.17, color: col, tam: fuerte ? 1.7 : 1 });
          onda(ev.x, ev.z, { color: fuerte ? col : '#e0b4ff', r: fuerte ? 1.4 : 0.8, dur: 0.25, y: 0.5, alfa: 0.6 });
          // Golpe de cómic distinto para cada proyectil.
          if (ev.proyectil === 'hueso') {
            fx2d('pum', ev.x, 0.6, ev.z, { dur: fuerte ? 0.2 : 0.14, color: ev.super ? '#ffd36a' : '#fff2c4', tam: fuerte ? 1.6 : 1 });
            polvo.emitir(ev.x, 0.6, ev.z, { n: fuerte ? 6 : 3, vel: 3, vy: 2.5, vida: 0.45, tam: 0.16, colores: ['#fff3dc', '#e8d6b4'], gravedad: 9, dir: ev.a, abanico: 1.6 });
          } else if (ev.proyectil === 'ovillo') {
            fx2d('rizo', ev.x, 0.6, ev.z, { dur: 0.32, color: '#ff9a3d', tam: fuerte ? 1.5 : 1 });
            polvo.emitir(ev.x, 0.6, ev.z, { n: fuerte ? 7 : 4, vel: 2.6, vy: 1.6, vida: 0.6, tam: 0.12, colores: ['#ff9a3d', '#ffd9a3'], gravedad: 4 });
          } else if (ev.proyectil === 'corazon') {
            fx2d('corazon', ev.x, 0.7, ev.z, { dur: 0.4, color: '#ff6f9f' });
            brillo.emitir(ev.x, 0.7, ev.z, { n: 6, vel: 2, vy: 2, vida: 0.5, tam: 0.3, colores: ['#ff8fb1', '#ffc8da'], gravedad: 1 });
          }
          if (ev.duro) saltar(ev.x, 1.7, ev.z, '¡Tac!', '#c9b8e0', 'chico');
          else if (ev.critico) saltar(ev.x, 1.5, ev.z, `¡${ev.dano}!`, '#ffb84d', true);
          else if (ev.dano) saltar(ev.x, 1.3, ev.z, String(ev.dano), ev.super ? '#ffd36a' : '#fff4e6', 'chico');
          break;
        }
        case 'choque':
          polvo.emitir(ev.x, 0.4, ev.z, { n: 4, vel: 1.6, vy: 1.5, vida: 0.3, tam: 0.2, colores: ev.proyectil === 'estambre' ? ['#b25cff'] : ['#f2e6d0', '#d9c3a0'] });
          break;
        case 'liberado': {
          const n = ev.jefe ? 60 : 16;
          // Se rompe el estambre (púrpura) y salen corazones y estrellas.
          polvo.emitir(ev.x, 0.6, ev.z, { n: Math.round(n * 0.7), vel: ev.jefe ? 7 : 4, vy: 3, vida: 0.8, tam: 0.28, colores: ['#9b4be0', '#c27bff', '#7b2cc9'], gravedad: 7 });
          brillo.emitir(ev.x, 0.8, ev.z, { n, vel: ev.jefe ? 6 : 3, vy: 3.5, vida: 1.1, tam: 0.45, colores: ['#ff8fb1', '#ffd36a', '#ffffff', '#9fe0ff'], gravedad: 2.5, arrastre: 2 });
          brillo.emitir(ev.x, 0.7, ev.z, { n: 1, vel: 0, vy: 0, vida: 0.14, tam: ev.jefe ? 5 : 2.2, gravedad: 0, colores: ['#fff4d0'] });
          onda(ev.x, ev.z, { color: '#ffd36a', r: ev.jefe ? 5 : 1.7, dur: ev.jefe ? 0.8 : 0.45 });
          onda(ev.x, ev.z, { color: '#c27bff', r: ev.jefe ? 3.5 : 1.1, dur: ev.jefe ? 0.6 : 0.35, alfa: 0.7 });
          saltar(ev.x, 1.4, ev.z, `+${ev.puntos || 10}`, ev.jefe || ev.elite ? '#ffd36a' : '#fff4d0', ev.jefe || ev.elite);
          // El estambre se desenreda: la hebra suelta el hechizo y se vuelve dorada.
          for (let i = 0; i < (ev.jefe ? 5 : 2); i++) fx2d('hebra', ev.x, 0.6, ev.z, { dur: 0.75 + i * 0.12, tam: ev.jefe ? 2 : 1, giro: -Math.PI / 2 + (i - (ev.jefe ? 2 : 0.5)) * 0.75 });
          fx2d('pum', ev.x, 0.7, ev.z, { dur: ev.jefe ? 0.4 : 0.24, color: '#ffd36a', tam: ev.jefe ? 3.4 : 1.9, puntas: 12 });
          if (ev.jefe) saltar(ev.x, 2.4, ev.z, '¡Libre!', '#ff8fb1', true);
          if (ev.elite) { saltar(ev.x, 2.2, ev.z, '¡Campeón libre!', '#ff8fb1', true); onda(ev.x, ev.z, { color: '#ff3b6b', r: 2.6, dur: 0.6 }); }
          break;
        }
        case 'lupa':
          // El hilo rebota en la lupa: anillo de cristal y destello celeste.
          brillo.emitir(ev.x, 0.8, ev.z, { n: 1, vel: 0, vy: 0, vida: 0.16, tam: 2.6, gravedad: 0, colores: ['#dff4ff'] });
          brillo.emitir(ev.x, 0.7, ev.z, { n: 16, vel: 7, vy: 1, vida: 0.4, tam: 0.35, dir: ev.a, abanico: 1.1, gravedad: 0, arrastre: 2, colores: ['#9fe0ff', '#ffffff', '#c05cff'] });
          fx2d('lupa', ev.x, 0.9, ev.z, { a: ev.a, dur: 0.45, color: '#bfe8ff' });
          saltar(ev.x, 2.1, ev.z, '¡Devuelto!', '#9fe0ff', true);
          break;
        case 'hilo': {
          fx2d('jalon', ev.x, 0.4, ev.z, { dur: 0.55, color: '#ff9a3d', puntos: ev.puntos });
          onda(ev.x, ev.z, { color: '#ff9a3d', r: 2.8, dur: 0.45, inverso: true });
          onda(ev.x, ev.z, { color: '#ffd9a3', r: 1.6, dur: 0.6 });
          brillo.emitir(ev.x, 0.5, ev.z, { n: 18, vel: 2.5, vy: 2.5, vida: 0.6, tam: 0.35, gravedad: 3, colores: ['#ffb46a', '#ffd9a3', '#ffffff'] });
          saltar(ev.x, 1.9, ev.z, ev.presos > 1 ? `¡${ev.presos} enredados!` : '¡Enredado!', '#ffb46a', ev.presos > 2);
          break;
        }
        case 'galleta':
          brillo.emitir(ev.x, 0.7, ev.z, { n: 7, vel: 1.4, vy: 2, vida: 0.45, tam: 0.26, gravedad: 2, colores: ['#ffd36a', '#e2a95e'] });
          saltar(ev.x, 1.7, ev.z, '¡Ñam! +4', '#ffd98a', 'chico');
          break;
        case 'miga':
          brillo.emitir(ev.x, 0.2, ev.z, { n: 6, vel: 0.8, vy: 2.2, vida: 0.5, tam: 0.26, gravedad: 1, colores: ['#ffd36a', '#fff4c4'] });
          onda(ev.x, ev.z, { color: '#ffd36a', r: 0.7, dur: 0.3 });
          break;
        case 'pista':
          brillo.emitir(ev.x, 0.3, ev.z, { n: 60, vel: 1.6, vy: 7, vida: 1.3, tam: 0.5, gravedad: 0, arrastre: 0.9, colores: ['#c9a4ff', '#ffffff', '#ffd36a'] });
          onda(ev.x, ev.z, { color: '#c9a4ff', r: 4, dur: 0.8 });
          onda(ev.x, ev.z, { color: '#ffffff', r: 2, dur: 0.5 });
          break;
        case 'escapo':
          polvo.emitir(ev.x, 0.3, ev.z, { n: 20, vel: 3, vy: 1.6, vida: 0.6, tam: 0.45, colores: ambiente.polvo, gravedad: 3 });
          saltar(ev.x, 1.6, ev.z, '¡Se escapó!', '#ff9a9a', true);
          break;
        case 'enrolla':
          onda(ev.x, ev.z, { color: '#c05cff', r: 3, dur: 0.8, inverso: true });
          break;
        case 'rebote':
          polvo.emitir(ev.x, 0.6, ev.z, { n: 18, vel: 4.5, vy: 3, vida: 0.6, tam: 0.4, colores: ['#d98a52', '#cdb08c', '#8c4a3c'], gravedad: 8 });
          fx2d('pum', ev.x, 0.7, ev.z, { dur: 0.22, color: '#ffd36a', tam: 1.9 });
          onda(ev.x, ev.z, { color: '#ffffff', r: 2, dur: 0.3 });
          break;
        case 'rompe': {
          const o = obstaculos.find((q) => q.userData.idObstaculo === ev.id);
          if (o) o.visible = false;
          polvo.emitir(ev.x, 0.5, ev.z, { n: 40, vel: 6, vy: 5, vida: 0.9, tam: 0.3, colores: ['#f4efe2', '#2a4fae', '#d3266e', '#1f6f63', '#4a2c22'], gravedad: 11 });
          fx2d('pum', ev.x, 0.6, ev.z, { dur: 0.3, color: '#ffffff', tam: 2.6, puntas: 12 });
          saltar(ev.x, 2, ev.z, '¡Crash!', '#ffffff', true);
          break;
        }
        case 'mareado':
          onda(ev.x, ev.z, { color: '#ffd36a', r: 3.4, dur: 0.5 });
          saltar(ev.x, 4, ev.z, '¡Mareado!', '#ffd36a', true);
          break;
        case 'esquiva':
          saltar(ev.x, 2, ev.z, '¡Esquivó!', '#9fe0ff');
          polvo.emitir(ev.x, 0.2, ev.z, { n: 8, vel: 2.5, vy: 0.6, vida: 0.4, tam: 0.3, colores: ambiente.polvo || ['#d8c8a8'], gravedad: 3 });
          break;
        case 'nivel':
          brillo.emitir(ev.x, 0.2, ev.z, { n: 60, vel: 1.4, vy: 7, vida: 1.2, tam: 0.5, gravedad: 0, arrastre: 0.8, colores: ['#ffd36a', '#fff4c4', '#9dff8a'] });
          onda(ev.x, ev.z, { color: '#ffd36a', r: 3, dur: 0.6 });
          onda(ev.x, ev.z, { color: '#9dff8a', r: 5, dur: 0.9, alfa: 0.6 });
          saltar(ev.x, 2.6, ev.z, `¡Nivel ${ev.nivel}!`, '#ffd36a', true);
          break;
        case 'pollocae':
          saltar(ev.x, 3, ev.z, ev.salvacion ? '¡Pollito salvador!' : '¡Pollito!', '#9dff8a', !!ev.salvacion);
          brillo.emitir(ev.x, 5, ev.z, { n: 20, vel: 1.5, vy: -1, vida: 0.9, tam: 0.4, gravedad: 0, colores: ['#c8ffb8', '#ffffff', '#ffe08a'] });
          break;
        case 'pollosuelo':
          polvo.emitir(ev.x, 0.1, ev.z, { n: 10, vel: 2, vy: 1, vida: 0.5, tam: 0.3, colores: ambiente.polvo || ['#d8c8a8'], gravedad: 5 });
          onda(ev.x, ev.z, { color: '#9dff8a', r: 1.3, dur: 0.4 });
          break;
        case 'pollo':
          // Curación: espiral verde que sube, corazones y el número.
          brillo.emitir(ev.x, 0.2, ev.z, { n: 36, vel: 1.4, vy: 4.5, vida: 1, tam: 0.42, gravedad: -0.5, arrastre: 1.2, colores: ['#9dff8a', '#ffffff', '#ffe08a', '#ff8fb1'] });
          onda(ev.x, ev.z, { color: '#9dff8a', r: 2.2, dur: 0.5 });
          onda(ev.x, ev.z, { color: '#ffffff', r: 1.2, dur: 0.35, y: 0.5 });
          saltar(ev.x, 2.2, ev.z, `+${ev.cura} ❤`, '#9dff8a', true);
          break;
        case 'aparece':
          brillo.emitir(ev.x, 0.1, ev.z, { n: ev.jefe ? 40 : 14, vel: 1.4, vy: 3, vida: 0.8, tam: 0.35, colores: ['#b25cff', '#e0b4ff'], gravedad: -1 });
          // Portal de estambre que se cierra mientras el gato sale.
          onda(ev.x, ev.z, { color: '#b25cff', r: ev.jefe ? 3 : 1.3, dur: 0.7, inverso: true });
          onda(ev.x, ev.z, { color: '#8a2be2', r: ev.jefe ? 2.2 : 0.9, dur: 0.7, inverso: true, alfa: 0.6 });
          break;
        case 'herido':
          brillo.emitir(ev.x, 0.7, ev.z, { n: 12, vel: 3, vy: 2.5, vida: 0.45, tam: 0.35, colores: ['#ff6b6b', '#ffd0d0'] });
          onda(ev.x, ev.z, { color: '#ff6b6b', r: 1.3, dur: 0.35 });
          break;
        case 'escudo':
          brillo.emitir(ev.x, 0.7, ev.z, { n: 18, vel: 3.5, vy: 1, vida: 0.5, tam: 0.35, colores: ['#6fd0ff', '#ffffff'], gravedad: 0 });
          onda(ev.x, ev.z, { color: '#6fd0ff', r: 1.6, dur: 0.4, y: 0.6 });
          saltar(ev.x, 2, ev.z, ev.texto || '¡Bloqueado!', '#9fe0ff', !!ev.texto);
          break;
        case 'cura':
          brillo.emitir(ev.x, 0.2, ev.z, { n: 14, vel: 1, vy: 3.2, vida: 0.8, tam: 0.34, gravedad: -0.4, arrastre: 1.2, colores: ['#9dff8a', '#ffffff', '#ff8fb1'] });
          saltar(ev.x, 1.9, ev.z, `+${ev.cura}`, '#9dff8a');
          break;
        case 'cuna':
          // La canción sale en ondas suaves y las notas suben meciéndose.
          for (let i = 0; i < 3; i++) onda(ev.x, ev.z, { color: ['#9fb8ff', '#ff9fc4', '#fff4c4'][i], r: 2.4 + i * 1.6, dur: 0.8 + i * 0.35, alfa: 0.35 });
          for (let i = 0; i < 7; i++) fx2d('nota', ev.x + Math.cos(i * 0.9) * (1 + i * 0.35), 0.9, ev.z + Math.sin(i * 0.9) * (1 + i * 0.35), { dur: 1.3 + i * 0.12, color: i % 2 ? '#ff9fc4' : '#fff4c4', giro: i });
          saltar(ev.x, 2.4, ev.z, 'Canción de cuna…', '#c9d6ff', true);
          break;
        case 'revive':
          brillo.emitir(ev.x, 0.2, ev.z, { n: 30, vel: 1.2, vy: 4, vida: 1, tam: 0.4, colores: ['#ffe08a', '#ffffff', '#a8ffb0'], gravedad: -0.5 });
          onda(ev.x, ev.z, { color: '#a8ffb0', r: 2.4, dur: 0.6 });
          saltar(ev.x, 2.2, ev.z, ev.texto || '¡Arriba!', '#a8ffb0', true);
          break;
        case 'caido':
          polvo.emitir(ev.x, 0.3, ev.z, { n: 14, vel: 2, vy: 1.4, vida: 0.6, tam: 0.35, colores: ['#c9b8a0'] });
          break;
        case 'runa':
          if (ondaRuna) { ondaRuna.userData.t = 0; ondaRuna.position.x = ev.x; ondaRuna.position.z = ev.z; }
          brillo.emitir(ev.x, 0.3, ev.z, { n: 120, vel: 12, vy: 3, vida: 1.2, tam: 0.6, colores: ['#ffe08a', '#ffffff', '#ffb8e6', '#9fe0ff'], gravedad: 1, arrastre: 2.2 });
          // Columna de luz que sube desde la runa.
          brillo.emitir(ev.x, 0.2, ev.z, { n: 50, vel: 0.6, vy: 9, vida: 0.9, tam: 0.7, colores: ['#fff4c4', '#ffd36a'], gravedad: 0, arrastre: 0.5 });
          onda(ev.x, ev.z, { color: '#ffd36a', r: 4, dur: 0.5 });
          onda(ev.x, ev.z, { color: '#ffb8e6', r: 7, dur: 0.9, alfa: 0.7 });
          saltar(ev.x, 2.6, ev.z, '¡Runa de las Patas!', '#ffd36a', true);
          break;
        case 'rescate':
          if (cautiva) cautiva.userData.deshacer = 0.0001;
          brillo.emitir(ev.x, 0.8, ev.z, { n: 60, vel: 4, vy: 4, vida: 1.4, tam: 0.5, colores: ['#ff8fb1', '#ffd36a', '#ffffff'], gravedad: 2 });
          onda(ev.x, ev.z, { color: '#ff8fb1', r: 3.5, dur: 0.8 });
          break;
        case 'escupe':
          // El gato tejedor (o el jefe) escupe estambre: aro púrpura y salpicón.
          onda(ev.x, ev.z, { color: '#c05cff', r: 1.2, dur: 0.3, y: 0.5, alfa: 0.7 });
          brillo.emitir(ev.x, 0.8, ev.z, { n: 8, vel: 3, vy: 1.5, vida: 0.35, tam: 0.3, colores: ['#c05cff', '#f3d6ff'], gravedad: 2 });
          break;
        case 'embiste':
          fx2d('pum', ev.x, 0.4, ev.z, { dur: 0.2, color: '#ff6b7a', tam: 1.3 });
          polvo.emitir(ev.x, 0.15, ev.z, { n: 10, vel: 2.5, vy: 0.8, vida: 0.5, tam: 0.4, colores: ['#c9b8a0', '#a89a8a'] });
          break;
        case 'despejada':
          for (const h of E.heroes) if (!h.caido) {
            onda(h.x, h.z, { color: '#ffd36a', r: 6, dur: 0.9, alfa: 0.6 });
            onda(h.x, h.z, { color: '#ffffff', r: 3.5, dur: 0.6, alfa: 0.5 });
            // Fuegos artificiales de estambre de colores.
            for (let k = 0; k < 3; k++) {
              const ax = h.x + (Math.random() - 0.5) * 6, az = h.z - 2 - Math.random() * 4;
              brillo.emitir(ax, 3 + Math.random() * 2, az, { n: 26, vel: 4, vy: 1, vida: 1.1, tam: 0.38, gravedad: 3, arrastre: 1.5, colores: [['#ffd36a', '#ff8fb1', '#9fe0ff', '#9dff8a'][k], '#ffffff'] });
            }
          }
          break;
        case 'jefe':
          for (let k = 0; k < 3; k++) onda(0, -3.5, { color: '#b25cff', r: 3 + k * 2, dur: 0.6 + k * 0.2, alfa: 0.7 });
          break;
        default:
      }
    }
  }

  // ── Pintar ──────────────────────────────────────────────────────────────

  function pintar(E, dt, t, ui) {
    if (!E) {
      // Pantalla de inicio: la plaza con Matías y Gio esperando.
      if (mundoActual !== 0) {
        construirMundo(0);
      }
      escenaInicio(t);
    } else {
      if (E.mundo !== mundoActual) construirMundo(E.mundo);
      sincronizar(E, dt, t);
      efectos(E);
    }
    animarDecoracion(t, dt);
    brillo.avanzar(dt);
    polvo.avanzar(dt);
    avanzarOndas(dt);
    tiempo = t;

    // Cámara: centrada a lo ancho; a lo alto sigue al grupo si la arena no cabe.
    const d = distanciaCamara();
    const tv = Math.tan((FOV * Math.PI) / 360);
    const fondoVisible = (2 * d * tv) / Math.sin(INCLINACION);
    const margen = Math.max(0, ARENA.z + 1.2 - fondoVisible / 2);
    let objetivo = 0;
    if (E && margen > 0) {
      const vs = E.heroes.filter((h) => !h.caido);
      const zMedia = vs.length ? vs.reduce((s, h) => s + h.z, 0) / vs.length : 0;
      objetivo = clamp(zMedia - (margen > 1 ? 1.2 : 0), -margen - 1.8, margen);
    }
    camZ.v += (objetivo - camZ.v) * Math.min(1, dt * 4);
    // La niebla empieza detrás de la arena: solo esfuma el horizonte.
    if (escena.fog) { escena.fog.near = d + 8; escena.fog.far = d + 45; }
    const s = E ? E.sacudida : 0;
    const k = calma ? 0 : s * s * 0.42;
    sacudidaVec.set(k * Math.sin(t * 41), 0, k * Math.sin(t * 33 + 1.3));
    // Si sobra alto (teléfono vertical), la arena baja un poco: la fachada queda libre del HUD.
    const sobra = Math.max(0, fondoVisible / 2 - ARENA.z - 1.2);
    const cz = camZ.v + 0.5 - Math.min(2.2, sobra * 0.55);
    camara.position.set(sacudidaVec.x, Math.sin(INCLINACION) * d, cz + Math.cos(INCLINACION) * d + sacudidaVec.z);
    camara.lookAt(sacudidaVec.x * 0.5, 0, cz);
    sol.position.set(-7, 16, cz + 8);
    sol.target.position.set(0, 0, cz);

    post.dibujar(escena, camara);
    pintarCapa(E, ui, t);
  }

  const inicioModelos = [];
  function escenaInicio(t) {
    if (!inicioModelos.length) {
      const mat = modeloHeroe('matias');
      mat.position.set(-0.8, 0, 2);
      const gio = modeloHeroe('gio');
      gio.position.set(0.8, 0, 2);
      inicioModelos.push(mat, gio);
      actores.add(mat, gio);
    }
    inicioModelos.forEach((m, i) => {
      m.visible = true;
      m.rotation.y = Math.sin(t * 0.6 + i) * 0.3 + (i ? -0.25 : 0.25);
      posar(m, { andar: 0, moviendo: false, estira: Math.sin(t * 3 + i) * 0.4, agacho: 0, orejaI: Math.sin(t * 2), orejaD: Math.sin(t * 2 + 1), cola: Math.sin(t * 4 + i), golpe: 0, t, feliz: true, desfase: i * 1.3 });
    });
  }

  function ocultarInicio() { for (const m of inicioModelos) m.visible = false; }

  function sincronizar(E, dt, t) {
    ocultarInicio();
    vistos = new Set();

    // Héroes.
    E.heroes.forEach((h, i) => {
      const id = 'heroe-' + h.clave;
      const m = obtener(id, () => { const x = modeloHeroe(h.clave); x.userData.persiste = true; return x; });
      m.position.set(h.x, 0, h.z);
      const R = h.rig;
      m.rotation.y = Math.PI / 2 - R.cuerpo.v;
      if (h.caido) {
        // Cae de lado con un rebote y se queda mareado, con estrellitas.
        const c = Math.min(1, (m.userData.caida = (m.userData.caida || 0) + dt * 2.4));
        const r = c < 0.55 ? (c / 0.55) ** 2 : 1 - Math.abs(Math.sin(((c - 0.55) / 0.45) * Math.PI)) * 0.14;
        m.rotation.z = Math.PI / 2 * 0.85 * r;
        m.position.y = 0.25 * r + Math.sin(Math.min(1, c / 0.55) * Math.PI) * 0.5;
        if (Math.random() < dt * 9) { const a0 = t * 4; brillo.emitir(h.x + Math.cos(a0) * 0.55, 1.1, h.z + Math.sin(a0) * 0.4, { n: 1, vel: 0, vy: 0.1, vida: 0.5, tam: 0.34, gravedad: 0, colores: ['#ffd36a', '#fff4c4'] }); }
        posar(m, { andar: 0, moviendo: false, estira: 0, agacho: 0, orejaI: 0.5, orejaD: -0.5, cola: 0, golpe: 0, t, desfase: i, mareado: true });
        m.visible = true;
      } else {
        m.rotation.z = 0;
        m.position.y = 0;
        m.userData.caida = 0;
        // Sin gatos cerca y un rato quieto: se sienta a descansar.
        const calmo = !h.moviendo && !E.enemigos.length;
        m.userData.reposo = calmo ? (m.userData.reposo || 0) + dt : 0;
        posar(m, {
          carga: h.carga, tranquilo: m.userData.reposo > 0.9, feliz: m.userData.reposo > 0.4,
          andar: h.andar, moviendo: h.moviendo, estira: R.estira.v, agacho: R.agacho.v,
          orejaI: R.orejaI.v, orejaD: R.orejaD.v, cola: R.cola.v, golpe: h.golpe, t, desfase: i * 1.7,
          salto: Math.max(0, R.salto.v), ataque: h.ataque, estilo: h.clave === 'gio' ? 'zarpazo' : 'ladrido',
          inclina: h.moviendo ? clamp(-h.velAngulo * 0.05, -0.3, 0.3) : 0,
        });
        pisadas(m, h.andar, h.moviendo, h.x, h.z, 1);
        if (m.userData.foco) {
          const f = E.estadoSala === 'luchando' ? h.foco || 0 : 0;
          m.userData.foco.material.opacity = f * 0.5;
          m.userData.foco.scale.setScalar(1.15);
          m.userData.cerco.material.opacity = f >= 1 ? 0.75 + Math.sin(t * 8) * 0.2 : f * 0.45;
          m.userData.cerco.scale.setScalar(1.15 - f * 0.55);
        }
        const AS = m.userData.aroSuper;
        const objSuper = h.superListo && !h.moviendo ? 0.85 : 0;
        AS.material.opacity += (objSuper - AS.material.opacity) * Math.min(1, dt * 10);
        AS.scale.setScalar(0.5 + Math.sin(t * 10) * 0.04);
        if (objSuper && Math.random() < dt * 14) brillo.emitir(h.x + (Math.random() - 0.5) * 0.8, 0.1, h.z + (Math.random() - 0.5) * 0.8, { n: 1, vel: 0, vy: 2, vida: 0.5, tam: 0.25, gravedad: 0, colores: ['#ffd36a', '#fff4c4'] });
        const B = m.userData.burbuja;
        B.visible = h.escudo > 0;
        if (B.visible) { B.material.opacity = 0.13 + Math.sin(t * 5) * 0.04; B.rotation.y = t; }
        // Parpadeo de invulnerabilidad.
        m.visible = h.invul <= 0 || Math.floor(t * 20) % 2 === 0;
      }
      destellar(m, h.golpe, '#ff6b6b');
    });

    // Ayudantes.
    for (const a of E.ayudantes) {
      const A = AYUDANTES[a.clave];
      const m = obtener('ayudante-' + a.clave, () => {
        const x = crearPug({ pelo: A.color, panoleta: A.panoleta, cachorro: true });
        x.scale.setScalar(ESCALA_HEROE);
        x.userData.persiste = true;
        return x;
      });
      m.position.set(a.x, 0, a.z);
      m.rotation.y = Math.PI / 2 - a.angulo;
      posar(m, { andar: a.andar, moviendo: a.moviendo, estira: a.salto.v * 0.3, agacho: 0, orejaI: Math.sin(a.andar) * 0.5, orejaD: -Math.sin(a.andar) * 0.5, cola: Math.sin(t * 10), golpe: 0, t, salto: Math.max(0, a.salto.v * 0.04), feliz: true });
    }

    // Gatos hechizados.
    for (const g of E.enemigos) {
      const T = TIPOS[g.tipo];
      const m = obtener(g.id, () => modeloEnemigo(g));
      m.position.set(g.x, 0, g.z);
      m.rotation.y = Math.PI / 2 - g.angulo + g.giro.v;
      const aparece = g.aparece > 0 ? 1 - g.aparece / 0.7 : 1;
      const base = m.userData.escalaBase ?? (m.userData.escalaBase = m.scale.x);
      const sube = aparece < 1 ? Math.sin(aparece * Math.PI * 0.5) : 1;
      m.scale.setScalar(base * sube);
      m.position.y = aparece < 1 ? (1 - aparece) * -0.4 : 0;
      if (g.tipo === 'bruja') {
        const P = m.userData.partes;
        m.position.y = 0.35 + Math.sin(t * 2) * 0.15;
        P.extra.orbita.rotation.y = t * 1.8;
        P.extra.punta.rotation.z = 0.2 + Math.sin(t * 3) * 0.15;
        P.orejaI.rotation.z = -0.7 - g.cargando * 1.6;
        P.orejaD.rotation.z = 0.7 + g.cargando * 1.6;
        P.cuerpo.scale.y = P.cuerpo.scale.x * (1 + g.aplaste.v * 0.08);
        const parp = t % 3 < 0.1 ? 0.2 : 1;
        for (const o of P.ojos) o.userData.parpado.rotation.x = -1.05 + (1 - parp) * 2.1;
      } else {
        // Gatos: trote; el pug carga agachado y embiste estirado.
        const embiste = g.embiste?.fase === 'embiste';
        posar(m, {
          andar: g.paso, moviendo: g.aparece <= 0, estira: g.aplaste.v + (embiste ? 1.5 : 0), agacho: g.cargando, carga: T.rango ? g.cargando : 0,
          orejaI: Math.sin(g.paso) * 0.4 - g.golpe, orejaD: -Math.sin(g.paso) * 0.4 + g.golpe, cola: Math.sin(t * 5 + g.id), golpe: g.golpe, t, desfase: g.id * 0.37,
        });
        if (g.cargando > 0 && g.embiste) m.position.x += Math.sin(t * 60) * 0.03; // tiembla antes de embestir
        // El tejedor junta energía púrpura antes de escupir: partículas que van hacia él.
        if (T.rango && g.cargando > 0.05 && Math.random() < dt * 30) {
          const a0 = Math.random() * TAU;
          brillo.emitir(g.x + Math.cos(a0) * 1.1, 0.9, g.z + Math.sin(a0) * 1.1, { n: 1, vel: 3.2, vy: 0, vida: 0.32, tam: 0.3, gravedad: 0, arrastre: 0, dir: a0 + Math.PI, abanico: 0.1, colores: ['#c05cff', '#f3d6ff'] });
        }
        // Embestida: polvo y estela de velocidad detrás del pug.
        if (embiste) polvo.emitir(g.x, 0.15, g.z, { n: 2, vel: 0.8, vy: 0.8, vida: 0.4, tam: 0.35, colores: ambiente.polvo || ['#c9b8a0'], gravedad: 2 });
        if (g.aparece <= 0) pisadas(m, g.paso, true, g.x, g.z, T.escala * (embiste ? 2 : 0.6));
        // Gran Gato Ovillo: se enrolla, rueda y se marea.
        if (g.jefe && m.userData.bola) {
          const J = g.jefe, bola = m.userData.bola;
          const hecho = J.fase === 'rueda' || (J.fase === 'enrolla' && g.cargando > 0.35);
          bola.visible = hecho;
          m.userData.partes.cuerpo.visible = !hecho;
          if (hecho) {
            // La bola gira sobre el eje perpendicular a donde va.
            m.rotation.y = Math.PI / 2 - Math.atan2(J.dz, J.dx);
            bola.rotation.x = J.giro;
            bola.position.y = g.r * 0.95 + (J.fase === 'rueda' ? Math.abs(Math.sin(t * 14)) * 0.08 : Math.sin(t * 50) * 0.04);
            const a = clamp(g.aplaste.v * 0.02, -0.25, 0.25);
            bola.scale.set(g.r * (1 - a), g.r * (1 + a), g.r * (1 - a));
            if (J.fase === 'rueda') polvo.emitir(g.x, 0.15, g.z, { n: 2, vel: 2, vy: 1.2, vida: 0.5, tam: 0.5, colores: ambiente.polvo, gravedad: 2 });
            else if (Math.random() < 0.5) brillo.emitir(g.x, 0.3, g.z, { n: 1, vel: 3, vy: 1, vida: 0.4, tam: 0.35, gravedad: 0, colores: ['#c05cff', '#f3d6ff'] });
          } else if (J.fase === 'mareado') {
            const C = m.userData.partes.cuerpo;
            C.rotation.z = Math.sin(t * 3.4) * 0.2; C.rotation.y = Math.sin(t * 2.1) * 0.3;
            gesticular(m.userData.partes, { ojos: 'apretado', ceja: -0.8, boca: 0.7 });
            for (let k = 0; k < 2; k++) { const a0 = t * 3.5 + k * Math.PI; brillo.emitir(g.x + Math.cos(a0) * 1.1, 3.4, g.z + Math.sin(a0) * 0.8, { n: 1, vel: 0, vy: 0, vida: 0.35, tam: 0.55, gravedad: 0, colores: ['#ffd36a', '#fff4c4'] }); }
          }
        }
        // Atrapado en el hilo de Gio: vueltas naranjas y forcejeo.
        if (g.enredado > 0) {
          m.rotation.z = Math.sin(t * 22 + g.id) * 0.07;
          if (Math.random() < dt * 8) polvo.emitir(g.x, 0.5, g.z, { n: 1, vel: 0.8, vy: 0.6, vida: 0.4, tam: 0.14, colores: ['#ff9a3d', '#ffd9a3'], gravedad: 3 });
        } else m.rotation.z = 0;
        const P = m.userData.partes;
        if (P.extra.bola) {
          const k = g.cargando;
          P.extra.bola.scale.setScalar(1 + k * 0.6);
          P.extra.bola.position.y = 0.5 + k * 0.25;
        }
        // El estambre del hechizo gira despacio.
        P.hilos.forEach((h, i) => { h.rotation.y += dt * (0.6 + i * 0.2) * (i % 2 ? -1 : 1); });
      }
      destellar(m, g.golpe, '#ffffff');
      if (m.userData.aura) m.userData.aura.material.opacity = 0.28 + Math.sin(t * 4 + g.id) * 0.1 + g.cargando * 0.3;
      if (T.jefe) m.userData.jefe = true;
      if (m.userData.estrella) {
        m.userData.estrella.rotation.y = t * 3;
        m.userData.estrella.position.y = 1.35 + Math.sin(t * 4 + g.id) * 0.06;
      }
    }

    // Gatos liberados: color natural, saltitos de alegría y se van.
    for (const l of E.libres) {
      const m = obtener(l.id, () => modeloLibre(l));
      const libre = l.salto - DURA_DESENREDO;
      m.position.set(l.x, libre > 0 ? Math.abs(Math.sin(libre * 9)) * 0.4 : 0, l.z);
      m.rotation.y = Math.PI / 2 - l.angulo;
      const base = m.userData.escalaBase ?? (m.userData.escalaBase = m.scale.x);
      const f = clamp(l.vida / 0.5, 0, 1);
      m.scale.setScalar(base * f);
      posar(m, { andar: l.paso, moviendo: libre > 0, estira: libre > 0 ? Math.sin(libre * 18) * 0.7 : 0, agacho: 0, orejaI: 0.4, orejaD: -0.4, cola: Math.sin(t * 14), golpe: 0, t, feliz: true, contento: true });
      if (libre <= 0 && !calma) desenredar(m, l.salto / DURA_DESENREDO);
      else if (m.userData.partes.hilos.length && m.userData.partes.hilos[0].visible) {
        desenredar(m, 1);
      }
      if (Math.random() < dt * 4) brillo.emitir(l.x, 0.9, l.z, { n: 1, vel: 0.4, vy: 1.4, vida: 0.7, tam: 0.3, colores: ['#ff8fb1', '#ffd36a'], gravedad: -0.5 });
    }

    // Proyectiles.
    for (const d of E.disparos) {
      const m = obtener(d.id, () => {
        const x = crearProyectil(d.tipo);
        if (d.super) { x.scale.setScalar(1.8); x.add(crearHalo('#ffd36a', 0.32)); }
        else if (d.tipo === 'hueso') x.add(crearHalo('#fff2c4', 0.2));
        else if (d.tipo === 'ovillo') x.add(crearHalo('#ff9a3d', 0.22));
        else if (d.tipo === 'corazon') x.add(crearHalo('#ff6f9f', 0.18));
        return x;
      });
      m.position.set(d.x, 0.62, d.z);
      m.rotation.y = d.tipo === 'hueso' ? d.giro : -Math.atan2(d.vz, d.vx);
      if (d.tipo !== 'hueso') m.rotation.x = d.giro;
      // El corazón late mientras vuela.
      if (d.tipo === 'corazon') m.scale.setScalar(1 + Math.sin(t * 22 + d.id) * 0.18);
      const estela = d.super ? ['#ffd36a', '#fff4c4'] : d.tipo === 'ovillo' ? ['#ffb46a', '#ffd9a3'] : d.tipo === 'corazon' ? ['#ff8fb1', '#ffc8da'] : ['#fff2c4', '#ffd36a'];
      // Cinta de luz detrás del proyectil, más larga cuanto más rápido va.
      const cinta = obtener(d.id + '-e', () => crearEstela(estela[0]));
      const v = Math.hypot(d.vx, d.vz);
      cinta.position.set(d.x, 0.6, d.z);
      cinta.rotation.y = -Math.atan2(d.vz, d.vx);
      cinta.scale.set(Math.min(1.6, v * 0.09) * (d.super ? 1.7 : 1), 1, d.super ? 0.5 : d.tipo === 'corazon' ? 0.2 : 0.28);
      brillo.emitir(d.x, 0.62, d.z, { n: 1, vel: 0.1, vy: 0, vida: 0.25, tam: d.super ? 0.7 : 0.42, gravedad: 0, colores: estela });
      if (d.super && Math.random() < 0.6) brillo.emitir(d.x, 0.62, d.z, { n: 1, vel: 1.2, vy: 0.8, vida: 0.4, tam: 0.25, gravedad: 1, colores: ['#ffffff', '#ffd36a'] });
      if (d.tipo === 'ovillo' && Math.random() < 0.5) polvo.emitir(d.x, 0.6, d.z, { n: 1, vel: 0.3, vy: 0.2, vida: 0.4, tam: 0.12, colores: ['#ffb46a'], gravedad: 3 });
    }
    // Galletas que saltan y migas del rastro.
    for (const q of E.galletas) {
      const m = obtener(q.id, crearGalleta);
      m.position.set(q.x, 0.12 + q.y, q.z);
      m.rotation.set(q.y > 0 ? t * 9 : 0.5, t * 2.5, 0);
      m.visible = q.vida > 3 || Math.floor(t * 8) % 2 === 0;
    }
    const siguiente = E.migas.findIndex((q) => !q.comida);
    E.migas.forEach((q, i) => {
      if (q.comida) return;
      const m = obtener('miga' + i, () => crearMigaja(i));
      // Las próximas laten para decir por dónde seguir.
      const cerca = i - siguiente < 3 ? 1 : 0;
      m.position.set(q.x, 0.02 + cerca * Math.abs(Math.sin(t * 4 - (i - siguiente) * 0.7)) * 0.14, q.z);
      m.scale.setScalar(1.15 + cerca * 0.35);
      if (cerca && Math.random() < dt * 3) brillo.emitir(q.x, 0.2, q.z, { n: 1, vel: 0.2, vy: 1, vida: 0.7, tam: 0.24, gravedad: 0, colores: ['#ffd36a', '#fff4c4'] });
    });
    if (E.pista && !E.pista.hallada && siguiente === -1) {
      if (Math.random() < dt * 24) brillo.emitir(E.pista.x + (Math.random() - 0.5) * 0.8, 0.2, E.pista.z, { n: 1, vel: 0.2, vy: 2.4, vida: 1, tam: 0.35, gravedad: 0, colores: ['#c9a4ff', '#ffffff', '#ffd36a'] });
    }
    // Pollitos: bajan en paracaídas con una columna de luz, y en el piso brillan.
    for (const p of E.premios || []) {
      const m = obtener(p.id, () => crearPollo());
      const P = m.userData.partesPollo;
      const enAire = p.alto > 0.01;
      m.position.set(p.x + (enAire ? Math.sin(t * 2.2 + p.id) * 0.25 * Math.min(1, p.alto) : 0), p.alto, p.z);
      P.paracaidas.visible = enAire;
      P.paracaidas.rotation.z = Math.sin(t * 2.2 + p.id) * 0.15;
      P.rayo.visible = enAire;
      P.rayo.position.y = 7 - p.alto;
      P.rayo.material.opacity = 0.18 + Math.sin(t * 8) * 0.06;
      P.sombra.position.y = 0.02 - p.alto;
      P.sombra.scale.setScalar(0.25 + 0.3 * (1 - Math.min(1, p.alto / 7)));
      P.aro.position.y = 0.04 - p.alto;
      P.aro.material.opacity = enAire ? 0.35 : 0.5 + Math.sin(t * 6) * 0.3;
      P.aro.scale.setScalar(0.85 + (enAire ? 0 : Math.sin(t * 6) * 0.08));
      P.pollo.rotation.y = p.giro;
      P.pollo.position.y = enAire ? 0.45 : 0.45 + Math.abs(Math.sin(t * 3.5)) * 0.18;
      P.pollo.rotation.z = enAire ? Math.sin(t * 3) * 0.3 : 0;
      // Parpadea los últimos 3 segundos.
      m.visible = enAire || p.vida > 3 || Math.floor(t * 8) % 2 === 0;
      if (!enAire && Math.random() < dt * 5) brillo.emitir(p.x, 0.5, p.z, { n: 1, vel: 0.5, vy: 1.2, vida: 0.6, tam: 0.25, gravedad: -0.3, colores: ['#9dff8a', '#ffffff'] });
    }

    for (const b of E.balas) {
      const m = obtener(b.id, () => crearProyectil('estambre'));
      m.position.set(b.x, 0.55 + Math.sin(t * 10 + b.id) * 0.05, b.z);
      m.rotation.y += dt * 5;
      m.rotation.x += dt * 3;
      brillo.emitir(b.x, 0.55, b.z, { n: 1, vel: 0.2, vy: 0.2, vida: 0.4, tam: 0.45, gravedad: 0, colores: ['#c05cff', '#e0b4ff'] });
    }

    // Rastros: el ovillo de Gio y el estambre de los gatos van soltando hilo.
    const vivosRastro = new Set();
    const anotar = (id, x, z) => {
      vivosRastro.add(id);
      let r = rastros.get(id);
      if (!r) rastros.set(id, (r = []));
      r.unshift(x, z);
      if (r.length > 28) r.length = 28;
    };
    for (const d of E.disparos) if (d.tipo === 'ovillo' || d.super) anotar(d.id, d.x, d.z);
    for (const b of E.balas) anotar('b' + b.id, b.x, b.z);
    for (const id of rastros.keys()) if (!vivosRastro.has(id)) rastros.delete(id);

    // Quita lo que ya no existe.
    for (const [id, m] of modelos) {
      if (!vistos.has(id)) {
        actores.remove(m);
        soltarModelo(m);
        modelos.delete(id);
      }
    }

    // Cautiva en su jaula.
    if (cautiva) {
      const C = cautiva.userData;
      if (C.deshacer > 0) {
        C.deshacer += dt;
        C.jaula.scale.setScalar(Math.max(0.001, 1 - C.deshacer * 1.6));
        C.jaula.rotation.y += dt * 8;
        C.perrita.position.y = Math.abs(Math.sin(C.deshacer * 8)) * 0.4;
        posar(C.perrita, { andar: 0, moviendo: false, estira: Math.sin(C.deshacer * 8), agacho: 0, orejaI: 0.6, orejaD: -0.6, cola: Math.sin(t * 14), golpe: 0, t, feliz: true });
      } else {
        C.jaula.rotation.y = Math.sin(t) * 0.1;
        posar(C.perrita, { andar: 0, moviendo: false, estira: Math.sin(t * 5) * 0.2, agacho: 0.3, orejaI: -0.5, orejaD: 0.5, cola: 0, golpe: 0, t });
      }
    }

    // Puerta: se abre al despejar.
    if (puerta) {
      const U = puerta.userData;
      const abrir = E.estadoSala === 'puerta' ? 1 : 0;
      U.abierta += (abrir - U.abierta) * Math.min(1, dt * 4);
      U.hojas[0].rotation.y = -U.abierta * 1.9;
      U.hojas[1].rotation.y = U.abierta * 1.9;
      U.tela.visible = U.abierta < 0.05 && E.estadoSala !== 'despejada' && E.estadoSala !== 'eligiendo';
      U.tela.rotation.z = Math.sin(t * 1.5) * 0.05;
      U.flecha.material.opacity = abrir ? 0.55 + Math.sin(t * 6) * 0.35 : 0;
      U.flecha.position.z = 1.2 + Math.sin(t * 6) * 0.15;
      if (abrir && Math.random() < dt * 10) brillo.emitir((Math.random() - 0.5) * PUERTA.ancho, 0.2, -ARENA.z + 0.2, { n: 1, vel: 0.3, vy: 1.5, vida: 1, tam: 0.3, gravedad: -0.5, colores: ['#fff0a8', '#ffffff'] });
    }

    // Runa de las patas.
    if (runaPiso) {
      const [a, b] = E.heroes;
      const lista = E.runa.liberados >= (E.runaMeta || 8);
      const U = runaPiso.userData;
      runaPiso.position.x = (a.x + b.x) / 2;
      runaPiso.position.z = (a.z + b.z) / 2;
      const cerca = Math.hypot(a.x - b.x, a.z - b.z) < RUNA_DISTANCIA * 1.6;
      const visible = lista && cerca && E.enemigos.length > 0 ? 1 : 0;
      U.mR.opacity += ((visible ? 0.75 : 0) - U.mR.opacity) * Math.min(1, dt * 6);
      const carga = E.runa.carga / 1.6;
      runaPiso.scale.setScalar(1.3 + Math.sin(t * 4) * 0.05);
      runaPiso.rotation.y = t * 0.8;
      U.relleno.material.opacity = carga * 0.5;
      U.relleno.scale.setScalar(Math.max(0.01, carga));
    }
    if (ondaRuna && ondaRuna.userData.t !== undefined) {
      ondaRuna.userData.t += dt;
      const k = ondaRuna.userData.t;
      ondaRuna.scale.setScalar(0.5 + k * 22);
      ondaRuna.material.opacity = Math.max(0, 0.9 - k * 0.9);
      if (k > 1.2) ondaRuna.userData.t = undefined;
    }
  }

  function animarDecoracion(t, dt) {
    for (const d of decoAnimada) {
      if (d.tipo === 'fuente') {
        d.obj.userData.chorro.scale.y = 0.3 + Math.sin(t * 8) * 0.05;
        if (Math.random() < dt * 8) brillo.emitir(d.obj.position.x, 1.6, d.obj.position.z, { n: 1, vel: 1, vy: 2.5, vida: 0.7, tam: 0.25, colores: ['#bfe8ff', '#ffffff'], gravedad: 6 });
      } else if (d.tipo === 'portal') {
        d.obj.userData.velo.material.opacity = 0.45 + Math.sin(t * 2.5) * 0.15;
        d.obj.userData.arco.rotation.z = t * 0.4;
        if (Math.random() < dt * 10) brillo.emitir(d.obj.position.x + (Math.random() - 0.5) * 2, 1.6 + (Math.random() - 0.5) * 2, d.obj.position.z + 0.3, { n: 1, vel: 0.4, vy: 0.3, vida: 1.2, tam: 0.35, colores: ['#d6b8ff', '#9fe0ff'], gravedad: 0 });
      } else if (d.tipo === 'caldero') {
        if (Math.random() < dt * 8) brillo.emitir(d.obj.position.x + (Math.random() - 0.5), 1.5, d.obj.position.z, { n: 1, vel: 0.3, vy: 1.6, vida: 1.2, tam: 0.45, colores: ['#8cff5a', '#c8ff9a'], gravedad: -0.6 });
      } else if (d.tipo === 'luciernagas') {
        if (Math.random() < dt * 14) {
          const x = (Math.random() * 2 - 1) * (ARENA.x + 4);
          const z = (Math.random() * 2 - 1) * (ARENA.z + 3);
          brillo.emitir(x, 0.5 + Math.random() * 2, z, { n: 1, vel: 0.5, vy: 0.3, vida: 2.5, tam: 0.3, colores: d.color, gravedad: -0.05, arrastre: 0.2 });
        }
      }
    }
  }

  // ── Capa 2D ─────────────────────────────────────────────────────────────

  function aPantalla(x, y, z) {
    tmp.set(x, y, z).project(camara);
    return { x: (tmp.x * 0.5 + 0.5) * ancho, y: (-tmp.y * 0.5 + 0.5) * alto, delante: tmp.z < 1 };
  }

  function barra(x, y, w, k, color, fondo = 'rgba(30,18,40,0.75)') {
    c2.fillStyle = fondo;
    c2.beginPath();
    c2.roundRect(x - w / 2 - 1.5, y - 1.5, w + 3, 8, 4);
    c2.fill();
    c2.fillStyle = color;
    c2.beginPath();
    c2.roundRect(x - w / 2, y, Math.max(0, w * k), 5, 3);
    c2.fill();
  }

  function pintarCapa(E, ui, t) {
    c2.setTransform(dpr, 0, 0, dpr, 0, 0);
    c2.clearRect(0, 0, ancho, alto);
    if (!E || ui.fase !== 'jugando') return;

    // Viñeta roja cuando un héroe recibe un golpe.
    const dolor = Math.max(...E.heroes.map((h) => h.golpe || 0));
    if (dolor > 0.02) {
      const v = c2.createRadialGradient(ancho / 2, alto / 2, Math.min(ancho, alto) * 0.35, ancho / 2, alto / 2, Math.max(ancho, alto) * 0.75);
      v.addColorStop(0, 'rgba(255,40,60,0)');
      v.addColorStop(1, `rgba(255,40,60,${dolor * (calma ? 0.15 : 0.38)})`);
      c2.fillStyle = v;
      c2.fillRect(0, 0, ancho, alto);
    }

    // Avisos de peligro: línea de embestida del pug y aro de la ráfaga del jefe.
    for (const g of E.enemigos) {
      const T = TIPOS[g.tipo];
      if (g.embiste?.fase === 'carga') {
        const largo = T.embiste.vel * T.embiste.dura + g.r;
        const p0 = aPantalla(g.x, 0.05, g.z);
        const p1 = aPantalla(g.x + g.embiste.dx * largo, 0.05, g.z + g.embiste.dz * largo);
        const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
        const pulso = 0.45 + Math.sin(t * 25) * 0.25;
        c2.strokeStyle = `rgba(255,70,90,${pulso})`;
        c2.lineWidth = 9;
        c2.lineCap = 'round';
        c2.beginPath(); c2.moveTo(p0.x, p0.y); c2.lineTo(p1.x, p1.y); c2.stroke();
        c2.fillStyle = `rgba(255,70,90,${pulso + 0.2})`;
        c2.beginPath();
        c2.moveTo(p1.x + Math.cos(ang) * 12, p1.y + Math.sin(ang) * 12);
        c2.lineTo(p1.x + Math.cos(ang + 2.4) * 12, p1.y + Math.sin(ang + 2.4) * 12);
        c2.lineTo(p1.x + Math.cos(ang - 2.4) * 12, p1.y + Math.sin(ang - 2.4) * 12);
        c2.fill();
      } else if (T.rafaga && g.cargando > 0.05) {
        const c = aPantalla(g.x, 0.05, g.z);
        const borde = aPantalla(g.x + 3, 0.05, g.z);
        const rx = Math.abs(borde.x - c.x) * (0.4 + g.cargando * 0.6);
        c2.strokeStyle = `rgba(255,70,140,${0.3 + g.cargando * 0.5})`;
        c2.lineWidth = 3;
        c2.setLineDash([8, 6]);
        c2.beginPath(); c2.ellipse(c.x, c.y, rx, rx * Math.sin(INCLINACION), 0, 0, TAU); c2.stroke();
        c2.setLineDash([]);
      }
    }

    // Hacia dónde va a rodar el jefe: franja ancha que se llena.
    for (const g of E.enemigos) {
      if (!g.aviso) continue;
      const nx = -g.aviso.dz * g.r, nz = g.aviso.dx * g.r;
      const L = [];
      for (const [k, s] of [[0, 1], [1, 1], [1, -1], [0, -1]]) {
        const l = g.aviso.largo * k * (0.35 + 0.65 * g.cargando);
        L.push(aPantalla(g.x + g.aviso.dx * l + nx * s, 0.04, g.z + g.aviso.dz * l + nz * s));
      }
      c2.fillStyle = `rgba(255,60,90,${0.16 + g.cargando * 0.22})`;
      c2.strokeStyle = `rgba(255,120,140,${0.5 + g.cargando * 0.4})`;
      c2.lineWidth = 2.5;
      c2.beginPath(); L.forEach((p, i) => (i ? c2.lineTo(p.x, p.y) : c2.moveTo(p.x, p.y))); c2.closePath(); c2.fill(); c2.stroke();
    }

    // El hilo que Gio va dejando al correr.
    for (const h of E.heroes) {
      if (!h.hilo || h.hilo.length < 2) continue;
      const listo = h.corrido >= 3;
      c2.lineCap = c2.lineJoin = 'round';
      for (const [w, col] of [[7, `rgba(255,154,61,${listo ? 0.35 : 0.15})`], [2.6, `rgba(255,200,130,${listo ? 1 : 0.6})`]]) {
        c2.lineWidth = w; c2.strokeStyle = col;
        c2.beginPath();
        h.hilo.forEach((q, i) => { const p = aPantalla(q.x + Math.sin(i * 1.7) * 0.1, 0.08, q.z); if (i) c2.lineTo(p.x, p.y); else c2.moveTo(p.x, p.y); });
        const p = aPantalla(h.x, 0.3, h.z); c2.lineTo(p.x, p.y);
        c2.stroke();
      }
    }

    // Barras del hechizo sobre los gatos tocados.
    for (const g of E.enemigos) {
      const T = TIPOS[g.tipo];
      if (T.jefe || g.hp >= g.hpMax || g.aparece > 0) continue;
      const p = aPantalla(g.x, 1.7 * T.escala, g.z);
      barra(p.x, p.y, 30 * Math.min(1.6, T.escala), g.hp / g.hpMax, '#c27bff');
    }

    // Héroes: vida bajo los pies, P1/P2, y aro para levantar.
    E.heroes.forEach((h, i) => {
      const p = aPantalla(h.x, 0, h.z + 0.55);
      const col = h.clave === 'matias' ? '#ffc14d' : '#ff9a4a';
      if (!h.caido) {
        barra(p.x, p.y + 4, 34, h.vida / h.vidaMax, h.vida / h.vidaMax > 0.35 ? '#6ee07a' : '#ff6b6b');
        if (h.escudo > 0) {
          c2.fillStyle = '#6fd0ff';
          for (let k = 0; k < h.escudo; k++) { c2.beginPath(); c2.arc(p.x + 22 + k * 7, p.y + 7, 3, 0, TAU); c2.fill(); }
        }
      }
      if (ui.modo === 2 || h.caido) {
        const q = aPantalla(h.x, 2.3, h.z);
        c2.font = '800 11px Fredoka, system-ui, sans-serif';
        c2.textAlign = 'center';
        c2.fillStyle = 'rgba(30,18,40,0.7)';
        const txt = h.caido ? '¡AYUDA!' : i === 0 ? 'P1' : (h.ia ? 'IA' : 'P2');
        const w = c2.measureText(txt).width + 10;
        c2.beginPath(); c2.roundRect(q.x - w / 2, q.y - 9, w, 16, 8); c2.fill();
        c2.fillStyle = h.caido ? '#ff8f8f' : col;
        c2.fillText(txt, q.x, q.y + 3);
      }
      if (h.caido) {
        const q = aPantalla(h.x, 0.3, h.z);
        c2.strokeStyle = 'rgba(255,255,255,0.25)';
        c2.lineWidth = 4;
        c2.beginPath(); c2.arc(q.x, q.y, 26, 0, TAU); c2.stroke();
        c2.strokeStyle = '#6ee07a';
        c2.beginPath(); c2.arc(q.x, q.y, 26, -Math.PI / 2, -Math.PI / 2 + (h.revivir / REVIVIR) * TAU); c2.stroke();
      }
    });

    // Indicador de la runa lista.
    const [a, b] = E.heroes;
    if (E.runa.liberados >= (E.runaMeta || 8) && E.enemigos.length && !a.caido && !b.caido && Math.hypot(a.x - b.x, a.z - b.z) >= RUNA_DISTANCIA) {
      const p = aPantalla((a.x + b.x) / 2, 0.3, (a.z + b.z) / 2);
      c2.strokeStyle = `rgba(255,211,106,${0.4 + Math.sin(t * 6) * 0.3})`;
      c2.setLineDash([5, 6]);
      c2.lineWidth = 2.5;
      const pa = aPantalla(a.x, 0.3, a.z), pb = aPantalla(b.x, 0.3, b.z);
      c2.beginPath(); c2.moveTo(pa.x, pa.y); c2.lineTo(pb.x, pb.y); c2.stroke();
      c2.setLineDash([]);
      c2.font = '800 11px Fredoka, system-ui, sans-serif';
      c2.textAlign = 'center';
      c2.fillStyle = '#ffd36a';
      c2.fillText('¡Junten sus patas!', p.x, p.y - 12);
    }

    // Hilos que se desenrollan detrás del ovillo y del estambre púrpura.
    for (const [id, r] of rastros) {
      if (r.length < 6) continue;
      const enemigo = typeof id === 'string';
      const pts = [];
      for (let i = 0; i < r.length; i += 2) pts.push(aPantalla(r[i], 0.6, r[i + 1]));
      const dorado = !enemigo && E.disparos.find((d) => d.id === id)?.super;
      const col = enemigo ? '192,92,255' : dorado ? '255,211,106' : '255,154,61';
      for (let pasada = 0; pasada < 2; pasada++) {
        c2.lineWidth = pasada ? 2 : 6;
        c2.lineCap = 'round';
        for (let i = 1; i < pts.length; i++) {
          const k = 1 - i / pts.length;
          const a = pts[i - 1], b = pts[i];
          // Ondula de lado a lado, más hacia la cola.
          const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
          const ond = Math.sin(i * 1.3 - t * 24) * 4 * (1 - k);
          c2.strokeStyle = `rgba(${col},${(pasada ? 0.95 : 0.22) * k})`;
          c2.beginPath();
          c2.moveTo(a.x + (-dy / l) * ond * 0.8, a.y + (dx / l) * ond * 0.8);
          c2.lineTo(b.x + (-dy / l) * ond, b.y + (dx / l) * ond);
          c2.stroke();
        }
      }
    }

    // Estela de velocidad detrás del pug que embiste.
    for (const g of E.enemigos) {
      if (g.embiste?.fase !== 'embiste') continue;
      const p0 = aPantalla(g.x, 0.5, g.z);
      const p1 = aPantalla(g.x - g.embiste.dx, 0.5, g.z - g.embiste.dz);
      const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
      c2.strokeStyle = 'rgba(255,255,255,0.7)';
      c2.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        const off = i * 7, largo = 26 + ((i * 37 + Math.floor(t * 30)) % 3) * 10;
        const ox = Math.cos(ang + Math.PI / 2) * off, oy = Math.sin(ang + Math.PI / 2) * off;
        c2.lineWidth = 3 - Math.abs(i) * 0.6;
        c2.beginPath();
        c2.moveTo(p0.x + ox + Math.cos(ang) * 16, p0.y + oy + Math.sin(ang) * 16);
        c2.lineTo(p0.x + ox + Math.cos(ang) * (16 + largo), p0.y + oy + Math.sin(ang) * (16 + largo));
        c2.stroke();
      }
    }

    pintarFx(t);

    // Números y palabras que saltan: suben con rebote y se desvanecen.
    for (let i = saltos.length - 1; i >= 0; i--) {
      const s = saltos[i];
      const chico = s.grande === 'chico';
      const k = (t - s.t0) / (chico ? 0.6 : s.grande ? 1.3 : 0.9);
      if (k >= 1 || k < 0) { saltos.splice(i, 1); continue; }
      const p = aPantalla(s.x, s.y, s.z);
      const sube = 1 - Math.pow(1 - Math.min(1, k * 1.6), 3);
      // Rebote de entrada (ease-out-back) y salida suave.
      const e = Math.min(1, k * 5);
      const escala = 1 + 2.7 * Math.pow(e - 1, 3) + 1.7 * Math.pow(e - 1, 2);
      c2.save();
      c2.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      c2.translate(p.x + s.dx * k, p.y - sube * (chico ? 26 : 34));
      c2.scale(escala, escala);
      c2.font = `800 ${chico ? 13 : s.grande ? 22 : 15}px Fredoka, system-ui, sans-serif`;
      c2.textAlign = 'center';
      c2.lineJoin = 'round';
      c2.lineWidth = 4;
      c2.strokeStyle = 'rgba(42,27,46,0.9)';
      c2.strokeText(s.texto, 0, 0);
      c2.fillStyle = s.color;
      c2.fillText(s.texto, 0, 0);
      c2.restore();
    }

    // Joysticks.
    ui.sticks.forEach((s, i) => {
      if (!s.activo) return;
      const R = ui.radioStick;
      const col = i === 0 ? '255,193,77' : '255,154,74';
      c2.fillStyle = `rgba(${col},0.08)`;
      c2.strokeStyle = `rgba(${col},0.35)`;
      c2.lineWidth = 2;
      c2.beginPath(); c2.arc(s.ox, s.oy, R, 0, TAU); c2.fill(); c2.stroke();
      const kx = s.ox + s.dx * s.mag * R, ky = s.oy + s.dy * s.mag * R;
      c2.fillStyle = `rgba(${col},0.55)`;
      c2.beginPath(); c2.arc(kx, ky, R * 0.36, 0, TAU); c2.fill();
      c2.strokeStyle = 'rgba(255,255,255,0.6)';
      c2.stroke();
    });

    // Línea divisoria en 2 jugadores, solo al principio de cada sala.
    if (ui.modo === 2 && E.estadoSala === 'luchando' && E.transicion > 0) {
      c2.strokeStyle = `rgba(255,255,255,${E.transicion * 0.3})`;
      c2.setLineDash([6, 8]);
      c2.beginPath(); c2.moveTo(ancho / 2, alto * 0.15); c2.lineTo(ancho / 2, alto * 0.95); c2.stroke();
      c2.setLineDash([]);
    }
  }

  /** Ángulo en pantalla de una dirección del piso, y cuántos píxeles mide una unidad ahí. */
  function rumbo(x, y, z, a) {
    const p0 = aPantalla(x, y, z);
    const p1 = aPantalla(x + Math.cos(a), y, z + Math.sin(a));
    return { p: p0, ang: Math.atan2(p1.y - p0.y, p1.x - p0.x), u: Math.hypot(p1.x - p0.x, p1.y - p0.y) };
  }

  const salida = (k) => 1 - Math.pow(1 - k, 3);

  function pintarFx(t) {
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i];
      const k = (t - f.t0) / f.dur;
      if (k >= 1 || k < 0) { fx.splice(i, 1); continue; }
      const { p, ang, u } = rumbo(f.x, f.y, f.z, f.a);
      const e = salida(k);
      c2.save();
      c2.translate(p.x, p.y);
      c2.globalAlpha = calma ? (1 - k) * 0.5 : 1 - k * k;
      c2.lineCap = 'round';
      c2.lineJoin = 'round';
      if (f.tipo === 'ladrido') {
        // Tres arcos de sonido que salen del hocico: "¡guau!".
        c2.rotate(ang);
        for (let j = 0; j < 3; j++) {
          const r = (0.25 + e * 0.9 + j * 0.22) * u * f.tam;
          c2.strokeStyle = f.color;
          c2.globalAlpha = Math.max(0, (1 - k) * (1 - j * 0.28)) * (calma ? 0.5 : 1);
          c2.lineWidth = (4.5 - j) * f.tam;
          c2.beginPath();
          c2.arc(0, 0, r, -0.55 - j * 0.08, 0.55 + j * 0.08);
          c2.stroke();
        }
      } else if (f.tipo === 'lupa') {
        // Lente que se abre frente a Matías, con mango y brillo.
        const r = (0.35 + e * 0.35) * u;
        c2.rotate(ang);
        c2.strokeStyle = f.color; c2.lineWidth = 5 * (1 - k) + 1.5;
        c2.beginPath(); c2.ellipse(0, 0, r * 0.55, r, 0, 0, TAU); c2.stroke();
        c2.fillStyle = 'rgba(200,235,255,0.25)'; c2.fill();
        c2.strokeStyle = '#ffffff'; c2.lineWidth = 2.5;
        c2.beginPath(); c2.arc(0, 0, r * 0.7, -2.4, -1.6); c2.stroke();
      } else if (f.tipo === 'jalon') {
        // El hilo se tensa: del recorrido de Gio hacia el centro.
        c2.translate(-p.x, -p.y);
        c2.strokeStyle = f.color; c2.lineWidth = 5 * (1 - k) + 1;
        c2.beginPath();
        f.puntos.forEach((q, i) => {
          const s0 = aPantalla(q.x + (f.x - q.x) * e, 0.35, q.z + (f.z - q.z) * e);
          if (i) c2.lineTo(s0.x, s0.y); else c2.moveTo(s0.x, s0.y);
        });
        c2.stroke();
      } else if (f.tipo === 'zarpazo') {
        // Tres arañazos curvos que se trazan de un lado al otro.
        c2.rotate(ang);
        const L = 0.75 * u * f.tam;
        const avance = Math.min(1, k * 3);
        for (let j = -1; j <= 1; j++) {
          c2.strokeStyle = f.color;
          c2.lineWidth = (4 - Math.abs(j)) * f.tam * (1 - k * 0.6);
          c2.beginPath();
          const y0 = j * 0.22 * L;
          c2.moveTo(-L * 0.2, y0 - L * 0.45);
          c2.quadraticCurveTo(L * 0.55, y0, -L * 0.2 + L * 0.2 * avance, y0 - L * 0.45 + L * 0.9 * avance);
          c2.stroke();
        }
        c2.strokeStyle = 'rgba(255,255,255,0.8)';
        c2.lineWidth = 1.2;
        c2.beginPath();
        c2.moveTo(-L * 0.2, -L * 0.45);
        c2.quadraticCurveTo(L * 0.55, 0, -L * 0.2 + L * 0.2 * avance, -L * 0.45 + L * 0.9 * avance);
        c2.stroke();
      } else if (f.tipo === 'pum') {
        // Estrella de cómic: puntas que crecen y se apagan.
        const n = f.puntas || 8;
        const R = (10 + 16 * e) * f.tam;
        c2.rotate(f.giro);
        c2.beginPath();
        for (let j = 0; j < n * 2; j++) {
          const r = j % 2 ? R * 0.42 : R * (j % 4 ? 0.8 : 1);
          const aa = (j / (n * 2)) * TAU;
          c2[j ? 'lineTo' : 'moveTo'](Math.cos(aa) * r, Math.sin(aa) * r);
        }
        c2.closePath();
        c2.fillStyle = f.color;
        c2.globalAlpha *= 0.85;
        c2.fill();
        c2.strokeStyle = 'rgba(42,27,46,0.55)';
        c2.lineWidth = 2;
        c2.stroke();
        c2.fillStyle = '#ffffff';
        c2.beginPath(); c2.arc(0, 0, R * 0.25, 0, TAU); c2.fill();
      } else if (f.tipo === 'hebra') {
        // Hebra ondulada: crece hacia afuera y luego la cola alcanza a la punta.
        c2.rotate(f.giro);
        const largo = u * 2.6 * f.tam, ini = clamp(k * 1.7 - 0.7, 0, 1), fin = salida(Math.min(1, k * 1.5));
        const trazo = () => {
          c2.beginPath();
          for (let j = 0; j <= 26; j++) {
            const q = ini + (fin - ini) * (j / 26);
            c2[j ? 'lineTo' : 'moveTo'](q * largo, Math.sin(q * 13 - k * 7) * u * 0.17 * f.tam * (0.3 + q));
          }
          c2.stroke();
        };
        c2.strokeStyle = '#2a1b2e'; c2.lineWidth = u * 0.13; trazo();
        c2.strokeStyle = k < 0.35 ? '#b46cff' : '#ffd36a'; c2.lineWidth = u * 0.075; trazo();
      } else if (f.tipo === 'tajo') {
        c2.rotate(ang);
        for (const [dy, l] of [[-0.2, 0.75], [0, 1.15], [0.2, 0.75]]) {
          const x0 = (-0.5 + e * 1.1) * u * l * f.tam, x1 = (0.15 + e * 1.3) * u * l * f.tam, w = u * 0.07 * f.tam * (1 - k);
          c2.fillStyle = dy ? f.color : '#ffffff';
          c2.beginPath(); c2.moveTo(x0, dy * u * f.tam); c2.lineTo(x1 - w * 2, dy * u * f.tam - w); c2.lineTo(x1, dy * u * f.tam); c2.lineTo(x1 - w * 2, dy * u * f.tam + w); c2.closePath(); c2.fill();
        }
      } else if (f.tipo === 'nota') {
        const s = u * 0.16;
        c2.translate(Math.sin(k * 7 + f.giro) * u * 0.25, -e * u * 1.5);
        c2.rotate(Math.sin(k * 6 + f.giro) * 0.3);
        for (const [color, g] of [['#2a1b2e', 5], [f.color, 0]]) {
          c2.fillStyle = c2.strokeStyle = color; c2.lineWidth = s * 0.45 + g;
          c2.beginPath(); c2.moveTo(s, 0); c2.lineTo(s, -s * 3); c2.quadraticCurveTo(s * 2.4, -s * 2.4, s * 2.2, -s * 1.3); c2.stroke();
          c2.beginPath(); c2.ellipse(0, 0, s * 1.15 + g / 2, s * 0.85 + g / 2, -0.35, 0, TAU); c2.fill();
        }
      } else if (f.tipo === 'rizo') {
        // El ovillo se deshace en un rizo de hilo.
        c2.rotate(f.giro);
        c2.strokeStyle = f.color;
        c2.lineWidth = 2.5 * f.tam;
        c2.beginPath();
        for (let j = 0; j <= 30; j++) {
          const q = j / 30;
          const r = (3 + q * 18 * e) * f.tam;
          const aa = q * TAU * 1.6;
          c2[j ? 'lineTo' : 'moveTo'](Math.cos(aa) * r, Math.sin(aa) * r);
        }
        c2.stroke();
      } else if (f.tipo === 'corazon') {
        const sc = (0.6 + e * 0.8) * 13;
        c2.translate(0, -e * 18);
        c2.scale(sc / 10, sc / 10);
        c2.beginPath();
        c2.moveTo(0, 3);
        c2.bezierCurveTo(-10, -4, -5, -11, 0, -5);
        c2.bezierCurveTo(5, -11, 10, -4, 0, 3);
        c2.fillStyle = f.color;
        c2.fill();
        c2.strokeStyle = '#ffffff';
        c2.lineWidth = 1.6;
        c2.stroke();
      }
      c2.restore();
    }
  }

  function destruir() {
    post.destruir();
    limpiarGrupo(mundo);
    limpiarGrupo(actores);
    render.dispose();
    capa.remove();
  }

  medir();
  function fijarCalma(s) {
    calma = !!s;
    post.suavizar(calma);
    try { localStorage.setItem('villapug.calma.v1', calma ? '1' : '0'); } catch { /* sin almacenamiento */ }
  }

  /** Borra la capa 2D (al pasar al pueblo, que tiene la suya). */
  function limpiarCapa() {
    c2.setTransform(1, 0, 0, 1, 0, 0);
    c2.clearRect(0, 0, capa.width, capa.height);
  }

  /** Peso de la escena, para vigilarlo desde las pruebas. */
  function peso() {
    let mallas = 0, triangulos = 0;
    escena.traverseVisible((n) => {
      if (!n.isMesh) return;
      mallas++;
      triangulos += (n.geometry.index ? n.geometry.index.count : n.geometry.attributes.position.count) / 3;
    });
    return { mallas, triangulos: Math.round(triangulos) };
  }

  return { peso, medir, montarSala, pintar, destruir, limpiarCapa, render, post, calma: fijarCalma, calmado: () => calma };
}
