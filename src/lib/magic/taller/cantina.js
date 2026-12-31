// Cantina a medianoche: las letras de la obra se vuelven de metal y salen del cuadro, una botella sirve un vaso con
// hielo, ruedan barriles de roble y el marco arde con la flama del alcohol. La botella no copia ninguna de verdad.
import * as THREE from "three";
import { metal } from "./juego.js";
import { base, juntar } from "./lujo.js";

const segundo = /* glsl */ `
  float seg() { return golpes.x + 5.0; } // segundos del ciclo: el primer golpe cae en el 5
  // Sirve dos veces: antes del primer golpe y durante los demás.
  const vec4 SIRVE = vec4(2.2, 4.5, 6.4, 9.6);
  float tramo(float a, float b) { return smoothstep(a, b, seg()); }
`;

// ---------- letras ----------
const letraVertex = (comun, hueco) => /* glsl */ `
  ${base(comun)}
  attribute vec3 letra; // centro de cada letra y su turno, de 0 a 1
  uniform vec4 grupo; // centro de todas
  varying vec3 vN, vOjo; varying float vBrilla, vSale;
  void main() {
    // Salen de izquierda a derecha, brincan como ola con la música y al final regresan a su hueco.
    float t = momento.y - 0.55 - 0.9 * letra.z, sale = t < 0.0 ? 0.0 : 1.0 - exp(-4.5 * t) * cos(t * 7.0);
    sale *= smoothstep(0.0, 0.9, momento.z - momento.y - 0.5 * (1.0 - letra.z)) * step(0.95, reveal) * fuerza;
    vSale = clamp(sale, 0.0, 1.0); vBrilla = 0.0;
    ${hueco ? `
    vN = vec3(0.0, 0.0, 1.0); vec4 v = modelViewMatrix * vec4(position + vec3(0.0, 0.0, 0.0025), 1.0);` : `
    float salta = 0.0, vuelta = 0.0;
    for (int k = 0; k < 4; k++) { float g = golpes[k] - 0.5 * letra.z; if (g > 0.0) { float f = k == 3 ? 1.0 : 0.45; salta += f * exp(-2.8 * g) * abs(sin(g * 6.5)); vBrilla += f * exp(-3.0 * g); if (k == 3) vuelta = 6.28318 * (1.0 - pow(1.0 - min(1.0, g / 1.3), 3.0)); } }
    float baila = sin(time * 10.0531 * 0.5 - letra.z * 6.0), crece = 1.0 + (0.10 + 0.10 * alcance) * sale;
    mat3 m = gira(vec3(0.0, 1.0, 0.0), vuelta + 0.20 * baila * sale) * gira(vec3(1.0, 0.0, 0.0), -0.10 * sale) * gira(vec3(0.0, 0.0, 1.0), 0.035 * sin(time * 5.0 + letra.z * 9.0) * sale);
    vec3 c = vec3(grupo.xy + (letra.xy - grupo.xy) * crece, 0.0), p = position - vec3(letra.xy, 0.0);
    c += vec3(0.0, 0.10 * salta * sale + 0.010 * baila * sale, (0.05 + 0.26 * alcance) * sale + 0.20 * alcance * salta * sale);
    p.z *= max(0.02, vSale);
    vN = normalize((modelViewMatrix * vec4(m * normal, 0.0)).xyz); vec4 v = modelViewMatrix * vec4(c + m * p * crece, 1.0);`}
    vOjo = -v.xyz; gl_Position = vSale > 0.004 ? projectionMatrix * v : FUERA;
  }
`;
const letraFragment = /* glsl */ `
  uniform vec3 tinte; uniform float time;
  varying vec3 vN, vOjo; varying float vBrilla, vSale;
  ${metal}
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo); if (dot(n, ojo) < 0.0) n = -n;
    float barre = exp(-60.0 * pow(fract(time * 0.2) * 2.6 - 0.8 - vOjo.x * -0.8 - vOjo.y * 0.25, 2.0));
    vec3 c = pulido(tinte, n, ojo) + tinte * (0.45 * vBrilla) + vec3(1.0, 0.9, 0.7) * barre * 0.7;
    gl_FragColor = vec4(mix(vec3(0.86, 0.83, 0.77), c, smoothstep(0.0, 0.35, vSale)), 1.0);
  }
`;
const huecoFragment = /* glsl */ `
  varying float vSale;
  void main() { gl_FragColor = vec4(0.055, 0.045, 0.05, smoothstep(0.0, 0.12, vSale)); }
`;

