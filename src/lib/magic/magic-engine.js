// Motor AR: une el seguimiento de MindAR con las obras animadas en Three.js.
// No sabe nada de React; MagicScanner lo maneja con start() y dispose().
import * as THREE from "three";
import { PhoneMindAR } from "./phone-mindar";
import { createBathEffect } from "./bath-effect";
import { createBridgeEffect } from "./bridge-effect";
import { createShootingStar } from "./shooting-star";
import { detectCover, smoothGrid } from "./cover-detector";
import { createPeopleLayer } from "./people-layer";
import { collectionsTogether, MAX_PIECES_AT_ONCE, mergeTargets, nextSharpness, printedArea, readTarget } from "./magic-rules";
import { combineReadings, detectPrint, GRID, isBestMatch, matchLight, sampleGrid } from "./print-detector";
import { crearEfecto } from "./taller/motor.js";
import { createFadeEffect, playVideo } from "./video-effect";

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

// Lo que deben durar juntos los cuadros de una colección antes de su animación: si no, al pasar la
// cámara de uno a otro se encendería por un instante.
const TOGETHER_MS = 700;

// Cada cuánto se revisa si alguien se puso delante de un cuadro, y cuánto se espera para creer que ya
// se quitó: si no, la persona parpadearía al moverse.
const COVER_CHECK_MS = 120;
const COVER_HOLD_MS = 600;
// Con un parecido menor ya hay algo delante: esa luz no sirve de referencia.
const CLEAR_SIMILARITY = 0.85;

// Lo más lejos, en pixeles de pantalla, que un toque puede caer de una burbuja: un dedo no es exacto.
const TOUCH_RADIUS = 32;

