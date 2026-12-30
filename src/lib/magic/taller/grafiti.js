// Grafiti vivo: latas que pintan solas, manchas que revientan en la pared detrás del cuadro, goterones que escurren
// del marco, pintura que salta hacia quien mira y dibujos de neón que se trazan alrededor.
import * as THREE from "three";
import { COMPAS } from "./fiesta.js";

const base = (comun) => /* glsl */ `
  ${comun}
  uniform float fuerza, alcance, tamano;
  uniform vec3 tinte;
  uniform vec4 momento, golpes; // avance, segundos y duración de su horario; segundos desde cada golpe (negativo si falta)
  const vec4 FUERA = vec4(2.0, 2.0, 2.0, 1.0);
  float azar(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  float pulso() { return exp(-5.0 * fract(time * ${COMPAS.toFixed(2)})); }
  // Seis aerosoles; ninguno toma el color de la obra, para que se lean sobre ella.
  vec3 aerosol(float n) {
    n = mod(n, 6.0);
    return n < 0.5 ? vec3(1.0, 0.10, 0.45) : n < 1.5 ? vec3(0.03, 0.72, 0.95) : n < 2.5 ? vec3(1.0, 0.76, 0.04) : n < 3.5 ? vec3(0.42, 0.90, 0.12) : n < 4.5 ? vec3(0.48, 0.20, 0.98) : vec3(1.0, 0.32, 0.06);
  }
  // Orillas de lo que de verdad se ve: la impresión puede recortar la obra.
  vec4 orillas() { return vec4(enCuadro(area.xy).xy, enCuadro(area.xy + area.zw).xy); }
  float entra() { return smoothstep(0.0, 0.9, momento.y) * smoothstep(0.0, 0.9, momento.z - momento.y) * step(0.95, reveal); }
  // Las latas van por los lados del cuadro, de arriba abajo, y sueltan pintura a ratos.
  vec3 lugarLata(float k, float t) {
    float lado = k < 0.5 ? -1.0 : 1.0, va = t * (0.75 + 0.13 * k) + k * 2.1;
    if (k > 1.5) return vec3(0.42 * sin(va), 0.5 * aspect + 0.17, 0.22);
    return vec3(lado * (0.67 + 0.02 * sin(va * 1.7)), 0.36 * aspect * sin(va), 0.20 + 0.05 * sin(va * 1.3));
  }
  float suelta(float k, float t) { return smoothstep(0.1, 0.35, sin(t * 1.9 + k * 2.3)); }
  vec3 rumboLata(float k) { return normalize(k > 1.5 ? vec3(0.0, -0.75, -0.65) : vec3(k < 0.5 ? 0.8 : -0.8, 0.0, -0.6)); }
`;
const mojado = /* glsl */ `
  // Pintura fresca: color pleno, una ventana reflejada y el canto claro.
  vec3 fresca(vec3 tono, vec3 n, vec3 ojo) {
    vec3 r = reflect(-ojo, n);
    float sol = 0.5 + 0.5 * dot(n, normalize(vec3(-0.35, 0.7, 0.6)));
    float ventana = smoothstep(0.86, 0.94, dot(r, normalize(vec3(-0.4, 0.6, 0.7)))) + 0.4 * smoothstep(0.9, 0.97, dot(r, normalize(vec3(0.7, 0.2, 0.65))));
    return tono * (0.45 + 0.65 * sol) + 0.85 * ventana + tono * 0.35 * pow(1.0 - max(0.0, dot(n, ojo)), 3.0);
  }
`;

