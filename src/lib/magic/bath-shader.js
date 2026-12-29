// Matías en la bañera: anima la propia imagen y suelta burbujas y humo fuera del cuadro.
// Las coordenadas de la obra van de 0 a 1, desde abajo a la izquierda, y salen de medir la imagen.

import { POP_SECONDS } from "./bubbles";

export const bathVertexShader = /* glsl */ `
  uniform float aspect;
  uniform vec4 area; // parte impresa de la obra: x, y, ancho, alto
  varying vec2 vUv;

  void main() {
    vUv = area.xy + area.zw * uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(vUv.x - 0.5, (vUv.y - 0.5) * aspect, 0.0, 1.0);
  }
`;

export const bathFragmentShader = /* glsl */ `
  uniform sampler2D map;
  uniform vec4 area;
  uniform float aspect;
  uniform float time;
  uniform float reveal;
  varying vec2 vUv;

  // 1 en el centro de una elipse, 0 en su borde.
  float spot(vec2 uv, vec2 center, vec2 radius) {
    vec2 d = (uv - center) / radius;
    return 1.0 - smoothstep(0.0, 1.0, dot(d, d));
  }

  // Baja el párpado: lo de arriba del ojo se estira hacia abajo y lo cubre.
  float lid(vec2 uv, vec2 center, vec2 radius) {
    vec2 d = (uv - center) / radius;
    return (1.0 - smoothstep(0.55, 1.0, dot(d, d))) * radius.y;
  }

  void main() {
    vec2 uv = vUv;

    // Cabecea despacio con el puro en la boca, girando desde el cuello.
    vec2 neck = vec2(0.42, 0.47);
    float head = spot(uv, vec2(0.45, 0.68), vec2(0.42, 0.34));
    float nod = 0.03 * sin(time * 0.9) * head;
    vec2 arm = (uv - neck) * vec2(1.0, aspect);
    uv += vec2(arm.y, -arm.x) * nod / vec2(1.0, aspect);

    // Respira: el pecho se infla y se desinfla.
    float breath = 0.5 + 0.5 * sin(time * 1.9);
    float chest = spot(uv, vec2(0.45, 0.32), vec2(0.3, 0.24));
    uv -= (uv - vec2(0.45, 0.2)) * 0.05 * breath * chest;

    // Parpadea cada 4 segundos, con un segundo parpadeo corto de vez en cuando.
    float beat = mod(time, 4.0);
    float blink = smoothstep(0.0, 0.09, beat) * (1.0 - smoothstep(0.16, 0.3, beat));
    uv.y += blink * 1.5 * (lid(uv, vec2(0.322, 0.69), vec2(0.036, 0.034)) + lid(uv, vec2(0.527, 0.71), vec2(0.03, 0.026)));

    // La espuma y el agua se mecen; más abajo, más movimiento.
    float water = 1.0 - smoothstep(0.1, 0.36, vUv.y);
    uv += water * vec2(
      0.006 * sin(time * 1.3 + vUv.y * 38.0),
      0.008 * sin(time * 1.7 + vUv.x * 21.0)
    );

    // En la orilla del cuadro no movemos nada: ahí la obra tiene que coincidir con la impresión.
    vec2 border = min(vUv - area.xy, area.xy + area.zw - vUv) / 0.03;
    uv = mix(vUv, uv, reveal * clamp(min(border.x, border.y), 0.0, 1.0));

    vec3 color = texture2D(map, uv).rgb;

    // Brasa del puro: se aviva al inhalar.
    float glow = spot(uv, vec2(0.697, 0.716), vec2(0.026, 0.034));
    color += vec3(1.0, 0.32, 0.05) * glow * (0.25 + 0.6 * breath) * reveal;

    gl_FragColor = vec4(color, smoothstep(0.0, 0.3, reveal));
  }
`;

