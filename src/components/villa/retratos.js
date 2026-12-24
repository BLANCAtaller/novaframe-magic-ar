/**
 * Elenco del cuento y sus retratos.
 *
 * `crearDelElenco(clave)` arma a cada personaje: así el que habla en un cuadro
 * de diálogo es el mismo que camina por el pueblo. `crearRetratos` les toma una
 * foto de busto, una sola vez, y las deja en RETRATOS para la interfaz y el
 * minimapa. Si el equipo no puede, se quedan los dibujos de respaldo.
 */

import * as THREE from 'three';
import { AYUDANTES } from './datos.js';
import { LUZ_BORDE, soltarModelo } from './modelos.js';
import { crearPug, crearGato, crearNutria, crearBruja } from './personajes.js';
import { posar } from './animacion.js';
import { crearLobo, crearOso, crearBuho, crearTortuga, crearPelicano, crearAjolote, crearXolo, crearCalaca, crearDescosido, moverCriatura } from './criaturas.js';
import { prendasPuestas } from './ropa.js';

const ELENCO = {
  matias: (ropa) => crearPug({ pelo: '#e0b077', detective: true, ...(ropa ? { ropa } : {}) }),
  gio: (ropa) => crearGato({ pelo: '#f29a4a', raya: '#c0621f', ojos: '#7bd65b', bufanda: '#33c0b0', ...(ropa ? { ropa } : {}) }),
  abuelita: () => crearPug({ abuelita: true, pelo: '#d9c3a0', mascara: '#5a4a44', gordura: 1.75, rasgos: { cachete: 0.045, canas: true, iris: '#9a5f2c', ojos: 0.106 } }),
  chopper: () => crearPug({ pelo: AYUDANTES.chopper.color, panoleta: AYUDANTES.chopper.panoleta, cachorro: true, traje: 'aviador', rasgos: { pecas: true, oreja: 1, iris: '#8f5a24' } }),
  topper: () => crearPug({ pelo: AYUDANTES.topper.color, panoleta: AYUDANTES.topper.panoleta, cachorro: true, traje: 'helice', rasgos: { diente: 1, cachete: 0.02, oreja: -1, iris: '#c9822a' } }),
  darwin: () => crearPug({ pelo: '#dcae76', oficio: 'chef', gordura: 1.3, rasgos: { cachete: 0.035, iris: '#7f4a1e', ceja: 1.2 } }),
  chuy: () => crearPug({ pelo: '#d8a96f', oficio: 'minero', gordura: 1.1, rasgos: { hocico: 0.014, colmillos: true, tizne: true, iris: '#a87a2a', ojos: 0.104, ceja: 1.35 } }),
  jesus: () => crearNutria(),
  maya: () => crearPug({ pelo: '#e9b877', mascara: '#6b4a34', corona: true, gordura: 0.92, rasgos: { ancho: -0.02, hocico: -0.012, iris: '#c98a24', ojos: 0.118 } }),
  bruja: () => crearBruja(),
  vela: () => crearBuho(),
  bruma: () => crearLobo({}),
  roble: () => crearOso({}),
  concha: () => crearTortuga(),
  pelayo: () => crearPelicano(),
  xochi: () => crearAjolote(),
  izel: () => crearXolo(),
  cempa: () => crearCalaca(),
  descosido: () => crearDescosido(),
};
/** `ropa` viste a Matías o a Gio con lo comprado en la tienda. */
export const crearDelElenco = (clave, ropa) => ELENCO[clave](ropa);
const CRIATURAS = ['vela', 'bruma', 'roble', 'concha', 'pelayo', 'xochi', 'izel', 'cempa', 'descosido'];

/** clave → imagen ya lista. */
export const RETRATOS = {};

const LADO_FOTO = 360;

