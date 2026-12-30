// Fiesta de lujo: signos de pesos de oro que saltan de los ojos como en caricatura, lluvia de billetes de fantasía,
// una botella que descorcha, lingotes que se apilan al pie del cuadro y una corona con piedras que gira arriba.
import * as THREE from "three";
import { COMPAS } from "./fiesta.js";
import { metal } from "./juego.js";

export const base = (comun) => /* glsl */ `
  ${comun}
  uniform float fuerza, alcance, tamano;
  uniform vec3 tinte;
  uniform vec4 momento, golpes; // avance, segundos y duración de su horario; segundos desde cada golpe (negativo si falta)
  const vec4 FUERA = vec4(2.0, 2.0, 2.0, 1.0);
  float azar(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  float pulso() { return exp(-5.0 * fract(time * ${COMPAS.toFixed(2)})); }
  mat3 gira(vec3 e, float a) { float c = cos(a), s = sin(a), o = 1.0 - c; return mat3(c + e.x * e.x * o, e.x * e.y * o + e.z * s, e.x * e.z * o - e.y * s, e.x * e.y * o - e.z * s, c + e.y * e.y * o, e.y * e.z * o + e.x * s, e.x * e.z * o + e.y * s, e.y * e.z * o - e.x * s, c + e.z * e.z * o); }
  // Orillas de lo que de verdad se ve: la impresión puede recortar la obra.
  vec4 orillas() { return vec4(enCuadro(area.xy).xy, enCuadro(area.xy + area.zw).xy); }
  // Llega rebotando y al final se recoge.
  float cae(float t) { return t < 0.0 ? 1.0 : t < 0.42 ? 1.0 - (t / 0.42) * (t / 0.42) : 0.16 * exp(-4.5 * (t - 0.42)) * abs(sin((t - 0.42) * 10.0)); }
  float seRecoge() { return smoothstep(0.0, 0.7, momento.z - momento.y) * step(0.95, reveal); }
  // A qué golpe le toca cada pieza: el último, el fuerte, se lleva casi la mitad.
  int turno(float id) { float r = azar(id + 0.5); return r < 0.18 ? 0 : r < 0.36 ? 1 : r < 0.55 ? 2 : 3; }
`;
const oroFragment = /* glsl */ `
  varying vec3 vN, vOjo, vTono;
  varying float vBrilla;
  ${metal}
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo); if (dot(n, ojo) < 0.0) n = -n;
    gl_FragColor = vec4(pulido(vTono, n, ojo) + vTono * vBrilla, 1.0);
  }
`;

export const conFigura = /* glsl */ `
  uniform vec4 pose, andar, base0; // cómo se movió la figura que sale, y su centro con la altura de sus pies
  // Dónde queda un punto de la obra que va pegado a la figura.
  vec3 pegado(vec2 p) {
    vec3 d = enCuadro(p) - base0.xyz; float cx = cos(pose.y), sx = sin(pose.y), cy = cos(pose.z), sy = sin(pose.z);
    d = vec3(d.x, cx * d.y, sx * d.y); d = vec3(cy * d.x + sy * d.z, d.y, -sy * d.x + cy * d.z);
    d.xy = vec2(d.x, d.y - base0.w) * andar.z + vec2(0.0, base0.w) + andar.xy;
    return base0.xyz + d + vec3(0.0, 0.0, pose.x);
  }
`;

