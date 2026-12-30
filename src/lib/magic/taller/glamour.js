// Noche de estreno: telón de terciopelo, focos de marquesina, reflectores que barren el cielo, cámaras de los
// años cincuenta que disparan al compás, diamantes que salen volando y un beso que cruza el marco.
import * as THREE from "three";
import { COMPAS } from "./fiesta.js";

export const BESO = 0.36; // en qué parte de su horario llega el beso a quien mira
const GOLPES = COMPAS.toFixed(2);

const base = (comun) => /* glsl */ `
  ${comun}
  uniform float fuerza, alcance, tamano, cuantasBarras;
  uniform vec3 tinte;
  uniform vec4 centro, momento; // momento: avance de su horario (0 a 1), segundos desde que empezó, cuánto dura, apertura del telón
  float azar(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  float golpe(float t) { return exp(-4.5 * fract(t * ${GOLPES})); }
  const vec4 FUERA = vec4(2.0, 2.0, 2.0, 1.0);
  vec4 deCara(vec3 lugar, vec2 p) { vec4 v = modelViewMatrix * vec4(lugar, 1.0); v.xy += p * length(modelViewMatrix[0].xyz); return projectionMatrix * v; }
`;

// ---------- telón ----------
const telonVertex = (comun) => /* glsl */ `
  ${base(comun)}
  varying vec3 vTela; // a lo ancho, a lo alto, cuánto le da la luz
  varying float vPliegue, vPieza, vOro;
  void main() {
    float pieza = float(gl_InstanceID), lado = pieza < 0.5 ? -1.0 : 1.0, u = position.x + 0.5, v = position.y + 0.5, abre = momento.w;
    float arriba = 0.5 * aspect + 0.075, abajo = -0.5 * aspect - 0.055, pi = 3.14159;
    vec3 p; float onda, hondo;
    if (pieza < 1.5) {
      // Abierto queda recogido a los lados, con la cintura amarrada; cerrado llega al centro.
      float cintura = exp(-pow((v - 0.36) * 5.0, 2.0)), dentro = mix(-0.012, 0.585 + 0.05 * cintura, abre), fuera = mix(0.64, 0.74 - 0.02 * cintura, abre);
      // La orilla de abajo se queda un poco atrás mientras corre.
      dentro += 0.09 * sin(pi * abre) * (v - 0.6);
      p.x = lado * mix(dentro, fuera, u);
      p.y = mix(abajo, arriba, v);
      float vueltas = 7.0; onda = u * vueltas * 2.0 * pi + 0.6 * sin(v * 5.0 + pieza) + time * 0.5 * (0.3 + sin(pi * abre));
      hondo = mix(0.02, 0.028 - 0.016 * cintura, abre);
      p.z = 0.115 + hondo * sin(onda);
      p.x += lado * 0.006 * sin(time * 1.3 + v * 6.0) * (1.0 - v);
      vOro = max(smoothstep(0.035, 0.03, v), smoothstep(0.045, 0.04, u) * 0.9);
      vOro = max(vOro, abre * smoothstep(0.016, 0.012, abs(v - 0.36)));
    } else {
      // La cenefa: tres caídas arriba, siempre puesta.
      float k = u * 3.0, cae = 0.055 + 0.075 * sin(pi * fract(k));
      p.x = (u - 0.5) * 1.5; p.y = arriba + 0.012 - (1.0 - v) * cae;
      onda = (1.0 - v) * 4.0 * 2.0 * pi * (0.6 + 0.4 * sin(pi * fract(k))) + 0.5; hondo = 0.007;
      p.z = 0.165 + hondo * sin(onda) + 0.02 * sin(pi * fract(k));
      vOro = smoothstep(0.16, 0.13, v);
    }
    // La primera vez baja desde arriba.
    float baja = smoothstep(0.0, 0.85, reveal);
    p.y = mix(arriba, p.y, baja);
    vPliegue = sin(onda); vTela = vec3(u, v, cos(onda)); vPieza = pieza;
    gl_Position = fuerza > 0.01 && baja > 0.01 ? projectionMatrix * modelViewMatrix * vec4(p, 1.0) : FUERA;
  }
`;
const telonFragment = /* glsl */ `
  uniform vec3 tinte;
  uniform float time;
  varying vec3 vTela;
  varying float vPliegue, vPieza, vOro;
  float grano(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    float hondo = 0.5 + 0.5 * vPliegue, canto = vTela.z;
    // El terciopelo brilla en las orillas del pliegue y se traga la luz de frente.
    float brillo = pow(abs(canto), 3.0) * hondo, sombra = mix(0.16, 1.0, pow(hondo, 1.2));
    vec3 color = tinte * sombra * (0.75 + 0.35 * vTela.y) + tinte * vec3(1.0, 0.5, 0.55) * brillo * 0.7 * step(0.0, canto) + tinte * brillo * 0.28;
    color *= 0.93 + 0.1 * grano(vTela.xy * vec2(260.0, 520.0));
    vec3 oro = mix(vec3(0.42, 0.24, 0.05), vec3(1.0, 0.82, 0.42), hondo) * (0.8 + 0.35 * sin(vTela.x * 380.0 + vTela.y * 40.0)) + vec3(0.5, 0.42, 0.25) * pow(hondo, 10.0);
    gl_FragColor = vec4(mix(color, oro, clamp(vOro, 0.0, 1.0)), 1.0);
  }
`;

