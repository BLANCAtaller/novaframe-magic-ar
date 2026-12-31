// La hora del baño: espuma que se desborda del cuadro, pompas de jabón con el retrato adentro, una flota de patitos
// de hule y anillos de humo (unos con forma de corazón) que salen del puro. La espuma se pinta con los tonos de la obra.
import * as THREE from "three";
import { base, conFigura, juntar } from "./lujo.js";

const escena = (brasa = "vec2(0.712, 0.722)") => /* glsl */ `
  float seg() { return golpes.x + 5.0; }
  float sacude() { float s = 0.0; for (int k = 0; k < 4; k++) if (golpes[k] > 0.0) s += (k == 3 ? 1.0 : 0.45) * exp(-(k == 3 ? 1.3 : 2.8) * golpes[k]); return s; }
  float sube() { return smoothstep(0.2, 3.6, momento.y) * smoothstep(0.0, 1.3, momento.z - momento.y) * step(0.95, reveal); }
  const vec2 CORONILLA = vec2(0.420, 0.845), BRASA = ${brasa};
  // Brinco con rebote cuando toca golpe.
  float brinca(float retraso, float alto) { float s = 0.0; for (int k = 0; k < 4; k++) { float g = golpes[k] - retraso; if (g > 0.0) s += (k == 3 ? 1.0 : 0.42) * alto * abs(sin(g * 5.2)) * exp(-1.9 * g); } return s; }
`;
const ruido = /* glsl */ `
  float az2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float gr2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(az2(i), az2(i + vec2(1, 0)), f.x), mix(az2(i + vec2(0, 1)), az2(i + vec2(1, 1)), f.x), f.y); }
  float fb2(vec2 p) { return 0.55 * gr2(p) + 0.29 * gr2(p * 2.1 + 3.7) + 0.16 * gr2(p * 4.3 + 9.1); }
`;

