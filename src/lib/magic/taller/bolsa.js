// Magnate de la bolsa: el cuadro está guardado tras una puerta de bóveda que se abre, se desborda un tesoro de monedas,
// la cinta de cotizaciones corre alrededor y una gráfica se dispara fuera del marco. Las cotizaciones son inventadas.
import * as THREE from "three";
import { metal } from "./juego.js";
import { base, juntar } from "./lujo.js";

const MARGEN = 0.03; // lo que la puerta tapa de más; abierta, asoma como marco de acero
const segundo = /* glsl */ `
  float seg() { return golpes.x + 5.0; } // segundos del ciclo: el primer golpe cae en el 5
  float tramo(float a, float b) { return smoothstep(a, b, seg()); }
`;

// ---------- puerta de bóveda ----------
const puertaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${segundo}
  attribute vec4 tono; // color y qué parte es: 0 fija, 1 volante, 2 pasador
  uniform vec4 volante; // centro del volante, medido desde la bisagra
  varying vec3 vN, vOjo, vTono, vP; varying float vParte;
  void main() {
    float hoja = float(gl_InstanceID), lado = hoja < 0.5 ? 1.0 : -1.0, s = seg(), parte = tono.a;
    float cierra = momento.z - momento.y, corre = tramo(0.95, 1.35) * smoothstep(0.35, 0.65, cierra), abre = smoothstep(1.35, 2.85, s) * smoothstep(0.7, 1.75, cierra);
    float atras = smoothstep(2.7, 3.4, s) * smoothstep(1.7, 2.2, cierra), a = 3.14159 * abre;
    vec3 p = position, n = normal;
    if (parte > 0.5 && parte < 1.5) { mat3 m = gira(vec3(0.0, 0.0, 1.0), -7.0 * tramo(0.25, 1.15) + 7.0 * (1.0 - smoothstep(0.0, 0.5, cierra))); p = volante.xyz + m * (p - volante.xyz) * (1.0 - atras); n = m * n; } // ya guardada, el volante no debe asomar
    if (parte > 1.5) p.x -= 0.05 * corre;
    // Gira sobre su bisagra hacia quien mira, y ya abierta se guarda detrás del cuadro.
    mat3 m = gira(vec3(0.0, 1.0, 0.0), -a); p = m * p; n = m * n;
    vec4 o = orillas(); float medio = 0.5 * (o.x + o.z), ancho = 0.5 * (o.z - o.x) + ${MARGEN};
    float tiembla = 0.004 * exp(-7.0 * abs(s - 1.35)) * sin(s * 90.0);
    p += vec3(-ancho + ancho * atras, tiembla, mix(0.035, -0.008, smoothstep(1.7, 2.6, a)) - 0.022 * atras + 0.45 * (1.0 - smoothstep(0.0, 0.85, reveal)));
    p.x *= lado; n.x *= lado; p.x += medio; p.y += 0.5 * (o.y + o.w);
    vP = position; vParte = parte; vTono = tono.rgb; vN = normalize((modelViewMatrix * vec4(n, 0.0)).xyz);
    vec4 v = modelViewMatrix * vec4(p, 1.0); vOjo = -v.xyz;
    // El volante está en una sola hoja.
    gl_Position = reveal > 0.02 && fuerza > 0.01 && !(hoja > 0.5 && parte > 0.5 && parte < 1.5) ? projectionMatrix * v : FUERA;
  }
`;
const puertaFragment = /* glsl */ `
  varying vec3 vN, vOjo, vTono, vP; varying float vParte;
  ${metal}
  float grano(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo); if (dot(n, ojo) < 0.0) n = -n;
    // Acero cepillado: rayitas a lo ancho.
    float raya = grano(vec2(floor(vP.y * 420.0), 1.0)) - 0.5; if (vParte < 0.5) n = normalize(n + vec3(0.0, 0.10 * raya, 0.0));
    vec3 c = pulido(vTono, n, ojo) * (0.92 + 0.10 * raya);
    gl_FragColor = vec4(c, 1.0);
  }
