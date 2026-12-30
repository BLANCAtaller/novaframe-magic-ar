// Misión espacial: la Tierra gira fuera del marco, el visor del astronauta proyecta la cuenta regresiva,
// un cohete despega junto al cuadro, lo rodea y se va, y una estación y un satélite pasan por enfrente.
import * as THREE from "three";
import { metal } from "./juego.js";
import { base, conFigura, juntar } from "./lujo.js";

const segundo = /* glsl */ `
  float seg() { return golpes.x + 5.0; } // segundos del ciclo: el primer golpe cae en el 5
  float tramo(float a, float b) { return smoothstep(a, b, seg()); }
`;

// ---------- la Tierra ----------
// Costas verdaderas (Natural Earth, dominio público) en una cuadrícula de 256 x 128: tramos de mar y tierra, en base 36.
const ANCHO = 256, ALTO = 128;
const COSTAS = "v9,7,5w,k,1,4,3,k,5o,1m,17,2,v,3,34,1,6,h,3,z,l,a,1c,5,1,1,2v,2,4,3,1,3,1,2,1,8,3,12,n,4,2,2,1j,3,2m,5,4,1,4,3,1,4,2,7,6,10,1o,3,m,8,2m,8,3,2,2,1,1,9,f,s,1i,4,i,j,h,5,1,2,1p,6,7,1,3,3,1,3,2,2,4,1,g,p,1h,3,h,m,1,3,4,2,a,2,1t,e,3,6,2,a,f,n,1h,3,9,3,1,1,1,1,1,z,7,7,m,1,c,8,j,1,3,b,4,4,1,f,a,o,w,5,f,4,6,1v,q,h,3,a,3,b,1,6,3,e,9,n,u,8,p,1v,7,4,4,3u,h,9,1,3,7,1,3,1,27,3q,j,3,1,1,h,2,23,2,3,3o,7,2,7,4,34,1g,2,3,6,6,9,8,d,4,j,8,1,33,b,1h,a,1,4,2,c,6,y,9,2,35,a,1f,b,6,f,5,y,8,3,2o,2,2,1,7,e,1,2,7,1,2,4,z,c,6,2,2,d,1,z,9,3,2m,4,3,r,3,b,w,b,b,14,2,6,2,2,4,5,2c,c,3,r,2,1,1,e,v,9,b,14,3,7,6,3,2c,c,5,o,1,l,y,5,d,12,3,7,1,1,2,5,2a,e,4,1c,z,1,h,x,3,1,3,6,3,2,2h,b,3,1e,y,2,h,w,3,1,4,2,2r,9,2,1g,1f,10,5,1,2q,1,1,9,1,1h,18,1,3,2,2,13,2s,1,2,1s,17,4,4,z,2v,1,1,1u,16,6,3,z,2t,2,1,1u,19,16,n,1,3,1,7,4,1o,1y,13,2,2,18,a,2,a,6,6,3,1p,3,3,1s,13,17,9,4,4,2,8,9,5,3,1m,4,4,1s,13,18,8,4,1,2,3,2,7,2,3,3,6,4,1h,8,1,1v,10,19,7,6,1,4,1,2,3,2,g,3,1b,1,5,8,2,1v,z,1a,7,b,1,3,2,2,g,3,1a,5,2,8,2,1w,x,1c,5,7,1,2,2,4,2,2,g,3,1d,2,3,5,3,1y,w,1e,1,2,9,f,1,1,1p,4,2,4,4,1y,v,1e,d,h,1o,8,6,21,s,1e,g,f,1p,6,3,26,p,1f,i,3,5,5,1r,2e,2,1,m,1f,2m,2h,c,9,2,1d,16,2,1f,2f,2,1,a,a,2,1b,y,1,a,2,1d,2i,1,1,9,b,1,1b,z,1,a,4,19,2j,2,1,8,d,1,18,10,1,b,2,1,8,11,1,1,2l,7,a,1,1a,11,2,f,7,y,2,1,2n,6,6,1,5,2,17,12,2,f,6,f,1,f,2t,6,5,2,6,3,15,13,1,e,a,a,4,a,2,1,1u,1,10,6,3,3,a,3,11,13,2,c,b,8,7,8,2,2,2x,a,1e,14,2,a,c,7,8,9,a,1,2r,8,1,1,1c,14,2,8,e,6,9,a,8,2,2v,7,1b,15,1,6,h,4,d,8,7,2,2x,5,1b,19,k,4,d,8,8,2,2y,3,7,1,13,17,m,4,d,1,2,5,a,1,2y,2,5,7,1,3,w,1b,i,3,d,1,3,3,a,2,2z,2,1,2,1,b,x,1a,i,4,c,1,i,1,30,1,1,e,x,19,l,1,c,2,f,3,33,e,x,17,m,1,d,2,a,1,4,2,33,i,u,6,5,u,y,2,1,3,7,4,38,j,17,r,z,2,1,2,6,4,38,k,17,q,11,4,5,5,37,l,16,p,13,4,3,7,1,3,3,1,2z,o,13,o,15,3,4,6,1,1,7,2,2v,r,11,n,17,3,3,5,2,2,7,2,1,2,2s,u,y,m,17,4,5,2,2,2,4,2,1,9,2n,w,y,k,19,2,a,1,1,1,9,7,3,2,2h,x,y,j,1b,2,i,1,2,7,1,1,3,1,2g,w,y,j,1c,5,h,7,2n,v,y,j,1l,1,2,1,c,1,2,2,8,1,2d,u,10,j,25,1,2m,s,11,j,1s,4,4,1,2s,r,10,k,5,2,1k,5,3,2,2s,r,z,l,5,2,1h,8,4,2,2s,p,10,l,3,4,1g,a,2,4,2t,n,10,j,4,4,1g,h,m,1,27,m,11,h,5,4,1f,i,2u,l,12,g,6,4,1d,m,2s,l,13,f,6,3,1b,q,b,1,2f,k,14,f,6,3,1b,r,2q,g,18,f,6,3,1b,r,2p,h,18,d,1m,s,2o,h,19,c,1m,s,2o,g,1b,b,1n,r,2o,f,1c,a,1o,r,2o,f,1d,8,1p,r,2o,e,1e,7,1q,7,6,d,2p,d,1f,2,1v,3,b,1,1,a,2o,b,3w,8,g,1,28,b,3w,8,h,1,27,a,3z,1,1,2,j,3,25,8,4o,2,25,7,45,3,g,3,26,7,45,2,g,2,28,7,4l,3,29,5,4m,3,2a,6,6x,7,6x,6,2p,1,48,5,6,2,6s,4,71,4,73,1,16u,1,6z,2,70,3,28,6,l,1,8,c,4,g,2x,2,25,i,7,1e,2r,6,1l,1,9,r,4,1o,2j,8,13,1,2,1,2,1c,2,1x,1r,4,g,4,1,5,y,3n,1b,3,2,1,8,u,v,3o,w,1n,w,3m,x,1k,u,3s,o,1,3,1n,i,3,7,3z,n,2,4,1i,j,5,6,3x,u,2,2,1k,3,4,5,5,7,3w,x,1u,4,4b,v,6d,j,f,rq";
let mapamundi = null;
function hacerMapamundi() {
  if (mapamundi) return mapamundi;
  const tierra = new Float32Array(ANCHO * ALTO); let k = 0, es = 0;
  for (const n of COSTAS.split(",")) { const largo = parseInt(n, 36); if (es) tierra.fill(1, k, k + largo); k += largo; es = 1 - es; }
  const azar = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); }, sua = (v) => v * v * (3 - 2 * v), mez = (a, b, t) => a + (b - a) * t;
  const ruido = (x, y, z) => {
    const i = Math.floor(x), j = Math.floor(y), l = Math.floor(z), u = sua(x - i), v = sua(y - j), w = sua(z - l), e = (a, b, c) => azar(i + a, j + b, l + c);
    return mez(mez(mez(e(0, 0, 0), e(1, 0, 0), u), mez(e(0, 1, 0), e(1, 1, 0), u), v), mez(mez(e(0, 0, 1), e(1, 0, 1), u), mez(e(0, 1, 1), e(1, 1, 1), u), v), w);
  };
  const capas = (x, y, z, n) => { let s = 0, a = 0.5; for (let i = 0; i < n; i++) { s += a * ruido(x, y, z); x = x * 2.03 + 7.1; y = y * 2.03 + 3.3; z = z * 2.03 + 5.7; a *= 0.5; } return s; };
  // Rojo: tierra con orilla suave. Verde: relieve. Azul: nubes. Transparencia: ciudades.
  const datos = new Uint8Array(ANCHO * ALTO * 4);
  for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) {
    const lat = Math.PI * (0.5 - (y + 0.5) / ALTO), lon = (2 * Math.PI * (x + 0.5)) / ANCHO - Math.PI, a = Math.cos(lat) * Math.cos(lon), b = Math.sin(lat), c = Math.cos(lat) * Math.sin(lon);
    let cerca = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) cerca += tierra[Math.min(ALTO - 1, Math.max(0, y + j)) * ANCHO + ((x + i + ANCHO) % ANCHO)] / 9;
    const remolino = 1.4 * ruido(a * 2 + 9, b * 2, c * 2), nube = capas(a * 3 + remolino, b * 5.5 + remolino, c * 3, 5), o = 4 * ((ALTO - 1 - y) * ANCHO + x);
    const poblado = Math.max(0, capas(a * 4 + 3, b * 4, c * 4, 2) - 0.3) * 2.6 * (Math.abs(lat) < 1.02 ? 1 : 0) * (cerca > 0.4 ? 1.35 - 0.5 * cerca : 0);
    datos[o] = 255 * cerca; datos[o + 1] = 255 * capas(a * 6, b * 6, c * 6, 4); datos[o + 2] = 255 * Math.min(1, Math.max(0, (nube - 0.52) * 3.4)); datos[o + 3] = 255 * Math.min(1, poblado * (azar(x, y, 3) > 0.5 ? 1 : 0.25));
  }
  mapamundi = new THREE.DataTexture(datos, ANCHO, ALTO, THREE.RGBAFormat); mapamundi.wrapS = THREE.RepeatWrapping; mapamundi.wrapT = THREE.MirroredRepeatWrapping; mapamundi.minFilter = mapamundi.magFilter = THREE.LinearFilter; mapamundi.needsUpdate = true;
  return mapamundi;
}
const lugarTierra = /* glsl */ `
  // Asoma por la orilla derecha, arriba, donde ya estaba pintada.
  vec4 tierra() {
    vec4 o = orillas(); float t = seg(), sale = smoothstep(2.0, 3.7, t) * smoothstep(0.0, 1.5, momento.z - momento.y), late = 0.0;
    for (int k = 0; k < 4; k++) if (golpes[k] > 0.0) late += (k == 3 ? 0.035 : 0.014) * exp(-3.0 * golpes[k]) * cos(golpes[k] * 11.0);
    float r = (0.15 + 0.22 * alcance) * (0.25 + 0.75 * sale) * (1.0 + late);
    return vec4(o.z + mix(-0.02, 0.17, sale), o.w - 0.30 + 0.012 * sin(time * 0.7), 0.02 + 0.16 * sale, r * smoothstep(0.0, 0.10, sale) * step(0.95, reveal) * fuerza);
  }
`;
const tierraVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${segundo}
  ${lugarTierra}
  varying vec3 vP, vN, vOjo, vSol;
  void main() {
    vec4 e = tierra(); vP = position;
    vN = normalize((modelViewMatrix * vec4(position, 0.0)).xyz); vSol = normalize((modelViewMatrix * vec4(-0.80, -0.05, 0.42, 0.0)).xyz); // el sol pintado queda a su izquierda
    vec4 v = modelViewMatrix * vec4(e.xyz + position * e.w, 1.0); vOjo = -v.xyz;
    gl_Position = e.w > 0.001 ? projectionMatrix * v : FUERA;
  }
