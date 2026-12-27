// Reglas de la experiencia AR sin navegador ni Three.js, para poder probarlas con `node --test`.

// Lo que tarda la obra en armarse o desarmarse, en segundos.
export const REVEAL_SECONDS = 1.2;

// Cuadros que se siguen al mismo tiempo. Cada uno más hace más lento el seguimiento de todos.
export const MAX_PIECES_AT_ONCE = 3;

const CAMERA_ERRORS = {
  NotAllowedError: {
    title: "La cámara está bloqueada",
    help: "Da permiso de cámara a esta página en los ajustes del navegador y vuelve a intentarlo.",
  },
  NotFoundError: {
    title: "No encontramos una cámara",
    help: "Abre esta página en un teléfono con cámara trasera.",
  },
  NotReadableError: {
    title: "Otra app está usando la cámara",
    help: "Cierra la otra app y vuelve a intentarlo.",
  },
  // Pasa en los navegadores internos de Instagram o Facebook y en páginas sin https.
  UnsupportedBrowser: {
    title: "Este navegador no puede abrir la cámara",
    help: "Copia el enlace y ábrelo en Safari o Chrome.",
  },
  CameraEnded: {
    title: "La cámara se detuvo",
    help: "Suele pasar al cambiar de app. Vuelve a abrirla para continuar.",
  },
};

const UNKNOWN_ERROR = {
  title: "No pudimos iniciar la experiencia",
  help: "Revisa tu conexión a internet y vuelve a intentarlo.",
};

export function describeCameraError(error) {
  return CAMERA_ERRORS[error?.name] ?? UNKNOWN_ERROR;
}

// El video termina con Alicia desarmada y empieza con ella intacta: repetirlo tal cual da un
// salto brusco. Retiramos los ladrillos justo antes del final para volver a la impresión real.
export function isRevealing({ time, duration }) {
  if (!Number.isFinite(duration)) return true;
  return time < duration - REVEAL_SECONDS;
}

// Qué parte de la obra se ve en el cuadro impreso, en fracciones de 0 a 1. Los tamaños de venta
// no son 9:16 como la obra: al imprimir se llena el cuadro y se recorta por igual lo que sobra.
export function printedArea({ aspect, print }) {
  const printAspect = print.height / print.width;
  const width = Math.min(1, aspect / printAspect);
  const height = Math.min(1, printAspect / aspect);
  return { x: (1 - width) / 2, y: (1 - height) / 2, width, height };
}

// Lee la medida que trae el QR: "38x78" son 38 cm de ancho por 78 de alto.
// Devuelve null si falta o no tiene sentido, para usar la medida habitual del cuadro.
export function parsePrintSize(text) {
  const match = /^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)(?:cm)?$/i.exec(text ?? "");
  if (!match) return null;
  const [width, height] = [Number(match[1]), Number(match[2])];
  // Hasta 5 m: más que eso es un error al escribir.
  const isPossible = (cm) => cm > 0 && cm <= 500;
  return isPossible(width) && isPossible(height) ? { width, height } : null;
}

// Distancia focal, en pixeles, de la cámara principal de un teléfono: su lado largo abarca unos
// 62° (equivale a 26 mm, menos el recorte que hace el navegador al grabar video).
const LONG_SIDE_VIEW = (62 * Math.PI) / 180;

export function focalLength(width, height) {
  return Math.max(width, height) / 2 / Math.tan(LONG_SIDE_VIEW / 2);
}

// Un .mind es MessagePack: {v: 2, dataList: [cuadro, ...]}. Compilamos uno por cuadro, así que
// todos empiezan con estos bytes, terminados en 0x91, "lista de 1".
const TARGET_HEADER = [0x82, 0xa1, 0x76, 0x02, 0xa8, ...new TextEncoder().encode("dataList")];

// Une los .mind de varios cuadros en uno: misma cabecera, una lista de N y los cuadros seguidos.
export function mergeTargets(buffers) {
  const bodies = buffers.map((buffer) => {
    const bytes = new Uint8Array(buffer);
    const isValid = TARGET_HEADER.every((byte, i) => bytes[i] === byte) && bytes[TARGET_HEADER.length] === 0x91;
    if (!isValid) throw new Error("Archivo de reconocimiento dañado o con más de un cuadro");
    return bytes.subarray(TARGET_HEADER.length + 1);
  });
  // 0xdc es "lista de hasta 65535", con el total en dos bytes.
  const header = [...TARGET_HEADER, 0xdc, bodies.length >> 8, bodies.length & 0xff];
  const merged = new Uint8Array(header.length + bodies.reduce((total, body) => total + body.length, 0));
  merged.set(header);
  let offset = header.length;
  for (const body of bodies) {
    merged.set(body, offset);
    offset += body.length;
  }
  return merged.buffer;
}