`;

// ---------- monedas ----------
const MONEDAS = 520;
const monedaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${segundo}
  varying vec3 vN, vOjo, vP; varying float vBrilla;
  void main() {
    float id = float(gl_InstanceID), r = 0.017 + 0.020 * tamano * 10.0; vec4 o = orillas(); r *= 0.85 + 0.3 * azar(id + 0.3);
    // Su lugar en el montón: más alto al centro, y las que rodaron quedan regadas a los lados.
    float medio = 0.5 * (o.x + o.z), ancho = 0.5 * (o.z - o.x) + 0.17, u = azar(id + 1.1) + azar(id + 2.2) - 1.0, fondo = azar(id + 3.3);
    float alto = (0.05 + 0.15 * alcance) * pow(max(0.0, 1.0 - u * u), 0.8) * (1.0 - 0.55 * fondo * fondo), capa_ = pow(azar(id + 4.4), 0.6);
    vec3 lugar = vec3(medio + u * ancho, o.y - 0.075 + alto * capa_, 0.05 + 0.30 * fondo);
    // Se derraman de la bóveda cuando se abre y caen en su lugar rebotando.
    float t = momento.y - 1.9 - 2.4 * azar(id + 5.5) - 0.5 * capa_, vuela = clamp(t / 0.85, 0.0, 1.0); vec3 nace = vec3(medio + 0.34 * (azar(id + 6.6) - 0.5), mix(o.y, o.w, 0.16 + 0.44 * azar(id + 7.7)), 0.03);
    vec3 p = mix(nace, lugar, vec3(vuela, vuela * vuela, sqrt(vuela))); p.y += 0.10 * sin(3.14159 * vuela); p.z += 0.12 * alcance * sin(3.14159 * vuela);
    float asienta = max(0.0, t - 0.85); p.y += 0.05 * exp(-6.0 * asienta) * abs(sin(asienta * 14.0)) * step(0.85, t);
    // Marea: el montón respira como mar.
    p.y += 0.012 * sin(time * 1.9 + u * 7.0 + fondo * 3.0) * vuela * capa_;
    float gira_ = 9.0 * (1.0 - vuela), salta = 0.0; vBrilla = 0.0;
    for (int k = 0; k < 4; k++) {
      // En cada golpe saltan unas; en el fuerte brinca casi todo, unas hacia quien mira, y vuelven a su lugar.
      bool fuerte = k == 3; float suerte = azar(id + 11.0 * float(k) + 8.8), g = golpes[k] - 0.16 * abs(u) - 0.10 * azar(id + 9.9), dura = fuerte ? 1.3 + 0.9 * azar(id + 12.1) : 0.7 + 0.3 * azar(id + 12.1), x = g / dura;
      if (x > 0.0 && x < 1.0 && suerte < (fuerte ? 0.72 : 0.30)) {
        float h = (fuerte ? 0.35 + 1.0 * azar(id + 13.3) : 0.10 + 0.24 * azar(id + 13.3)) * (0.5 + 0.8 * alcance);
        p.y += 4.0 * h * x * (1.0 - x); p.z += (fuerte ? 0.75 : 0.15) * azar(id + 14.4) * alcance * sin(3.14159 * x); p.x += (fuerte ? 0.5 : 0.1) * u * sin(3.14159 * x); gira_ += x * 6.28318 * (fuerte ? 3.0 : 1.0); vBrilla += 0.35;
      }
    }
    float vete = 1.0 - smoothstep(0.7, 1.9, momento.z - momento.y); p.y -= 0.45 * vete * vete; r *= (1.0 - vete) * smoothstep(0.0, 0.12, t) * fuerza;
    float a = azar(id + 15.5) * 6.28318, cae_ = 0.15 + 1.05 * azar(id + 16.6);
    mat3 m = gira(vec3(cos(a), 0.0, sin(a)), gira_) * gira(vec3(0.0, 1.0, 0.0), a * 0.4 - 1.2) * gira(vec3(1.0, 0.0, 0.0), -cae_);
    vP = position; vN = normalize((modelViewMatrix * vec4(m * normal, 0.0)).xyz);
    vec4 v = modelViewMatrix * vec4(p + m * position * r, 1.0); vOjo = -v.xyz;
    gl_Position = t > 0.0 && r > 0.0005 && reveal > 0.95 ? projectionMatrix * v : FUERA;
  }
`;
const monedaFragment = /* glsl */ `
  uniform vec3 tinte;
  varying vec3 vN, vOjo, vP; varying float vBrilla;
  ${metal}
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo); if (dot(n, ojo) < 0.0) n = -n;
    // Acuñada: canto rayado, aro de puntos y una estrella.
    float r = length(vP.xy), a = atan(vP.x, vP.y), k = 6.28318 / 5.0, b = abs(mod(a + 0.5 * k, k) - 0.5 * k), estrella = r * cos(b) + r * sin(b) * 1.05;
    float marca = smoothstep(0.02, -0.02, estrella - 0.40), punto = smoothstep(0.55, 0.75, sin(a * 28.0)) * smoothstep(0.05, 0.02, abs(r - 0.72)), canto = step(0.97, r) * (0.5 + 0.5 * sin(a * 60.0));
    vec3 c = pulido(tinte * (1.0 - 0.30 * smoothstep(0.86, 0.80, r)), n, ojo) * (1.0 - 0.35 * canto) + tinte * (0.35 * marca + 0.3 * punto) + tinte * vBrilla;
    gl_FragColor = vec4(c, 1.0);
  }
`;