`;
const tierraFragment = /* glsl */ `
  uniform sampler2D mundo; uniform vec4 momento;
  varying vec3 vP, vN, vOjo, vSol;
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo), s = normalize(vSol), p = normalize(vP);
    // Eje inclinado; empieza con América de frente y sigue girando.
    float inclina = 0.36; p.xy = mat2(cos(inclina), sin(inclina), -sin(inclina), cos(inclina)) * p.xy;
    float lon = atan(p.x, p.z) / 6.28318, lat = asin(clamp(p.y, -1.0, 1.0)) / 3.14159 + 0.5, gira_ = 0.125 - 0.009 * momento.y;
    vec2 u = vec2(lon + 0.24 + gira_, lat); vec4 m = textureLod(mundo, u, 0.0), alto = textureLod(mundo, u * vec2(5.0, 4.0), 0.0); float nube = textureLod(mundo, u + vec2(0.004 * momento.y, 0.0), 0.0).b, nubecita = textureLod(mundo, u * vec2(3.0, 2.0) + 0.3, 0.0).b;
    float suelo = smoothstep(0.42, 0.56, m.r + 0.35 * (alto.g - 0.47)), polo = smoothstep(0.86, 0.92, abs(lat - 0.5) * 2.0 + 0.10 * (m.g - 0.5)), seco = smoothstep(0.10, 0.0, abs(abs(lat - 0.5) - 0.13)) * smoothstep(0.35, 0.6, m.g);
    vec3 mar = mix(vec3(0.010, 0.06, 0.20), vec3(0.03, 0.22, 0.42), smoothstep(0.02, 0.45, m.r)), campo = mix(vec3(0.07, 0.20, 0.06), vec3(0.46, 0.34, 0.17), clamp(seco + 0.5 * (alto.g - 0.3), 0.0, 1.0));
    vec3 c = mix(mix(mar, campo * (0.7 + 0.8 * alto.g), suelo), vec3(0.85, 0.92, 1.0), polo);
    float dia = dot(n, s), luz = smoothstep(-0.12, 0.45, dia), cubre = clamp(nube * (0.75 + 0.5 * nubecita), 0.0, 1.0);
    c = mix(c, vec3(0.95), 0.9 * cubre) * (0.03 + 1.35 * luz);
    c += (1.0 - suelo) * (1.0 - cubre) * 0.9 * vec3(1.0, 0.85, 0.65) * pow(max(0.0, dot(reflect(-s, n), ojo)), 28.0) * luz; // brillo del sol sobre el mar
    c += vec3(1.0, 0.70, 0.32) * m.a * suelo * (1.0 - cubre) * (1.0 - smoothstep(-0.15, 0.10, dia)) * (0.9 + 0.6 * alto.g) * 1.5; // ciudades de noche
    c += vec3(1.0, 0.42, 0.16) * 0.35 * smoothstep(0.22, 0.0, abs(dia - 0.02)); // amanecer
    float canto = 1.0 - max(0.0, dot(n, ojo)); c += vec3(0.25, 0.55, 1.0) * (pow(canto, 2.6) * 1.25) * (0.22 + luz);
    gl_FragColor = vec4(c, 1.0);
  }
