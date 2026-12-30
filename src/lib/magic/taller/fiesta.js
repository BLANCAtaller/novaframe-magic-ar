// Lo que baila con la música: una bomba de chicle que se infla y truena, notas que salen volando y un
// ecualizador alrededor del cuadro. Todo va al mismo compás que el sonido, que el motor avisa barra por barra.
import * as THREE from "three";

export const COMPAS = 1.6; // golpes por segundo; el sonido toca a la misma velocidad
export const TRUENA = 0.5; // en qué parte de su horario revienta la bomba

const base = (comun) => /* glsl */ `
  ${comun}
  uniform float fuerza, alcance, ritmo, tamano;
  uniform vec3 tinte;
  uniform vec4 centro, goma; // goma: radio, segundos desde que tronó (negativo si no), cuánto dura lo de después, qué tan inflada
  float azar(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  float golpe(float t) { return exp(-4.5 * fract(t * ${COMPAS.toFixed(2)})); }
`;
const brilloso = /* glsl */ `
  uniform sampler2D map;
  uniform vec4 frame;
  uniform float time;
  varying vec3 vNormal2, vOjo, vTono;
  varying float vFina;
  // Plástico brillante: refleja una ventana, una tira de luz y los colores de la propia obra.
  vec4 chicle() {
    vec3 n = normalize(vNormal2), ojo = normalize(vOjo), r = reflect(-ojo, n);
    float canto = pow(1.0 - max(0.0, dot(n, ojo)), 2.2), sol = 0.5 + 0.5 * dot(n, normalize(vec3(0.45, 0.75, 0.5)));
    vec3 obra = texture2D(map, frame.xy + clamp(vec2(0.5 - r.x * 0.42, 0.5 + r.y * 0.42), 0.02, 0.98) * frame.zw).rgb;
    vec3 color = mix(vTono * vec3(0.42, 0.24, 0.5), vTono, smoothstep(0.1, 0.75, sol)) + vTono * vFina * 0.18;
    color = mix(color, obra * 1.25 + 0.1, (0.16 + 0.42 * canto));
    color += vec3(0.10, 0.62, 0.72) * pow(max(0.0, dot(n, normalize(vec3(-0.85, -0.35, 0.25)))), 3.0) * 0.75;
    vec2 v = vec2(r.x - 0.42, r.y - 0.55) / (1.0 + 0.35 * r.z);
    float ventana = smoothstep(0.19, 0.16, abs(v.x + 0.12 * v.y)) * smoothstep(0.23, 0.2, abs(v.y)) * smoothstep(0.008, 0.02, abs(v.x + 0.12 * v.y)) * smoothstep(0.008, 0.02, abs(v.y));
    float tira = smoothstep(0.05, 0.0, abs(r.x + 0.72 + 0.1 * r.y)) * smoothstep(0.6, 0.2, abs(r.y));
    float luz = max(ventana * 0.92, tira * 0.55) * step(0.0, r.z + 0.6);
    color = mix(color, vec3(1.0, 0.97, 0.99), luz);
    // Al inflarse la goma se adelgaza en medio y deja ver lo de atrás.
    return vec4(color, clamp(mix(1.0, 0.76 + 0.24 * smoothstep(0.0, 0.55, canto), vFina) + luz, 0.0, 1.0));
  }
`;

const bombaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  varying vec3 vNormal2, vOjo, vTono;
  varying float vFina;
  void main() {
    float r = goma.x, tiembla = 0.007 * (0.4 + goma.w) * (1.0 + 2.0 * golpe(time));
    vec3 p = position;
    p *= 1.0 + tiembla * (sin(p.y * 4.0 + time * 5.0) + 0.7 * sin(p.x * 5.0 - time * 4.1));
    // Sale de la boca: junto a los labios se angosta, como goma estirada.
    float cuello = smoothstep(-0.35, -1.0, p.z);
    p.xy *= 1.0 - 0.55 * cuello * goma.w;
    float plana = smoothstep(0.0, 0.12, goma.w) * 0.94 + 0.06;
    vec3 lugar = enCuadro(centro.xy) + vec3(p.xy * r, 0.006 + (p.z + 0.93) * r * plana);
    vNormal2 = normalize((modelViewMatrix * vec4(normalize(position * vec3(1.0, 1.0, plana)), 0.0)).xyz);
    vTono = tinte; vFina = smoothstep(0.15, 1.0, goma.w);
    vec4 vista = modelViewMatrix * vec4(lugar, 1.0);
    vOjo = -vista.xyz;
    gl_Position = goma.x > 0.0 ? projectionMatrix * vista : vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
// Lo que queda al tronar: gotas pegajosas que salen disparadas y bolas de chicle que se quedan bailando.
const pedazoVertex = (comun) => /* glsl */ `
  ${base(comun)}
  attribute vec4 seed;
  varying vec3 vNormal2, vOjo, vTono;
  varying float vFina;
  void main() {
    float id = float(gl_InstanceID), t = goma.y, a = seed.x * 6.283185, sube = seed.y * 2.0 - 1.0;
    float grande = 0.14 + 0.5 * alcance;
    vec3 boca = enCuadro(centro.xy) + vec3(0.0, 0.0, grande * 0.8), d = normalize(vec3(cos(a), sin(a) * 1.1, sube * 0.75 + 0.35)), n = position, lugar;
    float r;
    if (id < 14.0) {
      float g = id / 14.0 * 6.283185 + time * (0.32 + 0.1 * seed.w), lejos = 0.10 + 0.16 * seed.w, llega = 1.0 - exp(-2.6 * max(0.0, t));
      vec3 baila = vec3(cos(g) * (0.5 + lejos), sin(g) * (0.5 * aspect * 0.86 + lejos * 0.6), 0.14 + 0.42 * alcance * (0.5 + 0.5 * sin(g * 2.0 + id)));
      float salto = abs(sin(3.14159 * (time * ${COMPAS.toFixed(2)} + 0.5 * mod(id, 2.0)))), aplasta = 0.16 * (1.0 - smoothstep(0.0, 0.35, salto));
      baila.y += 0.07 * salto;
      lugar = mix(boca, baila, llega);
      r = tamano * (0.7 + 1.1 * seed.y) * smoothstep(0.0, 0.35, t) * smoothstep(goma.z, goma.z - 0.9, t);
      n *= vec3(1.0 + aplasta, 1.0 - aplasta, 1.0 + aplasta);
      vTono = mod(id, 3.0) < 0.5 ? vec3(0.10, 0.72, 0.80) : mod(id, 3.0) < 1.5 ? tinte : vec3(1.0, 0.72, 0.86);
    } else {
      float v = (1.2 + 2.6 * seed.w) * alcance, viaje = v * (1.0 - exp(-2.4 * max(0.0, t))) / 2.4;
      lugar = boca + d * (grande * 0.9 + viaje) + vec3(0.0, -0.55 * t * t, 0.0);
      // Mientras vuela rápido se estira como hilo de goma.
      float hilo = 1.0 + 5.0 * exp(-4.5 * max(0.0, t));
      n = n + d * dot(n, d) * (hilo - 1.0);
      r = tamano * (0.12 + 0.42 * seed.z * seed.z) * smoothstep(1.9, 0.9, t) * step(0.0, t);
      vTono = mix(tinte, vec3(1.0, 0.75, 0.88), 0.5 * seed.z);
    }
    vNormal2 = normalize((modelViewMatrix * vec4(position, 0.0)).xyz);
    vFina = 0.0;
    vec4 vista = modelViewMatrix * vec4(lugar + n * r, 1.0);
    vOjo = -vista.xyz;
    gl_Position = t > 0.0 && r > 0.0 ? projectionMatrix * vista : vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
// El estallido de historieta: una estrella de picos con puntos de imprenta y una onda que se abre.
const estallidoVertex = (comun) => /* glsl */ `
  ${base(comun)}
  varying vec2 vPunto;
  varying float vHace;
  void main() {
    vHace = goma.y;
    vPunto = position.xy * 2.0;
    vec4 vista = modelViewMatrix * vec4(enCuadro(centro.xy) + vec3(0.0, 0.0, 0.12 + 0.42 * alcance * 0.5), 1.0);
    vista.xy += position.xy * 2.0 * (0.5 + 0.75 * alcance) * length(modelViewMatrix[0].xyz);
    gl_Position = vHace > 0.0 && vHace < 0.9 ? projectionMatrix * vista : vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
const estallidoFragment = /* glsl */ `
  uniform vec3 tinte;
  varying vec2 vPunto;
  varying float vHace;
  float picos(vec2 p, float n, float giro) { float a = atan(p.y, p.x) + giro, k = abs(fract(a / 6.283185 * n) - 0.5) * 2.0, m = 0.75 + 0.25 * sin(floor(a / 6.283185 * n) * 2.4); return length(p) / mix(0.52, m, k * k); }
  void main() {
    float crece = 1.0 - exp(-11.0 * vHace), va = 1.0 - smoothstep(0.28, 0.6, vHace), r = length(vPunto);
    vec2 p = vPunto / (0.25 + 0.75 * crece);
    float a = picos(p, 14.0, 0.0), b = picos(p * 1.35, 14.0, 0.06);
    float puntos = smoothstep(0.42, 0.36, length(fract(p * 13.0) - 0.5) / (0.45 + 0.8 * a));
    vec3 color = mix(tinte, vec3(1.0, 0.86, 0.25), puntos * 0.9);
    color = mix(color, vec3(1.0, 0.98, 0.95), step(b, 0.92));
    color = mix(vec3(0.05, 0.02, 0.09), color, smoothstep(1.0, 0.955, a));
    float hueco = smoothstep(vHace * 2.6 - 0.45, vHace * 2.6 - 0.25, a), alfa = step(a, 1.0) * va * hueco;
    float onda = exp(-pow((r - vHace * 1.5) * 26.0, 2.0)) * (1.0 - smoothstep(0.3, 0.7, vHace));
    gl_FragColor = vec4(mix(color, vec3(1.0), onda * (1.0 - alfa)), max(alfa, onda * 0.85));
    if (gl_FragColor.a < 0.01) discard;
  }
`;

const notaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  attribute vec4 seed;
  varying vec2 vPunto;
  varying float vAlfa, vDoble;
  varying vec3 vTono;
  void main() {
    float v = fract(seed.z + time * ritmo * 0.9), lado = seed.x < 0.5 ? -1.0 : 1.0;
    vec3 lugar = enCuadro(seed.xy);
    lugar.x += lado * (0.10 + 0.75 * alcance * seed.w) * pow(v, 0.7) + 0.035 * sin(time * 2.1 + seed.w * 40.0) * v;
    lugar.y += (-0.12 + 1.25 * alcance * azar(seed.w)) * v * v + 0.02 * golpe(time);
    lugar.z += 0.03 + 0.62 * alcance * v * (0.3 + 0.7 * azar(seed.w + 3.0));
    float giro = 0.32 * sin(3.14159 * time * ${COMPAS.toFixed(2)} + seed.w * 6.0), c = cos(giro), s = sin(giro);
    float t = tamano * (1.1 + 1.3 * azar(seed.w + 7.0)) * smoothstep(0.0, 0.14, v) * (1.0 + 0.22 * golpe(time)) * fuerza;
    vPunto = position.xy * 2.0; vDoble = step(0.5, azar(seed.w + 11.0));
    float h = azar(seed.w + 19.0);
    vTono = h < 0.4 ? tinte : h < 0.75 ? vec3(0.16, 0.85, 0.93) : h < 0.9 ? vec3(1.0, 0.86, 0.3) : vec3(1.0);
    vAlfa = smoothstep(0.0, 0.1, v) * smoothstep(1.0, 0.78, v) * smoothstep(0.8, 1.0, reveal);
    vec4 vista = modelViewMatrix * vec4(lugar, 1.0);
    vista.xy += vec2(c * position.x - s * position.y, s * position.x + c * position.y) * 2.0 * t * length(modelViewMatrix[0].xyz);
    gl_Position = projectionMatrix * vista;
  }
`;
const notaFragment = /* glsl */ `
  varying vec2 vPunto;
  varying float vAlfa, vDoble;
  varying vec3 vTono;
  float cabeza(vec2 p) { p = vec2(0.92 * p.x + 0.39 * p.y, -0.39 * p.x + 0.92 * p.y); return (length(p * vec2(1.0, 1.35)) - 0.2); }
  float barra(vec2 p, vec2 a, vec2 b, float g) { vec2 d = abs(p - (a + b) * 0.5) - (b - a) * 0.5; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - g; }
  float corchea(vec2 p) {
    if (vDoble > 0.5) {
      float d = min(cabeza(p - vec2(-0.42, -0.5)), cabeza(p - vec2(0.34, -0.38)));
      d = min(d, min(barra(p, vec2(-0.27, -0.45), vec2(-0.24, 0.48), 0.02), barra(p, vec2(0.49, -0.33), vec2(0.52, 0.6), 0.02)));
      return min(d, barra(p - vec2(0.0, (p.x + 0.25) * 0.16), vec2(-0.27, 0.36), vec2(0.52, 0.5), 0.02));
    }
    float d = min(cabeza(p - vec2(-0.16, -0.5)), barra(p, vec2(0.0, -0.45), vec2(0.03, 0.62), 0.02));
    float x = clamp((p.x - 0.02) / 0.4, 0.0, 1.0), y = 0.55 - 0.62 * pow(x, 0.75);
    return min(d, max(abs(p.y - y) - 0.13 * (1.0 - 0.85 * x), max(-p.x + 0.0, p.x - 0.42)));
  }
  void main() {
    float d = corchea(vPunto), dentro = smoothstep(0.012, -0.012, d), borde = smoothstep(0.075, 0.05, d), halo = 0.42 * exp(-max(0.0, d) * 9.0);
    // Relieve de juguete: claro arriba, oscuro abajo.
    float luz = clamp(0.5 + 6.0 * (corchea(vPunto - vec2(0.02, 0.035)) - d), 0.0, 1.0);
    vec3 color = mix(vec3(0.06, 0.02, 0.12), vTono * (0.55 + 0.6 * luz) + 0.35 * smoothstep(0.65, 1.0, luz), dentro);
    color = mix(vTono, color, borde);
    float alfa = max(borde, halo) * vAlfa * smoothstep(1.0, 0.85, length(vPunto) * 0.98);
    if (alfa < 0.01) discard;
    gl_FragColor = vec4(color, alfa);
  }
`;

const barraVertex = (comun) => /* glsl */ `
  ${base(comun)}
  attribute vec4 seed;
  uniform float cuantasBarras;
  varying vec3 vCaja, vNormal2;
  varying float vLargo, vNivel;
  void main() {
    // Recorren el marco desde abajo al centro, iguales de los dos lados.
    float id = float(gl_InstanceID), mitad = 1.0 + aspect, s = (floor(id * 0.5) + 0.5) / (cuantasBarras * 0.5), lado = mod(id, 2.0) < 0.5 ? -1.0 : 1.0, d = s * mitad;
    vec2 p, n, va;
    if (d < 0.5) { p = vec2(d, -0.5 * aspect); n = vec2(0.0, -1.0); va = vec2(1.0, 0.0); }
    else if (d < 0.5 + aspect) { p = vec2(0.5, d - 0.5 - 0.5 * aspect); n = vec2(1.0, 0.0); va = vec2(0.0, 1.0); }
    else { p = vec2(0.5 - (d - 0.5 - aspect), 0.5 * aspect); n = vec2(0.0, 1.0); va = vec2(-1.0, 0.0); }
    p.x *= lado; n.x *= lado; va.x *= lado;
    float k = floor(id * 0.5), h = azar(k * 1.7 + 2.0), voz = 0.5 + 0.5 * sin(k * 0.55 + time * 2.3) * sin(k * 0.21 - time * 1.1);
    float nivel = 0.12 + 0.34 * voz * (0.6 + 0.4 * sin(time * (7.0 + 5.0 * h) + h * 30.0)) + (0.25 + 0.4 * h) * golpe(time) * (0.55 + 0.45 * voz);
    vNivel = nivel * fuerza * smoothstep(0.8, 1.0, reveal);
    vLargo = 0.01 + 0.42 * alcance * vNivel;
    vec3 sale = normalize(vec3(n, 0.5)), ancho = vec3(va, 0.0), grueso = cross(sale, ancho);
    float g = mitad / (cuantasBarras * 0.5) * (0.35 + 0.45 * tamano * 14.0);
    vCaja = vec3(position.x, position.y + 0.5, position.z);
    vec3 lugar = vec3(p, 0.004) + vec3(n, 0.0) * 0.012 + ancho * position.x * g + sale * vCaja.y * vLargo + grueso * position.z * g;
    vNormal2 = normal;
    gl_Position = vNivel > 0.004 ? projectionMatrix * modelViewMatrix * vec4(lugar, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
const barraFragment = /* glsl */ `
  uniform vec3 tinte;
  varying vec3 vCaja, vNormal2;
  varying float vLargo, vNivel;
  void main() {
    // Cuadritos de luz, como un ecualizador de estéreo.
    float alto = vCaja.y * vLargo, cuadro = fract(alto / 0.017);
    if (cuadro > 0.74 && vCaja.y < 0.985) discard;
    float x = clamp(alto / 0.2, 0.0, 1.0);
    vec3 color = mix(vec3(0.05, 0.85, 0.92), tinte, smoothstep(0.1, 0.55, x));
    color = mix(color, vec3(1.0, 0.85, 0.3), smoothstep(0.65, 1.0, x));
    float cara = abs(vNormal2.z) > 0.5 ? 1.0 : abs(vNormal2.y) > 0.5 ? 1.15 : 0.62;
    gl_FragColor = vec4(color * cara * (0.8 + 0.5 * vNivel) + 0.22 * smoothstep(0.5, 0.1, abs(vCaja.x)) * cara, 1.0);
  }
`;

const instanciada = (forma, semillas) => {
  const g = new THREE.InstancedBufferGeometry();
  g.index = forma.index;
  for (const n of ["position", "normal", "uv"]) g.setAttribute(n, forma.attributes[n]);
  g.setAttribute("seed", new THREE.InstancedBufferAttribute(semillas, 4));
  return g;
};

export function crearFiesta({ material, comun, propios, codigo, semillas }) {
  const suyos = { ...propios, centro: { value: new THREE.Vector4(0.5, 0.5, 0.1, 0) }, goma: { value: new THREE.Vector4(0, -1, 1, 0) }, cuantasBarras: { value: 1 } };
  if (codigo === 38) {
    const malla = new THREE.Mesh(instanciada(new THREE.PlaneGeometry(1, 1), semillas), material(notaVertex(comun), notaFragment, { transparent: true, depthWrite: false }, suyos));
    malla.renderOrder = 3;
    return malla;
  }
  if (codigo === 39) return new THREE.Mesh(instanciada(new THREE.BoxGeometry(1, 1, 1), semillas), material(barraVertex(comun), barraFragment, {}, suyos));
  const pinta = `${brilloso} void main() { gl_FragColor = chicle(); }`;
  const pedazos = new THREE.Mesh(instanciada(new THREE.SphereGeometry(1, 22, 16), semillas), material(pedazoVertex(comun), pinta, {}, suyos));
  const estallido = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material(estallidoVertex(comun), estallidoFragment, { transparent: true, depthWrite: false, depthTest: false }, suyos));
  const bomba = new THREE.Mesh(new THREE.SphereGeometry(1, 72, 54), material(bombaVertex(comun), pinta, { transparent: true }, suyos));
  estallido.renderOrder = 3; bomba.renderOrder = 4;
  for (const m of [estallido, bomba]) { m.frustumCulled = false; pedazos.add(m); }
  return pedazos;
}

// Cómo va la bomba en este momento de su horario (0 a 1): tres soplidos, con un respiro entre uno y otro.
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const inflada = (a) => 0.2 * suave(0.02, 0.13, a) + 0.3 * suave(0.18, 0.29, a) + 0.5 * suave(0.335, TRUENA - 0.01, a) - 0.04 * suave(0.12, 0.18, a) * (1 - suave(0.18, 0.24, a)) - 0.05 * suave(0.28, 0.335, a) * (1 - suave(0.335, 0.38, a));
