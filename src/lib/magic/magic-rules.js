// Reglas de la experiencia AR sin navegador ni Three.js, para poder probarlas con `node --test`.

// Lo que tarda la obra en armarse o desarmarse, en segundos.
export const REVEAL_SECONDS = 1.2;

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