`;
const aireVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${segundo}
  ${lugarTierra}
  varying vec2 vU;
  void main() {
    vec4 e = tierra(); vU = position.xy * 1.36; vec4 v = modelViewMatrix * vec4(e.xyz, 1.0); float mide = e.w * length(modelViewMatrix[0].xyz);
    v.xy += position.xy * mide * 1.36; v.z -= 0.02 * mide;
    gl_Position = e.w > 0.001 ? projectionMatrix * v : FUERA;
  }
`;
const aireFragment = /* glsl */ `
  varying vec2 vU;
  void main() {
    float r = length(vU), halo = exp(-9.0 * max(0.0, r - 0.98)) * smoothstep(1.36, 1.05, r), lado = 0.35 + 0.65 * smoothstep(0.9, -0.9, vU.x);
    gl_FragColor = vec4(vec3(0.22, 0.52, 1.0) * halo * lado * 0.95, 1.0);
  }
`;

// ---------- pantallas del visor ----------
const PANTALLAS = 6;
const visorVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${conFigura}
  ${segundo}
  uniform vec3 visor;
  varying vec2 vU; varying float vId, vPrende, vGolpe;
  void main() {
    float id = float(gl_InstanceID), t = seg(), abre = smoothstep(3.0 + 0.16 * id, 4.0 + 0.16 * id, t) * (1.0 - smoothstep(10.9 + 0.12 * id, 11.9 + 0.12 * id, t)); vId = id; vU = position.xy; vGolpe = 0.0;
    for (int k = 0; k < 4; k++) if (golpes[k] > 0.0) vGolpe += exp(-3.2 * golpes[k]);
    // Sale del visor, pegado a la cabeza, y se abre en capas hacia quien mira.
    vec3 c = pegado(visor.xy); vec2 lugar = vec2(0.0), mide = vec2(0.0); float hondo = 0.0, g = 0.55 + tamano * 10.0;
    if (id < 0.5) { mide = vec2(0.235); hondo = 0.10; } else if (id < 1.5) { mide = vec2(0.185); hondo = 0.17; } else if (id < 2.5) { mide = vec2(0.135); hondo = 0.24; }
    else if (id < 3.5) { mide = vec2(0.085, 0.115); hondo = 0.30; } else { float l = id < 4.5 ? -1.0 : 1.0; mide = vec2(0.085, 0.10); lugar = vec2(l * 0.335, 0.03); hondo = 0.15; }
    vec3 p = vec3(position.xy * mide * g, 0.0); float l = id > 3.5 ? (id < 4.5 ? 1.0 : -1.0) * 0.55 : 0.0; p = vec3(p.x * cos(l), p.y, -p.x * sin(l));
    p = c + abre * (vec3(lugar * g, 0.13 + hondo * (0.5 + 0.8 * alcance)) + p * (1.0 + 0.05 * vGolpe));
    vPrende = abre * fuerza * step(0.95, reveal);
    gl_Position = vPrende > 0.01 ? projectionMatrix * modelViewMatrix * vec4(p, 1.0) : FUERA;
  }
