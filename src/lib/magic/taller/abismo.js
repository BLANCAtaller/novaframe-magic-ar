// Horizonte de sucesos: un agujero negro se abre junto al cuadro, un cometa cruza por enfrente y cae en él,
// y en el golpe fuerte el agujero estalla en dos chorros y lanza rocas hacia quien mira. Una mira sigue al cometa.
import * as THREE from "three";
import { base, conFigura } from "./lujo.js";

const escena = /* glsl */ `
  float seg() { return golpes.x + 5.0; } // segundos del ciclo: el primer golpe cae en el 5
  float sacude() { float s = 0.0; for (int k = 0; k < 4; k++) if (golpes[k] > 0.0) s += (k == 3 ? 1.0 : 0.4) * exp(-2.4 * golpes[k]); return s; }
  // Centro del agujero (arriba a la derecha, detrás del hombro) y radio de su sombra.
  vec4 agujero() {
    vec4 o = orillas(); float t = seg(), abre = smoothstep(2.2, 4.2, t) * smoothstep(0.0, 1.3, momento.z - momento.y), g = golpes.w;
    float r = (0.092 + 0.075 * alcance) * abre * (1.0 - 0.30 * smoothstep(-0.9, -0.05, g) * step(g, 0.0) + (g > 0.0 ? 0.35 * exp(-1.6 * g) - 0.30 * exp(-9.0 * g) : 0.0));
    return vec4(o.z + 0.03, o.w - 0.10, 0.05, r * step(0.95, reveal) * fuerza);
  }
  const float CAE = 9.95; // segundo en que el cometa desaparece dentro
  vec3 camino(float t) {
    vec4 o = orillas(); vec3 h = vec3(o.z + 0.03, o.w - 0.10, 0.05); float u = clamp((t - 3.9) / 3.5, 0.0, 1.0), m = 1.0 - u;
    // Entra por arriba a la izquierda, pasa muy cerca de quien mira y sale por la derecha…
    vec3 p = m * m * vec3(o.x - 0.75, o.w + 0.55, 0.0) + 2.0 * m * u * vec3(0.5 * (o.x + o.z) - 0.25, o.y + 0.10, 0.55 + 0.75 * alcance) + u * u * vec3(o.z + 0.45, o.y + 0.30, 0.45);
    // …pero el agujero lo atrapa: da vueltas cada vez más cerradas y rápidas hasta caer.
    float x = clamp((t - 6.6) / (CAE - 6.6), 0.0, 1.0), a = -0.95 + 2.2 * x + 9.0 * x * x * x, r = 0.56 * pow(1.0 - x, 0.62);
    return mix(p, h + r * vec3(cos(a), 0.62 * sin(a), 0.22 - 0.45 * sin(a)), smoothstep(6.6, 7.7, t));
  }
`;
const ruido = /* glsl */ `
  float az3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float rui(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(az3(i), az3(i + vec3(1, 0, 0)), f.x), mix(az3(i + vec3(0, 1, 0)), az3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(az3(i + vec3(0, 0, 1)), az3(i + vec3(1, 0, 1)), f.x), mix(az3(i + vec3(0, 1, 1)), az3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  float capas(vec3 p) { return 0.55 * rui(p) + 0.29 * rui(p * 2.1 + 3.7) + 0.16 * rui(p * 4.3 + 9.1); }
`;

