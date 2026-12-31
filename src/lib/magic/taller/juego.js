// Juego de relojería: un bloque que sale de la obra y se vuelve caja de verdad, monedas de latón que saltan con
// cada golpe, engranes que asoman tras el marco y el vitral que estalla y se vuelve a armar.
import * as THREE from "three";
import { COMPAS } from "./fiesta.js";

const PULSO = 1 / COMPAS;
// Segundos del ciclo en que la figura que salta golpea el bloque, siempre en el pulso de la música; el último es el fuerte.
export const GOLPES = [8, 10, 12, 16].map((n) => n * PULSO);
const FUERTE = GOLPES.length - 1;
const suave = (a, b, x) => { const v = Math.min(1, Math.max(0, (x - a) / (b - a))); return v * v * (3 - 2 * v); };

// Qué tan alto va el salto en este instante: 1 es justo cuando pega.
export const saltoDe = (t) => GOLPES.reduce((alto, g, k) => Math.max(alto, (k === FUERTE ? 1.15 : 1) * (1 - ((t - g) / (k === FUERTE ? 0.5 : 0.4)) ** 2)), 0);

// Dónde va el bloque: sale de su lugar pintado, espera arriba de la figura, brinca con cada golpe y regresa.
// `fuera` va de 0 (pintado) a 1 (afuera).
export function bloqueDe(t, inicio, fin) {
  const fuera = suave(inicio, inicio + 1.6, t) * (1 - suave(fin - 1.6, fin, t));
  let brinco = 0, gira = 0;
  GOLPES.forEach((g, k) => {
    const hace = t - g;
    if (hace < 0) return;
    brinco += (k === FUERTE ? 0.2 : 0.1) * Math.exp(-3.2 * hace) * Math.sin(Math.min(Math.PI * 4, hace * 9));
    gira += (k === FUERTE ? 2 : 1) * suave(0, k === FUERTE ? 1.6 : 0.9, hace); // vueltas de un cuarto
  });
  return { fuera, brinco, gira: (gira * Math.PI) / 2, visible: t > inicio + 0.12 && t < fin - 0.12 };
}

const base = (comun) => /* glsl */ `
  ${comun}
  uniform float fuerza, alcance, tamano;
  uniform vec3 tinte;
  uniform vec4 momento, golpes; // avance, segundos y duración de su horario; segundos desde cada golpe (negativo si falta)
  uniform vec3 boca; // de dónde brotan las monedas
  const vec4 FUERA = vec4(2.0, 2.0, 2.0, 1.0);
  float azar(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  float pulso(float t) { return exp(-5.0 * fract(t * ${COMPAS.toFixed(2)})); }
  mat3 gira(vec3 e, float a) { float c = cos(a), s = sin(a), o = 1.0 - c; return mat3(c + e.x * e.x * o, e.x * e.y * o + e.z * s, e.x * e.z * o - e.y * s, e.x * e.y * o - e.z * s, c + e.y * e.y * o, e.y * e.z * o + e.x * s, e.x * e.z * o + e.y * s, e.y * e.z * o - e.x * s, c + e.z * e.z * o); }
`;
// Metal pulido: refleja un taller oscuro con dos ventanas.
export const metal = /* glsl */ `
  vec3 pulido(vec3 tono, vec3 n, vec3 ojo) {
    vec3 r = reflect(-ojo, n);
    float cielo = smoothstep(-0.5, 0.9, r.y), ventana = smoothstep(0.75, 0.93, dot(r, normalize(vec3(-0.5, 0.6, 0.65)))) + 0.55 * smoothstep(0.82, 0.96, dot(r, normalize(vec3(0.8, 0.15, 0.55))));
    float piso = smoothstep(-0.15, -0.75, r.y), canto = pow(1.0 - max(0.0, dot(n, ojo)), 3.0);
    return tono * (0.2 + 0.85 * cielo + 0.25 * max(0.0, n.z)) + tono * tono * 0.35 * piso + (tono * 0.4 + 0.6) * ventana * 0.85 + tono * canto * 0.6;
  }
`;

