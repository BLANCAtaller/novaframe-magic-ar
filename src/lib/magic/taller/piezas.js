// Piezas armables: cuerpo con orillas suaves y botones redondos, hechas de plástico. Al volar son de
// un solo color; al encajar toman la parte de la obra que les toca. Sin marcas ni letras.
import * as THREE from "three";

export const FILAS_PIEZAS = 30;
const MEDIDAS = [[4, 2], [2, 4], [2, 2], [2, 2], [3, 1], [1, 3], [2, 1], [1, 2], [2, 1], [1, 1]];
const LADO = 6; // puntos que se miran por botón
const RADIO_BOTON = 0.31, ALTO_BOTON = 0.2;

// Un contorno que sube en anillos: pared, dos filos que redondean la orilla y la tapa. `punta` es la
// esquina de la que cuelga cada punto y `filo` = hacia dónde mira, cuánto se mete y cuánto baja.
function anillos(contorno, parte, niveles) {
  const punta = [], filo = [], normal = [], de = [], indice = [], n = contorno.length;
  niveles.forEach(([alto, mete, baja, lado, arriba], k) => {
    for (const [sx, sy, dx, dy] of contorno) {
      punta.push(sx, sy, alto);
      filo.push(dx, dy, mete, baja);
      normal.push(dx * lado, dy * lado, arriba);
      de.push(...parte);
    }
    if (k) for (let i = 0; i < n; i++) { const a = (k - 1) * n + i, b = (k - 1) * n + ((i + 1) % n); indice.push(a, b, b + n, a, b + n, a + n); }
  });
  punta.push(0, 0, 1); filo.push(0, 0, 0, 0); normal.push(0, 0, 1); de.push(...parte);
  const tapa = (niveles.length - 1) * n;
  for (let i = 0; i < n; i++) indice.push(tapa + i, tapa + ((i + 1) % n), tapa + n);
  return { punta, filo, normal, de, indice };
}
// altura, cuánto se mete, cuánto baja, y su normal: hacia el lado y hacia arriba.
const ORILLA = [[0, 0, 0, 1, 0], [1, 0, 1, 1, 0.35], [1, 0.3, 0.3, 0.6, 1], [1, 1, 0, 0, 1]];
const ORILLA_BOTON = [[0, 0, 0, 1, 0], [1, 0, 1, 1, 0.3], [1, 1, 0, 0.12, 1]];
const giros = (cuantos, desde, hasta) => Array.from({ length: cuantos }, (_, i) => desde + ((hasta - desde) * i) / (cuantos - 1));
const CUERPO = [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].flatMap(([sx, sy, cuarto]) => giros(3, (cuarto * Math.PI) / 2, ((cuarto + 1) * Math.PI) / 2).map((a) => [sx, sy, Math.cos(a), Math.sin(a)]));
const BOTON = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6).map((a) => [0, 0, Math.cos(a), Math.sin(a)]);

function juntar(...partes) {
  const g = new THREE.InstancedBufferGeometry(), indice = [];
  let base = 0;
  for (const p of partes) { indice.push(...p.indice.map((i) => i + base)); base += p.punta.length / 3; }
  const poner = (nombre, campo, tamano) => g.setAttribute(nombre, new THREE.BufferAttribute(new Float32Array(partes.flatMap((p) => p[campo])), tamano));
  poner("position", "punta", 3); poner("filo", "filo", 4); poner("normal", "normal", 3); poner("parte", "de", 3);
  g.setIndex(indice);
  return g;
}

// Cubre la cuadrícula con piezas de varios tamaños, como un muro armado a mano.
function repartirPiezas(columnas, filas) {
  const ocupado = new Uint8Array(columnas * filas), piezas = [];
  for (let y = 0; y < filas; y++) for (let x = 0; x < columnas; x++) {
    if (ocupado[y * columnas + x]) continue;
    const cabe = ([w, h]) => { if (x + w > columnas || y + h > filas) return false; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (ocupado[(y + j) * columnas + x + i]) return false; return true; };
    const opciones = MEDIDAS.filter(cabe), [w, h] = opciones[Math.floor(Math.random() * opciones.length)];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) ocupado[(y + j) * columnas + x + i] = 1;
    piezas.push([x, y, w, h]);
  }
  return piezas;
}

