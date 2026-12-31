// Llamada al cielo: el anillo de nubes pintado se despega, gira y se abre hacia quien mira con el cosmos adentro;
// una columna de luz baja a la montaña en cada golpe, una bandada sale del árbol y sube por ella, y la tierra flota.
import * as THREE from "three";
import { base, juntar } from "./lujo.js";

const escena = /* glsl */ `
  float seg() { return golpes.x + 5.0; }
  float sacude() { float s = 0.0; for (int k = 0; k < 4; k++) if (golpes[k] > 0.0) s += (k == 3 ? 1.0 : 0.45) * exp(-(k == 3 ? 1.1 : 2.6) * golpes[k]); return s; }
  // Antes del golpe fuerte todo contiene el aliento.
  float carga() { float g = golpes.w; return smoothstep(-1.7, -0.1, g) * step(g, 0.0); }
  float abre() { return smoothstep(0.4, 3.0, momento.y) * smoothstep(0.0, 1.5, momento.z - momento.y) * step(0.95, reveal); }
  const vec2 HUECO = vec2(0.537, 0.836), RADIO = vec2(0.360, 0.0937), SOL = vec2(0.496, 0.757), CIMA = vec2(0.493, 0.592);
  // Un punto del anillo: arriba queda más cerca de quien mira, como si pasara por encima de su cabeza.
  vec3 anillo(float a, float r, float lejos) {
    float ab = abre(), g = golpes.w, crece = 1.0 + ab * (0.10 + 0.22 * alcance + lejos - 0.10 * carga() + (g > 0.0 ? 0.34 * (1.0 - exp(-3.0 * g)) * exp(-0.55 * g) : 0.0));
    vec3 c = enCuadro(HUECO); vec2 d = vec2(cos(a) * RADIO.x, sin(a) * RADIO.y * aspect) * r * crece; float s = 0.5 + 0.5 * sin(a);
    return c + vec3(d, ab * ((0.14 + 0.52 * alcance) * s * s + 0.03 + 0.5 * lejos));
  }
`;
const ruido = /* glsl */ `
  float az2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float gr2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(az2(i), az2(i + vec2(1, 0)), f.x), mix(az2(i + vec2(0, 1)), az2(i + vec2(1, 1)), f.x), f.y); }
  float fb2(vec2 p) { return 0.55 * gr2(p) + 0.29 * gr2(p * 2.1 + 3.7) + 0.16 * gr2(p * 4.3 + 9.1); }
`;
const arte = /* glsl */ `
  uniform sampler2D map; uniform vec4 frame;
  vec3 obra(vec2 p) { return texture2D(map, frame.xy + clamp(p, 0.002, 0.998) * frame.zw).rgb; }
`;

// ---------- anillo ----------
const CAPAS = 3;
const anilloVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${escena}
  varying vec2 vA; varying float vCapa, vAbre, vLuz, vCarga;
  void main() {
    float k = float(gl_InstanceID), a = uv.x * 6.283185, r = mix(0.80, 1.72, uv.y); vA = vec2(a, r); vCapa = k; vAbre = abre(); vLuz = sacude(); vCarga = carga();
    vec3 p = anillo(a, r, 0.055 * k); float lomo = sin(3.14159 * uv.y);
    p.z += vAbre * lomo * (0.07 + 0.025 * sin(a * 5.0 + time * 0.7 + k * 2.0) + 0.02 * sin(a * 11.0 - time * 0.5));
    // Cada golpe recorre el anillo desde la luz.
    for (int j = 0; j < 4; j++) if (golpes[j] > 0.0) { float d = abs(atan(sin(a + 1.72), cos(a + 1.72))) - golpes[j] * 3.4; p.z += vAbre * (j == 3 ? 0.10 : 0.05) * exp(-6.0 * d * d) * exp(-0.9 * golpes[j]); }
    gl_Position = vAbre > 0.01 ? projectionMatrix * modelViewMatrix * vec4(p, 1.0) : FUERA;
  }