// Burbujas y humo comparten geometría: cuadritos que siempre miran a la cámara.
export const floatingVertexShader = /* glsl */ `
  attribute vec4 seed; // origen x, origen y, azar, tipo (0 burbuja, 1 humo)
  attribute vec4 touch; // cuánto la movieron (x, y), cuándo la tronaron (-1: no) y en qué vuelta
  uniform float aspect;
  uniform vec4 area;
  uniform float time;
  uniform float reveal;
  varying vec2 vPoint;
  varying float vAlpha;
  varying float vKind;
  varying float vRandom;
  varying float vPop;

  void main() {
    float isSmoke = seed.w;
    // bubbles.js repite estas cuentas para saber qué burbuja tocaron: si cambian aquí, también allá.
    float progress = time * mix(0.09 + 0.07 * seed.z, 0.14, isSmoke) + seed.z * 7.3;
    float life = fract(progress);
    float isTouched = (1.0 - isSmoke) * step(abs(floor(progress) - touch.w), 0.5);
    float pop = isTouched * step(0.0, touch.z) * clamp((time - touch.z) / ${POP_SECONDS.toFixed(2)}, 0.0, 1.0);

    // Si la impresión recortó el origen, sale de la orilla más cercana y no del aire.
    vec2 start = clamp(seed.xy, area.xy + 0.03, area.xy + area.zw - 0.03);
    vec3 place = vec3(start.x - 0.5, (start.y - 0.5) * aspect, 0.01);

    float phase = seed.z * 40.0;
    vec3 bubble = vec3(0.05 * sin(time * 1.1 + phase), life * (0.55 + 0.45 * seed.z), life * (0.12 + 0.3 * seed.z));
    vec3 smoke = vec3(0.07 * life * sin(time * 0.8 + life * 7.0) + 0.06 * life, 0.42 * life, 0.05 + 0.1 * life);
    place += mix(bubble, smoke, isSmoke);
    place.xy += touch.xy * isTouched;

    float size = mix(0.014 + 0.03 * fract(seed.z * 13.7), 0.025 + 0.13 * life, isSmoke);
    // La burbuja crece al salir de la espuma y revienta: se ensancha de golpe y desaparece.
    size *= mix(smoothstep(0.0, 0.12, life) * (1.0 + 0.5 * smoothstep(0.97, 1.0, life)), 1.0, isSmoke);

    size *= 1.0 + 1.2 * pop;
    vPop = pop;

    vPoint = position.xy * 2.0;
    vKind = isSmoke;
    vRandom = seed.z;
    vAlpha = reveal * mix(1.0 - smoothstep(0.97, 1.0, life), 0.2 * smoothstep(0.0, 0.12, life) * (1.0 - life), isSmoke) * (1.0 - pop);

    vec4 view = modelViewMatrix * vec4(place, 1.0);
    // La matriz trae la escala de MindAR; la usamos para que el tamaño sea relativo al cuadro.
    view.xy += position.xy * 2.0 * size * length(modelViewMatrix[0].xyz);
    gl_Position = projectionMatrix * view;
  }
`;

export const floatingFragmentShader = /* glsl */ `
  uniform float time;
  varying vec2 vPoint;
  varying float vAlpha;
  varying float vKind;
  varying float vRandom;
  varying float vPop;

  void main() {
    float r = length(vPoint);
    if (r > 1.0) discard;

    if (vKind > 0.5) {
      float puff = 1.0 - smoothstep(0.0, 1.0, r);
      gl_FragColor = vec4(vec3(0.86, 0.88, 0.9), puff * vAlpha);
      return;
    }

    // Jabón: casi transparente al centro y con colores que giran en el borde.
    float rim = smoothstep(0.55, 0.96, r) * (1.0 - smoothstep(0.96, 1.0, r));
    float turn = atan(vPoint.y, vPoint.x) + time * 0.6 + vRandom * 6.0;
    vec3 rainbow = 0.72 + 0.28 * cos(turn * 2.0 + vec3(0.0, 2.1, 4.2));
    float shine = 1.0 - smoothstep(0.08, 0.2, length(vPoint - vec2(-0.42, 0.45)));
    float shineLow = 0.5 * (1.0 - smoothstep(0.03, 0.12, length(vPoint - vec2(0.45, -0.5))));
    // Al tronar solo queda el anillo, hecho gotas.
    float drops = step(0.0, sin(turn * 9.0)) * rim * 1.6;
    float alpha = mix(0.08 + 0.75 * rim + shine + shineLow, drops, step(0.001, vPop));
    gl_FragColor = vec4(mix(rainbow, vec3(1.0), clamp(shine + shineLow, 0.0, 1.0)), min(alpha, 1.0) * vAlpha);
  }
`;
