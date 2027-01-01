'use client';

import { Suspense, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import CuadroEnSala from './CuadroEnSala';
import { FOV, cameraAt, hangFree, startView, turn, walk, zoom } from './recorrido';
import { EXTRAS, buildRoom } from './salaHorneada';
import { Vida } from './VidaEnPared';

const TAP = 8; // pixeles que puede temblar un dedo y seguir siendo un toque

/** Teléfonos con poca memoria o pocos núcleos: la misma sala, con la mitad de detalle en la luz. */
const isLean = () => matchMedia('(pointer: coarse)').matches && ((navigator.deviceMemory ?? 8) <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4);

function Room({ id, look, slow, onReady, onError, onBusy }) {
  const { gl, invalidate } = useThree();
  const [room, setRoom] = useState(null);
  const latest = useRef({});
  latest.current = { look, slow, onError };

  // Depende solo del cuarto. Con `onError` en la lista, cada cambio de medida volvía a bajar y armar la
  // sala completa: el cuadro se quedaba flotando en negro mientras tanto, o para siempre si fallaba.
  useEffect(() => {
    let alive = true;
    let made = null;
    let timer;
    const build = (left) => buildRoom(id, { gl, look: latest.current.look, light: isLean() }).then((next) => {
      if (!alive) { next.dispose(); return; }
      made = next;
      setRoom(next);
    }, (error) => {
      if (!alive) return;
      // Una señal que se corta un momento no debe sacar a nadie del cuarto.
      if (left) timer = setTimeout(() => build(left - 1), 900);
      else latest.current.onError(error);
    });
    build(2);
    return () => { alive = false; clearTimeout(timer); setRoom(null); made?.dispose(); };
  }, [id, gl]);
  // Si el teléfono se queda sin memoria gráfica, el lienzo se pone negro sin avisar.
  useEffect(() => {
    const lost = (e) => { e.preventDefault(); latest.current.onError(new Error('sin memoria gráfica'), true); };
    gl.domElement.addEventListener('webglcontextlost', lost);
    return () => gl.domElement.removeEventListener('webglcontextlost', lost);
  }, [gl]);
  useEffect(() => { if (room) { onReady(room.id); invalidate(); } }, [room, onReady, invalidate]);
  useEffect(() => {
    if (!room || room.id !== id || room.asked === look) return;
    onBusy(true);
    // Si no hay señal para bajar el tema, el cuarto se queda como estaba.
    room.wear(look).catch(() => { room.asked = room.look; }).then(() => { if (latest.current.look === look) onBusy(false); invalidate(); });
  }, [room, id, look, invalidate, onBusy]);
  useFrame(({ camera }, delta) => { if (room?.tick(Math.min(delta, 0.05), camera, latest.current.slow)) invalidate(); });
  return room && <primitive object={room.group} dispose={null} />;
}

/** Lleva la cámara a donde pide el cliente, con un poco de inercia, y escucha los dedos. */
function Walker({ view, solid, hang, frames, api, onTap, onDrag, onTouch }) {
  const { camera, gl, scene, invalidate } = useThree();
  const now = useRef(null);
  const calm = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const latest = useRef({});
  latest.current = { frames, onTap, onDrag, onTouch };

  const go = useCallback((next) => { view.current = next; invalidate(); }, [view, invalidate]);
  useImperativeHandle(api, () => ({
    zoom: (factor) => go(zoom(view.current, factor)),
    turn: (yaw, pitch) => go(turn(view.current, yaw, pitch)),
    walk: (ahead, side) => go(walk(view.current, ahead, side)),
    reset: (next) => go(next),
    // Un cuadro que creció no debe salirse de la vista: solo se aleja, sin perder el ángulo.
    widen: ({ x, y, d, fov }) => { if (d > view.current.d || fov > view.current.fov) go({ ...view.current, x, y, z: 0, d: Math.max(d, view.current.d), fov }); },
  }), [go, view]);

  useLayoutEffect(() => {
    // Llega caminando desde un paso atrás, para que se entienda que es un cuarto.
    now.current = calm ? { ...view.current } : { ...view.current, d: view.current.d + 1.1, yaw: view.current.yaw + 0.35 };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((_, delta) => {
    const v = now.current;
    const to = view.current;
    const k = calm ? 1 : 1 - Math.exp(-Math.min(delta, 0.05) * 11);
    let rest = 0;
    Object.keys(to).forEach((key) => {
      let diff = to[key] - v[key];
      if (key === 'yaw') diff = Math.atan2(Math.sin(diff), Math.cos(diff)); // por el lado corto
      v[key] += diff * k;
      rest += Math.abs(diff);
    });
    const at = cameraAt(v, solid, hang);
    camera.position.set(at.x, at.y, at.z);
    camera.lookAt(v.x, v.y, v.z);
    if (camera.fov !== v.fov) { camera.fov = v.fov; camera.updateProjectionMatrix(); }
    if (rest > 0.0015) invalidate();
  });

  useEffect(() => {
    const el = gl.domElement;
    const ray = new THREE.Raycaster();
    const fingers = new Map();
    let held = null; // cuadro bajo el dedo: { id, dx, dy }
    let travel = 0;
    let pair = null;

    const aim = (x, y) => {
      const box = el.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2), camera);
    };
    const wallAt = (x, y) => {
      aim(x, y);
      return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.03), new THREE.Vector3());
    };
    const frameAt = (x, y) => {
      aim(x, y);
      // Lo primero que toca el rayo: detrás de una lámpara no se agarra un cuadro.
      return ray.intersectObjects(scene.children, true)[0]?.object.userData.cuadro ?? null;
    };
    const pairOf = () => {
      const [a, b] = [...fingers.values()];
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) };
    };
    const metresPerPixel = () => (2 * Math.tan((view.current.fov * Math.PI) / 360) * Math.max(1.2, cameraAt(view.current).d)) / el.clientHeight;

    const down = (e) => {
      if (fingers.size >= 2) return;
      el.setPointerCapture?.(e.pointerId);
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, walk: e.button === 2 || e.shiftKey });
      if (fingers.size === 2) { pair = pairOf(); held = null; travel = TAP + 1; latest.current.onTouch(); return; }
      travel = 0;
      const id = frameAt(e.clientX, e.clientY);
      const frame = id && latest.current.frames.find((f) => f.id === id);
      const p = frame && wallAt(e.clientX, e.clientY);
      held = p ? { id, selected: frame.selected, dx: frame.x - p.x, dy: frame.y - p.y } : null;
    };
    const move = (e) => {
      const f = fingers.get(e.pointerId);
      if (!f) return;
      const dx = e.clientX - f.x;
      const dy = e.clientY - f.y;
      if (fingers.size === 1 && travel <= TAP) {
        travel = Math.max(travel, Math.hypot(dx, dy));
        if (travel <= TAP) return;
        latest.current.onTouch();
      }
      f.x = e.clientX; f.y = e.clientY;
      if (fingers.size === 2) {
        const next = pairOf();
        const scale = metresPerPixel();
        // Como arrastrar el piso: bajar los dedos acerca, llevarlos a la izquierda camina a la derecha.
        let v = walk(view.current, (next.y - pair.y) * scale * 1.5, (pair.x - next.x) * scale);
        if (Math.abs(next.gap - pair.gap) > 0.5) v = zoom(v, pair.gap / next.gap, wallAt(next.x, next.y));
        pair = next;
        go(v);
      } else if (held?.selected) {
        const p = wallAt(e.clientX, e.clientY);
        if (p) latest.current.onDrag(held.id, p.x + held.dx, p.y + held.dy);
        invalidate();
      } else if (f.walk) {
        const scale = metresPerPixel();
        go(walk(view.current, dy * scale * 1.5, -dx * scale));
      } else {
        go(turn(view.current, (-dx / el.clientWidth) * 2.6, (dy / el.clientHeight) * 1.6));
      }
    };
    const up = (e) => {
      if (!fingers.delete(e.pointerId)) return;
      if (e.type === 'pointerup' && travel <= TAP && !fingers.size) latest.current.onTap(held?.id ?? null);
      held = null;
      pair = null;
      travel = TAP + 1; // el dedo que queda sigue girando, ya no es un toque
    };
    const wheel = (e) => {
      e.preventDefault();
      latest.current.onTouch();
      go(zoom(view.current, Math.exp(THREE.MathUtils.clamp(e.deltaY, -80, 80) * (e.ctrlKey ? 0.008 : 0.0025)), wallAt(e.clientX, e.clientY)));
    };
    const menu = (e) => e.preventDefault();
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    el.addEventListener('contextmenu', menu);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
      el.removeEventListener('contextmenu', menu);
    };
  }, [gl, camera, scene, view, go, invalidate]);
  return null;
}

