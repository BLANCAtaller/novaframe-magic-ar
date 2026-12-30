// Motor AR: une la cámara y el seguimiento de los cuadros con las obras animadas en Three.js.
// No sabe nada de React; MagicScanner lo maneja con start() y dispose().
import * as THREE from "three";
import { createBathEffect } from "./bath-effect";
import { createBridgeEffect } from "./bridge-effect";
import { createShootingStar } from "./shooting-star";
import { detectCover, smoothGrid } from "./cover-detector";
import { createCameraView, TRACKING_SIZE } from "./camera-view";
import { createPeopleLayer } from "./people-layer";
import { closeCamera, createCameraVideo, openCamera } from "./phone-camera";
import { createPieceFinder } from "./piece-finder";
import { adjustFocal, createFollower, createReference, project, toGray } from "./plane-tracker";
import {
  collectionsTogether, focalLength, MAX_PIECES_AT_ONCE, mergeTargets, nextSharpness, printedArea, readTarget, snapArea,
} from "./magic-rules";
import { combineReadings, detectPrint, GRID, isBestMatch, matchLight, sampleGrid } from "./print-detector";
import { crearEfecto } from "./taller/motor.js";
import { createFadeEffect, playVideo } from "./video-effect";

// Si MindAR falla al prepararse, su promesa nunca termina y la persona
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

// Un cuadro que resultó ser otro no se vuelve a buscar por este tiempo: se confundiría de nuevo.
const IGNORE_MS = 2000;
// Si la cámara no entrega imágenes nuevas (iOS la frena con poca luz), la animación sigue a este paso.
const MAX_WAIT_MS = 45;
// Cuánto puede apartarse la lente de lo supuesto: del gran angular al telefoto normal de un teléfono.
const FOCAL_RANGE = [0.8, 1.35];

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

// La obra en grises, para seguirla. Con 800 de ancho sobra: la cámara no la ve más grande.
function readReference(image, aspect) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.min(800, image.naturalWidth);
  canvas.height = Math.round(canvas.width * aspect);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return createReference(toGray(context.getImageData(0, 0, canvas.width, canvas.height)), aspect);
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
  const [target, image, painting, ...lookalikes] = await Promise.all([
    download(piece.target).then((response) => response.arrayBuffer()),
    loadImage(piece.reference),
    piece.painting && loadImage(piece.painting),
    ...(piece.lookalikes ?? []).map(loadImage),
  ]);
  return {
    piece,
    // Lo que se dibuja. Casi siempre es la misma imagen que se reconoce.
    image: painting ?? image,
    target: readTarget(target),
    artworkGrid: readArtworkGrid(image),
    reference: readReference(image, piece.aspect),
    lookalikeGrids: lookalikes.map(readArtworkGrid),
  };
}

// Lo que flota delante del cuadro, visto muy de lado, se alejaba tanto que parecía suelto y descuadrado.
// Hasta unos 40 grados conserva toda su profundidad; de ahí a unos 66 se va pegando a la obra.
// `facing` es el coseno del ángulo: 1 de frente.
const depthFromSide = (facing) => 0.35 + 0.65 * THREE.MathUtils.smoothstep(Math.abs(facing), 0.4, 0.77);

