// Premio mayor: los cuadros de un juego de dinero, juntos, se vuelven una tragamonedas gigante. Un marco de focos que
// corren los encierra, arriba giran tres rodillos (corona, sombrero de copa y zanahoria: uno por personaje), alguien jala
// la palanca y a los 10 segundos caen los tres signos de pesos: rayos, billetes y una fuente de monedas.
// Usa las medidas de puerta.js: y va de 0 a 1 en los cuadros, x parte del centro y `medio` es la mitad del ancho.
import * as THREE from "three";
import { juntar } from "./lujo.js";
import { metal } from "./juego.js";
import { comun, montarPuente } from "./puerta.js";

const escena = /* glsl */ `
  ${comun}
  const float TECHO = 1.185; // la caja va sobre patas, para librar lo que sale por arriba de los cuadros
  float M() { return medio + 0.075; }
  // La caja de los rodillos cae a los 2 segundos; el marco se arma antes.
  float arma() { float q = 1.0 - clamp((t - 0.6) / 1.4, 0.0, 1.0); return (1.0 - q * q * q) * smoothstep(0.0, 0.5, seVa()); }
  float cajaY() { float q = clamp((t - 1.7) / 0.6, 0.0, 1.0); return TECHO + 1.1 * (1.0 - q * q) + (t > 2.3 ? 0.05 * exp(-6.0 * (t - 2.3)) * abs(sin(15.0 * (t - 2.3))) : 0.0) + 0.012 * eco(10.0, 1.5) * sin(t * 70.0); }
  float cajaVa() { return smoothstep(1.65, 1.9, t) * smoothstep(0.0, 0.6, seVa()); }
  float jala(float a) { float q = t - a; return q < 0.0 ? 0.0 : q < 0.28 ? (q / 0.28) * (q / 0.28) : exp(-5.0 * (q - 0.28)) * cos(12.0 * (q - 0.28)); }
  float premio() { return smoothstep(9.95, 10.1, t) * (1.0 - smoothstep(13.0, 13.8, t)); }
  mat3 gira(vec3 e, float a) { float s = sin(a), c = cos(a), o = 1.0 - c; return mat3(o*e.x*e.x+c, o*e.x*e.y+e.z*s, o*e.z*e.x-e.y*s, o*e.x*e.y-e.z*s, o*e.y*e.y+c, o*e.y*e.z+e.x*s, o*e.z*e.x+e.y*s, o*e.y*e.z-e.x*s, o*e.z*e.z+c); }
`;