// ---------- latas ----------
const lataVertex = (comun) => /* glsl */ `
  ${base(comun)}
  varying vec3 vN, vOjo, vP, vTono;
  void main() {
    float k = float(gl_InstanceID), t = momento.y, e = entra();
    // Primero se agita, como toda lata antes de pintar, y luego se mueve con el ritmo.
    float agita = smoothstep(0.7, 1.1, t) * smoothstep(2.5, 2.1, t);
    vec3 lugar = lugarLata(k, t), r = rumboLata(k);
    lugar += (k > 1.5 ? vec3(0.0, 0.9, 0.0) : vec3(sign(lugar.x) * 0.7, 0.0, 0.0)) * (1.0 - e) + vec3(0.0, 0.045, 0.0) * agita * sin(t * 34.0 + k);
    float lado = 0.16 * sin(t * 2.1 + k) + 0.35 * agita * sin(t * 17.0) + (k > 1.5 ? 2.1 : 0.0), c = cos(lado), s = sin(lado);
    float mide = (0.055 + 0.07 * tamano) * (1.0 + 0.05 * pulso());
    // La boquilla mira hacia el cuadro.
    float g = atan(-r.z, r.x), cg = cos(g), sg = sin(g);
    mat3 m = mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0) * mat3(cg, 0.0, -sg, 0.0, 1.0, 0.0, sg, 0.0, cg);
    vP = position; vTono = aerosol(k * 1.0 + (k > 1.5 ? 1.0 : 0.0)); vN = normalize((modelViewMatrix * vec4(m * normal, 0.0)).xyz);
    vec4 v = modelViewMatrix * vec4(lugar + m * position * mide, 1.0); vOjo = -v.xyz;
    gl_Position = e > 0.01 && fuerza > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const lataFragment = /* glsl */ `
  varying vec3 vN, vOjo, vP, vTono;
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo), r = reflect(-ojo, n);
    float a = atan(vP.z, vP.x), y = vP.y;
    // Etiqueta propia: banda de color que escurre sobre metal.
    float orilla = 0.35 + 0.18 * sin(a * 3.0) + 0.12 * sin(a * 7.0 + 1.0);
    float banda = step(-1.45, y) * step(y, 1.12), pinta = step(orilla, y) * banda, franja = step(abs(y + 0.75), 0.12) * banda;
    bool tapa = y > 1.62;
    vec3 tono = tapa ? vTono : mix(vec3(0.80, 0.82, 0.86), vTono, max(pinta, franja));
    if (!tapa && banda > 0.5 && pinta < 0.5 && franja < 0.5) tono = vec3(0.075, 0.075, 0.09);
    float metal = tapa ? 0.15 : 1.0 - 0.75 * banda, cielo = smoothstep(-0.4, 0.9, r.y);
    float ventana = smoothstep(0.80, 0.92, dot(r, normalize(vec3(-0.6, 0.35, 0.7)))) + 0.5 * smoothstep(0.10, 0.03, abs(r.x - 0.62)) * step(0.0, r.z + 0.4);
    vec3 color = tono * (0.35 + 0.55 * max(0.0, dot(n, normalize(vec3(-0.3, 0.5, 0.8)))) + 0.4 * metal * cielo) + (0.25 + 0.6 * metal) * ventana + tono * 0.3 * pow(1.0 - max(0.0, dot(n, ojo)), 3.0);
    gl_FragColor = vec4(color, 1.0);
  }
`;
const nieblaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  varying vec3 vTono;
  varying vec2 vU;
  varying float vAlfa;
  void main() {
    float id = float(gl_InstanceID), k = mod(id, 3.0), dura = 0.55 + 0.35 * azar(id), edad = fract(momento.y / dura + azar(id + 3.0)), nace = momento.y - edad * dura;
    vec3 r = rumboLata(k), desvia = vec3(azar(id + 5.0) - 0.5, azar(id + 6.0) - 0.5, azar(id + 7.0) - 0.5);
    vec3 boca = lugarLata(k, nace) + (k > 1.5 ? vec3(0.0, -0.14, 0.0) : vec3(0.0, 0.10 + 0.08 * tamano, 0.0)) + r * 0.05;
    float abre = 1.0 - pow(1.0 - edad, 2.0);
    vec3 lugar = boca + (r + desvia * 0.75) * abre * (0.16 + 0.22 * alcance);
    float mide = (0.012 + 0.085 * abre) * (0.6 + 0.8 * azar(id + 9.0));
    vU = position.xy * 2.0; vTono = aerosol(k + (k > 1.5 ? 1.0 : 0.0));
    vAlfa = suelta(k, nace) * step(2.4, nace) * entra() * fuerza * (1.0 - edad) * smoothstep(0.0, 0.06, edad) * 0.55;
    vec4 v = modelViewMatrix * vec4(lugar, 1.0); v.xy += position.xy * 2.0 * mide * length(modelViewMatrix[0].xyz);
    gl_Position = vAlfa > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const nieblaFragment = /* glsl */ `
  varying vec3 vTono;
  varying vec2 vU;
  varying float vAlfa;
  void main() {
    float r = length(vU); if (r > 1.0) discard;
    // Neblina con grano: gotitas finas, no humo.
    float grano = 0.7 + 0.6 * fract(sin(dot(floor(gl_FragCoord.xy * 0.5), vec2(12.9898, 78.233))) * 43758.5453);
    gl_FragColor = vec4(vTono * 1.05, vAlfa * exp(-3.2 * r * r) * grano);
  }
