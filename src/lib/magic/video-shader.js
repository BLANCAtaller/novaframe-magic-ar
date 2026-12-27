// Dos maneras de poner un video sobre el cuadro impreso: ladrillos que se arman o un fundido.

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

// Cada ladrillo llega volando, gira y encaja en su lugar.
export const brickVertexShader = /* glsl */ `
  ${artwork}
  attribute vec3 cell; // columna, fila y un número al azar
  uniform vec2 grid;
  uniform float reveal;
  varying vec3 vNormal;
  varying float vSettled;

  void main() {
    // Se arma de abajo hacia arriba, como se construye con piezas; el azar evita filas rígidas.
    float order = 0.7 * cell.y / grid.y + 0.3 * cell.z;
    float progress = smoothstep(0.0, 1.0, clamp((reveal - order * 0.65) / 0.35, 0.0, 1.0));
    float away = 1.0 - progress;

    vec2 size = area.zw * vec2(1.0, aspect) / grid;
    // El sobrante de 1% tapa las rendijas entre ladrillos ya colocados.
    vec3 local = position * vec3(size * 1.01, 0.012) * min(progress * 3.0, 1.0);

    float tilt = away * (2.0 + cell.z * 2.0);
    mat2 turn = mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt));
    local.yz = turn * local.yz;
    vNormal = normal;
    vNormal.yz = turn * vNormal.yz;

    vec2 center = area.xy + area.zw * (cell.xy + 0.5) / grid;
    vec3 placed = onPrint(center);
    placed.z += away * (0.25 + 0.35 * cell.z);
    placed.xy += (center - 0.5) * away * 0.5;

    vUv = onVideo(center + area.zw * position.xy * 1.01 / grid);
    vSettled = progress;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(placed + local, 1.0);
  }
`;

export const brickFragmentShader = /* glsl */ `
  ${video}
  varying vec3 vNormal;
  varying float vSettled;

  void main() {
    // La luz marca el volumen solo durante el vuelo. Ya colocado, el color es el del video,
    // para que la obra no se distinga de la impresión.
    float light = mix(0.45 + 0.7 * max(normalize(vNormal).z, 0.0), 1.0, vSettled);
    gl_FragColor = vec4(readVideo() * light, 1.0);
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
