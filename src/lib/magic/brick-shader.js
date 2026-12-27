// Cada ladrillo llega volando, gira y encaja en su lugar sobre el cuadro impreso.

export const brickVertexShader = /* glsl */ `
  attribute vec3 cell; // columna, fila y un número al azar
  uniform vec2 grid;
  uniform float aspect;
  uniform vec4 area; // parte impresa de la obra: x, y, ancho, alto
  uniform float videoShiftX;
  uniform float reveal;
  varying vec2 vUv;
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
    vec3 placed = vec3((center.x - 0.5), (center.y - 0.5) * aspect, 0.0);
    placed.z += away * (0.25 + 0.35 * cell.z);
    placed.xy += (center - 0.5) * away * 0.5;

    vUv = center + area.zw * position.xy * 1.01 / grid;
    vUv.x += videoShiftX;
    vSettled = progress;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(placed + local, 1.0);
  }
`;

export const brickFragmentShader = /* glsl */ `
  uniform sampler2D map;
  uniform vec2 visibleRange;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying float vSettled;

  void main() {
    // El video trae barras negras arriba y abajo: ahí dejamos ver el cuadro real.
    if (vUv.y < visibleRange.x || vUv.y > visibleRange.y) discard;

    // La luz marca el volumen solo durante el vuelo. Ya colocado, el color es el del video,
    // para que la obra no se distinga de la impresión.
    float light = mix(0.45 + 0.7 * max(normalize(vNormal).z, 0.0), 1.0, vSettled);
    gl_FragColor = vec4(texture2D(map, vUv).rgb * light, 1.0);
  }
`;
