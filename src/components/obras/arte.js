import { draw, loadImage, toBlob } from './foto';
import { repeatsOf, splitCrop } from './encuadre';

/**
 * Los estilos se pintan con la tarjeta gráfica del propio teléfono: la foto no sale de él.
 * Todo se mide en fracciones del cuadro, no en píxeles, para que la muestra de la pantalla y el
 * archivo que se imprime, mucho más grande, tengan los mismos trazos y los mismos puntos.
 */

const VERTEX = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = p * 0.5 + 0.5; uv.y = 1.0 - uv.y; gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv; out vec4 color;
uniform sampler2D photo;
uniform vec4 crop;      // x, y, ancho y alto, de 0 a 1
uniform float aspect;   // ancho entre alto del cuadro
uniform float texels;   // píxeles de la foto a lo ancho del recorte
uniform vec2 levels;    // tono más oscuro y más claro de la foto
uniform int style;
uniform vec2 grid;      // veces que se repite la foto en el pop

vec2 unit;              // una milésima del lado largo del cuadro, en cada eje
float soft;             // nivel de detalle que corresponde a esa milésima

vec3 at(vec2 q, float blur){ return textureLod(photo, crop.xy + clamp(q, 0.0, 1.0) * crop.zw, max(0.0, soft + blur)).rgb; }
float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
// Una foto oscura o lavada usa todo el rango: sin esto el pop saldría de un solo color.
float tone(vec2 q, float blur){ return clamp((luma(at(q, blur)) - levels.x) / max(0.12, levels.y - levels.x), 0.0, 1.0); }

float edge(vec2 q, float r, float blur){
  vec2 x = vec2(unit.x * r, 0.0), y = vec2(0.0, unit.y * r);
  float a = tone(q - x - y, blur), b = tone(q - y, blur), c = tone(q + x - y, blur);
  float d = tone(q - x, blur), e = tone(q + x, blur);
  float f = tone(q - x + y, blur), g = tone(q + y, blur), h = tone(q + x + y, blur);
  return length(vec2(c + 2.0 * e + h - a - 2.0 * d - f, f + 2.0 * g + h - a - 2.0 * b - c));
}

// Trama de puntos girada, como la de imprenta. Devuelve 0 dentro del punto y 1 fuera.
float dots(vec2 q, float size, float amount){
  vec2 m = q / unit;
  m = mat2(0.866, 0.5, -0.5, 0.866) * m / size;
  float d = length(fract(m) - 0.5);
  float r = 0.72 * sqrt(clamp(amount, 0.0, 1.0));
  return smoothstep(r - 0.06, r + 0.06, d);
}

vec3 saturate3(vec3 c, float k){ return clamp(mix(vec3(luma(c)), c, k), 0.0, 1.0); }

// Kuwahara: cada punto toma el color del vecindario más parejo. Quedan manchas con orilla, como pinceladas.
vec3 oil(vec2 q){
  vec3 best = vec3(0.0); float least = 1e3;
  for (int k = 0; k < 4; k++) {
    vec2 side = vec2(k == 0 || k == 2 ? -1.0 : 1.0, k < 2 ? -1.0 : 1.0);
    vec3 sum = vec3(0.0), sq = vec3(0.0);
    for (int i = 0; i < 5; i++) for (int j = 0; j < 5; j++) {
      vec3 c = at(q + side * vec2(float(i), float(j)) * unit * 1.7, 0.4);
      sum += c; sq += c * c;
    }
    sum /= 25.0; sq = abs(sq / 25.0 - sum * sum);
    float v = sq.r + sq.g + sq.b;
    if (v < least) { least = v; best = sum; }
  }
  return best;
}

vec3 ramp(float t, vec3 a, vec3 b, vec3 c){
  float w = 0.035;
  return mix(mix(a, b, smoothstep(0.34 - w, 0.34 + w, t)), c, smoothstep(0.66 - w, 0.66 + w, t));
}