`;
const anilloFragment = /* glsl */ `
  uniform float time, aspect; varying vec2 vA; varying float vCapa, vAbre, vLuz, vCarga;
  ${arte}
  ${ruido}
  vec2 donde(float a, float r) { return vec2(0.537 + 0.360 * r * cos(a), 0.836 + 0.0937 * r * sin(a)); }
  void main() {
    // La nube pintada corre alrededor: dos copias que avanzan y se relevan sin que se note el cambio.
    float f1 = fract(time * 0.085 + vCapa * 0.31), f2 = fract(f1 + 0.5), w = abs(2.0 * f1 - 1.0), r = vA.y + 0.05 * (gr2(vec2(cos(vA.x), sin(vA.x)) * 3.0 + time * 0.12) - 0.5), s = 0.62;
    vec2 p1 = donde(vA.x - (f1 - 0.5) * s, r), p2 = donde(vA.x - (f2 - 0.5) * s, r); vec3 c = mix(obra(p1), obra(p2), w); vec2 q = donde(vA.x, r);
    float lum = dot(c, vec3(0.35, 0.5, 0.15)), n = fb2(vec2(cos(vA.x), sin(vA.x)) * r * 5.0 + vec2(time * 0.10, vCapa * 7.0));
    float al = smoothstep(0.80, 0.98, vA.y + 0.12 * (n - 0.5)) * smoothstep(1.72, 1.24, vA.y + 0.42 * (n - 0.5)) * smoothstep(0.06, 0.26, lum + 0.28 * (n - 0.35));
    if (vCapa > 0.5) al *= smoothstep(0.40, 0.62, n + 0.10 * vCapa * 0.5 + 0.25 * lum);
    // Orillas de la obra: donde ya no hay pintura que leer, la nube se deshace.
    al *= smoothstep(-0.07, 0.03, q.x) * smoothstep(1.10, 0.97, q.x);
    float cerca = exp(-5.0 * length((q - vec2(0.496, 0.757)) * vec2(1.0, aspect))), rayo = smoothstep(0.965, 1.0, sin(time * 2.3 + floor(vA.x * 1.3) * 4.0) * sin(time * 7.7 + floor(vA.x * 1.3))) * smoothstep(0.35, 0.7, n);
    c = c * (1.02 + 0.08 * vCapa + 0.28 * vLuz) + vec3(1.0, 0.62, 0.26) * lum * (0.9 * cerca * (0.25 + 0.8 * vLuz + vCarga) + 0.35 * vLuz) + vec3(0.55, 0.72, 1.0) * rayo * 0.40 * (0.3 + lum);
    if (al * vAbre < 0.02) discard; gl_FragColor = vec4(c, al * vAbre);
  }
`;
const MOTAS = 64;
const motaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${escena}
  varying vec2 vU, vP; varying float vV, vId, vT, vLuz;
  void main() {
    float id = float(gl_InstanceID), a1 = azar(id + 0.4), a2 = azar(id + 1.9), a3 = azar(id + 3.3), ab = abre(), a = (id + a1) / ${MOTAS.toFixed(1)} * 6.283185 + 0.12 * sin(time * 0.3 + id), r = 1.02 + 0.42 * a2, g = golpes.w;
    vP = vec2(0.537 + 0.360 * r * cos(a), 0.836 + 0.0937 * r * sin(a)); vec3 p = anillo(a + 0.10 * sin(time * 0.21 + id * 2.0), r, 0.10 + 0.22 * a3 * alcance);
    float lanza = g > 0.0 ? (1.0 - exp(-2.2 * g)) * exp(-0.5 * g) : 0.0; p += vec3(cos(a) * 0.22, sin(a) * 0.10, 0.20) * lanza * a3 * (0.5 + alcance);
    vU = position.xy; vId = id; vT = time; vLuz = sacude(); vV = ab * (0.55 + 0.35 * a1) * smoothstep(-0.04, 0.05, vP.x) * smoothstep(1.06, 0.96, vP.x);
    vec4 v = modelViewMatrix * vec4(p, 1.0); v.xy += position.xy * vec2(1.25, 0.9) * (0.055 + 0.060 * a2 + 0.03 * tamano) * length(modelViewMatrix[0].xyz); gl_Position = vV > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const motaFragment = /* glsl */ `
  uniform float aspect; varying vec2 vU, vP; varying float vV, vId, vT, vLuz;
  ${arte}
  ${ruido}
  void main() {
    float d = length(vU); if (d > 1.0) discard; float n = fb2(vU * 2.4 + vId * 3.7 + vec2(vT * 0.10, -vT * 0.06)), al = smoothstep(0.95, 0.15, d + 0.75 * (n - 0.45));
    vec3 c = obra(vP + vU * vec2(0.075, 0.055 / aspect)); float lum = dot(c, vec3(0.35, 0.5, 0.15)); c = c * (0.85 + 0.55 * n + 0.6 * vLuz) + vec3(1.0, 0.6, 0.25) * lum * 0.4 * smoothstep(0.2, -0.8, vU.y);
    al *= vV * smoothstep(0.03, 0.22, lum + 0.15 * n); if (al < 0.02) discard; gl_FragColor = vec4(c, al);
  }