// Qué tan lisa es la obra bajo cada botón: 1 en un fondo parejo, 0 donde hay dibujo.
function leerCalma(lienzo, imagen, area, columnas, filas) {
  const W = columnas * LADO, H = filas * LADO, datos = new Uint8Array(columnas * filas);
  Object.assign(lienzo.canvas, { width: W, height: H });
  const ancho = imagen.naturalWidth ?? imagen.width, alto = imagen.naturalHeight ?? imagen.height;
  lienzo.drawImage(imagen, area.x * ancho, (1 - area.y - area.w) * alto, area.z * ancho, area.w * alto, 0, 0, W, H);
  const px = lienzo.getImageData(0, 0, W, H).data;
  for (let y = 0; y < filas; y++) for (let x = 0; x < columnas; x++) {
    // Mira también a los vecinos, para que no quede un botón suelto en medio de una cara.
    let n = 0; const suma = [0, 0, 0], cuadrado = [0, 0, 0];
    const y0 = (filas - 1 - y) * LADO;
    for (let j = Math.max(0, y0 - LADO); j < Math.min(H, y0 + 2 * LADO); j++) for (let i = Math.max(0, (x - 1) * LADO); i < Math.min(W, (x + 2) * LADO); i++, n++) {
      for (let c = 0; c < 3; c++) { const v = px[(j * W + i) * 4 + c]; suma[c] += v; cuadrado[c] += v * v; }
    }
    const varia = Math.sqrt(suma.reduce((t, s, c) => t + cuadrado[c] / n - (s / n) ** 2, 0));
    datos[y * columnas + x] = 255 * (1 - THREE.MathUtils.smoothstep(varia, 30, 54));
  }
  const textura = new THREE.DataTexture(datos, columnas, filas, THREE.RedFormat);
  Object.assign(textura, { unpackAlignment: 1, needsUpdate: true });
  return textura;
}

// Luz de estudio sobre plástico: una lámpara grande arriba a la izquierda y el brillo de la orilla.
const plastico = /* glsl */ `
  float lampara(vec3 n) { return 0.62 + 0.5 * max(0.0, dot(n, vec3(-0.40, 0.61, 0.68))) - 0.16 * max(0.0, -n.y); }
  float brillo(vec3 n, vec3 v) {
    vec3 medio = normalize(vec3(-0.40, 0.61, 0.68) + v), r = reflect(-v, n);
    float ventana = smoothstep(0.50, 0.62, r.y) * smoothstep(0.92, 0.80, r.y) * smoothstep(0.55, 0.30, abs(r.x + 0.25));
    return 0.75 * pow(max(0.0, dot(n, medio)), 70.0) + 0.16 * ventana + 0.22 * pow(1.0 - max(0.0, dot(n, v)), 4.0);
  }
  vec3 vivo(vec3 c) { return clamp(mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 1.35), 0.02, 1.0); }
`;
const enVertice = /* glsl */ `
  // Desde dónde se mira, en medidas del cuadro. Vale mientras su escala sea pareja.
  vec3 mirada() { mat3 m = mat3(modelViewMatrix); return -(modelViewMatrix[3].xyz * m) / dot(m[0], m[0]); }
  mat3 girar(vec3 eje, float a) {
    float c = cos(a), s = sin(a), t = 1.0 - c;
    return mat3(t * eje.x * eje.x + c, t * eje.x * eje.y + s * eje.z, t * eje.x * eje.z - s * eje.y,
                t * eje.x * eje.y - s * eje.z, t * eje.y * eje.y + c, t * eje.y * eje.z + s * eje.x,
                t * eje.x * eje.z + s * eje.y, t * eje.y * eje.z - s * eje.x, t * eje.z * eje.z + c);
  }
`;

// Armado y quieto, cada botón baja donde la obra tiene detalle (cara, personajes) y se queda donde es
// lisa; una ola de luz los levanta todos a su paso. Así se ven las piezas sin tapar el video.
const botonera = /* glsl */ `
  uniform sampler2D calma;
  uniform float reposo; // 0 recién armado, 1 quieto
  float ola(vec2 p) { float d = (p.x + p.y * aspect * 0.6 - fract(time * 0.125) * 3.4 + 0.7) * 5.0; return exp(-d * d); }
  float botonEn(vec2 p) { return mix(1.0, max(texture2D(calma, (p - area.xy) / area.zw).r, ola(p)), reposo); }
`;