// ---------- botella y vaso ----------
const servir = /* glsl */ `
  ${segundo}
  float mideVaso() { return 0.075 + 0.115 * tamano * 10.0; }
  float entra() { return smoothstep(0.0, 0.9, momento.y) * seRecoge(); }
  vec3 pieVaso() { vec4 o = orillas(); float r = mideVaso(), g3 = golpes.w; return vec3(o.z - 0.35 * r + 0.9 * (1.0 - entra()), o.y - 0.03 + (g3 > 0.0 ? 0.03 * exp(-4.0 * g3) * abs(sin(g3 * 9.0)) : 0.0), 0.27); }
  float nivel() { return 0.10 + 0.52 * tramo(2.5, 4.9) + 0.62 * tramo(6.7, 9.9); } // en radios del vaso, desde su piso
  float vierte() { return tramo(1.7, 2.3) - tramo(4.4, 4.9) + tramo(5.9, 6.5) - tramo(9.5, 10.0); }
  float ladea() { return 0.45 + 1.42 * vierte() + 0.03 * sin(time * 1.7); }
  float largo() { return 3.1 * mideVaso(); }
  // La boca se queda sobre el vaso; el cuerpo gira alrededor de ella.
  vec3 boca() { vec3 v = pieVaso(); return v + vec3(0.10 * mideVaso(), 3.9 * mideVaso() + 0.22 * (1.0 - vierte()) + 0.7 * (1.0 - entra()), 0.0); }
`;
const botellaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${servir}
  varying vec3 vN, vOjo, vP, vCara; varying float vAlto, vQueda;
  void main() {
    float l = largo(), a = ladea(); mat3 m = gira(vec3(0.0, 0.0, 1.0), a) * gira(vec3(0.0, 1.0, 0.0), 0.42);
    vec3 p = m * (position - vec3(0.0, 1.0, 0.0)) * l; vP = position; vCara = normal;
    vAlto = (m * (position - vec3(0.0, 0.36, 0.0))).y; vQueda = 0.16 - 0.17 * tramo(2.4, 4.9) - 0.16 * tramo(6.6, 9.9) + 0.012 * sin(time * 9.0) * vierte();
    vN = normalize((modelViewMatrix * vec4(m * normal, 0.0)).xyz);
    vec4 v = modelViewMatrix * vec4(boca() + p, 1.0); vOjo = -v.xyz;
    gl_Position = fuerza > 0.01 && entra() > 0.01 && reveal > 0.95 ? projectionMatrix * v : FUERA;
  }
`;
const botellaFragment = /* glsl */ `
  varying vec3 vN, vOjo, vP, vCara; varying float vAlto, vQueda;
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo), r = reflect(-ojo, n); float canto = 1.0 - max(0.0, dot(n, ojo)), y = vP.y;
    float brillo = pow(max(0.0, dot(r, normalize(vec3(-0.45, 0.6, 0.65)))), 26.0) + 0.6 * smoothstep(0.80, 0.94, dot(r, normalize(vec3(0.75, 0.2, 0.6))));
    // Vidrio: ámbar encendido donde queda licor, oscuro donde ya no.
    float licor = smoothstep(0.006, -0.006, vAlto - vQueda), linea = smoothstep(0.014, 0.0, abs(vAlto - vQueda));
    vec3 c = mix(vec3(0.10, 0.075, 0.055) + 0.28 * canto, vec3(0.60, 0.19, 0.015) * (0.45 + 0.75 * (1.0 - canto)) + vec3(0.45, 0.16, 0.0) * canto, licor) + vec3(1.0, 0.65, 0.25) * linea * 0.5;
    // Etiqueta negra con filos y un óvalo crema, solo en las caras planas.
    float plana = step(0.80, max(abs(vCara.x), abs(vCara.z))) * step(abs(vCara.y), 0.4), u = abs(vCara.z) > abs(vCara.x) ? vP.x : vP.z;
    vec2 q = vec2(u / 0.115, (y - 0.31) / 0.19); float dentro = plana * step(abs(q.x), 1.0) * step(abs(q.y), 1.0), marco = max(abs(q.x), abs(q.y));
    float ovalo = abs(length(q * vec2(1.7, 2.8) - vec2(0.0, 0.5)) - 1.0), siete = min(max(abs(q.y - 0.29) - 0.035, abs(q.x) - 0.2), max(abs(q.x - 0.2 + (0.29 - q.y) * 0.55) - 0.055, abs(q.y - 0.12) - 0.2));
    float tinta = max(smoothstep(0.03, 0.0, abs(marco - 0.88) - 0.015), max(smoothstep(0.10, 0.04, ovalo), smoothstep(0.03, -0.01, siete)));
    for (int i = 0; i < 3; i++) tinta = max(tinta, step(abs(q.y + 0.38 + 0.18 * float(i)), i == 0 ? 0.055 : 0.028) * step(abs(q.x), 0.68 - 0.12 * float(i)));
    c = mix(c, mix(vec3(0.03, 0.028, 0.03), vec3(0.88, 0.84, 0.74), tinta) * (0.55 + 0.5 * max(0.0, n.z)), dentro);
    if (y > 0.86) c = vec3(0.035, 0.032, 0.036) + 0.25 * canto; // cápsula
    gl_FragColor = vec4(c + brillo * vec3(1.0, 0.95, 0.85) * (dentro > 0.5 ? 0.25 : 0.9), 1.0);
  }