`;
const hondoVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${escena}
  varying vec2 vU; varying vec3 vMira; varying float vV, vLuz, vG;
  void main() {
    vV = abre() * fuerza; vLuz = sacude() + 0.6 * carga(); vG = golpes.w; vU = position.xy; vec3 c = enCuadro(HUECO), p = c + vec3(position.xy * vec2(RADIO.x, RADIO.y * aspect) * (1.0 + 0.10 * vV), 0.004);
    vec4 v = modelViewMatrix * vec4(p, 1.0); vMira = transpose(mat3(modelViewMatrix)) * v.xyz; gl_Position = vV > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
// Ventana al cosmos: cada capa de estrellas está más lejos, así que se corre distinto al caminar frente al cuadro.
const hondoFragment = /* glsl */ `
  uniform float time; varying vec2 vU; varying vec3 vMira; varying float vV, vLuz, vG;
  ${ruido}
  void main() {
    float d = length(vU); if (d > 1.0) discard; vec2 p = vU * vec2(0.360, 0.156), m = vMira.xy / max(0.2, -vMira.z); vec3 c = vec3(0.0);
    for (int k = 0; k < 4; k++) {
      float z = 0.12 + 0.22 * float(k), e = 26.0 + 9.0 * float(k); vec2 q = (p + m * z) * (1.0 + 0.25 * float(k)); float g = 0.05 * time * (1.0 - 0.2 * float(k)); q = mat2(cos(g), -sin(g), sin(g), cos(g)) * q * e; vec2 i = floor(q), f = fract(q) - 0.5; float h = az2(i + float(k) * 17.0);
      if (h > 0.72) { vec2 o = f - 0.5 * (vec2(az2(i + 3.1), az2(i + 7.7)) - 0.5); float s = exp(-dot(o, o) * 190.0) * (0.55 + 0.45 * sin(time * (1.5 + 4.0 * h) + h * 60.0)); c += s * mix(vec3(0.65, 0.85, 1.0), vec3(1.0, 0.85, 0.6), step(0.88, h)) * (1.5 - 0.22 * float(k)); }
    }
    // Galaxia que gira al fondo.
    vec2 q = (p + m * 0.65 - vec2(0.06, 0.02)) * vec2(1.0, 1.75); float r = length(q), a = atan(q.y, q.x), brazo = pow(0.5 + 0.5 * cos(2.0 * a + 11.0 * log(r + 0.05) - time * 0.5), 2.0), n = fb2(q * 15.0 + vec2(time * 0.05, 0.0));
    c += (vec3(0.16, 0.42, 0.62) * brazo * n * 1.7 * exp(-6.5 * r) + vec3(1.0, 0.80, 0.55) * 0.55 * exp(-28.0 * r)) * (1.0 + 1.2 * vLuz);
    if (vG > 0.0) { float w = vG * 1.1; c += vec3(1.0, 0.8, 0.5) * exp(-pow((d - w) / 0.09, 2.0)) * exp(-1.4 * vG) * 0.9; }
    gl_FragColor = vec4(c * vV * smoothstep(1.0, 0.72, d), 1.0);
  }
