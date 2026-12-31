// La puerta roja: lo que pasa cuando dos cuadros de un juego se ven juntos. Detrás de los dos sube un solo sol, un
// torii se arma alrededor de ambos, un hilo rojo los amarra (el del destino) y un río de pétalos los rodea en ocho.
// Se dibuja con las posiciones de los cuadros, así sirve igual en el taller y en la cámara:
//   const p = crearPuerta(puente, duracion); escena.add(p.object); p.update(segundos, [{ matrix, aspect }, …], tiempo)
import * as THREE from "three";
import { juntar } from "./lujo.js";

const APAGA = 0.8; // segundos que tarda en irse si un cuadro deja de verse

// Todo se mide con la altura del conjunto: y va de 0 a 1, x parte del centro y `medio` es la mitad del ancho.
export const comun = /* glsl */ `
  uniform float t, nivel, medio, tamano, alcance, vivo; uniform vec3 color, izq, der;
  const vec4 FUERA = vec4(2.0, 2.0, 2.0, 1.0);
  float azar(float n) { return fract(sin(n * 127.1 + 3.7) * 43758.5453); }
  float az2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float gr2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(az2(i), az2(i + vec2(1, 0)), f.x), mix(az2(i + vec2(0, 1)), az2(i + vec2(1, 1)), f.x), f.y); }
  // Golpes de la música: 5, 6.25, 7.5 y el fuerte a los 10 segundos.
  float eco(float a, float k) { return t < a ? 0.0 : exp(-k * (t - a)); }
  float golpea() { return eco(5.0, 3.0) + 0.6 * eco(6.25, 4.0) + 0.7 * eco(7.5, 3.0) + 1.5 * eco(10.0, 1.3); }
  float seVa() { return (1.0 - smoothstep(13.5, 14.7, t)) * nivel; }
  float rebote(float x) { x = clamp(x, 0.0, 1.0); return 1.0 - exp(-6.5 * x) * cos(11.0 * x) * (1.0 - x); }
`;

// ---------- sol ----------
const solVertex = /* glsl */ `
  ${comun}
  varying vec2 vU; varying float vV;
  void main() {
    float sube = smoothstep(0.5, 3.4, t), baja = seVa(), r = (0.52 + 0.10 * alcance) * (0.6 + 0.4 * sube) * (1.0 + 0.02 * golpea()); vU = position.xy * 1.5; vV = smoothstep(0.4, 1.6, t) * baja;
    vec3 p = vec3(vU * r + vec2(0.0, mix(-0.10, 0.60, sube) - 0.25 * (1.0 - baja)), -0.012); gl_Position = vV > 0.01 ? projectionMatrix * modelViewMatrix * vec4(p, 1.0) : FUERA;
  }
`;
const solFragment = /* glsl */ `
  ${comun}
  varying vec2 vU; varying float vV;
  void main() {
    float r = length(vU), a = atan(vU.y, vU.x), w = max(fwidth(r), 0.002), g = golpea(), y = vU.y;
    // Persianas de neón en la mitad de abajo, cada vez más anchas: el sol pintado y el de la ciudad en uno.
    float k = clamp(-y + 0.12, 0.0, 1.2), franja = fract(y * 7.5 - t * 0.10), corta = smoothstep(0.03, 0.06, franja - (0.02 + 0.55 * k) * step(0.001, k)); float disco = smoothstep(w, -w, r - 1.0) * corta;
    float tinta = floor((gr2(vU * 3.5 + vec2(t * 0.05, 0.0)) * 0.6 + gr2(vU * 9.0 - vec2(0.0, t * 0.12)) * 0.4) * 5.0) / 5.0;
    vec3 c = mix(color * 0.62, mix(color, vec3(1.0, 0.36, 0.16), 0.45), smoothstep(-0.9, 0.9, y)) * (0.86 + 0.24 * tinta) * (1.0 + 0.22 * g);
    float halo = pow(max(0.0, 1.0 - abs(r - 1.0) / 0.5), 3.0) * step(1.0, r) * (0.34 + 0.35 * g), aro = smoothstep(w, 0.0, abs(r - 1.10) - 0.004) + smoothstep(w, 0.0, abs(r - 1.17) - 0.011) * step(0.45, fract(a * 7.639 + t * 0.25)) + smoothstep(w, 0.0, abs(r - 1.25) - 0.003) * step(0.2, fract(a * 1.91 - t * 0.09)); aro *= smoothstep(0.0, 1.0, (t - 1.8) * 0.8 - abs(a) * 0.25);
    vec3 luz = mix(color, vec3(1.0, 0.45, 0.3), 0.4); float al = max(disco, clamp(halo + aro * (0.55 + 0.4 * g), 0.0, 1.0)); gl_FragColor = vec4(mix(luz * (1.0 + 0.4 * g), c, disco), al * vV); if (gl_FragColor.a < 0.004) discard;
  }
`;