// ---------- signos ----------
const signoVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${conFigura}
  uniform vec4 ojos[2]; // centro, medio alto y ladeo de cada ojo pintado
  varying vec3 vN, vOjo, vTono;
  varying float vBrilla;
  void main() {
    float id = float(gl_InstanceID); int cual = int(mod(id, 2.0)); vec4 o = ojos[cual];
    // Los ojos siguen a la cabeza: el mismo giro y tamaño con que ella sale.
    vec3 ojo = pegado(o.xy) + vec3(0.0, 0.0, 0.05), lugar; mat3 m; float mide;
    vTono = tinte; vBrilla = 0.0;
    if (id < 1.5) {
      // Salen disparados con resorte y vueltas de tragamonedas, tiemblan y regresan un poco.
      float t = momento.y - 0.18 * id, sale = t < 0.0 ? 0.0 : 1.0 - exp(-6.0 * t) * cos(t * 13.0), bota = 0.0, vuelta = 6.28318 * smoothstep(0.0, 0.8, t);
      for (int k = 0; k < 4; k++) { float g = golpes[k] - 0.09 * id; if (g > 0.0) { float f = k == 3 ? 1.6 : 1.0; bota += f * exp(-2.1 * g) * abs(cos(g * 7.0)) * smoothstep(0.0, 0.07, g); vuelta += 6.28318 * (k == 3 ? 3.0 : 1.0) * (1.0 - pow(1.0 - min(1.0, g / (k == 3 ? 1.7 : 0.95)), 3.0)); } }
      sale *= seRecoge(); mide = o.z * andar.z * sale * (1.04 + 0.10 * pulso() + 0.42 * bota);
      lugar = ojo + vec3((float(cual) - 0.5) * 0.10 * bota, 0.03 * bota, 0.03 * sale + 0.26 * alcance * bota);
      m = gira(vec3(0.0, 0.0, 1.0), o.w + 0.08 * sin(time * 2.0 + id * 2.0)) * gira(vec3(0.0, 1.0, 0.0), vuelta + 0.22 * sin(time * 1.6 + id));
      vBrilla = 0.10 + 0.5 * min(1.0, bota);
    } else {
      // Con cada golpe brotan más, chicos, y caen girando.
      int g = turno(id); float t = golpes[g] - 0.35 * azar(id + 9.0), a = azar(id + 1.0) * 6.28318, abre = (0.2 + 0.5 * azar(id + 2.0)) * (0.5 + alcance);
      vec3 v = vec3(cos(a) * abre, 0.35 + 0.5 * azar(id + 3.0), (0.2 + 0.5 * azar(id + 4.0)) * alcance);
      lugar = ojo + v * t + vec3(0.0, -0.6 * t * t, 0.0);
      mide = (0.014 + 0.035 * tamano) * (0.7 + 0.7 * azar(id + 5.0)) * smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(2.0, 2.7, t));
      m = gira(normalize(vec3(azar(id + 6.0) - 0.5, 1.0, azar(id + 7.0) - 0.5)), t * (4.0 + 5.0 * azar(id + 8.0)) + id);
      if (t < 0.0) mide = 0.0;
    }
    mide *= fuerza;
    vN = normalize((modelViewMatrix * vec4(m * normal, 0.0)).xyz);
    vec4 v = modelViewMatrix * vec4(lugar + m * position * mide, 1.0); vOjo = -v.xyz;
    gl_Position = mide > 0.001 ? projectionMatrix * v : FUERA;
  }