// ---------- bloque ----------
const bloqueVertex = (comun) => /* glsl */ `
  ${base(comun)}
  varying vec3 vN, vOjo, vCara;
  varying vec2 vU;
  void main() {
    vN = normalize((modelViewMatrix * vec4(normal, 0.0)).xyz); vCara = normal; vU = uv;
    vec4 v = modelViewMatrix * vec4(position, 1.0); vOjo = -v.xyz;
    gl_Position = fuerza > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const bloqueFragment = /* glsl */ `
  uniform sampler2D map;
  uniform vec4 frame, golpes;
  uniform vec2 cara[4]; // esquinas de la cara pintada: arriba izquierda, arriba derecha, abajo derecha, abajo izquierda
  varying vec3 vN, vOjo, vCara;
  varying vec2 vU;
  ${metal}
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo);
    // Las seis caras llevan la cara pintada de la propia obra, enderezada.
    vec2 u = mix(vec2(0.015), vec2(0.985), vU), p = mix(mix(cara[3], cara[2], u.x), mix(cara[0], cara[1], u.x), u.y);
    vec3 obra = texture2D(map, frame.xy + p * frame.zw).rgb;
    float claro = dot(obra, vec3(0.3, 0.55, 0.15)), gris = 1.0 - smoothstep(0.1, 0.32, max(obra.r, obra.g) - obra.b);
    vec3 color = obra * (0.62 + 0.6 * max(0.0, dot(n, normalize(vec3(-0.3, 0.5, 0.8)))));
    color = mix(color, pulido(obra * 1.15, n, ojo), 0.45);
    vec2 e = min(vU, 1.0 - vU); float orilla = 1.0 - smoothstep(0.0, 0.045, min(e.x, e.y));
    color = mix(color, pulido(vec3(0.86, 0.56, 0.24), n, ojo), orilla * 0.85);
    // Con cada golpe el signo se enciende.
    float prende = 0.0; for (int k = 0; k < 4; k++) if (golpes[k] >= 0.0) prende = max(prende, exp(-2.2 * golpes[k]));
    color += vec3(1.0, 0.82, 0.42) * smoothstep(0.5, 0.8, claro) * gris * (0.25 + 1.1 * prende) + vec3(1.0, 0.6, 0.2) * 0.25 * prende;
    gl_FragColor = vec4(color, 1.0);
  }
`;

// ---------- monedas ----------
const monedaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  attribute vec4 seed;
  varying vec3 vN, vOjo, vP;
  varying mat3 vGiro;
  void main() {
    // Tres golpes sueltan un puñado cada uno; el último, la mitad de todas.
    float id = float(gl_InstanceID), r = azar(id + 0.5); int cual = r < 0.17 ? 0 : r < 0.34 ? 1 : r < 0.52 ? 2 : 3;
    bool fuerte = cual == 3; float t = golpes[cual] - 0.28 * azar(id + 9.0) * (fuerte ? 2.4 : 1.0);
    float a = azar(id + 1.0) * 6.28318, abre = (0.12 + 0.34 * azar(id + 2.0)) * (0.5 + alcance) * (fuerte ? 1.35 : 1.0);
    vec3 v = vec3(cos(a) * abre * 1.15 + 0.12, 0.28 + 0.46 * azar(id + 3.0) + (fuerte ? 0.14 : 0.0), (0.1 + 0.36 * azar(id + 4.0)) * alcance);
    vec3 lugar = boca + v * t + vec3(0.0, -0.62 * t * t, 0.0);
    float mide = (0.018 + tamano * 0.36) * (0.75 + 0.5 * azar(id + 5.0)) * smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(-0.62, -0.8, lugar.y / aspect)) * fuerza;
    vec3 eje = normalize(vec3(azar(id + 6.0) - 0.5, 0.75, azar(id + 7.0) - 0.5));
    vGiro = gira(eje, t * (5.0 + 5.0 * azar(id + 8.0)) + id);
    vP = position; vN = normal;
    vec4 w = modelViewMatrix * vec4(lugar + vGiro * position * mide, 1.0); vOjo = -w.xyz;
    vGiro = mat3(normalize(modelViewMatrix[0].xyz), normalize(modelViewMatrix[1].xyz), normalize(modelViewMatrix[2].xyz)) * vGiro;
    gl_Position = t > 0.0 && t < 3.6 && mide > 0.001 ? projectionMatrix * w : FUERA;
  }
`;
const monedaFragment = /* glsl */ `
  uniform vec3 tinte;
  varying vec3 vN, vOjo, vP;
  varying mat3 vGiro;
  ${metal}
  // Relieve de la moneda: un engrane alrededor de un cristal de seis lados.
  float alto(vec2 p) {
    float r = length(p), a = atan(p.y, p.x), diente = 0.55 + 0.055 * smoothstep(-0.25, 0.25, cos(a * 10.0));
    float seis = r * cos(mod(a + 0.5236, 1.0472) - 0.5236);
    return smoothstep(0.86, 0.9, r) + smoothstep(diente + 0.03, diente - 0.03, r) * smoothstep(0.38, 0.42, r) + smoothstep(0.29, 0.1, seis);
  }
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo);
    if (abs(n.z) > 0.6) { vec2 e = vec2(0.02, 0.0); n = normalize(vec3(-vec2(alto(vP.xy + e.xy) - alto(vP.xy - e.xy), alto(vP.xy + e.yx) - alto(vP.xy - e.yx)) * 0.7, sign(n.z))); }
    n = normalize(vGiro * n);
    vec3 color = pulido(tinte, n, ojo) * (abs(vN.z) > 0.6 ? 0.72 + 0.32 * alto(vP.xy) : 0.85);
    gl_FragColor = vec4(color, 1.0);
  }
`;

