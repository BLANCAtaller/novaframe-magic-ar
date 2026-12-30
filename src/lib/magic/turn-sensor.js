// El sensor de giro del teléfono. Ayuda cuando la imagen no alcanza: a oscuras, contra una pared lisa o en
// una sacudida muy borrosa. Es opcional: sin él, o si la persona no lo permite, todo lo demás sigue igual.
import { turnSize } from "./camera-motion.js";

const RADIANS = Math.PI / 180;
const MEMORY_MS = 1500;
// La cámara entrega cada imagen un rato después de tomarla y ese rato cambia con el teléfono: se prueban
// varios y se queda el que mejor explica lo que se vio.
const DELAYS = [0, 25, 50, 75, 100, 130];
// Giro acumulado, en radianes, con el que se compara antes de confiar en el sensor.
const ENOUGH_TURN = 0.5;
// Error máximo, en parte de lo que giró. No todos los navegadores nombran igual los ejes.
const MAX_ERROR = 0.35;
const FORGET = 0.98;

// iOS pide permiso y solo lo deja preguntar dentro de un toque, antes de cualquier espera. Devuelve una
// promesa que nunca falla.
export function askTurnSensor() {
  const ask = window.DeviceMotionEvent?.requestPermission;
  if (!ask) return Promise.resolve(Boolean(window.DeviceMotionEvent));
  return ask.call(window.DeviceMotionEvent).then((answer) => answer === "granted", () => false);
}

// Del giro del teléfono (x a la derecha, y arriba, z hacia la persona, en grados por segundo) a lo que se
// mueve lo que ve la cámara de atrás. `screenAngle` es cuánto está acostada la pantalla.
export function toCameraTurn({ alpha, beta, gamma }, screenAngle) {
  const angle = screenAngle * RADIANS;
  const [s, c] = [Math.sin(angle), Math.cos(angle)];
  const x = alpha * c + beta * s;
  const y = beta * c - alpha * s;
  return [-x * RADIANS, y * RADIANS, gamma * RADIANS];
}

// Guarda las lecturas y contesta cuánto giró entre dos momentos. No usa nada del navegador.
export function createTurnMemory() {
  let samples = []; // { time, rate }, cada una vale desde la anterior
  let turned = 0;
  const errors = DELAYS.map(() => 0);

  function sum(from, to) {
    const total = [0, 0, 0];
    let covered = 0;
    for (let i = 1; i < samples.length; i++) {
      const overlap = Math.min(to, samples[i].time) - Math.max(from, samples[i - 1].time);
      if (overlap <= 0) continue;
      covered += overlap;
      for (let axis = 0; axis < 3; axis++) total[axis] += (samples[i].rate[axis] * overlap) / 1000;
    }
    return covered > (to - from) * 0.5 ? total : null;
  }

  const best = () => errors.reduce((at, error, i) => (error < errors[at] ? i : at), 0);

  return {
    add(time, rate) {
      samples.push({ time, rate });
      if (samples[0].time < time - MEMORY_MS * 2) samples = samples.filter((sample) => sample.time > time - MEMORY_MS);
    },
    get isTrusted() { return turned > ENOUGH_TURN ** 2 * 0.1 && errors[best()] < turned * MAX_ERROR ** 2; },
    // Radianes sobre los ejes de la cámara, o null si no hay lecturas o todavía no se le cree.
    turnBetween(from, to) {
      if (!this.isTrusted) return null;
      const delay = DELAYS[best()];
      return sum(from - delay, to - delay);
    },
    // Compara lo que dijo el sensor con lo que se vio.
    learn(from, to, turn) {
      const sums = DELAYS.map((delay) => sum(from - delay, to - delay));
      // El último tramo puede no haber llegado; sin todas las lecturas la comparación sería injusta.
      if (sums.some((one) => !one)) return;
      turned = turned * FORGET + turnSize(turn) ** 2;
      sums.forEach((one, i) => { errors[i] = errors[i] * FORGET + turnSize(one.map((value, axis) => value - turn[axis])) ** 2; });
    },
  };
}

// Conecta el sensor. Devuelve la memoria con `dispose()`.
export function createTurnSensor() {
  const memory = createTurnMemory();
  const listen = ({ rotationRate }) => {
    if (rotationRate?.alpha == null) return;
    memory.add(performance.now(), toCameraTurn(rotationRate, window.screen.orientation?.angle ?? window.orientation ?? 0));
  };
  window.addEventListener("devicemotion", listen);
  return Object.assign(memory, { dispose: () => window.removeEventListener("devicemotion", listen) });
}