`;

// ---------- billetes ----------
const billeteVertex = (comun) => /* glsl */ `
  ${base(comun)}
  varying vec3 vN, vOjo;
  varying vec2 vU;
  void main() {
    float id = float(gl_InstanceID), t; vec4 o = orillas(); vec3 lugar, eje = normalize(vec3(azar(id + 6.0) - 0.5, 0.6 * (azar(id + 7.0) - 0.5), azar(id + 8.0) - 0.5)); float giro, hay = seRecoge();
    float alto = o.w - o.y, ladea = azar(id + 5.0) * 6.28318;
    if (azar(id + 11.0) < 0.5) {
      // Llueven sin parar a los lados y por detrás; pocos cruzan frente a la obra.
      float dura = 4.2 + 2.2 * azar(id + 1.0), vuelta = (momento.y + dura * azar(id + 2.0)) / dura, edad = fract(vuelta), n = floor(vuelta), x = (azar(id + 3.0 + n * 1.7) - 0.5) * 2.0;
      float cruza = step(abs(x), 0.62); t = edad * dura;
      lugar = vec3(x * (0.75 + 0.35 * alcance) + 0.07 * sin(t * 2.2 + ladea), o.w + 0.35 - edad * (alto + 0.75), cruza > 0.5 && azar(id + n) > 0.22 ? -0.10 - 0.12 * azar(id + 4.0) : 0.16 + 0.34 * azar(id + 4.0));
      giro = ladea + t * (0.7 + 1.1 * azar(id + 9.0)); hay *= smoothstep(0.0, 0.08, edad) * smoothstep(1.0, 0.92, edad) * step(0.0, momento.y - edad * dura + 0.6);
    } else {
      // En los golpes estallan desde atrás del marco hacia quien mira y luego bajan meciéndose.
      int g = turno(id); t = golpes[g] - 0.2 * azar(id + 9.0); float a = 2.39996 * id; vec2 d = vec2(cos(a), sin(a));
      float va = 1.0 - exp(-2.6 * max(0.0, t)); vec2 lejos = d * vec2(0.40 + 0.55 * alcance * azar(id + 3.0), (0.36 + 0.42 * alcance * azar(id + 4.0)) * alto);
      lugar = vec3(d * vec2(0.36, 0.38 * alto), -0.06) + vec3(lejos * va, (0.1 + 0.75 * alcance * azar(id + 2.0)) * va) + vec3(0.06 * sin(t * 2.4 + ladea) * va, -0.13 * t * smoothstep(0.4, 1.4, t), 0.0);
      giro = ladea + 7.0 * va + t * 0.8; hay *= smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(2.6, 3.6, t));
    }
    float mide = (0.055 + 0.13 * tamano) * (0.8 + 0.4 * azar(id + 10.0)) * hay * fuerza;
    // Papel: se arquea y le corre una onda.
    float dobla = 0.55 * sin(t * 2.3 + ladea), onda = 0.055, f = position.x * 7.0 + t * 6.0 + ladea;
    vec3 p = vec3(position.x, position.y * 0.44, dobla * position.x * position.x + onda * sin(f)), n = normalize(vec3(-(2.0 * dobla * position.x + onda * 7.0 * cos(f)), 0.0, 1.0));
    mat3 m = gira(eje, giro) * gira(vec3(0.0, 0.0, 1.0), ladea);
    vU = uv; vN = normalize((modelViewMatrix * vec4(m * n, 0.0)).xyz);
    vec4 v = modelViewMatrix * vec4(lugar + m * p * mide, 1.0); vOjo = -v.xyz;
    gl_Position = mide > 0.001 ? projectionMatrix * v : FUERA;
  }
`;
const billeteFragment = /* glsl */ `
  varying vec3 vN, vOjo;
  varying vec2 vU;
  // Signo de pesos dibujado con dos medias vueltas y una barra.
  float signo(vec2 p, float g) {
    vec2 q = p.y > 0.0 ? p : -p; vec2 c = q - vec2(0.0, 0.25); float a = atan(c.y, c.x);
    float s = a > -1.65 && a < 0.35 ? min(length(c - 0.25 * vec2(cos(0.35), sin(0.35))), length(c - vec2(0.0, -0.25))) : abs(length(c) - 0.25);
    return min(s - g, max(abs(p.x) - g * 0.6, abs(p.y) - 0.68));
  }
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo); if (dot(n, ojo) < 0.0) n = -n;
    // Billete de fantasía, dibujado aquí: no copia ninguno de verdad.
    vec2 p = vec2((vU.x - 0.5) * 2.27, vU.y - 0.5), b = vec2(1.135, 0.5) - abs(p); float e = min(b.x, b.y), w = fwidth(p.x) + 0.004;
    vec3 papel = vec3(0.80, 0.86, 0.68), tinta = vec3(0.05, 0.30, 0.17);
    float r = length(p / vec2(1.25, 1.0)), raya = 0.5 + 0.5 * sin(60.0 * r + 5.0 * sin(atan(p.y, p.x) * 8.0));
    float d = 0.22 * raya * smoothstep(0.3, 0.42, r);
    d = max(d, smoothstep(w, 0.0, abs(e - 0.075) - 0.022)); d = max(d, 0.75 * smoothstep(w, 0.0, abs(e - 0.13) - 0.006));
    d = max(d, smoothstep(w, -w, r - 0.33)); d = mix(d, 0.0, smoothstep(w, -w, signo(p * 2.7, 0.10) / 2.7));
    vec2 q = vec2(abs(p.x) - 0.80, p.y); d = max(d, smoothstep(w, -w, abs(length(q) - 0.15) - 0.018)); d = max(d, smoothstep(w, -w, signo(q * 5.8 * vec2(sign(p.x), 1.0), 0.11) / 5.8));
    float luz = 0.42 + 0.62 * max(0.0, dot(n, normalize(vec3(-0.3, 0.55, 0.75)))) + 0.10 * n.y;
    gl_FragColor = vec4(mix(papel, tinta, d) * luz + 0.16 * pow(max(0.0, dot(reflect(-ojo, n), normalize(vec3(-0.4, 0.6, 0.7)))), 12.0), 1.0);
  }