// ---------- engranes ----------
const engraneVertex = (comun) => /* glsl */ `
  ${base(comun)}
  attribute vec4 seed, rueda; // rueda: lugar x, lugar y, radio, vueltas por diente (con signo)
  varying vec3 vN, vOjo;
  varying float vCual, vRadio;
  void main() {
    float id = float(gl_InstanceID);
    // Como reloj: avanza un diente en cada golpe de la música, con un pequeño rebote.
    float g = time * ${COMPAS.toFixed(2)}, f = fract(g), paso = floor(g) + 1.0 - exp(-9.0 * f) * cos(f * 16.0);
    float a = paso * rueda.w, sale = smoothstep(0.0, 1.0, (momento.y - 0.11 * id) / 0.7) * smoothstep(0.0, 1.0, (momento.z - momento.y - 0.05 * id) / 0.7) * step(0.95, reveal);
    float c = cos(a), s = sin(a), r = rueda.z * sale * (1.0 + 0.35 * sin(3.14159 * sale) * (1.0 - sale));
    vec3 p = vec3(c * position.x - s * position.y, s * position.x + c * position.y, position.z);
    vN = normalize((modelViewMatrix * vec4(c * normal.x - s * normal.y, s * normal.x + c * normal.y, normal.z, 0.0)).xyz);
    vCual = mod(id, 3.0); vRadio = length(position.xy);
    vec4 v = modelViewMatrix * vec4(vec3(rueda.xy, -0.045 + 0.012 * mod(id, 2.0)) + p * vec3(r, r, 0.045), 1.0); vOjo = -v.xyz;
    gl_Position = sale > 0.01 && fuerza > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const engraneFragment = /* glsl */ `
  uniform vec3 tinte;
  varying vec3 vN, vOjo;
  varying float vCual, vRadio;
  ${metal}
  void main() {
    vec3 tono = vCual < 0.5 ? tinte : vCual < 1.5 ? vec3(0.80, 0.38, 0.20) : vec3(0.22, 0.55, 0.56);
    float surco = smoothstep(0.012, 0.004, abs(vRadio - 0.74)) + smoothstep(0.012, 0.004, abs(vRadio - 0.36));
    gl_FragColor = vec4(pulido(tono, normalize(vN), normalize(vOjo)) * (1.0 - 0.5 * surco), 1.0);
  }
