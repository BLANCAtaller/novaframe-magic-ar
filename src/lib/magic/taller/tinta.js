// Tokio de tinta: una sombrilla roja se abre detrás de la cabeza, bajan farolillos de papel y un dragón dibujado
// a tinta sale de atrás del cuadro, lo rodea y en el golpe fuerte se asoma hacia quien mira y ruge brasas.
import * as THREE from "three";
import { base, juntar } from "./lujo.js";

const papel = /* glsl */ `
  float az2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float gr2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(az2(i), az2(i + vec2(1, 0)), f.x), mix(az2(i + vec2(0, 1)), az2(i + vec2(1, 1)), f.x), f.y); }
`;

// ---------- sombrilla ----------
const VARILLAS = 26;
const sombrillaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  varying vec2 vP; varying float vR, vAbre, vLuz; varying vec3 vN, vOjo;
  vec3 copa(float r, float a, float q) {
    // Entre varilla y varilla el papel se hunde; cerrada, todo se junta en la punta.
    float t = abs(fract(a * ${(VARILLAS / 6.28318).toFixed(5)}) - 0.5) * 2.0, orilla = 1.0 - 0.035 * (1.0 - t * t) * r; float abre = mix(0.05, 1.35, q);
    return vec3(sin(abre * min(1.0, r)) * orilla * vec2(cos(a), sin(a)) / 0.976, (1.0 - cos(abre * r)) * 0.40 - 0.02 * (1.0 - t) * r * q - (1.0 - q) * 0.9 * r); // cerrada apunta hacia atrás: nunca atraviesa la cara
  }
  void main() {
    vec4 o = orillas(); float alto = o.w - o.y, t = momento.y, q = smoothstep(0.35, 1.5, t); q = q + 0.10 * sin(3.1416 * smoothstep(1.2, 1.9, t)) ; q *= smoothstep(0.0, 1.1, momento.z - t);
    float r = position.x, a = position.y, s = alto * (0.30 + 0.16 * alcance) * fuerza, g = time * 0.22 + 2.4 * smoothstep(0.2, 2.2, t) + (golpes.w > 0.0 ? 2.2 * (1.0 - exp(-1.5 * golpes.w)) : 0.0);
    vP = vec2(cos(a), sin(a)) * r; vR = r; vAbre = q; vLuz = 0.35 * pulso() + (golpes.w > 0.0 ? 1.3 * exp(-1.6 * golpes.w) : 0.0);
    vec3 p = copa(r, a, q), pa = copa(r, a + 0.01, q), pr = copa(r + 0.01, a, q); vec3 n = cross(pr - p, pa - p);
    mat3 m = gira(vec3(1.0, 0.0, 0.0), -0.16 + 0.03 * sin(time * 0.7)) * gira(vec3(0.0, 1.0, 0.0), 0.10 * sin(time * 0.5)) * gira(vec3(0.0, 0.0, 1.0), g);
    vec3 c = vec3(0.5 * (o.x + o.z), o.w - 0.235 * alto, 0.015 - 0.10 * alto * (1.0 - min(1.0, q))); vec4 v = modelViewMatrix * vec4(c + m * (p * s * vec3(1.0, 1.0, 0.55)), 1.0);
    vN = mat3(modelViewMatrix) * m * n; vOjo = -v.xyz; gl_Position = q > 0.015 && reveal > 0.95 ? projectionMatrix * v : FUERA;
  }
`;
const sombrillaFragment = /* glsl */ `
  uniform vec3 tinte; varying vec2 vP; varying float vR, vAbre, vLuz; varying vec3 vN, vOjo;
  ${papel}
  void main() {
    float a = atan(vP.y, vP.x), k = a * ${(VARILLAS / 6.28318).toFixed(5)}, t = abs(fract(k) - 0.5), w = fwidth(k) ; if (w > 0.5) w = 0.02;
    float vara = 1.0 - smoothstep(0.045, 0.045 + w * 1.5, 0.5 - t), fibra = gr2(vP * 38.0) * 0.6 + gr2(vP * vec2(90.0, 76.0)) * 0.4;
    vec3 c = tinte * (0.72 + 0.40 * fibra);
    // Franja blanca con olas de tinta y centro negro, como las de papel encerado.
    float banda = smoothstep(0.008, 0.0, abs(vR - 0.70) - 0.085), ola = smoothstep(0.02, 0.0, abs(vR - 0.70 - 0.035 * sin(a * 13.0)) - 0.012);
    c = mix(c, vec3(0.93, 0.90, 0.84) * (0.84 + 0.2 * fibra), banda); c = mix(c, vec3(0.05, 0.04, 0.045), banda * ola); c = mix(c, vec3(0.045, 0.035, 0.04), max(smoothstep(0.215, 0.205, vR), smoothstep(0.965, 0.972, vR)));
    c = mix(c, tinte * 0.9, smoothstep(0.125, 0.115, vR) * smoothstep(0.075, 0.085, vR));
    vec3 n = normalize(vN); float luz = 0.34 + 0.55 * abs(dot(n, normalize(vec3(-0.35, 0.65, 0.7)))), filo = 0.5 + 0.5 * smoothstep(0.0, 0.5, t);
    c *= luz * mix(1.0, filo, 0.55); c += tinte * c * vLuz * 1.2 * (1.0 - 0.4 * vR); // la luz pasa por el papel
    c = mix(c, vec3(0.10, 0.055, 0.04) * (0.6 + luz), vara);
    gl_FragColor = vec4(c, 1.0);
  }