// ---------- reflectores ----------
const hazVertex = (comun) => /* glsl */ `
  ${base(comun)}
  varying vec2 vHaz;
  void main() {
    float id = float(gl_InstanceID), lado = mod(id, 2.0) < 0.5 ? -1.0 : 1.0, par = floor(id * 0.5);
    float giro = lado * (0.1 + 0.16 * par) + 0.42 * sin(time * (0.75 + 0.13 * id) + id * 1.9), v = position.y + 0.5, largo = aspect * (0.9 + 0.9 * alcance);
    vec3 pie = vec3(lado * (0.5 - 0.2 * par), -0.5 * aspect - 0.04, -0.05 - 0.04 * par), rumbo = vec3(sin(giro), cos(giro), -0.10 + 0.05 * sin(time * 0.6 + id));
    vec4 a = modelViewMatrix * vec4(pie, 1.0), b = modelViewMatrix * vec4(pie + rumbo * largo, 1.0);
    vec2 va = normalize(b.xy - a.xy), al = vec2(va.y, -va.x);
    vec4 vista = mix(a, b, v);
    vista.xy += al * position.x * 2.0 * mix(0.022, 0.05 + tamano * 5.0, v) * length(modelViewMatrix[0].xyz);
    vHaz = vec2(position.x * 2.0, v);
    gl_Position = fuerza > 0.01 ? projectionMatrix * vista : FUERA;
  }
`;
const hazFragment = /* glsl */ `
  uniform vec3 tinte;
  uniform float fuerza, time, reveal;
  varying vec2 vHaz;
  void main() {
    float centro = exp(-vHaz.x * vHaz.x * 3.2) - 0.04, polvo = 0.9 + 0.1 * sin(vHaz.y * 34.0 - time * 2.0 + vHaz.x * 5.0);
    float alfa = max(0.0, centro) * pow(1.0 - vHaz.y, 1.15) * (0.62 + 0.38 * smoothstep(0.25, 0.0, vHaz.y)) * polvo * fuerza * smoothstep(0.8, 1.0, reveal);
    gl_FragColor = vec4(mix(tinte, vec3(1.0), 0.45 * centro), min(1.0, alfa * 1.25));
    if (gl_FragColor.a < 0.004) discard;
  }
`;

// ---------- marquesina ----------
const focoVertex = (comun) => /* glsl */ `
  ${base(comun)}
  varying vec2 vPunto;
  varying float vPrende;
  void main() {
    // Focos alrededor del marco; la luz corre de tres en tres y en cada golpe prenden todos un poco.
    float id = float(gl_InstanceID), ancho = 1.0 + 0.07, alto = aspect + 0.07, d = id / cuantasBarras * 2.0 * (ancho + alto);
    vec2 p = d < ancho ? vec2(d, 0.0) : d < ancho + alto ? vec2(ancho, d - ancho) : d < 2.0 * ancho + alto ? vec2(2.0 * ancho + alto - d, alto) : vec2(0.0, 2.0 * (ancho + alto) - d);
    float corre = mod(id - floor(time * ${(COMPAS * 4).toFixed(2)}), 3.0) < 0.5 ? 1.0 : 0.0, turno = smoothstep(id / cuantasBarras, id / cuantasBarras + 0.08, momento.y * 0.7);
    vPrende = (0.14 + 0.86 * max(corre, 0.55 * golpe(time))) * turno * fuerza;
    vPunto = position.xy * 2.0;
    gl_Position = turno > 0.01 && reveal > 0.95 ? deCara(vec3(p - 0.5 * vec2(ancho, alto), 0.028), position.xy * 2.0 * (0.03 + tamano * 1.1)) : FUERA;
  }
`;
const focoFragment = /* glsl */ `
  uniform vec3 tinte;
  varying vec2 vPunto;
  varying float vPrende;
  void main() {
    float r = length(vPunto), foco = smoothstep(0.31, 0.28, r), nucleo = exp(-r * r * 42.0), halo = pow(max(0.0, 1.0 - r), 3.0) * vPrende;
    vec3 vidrio = mix(vec3(0.3, 0.13, 0.05), tinte, 0.25 + 0.75 * vPrende) * (0.65 + 0.5 * smoothstep(0.3, -0.2, r + vPunto.y * -0.4)) + vec3(1.0, 0.95, 0.8) * nucleo * vPrende * 1.2;
    vidrio += 0.5 * exp(-dot(vPunto - vec2(-0.09, 0.12), vPunto - vec2(-0.09, 0.12)) * 420.0);
    gl_FragColor = vec4(mix(tinte, vidrio, foco), max(foco, halo * 0.8));
    if (gl_FragColor.a < 0.01) discard;
  }
`;