`;
// Todo lo que se mueve de licor y hielo: 0 es el licor del vaso; 1, el chorro; 2 a 4, los hielos; lo demás, gotas.
const licorVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${servir}
  attribute float parte;
  varying vec3 vN, vOjo, vP; varying float vParte;
  void main() {
    float r = mideVaso(), id = float(gl_InstanceID); vec3 pie = pieVaso(), p = position, n = normal, lugar; float hay = 1.0, sube = pie.y + r * (0.18 + nivel()); vParte = parte;
    if (parte < 0.5) {
      float ola = 0.03 * sin(time * 9.0 + position.x * 5.0) * (0.25 + vierte()) + (golpes.w > 0.0 ? 0.12 * exp(-2.0 * golpes.w) * sin(golpes.w * 14.0 + position.x * 3.0) : 0.0);
      p = vec3(position.x * (0.80 + 0.05 * position.y), 0.18 + position.y * (nivel() + ola), position.z * (0.80 + 0.05 * position.y)) * r; lugar = pie; hay = step(2.45, seg());
    } else if (parte < 1.5) {
      // El chorro baja con gravedad: su punta cae primero y su cola se despega de la boca al cortar.
      vec3 b = boca() + vec3(-0.02 * r, 0.0, 0.0); float s = seg(), ini = s < 5.5 ? SIRVE.x : SIRVE.z, fin = s < 5.5 ? SIRVE.y : SIRVE.w;
      float punta = max(sube, b.y - 2.4 * pow(max(0.0, s - ini), 2.0)), cola = max(sube, b.y - 2.4 * pow(max(0.0, s - fin), 2.0)), y = mix(punta, cola, position.y), cae = (b.y - y) / max(0.01, b.y - sube);
      float ancho = r * (0.13 - 0.055 * cae) * (1.0 + 0.16 * sin(y * 60.0 / r * 0.12 + time * 26.0) * cae);
      p = vec3(position.x * ancho, 0.0, position.z * ancho); lugar = vec3(b.x - 0.10 * r * sqrt(max(0.0, cae)) + 0.012 * r * sin(y * 30.0 + time * 17.0), y, b.z); hay = step(ini, s) * step(punta + 0.002, cola);
    } else if (parte < 4.5) {
      float k = parte - 2.0, t = seg() - 1.15 - 0.32 * k, reposo = max(0.48 + 0.34 * mod(k, 2.0) + 0.12 * k, nivel() + 0.10 + 0.05 * k), alto = max(reposo + 0.03 * sin(time * 2.2 + k * 2.0), 3.4 - 7.0 * t * t) + 0.16 * exp(-4.0 * max(0.0, t - 0.6)) * abs(sin(t * 12.0)) * step(0.6, t);
      if (golpes.w > 0.0) alto += 0.7 * exp(-2.5 * golpes.w) * abs(sin(golpes.w * 5.5 + 0.3 * k));
      float a = k * 2.1 + 0.6; mat3 m = gira(normalize(vec3(0.4 + k, 1.0, 0.6 - 0.4 * k)), a + 0.25 * sin(time * 1.1 + k) + 5.0 * max(0.0, 0.6 - t));
      p = m * position * r * 0.33; n = m * normal; lugar = pie + r * vec3(0.33 * cos(a), alto, 0.33 * sin(a)); hay = step(0.0, t);
    } else {
      // Salpica en cada golpe: del vaso hacia arriba, hacia los lados y hacia quien mira.
      float i = parte; int g = turno(i); bool fuerte = g == 3; float t = golpes[g] - 0.12 * azar(i + 9.0), a = azar(i + 1.0) * 6.28318; if (g == 0) t -= 0.05;
      vec3 v = vec3(cos(a) * (0.12 + 0.30 * azar(i + 2.0)), 0.55 + 0.75 * azar(i + 3.0), 0.10 + 0.55 * azar(i + 4.0) * alcance) * (fuerte ? 1.25 : 0.72) * (0.6 + 0.6 * alcance);
      lugar = vec3(pie.x, sube, pie.z) + v * t + vec3(0.0, -1.1 * t * t, 0.0); float mide = r * (0.03 + 0.10 * pow(azar(i + 5.0), 2.0)) * smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(1.2, 1.7, t));
      p = position * mide * vec3(1.0, 1.0 + 0.8 * exp(-2.0 * max(t, 0.0)), 1.0); hay = step(0.0, t) * step(0.0005, mide);
    }
    vP = position; vN = normalize((modelViewMatrix * vec4(n, 0.0)).xyz);
    vec4 v = modelViewMatrix * vec4(lugar + p, 1.0); vOjo = -v.xyz;
    gl_Position = hay * step(0.95, reveal) * step(0.01, entra()) * step(0.01, fuerza) > 0.5 ? projectionMatrix * v : FUERA;
  }
`;
const licorFragment = /* glsl */ `
  uniform float time;
  varying vec3 vN, vOjo, vP; varying float vParte;
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo), r = reflect(-ojo, n); float canto = 1.0 - max(0.0, dot(n, ojo)), chispa = pow(max(0.0, dot(r, normalize(vec3(-0.4, 0.65, 0.65)))), 30.0) + 0.5 * smoothstep(0.86, 0.97, dot(r, normalize(vec3(0.7, 0.3, 0.6))));
    vec3 c;
    if (vParte > 1.5 && vParte < 4.5) {
      // Hielo: blanco en las orillas, claro al centro.
      float o = max(max(min(abs(vP.x), abs(vP.y)), min(abs(vP.y), abs(vP.z))), min(abs(vP.x), abs(vP.z)));
      c = mix(vec3(0.62, 0.52, 0.42), vec3(0.96, 0.98, 1.0), 0.35 + 0.5 * smoothstep(0.62, 0.95, o) + 0.35 * canto) * (0.62 + 0.45 * max(0.0, n.y));
    } else {
      float hondo = vParte < 0.5 ? vP.y : 0.6, veta = 0.5 + 0.5 * sin(vP.x * 9.0 + 3.0 * sin(vP.y * 7.0 + time * 1.4) + time);
      c = mix(vec3(0.27, 0.055, 0.0), vec3(0.88, 0.38, 0.03), 0.18 + 0.45 * hondo + 0.22 * veta * (1.0 - canto)) + vec3(0.8, 0.32, 0.03) * canto * 0.35;
      if (vParte < 0.5 && vN.y > 0.6) c = vec3(0.92, 0.48, 0.09) * (0.72 + 0.2 * veta);
    }
    gl_FragColor = vec4(c + chispa, 1.0);
  }
`;
const vasoVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${servir}
  varying vec3 vN, vOjo, vP;
  void main() {
    vP = position; vN = normalize((modelViewMatrix * vec4(normal, 0.0)).xyz);
    vec4 v = modelViewMatrix * vec4(pieVaso() + position * mideVaso(), 1.0); vOjo = -v.xyz;
    gl_Position = fuerza > 0.01 && entra() > 0.01 && reveal > 0.95 ? projectionMatrix * v : FUERA;
  }
