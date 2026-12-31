// Dibuja una animación (ver tipos.js) sobre una obra. Usa la misma forma y las mismas coordenadas que
// los efectos del AR (object, setArea, play, pause, reset, update, dispose; la obra mide 1 de ancho y
// `aspect` de alto, centrada, y z sale hacia la persona), para poder llevarla allá sin rehacerla.
import * as THREE from "three";
import { crearMuro, geometriaSuelta, sueltaVertex, sueltaFragment, FILAS_PIEZAS } from "./piezas.js";
import { MAX_ZONAS, MAX_PARTICULAS, TIPOS } from "./tipos.js";
import { crearAire, ventarron } from "./aire.js";
import { crearGrafiti } from "./grafiti.js";
import { crearLujo } from "./lujo.js";
import { crearCantina } from "./cantina.js";
import { CUANTAS_VELAS, MONEDAS, crearBolsa } from "./bolsa.js";
import { COPIAS_ABISMO, crearAbismo } from "./abismo.js";
import { COPIAS_TINTA, crearTinta } from "./tinta.js";
import { COPIAS_FILO, crearFilo } from "./filo.js";
import { COPIAS_BANO, crearBano } from "./bano.js";
import { COPIAS_COHETES, crearCohetes } from "./cohetes.js";
import { COPIAS_CIELO, crearCielo } from "./cielo.js";
import { crearJuego, bloqueDe, saltoDe, GOLPES } from "./juego.js";
import { BESO, aperturaDe, crearGlamour, disparoDe, lugarCamara } from "./glamour.js";
import { COMPAS, TRUENA, crearFiesta, inflada } from "./fiesta.js";
import { MAX_PINCELADAS, crearPinceladas, crearHalos, crearGuirnalda, crearRayos, crearEspacio, MAX_RAYOS } from "./volumen.js";

const SEGUNDOS_ENTRADA = 1.6;
const SEGUNDOS_PIEZAS = 2.6;
const SEGUNDOS_REPOSO = 1.4;
const SEGUNDOS_PINTAR = 6; // lo que tarda el cuadro en pintarse solo
const RELIEVE_MAX = 0.2; // con relieve al máximo la obra sale un quinto de su ancho
const LADO_ALTURAS = 96;
const LADO_MASCARA = 160;
const REBANADAS = { plena: 10, ligera: 5 }; // copias que dan grosor a una figura recortada
const POR_COHETE = 40; // chispas que comparten cada estallido
const ESTELA = 48; // puntos que forman cada estrella fugaz
// La ola en partes de su ciclo: cuándo empieza a subir, llega arriba, rompe, se endereza y vuelve a la calma.
const OLA = { nace: 0.05, arriba: 0.44, rompe: 0.52, endereza: 0.74, baja: 0.84 };
const AVISO_OLA = 1.8; // segundos antes de romper en que empieza a oírse
const MAX_FOCOS = 8, MAX_ONDAS = 8;
const PUNTOS_ASTRO = 20; // puntos de la estela de cada estrella que cae
const SEGUNDOS_ONDA = 2.6, SEGUNDOS_TOQUE = 2.4;
const CON_ESTELA = ["astros", "ronda"]; // cada figura es una estrella con su estela
const TURNO_ASTRO = 0.55; // parte del tiempo que se reparte en salidas; el resto es lo que tarda cada caída
const CHISPAS = 130, SEGUNDOS_CHISPAS = 1.7; // al tocar una estrella
const CON_CENTRO = ["anillos", "hiper", "rocas", "rastro", "nubes", "planeta", "goma", "beso", "fotos"].map((n) => TIPOS[n].codigo); // salen todos de un mismo punto
const DE_GLAMOUR = ["beso", "camaras", "diamantes", "reflectores", "telon", "marquesina"], DE_AIRE = ["rejilla", "fotos", "seda", "publico"], DE_JUEGO = ["bloque", "monedas", "engranes", "vidrios"], DE_GRAFITI = ["latas", "manchas", "goterones", "chorros", "neones"], DE_LUJO = ["ojos", "billetes", "champana", "lingotes", "coronaoro"], DE_CANTINA = ["letras", "servida", "barriles", "llamarada"], DE_BOLSA = ["boveda", "tesoro", "cinta", "velas"], DE_ABISMO = Object.keys(COPIAS_ABISMO), DE_TINTA = Object.keys(COPIAS_TINTA), DE_FILO = Object.keys(COPIAS_FILO), DE_CIELO = Object.keys(COPIAS_CIELO), DE_BANO = Object.keys(COPIAS_BANO), DE_COHETES = Object.keys(COPIAS_COHETES), FIJAS = { ...COPIAS_COHETES, ...COPIAS_BANO, ...COPIAS_CIELO, ...COPIAS_ABISMO, ...COPIAS_TINTA, ...COPIAS_FILO, boveda: 2, tesoro: MONEDAS, cinta: 1, velas: CUANTAS_VELAS, letras: 1, servida: 1, barriles: 3, llamarada: 2, champana: 2, coronaoro: 1, latas: 3, neones: 1, reflectores: 4, telon: 3, rejilla: 1, bloque: 1 }; // copias que no elige la persona
const DE_FIESTA = ["goma", "notas", "ecualizador"], BARRA = 4 / COMPAS; // segundos de cada compás
const SEGUNDOS_CONJUNTO = 1.2; // lo que tardan en entrar o salir las capas de conjunto
const SEGUNDOS_RAYO = 0.8;
const DESCARGAS = [[0, 1, 11], [0.13, 0.85, 9], [0.31, 0.75, 6]]; // cada rayo cae tres veces: cuándo, con qué brillo y qué tan rápido se apaga
const PASOS = 9; // medios pasos de quien camina, por media vuelta
const DESVANECE = 0.35; // segundos en que entra y sale una capa con horario

// ---------- mapas ----------

// Promedia vecinos: sin esto cada mancha saldría como una aguja y cada zona con borde de tijera.
function suavizar(origen, ancho, alto, radio) {
  if (radio < 1) return origen;
  const pasada = (datos, largo, lineas, paso, salto) => {
    const salida = new Float32Array(datos.length);
    for (let linea = 0; linea < lineas; linea++) {
      let suma = 0;
      const en = (i) => datos[linea * salto + Math.min(largo - 1, Math.max(0, i)) * paso];
      for (let k = -radio; k <= radio; k++) suma += en(k);
      for (let i = 0; i < largo; i++) {
        salida[linea * salto + i * paso] = suma / (2 * radio + 1);
        suma += en(i + radio + 1) - en(i - radio);
      }
    }
    return salida;
  };
  return pasada(pasada(origen, ancho, alto, 1, ancho), alto, ancho, ancho, 1);
}

const lienzoDe = (ancho, alto) => {
  const lienzo = Object.assign(document.createElement("canvas"), { width: ancho, height: alto });
  return lienzo.getContext("2d", { willReadFrequently: true });
};

// Qué tanto se levanta cada punto (0 a 1). De una imagen plana no se conoce la profundidad real:
// se aproxima con lo claro, lo oscuro o el centro, y la persona elige cuál le queda a su obra.
function leerAlturas(imagen, aspect, levanta) {
  const ancho = LADO_ALTURAS, alto = Math.max(8, Math.round((ancho * aspect) / 4) * 4);
  const pincel = lienzoDe(ancho, alto);
  pincel.drawImage(imagen, 0, 0, ancho, alto);
  const pixeles = pincel.getImageData(0, 0, ancho, alto).data;
  let alturas = new Float32Array(ancho * alto);
  for (let i = 0; i < alturas.length; i++) {
    const luz = (0.3 * pixeles[i * 4] + 0.59 * pixeles[i * 4 + 1] + 0.11 * pixeles[i * 4 + 2]) / 255;
    const dx = ((i % ancho) / (ancho - 1) - 0.5) * 2, dy = (Math.floor(i / ancho) / (alto - 1) - 0.5) * 2;
    alturas[i] = levanta === "centro" ? Math.max(0, 1 - Math.hypot(dx, dy)) : levanta === "oscuro" ? 1 - luz : luz;
  }
  for (let i = 0; i < 3; i++) alturas = suavizar(alturas, ancho, alto, 3);
  // Se estira al rango completo para que una imagen de poco contraste también tenga volumen.
  const orden = Float32Array.from(alturas).sort();
  const minimo = orden[Math.floor(orden.length * 0.05)];
  const rango = Math.max(0.02, orden[Math.floor(orden.length * 0.95)] - minimo);
  const datos = new Uint8Array(ancho * alto);
  for (let i = 0; i < datos.length; i++) {
    // La textura se lee de abajo hacia arriba y el lienzo de arriba hacia abajo.
    const valor = (alturas[(alto - 1 - Math.floor(i / ancho)) * ancho + (i % ancho)] - minimo) / rango;
    datos[i] = 255 * Math.min(1, Math.max(0, valor));
  }
  return { datos, ancho, alto };
}

// Hacia dónde corre cada pincelada. Un trazo cambia poco a lo largo y mucho a lo ancho, así que su
// dirección es la perpendicular al cambio más fuerte de luz alrededor de cada punto.
function leerTrazos(imagen, aspect) {
  const ancho = aspect > 1 ? Math.round(224 / aspect) : 224, alto = Math.round(ancho * aspect), n = ancho * alto;
  const pincel = lienzoDe(ancho, alto);
  pincel.setTransform(1, 0, 0, -1, 0, alto); // de cabeza, para que la fila 0 quede abajo como en la textura
  pincel.drawImage(imagen, 0, 0, ancho, alto);
  const pixeles = pincel.getImageData(0, 0, ancho, alto).data;
  const luz = new Float32Array(n);
  for (let i = 0; i < n; i++) luz[i] = 0.3 * pixeles[i * 4] + 0.59 * pixeles[i * 4 + 1] + 0.11 * pixeles[i * 4 + 2];
  let xx = new Float32Array(n), xy = new Float32Array(n), yy = new Float32Array(n);
  for (let y = 1; y < alto - 1; y++) for (let x = 1; x < ancho - 1; x++) {
    const i = y * ancho + x, dx = luz[i + 1] - luz[i - 1], dy = luz[i + ancho] - luz[i - ancho];
    xx[i] = dx * dx; xy[i] = dx * dy; yy[i] = dy * dy;
  }
  [xx, xy, yy] = [xx, xy, yy].map((d) => suavizar(suavizar(d, ancho, alto, 3), ancho, alto, 3));
  let u = new Float32Array(n), v = new Float32Array(n);
  const claridad = new Float32Array(n); // 1 donde el trazo es evidente, 0 donde no hay dirección
  for (let i = 0; i < n; i++) {
    const a = 0.5 * Math.atan2(2 * xy[i], xx[i] - yy[i]) + Math.PI / 2;
    u[i] = Math.cos(a); v[i] = Math.sin(a);
    claridad[i] = Math.hypot(xx[i] - yy[i], 2 * xy[i]) / (xx[i] + yy[i] + 4);
  }
  // Un trazo no dice de qué lado empieza. Se decide en los más claros y se contagia a los vecinos, para
  // que un remolino gire completo hacia el mismo lado.
  const cubetas = Array.from({ length: 64 }, () => []), listo = new Uint8Array(n);
  const poner = (i, desde) => cubetas[Math.min(63, Math.floor(claridad[i] * 64))].push([i, desde]);
  const orden = Array.from({ length: n }, (_, i) => i).sort((a, b) => claridad[b] - claridad[a]);
  for (const semilla of orden) {
    if (listo[semilla]) continue;
    poner(semilla, -1);
    for (let c = 63; c >= 0;) {
      const siguiente = cubetas[c].pop();
      if (!siguiente) { c--; continue; }
      const [i, desde] = siguiente;
      if (listo[i]) continue;
      listo[i] = 1;
      if (desde >= 0 && u[i] * u[desde] + v[i] * v[desde] < 0) { u[i] = -u[i]; v[i] = -v[i]; }
      const x = i % ancho;
      for (const j of [x > 0 ? i - 1 : -1, x < ancho - 1 ? i + 1 : -1, i - ancho, i + ancho]) if (j >= 0 && j < n && !listo[j]) poner(j, i);
      c = 63;
    }
  }
  for (let i = 0; i < n; i++) { const f = 0.35 + 0.65 * claridad[i]; u[i] *= f; v[i] *= f; }
  // Donde dos corrientes chocan se anulan entre sí, en vez de cortar la imagen.
  [u, v] = [u, v].map((d) => suavizar(suavizar(d, ancho, alto, 2), ancho, alto, 2));
  const datos = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { datos[i * 4] = 127.5 + 127.5 * u[i]; datos[i * 4 + 1] = 127.5 + 127.5 * v[i]; }
  return { datos, ancho, alto };
}

// El grosor del óleo: hacia dónde baja la pintura en cada punto. Se toma del detalle fino (la obra menos
// ella misma borrosa), porque ahí están las cerdas; lo claro y lo oscuro de la escena no son relieve.
function leerOleo(imagen, aspect) {
  const ancho = aspect > 1 ? Math.round(896 / aspect) : 896, alto = Math.round(ancho * aspect), n = ancho * alto;
  const pincel = lienzoDe(ancho, alto);
  pincel.setTransform(1, 0, 0, -1, 0, alto);
  pincel.drawImage(imagen, 0, 0, ancho, alto);
  const pixeles = pincel.getImageData(0, 0, ancho, alto).data, luz = new Float32Array(n);
  for (let i = 0; i < n; i++) luz[i] = 0.3 * pixeles[i * 4] + 0.59 * pixeles[i * 4 + 1] + 0.11 * pixeles[i * 4 + 2];
  const fino = suavizar(luz, ancho, alto, 1), grueso = suavizar(luz, ancho, alto, 7), datos = new Uint8Array(n * 4);
  const h = (x, y) => { const i = Math.min(alto - 1, Math.max(0, y)) * ancho + Math.min(ancho - 1, Math.max(0, x)); return fino[i] - grueso[i]; };
  let suma = 0;
  for (let i = 0; i < n; i += 7) suma += Math.abs(fino[i] - grueso[i]);
  // Se mide contra el contraste de cada obra: una de colores suaves también tiene pintura.
  const fuerza = 127 / Math.max(3, (suma / (n / 7)) * 5);
  for (let y = 0, i = 0; y < alto; y++) for (let x = 0; x < ancho; x++, i++) {
    datos[i * 4] = Math.min(255, Math.max(0, 127.5 + fuerza * (h(x + 1, y) - h(x - 1, y))));
    datos[i * 4 + 1] = Math.min(255, Math.max(0, 127.5 + fuerza * (h(x, y + 1) - h(x, y - 1))));
  }
  return { datos, ancho, alto };
}

// Lo que habría detrás de las figuras que salen. Sin esto, al mirar de lado se vería la figura dos veces.
// Cada renglón del hueco se llena con el reflejo de lo que tiene a los lados: así conserva la pincelada.
function pintarFondo(imagen, aspect, formas) {
  const ancho = 640, alto = Math.round(ancho * aspect), pincel = lienzoDe(ancho, alto);
  pincel.setTransform(1, 0, 0, -1, 0, alto);
  pincel.drawImage(imagen, 0, 0, ancho, alto);
  const { data } = pincel.getImageData(0, 0, ancho, alto), datos = new Uint8Array(data);
  const figura = suavizar(Float32Array.from(pintarMascara(formas, ancho, alto, 0)), ancho, alto, 5), dentro = (x, y) => figura[y * ancho + x] > 12;
  // Rebota entre las orillas de lo limpio cuando el hueco es más ancho que su lado.
  const rebote = (k, largo) => { const m = k % (2 * largo); return m < largo ? m : 2 * largo - 1 - m; };
  for (let y = 0; y < alto; y++) {
    let limpio = 0; // dónde empieza lo limpio a la izquierda del hueco
    for (let x = 0; x < ancho; x++) {
      if (!dentro(x, y)) { datos[(y * ancho + x) * 4 + 3] = 0; continue; }
      let fin = x, sigue;
      while (fin < ancho && dentro(fin, y)) fin++;
      sigue = fin;
      while (sigue < ancho && !dentro(sigue, y)) sigue++;
      const izquierda = x - limpio, derecha = sigue - fin;
      for (let i = x; i < fin; i++) {
        const t = (i - x + 0.5) / (fin - x), peso = !izquierda ? 1 : !derecha ? 0 : t * t * (3 - 2 * t), a = (y * ancho + i) * 4;
        const de = (y * ancho + (izquierda ? x - 1 - rebote(i - x, izquierda) : i)) * 4, a2 = (y * ancho + (derecha ? fin + rebote(fin - 1 - i, derecha) : i)) * 4;
        // Algo claro junto al hueco (una estrella, una ventana) no debe salir repetido: pesa más el lado oscuro.
        const luz = (k) => data[k] + data[k + 1] + data[k + 2], sobra = Math.min(1, Math.abs(luz(de) - luz(a2)) / 200), filo = 1 + 5 * sobra + 14 * sobra ** 4, gana = luz(de) < luz(a2) ? peso ** filo : 1 - (1 - peso) ** filo;
        for (let c = 0; c < 3; c++) datos[a + c] = data[de + c] * (1 - gana) + data[a2 + c] * gana;
        datos[a + 3] = 255;
      }
      limpio = fin;
      x = fin - 1;
    }
  }
  return { datos, ancho, alto };
}