// ---------- cámaras ----------
// Quién dispara en cada golpe: una por una, y cada ocho todas juntas. La luz sobre la obra usa la misma cuenta.
export const disparoDe = (time, k, cuantas) => { const g = Math.floor(time * COMPAS), hace = (time * COMPAS - g) / COMPAS; return g % 8 === 7 || (g * 5) % cuantas === k ? Math.exp(-9 * hace) : 0; };
export const lugarCamara = (k, aspect) => { const lado = k % 2 ? 1 : -1, par = Math.floor(k / 2); return par === 0 ? [lado * 0.4, -0.5 * aspect - 0.015, 0.3] : par === 1 ? [lado * 0.64, -0.17 * aspect, 0.24] : par === 2 ? [lado * 0.14, -0.5 * aspect - 0.05, 0.36] : [lado * 0.64, 0.2 * aspect, 0.22]; };
const camaraComun = /* glsl */ `
  float disparo(float k) { float g = floor(time * ${GOLPES}), hace = (time * ${GOLPES} - g) / ${GOLPES}; return mod(g, 8.0) > 6.5 || abs(mod(g * 5.0, cuantasBarras) - k) < 0.5 ? exp(-9.0 * hace) : 0.0; }
  // Asoma con un brinco y se mece con la música.
  vec3 puesto(float k, out float t) {
    float lado = mod(k, 2.0) < 0.5 ? -1.0 : 1.0, par = floor(k * 0.5), s = momento.y - 0.16 * k, queda = momento.z - momento.y;
    vec3 p = par < 0.5 ? vec3(lado * 0.4, -0.5 * aspect - 0.015, 0.3) : par < 1.5 ? vec3(lado * 0.64, -0.17 * aspect, 0.24) : par < 2.5 ? vec3(lado * 0.14, -0.5 * aspect - 0.05, 0.36) : vec3(lado * 0.64, 0.2 * aspect, 0.22);
    t = s <= 0.0 ? 0.0 : (1.0 - exp(-7.0 * s) * cos(11.0 * s)) * smoothstep(0.0, 0.45, queda - 0.05 * k) * step(0.95, reveal);
    p.y += 0.014 * sin(time * 2.1 + k * 2.0) + 0.012 * golpe(time + 0.1 * k);
    return p;
  }
  // Miran al centro y dan un tirón hacia atrás al disparar.
  mat3 ladeo(vec3 lugar, float k, float d) {
    float yy = -sign(lugar.x) * 0.42 + 0.12 * sin(time * 0.9 + k), xx = (lugar.y < 0.0 ? -0.2 : 0.12) - 0.16 * d, c = cos(yy), s = sin(yy), e = cos(xx), f = sin(xx);
    return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c) * mat3(1.0, 0.0, 0.0, 0.0, e, f, 0.0, -f, e);
  }
`;
const camaraVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${camaraComun}
  attribute float parte;
  varying vec3 vN, vOjo, vCosa;
  varying float vParte, vLuz;
  void main() {
    float k = float(gl_InstanceID), t; vec3 lugar = puesto(k, t);
    float d = disparo(k);
    mat3 giro = ladeo(lugar, k, d);
    float mide = (0.055 + tamano * 1.5) * t * (1.0 + 0.07 * d);
    vCosa = position; vParte = parte; vLuz = d;
    vN = normalize((modelViewMatrix * vec4(giro * normal, 0.0)).xyz);
    vec4 vista = modelViewMatrix * vec4(lugar + giro * position * mide, 1.0);
    vOjo = -vista.xyz;
    gl_Position = t > 0.01 ? projectionMatrix * vista : FUERA;
  }