/** frames: [{ id, art, x, y, width, height, selected }] en metros. */
export default function SalaRecorrible({ room, frames, api, onSelect, onMove, onTouch, onReady, onError, onBusy, look, vida }) {
  const extra = EXTRAS[room.id];
  const start = useCallback(() => {
    const left = Math.min(...frames.map((f) => f.x - f.width / 2));
    const right = Math.max(...frames.map((f) => f.x + f.width / 2));
    const top = Math.max(...frames.map((f) => f.y + f.height / 2));
    return { ...startView({ width: right - left, height: top * 2, focus: extra.focus, aspect: window.innerWidth / window.innerHeight, close: frames.length === 1 && Boolean(frames[0].piece.ar) }), x: (left + right) / 2 };
  }, [frames, extra]);
  const [slow, setSlow] = useState(false);
  const onSlow = useCallback(() => setSlow(true), []);
  const view = useRef(null);
  view.current ??= start();
  const walker = useRef(null);
  useImperativeHandle(api, () => ({
    zoom: (f) => walker.current?.zoom(f),
    turn: (a, b) => walker.current?.turn(a, b),
    walk: (a, b) => walker.current?.walk(a, b),
    reset: () => walker.current?.reset(start()),
    widen: () => walker.current?.widen(start()),
  }), [start]);
  // Otro cuarto, otros muebles: la cámara vuelve a su lugar para no quedar dentro de uno.
  const shown = useRef(room.id);
  useEffect(() => {
    if (shown.current === room.id) return;
    shown.current = room.id;
    walker.current?.reset(start());
  }, [room.id, start]);
  const drag = (id, x, y) => {
    const f = frames.find((o) => o.id === id);
    const at = hangFree({ ...f, x, y }, frames.filter((o) => o.id !== id));
    if (at) onMove(id, at);
  };

  return (
    <Canvas
      frameloop="demand" dpr={[1, 2]}
      gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: look.exposure, powerPreference: 'high-performance' }}
      camera={{ fov: FOV, near: 0.04, far: 18 }}
      style={{ touchAction: 'none' }}
    >
      <Room id={room.id} look={look} slow={slow} onReady={onReady} onError={onError} onBusy={onBusy} />
      {/* Cada cuadro espera su imagen por su cuenta: si cambia una, no parpadea todo el cuarto */}
      {frames.map((f) => <Suspense key={f.id} fallback={null}><CuadroEnSala {...f} light={look.arte} /></Suspense>)}
      <Vida frames={frames} {...vida} onSlow={onSlow} />
      <Walker view={view} solid={extra.solid} hang={extra.hang} frames={frames} api={walker} onTap={onSelect} onDrag={drag} onTouch={onTouch} />
    </Canvas>
  );
}