// La zona de una capa como imagen de grises, con la fila 0 abajo igual que la textura.
function pintarMascara(formas, ancho, alto, suave) {
  const datos = new Uint8Array(ancho * alto);
  if (!formas.length) return datos.fill(255);
  const pincel = lienzoDe(ancho, alto);
  pincel.fillStyle = "#fff";
  let menor = Infinity;
  for (const f of formas) {
    pincel.beginPath();
    if (f.puntos) f.puntos.forEach(([x, y], i) => pincel[i ? "lineTo" : "moveTo"](x * ancho, y * alto));
    else pincel.ellipse(f.x * ancho, f.y * alto, Math.max(1, f.rx * ancho), Math.max(1, f.ry * alto), 0, 0, 2 * Math.PI);
    pincel.fill();
    const c = medirFormas([f]);
    menor = Math.min(menor, c.rx * ancho, c.ry * alto);
  }
  const pixeles = pincel.getImageData(0, 0, ancho, alto).data;
  let grises = new Float32Array(datos.length);
  for (let i = 0; i < grises.length; i++) grises[i] = pixeles[i * 4 + 3];
  // El borde se mide contra la figura más chica: un ojo no debe borrarse con el suavizado de un cielo.
  const radio = Math.round((suave / 100) * Math.min(14, menor * 0.5));
  for (let i = 0; i < 2; i++) grises = suavizar(grises, ancho, alto, radio);
  return datos.map((_, i) => grises[i]);
}

// A qué figura de la capa pertenece cada punto, para que cada una lata a su tiempo. Llega hasta fuera de
// las figuras: si se cortara en su borde, ahí se mezclarían los tiempos.
function repartir(formas, ancho, alto) {
  const datos = new Uint8Array(ancho * alto), cajas = formas.map((f) => medirFormas([f]));
  if (cajas.length < 2) return datos.fill(127);
  for (let i = 0; i < datos.length; i++) {
    const x = ((i % ancho) + 0.5) / ancho, y = (Math.floor(i / ancho) + 0.5) / alto;
    let cerca = Infinity;
    cajas.forEach((c, k) => { const d = Math.hypot((x - c.x) / Math.max(0.004, c.rx), (y - c.y) / Math.max(0.004, c.ry)); if (d < cerca) { cerca = d; datos[i] = (255 * (k + 0.5)) / cajas.length; } });
  }
  return datos;
}

export function medirFormas(formas) {
  let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
  for (const f of formas) {
    for (const [x, y] of f.puntos ?? [[f.x - f.rx, f.y - f.ry], [f.x + f.rx, f.y + f.ry]]) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
  }
  return formas.length ? { x: (x0 + x1) / 2, y: (y0 + y1) / 2, rx: (x1 - x0) / 2, ry: (y1 - y0) / 2 } : { x: 0.5, y: 0.5, rx: 0.5, ry: 0.5 };
}

// ---------- shaders ----------

const comun = /* glsl */ `
  const float HONDO = 0.19; // cuánto se corre lo más lejano al mirar de lado
  uniform float aspect, time, reveal, relieve, movimiento;
  uniform vec4 area, frame; // parte impresa de la obra, y dónde está la obra dentro del video
  uniform vec2 visibleRange; // franja del video sin barras negras
  uniform sampler2D alturas;
  uniform highp sampler2DArray mascaras;
  uniform int cuantas;
  uniform vec4 capaA[${MAX_ZONAS}]; // tipo, fuerza, fase, medio alto de la zona
  uniform vec4 capaB[${MAX_ZONAS}]; // punto de apoyo y dirección
  uniform vec3 capaC[${MAX_ZONAS}]; // color

  uniform vec4 entrada; // se pinta sola (0 o 1), desde dónde y qué tan lejos llega
  varying vec2 vVista; // desde qué lado se mira la obra; de frente es 0

  float mascara(vec2 p, int i) { return texture(mascaras, vec3(p, float(i))).r; }
  // En la orilla no se mueve ni se levanta nada: ahí tiene que coincidir con la impresión.
  float orilla(vec2 p) {
    vec2 d = min(p - area.xy, area.xy + area.zw - p) / area.zw;
    return smoothstep(0.0, 0.06, min(d.x, d.y));
  }
  float altura(vec2 p) {
    float ola = 0.5 + 0.5 * sin(time * 1.6 + p.x * 5.0 + p.y * 7.0 * aspect);
    float h = texture2D(alturas, p).r * relieve;
    h = h * mix(1.0, 0.55 + 0.6 * ola, movimiento) + 0.03 * movimiento * ola;
    for (int i = 0; i < cuantas; i++) {
      if (int(capaA[i].x) == 2) h += 0.28 * capaA[i].y * mascara(p, i) * (0.8 + 0.2 * sin(capaA[i].z));
    }
    return h * orilla(p) * smoothstep(0.0, 1.0, reveal);
  }
  vec3 enCuadro(vec2 p) { return vec3(p.x - 0.5, (p.y - 0.5) * aspect, 0.0); }
`;

// Color final de un punto de la obra con todas sus capas. Las que mueven cambian de dónde se lee la
// imagen; las de luz cambian el color leído.
const pintar = /* glsl */ `
  uniform sampler2D map, trazos, fondo, pasta;
  uniform float oleo; // cuánto se nota el grosor de la pintura
  uniform float hayFondo, hueco, indice; // hueco: 1 en el cuadro, 0 en las figuras que salen

  uniform vec4 focos[${MAX_FOCOS}]; // dónde está cada luz, su alcance y su fuerza
  uniform vec3 focoColor[${MAX_FOCOS}];
  uniform int cuantosFocos, cuantasOndas;
  uniform vec4 ondas[${MAX_ONDAS}]; // dónde cayó algo en el agua, hace cuánto (0 a 1) y con qué fuerza

  // Anillos que se abren sobre el agua, aplastados porque el río se ve de lado. Devuelve empuje y brillo.
  vec3 anillos(vec2 p) {
    vec3 suma = vec3(0.0);
    for (int j = 0; j < cuantasOndas; j++) {
      vec2 d = (p - ondas[j].xy) * vec2(1.0, aspect * 2.6);
      float lejos = length(d), frente = ondas[j].z * 0.4, w = 0.0;
      for (int k = 0; k < 3; k++) { float c = (lejos - frente + float(k) * 0.045) * 60.0; w += exp(-c * c) * (1.0 - 0.28 * float(k)) * step(float(k) * 0.045, frente); }
      w *= ondas[j].w * (1.0 - ondas[j].z) * (1.0 - ondas[j].z);
      suma += vec3(d / max(0.01, lejos) * w, w);
    }
    return suma;
  }
  // La luz de cada foco cae sobre la pintura y se detiene en sus relieves, como una lámpara cerca del óleo.
  vec3 alumbrar(vec2 p) {
    vec2 baja = oleo > 0.0 ? (texture2D(pasta, p).rg * 2.0 - 1.0) * oleo : vec2(0.0);
    vec3 suma = vec3(0.0);
    for (int j = 0; j < cuantosFocos; j++) {
      vec2 d = (focos[j].xy - p) * vec2(1.0, aspect);
      float lejos = length(d), cae = 1.0 / (1.0 + lejos * lejos / (focos[j].z * focos[j].z));
      suma += focoColor[j] * focos[j].w * cae * cae * max(0.15, 1.0 - 2.2 * dot(baja, d / max(0.02, lejos)));
    }
    return suma;
  }

  vec2 propio; // el punto que se está pintando, sin mover
  vec4 tomar(vec2 p) {
    vec2 q = frame.xy + p * frame.zw;
    return texture2D(map, vec2(clamp(q.x, 0.0, 1.0), clamp(q.y, visibleRange.x, visibleRange.y)));
  }
  // En una colección hay pared entre los cuadros: lo que se mueve no debe traerla hacia adentro.
  vec3 leer(vec2 p) {
    vec4 c = tomar(p);
    if (c.a < 0.5) c = tomar(propio);
    float grueso = 1.0; // el relieve de la figura que salió se va con ella
    if (hayFondo * hueco > 0.5) { vec4 detras = texture2D(fondo, p); c.rgb = mix(c.rgb, detras.rgb, detras.a); grueso -= 0.85 * detras.a; }
    // La luz va aquí, y no al final, para que el relieve viaje con la pintura cuando fluye o gira.
    if (oleo > 0.0) {
      vec2 baja = (texture2D(pasta, p).rg * 2.0 - 1.0) * grueso;
      vec3 n = normalize(vec3(-baja * 1.6 * oleo, 1.0));
      vec3 luz = normalize(vec3(vec2(-0.55, 0.6) + vVista * vec2(1.6, 1.6 * aspect) + 0.18 * vec2(sin(time * 0.45), cos(time * 0.33)), 0.9));
      float mojado = pow(max(0.0, dot(n, normalize(luz + vec3(0.0, 0.0, 1.0)))), 40.0) - pow(max(0.0, normalize(luz + vec3(0.0, 0.0, 1.0)).z), 40.0);
      c.rgb = c.rgb * clamp(dot(n, luz) / luz.z, 0.45, 1.7) + max(0.0, mojado) * 0.3 * oleo * (0.35 + c.rgb);
    }
    return c.rgb;
  }
  // Las capas que van antes de una figura quedan detrás de ella y no la mueven.
  bool detras(int i) { return hueco < 0.5 && i < int(indice); }
  vec2 rotar(vec2 p, vec2 c, float a) {
    vec2 d = (p - c) * vec2(1.0, aspect);
    return c + vec2(cos(a) * d.x + sin(a) * d.y, -sin(a) * d.x + cos(a) * d.y) / vec2(1.0, aspect);
  }
  // Camina sobre los trazos en pasos cortos: así la pintura da la vuelta con el remolino.
  vec2 seguir(vec2 p, float largo) {
    for (int k = 0; k < 4; k++) p -= (texture2D(trazos, p).rg * 2.0 - 1.0) * vec2(1.0, 1.0 / aspect) * largo * 0.25;
    return p;
  }
  float aguaCerca(vec2 p, int i) { return clamp((capaB[i].y + capaA[i].w - p.y) / max(0.02, 2.0 * capaA[i].w), 0.0, 1.0); }
  float azarDe(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
  // Un túnel de luz sin fin: en polares, lo hondo es el inverso de la distancia al centro.
  vec3 tunel(vec2 p, vec2 centro, float corre, float lado) {
    vec2 d = (p - centro) * vec2(1.0, aspect);
    d -= vVista * vec2(1.0, aspect) * 0.5 * exp(-2.2 * length(d)); // el fondo se corre al mirar de lado
    float r = length(d) + 0.002, hondo = log(r), a = lado * atan(d.y, d.x) + 0.9 * hondo - corre * 0.35;
    vec3 luz = mix(vec3(0.015, 0.01, 0.06), vec3(0.10, 0.04, 0.26), exp(-2.4 * r)) + vec3(0.05, 0.10, 0.30) * pow(0.5 + 0.5 * sin(a * 2.0 + hondo * 2.0), 2.0) * 0.55;
    for (int k = 0; k < 3; k++) {
      float n = 26.0 + 30.0 * float(k), x = fract(a / 6.283185) * n, h = azarDe(floor(x) + 57.0 * float(k)), h2 = azarDe(h * 77.0 + 3.0);
      float u = fract(hondo * (0.5 + 0.25 * float(k)) - corre * (0.45 + 0.6 * h2) + h * 9.0), lejos = fract(x) - 0.5;
      float raya = u * u * u * smoothstep(1.0, 0.94, u) * exp(-lejos * lejos * 26.0) * step(0.25, h);
      vec3 tono = h2 < 0.45 ? vec3(0.25, 0.45, 1.0) : h2 < 0.75 ? vec3(0.62, 0.30, 1.0) : h2 < 0.92 ? vec3(1.0, 0.45, 0.75) : vec3(1.0, 0.72, 0.42);
      luz += mix(tono, vec3(1.0), 0.55 * u * raya) * raya * 1.9 * smoothstep(0.015, 0.14, r);
    }
    luz += vec3(0.45, 0.35, 1.0) * pow(0.5 + 0.5 * sin(hondo * 8.0 - corre * 6.0 + lado * a), 10.0) * 0.5 * smoothstep(0.02, 0.1, r);
    return luz + vec3(1.0, 0.86, 0.98) * 1.7 * exp(-r * 15.0) + vec3(0.65, 0.35, 1.0) * 0.55 * exp(-r * 4.5);
  }
  vec3 pintarObra(vec2 p) {
    propio = p;
    float libre = orilla(p);
    vec2 r = p; // el punto de la obra que se ve aquí al mirar de lado: las luces van pegadas a él
    vec2 borde = min(p, 1.0 - p); // junto al marco la profundidad entra poco a poco, o se estiraría la orilla
    vec2 holgura = smoothstep(0.0, 0.16, borde * vec2(1.0, aspect));
    vec2 q = p + libre * movimiento * 0.012 * vec2(sin(time * 1.1 + p.y * 18.0), sin(time * 1.4 + p.x * 14.0));
    for (int i = 0; i < cuantas; i++) {
      int tipo = int(capaA[i].x);
      if (tipo < 3 || (tipo > 10 && tipo < 16) || tipo > 21 || tipo == 9 || detras(i)) continue;
      float m = mascara(p, i) * (tipo == 16 ? 1.0 : libre), fuerza = capaA[i].y, fase = capaA[i].z;
      if (m < 0.004) continue;
      vec2 apoyo = capaB[i].xy, hacia = capaB[i].zw;
      if (tipo == 16) { vec2 d = vVista * HONDO * fuerza * m * holgura; q += d; r += d; }
      else if (tipo == 3) q = rotar(q, apoyo, 0.22 * fuerza * sin(fase) * m);
      else if (tipo == 4) { if (m > 0.5) q = rotar(q, apoyo, fase); }
      else if (tipo == 5) q = apoyo + (q - apoyo) / (1.0 + 0.3 * fuerza * (0.5 - 0.5 * cos(fase)) * m);
      else if (tipo == 6) q -= hacia * 0.12 * fuerza * sin(fase) * m;
      else if (tipo == 7) q += 0.02 * fuerza * m * vec2(sin(fase * 7.3) * cos(fase * 3.1), sin(fase * 5.9 + 1.0));
      else if (tipo == 8) q += 0.022 * fuerza * m * vec2(sin(fase + p.y * 30.0), 1.2 * sin(fase * 1.3 + p.x * 21.0));
      else if (tipo == 19) {
        // Todo se comprime hacia la base y el cielo se estira para cubrirlo: así no queda ningún hueco.
        float base = capaB[i].y, alto = 1.0 - base, u = clamp((q.y - base) / alto, 0.0, 1.0), k = 1.0 + 9.0 * capaC[i].x * m;
        q.y = q.y < base ? q.y : base + alto * u * k / (1.0 + u * (k - 1.0));
        // Al romper, la cresta se va hacia adelante y lo que cuelga de ella baja.
        float cae = capaC[i].y * m * u, punta = smoothstep(-0.4, 1.0, (p.x - apoyo.x) * capaB[i].z / capaB[i].w);
        q += cae * vec2(-0.07 * capaB[i].z * u, 0.13 * punta);
      }
      else if (tipo == 17) {
        // Olas que corren de lado; cerca de la orilla de arriba, que es lo lejano, son más chicas y juntas.
        float cerca = aguaCerca(p, i), y = p.y * aspect * mix(170.0, 62.0, cerca);
        if (cuantasOndas > 0) q += anillos(p).xy * 0.02 * m;
        q += fuerza * m * mix(0.25, 1.0, cerca) * vec2(0.013 * (sin(y - fase * 2.0 + 2.0 * sin(p.x * 7.0)) + 0.55 * sin(y * 2.3 + fase * 1.4 + p.x * 9.0)), 0.004 * sin(fase + p.x * 26.0));
      }
      // Parpadear: lo de arriba del ojo baja y lo cubre.
      else if (tipo == 10) q.y += 1.6 * capaA[i].w * fase * fuerza * m;
    }
    vec3 color = leer(q);
    // Lo que fluye va antes que las luces, para que no las tape.
    for (int i = 0; i < cuantas; i++) {
      int tipo = int(capaA[i].x);
      if ((tipo != 9 && tipo != 14 && tipo != 15) || detras(i)) continue;
      float m = mascara(r, i) * libre, fuerza = capaA[i].y;
      if (m < 0.004) continue;
      if (tipo == 15) {
        // Igual que lo demás que fluye: dos copias que se relevan. Las orillas van atrás del centro.
        float giro = capaA[i].z - 1.4 * length((r - capaB[i].xy) * vec2(1.0, aspect)), g1 = fract(giro), g2 = fract(giro + 0.5);
        float vuelta = 1.5 * fuerza * capaB[i].z * m;
        vec3 una = leer(rotar(q, capaB[i].xy, vuelta * (g1 - 0.5))), otra = leer(rotar(q, capaB[i].xy, vuelta * (g2 - 0.5)));
        color = mix(color, mix(una, otra, abs(2.0 * g1 - 1.0)), smoothstep(0.0, 0.35, m));
        continue;
      }
      // Dos copias desfasadas que se relevan: así fluye sin que se note el salto. En la pincelada cada
      // parte releva a su tiempo, para que el cuadro entero no parezca latir.
      float fase = capaA[i].z + (tipo == 14 ? 0.35 * sin(p.x * 11.0 + 1.7 * sin(p.y * 9.0)) : 0.0);
      float a = fract(fase), b = fract(fase + 0.5);
      vec2 paso = capaB[i].zw * 0.3 * fuerza;
      vec3 una = leer(tipo == 9 ? q - paso * (a - 0.5) : seguir(q, 0.11 * fuerza * (a - 0.5)));
      vec3 otra = leer(tipo == 9 ? q - paso * (b - 0.5) : seguir(q, 0.11 * fuerza * (b - 0.5)));
      color = mix(color, mix(una, otra, abs(2.0 * a - 1.0)), m);
    }
    vec3 cruda = color; // la pintura antes de que anochezca: es la que alumbran los focos
    for (int i = 0; i < cuantas; i++) {
      int tipo = int(capaA[i].x);
      if ((tipo != 1 && tipo != 17 && tipo != 22 && (tipo < 11 || tipo > 13)) || detras(i)) continue;
      float m = mascara(tipo == 1 ? p - capaB[i].zw : r, i) * (tipo == 22 ? 1.0 : libre), fuerza = capaA[i].y, fase = capaA[i].z;
      if (m < 0.004) continue;
      if (tipo == 22) {
        float prende = capaC[i].x * smoothstep(0.42, 0.72, dot(cruda, vec3(0.5, 0.45, 0.05)));
        color *= mix(vec3(1.0), vec3(0.13, 0.17, 0.34), fuerza * m * (1.0 - prende));
      }
      else if (tipo == 1) color *= 1.0 - 0.45 * m * min(1.0, fuerza * 4.0); // sombra de la figura que salió
      // Solo se enciende lo que ya es claro en la obra: la luz parece venir de ella.
      else if (tipo == 11) {
        float cual = texture(mascaras, vec3(r, float(i))).g, late = 0.55 + 0.45 * sin(fase);
        if (capaB[i].x > 1.5) { // una a una: cada zona se enciende en su turno y todas se apagan al final
          float prendida = smoothstep(0.72 * cual, 0.72 * cual + 0.05, capaB[i].y) * (1.0 - smoothstep(0.93, 1.0, capaB[i].y));
          color *= 1.0 - 0.72 * m * min(1.0, fuerza * 2.0) * (1.0 - prendida);
          late = prendida * (0.9 + 0.1 * sin(fase + cual * 40.0));
        } else if (capaB[i].x > 0.5) late = 0.5 + 0.5 * sin(fase * (0.6 + 0.8 * fract(cual * 7.3)) + cual * 40.0);
        color += capaC[i] * dot(color, vec3(0.4, 0.5, 0.1)) * m * fuerza * 1.8 * late;
      }
      else if (tipo == 17) {
        // Las crestas atrapan la luz: brilla lo que en la pintura ya es reflejo, y el agua oscura apenas.
        float cerca = aguaCerca(p, i), y = p.y * aspect * mix(210.0, 80.0, cerca);
        float cresta = pow(0.5 + 0.5 * sin(y - fase * 2.4 + 2.6 * sin(p.x * 17.0 + fase * 0.5) + 1.7 * sin(p.x * 47.0 + y * 0.37)), 3.0);
        float reflejo = smoothstep(0.28, 0.62, dot(color, vec3(0.45, 0.45, 0.1)));
        color *= 1.0 + m * fuerza * (0.1 * (cresta - 0.35) + reflejo * (1.5 * cresta - 0.45));
        color += capaC[i] * m * fuerza * reflejo * cresta * 0.3;
        if (cuantasOndas > 0) color += (capaC[i] * 0.55 + cruda * 1.2) * anillos(p).z * m;
      }
      else if (tipo == 12) {
        float a = fase * m * fuerza;
        vec3 eje = vec3(0.57735);
        color = mix(color, color * cos(a) + cross(eje, color) * sin(a) + eje * dot(eje, color) * (1.0 - cos(a)), m);
      }
      else if (tipo == 13) {
        float lugar = dot((p - capaB[i].xy) * vec2(1.0, aspect), capaB[i].zw * vec2(1.0, aspect)) / max(0.02, capaA[i].w * 2.0);
        float franja = 1.0 - smoothstep(0.0, 0.22, abs(lugar - (fract(fase) * 3.2 - 1.6)));
        color += capaC[i] * franja * m * fuerza * (0.25 + 0.75 * dot(color, vec3(0.33)));
      }
    }
    if (cuantosFocos > 0) {
      color += (cruda + 0.03) * alumbrar(r);
      // Lo muy iluminado se acerca al blanco sin llegar: así conserva su color y la pincelada.
      float tope = max(color.r, max(color.g, color.b));
      if (tope > 0.7) color *= (0.7 + 0.3 * (1.0 - exp((0.7 - tope) / 0.7))) / tope;
    }
    // El portal va al final: trae su propia luz y tapa lo que haya debajo.
    for (int i = 0; i < cuantas; i++) {
      if (int(capaA[i].x) != 30 || detras(i) || capaC[i].x < 0.001) continue;
      vec2 d = (p - capaB[i].xy) * vec2(1.0, aspect);
      float lejos = length(d) + 0.035 * sin(atan(d.y, d.x) * 7.0 + time * 2.0), frente = capaC[i].x * capaC[i].y;
      float dentro = 1.0 - smoothstep(frente - 0.16, frente, lejos), anillo = (lejos - frente + 0.05) / 0.045;
      color = mix(color, tunel(p, capaB[i].xy, capaA[i].z, capaC[i].z) + 0.16 * color, dentro * capaA[i].y * mascara(p, i));
      color += vec3(0.75, 0.6, 1.0) * exp(-anillo * anillo) * 1.3 * smoothstep(0.0, 0.1, capaC[i].x) * (1.0 - smoothstep(0.75, 1.0, capaC[i].x));
    }
    return color;
  }
  float luzDe(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
  // Qué parte ya se pintó. La brillantez de cada pincelada decide su turno: aparecen trazo por trazo.
  float pintado(vec2 p) {
    if (entrada.x < 0.5 || reveal > 0.999) return 1.0;
    float lejos = length((p - entrada.yz) * vec2(1.0, aspect)) / entrada.w;
    return smoothstep(0.0, 0.05, reveal * 1.5 - lejos - 0.42 * luzDe(leer(p)));
  }
  // Antes de la pintura se ve la tela con el dibujo a lápiz.
  vec3 conTela(vec3 color, vec2 p) {
    float ya = pintado(p);
    if (ya > 0.999) return color;
    vec2 e = vec2(0.003, 0.0);
    float raya = abs(luzDe(leer(p + e.xy)) - luzDe(leer(p - e.xy))) + abs(luzDe(leer(p + e.yx)) - luzDe(leer(p - e.yx)));
    vec3 tela = vec3(0.80, 0.75, 0.64) * (0.97 + 0.03 * sin(p.x * 900.0) * sin(p.y * 900.0 * aspect));
    return mix(tela * (1.0 - 0.55 * smoothstep(0.12, 0.5, raya)), color, ya);
  }
`;