`;

// ---------- farolillos de papel ----------
const FAROLES = 9;
const farolVertex = (comun) => /* glsl */ `
  ${base(comun)}
  attribute vec4 tono;
  varying vec3 vN, vOjo, vP; varying float vParte, vPrende;
  void main() {
    float id = float(gl_InstanceID), lado = mod(id, 2.0) * 2.0 - 1.0, f = floor(id * 0.5), a1 = azar(id + 0.4), a2 = azar(id + 2.2); vec4 o = orillas(); float alto = o.w - o.y, llega = smoothstep(0.0, 1.0, (momento.y - 0.4 - 0.32 * id) / 1.3);
    llega = 1.0 - (1.0 - llega) * (1.0 - llega); float t = momento.y - 0.4 - 0.32 * id - 1.2; vPrende = smoothstep(0.0, 0.25, t) * (t < 0.7 ? step(0.35, fract(sin(floor(t * 16.0) + id) * 91.7)) : 1.0) * (0.8 + 0.2 * sin(time * 7.0 + id * 2.0) + 0.5 * pulso() * step(0.5, a2));
    float s = alto * (0.040 + 0.055 * tamano + 0.030 * a1) * fuerza, sopla = golpes.w > 0.0 ? 0.5 * exp(-1.3 * golpes.w) * sin(golpes.w * 7.0) : 0.0;
    vec3 c = vec3((lado < 0.0 ? o.x : o.z) + lado * alto * (0.09 + 0.15 * a1 * (0.5 + alcance)), o.w + alto * (0.03 - 0.205 * f - 0.05 * a2), alto * (0.05 + 0.34 * a2 * alcance));
    if (id > 7.5) c = vec3(o.x + 0.24 * (o.z - o.x), o.w + 0.15 * alto, 0.12 * alto);
    c.y += (1.0 - llega) * alto * 0.9 + 0.008 * alto * sin(time * 0.9 + id * 2.0); mat3 m = gira(vec3(0.0, 0.0, 1.0), 0.09 * sin(time * 1.1 + id * 1.7) + sopla * lado) * gira(vec3(0.0, 1.0, 0.0), time * 0.3 + id);
    vec3 p = position; vParte = tono.x; vP = p; if (tono.x < 0.5) { p.xz *= 1.0 + 0.035 * cos(p.y * 46.0); } // costillas de bambú
    vec4 v = modelViewMatrix * vec4(c + m * (p * s), 1.0); vN = mat3(modelViewMatrix) * m * normal; vOjo = -v.xyz;
    gl_Position = llega > 0.001 && reveal > 0.95 ? projectionMatrix * v : FUERA; if (momento.z - momento.y < 0.8) gl_Position.xy += vec2(0.0, 2.5 * gl_Position.w * pow(1.0 - (momento.z - momento.y) / 0.8, 2.0));
  }
