// Reglas de la experiencia AR sin navegador ni Three.js, para poder probarlas con `node --test`.

// Lo que tarda en fundirse o retirarse un video, en segundos.
export const REVEAL_SECONDS = 1.2;

// Cuadros que se siguen al mismo tiempo. Cada uno más hace más lento el seguimiento de todos.
export const MAX_PIECES_AT_ONCE = 3;

// `action` es lo que arregla cada caso: "retry" vuelve a abrir la cámara, "reload" recarga la
// página (tras negar el permiso el navegador no vuelve a preguntar sin recargar) y "copy" copia
// el enlace para abrirlo en otro navegador.
const CAMERA_ERRORS = {
  NotAllowedError: {
    title: "La cámara está bloqueada",
    help: "Tu teléfono necesita tu permiso para ver el cuadro.",
    action: "reload",
  },
  NotFoundError: {
    title: "No encontramos una cámara",
    help: "Abre esta página en un teléfono con cámara trasera.",
    action: "copy",
  },
  NotReadableError: {
    title: "Otra app está usando la cámara",
    help: "Cierra la otra app y vuelve a intentarlo.",
    action: "retry",
  },
  // Pasa en los navegadores internos de Instagram o Facebook y en páginas sin https.
  UnsupportedBrowser: {
    title: "Este navegador no puede abrir la cámara",
    help: "Copia el enlace y ábrelo en Safari o Chrome.",
    action: "copy",
  },
  CameraEnded: {
    title: "La cámara se detuvo",
    help: "Suele pasar al cambiar de app. Vuelve a abrirla para continuar.",
    action: "retry",
  },
};

const UNKNOWN_ERROR = {
  title: "No pudimos iniciar la experiencia",
  help: "Revisa tu conexión a internet y vuelve a intentarlo.",
  action: "retry",
};

// Dónde se da el permiso depende del teléfono.
const PERMISSION_STEPS = {
  iphone: [
    "Toca Recargar y luego Permitir.",
    "Si no vuelve a preguntar, abre Ajustes, Apps y tu navegador.",
    "En Cámara elige Permitir y recarga esta página.",
  ],
  other: [
    "Toca el icono a la izquierda de la dirección de esta página.",
    "Entra a Permisos y activa Cámara.",
    "Vuelve aquí y toca Recargar.",
  ],
};

export function describeCameraError(error, userAgent = "") {
  const description = CAMERA_ERRORS[error?.name] ?? UNKNOWN_ERROR;
  if (error?.name !== "NotAllowedError") return description;
  return { ...description, steps: PERMISSION_STEPS[/iPhone|iPad/.test(userAgent) ? "iphone" : "other"] };
}

// Qué parte de la obra se ve en el cuadro impreso, en fracciones de 0 a 1. Los tamaños de venta
// no son 9:16 como la obra: al imprimir se llena el cuadro y se recorta por igual lo que sobra.
export function printedArea({ aspect, print }) {
  const printAspect = print.height / print.width;
  const width = Math.min(1, aspect / printAspect);
  const height = Math.min(1, printAspect / aspect);
  return { x: (1 - width) / 2, y: (1 - height) / 2, width, height };
}

// Medidas de venta, en cm. Un cuadro puede estar girado.
const PRINT_SIZES = [
  [30, 36], [30, 40], [34, 56], [42, 52], [40, 60], [50, 50], [53, 56], [42, 82], [50, 70], [50, 80],
  [60, 80], [60, 90], [70, 90], [80, 100], [90, 120], [100, 140],
];
// Lo que la cámara puede equivocarse al medir una orilla, en fracción de la obra.
const EDGE_ERROR = 0.022;

// La cámara mide las orillas con 1 o 2% de error, y eso se nota. Si lo medido corresponde a una medida
// de venta, se usa el recorte exacto de esa medida.
export function snapArea(area, piece) {
  const sizes = [[piece.print.width, piece.print.height], ...PRINT_SIZES.flatMap(([a, b]) => [[a, b], [b, a]])];
  const distance = (other) => Math.max(Math.abs(other.width - area.width), Math.abs(other.height - area.height));
  const [best] = sizes
    .map(([width, height]) => printedArea({ aspect: piece.aspect, print: { width, height } }))
    .sort((a, b) => distance(a) - distance(b));
  return distance(best) <= EDGE_ERROR ? best : area;
}

