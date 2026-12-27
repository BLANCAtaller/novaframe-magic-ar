// Motor AR: une el seguimiento de MindAR con las obras animadas en Three.js.
// No sabe nada de React; MagicScanner lo maneja con start() y dispose().
import * as THREE from "three";
import { PhoneMindAR } from "./phone-mindar";
import { createBathEffect } from "./bath-effect";
import { createBrickEffect } from "./brick-effect";
import { MAX_PIECES_AT_ONCE, printedArea } from "./magic-rules";
import { combineReadings, detectPrint, GRID, sampleGrid } from "./print-detector";

// Si MindAR falla al preparar el seguimiento, su promesa nunca termina y la persona
// se quedaría mirando "Preparando" para siempre.
const START_TIMEOUT_MS = 45000;

// Lecturas que se comparan antes de animar un cuadro, y parecido mínimo para aceptarlo. En las
// pruebas, un cuadro correcto dio 0.54 o más (0.15 con un reflejo enorme) y uno ajeno, 0.05 o menos.
const READINGS = 5;
const MIN_SIMILARITY = 0.12;
// Si no se vieron bien las orillas, se vuelve a medir cada tantas actualizaciones.
const REMEASURE_EVERY = 6;
// La cámara se reduce a este ancho para medir: así cada punto promedia varios pixeles.
const SNAPSHOT_WIDTH = 240;

const EFFECTS = { bricks: createBrickEffect, bath: createBathEffect };

async function download(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`No se pudo cargar ${url}: ${response.status}`);
  return response;
}

async function loadImage(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

function readArtworkGrid(image) {
  const canvas = document.createElement("canvas");
  canvas.width = GRID;
  canvas.height = GRID;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, GRID, GRID);
  return sampleGrid(context.getImageData(0, 0, GRID, GRID), (u, v) => ({ x: u * GRID, y: v * GRID }));
}

