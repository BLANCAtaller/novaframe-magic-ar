// Ambición: la moneda que el conejo trae en la mano salta en volados y crece hasta el frente, del montón despegan
// cohetes de zanahoria que revientan en el cielo, y al pie del cuadro brota una huerta de zanahorias de oro que baila.
import * as THREE from "three";
import { base, conFigura, juntar } from "./lujo.js";
import { metal } from "./juego.js";
import { brasaFragment, brasaVertex, hiloFragment, hiloVertex, HILO } from "./bano.js";

const escena = /* glsl */ `
  float seg() { return golpes.x + 5.0; }
  float sacude() { float s = 0.0; for (int k = 0; k < 4; k++) if (golpes[k] > 0.0) s += (k == 3 ? 1.0 : 0.45) * exp(-(k == 3 ? 1.3 : 2.8) * golpes[k]); return s; }
  float rebote(float x) { x = clamp(x, 0.0, 1.0); return 1.0 - exp(-6.0 * x) * cos(11.0 * x) * (1.0 - x); }
`;

// ---------- volado ----------
const BRASA = "vec2(0.341, 0.561)", CALDERILLA = 56;
const voladoComun = /* glsl */ `
  const vec2 MANO = vec2(0.6955, 0.588);
  // Dónde anda la moneda: en la mano, en un volado por golpe y, en el fuerte, enorme al frente.
  vec4 donde(out float vueltas, out float frente) {
    vec4 o = orillas(); vec3 mano = pegado(MANO) + vec3(0.0, 0.0, 0.035), p = mano; float mide = 0.0405 * andar.z; vueltas = 0.0;
    for (int k = 0; k < 3; k++) { float g = golpes[k] / 1.12; if (g > 0.0 && g < 1.0) { float h = 4.0 * g * (1.0 - g); p += vec3(0.09 * h, (0.23 + 0.03 * float(k)) * h, (0.16 + 0.34 * alcance) * h); mide *= 1.0 + 1.1 * h; vueltas += 5.0 * g; } }
    float g = golpes.w + 0.35; frente = smoothstep(0.0, 0.75, g) * (1.0 - smoothstep(2.9, 3.7, g)); float salta = g > 0.0 && g < 3.7 ? 0.10 * sin(3.14159 * min(1.0, g / 0.75)) : 0.0;
    vec3 grande = vec3(mix(o.x, o.z, 0.80) + 0.02 * sin(time * 1.1), mix(o.y, o.w, 0.33) + 0.015 * sin(time * 1.7), 0.42 + 0.38 * alcance); p = mix(p, grande, frente) + vec3(0.0, salta, 0.0); mide = mix(mide, 0.155 + 0.09 * tamano, frente);
    vueltas += g > 0.0 ? 4.0 * (1.0 - exp(-2.2 * g)) + 2.0 * smoothstep(2.7, 3.7, g) : 0.0; return vec4(p, mide);
  }
`;
const voladoVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${conFigura}
  ${escena}
  ${voladoComun}
  varying vec3 vN, vOjo; varying vec2 vU; varying float vCara, vGrande;
  void main() {
    float id = float(gl_InstanceID), vueltas, frente; vec4 d = donde(vueltas, frente); vec3 lugar = d.xyz; float mide = d.w * smoothstep(0.0, 0.4, momento.y) * seRecoge(); mat3 m = gira(normalize(vec3(1.0, 0.12, 0.0)), 6.28318 * vueltas) * gira(vec3(0.0, 1.0, 0.0), 0.30 * sin(time * 1.5) + frente * 0.35 * sin(time * 2.1)); vGrande = 1.0;
    if (id > 0.5) {
      // Calderilla que suelta la grande al llegar al frente.
      float a1 = azar(id), a2 = azar(id + 3.0), a3 = azar(id + 7.0), t = golpes.w - 0.25 - 0.5 * a3, a = 2.39996 * id; lugar += vec3(cos(a), sin(a), 0.0) * d.w * 0.8 + vec3(cos(a) * (0.25 + 0.5 * a1), 0.30 + sin(a) * 0.35, 0.10 + 0.50 * a2 * alcance) * t - vec3(0.0, 0.55 * t * t, 0.0);
      mide = t > 0.0 ? (0.014 + 0.018 * a2) * smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(1.5, 2.1, t)) : 0.0; m = gira(normalize(vec3(a1 - 0.5, 1.0, a3 - 0.5)), t * (6.0 + 6.0 * a2) + id); vGrande = 0.0;
    }
    mide *= fuerza; vU = position.xy; vCara = normal.z; vN = normalize((modelViewMatrix * vec4(m * normal, 0.0)).xyz); vec4 v = modelViewMatrix * vec4(lugar + m * position * mide, 1.0); vOjo = -v.xyz; gl_Position = mide > 0.001 ? projectionMatrix * v : FUERA;
  }
