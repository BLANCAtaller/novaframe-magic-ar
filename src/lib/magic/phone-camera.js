// Pide la cámara del teléfono y la pone a correr en `video`. `isCancelled` dice si ya cerraron la pantalla.
export async function openCamera(video, { isCancelled }) {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw Object.assign(new Error("getUserMedia no disponible"), { name: "UnsupportedBrowser" });
  }
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    // Por defecto llega 640x480, que se ve borroso a pantalla completa. En 16:9 se aprovecha casi todo en una
    // pantalla parada: con 960x720 sobraba la mitad por los lados.
    video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
  });
  // Si cerraron la pantalla mientras se pedía el permiso, hay que apagar la cámara aquí: el cierre ya
  // pasó y no alcanzó a ver este stream.
  if (isCancelled()) {
    stream.getTracks().forEach((track) => track.stop());
    return;
  }
  video.srcObject = stream;
  // play() también espera a los metadatos, así que al terminar ya hay ancho y alto.
  await video.play();
}

export function createCameraVideo(container) {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  // Se queda detrás del lienzo, que la tapa: iOS deja de entregar imágenes de un video escondido.
  Object.assign(video.style, {
    position: "absolute", inset: "0", width: "100%", height: "100%", maxWidth: "none", objectFit: "cover", zIndex: "-2",
  });
  container.appendChild(video);
  return video;
}

export function closeCamera(video) {
  video.srcObject?.getTracks().forEach((track) => track.stop());
  video.remove();
}