// Hacia dónde queda quien mira, en las medidas de la obra.
const mirar = /* glsl */ `
  void mirar() { vec3 ojo = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vVista = clamp(ojo.xy / max(0.05, abs(ojo.z)), -0.8, 0.8) / vec2(1.0, aspect); }
`;

const lisaVertex = /* glsl */ `
  ${comun}
  ${mirar}
  varying vec2 vP;
  varying float vLuz;
  void main() {
    mirar();
    vP = area.xy + area.zw * uv;
    vec3 lugar = enCuadro(vP);
    lugar.z = 0.002 + altura(vP);
    // Al romper, la cresta de la ola se vuelca fuera del cuadro.
    for (int i = 0; i < cuantas; i++) if (int(capaA[i].x) == 19) lugar.z += 0.46 * capaC[i].y * mascara(vP, i) * smoothstep(0.35, 0.8, (vP.y - capaB[i].y) / (1.0 - capaB[i].y)) * orilla(vP);
    // La luz viene de arriba a la izquierda y se calcula con la pendiente del relieve.
    vec2 e = vec2(0.012, 0.0);
    vec2 pendiente = vec2(altura(vP + e.xy) - altura(vP - e.xy), altura(vP + e.yx) - altura(vP - e.yx)) / 0.024;
    vLuz = 1.0 + clamp(dot(pendiente, vec2(0.35, -0.35)), -0.35, 0.35);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(lugar, 1.0);
  }
`;
const lisaFragment = /* glsl */ `
  ${comun}
  ${pintar}
  varying vec2 vP;
  varying float vLuz;
  uniform vec2 rafaga;
  void main() {
    // Por donde pasa la ráfaga la pintura se aclara un momento.
    float cerca = (length((vP - entrada.yz) * vec2(1.0, aspect)) - rafaga.x) * 6.0;
    float paso = 1.0 + 0.3 * rafaga.y * exp(-cerca * cerca);
    gl_FragColor = vec4(conTela(pintarObra(vP), vP) * vLuz * paso, smoothstep(0.0, entrada.x > 0.5 ? 0.08 : 0.4, reveal) * tomar(vP).a);
  }
`;

// Figura recortada: varias copias apiladas hacen de grosor, y la de enfrente lleva la obra completa.
const recorteVertex = /* glsl */ `
  ${comun}
  ${mirar}
  attribute float rebanada; // 0 atrás, 1 al frente
  uniform float indice;
  uniform vec4 caja; // parte de la obra que ocupa la figura
  uniform vec4 pose; // distancia, inclinación x, inclinación y, grosor
  uniform vec2 arder; // cuánto ondula como llama, y en qué momento va
  varying vec2 vP;
  uniform float cuerpo; // 0 plana, 1 redonda
  uniform vec4 andar; // cuánto se movió de su lugar, tamaño, y hacia dónde mira (1 o -1)
  uniform vec4 vuelo; // flotando: cuánto se fue de lado y de alto, cuánto giró, tamaño
  uniform vec2 suelto; // qué tan libre va, y el vaivén de piernas y brazos
  uniform vec4 aire; // qué capa es el cabello (o -1), cuánto lo levanta el viento, en qué momento va
  varying float vFrente;
  varying vec2 vLado; // hacia dónde mira su superficie
  void main() {
    int i = int(indice);
    mirar();
    vP = caja.xy + caja.zw * uv;
    vec3 centro = enCuadro(capaB[i].xy);
    vec3 d = enCuadro(vP) - centro;
    d.z = altura(vP) - pose.w * (1.0 - rebanada);
    vLado = vec2(0.0);
    if (cuerpo > 0.0) {
      // Qué tan adentro de la figura está: mientras más lejos del borde, más sale.
      float adentro = 0.0;
      for (int k = 0; k < 8; k++) {
        float a = float(k) * 0.7854;
        vec2 rumbo = vec2(cos(a), sin(a));
        float hay = mascara(vP + rumbo * vec2(1.0, 1.0 / aspect) * (k % 2 == 0 ? 0.05 : 0.025), i);
        adentro += hay / 8.0;
        vLado -= rumbo * hay / 4.0;
      }
      d.z += rebanada * cuerpo * 0.11 * sqrt(adentro) * smoothstep(0.35, 1.0, adentro);
    }
    // La base queda quieta y la ola sube creciendo hasta la punta.
    float sube = clamp((vP.y - capaB[i].y) / max(0.01, 2.0 * capaA[i].w) + 0.5, 0.0, 1.0), crece = arder.x * sube * sube;
    d.x += crece * (sin(arder.y - sube * 4.5) + 0.4 * sin(arder.y * 1.7 - sube * 11.0));
    d.z += crece * 0.8 * cos(arder.y * 0.8 - sube * 3.5);
    if (aire.x >= 0.0 && aire.y > 0.0) {
      // El viento viene de abajo: levanta solo lo marcado como cabello, más en las puntas; el rostro no se mueve.
      float pelo = mascara(vP, int(aire.x)); pelo *= pelo * aire.y;
      d += pelo * vec3(sign(d.x) * (0.5 + 0.7 * sin(aire.z - vP.y * 26.0)) + 0.4 * sin(aire.z * 1.7 + vP.x * 21.0), 0.7 + 0.6 * sin(aire.z * 1.3 - vP.y * 19.0 + vP.x * 9.0), 1.2 + 1.2 * sin(aire.z * 0.9 + vP.x * 17.0)) * 0.032;
    }
    if (suelto.x > 0.0) {
      // Sin peso, piernas y brazos van a su propio ritmo.
      float abajo = 1.0 - smoothstep(0.0, 0.55, sube), brazo = smoothstep(0.12, 0.42, abs(d.x)) * smoothstep(0.35, 0.6, sube);
      d.x += suelto.x * 0.05 * abajo * abajo * sin(suelto.y);
      d.z += suelto.x * 0.10 * abajo * cos(suelto.y * 0.8);
      d.y += suelto.x * 0.05 * brazo * sin(suelto.y * 0.7 + sign(d.x));
      d.z += suelto.x * 0.06 * brazo * cos(suelto.y * 0.7);
    }
    float cx = cos(pose.y), sx = sin(pose.y), cy = cos(pose.z), sy = sin(pose.z);
    d = vec3(d.x, cx * d.y - sx * d.z, sx * d.y + cx * d.z);
    d = vec3(cy * d.x + sy * d.z, d.y, -sy * d.x + cy * d.z);
    // Al alejarse encoge desde los pies, que son los que pisan el suelo.
    float pies = -capaA[i].w * aspect;
    d.xy = vec2(d.x * andar.w, d.y - pies) * andar.z + vec2(0.0, pies) + andar.xy;
    if (suelto.x > 0.0) { float c = cos(vuelo.z), s = sin(vuelo.z); d.xy = vec2(c * d.x - s * d.y, s * d.x + c * d.y); d = d * vuelo.w + vec3(vuelo.xy, 0.0); }
    vFrente = rebanada;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(centro + d + vec3(0.0, 0.0, pose.x + 0.004), 1.0);
  }
`;
const recorteFragment = /* glsl */ `
  ${comun}
  ${pintar}
  varying vec2 vP;
  uniform float cuerpo, filo, corte, esconde;
  uniform vec4 vuelo;
  varying float vFrente;
  varying vec2 vLado;
  void main() {
    int i = int(indice);
    if (esconde > 0.5) discard;
    float m = mascara(vP, i);
    float alfa = vFrente > 0.99 ? smoothstep(0.3, 0.7, m) : step(0.5, m);
    // Por dentro las copias quedan tapadas por la de enfrente: solo hace falta su orilla.
    if (alfa < 0.02 || (vFrente < 0.99 && m > 0.995)) discard;
    alfa *= tomar(vP).a * pintado(vP);
    // Al salir se funde con el vapor donde la obra la corta.
    alfa *= mix(1.0, smoothstep(0.0, 0.07, vP.y), corte);
    if (alfa < 0.02) discard;
    // Del grosor solo asoma el canto: con el color de la obra basta. Calcularle todas las capas a cada
    // copia era casi todo el trabajo del cuadro, y en un teléfono se nota.
    if (vFrente < 0.99) { propio = vP; gl_FragColor = vec4(leer(vP) * (0.45 + 0.3 * vFrente), alfa * min(1.0, reveal * 2.0)); return; }
    // La sombra que esta capa deja en el cuadro no debe oscurecer a la propia figura.
    vec3 color = pintarObra(vP) / max(0.3, 1.0 - 0.45 * mascara(vP - capaB[i].zw, i) * orilla(vP) * min(1.0, capaA[i].y * 4.0));
    color *= 1.0 + cuerpo * clamp(dot(vLado, vec2(-0.6, 0.5) + vVista), -0.5, 0.7);
    if (filo > 0.0) {
      // El portal lo ilumina por detrás: brilla su contorno, más del lado de la luz aunque vaya girando.
      float c = cos(vuelo.z), s = sin(vuelo.z), canto = smoothstep(0.25, 0.95, length(vLado));
      vec2 mira = vec2(c * vLado.x - s * vLado.y, s * vLado.x + c * vLado.y);
      // El traje es casi negro: se le levantan las sombras para que se lea su volumen contra el túnel.
      color = mix(color, pow(max(color, 0.0), vec3(0.6)) * 1.15 + vec3(0.035, 0.035, 0.06), filo);
      color += capaC[i] * filo * (canto * (0.4 + 0.9 * max(0.0, dot(mira, vec2(-0.75, 0.65)))) + 0.05);
    }
    gl_FragColor = vec4(color, alfa * min(1.0, reveal * 2.0));
  }
`;