`;

// ---------- botella ----------
const botellaComun = /* glsl */ `
  // De pie a la izquierda, apenas ladeada hacia afuera; se agita antes de cada golpe y retrocede al disparar.
  float ladeo() { float a = 0.24 + 0.05 * sin(time * 1.3); for (int k = 0; k < 4; k++) { float g = golpes[k]; a += 0.10 * sin(g * 46.0) * smoothstep(-0.9, -0.1, g) * step(g, 0.0) + (g > 0.0 ? 0.20 * exp(-3.0 * g) * cos(g * 9.0) : 0.0); } return a; }
  float largoBotella() { return 0.34 + 0.30 * tamano; }
  vec3 pieBotella() { vec4 o = orillas(); return vec3(o.x - 0.05 - 0.9 * (1.0 - smoothstep(0.0, 0.8, momento.y)) - 0.9 * (1.0 - smoothstep(0.0, 0.8, momento.z - momento.y)), o.y - 0.02, 0.20); }
  vec3 ejeBotella() { float a = ladeo(); return vec3(-sin(a), cos(a), 0.12); }
`;
const botellaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${botellaComun}
  varying vec3 vN, vOjo, vP;
  void main() {
    float a = ladeo(), l = largoBotella(), id = float(gl_InstanceID); vec3 p = position, lugar = pieBotella(); mat3 m = gira(vec3(0.0, 0.0, 1.0), a);
    if (id > 0.5) {
      // La segunda copia es el corcho: sale volando con el primer golpe.
      float g = max(0.0, golpes.x); p = vec3(p.x * 0.42, (p.y - 0.5) * 0.10, p.z * 0.42);
      lugar += m * vec3(0.0, 1.02 * l, 0.0) + vec3(-0.35, 1.5, 0.55) * g + vec3(0.0, -0.9 * g * g, 0.0); m = m * gira(vec3(0.8, 0.0, 0.6), g * 13.0);
      if (g > 2.4) l = 0.0;
    }
    vP = vec3(position.xy, id); vN = normalize((modelViewMatrix * vec4(m * normal, 0.0)).xyz);
    vec4 v = modelViewMatrix * vec4(lugar + m * p * l, 1.0); vOjo = -v.xyz;
    gl_Position = fuerza > 0.01 && l > 0.0 && reveal > 0.95 ? projectionMatrix * v : FUERA;
  }
`;
const botellaFragment = /* glsl */ `
  varying vec3 vN, vOjo, vP;
  ${metal}
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo); float y = vP.y;
    if (vP.z > 0.5) { gl_FragColor = vec4(vec3(0.78, 0.56, 0.34) * (0.5 + 0.6 * max(0.0, dot(n, normalize(vec3(-0.3, 0.6, 0.7))))), 1.0); return; }
    // Etiqueta negra entre filos de oro, y cápsula arrugada en el cuello.
    float etiqueta = step(0.16, y) * step(y, 0.44), filo = step(0.185, y) * step(y, 0.197) + step(0.403, y) * step(y, 0.415), cuello = step(0.70, y);
    vec3 oro = vec3(0.98, 0.70, 0.22); n = normalize(n + cuello * 0.10 * vec3(sin(y * 230.0), cos(y * 170.0), 0.0));
    vec3 color = pulido(oro, n, ojo); if (etiqueta > 0.5 && filo < 0.5) color = vec3(0.035, 0.03, 0.04) + 0.35 * pow(max(0.0, dot(reflect(-ojo, n), normalize(vec3(-0.5, 0.6, 0.65)))), 10.0);
    gl_FragColor = vec4(color, 1.0);
  }
`;
const espumaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${botellaComun}
  varying vec3 vN, vOjo;
  varying float vOro;
  void main() {
    float id = float(gl_InstanceID); int cual = turno(id); bool fuerte = cual == 3;
    float t = golpes[cual] - (fuerte ? 1.9 : 0.6) * pow(azar(id + 9.0), 1.7); vec3 eje = ejeBotella();
    vec3 v = (eje + 0.42 * (vec3(azar(id + 1.0), azar(id + 2.0), azar(id + 3.0)) - 0.5)) * (0.75 + 0.75 * azar(id + 4.0)) * (0.55 + alcance) * (fuerte ? 1.25 : 0.95) + vec3(0.0, 0.0, 0.55 * azar(id + 6.0) * alcance);
    vec3 lugar = pieBotella() + eje * largoBotella() * 1.02 + v * t + vec3(0.0, -0.95 * t * t, 0.0);
    float mide = (0.007 + 0.044 * tamano * pow(azar(id + 5.0), 2.5)) * (1.0 + 1.3 * smoothstep(0.0, 0.5, t)) * smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(1.2, 1.9, t)) * fuerza;
    vOro = step(0.68, azar(id + 7.0)); vN = normalize((modelViewMatrix * vec4(normal, 0.0)).xyz);
    vec4 w = modelViewMatrix * vec4(lugar + position * mide, 1.0); vOjo = -w.xyz;
    gl_Position = t > 0.0 && mide > 0.0003 ? projectionMatrix * w : FUERA;
  }