// ---------- espuma ----------
const ORILLA = 64, FRENTE = 150, LADOS = 64, SALPICA = 90, GORRO = 26, BOLAS = ORILLA + FRENTE + LADOS + SALPICA + GORRO;
const espumaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${conFigura}
  ${escena()}
  varying vec2 vU; varying float vId, vHondo, vLuz;
  void main() {
    float id = float(gl_InstanceID), a1 = azar(id + 0.4), a2 = azar(id + 1.9), a3 = azar(id + 3.3), s = sube(), mide = 0.0, k = id; vec4 o = orillas(); float ancho = o.z - o.x; vec3 p = vec3(0.0); vHondo = 0.0;
    float respira = 0.010 * sin(time * 1.3 + id * 1.7), salto = sacude();
    if (k < ${ORILLA.toFixed(1)}) {
      // Pegada a la panza: esconde dónde termina la figura cuando sale.
      float x = mix(0.325, 0.90, (k + a1) / ${ORILLA.toFixed(1)}), y = 0.232 - 0.055 * a2 + 0.030 * smoothstep(0.10, 0.0, abs(x - 0.72)) - 0.045 * smoothstep(0.80, 0.92, x);
      p = pegado(vec2(x, y)) + vec3(0.0, respira + 0.02 * salto * a3, 0.012 + 0.10 * a2 * s); mide = (0.022 + 0.034 * a3) * s; vHondo = 0.35 * a2;
    } else if ((k -= ${ORILLA.toFixed(1)}) < ${FRENTE.toFixed(1)}) {
      // Se desborda por enfrente: nace en la tina, pasa sobre la orilla de abajo y cuelga.
      float u = (floor(k / 5.0) + 0.5 + 0.9 * (a1 - 0.5)) / ${(FRENTE / 5).toFixed(1)}, v = (mod(k, 5.0) + a2) / 5.0, x = mix(-0.10, 1.10, u), lobulo = 0.5 + 0.5 * sin(u * 17.0 + 1.3) * sin(u * 7.0 + 0.4), pata = smoothstep(0.13, 0.05, abs(x - 0.24));
      float baja = mix(0.13 - 0.12 * pata, -(0.05 + 0.17 * lobulo) * (0.5 + alcance), v * v) - 0.05 * salto * v * lobulo, sale = sin(3.14159 * min(1.0, 0.18 + 0.60 * v));
      p = vec3(o.x + ancho * x, o.y + (o.w - o.y) * baja * mix(0.35, 1.0, s) + respira, 0.02 + (0.10 + 0.40 * alcance) * sale * s + 0.05 * a3); mide = (0.036 + 0.062 * a3 * (0.6 + tamano)) * s; vHondo = 0.55 * v;
    } else if ((k -= ${FRENTE.toFixed(1)}) < ${LADOS.toFixed(1)}) {
      float lado = mod(k, 2.0) < 0.5 ? -1.0 : 1.0, v = (floor(k / 2.0) + a1) / ${(LADOS / 2).toFixed(1)}, alto = lado < 0.0 ? 0.30 : 0.38;
      p = vec3(lado < 0.0 ? o.x : o.z, o.y + (o.w - o.y) * mix(-0.16, alto, v) + respira, 0.03 + 0.26 * alcance * a2 * s); p.x += lado * (0.02 + 0.10 * a3 * (1.0 - v)) * s; mide = (0.030 + 0.055 * a2 * (1.0 - 0.5 * v)) * s * smoothstep(0.0, 0.35, s * 1.3 - v * 0.9); vHondo = 0.45 * (1.0 - v);
    } else if ((k -= ${LADOS.toFixed(1)}) < ${SALPICA.toFixed(1)}) {
      // Copos que saltan en cada golpe; en el fuerte vuelan más, y más lejos.
      int g = turno(k); float t = golpes[g] - 0.10 * a3, f = g == 3 ? 1.0 : 0.62, ang = 3.14159 * (0.12 + 0.76 * a1); vec3 v = vec3(cos(ang) * 0.55, 0.62 + 0.55 * a2, 0.25 + 0.85 * a3 * alcance) * f;
      p = vec3(o.x + ancho * (0.12 + 0.76 * azar(k + 7.0)), o.y + (o.w - o.y) * 0.12, 0.16) + v * t + vec3(0.02 * sin(t * 5.0 + k), -0.62 * t * t, 0.0); mide = t > 0.0 ? (0.007 + 0.017 * a2 * a2) * smoothstep(0.0, 0.1, t) * smoothstep(2.1, 1.5, t) * step(0.01, s) : 0.0;
    } else {
      // Gorro de espuma: le cae en la cabeza con el primer golpe y ahí se queda.
      k -= ${SALPICA.toFixed(1)}; float t = golpes.x + 0.42, f = clamp(t / 0.42, 0.0, 1.0), h = sqrt(a2), ang = k * 2.39996; vec3 c = pegado(CORONILLA);
      float y = 0.105 * (1.0 - h * h); p = c + vec3(0.135 * h * cos(ang), 0.004 + y, 0.045 + 0.075 * h * sin(ang)); p.y += 0.55 * (1.0 - f * f) + brinca(0.0, 0.022) * (0.3 + y * 8.0); p.x += 0.10 * y * sin(time * 2.0); mide = (0.034 + 0.022 * a3) * step(0.0, t) * seRecoge() * (1.0 + 0.25 * exp(-5.0 * max(0.0, golpes.x)) * step(0.0, golpes.x)); vHondo = 0.25 * h;
    }
    mide *= fuerza; vU = position.xy; vId = id; vLuz = salto; vec4 v = modelViewMatrix * vec4(p, 1.0); v.xy += position.xy * mide * 1.12 * length(modelViewMatrix[0].xyz); gl_Position = mide > 0.001 ? projectionMatrix * v : FUERA;
  }