function createLayersEffect({ piece, image, video, onVideoBlocked }) {
  const effect = crearEfecto({ piece, image, video, animacion: piece.animation });
  // Quien se pone delante (capa 0.5) debe tapar las figuras que salen del cuadro, las sombras y los
  // halos: si no, le manchan la cara. Las partículas sí le pasan por delante.
  const sendBehindPeople = () => {
    // Con traverse y no solo los hijos: la sombra de cada pincelada cuelga de su pincelada.
    effect.object.traverse((mesh) => {
      if (mesh.renderOrder === 1) mesh.renderOrder = 0.25;
      else if (mesh.geometry?.hasAttribute("lugarHalo")) mesh.renderOrder = 0.3;
    });
  };
  // Al ajustarse a la medida del cuadro, el motor vuelve a crear esas mallas.
  const { setArea } = effect;
  effect.setArea = (area) => { setArea(area); sendBehindPeople(); };
  sendBehindPeople();
  if (!video) return effect;

  // El taller deja el video en manos de quien lo muestra: aquí corre solo con el cuadro a la vista.
  const { play, pause } = effect;
  let isPlaying = false;
  effect.play = () => {
    isPlaying = true;
    play();
    playVideo(video, { isWanted: () => isPlaying, onVideoBlocked });
  };
  effect.pause = () => {
    isPlaying = false;
    pause();
    video.pause();
  };
  return effect;
}
const EFFECTS = { fade: createFadeEffect, bath: createBathEffect, layers: createLayersEffect };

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
//   together: ids de las colecciones que se ven juntas; failed: los que no cargaron; isDark: falta luz; isUnknown: se ve un cuadro parecido, sin animación.
// `onMoment(id, nombre, faltan, dura, cuantas)`: algo de esa obra está por sonar.
export function createMagicEngine({ container, pieces, collections = [], videos, onStep, onStatus, onVideoBlocked, onTouched, onMoment, onFailure }) {
  let ar;
  let disposed = false;
  let tracks = [];
  let groups = [];
  let sharpness;
  const people = createPeopleLayer();
  let nextCoverCheck = 0;
  let covers = [];
  let onFrame = null;
  let touched = null;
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
      together: groups.filter((group) => group.isOn).map((group) => group.collection.id),
      failed: [...failed],
      people: people.state,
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

  // Lleva un punto de la obra (0 a 1, desde arriba a la izquierda) a una imagen de cámara de ese tamaño.
  function cameraProjector({ anchor, piece }, width, height) {
    const [fx, fy] = [0, 1].map((axis) => ar.controller.projectionTransform[axis][axis]);
    const [scaleX, scaleY] = [(fx * width) / ar.video.videoWidth, (fy * height) / ar.video.videoHeight];
    const point = new THREE.Vector3();
    return (u, v) => {
      point.set(u - 0.5, (0.5 - v) * piece.aspect, 0).applyMatrix4(anchor.group.matrix);
      return { x: width / 2 - (scaleX * point.x) / point.z, y: height / 2 + (scaleY * point.y) / point.z };
    };
  }

  // Lee la cámara justo donde MindAR dice que está la obra completa.
  function readCamera(track, image = takeSnapshot()) {
    return sampleGrid(image, cameraProjector(track, image.width, image.height), { skipGlare: true });
  }

  // Busca si alguien se puso delante de los cuadros animados.
  function checkCovers(now) {
    if (people.state === "unavailable") covers = [];
    if (now < nextCoverCheck || people.state === "unavailable") return;
    nextCoverCheck = now + COVER_CHECK_MS;
    const playing = tracks.filter((track) => track.isPlaying && ar.isTracking(track.anchor.targetIndex));
    if (playing.length > 0) {
      const image = takeSnapshot();
      for (const track of playing) {
        const camera = smoothGrid(readCamera(track, image));
        track.smoothArtwork ??= smoothGrid(track.artworkGrid);
        const light = matchLight(camera, track.smoothArtwork);
        // Si alguien ya estaba delante al empezar, sirve la mejor lectura hasta que se quite.
        const best = track.light?.similarity ?? 0;
        if (light && light.similarity > Math.min(best, CLEAR_SIMILARITY)) track.light = light;
        const { cells, isCovered } = detectCover(camera, track.smoothArtwork, track.area, track.light);
        if (!isCovered && now - track.coveredAt > COVER_HOLD_MS) track.cells = null;
        if (!isCovered) continue;
        track.coveredAt = now;
        track.cells = cells;
      }
    }
    covers = tracks
      .filter((track) => track.isPlaying)
      .map((track) => ({ cells: track.cells, area: track.area, project: cameraProjector(track, 1, 1) }));
  }

  // MindAR ensancha la cámara para llenar la pantalla: qué parte de ella se alcanza a ver.
  function fitPeople() {
    const { clientWidth: width, clientHeight: height } = container;
    const cover = Math.max(width / ar.video.videoWidth, height / ar.video.videoHeight);
    people.setVisible(width / (ar.video.videoWidth * cover), height / (ar.video.videoHeight * cover));
  }

  // Las obras del taller reciben el toque como un punto de la pintura: 0 a 1 desde abajo a la izquierda.
  function touchPainting({ x, y, camera, width, height }) {
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2((x / width) * 2 - 1, 1 - (y / height) * 2), camera);
    const track = tracks.find(({ isPlaying, effect, anchor, piece }) => {
      if (!isPlaying || !effect.tocar) return false;
      const ray = raycaster.ray.clone().applyMatrix4(anchor.group.matrixWorld.clone().invert());
      const point = ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), new THREE.Vector3());
      return point && effect.tocar(point.x + 0.5, point.y / piece.aspect + 0.5);
    });
    if (!track) return;
    navigator.vibrate?.(10);
    onTouched(track.piece.id);
  }

  // Toques sobre la animación. `type` es "start", "move" o "end"; x, y van en pixeles de la pantalla.
  function touch(type, x, y) {
    if (!ar?.controller) return;
    const { left, top, width, height } = container.getBoundingClientRect();
    const pointer = { x: x - left, y: y - top, radius: TOUCH_RADIUS, camera: ar.camera, width, height };
    if (type === "start") {
      touched = tracks.find((track) => track.isPlaying && track.effect.touch?.(type, pointer)) ?? null;
      if (!touched) touchPainting(pointer);
      return;
    }
    touched?.effect.touch(type, pointer);
    if (type === "end") touched = null;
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
      track.area = area;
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
    Object.assign(track, { isPlaying: false, isMeasured: false, readings: [], waiting: 0, cells: null });
    track.effect.object.visible = false;
    track.effect.pause();
    track.effect.reset();
  }

  // Solo con obras del taller a la vista, que son las pesadas: Matías conserva su nitidez.
  function adjustSharpness(frameMs) {
    if (!tracks.some(({ isPlaying, piece }) => isPlaying && piece.animation)) return;
    const next = nextSharpness(sharpness, frameMs);
    if (next.ratio !== sharpness.ratio) ar.renderer.setPixelRatio(next.ratio);
    sharpness = next;
  }

  // Enciende lo que las obras de una colección hacen juntas y lo apaga en cuanto falta alguna.
  function updateGroups(now, seconds) {
    const playing = tracks.filter((track) => track.isPlaying && track.effect.isReady());
    const complete = collectionsTogether(collections, playing.map((track) => track.piece.obra));
    for (const group of groups) {
      const { collection, bridge } = group;
      const isMember = (track) => collection.obras.includes(track.piece.obra);
      if (!complete.includes(collection)) group.since = null;
      else group.since ??= now;
      group.isOn = group.since !== null && now - group.since > TOGETHER_MS;
      for (const track of tracks.filter(isMember)) track.effect.setConjunto?.(group.isOn);
      const members = group.isOn ? playing.filter(isMember) : [];
      bridge?.update(seconds, members.map(({ anchor, piece }) => ({ matrix: anchor.group.matrix, aspect: piece.aspect })));
    }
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
    sharpness = { ratio: Math.min(window.devicePixelRatio, 2), frames: 0, slow: 0 };
    ar.renderer.setPixelRatio(sharpness.ratio);

    tracks = loaded.map(({ piece, image, artworkGrid, lookalikeGrids }, index) => {
      const effect = EFFECTS[piece.effect]({ piece, image, video: videos.get(piece.id), onVideoBlocked });
      effect.setArea(printedArea(piece));
      effect.object.visible = false;
      // El motor del taller avisa sus momentos fuertes para que suenen a tiempo.
      effect.alSuceso = (...moment) => onMoment(piece.id, ...moment);

      const anchor = ar.addAnchor(index);
      anchor.group.add(effect.object);
      const track = {
        piece, effect, anchor, artworkGrid, lookalikeGrids,
        readings: [], waiting: 0, isMeasured: false, isPlaying: false,
        area: printedArea(piece), light: null, cells: null, coveredAt: 0,
      };
      anchor.onTargetUpdate = () => anchor.visible && measure(track);
      anchor.onTargetLost = () => lose(track);
      return track;
    });

    groups = collections.map((collection) => {
      const { puente, duracion } = collection.animacion;
      const bridge = puente && (puente.tipo === "fugaz" ? createShootingStar(puente, duracion) : createBridgeEffect(puente));
      if (bridge) ar.scene.add(bridge.object);
      return { collection, bridge, since: null, isOn: false };
    });

    ar.scene.add(people.object);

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
      adjustSharpness(seconds * 1000);
      for (const { effect } of tracks) effect.update(seconds);
      updateGroups(now, seconds);
      checkCovers(now);
      fitPeople();
      people.update(now, seconds, ar.video, covers, Boolean(onFrame));
      checkLight(now);
      reportStatus(now);
      ar.renderer.render(ar.scene, ar.camera);
      onFrame?.({ video: ar.video, overlay: ar.renderer.domElement });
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
    for (const { bridge } of groups) bridge?.dispose();
    people.dispose();
  }

  return {
    start,
    dispose,
    touch,
    // Recibe cada imagen terminada, para grabarla. Con null deja de avisar.
    setFrameListener: (listener) => { onFrame = listener; },
    // Adelanta la descarga del detector de personas cuando se va a grabar.
    preparePeople: () => people.load(),
  };
}
