// El aire de la rejilla: vapor que sube con luz, fotos recién tomadas que vuelan, listones de seda y destellos del público.
import * as THREE from "three";
import { COMPAS } from "./fiesta.js";

// Cuatro ráfagas por ciclo de quince segundos: así el viento cierra justo donde empezó.
const RAFAGA = 3.75;
export const ventarron = (t) => 0.45 + 0.55 * (0.5 + 0.5 * Math.sin((2 * Math.PI * t) / RAFAGA)) ** 2;

const base = (comun) => /* glsl */ `
  ${comun}
  uniform float fuerza, alcance, tamano, cuantasBarras;
  uniform vec3 tinte;
  uniform vec4 momento; // avance de su horario, segundos desde que empezó, cuánto dura
  const vec4 FUERA = vec4(2.0, 2.0, 2.0, 1.0);
  float azar(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  float racha(float t) { float s = 0.5 + 0.5 * sin(6.28318 * t / ${RAFAGA.toFixed(2)}); return 0.45 + 0.55 * s * s; }
  float hay() { return fuerza * smoothstep(0.0, 1.2, momento.y) * smoothstep(0.0, 1.0, momento.z - momento.y) * step(0.95, reveal); }
  vec4 deCara(vec3 lugar, vec2 p) { vec4 v = modelViewMatrix * vec4(lugar, 1.0); v.xy += p * length(modelViewMatrix[0].xyz); return projectionMatrix * v; }
`;

// ---------- rejilla y vapor ----------
const rejillaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  varying vec3 vN, vOjo, vLugar;
  void main() {
    vec3 p = position; float sale = hay();
    p.z *= sale; p.y -= 0.5 * aspect + 0.035;
    vN = normalize((modelViewMatrix * vec4(normal, 0.0)).xyz); vLugar = position;
    vec4 v = modelViewMatrix * vec4(p, 1.0); vOjo = -v.xyz;
    gl_Position = sale > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const rejillaFragment = /* glsl */ `
  varying vec3 vN, vOjo, vLugar;
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo);
    float luz = 0.3 + 0.7 * max(0.0, dot(n, normalize(vec3(-0.3, 0.8, 0.5)))), canto = pow(1.0 - max(0.0, dot(n, ojo)), 3.0);
    // Los costados reciben la luz tibia que sube del túnel.
    vec3 color = vec3(0.20, 0.20, 0.23) * luz + canto * 0.18 + vec3(1.0, 0.62, 0.25) * smoothstep(0.012, -0.012, vLugar.y) * 0.75;
    gl_FragColor = vec4(color, 1.0);
  }
`;
const vaporVertex = (comun) => /* glsl */ `
  ${base(comun)}
  attribute vec4 seed;
  varying vec2 vPunto;
  varying float vAlfa, vAlto, vGiro;
  void main() {
    float id = float(gl_InstanceID), t = fract(time * (0.26 + 0.16 * azar(id + 3.0)) + azar(id)), sopla = racha(time - 0.8 * t);
    vec3 lugar = vec3((azar(id + 5.0) - 0.5) * (0.92 + 0.5 * t), -0.5 * aspect - 0.03 + t * (0.3 + 0.75 * alcance) * sopla * aspect * 0.6, 0.06 + 0.36 * azar(id + 7.0) + 0.1 * t);
    lugar.x += 0.06 * sin(time * 1.3 + id + t * 5.0) * t;
    vAlto = t; vPunto = position.xy * 2.0; vGiro = id + time * 0.25 * (azar(id + 9.0) - 0.5);
    vAlfa = hay() * smoothstep(0.0, 0.12, t) * pow(1.0 - t, 1.6) * (0.22 + 0.2 * sopla);
    gl_Position = vAlfa > 0.004 ? deCara(lugar, vPunto * (0.06 + tamano * 1.6) * (0.8 + 2.4 * t)) : FUERA;
  }
`;
const vaporFragment = /* glsl */ `
  uniform vec3 tinte;
  varying vec2 vPunto;
  varying float vAlfa, vAlto, vGiro;
  void main() {
    float r = length(vPunto), a = atan(vPunto.y, vPunto.x) + vGiro;
    float nube = smoothstep(1.0, 0.1, r + 0.13 * sin(a * 3.0 + vGiro) + 0.08 * sin(a * 5.0 - vGiro * 2.0));
    gl_FragColor = vec4(mix(vec3(1.0, 0.72, 0.42), tinte, smoothstep(0.0, 0.35, vAlto)), nube * nube * vAlfa);
    if (gl_FragColor.a < 0.004) discard;
  }
`;

// ---------- fotos que vuelan ----------
const vuelaFoto = /* glsl */ `
  // Suben desde la rejilla, dan una vuelta por delante y salen por arriba.
  vec3 vuela(float id, out float t) {
    float dura = 3.4 + 2.2 * azar(id + 1.0), va = momento.y / dura - azar(id + 2.0) * 0.9;
    t = va < 0.0 ? -1.0 : fract(va);
    float vez = floor(va), k = id + vez * 17.0, lado = azar(k + 3.0) < 0.5 ? -1.0 : 1.0;
    float abre = 0.44 + 0.26 * azar(k + 4.0); // a los lados: el rostro queda libre
    return vec3(lado * abre * (0.85 + 0.35 * t) + 0.06 * sin(t * 7.0 + k), mix(-0.56, 0.72, t) * aspect, 0.1 + 0.5 * alcance * (0.35 + 0.65 * sin(3.14159 * t)) + 0.1 * azar(k + 6.0));
  }
`;
const fotoVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${vuelaFoto}
  attribute vec4 seed;
  varying vec2 vFoto;
  varying vec3 vN, vOjo;
  varying float vCual;
  void main() {
    float id = float(gl_InstanceID), t; vec3 lugar = vuela(id, t);
    float g = time * (1.3 + azar(id + 8.0)) + id, l = 0.7 * sin(time * 1.1 + id * 2.0), mide = (0.05 + tamano * 1.1) * smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(0.88, 1.0, t)) * hay();
    // El papel se dobla con el aire.
    vec3 p = vec3(position.x, position.y * 1.24, 0.16 * sin(position.x * 3.0 + time * 5.0 + id));
    vec3 n = normalize(vec3(-0.48 * cos(position.x * 3.0 + time * 5.0 + id), 0.0, 1.0));
    float c = cos(0.9 * sin(g * 0.7)), s = sin(0.9 * sin(g * 0.7)), e = cos(l), f = sin(l), q = cos(0.5 * sin(g)), w = sin(0.5 * sin(g));
    mat3 giro = mat3(q, w, 0.0, -w, q, 0.0, 0.0, 0.0, 1.0) * mat3(1.0, 0.0, 0.0, 0.0, e, f, 0.0, -f, e) * mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
    vFoto = position.xy + 0.5; vCual = azar(id + 11.0);
    vN = normalize((modelViewMatrix * vec4(giro * n, 0.0)).xyz);
    vec4 v = modelViewMatrix * vec4(lugar + giro * p * mide * 2.0, 1.0); vOjo = -v.xyz;
    gl_Position = t >= 0.0 && mide > 0.001 ? projectionMatrix * v : FUERA;
  }
