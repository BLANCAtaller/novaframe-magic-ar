// Filo rojo: el sol se despega y arde detrás del guerrero, una katana gira alrededor y en cada golpe corta el aire
// dejando un brochazo blanco como los que trae pintados la obra; el corte fuerte parte el sol en dos.
import * as THREE from "three";
import { base, juntar } from "./lujo.js";
import { metal } from "./juego.js";

const ruido = /* glsl */ `
  float az2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float gr2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(az2(i), az2(i + vec2(1, 0)), f.x), mix(az2(i + vec2(0, 1)), az2(i + vec2(1, 1)), f.x), f.y); }
`;
// Lo que tarda el sol en abrirse y volver a cerrarse después del corte fuerte.
const herida = /* glsl */ `
  const vec2 CORTE = vec2(0.8829, 0.4695); // dirección del tajo que lo parte
  float abierto(float g) { return g < 0.0 ? 0.0 : (1.0 - exp(-7.0 * g)) * (1.0 - smoothstep(1.9, 3.1, g)); }
`;

// ---------- sol ----------
const solVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${herida}
  attribute vec4 tono;
  varying vec2 vP; varying float vParte, vMitad, vLuz, vCanto; varying vec3 vN, vOjo;
  void main() {
    bool hueco = gl_InstanceID == 2; float mitad = gl_InstanceID == 0 ? 1.0 : -1.0, g = golpes.w; vec4 o = orillas(); float alto = o.w - o.y, ancho = o.z - o.x, sube = smoothstep(0.0, 1.6, momento.y) * smoothstep(0.0, 1.0, momento.z - momento.y);
    vec2 nor = vec2(-CORTE.y, CORTE.x); vec3 p = position; vParte = tono.x;
    // Cada mitad se queda con lo suyo: los puntos del otro lado se aplastan contra el corte.
    float d = dot(p.xy, nor) * mitad; vCanto = d < 0.0 ? 1.0 : 0.0; if (d < 0.0 && !hueco) p.xy -= nor * d * mitad;
    float r = (0.390 * ancho) * (1.0 + 0.10 * alcance * sube + 0.018 * pulso() * sube), ab = hueco ? 0.0 : abierto(g); vP = p.xy; vMitad = mitad; vLuz = 0.45 * pulso() + (g > 0.0 ? 1.4 * exp(-1.8 * g) : 0.0);
    for (int k = 0; k < 3; k++) if (golpes[k] > 0.0) vLuz += 0.5 * exp(-4.0 * golpes[k]);
    vec3 c = vec3(o.x + 0.4968 * ancho, o.y + 0.6873 * alto, 0.004 + 0.035 * sube); mat3 m = gira(vec3(CORTE, 0.0), -0.30 * ab * mitad); vec3 q = vec3(p.xy * vec2(r, r * 1.146), p.z * 0.030 * sube);
    q = m * q + vec3(nor * mitad * 0.075 * alto * ab + CORTE * mitad * 0.060 * alto * ab, 0.02 * alto * ab);
    // Debajo queda el hueco: tapa el sol pintado para que la rajada se vea honda.
    if (hueco) { q = vec3(p.xy * vec2(r, r * 1.146) * 0.98, 0.0); c.z = 0.003; vParte = 2.0; sube *= step(0.01, abierto(g)); }
    vec4 v = modelViewMatrix * vec4(c + q, 1.0); vN = mat3(modelViewMatrix) * m * normal; vOjo = -v.xyz; gl_Position = sube > 0.01 && reveal > 0.95 ? projectionMatrix * v : FUERA;
  }