`;
const camaraFragment = /* glsl */ `
  uniform vec3 tinte;
  varying vec3 vN, vOjo, vCosa;
  varying float vParte, vLuz;
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo), r = reflect(-ojo, n), color;
    float luz = 0.35 + 0.65 * max(0.0, dot(n, normalize(vec3(-0.35, 0.7, 0.6)))), espejo = smoothstep(0.1, 0.9, 0.5 + 0.5 * sin(r.y * 6.0 + r.x * 2.5)), canto = pow(1.0 - max(0.0, dot(n, ojo)), 3.0);
    vec3 cromo = mix(vec3(0.2, 0.21, 0.25), vec3(1.0, 0.98, 0.94), espejo) * (0.6 + 0.5 * luz);
    if (vParte < 0.5) { float grano = 0.85 + 0.15 * sin(vCosa.x * 160.0) * sin(vCosa.y * 160.0); color = vec3(0.075, 0.065, 0.07) * grano * (0.7 + luz) + canto * 0.25; }
    else if (vParte < 1.5) color = cromo;
    else if (vParte < 2.5) { // el vidrio del lente: aros y reflejo morado
      float q = length(vCosa.xy - vec2(0.0, -0.04)); color = mix(vec3(0.02, 0.02, 0.06), vec3(0.32, 0.16, 0.5), smoothstep(0.05, 0.2, q) * 0.6) + vec3(0.6, 0.75, 1.0) * smoothstep(0.75, 0.95, 0.5 + 0.5 * dot(r, normalize(vec3(-0.5, 0.6, 0.6))));
    } else if (vParte < 3.5) color = mix(cromo * 1.05, vec3(1.0), 0.95 * vLuz);
    else color = mix(vec3(0.85, 0.9, 1.0), vec3(1.6), vLuz);
    gl_FragColor = vec4(color, 1.0);
  }
`;
const flashVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${camaraComun}
  varying vec2 vPunto;
  varying float vLuz;
  void main() {
    float k = float(gl_InstanceID), t; vec3 lugar = puesto(k, t);
    float mide = 0.055 + tamano * 1.5;
    vLuz = disparo(k) * t * fuerza; vPunto = position.xy * 2.0;
    gl_Position = vLuz > 0.02 ? deCara(lugar + ladeo(lugar, k, disparo(k)) * vec3(-0.4, 0.98, 0.4) * mide * t, position.xy * 2.0 * (0.18 + 0.5 * alcance)) : FUERA;
  }
`;
const flashFragment = /* glsl */ `
  varying vec2 vPunto;
  varying float vLuz;
  void main() {
    float r = length(vPunto), a = atan(vPunto.y, vPunto.x);
    float cruz = exp(-abs(vPunto.x) * 42.0) * exp(-abs(vPunto.y) * 3.2) + exp(-abs(vPunto.y) * 42.0) * exp(-abs(vPunto.x) * 3.2);
    float picos = pow(abs(cos(a * 5.0 + 0.4)), 18.0) * exp(-r * 6.5), alfa = (exp(-r * r * 26.0) * 1.6 + cruz + picos * 0.7 + 0.3 * exp(-r * 4.0)) * vLuz * smoothstep(1.0, 0.7, r);
    gl_FragColor = vec4(mix(vec3(0.78, 0.88, 1.0), vec3(1.0), clamp(alfa, 0.0, 1.0)), clamp(alfa, 0.0, 1.0));
    if (gl_FragColor.a < 0.01) discard;
  }
`;

