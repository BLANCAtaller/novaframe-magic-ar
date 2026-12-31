// Se carga aparte, con import(): three y el motor pesan demasiado para la primera carga.
import * as THREE from 'three';
import { ESPACIAL, ESTATUA, GEISHA, GRAN_OLA, LLAMADA, NOCHE_ESTRELLADA, NUBES_ROSAS, RODANO, TERRAZA, WORMHOLE } from '@/lib/magic/taller/aprobadas';
import { AMBITION, CYBERPUNK, JUEGO_MONEY, MATIAS, MICKEY, MONEY, PATO, ROJO_JAPON } from '@/lib/magic/taller/aprobadas-bazar';
import { crearJuntos } from '@/lib/magic/taller/juntos';
import { crearEfecto } from '@/lib/magic/taller/motor';
import { QUIETA, limpiarAnimacion } from '@/lib/magic/taller/tipos';
import { GAMES, layoutOf } from '@/data/colecciones';
import { dimensionsOf, defaultSize } from '@/data/catalog';
import { MARGIN } from '@/data/vivas';
import { MATIAS_VERDE, NOCHES } from './animaciones-taller';

// Animaciones aprobadas en el taller, sin cambios. Las piezas impresas usan la imagen completa con la que se
// animaron: la de la tienda está recortada a la medida impresa y movería las zonas.
// `yaw`: hasta dónde se gira. En estas la figura se levanta mucho y vista muy de lado se deforma.
const ANIMATIONS = {
  'la-noche-estrellada': { animation: NOCHE_ESTRELLADA },
  'la-gran-ola': { animation: GRAN_OLA },
  'noche-sobre-el-rodano': { animation: RODANO },
  'terraza-de-cafe': { animation: TERRAZA },
  'astronauta-nubes-rosas': { animation: NUBES_ROSAS, image: '/images/animadas/astronauta-nubes-rosas.webp' },
  'astronauta-wormhole': { animation: WORMHOLE, image: '/images/animadas/astronauta-wormhole.webp', yaw: 0.85 },
  'astronauta-espacial': { animation: ESPACIAL, image: '/images/animadas/astronauta-espacial.webp', yaw: 0.62 },
  'geisha-pop-art': { animation: GEISHA, image: '/images/animadas/geisha-pop-art.webp', yaw: 0.85 },
  'estatua-bubblegum': { animation: ESTATUA, image: '/images/animadas/estatua-bubblegum.webp', yaw: 0.62 },
  'cyberpunk-rojo': { animation: CYBERPUNK, image: '/images/animadas/cyberpunk-rojo.webp', yaw: 0.85 },
  'mickey-money': { animation: MONEY, image: '/images/animadas/mickey-money.webp', yaw: 0.7 },
  'pato-millonario': { animation: PATO, image: '/images/animadas/pato-millonario.webp', yaw: 0.7 },
  ambition: { animation: AMBITION, image: '/images/animadas/ambition.webp', yaw: 0.7 },
  'mickey-grafiti': { animation: MICKEY, image: '/images/animadas/mickey-grafiti.webp', yaw: 0.7 },
  'llamada-al-cielo': { animation: LLAMADA, image: '/images/animadas/llamada-al-cielo.webp', yaw: 0.85 },
  'matias-rosa': { animation: MATIAS, image: '/images/animadas/matias-rosa.webp', yaw: 0.7 },
  'matias-banera': { animation: MATIAS_VERDE, image: '/images/animadas/matias-banera.webp', yaw: 0.85 },
  // Alicia se mueve con su video, igual que en la cámara: 4 px corrido a la derecha y con barras negras arriba y abajo.
  'alicia-lego': {
    animation: { superficie: 'bloques', relieve: 35, movimiento: 20, sonido: 'mecanico', volumen: 90, capas: [{ id: 'sueltas', tipo: 'bloques', nombre: 'Piezas sueltas', params: { cantidad: 60, alcance: 50 } }] },
    image: '/images/animadas/alicia-lego.webp', // de aquí salen los colores de las piezas sueltas
    video: { src: '/video/obras/alicia-lego.mp4', aspect: 2730 / 1536, videoFrame: { x: 4 / 720, y: 0, width: 1, height: 1 }, videoVisibleRange: [0.01, 0.99] },
    yaw: 0.85,
  },
};