`;
const visorFragment = /* glsl */ `
  uniform vec3 tinte; uniform vec4 golpes; uniform float time;
  varying vec2 vU; varying float vId, vPrende, vGolpe;
  float raya(float d, float g) { float w = fwidth(d); return 1.0 - smoothstep(g, g + w * 1.5, abs(d)); }
  float palo(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; float h = clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0); return length(p - a - d * h); }
  // Número de siete barras, como reloj de misión.
  float numero(vec2 p, int n) {
    float d = 9.0; bool a = n != 1, b = true, c = n != 2, e = n == 0 || n == 2, f = n == 0, m = n != 0 && n != 1; // sirve para 3, 2, 1 y 0
    if (a) { d = min(d, palo(p, vec2(-0.42, 0.72), vec2(0.42, 0.72))); d = min(d, palo(p, vec2(-0.42, -0.72), vec2(0.42, -0.72))); }
    if (b) d = min(d, palo(p, vec2(0.52, 0.62), vec2(0.52, 0.10))); if (c) d = min(d, palo(p, vec2(0.52, -0.62), vec2(0.52, -0.10)));
    if (e) d = min(d, palo(p, vec2(-0.52, -0.62), vec2(-0.52, -0.10))); if (f) d = min(d, palo(p, vec2(-0.52, 0.62), vec2(-0.52, 0.10)));
    if (m) d = min(d, palo(p, vec2(-0.42, 0.0), vec2(0.42, 0.0))); return d;
  }
  void main() {
    float r = length(vU), a = atan(vU.y, vU.x), v = 0.0; vec3 color = tinte;
    if (vId < 0.5) { // aro con graduación
      float k = a / 6.28318 * 72.0, marca = step(abs(fract(k) - 0.5), 0.09), larga = step(0.5, fract(floor(k) / 6.0 + 0.01) < 0.05 ? 1.0 : 0.0);
      v = raya(r - 0.97, 0.008) + marca * step(mix(0.90, 0.82, larga), r) * step(r, 0.955) * 0.9 + 0.5 * raya(r - 0.79, 0.003);
    } else if (vId < 1.5) { // arcos que giran
      float g = a + time * 0.9, h = a - time * 0.6; v = raya(r - 0.94, 0.028) * step(0.25, sin(g * 3.0)) + raya(r - 0.80, 0.012) * step(-0.2, sin(h * 2.0)) * 0.8;
    } else if (vId < 2.5) { // radar que barre
      float b = fract((a + time * 2.6) / 6.28318); v = raya(r - 0.96, 0.012) + 0.40 * pow(b, 4.0) * step(r, 0.95) + 0.35 * (raya(vU.x, 0.004) + raya(vU.y, 0.004)) * step(0.72, r) * step(r, 0.95);
    } else if (vId < 3.5) { // cuenta regresiva
      int n = golpes.w > 0.0 ? 0 : golpes.z > 0.0 ? 1 : golpes.y > 0.0 ? 2 : 3; if (golpes.x < 0.0) discard;
      float d = numero(vU * vec2(0.85, 0.95), n); color = mix(vec3(1.0, 0.75, 0.30), vec3(1.0, 0.30, 0.12), golpes.w > 0.0 ? 1.0 : 0.0);
      v = (1.0 - smoothstep(0.085, 0.10, d)) * 1.6 + 0.55 * exp(-9.0 * max(0.0, d - 0.08)) * smoothstep(1.0, 0.8, max(abs(vU.x), abs(vU.y)));
    } else { // lecturas: barras y pulso
      vec2 q = vU * 0.5 + 0.5; float marco = max(raya(abs(vU.x) - 0.97, 0.02), raya(abs(vU.y) - 0.97, 0.016)) * step(1.25, abs(vU.x) + abs(vU.y));
      if (vId < 4.5) { float n = floor(q.y * 7.0), largo = 0.35 + 0.5 * abs(sin(n * 2.4 + time * (0.7 + 0.2 * n))); v = marco + step(q.x, 0.08 + largo * 0.85) * step(0.08, q.x) * step(0.30, fract(q.y * 7.0)) * step(fract(q.y * 7.0), 0.72) * 0.75 * step(0.06, q.y) * step(q.y, 0.94); }
      else { float x = q.x * 9.0 - time * 3.0, f = fract(x / 3.0) * 3.0, y = 0.5 + 0.30 * exp(-40.0 * pow(f - 1.2, 2.0)) - 0.16 * exp(-60.0 * pow(f - 1.5, 2.0)) + 0.06 * exp(-12.0 * pow(f - 2.1, 2.0)); v = marco + (1.0 - smoothstep(0.02, 0.05, abs(q.y - y))) * step(0.06, q.x) * step(q.x, 0.94) + 0.14 * step(0.9, fract(q.x * 8.0)) + 0.14 * step(0.9, fract(q.y * 8.0)); }
    }
    if (max(abs(vU.x), abs(vU.y)) > 0.999) v = 0.0;
    v *= vPrende * (0.92 + 0.08 * sin(vU.y * 160.0 + time * 20.0)) * (1.0 + 0.9 * vGolpe);
    if (v < 0.01) discard;
    gl_FragColor = vec4(color * v, 1.0);
  }