// ---------- mueble ----------
// tono.x: 0 pie derecho (z = lado), 1 larguero (x de -1 a 1), 2 caja de rodillos, 3 palanca, 4 base de la palanca.
// tono.y: 0 oro, 1 esmalte, 2 negro, 3 cromo, 4 bola roja, 5 neón.
const muebleVertex = /* glsl */ `
  ${escena}
  attribute vec4 tono;
  varying vec3 vN, vOjo; varying float vMat, vX;
  void main() {
    vec3 p = position, n = normal; float a = arma(), ve = a; vMat = tono.y; vX = position.x;
    if (tono.x < 0.5) p = vec3(tono.z * M() + p.x, 0.5 + (p.y - 0.5) * a, p.z);
    else if (tono.x < 1.5) { p.x *= (M() + 0.035) * a; p.y = 0.5 + (p.y - 0.5) * (0.25 + 0.75 * a); }
    else if (tono.x < 2.5) { ve = cajaVa(); p = vec3(p.x, p.y + cajaY(), p.z) ; p.y += 0.5 * (1.0 - smoothstep(0.0, 0.6, seVa())); }
    else { p.xy += vec2(M() + 0.035, 0.0); if (tono.x < 3.5) { mat3 m = gira(vec3(1.0, 0.0, 0.0), -0.25 + 1.75 * max(jala(3.55), jala(8.55))); p = vec3(p.x, 0.0, 0.0) + m * vec3(0.0, p.y, p.z) + vec3(0.0, 0.52, 0.05); n = m * n; } ve = a * smoothstep(1.2, 1.5, t); p.x -= 0.12 * (1.0 - ve); }
    vec4 v = modelViewMatrix * vec4(p, 1.0); vN = mat3(modelViewMatrix) * n; vOjo = -v.xyz; gl_Position = ve > 0.02 && t > 0.6 ? projectionMatrix * v : FUERA;
  }
`;
const muebleFragment = /* glsl */ `
  ${comun}
  varying vec3 vN, vOjo; varying float vMat, vX;
  ${metal}
  void main() {
    vec3 n = normalize(vN), o = normalize(vOjo); if (dot(n, o) < 0.0) n = -n; float g = golpea(), brillo = pow(max(0.0, dot(n, normalize(normalize(vec3(-0.45, 0.75, 0.65)) + o))), 60.0), d = 0.5 + 0.5 * dot(n, normalize(vec3(-0.45, 0.75, 0.65))); vec3 c;
    if (vMat < 0.5) c = pulido(vec3(1.0, 0.68, 0.20), n, o) * (1.0 + 0.25 * g);
    else if (vMat < 1.5) c = vec3(0.62, 0.03, 0.06) * (0.35 + 0.9 * d) + brillo * 0.8 + vec3(0.5, 0.12, 0.05) * pow(1.0 - max(0.0, dot(n, o)), 3.0);
    else if (vMat < 2.5) c = vec3(0.035, 0.03, 0.045) + brillo * 0.5;
    else if (vMat < 3.5) c = pulido(vec3(0.80, 0.84, 0.90), n, o);
    else if (vMat < 4.5) c = vec3(0.90, 0.05, 0.05) * (0.30 + 0.85 * d) + brillo * 1.1;
    else { // letrero de neón: prende letra por letra con un parpadeo y en el premio cambia de color
      float letra = floor((vX + 0.36) / 0.144), q = t - 2.7 - 0.16 * letra, on = step(0.0, q) * (q < 0.5 ? step(0.35, fract(q * 9.0)) : 1.0); on *= 1.0 - 0.75 * step(10.0, t) * step(t, 12.6) * step(0.5, fract(t * 4.0 + letra * 0.5)); vec3 luz = mix(vec3(0.20, 1.0, 0.42), color * vec3(1.0, 1.0, 0.8), smoothstep(9.9, 10.1, t));
      float f = max(0.0, dot(n, o)); c = mix(vec3(0.10, 0.12, 0.11), luz * (0.75 + 0.35 * g) + vec3(0.75) * f * f, on);
    }
    gl_FragColor = vec4(c, 1.0);
  }
`;
const ANCHO = 0.40, HUECO = 0.105, PASO = 0.245; // media caja, medio rodillo y distancia entre rodillos
// Trazos del letrero, en celdas de 1 x 1.
const LETRAS = { M: [[[0, 0], [0, 1], [0.5, 0.35], [1, 1], [1, 0]]], O: [Array.from({ length: 25 }, (_, i) => [0.5 + 0.5 * Math.sin((i / 24) * 2 * Math.PI), 0.5 + 0.5 * Math.cos((i / 24) * 2 * Math.PI)])], N: [[[0, 0], [0, 1], [1, 0], [1, 1]]], E: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, 0.52], [0.8, 0.52]]], Y: [[[0, 1], [0.5, 0.5], [1, 1]], [[0.5, 0.5], [0.5, 0]]] };
function mueble() {
  const P = [], caja = (a, h, z, x, y, zz, tono) => P.push([new THREE.BoxGeometry(a, h, z).translate(x, y, zz), tono]);
  for (const s of [-1, 1]) { // pies derechos: canal de esmalte entre dos molduras de oro
    caja(0.050, 1.15, 0.040, 0, 0.5, 0, [0, 1, s, 0]); for (const l of [-1, 1]) P.push([new THREE.CylinderGeometry(0.009, 0.009, 1.15, 12).translate(l * 0.029, 0.5, 0.020), [0, 0, s, 0]]);
    for (const y of [-0.075, 1.075]) P.push([new THREE.SphereGeometry(0.048, 24, 16).translate(0, y, 0.012), [0, 0, s, 0]]);
  }
  for (const y of [-0.075, 1.075]) { caja(2, 0.050, 0.040, 0, y, 0, [1, 1, 0, 0]); for (const l of [-1, 1]) P.push([new THREE.CylinderGeometry(0.009, 0.009, 2, 12).rotateZ(Math.PI / 2).translate(0, y + l * 0.029, 0.020), [1, 0, 0, 0]]); }
  // Caja: los rodillos se asoman por tres ventanas; el frente se arma con tiras para dejar los huecos.
  const E = [2, 1, 0, 0], O = [2, 0, 0, 0], alto = 0.30, frente = 0.075;
  caja(2 * ANCHO, alto, 0.03, 0, alto / 2, -0.005, [2, 2, 0, 0]); for (const y of [0.028, alto - 0.028]) caja(2 * ANCHO, 0.056, 0.085, 0, y, 0.035, E);
  const lados = [-ANCHO, ...[-1, 0, 1].flatMap((k) => [k * PASO - HUECO, k * PASO + HUECO]), ANCHO]; for (let i = 0; i < 8; i += 2) caja(lados[i + 1] - lados[i], alto, 0.085, (lados[i] + lados[i + 1]) / 2, alto / 2, 0.035, E);
  for (const k of [-1, 0, 1]) { for (const y of [0.056, alto - 0.056]) P.push([new THREE.CylinderGeometry(0.006, 0.006, 2 * HUECO, 10).rotateZ(Math.PI / 2).translate(k * PASO, y, frente + 0.003), O]); for (const l of [-1, 1]) P.push([new THREE.CylinderGeometry(0.006, 0.006, alto - 0.112, 10).translate(k * PASO + l * HUECO, alto / 2, frente + 0.003), O]); }
  for (const y of [0, alto]) P.push([new THREE.CapsuleGeometry(0.014, 2 * ANCHO, 6, 14).rotateZ(Math.PI / 2).translate(0, y, 0.06), O]); for (const l of [-1, 1]) P.push([new THREE.CapsuleGeometry(0.014, alto, 6, 14).translate(l * ANCHO, alto / 2, 0.06), O]);
  for (const l of [-1, 1]) for (const x of [0.30, 0.36]) P.push([new THREE.CylinderGeometry(0.011, 0.013, 0.12, 14).translate(l * x, -0.055, 0.03), O]);
  // Letrero sobre la caja.
  caja(0.80, 0.150, 0.016, 0, alto + 0.095, 0.0, [2, 2, 0, 0]);
  [..."MONEY"].forEach((l, i) => LETRAS[l].forEach((trazo) => trazo.forEach(([x, y], j) => {
    const en = ([a, b]) => new THREE.Vector3(-0.337 + 0.144 * i + 0.098 * a, alto + 0.045 + 0.100 * b, 0.026), p = en([x, y]), T = [2, 5, 0, 0]; P.push([new THREE.SphereGeometry(0.0085, 10, 8).translate(p.x, p.y, p.z), T]);
    if (j) { const q = en(trazo[j - 1]), v = p.clone().sub(q); P.push([new THREE.CylinderGeometry(0.0085, 0.0085, v.length(), 10).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).translate((p.x + q.x) / 2, (p.y + q.y) / 2, p.z), T]); }
  })));
  // Palanca.
  P.push([new THREE.CylinderGeometry(0.045, 0.045, 0.04, 28).rotateZ(Math.PI / 2).translate(0.018, 0.52, 0.05), [4, 0, 0, 0]], [new THREE.CylinderGeometry(0.030, 0.030, 0.07, 28).rotateZ(Math.PI / 2).translate(0.035, 0, 0), [3, 3, 0, 0]], [new THREE.CylinderGeometry(0.012, 0.015, 0.27, 18).translate(0.055, 0.135, 0), [3, 3, 0, 0]], [new THREE.SphereGeometry(0.042, 28, 20).translate(0.055, 0.295, 0), [3, 4, 0, 0]]);
  return juntar(P);
}