`;
const voladoFragment = /* glsl */ `
  varying vec3 vN, vOjo; varying vec2 vU; varying float vCara, vGrande;
  ${metal}
  float caja(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
  // Una B con sus dos barritas, trazada con anillos redondeados.
  float letra(vec2 p) {
    float arriba = abs(caja(p - vec2(0.02, 0.185), vec2(0.215, 0.165), 0.155)) - 0.062, abajo = abs(caja(p - vec2(0.045, -0.175), vec2(0.245, 0.185), 0.175)) - 0.062, lomo = caja(p - vec2(-0.195, 0.0), vec2(0.065, 0.415), 0.01), pie = min(caja(p - vec2(-0.27, 0.355), vec2(0.075, 0.058), 0.01), caja(p - vec2(-0.27, -0.355), vec2(0.075, 0.058), 0.01));
    vec2 q = vec2(p.x, abs(p.y)); return min(min(min(arriba, abajo), min(lomo, pie)), min(caja(q - vec2(-0.075, 0.45), vec2(0.045, 0.085), 0.01), caja(q - vec2(0.075, 0.45), vec2(0.045, 0.085), 0.01)));
  }
  float alto(vec2 p) { float r = length(p), a = atan(p.y, p.x), h = smoothstep(0.035, -0.035, letra(p * mat2(0.97, 0.24, -0.24, 0.97))); h = max(h, 0.8 * smoothstep(0.022, 0.0, abs(r - 0.70) - 0.008)); vec2 c = vec2(fract(a * 7.639) - 0.5, (r - 0.79) * 14.0); return max(h, 0.7 * smoothstep(0.42, 0.18, length(c * vec2(0.75, 0.6)))); }
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo); if (dot(n, ojo) < 0.0) n = -n; vec3 oro = vec3(1.0, 0.70, 0.20); float marca = 0.0;
    if (abs(vCara) > 0.7 && vGrande > 0.5) { vec2 p = vec2(vU.x * sign(vCara), vU.y); marca = alto(p); vec3 dx = dFdx(vOjo), dy = dFdy(vOjo), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1); n = normalize(abs(det) * n + sign(det) * 0.012 * (dFdx(marca) * r1 + dFdy(marca) * r2) * length(dx) / max(1e-6, length(dFdx(vU)))); }
    vec3 c = pulido(mix(oro * 0.86, oro * vec3(1.0, 1.04, 1.25), marca), n, ojo); gl_FragColor = vec4(c, 1.0);
  }
`;
const rayosVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${conFigura}
  ${escena}
  ${voladoComun}
  varying vec2 vU; varying float vV;
  void main() { float vueltas, frente; vec4 d = donde(vueltas, frente); vU = position.xy; vV = fuerza * seRecoge() * (0.25 * step(0.3, momento.y) + frente * (0.75 + 0.6 * exp(-1.4 * max(0.0, golpes.w)))); vec4 v = modelViewMatrix * vec4(d.xyz - vec3(0.0, 0.0, 0.02 + d.w * frente), 1.0); v.xy += position.xy * d.w * 2.9 * length(modelViewMatrix[0].xyz); gl_Position = vV > 0.01 ? projectionMatrix * v : FUERA; }
`;
const rayosFragment = /* glsl */ `
  uniform float time; varying vec2 vU; varying float vV;
  void main() { float r = length(vU); if (r > 1.0) discard; float a = atan(vU.y, vU.x), haz = pow(0.5 + 0.5 * sin(a * 11.0 + time * 0.7), 3.0) * 0.6 + pow(0.5 + 0.5 * sin(a * 7.0 - time * 0.5), 5.0) * 0.6, g = (1.0 - r) * (1.0 - r); gl_FragColor = vec4(vec3(1.0, 0.72, 0.26) * (g * (0.55 + haz) + 0.5 * smoothstep(0.08, 0.0, abs(r - 0.42)) * g) * vV, 1.0); }
`;