`;
const solFragment = /* glsl */ `
  uniform float time; uniform vec3 tinte; uniform vec4 golpes; varying vec2 vP; varying float vParte, vMitad, vLuz, vCanto; varying vec3 vN, vOjo;
  ${ruido}
  ${herida}
  void main() {
    float r = length(vP), a = atan(vP.y, vP.x), ab = abierto(golpes.w), d = abs(dot(vP, vec2(-CORTE.y, CORTE.x)));
    // Superficie que hierve despacio, en capas planas de tinta.
    float h = gr2(vP * 5.0 + vec2(0.0, -time * 0.35)) * 0.6 + gr2(vP * 12.0 + vec2(time * 0.3, -time * 0.6)) * 0.4; float capa_ = floor(h * 5.0) / 5.0;
    vec3 c = tinte * (0.80 + 0.28 * capa_ + 0.10 * vP.y); c = mix(c, vec3(1.0, 0.30, 0.13), 0.55 * smoothstep(0.80, 1.0, r) * (0.6 + 0.4 * sin(a * 3.0 + time)));
    c *= 1.0 + 0.30 * vLuz; if (vParte > 0.5) c = mix(vec3(0.55, 0.03, 0.03), vec3(1.0, 0.35, 0.16), 0.3 + 0.35 * vLuz);
    if (vParte > 1.5) { float e = gr2(vP * 9.0 + vec2(0.0, -time * 1.5)); gl_FragColor = vec4(mix(vec3(0.020, 0.012, 0.016), tinte * 0.9, smoothstep(0.62, 0.95, e) * exp(-6.0 * d)), 1.0); return; }
    float vivo = ab * smoothstep(0.10, 0.0, d); c = mix(c, vec3(1.0, 0.62, 0.30) * 1.3, 0.8 * vivo); c = mix(c, vec3(1.35, 1.25, 1.1), ab * smoothstep(0.025, 0.0, d)); // orilla al rojo blanco
    gl_FragColor = vec4(c, 1.0);
  }
`;
const resplandorVertex = (comun) => /* glsl */ `
  ${base(comun)}
  varying vec2 vU; varying float vV, vG;
  void main() {
    vec4 o = orillas(); float alto = o.w - o.y, ancho = o.z - o.x, sube = smoothstep(0.2, 1.8, momento.y) * smoothstep(0.0, 1.0, momento.z - momento.y); vU = position.xy * 1.9; vG = golpes.w > 0.0 ? exp(-1.5 * golpes.w) : 0.0;
    vV = sube * fuerza * (0.55 + 0.25 * pulso() + 1.1 * vG); vec3 c = vec3(o.x + 0.4968 * ancho, o.y + 0.6873 * alto, 0.002);
    gl_Position = vV > 0.01 && reveal > 0.95 ? projectionMatrix * modelViewMatrix * vec4(c + vec3(position.xy * 1.9 * 0.43 * ancho * vec2(1.0, 1.146), 0.0), 1.0) : FUERA;
  }
`;
// Corona con rayos finos y dos aros de marcas que giran al revés, como el visor de una máquina.
const resplandorFragment = /* glsl */ `
  uniform float time; uniform vec3 tinte; varying vec2 vU; varying float vV, vG;
  ${ruido}
  void main() {
    float r = length(vU), a = atan(vU.y, vU.x), luz = pow(max(0.0, 1.0 - (r - 0.95) / 0.95), 3.0) * smoothstep(0.90, 1.0, r) * 0.42, ray = gr2(vec2(a * 9.0 + time * 0.25, 1.0)) * gr2(vec2(a * 23.0 - time * 0.4, 7.0)); luz += luz * ray * 2.6;
    float w = max(fwidth(r), 0.004), aro1 = smoothstep(w, 0.0, abs(r - 1.22) - 0.010) * step(0.32, fract(a * 9.549 + time * 0.55)), aro2 = smoothstep(w, 0.0, abs(r - 1.34) - 0.004) * step(0.10, fract(a * 1.273 - time * 0.12)), aro3 = smoothstep(w, 0.0, abs(r - 1.41) - 0.022) * step(0.86, fract(a * 19.099 - time * 0.35));
    vec3 c = tinte * luz + (tinte * 0.8 + vec3(0.35, 0.12, 0.08)) * (0.85 * aro1 + 0.7 * aro2 + 0.75 * aro3); gl_FragColor = vec4(c * vV * smoothstep(1.9, 1.5, r), 1.0);
  }
