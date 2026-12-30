// Capas que viven delante del cuadro y le dan cuerpo: pinceladas sueltas que siguen los trazos de la obra
// y halos de anillos alrededor de las luces. Comparten uniforms con el motor, que es quien las mueve.
import * as THREE from "three";

export const MAX_PINCELADAS = 1400;
const TRAMOS = 7; // segmentos de cada pincelada: con menos, se notan los quiebres en un remolino
const PASOS = 12; // cuántas veces consulta hacia dónde corre el trazo
const ANILLOS = 4; // discos que forman cada halo, uno delante del otro

// Una zona con profundidad se ve corrida al mirar de lado; lo que flota sobre ella se corre igual.
const asomo = /* glsl */ `
  vec2 asomo(vec2 p) {
    vec2 d = vec2(0.0);
    for (int i = 0; i < cuantas; i++) if (int(capaA[i].x) == 16) d += vVista * HONDO * capaA[i].y * mascara(p, i);
    return d;
  }
`;

const pinceladaVertex = (comun, mirar) => /* glsl */ `
  ${comun}
  ${mirar}
  ${asomo}
  attribute vec4 seed; // origen x, origen y, vida, azar
  uniform float fuerza, alcance, ritmo, tamano, propio, sombra;
  uniform vec3 tinte;
  uniform sampler2D map, trazos, fondo;
  uniform float hayFondo;
  uniform vec2 rafaga; // por dónde va la ráfaga desde el centro del remolino, y su fuerza
  varying vec2 vPunto;
  varying vec3 vColor;
  varying float vAzar;

  vec2 corriente(vec2 p) { return texture2D(trazos, p).rg * 2.0 - 1.0; }
  void main() {
    mirar();
    float azar = fract(seed.w * 13.7), t = fract(time * ritmo * (0.6 + 0.8 * seed.w) + seed.z);
    vec2 inicio = seed.xy, p = inicio, va = vec2(1.0, 0.0);
    // El trazo avanza por la pintura, y su cuerpo ocupa el tramo que acaba de recorrer.
    float largo = tamano * (2.2 + 2.6 * azar), recorre = t * (0.05 + 0.16 * alcance) + uv.x * largo;
    // Todos los puntos de una pincelada pisan el mismo camino, con pasos iguales; si cada uno llevara su
    // propio paso, cerca de un remolino tomarían rumbos distintos y saldría en zigzag.
    float tranco = (0.05 + 0.16 * alcance + largo) / ${PASOS}.0;
    for (int k = 0; k < ${PASOS}; k++) {
      // Fuera del cuadro ya no hay pintura que leer: el trazo sale volando en la dirección que llevaba.
      if (min(min(p.x, p.y), min(1.0 - p.x, 1.0 - p.y)) > 0.02 || k == 0) {
        // Un trazo no dice de qué lado empieza: si el siguiente apunta al revés, se sigue de frente.
        vec2 c = corriente(clamp(p, 0.02, 0.98));
        va = normalize((k > 0 && dot(c, va) < 0.0 ? -c : c) + va * 0.05);
      }
      p += va * vec2(1.0, 1.0 / aspect) * clamp(recorre - float(k) * tranco, 0.0, tranco);
    }
    float sale = sin(3.14159 * t), crece = smoothstep(0.0, 0.16, t) * (1.0 - smoothstep(0.8, 1.0, t)) * fuerza;
    float alto = 0.006 + sale * sale * alcance * (0.05 + 0.38 * seed.w * seed.w);

    // Mientras el cuadro se pinta solo, las pinceladas llegan volando y se posan donde les toca.
    if (entrada.x > 0.5 && reveal < 0.999) {
      float falta = length((inicio - entrada.yz) * vec2(1.0, aspect)) / entrada.w + 0.25 * azar - (reveal * 1.5 - 0.1);
      float lejos = smoothstep(0.0, 0.35, falta);
      alto += lejos * (0.25 + 0.5 * azar);
      p += (inicio - entrada.yz).yx * vec2(-1.0, 1.0) * lejos * 0.5;
      crece = max(crece, smoothstep(0.4, 0.3, falta) * smoothstep(-0.12, 0.02, falta)) * smoothstep(0.45, 0.35, falta);
    }

    // La ráfaga pasa como anillo: levanta de golpe los trazos que toca y luego se posan.
    float cerca = (length((inicio - entrada.yz) * vec2(1.0, aspect)) - rafaga.x) * 6.0, soplo = rafaga.y * exp(-cerca * cerca);
    alto += soplo * (0.06 + 0.34 * azar);
    p += (inicio - entrada.yz) * soplo * 0.3;
    crece = max(crece, soplo * fuerza);

    vec3 lugar = enCuadro(p - asomo(inicio));
    vec2 costado = vec2(-va.y, va.x);
    float punta = pow(max(0.0, sin(3.14159 * (0.06 + 0.88 * uv.x))), 0.45);
    lugar.xy += costado * (uv.y - 0.5) * tamano * (0.55 + 0.6 * azar) * punta * crece;
    // Se curva como una hoja: los extremos quedan más cerca del cuadro que el centro.
    lugar.z += altura(inicio) + alto * (0.75 + 0.25 * sin(3.14159 * uv.x));
    if (sombra > 0.0) { lugar.xy += vec2(0.3, -0.45) * alto; lugar.z = altura(inicio) + 0.003; }
    if (crece < 0.02 || min(min(inicio.x - area.x, area.x + area.z - inicio.x), min(inicio.y - area.y, area.y + area.w - inicio.y)) < 0.0) lugar = vec3(0.0, 0.0, -9.0);

    vec4 c = texture2D(map, frame.xy + clamp(inicio, 0.0, 1.0) * frame.zw);
    if (c.a < 0.5) crece = 0.0;
    // Detrás de una figura que salió ya no está la figura: el trazo toma lo que quedó en su lugar.
    if (hayFondo > 0.5) { vec4 detras = texture2D(fondo, inicio); c.rgb = mix(c.rgb, detras.rgb, detras.a); }
    // La luz le pega distinto según hacia dónde apunta y desde dónde se mira, como al óleo fresco.
    float brillo = pow(abs(dot(costado, normalize(vec2(-0.5, 0.75) + vVista * 1.4))), 6.0);
    vColor = (propio > 0.5 ? tinte : c.rgb) * (0.86 + 0.3 * azar) + 0.22 * brillo * (0.3 + c.rgb);
    vPunto = uv;
    vAzar = seed.w;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(lugar, 1.0);
  }
`;
// Trazos que giran en brazos de espiral y suben hacia la persona, más mientras más al centro.
const espiralVertex = (comun, mirar) => /* glsl */ `
  ${comun}
  ${mirar}
  ${asomo}
  attribute vec4 seed;
  uniform float fuerza, alcance, ritmo, tamano, propio, sombra, sentido;
  uniform vec4 centro; // centro x, centro y, radio
  uniform vec3 tinte;
  uniform sampler2D map;
  varying vec2 vPunto;
  varying vec3 vColor;
  varying float vAzar;

  // Punto del brazo a cierta distancia del centro (0 a 1), en medidas de la obra.
  vec3 brazo(float s, float cual, float sube) {
    float a = sentido * (cual * 2.0944 + 3.2 * log(s + 0.12) - time * ritmo * 9.0);
    return vec3(vec2(cos(a), sin(a)) * s * centro.z, alcance * 0.75 * sube * pow(1.0 - s, 1.4));
  }
  void main() {
    mirar();
    float azar = fract(seed.w * 13.7), viaje = fract(seed.z - time * ritmo * 0.7), cual = floor(seed.w * 3.0) + (azar - 0.5) * 0.55;
    float largo = 0.1 + 0.1 * azar, s = 0.03 + 0.97 * viaje, aqui = s + (uv.x - 0.5) * largo * (0.3 + s);
    vec3 a = brazo(max(0.0, aqui), cual, fuerza), b = brazo(max(0.0, aqui) + 0.01, cual, fuerza);
    vec2 va = normalize(b.xy - a.xy);
    float crece = fuerza * smoothstep(0.0, 0.1, viaje) * smoothstep(1.0, 0.8, viaje);
    float punta = pow(max(0.0, sin(3.14159 * (0.06 + 0.88 * uv.x))), 0.45);
    vec2 medio = centro.xy + brazo(s, cual, 0.0).xy / vec2(1.0, aspect);
    vec3 lugar = enCuadro(centro.xy - asomo(centro.xy)) + a;
    lugar.xy += vec2(-va.y, va.x) * (uv.y - 0.5) * tamano * (0.5 + 0.6 * azar) * punta * crece;
    lugar.z += 0.008 + 0.05 * azar * fuerza;
    if (sombra > 0.0) { lugar.xy += vec2(0.3, -0.45) * lugar.z; lugar.z = 0.003; }
    if (crece < 0.02) lugar = vec3(0.0, 0.0, -9.0);
    vec3 c = texture2D(map, frame.xy + clamp(medio, 0.0, 1.0) * frame.zw).rgb;
    float brillo = pow(abs(dot(vec2(-va.y, va.x), normalize(vec2(-0.5, 0.75) + vVista * 1.4))), 6.0);
    vColor = (propio > 0.5 ? tinte : c) * (0.95 + 0.35 * azar) + 0.25 * brillo * (0.3 + c);
    vPunto = uv;
    vAzar = seed.w;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(lugar, 1.0);
  }
`;
const pinceladaFragment = /* glsl */ `
  uniform float sombra; // 0 es el trazo; más de 0, su sombra y qué tan oscura
  varying vec2 vPunto;
  varying vec3 vColor;
  varying float vAzar;
  void main() {
    // Cerdas del pincel: surcos a lo largo, y puntas gastadas en vez de un corte recto.
    float surco = sin(vPunto.y * 21.0 + vAzar * 40.0) * 0.5 + 0.5, fino = sin(vPunto.y * 47.0 + vAzar * 91.0) * 0.5 + 0.5;
    float extremo = min(vPunto.x, 1.0 - vPunto.x), orilla = min(vPunto.y, 1.0 - vPunto.y);
    if (extremo < 0.13 * surco * fino || orilla < 0.05 * fino) discard;
    if (sombra > 0.0) { gl_FragColor = vec4(0.0, 0.01, 0.03, sombra * smoothstep(0.0, 0.3, orilla)); return; }
    gl_FragColor = vec4(vColor * (0.84 + 0.2 * surco + 0.1 * fino) * (0.8 + 0.4 * vPunto.y), 1.0);
  }
`;