// ---------- cohetes de zanahoria ----------
const NAVES = 14, NUBES = 30, LUCES = 46, VUELO = 1.55;
// Dos por golpe, y una salva de ocho en el fuerte. Suben de lado a lado, se enroscan y revientan arriba.
const ruta = /* glsl */ `
  const float VUELO = ${VUELO};
  float sale(float id) { int g = id < 6.0 ? int(id / 2.0) : 3; return golpes[g] - (id < 6.0 ? 0.16 * mod(id, 2.0) : 0.11 * (id - 6.0)); }
  vec3 camino(float id, float t) {
    vec4 o = orillas(); float alto = o.w - o.y, f = t / VUELO, a1 = azar(id + 0.6), a2 = azar(id + 4.4), a3 = azar(id + 8.1), lado = mod(id, 2.0) < 0.5 ? -1.0 : 1.0, sube = 0.35 * f + 0.65 * f * f;
    vec3 p = vec3(0.5 * (o.x + o.z) + lado * (0.18 + 0.20 * a1), o.y - 0.06, 0.14); p.x += lado * (0.16 + 0.34 * a2) * (0.5 + alcance) * sin(1.5708 * f); p.y += alto * (0.98 + 0.26 * a3) * sube; p.z += (0.14 + 0.55 * a1) * alcance * sin(2.2 * f);
    float gira2 = 8.0 * f + 6.0 * a2; return p + 0.035 * f * vec3(cos(gira2), 0.0, sin(gira2));
  }
`;
const naveVertex = (comun) => /* glsl */ `
  attribute vec4 tono;
  ${base(comun)}
  ${escena}
  ${ruta}
  varying vec3 vN, vOjo; varying vec4 vTono; varying float vOro;
  void main() {
    float id = float(gl_InstanceID), t = sale(id), mide = t > 0.0 && t < VUELO ? (0.085 + 0.090 * tamano) * (0.85 + 0.4 * azar(id + 2.0)) * smoothstep(0.0, 0.16, t) * fuerza * seRecoge() : 0.0; vec3 p = camino(id, t), d = normalize(camino(id, t + 0.02) - p);
    // La punta de la zanahoria va por delante.
    vec3 y = -d, x = normalize(cross(y, vec3(0.05, 0.1, 1.0))), z = cross(x, y); mat3 m = mat3(x, y, z) * gira(vec3(0.0, 1.0, 0.0), t * 9.0 + id); vOro = step(0.5, fract(id * 0.3334 + 0.1));
    vN = normalize((modelViewMatrix * vec4(m * normal, 0.0)).xyz); vTono = tono; vec4 v = modelViewMatrix * vec4(p + m * position * mide, 1.0); vOjo = -v.xyz; gl_Position = mide > 0.001 ? projectionMatrix * v : FUERA;
  }
`;
const zanahoriaFragment = /* glsl */ `
  varying vec3 vN, vOjo; varying vec4 vTono; varying float vOro;
  ${metal}
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo); if (dot(n, ojo) < 0.0) n = -n;
    float hoja = vTono.a, sol = 0.5 + 0.5 * dot(n, normalize(vec3(-0.35, 0.80, 0.50))), brillo = pow(max(0.0, dot(reflect(-ojo, n), normalize(vec3(-0.4, 0.6, 0.7)))), 26.0), canto = 1.0 - max(0.0, dot(n, ojo));
    // Tinta de caricatura en las orillas, como las figuras de la obra.
    vec3 c = vTono.rgb * mix(vec3(0.52, 0.34, 0.36), vec3(1.0), smoothstep(0.25, 0.55, sol)) * (0.92 + 0.25 * smoothstep(0.6, 0.95, sol)) + brillo * 0.7 * (1.0 - 0.6 * hoja); if (hoja < 0.5) c = mix(c, pulido(vec3(1.0, 0.68, 0.18), n, ojo) * (0.55 + 0.45 * vTono.r), vOro);
    c *= mix(1.0, 0.14, smoothstep(0.66, 0.84, canto)); gl_FragColor = vec4(c, 1.0);
  }
`;
const estelaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${escena}
  ${ruta}
  varying vec2 vU; varying float vV, vEdad, vId;
  void main() {
    float id = float(gl_InstanceID), nave = floor(id / ${NUBES.toFixed(1)}), k = mod(id, ${NUBES.toFixed(1)}), nace = (k + 0.5) / ${NUBES.toFixed(1)} * VUELO, t = sale(nave), edad = t - nace, a1 = azar(id), a2 = azar(id + 3.0);
    vec3 p = camino(nave, nace) + vec3((a1 - 0.5) * 0.09 * edad, -0.05 * min(edad, 0.4) + 0.03 * edad, (a2 - 0.5) * 0.09 * edad); float dura = 1.3 + 0.7 * a1, mide = (0.013 + 0.055 * (1.0 - exp(-2.4 * max(0.0, edad)))) * (0.7 + 0.6 * a2) * (0.6 + 0.8 * tamano);
    vV = edad > 0.0 ? (1.0 - smoothstep(0.35 * dura, dura, edad)) * fuerza * seRecoge() : 0.0; vEdad = edad; vU = position.xy; vId = id; vec4 v = modelViewMatrix * vec4(p, 1.0); v.xy += position.xy * mide * length(modelViewMatrix[0].xyz); gl_Position = vV > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const estelaFragment = /* glsl */ `
  varying vec2 vU; varying float vV, vEdad, vId;
  float az(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float gr(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(az(i), az(i + vec2(1, 0)), f.x), mix(az(i + vec2(0, 1)), az(i + vec2(1, 1)), f.x), f.y); }
  void main() {
    float r = length(vU), n = 0.65 * gr(vU * 2.4 + vId * 3.1) + 0.35 * gr(vU * 5.5 + vId); float cuerpo = smoothstep(1.0, 0.55, r + 0.55 * (n - 0.35)); if (cuerpo < 0.01) discard; float fuego = exp(-9.0 * vEdad), luz = 0.62 + 0.38 * smoothstep(-0.7, 0.8, vU.y - 0.5 * vU.x + n - 0.5);
    vec3 humo = mix(vec3(0.60, 0.50, 0.44), vec3(1.0, 0.95, 0.86), luz), c = mix(humo, mix(vec3(1.0, 0.36, 0.05), vec3(1.0, 0.92, 0.50), smoothstep(0.8, 0.1, r)) * 1.25, clamp(fuego * 1.6, 0.0, 1.0)); gl_FragColor = vec4(c, cuerpo * vV * (0.62 + 0.38 * fuego));
  }
`;
const estalloVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${escena}
  ${ruta}
  varying vec2 vU; varying float vV, vTinte;
  void main() {
    float id = float(gl_InstanceID), nave = floor(id / ${LUCES.toFixed(1)}), k = mod(id, ${LUCES.toFixed(1)}), t = sale(nave) - VUELO, a1 = azar(id + 0.2), a2 = azar(id + 2.0), z = 1.0 - 2.0 * (k + 0.5) / ${LUCES.toFixed(1)}, a = 2.39996 * k, r = sqrt(1.0 - z * z); vec3 d = vec3(r * cos(a), r * sin(a), z), p = camino(nave, VUELO);
    float abre = (0.20 + 0.22 * tamano) * (0.8 + 0.35 * a1) * (nave < 6.0 ? 0.85 : 1.1), va = 1.0 - exp(-3.6 * max(0.0, t)); vec3 v0 = d * abre * 3.6 * exp(-3.6 * max(0.0, t)) - vec3(0.0, 0.26 * t, 0.0); p += d * abre * va - vec3(0.0, 0.13 * t * t, 0.0);
    float dura = 1.25 + 0.6 * a2, mide = 0.0075 + 0.004 * a1; vV = t > 0.0 ? (1.0 - smoothstep(0.4 * dura, dura, t)) * (0.75 + 0.25 * sin(t * 40.0 + id)) * fuerza * seRecoge() : 0.0; vTinte = nave < 6.0 ? mod(nave, 3.0) : mod(k, 3.0); vU = position.xy;
    // Cada luz se estira hacia donde va.
    vec4 v = modelViewMatrix * vec4(p, 1.0); vec2 e = (modelViewMatrix * vec4(v0, 0.0)).xy; float l = length(e); e = l > 1e-4 ? e / l : vec2(1.0, 0.0); float s = length(modelViewMatrix[0].xyz); v.xy += (e * position.x * (mide + 0.075 * l / s) + vec2(-e.y, e.x) * position.y * mide) * s; gl_Position = vV > 0.01 ? projectionMatrix * v : FUERA;
  }
`;
const estalloFragment = /* glsl */ `varying vec2 vU; varying float vV, vTinte; void main() { float g = max(0.0, 1.0 - length(vU)); vec3 c = vTinte < 0.5 ? vec3(1.0, 0.45, 0.08) : vTinte < 1.5 ? vec3(1.0, 0.78, 0.25) : vec3(0.35, 0.95, 0.35); gl_FragColor = vec4(mix(c, vec3(1.0), 0.75 * g * g) * g * vV * 1.7, 1.0); }`;

// ---------- huerta ----------
const MATAS = 13;
const mataVertex = (comun) => /* glsl */ `
  attribute vec4 tono;
  ${base(comun)}
  ${escena}
  varying vec3 vN, vOjo; varying vec4 vTono; varying float vOro;
  void main() {
    float id = float(gl_InstanceID), u = id / ${(MATAS - 1).toFixed(1)}, lejos = abs(u - 0.5) * 2.0, a1 = azar(id + 0.4), a2 = azar(id + 5.0), t = momento.y - 0.4 - 0.11 * abs(id - ${((MATAS - 1) / 2).toFixed(1)}); vec4 o = orillas(); float nace = t > 0.0 ? rebote(t / 1.1) : 0.0, baila = 0.0, vuelta = 0.0;
    for (int k = 0; k < 4; k++) { float g = golpes[k] - 0.035 * abs(id - ${((MATAS - 1) / 2).toFixed(1)}); if (g > 0.0) { baila += (k == 3 ? 0.17 : 0.055) * abs(sin(g * (k == 3 ? 4.2 : 6.5))) * exp(-(k == 3 ? 1.5 : 2.6) * g); if (k == 3) vuelta += 12.5664 * (1.0 - exp(-2.6 * g)); } }
    // Entre golpe y golpe se mecen al compás, como ecualizador.
    float tic = pulso() * (0.35 + 0.65 * step(0.5, azar(id + floor(time * 1.6) * 3.0))), mide = (0.085 + 0.075 * tamano) * (0.85 + 0.35 * a1) * nace * seRecoge() * fuerza; vec3 p = vec3(mix(o.x - 0.07, o.z + 0.07, u), o.y - 0.045 + 0.022 * tic + baila + 0.05 * lejos * lejos - 0.25 * (1.0 - nace), 0.13 + (0.06 + 0.22 * alcance) * (1.0 - lejos * lejos * 0.7) * (0.6 + 0.4 * mod(id, 2.0)));
    mat3 m = gira(vec3(0.0, 0.0, 1.0), (0.5 - u) * 0.75 + 0.10 * sin(time * 2.5133 + id * 1.3) + (a2 - 0.5) * 0.3) * gira(vec3(1.0, 0.0, 0.0), 0.12) * gira(vec3(0.0, 1.0, 0.0), a2 * 6.0 + vuelta + 0.3 * sin(time + id)); vOro = mod(id, 2.0) < 0.5 ? 1.0 : 0.0;
    vN = normalize((modelViewMatrix * vec4(m * normal, 0.0)).xyz); vTono = tono; vec4 v = modelViewMatrix * vec4(p + m * position * vec3(1.0 + 0.10 * tic, 1.0 - 0.07 * tic, 1.0 + 0.10 * tic) * mide, 1.0); vOjo = -v.xyz; gl_Position = mide > 0.002 ? projectionMatrix * v : FUERA;
  }
`;

// ---------- formas ----------
// De la punta (y = -1) a las hojas; el `tono.a` separa hoja de raíz.
function zanahoria() {
  const perfil = [], N = 46;
  for (let i = 0; i <= N; i++) { const u = i / N, y = -1 + 1.35 * u, surco = 0.012 * Math.sin(u * 41) + 0.010 * Math.sin(u * 23 + 1); perfil.push(new THREE.Vector2(Math.max(0, 0.34 * Math.pow(u, 0.62) * (u > 0.9 ? Math.sqrt(Math.max(0, 1 - ((u - 0.9) / 0.1) ** 2)) * 0.75 + 0.25 * (1 - (u - 0.9) / 0.1) : 1) + (u > 0.03 && u < 0.9 ? surco : 0)), y)); }
  const partes = [[new THREE.LatheGeometry(perfil, 26), [1.0, 0.44, 0.08, 0]]];
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * 2 * Math.PI, abre = k % 3 ? 0.42 : 0.12, largo = 0.55 + 0.22 * ((k * 5) % 4) / 3, c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.05 * Math.cos(a), 0.28, 0.05 * Math.sin(a)), new THREE.Vector3(0.08 * Math.cos(a), 0.30 + largo * 0.6, 0.08 * Math.sin(a)), new THREE.Vector3(abre * Math.cos(a), 0.30 + largo, abre * Math.sin(a)));
    partes.push([new THREE.TubeGeometry(c, 7, 0.028, 5), [0.16, 0.50, 0.12, 1]]);
    // Hojitas planas y puntiagudas a los dos lados del tallo, más chicas hacia la punta.
    for (let j = 0; j < 5; j++) { const s = 0.32 + 0.16 * j, q = c.getPoint(s), v = c.getTangent(s), giro = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); for (const l of j < 4 ? [-1, 1] : [0]) partes.push([new THREE.ConeGeometry(0.06 - 0.006 * j, 0.24 - 0.025 * j, 5).scale(1, 1, 0.45).translate(0, 0.11, 0).rotateZ(l * 0.85).rotateY(a).applyQuaternion(giro).translate(q.x, q.y, q.z), [0.20 + 0.10 * (j % 2), 0.58 + 0.12 * (j % 2), 0.14, 1]]); }
  }
  return juntar(partes);
}
const moneda = () => new THREE.LatheGeometry([[0, -0.075], [0.86, -0.075], [0.90, -0.13], [0.98, -0.13], [1, -0.10], [1, 0.10], [0.98, 0.13], [0.90, 0.13], [0.86, 0.075], [0, 0.075]].map(([x, y]) => new THREE.Vector2(x, y)), 56).rotateX(Math.PI / 2);

export const COPIAS_COHETES = { volado: 1 + CALDERILLA, zanahorias: NAVES, huerta: MATAS };
export function crearCohetes({ material, comun, propios, codigo }) {
  const vec4 = (...v) => ({ value: new THREE.Vector4(...v) }), suma = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }, nube = { transparent: true, depthWrite: false, side: THREE.DoubleSide };
  const suyos = { ...propios, momento: vec4(0, 0, 1, 0), golpes: vec4(-1, -1, -1, -1), pose: vec4(0, 0, 0, 0), andar: vec4(0, 0, 1, 1), base0: vec4(0, 0, 0, 0) };
  const malla = (forma, cuantas, vertice, fragmento, opciones = {}, orden = 0) => {
    const g = new THREE.InstancedBufferGeometry(); g.index = forma.index; for (const n in forma.attributes) g.setAttribute(n, forma.attributes[n]); g.instanceCount = cuantas;
    const m = new THREE.Mesh(g, material(vertice, fragmento, opciones, suyos)); m.frustumCulled = false; if (orden) m.renderOrder = orden; return m;
  };
  const con = (madre, ...hijas) => { hijas.forEach((h) => madre.add(h)); return madre; }, hoja = () => new THREE.PlaneGeometry(2, 2), doble = { side: THREE.DoubleSide };
  // El humo del puro va con la moneda: los dos siguen a la figura.
  if (codigo === 96) return con(malla(moneda(), 1 + CALDERILLA, voladoVertex(comun), voladoFragment, doble), malla(hoja(), 1, rayosVertex(comun), rayosFragment, suma, 3), malla(hoja(), HILO, hiloVertex(comun, BRASA), hiloFragment, nube, 3), malla(hoja(), 1, brasaVertex(comun, BRASA), brasaFragment, suma, 3));
  if (codigo === 97) return con(malla(zanahoria(), NAVES, naveVertex(comun), zanahoriaFragment, doble), malla(hoja(), NAVES * NUBES, estelaVertex(comun), estelaFragment, nube, 3), malla(hoja(), NAVES * LUCES, estalloVertex(comun), estalloFragment, suma, 3));
  return malla(zanahoria(), MATAS, mataVertex(comun), zanahoriaFragment, doble);
}