// `videos` es un Map de id de pieza a su <video>, ya desbloqueado por el toque de la persona.
// `onChange(ids)` avisa qué cuadros están animados en este momento.
export function createMagicEngine({ container, pieces, videos, onChange, onVideoBlocked, onFailure }) {
  let ar;
  let disposed = false;
  let tracks = [];
  const snapshot = document.createElement("canvas").getContext("2d", { willReadFrequently: true });

  const handleVideoError = (event) => onFailure(event.target.error);
  const notify = () => onChange(tracks.filter((track) => track.isPlaying).map((track) => track.piece.id));

  const handleVisibility = () => {
    // Al volver de otra app, iOS deja en pausa la imagen de la cámara.
    if (!document.hidden) ar?.video?.play().catch(() => {});
    for (const { isPlaying, effect } of tracks) {
      if (isPlaying) effect[document.hidden ? "pause" : "play"]();
    }
  };

  // Lee la cámara justo donde MindAR dice que está la obra completa.
  function readCamera({ anchor, piece }) {
    const { video, controller } = ar;
    const scale = SNAPSHOT_WIDTH / video.videoWidth;
    const { canvas } = snapshot;
    canvas.width = SNAPSHOT_WIDTH;
    canvas.height = Math.round(video.videoHeight * scale);
    snapshot.drawImage(video, 0, 0, canvas.width, canvas.height);

    const f = controller.projectionTransform[0][0] * scale;
    const point = new THREE.Vector3();
    return sampleGrid(snapshot.getImageData(0, 0, canvas.width, canvas.height), (u, v) => {
      point.set(u - 0.5, (0.5 - v) * piece.aspect, 0).applyMatrix4(anchor.group.matrix);
      return { x: canvas.width / 2 - (f * point.x) / point.z, y: canvas.height / 2 + (f * point.y) / point.z };
    });
  }

  // Antes de animar comprobamos que sea ese cuadro y medimos su recorte. MindAR puede confundir
  // obras parecidas, y animar a Alicia sobre otro cuadro se ve como una falla.
  function measure(track) {
    if (track.isMeasured && track.isPlaying) return;
    // Ya animado solo falta afinar el borde: medir de vez en cuando basta y no frena la imagen.
    if (track.isPlaying && ++track.waiting % REMEASURE_EVERY !== 0) return;

    track.readings.push(detectPrint(readCamera(track), track.artworkGrid));
    if (track.readings.length < READINGS) return;
    const { similarity, area } = combineReadings(track.readings);
    track.readings = [];
    if (similarity < MIN_SIMILARITY) {
      if (!track.isPlaying) ar.ignoreForAWhile(track.anchor.targetIndex);
      return;
    }

    if (area && !track.isMeasured) {
      track.isMeasured = true;
      track.effect.setArea(area);
    }
    if (track.isPlaying) return;
    track.isPlaying = true;
    track.effect.object.visible = true;
    track.effect.play();
    notify();
  }

  function lose(track) {
    const wasPlaying = track.isPlaying;
    Object.assign(track, { isPlaying: false, readings: [], waiting: 0 });
    track.effect.object.visible = false;
    track.effect.pause();
    track.effect.reset();
    if (wasPlaying) notify();
  }

  async function start() {
    for (const video of videos.values()) {
      // Pudo fallar en la precarga, antes de que existiera este motor.
      if (video.error) video.load();
      video.addEventListener("error", handleVideoError);
    }

    // MindAR nunca avisa si un archivo de reconocimiento no carga; los bajamos nosotros.
    const [targets, images] = await Promise.all([
      Promise.all(pieces.map(async (piece) => (await download(piece.target)).arrayBuffer())),
      Promise.all(pieces.map((piece) => loadImage(piece.reference))),
    ]);
    if (disposed) return;

    ar = new PhoneMindAR({
      container,
      targets,
      maxTrack: Math.min(pieces.length, MAX_PIECES_AT_ONCE),
      uiScanning: "no",
      uiLoading: "no",
      uiError: "no",
      // Los valores anteriores (0.0001 y 0.1) suavizaban tanto que la obra se quedaba atrás.
      filterMinCF: 0.001,
      filterBeta: 1000,
      // Aguanta un parpadeo breve del seguimiento sin reiniciar la animación.
      missTolerance: 10,
    });
    // Un iPhone reporta 3; dibujar a 2 se ve igual y calienta mucho menos el teléfono.
    ar.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    tracks = pieces.map((piece, index) => {
      const effect = EFFECTS[piece.effect]({ piece, image: images[index], video: videos.get(piece.id), onVideoBlocked });
      effect.setArea(printedArea(piece));
      effect.object.visible = false;

      const anchor = ar.addAnchor(index);
      anchor.group.add(effect.object);
      const track = {
        piece, effect, anchor,
        artworkGrid: readArtworkGrid(images[index]),
        readings: [], waiting: 0, isMeasured: false, isPlaying: false,
      };
      anchor.onTargetUpdate = () => anchor.visible && measure(track);
      anchor.onTargetLost = () => lose(track);
      return track;
    });

    await ar._startVideo();
    if (disposed) return;
    ar.video.srcObject.getVideoTracks()[0].addEventListener("ended", () => onFailure({ name: "CameraEnded" }));

    // El tiempo límite empieza después del permiso: responderlo puede tardar lo que sea.
    let timeoutId;
    const timeout = new Promise((_, reject) => {
      timeoutId = setTimeout(() => reject(new Error("El seguimiento no terminó de iniciar")), START_TIMEOUT_MS);
    });
    await Promise.race([ar._startAR(), timeout]).finally(() => clearTimeout(timeoutId));
    if (disposed) return;

    document.addEventListener("visibilitychange", handleVisibility);

    let lastTime = performance.now();
    ar.renderer.setAnimationLoop(() => {
      const now = performance.now();
      const seconds = (now - lastTime) / 1000;
      lastTime = now;
      for (const { effect } of tracks) effect.update(seconds);
      ar.renderer.render(ar.scene, ar.camera);
    });
  }

  function dispose() {
    disposed = true;
    document.removeEventListener("visibilitychange", handleVisibility);
    for (const video of videos.values()) {
      video.removeEventListener("error", handleVideoError);
      video.pause();
    }
    ar?.dispose();
    for (const { effect } of tracks) effect.dispose();
  }

  return { start, dispose };
}
