// Las operaciones del detector de personas, en WebAssembly con SIMD y sin librerías.
//
// Por qué existe: MediaPipe, aun en modo CPU, pasa cada imagen por WebGL y la lee de regreso. En un iPhone
// eso competía con la animación y la grabación: de 14 imágenes por segundo bajaba a menos de 2. Aquí la
// tarjeta gráfica no participa.
//
// Imágenes en orden alto, ancho, canal. Los canales van siempre de 4 en 4, salvo la entrada (3) y la salida (1).
// Compilar: ver construir.sh.
#include <wasm_simd128.h>

#define ADD wasm_f32x4_add
#define MUL wasm_f32x4_mul
#define LOAD wasm_v128_load
#define STORE wasm_v128_store
#define SPLAT wasm_f32x4_splat

static float patch[4096];

static int before(int in, int out, int k, int stride) {
  int total = (out - 1) * stride + k - in;
  return total > 0 ? total / 2 : 0;
}

// w: por cada grupo de 4 salidas, k*k*ci grupos de 4 pesos.
static void dot(const float *x, int n, const float *w, const float *b, float *y, int co) {
  int c = 0;
  for (; c + 8 <= co; c += 8, w += n * 8) {
    v128_t s0 = LOAD(b + c), s1 = LOAD(b + c + 4);
    const float *w1 = w + n * 4;
    for (int i = 0; i < n; i++) {
      v128_t v = SPLAT(x[i]);
      s0 = ADD(s0, MUL(v, LOAD(w + i * 4)));
      s1 = ADD(s1, MUL(v, LOAD(w1 + i * 4)));
    }
    STORE(y + c, s0);
    STORE(y + c + 4, s1);
  }
  for (; c < co; c += 4, w += n * 4) {
    v128_t s = LOAD(b + c);
    for (int i = 0; i < n; i++) s = ADD(s, MUL(SPLAT(x[i]), LOAD(w + i * 4)));
    STORE(y + c, s);
  }
}

__attribute__((export_name("conv")))
void conv(const float *x, float *y, const float *w, const float *b, int hi, int wi, int ci, int ho, int wo, int co, int k, int stride) {
  if (k == 1 && stride == 1) {
    for (int i = 0; i < ho * wo; i++) dot(x + i * ci, ci, w, b, y + i * co, co);
    return;
  }
  const int top = before(hi, ho, k, stride), left = before(wi, wo, k, stride);
  for (int r = 0; r < ho; r++) for (int c = 0; c < wo; c++) {
    float *p = patch;
    for (int i = 0; i < k; i++) for (int j = 0; j < k; j++) {
      const int u = r * stride - top + i, v = c * stride - left + j;
      const int inside = u >= 0 && v >= 0 && u < hi && v < wi;
      for (int d = 0; d < ci; d++) *p++ = inside ? x[(u * wi + v) * ci + d] : 0;
    }
    dot(patch, k * k * ci, w, b, y + (r * wo + c) * co, co);
  }
}

__attribute__((export_name("depthwise")))
void depthwise(const float *x, float *y, const float *w, const float *b, int hi, int wi, int n, int ho, int wo, int k, int stride) {
  const int top = before(hi, ho, k, stride), left = before(wi, wo, k, stride);
  for (int r = 0; r < ho; r++) for (int c = 0; c < wo; c++) {
    float *to = y + (r * wo + c) * n;
    const int u0 = r * stride - top, v0 = c * stride - left;
    const int i0 = u0 < 0 ? -u0 : 0, i1 = u0 + k > hi ? hi - u0 : k;
    const int j0 = v0 < 0 ? -v0 : 0, j1 = v0 + k > wi ? wi - v0 : k;
    for (int d = 0; d < n; d += 4) {
      v128_t s = LOAD(b + d);
      for (int i = i0; i < i1; i++) {
        const float *from = x + ((u0 + i) * wi + v0 + j0) * n + d;
        const float *weight = w + (i * k + j0) * n + d;
        for (int j = j0; j < j1; j++, from += n, weight += n) s = ADD(s, MUL(LOAD(from), LOAD(weight)));
      }
      STORE(to + d, s);
    }
  }
}

