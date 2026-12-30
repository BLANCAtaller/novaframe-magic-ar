// Mide qué tan rápido va la cámara en un teléfono de verdad: en una computadora de pruebas los tiempos son
// otros. Se enciende agregando ?medir al enlace.
const EVERY_MS = 1000;
const NOTHING = { begin() {}, mark() {}, end() {} };

export function createMeter(onMeasure) {
  if (!onMeasure) return NOTHING;
  let parts = {};
  let gaps = [];
  let last = 0;
  let lastFrame = 0;
  let since = 0;
  return {
    begin() { last = performance.now(); },
    mark(name) {
      const now = performance.now();
      parts[name] = (parts[name] ?? 0) + now - last;
      last = now;
    },
    end(now, describe) {
      if (lastFrame) gaps.push(now - lastFrame);
      lastFrame = now;
      since ||= now;
      if (now - since < EVERY_MS || gaps.length === 0) return;
      const average = Object.entries(parts).map(([name, total]) => `${name} ${(total / gaps.length).toFixed(1)}`);
      const perSecond = ((gaps.length * 1000) / (now - since)).toFixed(0);
      onMeasure(`${perSecond} por segundo, pausa mayor ${Math.round(Math.max(...gaps))} ms\n${average.join("  ")}\n${describe()}`);
      [parts, gaps, since] = [{}, [], now];
    },
  };
}
