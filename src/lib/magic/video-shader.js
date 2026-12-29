// Pone un video sobre el cuadro impreso con un fundido.

// Coloca un punto de la obra (fracciones de 0 a 1) en el espacio y busca su lugar en el video.
const artwork = /* glsl */ `
  uniform float aspect;
  uniform vec4 area; // parte impresa de la obra: x, y, ancho, alto
  uniform vec4 frame; // dónde está la obra dentro del video: x, y, ancho, alto
  varying vec2 vUv;

  vec3 onPrint(vec2 point) {
    return vec3(point.x - 0.5, (point.y - 0.5) * aspect, 0.0);
  }
  vec2 onVideo(vec2 point) {
    return frame.xy + point * frame.zw;
  }
`;

const video = /* glsl */ `
  uniform sampler2D map;
  uniform vec2 visibleRange;
  varying vec2 vUv;

  // Donde el video no tiene imagen, o trae barras negras, dejamos ver el cuadro real.
  vec3 readVideo() {
    if (vUv.x < 0.0 || vUv.x > 1.0 || vUv.y < visibleRange.x || vUv.y > visibleRange.y) discard;
    return texture2D(map, vUv).rgb;
  }
`;

export const fadeVertexShader = /* glsl */ `
  ${artwork}
  varying vec2 vPrint;

  void main() {
    vPrint = position.xy + 0.5;
    vec2 point = area.xy + area.zw * vPrint;
    vUv = onVideo(point);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(onPrint(point), 1.0);
  }
`;

export const fadeFragmentShader = /* glsl */ `
  ${video}
  uniform float reveal;
  varying vec2 vPrint;

  void main() {
    // Orilla difuminada: sin ella, un pixel de desajuste se nota como una línea.
    vec2 inner = min(vPrint, 1.0 - vPrint);
    float edge = smoothstep(0.0, 0.012, min(inner.x, inner.y));
    gl_FragColor = vec4(readVideo(), edge * reveal);
  }
`;