`;
const espumaFragment = /* glsl */ `
  uniform float time; varying vec2 vU; varying float vId, vHondo, vLuz;
  ${ruido}
  void main() {
    float d = length(vU), g = atan(vU.y, vU.x), orilla = 0.90 + 0.22 * (gr2(vU / max(d, 0.01) * 2.3 + vId * 1.7) - 0.5) + 0.12 * (gr2(vU / max(d, 0.01) * 6.0 + vId) - 0.5); if (d > orilla) discard;
    vec2 u = vU / orilla; float r = min(1.0, length(u)); vec3 n = vec3(u, sqrt(max(0.0, 1.0 - r * r)));
    // Jabón batido: volumen suave, burbujitas diminutas y algún brochazo como los de la espuma pintada.
    float giro = vId * 1.7, trazo = fb2(mat2(cos(giro), -sin(giro), sin(giro), cos(giro)) * u * vec2(1.1, 3.6) + vId * 5.1); vec2 b = u * 2.6 + vId * 3.0, e = vec2(0.10, 0.0);
    // Grumos: la pendiente del ruido inclina la luz, así cada bola se ve hecha de muchas.
    float h0 = fb2(b); vec2 cae2 = vec2(fb2(b + e.xy) - h0, fb2(b + e.yx) - h0) / e.x; float fino = gr2(u * 17.0 + vId * 9.0);
    n = normalize(n - vec3(cae2 * 0.42, 0.0) + 0.30 * vec3(trazo - 0.5, 0.4 * (trazo - 0.5), 0.0)); float sol = 0.5 + 0.5 * dot(n, normalize(vec3(-0.35, 0.80, 0.50))), tono = sol + 0.18 * (trazo - 0.5) + 0.30 * (h0 - 0.5) + 0.08 * (fino - 0.5) - 0.18 * vHondo;
    vec3 c = mix(vec3(0.70, 0.54, 0.43), vec3(0.87, 0.74, 0.60), smoothstep(0.08, 0.42, tono)); c = mix(c, vec3(0.965, 0.91, 0.82), smoothstep(0.38, 0.68, tono)); c = mix(c, vec3(1.0, 0.985, 0.95), smoothstep(0.68, 0.88, tono));
    c += vec3(1.0, 0.72, 0.74) * 0.10 * pow(r, 4.0) + 0.05 * vLuz; gl_FragColor = vec4(c, 1.0);
  }
`;

// ---------- pompas ----------
const POMPAS = 30, LLUVIA = 34;
const pompaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${escena()}
  varying vec2 vU; varying float vId, vV, vRevienta, vRetrato, vT;
  void main() {
    float id = float(gl_InstanceID), a1 = azar(id + 0.7), a2 = azar(id + 2.2), a3 = azar(id + 4.1), mide, vida, t; vec4 o = orillas(); float alto = o.w - o.y, ancho = o.z - o.x; vec3 p; vRetrato = 0.0;
    if (id < ${POMPAS.toFixed(1)}) {
      // Cada quinta es grande y lleva el retrato adentro.
      float grande = mod(id, 6.0) < 0.5 ? 1.0 : 0.0; vida = 4.6 + 2.4 * a1 + 1.4 * grande; t = mod(momento.y - 0.6 - id * 0.31, vida + 0.3); if (momento.y < 0.6 + id * 0.31) t = -1.0; vRetrato = grande;
      float lado = mod(id, 2.0) < 0.5 ? -1.0 : 1.0; p = vec3(0.5 * (o.x + o.z) + lado * ancho * (0.20 + 0.42 * a2), o.y + alto * (0.02 + 0.10 * a3), 0.16 + 0.10 * a1); float f = t / vida;
      p += vec3(lado * 0.10 * f + 0.045 * sin(t * 1.5 + id), alto * (0.52 + 0.65 * a1) * f, (0.15 + 0.70 * a3) * alcance * f); mide = mix(0.016 + 0.040 * a2, 0.105 + 0.045 * a1, grande) * (0.6 + 0.8 * tamano);
    } else {
      // En el golpe fuerte la tina las suelta todas juntas.
      t = golpes.w - 0.05 - 0.5 * a3; vida = 2.2 + 1.7 * a1; float ang = 3.14159 * (0.05 + 0.9 * a2), f = 1.0 - exp(-1.5 * max(0.0, t)); p = vec3(0.5 * (o.x + o.z), o.y + alto * 0.18, 0.25) + vec3(cos(ang) * 0.85, sin(ang) * 0.70 + 0.10, 0.70 * alcance * a1) * f + vec3(0.03 * sin(t * 2.0 + id), 0.05 * t, 0.0); mide = (0.016 + 0.042 * a1 * a1) * (0.6 + 0.8 * tamano);
    }
    float nace = smoothstep(0.0, 0.5, t), tiembla = 0.05 * sin(time * 5.0 + id * 2.0); vRevienta = clamp((t - vida) / 0.3, 0.0, 1.0); if (t > vida + 0.3) mide = 0.0; mide *= nace * (1.0 + 0.45 * vRevienta);
    vV = t > 0.0 ? fuerza * smoothstep(0.0, 0.8, momento.z - momento.y) * step(0.95, reveal) : 0.0; vU = position.xy; vId = id; vT = time; vec4 v = modelViewMatrix * vec4(p, 1.0); v.xy += position.xy * vec2(1.0 + tiembla, 1.0 - tiembla) * mide * length(modelViewMatrix[0].xyz); gl_Position = vV * mide > 0.0005 ? projectionMatrix * v : FUERA;
  }
`;
const pompaFragment = /* glsl */ `
  uniform sampler2D map; uniform vec4 frame; varying vec2 vU; varying float vId, vV, vRevienta, vRetrato, vT;
  ${ruido}
  void main() {
    float d = length(vU); if (d > 1.0) discard; vec3 n = vec3(vU, sqrt(1.0 - d * d));
    if (vRevienta > 0.0) { float a = atan(vU.y, vU.x), gota = smoothstep(0.75, 0.95, gr2(vec2(a * 5.0, vId))) * smoothstep(0.10, 0.0, abs(d - 0.75 - 0.2 * vRevienta)); gl_FragColor = vec4(1.0, 0.96, 0.97, gota * (1.0 - vRevienta) * vV); return; }
    // Película de jabón: el color depende del grosor, que escurre hacia abajo.
    float orilla = pow(d, 3.2), grueso = 0.9 * vU.y + 1.3 * d * d + 0.9 * fb2(vU * 1.7 + vec2(vT * 0.16, vId)) + vId * 0.13; vec3 iris = 0.5 + 0.5 * cos(6.28318 * (grueso + vec3(0.0, 0.33, 0.67)));
    vec3 c = mix(vec3(1.0, 0.90, 0.93), iris * vec3(1.0, 0.92, 1.0) + 0.12, 0.72); float al = 0.10 + 0.66 * orilla;
    if (vRetrato > 0.5) { vec2 q = vec2(0.445, 0.690) + vU * (0.72 + 0.55 * d * d) * vec2(0.235, 0.235); vec3 cara = texture2D(map, frame.xy + clamp(q, 0.002, 0.998) * frame.zw).rgb; float w = smoothstep(0.97, 0.62, d); c = mix(c, mix(cara, cara * (0.75 + 0.6 * iris), 0.16), w); al = mix(al, 0.93, w); }
    float ventana = smoothstep(0.13, 0.10, abs(vU.x + 0.42 + 0.25 * vU.y)) * smoothstep(0.17, 0.13, abs(vU.y - 0.48)) * smoothstep(0.012, 0.03, abs(vU.x + 0.42 + 0.25 * vU.y)), abajo = smoothstep(0.10, 0.0, abs(length(vU - vec2(-0.08, 0.10)) - 0.80)) * smoothstep(0.2, 0.9, dot(normalize(vU + 1e-4), vec2(0.6, -0.8)));
    c = mix(c, vec3(1.0), max(ventana, 0.55 * abajo)); al = max(al, max(0.92 * ventana, 0.5 * abajo)); gl_FragColor = vec4(c, al * vV * smoothstep(1.0, 0.965, d));
  }
`;