// `videos` es un Map de id de pieza a su <video>, ya desbloqueado por el toque de la persona.
// `onStep(paso)`: "permission" al pedir la cámara y "preparing" cuando ya la hay.
// `onStatus(estado)` avisa cada cambio de lo que pasa frente a la cámara:
//   playing: ids de los cuadros animados; loading: reconocidos cuyo video todavía no llega;
//   together: ids de las colecciones que se ven juntas; failed: los que no cargaron; isDark: falta luz; isUnknown: se ve un cuadro parecido, sin animación.
// `onMoment(id, nombre, faltan, dura, cuantas)`: algo de esa obra está por sonar.
export function createMagicEngine({ container, pieces, collections = [], videos, onStep, onStatus, onVideoBlocked, onTouched, onMoment, onFailure }) {
  const video = createCameraVideo(container);
  const view = createCameraView(video);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.02, 200);
  let renderer;
  let finder;
  let focal = focalLength(TRACKING_SIZE, TRACKING_SIZE);
  const focalRange = FOCAL_RANGE.map((k) => k * focal);
  let shape = "";
  let disposed = false;
  let tracks = [];
  let groups = [];
  let sharpness;
  const people = createPeopleLayer(view.texture);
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
    if (!document.hidden && video.srcObject) video.play().catch(() => {});
    for (const { isPlaying, effect } of tracks) {
      if (isPlaying) effect[document.hidden ? "pause" : "play"]();
    }
  };

  function takeSnapshot() {
    const { canvas } = snapshot;
    canvas.width = SNAPSHOT_WIDTH;
    canvas.height = Math.round((view.canvas.height * SNAPSHOT_WIDTH) / view.canvas.width);
    snapshot.drawImage(view.canvas, 0, 0, canvas.width, canvas.height);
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
  function cameraProjector({ pose, piece }, width, height) {
    const [scaleX, scaleY] = [width / view.canvas.width, height / view.canvas.height].map(
      (scale) => (scale * Math.max(view.canvas.width, view.canvas.height)) / TRACKING_SIZE
    );
    const point = [0, 0, 0];
    return (u, v) => {
      project(pose, focal, u - 0.5, (0.5 - v) * piece.aspect, point);
      return { x: width / 2 + scaleX * point[0], y: height / 2 + scaleY * point[1] };
    };
  }

  // Lee la cámara justo donde el seguimiento dice que está la obra completa.
  function readCamera(track, image = takeSnapshot()) {
    return sampleGrid(image, cameraProjector(track, image.width, image.height), { skipGlare: true });
  }

  // Busca si alguien se puso delante de los cuadros animados.
  function checkCovers(now) {
    if (people.state === "unavailable") covers = [];
    if (now < nextCoverCheck || people.state === "unavailable") return;
    nextCoverCheck = now + COVER_CHECK_MS;
    const playing = tracks.filter((track) => track.isPlaying && track.isSeen);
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
      .filter((track) => track.isPlaying && track.isSeen)
      .map((track) => ({ cells: track.cells, area: track.area, project: cameraProjector(track, 1, 1) }));
  }

  // La cámara llena la pantalla y sobra por los lados o por arriba: qué parte se alcanza a ver.
  function fitScreen() {
    const { clientWidth: width, clientHeight: height } = container;
    const cover = Math.max(width / view.canvas.width, height / view.canvas.height);
    const [seenX, seenY] = [width / (view.canvas.width * cover), height / (view.canvas.height * cover)];
    view.setVisible(seenX, seenY);
    people.setVisible(seenX, seenY);
    const trackingHeight = (view.canvas.height * TRACKING_SIZE) / Math.max(view.canvas.width, view.canvas.height);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan((trackingHeight * seenY) / 2 / focal));
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    const size = `${width}x${height}`;
    if (size === shape) return;
    shape = size;
    renderer.setSize(width, height);
  }

  const activeCount = () => tracks.filter((track) => track.follower.isActive).length;

  // Busca cada cuadro en la imagen recién tomada y lo coloca ahí.
  function follow(frame, now) {
    let best = null;
    for (const track of tracks) {
      const { follower, group } = track;
      const wasActive = follower.isActive;
      const pose = follower.update(frame, focal, now);
      // Entre que se pierde y se reencuentra no se dibuja: una animación quieta en el aire se nota más.
      group.visible = pose !== null;
      track.isSeen = follower.result !== null;
      if (pose) {
        track.pose = pose;
        // Aquí la cámara mira hacia +z con `y` hacia abajo; en Three.js, al revés.
        const [a, b, c, d, e, f, g, h, i, x, y, z] = pose;
        const depth = depthFromSide(i);
        group.matrix.set(a, b, c * depth, x, -d, -e, -f * depth, -y, -g, -h, -i * depth, -z, 0, 0, 0, 1);
        group.matrixWorldNeedsUpdate = true;
      }
      if (track.isSeen) {
        if (!best || follower.result.count > best.count) best = follower.result;
        measure(track);
      } else {
        track.readings = [];
        if (wasActive && !follower.isActive && track.isPlaying) lose(track);
      }
    }
    if (best) focal = adjustFocal(focal, best, focalRange);
  }

  // Las obras del taller reciben el toque como un punto de la pintura: 0 a 1 desde abajo a la izquierda.
  function touchPainting({ x, y, width, height }) {
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2((x / width) * 2 - 1, 1 - (y / height) * 2), camera);
    const track = tracks.find(({ isPlaying, effect, group, piece }) => {
      if (!isPlaying || !group.visible || !effect.tocar) return false;
      const ray = raycaster.ray.clone().applyMatrix4(group.matrixWorld.clone().invert());
      const point = ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), new THREE.Vector3());
      return point && effect.tocar(point.x + 0.5, point.y / piece.aspect + 0.5);
    });
    if (!track) return;
    navigator.vibrate?.(10);
    onTouched(track.piece.id);
  }

  // Toques sobre la animación. `type` es "start", "move" o "end"; x, y van en pixeles de la pantalla.
  function touch(type, x, y) {
    if (!renderer) return;
    const { left, top, width, height } = container.getBoundingClientRect();
    const pointer = { x: x - left, y: y - top, radius: TOUCH_RADIUS, camera, width, height };
    if (type === "start") {
      touched = tracks.find((track) => track.isPlaying && track.group.visible && track.effect.touch?.(type, pointer)) ?? null;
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
      track.follower.stop();
      track.group.visible = false;
      track.ignoredUntil = performance.now() + IGNORE_MS;
      unknownUntil = performance.now() + UNKNOWN_NOTICE_MS;
      return;
    }

    if (area && !track.isMeasured) {
      track.isMeasured = true;
      track.area = snapArea(area, track.piece);
      track.effect.setArea(track.area);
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
    if (next.ratio !== sharpness.ratio) renderer.setPixelRatio(next.ratio);
    sharpness = next;
  }

  // Enciende lo que las obras de una colección hacen juntas y lo apaga en cuanto falta alguna.
  function updateGroups(now, seconds) {
    const playing = tracks.filter((track) => track.isPlaying && track.group.visible && track.effect.isReady());
    const complete = collectionsTogether(collections, playing.map((track) => track.piece.obra));
    for (const group of groups) {
      const { collection, bridge } = group;
      const isMember = (track) => collection.obras.includes(track.piece.obra);
      if (!complete.includes(collection)) group.since = null;
      else group.since ??= now;
      group.isOn = group.since !== null && now - group.since > TOGETHER_MS;
      for (const track of tracks.filter(isMember)) track.effect.setConjunto?.(group.isOn);
      const members = group.isOn ? playing.filter(isMember) : [];
      bridge?.update(seconds, members.map(({ group: { matrix }, piece }) => ({ matrix, aspect: piece.aspect })));
    }
  }

  async function start() {
    for (const pieceVideo of videos.values()) {
      // Pudo fallar en la precarga, antes de que existiera este motor.
      if (pieceVideo.error) pieceVideo.load();
      pieceVideo.addEventListener("error", handleVideoError);
    }

    const loaded = (
      await Promise.all(pieces.map((piece) => loadPiece(piece).catch((cause) => dropPiece(piece, cause))))
    ).filter(Boolean);
    // Si no cargó ninguna, dropPiece() ya avisó.
    if (disposed || loaded.length === 0) return;

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.domElement.style.position = "absolute";
    container.appendChild(renderer.domElement);
    // Un iPhone reporta 3; dibujar a 2 se ve igual y calienta mucho menos el teléfono.
    sharpness = { ratio: Math.min(window.devicePixelRatio, 2), frames: 0, slow: 0 };
    renderer.setPixelRatio(sharpness.ratio);

    tracks = loaded.map(({ piece, image, artworkGrid, lookalikeGrids, reference }) => {
      const effect = EFFECTS[piece.effect]({ piece, image, video: videos.get(piece.id), onVideoBlocked });
      effect.setArea(printedArea(piece));
      effect.object.visible = false;
      // El motor del taller avisa sus momentos fuertes para que suenen a tiempo.
      effect.alSuceso = (...moment) => onMoment(piece.id, ...moment);

      const group = new THREE.Group();
      group.matrixAutoUpdate = false;
      group.visible = false;
      group.add(effect.object);
      scene.add(group);
      return {
        piece, effect, group, artworkGrid, lookalikeGrids, follower: createFollower(reference),
        pose: null, isSeen: false, ignoredUntil: 0,
        readings: [], waiting: 0, isMeasured: false, isPlaying: false,
        area: printedArea(piece), light: null, cells: null, coveredAt: 0,
      };
    });

    groups = collections.map((collection) => {
      const { puente, duracion } = collection.animacion;
      const bridge = puente && (puente.tipo === "fugaz" ? createShootingStar(puente, duracion) : createBridgeEffect(puente));
      if (bridge) scene.add(bridge.object);
      return { collection, bridge, since: null, isOn: false };
    });

    scene.add(view.object, people.object);

    onStep("permission");
    await openCamera(video, { isCancelled: () => disposed });
    if (disposed) return;
    video.srcObject.getVideoTracks()[0].addEventListener("ended", () => onFailure({ name: "CameraEnded" }));

    onStep("preparing");
    // El tiempo límite empieza después del permiso: responderlo puede tardar lo que sea.
    let timeoutId;
    const timeout = new Promise((_, reject) => {
      timeoutId = setTimeout(() => reject(new Error("El seguimiento no terminó de iniciar")), START_TIMEOUT_MS);
    });
    finder = createPieceFinder({
      targets: mergeTargets(loaded.map(({ target }) => target)),
      getSearch() {
        if (document.hidden || activeCount() >= MAX_PIECES_AT_ONCE) return null;
        const now = performance.now();
        const wanted = tracks.flatMap(({ follower, piece, ignoredUntil }, index) =>
          follower.isActive || failed.has(piece.id) || now < ignoredUntil ? [] : [index]);
        return wanted.length > 0 ? { view, wanted, isPlaying: activeCount() > 0 } : null;
      },
      onFound(index, poseWith, frame, time) {
        if (!tracks[index].follower.isActive) tracks[index].follower.start(poseWith(focal), frame, focal, time);
      },
    });
    view.capture(performance.now());
    await Promise.race([finder.warmUp(view), timeout]).finally(() => clearTimeout(timeoutId));
    if (disposed) return;
    finder.run().catch(onFailure);

    document.addEventListener("visibilitychange", handleVisibility);

    let lastTurn = performance.now();
    let lastTime = lastTurn;
    renderer.setAnimationLoop(() => {
      const now = performance.now();
      adjustSharpness(now - lastTurn);
      lastTurn = now;
      const frame = view.capture(now);
      // Se dibuja al paso de la cámara: entre una imagen y otra el cuadro no cambia de lugar, y dibujar
      // de más le quitaba tiempo al seguimiento.
      if (!frame && now - lastTime < MAX_WAIT_MS) return;
      const seconds = (now - lastTime) / 1000;
      lastTime = now;
      if (frame) follow(frame, now);
      fitScreen();
      for (const { effect } of tracks) effect.update(seconds);
      updateGroups(now, seconds);
      checkCovers(now);
      people.update(now, seconds, view.canvas, covers, Boolean(onFrame));
      checkLight(now);
      reportStatus(now);
      renderer.render(scene, camera);
      onFrame?.(renderer.domElement);
    });
  }

  function dispose() {
    disposed = true;
    document.removeEventListener("visibilitychange", handleVisibility);
    for (const pieceVideo of videos.values()) {
      pieceVideo.removeEventListener("error", handleVideoError);
      pieceVideo.pause();
    }
    finder?.dispose();
    renderer?.setAnimationLoop(null);
    for (const { effect } of tracks) effect.dispose();
    for (const { bridge } of groups) bridge?.dispose();
    people.dispose();
    view.dispose();
    renderer?.dispose();
    renderer?.domElement.remove();
    closeCamera(video);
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