`;
const fotoFragment = /* glsl */ `
  uniform sampler2D map;
  uniform vec4 frame, centro;
  uniform float aspect;
  varying vec2 vFoto;
  varying vec3 vN, vOjo;
  varying float vCual;
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo); if (dot(n, ojo) < 0.0) n = -n;
    // Copia de la propia obra, encuadrada en el rostro, con su margen blanco.
    vec2 q = (vFoto - vec2(0.09, 0.2)) / vec2(0.82, 0.72);
    vec3 color = vec3(0.95, 0.94, 0.9);
    if (gl_FrontFacing && q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) {
      vec2 p = centro.xy + (q - 0.5) * vec2(1.0, 1.08 / aspect) * centro.z * 2.0;
      vec3 obra = texture2D(map, frame.xy + clamp(p, 0.0, 1.0) * frame.zw).rgb; float gris = dot(obra, vec3(0.3, 0.55, 0.15));
      color = vCual < 0.6 ? vec3(smoothstep(0.02, 0.85, gris)) * vec3(1.0, 0.97, 0.92) : obra * 1.1;
    }
    float luz = 0.5 + 0.6 * max(0.0, dot(n, normalize(vec3(-0.3, 0.5, 0.8)))), brillo = pow(max(0.0, dot(reflect(-normalize(vec3(-0.3, 0.6, 0.7)), n), ojo)), 24.0);
    gl_FragColor = vec4(color * luz + 0.3 * brillo, 1.0);
  }