`;
const vasoFragment = /* glsl */ `
  varying vec3 vN, vOjo, vP;
  void main() {
    // Vaso tallado: rombos en la mitad de abajo.
    float a = atan(vP.z, vP.x) * 14.0 / 6.28318, y = vP.y * 3.2; vec2 q = abs(fract(vec2(a + y, a - y)) - 0.5); float talla = smoothstep(0.07, 0.0, min(q.x, q.y)) * step(vP.y, 0.92) * step(0.14, vP.y);
    vec3 n = normalize(vN), ojo = normalize(vOjo); if (dot(n, ojo) < 0.0) n = -n; n = normalize(n + 0.35 * talla * vec3(0.4, 0.6, 0.0));
    vec3 r = reflect(-ojo, n); float canto = pow(1.0 - max(0.0, dot(n, ojo)), 2.0), brillo = pow(max(0.0, dot(r, normalize(vec3(-0.5, 0.5, 0.7)))), 20.0) + 0.7 * smoothstep(0.85, 0.96, dot(r, normalize(vec3(0.75, 0.25, 0.6))));
    float filo = smoothstep(0.03, 0.0, abs(vP.y - 1.75) - 0.02);
    gl_FragColor = vec4(vec3(0.90, 0.95, 1.0) + brillo, clamp(0.09 + 0.55 * canto + 0.75 * brillo + 0.26 * talla + 0.45 * filo + 0.22 * step(vP.y, 0.16), 0.0, 0.95));
  }