// ---------- patitos ----------
const PATOS = 8;
const patoVertex = (comun) => /* glsl */ `
  attribute vec4 tono;
  ${base(comun)}
  ${conFigura}
  ${escena()}
  varying vec3 vN, vOjo; varying vec4 vTono; varying float vLuz;
  void main() {
    float id = float(gl_InstanceID), a1 = azar(id + 0.3), a2 = azar(id + 1.6), mide, giro, lado = 0.0, cabecea; vec3 p; vec4 o = orillas(); float alto = o.w - o.y, ancho = o.z - o.x;
    if (id < 0.5) {
      // El capitán: cae del cielo en el golpe fuerte y se queda arriba del gorro de espuma.
      float t = golpes.w + 0.55, f = clamp(t / 0.55, 0.0, 1.0), g = golpes.w; p = pegado(CORONILLA) + vec3(0.0, 0.150 + 0.85 * (1.0 - f * f), 0.055); float rebota = g > 0.0 ? 0.13 * abs(sin(g * 6.0)) * exp(-2.1 * g) : 0.0; p.y += rebota;
      mide = (0.075 + 0.045 * tamano) * step(0.0, t) * seRecoge(); giro = -0.9 + 0.35 * sin(time * 1.6) + (g > 0.0 ? 6.28318 * (1.0 - exp(-2.4 * g)) : t * 5.0); cabecea = 0.10 * sin(time * 3.2);
    } else {
      // La flota navega por la espuma del frente y brinca por turnos en cada golpe.
      float k = id - 1.0, u = fract((k + 0.12 * a1) / ${(PATOS - 1).toFixed(1)} + time * 0.030), t = brinca(0.06 * k, 0.17), v = 0.0; for (int j = 0; j < 4; j++) { float g = golpes[j] - 0.06 * k; if (g > 0.0) v += 6.28318 * (1.0 - pow(1.0 - min(1.0, g / 0.75), 3.0)); }
      p = vec3(o.x + ancho * mix(-0.16, 1.16, u), o.y + alto * (-0.005 + 0.035 * sin(u * 19.0)) + 0.012 * sin(time * 2.1 + k * 1.9) + t, 0.20 + (0.10 + 0.44 * alcance) * (0.85 + 0.15 * sin(u * 9.0 + k)));
      mide = (0.038 + 0.050 * tamano) * (0.75 + 0.6 * a2) * sube() * smoothstep(0.0, 0.07, u) * smoothstep(1.0, 0.93, u); giro = -0.35 + 0.25 * sin(time * 0.8 + k) + v; cabecea = 0.13 * sin(time * 2.1 + k * 1.9 + 1.0); lado = 0.10 * sin(time * 1.7 + k);
    }
    mide *= fuerza; mat3 m = gira(vec3(0.0, 1.0, 0.0), giro) * gira(vec3(0.0, 0.0, 1.0), cabecea) * gira(vec3(1.0, 0.0, 0.0), lado); vec4 v = modelViewMatrix * vec4(p + m * position * mide, 1.0);
    vN = normalize((modelViewMatrix * vec4(m * normal, 0.0)).xyz); vOjo = -v.xyz; vTono = tono; vLuz = sacude(); gl_Position = mide > 0.002 ? projectionMatrix * v : FUERA;
  }
`;
const patoFragment = /* glsl */ `
  varying vec3 vN, vOjo; varying vec4 vTono; varying float vLuz;
  void main() {
    // Hule brillante: sombra cálida, ventana reflejada y rebote rosa del muro.
    vec3 n = normalize(vN), ojo = normalize(vOjo), r = reflect(-ojo, n); float sol = 0.5 + 0.5 * dot(n, normalize(vec3(-0.35, 0.80, 0.50))), canto = pow(1.0 - max(0.0, dot(n, ojo)), 3.0);
    vec3 c = mix(vTono.rgb * vec3(0.74, 0.46, 0.30), vTono.rgb, smoothstep(0.18, 0.72, sol)); c = mix(c, vTono.rgb * 1.08 + 0.06, smoothstep(0.72, 0.98, sol)); c += vec3(0.90, 0.62, 0.62) * canto * 0.30;
    float v = smoothstep(0.17, 0.13, abs(r.x + 0.38)) * smoothstep(0.19, 0.14, abs(r.y - 0.62)) * step(0.0, r.z + 0.2); c = mix(c, vec3(1.0, 0.99, 0.95), v * (0.55 + 0.35 * vTono.a)); gl_FragColor = vec4(c + 0.05 * vLuz * vTono.rgb, 1.0);
  }
`;
function pato() {
  const AMARILLO = [1.0, 0.80, 0.12, 0], NARANJA = [0.97, 0.45, 0.10, 0], NEGRO = [0.05, 0.04, 0.05, 1];
  const bola = (r, [x, y, z], [sx, sy, sz] = [1, 1, 1], a = 22, b = 14) => new THREE.SphereGeometry(r, a, b).scale(sx, sy, sz).translate(x, y, z);
  // Mira hacia +x. La cola se levanta y la panza es plana para que flote.
  const cuerpo = new THREE.SphereGeometry(1, 30, 20), p = cuerpo.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i); const z = p.getZ(i), cola = Math.max(0, -x - 0.35); y = y < -0.62 ? -0.62 : y; p.setXYZ(i, x * 1.08 - cola * 0.25, y * 0.66 + cola * cola * 1.15, z * 0.76 * (1 - 0.75 * cola)); }
  cuerpo.computeVertexNormals();
  const ala = (s) => new THREE.SphereGeometry(0.44, 16, 10).scale(1.15, 0.62, 0.34).rotateZ(-0.28).translate(-0.18, 0.12, s * 0.70);
  return juntar([[cuerpo, AMARILLO], [ala(1), AMARILLO], [ala(-1), AMARILLO], [bola(0.52, [0.52, 0.86, 0]), AMARILLO], [bola(0.27, [1.03, 0.80, 0], [1.15, 0.34, 0.95]), NARANJA], [bola(0.22, [0.99, 0.70, 0], [1.0, 0.30, 0.85]), NARANJA], [bola(0.085, [0.88, 1.00, 0.27], [1, 1.25, 1], 12, 8), NEGRO], [bola(0.085, [0.88, 1.00, -0.27], [1, 1.25, 1], 12, 8), NEGRO]]);
}

