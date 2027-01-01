// Se carga aparte, con import(): three y el motor pesan demasiado para la primera carga.
import * as THREE from 'three';
import { MARGIN } from '@/data/vivas';
import { buildGame, buildWork, settle, syncVideo, yawOf } from './animadas';
import { breathe, rehearse } from './porPartes';

const FOV = 30;
const DEPTH = 0.026; // canto del bastidor, en anchos de obra
const LIMIT = { yaw: 1.2, up: 0.7, down: -0.3 }; // los mismos del visor del taller
const RETURN_MS = 7000;
const SLOW_MS = 26;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

/** El lienzo es transparente. Un brillo que suma luz también sumaba opacidad, y dejaba cuadros negros sobre el
 *  color de la página (se veían detrás de las linternas de Rojo Japón). Así suma la luz y deja la opacidad igual. */
function clearGlow(object) {
  object.traverse((o) => {
    for (const m of [o.material].flat()) {
      if (m?.blending !== THREE.AdditiveBlending) continue;
      Object.assign(m, {
        blending: THREE.CustomBlending, blendSrc: m.premultipliedAlpha ? THREE.OneFactor : THREE.SrcAlphaFactor, blendDst: THREE.OneFactor,
        blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      });
    }
  });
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
      maxYaw = game ? 0.6 : yawOf(slug);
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
      settle(effect, animation);
      clearGlow(effect.object);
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
      const pending = Promise.allSettled([compiling, renderer.compileAsync(scene, camera)]).then(async () => {
        if (id !== request) return;
        const step = rehearse(renderer, next.effect.object);
        while (id === request && step()) await breathe();
      });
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
      syncVideo(video, playing);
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
        else if (!light) { light = true; effect.setCalidad('ligera'); clearGlow(effect.object); }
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