// ---------- torii ----------
// tono.x: 0 pilar, 1 travesaño que cae, 2 cuerda. tono.y: 0 laca roja, 1 negro, 2 oro, 3 paja, 4 papel. tono.z: lado o vaivén.
const toriiVertex = /* glsl */ `
  ${comun}
  attribute vec4 tono;
  varying vec3 vN, vOjo, vP; varying float vMat, vCae;
  void main() {
    float baja = seVa(), M = medio + 0.075 + 0.05 * tamano, x = position.x, y = position.y; vec3 p = position, n = normal; vMat = tono.y; vCae = 1.0;
    if (tono.x < 0.5) { // pilares: brotan del piso y se inclinan un poco hacia adentro
      float s = rebote((t - 0.9 - 0.25 * step(0.0, tono.z)) / 1.7); p = vec3(tono.z * (M + 0.022 * (1.0 - y)) + x, -0.03 + y * 1.13 * s, position.z);
    } else if (tono.x < 1.5) { // travesaños: x llega de -1 a 1 y se abre al ancho real; caen y golpean a los 5
      float cae = clamp((t - 4.35) / 0.65, 0.0, 1.0), alto = (1.0 - cae * cae) * 0.75 + (t > 5.0 ? 0.03 * exp(-7.0 * (t - 5.0)) * abs(sin(18.0 * (t - 5.0))) : 0.0), largo = M + (tono.w > 0.5 ? 0.13 : 0.055); vCae = smoothstep(4.3, 4.6, t);
      p = vec3(x * largo, y + alto + (tono.w > 0.5 ? 0.040 * pow(abs(x), 3.0) : 0.0), position.z); if (tono.w > 0.5) n = normalize(n - vec3(0.0, 0.0, 0.0) + vec3(-sign(x) * 0.12 * x * x * step(0.5, abs(n.y)), 0.0, 0.0));
    } else { // cuerda sagrada: cuelga entre los pilares y se mece
      float q = tono.z, cae = smoothstep(5.1, 5.7, t), cuelga = 0.075 * (1.0 - q * q); vCae = cae; float mece = 0.010 * sin(t * 1.9 + q * 3.0) + 0.03 * eco(10.0, 1.6) * sin(9.0 * t); 
      p = vec3(q * (M - 0.02) + x, 1.005 - cuelga * rebote((t - 5.1) / 1.4) + y, 0.05 + position.z + (mece - 0.9 * y * (mece * 3.0)));
    }
    p.y -= 1.35 * (1.0 - baja) * (1.0 - baja); vP = position; if (tono.x < 0.5) vP = vec3(x, y * 1.13, position.z);
    vec4 v = modelViewMatrix * vec4(p, 1.0); vN = mat3(modelViewMatrix) * n; vOjo = -v.xyz; gl_Position = t > 0.85 && vCae > 0.01 && baja > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const toriiFragment = /* glsl */ `
  ${comun}
  varying vec3 vN, vOjo, vP; varying float vMat, vCae;
  void main() {
    vec3 n = normalize(vN), o = normalize(vOjo), l = normalize(vec3(-0.45, 0.75, 0.65)), c; if (dot(n, o) < 0.0) n = -n; float d = max(0.0, dot(n, l)), b = pow(max(0.0, dot(n, normalize(l + o))), 42.0), orilla = pow(1.0 - max(0.0, dot(n, o)), 2.5), g = golpea();
    float veta = gr2(vec2(vP.x * 90.0 + vP.z * 40.0, vP.y * 7.0)) * 0.5 + 0.5;
    if (vMat < 0.5) c = color * mix(vec3(0.80), vec3(1.0, 0.95, 0.9), veta) * (0.34 + 0.72 * d) + vec3(1.0, 0.8, 0.7) * b * 0.45;
    else if (vMat < 1.5) c = vec3(0.045, 0.042, 0.052) * (0.7 + 1.1 * d) + vec3(0.8, 0.85, 1.0) * b * 0.5;
    else if (vMat < 2.5) c = vec3(0.88, 0.62, 0.24) * (0.35 + 0.8 * d) + vec3(1.0, 0.9, 0.6) * b * 1.1;
    else if (vMat < 3.5) c = vec3(0.80, 0.66, 0.42) * (0.4 + 0.7 * d) * (0.75 + 0.35 * sin((vP.x + vP.y * 1.4) * 420.0));
    else c = vec3(0.96, 0.95, 0.92) * (0.62 + 0.4 * d);
    // Al golpe fuerte, el neón de la ciudad se prende en las orillas de la madera.
    float neon = smoothstep(10.0, 10.25, t) * (0.75 + 0.25 * sin(t * 40.0) * eco(10.0, 3.0)); c += (color * 1.3 + vec3(0.25, 0.05, 0.05)) * orilla * (0.25 + 0.35 * g + 1.0 * neon); gl_FragColor = vec4(c, vCae);
  }