`;
const espumaFragment = /* glsl */ `
  varying vec3 vN, vOjo;
  varying float vOro;
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo); float canto = pow(1.0 - max(0.0, dot(n, ojo)), 2.0), sol = max(0.0, dot(n, normalize(vec3(-0.35, 0.7, 0.6)))), chispa = pow(max(0.0, dot(reflect(-ojo, n), normalize(vec3(-0.4, 0.6, 0.7)))), 22.0);
    vec3 color = mix(vec3(1.0, 0.97, 0.88) * (0.66 + 0.4 * sol), vec3(1.0, 0.78, 0.30) * (0.55 + 0.5 * sol) + 0.4 * canto, vOro) + chispa;
    gl_FragColor = vec4(color, 1.0);
  }
`;

// ---------- lingotes ----------
const LINGOTES = [6, 5, 4]; // de abajo hacia arriba
const lingoteVertex = (comun) => /* glsl */ `
  ${base(comun)}
  attribute vec4 rueda; // lugar en su fila (-1 a 1), fila, turno
  varying vec3 vN, vOjo, vTono;
  varying float vBrilla;
  void main() {
    // Caen de uno en uno, a contratiempo, y suenan al acomodarse.
    float id = float(gl_InstanceID), t = momento.y - 0.3125 * rueda.z, alto = cae(t), queda = seRecoge(); vec4 o = orillas();
    float w = (o.z - o.x) / 6.0, h = w * 0.36, brinco = 0.0; for (int k = 0; k < 4; k++) { float g = golpes[k] - 0.02 * id; if (g > 0.0) brinco += (k == 3 ? 0.055 : 0.022) * exp(-4.0 * g) * abs(sin(g * 9.0)); }
    vec3 lugar = vec3((o.x + o.z) * 0.5 + rueda.x * w, o.y - 0.115 + h * rueda.y + 1.25 * alto + brinco * (1.0 + rueda.y) - 0.5 * (1.0 - queda), 0.17 - 0.012 * rueda.y);
    mat3 m = gira(vec3(0.0, 0.0, 1.0), (azar(id) - 0.5) * 3.0 * alto + 0.05 * (azar(id + 2.0) - 0.5)) * gira(vec3(0.0, 1.0, 0.0), 0.16 * (azar(id + 1.0) - 0.5) + 2.0 * alto);
    vTono = vec3(1.0, 0.72, 0.20); vBrilla = 0.8 * exp(-3.0 * abs(fract(time * 0.33) * 9.0 - rueda.x - 4.5));
    vN = normalize((modelViewMatrix * vec4(m * normal, 0.0)).xyz);
    vec4 v = modelViewMatrix * vec4(lugar + m * position * w * 0.47, 1.0); vOjo = -v.xyz;
    gl_Position = t > 0.0 && queda > 0.01 && fuerza > 0.01 ? projectionMatrix * v : FUERA;
  }