`;
function disco() {
  const cara = new THREE.CircleGeometry(1, 96).translate(0, 0, 0.5), g = new THREE.PlaneGeometry(1, 1, 96, 1), p = g.attributes.position, n = g.attributes.normal;
  // La cara lleva anillos por dentro: con un solo abanico el corte saldría chueco.
  const f = new THREE.RingGeometry(0.0001, 1, 96, 20).translate(0, 0, 0.5); cara.dispose();
  for (let i = 0; i < p.count; i++) { const a = (p.getX(i) + 0.5) * Math.PI * 2, z = p.getY(i); p.setXYZ(i, Math.cos(a), Math.sin(a), z); n.setXYZ(i, Math.cos(a), Math.sin(a), 0); }
  return juntar([[f, [0, 0, 0, 0]], [g, [1, 0, 0, 0]]]);
}

// ---------- katana ----------
// Cada golpe es un plano inclinado y un arco. La hoja y su brochazo leen la misma cuenta: por eso nunca se separan.
const esgrima = /* glsl */ `
  const float RAPIDO = 0.30;
  float desde(int k) { return k == 0 ? 2.75 : k == 1 ? -0.55 : k == 2 ? 2.95 : 3.55; }
  float hasta(int k) { return k == 0 ? -0.35 : k == 1 ? 2.75 : k == 2 ? 0.05 : -0.05; }
  float inclina(int k) { return k == 0 ? -0.62 : k == 1 ? 0.50 : k == 2 ? 0.30 : 0.489; }
  vec3 centro(int k) { vec4 o = orillas(); float a = o.w - o.y, m = 0.5 * (o.x + o.z); return k == 0 ? vec3(m - 0.04 * a, o.y + 0.44 * a, 0.27 * a) : k == 1 ? vec3(m + 0.03 * a, o.y + 0.36 * a, 0.29 * a) : k == 2 ? vec3(m, o.y + 0.52 * a, 0.27 * a) : vec3(m, o.y + 0.60 * a, 0.33 * a); }
  float radio(int k) { vec4 o = orillas(); return (o.w - o.y) * (k == 3 ? 0.47 : 0.36) * (0.8 + 0.4 * alcance); }
  // Avance del corte: se arma antes del golpe y a la hora exacta va a la mitad.
  float avance(float g) { float x = clamp((g + 0.14) / RAPIDO, 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
  vec3 punto(int k, float a, float r) { float i = inclina(k); vec2 e = vec2(cos(a), 0.62 * sin(a)); return centro(k) + r * vec3(cos(i) * e.x - sin(i) * e.y, sin(i) * e.x + cos(i) * e.y, 0.50 * sin(a) + 0.04); }
`;
const katanaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${esgrima}
  attribute vec4 tono;
  varying vec3 vN, vOjo, vP; varying float vParte, vFilo;
  void main() {
    vec4 o = orillas(); float alto = o.w - o.y, largo = alto * (0.34 + 0.16 * tamano) * fuerza, entra = smoothstep(0.0, 1.4, momento.y), sale = smoothstep(0.0, 1.1, momento.z - momento.y);
    // Reposo: ronda el cuadro girando sobre sí misma, con la punta hacia arriba.
    float w = time * 0.75 + 0.6; vec3 c = vec3(0.5 * (o.x + o.z) + (0.5 * (o.z - o.x) + 0.10 * alto) * cos(w), o.y + 0.42 * alto + 0.05 * alto * sin(time * 1.3), 0.17 * alto + 0.24 * alto * sin(w)); vec3 dir = normalize(vec3(0.34 * cos(w), 1.0, 0.20 * sin(time * 0.9))), corta = normalize(vec3(-sin(w), 0.0, cos(w)));
    vFilo = 0.0;
    for (int k = 0; k < 4; k++) {
      float g = golpes[k], cerca = smoothstep(-0.95, -0.22, g) * (1.0 - smoothstep(0.32, k == 3 ? 1.5 : 0.80, g)); if (cerca <= 0.0) continue;
      float a = mix(desde(k), hasta(k), avance(g)), r = radio(k); vec3 e = centro(k), t = punto(k, a, r), d = normalize(t - e), s = normalize(punto(k, a + sign(hasta(k) - desde(k)) * 0.05, r) - t);
      c = mix(c, t - d * largo, cerca); dir = normalize(mix(dir, d, cerca)); corta = normalize(mix(corta, s, cerca)); vFilo += exp(-14.0 * (g - 0.02) * (g - 0.02));
    }
    c.y += alto * (1.0 - entra) * 0.9; c.y += alto * 1.1 * (1.0 - sale) * (1.0 - sale); vec3 z = normalize(cross(corta, dir)), x = cross(dir, z);
    mat3 m = mat3(x, dir, z); vec3 q = position; vParte = tono.x; vP = position; vec4 v = modelViewMatrix * vec4(c + m * q * largo, 1.0); vN = mat3(modelViewMatrix) * m * normal; vOjo = -v.xyz; gl_Position = momento.y > 0.02 && reveal > 0.95 ? projectionMatrix * v : FUERA;
  }
`;
const katanaFragment = /* glsl */ `
  uniform vec3 tinte; varying vec3 vN, vOjo, vP; varying float vParte, vFilo;
  ${ruido}
  ${metal}
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo), c; if (dot(n, ojo) < 0.0) n = -n;
    if (vParte < 0.5) { // hoja: el filo claro con su línea ondulada de temple
      float x = vP.x - 0.075 * vP.y * vP.y * -1.0, ola = 0.004 + 0.0035 * sin(vP.y * 60.0) + 0.003 * gr2(vec2(vP.y * 40.0, 1.0)); float temple = smoothstep(0.003, -0.003, ola - x); c = pulido(mix(vec3(0.36, 0.39, 0.44), vec3(0.92, 0.95, 1.0), temple), n, ojo) * 0.95;
      c += (tinte * 1.2 + vec3(0.5)) * vFilo * 0.9 + tinte * 0.22 * pow(1.0 - max(0.0, dot(n, ojo)), 2.0);
    } else if (vParte < 1.5) c = pulido(vec3(0.80, 0.55, 0.22), n, ojo);
    else { // empuñadura: cinta cruzada, los rombos dejan ver el rojo
      float a = atan(vP.z, vP.x) / 6.28318, u = vP.y * 26.0; float r1 = abs(fract(u + a * 2.0) - 0.5), r2 = abs(fract(u - a * 2.0) - 0.5), rombo = smoothstep(0.30, 0.34, min(r1, r2) + 0.12); float l = 0.35 + 0.65 * max(0.0, dot(n, normalize(vec3(-0.4, 0.7, 0.6)))); c = mix(vec3(0.045, 0.045, 0.055), tinte, rombo) * (0.5 + l) ;
    }
    gl_FragColor = vec4(c, 1.0);
  }
`;
function espada() {
  const N = 40, pos = [], nor = [], idx = [], curva = (y) => 0.075 * y * y * -1; // la hoja se arquea hacia el lomo
  // Sección de cinco lados: lomo, dos mesas y dos caras que bajan al filo.
  const seccion = [[-0.017, 0.0055], [0.004, 0.0068], [0.019, 0], [0.004, -0.0068], [-0.017, -0.0055]];
  for (let k = 0; k < 5; k++) {
    const a = seccion[k], b = seccion[(k + 1) % 5], nx = b[1] - a[1], nz = -(b[0] - a[0]), l = Math.hypot(nx, nz), v0 = pos.length / 3;
    for (let i = 0; i <= N; i++) { const y = i / N, punta = y < 0.93 ? 1 : 1 - (y - 0.93) / 0.07, w = (1 - 0.22 * y) * 1.15; for (const q of [a, b]) { const x = q[0] > 0.01 ? -0.017 + (q[0] + 0.017) * punta : q[0] * (punta < 1 ? 1 - 0 * punta : 1); pos.push(curva(y) + (x < -0.017 ? -0.017 : q[0] === 0.004 ? -0.017 + 0.021 * punta : x) * w, y, q[1] * w * (0.25 + 0.75 * punta)); nor.push(nx / l, 0, nz / l); } }
    for (let i = 0; i < N; i++) { const o = v0 + i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  }
  const hoja = new THREE.BufferGeometry(); hoja.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); hoja.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); hoja.setIndex(idx);
  const mango = new THREE.CylinderGeometry(0.0175, 0.0165, 0.30, 16, 1).scale(1.15, 1, 0.8).translate(0, -0.165, 0), O = [1, 0, 0, 0];
  return juntar([[hoja, [0, 0, 0, 0]], [new THREE.CylinderGeometry(0.056, 0.056, 0.010, 28).scale(1, 1, 0.92).translate(0, -0.006, 0), O], [new THREE.TorusGeometry(0.056, 0.0065, 8, 28).rotateX(Math.PI / 2).scale(1, 1, 0.92).translate(0, -0.006, 0), O], [new THREE.CylinderGeometry(0.021, 0.020, 0.030, 16).scale(1.05, 1, 0.7).translate(0, 0.014, 0), O], [mango, [2, 0, 0, 0]], [new THREE.SphereGeometry(0.0205, 14, 10).scale(1.1, 0.8, 0.85).translate(0, -0.318, 0), O]]);
}
const tajoVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${esgrima}
  varying vec2 vU; varying float vV, vG, vId;
  void main() {
    int k = gl_InstanceID; float g = golpes[k], q = avance(g), u = uv.x, fin = mix(desde(k), hasta(k), q), a = mix(desde(k), fin, u), r = radio(k), dura = k == 3 ? 1.9 : 1.05;
    vU = vec2(u * q, uv.y); vG = g; vId = float(k); vV = g > -0.14 && g < dura ? 1.0 - smoothstep(0.25, dura, g) : 0.0;
    // El brochazo es ancho a media carrera y se afila en las puntas; al irse se abre un poco.
    float gordo = pow(sin(3.1416 * clamp(u * 0.94 + 0.03, 0.0, 1.0)), 0.55), ra = r * (1.015 - uv.y * (k == 3 ? 0.30 : 0.23) * gordo + 0.05 * max(0.0, g)); vec3 p = punto(k, a, ra);
    gl_Position = vV > 0.01 && reveal > 0.95 ? projectionMatrix * modelViewMatrix * vec4(p, 1.0) : FUERA;
  }
`;
const tajoFragment = /* glsl */ `
  uniform vec3 tinte; varying vec2 vU; varying float vV, vG, vId;
  ${ruido}
  void main() {
    // Cerdas secas: rayas a lo largo del trazo, con grano que se deshace al final.
    float cerda = gr2(vec2(vU.x * 5.0 + vId * 7.0, vU.y * 44.0)) * 0.65 + gr2(vec2(vU.x * 26.0, vU.y * 90.0 + vId * 3.0)) * 0.35, seco = mix(0.10, 0.62, pow(vU.y, 1.3)) + 0.55 * (1.0 - vV) + 0.16 * (1.0 - vU.x);
    float t = smoothstep(seco, seco + 0.10, cerda + 0.16), filo = smoothstep(0.05, 0.0, vU.y); vec3 c = mix(vec3(0.95, 0.95, 0.93), tinte * 1.15, smoothstep(0.42, 0.95, vU.y + 0.25 * (cerda - 0.5))); c = mix(c, vec3(1.35), filo * exp(-3.0 * max(0.0, vG)));
    float al = max(t, filo * vV); if (al * vV < 0.02) discard; gl_FragColor = vec4(c, al * min(1.0, vV * 2.2));
  }
`;
const GOTAS = 150;
const gotaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${esgrima}
  varying vec2 vU; varying float vV, vC;
  void main() {
    float id = float(gl_InstanceID), a1 = azar(id + 0.3), a2 = azar(id + 1.7), a3 = azar(id + 3.1); int k = turno(id); float g = golpes[k] - (a1 - 0.5) * RAPIDO * 0.8, sg = sign(hasta(k) - desde(k)); vec4 o = orillas(); float alto = o.w - o.y, a = mix(desde(k), hasta(k), a1), r = radio(k) * (0.80 + 0.24 * a2);
    vec3 p = punto(k, a, r), d = normalize(punto(k, a + sg * 0.05, r) - p), e = normalize(p - centro(k)); float s = 1.0 - exp(-3.2 * max(0.0, g)), vida = 0.7 + 0.9 * a3; p += alto * (d * 0.30 * a3 + e * 0.22 * a2 + vec3(0.0, 0.0, 0.20 * azar(id + 4.4))) * s - vec3(0.0, alto * 0.16 * g * g, 0.0);
    vV = g > 0.0 ? 1.0 - smoothstep(0.5 * vida, vida, g) : 0.0; vC = step(0.68, azar(id + 6.0)); vU = position.xy; float t = alto * (0.0022 + 0.0075 * a2 * a2 * a2) * (1.0 + 0.3 * tamano);
    vec4 v = modelViewMatrix * vec4(p, 1.0), f = modelViewMatrix * vec4(p + d * 0.02, 1.0); vec2 x = normalize(f.xy - v.xy + 1e-6); v.xy += (x * position.x * (1.0 + 2.2 * exp(-5.0 * max(0.0, g))) + vec2(-x.y, x.x) * position.y) * t * length(modelViewMatrix[0].xyz); gl_Position = vV > 0.01 && reveal > 0.95 ? projectionMatrix * v : FUERA;
  }
`;
const gotaFragment = /* glsl */ `uniform vec3 tinte; varying vec2 vU; varying float vV, vC; void main() { float r = length(vU); if (r > 1.0) discard; gl_FragColor = vec4(mix(vec3(0.96), tinte * 1.1, vC), smoothstep(1.0, 0.75, r) * min(1.0, 2.0 * vV)); }`;

// ---------- estrellas de acero ----------
const ESTRELLAS = 7;
const estrellaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  varying vec3 vN, vOjo, vP; varying float vRoza;
  void main() {
    float id = float(gl_InstanceID), a1 = azar(id + 0.9), a2 = azar(id + 2.4), g = golpes.w - 0.10 * id * 0.5; vec4 o = orillas(); float alto = o.w - o.y, ancho = o.z - o.x, llega = smoothstep(0.0, 1.5, momento.y - 0.18 * id);
    float w = id * 0.8976 - time * (0.55 + 0.1 * a1), R = 0.5 * ancho + alto * (0.08 + 0.13 * a1 * (0.5 + alcance)); vec3 c = vec3(0.5 * (o.x + o.z) + R * cos(w), o.y + alto * (0.14 + 0.78 * fract(id * 0.618 + 0.2)) + 0.02 * alto * sin(time * 1.2 + id), alto * (0.10 + 0.24 * sin(w)));
    c = mix(vec3(0.5 * (o.x + o.z), 0.5 * (o.y + o.w), -0.35 * alto), c, llega);
    // En el corte fuerte salen disparadas hacia quien mira y luego vuelven a formarse desde atrás.
    float tira = g > 0.0 ? 1.0 - exp(-2.6 * g) : 0.0, vuelve = smoothstep(1.5, 1.6, g); if (g > 0.0 && g < 1.6) c += vec3(cos(w), 0.25 * (a2 - 0.5), 0.0) * alto * 0.35 * tira + vec3(0.0, 0.0, alto * 1.25 * tira);
    float s = alto * (0.024 + 0.026 * tamano + 0.012 * a2) * fuerza * llega * seRecoge(); if (g > 0.0) s *= g < 1.6 ? 1.0 - smoothstep(0.7, 1.5, g) : smoothstep(1.7, 2.6, g);
    mat3 m = gira(normalize(vec3(a1 - 0.5, 1.0, a2 - 0.5)), 0.7 * sin(time * 0.8 + id * 2.0)) * gira(vec3(1.0, 0.0, 0.0), 0.5 * (a2 - 0.5)) * gira(vec3(0.0, 0.0, 1.0), time * (7.0 + 3.0 * a1) + id);
    vP = position; vRoza = g > 0.0 ? exp(-2.0 * g) : 0.0; vec4 v = modelViewMatrix * vec4(c + m * position * s, 1.0); vN = mat3(modelViewMatrix) * m * normal; vOjo = -v.xyz; gl_Position = s > 0.0005 && reveal > 0.95 ? projectionMatrix * v : FUERA;
  }
`;
const estrellaFragment = /* glsl */ `
  uniform vec3 tinte; varying vec3 vN, vOjo, vP; varying float vRoza;
  ${metal}
  void main() { vec3 n = normalize(vN), ojo = normalize(vOjo); if (dot(n, ojo) < 0.0) n = -n; float r = length(vP.xy); vec3 c = pulido(mix(vec3(0.16, 0.17, 0.20), vec3(0.72, 0.75, 0.82), smoothstep(0.03, 0.0, abs(abs(n.z) - 0.5) - 0.35)), n, ojo); c = mix(c, tinte * 1.2, smoothstep(0.02, 0.0, abs(r - 0.27) - 0.025)); gl_FragColor = vec4(c + tinte * vRoza, 1.0); }
`;
function estrella() {
  // Cuatro puntas con bisel a los dos lados y un hueco al centro.
  const pos = [], cara = (a, b, c) => pos.push(...a, ...b, ...c), P = 4, H = 0.17, Z = 0.085;
  for (let i = 0; i < P; i++) {
    const a = (i / P) * Math.PI * 2, d = Math.PI / P, q = (r, t, z = 0) => [r * Math.cos(t), r * Math.sin(t), z], punta = q(1, a), i0 = q(0.34, a - d), i1 = q(0.34, a + d), h0 = a - d, h1 = a + d;
    for (const s of [1, -1]) {
      const m = q(H, a, Z * s), m0 = q(H, h0, Z * s), m1 = q(H, h1, Z * s), v = s > 0 ? (x, y, z) => cara(x, y, z) : (x, y, z) => cara(x, z, y);
      v(m, i0, punta); v(m, punta, i1); v(m0, i0, m); v(m, i1, m1);
      if (s > 0) { cara(m0, m, q(H, a, -Z)); cara(m0, q(H, a, -Z), q(H, h0, -Z)); cara(m, m1, q(H, h1, -Z)); cara(m, q(H, h1, -Z), q(H, a, -Z)); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return juntar([[g, [0, 0, 0, 0]]]);
}

// ---------- lluvia de neón ----------
const HILOS = 130;
const hiloVertex = (comun) => /* glsl */ `
  ${base(comun)}
  varying vec2 vU; varying float vV, vC;
  void main() {
    float id = float(gl_InstanceID), a1 = azar(id + 0.1), a2 = azar(id + 1.9), a3 = azar(id + 3.7); vec4 o = orillas(); float alto = o.w - o.y, ancho = o.z - o.x, va = 0.85 + 0.75 * a2, f = fract(a3 + time * va * 0.62); 
    // El corte fuerte detiene la lluvia un instante, como si contuviera el aliento.
    float g = golpes.w, congela = g > 0.0 ? exp(-1.6 * g) : 0.0; f = fract(f + 0.0 * congela);
    vec3 c = vec3(o.x + ancho * (1.7 * a1 - 0.35), o.y + alto * (1.18 - 1.32 * f), alto * (0.06 + 0.42 * a2 * (0.5 + alcance))); vec3 d = normalize(vec3(-0.16, -1.0, 0.0)); c.x += 0.16 * alto * (0.5 - f); float l = alto * (0.030 + 0.060 * a3) * (1.0 - 0.7 * congela), w = alto * 0.00085 * (0.8 + tamano);
    vU = position.xy; vC = step(0.42, azar(id + 5.0)); vV = fuerza * smoothstep(0.0, 1.2, momento.y) * seRecoge() * smoothstep(0.0, 0.08, f) * (1.0 - smoothstep(0.85, 1.0, f)) * (0.35 + 0.65 * a2);
    vec4 v = modelViewMatrix * vec4(c + d * position.y * l, 1.0); v.x += position.x * w * length(modelViewMatrix[0].xyz); gl_Position = vV > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const hiloFragment = /* glsl */ `uniform vec3 tinte; varying vec2 vU; varying float vV, vC; void main() { float x = 1.0 - abs(vU.x), y = smoothstep(-1.0, 0.9, vU.y) * smoothstep(1.0, 0.9, vU.y); gl_FragColor = vec4(mix(vec3(0.75, 0.82, 0.95), tinte * 1.6, vC) * x * (1.0 - 0.75 * smoothstep(-1.0, 1.0, vU.y)) * vV * 0.9, 1.0); }`;

export const COPIAS_FILO = { solrojo: 3, katana: 1, estrellas4: ESTRELLAS, neolluvia: HILOS };
export function crearFilo({ material, comun, propios, codigo }) {
  const vec4 = (...v) => ({ value: new THREE.Vector4(...v) }), suma = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }, doble = { side: THREE.DoubleSide }, pinta = { transparent: true, depthWrite: false, side: THREE.DoubleSide };
  const suyos = { ...propios, momento: vec4(0, 0, 1, 0), golpes: vec4(-1, -1, -1, -1) };
  const malla = (forma, cuantas, vertice, fragmento, opciones = {}, orden = 0) => {
    const g = new THREE.InstancedBufferGeometry(); g.index = forma.index; for (const n in forma.attributes) g.setAttribute(n, forma.attributes[n]); g.instanceCount = cuantas;
    const m = new THREE.Mesh(g, material(vertice(comun), fragmento, opciones, suyos)); m.frustumCulled = false; if (orden) m.renderOrder = orden; return m;
  };
  const con = (madre, ...hijas) => { hijas.forEach((h) => madre.add(h)); return madre; }, hoja = () => new THREE.PlaneGeometry(2, 2);
  if (codigo === 83) return con(malla(disco(), 3, solVertex, solFragment, doble), malla(hoja(), 1, resplandorVertex, resplandorFragment, suma));
  if (codigo === 84) return con(malla(espada(), 1, katanaVertex, katanaFragment, doble), malla(new THREE.PlaneGeometry(1, 1, 72, 4), 4, tajoVertex, tajoFragment, pinta, 3), malla(hoja(), GOTAS, gotaVertex, gotaFragment, pinta, 3));
  if (codigo === 85) return malla(estrella(), ESTRELLAS, estrellaVertex, estrellaFragment, doble);
  return malla(hoja(), HILOS, hiloVertex, hiloFragment, suma, 3);
}