`;
const farolFragment = /* glsl */ `
  uniform vec3 tinte; varying vec3 vN, vOjo, vP; varying float vParte, vPrende;
  ${papel}
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo); float cara = max(0.0, dot(n, ojo)), luz = 0.3 + 0.6 * max(0.0, dot(n, normalize(vec3(-0.3, 0.8, 0.5)))); vec3 c;
    if (vParte < 0.5) {
      float costilla = 0.5 + 0.5 * cos(vP.y * 46.0), a = atan(vP.z, vP.x), fib = gr2(vec2(a * 9.0, vP.y * 24.0));
      // Una pincelada redonda de tinta en dos caras.
      float d = length(vec2(sin(a) * 0.95, vP.y * 0.95)), trazo = smoothstep(0.03, 0.0, abs(d - 0.52 + 0.03 * sin(a * 9.0)) - 0.085 * (0.55 + 0.6 * gr2(vec2(a * 3.0, vP.y * 5.0))));
      c = tinte * (0.35 + 0.65 * luz) * (0.75 + 0.35 * costilla) * (0.85 + 0.25 * fib); c += (tinte * 1.35 + vec3(0.55, 0.20, 0.03) * pow(cara, 1.6)) * vPrende * (0.35 + 0.85 * cara) * (0.72 + 0.35 * costilla); c = mix(c, vec3(0.03, 0.02, 0.02) + 0.12 * tinte * vPrende, trazo);
    } else c = vParte < 1.5 ? vec3(0.045, 0.04, 0.045) * (0.7 + luz) + vec3(0.5) * pow(max(0.0, dot(reflect(-ojo, n), normalize(vec3(-0.3, 0.8, 0.5)))), 24.0) : vec3(0.75, 0.10, 0.07) * (0.5 + luz);
    gl_FragColor = vec4(c, 1.0);
  }
`;
const haloVertex = (comun) => /* glsl */ `
  ${base(comun)}
  varying vec2 vU; varying float vV;
  void main() {
    float id = float(gl_InstanceID), lado = mod(id, 2.0) * 2.0 - 1.0, f = floor(id * 0.5), a1 = azar(id + 0.4), a2 = azar(id + 2.2); vec4 o = orillas(); float alto = o.w - o.y, t = momento.y - 1.6 - 0.32 * id;
    vec3 c = vec3((lado < 0.0 ? o.x : o.z) + lado * alto * (0.09 + 0.15 * a1 * (0.5 + alcance)), o.w + alto * (0.03 - 0.205 * f - 0.05 * a2), alto * (0.05 + 0.34 * a2 * alcance)); if (id > 7.5) c = vec3(o.x + 0.24 * (o.z - o.x), o.w + 0.15 * alto, 0.12 * alto);
    vU = position.xy; vV = smoothstep(0.0, 0.5, t) * smoothstep(0.8, 1.4, momento.z - momento.y) * step(0.95, reveal) * fuerza; vec4 v = modelViewMatrix * vec4(c, 1.0); v.xy += position.xy * alto * 0.20 * length(modelViewMatrix[0].xyz); gl_Position = vV > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const haloFragment = /* glsl */ `uniform vec3 tinte; varying vec2 vU; varying float vV; void main() { float r = length(vU); gl_FragColor = vec4((tinte + vec3(0.25, 0.08, 0.0)) * 0.20 * vV * pow(max(0.0, 1.0 - r), 2.2), 1.0); }`;
function farol() {
  const perfil = Array.from({ length: 49 }, (_, i) => { const y = -0.8 + (1.6 * i) / 48; return new THREE.Vector2(0.34 + 0.42 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y) / 0.86, 2.6)), 0.6), y); });
  const aro = (y) => [new THREE.CylinderGeometry(0.37, 0.37, 0.13, 24).translate(0, y, 0), [1, 0, 0, 0]];
  return juntar([[new THREE.LatheGeometry(perfil, 28), [0, 0, 0, 0]], aro(0.84), aro(-0.84), [new THREE.TorusGeometry(0.16, 0.022, 6, 16).translate(0, 1.04, 0), [1, 0, 0, 0]], [new THREE.CylinderGeometry(0.011, 0.011, 9, 5).translate(0, 5.6, 0), [1, 0, 0, 0]], [new THREE.CylinderGeometry(0.045, 0.085, 0.62, 10).translate(0, -1.22, 0), [2, 0, 0, 0]]]);
}