// ---------- rodillos ----------
const rodilloVertex = /* glsl */ `
  ${escena}
  varying vec2 vU; varying float vR;
  void main() { float id = float(gl_InstanceID); vU = position.xy; vR = id; vec3 p = vec3((id - 1.0) * ${PASO.toFixed(3)} + position.x * ${HUECO.toFixed(3)}, cajaY() + 0.15 + position.y * 0.094 + 0.5 * (1.0 - smoothstep(0.0, 0.6, seVa())), 0.020 + 0.045 * sqrt(max(0.0, 1.0 - position.y * position.y))); gl_Position = cajaVa() > 0.02 ? projectionMatrix * modelViewMatrix * vec4(p, 1.0) : FUERA; }
`;
const rodilloFragment = /* glsl */ `
  ${escena}
  varying vec2 vU; varying float vR;
  float caja(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
  vec4 encima(vec4 a, float d, vec3 c) { float k = smoothstep(0.035, -0.035, d); return vec4(mix(a.rgb, c, k), max(a.a, k)); }
  // Cinco dibujos en la banda: corona, sombrero de copa, zanahoria, signo de pesos y moneda. Todos con orilla de tinta.
  vec4 dibujo(int cual, vec2 p) {
    vec4 c = vec4(0.0); vec3 tinta = vec3(0.07, 0.04, 0.06), oro = mix(vec3(0.86, 0.50, 0.05), vec3(1.0, 0.86, 0.30), smoothstep(-0.6, 0.6, p.y)); 
    if (cual == 0) {
      float u = p.x / 0.62, tri = abs(2.0 * fract(u) - 1.0), d = max(max(abs(p.x) - 0.62, -0.50 - p.y), (p.y - (-0.12 + 0.52 * tri)) * 0.6); for (int k = -1; k < 2; k++) d = min(d, length(p - vec2(0.62 * float(k), 0.46)) - 0.11);
      c = encima(c, d - 0.09, tinta); c = encima(c, d, oro); c = encima(c, max(d, abs(p.y + 0.36) - 0.03), tinta); for (int k = -1; k < 2; k++) c = encima(c, length(p - vec2(0.36 * float(k), -0.18)) - 0.075, k == 0 ? vec3(0.1, 0.5, 0.95) : vec3(0.9, 0.08, 0.15));
    } else if (cual == 1) {
      vec2 q = p; float copa = caja(q - vec2(0.0, 0.12), vec2(0.36 + 0.06 * q.y, 0.46), 0.05), ala = caja(q - vec2(0.0, -0.38 + 0.22 * q.x * q.x), vec2(0.72, 0.085), 0.08), d = min(copa, ala);
      c = encima(c, d - 0.07, vec3(1.0, 0.80, 0.30)); c = encima(c, d, vec3(0.10, 0.09, 0.13) + 0.10 * smoothstep(0.1, -0.35, p.x + 0.1)); c = encima(c, max(copa, abs(p.y + 0.16) - 0.10), vec3(0.85, 0.06, 0.12));
    } else if (cual == 2) {
      vec2 q = mat2(0.88, 0.47, -0.47, 0.88) * p; float y = (q.y + 0.78) / 1.08, d = max(max(-y, y - 1.0) * 1.08, (abs(q.x) - 0.27 * sqrt(clamp(y, 0.0, 1.0))) * 0.8), h = 1.0; for (int k = -1; k < 2; k++) { vec2 e = q - vec2(0.0, 0.26); float a = 0.55 * float(k); e = mat2(cos(a), sin(a), -sin(a), cos(a)) * e; h = min(h, (length(e * vec2(2.7, 1.0) - vec2(0.0, 0.27)) - 0.27) * 0.5); }
      c = encima(c, min(d, h) - 0.07, tinta); c = encima(c, h, vec3(0.16, 0.66, 0.18)); c = encima(c, d, mix(vec3(0.98, 0.38, 0.04), vec3(1.0, 0.62, 0.16), smoothstep(0.15, -0.15, q.x))); c = encima(c, max(d, abs(fract(y * 4.5 + 0.2 * sign(q.x)) - 0.5) * 0.24 - 0.012 + step(0.02, q.x * sign(sin(y * 14.0))) * 0.1), vec3(0.75, 0.24, 0.02));
    } else if (cual == 3) {
      vec2 a = p - vec2(0.0, 0.235), b = p + vec2(0.0, 0.235); float s1 = abs(length(a * vec2(0.80, 1.0)) - 0.235), s2 = abs(length(b * vec2(0.80, 1.0)) - 0.235); s1 += 9.0 * step(0.0, a.x) * step(a.y, 0.06) * step(0.06, abs(a.x) + 0.05) * step(-0.17, a.y); s2 += 9.0 * step(b.x, 0.0) * step(-0.06, b.y) * step(b.y, 0.17); float d = min(min(s1, s2) - 0.095, caja(p, vec2(0.055, 0.66), 0.03));
      c = encima(c, d - 0.10, vec3(0.02, 0.20, 0.08)); c = encima(c, d, mix(vec3(0.05, 0.62, 0.22), vec3(0.45, 1.0, 0.45), smoothstep(-0.7, 0.7, p.y)));
    } else {
      float r = length(p), a = atan(p.y, p.x), e = r - (0.24 + 0.12 * cos(5.0 * (a - 1.5708))); c = encima(c, r - 0.66, tinta); c = encima(c, r - 0.58, oro); c = encima(c, abs(r - 0.47) - 0.02, vec3(0.62, 0.34, 0.02)); c = encima(c, e, vec3(0.70, 0.38, 0.03));
    }
    return c;
  }
  vec3 banda(float s, float x) { int cual = int(mod(floor(s + 0.5), 5.0)); vec2 p = vec2(x, -(fract(s + 0.5) - 0.5) * 2.0) * 1.12; vec4 d = dibujo(cual, p); return mix(vec3(0.99, 0.96, 0.88), d.rgb, d.a); }
  float frena(float a, float b) { float x = clamp((t - a) / (b - a), 0.0, 1.0); return 1.0 - (1.0 - x) * (1.0 - x); }
  void main() {
    int r = int(vR + 0.5); float uno = r == 0 ? 22.0 : r == 1 ? 23.0 : 29.0, dos = r == 0 ? 18.0 : r == 1 ? 17.0 : 16.0, p1 = 5.0 + 1.25 * vR, p2 = 9.4 + 0.3 * vR;
    float s = 3.0 + uno * frena(3.7, p1) + dos * frena(8.7, p2), corre = (t > 3.7 && t < p1 ? uno / (p1 - 3.7) * 2.0 * (1.0 - (t - 3.7) / (p1 - 3.7)) : 0.0) + (t > 8.7 && t < p2 ? dos / (p2 - 8.7) * 2.0 * (1.0 - (t - 8.7) / (p2 - 8.7)) : 0.0); s += 0.10 * (eco(p1, 9.0) * sin(26.0 * (t - p1)) + eco(p2, 9.0) * sin(26.0 * (t - p2)));
    float ang = asin(clamp(vU.y, -1.0, 1.0) * 0.96), en = s - ang * 0.62; vec3 c = vec3(0.0); for (int k = 0; k < 5; k++) c += banda(en + (float(k) - 2.0) * corre * 0.006, vU.x); c /= 5.0;
    float gana = eco(p1, 2.2) * step(t, 8.6) + premio() * (0.55 + 0.45 * sin(t * 22.0)); c *= (0.30 + 0.78 * cos(ang)) * (1.0 - 0.35 * smoothstep(0.80, 1.0, abs(vU.x))); c += color * 0.38 * gana * (0.4 + 0.6 * cos(ang)); c += 0.10 * smoothstep(0.10, 0.0, abs(vU.y - 0.45)); gl_FragColor = vec4(c, 1.0);
  }
`;