// En qué parte del video está la obra, en fracciones de 0 a 1. Los generadores no siempre dan la
// proporción pedida: si sobra video a los lados o arriba, suponemos la obra completa y centrada.
export function centeredFrame({ aspect, videoAspect }) {
  const width = Math.min(1, videoAspect / aspect);
  const height = Math.min(1, aspect / videoAspect);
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
// 65°, medido en un iPhone con un cuadro real. Es solo el punto de partida: después se afina sola.
const LONG_SIDE_VIEW = (65 * Math.PI) / 180;

export function focalLength(width, height) {
  return Math.max(width, height) / 2 / Math.tan(LONG_SIDE_VIEW / 2);
}

// Un .mind es MessagePack: {v: 2, dataList: [cuadro, ...]}. Compilamos uno por cuadro, así que
// todos empiezan con estos bytes, terminados en 0x91, "lista de 1".
const TARGET_HEADER = [0x82, 0xa1, 0x76, 0x02, 0xa8, ...new TextEncoder().encode("dataList")];

// Devuelve los datos del cuadro que trae un .mind, sin su cabecera. Se revisa al descargarlo:
// dentro de MindAR el error se pierde y la persona esperaría para siempre.
export function readTarget(buffer) {
  const bytes = new Uint8Array(buffer);
  const isValid = TARGET_HEADER.every((byte, i) => bytes[i] === byte) && bytes[TARGET_HEADER.length] === 0x91;
  if (!isValid) throw new Error("Archivo de reconocimiento dañado o con más de un cuadro");
  return bytes.subarray(TARGET_HEADER.length + 1);
}

// Une varios cuadros leídos con readTarget: misma cabecera, una lista de N y los cuadros seguidos.
export function mergeTargets(bodies) {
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

// Cada cuánto separar a la persona del fondo, según lo que tardó la última vez. Se deja libre dos
// tercios del tiempo para el seguimiento; si aun así tarda demasiado varias veces, conviene quitarlo.
const SLOW_SEGMENTATION_MS = 150;
const MAX_SLOW_IN_A_ROW = 5;

export function nextSegmentation({ slow }, cost) {
  const nextSlow = cost > SLOW_SEGMENTATION_MS ? slow + 1 : 0;
  return { interval: Math.max(50, cost * 3), slow: nextSlow, isTooSlow: nextSlow >= MAX_SLOW_IN_A_ROW };
}

// Las obras del taller cuestan por punto dibujado: si el teléfono no alcanza, se dibujan menos puntos.
// Se decide por mayoría de un tramo para que un tropiezo suelto no quite nitidez, y nunca se vuelve a
// subir, porque estaría cambiando a cada rato. No se usa la calidad "ligera" del taller: quita pinceladas
// y halos, se nota mucho y en las pruebas casi no ahorró.
const SLOW_FRAME_MS = 45;
const FRAMES_TO_DECIDE = 40;
const SHARPNESS_STEP = 0.35;
// La cámara se dibuja en el mismo lienzo: con menos que esto se vería borrosa.
const MIN_SHARPNESS = 1.3;

export function nextSharpness({ ratio, frames, slow }, frameMs) {
  const count = { frames: frames + 1, slow: slow + (frameMs > SLOW_FRAME_MS ? 1 : 0) };
  if (count.frames < FRAMES_TO_DECIDE) return { ratio, ...count };
  const isSlow = count.slow > FRAMES_TO_DECIDE * 0.65;
  return {
    ratio: isSlow ? Math.max(Math.min(ratio, MIN_SHARPNESS), ratio - SHARPNESS_STEP) : ratio,
    frames: 0,
    slow: 0,
  };
}

// La parte de la pantalla que sale en el video: lo más grande que quepa en 9:16, al centro.
export function recordingCrop({ width, height }) {
  const cropWidth = Math.min(width, (height * 9) / 16);
  const cropHeight = (cropWidth * 16) / 9;
  return { x: (width - cropWidth) / 2, y: (height - cropHeight) / 2, width: cropWidth, height: cropHeight };
}

// Las colecciones que se cumplen con los cuadros que se ven ahora.
export const collectionsTogether = (collections, playingWorks) =>
  collections.filter(({ obras, minimo }) => obras.filter((obra) => playingWorks.includes(obra)).length >= minimo);

// "Alicia Lego o Matías en la bañera"
export const listNames = (pieces, type = "disjunction") =>
  new Intl.ListFormat("es", { type }).format(pieces.map((piece) => piece.name));

// Qué decirle a la persona mientras busca. Gana lo más útil: primero lo que vio la cámara, luego
// lo que puede corregir y al final el consejo general, que cambia si ya lleva rato.
export function scanningMessage({ status, pieces, hasFound, isTakingLong }) {
  const named = (ids) => pieces.filter((piece) => ids.includes(piece.id));
  const available = pieces.filter((piece) => !status.failed.includes(piece.id));
  if (status.loading.length > 0) return `Encontramos ${listNames(named(status.loading), "conjunction")}. Cargando su animación.`;
  if (status.isUnknown) {
    // Una lista larga no se alcanza a leer apuntando el teléfono.
    return available.length > 3
      ? "Ese cuadro no tiene animación. Toca Ayuda para ver cuáles sí."
      : `Ese cuadro no tiene animación. Prueba con ${listNames(available)}.`;
  }
  if (status.isDark) return "Hay poca luz. Enciende una lámpara o abre la cortina.";
  if (status.failed.length > 0) return `No cargó ${listNames(named(status.failed), "conjunction")}. Revisa tu internet y vuelve a abrir la página.`;
  if (isTakingLong) return "Acércate hasta que el cuadro llene casi toda la pantalla.";
  if (hasFound) return "Vuelve a apuntar a tu cuadro.";
  return pieces.length === 1 ? "Encuadra el cuadro completo." : "Apunta hasta ver tus cuadros completos.";
}