`;
function torii() {
  const O = (lado, mat, cual = 0, w = 0) => [cual, mat, lado, w], piezas = [];
  for (const s of [-1, 1]) {
    // El cuerpo del pilar mide 1 de alto; el pie negro y el aro van pegados a él.
    piezas.push([new THREE.CylinderGeometry(0.0255, 0.030, 1, 28, 6).translate(0, 0.5, 0.02), O(s, 0)], [new THREE.CylinderGeometry(0.036, 0.039, 0.075, 28).translate(0, 0.0375, 0.02), O(s, 1)], [new THREE.CylinderGeometry(0.0335, 0.0335, 0.008, 28).translate(0, 0.081, 0.02), O(s, 2)], [new THREE.CylinderGeometry(0.036, 0.030, 0.016, 28).translate(0, 0.992, 0.02), O(s, 1)]);
  }
  const barra = (alto, hondo, y, mat, w) => [new THREE.BoxGeometry(2, alto, hondo, 48, 1, 1).translate(0, y, 0.02), O(0, mat, 1, w)];
  piezas.push(barra(0.036, 0.034, 1.035, 0, 0), barra(0.034, 0.056, 1.118, 0, 1), barra(0.030, 0.082, 1.150, 1, 1), barra(0.006, 0.086, 1.1335, 2, 1));
  // Placa del centro: su ancho se da en fracción del largo, por eso va delgada.
  piezas.push([new THREE.BoxGeometry(0.115, 0.078, 0.030).translate(0, 1.077, 0.036), O(0, 2, 1, 0)], [new THREE.BoxGeometry(0.095, 0.064, 0.034).translate(0, 1.077, 0.037), O(0, 1, 1, 0)], [new THREE.CylinderGeometry(0.021, 0.021, 0.036, 32).rotateX(Math.PI / 2).scale(1.45, 1, 1).translate(0, 1.077, 0.038), O(0, 2, 1, 0)]);
  const N = 60; // cuerda, en tramos cortos que siguen la curva
  for (let i = 0; i < N; i++) { const q = -1 + (2 * i + 1) / N; piezas.push([new THREE.SphereGeometry(0.0125 + 0.006 * (1 - q * q), 8, 6).scale(1.55, 1, 1), O(q, 3, 2)]); }
  for (const q of [-0.72, -0.36, 0, 0.36, 0.72]) for (let k = 0; k < 4; k++) piezas.push([new THREE.BoxGeometry(0.020, 0.030, 0.0012).rotateZ(k % 2 ? 0.32 : -0.32).translate(k % 2 ? 0.007 : -0.007, -0.030 - 0.025 * k, 0.012), O(q, 4, 2)]); // papeles en zigzag
  return juntar(piezas);
}

// ---------- hilo rojo ----------
const hiloVertex = /* glsl */ `
  ${comun}
  varying float vU, vV; varying vec3 vN, vOjo;
  // Sale de un cuadro, hace un lazo al centro y entra al otro. Se tensa en cada golpe.
  vec3 camino(float u) {
    float tenso = 0.55 * eco(7.5, 1.6) + 0.8 * eco(10.0, 1.0), s = sin(3.14159 * u), c = u - 0.5, lazo = exp(-c * c * 46.0); vec3 p = mix(izq, der, u + 0.055 * sin(6.28318 * u) * -1.0 * (1.0 - tenso));
    p.y += s * (-0.10 * (1.0 - tenso) + 0.02 * sin(t * 1.4 + u * 9.0)) + 0.045 * sin(u * 18.85 + t * 1.6) * s * (1.0 - 0.7 * tenso); p.z += s * (0.27 + 0.14 * alcance) + 0.035 * cos(u * 18.85 + t * 1.6) * s;
    float a = c * 26.0; p += lazo * vec3(0.075 * sin(a), 0.085 * sin(a * 0.5) * sin(a * 0.5) * 1.3, 0.03 * cos(a)); return p;
  }
  void main() {
    float u = uv.x, va = smoothstep(0.0, 1.0, (t - 5.2) / 2.2), g = min(u, va); vU = u; vec3 p = camino(g), d = normalize(camino(g + 0.004) - camino(g - 0.004) + 1e-6), x = normalize(cross(d, vec3(0.1, 0.25, 1.0))), y = cross(x, d); float a = uv.y * 6.28318, r = 0.0074 * (1.0 + 0.4 * tamano + 0.35 * golpea()); vec3 n = cos(a) * x + sin(a) * y;
    vV = seVa(); vec4 v = modelViewMatrix * vec4(p + n * r, 1.0); vN = mat3(modelViewMatrix) * n; vOjo = -v.xyz; gl_Position = va > 0.001 && vV > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const hiloFragment = /* glsl */ `
  ${comun}
  varying float vU, vV; varying vec3 vN, vOjo;
  void main() {
    vec3 n = normalize(vN), o = normalize(vOjo); float f = max(0.0, dot(n, o)), hebra = 0.82 + 0.18 * sin(vU * 900.0 + n.y * 4.0), pulso = 0.0; for (int k = 0; k < 3; k++) { float q = fract(t * 0.42 + float(k) / 3.0); pulso += exp(-pow((vU - q) * 26.0, 2.0)); }
    vec3 c = color * (0.5 + 0.7 * f) * hebra + vec3(1.0, 0.5, 0.4) * pow(f, 14.0) * 0.35 + (color + vec3(0.6, 0.45, 0.35)) * pulso * 0.8 * smoothstep(7.2, 7.8, t) + vec3(0.9, 0.35, 0.25) * 0.35 * golpea(); gl_FragColor = vec4(c, vV);
  }
`;

// ---------- río de pétalos ----------
const PETALOS = 190;
const petaloVertex = /* glsl */ `
  ${comun}
  varying vec2 vU; varying float vV, vC, vLuz;
  mat3 gira(vec3 e, float a) { float s = sin(a), c = cos(a), o = 1.0 - c; return mat3(o*e.x*e.x+c, o*e.x*e.y+e.z*s, o*e.z*e.x-e.y*s, o*e.x*e.y-e.z*s, o*e.y*e.y+c, o*e.y*e.z+e.x*s, o*e.z*e.x+e.y*s, o*e.y*e.z-e.x*s, o*e.z*e.z+c); }
  void main() {
    float id = float(gl_InstanceID), a1 = azar(id), a2 = azar(id + 31.0), a3 = azar(id + 67.0), a4 = azar(id + 97.0), e10 = t < 10.0 ? 0.0 : (1.0 - exp(-2.4 * (t - 10.0))) * (1.0 - smoothstep(11.0, 13.2, t));
    // Un ocho acostado: por delante de un cuadro y por detrás del otro, y al revés.
    float w = 6.28318 * a1 + t * (0.42 + 0.10 * a2), R = medio + 0.10; vec3 p = vec3(R * sin(w), 0.52 + 0.30 * sin(2.0 * w) * (0.6 + 0.4 * alcance) + 0.05 * sin(t + a3 * 9.0), 0.24 * cos(w) + 0.10); vec3 abre = normalize(vec3(a2 - 0.5, a3 - 0.4, a4 - 0.3)); p += abre * (0.06 + 0.07 * a4 + e10 * (0.35 + 0.45 * a2)); p.y -= 0.12 * e10 * e10 * a3;
    float nace = smoothstep(0.0, 1.0, (t - 2.6 - 2.4 * a1) * 1.2), r = 0.0105 * (0.7 + 0.8 * a3) * (1.0 + 0.5 * tamano) * nace; vV = nace * seVa(); vU = position.xy; vC = a4;
    vec3 q = position; q.z += 0.35 * dot(q.xy, q.xy) - 0.12; mat3 m = gira(normalize(vec3(a2 - 0.5, a3 - 0.5, 0.6)), t * (1.1 + 2.0 * a4) + a1 * 20.0) * gira(vec3(1.0, 0.0, 0.0), 0.9 * sin(t * 1.7 + a2 * 20.0)); vec3 n = m * vec3(-0.7 * q.xy, 1.0); vLuz = 0.68 + 0.42 * abs(normalize(n).z);
    gl_Position = vV > 0.01 ? projectionMatrix * modelViewMatrix * vec4(p + m * q * r, 1.0) : FUERA;
  }
`;
const petaloFragment = /* glsl */ `
  ${comun}
  varying vec2 vU; varying float vV, vC, vLuz;
  void main() {
    // Pétalo de cerezo: ancho arriba con su muesca y en punta hacia abajo.
    float y = vU.y, an = 0.62 * sqrt(max(0.0, 1.0 - y * y)) * (0.75 + 0.35 * y), tope = 0.92 - 0.34 * max(0.0, 1.0 - abs(vU.x) * 5.0); if (abs(vU.x) > an || y > tope) discard;
    vec3 c = mix(vec3(0.98, 0.62, 0.70), vec3(1.0, 0.90, 0.91), smoothstep(-0.8, 0.8, y)); c = mix(c, color * 1.15, step(0.62, vC)); c *= vLuz * (0.92 + 0.08 * sin(vU.x * 26.0)); gl_FragColor = vec4(c + color * 0.35 * eco(10.0, 1.2), min(1.0, vV * 1.4));
  }
`;
// Polvo que levanta el travesaño al caer, y chispas del neón al prender.
const CHISPAS = 130;
const chispaVertex = /* glsl */ `
  ${comun}
  varying vec2 vU; varying float vV;
  void main() {
    float id = float(gl_InstanceID), a1 = azar(id + 0.4), a2 = azar(id + 5.0), a3 = azar(id + 9.0), s = t - (id < 60.0 ? 5.0 : 10.0) - 0.05 * a3, M = medio + 0.10, vida = 0.8 + 1.1 * a2; vec3 p = vec3((2.0 * a1 - 1.0) * M, (id < 60.0 ? 1.03 : 1.14) + 0.03 * a3, 0.05), v = vec3((a2 - 0.5) * 0.5, 0.45 * a3, 0.55 * azar(id + 13.0));
    p += v * (1.0 - exp(-2.6 * max(0.0, s))) - vec3(0.0, 0.30 * s * s, 0.0); vV = s > 0.0 ? (1.0 - smoothstep(0.3 * vida, vida, s)) * nivel : 0.0; vU = position.xy; vec4 w = modelViewMatrix * vec4(p, 1.0); w.xy += position.xy * (0.006 + 0.010 * a2 * a2) * length(modelViewMatrix[0].xyz); gl_Position = vV > 0.01 ? projectionMatrix * w : FUERA;
  }
`;
const chispaFragment = /* glsl */ `${comun} varying vec2 vU; varying float vV; void main() { float g = max(0.0, 1.0 - length(vU)); gl_FragColor = vec4(mix(color, vec3(1.0, 0.8, 0.6), g) * g * g * vV * 1.6, 1.0); }`;

// Lo que comparte todo lo que une cuadros: su marco común, su reloj y cómo aparece y se va. `armar` pone las mallas.
export function montarPuente(armar, { tamano, alcance, color }, duracion) {
  const n = (v) => ({ value: v }), [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255);
  const uniforms = { t: n(0), nivel: n(0), medio: n(1), tamano: n(tamano / 100), alcance: n(alcance / 100), color: n(new THREE.Vector3(r, g, b)), izq: n(new THREE.Vector3()), der: n(new THREE.Vector3()) };
  const object = new THREE.Group(); object.matrixAutoUpdate = false; object.visible = false;
  const poner = (forma, cuantas, vertexShader, fragmentShader, opciones, orden) => {
    const f = new THREE.InstancedBufferGeometry(); f.index = forma.index; for (const k in forma.attributes) f.setAttribute(k, forma.attributes[k]); f.instanceCount = cuantas;
    const m = new THREE.Mesh(f, new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: THREE.DoubleSide, ...opciones })); m.frustumCulled = false; m.renderOrder = orden; object.add(m);
  };
  armar(poner);

  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), C = new THREE.Vector3(), q = new THREE.Vector3(), base = new THREE.Matrix4(), inversa = new THREE.Matrix4();
  let reloj = 0;
  // Un marco común a todos: el promedio de sus ejes, y el rectángulo que los encierra.
  const medir = (lugares) => {
    X.set(0, 0, 0); Y.set(0, 0, 0); C.set(0, 0, 0);
    for (const { matrix } of lugares) { X.add(q.setFromMatrixColumn(matrix, 0).normalize()); Y.add(q.setFromMatrixColumn(matrix, 1).normalize()); C.add(q.setFromMatrixPosition(matrix)); }
    C.divideScalar(lugares.length); X.normalize(); Z.crossVectors(X, Y).normalize(); Y.crossVectors(Z, X);
    inversa.copy(base.makeBasis(X, Y, Z).setPosition(C)).invert();
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const centros = lugares.map(({ matrix, aspect }) => {
      for (const [x, y] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) { q.set(x, y * aspect, 0).applyMatrix4(matrix).applyMatrix4(inversa); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
      return q.setFromMatrixPosition(matrix).applyMatrix4(inversa).clone();
    }).sort((a, b) => a.x - b.x);
    const alto = y1 - y0, medio = (x1 - x0) / 2, cx = (x0 + x1) / 2;
    object.matrix.makeBasis(X.multiplyScalar(alto), Y.multiplyScalar(alto), Z.multiplyScalar(alto)).setPosition(q.set(cx, y0, 0).applyMatrix4(base)); object.matrixWorldNeedsUpdate = true;
    uniforms.medio.value = medio / alto;
    const punta = (v, c) => v.set((c.x - cx) / alto, (c.y - y0) / alto - 0.10, 0.02);
    punta(uniforms.izq.value, centros[0]); punta(uniforms.der.value, centros.at(-1));
  };
  return {
    object,
    // `lugares`: los cuadros presentes. `tiempo`, si se da, es el reloj de quien la usa; si no, lleva el suyo desde que se juntan.
    update(segundos, lugares, tiempo) {
      const hay = lugares.length > 1, u = uniforms;
      if (u.nivel.value === 0) reloj = 0;
      reloj += segundos;
      u.t.value = ((((tiempo ?? reloj) % duracion) + duracion) % duracion) * (15 / duracion);
      u.nivel.value = Math.min(1, Math.max(0, u.nivel.value + ((hay ? 1 : -1) * segundos) / APAGA));
      object.visible = u.nivel.value > 0;
      if (hay) medir(lugares);
    },
    completa() { uniforms.nivel.value = 1; },
    dispose() { for (const m of object.children) { m.geometry.dispose(); m.material.dispose(); } },
  };
}

export const crearPuerta = ({ tamano = 50, alcance = 60, color = "#e0202a" } = {}, duracion = 15) => montarPuente((poner) => {
  const clara = { transparent: true, depthWrite: false }, hoja = () => new THREE.PlaneGeometry(2, 2), hilo = new THREE.PlaneGeometry(1, 1, 260, 7);
  // El sol va antes que las pinturas para quedar siempre atrás de ellas.
  poner(hoja(), 1, solVertex, solFragment, clara, -2);
  poner(torii(), 1, toriiVertex, toriiFragment, {}, 0);
  poner(hilo, 1, hiloVertex, hiloFragment, {}, 0);
  poner(hoja(), PETALOS, petaloVertex, petaloFragment, { transparent: true }, 3);
  poner(hoja(), CHISPAS, chispaVertex, chispaFragment, { ...clara, blending: THREE.AdditiveBlending }, 3);
}, { tamano, alcance, color }, duracion);
