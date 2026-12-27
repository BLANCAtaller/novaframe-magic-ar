// Motor AR: une el seguimiento de MindAR con las obras animadas en Three.js.
// No sabe nada de React; MagicScanner lo maneja con start() y dispose().
import * as THREE from "three";
import { PhoneMindAR } from "./phone-mindar";
import { createBathEffect } from "./bath-effect";
import { MAX_PIECES_AT_ONCE, mergeTargets, printedArea, readTarget } from "./magic-rules";
import { combineReadings, detectPrint, GRID, isBestMatch, sampleGrid } from "./print-detector";
import { createBrickEffect, createFadeEffect } from "./video-effect";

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

// Cada cuánto se revisa la luz mientras no hay nada animado, y brillo (0 a 255) que ya es muy poco.
const LIGHT_CHECK_MS = 1000;
const DARK = 45;
// Lo que dura el aviso de que el cuadro que se ve no es de los animados.
const UNKNOWN_NOTICE_MS = 5000;

const EFFECTS = { bricks: createBrickEffect, fade: createFadeEffect, bath: createBathEffect };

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

// Descarga lo necesario para reconocer una pieza.
async function loadPiece(piece) {
  // MindAR nunca avisa si un archivo de reconocimiento no carga; lo bajamos nosotros.
  const [target, image, ...lookalikes] = await Promise.all([
    download(piece.target).then((response) => response.arrayBuffer()),
    loadImage(piece.reference),
    ...(piece.lookalikes ?? []).map(loadImage),
  ]);
  return {
    piece,
    image,
    target: readTarget(target),
    artworkGrid: readArtworkGrid(image),
    lookalikeGrids: lookalikes.map(readArtworkGrid),
  };
}