// ---------- diamantes ----------
const diamanteComun = /* glsl */ `
  attribute vec4 seed;
  // Salen disparados de su joya, dan vueltas por fuera del marco y al final caen como lluvia.
  vec3 vuela(float id, out float mide, out float gira) {
    float s = momento.y - 1.7 * azar(id + 1.0), queda = momento.z - momento.y, sale = 1.0 - exp(-2.2 * max(0.0, s)), sentido = mod(id, 3.0) < 0.5 ? -1.0 : 1.0;
    float g = azar(id + 5.0) * 6.283 + sentido * time * (0.35 + 0.35 * azar(id + 9.0)), lejos = 0.06 + 0.3 * alcance * azar(id + 13.0);
    vec3 da = vec3(cos(g) * (0.5 + lejos), sin(g) * (0.5 * aspect * 0.92 + lejos * 0.5), 0.14 + 0.55 * alcance * (0.5 + 0.5 * sin(g * 2.0 + id)));
    vec3 p = mix(enCuadro(seed.xy) + vec3(0.0, 0.0, 0.03), da, sale);
    p.z += 0.35 * alcance * sin(3.14159 * sale);
    float cae = max(0.0, 1.5 - queda); p.y -= 0.9 * cae * cae;
    gira = time * (1.2 + 1.6 * azar(id + 17.0)) + id * 2.0;
    mide = s <= 0.0 ? 0.0 : tamano * (0.45 + 1.0 * pow(azar(id + 21.0), 1.6)) * smoothstep(0.0, 0.5, s) * smoothstep(0.0, 0.35, queda) * fuerza * step(0.95, reveal);
    return p;
  }
`;
const diamanteVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${diamanteComun}
  varying vec3 vN, vOjo, vCara;
  varying float vId;
  void main() {
    float id = float(gl_InstanceID), mide, g; vec3 lugar = vuela(id, mide, g);
    float c = cos(g), s = sin(g), l = 0.5 + 0.35 * sin(g * 0.37), e = cos(l), f = sin(l);
    mat3 giro = mat3(1.0, 0.0, 0.0, 0.0, e, f, 0.0, -f, e) * mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
    vN = normalize((modelViewMatrix * vec4(giro * normal, 0.0)).xyz); vCara = normal; vId = id;
    vec4 vista = modelViewMatrix * vec4(lugar + giro * position * mide, 1.0);
    vOjo = -vista.xyz;
    gl_Position = mide > 0.0 ? projectionMatrix * vista : FUERA;
  }
`;
const diamanteFragment = /* glsl */ `
  uniform vec3 tinte;
  varying vec3 vN, vOjo, vCara;
  varying float vId;
  // Un salón con muchas lámparas: lo que ve cada faceta al reflejar y al refractar.
  float salon(vec3 r) { float a = sin(r.x * 9.0 + 1.3) * sin(r.y * 11.0 + 0.4) * sin(r.z * 8.0 + 2.1); return 0.10 + 0.32 * smoothstep(-0.3, 0.6, r.y) + 1.5 * smoothstep(0.22, 0.5, a) + 0.5 * smoothstep(0.12, 0.3, -a); }
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo), r = reflect(-ojo, n), d = refract(-ojo, n, 0.42) + vCara * 0.9;
    // Cada color se dobla distinto: de ahí los destellos de arcoíris.
    vec3 fuego = vec3(salon(d * 1.00), salon(d * 1.045), salon(d * 1.09)), brillo = vec3(salon(r));
    float canto = pow(1.0 - max(0.0, dot(n, ojo)), 3.0);
    vec3 color = mix(fuego * mix(vec3(1.0), tinte, 0.6), brillo, 0.22 + 0.6 * canto) + 0.06 * tinte;
    gl_FragColor = vec4(color, 1.0);
  }
`;
const chispaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${diamanteComun}
  varying vec2 vPunto;
  varying float vLuz;
  void main() {
    float id = float(gl_InstanceID), mide, g; vec3 lugar = vuela(id, mide, g);
    vLuz = pow(max(0.0, sin(g * 1.7 + id)), 14.0); vPunto = position.xy * 2.0;
    gl_Position = mide > 0.0 && vLuz > 0.03 ? deCara(lugar + vec3(0.0, mide * 0.3, mide), position.xy * 2.0 * mide * (2.2 + 2.2 * vLuz)) : FUERA;
  }
`;
const chispaFragment = /* glsl */ `
  varying vec2 vPunto;
  varying float vLuz;
  void main() {
    vec2 p = abs(vPunto); float cruz = exp(-p.x * 34.0 - p.y * 3.6) + exp(-p.y * 34.0 - p.x * 3.6) + exp(-dot(p, p) * 60.0);
    gl_FragColor = vec4(vec3(1.0), clamp(cruz * vLuz, 0.0, 1.0) * smoothstep(1.0, 0.6, length(p)));
    if (gl_FragColor.a < 0.01) discard;
  }
`;