const particulaComun = /* glsl */ `
  attribute vec4 seed; // origen x, origen y, dos números al azar
  uniform float clase, fuerza, alcance, ritmo, tamano, propio, rumbo, avance, grupos, horizonte;
  uniform vec3 tinte;
  uniform sampler2D map;
  varying vec3 vColor;
  varying float vAlpha, vAzar, vVida;
  float vida() { return fract(time * ritmo * (0.6 + 0.8 * seed.w) + seed.z); }
  // Si la impresión recortó el origen, sale de la orilla más cercana y no del aire.
  vec2 origen() { return clamp(seed.xy, area.xy + 0.02, area.xy + area.zw - 0.02); }
  vec3 colorObra(vec2 p) { return texture2D(map, clamp(frame.xy + p * frame.zw, vec2(0.0, visibleRange.x), vec2(1.0, visibleRange.y))).rgb; }
`;

const spriteVertex = /* glsl */ `
  ${comun}
  ${particulaComun}
  varying vec2 vPunto;
  void main() {
    int c = int(clase);
    float t = vida(), fase = seed.w * 40.0, azar = fract(seed.w * 13.7);
    vec2 o = origen();
    vec3 base = enCuadro(o);
    base.z = altura(o) + 0.01;
    vec3 lugar = base;
    float grande = tamano * (0.45 + azar), alfa = 1.0, gira = 0.0;
    if (c == 1 || c == 8) { // burbujas y corazones suben hacia la persona
      lugar += vec3(0.05 * sin(time * 1.1 + fase), t * alcance, t * (0.2 + 1.2 * seed.w) * alcance);
      grande *= smoothstep(0.0, 0.12, t) * (c == 1 ? 1.0 + 0.5 * smoothstep(0.97, 1.0, t) : 1.0);
      alfa = 1.0 - smoothstep(c == 1 ? 0.97 : 0.7, 1.0, t);
      if (c == 8) gira = 0.3 * sin(time + fase);
    } else if (c == 2) { // las chispas se abren desde el centro
      lugar += vec3(base.xy * t * 1.2 * alcance, t * (0.6 + 1.8 * seed.w) * alcance);
      grande *= smoothstep(0.0, 0.12, t);
      alfa = (1.0 - t) * (0.6 + 0.4 * sin(time * 5.0 + fase));
    } else if (c == 3) {
      lugar += vec3(0.07 * t * sin(time * 0.8 + t * 7.0) + 0.06 * t, 0.9 * alcance * t, 0.05 + 0.5 * alcance * t);
      grande = tamano * (0.7 + 4.0 * t);
      alfa = 0.3 * smoothstep(0.0, 0.12, t) * (1.0 - t);
    } else if (c == 4) {
      lugar += vec3(0.03 * sin(time * 6.0 + fase) * t, t * alcance * (0.4 + 0.6 * azar), 0.02 + 0.25 * alcance * t);
      grande *= 1.7 * smoothstep(0.0, 0.1, t) * (1.0 - 0.8 * t);
      alfa = 0.75 * (1.0 - t);
    } else if (c == 5 || c == 6 || c == 7) { // caen por delante del cuadro
      float lluvia = c == 6 ? 1.0 : 0.0;
      float alto = area.w * aspect;
      lugar.y = enCuadro(area.xy + area.zw).y + 0.1 - t * (alto + 0.2);
      lugar.x += (1.0 - lluvia) * 0.05 * sin(time * 0.9 + fase);
      lugar.z = 0.04 + seed.w * alcance;
      alfa = smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.9, 1.0, t)) * mix(0.95, 0.6, lluvia);
      if (c == 7) gira = time * (0.6 + seed.w) + fase;
    } else if (c == 11) { // sale en su dirección, sube en arco y cae
      float abre = rumbo + (azar - 0.5) * 1.3;
      vec2 tiro = vec2(cos(abre), sin(abre)) * (0.35 + 0.65 * fract(seed.w * 7.7)) * alcance;
      lugar += vec3(tiro * t - vec2(0.0, 0.9 * alcance * t * t), t * (0.2 + seed.w) * alcance);
      grande *= smoothstep(0.0, 0.08, t) * (1.0 - 0.5 * t);
      alfa = 1.0 - smoothstep(0.55, 1.0, t);
    } else if (c == 12) { // las chispas de un mismo cohete nacen y estallan juntas
      float cohete = floor(float(gl_InstanceID) / float(${POR_COHETE}));
      t = fract(time * ritmo * 0.8 + cohete * 0.381);
      float giro = seed.w * 6.2832, polo = 2.0 * fract(seed.z * 91.7) - 1.0, radio = sqrt(1.0 - polo * polo);
      // Abre de golpe, se frena con el aire y luego cae.
      float abierto = (1.0 - exp(-5.0 * t)) * 0.42 * alcance;
      lugar += vec3(cos(giro) * radio, sin(giro) * radio, 0.9 + polo) * abierto;
      lugar.y -= 0.55 * alcance * t * t;
      grande *= smoothstep(0.0, 0.02, t) * (1.0 - 0.6 * t);
      alfa = (1.0 - smoothstep(0.5, 1.0, t)) * (0.75 + 0.25 * sin(time * 17.0 + fase));
    } else if (c == 14) { // estrella fugaz: cada punto de la estela va un poco atrás del anterior
      float cola = float(gl_InstanceID % ${ESTELA}) / ${ESTELA}.0, a = avance * (1.0 + 0.5 * (grupos - 1.0)) - 0.5 * float(gl_InstanceID / ${ESTELA});
      t = max(0.0, a * 1.15 - 0.3 * cola);
      lugar += vec3(cos(rumbo), sin(rumbo), 0.0) * t * alcance * 1.2;
      lugar.y -= 0.1 * t * t * alcance;
      lugar.z += 0.03 + 0.3 * alcance * sin(3.14159 * min(1.0, t));
      grande = tamano * (cola == 0.0 ? 1.7 : 0.75 * (1.0 - 0.85 * cola));
      alfa = pow(1.0 - cola, 1.6) * smoothstep(0.0, 0.12, a) * (1.0 - smoothstep(0.8, 1.1, a));
    } else if (c == 20) { // la ola rompe: cada gota sale un poco después que la anterior, en arco y hacia la persona
      t = clamp(avance * 1.5 - 0.5 * seed.z, 0.0, 1.0);
      float abre = rumbo + (azar - 0.5) * 2.4, brio = 0.3 + 0.7 * fract(seed.w * 7.7);
      lugar += vec3(vec2(cos(abre), sin(abre)) * brio * alcance * t * 0.9, brio * alcance * 1.3 * t);
      lugar.y -= 1.1 * alcance * t * t;
      grande *= (0.35 + 1.5 * pow(fract(seed.w * 31.3), 5.0)) * smoothstep(0.0, 0.06, t) * (1.0 - 0.4 * t); // muchas chicas y pocas grandes
      alfa = step(0.001, t) * (1.0 - smoothstep(0.75, 1.0, t));
    } else if (c == 24) { // se desprende, viene hacia la persona y cae en su propio reflejo
      float cola = float(gl_InstanceID % ${PUNTOS_ASTRO}) / ${PUNTOS_ASTRO}.0;
      float s = (avance - ${TURNO_ASTRO} * seed.z) / ${1 - TURNO_ASTRO}, v = clamp(s - 0.16 * cola * smoothstep(0.0, 0.3, s), 0.0, 1.0);
      vec2 hasta = vec2(o.x, horizonte - (o.y - horizonte) * 0.4);
      lugar = enCuadro(vec2(o.x + 0.05 * sin(3.14159 * v) * sin(seed.z * 40.0), mix(o.y, hasta.y, v * v) + 0.05 * sin(3.14159 * min(1.0, v * 1.6))));
      lugar.z = 0.03 + alcance * 0.75 * sin(3.14159 * v);
      float late = 0.9 + 0.1 * sin(time * 14.0 + seed.z * 30.0);
      grande = tamano * (cola == 0.0 ? 2.1 * late : 1.0 * (1.0 - 0.8 * cola));
      alfa = step(0.0, s) * step(v, 0.999) * smoothstep(0.0, 0.08, s) * (cola == 0.0 ? 1.0 : 0.8 * pow(1.0 - cola, 1.3));
      gira = time * 0.7 + seed.z * 9.0;
      t = cola;
    } else if (c == 28) { // da dos vueltas alrededor del cuadro, pasa frente a la persona y vuelve a su lugar
      float cola = float(gl_InstanceID % ${PUNTOS_ASTRO}) / ${PUNTOS_ASTRO}.0, a = clamp(avance - 0.034 * cola, 0.0, 1.0);
      float fuera = smoothstep(0.0, 0.24, a - 0.08 * seed.z) * (1.0 - smoothstep(0.74, 1.0, a + 0.08 * seed.z));
      float giro = rumbo * 6.2832 * (2.0 * smoothstep(0.0, 1.0, a) + seed.z) + 1.57, abre = 0.82 + 0.3 * fract(seed.z * 7.3);
      vec3 vuelta = vec3(cos(giro) * 0.62 * abre, (0.12 + 0.3 * sin(giro * 2.0 + seed.z * 20.0) + 0.5 * (fract(seed.z * 3.7) - 0.5)) * aspect, alcance * (0.16 + 0.42 * (1.0 + sin(giro)) * abre));
      lugar = mix(base, vuelta, fuera);
      grande = tamano * (cola == 0.0 ? 1.9 + 0.2 * sin(time * 11.0 + seed.z * 30.0) : 1.25 * (1.0 - 0.8 * cola));
      alfa = smoothstep(0.0, 0.04, a) * (1.0 - smoothstep(0.96, 1.0, a)) * (cola == 0.0 ? 1.0 : 0.75 * pow(1.0 - cola, 1.3) * smoothstep(0.0, 0.3, fuera));
      gira = time * 0.7 + seed.z * 9.0;
      t = cola;
    } else if (c == 25) { // farol de papel: sale del agua, sube despacio y se va por fuera del marco
      t = clamp(avance * 1.35 - 0.45 * seed.z, 0.0, 1.0);
      float sube = t * (0.55 + 0.45 * t);
      lugar += vec3(0.05 * sin(time * 0.7 + fase) * t + (o.x - 0.5) * 0.35 * t * alcance, sube * alcance * (0.75 + 0.5 * azar), 0.02 + sube * alcance * (0.08 + 0.75 * seed.w * seed.w));
      grande = tamano * (0.75 + 0.7 * azar) * smoothstep(0.0, 0.14, t);
      alfa = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.84, 1.0, t)) * (0.88 + 0.12 * sin(time * 7.0 + fase));
      gira = 0.13 * sin(time * 0.9 + fase);
    } else if (c == 26) {
      lugar += vec3(0.07 * sin(time * 0.6 + fase) + 0.04 * sin(time * 1.3 + fase * 2.0), 0.35 * alcance * t + 0.04 * sin(time * 0.9 + fase), 0.03 + t * alcance * (0.15 + 0.7 * seed.w));
      grande *= 0.8 + 0.4 * sin(time * 2.0 + fase);
      alfa = smoothstep(0.0, 0.15, t) * (1.0 - smoothstep(0.75, 1.0, t)) * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(time * 2.3 + fase), 2.0));
    } else if (c == 21) {
      lugar += vec3(0.03 * sin(time * 0.8 + fase) * t, -0.7 * alcance * t, 0.02 + 0.25 * seed.w * alcance);
      alfa = smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(0.85, 1.0, t));
    } else if (c == 15) { // la estrella que se toca: un estallido, una sola vez
      t = avance;
      float giro = seed.w * 6.2832, polo = 2.0 * fract(seed.z * 91.7) - 1.0, radio = sqrt(1.0 - polo * polo);
      float abierto = (1.0 - exp(-4.5 * t)) * alcance * (0.35 + 0.65 * azar);
      lugar += vec3(cos(giro) * radio, sin(giro) * radio, 0.9 + polo) * abierto;
      lugar.y -= 0.5 * alcance * t * t;
      grande *= smoothstep(0.0, 0.03, t) * (1.0 - 0.7 * t);
      alfa = (1.0 - smoothstep(0.55, 1.0, t)) * (0.8 + 0.2 * sin(time * 19.0 + fase));
    } else if (c == 13) { // cruza medio conjunto en arco, hacia el cuadro que le toca
      float ida = smoothstep(0.0, 1.0, t);
      vec2 llegada = vec2(fract(o.x + 0.5), clamp(o.y + (azar - 0.5) * 0.5, 0.1, 0.9));
      lugar = mix(base, enCuadro(llegada), ida);
      lugar.z = base.z + sin(3.14159 * ida) * (0.3 + seed.w) * alcance * 0.6;
      lugar.y += sin(3.14159 * ida) * (azar - 0.3) * alcance * 0.5;
      alfa = smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.88, 1.0, t));
    } else { // estrellas
      lugar.z += seed.w * alcance;
      alfa = pow(sin(t * 3.14159), 3.0);
      grande *= 0.6 + 0.6 * alfa;
      gira = 0.3 * sin(fase);
    }
    vPunto = position.xy * 2.0;
    vec2 esquina = vPunto * (c == 6 ? vec2(0.12, 1.4) : vec2(1.0));
    esquina = mat2(cos(gira), sin(gira), -sin(gira), cos(gira)) * esquina;
    // El pétalo se ve de canto al girar.
    if (c == 7) esquina.x *= 0.35 + 0.65 * abs(cos(time * 1.7 + fase));
    vAzar = seed.w;
    vVida = t;
    vColor = propio > 0.5 ? tinte : colorObra(o);
    vAlpha = alfa * fuerza * reveal;
    vec4 vista = modelViewMatrix * vec4(lugar, 1.0);
    // La matriz trae la escala del cuadro; se usa para que el tamaño sea relativo a él.
    vista.xy += esquina * grande * length(modelViewMatrix[0].xyz);
    gl_Position = projectionMatrix * vista;
  }
`;
const spriteFragment = /* glsl */ `
  uniform float clase, time, propio;
  varying vec2 vPunto;
  varying vec3 vColor;
  varying float vAlpha, vAzar, vVida;
  void main() {
    int c = int(clase);
    float r = length(vPunto), forma = 0.0;
    vec3 color = vColor;
    if (c == 1) {
      float borde = smoothstep(0.55, 0.96, r) * (1.0 - smoothstep(0.96, 1.0, r));
      float giro = atan(vPunto.y, vPunto.x) + time * 0.6 + vAzar * 6.0;
      vec3 iris = 0.72 + 0.28 * cos(giro * 2.0 + vec3(0.0, 2.1, 4.2));
      float brillo = 1.0 - smoothstep(0.08, 0.2, length(vPunto - vec2(-0.42, 0.45)));
      color = mix(iris, vec3(1.0), brillo);
      forma = r > 1.0 ? 0.0 : min(0.08 + 0.75 * borde + brillo, 1.0);
    } else if (c == 24 || c == 28) {
      // Cabeza con rayos cortos como los pinta Van Gogh; la estela es luz sola.
      float a = atan(vPunto.y, vPunto.x), rayo = vVida == 0.0 ? 0.72 + 0.28 * smoothstep(-0.6, 0.6, sin(a * 13.0 + 3.0 * r)) * smoothstep(0.2, 0.6, r) : 0.8;
      forma = min(1.0, pow(max(0.0, 1.0 - r), vVida == 0.0 ? 1.7 : 1.7) * rayo * 1.8);
      color = mix(color, vec3(1.0, 1.0, 0.93), smoothstep(0.55, 0.15, r));
    } else if (c == 25) {
      // El papel ocupa el centro; alrededor, su resplandor.
      vec2 p = vPunto * vec2(2.5, 2.1);
      float ancho = 0.72 + 0.2 * smoothstep(-1.0, 0.6, p.y) - 0.3 * smoothstep(0.6, 1.0, p.y);
      float papel = smoothstep(ancho, ancho - 0.1, abs(p.x)) * smoothstep(1.0, 0.92, abs(p.y));
      float llama = exp(-1.15 * dot(p - vec2(0.0, -0.75), (p - vec2(0.0, -0.75)) * vec2(1.4, 0.5)));
      vec3 cuerpo = mix(color * vec3(1.0, 0.7, 0.5), vec3(1.0, 0.93, 0.62), llama) * (1.0 - 0.18 * smoothstep(0.9, 1.0, abs(sin(p.x / ancho * 4.2))));
      float brillo = pow(max(0.0, 1.0 - r), 1.5) * 0.8;
      color = mix(color, cuerpo, papel);
      forma = max(papel * 0.96, brillo);
    } else if (c >= 20 && c < 24) { // como en el grabado: punto plano, un poco irregular y con su línea de tinta
      float orilla = r + 0.04 * sin(3.0 * atan(vPunto.y, vPunto.x) + vAzar * 30.0);
      forma = 1.0 - smoothstep(0.82, 0.92, orilla);
      color = mix(color, vec3(0.13, 0.24, 0.40), 0.6 * smoothstep(0.68, 0.8, orilla));
    } else if (c == 2 || c >= 13) {
      // Núcleo claro con halo del color de la obra en ese punto.
      forma = pow(max(0.0, 1.0 - r), 1.6);
      if (propio < 0.5) color = color / max(0.25, max(color.r, max(color.g, color.b)));
      color = mix(color, vec3(1.0), smoothstep(0.5, 1.0, forma));
    } else if (c == 12) {
      forma = pow(max(0.0, 1.0 - r), 1.5);
      color = mix(color, vec3(1.0, 0.97, 0.85), max(smoothstep(0.55, 1.0, forma), 1.0 - smoothstep(0.0, 0.12, vVida)));
    } else if (c == 4) {
      forma = 1.0 - smoothstep(0.1, 1.0, r);
      color = mix(vec3(1.0, 0.92, 0.45), vec3(0.95, 0.2, 0.03), smoothstep(0.0, 0.75, vVida + 0.4 * r));
    } else if (c == 7) {
      vec2 p = vPunto * vec2(1.5, 1.0);
      forma = 1.0 - smoothstep(0.85, 1.0, length(p) + 0.35 * max(0.0, p.y));
      color *= 0.8 + 0.25 * vPunto.y;
    } else if (c == 8) {
      vec2 p = vPunto * 1.15 + vec2(0.0, -0.1);
      float d = p.x * p.x + p.y * p.y - 0.5;
      forma = 1.0 - smoothstep(-0.02, 0.03, d * d * d - p.x * p.x * p.y * p.y * p.y);
      color += 0.25 * (1.0 - smoothstep(0.0, 0.35, length(vPunto - vec2(-0.35, 0.4))));
    } else if (c == 9) {
      forma = clamp(0.05 / max(0.001, abs(vPunto.x * vPunto.y) * 6.0 + r * r * 0.25), 0.0, 1.0) * (1.0 - smoothstep(0.5, 1.0, r));
      color = mix(color, vec3(1.0), smoothstep(0.6, 0.0, r));
    } else {
      forma = 1.0 - smoothstep(c == 6 ? 0.6 : 0.2, 1.0, r);
    }
    if (forma * vAlpha < 0.004) discard;
    gl_FragColor = vec4(color, forma * vAlpha);
  }
`;