`;

// ---------- columna de luz ----------
const hazVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${escena}
  varying vec2 vU; varying float vV, vG, vK;
  void main() {
    // 0: el haz que entra por arriba del cuadro y cae en la cima. 1: su reflejo, tendido sobre el lago hacia quien mira.
    int k = gl_InstanceID; vK = float(k); float v0 = smoothstep(0.2, 1.8, momento.y) * seRecoge(), g = golpes.w; vG = g; vV = v0 * fuerza * (0.42 + 0.55 * sacude() + 0.4 * carga() + 0.12 * pulso()); vU = vec2(position.x, uv.y);
    vec4 o = orillas(); vec3 abajo = enCuadro(CIMA) + vec3(0.0, 0.0, 0.02 + 0.05 * v0), arriba = vec3(abajo.x, o.w + 0.10 + 0.55 * alcance * v0, 0.16 + 0.30 * alcance);
    if (k == 1) { abajo = vec3(enCuadro(vec2(0.493, 0.0)).x, o.y - 0.02, 0.10 + 0.55 * alcance); arriba = enCuadro(vec2(0.493, 0.100)) + vec3(0.0, 0.0, 0.006); vV *= 0.55; }
    vec4 a = modelViewMatrix * vec4(abajo, 1.0), b = modelViewMatrix * vec4(arriba, 1.0), v = mix(a, b, uv.y); vec3 d = normalize(b.xyz - a.xyz), x = normalize(cross(d, -normalize(v.xyz)));
    float ancho = 0.085 + 0.05 * tamano + (g > 0.0 ? 0.15 * exp(-1.5 * g) * (1.0 - exp(-14.0 * g)) : 0.0); v.xyz += x * position.x * ancho * length(modelViewMatrix[0].xyz); gl_Position = vV > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const hazFragment = /* glsl */ `
  uniform float time; uniform vec3 tinte; varying vec2 vU; varying float vV, vG, vK;
  ${ruido}
  void main() {
    float x = abs(vU.x), y = vU.y, gordo = vG > 0.0 ? exp(-1.5 * vG) : 0.0, luz;
    if (vK > 0.5) { float o = gr2(vec2(vU.x * 5.0, y * 46.0 + time * 2.2)) * gr2(vec2(vU.x * 11.0, y * 90.0 - time * 1.4)); luz = exp(-3.0 * x * x * 2.0) * smoothstep(0.18, 0.55, o) * smoothstep(0.0, 0.25, y) * smoothstep(1.0, 0.8, y); gl_FragColor = vec4(mix(tinte, vec3(1.0, 0.95, 0.85), 0.4) * luz * vV * 1.6, 1.0); return; }
    float centro = exp(-pow(x / (0.035 + 0.16 * gordo), 2.0)), halo = exp(-pow(x / 0.40, 2.0)) * 0.26, hebra = gr2(vec2(vU.x * 16.0, y * 5.0 + time * 6.0)) * exp(-pow(x / 0.55, 2.0));
    float baja = pow(0.5 + 0.5 * sin(y * 24.0 + time * 13.0), 6.0) * exp(-pow(x / 0.12, 2.0)); luz = centro * 1.5 + halo + 0.40 * hebra * (0.4 + 1.6 * gordo) + 0.7 * baja;
    gl_FragColor = vec4(mix(tinte, vec3(1.0, 0.97, 0.90), min(1.0, centro + 0.5 * baja)) * luz * vV * smoothstep(1.0, 0.62, y) * smoothstep(1.0, 0.75, x), 1.0);
  }
`;
const cortinaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${escena}
  varying vec2 vU; varying float vV, vK;
  void main() {
    // Dos medias paredes de luz que cuelgan del anillo y rodean la montaña por enfrente.
    float k = float(gl_InstanceID), a = mix(-0.10, 3.2416, uv.x), ab = abre(), r = (0.40 + 0.13 * k) * (0.9 + 0.25 * alcance); vK = k; vU = uv; vV = ab * fuerza * (0.26 + 0.55 * sacude() + 0.35 * carga());
    vec3 c = enCuadro(vec2(0.5, 0.0)); float alto = enCuadro(vec2(0.0, 0.775)).y, bajo = enCuadro(vec2(0.0, 0.40 - 0.08 * k)).y; vec3 p = vec3(c.x + r * cos(a), mix(bajo, alto + 0.05 * sin(a), uv.y), 0.03 + (0.16 + 0.42 * alcance) * sin(a) * ab * (1.0 + 0.3 * k));
    gl_Position = vV > 0.01 ? projectionMatrix * modelViewMatrix * vec4(p, 1.0) : FUERA;
  }
`;
const cortinaFragment = /* glsl */ `
  uniform float time; uniform vec3 tinte; varying vec2 vU; varying float vV, vK;
  ${ruido}
  void main() {
    float x = vU.x * 9.0 + vK * 5.0, l = pow(gr2(vec2(x * 1.6 + time * 0.22, 1.0)), 2.2) * (0.5 + 0.9 * gr2(vec2(x * 7.0 - time * 0.35, 4.0))) + 0.35 * pow(gr2(vec2(x * 19.0 + time * 0.2, 9.0)), 5.0);
    l *= smoothstep(0.0, 0.55, vU.y) * smoothstep(1.0, 0.86, vU.y) * smoothstep(0.0, 0.12, vU.x) * smoothstep(1.0, 0.88, vU.x) * (0.85 + 0.15 * sin(time * 2.0 + x));
    gl_FragColor = vec4(mix(vec3(1.0, 0.36, 0.14), tinte, smoothstep(0.1, 0.45, l)) * l * vV, 1.0);
  }
`;
const ondaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${escena}
  varying vec2 vU; varying float vG, vFuerte;
  void main() {
    int k = gl_InstanceID; float g = golpes[k]; vG = g; vFuerte = k == 3 ? 1.0 : 0.0; vU = position.xy; float mide = (k == 3 ? 1.05 : 0.52) * (0.6 + 0.8 * alcance) * fuerza, incl = 0.42;
    vec3 p = enCuadro(CIMA) + vec3(position.x * mide, position.y * mide * incl, 0.05 - position.y * mide * 0.9); p.z = max(p.z, 0.012);
    gl_Position = g > 0.0 && g < (k == 3 ? 3.2 : 1.3) && reveal > 0.95 ? projectionMatrix * modelViewMatrix * vec4(p, 1.0) : FUERA;
  }
