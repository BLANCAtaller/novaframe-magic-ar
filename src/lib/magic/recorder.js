// Graba lo que se ve (cámara, animación y marca) en un video vertical de historia.
// Todo ocurre en el teléfono: el video nunca se sube.
import { BRAND } from "../../config/brand.js";
import { recordingCrop } from "./magic-rules.js";

const WIDTH = 720;
const HEIGHT = 1280;
// Instagram acepta historias de otras apps de hasta 20 segundos.
export const MAX_RECORDING_SECONDS = 20;

// MP4 con H.264 primero: es lo único que graba iPhone y lo que Instagram pide. Un MP4 a secas va al
// final porque algunos Android lo llenan con VP9, que otras apps no siempre abren.
const FORMATS = ["video/mp4;codecs=avc1.42E01F,mp4a.40.2", "video/mp4;codecs=avc1,mp4a.40.2", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"];

const findFormat = () => FORMATS.find((format) => MediaRecorder.isTypeSupported?.(format)) ?? "";

export const canRecord = () =>
  typeof MediaRecorder !== "undefined" && typeof HTMLCanvasElement.prototype.captureStream === "function";

// `audio` es un MediaStream o null. `onStop(archivo)` recibe el File, o null si no se grabó nada.
export function createRecorder({ audio, onStop }) {
  const context = document.createElement("canvas").getContext("2d", { alpha: false });
  const { canvas } = context;
  Object.assign(canvas, { width: WIDTH, height: HEIGHT });

  const stream = canvas.captureStream(30);
  for (const track of audio?.getAudioTracks() ?? []) stream.addTrack(track);
  const mimeType = findFormat();
  const recorder = new MediaRecorder(stream, { ...(mimeType && { mimeType }), videoBitsPerSecond: 6_000_000 });
  const chunks = [];
  recorder.ondataavailable = ({ data }) => data.size > 0 && chunks.push(data);
  recorder.onstop = () => {
    stream.getVideoTracks().forEach((track) => track.stop());
    const type = (recorder.mimeType || mimeType || "video/mp4").split(";")[0];
    const extension = type.includes("webm") ? "webm" : "mp4";
    onStop(chunks.length > 0 ? new File(chunks, `${BRAND.name.toLowerCase()}-${Date.now()}.${extension}`, { type }) : null);
  };

  // La marca se dibuja una vez y luego se copia: su sombra es lenta y se repetía en cada imagen.
  const brand = document.createElement("canvas").getContext("2d");
  Object.assign(brand.canvas, { width: WIDTH, height: 110 });
  brand.textAlign = "center";
  brand.fillStyle = "#fff";
  brand.shadowColor = "rgba(0, 0, 0, 0.7)";
  brand.shadowBlur = 10;
  const bottom = 80;
  brand.font = "600 30px system-ui, sans-serif";
  brand.fillText(BRAND.name, WIDTH / 2, bottom - (BRAND.instagram ? 32 : 0));
  if (BRAND.instagram) {
    brand.font = "400 24px system-ui, sans-serif";
    brand.fillText(`@${BRAND.instagram}`, WIDTH / 2, bottom);
  }
  // Arriba de la franja de abajo, que Instagram tapa con su cuadro de respuesta.
  const brandTop = Math.round(HEIGHT * 0.82) - bottom;

  let isStarted = false;
  return {
    // Se llama justo después de dibujar cada imagen: más tarde el lienzo WebGL ya está vacío.
    draw(view) {
      const { offsetWidth: width, offsetHeight: height } = view.parentElement;
      const crop = recordingCrop({ width, height });
      const scale = view.width / width;
      context.drawImage(view, crop.x * scale, crop.y * scale, crop.width * scale, crop.height * scale, 0, 0, WIDTH, HEIGHT);
      context.drawImage(brand.canvas, 0, brandTop);
      if (isStarted) return;
      isStarted = true;
      // Cada segundo, para no perder todo si el teléfono cierra la página.
      recorder.start(1000);
    },
    stop() {
      if (recorder.state !== "inactive") recorder.stop();
      else if (!isStarted) onStop(null);
    },
  };
}