`;

// ---------- barriles ----------
const barrilVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${segundo}
  varying vec3 vN, vOjo, vP, vLado;
  void main() {
    // Dos llegan rodando desde la izquierda y el tercero les cae encima; brincan con cada golpe.
    float id = float(gl_InstanceID), r = 0.055 + 0.085 * tamano * 10.0; vec4 o = orillas(); float t = momento.y - 0.5 * id, va = 1.0 - pow(1.0 - clamp(t / 1.5, 0.0, 1.0), 3.0), vete = 1.0 - seRecoge();
    vec3 meta = vec3(o.x - 0.35 * r + (id < 1.5 ? 2.02 * r * (1.0 - id) : 1.01 * r), o.y + 0.35 * r + (id > 1.5 ? 1.74 * r : 0.0), 0.10 + 0.4 * r), lugar = meta; float rueda = 0.0;
    if (id < 1.5) { float falta = (1.0 - va) * 1.1 + vete * 1.1; lugar.x -= falta; rueda = falta / r; } else lugar.y += 1.5 * cae(t - 1.0) + 1.5 * vete;
    for (int k = 0; k < 4; k++) { float g = golpes[k] - 0.07 * id; if (g > 0.0) { float f = k == 3 ? 1.0 : 0.4; lugar.y += f * r * (0.35 + 0.45 * step(1.5, id)) * exp(-3.2 * g) * abs(sin(g * 7.5)); rueda += f * 0.22 * exp(-2.4 * g) * sin(g * 9.0) * (id - 0.7); } }
    mat3 m = gira(vec3(0.0, 1.0, 0.0), 0.30) * gira(vec3(1.0, 0.0, 0.0), 0.10) * gira(vec3(0.0, 0.0, 1.0), rueda + 0.12 * (id - 1.0));
    vP = position; vLado = normal; vN = normalize((modelViewMatrix * vec4(m * normal, 0.0)).xyz);
    vec4 v = modelViewMatrix * vec4(lugar + m * position * r, 1.0); vOjo = -v.xyz;
    gl_Position = t > 0.0 && fuerza > 0.01 && reveal > 0.95 ? projectionMatrix * v : FUERA;
  }
`;
const barrilFragment = /* glsl */ `
  varying vec3 vN, vOjo, vP, vLado;
  ${metal}
  float ruido(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo); if (dot(n, ojo) < 0.0) n = -n; float r = length(vP.xy), tapa = step(0.6, vLado.z) * step(r, 0.86), z = abs(vP.z);
    float duela = tapa > 0.5 ? vP.x * 4.2 : atan(vP.y, vP.x) * 20.0 / 6.28318, k = floor(duela), junta = smoothstep(0.07, 0.0, min(fract(duela), 1.0 - fract(duela)));
    float largo = tapa > 0.5 ? vP.y : vP.z, veta = ruido(vec2(k, floor(largo * 40.0 + 3.0 * sin(fract(duela) * 9.0)))) * 0.16 + 0.10 * sin(fract(duela) * 24.0 + largo * 5.0 + k * 3.0);
    vec3 c = vec3(0.52, 0.28, 0.12) * (0.78 + 0.35 * ruido(vec2(k, 7.0)) + veta) * (1.0 - 0.75 * junta);
    // Marca quemada en la tapa: un aro y un siete.
    vec2 q = vP.xy; float siete = min(max(abs(q.y - 0.27) - 0.06, abs(q.x) - 0.25), max(abs(q.x - 0.20 + (0.27 - q.y) * 0.5) - 0.07, abs(q.y + 0.01) - 0.32));
    c *= 1.0 - tapa * 0.82 * max(smoothstep(0.03, 0.0, abs(r - 0.60) - 0.018), smoothstep(0.02, -0.02, siete));
    float luz = 0.34 + 0.75 * max(0.0, dot(n, normalize(vec3(0.35, 0.55, 0.75)))); c *= luz; c *= mix(1.0, 0.55 + 0.45 * smoothstep(0.86, 0.70, r), tapa);
    float aro = max(step(abs(z - 0.62), 0.09), step(0.93, z) * (1.0 - tapa)); aro *= 1.0 - tapa;
    if (aro > 0.5 || (vLado.z > 0.6 && r > 0.86)) c = pulido(vec3(0.34, 0.31, 0.29), n, ojo) * 0.8;
    gl_FragColor = vec4(c, 1.0);
  }
`;

