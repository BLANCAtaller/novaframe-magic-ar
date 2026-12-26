/**
 * Posprocesado ligero para Villa Pug: resplandor mágico (bloom), viñeta y color de cuento.
 *
 * La escena se dibuja en HDR a una textura y luego:
 *   1. «brillo»: se quedan solo las partes que pasan del umbral (magia, chispas, faroles);
 *   2. se desenfocan en dos tamaños (1/4 y 1/8 de la pantalla), que es barato hasta en un teléfono;
 *   3. «mezcla»: escena + resplandor, luego un toque de color cálido, viñeta,
 *      y al final el tone mapping y sRGB del renderer (los mismos que sin posprocesado).
 *
 * Sin dependencias de three/addons: funciona igual en Next y en el artifact.
 * Si algo falla (un navegador sin texturas de media precisión), se apaga solo y
 * se dibuja directo como antes.
 */
import * as THREE from 'three';

const VERT_POST = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const BRILLO = /* glsl */ `
uniform sampler2D tEscena;
uniform float umbral;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tEscena, vUv).rgb;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  // Rodilla suave: nada de bordes duros donde empieza el brillo.
  float k = smoothstep(umbral, umbral + 0.6, l);
  gl_FragColor = vec4(c * k, 1.0);
}`;

// Desenfoque gaussiano de 9 muestras usando filtrado lineal (5 lecturas).
const BLUR = /* glsl */ `
uniform sampler2D tFuente;
uniform vec2 paso;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tFuente, vUv).rgb * 0.2270270270;
  c += texture2D(tFuente, vUv + paso * 1.3846153846).rgb * 0.3162162162;
  c += texture2D(tFuente, vUv - paso * 1.3846153846).rgb * 0.3162162162;
  c += texture2D(tFuente, vUv + paso * 3.2307692308).rgb * 0.0702702703;
  c += texture2D(tFuente, vUv - paso * 3.2307692308).rgb * 0.0702702703;
  gl_FragColor = vec4(c, 1.0);
}`;

const MEZCLA = /* glsl */ `
uniform sampler2D tEscena;
uniform sampler2D tBrillo1;
uniform sampler2D tBrillo2;
uniform float fuerza;
uniform float vineta;
uniform float aspecto;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tEscena, vUv).rgb;
  vec3 b = texture2D(tBrillo1, vUv).rgb * 0.9 + texture2D(tBrillo2, vUv).rgb * 0.75;
  c += b * fuerza;
  // Color de cuento: sombras un poco moradas, luces un poco doradas, algo más de saturación.
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, 1.08);
  c += vec3(0.010, 0.002, 0.020) * (1.0 - smoothstep(0.0, 0.35, l));
  c *= mix(vec3(1.0), vec3(1.035, 1.0, 0.95), smoothstep(0.4, 1.4, l));
  // Viñeta ovalada que respeta la forma de la pantalla.
  vec2 d = (vUv - 0.5) * vec2(aspecto, 1.0) / max(aspecto, 1.0);
  c *= 1.0 - vineta * smoothstep(0.32, 0.85, length(d) * 1.25);
  gl_FragColor = vec4(max(c, 0.0), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function crearPosproceso(render) {
  const opciones = { type: THREE.HalfFloatType, depthBuffer: false };
  const rtEscena = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const rtA = new THREE.WebGLRenderTarget(1, 1, opciones);
  const rtB = new THREE.WebGLRenderTarget(1, 1, opciones);
  const rtC = new THREE.WebGLRenderTarget(1, 1, opciones);
  const rtD = new THREE.WebGLRenderTarget(1, 1, opciones);
  const objetivos = [rtEscena, rtA, rtB, rtC, rtD];

  const camara = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const escenaQuad = new THREE.Scene();
  escenaQuad.add(quad);

  const mat = (frag, uniforms, final = false) => new THREE.ShaderMaterial({
    vertexShader: VERT_POST, fragmentShader: frag, uniforms,
    depthTest: false, depthWrite: false, toneMapped: final,
  });
  const brillo = mat(BRILLO, { tEscena: { value: null }, umbral: { value: 1.05 } });
  const blur = mat(BLUR, { tFuente: { value: null }, paso: { value: new THREE.Vector2() } });
  const mezcla = mat(MEZCLA, {
    tEscena: { value: null }, tBrillo1: { value: null }, tBrillo2: { value: null },
    fuerza: { value: 0.85 }, vineta: { value: 0.32 }, aspecto: { value: 1 },
  }, true);

  let activo = true;
  let suave = false;
  let w = 1, h = 1;

  function ajustar() {
    const v = render.getDrawingBufferSize(new THREE.Vector2());
    if (v.x === w && v.y === h) return;
    w = v.x; h = v.y;
    rtEscena.setSize(w, h);
    const w4 = Math.max(1, w >> 2), h4 = Math.max(1, h >> 2);
    const w8 = Math.max(1, w >> 3), h8 = Math.max(1, h >> 3);
    rtA.setSize(w4, h4); rtB.setSize(w4, h4);
    rtC.setSize(w8, h8); rtD.setSize(w8, h8);
    mezcla.uniforms.aspecto.value = w / h;
  }

  function pasada(material, destino) {
    quad.material = material;
    render.setRenderTarget(destino);
    render.render(escenaQuad, camara);
  }

  function desenfocar(origen, temporal, ancho, alto) {
    blur.uniforms.tFuente.value = origen.texture;
    blur.uniforms.paso.value.set(1 / ancho, 0);
    pasada(blur, temporal);
    blur.uniforms.tFuente.value = temporal.texture;
    blur.uniforms.paso.value.set(0, 1 / alto);
    pasada(blur, origen);
  }

  /** Dibuja la escena con el acabado. Mismo uso que render.render(escena, camara). */
  function dibujar(escena, camaraEscena) {
    if (!activo) { render.render(escena, camaraEscena); return; }
    try {
      ajustar();
      render.setRenderTarget(rtEscena);
      render.render(escena, camaraEscena);

      brillo.uniforms.tEscena.value = rtEscena.texture;
      pasada(brillo, rtA);
      desenfocar(rtA, rtB, rtA.width, rtA.height);
      blur.uniforms.tFuente.value = rtA.texture;
      blur.uniforms.paso.value.set(0, 0);
      pasada(blur, rtC); // baja a 1/8
      desenfocar(rtC, rtD, rtC.width, rtC.height);
      desenfocar(rtC, rtD, rtC.width, rtC.height);

      mezcla.uniforms.tEscena.value = rtEscena.texture;
      mezcla.uniforms.tBrillo1.value = rtA.texture;
      mezcla.uniforms.tBrillo2.value = rtC.texture;
      mezcla.uniforms.fuerza.value = suave ? 0.45 : 0.85;
      pasada(mezcla, null);
    } catch (err) {
      // Sin posprocesado antes que sin juego.
      console.warn('Villa Pug: posprocesado apagado', err);
      activo = false;
      render.setRenderTarget(null);
      render.render(escena, camaraEscena);
    }
  }

  return {
    dibujar,
    /** Movimiento reducido: el resplandor se queda, pero más suave. */
    suavizar(s) { suave = !!s; },
    activar(s) { activo = !!s; },
    activo: () => activo,
    destruir() {
      objetivos.forEach((t) => t.dispose());
      [brillo, blur, mezcla].forEach((m) => m.dispose());
      quad.geometry.dispose();
    },
  };
}