`;

// ---------- manchas en la pared ----------
const manchaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  varying vec2 vU;
  varying vec3 vTono, vOjo;
  varying mat3 vMarco;
  varying float vId, vEdad, vAlfa;
  void main() {
    float id = float(gl_InstanceID), r = azar(id + 0.5); int cual = r < 0.16 ? 0 : r < 0.34 ? 1 : r < 0.54 ? 2 : 3;
    float t = golpes[cual] - 0.35 * azar(id + 9.0) * (cual == 3 ? 1.0 : 0.5);
    // Alrededor del marco, repartidas, siempre asomando por detrás.
    float a = 2.39996 * id + 0.5 * azar(id + 1.0); vec2 d = vec2(cos(a), sin(a)); vec4 o = orillas(); d /= max(abs(d.x) / o.z, abs(d.y) / o.w);
    float mide = (0.10 + 0.26 * tamano) * (0.55 + 1.15 * pow(azar(id + 2.0), 2.0));
    vec2 lugar = d * (1.03 + 0.62 * alcance * azar(id + 3.0));
    float crece = t < 0.0 ? 0.0 : 1.0 - exp(-13.0 * t) * cos(t * 16.0);
    vId = id; vEdad = t; vTono = aerosol(floor(azar(id + 4.0) * 6.0));
    vAlfa = fuerza * smoothstep(0.0, 1.1, momento.z - momento.y - 0.6 * azar(id + 6.0)) * step(0.0, t);
    // El dibujo deja lugar abajo para lo que escurre.
    vU = vec2(position.x * 2.4, position.y * 4.0 - 0.8);
    vMarco = mat3(normalize(modelViewMatrix[0].xyz), normalize(modelViewMatrix[1].xyz), normalize(modelViewMatrix[2].xyz));
    vec4 v = modelViewMatrix * vec4(lugar + vU * mide * crece, -0.030 + 0.0004 * mod(id, 30.0), 1.0); vOjo = -v.xyz;
    gl_Position = vAlfa > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const manchaFragment = /* glsl */ `
  varying vec2 vU;
  varying vec3 vTono, vOjo;
  varying mat3 vMarco;
  varying float vId, vEdad, vAlfa;
  float azar(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  ${mojado}
  // Qué tan adentro de la pintura: el charco con sus picos, gotas sueltas y tres hilos que bajan.
  float charco(vec2 p) {
    float a = atan(p.y, p.x), l = length(p);
    float borde = 0.44 + 0.09 * sin(a * 3.0 + vId) + 0.07 * sin(a * 5.0 + vId * 2.3) + 0.30 * pow(0.5 + 0.5 * sin(a * 9.0 + vId * 1.7), 7.0) * (0.45 + 0.55 * sin(a * 2.0 + vId * 3.1));
    float h = (borde - l) * 2.6;
    for (int k = 0; k < 5; k++) {
      float n = vId * 7.0 + float(k), b = azar(n) * 6.28318, r = 0.03 + 0.07 * azar(n + 0.3);
      h = max(h, (r - length(p - vec2(cos(b), sin(b)) * (0.68 + 0.36 * azar(n + 0.6)))) * 6.0);
    }
    for (int k = 0; k < 3; k++) {
      float n = vId * 5.0 + float(k), x = (float(k) - 1.0) * 0.26 + 0.12 * (azar(n) - 0.5), baja = (0.5 + 1.5 * azar(n + 0.2)) * (1.0 - exp(-0.55 * max(0.0, vEdad - 0.25)));
      float ancho = 0.035 + 0.03 * azar(n + 0.4), y = clamp(p.y, -0.25 - baja, -0.1);
      h = max(h, (ancho * (1.0 + 0.7 * smoothstep(0.16, 0.0, abs(p.y + 0.25 + baja))) - length(p - vec2(x, y))) * 9.0);
    }
    return h;
  }
  void main() {
    float h = charco(vU), alfa = smoothstep(0.0, 0.05 + min(0.12, fwidth(h)), h); if (alfa * vAlfa < 0.02) discard;
    vec2 e = vec2(0.02, 0.0); vec2 baja = vec2(min(0.35, charco(vU + e)) - min(0.35, h), min(0.35, charco(vU + e.yx)) - min(0.35, h)) / 0.02;
    vec3 n = normalize(vMarco * normalize(vec3(-baja * 0.35, 1.0)));
    gl_FragColor = vec4(fresca(vTono, n, normalize(vOjo)), alfa * vAlfa);
  }
`;

// ---------- goterones y pintura que salta: esferas estiradas ----------
const goteronVertex = (comun) => /* glsl */ `
  ${base(comun)}
  varying vec3 vN, vOjo, vTono;
  void main() {
    float id = float(gl_InstanceID), t = momento.y - 2.6 * azar(id + 1.0);
    // Cuelgan de la orilla de abajo; unos bajan mucho y otros apenas.
    vec4 o = orillas(); float x = mix(o.x, o.z, 0.03 + 0.94 * fract(id * 0.618 + 0.2)), largo = (0.05 + 0.42 * alcance * pow(azar(id + 2.0), 1.6)) * (1.0 - exp(-0.42 * max(0.0, t)));
    float ancho = (0.007 + 0.016 * tamano) * (0.6 + 0.8 * azar(id + 3.0)) * smoothstep(0.0, 0.5, t) * smoothstep(0.0, 1.2, momento.z - momento.y);
    float baja = 0.5 - 0.5 * position.y, bulbo = 1.0 + 0.75 * smoothstep(0.62, 0.95, baja) - 0.25 * smoothstep(0.1, 0.5, baja) * smoothstep(0.9, 0.5, baja);
    vec3 p = vec3(position.xz * ancho * bulbo, 0.0).xzy;
    vec3 lugar = vec3(x + p.x, o.y + 0.012 - (position.y > 0.0 ? 0.0 : largo) + position.y * ancho * 1.3, 0.012 + p.z + 0.004 * pulso());
    vN = normalize((modelViewMatrix * vec4(normal, 0.0)).xyz); vTono = aerosol(floor(azar(id + 5.0) * 6.0));
    vec4 v = modelViewMatrix * vec4(lugar, 1.0); vOjo = -v.xyz;
    gl_Position = ancho > 0.0005 && fuerza > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const chorroVertex = (comun) => /* glsl */ `
  ${base(comun)}
  varying vec3 vN, vOjo, vTono;
  void main() {
    float id = float(gl_InstanceID), r = azar(id + 0.5); int cual = r < 0.15 ? 0 : r < 0.32 ? 1 : r < 0.5 ? 2 : 3; bool fuerte = cual == 3;
    float t = golpes[cual] - 0.10 * azar(id + 9.0), a = azar(id + 1.0) * 6.28318;
    vec2 d = vec2(cos(a), sin(a)); vec3 nace = vec3(d * vec2(0.36, 0.36 * aspect), 0.30);
    vec3 v0 = vec3(d * (0.35 + 0.75 * azar(id + 2.0)) * (0.6 + alcance), (0.45 + 1.0 * azar(id + 3.0)) * alcance) * (fuerte ? 1.2 : 0.85); v0.y += 0.35;
    vec3 lugar = nace + v0 * t + vec3(0.0, -0.75 * t * t, 0.0), va = v0 + vec3(0.0, -1.5 * t, 0.0);
    float mide = (0.007 + 0.060 * tamano * pow(azar(id + 4.0), 2.0) + 0.010 * tamano) * smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(1.1, 1.9, t)) * fuerza;
    // Se estira hacia donde vuela y tiembla como líquido.
    vec3 eje = normalize(va); float largo = 1.0 + 0.9 * length(va) * exp(-1.6 * t) + 0.15 * sin(t * 22.0 + id);
    vec3 p = position; p += eje * dot(p, eje) * (largo - 1.0);
    vec3 n = normal - eje * dot(normal, eje) * (1.0 - 1.0 / largo);
    vN = normalize((modelViewMatrix * vec4(n, 0.0)).xyz); vTono = aerosol(floor(azar(id + 5.0) * 6.0));
    vec4 v = modelViewMatrix * vec4(lugar + p * mide, 1.0); vOjo = -v.xyz;
    gl_Position = t > 0.0 && mide > 0.0004 ? projectionMatrix * v : FUERA;
  }
`;
const gotaFragment = /* glsl */ `
  varying vec3 vN, vOjo, vTono;
  ${mojado}
  void main() { gl_FragColor = vec4(fresca(vTono, normalize(vN), normalize(vOjo)), 1.0); }
`;

// ---------- neones ----------
const neonVertex = (comun) => /* glsl */ `
  ${base(comun)}
  attribute vec4 trazo; // parte del trazo, cuál dibujo, centro x, centro y
  uniform float grueso;
  varying vec3 vN, vOjo, vTono;
  varying float vPrende, vFalta;
  void main() {
    float k = trazo.y, t = momento.y - 0.38 * k, queda = momento.z - momento.y - 0.10 * k;
    // Se dibuja de un jalón, parpadea como tubo recién prendido y luego late con la música.
    vFalta = smoothstep(0.0, 1.1, t) * 1.02 - trazo.x;
    float parpadea = t < 1.9 ? step(0.35, fract(sin(floor(t * 17.0) + k) * 437.5)) * 0.75 + 0.25 : 1.0;
    vPrende = parpadea * (0.72 + 0.5 * exp(-4.0 * fract(time * ${COMPAS.toFixed(2)} + 0.5 * mod(k, 2.0)))) * smoothstep(0.0, 0.5, queda) * fuerza;
    vec2 c = trazo.zw; float baila = 1.0 + 0.06 * pulso(), g = 0.07 * sin(time * 1.3 + k * 1.9), cg = cos(g), sg = sin(g);
    vec2 d = (position.xy - c) * baila; d = vec2(cg * d.x - sg * d.y, sg * d.x + cg * d.y);
    vec3 p = vec3(c + d, position.z + 0.05 + 0.10 * alcance * (0.6 + 0.4 * sin(time * 0.9 + k * 2.0))) + normal * grueso * (0.6 + 0.8 * tamano);
    vN = normalize((modelViewMatrix * vec4(normal, 0.0)).xyz); vTono = mix(aerosol(k), vec3(1.0), 0.05);
    vec4 v = modelViewMatrix * vec4(p, 1.0); vOjo = -v.xyz;
    gl_Position = vPrende > 0.01 && reveal > 0.95 ? projectionMatrix * v : FUERA;
  }
`;
const neonFragment = (halo) => /* glsl */ `
  varying vec3 vN, vOjo, vTono;
  varying float vPrende, vFalta;
  void main() {
    if (vFalta < 0.0) discard;
    float f = max(0.0, dot(normalize(vN), normalize(vOjo))), punta = exp(-vFalta * 40.0);
    ${halo ? "gl_FragColor = vec4(vTono * vPrende, pow(f, 3.0) * 0.42 * min(1.0, vPrende));" : "gl_FragColor = vec4(mix(vTono * 1.1, vec3(1.0), 0.75 * pow(f, 2.5) * min(1.0, vPrende) + punta) * (0.35 + 0.75 * vPrende), 1.0);"}
  }
`;
// Dibujos de barda, en una caja de -1 a 1. Los que cierran repiten su primer punto.
const estrella = Array.from({ length: 11 }, (_, k) => { const a = Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 0.42 : 1; return [r * Math.cos(a), r * Math.sin(a)]; });
const corazon = Array.from({ length: 29 }, (_, k) => { const a = (k / 28) * 2 * Math.PI; return [Math.sin(a) ** 3, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 15]; });
const espiral = Array.from({ length: 30 }, (_, k) => { const a = k * 0.5, r = 0.08 + (k / 29) * 0.9; return [r * Math.cos(a), r * Math.sin(a)]; });
const DIBUJOS = [
  { lugar: [-0.30, 1, 0.13], tam: 0.125, puntos: [[-1, -0.6], [-1.05, 0.55], [-0.5, 0], [0, 0.85], [0.5, 0], [1.05, 0.55], [1, -0.6], [-1, -0.6]] }, // corona
  { lugar: [0.64, 0.62, 0], tam: 0.095, puntos: corazon },
  { lugar: [-0.63, 0.45, 0], tam: 0.13, puntos: [[0.25, 1], [-0.55, -0.05], [0.05, -0.05], [-0.3, -1], [0.55, 0.2], [-0.05, 0.2], [0.25, 1]] }, // rayo
  { lugar: [0.64, -0.55, 0], tam: 0.11, puntos: estrella },
  { lugar: [-0.63, -0.62, 0], tam: 0.095, puntos: espiral },
  { lugar: [0.32, 1, 0.11], tam: 0.12, puntos: [[-1, -0.35], [-0.5, 0.35], [0, -0.25], [0.5, 0.3], [1, 0], [0.55, 0.62], [1, 0], [0.45, -0.4]] }, // flecha que serpentea
];
function tubos(aspecto) {
  const pos = [], nor = [], trazo = [], indice = [];
  DIBUJOS.forEach(({ lugar: [x, y, arriba], tam, puntos }, k) => {
    const cx = x, cy = y * 0.5 * aspecto + arriba;
    // Un anillo en cada punto del camino, orientado a media esquina: así las puntas quedan agudas y sin torcerse.
    const p = puntos.map(([a, b]) => new THREE.Vector2(cx + a * tam, cy + b * tam)), n = p.length, cierra = p[0].distanceTo(p[n - 1]) < 1e-4;
    const largos = p.map((v, i) => (i ? v.distanceTo(p[i - 1]) : 0)), total = largos.reduce((a, b) => a + b, 0);
    const primero = pos.length / 3; let va = 0, anillos = 0;
    const anillo = (v, tangente, u) => { for (let j = 0; j <= 8; j++) { const a = (j / 8) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); nor.push(-tangente.y * c, tangente.x * c, s); pos.push(v.x, v.y, 0); trazo.push(u, k, cx, cy); } anillos++; };
    for (let i = 0; i < n; i++) {
      va += largos[i];
      const antes = i ? p[i].clone().sub(p[i - 1]).normalize() : null, sigue = i < n - 1 ? p[i + 1].clone().sub(p[i]).normalize() : null;
      const otra = cierra ? (i === 0 ? p[n - 1].clone().sub(p[n - 2]).normalize() : i === n - 1 ? p[1].clone().sub(p[0]).normalize() : null) : null;
      const a = antes ?? otra ?? sigue, b = sigue ?? otra ?? antes, media = a.clone().add(b);
      anillo(p[i], media.length() > 0.2 ? media.normalize() : b, va / total);
      // Puntos intermedios para que el trazo avance parejo.
      if (i < n - 1) for (let m = 1; m < 5; m++) anillo(p[i].clone().lerp(p[i + 1], m / 5), sigue, (va + (largos[i + 1] * m) / 5) / total);
    }
    for (let i = 0; i < anillos - 1; i++) for (let j = 0; j < 8; j++) { const a = primero + i * 9 + j, b = a + 9; indice.push(a, a + 1, b, b, a + 1, b + 1); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("trazo", new THREE.Float32BufferAttribute(trazo, 4));
  g.setIndex(indice);
  return g;
}

function lata() {
  const perfil = [[0, -1.55], [0.86, -1.55], [1, -1.42], [0.96, -1.36], [1, -1.3], [1, 1.12], [1.04, 1.16], [0.96, 1.24], [0.78, 1.44], [0.5, 1.55], [0.5, 1.63], [0.36, 1.64], [0.36, 2.02], [0.3, 2.08], [0, 2.08]];
  return new THREE.LatheGeometry(perfil.map(([x, y]) => new THREE.Vector2(x, y)), 28);
}

export function crearGrafiti({ material, comun, propios, codigo, aspecto }) {
  const vec4 = (...v) => ({ value: new THREE.Vector4(...v) });
  const suyos = { ...propios, momento: vec4(0, 0, 1, 0), golpes: vec4(-1, -1, -1, -1), boca: { value: new THREE.Vector3() } };
  const copias = (forma) => { const g = new THREE.InstancedBufferGeometry(); g.index = forma.index; for (const n in forma.attributes) g.setAttribute(n, forma.attributes[n]); return g; };
  const malla = (forma, vertice, fragmento, opciones = {}, extra = {}) => new THREE.Mesh(forma, material(vertice(comun), fragmento, opciones, { ...suyos, ...extra }));
  if (codigo === 54) {
    // La neblina cuelga de las latas: salen y se van juntas.
    const latas = malla(copias(lata()), lataVertex, lataFragment, { side: THREE.DoubleSide }), niebla = malla(copias(new THREE.PlaneGeometry(1, 1)), nieblaVertex, nieblaFragment, { transparent: true, depthWrite: false });
    niebla.geometry.instanceCount = 150; niebla.renderOrder = 4; niebla.frustumCulled = false;
    latas.add(niebla);
    return latas;
  }
  if (codigo === 55) { const m = malla(copias(new THREE.PlaneGeometry(1, 1)), manchaVertex, manchaFragment, { transparent: true, depthWrite: false }); m.renderOrder = -1; return m; }
  if (codigo === 56) return malla(copias(new THREE.SphereGeometry(1, 12, 18)), goteronVertex, gotaFragment);
  if (codigo === 57) return malla(copias(new THREE.SphereGeometry(1, 14, 10)), chorroVertex, gotaFragment);
  const forma = tubos(aspecto), neon = malla(forma, neonVertex, neonFragment(false), {}, { grueso: { value: 0.0055 } });
  const halo = malla(forma, neonVertex, neonFragment(true), { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }, { grueso: { value: 0.026 } });
  halo.renderOrder = 4; halo.frustumCulled = false; neon.add(halo);
  return neon;
}