const muroVertex = (comun, mirar) => /* glsl */ `
  ${comun}
  ${mirar}
  ${plastico}
  ${enVertice}
  attribute vec4 filo;
  attribute vec3 parte; // 1 si es botón, y su lugar dentro de la pieza
  attribute vec4 pieza; // columna, fila, ancho y alto en botones
  attribute vec4 azar;
  uniform sampler2D map;
  uniform vec2 grid;
  uniform float sale; // 0 llegan volando, 1 se sueltan y caen
  ${botonera}
  varying vec2 vP, vCelda;
  varying vec3 vN, vV, vColor;
  varying vec4 vEstado; // encajada, chispazo al encajar, botón, qué tan arriba del cuerpo
  vec3 muestra(vec2 p) { vec2 q = frame.xy + p * frame.zw; return texture2D(map, vec2(clamp(q.x, 0.0, 1.0), clamp(q.y, visibleRange.x, visibleRange.y))).rgb; }
  void main() {
    mirar();
    vec2 u = area.zw * vec2(1.0, aspect) / grid; // lo que mide un botón con su espacio
    vec2 centro = area.xy + area.zw * (pieza.xy + pieza.zw * 0.5) / grid;
    // De abajo hacia arriba, con azar: vuela, se detiene arriba de su lugar y entra a presión.
    float orden = 0.62 * (pieza.y + pieza.w * 0.5) / grid.y + 0.38 * azar.x;
    float avance = clamp((reveal - orden * 0.66) / 0.28, 0.0, 1.0);
    float vuelo = smoothstep(0.0, 0.76, avance), presion = smoothstep(0.76, 1.0, avance), lejos = 1.0 - vuelo;
    float tras = reveal - orden * 0.66 - 0.28;
    vEstado = vec4(presion, step(0.0, tras) * exp(-max(0.0, tras) * 22.0) * (1.0 - smoothstep(0.96, 1.0, reveal)) * (1.0 - sale), parte.x, position.z);

    float fondo = mix(u.y * 0.95, u.y * 0.3 + altura(centro), presion), filoCuerpo = 0.075 * u.y;
    vec3 local;
    if (parte.x < 0.5) {
      vec2 medio = pieza.zw * u * 0.5 - 0.012 * u;
      local.xy = position.xy * (medio - 0.09 * u.y) + filo.xy * (0.09 * u.y - filo.z * filoCuerpo);
      local.z = position.z * fondo - filo.w * filoCuerpo;
      vCelda = local.xy / u + pieza.zw * 0.5;
    } else {
      vec2 lugarBoton = (parte.yz + 0.5 - pieza.zw * 0.5) * u;
      local.xy = lugarBoton + filo.xy * (${RADIO_BOTON} * u.y - filo.z * 0.05 * u.y);
      float nivel = botonEn(centro + lugarBoton / vec2(1.0, aspect));
      local.z = fondo + (position.z * ${ALTO_BOTON} - filo.w * 0.05) * u.y * nivel - (0.02 + 0.03 * step(nivel, 0.02)) * u.y;
      vCelda = vec2(0.5);
    }
    vP = centro + local.xy / vec2(1.0, aspect);

    vec3 eje = normalize(vec3(azar.y - 0.5, azar.z - 0.5, azar.w - 0.5) + 0.001);
    mat3 vuelta = girar(eje, lejos * (2.5 + 4.0 * azar.w));
    float crece = smoothstep(0.0, 0.14, avance), rumbo = azar.y * 6.2832 + lejos * 1.6;
    local = vuelta * (local - vec3(0.0, 0.0, fondo * 0.5 * lejos)) * crece;
    vec3 lugar = enCuadro(centro);
    vec3 llega = vec3(vec2(cos(rumbo), sin(rumbo)) * (0.12 + 0.42 * azar.z) * lejos + lugar.xy * 0.35 * lejos, lejos * (0.18 + 0.45 * azar.w));
    vec3 cae = vec3((azar.y - 0.5) * 0.35 * lejos, 0.12 * lejos - 1.15 * lejos * lejos, 0.22 * sin(min(1.0, lejos * 1.4) * 2.2) * (0.5 + azar.w));
    lugar += mix(llega, cae, sale);
    lugar.z += 0.035 * (1.0 - presion);
    vN = vuelta * normalize(normal);
    vec3 punto = lugar + local, ojo = mirada();
    vV = ojo - punto;
    vec2 paso = 0.3 * pieza.zw * area.zw / grid;
    vColor = presion < 1.0 ? vivo((muestra(centro) + muestra(centro + paso) + muestra(centro - paso) + muestra(centro + paso * vec2(1.0, -1.0)) + muestra(centro - paso * vec2(1.0, -1.0))) * 0.2) : vec3(0.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(punto, 1.0);
  }
`;
const muroFragment = (comun, pintar) => /* glsl */ `
  ${comun}
  ${pintar}
  ${plastico}
  varying vec2 vP, vCelda;
  varying vec3 vN, vV, vColor;
  varying vec4 vEstado;
  uniform vec2 grid;
  ${botonera}
  void main() {
    if (tomar(vP).a < 0.5) discard;
    vec3 n = normalize(vN), v = normalize(vV);
    float encajada = vEstado.x;
    // Por debajo son huecas, como las de verdad.
    if (!gl_FrontFacing) { gl_FragColor = vec4(vColor * 0.34 * lampara(-n), 1.0); return; }
    vec3 obra = conTela(pintarObra(vP), vP);
    vec3 color = mix(vColor, obra, encajada);
    // Encajada, lo plano conserva el color exacto de la obra; solo filos y botones cambian con la luz.
    float luz = mix(lampara(n), lampara(n) / lampara(vec3(0.0, 0.0, 1.0)), encajada);
    if (vEstado.z < 0.5) {
      vec2 c = fract(vCelda) - 0.5;
      float cara = smoothstep(0.8, 0.98, n.z);
      luz *= 1.0 - botonEn(area.xy + area.zw * (floor((vP - area.xy) / area.zw * grid) + 0.5) / grid) * cara * (0.24 * smoothstep(0.42, 0.31, length(c)) + 0.26 * smoothstep(0.38, 0.27, length(c - vec2(0.10, -0.13))));
      luz *= mix(0.5 + 0.5 * vEstado.w, 1.0, smoothstep(0.2, 0.8, n.z));
    }
    // Un reflejo cruza el muro cada tanto y prende los botones a su paso.
    float paso = ola(vP) * reposo;
    color = color * luz + brillo(n, v) * mix(1.0, 0.55, encajada) * (1.0 + 1.6 * paso) + paso * (0.05 + 0.22 * (1.0 - smoothstep(0.9, 1.0, n.z)));
    color += vEstado.y * vec3(0.26, 0.21, 0.12);
    gl_FragColor = vec4(color, 1.0);
  }
`;