// ---------- efecto ----------

const APOYOS = { abajo: [0, -1], arriba: [0, 1], centro: [0, 0], izquierda: [-1, 0], derecha: [1, 0] };
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Los rayos de una capa en el segundo t: cuánto brilla cada uno, cuánto ha crecido y qué quiebre tiene.
const rayosDe = (capa, t, duracion) => {
  const n = Math.min(MAX_RAYOS, capa.formas.length), libre = Math.max(0, (capa.fin ?? duracion) - capa.inicio - SEGUNDOS_RAYO);
  return Array.from({ length: n }, (_, k) => {
    const s = t - capa.inicio - (libre * k) / Math.max(1, n - 1);
    if (s < 0 || s > SEGUNDOS_RAYO) return { brillo: 0, crece: 0, forma: 0 };
    const vez = DESCARGAS.filter(([cuando]) => s >= cuando).length - 1, [cuando, fuerza, apaga] = DESCARGAS[vez];
    return { brillo: fuerza * Math.exp(-(s - cuando) * apaga) * 1.6 * (1 - suave(SEGUNDOS_RAYO - 0.15, SEGUNDOS_RAYO, s)), crece: vez ? 2 : Math.min(2, 0.15 + s * 16), forma: k * 31 + vez * 7 };
  });
};
// Por dónde va una figura que flota en el segundo t: se suelta, cruza frente al cuadro, se sale por un lado,
// da una vuelta completa sin prisa y vuelve justo a su lugar.
const PUNTOS_RASTRO = 24;
const vueloDe = (capa, t, duracion) => {
  const u = Math.min(1, Math.max(0, (t / duracion - 0.1) / 0.84)), libre = suave(0, 0.16, u) * (1 - suave(0.84, 1, u)), k = (capa.params.flota / 100) * libre, w = 2 * Math.PI * u;
  // Con dirección no da la vuelta: sube de pie, como sobre una tabla, por encima del marco, y se ladea en cada curva.
  if (capa.params.direccion) {
    const arriba = Math.sin(Math.PI * u) ** 2, rumbo = (capa.params.direccion * Math.PI) / 180;
    return { libre, x: k * (0.6 * Math.cos(rumbo) * arriba - 0.34 * Math.sin(w)), y: k * (0.56 * Math.sin(rumbo) * arriba + 0.05 * Math.sin(w * 3)), z: k * (0.34 + 0.26 * Math.sin(w * 1.5)), giro: k * (0.34 * Math.cos(w) + 0.07 * Math.sin(w * 4)), escala: 1 + 0.12 * k };
  }
  return {
    libre, x: k * (-0.42 * Math.sin(w) - 0.1), y: k * (0.2 * Math.sin(w * 2 - 0.6) + 0.1), z: k * (0.42 + 0.3 * Math.sin(w - 1.2)),
    giro: (capa.params.flota / 100) * (0.4 * Math.sin(w * 1.5) * libre + 2 * Math.PI * suave(0.3, 0.8, u)), escala: 1 - 0.2 * k,
  };
};
export const vecesPorSegundo = (velocidad) => 0.05 * 2 ** (velocidad / 20);

