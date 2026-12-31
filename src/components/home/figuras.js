const W = 200;
const H = 150;

// Cada figura se dibuja una vez en pequeño y sus trazos dicen a dónde va cada partícula.
const SHAPES = {
  truck(c) {
    c.strokeRect(14, 38, 104, 68);
    c.beginPath(); c.moveTo(118, 58); c.lineTo(156, 58); c.lineTo(184, 84); c.lineTo(184, 106); c.lineTo(118, 106); c.stroke();
    c.beginPath(); c.moveTo(130, 68); c.lineTo(153, 68); c.lineTo(168, 84); c.lineTo(130, 84); c.closePath(); c.stroke();
    for (const x of [48, 152]) { c.beginPath(); c.arc(x, 112, 14, 0, 7); c.fill(); }
  },
  chat(c) {
    c.beginPath(); c.roundRect(24, 14, 152, 92, 22); c.stroke();
    c.beginPath(); c.moveTo(52, 104); c.lineTo(46, 138); c.lineTo(86, 106); c.fill();
    for (const x of [66, 100, 134]) { c.beginPath(); c.arc(x, 60, 9, 0, 7); c.fill(); }
  },
  eye(c) {
    c.beginPath(); c.moveTo(12, 75); c.quadraticCurveTo(100, -22, 188, 75); c.quadraticCurveTo(100, 172, 12, 75); c.stroke();
    c.beginPath(); c.arc(100, 75, 30, 0, 7); c.stroke();
    c.beginPath(); c.arc(100, 75, 14, 0, 7); c.fill();
  },
};

/** `count` puntos [x, y] repartidos en la figura, de -0.5 a 0.5 a lo ancho. */
export function pointsOf(shape, count) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  c.lineWidth = 5;
  SHAPES[shape](c);
  const { data } = c.getImageData(0, 0, W, H);
  const filled = [];
  for (let i = 0; i < W * H; i += 1) if (data[i * 4 + 3] > 120) filled.push(i);
  // Mezcla fija: reparte sin formar rayas y sale igual cada vez.
  const pick = (n) => ((Math.imul(n + 1, 2654435761) ^ Math.imul(n + 7, 1597334677) >>> 13) >>> 0) % filled.length;
  return Float32Array.from({ length: count * 2 }, (_, k) => {
    const p = filled[pick(k >> 1)];
    return k % 2 ? (Math.floor(p / W) - H / 2) / W : ((p % W) - W / 2) / W;
  });
}
