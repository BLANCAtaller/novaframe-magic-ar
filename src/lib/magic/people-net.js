// Ejecuta el detector de personas con nuestras propias operaciones (scripts/persona/persona.c), sin tarjeta gráfica.
// Recibe una imagen de 256 x 256 en RGB de 0 a 1 y devuelve, por punto, qué tan seguro es que haya una persona.

const PAGE = 65536;
const ALIGN = 16;

const count = (shape) => shape.reduce((total, n) => total * n, 1);

// Los pesos vienen en 16 bits para que la descarga pese la mitad.
function fromHalf(half) {
  const sign = half & 0x8000 ? -1 : 1;
  const exponent = (half >> 10) & 31;
  const fraction = half & 1023;
  if (exponent === 0) return sign * fraction * 2 ** -24;
  return sign * (1 + fraction / 1024) * 2 ** (exponent - 15);
}

// Reparte la memoria: cuando un resultado ya no se usa, su lugar lo toma otro.
function planMemory(steps, input, inputSize) {
  const lastUse = new Map();
  steps.forEach((step, index) => {
    lastUse.set(step.in, index);
    if (step.with !== undefined) lastUse.set(step.with, index);
  });
  const places = new Map([[input, { at: 0, size: inputSize }]]);
  const free = [];
  let end = inputSize;
  steps.forEach((step, index) => {
    const size = Math.ceil((count(step.to) * 4) / ALIGN) * ALIGN;
    const found = free.findIndex((place) => place.size === size);
    const place = found >= 0 ? free.splice(found, 1)[0] : { at: end, size };
    if (found < 0) end += size;
    places.set(step.out, place);
    for (const [tensor, last] of lastUse) {
      if (last !== index || tensor === input) continue;
      free.push(places.get(tensor));
      lastUse.delete(tensor);
    }
  });
  return { places, size: end };
}

export async function createPeopleNet(wasmBytes, modelBytes) {
  const headerSize = new DataView(modelBytes).getUint32(0, true);
  const { input, steps } = JSON.parse(new TextDecoder().decode(new Uint8Array(modelBytes, 4, headerSize)));
  const halves = new Uint16Array(modelBytes, 4 + headerSize);

  const inputShape = steps[0].from;
  const plan = planMemory(steps, input, Math.ceil((count(inputShape) * 4) / ALIGN) * ALIGN);

  // Se compila una vez para saber dónde termina la memoria propia del programa.
  const memory = new WebAssembly.Memory({ initial: 4 });
  const { instance } = await WebAssembly.instantiate(wasmBytes, { env: { memory } });
  const ops = instance.exports;
  const start = memory.buffer.byteLength;

  // Cada grupo de pesos empieza en un múltiplo de 16.
  const groups = new Map();
  let weightsEnd = start;
  for (const step of steps) for (const group of [step.w, step.b]) {
    if (!group || groups.has(group[0])) continue;
    groups.set(group[0], weightsEnd);
    weightsEnd += Math.ceil((group[1] * 4) / ALIGN) * ALIGN;
  }
  memory.grow(Math.ceil((weightsEnd + plan.size - start) / PAGE));
  const floats = new Float32Array(memory.buffer);
  for (const step of steps) for (const group of [step.w, step.b]) {
    if (!group) continue;
    const to = groups.get(group[0]) / 4;
    for (let i = 0; i < group[1]; i++) floats[to + i] = fromHalf(halves[group[0] + i]);
  }

  const at = (tensor) => weightsEnd + plan.places.get(tensor).at;
  const weight = (group) => groups.get(group[0]);

  const calls = steps.map((step) => {
    const x = at(step.in);
    const y = at(step.out);
    const [h, w, n] = step.from;
    const [ho, wo, no] = step.to;
    const size = count(step.to);
    switch (step.op) {
      case "CONV_2D":
        return () => ops.conv(x, y, weight(step.w), weight(step.b), h, w, n, ho, wo, no, step.k, step.stride);
      case "DEPTHWISE_CONV_2D":
        return () => ops.depthwise(x, y, weight(step.w), weight(step.b), h, w, n, ho, wo, step.k, step.stride);
      case "RELU":
        return () => ops.relu(x, y, size);
      case "HARD_SWISH":
        return () => ops.hardswish(x, y, size);
      case "ADD":
        return () => ops.add(x, at(step.with), y, size);
      case "MUL":
        return () => ops.scale(x, at(step.with), y, h * w, n);
      case "AVERAGE_POOL_2D":
        return () => ops.average(x, y, h * w, n);
      case "RESIZE_BILINEAR":
        return () => ops.enlarge(x, y, h, w, n);
      case "CUSTOM":
        return () => ops.unfold(x, y, weight(step.w), weight(step.b), h, w, n);
      case "LOGISTIC":
        return () => {
          for (let i = 0; i < size; i++) floats[y / 4 + i] = 1 / (1 + Math.exp(-floats[x / 4 + i]));
        };
      default:
        throw new Error(`Operación desconocida: ${step.op}`);
    }
  });

  const output = steps[steps.length - 1];
  return {
    width: inputShape[1],
    height: inputShape[0],
    input: floats.subarray(at(input) / 4, at(input) / 4 + count(inputShape)),
    // El resultado vale hasta la siguiente llamada.
    run() {
      for (const call of calls) call();
      return floats.subarray(at(output.out) / 4, at(output.out) / 4 + count(output.to));
    },
  };
}