`;

// ---------- cohete ----------
const caminoCohete = /* glsl */ `
  // Espera a la izquierda, despega en el golpe fuerte, sube, pasa por arriba hacia quien mira y se pierde tras la Tierra.
  float avance(float g) { return pow(clamp(g / 3.5, 0.0, 1.0), 1.75); }
  vec3 rumbo(float u) {
    vec4 o = orillas(); float m = 1.0 - u, x = o.x - 0.17;
    return m * m * m * vec3(x, o.y - 0.02, 0.10) + 3.0 * m * m * u * vec3(x, o.w + 0.62, 0.10) + 3.0 * m * u * u * vec3(o.z - 0.05, o.w + 0.62, 0.30 + 0.75 * alcance) + u * u * u * vec3(o.z + 0.30, o.w - 0.32, 0.10);
  }
  float alto() { return 0.34 + 2.2 * tamano; }
  mat3 postura(float u) {
    vec3 y = normalize(rumbo(min(1.0, u + 0.01)) - rumbo(max(0.0, u - 0.01))), x = normalize(cross(y, vec3(0.0, 0.0, 1.0)) + vec3(0.0001, 0.0, 0.0)); return mat3(x, y, cross(x, y));
  }
  float tamanoEn(float g) { return alto() * (1.0 - 0.85 * smoothstep(2.5, 3.5, g)) * step(g, 3.5); }