`;

// ---------- vidrios del vitral ----------
const vidrioVertex = (comun) => /* glsl */ `
  ${base(comun)}
  attribute vec4 seed;
  varying vec3 vN, vOjo;
  varying vec2 vObra, vU;
  varying float vAlfa;
  void main() {
    float id = float(gl_InstanceID), a = momento.x - 0.03 * seed.w, sale = 1.0 - pow(1.0 - clamp(a / 0.3, 0.0, 1.0), 3.0), vuelve = smoothstep(0.62, 0.97, a), s = sale * (1.0 - vuelve);
    vec3 origen = enCuadro(seed.xy); float grande = (0.03 + tamano * 0.75) * (0.6 + 0.8 * seed.z);
    // Cada pedazo es un cuadrilátero disparejo, como los del vitral.
    vec2 q = position.xy, k = sign(q); q += 0.24 * vec2(azar(id + k.x * 3.0 + k.y * 7.0), azar(id + 40.0 + k.x * 5.0 + k.y * 2.0)) - 0.12;
    // Vuelan hacia afuera y se quedan girando alrededor del cuadro: el centro queda libre.
    float rumbo = atan(origen.y, origen.x) + (azar(id + 2.0) - 0.5) * 0.7 + s * 0.9 + 0.12 * momento.y * s, lejos = 0.62 + 0.42 * alcance * azar(id + 3.0);
    vec3 fuera = vec3(cos(rumbo) * lejos, sin(rumbo) * lejos * aspect * 0.92, 0.12 + 0.6 * alcance * azar(id + 4.0));
    vec3 lugar = mix(origen + vec3(0.0, 0.0, 0.012), fuera, s) + vec3(0.0, 0.0, 0.25 * alcance * sin(3.14159 * s));
    mat3 g = gira(normalize(vec3(azar(id + 5.0) - 0.5, azar(id + 6.0) - 0.5, azar(id + 7.0) - 0.4)), s * (3.0 + 4.0 * azar(id + 8.0)) + s * time * (0.8 + azar(id + 9.0)));
    vU = position.xy + 0.5; vObra = seed.xy + q * grande * vec2(1.0, 1.0 / aspect);
    vN = normalize((modelViewMatrix * vec4(g * vec3(0.0, 0.0, 1.0), 0.0)).xyz);
    vec4 v = modelViewMatrix * vec4(lugar + g * vec3(q * grande * (0.55 + 0.45 * s), 0.0), 1.0); vOjo = -v.xyz;
    vAlfa = fuerza * smoothstep(0.0, 0.1, s);
    gl_Position = vAlfa > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const vidrioFragment = /* glsl */ `
  uniform sampler2D map;
  uniform vec4 frame;
  varying vec3 vN, vOjo;
  varying vec2 vObra, vU;
  varying float vAlfa;
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo); if (dot(n, ojo) < 0.0) n = -n;
    vec3 obra = texture2D(map, frame.xy + clamp(vObra, 0.0, 1.0) * frame.zw).rgb; float gris = dot(obra, vec3(0.3, 0.55, 0.15));
    // Vidrio a contraluz: el color de la obra, más vivo y encendido.
    vec3 vidrio = max(vec3(0.0), mix(vec3(gris), obra, 1.9)) * 1.25 + obra * 0.12, r = reflect(-ojo, n);
    float brillo = smoothstep(0.8, 0.97, dot(r, normalize(vec3(-0.4, 0.6, 0.7)))), canto = pow(1.0 - dot(n, ojo), 2.5);
    vec2 e = min(vU, 1.0 - vU); float plomo = 1.0 - smoothstep(0.05, 0.08, min(e.x, e.y));
    vec3 color = mix(vidrio + 0.75 * brillo + 0.35 * canto, vec3(0.13, 0.12, 0.13) + 0.5 * brillo + 0.25 * canto, plomo);
    gl_FragColor = vec4(color, vAlfa * mix(0.8 + 0.2 * brillo, 1.0, plomo));
    if (gl_FragColor.a < 0.02) discard;
  }
`;

// ---------- formas ----------
function engrane(dientes = 14) {
  const forma = new THREE.Shape(), punto = (r, a, primero) => forma[primero ? "moveTo" : "lineTo"](r * Math.cos(a), r * Math.sin(a));
  for (let k = 0; k < dientes; k++) [[0.86, 0], [0.86, 0.22], [1, 0.36], [1, 0.64], [0.86, 0.78]].forEach(([r, f], j) => punto(r, ((k + f) / dientes) * 2 * Math.PI, !k && !j));
  forma.closePath();
  const centro = new THREE.Path(); centro.absarc(0, 0, 0.13, 0, 2 * Math.PI, true); forma.holes.push(centro);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * 2 * Math.PI, h = new THREE.Path();
    h.absarc(0, 0, 0.65, a + 0.2, a + 1.05, false); h.absarc(0, 0, 0.4, a + 0.93, a + 0.32, true); h.closePath();
    forma.holes.push(h);
  }
  return new THREE.ExtrudeGeometry(forma, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.025, bevelSegments: 1, curveSegments: 7 }).translate(0, 0, -0.3);
}
// Ruedas alrededor del marco, cada una tocando a la anterior: así de verdad se mueven unas a otras.
export function ruedas(aspecto, cuantas) {
  const w = 0.52, h = 0.5 * aspecto + 0.02, vuelta = 4 * (w + h), radios = [0.12, 0.075, 0.1, 0.065], lista = [];
  const en = (d) => { d = ((d % vuelta) + vuelta) % vuelta; return d < 2 * w ? [-w + d, h] : d < 2 * w + 2 * h ? [w, h - (d - 2 * w)] : d < 4 * w + 2 * h ? [w - (d - 2 * w - 2 * h), -h] : [-w, -h + (d - 4 * w - 2 * h)]; };
  for (let d = 0.16, k = 0; k < cuantas && d < vuelta - 0.08; k++) {
    const r = radios[k % 4], [x, y] = en(d);
    lista.push([x, y, r, ((k % 2 ? -1 : 1) * 2 * Math.PI) / 14]);
    // El siguiente centro queda a la suma de los dos radios, midiendo en línea recta aunque doble la esquina.
    let sigue = d + 0.02;
    const lejos = r + radios[(k + 1) % 4];
    while (sigue < vuelta + 1 && Math.hypot(en(sigue)[0] - x, en(sigue)[1] - y) < lejos * 0.94) sigue += 0.004;
    d = sigue;
  }
  return lista;
}