// ---------- besos ----------
const besoVertex = (comun) => /* glsl */ `
  ${base(comun)}
  attribute vec4 seed;
  varying vec2 vPunto;
  varying float vAlfa, vCorazon, vFrunce;
  varying vec3 vTono;
  void main() {
    float id = float(gl_InstanceID), a = momento.x, llega = ${BESO.toFixed(2)};
    vec3 boca = enCuadro(centro.xy) + vec3(0.0, 0.0, 0.02), cerca = vec3(0.0, 0.08 * aspect, 0.3 + 0.55 * alcance), lugar;
    float mide, giro = 0.0;
    vTono = tinte; vCorazon = 0.0; vFrunce = 0.0;
    if (id < 0.5) {
      // El beso grande: se despega de los labios, vuela en curva hacia quien mira, se frunce y truena.
      float v = clamp(a / llega, 0.0, 1.0), e = v * v * (3.0 - 2.0 * v), hace = max(0.0, a - llega) * momento.z;
      lugar = mix(boca, cerca, e) + vec3(0.2 * sin(3.14159 * v), 0.06 * sin(6.28318 * v), 0.0);
      vFrunce = smoothstep(0.72, 0.93, v) * smoothstep(0.12, 0.0, hace);
      mide = mix(centro.z, 0.2 + tamano * 2.4, e) * (1.0 - 0.16 * vFrunce) * (1.0 + 1.1 * (1.0 - exp(-7.0 * hace)));
      giro = 0.22 * sin(v * 7.0) * (1.0 - v);
      vAlfa = smoothstep(0.0, 0.06, v) * (1.0 - smoothstep(0.02, 0.4, hace));
    } else {
      // Con el golpe salen besos chicos y corazones que se quedan flotando por fuera del cuadro.
      float t = (a - llega) * momento.z - 0.25 * azar(id + 2.0), g = azar(id) * 6.28318, queda = momento.z * (1.0 - a), sale = 1.0 - exp(-2.0 * max(0.0, t));
      vec3 d = vec3(sign(cos(g)) * (0.42 + 0.55 * alcance * azar(id + 4.0)), sin(g) * aspect * (0.3 + 0.28 * azar(id + 6.0)), -0.3 + 0.75 * alcance * azar(id + 8.0));
      lugar = cerca + d * sale + vec3(0.05 * sin(time * 1.4 + id * 2.0), 0.075 * t, 0.0);
      mide = tamano * (0.75 + 1.5 * azar(id + 10.0)) * smoothstep(0.0, 0.3, t) * (1.0 + 0.12 * golpe(time));
      giro = 0.45 * sin(time * 1.1 + id * 1.7); vCorazon = step(0.55, azar(id + 12.0));
      vTono = azar(id + 14.0) < 0.6 ? tinte : azar(id + 16.0) < 0.5 ? vec3(1.0, 0.36, 0.52) : vec3(0.05, 0.66, 0.68);
      vAlfa = step(0.0, t) * smoothstep(0.0, 0.7, queda);
    }
    vPunto = position.xy * 2.0;
    float c = cos(giro), s = sin(giro);
    gl_Position = vAlfa * fuerza > 0.01 && reveal > 0.95 ? deCara(lugar, vec2(c * vPunto.x - s * vPunto.y, s * vPunto.x + c * vPunto.y) * mide) : FUERA;
  }
`;
const besoFragment = /* glsl */ `
  uniform float fuerza;
  varying vec2 vPunto;
  varying float vAlfa, vCorazon, vFrunce;
  varying vec3 vTono;
  // Relieve de unos labios: dos cojines que se juntan en medio; negativo es fuera.
  float labios(vec2 p) {
    p.x *= 1.06 + 0.5 * vFrunce; p.y *= 1.12 - 0.2 * vFrunce;
    float x = p.x, w = max(0.0, 1.0 - x * x), boca = 0.045 * cos(x * 4.6) - 0.02 + 0.05 * x * x, abre = 0.05 * w * (1.0 + vFrunce);
    float techo = 0.5 * pow(w, 0.85) * (1.0 - 0.24 * exp(-x * x * 34.0)), piso = -0.6 * pow(w, 0.72);
    float a = (p.y - boca - abre) / max(0.001, techo - boca - abre), b = (p.y - boca + abre) / min(-0.001, piso - boca + abre), t = p.y > boca ? a : b;
    float h = t * (1.0 - t) * 4.0;
    return min(h, w * 6.0) ;
  }
  float corazon(vec2 p) { p = p * 1.12 + vec2(0.0, 0.1); p.x = abs(p.x); float d = p.y + p.x > 1.0 ? length(p - vec2(0.25, 0.75)) - 0.3535 : sqrt(min(dot(p - vec2(0.0, 1.0), p - vec2(0.0, 1.0)), dot(p - 0.5 * max(p.x + p.y, 0.0), p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y); return -d * 3.4; }
  float alto(vec2 p) { return vCorazon > 0.5 ? corazon(p + vec2(0.0, 0.5)) : labios(p); }
  float bulto(vec2 p) { return sqrt(clamp(alto(p), 0.0, 1.0)); }
  void main() {
    // Entre los dos labios se ve la sombra de la boca, no lo de atrás.
    float h = alto(vPunto), x = vPunto.x * (1.06 + 0.5 * vFrunce), y = vPunto.y * (1.12 - 0.2 * vFrunce), w = max(0.0, 1.0 - x * x);
    if (vCorazon < 0.5 && w > 0.02 && abs(y - 0.045 * cos(x * 4.6) + 0.02 - 0.05 * x * x) < 0.05 * w * (1.0 + vFrunce) + 0.012 && h < 0.12) { gl_FragColor = vec4(0.16, 0.01, 0.03, clamp(vAlfa * fuerza, 0.0, 1.0)); return; }
    float borde = max(0.02, fwidth(h)), alfa = smoothstep(0.0, borde * 1.6, h) * clamp(vAlfa * fuerza, 0.0, 1.0);
    if (alfa < 0.02) discard;
    const float e = 0.03;
    vec2 cuesta = vec2(bulto(vPunto + vec2(e, 0.0)) - bulto(vPunto - vec2(e, 0.0)), bulto(vPunto + vec2(0.0, e)) - bulto(vPunto - vec2(0.0, e))) / (2.0 * e);
    // Las rayitas finas de los labios, que se marcan más al fruncirse.
    if (vCorazon < 0.5) cuesta.x += (0.16 + 0.35 * vFrunce) * sin(vPunto.x * 46.0 + vPunto.y * 5.0 * sign(vPunto.x)) * (1.0 - bulto(vPunto) * 0.6);
    vec3 n = normalize(vec3(-cuesta * 0.42, 1.0)), luz = normalize(vec3(-0.4, 0.75, 0.62));
    float claro = 0.5 + 0.5 * dot(n, luz), brillo = pow(max(0.0, dot(reflect(-luz, n), vec3(0.0, 0.0, 1.0))), 42.0), tira = pow(max(0.0, dot(n, normalize(vec3(0.25, -0.35, 1.0)))), 60.0);
    vec3 color = vTono * mix(vec3(0.28, 0.16, 0.24), vec3(1.12), claro * claro) + vec3(1.0, 0.93, 0.92) * (brillo * 0.95 + tira * 0.22) + vTono * 0.25 * pow(1.0 - n.z, 2.0);
    gl_FragColor = vec4(color, alfa);
  }
`;