`;
const coheteVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${segundo}
  ${caminoCohete}
  attribute vec4 tono;
  varying vec3 vN, vOjo, vTono; varying float vFuego;
  void main() {
    float t = seg(), g = golpes.w, llega = tramo(2.4, 3.6), u = avance(g), tiembla = smoothstep(7.5, 9.8, t) * (1.0 - smoothstep(0.0, 1.0, g));
    mat3 m = postura(u) * gira(vec3(0.0, 1.0, 0.0), 0.5 + 0.35 * time + 5.0 * u); float s = tamanoEn(g) * llega;
    vec3 p = rumbo(u) + vec3(0.004 * sin(t * 71.0), 0.003 * sin(t * 93.0), 0.0) * tiembla - vec3(0.0, 0.45 * (1.0 - llega), 0.0);
    vN = normalize((modelViewMatrix * vec4(m * normal, 0.0)).xyz); vTono = tono.rgb; vFuego = (tiembla + step(0.0, g)) * smoothstep(0.45, 0.0, position.y);
    vec4 v = modelViewMatrix * vec4(p + m * position * s, 1.0); vOjo = -v.xyz;
    gl_Position = s * fuerza > 0.001 && reveal > 0.95 ? projectionMatrix * v : FUERA;
  }
`;
const coheteFragment = /* glsl */ `
  varying vec3 vN, vOjo, vTono; varying float vFuego;
  ${metal}
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo); if (dot(n, ojo) < 0.0) n = -n;
    gl_FragColor = vec4(mix(vTono * (0.45 + 0.65 * max(0.0, dot(n, normalize(vec3(0.6, 0.45, 0.6))))), pulido(vTono, n, ojo), 0.45) + vec3(1.0, 0.45, 0.12) * vFuego * 0.55 * max(0.0, 0.6 - n.y), 1.0);
  }
`;
const flamaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${segundo}
  ${caminoCohete}
  varying vec2 vU; varying float vArde;
  void main() {
    // Tres láminas cruzadas: se ve llena desde cualquier lado.
    float g = golpes.w, t = seg(), u = avance(g), prende = smoothstep(7.5, 8.2, t) * (0.35 + 0.65 * smoothstep(-0.4, 0.3, g)); mat3 m = postura(u) * gira(vec3(0.0, 1.0, 0.0), 1.0472 * float(gl_InstanceID));
    float s = tamanoEn(g), largo = (0.28 + 1.0 * smoothstep(0.0, 0.8, g)) * prende * (1.0 + 0.12 * sin(time * 61.0) + 0.08 * sin(time * 37.0)); vU = uv; vArde = prende * fuerza;
    vec3 p = rumbo(u) + m * vec3(position.x * 0.30 * s, (0.03 - (1.0 - uv.y) * largo) * s, 0.0);
    gl_Position = prende > 0.01 && s > 0.001 && reveal > 0.95 ? projectionMatrix * modelViewMatrix * vec4(p, 1.0) : FUERA;
  }
`;
const flamaFragment = /* glsl */ `
  uniform float time; varying vec2 vU; varying float vArde;
  void main() {
    float y = 1.0 - vU.y, x = abs(vU.x - 0.5) * 2.0, ancho = max(0.02, 0.50 * (1.0 - pow(y, 1.6)) + 0.08 * sin(y * 24.0 - time * 46.0) * y * (1.0 - y)), f = smoothstep(ancho, ancho * 0.25, x) * (1.0 - y * y), nudo = 0.75 + 0.35 * sin(y * 30.0 - time * 30.0);
    vec3 c = mix(vec3(1.0, 0.30, 0.05), vec3(1.0, 0.85, 0.50), smoothstep(0.2, 0.9, f)) + vec3(0.25, 0.45, 1.0) * smoothstep(0.35, 0.0, y) * f;
    gl_FragColor = vec4(c * f * nudo * 1.7 * vArde, 1.0);
  }
`;
const HUMO = 210;
const humoVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${segundo}
  ${caminoCohete}
  varying vec3 vN; varying float vLuz, vVida;
  void main() {
    float id = float(gl_InstanceID), t = seg(), a = azar(id + 0.7), b = azar(id + 1.9), c = azar(id + 3.1); vec4 o = orillas(); vec3 p; float r, x; vLuz = 0.0;
    if (id < 110.0) {
      // Nube del despegue: corre por el piso a los dos lados y por delante del cuadro.
      float nace = 7.7 + 3.0 * pow(id / 110.0, 0.8); x = t - nace; float v = x / (2.0 + 1.2 * a), lado = b < 0.30 ? -1.0 : 1.0, corre = (lado < 0.0 ? 0.32 : 1.15) * (0.25 + 0.75 * c) * (nace > 9.8 ? 1.0 : 0.35);
      vVida = clamp(v, 0.0, 1.0); float va = 1.0 - pow(1.0 - vVida, 2.2);
      p = vec3(o.x - 0.17 + lado * corre * va, o.y - 0.05 + 0.10 * a * va + 0.04 * sin(id), 0.08 + 0.32 * azar(id + 5.3) * va); r = (0.035 + 0.075 * a) * smoothstep(0.0, 0.25, vVida) * (1.0 - smoothstep(0.6, 1.0, vVida));
      vLuz = exp(-3.0 * length(p.xy - vec2(o.x - 0.17, o.y))) * (1.0 - smoothstep(0.0, 1.6, golpes.w)) * smoothstep(7.5, 8.2, t);
    } else {
      // Estela: se queda donde pasó el cohete y se esponja.
      float n = (id - 110.0) / 100.0, nace = 0.15 + 3.0 * n; x = golpes.w - nace; vVida = clamp(x / (1.5 + 0.7 * a), 0.0, 1.0); float u = avance(nace);
      p = rumbo(u) - 0.05 * postura(u)[1] + 0.05 * vVida * (vec3(a, b, c) - 0.5) - vec3(0.0, 0.04 * vVida, 0.0); r = (0.014 + 0.036 * vVida) * (0.7 + 0.6 * b) * smoothstep(0.0, 0.05, vVida) * (1.0 - smoothstep(0.55, 1.0, vVida)); vLuz = exp(-7.0 * max(0.0, x));
    }
    vN = normalize((modelViewMatrix * vec4(normalize(position), 0.0)).xyz); vec3 q = position * (1.0 + 0.10 * sin(position.x * 4.0 + id) * sin(position.y * 4.0 + id * 2.0));
    gl_Position = x > 0.0 && r > 0.0008 && fuerza > 0.01 && reveal > 0.95 ? projectionMatrix * modelViewMatrix * vec4(p + q * r, 1.0) : FUERA;
  }
`;
const humoFragment = /* glsl */ `
  varying vec3 vN; varying float vLuz, vVida;
  void main() {
    vec3 n = normalize(vN); float luz = 0.5 + 0.5 * dot(n, normalize(vec3(0.6, 0.6, 0.4)));
    vec3 c = mix(vec3(0.20, 0.26, 0.40), vec3(0.93, 0.95, 1.0), luz) + vec3(1.0, 0.45, 0.12) * vLuz * (0.9 - 0.4 * n.y);
    gl_FragColor = vec4(c, 1.0);
  }
`;