export function crearMuro({ material, comun, mirar, pintar }) {
  const lienzo = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const propios = { sale: { value: 0 }, reposo: { value: 0 }, calma: { value: null } };
  const cuerpo = new THREE.Mesh(new THREE.BufferGeometry(), material(muroVertex(comun, mirar), muroFragment(comun, pintar), { side: THREE.DoubleSide }, propios));
  const botones = new THREE.Mesh(new THREE.BufferGeometry(), cuerpo.material);
  botones.frustumCulled = false;
  cuerpo.add(botones);
  return Object.assign(cuerpo, {
    sale: propios.sale,
    reposo: propios.reposo,
    soltar() { propios.calma.value?.dispose(); },
    armar(columnas, filas, imagen, area) {
      propios.calma.value?.dispose();
      propios.calma.value = leerCalma(lienzo, imagen, area, columnas, filas);
      const piezas = repartirPiezas(columnas, filas), azares = piezas.map(() => [Math.random(), Math.random(), Math.random(), Math.random()]);
      const datos = (g, lista, sueltos) => {
        g.setAttribute("pieza", new THREE.InstancedBufferAttribute(new Float32Array(lista.flatMap((i) => piezas[i])), 4));
        g.setAttribute("azar", new THREE.InstancedBufferAttribute(new Float32Array(lista.flatMap((i) => azares[i])), 4));
        if (sueltos) g.setAttribute("parte", new THREE.InstancedBufferAttribute(new Float32Array(sueltos), 3));
        g.instanceCount = lista.length;
        return g;
      };
      const deQuien = [], lugares = [];
      piezas.forEach(([, , w, h], i) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { deQuien.push(i); lugares.push(1, x, y); } });
      cuerpo.geometry.dispose();
      botones.geometry.dispose();
      cuerpo.geometry = datos(juntar(anillos(CUERPO, [0, 0, 0], ORILLA)), piezas.map((_, i) => i));
      botones.geometry = datos(juntar(anillos(BOTON, [1, 0, 0], ORILLA_BOTON)), deQuien, lugares);
    },
  });
}

