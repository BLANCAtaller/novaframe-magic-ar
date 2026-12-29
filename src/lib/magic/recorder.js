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

  function drawBrand() {
    context.textAlign = "center";
    context.fillStyle = "#fff";
    context.shadowColor = "rgba(0, 0, 0, 0.7)";
    context.shadowBlur = 10;
    // Arriba de la franja de abajo, que Instagram tapa con su cuadro de respuesta.
    const bottom = HEIGHT * 0.82;
    context.font = "600 30px system-ui, sans-serif";
    context.fillText(BRAND.name, WIDTH / 2, bottom - (BRAND.instagram ? 32 : 0));
    if (BRAND.instagram) {
      context.font = "400 24px system-ui, sans-serif";
      context.fillText(`@${BRAND.instagram}`, WIDTH / 2, bottom);
    }
    context.shadowBlur = 0;
  }

  let isStarted = false;
  return {
    // Se llama justo después de dibujar cada imagen: más tarde el lienzo WebGL ya está vacío.
    draw({ video, overlay }) {
      const { offsetWidth: width, offsetHeight: height } = overlay.parentElement;
      const crop = recordingCrop({ width, height });
      const place = (source, scale, offsetX, offsetY) =>
        context.drawImage(source, (crop.x + offsetX) * scale, (crop.y + offsetY) * scale, crop.width * scale, crop.height * scale, 0, 0, WIDTH, HEIGHT);
      // La cámara llena la pantalla y sobra por los lados o por arriba.
      const cover = Math.max(width / video.videoWidth, height / video.videoHeight);
      place(video, 1 / cover, (video.videoWidth * cover - width) / 2, (video.videoHeight * cover - height) / 2);
      place(overlay, overlay.width / width, 0, 0);
      drawBrand();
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