// ---------- agujero negro ----------
const RADIOS = 6; // cuánto mide el lienzo, en radios de la sombra
const LADEO = -0.36;
const agujeroVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${escena}
  varying vec2 vU; varying float vT, vG, vPrende, vInclina;
  void main() {
    vec4 h = agujero(); vU = position.xy * ${RADIOS.toFixed(1)}; vT = seg(); vG = golpes.w; vPrende = sacude();
    vec4 v = modelViewMatrix * vec4(h.xyz, 1.0); float mide = h.w * length(modelViewMatrix[0].xyz);
    // Siempre de cara, pero el disco se abre o se cierra según desde dónde se mire.
    vec3 arriba = normalize((modelViewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); vInclina = clamp(0.25 + 0.6 * dot(arriba, normalize(-v.xyz)), 0.12, 0.6);
    v.xy += position.xy * ${RADIOS.toFixed(1)} * mide;
    gl_Position = h.w > 0.001 ? projectionMatrix * v : FUERA;
  }
`;
const agujeroFragment = /* glsl */ `
  varying vec2 vU; varying float vT, vG, vPrende, vInclina;
  ${ruido}
  // Gas: hilos que giran más rápido entre más cerca, con su luz según la distancia.
  float gas(float r, float a) { float g = a + vT * 3.4 / pow(r, 1.5); return pow(capas(vec3(r * 4.2, cos(g) * 2.2, sin(g) * 2.2) + 7.0), 1.6) * 2.6 * smoothstep(1.45, 1.75, r) * smoothstep(4.6, 2.2, r); }
  vec3 calor(float r, float lado) { float c = clamp(1.25 - 0.30 * (r - 1.5) + 0.35 * lado, 0.0, 1.4); return mix(mix(vec3(0.55, 0.06, 0.01), vec3(1.0, 0.36, 0.06), smoothstep(0.1, 0.7, c)), vec3(1.0, 0.88, 0.72), smoothstep(0.7, 1.35, c)); }
  void main() {
    float c = cos(${LADEO.toFixed(2)}), s = sin(${LADEO.toFixed(2)}); vec2 p = vec2(c * vU.x + s * vU.y, -s * vU.x + c * vU.y);
    float r = length(p), lado = -p.x / max(r, 0.4), empuje = pow(1.0 + 0.55 * lado, 2.2), aviva = 1.0 + 1.5 * vPrende; vec3 luz = vec3(0.0); float tapa;
    float sombra = smoothstep(1.05, 1.0, r); tapa = max(sombra, 0.62 * exp(-0.85 * max(0.0, r - 1.0)) * smoothstep(5.2, 2.0, r)); // oscurece lo que tiene detrás
    // El disco de atrás se ve doblado por encima y por debajo de la sombra: la gravedad curva su luz.
    float rl = 1.6 + (r - 1.10) * 3.1, arco = gas(rl, atan(p.y, p.x) * 1.0) * mix(0.30, 1.0, smoothstep(-0.5, 0.5, p.y / max(r, 0.01))) * smoothstep(1.06, 1.16, r);
    luz += calor(rl, lado) * arco * empuje * 0.85 * aviva; tapa = max(tapa, min(1.0, arco));
    luz += vec3(1.0, 0.86, 0.68) * exp(-pow((r - 1.07) / 0.035, 2.0)) * (0.7 + 0.5 * lado) * aviva; // aro de luz atrapada
    // El disco de frente cruza por delante de la sombra.
    vec2 q = vec2(p.x, p.y / vInclina); float rd = length(q), frente = gas(rd, atan(q.y, q.x)) * mix(step(1.02, r), 1.0, step(p.y, 0.0));
    luz = mix(luz, calor(rd, lado) * empuje * aviva * (0.45 + 0.8 * frente), min(1.0, frente * 0.95)); tapa = max(tapa, min(1.0, frente * 0.95));
    luz += vec3(1.0, 0.36, 0.09) * (0.20 * exp(-0.9 * abs(rd - 1.9)) + 0.10 * exp(-0.8 * max(0.0, r - 1.0))) * smoothstep(5.8, 3.0, r) * (1.0 - sombra * step(0.0, p.y)) * aviva;
    // Onda que dobla el aire al estallar.
    if (vG > 0.0) { float w = 1.0 + 5.2 * (1.0 - exp(-1.9 * vG)); luz += vec3(1.0, 0.72, 0.45) * exp(-pow((rd - w * 1.5) / (0.10 + 0.25 * vG), 2.0)) * exp(-2.0 * vG) * 1.4 * smoothstep(5.9, 4.6, r); luz += vec3(1.0, 0.9, 0.8) * 2.2 * exp(-7.0 * vG) * exp(-0.7 * r) * smoothstep(5.9, 3.0, r); }
    gl_FragColor = vec4(luz, tapa * smoothstep(5.9, 4.4, r));
  }
`;
const chorroVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${escena}
  varying vec2 vU; varying float vG, vT;
  void main() {
    // Dos chorros opuestos, por el eje del disco; cada lámina mira a la cámara.
    vec4 h = agujero(); float l = gl_InstanceID == 0 ? 1.0 : -1.0, g = golpes.w, sale = 1.0 - exp(-4.5 * max(0.0, g)); vG = g; vT = seg(); vU = uv;
    vec3 eje = l * normalize(vec3(-sin(${LADEO.toFixed(2)}), cos(${LADEO.toFixed(2)}), 0.42)); vec4 a = modelViewMatrix * vec4(h.xyz, 1.0), b = modelViewMatrix * vec4(h.xyz + eje * (0.55 + 0.75 * alcance) * sale, 1.0);
    vec3 d = normalize(b.xyz - a.xyz), x = normalize(cross(d, -normalize(a.xyz))); float escala = length(modelViewMatrix[0].xyz);
    vec4 v = mix(a, b, uv.y); v.xyz += x * position.x * 0.26 * escala * (0.35 + 0.65 * uv.y);
    gl_Position = g > 0.0 && g < 3.4 && h.w > 0.001 ? projectionMatrix * v : FUERA;
  }
`;
const chorroFragment = /* glsl */ `
  varying vec2 vU; varying float vG, vT;
  ${ruido}
  void main() {
    float x = abs(vU.x - 0.5) * 2.0, y = vU.y, n = capas(vec3(vU.x * 5.0, y * 5.0 - vT * 7.0, vT)), eje = exp(-pow(x / 0.13, 2.0)), manto = exp(-pow(x / (0.30 + 0.35 * n), 2.0)) * (0.3 + 1.2 * n);
    float v = smoothstep(1.0, 0.35, y) * smoothstep(0.02, 0.10, y) * exp(-0.9 * vG) * smoothstep(3.4, 2.4, vG) * smoothstep(1.0, 0.8, x);
    gl_FragColor = vec4((vec3(0.85, 0.93, 1.0) * eje * 1.5 + vec3(0.24, 0.48, 1.0) * manto * 0.9) * v * 1.5, 1.0);
  }
`;

// ---------- cometa y rocas ----------
const piedra = /* glsl */ `
  // Forma de roca: bultos grandes y cráteres, distinta en cada una.
  float bulto(vec3 d, float s) { return 0.62 + 0.62 * rui(d * 1.35 + s) + 0.20 * rui(d * 3.1 + s * 1.7); }
`;
const rocaFragment = /* glsl */ `
  varying vec3 vP, vN, vOjo, vSol, vX, vY, vZ; varying float vSemilla, vArde;
  uniform vec3 tinte;
  ${ruido}
  float alto(vec3 p) { float n = capas(p * 3.4 + vSemilla), g = abs(rui(p * 2.6 + vSemilla * 2.0) - 0.5); return n + 0.5 * smoothstep(0.0, 0.10, g); }
  void main() {
    vec3 p = normalize(vP), n = normalize(vN), ojo = normalize(vOjo); float e = 0.035, h = alto(p);
    // El grano se calcula en la superficie, para que la luz rasante lo marque.
    n = normalize(n - 0.42 / e * 0.10 * ((alto(p + vec3(e, 0, 0)) - h) * vX + (alto(p + vec3(0, e, 0)) - h) * vY + (alto(p + vec3(0, 0, e)) - h) * vZ) * 1.6);
    float sol = max(0.0, dot(n, normalize(vSol))), canto = pow(1.0 - max(0.0, dot(n, ojo)), 3.0); vec3 c = mix(vec3(0.055, 0.050, 0.052), vec3(0.24, 0.205, 0.185), clamp(h - 0.25, 0.0, 1.0));
    c = c * (vec3(0.10, 0.15, 0.22) + vec3(2.9, 1.65, 0.95) * sol + vec3(0.35, 0.55, 0.85) * max(0.0, dot(n, normalize(vec3(-0.7, 0.4, 0.5))))) + vec3(1.0, 0.45, 0.16) * canto * sol * 0.6;
    float grieta = smoothstep(0.055, 0.0, abs(rui(p * 2.6 + vSemilla * 2.0) - 0.5)); c += vec3(1.0, 0.28, 0.04) * grieta * grieta * vArde * 1.6; c += vec3(0.45, 0.80, 1.0) * max(0.0, vArde - 1.0) * (0.35 + 0.9 * canto + 0.5 * h); // brasas en las grietas
    gl_FragColor = vec4(c, 1.0);
  }
`;
const deRoca = /* glsl */ `
  varying vec3 vP, vN, vOjo, vSol, vX, vY, vZ; varying float vSemilla, vArde;
  // Coloca una roca y deja lista su luz, que viene del agujero.
  vec4 roca(vec3 lugar, mat3 m, float mide, float semilla, float arde) {
    vec3 d = normalize(position), t = normalize(cross(d, vec3(0.31, 0.92, 0.24))), b = cross(d, t); float e = 0.06; vSemilla = semilla; vArde = arde; vP = d;
    vec3 forma = vec3(1.0, 0.72 + 0.25 * azar(semilla), 0.78 + 0.2 * azar(semilla + 1.0)), q = d * bulto(d, semilla) * forma, q1 = normalize(d + e * t), q2 = normalize(d + e * b); q1 *= bulto(q1, semilla) * forma; q2 *= bulto(q2, semilla) * forma;
    mat3 mv = mat3(modelViewMatrix) * m; vN = normalize(mv * cross(q1 - q, q2 - q)); if (dot(vN, mv * d) < 0.0) vN = -vN; vX = normalize(mv[0]); vY = normalize(mv[1]); vZ = normalize(mv[2]);
    vec4 v = modelViewMatrix * vec4(lugar + m * q * mide, 1.0); vOjo = -v.xyz; vSol = (modelViewMatrix * vec4(agujero().xyz + vec3(0.0, 0.0, 0.12) - lugar, 0.0)).xyz;
    return mide > 0.0006 && reveal > 0.95 ? projectionMatrix * v : FUERA;
  }
`;
const escombrosVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${ruido}
  ${escena}
  ${piedra}
  ${deRoca}
  void main() {
    float id = float(gl_InstanceID), t = seg(), a1 = azar(id + 0.3), a2 = azar(id + 1.7), a3 = azar(id + 2.9), a4 = azar(id + 4.1); vec4 o = orillas(), h = agujero(); vec3 lugar; float mide, g = golpes.w;
    vec3 eje = normalize(vec3(a1 - 0.5, a2 - 0.5, a3 - 0.5) + 0.01); float giro = 6.28 * a4 + time * (0.3 + 0.8 * a2);
    if (mod(id, 5.0) < 3.0) {
      // Cinturón ladeado que rodea el cuadro por delante y por detrás; el estallido lo empuja hacia afuera.
      float a = 6.28318 * a1 + (0.16 + 0.10 * a2) * t + 0.25 * smoothstep(9.0, 10.0, t), hala = 1.0 - 0.16 * smoothstep(8.6, 9.95, t) * step(t, 10.0) + (g > 0.0 ? 0.55 * (1.0 - exp(-1.8 * g)) - 0.16 * exp(-9.0 * g) : 0.0);
      vec2 c = 0.5 * vec2(o.x + o.z, o.y + o.w), radio = vec2(0.66 + 0.34 * a3, 0.30 + 0.16 * a4); vec3 d = vec3(radio.x * cos(a), radio.y * sin(a) * 0.55, 0.0); d = vec3(d.x, d.y + 0.30 * d.x, -sin(a) * (0.32 + 0.45 * alcance));
      lugar = vec3(c, 0.10) + d * hala + vec3(0.0, 0.02 * sin(time * 0.6 + id), 0.0); lugar.z = max(lugar.z, 0.03 + 0.05 * a2);
      mide = (0.011 + (mod(id, 10.0) < 1.0 ? 0.95 : 0.50) * tamano * pow(a2, 2.0)) * smoothstep(1.6 + 1.5 * a3, 3.2 + 1.5 * a3, t);
    } else {
      // Metralla: en cada golpe sale del agujero y pasa junto a quien mira.
      int k = turno(id); float x = golpes[k] - 0.25 * a3; vec3 v = normalize(vec3((a1 - 0.72) * 1.9, (a2 - 0.60) * 1.5, 0.75 + 0.5 * a4)) * (0.45 + 0.75 * a4) * (0.6 + alcance) * (k == 3 ? 1.35 : 1.0);
      lugar = h.xyz + v * x; giro += x * (3.0 + 5.0 * a2); mide = x > 0.0 ? (0.010 + 0.62 * tamano * pow(a3, 2.0)) * smoothstep(0.0, 0.12, x) * (1.0 - smoothstep(1.7, 2.3, x)) : 0.0;
    }
    gl_Position = roca(lugar, gira(eje, giro), mide * fuerza * smoothstep(0.0, 0.9, momento.z - momento.y), id * 3.17 + 1.0, step(0.55, a4) * (0.35 + 0.65 * sacude()));
  }
`;
const nucleoVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${ruido}
  ${escena}
  ${piedra}
  ${deRoca}
  void main() { float t = seg(), hay = smoothstep(3.9, 4.3, t) * smoothstep(CAE, CAE - 1.0, t); gl_Position = roca(camino(t), gira(normalize(vec3(0.4, 0.8, 0.3)), time * 2.2), (0.012 + 0.10 * tamano) * hay * fuerza, 5.3, 2.0); }
`;
const COLA = 150;
const colaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${escena}
  varying vec2 vU; varying float vVida, vCual, vLuz;
  void main() {
    // La cola queda sobre el camino recorrido y se abre; dentro van el velo de hielo y la estela de brasas.
    float id = float(gl_InstanceID), n = id / float(${COLA}), t = seg(), edad = 1.15 * n, nace = t - edad, a = azar(id + 0.2) - 0.5, b = azar(id + 1.4) - 0.5, c = azar(id + 2.8) - 0.5; vCual = step(0.80, azar(id + 5.0)); vU = position.xy; vVida = n; vLuz = 0.0;
    vec3 p = camino(nace) + vec3(a, b, c) * (0.012 + (vCual > 0.5 ? 0.30 : 0.13) * n) * (0.6 + tamano); vec3 va = camino(nace + 0.03) - camino(nace - 0.03);
    float mide = vCual > 0.5 ? 0.007 : (id < 2.5 ? 0.20 : 0.035 + 0.085 * n) * (0.6 + tamano); float hay = step(4.0, nace) * step(nace, CAE) * smoothstep(4.0, 4.6, t); vLuz = (id < 2.5 ? 0.55 : 1.0) * smoothstep(CAE + 0.9, CAE, t) * fuerza;
    vec4 v = modelViewMatrix * vec4(p, 1.0); vec2 d = (modelViewMatrix * vec4(va, 0.0)).xy; d = length(d) > 1e-5 ? normalize(d) : vec2(1.0, 0.0); float escala = length(modelViewMatrix[0].xyz), largo = id < 2.5 ? 1.0 : vCual > 0.5 ? 3.5 : 1.9;
    v.xy += (d * position.x * largo + vec2(-d.y, d.x) * position.y) * mide * escala;
    gl_Position = hay > 0.0 && reveal > 0.95 && vLuz > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const colaFragment = /* glsl */ `
  uniform vec3 tinte; varying vec2 vU; varying float vVida, vCual, vLuz;
  void main() {
    float r = length(vU), f = exp(-4.5 * r * r) - 0.011; if (f <= 0.0) discard;
    vec3 c = vCual > 0.5 ? vec3(1.0, 0.52, 0.18) * 1.6 : mix(vec3(0.92, 0.97, 1.0) * 0.55, tinte * 0.20, smoothstep(0.0, 0.35, vVida));
    gl_FragColor = vec4(c * f * (1.0 - vVida) * vLuz, 1.0);
  }
`;

// ---------- mira ----------
const miraVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${conFigura}
  ${escena}
  uniform vec3 visor;
  varying vec2 vU; varying float vId, vPrende, vAlerta;
  void main() {
    float id = float(gl_InstanceID), t = seg(); vId = id; vU = position.xy; vAlerta = smoothstep(6.2, 6.5, t); vec3 p; float mide;
    if (id < 0.5) { p = pegado(visor.xy) + vec3(0.0, 0.0, 0.14); mide = 0.165 + 0.05 * tamano; vPrende = smoothstep(3.0, 3.6, t) * smoothstep(10.2, 9.9, t); }
    else { p = camino(t); mide = mix(0.30, 0.085, smoothstep(4.5, 5.0, t)) + 0.02 * sacude(); vPrende = smoothstep(4.5, 4.8, t) * smoothstep(9.6, 9.3, t); }
    vec4 v = modelViewMatrix * vec4(p, 1.0); v.xy += position.xy * mide * length(modelViewMatrix[0].xyz); v.z += id * 0.05; vPrende *= fuerza * step(0.95, reveal);
    gl_Position = vPrende > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const miraFragment = /* glsl */ `
  uniform vec3 tinte; uniform float time; varying vec2 vU; varying float vId, vPrende, vAlerta;
  float raya(float d, float g) { float w = fwidth(d); return 1.0 - smoothstep(g, g + w * 1.4, abs(d)); }
  void main() {
    float r = length(vU), a = atan(vU.y, vU.x), v = 0.0; vec3 color = tinte;
    if (vId < 0.5) {
      // Líneas finas dentro del visor: dos arcos, graduación a los lados y un horizonte que se nivela.
      float k = a / 6.28318 * 120.0; v = raya(r - 0.93, 0.006) * step(0.45, abs(cos(a))) + raya(fract(k) - 0.5, 0.05) * step(0.86, r) * step(r, 0.915) * step(0.86, abs(cos(a))) * 0.8 + raya(r - 0.99, 0.012) * step(0.92, cos(a - time * 0.7));
      float g = 0.10 * sin(time * 0.8), y = vU.y * cos(g) - vU.x * sin(g); v += raya(y, 0.004) * step(0.30, abs(vU.x)) * step(abs(vU.x), 0.62) * 0.7; v *= 0.75;
    } else {
      vec2 q = abs(vU); float borde = max(q.x, q.y); v = raya(borde - 0.80, 0.022) * step(0.52, min(q.x, q.y)) + raya(abs(vU.x) + abs(vU.y) - 0.16, 0.012) * 0.8; color = mix(tinte, vec3(1.0, 0.20, 0.08), vAlerta); v *= mix(1.0, 0.65 + 0.35 * step(0.5, fract(time * 5.0)), vAlerta);
    }
    v *= vPrende; if (v < 0.01) discard;
    gl_FragColor = vec4(color * v, 1.0);
  }
`;

export const COPIAS_ABISMO = { agujero: 1, cometa: 1, escombros: 70, mira: 2 };
export function crearAbismo({ material, comun, propios, codigo }) {
  const vec4 = (...v) => ({ value: new THREE.Vector4(...v) }), suma = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
  const suyos = { ...propios, momento: vec4(0, 0, 1, 0), golpes: vec4(-1, -1, -1, -1), boca: { value: new THREE.Vector3() } };
  const malla = (forma, vertice, fragmento, opciones = {}, extra = {}, orden = 0) => {
    const g = new THREE.InstancedBufferGeometry(); g.index = forma.index; for (const n in forma.attributes) g.setAttribute(n, forma.attributes[n]);
    const m = new THREE.Mesh(g, material(vertice(comun), fragmento, opciones, { ...suyos, ...extra })); m.frustumCulled = false; if (orden) m.renderOrder = orden; return m;
  };
  const con = (madre, hija, cuantas) => { hija.geometry.instanceCount = cuantas; madre.add(hija); return madre; }, hoja = () => new THREE.PlaneGeometry(2, 2);
  // El agujero tapa lo de atrás y a la vez suma su luz: por eso su color ya va multiplicado.
  if (codigo === 76) return con(malla(hoja(), agujeroVertex, agujeroFragment, { transparent: true, depthWrite: false, premultipliedAlpha: true }), malla(hoja(), chorroVertex, chorroFragment, suma, {}, 3), 2);
  if (codigo === 77) return con(malla(new THREE.IcosahedronGeometry(1, 5), nucleoVertex, rocaFragment), malla(hoja(), colaVertex, colaFragment, suma, {}, 3), COLA);
  if (codigo === 78) return malla(new THREE.IcosahedronGeometry(1, 4), escombrosVertex, rocaFragment);
  return malla(hoja(), miraVertex, miraFragment, suma, { visor: { value: new THREE.Vector3(0.5, 0.8, 0) }, pose: vec4(0, 0, 0, 0), andar: vec4(0, 0, 1, 1), base0: vec4(0, 0, 0, 0) }, 3);
}