// ---------- llamarada ----------
const flamaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${segundo}
  varying vec2 vQ; varying vec4 vCaja; varying float vPrende, vFrente;
  void main() {
    // Una por detrás del marco, entera; otra al frente, solo lamiendo la orilla de abajo.
    float id = float(gl_InstanceID); vec4 o = orillas(); vFrente = id; vec2 a = o.xy - vec2(0.42, 0.10), b = o.zw + vec2(0.42, 0.75); if (id > 0.5) { a = o.xy - vec2(0.12, 0.06); b = vec2(o.z + 0.12, o.y + 0.42); }
    vQ = mix(a, b, uv); vCaja = o; float f = 0.16 * tramo(1.2, 3.0); for (int k = 0; k < 4; k++) { float g = golpes[k]; if (g > 0.0) f += (k == 3 ? 1.0 : 0.38) * smoothstep(0.0, 0.10, g) * exp(-(k == 3 ? 0.42 : 1.5) * g); }
    vPrende = min(1.15, f) * seRecoge() * fuerza;
    gl_Position = vPrende > 0.01 ? projectionMatrix * modelViewMatrix * vec4(vQ, id > 0.5 ? 0.09 : -0.05, 1.0) : FUERA;
  }
`;
const flamaFragment = /* glsl */ `
  uniform float time, alcance;
  varying vec2 vQ; varying vec4 vCaja; varying float vPrende, vFrente;
  float azar(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float nube(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(azar(i), azar(i + vec2(1.0, 0.0)), f.x), mix(azar(i + vec2(0.0, 1.0)), azar(i + 1.0), f.x), f.y); }
  float capas(vec2 p) { return 0.55 * nube(p) + 0.28 * nube(p * 2.1 + 7.0) + 0.17 * nube(p * 4.3 + 19.0); }
  void main() {
    vec2 q = vQ; float ladea = 0.05 * (nube(vec2(q.y * 5.0 - time * 2.6, 3.0)) - 0.5); q.x += ladea * 2.0;
    float alto = 0.16 + 0.42 * alcance, d;
    // Qué tan lejos queda de donde arde, de 0 a 1: hacia arriba llega más que hacia los lados.
    if (vFrente > 0.5) d = max((q.y - vCaja.y + 0.02) / (0.30 * alto + 0.02), max(vCaja.x - q.x, q.x - vCaja.z) / 0.08);
    else { float lado = max(max(vCaja.x - q.x, q.x - vCaja.z), 0.0), sube = max(q.y - vCaja.w, 0.0); d = length(vec2(lado / (0.42 * alto), sube / alto)) + 1.6 * smoothstep(0.14, -0.06, q.y - vCaja.y); }
    float n = capas(vec2(q.x * 9.0, q.y * 4.6 - time * 3.1)), hebra = capas(vec2(q.x * 17.0 + 4.0, q.y * 6.0 - time * 4.6));
    float f = min(0.92, vPrende * 1.1) - d + (n - 0.5) * 1.5 + (hebra - 0.5) * 0.6; if (vFrente > 0.5) f -= 0.12;
    float a = smoothstep(0.02, 0.42, f) * smoothstep(1.25, 0.8, d); a *= smoothstep(0.0, 0.05, vQ.y - vCaja.y + (vFrente > 0.5 ? 0.05 : 0.09)); if (vFrente > 0.5) a *= smoothstep(0.0, 0.10, min(vQ.x - vCaja.x, vCaja.z - vQ.x) + 0.10);
    if (a < 0.004) discard;
    // Flama de alcohol: azul al nacer y oro cuando agarra fuerza.
    vec3 c = mix(vec3(0.95, 0.20, 0.02), vec3(1.0, 0.58, 0.10), smoothstep(0.1, 0.5, f)); c = mix(c, vec3(1.0, 0.92, 0.62), smoothstep(0.62, 1.30, f)); c = mix(vec3(0.12, 0.34, 1.0) * (0.7 + 0.6 * f), c, smoothstep(0.17, 0.235, vPrende));
    gl_FragColor = vec4(c * a * (vFrente > 0.5 ? 0.75 : 1.0), a * (vFrente > 0.5 ? 0.45 : 0.7));
  }