// Lo que pasa cuando un juego se ve completo. Va encima de la animación de cada obra.
const JOINT = { 'rojo-japon': ROJO_JAPON, money: JUEGO_MONEY, 'van-gogh': NOCHES };

const FOV = 30;
const DEPTH = 0.026; // canto del bastidor, en anchos de obra
const LIMIT = { yaw: 1.2, up: 0.7, down: -0.3 }; // los mismos del visor del taller
const RETURN_MS = 7000;
const SLOW_MS = 26;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export const canAnimate = (slug) => Object.hasOwn(ANIMATIONS, slug);

const cleanOf = (slug) => limpiarAnimacion({ duracion: 12, ...ANIMATIONS[slug].animation });

/** Baja lo que lleva una obra, para que al pasar a ella no se espere. */
export const warm = (slug) => { if (ANIMATIONS[slug]?.image) loadImage(ANIMATIONS[slug].image).catch(() => {}); };

/** El elemento de video ya con su primer cuadro. Sin sonido: así el navegador lo deja arrancar solo. */
function loadVideo(src) {
  const video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto', src });
  return new Promise((resolve, reject) => {
    video.onloadeddata = () => resolve(video);
    video.onerror = () => reject(new Error('video'));
    // En iPhone, load() no baja imagen hasta que se reproduce. tick() la detiene si está en pausa.
    video.play().catch(() => {});
  });
}

// Igual que al imprimir: la imagen llena su cuadro y se recorta lo que sobra.
function cropOf(image, { width, height }) {
  const own = image.naturalHeight / image.naturalWidth;
  const print = height / width;
  const w = Math.min(1, own / print);
  const h = Math.min(1, print / own);
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
}

/** Arma un juego con el mismo código del taller: cada obra con su animación y encima lo que las une. */
async function buildGame(id) {
  const game = GAMES.find((g) => g.id === id);
  const { aspect, places } = layoutOf(game);
  const images = await Promise.all(game.pieces.map((piece) => loadImage(ANIMATIONS[piece.slug].image ?? piece.image)));
  const crops = images.map((image, i) => cropOf(image, dimensionsOf(game.pieces[i], defaultSize(game.pieces[i]))));
  // Lo que cruza de un cuadro a otro necesita verlos en una sola imagen; no se dibuja, así que basta chica.
  const wall = Object.assign(document.createElement('canvas'), { width: 1024, height: Math.round(1024 * aspect) });
  const paint = wall.getContext('2d');
  images.forEach((image, i) => {
    const { naturalWidth: w, naturalHeight: h } = image;
    const c = crops[i];
    const p = places[i];
    paint.drawImage(image, c.x * w, c.y * h, c.w * w, c.h * h, p.x * wall.width, (1 - p.y - p.h) * wall.height, p.w * wall.width, p.h * wall.height);
  });
  const joint = JOINT[id];
  // La entrada del juego manda sobre la de cada obra, para que empiecen a la vez.
  const lead = joint.entrada === QUIETA.entrada ? {} : { entrada: joint.entrada };
  return {
    aspect,
    places,
    animation: joint,
    effect: crearJuntos({
      aspect,
      imagen: wall,
      animacion: limpiarAnimacion({ ...QUIETA, duracion: joint.duracion, capas: joint.capas }),
      partes: images.map((image, i) => ({ imagen: image, animacion: limpiarAnimacion({ ...cleanOf(game.pieces[i].slug), ...lead }), lugar: places[i], recorte: crops[i] })),
    }),
  };
}

const WHOLE = [{ x: 0, y: 0, w: 1, h: 1 }];

async function buildWork(slug, fallbackImage) {
  const { image: own, video: clip } = ANIMATIONS[slug];
  const animation = cleanOf(slug);
  const [image, video] = await Promise.all([loadImage(own ?? fallbackImage), clip && loadVideo(clip.src)]);
  if (video) return { aspect: clip.aspect, places: WHOLE, animation, video, effect: crearEfecto({ piece: clip, image, video, animacion: animation }) };
  const aspect = image.naturalHeight / image.naturalWidth;
  return { aspect, places: WHOLE, animation, effect: crearEfecto({ piece: { aspect }, image, animacion: animation }) };
}