// ---------- focos que corren ----------
const FOCOS = 132, LETRERO = 34;
const focoVertex = /* glsl */ `
  ${escena}
  varying vec2 vU; varying float vL, vV; varying vec3 vC;
  void main() {
    float id = float(gl_InstanceID), z = 0.030, ve = arma(); vec2 p; bool arriba = id >= ${FOCOS.toFixed(1)};
    if (!arriba) { float A = 2.0 * M(), H = 1.15, u = (id + 0.5) / ${FOCOS.toFixed(1)} * 2.0 * (A + H); p = u < A ? vec2(-M() + u, 1.075) : u < A + H ? vec2(M(), 1.075 - (u - A)) : u < 2.0 * A + H ? vec2(M() - (u - A - H), -0.075) : vec2(-M(), -0.075 + u - 2.0 * A - H); p = vec2(p.x, 0.5 + (p.y - 0.5) * ve); ve *= step(id / ${FOCOS.toFixed(1)}, (t - 1.2) / 1.6); }
    else { float u = (id - ${FOCOS.toFixed(1)}) / ${(LETRERO - 1).toFixed(1)}; p = vec2((u * 2.0 - 1.0) * 0.40, 0.475 + 0.055 * (1.0 - pow(abs(u * 2.0 - 1.0), 2.0)) + cajaY() + 0.5 * (1.0 - smoothstep(0.0, 0.6, seVa()))); ve = cajaVa(); z = 0.02; }
    // De tres en tres; los golpes prenden todos y en el premio alternan como feria.
    float paso = floor(t * (t > 3.6 && t < 10.0 ? 12.0 : 7.0)), on = step(mod(id - paso, 3.0), 0.5); if (t > 10.0 && t < 13.2) on = step(0.5, fract(id * 0.5 + floor(t * 8.0) * 0.5)); vL = clamp(0.22 + 0.9 * on + 0.8 * golpea(), 0.0, 1.3); float h = fract(id * 0.382 + floor(t * 4.0) * 0.21); vC = mix(vec3(1.0, 0.80, 0.42), 0.55 + 0.45 * cos(6.28318 * (h + vec3(0.0, 0.33, 0.67))), 0.65 * premio());
    vV = ve > 0.1 ? smoothstep(0.0, 0.5, seVa()) : 0.0; vU = position.xy * 3.4; vec4 v = modelViewMatrix * vec4(p, z + 0.010, 1.0); v.xy += position.xy * 0.0125 * 3.4 * length(modelViewMatrix[0].xyz); gl_Position = vV > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const focoFragment = /* glsl */ `varying vec2 vU; varying float vL, vV; varying vec3 vC; void main() { float r = length(vU), bola = smoothstep(1.0, 0.85, r), halo = pow(max(0.0, 1.0 - r / 3.4), 2.6) * 0.75 * max(0.0, vL - 0.2); vec3 c = mix(vC * 0.45, mix(vC, vec3(1.0), 0.65 * smoothstep(0.9, 0.1, r)), clamp(vL, 0.0, 1.0)) + 0.35 * smoothstep(0.35, 0.1, length(vU - vec2(-0.3, 0.35))); float a = max(bola, halo) * vV; if (a < 0.005) discard; gl_FragColor = vec4(mix(vC * 1.1, c, bola), a); }`;

// ---------- rayos de feria detrás ----------
const rayoVertex = /* glsl */ `
  ${escena}
  varying vec2 vU; varying float vV;
  void main() { float R = medio + 0.62; vU = position.xy * R; vV = smoothstep(2.0, 3.2, t) * seVa(); gl_Position = vV > 0.01 ? projectionMatrix * modelViewMatrix * vec4(vU + vec2(0.0, 0.62), -0.03, 1.0) : FUERA; }
