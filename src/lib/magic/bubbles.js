// Dónde va cada burbuja de la bañera. Repite en JavaScript las cuentas de floatingVertexShader
// (bath-shader.js), porque un toque se resuelve aquí y no en la tarjeta gráfica. Si cambia una,
// hay que cambiar la otra.

// Lo que tarda en tronar, en segundos.
export const POP_SECONDS = 0.25;
const MARGIN = 0.03;

const fract = (value) => value - Math.floor(value);
const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// `seed` es [x, y, azar]. `turn` cuenta las veces que ha salido de la espuma: al volver a salir es
// otra burbuja, y lo que se le hizo a la anterior ya no cuenta.
export function bubbleAt([x, y, random], { time, aspect, area }) {
  const progress = time * (0.09 + 0.07 * random) + random * 7.3;
  const life = fract(progress);
  const startX = Math.min(area.x + area.width - MARGIN, Math.max(area.x + MARGIN, x));
  const startY = Math.min(area.y + area.height - MARGIN, Math.max(area.y + MARGIN, y));
  const phase = random * 40;
  return {
    turn: Math.floor(progress),
    life,
    x: startX - 0.5 + 0.05 * Math.sin(time * 1.1 + phase),
    y: (startY - 0.5) * aspect + life * (0.55 + 0.45 * random),
    z: 0.01 + life * (0.12 + 0.3 * random),
    size: (0.014 + 0.03 * fract(random * 13.7)) * smoothstep(0, 0.12, life),
  };
}