__attribute__((export_name("relu")))
void relu(const float *x, float *y, int n) {
  const v128_t zero = SPLAT(0);
  for (int i = 0; i < n; i += 4) STORE(y + i, wasm_f32x4_pmax(LOAD(x + i), zero));
}

__attribute__((export_name("hardswish")))
void hardswish(const float *x, float *y, int n) {
  const v128_t zero = SPLAT(0), six = SPLAT(6), three = SPLAT(3), sixth = SPLAT(1.0f / 6);
  for (int i = 0; i < n; i += 4) {
    v128_t v = LOAD(x + i);
    STORE(y + i, MUL(MUL(v, wasm_f32x4_pmin(wasm_f32x4_pmax(ADD(v, three), zero), six)), sixth));
  }
}

__attribute__((export_name("add")))
void add(const float *a, const float *b, float *y, int n) {
  for (int i = 0; i < n; i += 4) STORE(y + i, ADD(LOAD(a + i), LOAD(b + i)));
}

// Cada canal por su propio número.
__attribute__((export_name("scale")))
void scale(const float *x, const float *s, float *y, int points, int n) {
  for (int p = 0; p < points; p++) for (int d = 0; d < n; d += 4) STORE(y + p * n + d, MUL(LOAD(x + p * n + d), LOAD(s + d)));
}

__attribute__((export_name("average")))
void average(const float *x, float *y, int points, int n) {
  for (int d = 0; d < n; d += 4) {
    v128_t s = SPLAT(0);
    for (int p = 0; p < points; p++) s = ADD(s, LOAD(x + p * n + d));
    STORE(y + d, MUL(s, SPLAT(1.0f / points)));
  }
}

// Al doble de tamaño, suavizado y con los puntos centrados.
__attribute__((export_name("enlarge")))
void enlarge(const float *x, float *y, int h, int w, int n) {
  const v128_t near = SPLAT(0.75f), far = SPLAT(0.25f);
  for (int r = 0; r < h * 2; r++) {
    const int r0 = r >> 1;
    int r1 = r0 + (r & 1 ? 1 : -1);
    r1 = r1 < 0 ? 0 : r1 >= h ? h - 1 : r1;
    for (int c = 0; c < w * 2; c++) {
      const int c0 = c >> 1;
      int c1 = c0 + (c & 1 ? 1 : -1);
      c1 = c1 < 0 ? 0 : c1 >= w ? w - 1 : c1;
      const float *a = x + (r0 * w + c0) * n, *b = x + (r0 * w + c1) * n, *e = x + (r1 * w + c0) * n, *f = x + (r1 * w + c1) * n;
      float *to = y + (r * w * 2 + c) * n;
      for (int d = 0; d < n; d += 4) {
        v128_t up = ADD(MUL(LOAD(a + d), near), MUL(LOAD(b + d), far));
        v128_t down = ADD(MUL(LOAD(e + d), near), MUL(LOAD(f + d), far));
        STORE(to + d, ADD(MUL(up, near), MUL(down, far)));
      }
    }
  }
}

// La última: de n canales a uno, al doble de tamaño.
__attribute__((export_name("unfold")))
void unfold(const float *x, float *y, const float *w, const float *b, int h, int wide, int n) {
  for (int r = 0; r < h; r++) for (int c = 0; c < wide; c++) for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) {
    v128_t s = SPLAT(0);
    const float *from = x + (r * wide + c) * n, *weight = w + (i * 2 + j) * n;
    for (int d = 0; d < n; d += 4) s = ADD(s, MUL(LOAD(from + d), LOAD(weight + d)));
    y[(r * 2 + i) * wide * 2 + c * 2 + j] = b[0] + wasm_f32x4_extract_lane(s, 0) + wasm_f32x4_extract_lane(s, 1) + wasm_f32x4_extract_lane(s, 2) + wasm_f32x4_extract_lane(s, 3);
  }
}