async function loadImage(src) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

/** Una sola escena para todas las obras: los teléfonos permiten pocos lienzos WebGL a la vez. */
export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // el motor ya entrega el color final
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.01, 60);
  // El bastidor de cada cuadro: uno solo, o uno por obra del juego.
  const board = new THREE.BoxGeometry(1, 1, DEPTH);
  const wood = new THREE.MeshBasicMaterial({ color: 0x24272d });
  const body = new THREE.Group();

  let effect = null;
  let aspect = 1; // alto entre ancho
  let box = null;
  let ratio = Math.min(2, window.devicePixelRatio);
  let light = false;
  let maxYaw = LIMIT.yaw;
  let sway = 1; // un juego ancho se mece menos, para que no se salga la orilla cercana
  let video = null;
  let onEvent = null;
  const view = { zoom: 1, x: 0, y: 0 };
  let request = 0;
  let compiling = null; // three revisa los materiales mientras compila: soltarlos antes lo hace fallar
  const afterCompiling = (free) => { if (compiling) compiling.then(free); else free(); };
  let current = null; // la animación que se ve
  let clock = 0;
  let slow = 0;
  let touchedAt = -Infinity;
  const goal = { yaw: -0.26, pitch: 0 };
  const now = { ...goal };

  const frame = () => {
    if (!box || !effect) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(box.width, box.height, false);
    camera.aspect = box.width / box.height;
    // La obra debe medir lo mismo que su imagen quieta, para que no brinque al cobrar vida.
    // Un juego es muy ancho para su alto: tan de cerca, sus orillas se deformarían.
    const distance = ((Math.max(aspect, body.children.length > 1 ? 1 : 0) * MARGIN) / 2) / Math.tan((FOV * Math.PI) / 360);
    camera.fov = (2 * Math.atan(box.height / box.art / 2 / distance) * 180) / Math.PI;
    camera.userData.distance = distance;
    camera.zoom = view.zoom;
    // Dónde queda la obra dentro del lienzo cuando no va al centro, más lo que la persona la haya corrido.
    const x = (box.x ?? 0) + view.x;
    const y = (box.y ?? 0) + view.y;
    if (x || y) camera.setViewOffset(box.width, box.height, -x, -y, box.width, box.height); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  };

  const draw = () => {
    const { distance } = camera.userData;
    camera.position.set(Math.sin(now.yaw) * Math.cos(now.pitch) * distance, Math.sin(now.pitch) * distance, Math.cos(now.yaw) * Math.cos(now.pitch) * distance);
    camera.lookAt(0, 0, 0);
    // De lado se aplana lo que flota, igual que en la cámara.
    if (effect) effect.object.scale.z = 1 - 0.35 * clamp((Math.abs(now.yaw) - 0.35) / 0.5, 0, 1);
    renderer.render(scene, camera);
  };

  const clear = () => {
    if (!effect) return;
    scene.remove(effect.object, body);
    afterCompiling(effect.dispose.bind(effect));
    effect = null;
    video?.pause();
    video?.removeAttribute('src');
    video = null;
  };

  return {
    /** Prepara otra obra, o un juego con `game`. Devuelve false si mientras tanto se pidió una distinta. */
    async show(slug, fallbackImage, game) {
      const id = ++request;
      const next = game ? await buildGame(game) : await buildWork(slug, fallbackImage);
      if (id !== request) { next.effect.dispose(); next.video?.pause(); return false; }
      clear();
      const { animation, places } = next;
      maxYaw = game ? 0.6 : ANIMATIONS[slug].yaw ?? LIMIT.yaw;
      sway = Math.min(1, 1.3 * next.aspect);
      Object.assign(view, { zoom: 1, x: 0, y: 0 });
      goal.yaw = clamp(goal.yaw, -maxYaw, maxYaw);
      now.yaw = clamp(now.yaw, -maxYaw, maxYaw);
      aspect = next.aspect;
      effect = next.effect;
      video = next.video ?? null;
      current = animation;
      effect.alSuceso = (...event) => onEvent?.(...event);
      if (light) effect.setCalidad('ligera');
      effect.play();
      // La entrada ya ocurrió: la obra está a la vista. Se adelanta para seguir donde está la imagen quieta.
      const entrance = animation.entrada === 'pintar' ? 6.2 : 2;
      for (let t = 0; t < entrance; t += 0.1) effect.update(0.1);
      effect.tiempo = 0.01;
      body.clear();
      for (const p of places) {
        const mesh = new THREE.Mesh(board, wood);
        mesh.scale.set(p.w, p.h * aspect, 1);
        mesh.position.set(p.x + p.w / 2 - 0.5, (p.y + p.h / 2 - 0.5) * aspect, -DEPTH / 2 - 0.006);
        body.add(mesh);
      }
      scene.add(body, effect.object);
      frame();
      // Compilar sin detener la página: si no, el primer giro se traba.
      const pending = Promise.allSettled([compiling, renderer.compileAsync(scene, camera)]);
      compiling = pending;
      await pending;
      if (compiling === pending) compiling = null;
      if (id !== request) return false;
      draw();
      return true;
    },
    /** `width` y `height`: el lienzo; `art`: el ancho de la obra quieta; `x` y `y`: cuánto se aparta del centro. Todo en px. */
    resize(next) { box = next; frame(); if (effect) draw(); },
    turn(dx, dy) {
      goal.yaw = clamp(goal.yaw - dx * 0.007, -maxYaw, maxYaw);
      goal.pitch = clamp(goal.pitch + dy * 0.005, LIMIT.down, LIMIT.up);
      touchedAt = performance.now();
    },
    /** Acercar con dos dedos o con la rueda, y correr la obra ya de cerca. */
    zoom(factor, dx = 0, dy = 0) {
      view.zoom = clamp(view.zoom * factor, 1, 4);
      const reach = view.zoom - 1;
      view.x = clamp(view.x + dx, -box.width * 0.5 * reach, box.width * 0.5 * reach);
      view.y = clamp(view.y + dy, -box.height * 0.5 * reach, box.height * 0.5 * reach);
      touchedAt = performance.now();
      frame();
      draw();
    },
    /** Para el sonido: qué suena, su video si lo trae y los golpes de la animación. */
    get sound() { return { animation: current, video }; },
    set onEvent(fn) { onEvent = fn; },
    /** Un cuadro. `playing` mueve la animación; el giro responde aunque esté en pausa. */
    tick(time, playing) {
      if (!effect || !box) return;
      const ms = clock ? time - clock : 16;
      clock = time;
      const seconds = Math.min(0.05, ms / 1000);
      if (video && video.paused === playing && !(playing && video.ended)) { if (playing) video.play().catch(() => {}); else video.pause(); }
      // De cerca se queda donde la persona la dejó.
      const swaying = playing && view.zoom < 1.1 && time - touchedAt > RETURN_MS;
      // En pausa y ya quieto no se gasta batería en dibujar lo mismo.
      if (!playing && Math.hypot(goal.yaw - now.yaw, goal.pitch - now.pitch) < 0.0005) return;
      if (swaying) {
        goal.yaw = 0.5 * sway * Math.sin(time * 0.00042 - 0.55);
        goal.pitch = 0.05 * Math.sin(time * 0.0003);
      }
      const ease = 1 - Math.exp(-seconds * (swaying ? 1.6 : 14));
      now.yaw += (goal.yaw - now.yaw) * ease;
      now.pitch += (goal.pitch - now.pitch) * ease;
      if (playing) effect.update(seconds);
      draw();
      // En un teléfono que no alcanza se baja primero la nitidez y luego las copias.
      slow = ms > SLOW_MS && ms < 200 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 24) {
        slow = 0;
        if (ratio > 1) { ratio = Math.max(1, ratio - 0.35); frame(); }
        else if (!light) { light = true; effect.setCalidad('ligera'); }
        else if (ratio > 0.75) { ratio = 0.75; frame(); }
      }
    },
    rest() { clock = 0; slow = 0; },
    dispose() {
      request += 1;
      clear();
      afterCompiling(() => {
        board.dispose();
        wood.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
      });
    },
    // Para las pruebas: hacia dónde mira y con qué calidad.
    get state() { return { zoom: view.zoom, yaw: now.yaw, pitch: now.pitch, ratio, light }; },
  };
}