const haloVertex = (comun, mirar) => /* glsl */ `
  ${comun}
  ${mirar}
  ${asomo}
  attribute vec4 lugarHalo; // centro x, centro y, radio, número de figura (0 a 1)
  attribute float anillo; // 0 junto al cuadro, 1 el más cercano a la persona
  uniform float indice, cuerpo;
  varying vec2 vPunto;
  varying float vAnillo, vLate, vCual;
  void main() {
    mirar();
    int i = int(indice);
    float cual = lugarHalo.w, fase = capaA[i].z, late = 0.55 + 0.45 * sin(fase);
    if (capaB[i].x > 1.5) late = smoothstep(0.72 * cual, 0.72 * cual + 0.05, capaB[i].y) * (1.0 - smoothstep(0.93, 1.0, capaB[i].y));
    else if (capaB[i].x > 0.5) late = 0.5 + 0.5 * sin(fase * (0.6 + 0.8 * fract(cual * 7.3)) + cual * 40.0);
    // Las ondas salen de la luz y se abren hacia la persona.
    float onda = fract(anillo + time * 0.045 * (0.7 + 0.6 * fract(cual * 5.1)));
    vec3 lugar = enCuadro(lugarHalo.xy - asomo(lugarHalo.xy));
    lugar.z += altura(lugarHalo.xy) + 0.008 + onda * lugarHalo.z * 1.3 * cuerpo;
    lugar.xy += position.xy * 2.0 * lugarHalo.z * (0.9 + 1.0 * onda);
    vPunto = position.xy * 2.0;
    vAnillo = onda;
    vCual = cual;
    vLate = (0.35 + 0.65 * late) * capaA[i].y * cuerpo * sin(3.14159 * onda) * smoothstep(0.75, 1.0, reveal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(lugar, 1.0);
  }
`;
const haloFragment = /* glsl */ `
  uniform float time;
  uniform vec3 tinte;
  varying vec2 vPunto;
  varying float vAnillo, vLate, vCual;
  void main() {
    float r = length(vPunto), a = atan(vPunto.y, vPunto.x);
    if (r > 1.0) discard;
    // Los anillos son pinceladas cortas que dan vuelta, unos hacia un lado y otros hacia el otro.
    float banda = r * 5.0, n = floor(banda), lado = mod(n, 2.0) * 2.0 - 1.0;
    float corte = sin(a * (5.0 + 3.0 * n) + n * 2.3 + vCual * 30.0 + time * 0.35 * lado);
    float trazo = smoothstep(-0.15, 0.35, corte) * smoothstep(0.0, 0.25, fract(banda)) * smoothstep(1.0, 0.7, fract(banda));
    float luz = (0.5 * trazo * step(1.0, n) + 0.28 * pow(1.0 - r, 1.5)) * smoothstep(1.0, 0.72, r);
    float alfa = min(1.0, 1.7 * luz * vLate);
    if (alfa < 0.004) discard;
    gl_FragColor = vec4(mix(tinte, vec3(1.0, 0.98, 0.88), 0.35 * trazo), alfa);
  }
`;