// Una cámara de fuelle corto con su flash de plato; cada vértice sabe de qué está hecho.
function camaraDeEstudio() {
  const partes = [
    [new THREE.BoxGeometry(1, 0.62, 0.36), 0, [0, 0, 0]], [new THREE.BoxGeometry(1.04, 0.1, 0.4), 1, [0, 0.33, 0]], [new THREE.BoxGeometry(1.04, 0.06, 0.4), 1, [0, -0.31, 0]],
    [new THREE.BoxGeometry(0.34, 0.16, 0.3), 1, [0.05, 0.45, 0]], [new THREE.CylinderGeometry(0.29, 0.31, 0.14, 28).rotateX(Math.PI / 2), 1, [0, -0.04, 0.24]], [new THREE.CylinderGeometry(0.23, 0.24, 0.2, 28).rotateX(Math.PI / 2), 0, [0, -0.04, 0.38]],
    [new THREE.CylinderGeometry(0.25, 0.25, 0.05, 28).rotateX(Math.PI / 2), 1, [0, -0.04, 0.48]], [new THREE.SphereGeometry(0.2, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.3), 2, [0, -0.04, 0.505]],
    [new THREE.CylinderGeometry(0.045, 0.045, 0.72, 12), 1, [-0.4, 0.66, 0.02]], [new THREE.CylinderGeometry(0.07, 0.07, 0.06, 12), 1, [0.34, 0.42, 0]],
    [new THREE.SphereGeometry(0.36, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 1, 0.55), 3, [-0.4, 0.98, 0.26]], [new THREE.CircleGeometry(0.345, 28), 3, [-0.4, 0.98, 0.2]], [new THREE.TorusGeometry(0.355, 0.018, 8, 32), 1, [-0.4, 0.98, 0.26]], [new THREE.SphereGeometry(0.1, 14, 10), 4, [-0.4, 0.98, 0.25]],
  ];
  const position = [], normal = [], uv = [], parte = [], indice = [];
  for (const [g, de, lugar] of partes) {
    const desde = position.length / 3;
    g.translate(...lugar);
    position.push(...g.attributes.position.array); normal.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    for (let i = 0; i < g.attributes.position.count; i++) parte.push(de);
    for (const i of g.index.array) indice.push(i + desde);
    g.dispose();
  }
  const junta = new THREE.BufferGeometry();
  junta.setIndex(indice);
  for (const [n, datos, de] of [["position", position, 3], ["normal", normal, 3], ["uv", uv, 2], ["parte", parte, 1]]) junta.setAttribute(n, new THREE.Float32BufferAttribute(datos, de));
  return junta;
}
// Corte brillante de ocho lados, con cada faceta plana.
function diamante() {
  const g = new THREE.LatheGeometry([[0, -1], [0.55, -0.45], [1, 0], [0.94, 0.1], [0.6, 0.38], [0, 0.38]].map(([x, y]) => new THREE.Vector2(Math.max(0.0001, x), y)), 8).toNonIndexed();
  g.computeVertexNormals();
  return g;
}