// ---------- cinta de cotizaciones ----------
const cintaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${segundo}
  varying vec2 vU; varying float vFrente, vPrende, vGolpe;
  void main() {
    // Aro inclinado: por delante pasa arriba del cuadro y por detrás se esconde.
    vec4 o = orillas(); float a = uv.x * 6.28318, alto = 0.045 + 0.075 * tamano * 10.0, sale = tramo(2.6, 3.8) * seRecoge(), rx = (0.5 * (o.z - o.x) + 0.13 + 0.08 * alcance) * mix(0.75, 1.0, sale);
    vGolpe = 0.0; for (int k = 0; k < 4; k++) if (golpes[k] > 0.0) vGolpe += (k == 3 ? 1.0 : 0.4) * exp(-(k == 3 ? 1.0 : 3.0) * golpes[k]);
    vec3 c = vec3(0.5 * (o.x + o.z), o.w - 0.01, 0.0), p = c + vec3(rx * sin(a), 0.155 * cos(a) + 0.05 * sin(a) * sin(time * 0.6) + (position.y) * alto + 0.02 * vGolpe * sin(a * 3.0 + time * 14.0), (cos(a) > 0.0 ? 0.40 : 0.035) * cos(a));
    vU = vec2(uv.x, uv.y); vFrente = cos(a); vPrende = sale * fuerza;
    gl_Position = vPrende > 0.01 && reveal > 0.95 ? projectionMatrix * modelViewMatrix * vec4(p, 1.0) : FUERA;
  }