void main(){
  unit = vec2(aspect > 1.0 ? 1.0 : 1.0 / aspect, aspect > 1.0 ? aspect : 1.0) / 1000.0;
  soft = log2(max(1.0, texels * unit.x));
  vec2 q = uv;
  vec3 c;

  if (style == 1) {
    c = oil(q);
    // Un poco de relieve: la luz cae de arriba a la izquierda sobre la pincelada.
    float up = luma(at(q - unit * 2.2, 0.8)), down = luma(at(q + unit * 2.2, 0.8));
    c = saturate3(c, 1.32) * 1.04 + (down - up) * 0.2;
    c += (sin((q.x / unit.x) * 1.9) * sin((q.y / unit.y) * 1.9)) * 0.012;
  } else if (style == 2) {
    vec3 base = at(q, 1.2);
    float t = tone(q, 1.2);
    float steps = (floor(t * 4.0) + smoothstep(0.42, 0.58, fract(t * 4.0))) / 4.0;
    c = saturate3(base / max(0.06, luma(base)) * (0.16 + steps * 0.86), 1.55);
    c = mix(c, c * vec3(0.72, 0.7, 0.86), (1.0 - dots(q, 9.0, 1.15 - t * 1.9)) * 0.85);
    c *= 1.0 - smoothstep(0.55, 1.05, edge(q, 1.5, 0.9));
  } else if (style == 3) {
    float t = pow(tone(q, 0.0), 0.9);
    c = mix(vec3(0.02, 0.0, 0.10), vec3(0.34, 0.03, 0.72), smoothstep(0.0, 0.3, t));
    c = mix(c, vec3(1.0, 0.06, 0.80), smoothstep(0.24, 0.55, t));
    c = mix(c, vec3(0.05, 0.88, 1.0), smoothstep(0.55, 0.82, t));
    c = mix(c, vec3(0.95, 1.0, 1.0), smoothstep(0.86, 1.0, t));
    c += vec3(0.1, 0.8, 1.0) * smoothstep(0.35, 1.3, edge(q, 2.2, 1.2)) * 0.55;
  } else if (style == 4) {
    vec2 cell = floor(q * grid);
    vec2 r = fract(q * grid);
    soft += log2(grid.x);
    float t = tone(r, 0.9);
    int k = int(cell.x + cell.y * 2.0);
    if (k == 0) c = ramp(t, vec3(0.11, 0.03, 0.36), vec3(1.0, 0.13, 0.55), vec3(1.0, 0.88, 0.12));
    else if (k == 1) c = ramp(t, vec3(0.36, 0.0, 0.32), vec3(0.0, 0.72, 0.86), vec3(1.0, 0.93, 0.86));
    else if (k == 2) c = ramp(t, vec3(0.02, 0.16, 0.30), vec3(1.0, 0.42, 0.10), vec3(0.55, 1.0, 0.86));
    else c = ramp(t, vec3(0.16, 0.02, 0.10), vec3(0.45, 0.25, 0.95), vec3(1.0, 0.62, 0.78));
    c = mix(c, c * 0.72, (1.0 - dots(q, 8.0, 1.0 - t * 1.5)) * 0.6);
    c *= 1.0 - smoothstep(0.8, 1.5, edge(r, 3.0, 0.9)) * 0.8;
  } else {
    float t = tone(q, -8.0);
    c = vec3(mix(t, t * t * (3.0 - 2.0 * t), 0.65));
  }
  color = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

const CODE = { oleo: 1, comic: 2, neon: 3, pop: 4, bn: 5 };
const TILE = 1024;

function startGL() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('No se armaron los estilos de la foto.', gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const place = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(place);
  gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(['crop', 'aspect', 'texels', 'levels', 'style', 'grid'].map((name) => [name, gl.getUniformLocation(program, name)]));
  return { canvas, gl, at };
}

/** Tonos extremos de la foto, sin contar el 2% de cada punta: un reflejo no debe mandar. */
function levelsOf(image, width, height) {
  const small = draw(image, { x: 0, y: 0, width, height }, 48, 48);
  const { data } = small.getContext('2d').getImageData(0, 0, 48, 48);
  const tones = [];
  for (let i = 0; i < data.length; i += 4) tones.push((data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255);
  tones.sort((a, b) => a - b);
  return [tones[Math.floor(tones.length * 0.02)], tones[Math.floor(tones.length * 0.98)]];
}

/**
 * Pintor de una foto ya abierta. `paint` devuelve un lienzo nuevo con ese pedazo y ese estilo.
 * `width` y `height` son las medidas en las que viene el recorte; la imagen puede ser más chica.
 */
export function createArt(image, { width, height, levels } = {}) {
  const real = { width: image.naturalWidth || image.width, height: image.naturalHeight || image.height };
  const full = { width: width ?? real.width, height: height ?? real.height };
  const tones = levels ?? levelsOf(image, real.width, real.height);
  const k = real.width / full.width;
  let engine; // se enciende con el primer estilo: quien deja la foto tal cual no lo necesita

  const start = () => {
    engine = startGL();
    if (!engine) return;
    const { gl } = engine;
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };

  return {
    levels: tones,
    paint(crop, style, long, panels = 1) {
      const ratio = (crop.width / crop.height) * repeatsOf(style, panels);
      const w = Math.max(1, Math.round(ratio > 1 ? long : long * ratio));
      const h = Math.max(1, Math.round(ratio > 1 ? long / ratio : long));
      const plain = () => draw(image, { x: crop.x * k, y: crop.y * k, width: crop.width * k, height: crop.height * k }, w, h);
      if (!CODE[style]) return plain();
      // iOS apaga los contextos de una pestaña que estuvo en segundo plano: se vuelve a encender.
      if (!engine || engine.gl.isContextLost()) start();
      if (!engine) return null;
      const { canvas, gl, at } = engine;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.uniform4f(at.crop, crop.x / full.width, crop.y / full.height, crop.width / full.width, crop.height / full.height);
      gl.uniform1f(at.aspect, ratio);
      gl.uniform1f(at.texels, crop.width * k);
      gl.uniform2f(at.levels, ...tones);
      gl.uniform1i(at.style, CODE[style]);
      gl.uniform2f(at.grid, ...(panels > 1 ? [panels, 1] : [2, 2]));
      // Por pedazos: el archivo de impresión de un jalón puede congelar un teléfono.
      gl.enable(gl.SCISSOR_TEST);
      for (let x = 0; x < w; x += TILE) for (let y = 0; y < h; y += TILE) {
        gl.scissor(x, y, TILE, TILE);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.flush();
      }
      if (gl.isContextLost()) return null;
      return draw(canvas, { x: 0, y: 0, width: w, height: h }, w, h);
    },
    dispose() { engine?.gl.getExtension('WEBGL_lose_context')?.loseContext(); engine = null; },
  };
}

// Tope de los lienzos en iPhone con holgura; en 100 × 140 cm son unos 75 puntos por pulgada.
const PRINT_SIDE = 4096;

/** Archivo listo para imprimir, desde la foto original: recorte, estilo y toda su resolución. */
export async function printFile(photo, crop, style, levels, panels = 1) {
  const url = URL.createObjectURL(photo.file);
  try {
    const image = await loadImage(url);
    // Un estilo agrega trazos propios: aunque la foto sea chica, se dibujan a buen tamaño.
    const source = Math.min(PRINT_SIDE, Math.max(crop.width, crop.height));
    const long = Math.round(CODE[style] ? Math.min(PRINT_SIDE, Math.max(source * repeatsOf(style, panels), 3000)) : source);
    const fit = source / Math.max(crop.width, crop.height);
    const cut = draw(image, crop, crop.width * fit, crop.height * fit);
    if (!CODE[style]) return await toBlob(cut, 0.93);
    const art = createArt(cut, { levels });
    const done = art.paint({ x: 0, y: 0, width: cut.width, height: cut.height }, style, long, panels);
    art.dispose();
    return done && await toBlob(done, 0.93);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** El recorte pintado y repartido en sus cuadros, como direcciones para la sala. */
export async function panelUrls(art, crop, style, panels, long = 1000) {
  const whole = art.paint(crop, style, panels > 1 ? 1600 : long, panels);
  if (!whole) return null;
  const parts = splitCrop({ x: 0, y: 0, width: whole.width, height: whole.height }, panels);
  const blobs = await Promise.all(parts.map((p) => toBlob(panels > 1 ? draw(whole, p, p.width, p.height) : whole)));
  return blobs.every(Boolean) ? blobs.map((b) => URL.createObjectURL(b)) : null;
}

/** Lo que el carrito guarda de la foto: una miniatura y el archivo para imprimir, los dos como quedó. */
export async function packPhoto({ photo, art, crop, style, panels, name }) {
  const mini = await toBlob(art.paint(crop, style, 260, panels), 0.85);
  const file = await printFile(photo, crop, style, art.levels, panels);
  return file && { file, mini, name };
}