// ---------- estación y satélite ----------
const estacionVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${segundo}
  attribute vec4 tono; // color, y si es panel solar
  varying vec3 vN, vOjo, vTono, vP; varying float vPanel, vFoco;
  void main() {
    // La estación cruza por arriba, de derecha a izquierda; el satélite chico, por abajo y al revés. Siempre delante de la pared.
    float id = float(gl_InstanceID), t = momento.y; vec4 o = orillas(); vec2 c = 0.5 * vec2(o.x + o.z, o.y + o.w), radio = 0.5 * (o.zw - o.xy) + vec2(0.24, 0.10);
    float a = id < 0.5 ? mix(0.95, 2.75, smoothstep(0.0, momento.z, t)) : mix(4.35, 5.85, smoothstep(0.0, momento.z, t)); vec3 p = vec3(c + radio * vec2(cos(a), sin(a)), id < 0.5 ? 0.22 : 0.36 + 0.10 * sin(t));
    p.y += 0.015 * sin(time * 0.9 + id * 3.0); float s = (id < 0.5 ? 0.085 + 0.75 * tamano : 0.05 + 0.35 * tamano) * smoothstep(0.0, 0.9, t) * seRecoge() * fuerza;
    mat3 m = gira(vec3(0.0, 0.0, 1.0), id < 0.5 ? 0.25 + 0.15 * sin(time * 0.4) : -0.5) * gira(vec3(1.0, 0.0, 0.0), 0.75 + 0.15 * sin(time * 0.6)) * gira(vec3(0.0, 1.0, 0.0), 0.35 * sin(time * 0.5 + id * 2.0));
    vP = position; vPanel = tono.a; vTono = tono.rgb; vN = normalize((modelViewMatrix * vec4(m * normal, 0.0)).xyz); vFoco = 0.0; for (int k = 0; k < 4; k++) if (golpes[k] > 0.0) vFoco += exp(-4.0 * golpes[k]);
    vec4 v = modelViewMatrix * vec4(p + m * position * s, 1.0); vOjo = -v.xyz;
    gl_Position = s > 0.001 && reveal > 0.95 ? projectionMatrix * v : FUERA;
  }
`;
const estacionFragment = /* glsl */ `
  varying vec3 vN, vOjo, vTono, vP; varying float vPanel, vFoco;
  ${metal}
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo); if (dot(n, ojo) < 0.0) n = -n;
    vec3 tono = vTono; float celda = 1.0; if (vPanel > 0.5) { vec2 q = fract(vP.xz * vec2(9.0, 9.0)); celda = step(0.10, q.x) * step(0.10, q.y); tono = mix(vec3(0.75, 0.62, 0.35), vTono, celda); }
    vec3 c = pulido(tono, n, ojo) + vec3(1.0, 0.65, 0.35) * vFoco * vPanel * 0.5;
    gl_FragColor = vec4(c, 1.0);
  }