`;

// ---------- corona ----------
const coronaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${conFigura}
  uniform vec4 ojos[2]; // el primero dice dónde se posa
  attribute vec4 tono; // color y si es piedra
  varying vec3 vN, vOjo, vTono;
  varying float vBrilla;
  void main() {
    float t = momento.y, alto = cae(t), queda = seRecoge(), salta = 0.0, vuelta = time * 0.8;
    for (int k = 0; k < 4; k++) { float g = golpes[k]; if (g > 0.0) { salta += (k == 3 ? 0.20 : 0.08) * exp(-2.6 * g) * abs(sin(g * 6.0)); vuelta += 6.28318 * (k == 3 ? 2.0 : 0.5) * (1.0 - pow(1.0 - min(1.0, g / 1.4), 3.0)); } }
    float mide = (0.17 + 0.26 * tamano) * andar.z; mat3 m = gira(vec3(1.0, 0.0, 0.0), 0.30) * gira(vec3(0.0, 0.0, 1.0), 0.10 * sin(time * 1.4)) * gira(vec3(0.0, 1.0, 0.0), vuelta);
    // Se posa donde se marcó, o al centro del marco, y viaja con la figura.
    vec3 lugar = pegado(ojos[0].z > 0.0 ? ojos[0].xy : vec2(area.x + 0.5 * area.z, area.y + area.w)) + vec3(0.0, mide * 0.12 + 0.9 * alto + salta + 0.9 * (1.0 - queda), 0.10);
    vTono = tono.rgb; vBrilla = tono.a * (0.35 + 0.65 * pulso());
    vN = normalize((modelViewMatrix * vec4(m * normal, 0.0)).xyz);
    vec4 v = modelViewMatrix * vec4(lugar + m * position * mide, 1.0); vOjo = -v.xyz;
    gl_Position = t > 0.0 && queda > 0.01 && fuerza > 0.01 ? projectionMatrix * v : FUERA;
  }
`;

// ---------- formas ----------
// Junta varias formas en una; cada parte lleva su color (y 1 si es piedra).
export function juntar(partes) {
  const pos = [], nor = [], tono = [], indice = [];
  for (const [g, color = [1, 1, 1, 0]] of partes) {
    const van = pos.length / 3, p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); tono.push(...color); }
    if (g.index) for (const i of g.index.array) indice.push(van + i); else for (let i = 0; i < p.count; i++) indice.push(van + i);
    g.dispose();
  }
  const j = new THREE.BufferGeometry();
  j.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); j.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); j.setAttribute("tono", new THREE.Float32BufferAttribute(tono, 4));
  j.setIndex(indice);
  return j;
}
// Inflado, como globo de metal: un tubo en S con sus puntas redondas y dos barras.
function signo() {
  const s = [[0.62, 0.56], [0.32, 0.8], [-0.18, 0.82], [-0.56, 0.56], [-0.5, 0.2], [0, 0], [0.5, -0.2], [0.56, -0.56], [0.18, -0.82], [-0.32, -0.8], [-0.62, -0.56]], v = s.map(([x, y]) => new THREE.Vector3(x, y, 0));
  const bola = (x, y, r) => [new THREE.SphereGeometry(r, 10, 6).translate(x, y, 0)];
  return juntar([[new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v), 36, 0.19, 10)], bola(...s[0], 0.19), bola(...s[10], 0.19), ...[-0.13, 0.13].flatMap((x) => [[new THREE.CylinderGeometry(0.075, 0.075, 2.3, 8, 1, true).translate(x, 0, 0)], bola(x, 1.15, 0.075), bola(x, -1.15, 0.075)])]);
}
function lingote() {
  const f = new THREE.Shape([[-0.9, 0], [0.9, 0], [0.78, 0.62], [-0.78, 0.62]].map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(f, { depth: 0.7, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 2 }).translate(0, 0, -0.35);
}
const PIEDRAS = [[0.95, 0.06, 0.16], [0.05, 0.75, 0.38], [0.12, 0.35, 1]];
function corona(puntas = 8) {
  const lados = 128, filas = 5, pos = [], indice = [], oro = [1, 0.7, 0.2, 0], partes = [];
  for (let i = 0; i <= lados; i++) for (let j = 0; j <= filas; j++) {
    // Cada punta sube en curva y toda la pared se abre un poco hacia arriba.
    const a = (i / lados) * 2 * Math.PI, pico = Math.abs((((i / lados) * puntas) % 1) - 0.5) * 2, y = -0.42 + (j / filas) * (0.42 + 0.78 * (1 - pico) ** 1.5), r = 0.86 + 0.2 * (y + 0.42);
    pos.push(r * Math.sin(a), y, r * Math.cos(a));
  }
  for (let i = 0; i < lados; i++) for (let j = 0; j < filas; j++) { const a = i * (filas + 1) + j, b = a + filas + 1; indice.push(a, b, a + 1, b, b + 1, a + 1); }
  const pared = new THREE.BufferGeometry();
  pared.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); pared.setIndex(indice); pared.computeVertexNormals();
  partes.push([pared, oro]);
  for (const y of [-0.42, -0.08]) partes.push([new THREE.TorusGeometry(0.88 + 0.2 * (y + 0.42), 0.055, 8, 48).rotateX(Math.PI / 2).translate(0, y, 0), oro]);
  for (let k = 0; k < puntas; k++) {
    const a = ((k + 0.5) / puntas) * 2 * Math.PI, en = (g, r, y) => g.translate(r * Math.sin(a), y, r * Math.cos(a));
    partes.push([en(new THREE.SphereGeometry(0.115, 12, 8), 1.1, 0.84), oro], [en(new THREE.OctahedronGeometry(0.13, 0), 0.94, -0.25), [...PIEDRAS[k % 3], 1]], [en(new THREE.OctahedronGeometry(0.075, 0), 1.0, 0.2), [0.9, 0.95, 1, 1]]);
  }
  return juntar(partes);
}
function botella() {
  const perfil = [[0, 0], [0.128, 0], [0.14, 0.02], [0.14, 0.44], [0.132, 0.52], [0.09, 0.62], [0.058, 0.70], [0.05, 0.80], [0.047, 0.93], [0.06, 0.94], [0.06, 0.975], [0.047, 0.985], [0.045, 1.0], [0, 1.0]];
  return new THREE.LatheGeometry(perfil.map(([x, y]) => new THREE.Vector2(x, y)), 26);
}