// ---------- dragón ----------
const camino = /* glsl */ `
  float seg() { return golpes.x + 5.0; }
  // Hasta dónde va la cabeza: sale de abajo, da vuelta y media al cuadro, se detiene arriba y luego se va volando.
  float cabeza() { float t = seg(); return 1.0 * smoothstep(3.6, 8.6, t) + 0.10 * smoothstep(8.6, 10.0, t) + 1.15 * smoothstep(11.2, 14.6, t) ; }
  vec3 ruta(float u) {
    vec4 o = orillas(); float alto = o.w - o.y, ancho = o.z - o.x; vec2 c = vec2(0.5 * (o.x + o.z), 0.5 * (o.y + o.w)); float a = -1.7 + 6.25 * min(u, 1.1); // pasa por enfrente a la altura del pecho y por detrás a la de la cara
    vec3 p = vec3(c.x + (0.5 * ancho + 0.155 * alto) * sin(a), o.y + alto * (-0.06 + 0.70 * min(u, 1.1)), 0.12 * alto + (0.16 + 0.24 * alcance) * alto * cos(a));
    // El final: se despega de la vuelta y se acerca a quien mira, a un lado de su cara.
    vec3 fin = vec3(o.x + 0.01 * alto, o.y + 0.60 * alto, (0.38 + 0.16 * alcance) * alto); p = mix(p, fin, smoothstep(0.80, 1.10, u) * 0.9);
    float s = max(0.0, u - 1.1); p += alto * vec3(-0.35 * sin(s * 5.0) - 0.13 * sin(s * 11.0), 1.5 * s + 1.1 * s * s, -0.25 * s);
    float onda = min(1.0, u * 3.0 + 0.4); return p + alto * (0.020 + 0.07 * min(0.5, s)) * onda * vec3(0.0, sin(u * 24.0 - time * 2.6), cos(u * 19.0 - time * 2.1));
  }
  const float LARGO = 0.80;
  mat3 marco(float u, out vec3 p) {
    vec4 o = orillas(); p = ruta(u); vec3 t = normalize(ruta(u + 0.006) - ruta(u - 0.006)), f = normalize(vec3(p.x - 0.5 * (o.x + o.z), 0.12, p.z - 0.10)); f = normalize(mix(f, vec3(0.0, 1.0, 0.0), 0.45));
    vec3 l = normalize(cross(f, t)); return mat3(t, cross(t, l), l);
  }
  float grueso(float s) { return (0.038 + 0.044 * tamano) * (orillas().w - orillas().y) * (0.72 + 0.42 * smoothstep(0.0, 0.25, s)) * pow(max(0.0, 1.0 - s), 0.62) * smoothstep(-0.02, 0.03, s) * fuerza; }
  bool vive(float u) { return u > -0.02 && seg() > 3.6 && seg() < 14.7 && reveal > 0.95; }
`;
const luzDragon = /* glsl */ `
  const vec3 ALTA = vec3(-0.42, 0.72, 0.55);
  // Marfil con sombras de tinta: tres tonos y un contorno negro, como el dibujo del cuadro.
  vec3 tinta(vec3 c, vec3 n, vec3 ojo, float brasa) { float l = dot(n, normalize(ALTA)), d = 0.26 + 0.42 * smoothstep(-0.25, 0.05, l) + 0.36 * smoothstep(0.35, 0.62, l), b = max(0.0, dot(n, ojo)); c *= d; c += vec3(1.0, 0.16, 0.08) * pow(1.0 - b, 2.5) * (0.30 + brasa); return mix(vec3(0.012), c, smoothstep(0.12, 0.30, b)); }
`;
const cuerpoVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${camino}
  varying vec3 vN, vOjo; varying vec2 vU; varying float vBrasa;
  void main() {
    float s = uv.y, a = uv.x * 6.28318, u = cabeza() - 0.035 - s * LARGO; vec3 p; mat3 m = marco(u, p); float r = grueso(s); vec3 d = m * vec3(0.0, sin(a), cos(a) * 0.92);
    vU = vec2(uv.x, s); vBrasa = golpes.w > 0.0 ? exp(-1.6 * golpes.w) : 0.0; vec4 v = modelViewMatrix * vec4(p + d * r, 1.0); vN = mat3(modelViewMatrix) * d; vOjo = -v.xyz; gl_Position = projectionMatrix * v; if (!vive(u)) gl_Position = vec4(0.0 / 0.0);
  }