`;
const rayoFragment = /* glsl */ `
  ${escena}
  varying vec2 vU; varying float vV;
  void main() { float r = length(vU * vec2(1.0, 1.25)), R = medio + 0.62, a = atan(vU.y, vU.x), g = golpea(), haz = smoothstep(-0.12, 0.12, sin(a * 14.0 + t * 0.5)), fin = 1.0 - smoothstep(0.45, 1.0, r / R); vec3 c = mix(vec3(0.86, 0.10, 0.10), color * vec3(1.0, 0.95, 0.75), haz); c = mix(c, vec3(0.15, 0.85, 0.35), 0.45 * premio() * (1.0 - haz)); float al = fin * vV * (0.30 + 0.22 * haz + 0.30 * min(1.2, g)); if (al < 0.004) discard; gl_FragColor = vec4(c * (1.0 + 0.3 * g), min(0.92, al)); }
`;

// ---------- billetes que rodean en ocho ----------
const BILLETES = 84;
const billeteVertex = /* glsl */ `
  ${escena}
  varying vec2 vU; varying float vLuz;
  void main() {
    float id = float(gl_InstanceID), a1 = azar(id), a2 = azar(id + 31.0), a3 = azar(id + 67.0), a4 = azar(id + 97.0), e = t < 10.0 ? 0.0 : (1.0 - exp(-2.2 * (t - 10.0))) * (1.0 - smoothstep(11.4, 13.4, t));
    float w = 6.28318 * a1 + t * (0.50 + 0.12 * a2), R = medio + 0.16; vec3 p = vec3(R * sin(w), 0.50 + 0.36 * sin(2.0 * w) + 0.05 * sin(t + a3 * 9.0), 0.27 * cos(w) + 0.16), abre = normalize(vec3(a2 - 0.5, a3 - 0.35, a4 - 0.2)); p += abre * (0.08 + 0.08 * a4 + e * (0.45 + 0.5 * a2) * (0.6 + 0.6 * alcance)); p.y -= 0.14 * e * a3;
    float nace = smoothstep(0.0, 1.0, (t - 2.4 - 2.6 * a1) * 1.2) * smoothstep(0.0, 0.7, seVa()), mide = (0.030 + 0.022 * tamano) * (0.8 + 0.45 * a3) * nace; vU = position.xy;
    vec3 q = vec3(position.x, position.y * 0.46, 0.20 * sin(position.x * 2.2 + t * 4.0 + a1 * 20.0)); mat3 m = gira(normalize(vec3(a2 - 0.5, a3 - 0.5, 0.5)), t * (0.9 + 1.4 * a4) + a1 * 20.0) * gira(vec3(1.0, 0.0, 0.0), 0.8 * sin(t * 1.5 + a2 * 20.0)); vec3 n = m * normalize(vec3(-0.44 * cos(position.x * 2.2 + t * 4.0 + a1 * 20.0), 0.0, 1.0)); vLuz = 0.62 + 0.45 * abs(n.z); gl_Position = mide > 0.001 ? projectionMatrix * modelViewMatrix * vec4(p + m * q * mide, 1.0) : FUERA;
  }