export function crearEfecto({ piece, image, video, animacion }) {
  const mapa = video ? new THREE.VideoTexture(video) : new THREE.Texture(image);
  if (!video) mapa.needsUpdate = true;
  const anchoM = LADO_MASCARA, altoM = Math.min(320, Math.round(LADO_MASCARA * piece.aspect));
  const mascaras = new THREE.DataArrayTexture(new Uint8Array(anchoM * altoM * MAX_ZONAS * 2), anchoM, altoM, MAX_ZONAS);
  Object.assign(mascaras, { format: THREE.RGFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1 });

  const vectores = (Clase) => Array.from({ length: MAX_ZONAS }, () => new Clase());
  const uniforms = {
    map: { value: mapa },
    mascaras: { value: mascaras },
    alturas: { value: null },
    trazos: { value: null },
    fondo: { value: null },
    pasta: { value: null },
    rafaga: { value: new THREE.Vector2(0, 0) },
    oleo: { value: 0 },
    hayFondo: { value: 0 },
    hueco: { value: 1 },
    indice: { value: 0 },
    entrada: { value: new THREE.Vector4(0, 0.5, 0.5, 1) },
    cuantas: { value: 0 },
    capaA: { value: vectores(THREE.Vector4) },
    capaB: { value: vectores(THREE.Vector4) },
    capaC: { value: vectores(THREE.Vector3) },
    aspect: { value: piece.aspect },
    area: { value: new THREE.Vector4(0, 0, 1, 1) },
    frame: { value: new THREE.Vector4(0, 0, 1, 1) },
    visibleRange: { value: new THREE.Vector2(...((video && piece.videoVisibleRange) || [0, 1])) },
    grid: { value: new THREE.Vector2(1, 1) },
    time: { value: 0 },
    reveal: { value: 0 },
    relieve: { value: 0 },
    focos: { value: Array.from({ length: MAX_FOCOS }, () => new THREE.Vector4(0, 0, 1, 0)) },
    focoColor: { value: Array.from({ length: MAX_FOCOS }, () => new THREE.Vector3()) },
    cuantosFocos: { value: 0 },
    ondas: { value: Array.from({ length: MAX_ONDAS }, () => new THREE.Vector4()) },
    cuantasOndas: { value: 0 },
    movimiento: { value: 0 },
  };
  const material = (vertexShader, fragmentShader, extra, propios) =>
    new THREE.ShaderMaterial({ uniforms: { ...uniforms, ...propios }, vertexShader, fragmentShader, ...extra });
  const instanciar = (base, nombre, datos, tamano) => {
    const geometria = new THREE.InstancedBufferGeometry();
    geometria.index = base.index;
    for (const atributo of ["position", "normal", "uv"]) geometria.setAttribute(atributo, base.attributes[atributo]);
    geometria.setAttribute(nombre, new THREE.InstancedBufferAttribute(datos, tamano));
    geometria.instanceCount = datos.length / tamano;
    return geometria;
  };

  const object = new THREE.Group();
  const agregar = (malla) => {
    // Los shaders mueven los vértices, así que Three.js no puede calcular bien si están en pantalla.
    malla.frustumCulled = false;
    object.add(malla);
    return malla;
  };
  const tirar = (malla) => { object.remove(malla); malla.traverse((m) => { m.geometry.dispose(); m.material.dispose(); }); };

  const lisa = agregar(new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 90, 140), material(lisaVertex, lisaFragment, { transparent: true })));
  // Un solo tipo de muro: el que ya se llamaba "bloques", ahora con piezas de verdad.
  const muro = agregar(crearMuro({ material, comun, mirar, pintar }));
  const recortes = new Map(); // id de capa → figura que salió
  const halos = new Map(); // id de capa → anillos de luz frente al cuadro
  const emisores = new Map(); // id de capa → partículas
  const estallidos = []; // estrellas recién tocadas
  const toques = []; // dedos sobre el agua o la luz: { x, y, onda, color, nace }

  let actual = null, zonas = [], andando = false, enConjunto = false, nivelConjunto = 0, calidad = "plena";

  const armarMuro = () => {
    const { z: ancho, w: alto } = uniforms.area.value;
    // Las columnas siguen la proporción para que los botones queden cuadrados.
    const columnas = Math.max(1, Math.round((FILAS_PIEZAS * ancho) / (alto * piece.aspect)));
    uniforms.grid.value.set(columnas, FILAS_PIEZAS);
    muro.armar(columnas, FILAS_PIEZAS, image, uniforms.area.value);
  };

  const crearRecorte = (grosor) => {
    // Una figura casi plana no necesita tantas copias, y si es grande cada una repasa medio cuadro.
    const cuantas = Math.min(REBANADAS[calidad], grosor > 12 ? 99 : 4), rebanadas = Float32Array.from({ length: cuantas }, (_, i) => i / (cuantas - 1));
    const malla = agregar(new THREE.Mesh(
      instanciar(new THREE.PlaneGeometry(1, 1, 24, 48), "rebanada", rebanadas, 1),
      material(recorteVertex, recorteFragment, { transparent: true, side: THREE.DoubleSide }, { indice: { value: 0 }, hueco: { value: 0 }, aire: { value: new THREE.Vector4(-1, 0, 0, 0) }, corte: { value: 0 }, esconde: { value: 0 }, pose: { value: new THREE.Vector4() }, arder: { value: new THREE.Vector2() }, cuerpo: { value: 0 }, andar: { value: new THREE.Vector4(0, 0, 1, 1) }, vuelo: { value: new THREE.Vector4(0, 0, 0, 1) }, suelto: { value: new THREE.Vector2() }, filo: { value: 0 }, caja: { value: new THREE.Vector4(0, 0, 1, 1) } })
    ));
    malla.renderOrder = 1;
    return malla;
  };
  const crearEmisor = (codigo) => {
    const semillas = new Float32Array(MAX_PARTICULAS * 4).map(() => Math.random());
    // Vidas repartidas parejo: con azar puro el humo sale a borbotones.
    for (let i = 0; i < MAX_PARTICULAS; i++) semillas[i * 4 + 2] = (i * 0.61803) % 1;
    const propios = Object.fromEntries(["fuerza", "alcance", "ritmo", "tamano", "propio", "rumbo", "avance", "grupos", "horizonte"].map((n) => [n, { value: 0 }]));
    Object.assign(propios, { clase: { value: codigo }, tinte: { value: new THREE.Vector3(1, 1, 1) } });
    if (codigo === TIPOS.pinceladas.codigo || codigo === TIPOS.espiral.codigo) {
      const espiral = codigo === TIPOS.espiral.codigo;
      if (espiral) Object.assign(propios, { centro: { value: new THREE.Vector4() }, sentido: { value: 1 } });
      return agregar(crearPinceladas({ material, comun, mirar, propios, espiral }));
    }
    if (codigo === TIPOS.guirnalda.codigo) return agregar(crearGuirnalda({ material, comun, mirar, propios }));
    if (codigo === TIPOS.rayos.codigo) return agregar(crearRayos({ material, comun, propios }));
    if (DE_GLAMOUR.some((n) => TIPOS[n].codigo === codigo)) return agregar(crearGlamour({ material, comun, propios, codigo, semillas }));
    if (DE_AIRE.some((n) => TIPOS[n].codigo === codigo)) return agregar(crearAire({ material, comun, propios, codigo, semillas }));
    if (DE_JUEGO.some((n) => TIPOS[n].codigo === codigo)) return agregar(crearJuego({ material, comun, propios, codigo, semillas, aspecto: piece.aspect }));
    if (DE_GRAFITI.some((n) => TIPOS[n].codigo === codigo)) return agregar(crearGrafiti({ material, comun, propios, codigo, aspecto: piece.aspect }));
    if (DE_LUJO.some((n) => TIPOS[n].codigo === codigo)) return agregar(crearLujo({ material, comun, propios, codigo }));
    if (DE_CANTINA.some((n) => TIPOS[n].codigo === codigo)) return agregar(crearCantina({ material, comun, propios, codigo, aspecto: piece.aspect }));
    if (DE_BOLSA.some((n) => TIPOS[n].codigo === codigo)) return agregar(crearBolsa({ material, comun, propios, codigo, aspecto: piece.aspect }));
    if (DE_ABISMO.some((n) => TIPOS[n].codigo === codigo)) return agregar(crearAbismo({ material, comun, propios, codigo }));
    if (DE_TINTA.some((n) => TIPOS[n].codigo === codigo)) return agregar(crearTinta({ material, comun, propios, codigo }));
    if (DE_FILO.some((n) => TIPOS[n].codigo === codigo)) return agregar(crearFilo({ material, comun, propios, codigo }));
    if (DE_COHETES.some((n) => TIPOS[n].codigo === codigo)) return agregar(crearCohetes({ material, comun, propios, codigo }));
    if (DE_BANO.some((n) => TIPOS[n].codigo === codigo)) return agregar(crearBano({ material, comun, propios, codigo }));
    if (DE_CIELO.some((n) => TIPOS[n].codigo === codigo)) return agregar(crearCielo({ material, comun, propios, codigo }));
    if (DE_FIESTA.some((n) => TIPOS[n].codigo === codigo)) return agregar(crearFiesta({ material, comun, propios, codigo, semillas }));
    if (CON_CENTRO.includes(codigo)) return agregar(crearEspacio({ material, comun, propios, codigo, semillas }));
    const malla = agregar(codigo === TIPOS.bloques.codigo
      ? new THREE.Mesh(geometriaSuelta(semillas), material(sueltaVertex(comun, particulaComun), sueltaFragment, {}, propios))
      // Son translúcidas: si escribieran profundidad se recortarían unas a otras.
      : new THREE.Mesh(instanciar(new THREE.PlaneGeometry(1, 1), "seed", semillas, 4), material(spriteVertex, spriteFragment, { transparent: true, depthWrite: false }, propios)));
    malla.renderOrder = 2;
    return malla;
  };
  // Reparte los nacimientos dentro de la zona marcada, probando puntos al azar contra su máscara.
  const sembrar = (malla, formas, codigo) => {
    const atributo = malla.geometry.attributes.seed;
    if (codigo === TIPOS.bloque.codigo) { formas[0]?.puntos?.slice(0, 4).forEach(([x, y], k) => malla.material.uniforms.cara.value[k].set(x, y)); return; }
    if ([TIPOS.letras.codigo, TIPOS.velas.codigo].includes(codigo)) return malla.formar(formas);
    // Cada ojo pintado da su lugar, su medio alto y hacia dónde se ladea (de su primer punto al que queda enfrente).
    if ([TIPOS.ojos.codigo, TIPOS.coronaoro.codigo].includes(codigo)) {
      if (!formas.length) return malla.material.uniforms.ojos.value.forEach((v) => v.set(0, 0, 0, 0));
      malla.material.uniforms.ojos.value.forEach((v, k) => {
        const f = formas[k % Math.max(1, formas.length)], c = medirFormas(f ? [f] : []), p = f?.puntos, [a, b] = p ? [p[0], p[Math.floor(p.length / 2)]] : [[c.x, c.y + c.ry], [c.x, c.y - c.ry]], dx = a[0] - b[0], dy = (a[1] - b[1]) * piece.aspect;
        v.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(dx, dy) / 2.45, Math.atan2(-dx, dy));
      });
      return;
    }
    if (codigo === TIPOS.mira.codigo) { const c = medirFormas(formas); if (formas.length) malla.material.uniforms.visor.value.set(c.x, c.y, 0); return; }
    if ([TIPOS.monedas.codigo, TIPOS.engranes.codigo].includes(codigo) || [...DE_ABISMO, ...DE_TINTA, ...DE_FILO, ...DE_CIELO, ...DE_BANO, ...DE_COHETES, ...DE_LUJO, ...DE_CANTINA, ...DE_BOLSA, ...DE_GRAFITI].some((n) => TIPOS[n].codigo === codigo)) return;
    if (CON_CENTRO.includes(codigo)) { const c = medirFormas(formas); malla.material.uniforms.centro.value.set(c.x, c.y, c.rx, 0); malla.material.uniforms.muestras?.value.forEach((v, k) => { const d = medirFormas(formas.length ? [formas[k % formas.length]] : []); v.set(d.x, d.y, d.rx, d.ry); }); return; }
    if (codigo === TIPOS.guirnalda.codigo || codigo === TIPOS.rayos.codigo) return malla.tender(formas.map((f) => medirFormas([f])));
    if (codigo === TIPOS.astros.codigo || codigo === TIPOS.ronda.codigo) {
      const lista = astrosDe(formas);
      for (let i = 0; i < atributo.count; i++) { const a = lista[Math.floor(i / PUNTOS_ASTRO) % lista.length] ?? { x: -9, y: -9, turno: 0 }; // sin figuras no hay qué soltar
        atributo.setXYZ(i, a.x, a.y, a.turno); }
      atributo.needsUpdate = true;
      return;
    }
    const caja = medirFormas(formas), dentro = pintarMascara(formas, anchoM, altoM, 0);
    for (let i = 0; i < atributo.count; i++) {
      let x = caja.x, y = caja.y;
      if (i % ({ [TIPOS.cohetes.codigo]: POR_COHETE, [TIPOS.fugaz.codigo]: ESTELA }[codigo] ?? 1)) {
        atributo.setXY(i, atributo.getX(i - 1), atributo.getY(i - 1));
        continue;
      }
      for (let intento = 0; intento < 40; intento++) {
        const px = caja.x + (Math.random() * 2 - 1) * caja.rx, py = caja.y + (Math.random() * 2 - 1) * caja.ry;
        const celda = Math.floor(py * altoM) * anchoM + Math.floor(px * anchoM);
        if (px >= 0 && px < 1 && py >= 0 && py < 1 && dentro[celda] > 127) { x = px; y = py; break; }
      }
      atributo.setXY(i, x, y);
    }
    atributo.needsUpdate = true;
  };

  const ponerColor = (vector, hex) => { const n = parseInt((hex ?? "#ffffff").slice(1), 16); vector.set((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
  // Cuánto se nota una capa en este momento del ciclo.
  const presencia = (capa, t) => (capa.conjunto ? suave(0, 1, nivelConjunto) : 1) * enHorario(capa, t);
  const enHorario = (capa, t) => {
    const fin = capa.fin ?? actual.duracion;
    if (capa.inicio <= 0 && fin >= actual.duracion) return 1;
    return suave(capa.inicio, capa.inicio + DESVANECE, t) * (1 - suave(fin - DESVANECE, fin, t));
  };

  // Caen salteadas, no de izquierda a derecha.
  const astrosDe = (formas) => formas.slice(0, MAX_PARTICULAS / PUNTOS_ASTRO).map((f, k, l) => ({ ...medirFormas([f]), turno: ((k * (l.length % 7 ? 7 : 5)) % l.length) / l.length }));
  // Junta todas las luces y ondas de este instante. Lo que no cabe es lo más débil.
  const iluminar = (t, total) => {
    const luces = [], olas = [], color = new THREE.Vector3(), rgb = (hex) => { ponerColor(color, hex); return color.toArray(); };
    const luz = (x, y, radio, fuerza, hex) => { if (fuerza > 0.01) luces.push({ x, y, radio, fuerza, color: rgb(hex) }); };
    for (const capa of zonas) {
      if (capa.tipo !== "alumbrar") continue;
      const p = capa.params, tiembla = 1 + 0.12 * Math.sin(total * vecesPorSegundo(p.velocidad) * 21) * Math.sin(total * vecesPorSegundo(p.velocidad) * 8.3);
      for (const f of capa.formas) { const c = medirFormas([f]); luz(c.x, c.y, 0.05 + p.alcance * 0.006, (p.intensidad / 100) * 2.4 * presencia(capa, t) * tiembla, p.color); }
    }
    for (const { userData: { capa } } of emisores.values()) {
      if (capa.tipo === "rayos") {
        // Alumbra desde un poco afuera de su figura, hacia donde sale.
        const rumbo = (capa.params.direccion * Math.PI) / 180;
        rayosDe(capa, t, actual.duracion).forEach((r, k) => { const c = medirFormas([capa.formas[k]]); luz(c.x + 0.08 * Math.cos(rumbo), c.y + 0.08 * Math.sin(rumbo), 0.5, 1.7 * Math.min(1, r.brillo), capa.params.color); });
        continue;
      }
      if (capa.tipo === "goma") {
        const c = medirFormas(capa.formas), a = (t - capa.inicio) / ((capa.fin ?? actual.duracion) - capa.inicio), hace = a - TRUENA;
        if (a > 0 && hace < 0) luz(c.x, c.y, 0.2 + 0.3 * inflada(a), 0.9 * inflada(a), capa.params.color);
        else if (hace > 0) luz(c.x, c.y, 0.8, 3 * Math.max(0, 1 - hace * 14) ** 2 * presencia(capa, t), "#ffd9ee");
        continue;
      }
      if (capa.tipo === "camaras") {
        const cuantas = Math.min(8, Math.max(1, capa.params.cantidad)), hay = presencia(capa, t);
        for (let k = 0; k < cuantas; k++) { const [x, y] = lugarCamara(k, piece.aspect); luz(0.5 + Math.max(-0.42, Math.min(0.42, x)), Math.max(0.1, 0.5 + y / piece.aspect), 0.5, 2.1 * Math.min(1, 6 / cuantas) * disparoDe(total, k, cuantas) * hay, capa.params.color); }
        continue;
      }
      if (capa.tipo === "bloque") {
        const seg = (15 * t) / actual.duracion;
        GOLPES.forEach((g, k) => { const hace = seg - g; if (hace >= 0) luz(0.3, 0.85, k === 3 ? 0.9 : 0.42, (k === 3 ? 1.5 : 1.1) * Math.max(0, 1 - hace * (k === 3 ? 1.1 : 1.8)) ** 2, capa.params.color); });
        continue;
      }
      if (capa.tipo === "llamarada") {
        // El fuego alumbra desde las orillas y tiembla.
        const seg = (15 * t) / actual.duracion, arde = GOLPES.reduce((s, g, k) => s + (seg > g ? (k === 3 ? 1 : 0.4) * Math.exp(-(k === 3 ? 0.42 : 1.5) * (seg - g)) : 0), 0.2) * presencia(capa, t), tiembla = 1 + 0.16 * Math.sin(total * 23) * Math.sin(total * 9.1);
        for (const [x, y] of [[0.02, 0.25], [0.98, 0.3], [0.5, 1]]) luz(x, y, 0.6, 0.8 * arde * tiembla, "#ff9a3c");
        continue;
      }
      if (capa.tipo === "faroles") { const v = presencia(capa, t) * suave(1.6, 3.4, t - capa.inicio); for (const x of [-0.05, 1.05]) luz(x, 0.8, 0.5, 0.45 * v, "#ff5a34"); continue; }
      if (capa.tipo === "katana") { GOLPES.forEach((g, k) => { const d = t - (g * actual.duracion) / 15; if (d > -0.1 && d < 1) luz(k % 2 ? 0.75 : 0.3, 0.6, 0.7, (k === 3 ? 1.5 : 0.7) * Math.exp(-4 * Math.max(0, d)), "#ffe9e2"); }); continue; }
      if (capa.tipo === "columna") {
        // La cima alumbra la obra; se contiene antes del golpe fuerte y revienta.
        const seg = (15 * t) / actual.duracion, arde = GOLPES.reduce((s, g, k) => s + (seg > g ? (k === 3 ? 1.5 : 0.6) * Math.exp(-(k === 3 ? 1.1 : 2.6) * (seg - g)) : 0), 0.12) * presencia(capa, t);
        luz(0.493, 0.6, 0.85, arde, "#ffce8a"); continue;
      }
      if (capa.tipo === "dragon") { const g = (10 * actual.duracion) / 15; if (t > g && t < g + 2) luz(-0.05, 0.62, 0.8, 1.5 * Math.exp(-1.5 * (t - g)), "#ff6a30"); continue; }
      if (capa.tipo === "agujero") {
        // El disco alumbra desde arriba a la derecha, se apaga un instante y revienta en el golpe fuerte.
        const seg = (15 * t) / actual.duracion, g = seg - GOLPES[3], arde = 0.55 * suave(2.6, 4.2, seg) * (1 - 0.8 * suave(-0.9, -0.05, g) * (g < 0 ? 1 : 0)) + (g > 0 ? 1.5 * Math.exp(-1.7 * g) : 0);
        luz(1.0, 0.88, 0.7, arde * (1 + 0.08 * Math.sin(total * 19)) * presencia(capa, t), "#ff8a45");
        continue;
      }
      if (capa.tipo === "cometa") {
        // Su luz fría barre la obra cuando pasa por enfrente.
        const seg = (15 * t) / actual.duracion, u = Math.max(0, Math.min(1, (seg - 3.9) / 3.5));
        luz(-0.1 + 1.2 * u, 0.95 - 1.7 * u * (1 - u) - 0.4 * u * u, 0.7, 1.3 * Math.sin(Math.PI * u) * presencia(capa, t), "#9fdcff");
        continue;
      }
      if (capa.tipo === "tesoro") {
        // El oro amontonado alumbra desde abajo, y más cuando salta.
        const seg = (15 * t) / actual.duracion, salta = GOLPES.reduce((s, g, k) => s + (seg > g ? (k === 3 ? 1 : 0.4) * Math.exp(-1.6 * (seg - g)) : 0), 0);
        luz(0.5, 0.04, 0.7, (0.42 + 0.9 * salta) * presencia(capa, t) * suave(1.8, 4, seg), "#ffc04d");
        continue;
      }
      if (capa.tipo === "ojos") {
        // El oro que salta de los ojos alumbra la cara.
        const seg = (15 * t) / actual.duracion;
        GOLPES.forEach((g, k) => { const hace = seg - g; if (hace >= 0) for (const f of capa.formas.slice(0, 2)) { const c = medirFormas([f]); luz(c.x, c.y, k === 3 ? 0.75 : 0.42, (k === 3 ? 0.55 : 0.35) * Math.max(0, 1 - hace * (k === 3 ? 0.8 : 1.5)) ** 2, "#fff3dc"); } });
        continue;
      }
      if (capa.tipo === "manchas") {
        // Cada golpe de pintura alumbra la obra con su color, desde otro lado.
        const seg = (15 * t) / actual.duracion;
        GOLPES.forEach((g, k) => { const hace = seg - g; if (hace >= 0) luz([0.15, 0.85, 0.2, 0.5][k], [0.8, 0.65, 0.2, 0.5][k], k === 3 ? 0.9 : 0.5, (k === 3 ? 1.3 : 1) * Math.max(0, 1 - hace * (k === 3 ? 0.9 : 1.6)) ** 2, ["#ff3b8e", "#2ecbff", "#8dff4a", "#ffe6f4"][k]); });
        continue;
      }
      if (capa.tipo === "rejilla") { luz(0.5, 0.02, 0.4, 0.9 * ventarron(t) * presencia(capa, t), "#ffb86a"); continue; }
      if (capa.tipo === "reflectores") {
        for (const lado of [-1, 1]) luz(0.5 + 0.36 * Math.sin(total * 0.8 + lado * 1.3), 0.62 + 0.24 * Math.sin(total * 0.55 + lado), 0.3, 0.95 * presencia(capa, t), capa.params.color);
        continue;
      }
      if (capa.tipo === "beso") {
        const c = medirFormas(capa.formas), a = (t - capa.inicio) / ((capa.fin ?? actual.duracion) - capa.inicio), hace = (a - BESO) * ((capa.fin ?? actual.duracion) - capa.inicio);
        if (hace > 0) luz(0.5, 0.58, 0.8, 2 * Math.max(0, 1 - hace * 1.6) ** 2 * presencia(capa, t), "#ffb3c1"); else if (a > 0) luz(c.x, c.y, 0.16, 0.8 * presencia(capa, t), "#ff6f86");
        continue;
      }
      if (!["astros", "ronda", "farolillos", "guirnalda"].includes(capa.tipo) || !capa.formas.length) continue;
      const fin = capa.fin ?? actual.duracion, largo = fin - capa.inicio, a = (t - capa.inicio) / largo, p = capa.params;
      if (capa.tipo === "astros") {
        for (const s of astrosDe(capa.formas)) {
          const v = (a - TURNO_ASTRO * s.turno) / (1 - TURNO_ASTRO), llega = p.horizonte / 100 - (s.y - p.horizonte / 100) * 0.4;
          if (v > 0 && v < 1) luz(s.x, s.y + (llega - s.y) * v * v, 0.09, 1.5 * suave(0, 0.2, v), p.color);
          const hace = (t - (capa.inicio + (TURNO_ASTRO * s.turno + 1 - TURNO_ASTRO) * largo)) / SEGUNDOS_ONDA;
          if (hace > 0 && hace < 1) { olas.push([s.x, llega, hace, 1]); luz(s.x, llega, 0.12, 1.6 * (1 - hace) ** 2, p.color); }
        }
      } else if (capa.tipo === "ronda") {
        // Una sola luz recorre la obra con el grupo: ocho sueltas dejarían sin cupo a las demás.
        const giro = (p.sentido === "izquierda" ? -1 : 1) * 4 * Math.PI * suave(0, 1, a) + 1.57;
        if (a > 0 && a < 1) for (const lado of [0, Math.PI]) luz(0.5 + 0.42 * Math.cos(giro + lado), 0.55, 0.26, 0.8 * suave(0, 0.2, a) * (1 - suave(0.8, 1, a)), p.color);
      } else if (a > 0 && a < 1) {
        const c = medirFormas(capa.formas), hay = suave(0, 0.18, a) * (1 - suave(0.72, 1, a));
        if (capa.tipo === "farolillos") for (const lado of [-0.6, 0.1, 0.7]) luz(c.x + lado * c.rx, c.y + a * p.alcance * 0.008, 0.3, 0.75 * hay, p.color);
        else luz(c.x, c.y - 0.12, 0.42, 1.1 * hay, p.color);
      }
    }
    for (const q of toques) {
      const e = (total - q.nace) / SEGUNDOS_TOQUE;
      if (q.onda) olas.push([q.x, q.y, e, 1.2]);
      luz(q.x, q.y, 0.13, 1.8 * suave(0, 0.06, e) * (1 - e) ** 2, q.color);
    }
    luces.sort((a, b) => b.fuerza * b.radio - a.fuerza * a.radio);
    uniforms.cuantosFocos.value = Math.min(MAX_FOCOS, luces.length);
    luces.slice(0, MAX_FOCOS).forEach((l, i) => { uniforms.focos.value[i].set(l.x, l.y, l.radio, l.fuerza); uniforms.focoColor.value[i].fromArray(l.color); });
    olas.sort((a, b) => a[2] - b[2]);
    uniforms.cuantasOndas.value = Math.min(MAX_ONDAS, olas.length);
    olas.slice(0, MAX_ONDAS).forEach((o, i) => uniforms.ondas.value[i].set(...o));
  };

  // Todo lo que depende del tiempo se calcula aquí, una vez por cuadro, y no en cada punto.
  const mover = () => {
    const total = uniforms.time.value, t = total % actual.duracion;
    // Una ráfaga por ciclo, en su segunda mitad: nace en el remolino y sale por las orillas.
    const soplo = Math.min(1, Math.max(0, (t / actual.duracion - 0.58) / 0.24)), viento = (actual.rafaga / 100) * Math.sin(Math.PI * soplo) * suave(0.9, 1, uniforms.reveal.value);
    uniforms.rafaga.value.set(soplo * uniforms.entrada.value.w * 1.05, viento);
    zonas.forEach((capa, i) => {
      const { codigo } = TIPOS[capa.tipo], p = capa.params, hz = vecesPorSegundo(p.velocidad ?? 0), esta = presencia(capa, t);
      let fase = total * hz * 2 * Math.PI, fuerza = ((p.intensidad ?? 100) / 100) * esta;
      if (capa.tipo === "girar") {
        const fin = capa.fin ?? actual.duracion, largo = fin - capa.inicio;
        // Con horario da vueltas enteras, para terminar justo donde empezó.
        if (capa.inicio > 0 || fin < actual.duracion) fase = 2 * Math.PI * Math.max(1, Math.round(hz * largo)) * suave(capa.inicio, fin, t);
        if (p.sentido === "izquierda") fase = -fase;
      } else if (capa.tipo === "parpadear") {
        const golpe = total % (1 / hz);
        fase = suave(0, 0.09, golpe) * (1 - suave(0.16, 0.3, golpe));
      } else if (["recorrer", "destellar", "pincelada"].includes(capa.tipo)) fase = total * hz * (p.sentido === "izquierda" ? -1 : 1);
      else if (capa.tipo === "remolino") fase = total * hz;
      else if (capa.tipo === "plano") fuerza = (p.profundidad / 100) * esta;
      else if (capa.tipo === "brillar") uniforms.capaB.value[i].y = (t - capa.inicio) / ((capa.fin ?? actual.duracion) - capa.inicio);
      else if (capa.tipo === "crecer") {
        const e = t / actual.duracion, sube = suave(OLA.nace, OLA.arriba, e) * (1 - suave(OLA.baja, 1, e));
        const cae = suave(OLA.arriba, OLA.rompe, e) * (1 - suave(OLA.rompe + 0.04, OLA.endereza, e));
        uniforms.capaC.value[i].set(fuerza * (1 - sube), (p.giro / 100) * cae * esta, 0);
      }
      else if (capa.tipo === "portal") {
        // Se abre desde su centro hasta la esquina más lejana, y se cierra igual.
        const fin = capa.fin ?? actual.duracion, abre = capa.inicio <= 0 && fin >= actual.duracion ? 1 : suave(capa.inicio, capa.inicio + 1.8, t) * (1 - suave(fin - 1.6, fin, t)), c = medirFormas(capa.formas);
        fase = total * hz;
        fuerza = Math.min(1, p.intensidad / 100) * (capa.conjunto ? suave(0, 1, nivelConjunto) : 1);
        uniforms.capaC.value[i].set(abre * suave(0.6, 1, uniforms.reveal.value), 0.2 + Math.hypot(Math.max(c.x, 1 - c.x), Math.max(c.y, 1 - c.y) * piece.aspect), p.sentido === "izquierda" ? -1 : 1);
      }
      const a = uniforms.capaA.value[i];
      a.set(codigo, fuerza, fase, a.w);
      if (capa.tipo === "salir") {
        const sale = suave(0, 1, esta) * suave(0.3, 1, uniforms.reveal.value), vaiven = (p.giro / 100) * 0.45 * sale;
        const u = recortes.get(capa.id).material.uniforms;
        u.cuerpo.value = (p.cuerpo / 100) * sale;
        u.arder.value.set((p.llama / 100) * 0.55 * (1 + 1.3 * viento) * medirFormas(capa.formas).rx * sale, fase);
        // Camina de ida y vuelta una vez por ciclo, y se da la vuelta en cada punta.
        const vuelta = (t / actual.duracion) * 2 * Math.PI, rumbo = (p.direccion * Math.PI) / 180, lleva = (0.5 - 0.5 * Math.cos(vuelta)) * (p.camina / 100) * 0.3 * sale;
        const paso = p.camina ? 0.03 * medirFormas(capa.formas).ry * Math.abs(Math.sin(vuelta) * Math.sin(vuelta * PASOS)) : 0;
        const mira = p.camina ? 1 - 2 * suave(0.485, 0.515, t / actual.duracion) + 2 * suave(0.975, 1, t / actual.duracion) : 1;
        uniforms.capaB.value[i].z = Math.cos(rumbo) * lleva; // la sombra camina con ella
        uniforms.capaB.value[i].w = (Math.sin(rumbo) * lleva) / uniforms.aspect.value;
        u.andar.value.set(Math.cos(rumbo) * lleva, Math.sin(rumbo) * lleva + paso, 1 - 1.6 * Math.sin(rumbo) * lleva, mira);
        u.pose.value.set(
          sale * (p.intensidad / 100) * 0.7 * (1 + 0.12 * Math.sin(fase)), vaiven * Math.sin(fase * 0.7), vaiven * Math.cos(fase), sale * (p.grosor / 100) * 0.12);
        u.filo.value = p.filo / 100;
        if (p.flota) {
          const v = vueloDe(capa, t, actual.duracion), sigue = sale > 0 ? 1 : 0;
          u.vuelo.value.set(v.x * sale, v.y * sale, v.giro * sigue, 1 + (v.escala - 1) * sale);
          u.suelto.value.set(v.libre * sale, fase * 2);
          // En su lugar queda al ras, para coincidir con la impresión; ya suelto, no deja sombra en el túnel.
          u.pose.value.set(sale * (0.02 + v.z * (0.4 + 0.6 * (p.intensidad / 100))), u.pose.value.y * v.libre, u.pose.value.z * v.libre, u.pose.value.w * (0.25 + 0.75 * v.libre));
          u.filo.value *= 0.25 + 0.75 * v.libre;
          a.y *= 1 - v.libre;
        } else u.suelto.value.x = 0;
        u.aire.value.set(p.aire ? zonas.findIndex((z) => z.tipo === "ondular") : -1, (p.aire / 100) * ventarron(t), total * 5.2, 0);
        const e = t / actual.duracion, k = p.avanza ? suave(0.1, 0.3, e) * (1 - suave(0.83, 0.97, e)) * sale : 0;
        u.corte.value = k;
        if (p.avanza) {
          // Sale entera hacia quien mira y crece desde su base, sin doblarse: rostro y cuerpo quedan como en la obra.
          const w = 2 * Math.PI * e, lejos = p.avanza / 100;
          u.pose.value.set(k * lejos * (0.34 + 0.05 * Math.sin(w * 3)), k * 0.05 * Math.sin(w * 2 + 1), k * 0.16 * Math.sin(w * 2), k * (p.grosor / 100) * 0.12);
          u.andar.value.set(k * 0.02 * Math.sin(w * 2), 0, 1 + k * lejos * (0.17 + 0.02 * Math.sin(w * 4)), 1);
          a.y *= k;
          // El salto levanta a la figura completa, siempre a tiempo con la música.
          if (p.salta) { const alto = saltoDe((15 * t) / actual.duracion) * k * (p.salta / 100); u.andar.value.y += 0.15 * alto - 0.02 * k; u.pose.value.y -= 0.1 * alto; }
        }
        if (p.late) {
          // Baila: asiente en cada golpe y se ladea a un lado y al otro, sin despegarse de su base.
          const golpes = ((15 * t) / actual.duracion) * COMPAS, cae = Math.exp(-4.5 * (golpes % 1)), va = (p.late / 100) * (p.avanza ? k : sale), lado = Math.sin(Math.PI * golpes);
          u.pose.value.y += 0.07 * cae * va; u.pose.value.z += 0.10 * lado * va;
          u.andar.value.x += 0.012 * lado * va; u.andar.value.z *= 1 + 0.045 * cae * va;
        }
        const caja = p.cubo ? [...emisores.values()].find((m) => m.userData.capa.tipo === "bloque")?.userData.capa : null;
        u.esconde.value = caja && uniforms.reveal.value > 0.95 && bloqueDe(t, caja.inicio, caja.fin ?? actual.duracion).visible ? 1 : 0;
        if (p.cubo) a.y = 0;
      }
    });
    for (const malla of emisores.values()) {
      const { capa } = malla.userData, u = malla.material.uniforms, fin = capa.fin ?? actual.duracion;
      u.fuerza.value = presencia(capa, t);
      if (capa.tipo === "rayos") rayosDe(capa, t, actual.duracion).forEach((r, k) => { u.golpes.value[k].set(r.brillo * (capa.conjunto ? suave(0, 1, nivelConjunto) : 1) * uniforms.reveal.value, r.crece); u.origenes.value[k].z = r.forma; });
      if (capa.tipo === "rastro") {
        const quien = zonas.find((z) => z.tipo === "salir" && z.params.flota);
        if (!quien) u.fuerza.value = 0;
        else for (let k = 0; k < PUNTOS_RASTRO; k++) {
          const v = vueloDe(quien, Math.max(0, t - k * 0.09), actual.duracion), c = medirFormas(quien.formas);
          u.camino.value[k].set(c.x - 0.5 + v.x, (c.y - 0.5) * piece.aspect + v.y, 0.02 + v.z, v.libre);
        }
      }
      if (capa.tipo === "nubes") {
        const quien = zonas.find((z) => z.tipo === "salir" && z.params.flota);
        if (!quien) u.tabla.value.w = 0;
        else {
          // Los pies de quien flota: ahí nace la nube que lo lleva.
          const v = vueloDe(quien, t, actual.duracion), c = medirFormas(quien.formas), largo = c.ry * piece.aspect * v.escala;
          u.tabla.value.set(c.x - 0.5 + v.x + Math.sin(v.giro) * largo, (c.y - 0.5) * piece.aspect + v.y - Math.cos(v.giro) * largo, 0.03 + v.z * (0.4 + 0.006 * quien.params.intensidad), v.libre * uniforms.reveal.value);
          u.ladeo.value = v.giro;
        }
      }
      if (capa.tipo === "goma") {
        const largo = fin - capa.inicio, a = (t - capa.inicio) / largo, hay = capa.conjunto ? nivelConjunto : 1, sopla = inflada(a), chica = u.centro.value.z;
        const viva = a > 0 && a < TRUENA && hay > 0.5 && uniforms.reveal.value > 0.95;
        u.goma.value.set(viva ? chica * 1.04 + Math.max(0, 0.14 + 0.5 * u.alcance.value - chica) * sopla : 0, hay > 0.5 && a < 1 ? (a - TRUENA) * largo : -1, (1 - TRUENA) * largo, sopla);
      }
      if (u.momento) {
        const largo = fin - capa.inicio, a = (t - capa.inicio) / largo;
        u.momento.value.set(a, a * largo, largo, aperturaDe(t, actual.duracion));
        if (capa.tipo !== "telon" && (a < 0 || a > 1)) u.fuerza.value = 0;
      }
      if (u.base0) {
        // Van pegados a la figura que sale: copian su inclinación, su tamaño y su lugar.
        const quien = zonas.find((z) => z.tipo === "salir" && z.params.avanza), r = quien && recortes.get(quien.id)?.material.uniforms;
        if (r) { const c = medirFormas(quien.formas); u.pose.value.copy(r.pose.value); u.andar.value.copy(r.andar.value); u.base0.value.set(c.x - 0.5, (c.y - 0.5) * piece.aspect, 0, -c.ry * piece.aspect); } else { u.pose.value.set(0, 0, 0, 0); u.andar.value.set(0, 0, 1, 1); }
      }
      if (u.golpes?.value.isVector4) {
        const seg = (15 * t) / actual.duracion;
        u.golpes.value.set(...GOLPES.map((g) => seg - g));
        const caja = capa.tipo === "bloque" ? capa : [...emisores.values()].find((m) => m.userData.capa.tipo === "bloque")?.userData.capa;
        const quien = zonas.find((z) => z.tipo === "salir" && z.params.salta), c = medirFormas(quien?.formas ?? []), b = medirFormas(caja?.formas ?? []);
        // Espera justo arriba de donde llega el puño: la figura crece desde su base y brinca.
        const d = caja ? bloqueDe(t, caja.inicio, caja.fin ?? actual.duracion) : { fuera: 0, brinco: 0, gira: 0, visible: false }, mide = b.rx * (1 + 0.45 * d.fuera);
        const x0 = b.x - 0.5, y0 = (b.y - 0.5) * piece.aspect, x1 = quien ? c.x - 0.5 + (b.x + 0.11 - c.x) * 1.17 : x0, y1 = quien ? 0.5 * piece.aspect - 0.055 : y0 + 0.2;
        const x = x0 + (x1 - x0) * d.fuera, y = y0 + (y1 - y0) * d.fuera + d.brinco, z = 0.02 + d.fuera * (0.36 + 0.02 * Math.sin(total * 1.7));
        if (capa.tipo === "bloque") {
          malla.position.set(x, y, z); malla.scale.setScalar(Math.max(0.001, mide));
          malla.rotation.set(0.16 * d.fuera, -0.42 * (1 - d.fuera) + d.fuera * (-0.5 + 0.18 * Math.sin(total * 0.9)) + d.gira, 0.05 * d.fuera * Math.sin(total * 1.3));
          u.fuerza.value = d.visible && uniforms.reveal.value > 0.95 ? 1 : 0;
        } else u.boca?.value.set(x1, y1 + mide, 0.38);
      }
      if (["nubes", "planeta"].includes(capa.tipo)) {
        // Crecen y se recogen despacio.
        const largo = Math.min(2.4, (fin - capa.inicio) / 3), entera = capa.inicio <= 0 && fin >= actual.duracion;
        u.fuerza.value = (entera ? 1 : suave(capa.inicio, capa.inicio + largo, t) * (1 - suave(fin - largo, fin, t))) * (capa.conjunto ? suave(0, 1, nivelConjunto) : 1);
      }
      if (capa.tipo === "espiral") {
        // Sube y baja despacio; con el corte rápido de las demás capas parecería un brinco.
        const largo = Math.min(2.2, (fin - capa.inicio) / 3), entera = capa.inicio <= 0 && fin >= actual.duracion;
        u.fuerza.value = (entera ? 1 : suave(capa.inicio, capa.inicio + largo, t) * (1 - suave(fin - largo, fin, t))) * (capa.conjunto ? suave(0, 1, nivelConjunto) : 1) * suave(0.85, 1, uniforms.reveal.value);
      }
      if (capa.tipo === "guirnalda") malla.children[0].material.uniforms.avance.value = u.avance.value = suave(0, 0.3, (t - capa.inicio) / (fin - capa.inicio)) * (1 - suave(0.88, 1, (t - capa.inicio) / (fin - capa.inicio)));
      if (!["fugaz", "gotas", "astros", "ronda", "farolillos"].includes(capa.tipo)) continue;
      // Con horario cruza una vez en ese rato; sin él, cada tanto y deja descansar el cielo.
      const suelta = capa.inicio <= 0 && fin >= actual.duracion;
      u.avance.value = suelta ? ((total * vecesPorSegundo(capa.params.velocidad) * 0.6) % 1) / 0.35 : (t - capa.inicio) / (fin - capa.inicio);
      if (!suelta) u.fuerza.value = t >= capa.inicio && t <= fin ? (capa.conjunto ? suave(0, 1, nivelConjunto) : 1) : 0;
    }
    iluminar(t, total);
  };

  const efecto = {
    object,
    // Quien pone el sonido se entera aquí de cada momento fuerte: (nombre, segundos que faltan, cuánto dura).
    alSuceso: null,
    isReady: () => !video || mapa.version > 0,
    get tiempo() { return uniforms.time.value; },
    set tiempo(t) { uniforms.time.value = t; mover(); },

    setArea(area) {
      uniforms.area.value.set(area.x, area.y, area.width, area.height);
      armarMuro();
      if (actual) efecto.setAnimacion(actual);
    },

    // "ligera" dibuja lo mismo con menos copias, para teléfonos que no alcancen.
    setCalidad(nueva) {
      if (nueva === calidad || !REBANADAS[nueva]) return;
      calidad = nueva;
      for (const malla of recortes.values()) tirar(malla);
      recortes.clear();
      efecto.setAnimacion(actual);
    },

    // Cambia la animación sin reiniciarla: así los controles responden mientras se mueven.
    setAnimacion(nueva) {
      const antes = actual;
      actual = structuredClone(nueva);
      if (nueva.levanta !== antes?.levanta) {
        const { datos, ancho, alto } = leerAlturas(image, piece.aspect, nueva.levanta);
        uniforms.alturas.value?.dispose();
        const textura = new THREE.DataTexture(datos, ancho, alto, THREE.RedFormat);
        textura.minFilter = textura.magFilter = THREE.LinearFilter;
        textura.needsUpdate = true;
        uniforms.alturas.value = textura;
      }
      uniforms.relieve.value = (nueva.relieve / 100) * RELIEVE_MAX;
      uniforms.movimiento.value = nueva.movimiento / 100;
      lisa.visible = nueva.superficie === "lisa";
      muro.visible = nueva.superficie === "bloques";

      const vivas = actual.capas.filter((c) => c.visible);
      const zonasAntes = zonas;
      zonas = vivas.filter((c) => TIPOS[c.tipo].clase === "zona").slice(0, MAX_ZONAS);
      uniforms.cuantas.value = zonas.length;
      // Se calcula solo si alguna capa lo usa: tarda y no todas las obras lo necesitan.
      if (!uniforms.trazos.value && vivas.some((c) => c.tipo === "pincelada" || c.tipo === "pinceladas")) {
        const { datos, ancho, alto } = leerTrazos(image, piece.aspect);
        uniforms.trazos.value = Object.assign(new THREE.DataTexture(datos, ancho, alto), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true });
      }
      uniforms.oleo.value = video ? 0 : nueva.oleo / 100;
      if (uniforms.oleo.value && !uniforms.pasta.value) {
        const { datos, ancho, alto } = leerOleo(image, piece.aspect);
        uniforms.pasta.value = Object.assign(new THREE.DataTexture(datos, ancho, alto), { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, needsUpdate: true });
      }
      const huella = (c) => c && JSON.stringify([c.formas, c.params.suave]);
      // Se pinta desde el centro del primer remolino, o del cuadro si no hay.
      const nace = zonas.find((c) => c.tipo === "remolino"), { x: nx, y: ny } = medirFormas(nace?.formas ?? []);
      uniforms.entrada.value.set(nueva.entrada === "pintar" ? 1 : 0, nx, ny, Math.max(...[[0, 0], [0, 1], [1, 0], [1, 1]].map(([x, y]) => Math.hypot(x - nx, (y - ny) * piece.aspect))));
      const salen = (lista) => lista.filter((c) => c.tipo === "salir" && c.formas.length).flatMap((c) => c.formas), figuras = salen(zonas);
      if (!video && JSON.stringify(figuras) !== JSON.stringify(salen(zonasAntes))) {
        uniforms.fondo.value?.dispose();
        uniforms.fondo.value = null;
        if (figuras.length) {
          const { datos, ancho, alto } = pintarFondo(image, piece.aspect, figuras);
          uniforms.fondo.value = Object.assign(new THREE.DataTexture(datos, ancho, alto), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true });
        }
        uniforms.hayFondo.value = figuras.length ? 1 : 0;
      }
      zonas.forEach((capa, i) => {
        if (huella(capa) !== huella(zonasAntes[i])) {
          const zona = pintarMascara(capa.formas, anchoM, altoM, capa.params.suave), cual = repartir(capa.formas, anchoM, altoM);
          for (let k = 0, a = i * anchoM * altoM * 2; k < zona.length; k++) { mascaras.image.data[a++] = zona[k]; mascaras.image.data[a++] = cual[k]; }
          mascaras.needsUpdate = true;
        }
        const caja = medirFormas(capa.formas), [ax, ay] = APOYOS[capa.params.apoyo ?? "centro"];
        const rumbo = ((capa.params.direccion ?? 0) * Math.PI) / 180;
        uniforms.capaA.value[i].w = capa.tipo === "destellar" ? Math.max(caja.rx, caja.ry * piece.aspect) : caja.ry;
        uniforms.capaB.value[i].set(caja.x + ax * caja.rx, caja.y + ay * caja.ry, Math.cos(rumbo), Math.sin(rumbo) / piece.aspect);
        if (capa.tipo === "brillar") uniforms.capaB.value[i].x = ["juntas", "destiempo", "una"].indexOf(capa.params.orden);
        if (capa.tipo === "remolino") uniforms.capaB.value[i].z = capa.params.sentido === "izquierda" ? -1 : 1;
        if (capa.tipo === "portal") uniforms.capaC.value[i].x = 0;
        else if (capa.tipo === "anochecer") uniforms.capaC.value[i].x = capa.params.respeta / 100;
        else if (capa.tipo !== "crecer") ponerColor(uniforms.capaC.value[i], capa.params.color);
        // La ola se apoya en la base de su zona y rompe hacia un lado.
        if (capa.tipo === "crecer") uniforms.capaB.value[i].set(caja.x, caja.y - caja.ry, capa.params.sentido === "izquierda" ? -1 : 1, caja.rx);
        if (capa.tipo === "salir") {
          if (!recortes.has(capa.id)) recortes.set(capa.id, crearRecorte(capa.params.grosor));
          const u = recortes.get(capa.id).material.uniforms, a = uniforms.area.value, aire = 0.02 + capa.params.suave * 0.001;
          u.indice.value = i;
          // La malla cubre solo la figura: extendida a toda la obra, cada copia repasaba el cuadro entero.
          const x0 = Math.max(a.x, caja.x - caja.rx - aire), y0 = Math.max(a.y, caja.y - caja.ry - aire / piece.aspect);
          u.caja.value.set(x0, y0, Math.min(a.x + a.z, caja.x + caja.rx + aire) - x0, Math.min(a.y + a.w, caja.y + caja.ry + aire / piece.aspect) - y0);
        }
      });
      for (const [id, malla] of recortes) if (!zonas.some((c) => c.id === id && c.tipo === "salir")) { tirar(malla); recortes.delete(id); }

      for (const [id, malla] of halos) { tirar(malla); halos.delete(id); }
      zonas.forEach((capa, i) => {
        if (capa.tipo !== "brillar" || !capa.params.halo || !capa.formas.length) return;
        const lugares = capa.formas.map((f, k) => { const c = medirFormas([f]); return [c.x, c.y, c.rx, (k + 0.5) / capa.formas.length]; });
        halos.set(capa.id, agregar(crearHalos({ material, comun, mirar, lugares, indice: i, cuerpo: capa.params.halo / 100, tinte: uniforms.capaC.value[i] })));
      });

      const fuentes = vivas.filter((c) => TIPOS[c.tipo].clase === "emisor");
      for (const [id, malla] of emisores) if (!fuentes.some((c) => c.id === id)) { tirar(malla); emisores.delete(id); }
      for (const capa of fuentes) {
        const { codigo } = TIPOS[capa.tipo], p = capa.params;
        if (!emisores.has(capa.id)) emisores.set(capa.id, crearEmisor(codigo));
        const malla = emisores.get(capa.id), u = malla.material.uniforms;
        if (JSON.stringify(malla.userData.capa?.formas) !== JSON.stringify(capa.formas)) sembrar(malla, capa.formas, codigo);
        malla.userData.capa = capa;
        if (capa.tipo === "guirnalda") ponerColor(malla.children[0].material.uniforms.tinte.value, p.color);
        else if (capa.tipo !== "rayos") malla.geometry.instanceCount = FIJAS[capa.tipo] ?? malla.userData.ruedas ?? (capa.tipo === "camaras" ? Math.min(8, Math.max(1, p.cantidad)) : CON_ESTELA.includes(capa.tipo) ? PUNTOS_ASTRO * Math.min(capa.formas.length, MAX_PARTICULAS / PUNTOS_ASTRO) : p.densidad ? Math.round((p.densidad / 100) * MAX_PINCELADAS * (calidad === "ligera" ? 0.5 : 1)) : Math.min(MAX_PARTICULAS, p.cantidad ?? p.cuantas * ESTELA));
        if (malla.children.length && !["guirnalda", "planeta", "goma", "camaras", "latas", "champana", "letras", "servida", "velas", "agujero", "cometa", "faroles", "dragon", "solrojo", "katana", "estrellas4", "portalcielo", "columna", "bandada", "islas", "desborde", "pompas", "patitos", "aroshumo", "volado", "zanahorias", "huerta"].includes(capa.tipo)) malla.children[0].visible = calidad === "plena";
        if (u.sentido) { const c = medirFormas(capa.formas); u.centro.value.set(c.x, c.y, c.rx, 0); u.sentido.value = p.sentido === "izquierda" ? 1 : -1; }
        if (u.cuantasBarras) u.cuantasBarras.value = capa.tipo === "camaras" ? malla.geometry.instanceCount : Math.max(2, p.cantidad ?? 2);
        u.grupos.value = p.cuantas ?? 1;
        u.alcance.value = p.alcance / 100;
        u.horizonte.value = (p.horizonte ?? 0) / 100;
        u.ritmo.value = 0.04 * 2 ** (p.velocidad / 22);
        u.tamano.value = 0.006 + (p.tamano / 100) * 0.06;
        u.rumbo.value = capa.tipo === "ronda" ? (p.sentido === "izquierda" ? -1 : 1) : ((p.direccion ?? 0) * Math.PI) / 180;
        u.propio.value = p.color ? 1 : 0;
        ponerColor(u.tinte.value, p.color);
      }
      mover();
    },

    // Toque en un punto de la obra (0 a 1). Contesta si ahí había algo que responde.
    tocar(x, y) {
      const total = uniforms.time.value % actual.duracion;
      for (const [i, capa] of zonas.entries()) {
        const agua = capa.params.tocar === "agua", onda = capa.params.tocar === "onda", enPunto = agua || onda || capa.params.tocar === "luz";
        if ((!enPunto && capa.params.tocar !== "chispas") || presencia(capa, total) < 0.1) continue;
        const cerca = enPunto ? mascaras.image.data[2 * ((i * altoM + Math.min(altoM - 1, Math.floor(y * altoM))) * anchoM + Math.min(anchoM - 1, Math.floor(x * anchoM)))] > 90 && { x, y, rx: 0.12 } : capa.formas.map((f) => medirFormas([f])).find((c) => Math.hypot((x - c.x) / Math.max(0.04, c.rx), (y - c.y) / Math.max(0.04 / piece.aspect, c.ry)) < 1.15);
        if (!cerca) continue;
        if (enPunto && !agua) { toques.push({ x, y, onda, color: capa.params.color, nace: uniforms.time.value }); if (toques.length > 3) toques.shift(); }
        if (onda) return true;
        const malla = crearEmisor(agua ? TIPOS.gotas.codigo : 15), u = malla.material.uniforms, semillas = malla.geometry.attributes.seed;
        for (let i = 0; i < MAX_PARTICULAS; i++) semillas.setXY(i, cerca.x, cerca.y);
        malla.geometry.instanceCount = CHISPAS;
        malla.renderOrder = 3;
        Object.assign(u.fuerza, { value: 1 }); Object.assign(u.propio, { value: 1 });
        u.tamano.value = 0.026;
        u.alcance.value = 0.16 + cerca.rx;
        u.rumbo.value = Math.PI / 2;
        ponerColor(u.tinte.value, agua ? TIPOS.gotas.params.color : capa.params.color);
        estallidos.push(malla);
        if (estallidos.length > 4) tirar(estallidos.shift());
        return true;
      }
      return false;
    },

    // Enciende o apaga poco a poco las capas marcadas `conjunto`.
    setConjunto(si) { enConjunto = si; },
    play() { andando = true; },
    pause() { andando = false; },
    reset() { nivelConjunto = 0; toques.length = 0; muro.reposo.value = 0; uniforms.reveal.value = 0; uniforms.time.value = 0; mover(); },
    // Quieta se ve igual que la impresión: con la ola ya arriba.
    mostrarCompleto() { if (!uniforms.time.value && zonas.some((c) => c.tipo === "crecer")) uniforms.time.value = OLA.arriba * actual.duracion; if (!uniforms.time.value && [...emisores.values()].some((m) => m.userData.capa.tipo === "boveda")) uniforms.time.value = 0.32 * actual.duracion; muro.reposo.value = 1; uniforms.reveal.value = 1; mover(); },

    update(segundos) {
      if (video?.videoWidth) {
        // El video puede traer la obra corrida o con bandas.
        const proporcion = video.videoHeight / video.videoWidth;
        const ancho = Math.min(1, proporcion / piece.aspect), alto = Math.min(1, piece.aspect / proporcion);
        const f = piece.videoFrame ?? { x: (1 - ancho) / 2, y: (1 - alto) / 2, width: ancho, height: alto };
        uniforms.frame.value.set(f.x, f.y, f.width, f.height);
      }
      if (!andando || !efecto.isReady()) return;
      const antes = uniforms.time.value % actual.duracion, avisa = OLA.rompe * actual.duracion - AVISO_OLA;
      uniforms.time.value += segundos;
      if (antes < avisa && antes + segundos >= avisa && zonas.some((c) => c.tipo === "crecer")) efecto.alSuceso?.("ola", AVISO_OLA, 0);
      const nace = OLA.nace * actual.duracion;
      if (antes < nace && antes + segundos >= nace && zonas.some((c) => c.tipo === "crecer")) efecto.alSuceso?.("sube", 0, (OLA.rompe - OLA.nace) * actual.duracion);
      for (const { userData: { capa } } of emisores.values()) if (["astros", "ronda", "farolillos", "guirnalda", "rayos", "espiral", "anillos", "nubes", "planeta", "goma", "beso", "camaras", "diamantes", "rejilla", "seda", "engranes", "vidrios", "latas", "neones", "lingotes", "coronaoro", "letras", "servida", "barriles", "boveda", "tesoro", "cinta", "velas", "agujero", "cometa", "escombros", "mira", "sombrilla", "faroles", "dragon", "solrojo", "katana", "estrellas4", "portalcielo", "columna", "bandada", "islas", "desborde", "pompas", "patitos", "aroshumo", "volado", "zanahorias", "huerta"].includes(capa.tipo) && antes < capa.inicio && antes + segundos >= capa.inicio) efecto.alSuceso?.(capa.tipo, 0, (capa.fin ?? actual.duracion) - capa.inicio, capa.formas.length);
      // La música se pide por tramos: así nunca se separa de lo que se ve.
      if (antes === 0 || Math.floor(antes / BARRA) !== Math.floor((antes + segundos) / BARRA)) efecto.alSuceso?.("compas", 0, BARRA, Math.floor(((antes === 0 ? 0 : antes + segundos) % actual.duracion) / BARRA + 1e-6));
      for (const que of ["bloque", "manchas", "ojos", "champana", "llamarada", "tesoro", "velas", "agujero", "dragon", "katana", "columna", "patitos", "volado", "zanahorias"]) if ([...emisores.values()].some((m) => m.userData.capa.tipo === que)) GOLPES.forEach((g, k) => { const cuando = (g * actual.duracion) / 15; if (antes < cuando && antes + segundos >= cuando) efecto.alSuceso?.(que, 0, 1, k); });
      // El telón cruje al abrirse, y otra vez al cerrarse.
      if ([...emisores.values()].some((m) => m.userData.capa.tipo === "telon")) for (const cuando of [0.5, actual.duracion - 1.7]) if (antes < cuando && antes + segundos >= cuando) efecto.alSuceso?.("telon", 0, 2);
      for (const capa of zonas) if (capa.tipo === "portal" && antes < capa.inicio && antes + segundos >= capa.inicio) efecto.alSuceso?.("portal", 0, (capa.fin ?? actual.duracion) - capa.inicio);
      while (toques.length && uniforms.time.value - toques[0].nace > SEGUNDOS_TOQUE) toques.shift();
      nivelConjunto = Math.min(1, Math.max(0, nivelConjunto + (enConjunto ? 1 : -1) * (segundos / SEGUNDOS_CONJUNTO)));
      // El video se ve completo; al terminar los ladrillos se retiran y vuelve a armarse desde el cuadro
      // impreso. Con `loop` saltaría de golpe del último cuadro al primero.
      const retira = Boolean(video && !video.loop && video.ended);
      muro.sale.value = retira ? 1 : 0;
      // El teléfono puede negar que vuelva a sonar solo; mudo sí lo deja, y es mejor que congelado.
      if (retira && uniforms.reveal.value === 0) { video.currentTime = 0; video.play().catch((error) => { if (error.name === "NotAllowedError") { video.muted = true; video.play().catch(() => {}); } }); }
      uniforms.reveal.value = THREE.MathUtils.clamp(uniforms.reveal.value + (retira ? -segundos : segundos) / (actual.entrada === "pintar" ? SEGUNDOS_PINTAR : muro.visible && !retira ? SEGUNDOS_PIEZAS : SEGUNDOS_ENTRADA), 0, 1);
      muro.reposo.value = THREE.MathUtils.clamp(muro.reposo.value + (uniforms.reveal.value === 1 ? segundos / SEGUNDOS_REPOSO : -segundos * 4), 0, 1);
      for (const malla of [...estallidos]) { const u = malla.material.uniforms; u.avance.value += segundos / SEGUNDOS_CHISPAS; if (u.avance.value >= 1) { tirar(malla); estallidos.splice(estallidos.indexOf(malla), 1); } }
      mover();
    },

    dispose() {
      muro.soltar();
      for (const malla of [...object.children]) tirar(malla);
      uniforms.alturas.value?.dispose();
      uniforms.trazos.value?.dispose();
      uniforms.fondo.value?.dispose();
      uniforms.pasta.value?.dispose();
      mascaras.dispose();
      mapa.dispose();
    },
  };

  efecto.setArea({ x: 0, y: 0, width: 1, height: 1 });
  efecto.setAnimacion(animacion);
  return efecto;
}
