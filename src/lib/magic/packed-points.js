// Los puntos de reconocimiento, apretados. MindAR los guarda como texto suelto y con datos que esta cámara no
// usa: con 22 cuadros eran más de 15 MB antes de poder apuntar. Aquí cada punto ocupa 100 bytes seguidos.
const WORDS = 21;
const PLACE = ["x", "y", "scale", "angle"];
export const POINT_BYTES = (WORDS + PLACE.length) * 4;

export function packPoints(points) {
  const bytes = new Uint8Array(points.length * POINT_BYTES);
  const view = new DataView(bytes.buffer);
  points.forEach((point, i) => {
    const start = i * POINT_BYTES;
    point.descriptors.forEach((word, k) => view.setUint32(start + k * 4, word, true));
    PLACE.forEach((name, k) => view.setFloat32(start + (WORDS + k) * 4, point[name], true));
  });
  return bytes;
}

export function unpackPoints(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return Array.from({ length: bytes.byteLength / POINT_BYTES }, (_, i) => {
    const start = i * POINT_BYTES;
    const point = { descriptors: Array.from({ length: WORDS }, (_, k) => view.getUint32(start + k * 4, true)) };
    PLACE.forEach((name, k) => { point[name] = view.getFloat32(start + (WORDS + k) * 4, true); });
    return point;
  });
}