// Pieza suelta: cuerpo y cuatro botones; cada copia usa los que le tocan (1x1, 2x1 o 2x2).
export function geometriaSuelta(semillas) {
  const g = juntar(anillos(CUERPO, [0, 0, 0], ORILLA), ...[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => anillos(BOTON, [1, x, y], ORILLA_BOTON)));
  g.setAttribute("seed", new THREE.InstancedBufferAttribute(semillas, 4));
  g.instanceCount = semillas.length / 4;
  return g;
}
export const sueltaVertex = (comun, particulaComun) => /* glsl */ `
  ${comun}
  ${particulaComun}
  ${plastico}
  ${enVertice}
  attribute vec4 filo;
  attribute vec3 parte;
  varying vec3 vN, vV;
  void main() {
    float t = vida();
    vec2 o = origen();
    // Sale y regresa a su lugar, para que la obra nunca se quede sin piezas.
    float fuera = sin(t * 3.14159), cual = fract(seed.w * 13.7);
    vec2 botones = cual < 0.35 ? vec2(1.0) : cual < 0.75 ? vec2(2.0, 1.0) : vec2(2.0);
    float hay = parte.x < 0.5 || (parte.y < botones.x && parte.z < botones.y) ? 1.0 : 0.0;
    vec3 local = parte.x < 0.5
      ? vec3(position.xy * (botones * 0.5 - 0.1) + filo.xy * (0.1 - filo.z * 0.08), position.z * 1.0 - filo.w * 0.08 - 0.5)
      : vec3(parte.yz + 0.5 - botones * 0.5 + filo.xy * (${RADIO_BOTON} - filo.z * 0.05), 0.5 + position.z * ${ALTO_BOTON} - filo.w * 0.05);
    mat3 gira = girar(normalize(vec3(sin(seed.z * 40.0), cos(seed.z * 23.0), 0.6)), time * (0.35 + 0.6 * seed.w) + seed.z * 6.28);
    vec3 lugar = enCuadro(o);
    float rumbo = seed.z * 6.2832 + fuera * 1.2;
    lugar.xy = lugar.xy * (1.0 + 0.8 * fuera * alcance) + vec2(cos(rumbo), sin(rumbo)) * 0.14 * fuera * alcance;
    lugar.z = altura(o) + fuera * (0.4 + 1.6 * seed.w) * alcance;
    float lado = tamano * (0.62 + 0.4 * fract(seed.w * 7.1)) * smoothstep(0.0, 0.25, fuera) * reveal * fuerza * hay;
    vN = gira * normalize(normal);
    // Lo gris de la obra no luce en plástico: esas piezas toman un color de caja de juguetes.
    vec3 c = propio > 0.5 ? tinte : colorObra(o);
    float vida0 = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)), turno = fract(seed.z * 9.3);
    vec3 juguete = turno < 0.3 ? vec3(0.03, 0.42, 0.72) : turno < 0.58 ? vec3(0.97, 0.76, 0.12) : turno < 0.78 ? vec3(0.79, 0.10, 0.09) : vec3(0.94, 0.94, 0.90);
    vColor = propio > 0.5 ? c : mix(juguete, vivo(c), smoothstep(0.18, 0.34, vida0));
    vec3 punto = lugar + gira * local * lado;
    vV = mirada() - punto;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(punto, 1.0);
  }
`;
export const sueltaFragment = /* glsl */ `
  ${plastico}
  varying vec3 vColor, vN, vV;
  void main() { vec3 n = normalize(vN); gl_FragColor = vec4(vColor * lampara(n) + brillo(n, normalize(vV)), 1.0); }
`;