`;
const cuerpoFragment = /* glsl */ `
  uniform vec3 tinte; varying vec3 vN, vOjo; varying vec2 vU; varying float vBrasa;
  ${luzDragon}
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo); float a = fract(vU.x + 0.25), panza = smoothstep(0.40, 0.43, abs(fract(vU.x - 0.25) - 0.5) ); // cero abajo
    float bajo = 1.0 - smoothstep(0.10, 0.115, abs(fract(vU.x) - 0.75)); vec3 c;
    if (bajo > 0.5) { float k = fract(vU.y * 74.0); c = tinte * (0.95 - 0.45 * k); c = mix(c, vec3(0.02), smoothstep(0.80, 0.90, k)); }
    else {
      // Escamas en filas alternadas, cada una con su orilla de tinta.
      vec2 q = vec2(vU.x * 14.0, vU.y * 96.0); float fila = floor(q.y); vec2 mejor = vec2(9.0); float alto_ = 0.0;
      for (int i = 0; i < 2; i++) { float f = fila - float(i); vec2 e = vec2(fract(q.x + 0.5 * mod(f, 2.0)) - 0.5, (q.y - f) * 0.62); float d = length(e * vec2(1.75, 1.0)); if (d < 0.98) { mejor = e; alto_ = d; break; } }
      c = mix(vec3(0.93, 0.89, 0.82), vec3(0.50, 0.47, 0.45), smoothstep(0.75, 0.05, alto_)); c = mix(c, vec3(0.015), smoothstep(0.80, 0.90, alto_)); c = mix(c, vec3(0.03), smoothstep(0.05, 0.0, abs(mejor.x) - 0.012) * step(alto_, 0.55) * 0.8);
      c = mix(c, vec3(0.05), 0.75 * smoothstep(0.10, 0.03, abs(vU.x - 0.25))); // lomo oscuro
    }
    gl_FragColor = vec4(tinta(c, n, ojo, vBrasa), 1.0);
  }