// ---------- anillos de humo ----------
const AROS = 8, HILO = 22;
const aroVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${conFigura}
  ${escena()}
  varying vec3 vN, vOjo; varying vec2 vU; varying float vV, vId;
  void main() {
    // Uno cada dos tiempos; uno sí y uno no se vuelve corazón al subir.
    float id = float(gl_InstanceID), t = mod(seg() - 1.6 - 1.25 * id, 10.0), a = uv.x * 6.283185, b = uv.y * 6.283185, f = clamp(t / 5.2, 0.0, 1.0), s = 1.0 - exp(-1.1 * t); if (seg() < 1.6 + 1.25 * id) t = -1.0;
    float amor = mod(id, 2.0) < 0.5 ? smoothstep(0.35, 1.5, t) : 0.0, r = (0.020 + (0.075 + 0.085 * tamano) * s), grueso = r * mix(0.34, 0.17, s);
    vec2 aro = vec2(sin(a), cos(a)), cor = vec2(16.0 * sin(a) * sin(a) * sin(a), 13.0 * cos(a) - 5.0 * cos(2.0 * a) - 2.0 * cos(3.0 * a) - cos(4.0 * a) + 2.0) / 14.5, q = mix(aro, cor, amor); vec2 fuera = normalize(mix(aro, normalize(cor + vec2(1e-3, 0.0)), amor));
    vec3 n = vec3(fuera * cos(b), sin(b)), c = pegado(BRASA) + vec3(0.02, 0.012, 0.02) + vec3(0.05 + 0.10 * sin(id * 2.1), 0.50 + 0.12 * sin(id * 1.3), (0.30 + 0.75 * alcance) * (0.6 + 0.5 * azar(id + 0.8))) * f * vec3(1.0, 1.0, 1.0) + vec3(0.03 * sin(t * 1.3 + id), 0.0, 0.0);
    q += 0.05 * f * vec2(sin(a * 3.0 + time + id), cos(a * 4.0 - time)); mat3 m = gira(vec3(1.0, 0.0, 0.0), -0.45 * (1.0 - s) + 0.10 * sin(time + id)) * gira(vec3(0.0, 1.0, 0.0), 0.55 * (1.0 - s) + 0.22 * sin(time * 0.8 + id * 2.0));
    vec4 v = modelViewMatrix * vec4(c + m * (vec3(q * r, 0.0) + n * grueso), 1.0); vN = normalize((modelViewMatrix * vec4(m * n, 0.0)).xyz); vOjo = -v.xyz; vU = uv; vId = id;
    vV = t > 0.0 && t < 5.2 ? fuerza * seRecoge() * smoothstep(0.0, 0.25, t) * (1.0 - smoothstep(0.55, 1.0, f)) : 0.0; gl_Position = vV > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const aroFragment = /* glsl */ `
  uniform float time; varying vec3 vN, vOjo; varying vec2 vU; varying float vV, vId;
  ${ruido}
  void main() {
    float cara = abs(dot(normalize(vN), normalize(vOjo))), a = vU.x * 6.283185, n = fb2(vec2(cos(a), sin(a)) * 2.6 + vec2(vId * 3.0 + time * 0.12, vU.y * 2.0 - time * 0.5)); float al = pow(cara, 1.5) * (0.45 + 1.0 * n) * vV; vec3 c = mix(vec3(0.80, 0.76, 0.79), vec3(1.0, 0.985, 0.98), smoothstep(-0.7, 0.8, normalize(vN).y) * 0.7 + 0.5 * n); gl_FragColor = vec4(c, min(0.95, al));
  }
`;
export const hiloVertex = (comun, brasa) => /* glsl */ `
  ${base(comun)}
  ${conFigura}
  ${escena(brasa)}
  varying vec2 vU; varying float vV, vId, vT;
  void main() {
    float id = float(gl_InstanceID), a1 = azar(id + 0.9), f = fract(time * 0.26 + id / ${HILO.toFixed(1)}); vec3 p = pegado(BRASA) + vec3(0.012 + 0.05 * f * sin(time * 1.1 - f * 7.0) + 0.05 * f, 0.02 + 0.34 * f, 0.01 + 0.20 * f * alcance);
    vU = position.xy; vId = id; vT = time; vV = fuerza * seRecoge() * step(0.95, reveal) * smoothstep(0.0, 0.10, f) * (1.0 - f) * (1.0 - f) * 0.62; vec4 v = modelViewMatrix * vec4(p, 1.0); v.xy += position.xy * (0.014 + 0.060 * f * (0.7 + a1)) * length(modelViewMatrix[0].xyz); gl_Position = vV > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
export const hiloFragment = /* glsl */ `
  varying vec2 vU; varying float vV, vId, vT;
  ${ruido}
  void main() { float d = length(vU); if (d > 1.0) discard; float n = fb2(vU * 2.2 + vId * 3.1 + vec2(0.0, -vT * 0.35)); gl_FragColor = vec4(mix(vec3(0.84, 0.81, 0.84), vec3(1.0), n), smoothstep(1.0, 0.1, d + 0.8 * (n - 0.45)) * vV); }
`;
export const brasaVertex = (comun, brasa) => /* glsl */ `
  ${base(comun)}
  ${conFigura}
  ${escena(brasa)}
  varying vec2 vU; varying float vV;
  void main() {
    // Le da una calada justo antes de cada anillo.
    float c = fract((seg() - 1.6) / 1.25), jala = smoothstep(0.55, 0.96, c) + exp(-7.0 * c); vV = fuerza * seRecoge() * step(0.95, reveal) * (0.35 + 0.75 * jala + 0.5 * sacude()); vU = position.xy; vec4 v = modelViewMatrix * vec4(pegado(BRASA) + vec3(0.0, 0.0, 0.012), 1.0); v.xy += position.xy * (0.050 + 0.020 * jala) * length(modelViewMatrix[0].xyz); gl_Position = vV > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
export const brasaFragment = /* glsl */ `
  uniform float time; uniform vec3 tinte; varying vec2 vU; varying float vV;
  ${ruido}
  void main() { float d = length(vU); if (d > 1.0) discard; float g = smoothstep(0.38, 0.0, d) * smoothstep(0.35, 0.75, gr2(vU * 9.0 + time * 0.9)); gl_FragColor = vec4((tinte * (exp(-7.0 * d * d) * 0.55 + g) + vec3(1.0, 0.85, 0.45) * g * 0.6) * vV * (1.0 - d), 1.0); }
`;

export const COPIAS_BANO = { desborde: BOLAS, pompas: POMPAS + LLUVIA, patitos: PATOS, aroshumo: AROS };
export { HILO };
export function crearBano({ material, comun, propios, codigo }) {
  const vec4 = (...v) => ({ value: new THREE.Vector4(...v) }), suma = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }, nube = { transparent: true, depthWrite: false, side: THREE.DoubleSide };
  const suyos = { ...propios, momento: vec4(0, 0, 1, 0), golpes: vec4(-1, -1, -1, -1), pose: vec4(0, 0, 0, 0), andar: vec4(0, 0, 1, 1), base0: vec4(0, 0, 0, 0) };
  const malla = (forma, cuantas, vertice, fragmento, opciones = {}, orden = 0) => {
    const g = new THREE.InstancedBufferGeometry(); g.index = forma.index; for (const n in forma.attributes) g.setAttribute(n, forma.attributes[n]); g.instanceCount = cuantas;
    const m = new THREE.Mesh(g, material(vertice(comun), fragmento, opciones, suyos)); m.frustumCulled = false; if (orden) m.renderOrder = orden; return m;
  };
  const con = (madre, ...hijas) => { hijas.forEach((h) => madre.add(h)); return madre; }, hoja = (x = 1, y = 1) => new THREE.PlaneGeometry(2, 2, x, y);
  if (codigo === 92) return malla(hoja(), BOLAS, espumaVertex, espumaFragment, { side: THREE.DoubleSide });
  if (codigo === 93) return malla(hoja(), POMPAS + LLUVIA, pompaVertex, pompaFragment, nube, 3);
  if (codigo === 94) return malla(pato(), PATOS, patoVertex, patoFragment, {});
  return con(malla(hoja(72, 12), AROS, aroVertex, aroFragment, { ...nube, side: THREE.FrontSide }, 3), malla(hoja(), HILO, hiloVertex, hiloFragment, nube, 3), malla(hoja(), 1, brasaVertex, brasaFragment, suma, 3));
}