`;

// ---------- formas ----------
// Botella de hombros cuadrados: anillos que pasan de cuadro con esquinas suaves a círculo.
function botella() {
  const anillos = [[0, 0.10, 6], [0.012, 0.135, 7], [0.05, 0.145, 7], [0.56, 0.145, 7], [0.60, 0.138, 6], [0.645, 0.105, 4], [0.68, 0.068, 2.5], [0.72, 0.050, 2], [0.80, 0.046, 2], [0.86, 0.047, 2], [0.861, 0.055, 2], [0.985, 0.055, 2], [1, 0.048, 2]], lados = 48, pos = [], indice = [];
  for (const [y, r, n] of anillos) for (let i = 0; i <= lados; i++) { const a = (i / lados) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), k = r / (Math.abs(c) ** n + Math.abs(s) ** n) ** (1 / n); pos.push(k * s, y, k * c); }
  for (let j = 0; j < anillos.length - 1; j++) for (let i = 0; i < lados; i++) { const a = j * (lados + 1) + i, b = a + lados + 1; indice.push(a, a + 1, b, b, a + 1, b + 1); }
  for (const [fila, y, arriba] of [[0, 0, false], [anillos.length - 1, 1, true]]) { const c = pos.length / 3; pos.push(0, y, 0); for (let i = 0; i < lados; i++) { const a = fila * (lados + 1) + i; indice.push(...(arriba ? [a, a + 1, c] : [a + 1, a, c])); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(indice); g.computeVertexNormals();
  return g;
}
const torno = (perfil, lados) => new THREE.LatheGeometry(perfil.map(([x, y]) => new THREE.Vector2(x, y)), lados);
const vaso = () => torno([[0, 0], [0.82, 0], [0.87, 0.04], [0.98, 1.75], [0.96, 1.79], [0.93, 1.75], [0.83, 0.18], [0, 0.18]], 40);
// Acostado, con la tapa hacia quien mira.
const barril = () => torno([[0, -1.05], [0.8, -1.05], [0.8, -1.12], [0.87, -1.12], [0.96, -0.6], [1, 0], [0.96, 0.6], [0.87, 1.12], [0.8, 1.12], [0.8, 1.05], [0, 1.05]], 40).rotateX(Math.PI / 2);
function licorYHielo(gotas) {
  const cubo = new THREE.BoxGeometry(2, 2, 2), partes = [[new THREE.CylinderGeometry(1, 1, 1, 32, 6).translate(0, 0.5, 0), 0], [new THREE.CylinderGeometry(1, 1, 1, 10, 40, true).translate(0, 0.5, 0), 1], [cubo, 2], [cubo.clone(), 3], [cubo.clone(), 4]];
  for (let i = 0; i < gotas; i++) partes.push([new THREE.IcosahedronGeometry(1, 1), 5 + i]);
  // `juntar` guarda cuatro números por punto; aquí el primero dice qué parte es.
  const g = juntar(partes.map(([f, k]) => [f, [k, 0, 0, 0]])), t = g.attributes.tono;
  g.setAttribute("parte", new THREE.Float32BufferAttribute(Float32Array.from({ length: t.count }, (_, i) => t.getX(i)), 1)); g.deleteAttribute("tono");
  return g;
}

const dentroDe = ([x, y], p) => { let d = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) d = !d; return d; };
const ovalado = (f) => f.puntos ?? Array.from({ length: 40 }, (_, i) => [f.x + f.rx * Math.cos((i / 20) * Math.PI), f.y + f.ry * Math.sin((i / 20) * Math.PI)]);
// Cada figura marcada es una letra; la que queda dentro de otra es su hueco.
function letras(formas, aspecto, opciones) {
  const lista = formas.map((f) => ovalado(f).map(([x, y]) => [x - 0.5, (y - 0.5) * aspecto])), dueno = lista.map((p, i) => lista.findIndex((q, j) => j !== i && dentroDe(p[0], q))), solas = lista.map((_, i) => i).filter((i) => dueno[i] < 0);
  const medio = (p) => [0, 1].map((e) => (Math.min(...p.map((v) => v[e])) + Math.max(...p.map((v) => v[e]))) / 2), centros = solas.map((i) => medio(lista[i])), orden = centros.map((_, k) => k).sort((a, b) => centros[a][0] - centros[b][0]);
  const vec = (p) => p.map(([x, y]) => new THREE.Vector2(x, y));
  const g = juntar(solas.length ? solas.map((i, k) => {
    const s = new THREE.Shape(vec(lista[i])); s.holes = lista.flatMap((p, j) => (dueno[j] === i ? [new THREE.Path(vec(p))] : []));
    return [new THREE.ExtrudeGeometry(s, { curveSegments: 1, ...opciones }), [...centros[k], solas.length > 1 ? orden.indexOf(k) / (solas.length - 1) : 0, 0]];
  }) : [[new THREE.PlaneGeometry(0, 0), [9, 9, 0, 0]]]);
  const t = g.attributes.tono; g.setAttribute("letra", new THREE.Float32BufferAttribute(Float32Array.from({ length: t.count * 3 }, (_, i) => t.array[4 * Math.floor(i / 3) + (i % 3)]), 3)); g.deleteAttribute("tono");
  return { g, centro: centros.length ? medio(centros) : [0, 0] };
}

export function crearCantina({ material, comun, propios, codigo, aspecto }) {
  const vec4 = (...v) => ({ value: new THREE.Vector4(...v) }), suyos = { ...propios, momento: vec4(0, 0, 1, 0), golpes: vec4(-1, -1, -1, -1), boca: { value: new THREE.Vector3() }, grupo: vec4(0, 0, 0, 0) };
  const copias = (forma) => { const g = new THREE.InstancedBufferGeometry(); g.index = forma.index; for (const n in forma.attributes) g.setAttribute(n, forma.attributes[n]); return g; };
  const malla = (forma, vertice, fragmento, opciones = {}) => { const m = new THREE.Mesh(copias(forma), material(vertice, fragmento, opciones, suyos)); m.frustumCulled = false; return m; };
  if (codigo === 64) {
    const vacia = () => letras([], aspecto, {}).g, oro = malla(vacia(), letraVertex(comun, false), letraFragment, { side: THREE.DoubleSide }), hueco = malla(vacia(), letraVertex(comun, true), huecoFragment, { transparent: true, depthWrite: false });
    oro.geometry.instanceCount = hueco.geometry.instanceCount = 1; hueco.renderOrder = 1; oro.add(hueco);
    oro.formar = (formas) => {
      const { g, centro } = letras(formas, aspecto, { depth: 0.022, bevelThickness: 0.005, bevelSize: 0.0035, bevelOffset: -0.0035, bevelSegments: 2 });
      for (const [m, forma] of [[oro, g], [hueco, letras(formas, aspecto, { depth: 0.0002, bevelThickness: 0.0002, bevelSize: 0.003, bevelSegments: 1 }).g]]) { m.geometry.dispose(); m.geometry = copias(forma); m.geometry.instanceCount = 1; }
      suyos.grupo.value.set(centro[0], centro[1], 0, 0);
    };
    return oro;
  }
  if (codigo === 65) {
    const cuerpo = malla(botella(), botellaVertex(comun), botellaFragment, { side: THREE.DoubleSide }), licor = malla(licorYHielo(150), licorVertex(comun), licorFragment, { side: THREE.DoubleSide }), cristal = malla(vaso(), vasoVertex(comun), vasoFragment, { transparent: true, depthWrite: false, side: THREE.DoubleSide });
    licor.geometry.instanceCount = cristal.geometry.instanceCount = 1; cristal.renderOrder = 4; cuerpo.add(licor, cristal);
    return cuerpo;
  }
  if (codigo === 66) return malla(barril(), barrilVertex(comun), barrilFragment, { side: THREE.DoubleSide });
  const flama = malla(new THREE.PlaneGeometry(1, 1), flamaVertex(comun), flamaFragment, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  flama.renderOrder = 3;
  return flama;
}