`;
// Púas del lomo, melena detrás de la cabeza y mechón de la cola: hojas curvas que ondean.
const PUAS = 118;
const puaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${camino}
  varying vec3 vN, vOjo; varying float vR, vBrasa, vY;
  void main() {
    float id = float(gl_InstanceID), s, largo, ancho, ab, echa; if (id < 58.0) { s = 0.05 + 0.93 * id / 58.0; ab = 0.0; largo = 1.05; ancho = 0.34; echa = 0.95; }
    else if (id < 106.0) { float k = id - 58.0; s = 0.004 + 0.052 * azar(k + 0.2); ab = (azar(k + 1.1) - 0.5) * 4.7; largo = 1.7 + 1.5 * azar(k + 2.0); ancho = 0.17; echa = 2.3; }
    else { float k = id - 106.0; s = 0.965; ab = (azar(k) - 0.5) * 5.0; largo = 3.4 + 2.0 * azar(k + 3.0); ancho = 0.40; echa = 6.0; }
    float u = cabeza() - 0.035 - s * LARGO; vec3 p; mat3 m = marco(u, p); float r = max(grueso(s), 0.010 * (orillas().w - orillas().y) * fuerza), y = position.y; vec3 fuera = vec3(0.0, cos(ab), sin(ab)), lado = vec3(0.0, -sin(ab), cos(ab));
    float mece = 0.35 * y * y * sin(time * 5.0 - y * 3.0 + id * 0.9) * (id < 58.0 ? 0.25 : 1.0); vec3 q = fuera * (0.86 + largo * y * (1.0 - 0.30 * y)) + vec3(-echa * y * y * 0.62 * largo / 1.6, 0.0, 0.0) + lado * (position.x * ancho * (1.0 - y * y) * 2.0 * (id < 58.0 ? 0.35 : 1.0) + mece) + vec3(position.x * ancho * (1.0 - y * y) * (id < 58.0 ? 2.4 : 0.5), 0.0, 0.0) ;
    vR = step(58.0, id); vY = y; vBrasa = golpes.w > 0.0 ? exp(-1.6 * golpes.w) : 0.0; vec4 v = modelViewMatrix * vec4(p + m * q * r, 1.0); vN = mat3(modelViewMatrix) * m * normalize(fuera * 0.6 + lado * (0.4 + position.x)); vOjo = -v.xyz; gl_Position = vive(u) ? projectionMatrix * v : FUERA;
  }
`;
const puaFragment = /* glsl */ `
  uniform vec3 tinte; varying vec3 vN, vOjo; varying float vR, vBrasa, vY;
  void main() { float l = 0.5 + 0.5 * abs(dot(normalize(vN), normalize(vec3(-0.42, 0.72, 0.55)))); vec3 c = mix(tinte * 0.95, tinte * 0.75, vR) * l * mix(0.42, 1.15, vY); gl_FragColor = vec4(c + tinte * vBrasa * 0.7 * vY, 1.0); }
`;
const cabezaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${camino}
  attribute vec4 tono;
  varying vec3 vN, vOjo, vP; varying float vParte, vBrasa;
  void main() {
    float u = cabeza() - 0.030, t = seg(); vec3 p; mat3 m = marco(u, p); float r = grueso(0.12) * 1.62, g = golpes.w, ruge = smoothstep(9.75, 10.05, t) * (1.0 - smoothstep(11.0, 11.6, t)), abre = 0.10 + 0.07 * sin(time * 1.7) + 0.50 * ruge; for (int k = 0; k < 3; k++) if (golpes[k] > 0.0) abre += 0.25 * exp(-3.0 * golpes[k]);
    // Al llegar arriba voltea a ver a quien mira.
    vec3 mira = normalize((inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz - p); float ve = smoothstep(7.9, 9.0, t) * (1.0 - smoothstep(11.2, 12.2, t)); vec3 x = normalize(mix(m[0], normalize(mira + vec3(0.34, -0.08, 0.0)), ve)), z = normalize(cross(x, normalize(mix(m[1], vec3(0.0, 1.0, 0.0), 0.35 + 0.65 * ve)))); m = mat3(x, cross(z, x), z);
    vec3 q = position, n = normal; if (tono.y > 0.5) { mat3 b = gira(vec3(0.0, 0.0, 1.0), -abre); vec3 e = vec3(-0.15, -0.28, 0.0); q = e + b * (q - e); n = b * n; } // la quijada
    if (tono.z > 0.0) { float w = tono.z * tono.z; q += vec3(-0.25 * w, 0.42 * sin(time * 2.6 - tono.z * 4.0) * w, sign(position.z) * 0.30 * w * sin(time * 1.9 - tono.z * 3.0)); }
    vParte = tono.x; vP = position; vBrasa = ruge; vec4 v = modelViewMatrix * vec4(p + m * q * r * (1.0 + 0.35 * ruge), 1.0); vN = mat3(modelViewMatrix) * m * n; vOjo = -v.xyz; gl_Position = vive(u) ? projectionMatrix * v : FUERA;
  }
`;
const cabezaFragment = /* glsl */ `
  uniform vec3 tinte; varying vec3 vN, vOjo, vP; varying float vParte, vBrasa;
  ${papel}
  ${luzDragon}
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo), c; if (dot(n, ojo) < 0.0) n = -n;
    if (vParte < 0.5) { // Escamas chicas y sombra de tinta en los huecos: sin ellas parecería de plastilina.
      vec2 q = vec2(vP.x * 6.5, atan(vP.y - 0.05, abs(vP.z) + 0.05) * 5.5); q.x += 0.5 * mod(floor(q.y), 2.0); float d = length((fract(q) - vec2(0.35, 0.5)) * vec2(1.0, 0.95)), e = gr2(vP.xz * 7.0 + vP.y * 5.0);
      c = mix(vec3(0.93, 0.89, 0.82), vec3(0.42, 0.39, 0.37), smoothstep(0.15, 0.55, d) * 0.8) * (0.70 + 0.4 * e); c = mix(c, vec3(0.02), smoothstep(0.50, 0.58, d) * 0.9);
      float hueco = exp(-pow(length(vec3((vP.x - 0.20) * 0.8, vP.y - 0.30, abs(vP.z) - 0.42)) * 3.6, 4.0)); c = mix(c, vec3(0.02), 0.92 * hueco); }
    else if (vParte < 1.5) { gl_FragColor = vec4(vec3(1.0, 0.36, 0.05) * (1.6 + 2.0 * vBrasa) * (0.35 + max(0.0, dot(n, ojo))), 1.0); return; }
    else if (vParte < 2.5) c = vec3(0.97, 0.93, 0.84); // cuernos y colmillos
    else if (vParte < 3.5) c = tinte * 0.95;
    else { gl_FragColor = vec4(mix(vec3(0.20, 0.01, 0.01), vec3(1.0, 0.36, 0.06), vBrasa * 0.8), 1.0); return; } // garganta
    if (vParte > 1.5 && vParte < 2.5) c = mix(c, vec3(0.06), 0.55 * smoothstep(0.6, 1.0, sin(length(vP) * 22.0)));
    gl_FragColor = vec4(tinta(c, n, ojo, vBrasa * 0.6), 1.0);
  }
