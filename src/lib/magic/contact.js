// Avisa cuando una persona toca un cuadro o pasa la mano por delante.
import { MAX_PIECES_AT_ONCE } from "./magic-rules.js";

const GRID = 26;
// También cuenta acercar la mano a la orilla: con la cámara de lado, tocar el marco se ve justo afuera.
const MARGIN = 0.05;
// Puntos nuevos que se tapan de golpe para creer que algo se movió; menos es temblor de la silueta.
const MIN_NEW = 4;
const COOLDOWN = 1.6;

// `check(id, seconds, body, project)` devuelve { u, v } del toque, desde arriba a la izquierda, o null.
export function createContactDetector() {
  const states = new Map();
  return {
    check(id, now, body, project) {
      let state = states.get(id);
      if (!state) {
        state = { touched: new Uint8Array(GRID * GRID), version: -1, quietUntil: 0 };
        states.set(id, state);
        if (states.size > MAX_PIECES_AT_ONCE * 3) states.delete(states.keys().next().value);
      }
      if (!body) {
        state.touched.fill(0);
        return null;
      }
      if (body.version === state.version) return null;
      state.version = body.version;
      let [count, sumU, sumV] = [0, 0, 0];
      for (let i = 0; i < state.touched.length; i++) {
        const at = (n) => ((n + 0.5) / GRID) * (1 + 2 * MARGIN) - MARGIN;
        const [u, v] = [at(i % GRID), at(Math.floor(i / GRID))];
        const { x, y } = project(u, v);
        const [column, row] = [Math.floor(x * body.size), Math.floor(y * body.size)];
        const isIn = column >= 0 && row >= 0 && column < body.size && row < body.size;
        const isTouched = isIn && body.pixels[row * body.size + column] > 128;
        if (isTouched && !state.touched[i]) {
          count++;
          sumU += u;
          sumV += v;
        }
        state.touched[i] = isTouched ? 1 : 0;
      }
      if (count < MIN_NEW || now < state.quietUntil) return null;
      state.quietUntil = now + COOLDOWN * 1000;
      const inside = (n) => Math.min(1, Math.max(0, n / count));
      return { u: inside(sumU), v: inside(sumV) };
    },
  };
}