`;
const billeteFragment = /* glsl */ `
  varying vec2 vU; varying float vLuz;
  void main() {
    vec2 p = vU; float borde = max(abs(p.x) / 0.93, abs(p.y) / 0.84), marco = smoothstep(0.03, 0.0, abs(borde - 0.95) - 0.025), r = length(p * vec2(2.3, 1.35)), oval = smoothstep(0.75, 0.72, r), aro = smoothstep(0.05, 0.0, abs(r - 0.80) - 0.03);
    float raya = 0.5 + 0.5 * sin(p.x * 60.0 + 8.0 * sin(p.y * 9.0)); vec3 papel = vec3(0.66, 0.84, 0.60), verde = vec3(0.07, 0.36, 0.17), c = mix(papel, verde, 0.22 * raya * step(borde, 0.92)); c = mix(c, papel * 1.06, oval);
    vec2 s = p * vec2(2.3, 1.35) * 1.5, a = s - vec2(0.0, 0.22), b = s + vec2(0.0, 0.22); float d1 = abs(length(a) - 0.22) + 9.0 * step(0.02, a.x) * step(a.y, 0.05), d2 = abs(length(b) - 0.22) + 9.0 * step(b.x, -0.02) * step(-0.05, b.y), d = min(min(d1, d2) - 0.07, max(abs(s.x) - 0.04, abs(s.y) - 0.58)); c = mix(c, verde, max(max(marco, aro), smoothstep(0.03, -0.03, d)));
    gl_FragColor = vec4(c * vLuz, 1.0);
  }