// `videos` es un Map de id de pieza a su <video>, ya desbloqueado por el toque de la persona.
// `onStep(paso)`: "permission" al pedir la cámara y "preparing" cuando ya la hay.
// `onStatus(estado)` avisa cada cambio de lo que pasa frente a la cámara:
//   playing: ids de los cuadros animados; loading: reconocidos cuyo video todavía no llega;
//   failed: los que no cargaron; isDark: falta luz; isUnknown: se ve un cuadro parecido, sin animación.
export function createMagicEngine({ container, pieces, videos, onStep, onStatus, onVideoBlocked, onFailure }) {
  let ar;
  let disposed = false;
  let tracks = [];
  let isDark = false;
  let unknownUntil = 0;
  let nextLightCheck = 0;
  let lastStatus = "";
  const failed = new Set();
  const snapshot = document.createElement("canvas").getContext("2d", { willReadFrequently: true });

  // Una pieza que no carga no debe apagar las demás: quien compró otro cuadro ni lo notaría.
  function dropPiece(piece, cause) {
    console.warn(`No se pudo cargar ${piece.id}:`, cause);
    failed.add(piece.id);
    const track = tracks.find((candidate) => candidate.piece === piece);
    if (track?.isPlaying) lose(track);
    if (failed.size === pieces.length) onFailure(cause);
  }

  const handleVideoError = (event) => {
    const piece = pieces.find((candidate) => videos.get(candidate.id) === event.target);
    if (piece) dropPiece(piece, event.target.error);
  };

  function reportStatus(now) {
    const playing = tracks.filter((track) => track.isPlaying);
    const ids = (list) => list.map((track) => track.piece.id);
    const status = {
      playing: ids(playing.filter((track) => track.effect.isReady())),
      loading: ids(playing.filter((track) => !track.effect.isReady())),
      failed: [...failed],
      isDark: isDark && playing.length === 0,
      isUnknown: now < unknownUntil && playing.length === 0,
    };
    // Se llama en cada imagen; a la pantalla solo le interesa cuando algo cambia.
    const key = JSON.stringify(status);
    if (key === lastStatus) return;
    lastStatus = key;
    onStatus(status);
  }

  const handleVisibility = () => {
    // Al volver de otra app, iOS deja en pausa la imagen de la cámara.
    if (!document.hidden) ar?.video?.play().catch(() => {});
    for (const { isPlaying, effect } of tracks) {
      if (isPlaying) effect[document.hidden ? "pause" : "play"]();
    }
  };

  function takeSnapshot() {
    const { video } = ar;
    const { canvas } = snapshot;
    canvas.width = SNAPSHOT_WIDTH;
    canvas.height = Math.round((video.videoHeight * SNAPSHOT_WIDTH) / video.videoWidth);
    snapshot.drawImage(video, 0, 0, canvas.width, canvas.height);
    return snapshot.getImageData(0, 0, canvas.width, canvas.height);
  }

  // A oscuras la cámara no distingue el cuadro y la persona no sabe por qué no pasa nada.
  function checkLight(now) {
    if (now < nextLightCheck || tracks.some((track) => track.isPlaying)) return;
    nextLightCheck = now + LIGHT_CHECK_MS;
    const { data } = takeSnapshot();
    let total = 0;
    let count = 0;
    // El verde solo ya da el brillo aproximado; con 1 de cada 50 puntos sobra.
    for (let i = 1; i < data.length; i += 200) {
      total += data[i];
      count++;
    }
    isDark = total / count < DARK;
  }

  // Lee la cámara justo donde MindAR dice que está la obra completa.
  function readCamera({ anchor, piece }) {
    const image = takeSnapshot();
    const f = (ar.controller.projectionTransform[0][0] * image.width) / ar.video.videoWidth;
    const point = new THREE.Vector3();
    const project = (u, v) => {
      point.set(u - 0.5, (0.5 - v) * piece.aspect, 0).applyMatrix4(anchor.group.matrix);
      return { x: image.width / 2 - (f * point.x) / point.z, y: image.height / 2 + (f * point.y) / point.z };
    };
    return sampleGrid(image, project, { skipGlare: true });
  }

  // Antes de animar comprobamos que sea ese cuadro y medimos su recorte. MindAR puede confundir
  // obras parecidas, y animar a Alicia sobre otro cuadro se ve como una falla.
  function measure(track) {
    if (failed.has(track.piece.id)) return;
    // Leer la cámara en una posición vieja haría pasar por ajeno un cuadro verdadero.
    if (!ar.isTracking(track.anchor.targetIndex)) {
      track.readings = [];
      return;
    }
    if (track.isMeasured && track.isPlaying) return;
    // Ya animado solo falta afinar el borde: medir de vez en cuando basta y no frena la imagen.
    if (track.isPlaying && ++track.waiting % REMEASURE_EVERY !== 0) return;

    const camera = readCamera(track);
    track.readings.push(detectPrint(camera, track.artworkGrid));
    if (track.readings.length < READINGS) return;
    const { similarity, area } = combineReadings(track.readings);
    const lastSimilarity = track.readings.at(-1).similarity;
    track.readings = [];
    if (similarity < MIN_SIMILARITY || !isBestMatch(camera, lastSimilarity, track.lookalikeGrids)) {
      if (track.isPlaying) return;
      ar.ignoreForAWhile(track.anchor.targetIndex);
      unknownUntil = performance.now() + UNKNOWN_NOTICE_MS;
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
  }

  function lose(track) {
    // Se vuelve a medir al reencontrarlo: puede ser la misma obra en otro tamaño. Mientras tanto
    // conserva el último borde, que casi siempre es el correcto.
    Object.assign(track, { isPlaying: false, isMeasured: false, readings: [], waiting: 0 });
    track.effect.object.visible = false;
    track.effect.pause();
    track.effect.reset();
  }

  async function start() {
    for (const video of videos.values()) {
      // Pudo fallar en la precarga, antes de que existiera este motor.
      if (video.error) video.load();
      video.addEventListener("error", handleVideoError);
    }

    const loaded = (
      await Promise.all(pieces.map((piece) => loadPiece(piece).catch((cause) => dropPiece(piece, cause))))
    ).filter(Boolean);
    // Si no cargó ninguna, dropPiece() ya avisó.
    if (disposed || loaded.length === 0) return;

    ar = new PhoneMindAR({
      container,
      targetsData: mergeTargets(loaded.map(({ target }) => target)),
      targetCount: loaded.length,
      maxTrack: Math.min(loaded.length, MAX_PIECES_AT_ONCE),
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

    tracks = loaded.map(({ piece, image, artworkGrid, lookalikeGrids }, index) => {
      const effect = EFFECTS[piece.effect]({ piece, image, video: videos.get(piece.id), onVideoBlocked });
      effect.setArea(printedArea(piece));
      effect.object.visible = false;

      const anchor = ar.addAnchor(index);
      anchor.group.add(effect.object);
      const track = {
        piece, effect, anchor, artworkGrid, lookalikeGrids,
        readings: [], waiting: 0, isMeasured: false, isPlaying: false,
      };
      anchor.onTargetUpdate = () => anchor.visible && measure(track);
      anchor.onTargetLost = () => lose(track);
      return track;
    });

    onStep("permission");
    await ar._startVideo();
    if (disposed) return;
    ar.video.srcObject.getVideoTracks()[0].addEventListener("ended", () => onFailure({ name: "CameraEnded" }));

    onStep("preparing");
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
      checkLight(now);
      reportStatus(now);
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