`;
const cintaFragment = /* glsl */ `
  uniform sampler2D letrero; uniform float time;
  varying vec2 vU; varying float vFrente, vPrende, vGolpe;
  void main() {
    // Pantalla de focos: el texto se lee en cuadritos. Aparece barriendo desde el centro.
    if (abs(fract(vU.x + 0.5) - 0.5) * 2.0 > vPrende * 1.02) discard;
    vec2 q = vec2(vU.x + time * 0.035, vU.y), celda = vec2(1024.0, 32.0), p = q * celda; vec2 f = fract(p) - 0.5;
    vec4 t = texture2D(letrero, (floor(p) + 0.5) / celda); float foco = smoothstep(0.52, 0.30, length(f)), orilla = step(0.93, abs(vU.y - 0.5) * 2.0);
    vec3 color = mix(t.rgb, vec3(1.0, 0.82, 0.35), 0.7 * min(1.0, vGolpe)); float prende = t.a * (0.35 + 0.65 * foco);
    vec3 c = vec3(0.012, 0.02, 0.018) + 0.03 * foco * vec3(0.3, 0.6, 0.4) + color * prende * (1.35 + 0.8 * vGolpe);
    c = mix(c, vec3(0.95, 0.70, 0.28) * (0.8 + 0.8 * vGolpe), orilla);
    gl_FragColor = vec4(c * (vFrente < 0.0 ? 0.35 : 1.0), 1.0);
  }
`;

// ---------- velas y flecha ----------
const CUANTAS_VELAS = 17;
const velaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${segundo}
  varying vec3 vN, vP, vTono; varying float vPrende;
  void main() {
    // Suben de izquierda a derecha por detrás del cuadro; en el golpe fuerte todas se disparan.
    float id = float(gl_InstanceID), u = id / ${(CUANTAS_VELAS - 1).toFixed(1)}; vec4 o = orillas(); float t = momento.y - 0.09 * id, nace = 1.0 - exp(-3.5 * max(0.0, t)) * cos(max(0.0, t) * 6.0), salta = 0.0;
    for (int k = 0; k < 4; k++) { float g = golpes[k] - 0.035 * id; if (g > 0.0) salta += k == 3 ? 0.30 * (1.0 - exp(-7.0 * g) * cos(g * 9.0)) * (1.0 - 0.6 * smoothstep(2.0, 4.0, g)) : 0.05 * exp(-2.5 * g) * abs(cos(g * 8.0)); }
    bool baja = azar(id + 3.7) < 0.30 && golpes.w - 0.035 * id < 0.0; vTono = baja ? vec3(1.0, 0.16, 0.20) : vec3(0.10, 0.95, 0.50);
    float mide = 0.10 + 0.16 * azar(id + 1.3), centro = mix(o.y + 0.22, o.w + 0.13, u) + 0.09 * (azar(id + 2.9) - 0.5) + salta * (0.3 + 0.7 * u) * (0.6 + 0.7 * alcance) + 0.012 * sin(time * 2.0 + id * 1.7);
    float x = mix(o.x - 0.23, o.z + 0.23, u);
    vec3 p = vec3(x + position.x * 0.021, centro + position.y * mide * nace, -0.036 + position.z * 0.010); // casi pegadas a la pared: más atrás, la pared las taparía
   
    vP = position; vN = normalize((modelViewMatrix * vec4(normal, 0.0)).xyz); vPrende = 0.75 + 0.25 * pulso() + 1.2 * salta;
    gl_Position = t > 0.0 && nace * seRecoge() * fuerza > 0.02 && reveal > 0.95 ? projectionMatrix * modelViewMatrix * vec4(mix(vec3(p.x, o.y, p.z), p, seRecoge()), 1.0) : FUERA;
  }
`;
const velaFragment = /* glsl */ `
  varying vec3 vN, vP, vTono; varying float vPrende;
  void main() {
    float filo = smoothstep(0.70, 0.95, abs(vP.x)) + smoothstep(0.93, 1.0, abs(vP.y)), lado = 0.55 + 0.45 * max(0.0, vN.z);
    gl_FragColor = vec4(vTono * (0.55 + 0.5 * filo) * lado * vPrende + 0.18 * filo, 1.0);
  }
`;
const PUNTOS = 12;
const flechaVertex = (comun) => /* glsl */ `
  ${base(comun)}
  ${segundo}
  attribute float punta; // 1 en la cabeza de la flecha
  uniform vec3 camino[${PUNTOS}]; // puntos del camino y cuánto llevan recorrido, de 0 a 1
  varying vec3 vN, vOjo; varying float vBrilla, vS;
  vec2 lugarEn(float s) { vec2 p = camino[0].xy; for (int i = 0; i < ${PUNTOS - 1}; i++) { vec3 a = camino[i], b = camino[i + 1]; if (s >= a.z && b.z > a.z) p = mix(a.xy, b.xy, (s - a.z) / (b.z - a.z)); } return p; }
  float hondo(float s) { return 0.05 + (0.14 + 0.30 * alcance) * s; }
  void main() {
    float va = 0.42 * smoothstep(0.0, 1.6, momento.y); vBrilla = 0.0;
    for (int k = 0; k < 4; k++) { float g = golpes[k]; if (g > 0.0) { va += (k == 3 ? 0.34 : 0.08) * (1.0 - exp(-6.0 * g) * cos(g * 8.0)); vBrilla += (k == 3 ? 0.9 : 0.35) * exp(-2.0 * g); } }
    va = min(va, 1.0) * seRecoge() * fuerza; float s = punta > 0.5 ? va : position.y * va, e = 0.012; vS = s;
    vec2 p = lugarEn(s), d = normalize(lugarEn(max(s, e)) - lugarEn(max(s, e) - e) + vec2(1e-5)), n2 = vec2(-d.y, d.x);
    float ancho = 0.015 + 0.012 * s; vec3 q, n;
    if (punta > 0.5) { q = vec3(p + (d * position.y + n2 * position.x) * ancho * 1.25, hondo(s) + position.z * ancho); n = vec3(d * normal.y + n2 * normal.x, normal.z); }
    else { q = vec3(p + n2 * position.x * ancho, hondo(s) + position.z * ancho); n = vec3(n2 * normal.x, normal.z); }
    vN = normalize((modelViewMatrix * vec4(n, 0.0)).xyz); vec4 v = modelViewMatrix * vec4(q, 1.0); vOjo = -v.xyz;
    gl_Position = va > 0.01 && reveal > 0.95 ? projectionMatrix * v : FUERA;
  }
`;
const flechaFragment = /* glsl */ `
  uniform vec3 tinte; uniform float time;
  varying vec3 vN, vOjo; varying float vBrilla, vS;
  ${metal}
  void main() {
    vec3 n = normalize(vN), ojo = normalize(vOjo); if (dot(n, ojo) < 0.0) n = -n;
    float corre = exp(-40.0 * pow(fract(vS * 1.2 - time * 0.55) - 0.5, 2.0));
    gl_FragColor = vec4(pulido(tinte, n, ojo) + tinte * (0.04 + 0.35 * vBrilla + 0.30 * corre), 1.0);
  }
`;