`;
const rayaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  varying vec2 vRaya;
  varying float vAlfa;
  void main() {
    // Líneas de aire: suben rápido y se curvan alrededor de la figura.
    float id = float(gl_InstanceID), v = position.y + 0.5, t = fract(time * (0.45 + 0.25 * azar(id)) + azar(id + 2.0)), q = t * 1.35 - 0.35 * v, sopla = racha(time);
    float x0 = (azar(id + 4.0) - 0.5) * 1.25, y = mix(-0.55, 0.75, q) * aspect;
    vec3 p = vec3(x0 * (1.0 + 0.35 * q) + 0.05 * sin(q * 9.0 + id + time), y, 0.12 + 0.45 * alcance * azar(id + 6.0));
    p.x += position.x * 0.006 * (0.4 + sin(3.14159 * v));
    vRaya = vec2(position.x * 2.0, v); vAlfa = hay() * sopla * 0.5 * sin(3.14159 * v) * step(0.0, q) * (1.0 - smoothstep(0.75, 1.0, q));
    gl_Position = vAlfa > 0.01 ? projectionMatrix * modelViewMatrix * vec4(p, 1.0) : FUERA;
  }
`;
const rayaFragment = /* glsl */ `
  uniform vec3 tinte;
  varying vec2 vRaya;
  varying float vAlfa;
  void main() { gl_FragColor = vec4(tinte, vAlfa * (1.0 - vRaya.x * vRaya.x)); if (gl_FragColor.a < 0.01) discard; }
`;

// ---------- seda ----------
const sedaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  varying vec3 vN, vOjo;
  varying vec2 vTela;
  varying float vCual;
  vec3 camino(float q, float id) {
    float a = id * 2.2 + q * 7.4, lado = mod(id, 2.0) < 0.5 ? 1.0 : -1.0;
    // Abajo cruza por delante; a la altura del rostro pasa por detrás de la figura para no taparla.
    return vec3(lado * cos(a) * (0.66 + 0.1 * sin(q * 5.0)), mix(-0.62, 0.86, q) * aspect + 0.05 * sin(a * 1.7), 0.08 + (0.12 + 0.5 * alcance) * (0.5 + 0.5 * sin(a)) * mix(1.0, 0.3, smoothstep(0.22, 0.42, q)));
  }
  vec3 punto(float u, float w, float id) {
    // La cabeza va adelante; el resto la sigue y ondea más hacia la cola.
    float q = momento.x * 1.75 - 0.12 * id - u * 0.42, e = 0.01;
    vec3 c = camino(q, id), al = normalize(camino(q + e, id) - c), arriba = normalize(vec3(-0.5 * al.y, 0.5, 0.9)), ancho = normalize(cross(al, arriba));
    float giro = 1.1 * sin(u * 7.0 - time * 2.6 + id * 2.0), mide = (0.035 + tamano * 1.1) * (0.35 + 0.65 * sin(3.14159 * min(1.0, u * 1.15 + 0.05)));
    vec3 otro = cross(ancho, al), cruz = cos(giro) * ancho + sin(giro) * otro;
    return c + cruz * w * mide * 2.0 + otro * 0.03 * u * sin(u * 16.0 - time * 7.0 + w * 2.0) + vec3(0.0, 0.03 * u * sin(u * 11.0 - time * 5.0), 0.0);
  }
  void main() {
    float id = float(gl_InstanceID), u = position.x + 0.5, w = position.y;
    vec3 p = punto(u, w, id), du = punto(u + 0.01, w, id) - p, dw = punto(u, w + 0.05, id) - p;
    p.z = max(p.z, 0.05);
    vN = normalize((modelViewMatrix * vec4(cross(du, dw), 0.0)).xyz); vTela = vec2(u, w); vCual = id;
    vec4 v = modelViewMatrix * vec4(p, 1.0); vOjo = -v.xyz;
    gl_Position = fuerza > 0.01 && reveal > 0.95 && momento.x > 0.0 && momento.x < 1.0 ? projectionMatrix * v : FUERA;
  }
`;
const sedaFragment = /* glsl */ `
  uniform vec3 tinte;
  uniform float fuerza;
  varying vec3 vN, vOjo;
  varying vec2 vTela;
  varying float vCual;
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo); if (dot(n, ojo) < 0.0) n = -n;
    vec3 tono = vCual < 0.5 ? tinte : vCual < 1.5 ? vec3(0.96, 0.92, 0.84) : vec3(0.06, 0.62, 0.64), luz = normalize(vec3(-0.35, 0.65, 0.65));
    float claro = 0.5 + 0.5 * dot(n, luz), seda = pow(max(0.0, dot(normalize(luz + ojo), n)), 18.0), canto = pow(1.0 - dot(n, ojo), 3.0);
    vec3 color = tono * (0.22 + 0.95 * claro * claro) + (tono * 0.5 + 0.5) * seda * 0.65 + tono * canto * 0.5;
    gl_FragColor = vec4(color, fuerza * smoothstep(0.0, 0.03, vTela.x) * (1.0 - smoothstep(0.86, 1.0, vTela.x)) * 0.96);
    if (gl_FragColor.a < 0.02) discard;
  }