`;

// ---------- fuente de monedas ----------
const MONEDAS = 170;
const monedaVertex = /* glsl */ `
  ${escena}
  varying vec3 vN, vOjo; varying vec2 vU; varying float vCara;
  void main() {
    // Diez por cada rodillo que se clava y el resto, a chorro, con el premio.
    float id = float(gl_InstanceID), a1 = azar(id + 0.4), a2 = azar(id + 5.0), a3 = azar(id + 9.0), a4 = azar(id + 13.0), cual = floor(id / 10.0), s = cual < 3.0 ? t - 5.0 - 1.25 * cual : t - 10.0 - 2.1 * a4; vec3 p = vec3(cual < 3.0 ? (cual - 1.0) * ${PASO.toFixed(3)} : (a1 - 0.5) * 0.70, TECHO + 0.12, 0.10), v = cual < 3.0 ? vec3((a1 - 0.5) * 0.5, 0.35 + 0.35 * a2, 0.25 + 0.5 * a3) : vec3((a1 - 0.5) * (1.1 + 1.5 * medio), 0.40 + 0.75 * a2, 0.20 + 0.75 * a3 * (0.5 + alcance));
    p += v * s - vec3(0.0, 0.92 * s * s, 0.0); float r = (0.017 + 0.012 * tamano) * (0.8 + 0.5 * a2) * (s > 0.0 ? smoothstep(0.0, 0.08, s) * (1.0 - smoothstep(1.35, 1.75, s)) : 0.0) * nivel; mat3 m = gira(normalize(vec3(a1 - 0.5, 0.6, a2 - 0.5)), s * (7.0 + 9.0 * a3) + id);
    vU = position.xy; vCara = abs(normal.z); vN = mat3(modelViewMatrix) * (m * normal); vec4 w = modelViewMatrix * vec4(p + m * position * r, 1.0); vOjo = -w.xyz; gl_Position = r > 0.0005 ? projectionMatrix * w : FUERA;
  }