export function crearLujo({ material, comun, propios, codigo }) {
  const vec4 = (...v) => ({ value: new THREE.Vector4(...v) });
  const pegadas = { ojos: { value: [vec4(0, 0, 0, 0).value, vec4(0, 0, 0, 0).value] }, pose: vec4(0, 0, 0, 0), andar: vec4(0, 0, 1, 1), base0: vec4(0, 0, 0, 0) };
  const suyos = { ...propios, momento: vec4(0, 0, 1, 0), golpes: vec4(-1, -1, -1, -1), boca: { value: new THREE.Vector3() } };
  const copias = (forma) => { const g = new THREE.InstancedBufferGeometry(); g.index = forma.index; for (const n in forma.attributes) g.setAttribute(n, forma.attributes[n]); return g; };
  const malla = (forma, vertice, fragmento, opciones = {}, extra = {}) => new THREE.Mesh(copias(forma), material(vertice(comun), fragmento, opciones, { ...suyos, ...extra }));
  if (codigo === 59) return malla(signo(), signoVertex, oroFragment, {}, pegadas);
  if (codigo === 60) return malla(new THREE.PlaneGeometry(2, 2, 12, 1), billeteVertex, billeteFragment, { side: THREE.DoubleSide });
  if (codigo === 61) {
    const cuerpo = malla(botella(), botellaVertex, botellaFragment, { side: THREE.DoubleSide }), espuma = malla(new THREE.SphereGeometry(1, 7, 5), espumaVertex, espumaFragment);
    espuma.geometry.instanceCount = 1100; espuma.frustumCulled = false; cuerpo.add(espuma);
    return cuerpo;
  }
  if (codigo === 62) {
    const pila = malla(lingote(), lingoteVertex, oroFragment), lista = LINGOTES.flatMap((n, fila) => Array.from({ length: n }, (_, k) => [k - (n - 1) / 2, fila]));
    // Cada fila se llena en desorden, pero nunca antes que la de abajo.
    const turnos = LINGOTES.flatMap((n, fila) => { const antes = LINGOTES.slice(0, fila).reduce((a, b) => a + b, 0); return Array.from({ length: n }, (_, k) => antes + ((k * (n % 3 ? 3 : 5)) % n)); });
    pila.geometry.setAttribute("rueda", new THREE.InstancedBufferAttribute(new Float32Array(lista.flatMap(([x, y], i) => [x, y, turnos[i], 0])), 4));
    pila.userData.ruedas = lista.length;
    return pila;
  }
  return malla(corona(), coronaVertex, oroFragment, { side: THREE.DoubleSide }, pegadas);
}