`;
function testa() {
  const bola = (x, y, z, a, b, c, t) => [new THREE.SphereGeometry(1, 22, 16).scale(a, b, c).translate(x, y, z), t], P = [0, 0, 0, 0], Q = [0, 1, 0, 0], partes = [];
  const cono = (x, y, z, r, l, rx, rz, t) => [new THREE.ConeGeometry(r, l, 9).translate(0, l / 2, 0).rotateX(rx).rotateZ(rz).translate(x, y, z), t];
  partes.push(bola(-0.35, 0.08, 0, 0.92, 0.66, 0.64, P), bola(0.80, 0.00, 0, 1.08, 0.33, 0.40, P), bola(1.62, 0.12, 0, 0.30, 0.24, 0.40, P), bola(0.60, 0.26, 0, 0.85, 0.22, 0.17, P));
  for (let i = 0; i < 6; i++) partes.push(cono(1.25 - i * 0.30, 0.36 + i * 0.055, 0, 0.09 + i * 0.012, 0.26 + i * 0.07, 0, 0.75 + i * 0.06, [3, 0, 0, 0])); // cresta // cráneo, hocico, nariz
  partes.push(bola(0.60, -0.42, 0, 1.12, 0.19, 0.42, Q), bola(-0.25, -0.40, 0, 0.55, 0.32, 0.55, Q), bola(0.55, -0.18, 0, 0.92, 0.10, 0.34, [4, 0, 0, 0]), bola(0.55, -0.27, 0, 0.95, 0.07, 0.30, [4, 1, 0, 0]));
  for (const z of [-1, 1]) {
    partes.push(bola(0.20, 0.33, z * 0.43, 0.19, 0.095, 0.15, [1, 0, 0, 0]), [new THREE.SphereGeometry(1, 22, 16).scale(0.52, 0.13, 0.19).rotateX(z * 0.45).rotateZ(-0.38).translate(0.14, 0.50, z * 0.46), P], cono(-0.22, 0.62, z * 0.48, 0.12, 0.62, z * 0.55, 1.0, [3, 0, 0, 0]), bola(1.74, 0.25, z * 0.24, 0.14, 0.10, 0.11, P), bola(1.84, 0.24, z * 0.25, 0.06, 0.05, 0.06, [4, 0, 0, 0]), bola(-0.10, -0.06, z * 0.52, 0.55, 0.30, 0.20, P));
    // cuernos con una rama, bigotes largos, aletas de la mejilla
    const tubo = (v, r, k, t, n = 26) => { const c = new THREE.CatmullRomCurve3(v.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, n, 1, 8), p = g.attributes.position, h = new THREE.Vector3(); for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), w = r * Math.pow(1 - (i / n) * 0.93, k); for (let j = 0; j <= 8; j++) { const e = i * 9 + j; h.fromBufferAttribute(p, e).sub(o).multiplyScalar(w).add(o); p.setXYZ(e, h.x, h.y, h.z); } } return [g, t]; };
    partes.push(tubo([[-0.45, 0.60, z * 0.34], [-0.95, 1.15, z * 0.55], [-1.70, 1.45, z * 0.72], [-2.45, 1.95, z * 0.66]], 0.17, 0.8, [2, 0, 0, 0]), tubo([[-1.25, 1.30, z * 0.63], [-1.45, 1.75, z * 0.85], [-1.80, 2.05, z * 0.95]], 0.10, 0.8, [2, 0, 0, 0], 12));
    const largo = tubo([[1.62, 0.05, z * 0.36], [1.75, -0.10, z * 0.95], [1.05, 0.10, z * 1.65], [0.0, 0.45, z * 2.05], [-1.3, 0.20, z * 2.35], [-2.5, 0.55, z * 2.30]], 0.075, 0.7, [3, 0, 0, 0], 44); partes.push(largo);
    for (let i = 0; i < 5; i++) partes.push(cono(-0.45 - i * 0.05, -0.30 + i * 0.17, z * 0.62, 0.13, 0.85, z * 0.95, 1.15 + i * 0.10, [3, 0, 0, 0]));
    for (let i = 0; i < 6; i++) { const l = i === 0 ? 0.58 : i === 3 ? 0.36 : 0.24; partes.push(cono(1.62 - i * 0.25, -0.12, z * (0.25 + i * 0.024), 0.072, l, Math.PI, 0, [2, 0, 0, 0]), cono(1.45 - i * 0.24, -0.34, z * (0.24 + i * 0.026), 0.055, l * 0.85, 0, 0, [2, 1, 0, 0])); }
  }
  const g = juntar(partes), t = g.attributes.tono;
  // El bigote ondea más hacia la punta: se marca con qué tan lejos está de la nariz.
  for (let i = 0; i < t.count; i++) if (t.getX(i) === 3 && Math.abs(g.attributes.position.getZ(i)) > 0.3) { const d = 1.65 - g.attributes.position.getX(i); t.setZ(i, Math.abs(g.attributes.position.getZ(i)) > 0.92 ? Math.min(1, Math.max(0, d / 4.1)) : 0); }
  return g;
}
const BRASAS = 90;
const alientoVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${camino}
  varying vec2 vU; varying float vV, vK;
  void main() {
    float id = float(gl_InstanceID), g = golpes.w, a1 = azar(id + 0.2), a2 = azar(id + 1.3), a3 = azar(id + 2.6), nace = 0.95 * a3, x = g - nace; vec3 p; mat3 m = marco(cabeza() - 0.03, p); vec4 o = orillas(); float alto = o.w - o.y; vec3 mira = normalize((inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz - p); vec3 e = normalize(mira + vec3(0.05, -0.12, 0.0));
    vK = step(0.42, a2); vec3 v0 = normalize(e + 0.42 * vec3(a1 - 0.5, a2 - 0.5, azar(id + 5.0) - 0.5)); float avance = (0.55 + 0.6 * a1) * (1.0 - exp(-2.0 * max(0.0, x)));
    p += e * alto * 0.10 + v0 * alto * avance + alto * vec3(0.0, 0.10 * x * x, 0.0) + alto * 0.02 * vec3(sin(time * 6.0 + id), cos(time * 5.0 + id * 2.0), 0.0); float vida = 1.1 + 0.9 * a2; vV = x > 0.0 ? smoothstep(0.0, 0.06, x) * (1.0 - smoothstep(0.35 * vida, vida, x)) : 0.0;
    float s = alto * (vK > 0.5 ? 0.0042 : 0.03 + 0.11 * min(1.0, x)); vU = position.xy; vec4 v = modelViewMatrix * vec4(p, 1.0); v.xy += position.xy * s * length(modelViewMatrix[0].xyz); gl_Position = vV > 0.01 && g > 0.0 && reveal > 0.95 ? projectionMatrix * v : FUERA; vV *= fuerza;
  }
`;
const alientoFragment = /* glsl */ `varying vec2 vU; varying float vV, vK; void main() { float r = length(vU), f = max(0.0, 1.0 - r); gl_FragColor = vec4(vK > 0.5 ? vec3(1.0, 0.40, 0.10) * 2.0 * f * vV : mix(vec3(0.85, 0.07, 0.02), vec3(1.0, 0.60, 0.20), f * vV) * f * f * vV * 0.22, 1.0); }`;