const instanciada = (forma, extra, cuantas) => {
  const g = new THREE.InstancedBufferGeometry();
  g.index = forma.index;
  for (const n in forma.attributes) g.setAttribute(n, forma.attributes[n]);
  if (extra) g.setAttribute("seed", extra);
  g.instanceCount = cuantas;
  return g;
};

export function crearGlamour({ material, comun, propios, codigo, semillas }) {
  const suyos = { ...propios, centro: { value: new THREE.Vector4(0.5, 0.5, 0.1, 0) }, momento: { value: new THREE.Vector4(0, 0, 1, 0) }, cuantasBarras: { value: 6 } };
  const plano = () => new THREE.PlaneGeometry(1, 1), luz = { transparent: true, depthWrite: false };
  // El dato por copia va en la principal porque ahí lo reparte el motor; la hija usa el mismo.
  const datos = new THREE.InstancedBufferAttribute(semillas, 4);
  const con = (malla, orden, hija) => { malla.renderOrder = orden; if (hija) { hija.frustumCulled = false; hija.renderOrder = 4; malla.add(hija); malla.onBeforeRender = () => { hija.geometry.instanceCount = malla.geometry.instanceCount; }; } return malla; };
  if (codigo === 40) return con(new THREE.Mesh(instanciada(plano(), datos, 1), material(besoVertex(comun), besoFragment, luz, suyos)), 5);
  if (codigo === 41) return con(new THREE.Mesh(instanciada(camaraDeEstudio(), datos, 1), material(camaraVertex(comun), camaraFragment, { side: THREE.DoubleSide }, suyos)), 0, new THREE.Mesh(instanciada(plano(), null, 1), material(flashVertex(comun), flashFragment, { ...luz, depthTest: false }, suyos)));
  if (codigo === 42) return con(new THREE.Mesh(instanciada(diamante(), datos, 1), material(diamanteVertex(comun), diamanteFragment, {}, suyos)), 0, new THREE.Mesh(instanciada(plano(), datos, 1), material(chispaVertex(comun), chispaFragment, luz, suyos)));
  if (codigo === 43) return con(new THREE.Mesh(instanciada(new THREE.PlaneGeometry(1, 1, 1, 12), datos, 4), material(hazVertex(comun), hazFragment, luz, suyos)), 2);
  if (codigo === 44) return con(new THREE.Mesh(instanciada(new THREE.PlaneGeometry(1, 1, 110, 36), datos, 3), material(telonVertex(comun), telonFragment, { side: THREE.DoubleSide }, suyos)), 0);
  return con(new THREE.Mesh(instanciada(plano(), datos, 1), material(focoVertex(comun), focoFragment, luz, suyos)), 2);
}

// Qué tan abierto va el telón en este momento del ciclo: se abre al empezar y se cierra justo antes de repetir.
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const aperturaDe = (t, duracion) => suave(0.5, 2.9, t) * (1 - suave(duracion - 1.7, duracion - 0.15, t));