`;
const ondaFragment = /* glsl */ `
  uniform vec3 tinte; varying vec2 vU; varying float vG, vFuerte;
  ${ruido}
  void main() {
    float r = length(vU), a = atan(vU.y, vU.x), w = 1.0 - exp(-(vFuerte > 0.5 ? 1.5 : 2.8) * vG), d = (r - w * 0.93), v = exp(-(vFuerte > 0.5 ? 1.0 : 2.2) * vG), n = gr2(vec2(a * 14.0, r * 6.0 - vG * 3.0));
    float l = exp(-pow(d / 0.018, 2.0)) * 1.5 + step(d, 0.0) * exp(6.5 * d) * (0.25 + 0.75 * n) * 0.8; gl_FragColor = vec4(mix(tinte, vec3(1.0, 0.95, 0.85), 0.35) * l * v * smoothstep(1.0, 0.94, r), 1.0);
  }
`;
const destelloVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${escena}
  varying vec2 vU; varying float vV, vK;
  void main() {
    int k = gl_InstanceID; vK = float(k); float v0 = smoothstep(0.2, 1.6, momento.y) * seRecoge(); vU = position.xy; vV = v0 * fuerza * ((k == 0 ? 0.36 : 0.40) + (k == 0 ? 0.45 : 0.95) * sacude() + 0.5 * carga() + 0.10 * pulso());
    vec4 v = modelViewMatrix * vec4(enCuadro(k == 0 ? SOL : CIMA) + vec3(0.0, 0.0, 0.06 + 0.05 * v0), 1.0); v.xy += position.xy * (0.30 + 0.20 * tamano + 0.22 * min(1.0, sacude())) * length(modelViewMatrix[0].xyz); gl_Position = vV > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const destelloFragment = /* glsl */ `
  uniform float time; uniform vec3 tinte; varying vec2 vU; varying float vV, vK;
  ${ruido}
  void main() {
    float r = length(vU), a = atan(vU.y, vU.x); if (r > 1.0) discard; float rayos = pow(gr2(vec2(a * 6.0 + time * 0.3, vK * 9.0)) * gr2(vec2(a * 17.0 - time * 0.45, 3.0)), 1.4) * 2.4;
    float cruz = exp(-abs(vU.y) * 70.0) * exp(-abs(vU.x) * 3.4) * 0.8, l = 0.55 * exp(-r * r * 160.0) + 0.20 * exp(-r * 7.0) + rayos * exp(-r * 4.2) * 0.42 + cruz; gl_FragColor = vec4(mix(tinte, vec3(1.0, 0.96, 0.88), exp(-r * 9.0)) * l * vV * smoothstep(1.0, 0.7, r), 1.0);
  }
`;

// ---------- bandada ----------
const AVES = 46;
const vuelo = /* glsl */ `
  const float TARDA = 8.4;
  float sale(float id) { return 2.3 + 0.075 * id + (azar(id + 8.0) - 0.5) * 0.4; }
  // Del árbol a la luz: espiral que se abre alrededor de la montaña, por enfrente del cuadro, y se cierra en el portal.
  vec3 ruta(float id, float t) {
    float u = clamp(t / TARDA, 0.0, 1.0), a1 = azar(id + 0.7), a2 = azar(id + 2.2), a = 4.1 + a1 * 1.3 + 10.5 * u * (0.92 + 0.16 * a2), R = (0.10 + (0.24 + 0.30 * alcance) * pow(sin(3.14159 * min(1.0, u * 1.04)), 0.8)) * (0.72 + 0.56 * a2);
    vec3 arbol = enCuadro(vec2(0.36 + 0.17 * a1, 0.235 + 0.05 * a2)), fin = enCuadro(vec2(0.496, 0.80)), e = mix(arbol, fin, u * u * (3.0 - 2.0 * u)); R *= smoothstep(0.0, 0.16, u);
    return e + vec3(R * cos(a), 0.05 * sin(time * 1.1 + id * 2.0) * smoothstep(0.0, 0.2, u), 0.035 + 0.85 * R * (1.0 + sin(a)) + 0.10 * smoothstep(0.75, 1.0, u));
  }