/** Toma las fotos poco a poco para no trabar la pantalla. `alListo(urls)` al final. */
export function crearRetratos(alListo, claves = Object.keys(ELENCO).filter((k) => !CRIATURAS.includes(k))) {
  const urls = {};
  let camara, escena, render, turno = 0;
  const cerrar = () => { try { render?.dispose(); render?.forceContextLoss(); } catch { /* ya cerrado */ } render = null; };

  function foto(clave) {
    const m = ELENCO[clave](['matias', 'gio'].includes(clave) ? prendasPuestas(clave) : undefined);
    const P = m.userData.partes;
    if (CRIATURAS.includes(clave)) moverCriatura(m, { andar: 0, moviendo: false, estira: 0, agacho: 0, orejaI: 0.15, orejaD: -0.15, cola: 0.4, golpe: 0, t: 1, desfase: 0, feliz: true, estado: 'acecha', boca: 0.5 });
    else if (P?.patas) posar(m, { andar: 0, moviendo: false, estira: 0, agacho: 0, orejaI: 0.15, orejaD: -0.15, cola: 0.4, golpe: 0, t: 1, desfase: 0, feliz: clave !== 'bruja' });
    m.rotation.y = clave === 'gio' ? 0.42 : 0.34;
    escena.add(m);
    m.updateMatrixWorld(true);
    // Se encuadra la cabeza (con sombrero y todo) y un poco de hombros.
    const caja = new THREE.Box3().setFromObject(P?.cabeza || m);
    const c = caja.getCenter(new THREE.Vector3()), t = caja.getSize(new THREE.Vector3());
    const lado = Math.max(t.x, t.y * 1.02) * 1.24;
    const d = lado / 2 / Math.tan((camara.fov * Math.PI) / 360) + t.z / 2;
    c.y -= lado * 0.07;
    camara.position.set(c.x, c.y + d * 0.13, c.z + d);
    camara.lookAt(c);
    LUZ_BORDE.color.value.set('#ffe6c0');
    LUZ_BORDE.fuerza.value = 0.5;
    // Los que tienen sonrisa pintada salen con la boca cerrada.
    if (['pug', 'gato', 'nutria'].includes(m.userData.especie) && !CRIATURAS.includes(clave)) { P.boca.visible = false; if (P.lengua) P.lengua.visible = false; }
    render.render(escena, camara);
    urls[clave] = render.domElement.toDataURL('image/webp', 0.92);
    // Otra igual pero con la boca abierta: alternándolas, el retrato habla.
    if (P?.boca && P.ojos.length) {
      const y = P.boca.scale.y, ve = P.boca.visible;
      P.boca.visible = true; P.boca.scale.y = clave === 'bruja' ? 0.045 : 0.074;
      if (P.lengua) P.lengua.visible = true;
      render.render(escena, camara);
      urls[`${clave}~`] = render.domElement.toDataURL('image/webp', 0.9);
      P.boca.scale.y = y; P.boca.visible = ve;
    }
    const img = new Image();
    img.src = urls[clave];
    RETRATOS[clave] = img;
    escena.remove(m);
    soltarModelo(m);
  }

  function siguiente() {
    if (turno < 0) return;
    try {
      if (!render) {
        render = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        render.setPixelRatio(1);
        render.setSize(LADO_FOTO, LADO_FOTO, false);
        escena = new THREE.Scene();
        camara = new THREE.PerspectiveCamera(22, 1, 0.1, 50);
        escena.add(new THREE.HemisphereLight('#fff3e0', '#8a78b0', 1.7));
        const sol = new THREE.DirectionalLight('#ffe2b4', 2.6);
        sol.position.set(-3, 4, 5);
        escena.add(sol);
      }
      foto(claves[turno++]);
    } catch { turno = claves.length; }
    if (turno < claves.length) { reloj = setTimeout(siguiente, 40); return; }
    cerrar();
    alListo(urls);
  }
  let reloj = setTimeout(siguiente, 300);
  return () => { clearTimeout(reloj); turno = -1; cerrar(); };
}