`;

// ---------- formas ----------
const tornear = (perfil, color, lados = 20) => ({ forma: new THREE.LatheGeometry(perfil.map(([x, y]) => new THREE.Vector2(x, y)), lados), color });
function cohete() {
  const blanco = [0.93, 0.94, 0.97], rojo = [0.92, 0.20, 0.10], oscuro = [0.10, 0.11, 0.15], plata = [0.62, 0.66, 0.74], vidrio = [0.20, 0.62, 0.95];
  const partes = [
    tornear([[0.085, 0.10], [0.115, 0.26], [0.125, 0.44], [0.115, 0.62], [0.097, 0.74]], blanco), tornear([[0.098, 0.735], [0.075, 0.84], [0.040, 0.94], [0.0, 1.0]], rojo),
    tornear([[0.117, 0.285], [0.123, 0.29], [0.127, 0.34], [0.121, 0.345]], rojo), tornear([[0.0, 0.095], [0.088, 0.10], [0.088, 0.12]], oscuro), tornear([[0.040, 0.10], [0.050, 0.05], [0.072, 0.0], [0.060, 0.0], [0.030, 0.09]], plata),
  ];
  for (let k = 0; k < 2; k++) {
    // Una ventana por cada lado, para que siempre se vea alguna mientras gira.
    const aro = new THREE.TorusGeometry(0.038, 0.010, 8, 20), cristal = new THREE.CircleGeometry(0.036, 20); for (const g of [aro, cristal]) { g.translate(0, 0.58, 0.119); g.rotateY(Math.PI * k); }
    partes.push({ forma: aro, color: plata }, { forma: cristal, color: vidrio });
  }
  for (let k = 0; k < 3; k++) {
    const f = new THREE.Shape(); f.moveTo(0.085, 0.36); f.quadraticCurveTo(0.20, 0.26, 0.215, -0.02); f.quadraticCurveTo(0.15, 0.08, 0.080, 0.11); f.closePath();
    const aleta = new THREE.ExtrudeGeometry(f, { depth: 0.022, bevelEnabled: false, curveSegments: 8 }); aleta.translate(0, 0, -0.011); aleta.rotateY((2 * Math.PI * k) / 3 + 0.5); partes.push({ forma: aleta, color: rojo });
  }
  return juntar(partes.map(({ forma, color }) => [forma, color.length > 3 ? color : [...color, 0]]));
}
function estacion() {
  const plata = [0.80, 0.82, 0.88, 0], oro = [0.95, 0.70, 0.28, 0], azul = [0.06, 0.16, 0.42, 1], partes = [];
  const caja = (x, y, z, ax, ay, az, color) => { const g = new THREE.BoxGeometry(ax, ay, az); g.translate(x, y, z); partes.push({ forma: g, color }); }, tubo = (x, z, r, largo, acostado, color) => { const g = new THREE.CylinderGeometry(r, r, largo, 14); g.rotateX(Math.PI / 2); if (acostado) g.rotateY(Math.PI / 2); g.translate(x, 0, z); partes.push({ forma: g, color }); };
  caja(0, 0.10, 0, 2.3, 0.05, 0.05, plata); tubo(0, 0, 0.13, 1.0, false, plata); tubo(0, 0.28, 0.10, 0.7, true, plata); tubo(0, -0.55, 0.09, 0.16, false, oro);
  for (const x of [-1.05, -0.62, 0.62, 1.05]) for (const z of [-0.42, 0.42]) caja(x, 0.10, z, 0.33, 0.014, 0.70, azul);
  const plato = new THREE.SphereGeometry(0.16, 14, 6, 0, 6.2832, 0, 0.9); plato.rotateX(Math.PI); plato.translate(0, 0.34, 0.1); partes.push({ forma: plato, color: plata });
  return juntar(partes.map(({ forma, color }) => [forma, color.length > 3 ? color : [...color, 0]]));
}

export function crearOrbita({ material, comun, propios, codigo }) {
  const vec4 = (...v) => ({ value: new THREE.Vector4(...v) }), suma = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
  const suyos = { ...propios, momento: vec4(0, 0, 1, 0), golpes: vec4(-1, -1, -1, -1), boca: { value: new THREE.Vector3() } };
  const malla = (forma, vertice, fragmento, opciones = {}, extra = {}) => {
    const g = new THREE.InstancedBufferGeometry(); g.index = forma.index; for (const n in forma.attributes) g.setAttribute(n, forma.attributes[n]);
    const m = new THREE.Mesh(g, material(vertice(comun), fragmento, opciones, { ...suyos, ...extra })); m.frustumCulled = false; if (opciones === suma && vertice !== aireVertex) m.renderOrder = 3; return m; // la luz se pinta después de la figura, o ella la taparía
  };
  const con = (madre, hija, cuantas) => { hija.geometry.instanceCount = cuantas; madre.add(hija); return madre; };
  if (codigo === 72) return con(malla(new THREE.SphereGeometry(1, 48, 32), tierraVertex, tierraFragment, {}, { mundo: { value: hacerMapamundi() } }), malla(new THREE.PlaneGeometry(2, 2), aireVertex, aireFragment, suma), 1);
  if (codigo === 73) return malla(new THREE.PlaneGeometry(2, 2), visorVertex, visorFragment, suma, { visor: { value: new THREE.Vector3(0.5, 0.8, 0) }, pose: vec4(0, 0, 0, 0), andar: vec4(0, 0, 1, 1), base0: vec4(0, 0, 0, 0) });
  if (codigo === 74) return con(con(malla(cohete(), coheteVertex, coheteFragment, { side: THREE.DoubleSide }), malla(new THREE.SphereGeometry(1, 14, 10), humoVertex, humoFragment), HUMO), malla(new THREE.PlaneGeometry(2, 1, 1, 6), flamaVertex, flamaFragment, suma), 3);
  return malla(estacion(), estacionVertex, estacionFragment, { side: THREE.DoubleSide });
}
export { PANTALLAS };