`;
const aveVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${escena}
  ${vuelo}
  attribute vec4 tono;
  varying vec3 vN, vOjo; varying float vPunta, vLuz;
  void main() {
    float id = float(gl_InstanceID), t = seg() - sale(id), u = t / TARDA, a3 = azar(id + 4.0); vec3 c = ruta(id, t), d = normalize(ruta(id, t + 0.08) - c + vec3(0.0, 1e-4, 0.0)), lado = normalize(cross(d, vec3(0.0, 0.35, 1.0))), alto = cross(lado, d);
    // Aletea a ratos y planea a ratos; en cada golpe da un impulso.
    float ritmo_ = time * (9.0 + 3.0 * a3) + id * 1.7, plana = smoothstep(0.2, 0.8, sin(time * 0.9 + id * 2.3)) * (1.0 - min(1.0, sacude())), ala = mix(0.75 * sin(ritmo_) + 0.12, 0.20, plana), codo = mix(0.55 * sin(ritmo_ - 0.9), 0.10, plana);
    vec3 p = position; float x = abs(p.x), s = sign(p.x), m1 = min(x, 0.45), m2 = max(0.0, x - 0.45); if (tono.x > 0.5) { p.x = s * (m1 * cos(ala) + m2 * cos(ala + codo)); p.z += m1 * sin(ala) + m2 * sin(ala + codo); }
    float mide = (0.020 + 0.030 * tamano) * (0.75 + 0.5 * a3) * fuerza * smoothstep(0.0, 0.5, t) * (1.0 - smoothstep(0.93, 1.0, u)) * step(0.95, reveal) * smoothstep(0.0, 0.5, momento.z - momento.y);
    vec3 n = normal; if (tono.x > 0.5) n = normalize(vec3(-s * sin(ala + codo * step(0.45, x)), 0.0, cos(ala + codo * step(0.45, x)))); mat3 b = mat3(lado, d, alto);
    vPunta = tono.x * x; vLuz = 0.35 * sacude() + smoothstep(0.55, 1.0, u); vec4 v = modelViewMatrix * vec4(c + b * p * mide, 1.0); vN = mat3(modelViewMatrix) * b * n; vOjo = -v.xyz; gl_Position = mide > 0.0004 ? projectionMatrix * v : FUERA;
  }
`;
const aveFragment = /* glsl */ `
  varying vec3 vN, vOjo; varying float vPunta, vLuz;
  void main() {
    vec3 n = normalize(vN), o = normalize(vOjo); if (dot(n, o) < 0.0) n = -n; float arriba = 0.5 + 0.5 * n.y, canto = pow(1.0 - max(0.0, dot(n, o)), 2.0);
    vec3 c = mix(vec3(0.50, 0.42, 0.42), vec3(1.0, 0.95, 0.86), 0.35 + 0.65 * arriba); c = mix(c, vec3(1.0, 0.74, 0.42), 0.30 * smoothstep(0.35, 1.0, vPunta) + 0.45 * canto); gl_FragColor = vec4(c * (0.92 + 0.7 * vLuz) + vec3(1.0, 0.7, 0.35) * 0.35 * vLuz, 1.0);
  }
`;
function ave() {
  // Alas de dos tramos con plumas en punta, cuerpo de huso y cola en abanico. Vuela hacia +y.
  const pos = [], idx = [], v = (x, y) => pos.push(x, y, 0) / 3 - 1, N = 12, frente = (x) => 0.13 + 0.16 * Math.sin(Math.min(1, x / 0.5) * 1.57) - 0.42 * Math.max(0, x - 0.45) ** 1.3, atras = (x) => -0.17 + 0.06 * x + 0.05 * (x > 0.42 ? Math.abs(((x * 11) % 1) - 0.5) : 0);
  for (const s of [1, -1]) { let a = null; for (let i = 0; i <= N; i++) { const x = i / N, f = frente(x), t = i === N ? f - 0.02 : Math.min(f - 0.02, atras(x) + 0.12 * x * x), p = [v(s * x, f), v(s * x, t)]; if (a) idx.push(a[0], a[1], p[0], a[1], p[1], p[0]); a = p; } }
  const alas = new THREE.BufferGeometry(); alas.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); alas.setAttribute("normal", new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); alas.setIndex(idx);
  const cola = new THREE.BufferGeometry(); cola.setAttribute("position", new THREE.Float32BufferAttribute([0, -0.28, 0, -0.16, -0.66, 0, 0, -0.60, 0, 0.16, -0.66, 0], 3)); cola.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); cola.setIndex([0, 1, 2, 0, 2, 3]);
  return juntar([[alas, [1, 0, 0, 0]], [new THREE.SphereGeometry(0.1, 8, 7).scale(0.75, 3.6, 0.75), [0, 0, 0, 0]], [new THREE.SphereGeometry(0.065, 7, 6).translate(0, 0.37, 0.02), [0, 0, 0, 0]], [cola, [0, 0, 0, 0]]]);
}
const CHISPAS = 170;
const chispaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${escena}
  ${vuelo}
  varying vec2 vU; varying float vV;
  void main() {
    // Polvo de luz que cada ave va soltando.
    float n = float(gl_InstanceID), id = mod(n, ${AVES.toFixed(1)}), a1 = azar(n + 0.2), a2 = azar(n + 1.3), ciclo = 1.5, f = fract(time / ciclo + a1), t = seg() - sale(id) - f * ciclo; vec3 p = ruta(id, t) + vec3(a1 - 0.5, -0.5 * f, a2 - 0.5) * 0.06 * f * 2.0;
    vV = t > 0.05 && t < TARDA ? fuerza * seRecoge() * (1.0 - f) * smoothstep(0.0, 0.08, f) * (0.5 + 0.5 * sin(time * 17.0 + n * 3.0)) : 0.0; vU = position.xy; vec4 v = modelViewMatrix * vec4(p, 1.0); v.xy += position.xy * (0.006 + 0.010 * a2) * (0.7 + tamano) * length(modelViewMatrix[0].xyz); gl_Position = vV > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const chispaFragment = /* glsl */ `uniform vec3 tinte; varying vec2 vU; varying float vV; void main() { float r = length(vU); if (r > 1.0) discard; float c = max(0.0, 1.0 - 9.0 * abs(vU.x * vU.y)) * (1.0 - r); gl_FragColor = vec4(mix(tinte, vec3(1.0, 0.96, 0.88), exp(-9.0 * r * r)) * (exp(-9.0 * r * r) + 0.35 * c) * vV, 1.0); }`;

// ---------- tierra que flota ----------
const ISLAS = 15;
const islaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${escena}
  varying vec3 vP, vV, vLugar; varying float vId, vLuz;
  void main() {
    float id = float(gl_InstanceID), a1 = azar(id + 0.6), a2 = azar(id + 2.1), a3 = azar(id + 3.8), g = golpes.w; vec4 o = orillas(); float alto = o.w - o.y, ancho = o.z - o.x, lado = mod(id, 2.0) < 0.5 ? -1.0 : 1.0;
    float t = momento.y - 1.0 - 0.16 * id, sube = smoothstep(0.0, 3.2, t) * smoothstep(0.0, 1.4, momento.z - momento.y - 0.03 * id), salto = 0.0; for (int k = 0; k < 3; k++) if (golpes[k] > 0.0) salto += 0.05 * exp(-2.2 * golpes[k]) * (1.0 - exp(-9.0 * golpes[k]));
    float hf = g > 0.0 ? (1.0 - exp(-1.6 * g)) * exp(-0.42 * g) : 0.0, w = time * 0.13 * (0.6 + a2) + id; vec3 c = vec3(0.5 * (o.x + o.z) + lado * (0.5 * ancho * (0.62 + 0.62 * a1) + 0.05), o.y + alto * (-0.03 + 0.44 * a2 * a2), 0.09 + (0.10 + 0.55 * a3) * alcance);
    c += vec3(0.035 * sin(w * 2.1), 0.022 * sin(time * 0.7 + id * 1.9) + salto + 0.30 * hf * (0.4 + a1), 0.03 * cos(w * 1.7) + 0.20 * hf * a3); c.y -= alto * 0.30 * (1.0 - sube) * (1.0 - sube);
    float mide = (0.030 + 0.150 * tamano * a3 * a3 + 0.030 * a1) * fuerza * sube * step(0.95, reveal); mat3 m = gira(vec3(0.0, 1.0, 0.0), w + hf * 2.0) * gira(vec3(0.0, 0.0, 1.0), 0.22 * sin(time * 0.5 + id)); vec3 p = position;
    // Cada una tiene otra forma: arriba plana, abajo en punta.
    p *= 1.0 + 0.28 * sin(p.x * 3.0 + id * 2.0) * sin(p.z * 4.0 + id); vP = p; vId = id; vec3 q = m * p * mide; vLugar = m * p; vLuz = sacude() + 0.5 * carga(); vec4 v = modelViewMatrix * vec4(c + q, 1.0); vV = (c + q) / max(1e-4, mide); gl_Position = mide > 0.001 ? projectionMatrix * v : FUERA;
  }
`;
const islaFragment = /* glsl */ `
  uniform float time; varying vec3 vP, vV, vLugar; varying float vId, vLuz;
  ${arte}
  ${ruido}
  void main() {
    // Se viste con la tierra y las rocas del propio cuadro.
    vec3 n = normalize(cross(dFdx(vV), dFdy(vV))); if (!gl_FrontFacing) n = -n; float s = fract(vId * 0.618); vec2 a = vec2(atan(vP.z, vP.x) * 0.10 + 0.5, vP.y * 0.5 + 0.5); vec3 roca = obra(vec2(0.24 + 0.16 * a.x + 0.02 * s, 0.375 + 0.045 * a.y)), tierra = obra(vec2(0.36 + 0.12 * (vP.x * 0.5 + 0.5), 0.138 + 0.022 * (vP.z * 0.5 + 0.5)));
    float pasto = smoothstep(0.02, 0.16, vP.y + 0.10 * (gr2(vP.xz * 7.0 + vId) - 0.5)), grano = fb2(vec2(atan(vP.z, vP.x) * 3.0, vP.y * 6.0) + vId); roca = mix(roca, vec3(1.15, 0.86, 0.66) * dot(roca, vec3(0.4)), 0.75); vec3 c = mix(roca * 1.9 * (0.55 + 0.9 * grano), tierra * vec3(0.95, 1.10, 0.72) * (0.8 + 0.7 * grano), pasto);
    float sol = max(0.0, dot(n, normalize(vec3(-0.15 * sign(vLugar.x), 0.85, -0.1)))), frente = max(0.0, dot(n, normalize(vec3(-0.4, 0.2, 0.9)))); c = c * (0.40 + 0.65 * frente) + c * vec3(2.6, 1.75, 0.95) * sol * (0.8 + 0.9 * vLuz) + vec3(1.0, 0.55, 0.20) * 0.10 * sol * (0.4 + vLuz);
    float veta = smoothstep(0.045, 0.0, abs(gr2(vec2(atan(vP.z, vP.x) * 2.0, vP.y * 3.0) + vId * 3.0) - 0.5)) * (1.0 - pasto); c += vec3(1.0, 0.58, 0.18) * veta * (0.35 + 1.1 * vLuz); gl_FragColor = vec4(c, 1.0);
  }
`;
function isla() {
  const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; // caras sueltas: la arista queda viva
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = Math.sin(x * 7.1 + z * 3.3) * Math.sin(z * 6.3 - y * 4.1) * 0.12, k = y > 0 ? 1 : 1 - 0.62 * y * y; p.setXYZ(i, x * k * (1 + h), y > 0 ? y * 0.24 + h * 0.4 : y * (1.25 + h * 2), z * k * (1 + h)); }
  g.computeVertexNormals(); return juntar([[g, [0, 0, 0, 0]]]);
}

export const COPIAS_CIELO = { portalcielo: CAPAS, columna: 1, bandada: AVES, islas: ISLAS };
export function crearCielo({ material, comun, propios, codigo }) {
  const vec4 = (...v) => ({ value: new THREE.Vector4(...v) }), suma = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }, doble = { side: THREE.DoubleSide }, nube = { transparent: true, depthWrite: false, side: THREE.DoubleSide };
  const suyos = { ...propios, momento: vec4(0, 0, 1, 0), golpes: vec4(-1, -1, -1, -1) };
  const malla = (forma, cuantas, vertice, fragmento, opciones = {}, orden = 0) => {
    const g = new THREE.InstancedBufferGeometry(); g.index = forma.index; for (const n in forma.attributes) g.setAttribute(n, forma.attributes[n]); g.instanceCount = cuantas;
    const m = new THREE.Mesh(g, material(vertice(comun), fragmento, opciones, suyos)); m.frustumCulled = false; if (orden) m.renderOrder = orden; return m;
  };
  const con = (madre, ...hijas) => { hijas.forEach((h) => madre.add(h)); return madre; }, hoja = (x = 1, y = 1) => new THREE.PlaneGeometry(2, 2, x, y);
  if (codigo === 88) return con(malla(hoja(128, 12), CAPAS, anilloVertex, anilloFragment, nube, 2), malla(hoja(), 1, hondoVertex, hondoFragment, suma), malla(hoja(), MOTAS, motaVertex, motaFragment, nube, 2));
  if (codigo === 89) return con(malla(hoja(48, 1), 2, cortinaVertex, cortinaFragment, suma, 3), malla(hoja(1, 24), 2, hazVertex, hazFragment, suma, 3), malla(hoja(24, 24), 4, ondaVertex, ondaFragment, suma, 3), malla(hoja(), 2, destelloVertex, destelloFragment, suma, 3));
  if (codigo === 90) return con(malla(ave(), AVES, aveVertex, aveFragment, doble), malla(hoja(), CHISPAS, chispaVertex, chispaFragment, suma, 3));
  return malla(isla(), ISLAS, islaVertex, islaFragment, doble);
}