`;
const monedaFragment = /* glsl */ `
  varying vec3 vN, vOjo; varying vec2 vU; varying float vCara;
  ${metal}
  void main() { vec3 n = normalize(vN), o = normalize(vOjo); if (dot(n, o) < 0.0) n = -n; float r = length(vU), a = atan(vU.y, vU.x), e = smoothstep(0.02, -0.02, r - (0.40 + 0.18 * cos(5.0 * a))); vec3 tono = mix(vec3(1.0, 0.68, 0.18), vec3(0.78, 0.44, 0.08), step(0.5, vCara) * max(e, smoothstep(0.03, 0.0, abs(r - 0.80) - 0.02))); gl_FragColor = vec4(pulido(tono, n, o), 1.0); }
`;

export const crearJackpot = ({ tamano = 50, alcance = 60, color = "#ffc23a" } = {}, duracion = 15) => montarPuente((poner) => {
  const clara = { transparent: true, depthWrite: false }, hoja = (n = 1) => new THREE.PlaneGeometry(2, 2, n, n);
  poner(hoja(), 1, rayoVertex, rayoFragment, clara, -2); // antes que las pinturas, para quedar siempre atrás
  poner(mueble(), 1, muebleVertex, muebleFragment, {}, 0);
  poner(hoja(24), 3, rodilloVertex, rodilloFragment, {}, 0);
  poner(hoja(6), BILLETES, billeteVertex, billeteFragment, {}, 0);
  poner(new THREE.CylinderGeometry(1, 1, 0.22, 26).rotateX(Math.PI / 2), MONEDAS, monedaVertex, monedaFragment, {}, 0);
  poner(hoja(), FOCOS + LETRERO, focoVertex, focoFragment, clara, 3);
}, { tamano, alcance, color }, duracion);