export function crearJuego({ material, comun, propios, codigo, semillas, aspecto }) {
  const vec4 = (...v) => ({ value: new THREE.Vector4(...v) });
  const suyos = { ...propios, momento: vec4(0, 0, 1, 0), golpes: vec4(-1, -1, -1, -1), boca: { value: new THREE.Vector3() }, cara: { value: [0, 1, 2, 3].map(() => new THREE.Vector2()) } };
  const instanciada = (forma, extra = {}) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = forma.index;
    for (const n in forma.attributes) g.setAttribute(n, forma.attributes[n]);
    g.setAttribute("seed", new THREE.InstancedBufferAttribute(semillas, 4));
    for (const n in extra) g.setAttribute(n, extra[n]);
    return g;
  };
  if (codigo === 50) return new THREE.Mesh(instanciada(new THREE.BoxGeometry(2, 2, 2)), material(bloqueVertex(comun), bloqueFragment, {}, suyos));
  if (codigo === 51) return new THREE.Mesh(instanciada(new THREE.CylinderGeometry(1, 1, 0.2, 28).rotateX(Math.PI / 2)), material(monedaVertex(comun), monedaFragment, {}, suyos));
  if (codigo === 52) {
    const lista = ruedas(aspecto, 60), malla = new THREE.Mesh(instanciada(engrane(), { rueda: new THREE.InstancedBufferAttribute(new Float32Array(lista.flat()), 4) }), material(engraneVertex(comun), engraneFragment, {}, suyos));
    malla.userData.ruedas = lista.length;
    return malla;
  }
  const malla = new THREE.Mesh(instanciada(new THREE.PlaneGeometry(1, 1)), material(vidrioVertex(comun), vidrioFragment, { transparent: true, side: THREE.DoubleSide }, suyos));
  malla.renderOrder = 3;
  return malla;
}