// ---------- formas ----------
const ACERO = [0.44, 0.48, 0.50], OSCURO = [0.20, 0.23, 0.25], ORO = [0.95, 0.66, 0.22];
function hoja(ancho, alto) {
  const partes = [], pon = (g, color, parte = 0) => partes.push([g, [...color, parte]]);
  const placa = (x0, y0, x1, y1, z, grueso, bisel, color, parte) => {
    const s = new THREE.Shape([[x0 + bisel, y0 + bisel], [x1 - bisel, y0 + bisel], [x1 - bisel, y1 - bisel], [x0 + bisel, y1 - bisel]].map(([x, y]) => new THREE.Vector2(x, y)));
    pon(new THREE.ExtrudeGeometry(s, { depth: grueso, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 2, curveSegments: 1 }).translate(0, 0, z), color, parte);
  };
  const h = alto / 2;
  placa(0, -h, ancho - 0.001, h, 0, 0.035, 0.006, ACERO);
  // Dos tableros hundidos con filete de oro.
  for (const [y0, y1] of [[-h + 0.05, -0.20], [0.20, h - 0.05]]) { placa(0.06, y0, ancho - 0.05, y1, 0.036, 0.008, 0.004, ORO); placa(0.072, y0 + 0.012, ancho - 0.062, y1 - 0.012, 0.042, 0.008, 0.005, OSCURO); }
  // Remaches por la orilla y bisagras.
  for (let i = 0; i <= 10; i++) for (const x of [0.028, ancho - 0.024]) pon(new THREE.SphereGeometry(0.0085, 8, 6).translate(x, -h + 0.03 + (i / 10) * (alto - 0.06), 0.042), ORO);
  for (const y of [-0.36, 0, 0.36]) pon(new THREE.CylinderGeometry(0.02, 0.02, 0.11, 14).translate(0.004, y * alto, 0.045), OSCURO);
  // Pasadores que se recorren antes de abrir.
  for (const y of [-0.40, -0.13, 0.13, 0.40]) { pon(new THREE.CylinderGeometry(0.016, 0.016, 0.15, 14).rotateZ(Math.PI / 2).translate(ancho - 0.045, y * alto, 0.062), [0.72, 0.75, 0.78], 2); placa(ancho - 0.115, y * alto - 0.026, ancho - 0.075, y * alto + 0.026, 0.04, 0.036, 0.004, ACERO); }
  // El volante, centrado en la junta.
  const c = [ancho, 0, 0.06], va = (g) => g.translate(...c);
  pon(va(new THREE.CylinderGeometry(0.175, 0.19, 0.03, 48).rotateX(Math.PI / 2)), ACERO, 1); pon(va(new THREE.TorusGeometry(0.168, 0.008, 8, 48).translate(0, 0, 0.016)), ORO, 1);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI; pon(va(new THREE.SphereGeometry(0.009, 8, 6).translate(0.148 * Math.cos(a), 0.148 * Math.sin(a), 0.016)), ORO, 1); }
  pon(va(new THREE.TorusGeometry(0.115, 0.013, 10, 48).translate(0, 0, 0.065)), ORO, 1); pon(va(new THREE.SphereGeometry(0.036, 20, 12).translate(0, 0, 0.055)), ORO, 1);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * Math.PI; pon(va(new THREE.CylinderGeometry(0.0085, 0.011, 0.16, 10).translate(0, 0.08, 0).rotateZ(a).translate(0, 0, 0.06)), ORO, 1); pon(va(new THREE.SphereGeometry(0.018, 12, 8).translate(-0.165 * Math.sin(a), 0.165 * Math.cos(a), 0.06)), OSCURO, 1); }
  return juntar(partes);
}
// Moneda de frente, con aro levantado.
const moneda = () => new THREE.LatheGeometry([[0, -0.07], [0.8, -0.07], [0.86, -0.12], [0.98, -0.12], [1, -0.09], [1, 0.09], [0.98, 0.12], [0.86, 0.12], [0.8, 0.07], [0, 0.07]].map(([x, y]) => new THREE.Vector2(x, y)), 20).rotateX(Math.PI / 2);
const vela = () => juntar([[new THREE.BoxGeometry(2, 1.24, 2), [0, 0, 0, 0]], [new THREE.BoxGeometry(0.34, 2, 0.34), [0, 0, 0, 0]]]);
function flecha() {
  const largo = 160, tira = new THREE.BoxGeometry(2, 1, 1.4, 1, largo, 1).translate(0, 0.5, 0);
  const cabeza = new THREE.ExtrudeGeometry(new THREE.Shape([[-2.5, -0.4], [2.5, -0.4], [0, 4]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 1.1, bevelThickness: 0.25, bevelSize: 0.25, bevelSegments: 2, curveSegments: 1 }).translate(0, 0, -0.55);
  const g = juntar([[tira, [0, 0, 0, 0]], [cabeza, [1, 0, 0, 0]]]), t = g.attributes.tono;
  g.setAttribute("punta", new THREE.Float32BufferAttribute(Float32Array.from({ length: t.count }, (_, i) => t.getX(i)), 1)); g.deleteAttribute("tono");
  return g;
}

// Un solo letrero para todos los cuadros: se dibuja la primera vez.
let letrero = null;
const COTIZA = [["ORO", "4.2"], ["ARTE", "16.0"], ["SOMBREROS", "7.7"], ["PATOS", "88.8"], ["BASTONES", "3.1"], ["MONEDAS", "9.9"]];
function hacerLetrero() {
  if (letrero) return letrero;
  if (typeof document === "undefined") return new THREE.Texture();
  const c = document.createElement("canvas"); c.width = 2048; c.height = 64;
  const x = c.getContext("2d"), partes = COTIZA.flatMap(([n, v]) => [[`${n} `, "#ffd27a"], [`▲${v}%   `, "#3dff9a"]]);
  x.textBaseline = "middle"; x.font = "bold 46px Arial, sans-serif";
  const ajusta = c.width / partes.reduce((s, [p]) => s + x.measureText(p).width, 0);
  x.scale(ajusta, 1);
  let va = 0; for (const [p, color] of partes) { x.fillStyle = color; x.fillText(p, va, 34); va += x.measureText(p).width; }
  letrero = new THREE.CanvasTexture(c); letrero.wrapS = THREE.RepeatWrapping; letrero.minFilter = letrero.magFilter = THREE.LinearFilter; letrero.generateMipmaps = false;
  return letrero;
}

export function crearBolsa({ material, comun, propios, codigo, aspecto }) {
  const vec4 = (...v) => ({ value: new THREE.Vector4(...v) }), ancho = 0.5 + MARGEN;
  const suyos = { ...propios, momento: vec4(0, 0, 1, 0), golpes: vec4(-1, -1, -1, -1), boca: { value: new THREE.Vector3() }, volante: vec4(ancho, 0, 0.06, 0), camino: { value: Array.from({ length: PUNTOS }, () => new THREE.Vector3()) }, letrero: { value: codigo === 70 ? hacerLetrero() : null } };
  const malla = (forma, vertice, fragmento, opciones = {}) => {
    const g = new THREE.InstancedBufferGeometry(); g.index = forma.index; for (const n in forma.attributes) g.setAttribute(n, forma.attributes[n]);
    const m = new THREE.Mesh(g, material(vertice(comun), fragmento, opciones, suyos)); m.frustumCulled = false; return m;
  };
  if (codigo === 68) return malla(hoja(ancho, aspecto + 2 * MARGEN), puertaVertex, puertaFragment, { side: THREE.DoubleSide });
  if (codigo === 69) return malla(moneda(), monedaVertex, monedaFragment, { side: THREE.DoubleSide });
  if (codigo === 70) return malla(new THREE.PlaneGeometry(1, 1, 160, 1), cintaVertex, cintaFragment, { side: THREE.DoubleSide });
  const velas = malla(vela(), velaVertex, velaFragment), oro = malla(flecha(), flechaVertex, flechaFragment, { side: THREE.DoubleSide });
  oro.geometry.instanceCount = 1; velas.add(oro);
  // La flecha sigue la figura marcada y luego se escapa por la derecha del cuadro.
  velas.formar = (formas) => {
    const marca = (formas[0]?.puntos ?? [[0.3, 0.3], [0.5, 0.5], [0.6, 0.42], [0.85, 0.7]]).slice(0, PUNTOS - 5), [fx, fy] = marca.at(-1);
    const todo = [...marca, [fx + 0.03, fy - 0.05], [1.03, fy + 0.10], [1.055, fy + 0.03], [1.16, 1.1]].map(([x, y]) => [x - 0.5, (y - 0.5) * aspecto]);
    const van = [0]; for (let i = 1; i < todo.length; i++) van.push(van[i - 1] + Math.hypot(todo[i][0] - todo[i - 1][0], todo[i][1] - todo[i - 1][1]));
    suyos.camino.value.forEach((v, i) => { const k = Math.min(i, todo.length - 1); v.set(todo[k][0], todo[k][1], van[k] / van.at(-1)); });
  };
  return velas;
}
export { CUANTAS_VELAS, MONEDAS };