`;

// ---------- destellos del público ----------
const publicoVertex = (comun) => /* glsl */ `
  ${base(comun)}
  varying vec2 vPunto;
  varying float vLuz;
  void main() {
    // En cada medio golpe disparan unos cuantos, desde otro lugar, alrededor del cuadro y casi nunca sobre él.
    float id = float(gl_InstanceID), reloj = time * ${(COMPAS * 2).toFixed(2)} + azar(id), g = floor(reloj), k = id * 3.0 + g * 11.0, a = azar(k) * 6.28318;
    vLuz = step(0.66, azar(k + 1.0)) * exp(-5.0 * fract(reloj)) * hay() * (0.45 + 0.55 * azar(k + 2.0));
    vec3 lugar = vec3(cos(a) * (0.64 + 0.32 * alcance * azar(k + 3.0)), sin(a) * (0.5 * aspect + 0.08 + 0.22 * azar(k + 4.0)), 0.02 + 0.35 * azar(k + 5.0));
    vPunto = position.xy * 2.0;
    gl_Position = vLuz > 0.02 ? deCara(lugar, vPunto * (0.05 + tamano * 3.4) * (0.6 + 0.8 * azar(k + 6.0))) : FUERA;
  }
`;
const publicoFragment = /* glsl */ `
  uniform vec3 tinte;
  varying vec2 vPunto;
  varying float vLuz;
  void main() {
    float r = length(vPunto), cruz = exp(-abs(vPunto.x) * 40.0 - abs(vPunto.y) * 3.4) + exp(-abs(vPunto.y) * 40.0 - abs(vPunto.x) * 3.4);
    float alfa = (exp(-r * r * 34.0) * 1.7 + cruz + 0.35 * exp(-r * 4.5)) * vLuz * smoothstep(1.0, 0.65, r);
    gl_FragColor = vec4(mix(tinte, vec3(1.0), clamp(alfa, 0.0, 1.0)), clamp(alfa, 0.0, 1.0));
    if (gl_FragColor.a < 0.01) discard;
  }
`;

// Rejilla de banqueta: marco y barras, acostada al pie del cuadro.
function rejilla() {
  const position = [], normal = [], uv = [], indice = [];
  const barra = (x, z, w, d) => {
    const g = new THREE.BoxGeometry(w, 0.024, d).translate(x, 0, z), desde = position.length / 3;
    position.push(...g.attributes.position.array); normal.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    for (const i of g.index.array) indice.push(i + desde);
    g.dispose();
  };
  for (const z of [0.03, 0.235, 0.44]) barra(0, z, 1.06, 0.02);
  for (let k = 0; k <= 26; k++) barra(-0.52 + k * 0.04, 0.235, k % 26 ? 0.009 : 0.02, 0.42);
  const junta = new THREE.BufferGeometry();
  junta.setIndex(indice);
  for (const [n, datos, de] of [["position", position, 3], ["normal", normal, 3], ["uv", uv, 2]]) junta.setAttribute(n, new THREE.Float32BufferAttribute(datos, de));
  return junta;
}
const instanciada = (forma, datos) => {
  const g = new THREE.InstancedBufferGeometry();
  g.index = forma.index;
  for (const n in forma.attributes) g.setAttribute(n, forma.attributes[n]);
  g.setAttribute("seed", datos);
  g.instanceCount = 1;
  return g;
};

export function crearAire({ material, comun, propios, codigo, semillas }) {
  const suyos = { ...propios, centro: { value: new THREE.Vector4(0.5, 0.5, 0.1, 0) }, momento: { value: new THREE.Vector4(0, 0, 1, 0) }, cuantasBarras: { value: 6 } };
  const datos = new THREE.InstancedBufferAttribute(semillas, 4), luz = { transparent: true, depthWrite: false };
  const plano = (x = 1, y = 1) => instanciada(new THREE.PlaneGeometry(1, 1, x, y), datos);
  const malla = (forma, v, f, extra, orden, hija, cuantasHijas) => {
    const m = new THREE.Mesh(forma, material(v(comun), f, extra, suyos));
    m.renderOrder = orden;
    if (hija) { hija.frustumCulled = false; hija.renderOrder = 4; hija.geometry.instanceCount = cuantasHijas; m.add(hija); }
    return m;
  };
  const sola = (forma, v, f) => new THREE.Mesh(forma, material(v(comun), f, luz, suyos));
  if (codigo === 46) return malla(instanciada(rejilla(), datos), rejillaVertex, rejillaFragment, {}, 0, sola(plano(), vaporVertex, vaporFragment), 44);
  if (codigo === 47) return malla(plano(8, 1), fotoVertex, fotoFragment, { side: THREE.DoubleSide }, 0, sola(plano(1, 14), rayaVertex, rayaFragment), 34);
  if (codigo === 48) return malla(plano(150, 8), sedaVertex, sedaFragment, { transparent: true, side: THREE.DoubleSide }, 3);
  return malla(plano(), publicoVertex, publicoFragment, luz, 4);
}