export const COPIAS_TINTA = { sombrilla: 1, faroles: FAROLES, dragon: 1 };
export function crearTinta({ material, comun, propios, codigo }) {
  const vec4 = (...v) => ({ value: new THREE.Vector4(...v) }), suma = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }, doble = { side: THREE.DoubleSide };
  const suyos = { ...propios, momento: vec4(0, 0, 1, 0), golpes: vec4(-1, -1, -1, -1), boca: { value: new THREE.Vector3() } };
  const malla = (forma, cuantas, vertice, fragmento, opciones = {}, orden = 0) => {
    const g = new THREE.InstancedBufferGeometry(); g.index = forma.index; for (const n in forma.attributes) g.setAttribute(n, forma.attributes[n]); g.instanceCount = cuantas;
    const m = new THREE.Mesh(g, material(vertice(comun), fragmento, opciones, suyos)); m.frustumCulled = false; if (orden) m.renderOrder = orden; return m;
  };
  const con = (madre, ...hijas) => { hijas.forEach((h) => madre.add(h)); return madre; }, hoja = () => new THREE.PlaneGeometry(2, 2);
  if (codigo === 80) {
    const g = new THREE.PlaneGeometry(1, 1, 18, VARILLAS * 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXY(i, p.getX(i) + 0.5, (p.getY(i) + 0.5) * Math.PI * 2);
    return malla(g, 1, sombrillaVertex, sombrillaFragment, doble);
  }
  if (codigo === 81) return con(malla(farol(), FAROLES, farolVertex, farolFragment, doble), malla(hoja(), FAROLES, haloVertex, haloFragment, suma));
  const pua = new THREE.PlaneGeometry(1, 1, 2, 7).translate(0, 0.5, 0);
  return con(malla(new THREE.PlaneGeometry(1, 1, 22, 220), 1, cuerpoVertex, cuerpoFragment, doble), malla(testa(), 1, cabezaVertex, cabezaFragment, doble), malla(pua, PUAS, puaVertex, puaFragment, doble), malla(hoja(), BRASAS, alientoVertex, alientoFragment, suma, 3));
}