// Focos colgados de cables que salen del cuadro y vuelven a entrar.
const CABLES = 4, FOCOS_CABLE = 15;
const cable = /* glsl */ `
  uniform float avance, alcance, tamano;
  uniform vec3 tinte;
  uniform vec4 cabos[${CABLES}]; // de dónde a dónde va cada uno
  // Punto del cable (0 a 1).
  vec3 colgar(float u, float cual) {
    vec4 c = cabos[int(cual)];
    vec3 a = enCuadro(c.xy), b = enCuadro(c.zw);
    float s = u, panza = 4.0 * s * (1.0 - s), aire = sin(time * 0.9 + cual * 2.1) * 0.5 + 0.3 * sin(time * 1.7 + cual + s * 4.0);
    vec3 p = mix(a, b, s);
    p.y -= panza * (0.07 + 0.02 * cual + 0.012 * aire);
    p.z += 0.02 + panza * alcance * (0.35 + 0.14 * cual) + 0.02 * aire * panza;
    return p;
  }
`;
const focoVertex = (comun) => /* glsl */ `
  ${comun}
  ${cable}
  attribute vec2 lugarFoco; // en qué parte del cable, y en cuál
  varying vec2 vPunto;
  varying float vPrende;
  void main() {
    vec3 p = colgar(lugarFoco.x, lugarFoco.y);
    float n = fract(sin(dot(lugarFoco, vec2(12.9, 78.2))) * 43758.5);
    vPrende = smoothstep(lugarFoco.x, min(1.0, lugarFoco.x + 0.12), avance) * (0.88 + 0.12 * sin(time * (2.0 + 3.0 * n) + n * 40.0));
    p.y -= tamano * 0.35;
    vPunto = position.xy * 2.0;
    vec4 vista = modelViewMatrix * vec4(p, 1.0);
    vista.xy += position.xy * 2.0 * tamano * smoothstep(lugarFoco.x - 0.03, lugarFoco.x + 0.05, avance) * length(modelViewMatrix[0].xyz);
    gl_Position = projectionMatrix * vista;
  }
`;
const focoFragment = /* glsl */ `
  uniform vec3 tinte;
  varying vec2 vPunto;
  varying float vPrende;
  void main() {
    float r = length(vPunto), vidrio = smoothstep(0.2, 0.15, length(vPunto * vec2(1.15, 0.9)));
    float brillo = pow(max(0.0, 1.0 - r), 1.9) * 0.85 * vPrende;
    vec3 color = mix(tinte, mix(tinte * 0.35, vec3(1.0, 0.97, 0.82), vPrende), vidrio);
    float alfa = max(vidrio, brillo);
    if (alfa < 0.01) discard;
    gl_FragColor = vec4(color, alfa);
  }
`;
const hiloVertex = (comun) => /* glsl */ `
  ${comun}
  ${cable}
  attribute float cualCable;
  void main() {
    vec3 p = colgar(uv.x * avance, cualCable);
    p.y += (uv.y - 0.5) * 0.0035 * step(0.02, avance);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const instanciada = (base, atributos) => {
  const geometria = new THREE.InstancedBufferGeometry();
  geometria.index = base.index;
  for (const n of ["position", "uv"]) geometria.setAttribute(n, base.attributes[n]);
  for (const [n, [datos, medida]] of Object.entries(atributos)) { geometria.setAttribute(n, new THREE.InstancedBufferAttribute(datos, medida)); geometria.instanceCount = datos.length / medida; }
  return geometria;
};

export function crearPinceladas({ material, comun, mirar, propios, espiral }) {
  const semillas = new Float32Array(MAX_PINCELADAS * 4).map(() => Math.random());
  for (let i = 0; i < MAX_PINCELADAS; i++) semillas[i * 4 + 2] = (i * 0.61803) % 1;
  const geometria = instanciada(new THREE.PlaneGeometry(1, 1, TRAMOS, 1), { seed: [semillas, 4] });
  // PlaneGeometry pone uv.y=1 arriba; aquí x va a lo largo del trazo.
  const vertice = (espiral ? espiralVertex : pinceladaVertex)(comun, mirar);
  const malla = new THREE.Mesh(geometria, material(vertice, pinceladaFragment, { side: THREE.DoubleSide }, { ...propios, sombra: { value: 0 } }));
  // Su sombra sobre el cuadro es lo que hace ver que flotan.
  const sombra = new THREE.Mesh(geometria, material(vertice, pinceladaFragment, { side: THREE.DoubleSide, transparent: true, depthWrite: false }, { ...propios, sombra: { value: espiral ? 0.07 : 0.2 } }));
  sombra.frustumCulled = false;
  sombra.renderOrder = 1;
  malla.add(sombra);
  return malla;
}

export function crearHalos({ material, comun, mirar, lugares, indice, cuerpo, tinte }) {
  const n = lugares.length * ANILLOS, donde = new Float32Array(n * 4), anillos = new Float32Array(n);
  for (let i = 0; i < n; i++) { donde.set(lugares[Math.floor(i / ANILLOS)], i * 4); anillos[i] = (i % ANILLOS) / ANILLOS; }
  const malla = new THREE.Mesh(instanciada(new THREE.PlaneGeometry(1, 1), { lugarHalo: [donde, 4], anillo: [anillos, 1] }),
    material(haloVertex(comun, mirar), haloFragment, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }, { indice: { value: indice }, cuerpo: { value: cuerpo }, tinte: { value: tinte } }));
  malla.renderOrder = 2;
  return malla;
}

// Relámpagos: cada uno es una tira quebrada con ramas, que nace en su figura y sale del marco.
export const MAX_RAYOS = 8;
const RAMAS = 7; // la primera es el tronco
const rayoVertex = (comun) => /* glsl */ `
  ${comun}
  uniform float alcance, tamano, rumbo;
  uniform vec4 origenes[${MAX_RAYOS}]; // dónde nace, qué forma tiene ahora
  uniform vec2 golpes[${MAX_RAYOS}]; // cuánto brilla, cuánto ha crecido
  attribute vec2 tira; // de qué rayo, qué rama
  varying vec2 vTira;
  varying float vBrillo;
  float azar(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  // Quiebres rectos, no curvas: por eso se interpola en línea.
  float quiebre(float x, float s) { float i = floor(x); return mix(azar(i + s), azar(i + 1.0 + s), fract(x)) - 0.5; }
  vec3 tramo(vec3 a, float angulo, float largo, float fuera, float u, float s) {
    vec2 d = vec2(cos(angulo), sin(angulo)), n = vec2(-d.y, d.x);
    float sale = min(1.0, u * 7.0);
    float lado = (quiebre(u * 4.0, s) * 0.42 + quiebre(u * 11.0, s + 40.0) * 0.17 + quiebre(u * 25.0, s + 90.0) * 0.06) * sale;
    return a + vec3(d * u * largo + n * lado * largo, (fuera * u + quiebre(u * 6.0, s + 130.0) * 0.2 * sale) * largo);
  }
  vec3 camino(float u, int i, float rama) {
    float s = origenes[i].z, angulo = rumbo + (azar(float(i) * 3.7 + 1.0) - 0.5) * 1.6, largo = alcance * (0.75 + 0.5 * azar(float(i) + 9.0));
    vec3 a = enCuadro(origenes[i].xy) + vec3(0.0, 0.0, 0.03);
    if (rama < 0.5) return tramo(a, angulo, largo, 0.55, u, s);
    float donde = 0.12 + 0.72 * (rama - 0.5) / ${RAMAS - 1}.0, lado = mod(rama, 2.0) < 0.5 ? -1.0 : 1.0;
    return tramo(tramo(a, angulo, largo, 0.55, donde, s), angulo + lado * (0.45 + 0.6 * azar(s + rama)), largo * (0.2 + 0.32 * azar(s + rama * 2.0)), 0.25 + 0.5 * azar(rama + s), u, s + rama * 17.0);
  }
  void main() {
    int i = int(tira.x);
    float u = uv.x, donde = tira.y < 0.5 ? 0.0 : 0.12 + 0.72 * (tira.y - 0.5) / ${RAMAS - 1}.0;
    vTira = vec2(u, position.y * 2.0);
    vBrillo = golpes[i].x * step(donde + u * (tira.y < 0.5 ? 1.0 : 0.3), golpes[i].y) * (tira.y < 0.5 ? 1.0 : 0.75);
    vec4 aqui = modelViewMatrix * vec4(camino(u, i, tira.y), 1.0), sigue = modelViewMatrix * vec4(camino(u + 0.012, i, tira.y), 1.0);
    vec2 va = normalize(sigue.xy - aqui.xy + 1e-6);
    aqui.xy += vec2(-va.y, va.x) * position.y * 1.7 * tamano * (tira.y < 0.5 ? 1.0 - 0.45 * u : 0.55 * (1.0 - 0.8 * u)) * length(modelViewMatrix[0].xyz);
    gl_Position = vBrillo > 0.01 ? projectionMatrix * aqui : vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
const rayoFragment = /* glsl */ `
  uniform vec3 tinte;
  varying vec2 vTira;
  varying float vBrillo;
  void main() {
    float d = abs(vTira.y), nucleo = 1.0 - smoothstep(0.04, 0.1, d), halo = pow(max(0.0, 1.0 - d), 2.4) * 0.8;
    float punta = 1.0 - smoothstep(0.85, 1.0, vTira.x);
    gl_FragColor = vec4(mix(tinte, vec3(1.0), max(nucleo, halo * 0.5)), min(1.0, max(nucleo, halo) * vBrillo * punta));
  }
`;

export function crearRayos({ material, comun, propios }) {
  const n = MAX_RAYOS * RAMAS, tiras = Float32Array.from({ length: n * 2 }, (_, i) => (i % 2 ? Math.floor(i / 2) % RAMAS : Math.floor(i / 2 / RAMAS)));
  const suyos = { ...propios, origenes: { value: Array.from({ length: MAX_RAYOS }, () => new THREE.Vector4()) }, golpes: { value: Array.from({ length: MAX_RAYOS }, () => new THREE.Vector2()) } };
  // Mezcla normal y no aditiva: en la cámara, sobre una pared blanca, la aditiva no se vería. Sin prueba de
  // profundidad, o la parte de la obra que sobresale taparía el nacimiento del rayo.
  const malla = new THREE.Mesh(instanciada(new THREE.PlaneGeometry(1, 1, 60, 1), { tira: [tiras, 2] }), material(rayoVertex(comun), rayoFragment, { transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide }, suyos));
  malla.renderOrder = 3;
  malla.tender = (lugares) => {
    lugares.slice(0, MAX_RAYOS).forEach((l, i) => { suyos.origenes.value[i].x = l.x; suyos.origenes.value[i].y = l.y; });
    malla.geometry.instanceCount = Math.min(MAX_RAYOS, lugares.length) * RAMAS;
  };
  return malla;
}

export function crearGuirnalda({ material, comun, propios }) {
  const n = CABLES * FOCOS_CABLE, lugares = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) lugares.set([((i % FOCOS_CABLE) + 0.5) / FOCOS_CABLE, Math.floor(i / FOCOS_CABLE)], i * 2);
  const suyos = { ...propios, cabos: { value: Array.from({ length: CABLES }, () => new THREE.Vector4()) } };
  const focos = new THREE.Mesh(instanciada(new THREE.PlaneGeometry(1, 1), { lugarFoco: [lugares, 2] }), material(focoVertex(comun), focoFragment, { transparent: true, depthWrite: false }, suyos));
  const hilo = new THREE.Mesh(instanciada(new THREE.PlaneGeometry(1, 1, 40, 1), { cualCable: [Float32Array.from({ length: CABLES }, (_, i) => i), 1] }), material(hiloVertex(comun), "void main() { gl_FragColor = vec4(0.05, 0.04, 0.05, 1.0); }", { side: THREE.DoubleSide }, suyos));
  hilo.frustumCulled = false;
  focos.renderOrder = 3;
  focos.add(hilo);
  // Cada par de figuras es un cable.
  focos.tender = (puntas) => {
    const cables = Math.min(CABLES, Math.floor(puntas.length / 2));
    for (let i = 0; i < cables; i++) suyos.cabos.value[i].set(puntas[2 * i].x, puntas[2 * i].y, puntas[2 * i + 1].x, puntas[2 * i + 1].y);
    focos.geometry.instanceCount = cables * FOCOS_CABLE;
    hilo.geometry.instanceCount = cables;
  };
  return focos;
}

// Lo que sale del portal: anillos, líneas de velocidad, rocas y el rastro de quien flota. Mezcla normal en
// todos, para que en la cámara se vean también sobre una pared clara.
const espacioComun = (comun) => /* glsl */ `
  ${comun}
  uniform float fuerza, alcance, ritmo, tamano, clase;
  uniform vec3 tinte;
  uniform vec4 centro;
  attribute vec4 seed;
  float azar(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  vec3 tonoDe(float h) { return h < 0.5 ? tinte : h < 0.75 ? vec3(0.42, 0.62, 1.0) : h < 0.92 ? vec3(1.0, 0.55, 0.85) : vec3(1.0, 0.78, 0.5); }
`;
const anilloVertex = (comun) => /* glsl */ `
  ${espacioComun(comun)}
  varying vec2 vTira;
  varying float vAlfa, vCual;
  varying vec3 vColor;
  void main() {
    float v = fract(seed.z + time * ritmo * 0.55), a = uv.x * 6.283185, r = (0.05 + 1.05 * pow(v, 1.25)) * (0.45 + 0.6 * alcance);
    float ancho = (0.02 + 0.09 * v) * (0.4 + tamano * 14.0);
    vec3 p = vec3(cos(a), sin(a) * mix(1.0, aspect * 0.8, v), 0.0) * (r + position.y * ancho);
    // Cada uno se ladea distinto, como aros que se mecen al avanzar.
    float x = 0.5 * sin(seed.x * 6.28 + time * 0.5) * v, y = 0.5 * cos(seed.y * 6.28 + time * 0.4) * v;
    p = vec3(p.x * cos(y), p.y * cos(x), p.x * sin(y) + p.y * sin(x));
    vec3 lugar = mix(enCuadro(centro.xy), vec3(0.0), v) + p + vec3(0.0, 0.0, 0.03 + alcance * 0.85 * v + 0.25 * v);
    vTira = vec2(uv.x, position.y * 2.0);
    vCual = seed.w;
    vColor = tonoDe(seed.w);
    vAlfa = fuerza * smoothstep(0.0, 0.12, v) * smoothstep(1.0, 0.62, v) * smoothstep(0.8, 1.0, reveal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(lugar, 1.0);
  }
`;
const anilloFragment = /* glsl */ `
  uniform float time;
  varying vec2 vTira;
  varying float vAlfa, vCual;
  varying vec3 vColor;
  void main() {
    // Varios hilos de luz que corren por el aro, cada uno con su hueco.
    float suma = 0.0, blanco = 0.0;
    for (int k = 0; k < 4; k++) {
      float f = float(k), y = vTira.y - (f - 1.5) * 0.36, corre = fract(vTira.x * (1.0 + mod(f, 2.0)) + time * (0.12 + 0.07 * f) + vCual * 7.0 + f * 0.31);
      float hilo = exp(-y * y * 160.0) * (0.25 + 0.75 * corre * corre);
      suma += hilo; blanco += hilo * smoothstep(0.75, 1.0, corre);
    }
    float brillo = 0.28 * pow(max(0.0, 1.0 - abs(vTira.y)), 2.0), alfa = min(1.0, suma + brillo) * vAlfa;
    if (alfa < 0.01) discard;
    gl_FragColor = vec4(mix(vColor, vec3(1.0), min(1.0, blanco + 0.25 * suma)), alfa);
  }
`;
const hiperVertex = (comun) => /* glsl */ `
  ${espacioComun(comun)}
  varying vec2 vTira;
  varying float vAlfa;
  varying vec3 vColor;
  vec3 camino(float v) {
    float a = seed.x * 6.283185 + 0.7 * v, r = 0.03 + (0.5 + alcance) * pow(max(0.0, v), 1.5) * (0.65 + 0.7 * seed.w);
    return enCuadro(centro.xy) + vec3(cos(a) * r, sin(a) * r * 1.15, 0.02 + alcance * v * v * (0.25 + 1.1 * seed.y));
  }
  void main() {
    float v = fract(seed.z + time * ritmo * (0.6 + 0.8 * seed.y)), largo = 0.05 + 0.13 * v, u = uv.x;
    vec4 aqui = modelViewMatrix * vec4(camino(v - largo * (1.0 - u)), 1.0), sigue = modelViewMatrix * vec4(camino(v - largo * (1.0 - u) + 0.01), 1.0);
    vec2 va = normalize(sigue.xy - aqui.xy + 1e-6);
    aqui.xy += vec2(-va.y, va.x) * position.y * tamano * (0.4 + 1.3 * v) * (0.5 + 0.8 * seed.w) * length(modelViewMatrix[0].xyz);
    vTira = vec2(u, position.y * 2.0);
    vColor = tonoDe(azar(seed.x * 9.0 + seed.w));
    vAlfa = fuerza * smoothstep(0.08, 0.25, v) * smoothstep(1.0, 0.75, v) * smoothstep(0.8, 1.0, reveal);
    gl_Position = projectionMatrix * aqui;
  }
`;
const hiperFragment = /* glsl */ `
  varying vec2 vTira;
  varying float vAlfa;
  varying vec3 vColor;
  void main() {
    float d = abs(vTira.y), cola = vTira.x * vTira.x, nucleo = 1.0 - smoothstep(0.08, 0.3, d), halo = pow(max(0.0, 1.0 - d), 2.2) * 0.5;
    float alfa = max(nucleo, halo) * cola * smoothstep(1.0, 0.95, vTira.x) * vAlfa;
    if (alfa < 0.01) discard;
    gl_FragColor = vec4(mix(vColor, vec3(1.0), nucleo * cola * 0.85), alfa);
  }
`;
const rocaVertex = (comun) => /* glsl */ `
  ${espacioComun(comun)}
  varying vec3 vLugar, vRoca, vColor;
  void main() {
    // Mismo azar en vértices que coinciden, o la roca se abriría por sus aristas.
    vec3 q = position * (0.72 + 0.5 * azar(dot(floor(position * 50.0 + 0.5), vec3(1.3, 7.1, 3.7)) + floor(seed.x * 90.0))) * vec3(1.0, 0.75 + 0.4 * seed.y, 0.8);
    float g = time * (0.5 + 1.2 * seed.w) + seed.x * 40.0, c = cos(g), s = sin(g), c2 = cos(g * 0.7), s2 = sin(g * 0.7);
    q = vec3(c * q.x - s * q.y, s * q.x + c * q.y, q.z);
    q = vec3(c2 * q.x + s2 * q.z, q.y, -s2 * q.x + c2 * q.z);
    float a = seed.z * 6.283185 + time * ritmo * 1.6 * (0.7 + 0.5 * seed.y), lejos = 0.1 + alcance * 0.45 * seed.w;
    vec3 lugar = vec3(cos(a) * (0.5 + lejos), sin(a) * (0.5 * aspect * 0.82 + lejos * 0.7), 0.16 + alcance * 0.55 * (0.5 + 0.5 * sin(a + 1.0)));
    // Salen del portal y vuelven a él.
    lugar = mix(enCuadro(centro.xy) + vec3(0.0, 0.0, 0.02), lugar, fuerza);
    float t = tamano * (0.35 + 1.1 * seed.y * seed.y) * smoothstep(0.0, 0.5, fuerza) * smoothstep(0.8, 1.0, reveal);
    vRoca = position; vColor = tinte;
    vec4 vista = modelViewMatrix * vec4(lugar + q * t, 1.0);
    vLugar = vista.xyz;
    gl_Position = projectionMatrix * vista;
  }
`;
const rocaFragment = /* glsl */ `
  uniform float time;
  varying vec3 vLugar, vRoca, vColor;
  void main() {
    vec3 n = normalize(cross(dFdx(vLugar), dFdy(vLugar))), ojo = normalize(-vLugar);
    float sol = max(0.0, dot(n, normalize(vec3(-0.5, 0.7, 0.55)))), canto = pow(1.0 - max(0.0, dot(n, ojo)), 2.0);
    float grano = 0.85 + 0.3 * sin(vRoca.x * 19.0 + 3.0 * sin(vRoca.y * 13.0)) * sin(vRoca.z * 17.0);
    float grieta = pow(1.0 - abs(sin(vRoca.x * 5.0 + 2.0 * sin(vRoca.y * 4.0 + vRoca.z * 6.0))), 9.0);
    vec3 color = vec3(0.30, 0.27, 0.36) * grano * (0.25 + 1.3 * sol) + vColor * canto * 0.9;
    gl_FragColor = vec4(color + vec3(1.0, 0.5, 0.25) * grieta * (0.7 + 0.3 * sin(time * 3.0)), 1.0);
  }
`;
const rastroVertex = (comun) => /* glsl */ `
  ${espacioComun(comun)}
  uniform vec4 camino[24]; // por dónde pasó la figura, y qué tan suelta iba
  varying vec2 vPunto;
  varying float vAlfa;
  varying vec3 vColor;
  void main() {
    float v = fract(seed.z + time * ritmo * 1.6), i = v * 22.0;
    vec4 c = mix(camino[int(i)], camino[int(i) + 1], fract(i));
    float a = seed.x * 6.283185, abre = (0.05 + 0.22 * seed.w) * (0.6 + alcance * v);
    vec3 lugar = c.xyz + vec3(cos(a) * abre, sin(a) * abre * 1.5 - 0.05 * v, -0.03 + 0.12 * (seed.y - 0.5));
    vPunto = position.xy * 2.0;
    vColor = tonoDe(azar(seed.w * 31.0));
    vAlfa = fuerza * c.w * smoothstep(0.0, 0.1, v) * (1.0 - v) * (0.6 + 0.4 * sin(time * 9.0 + seed.x * 50.0));
    vec4 vista = modelViewMatrix * vec4(lugar, 1.0);
    vista.xy += position.xy * tamano * 2.2 * (0.4 + seed.y) * (1.0 - 0.6 * v) * length(modelViewMatrix[0].xyz);
    gl_Position = projectionMatrix * vista;
  }
`;
const rastroFragment = /* glsl */ `
  varying vec2 vPunto;
  varying float vAlfa;
  varying vec3 vColor;
  void main() {
    float r = length(vPunto), destello = clamp(0.03 / max(0.004, abs(vPunto.x * vPunto.y) * 5.0 + r * r * 0.35), 0.0, 1.0) * (1.0 - smoothstep(0.5, 1.0, r));
    float alfa = max(destello, 0.6 * pow(max(0.0, 1.0 - r), 2.5)) * vAlfa;
    if (alfa < 0.01) discard;
    gl_FragColor = vec4(mix(vColor, vec3(1.0), smoothstep(0.35, 0.0, r)), alfa);
  }
`;

export function crearEspacio({ material, comun, propios, codigo, semillas }) {
  const [vertice, fragmento, base] = {
    31: [anilloVertex, anilloFragment, () => new THREE.PlaneGeometry(1, 1, 96, 1)],
    32: [hiperVertex, hiperFragment, () => new THREE.PlaneGeometry(1, 1, 8, 1)],
    33: [rocaVertex, rocaFragment, () => new THREE.IcosahedronGeometry(1, 2)],
    34: [rastroVertex, rastroFragment, () => new THREE.PlaneGeometry(1, 1)],
  }[codigo];
  const suyos = { ...propios, centro: { value: new THREE.Vector4(0.5, 0.5, 0.1, 0) }, ...(codigo === 34 && { camino: { value: Array.from({ length: 24 }, () => new THREE.Vector4()) } }) };
  const roca = codigo === 33, malla = new THREE.Mesh(instanciada(base(), { seed: [semillas, 4] }), material(vertice(comun), fragmento, roca ? {} : { transparent: true, depthWrite: false, side: THREE.DoubleSide }, suyos));
  malla.renderOrder = roca ? 0 : 2;
  return malla;
}
