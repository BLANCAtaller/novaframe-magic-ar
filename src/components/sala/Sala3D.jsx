'use client';

import { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { Loader2, Minus, Plus, X } from 'lucide-react';
import { useT } from '@/contexts/LanguageContext';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildRoom, FLOOR, isModeled } from './habitaciones';
import { DEPTH_CM, FOCAL, layoutRow, wallToPhoto } from './rooms';

const M = 0.01; // la escena está en metros y el catálogo en centímetros
const FOV = 35;
const TURN = 0.6; // tope de giro: más allá se nota que la sala es una foto

class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Sala modelada. Las sombras se calculan una vez y no en cada cuadro de animación: nada se
 *  mueve, solo la cámara, y así gira fluido en el celular. */
function ModeledRoom({ room, row }) {
  const { gl, scene, invalidate } = useThree();
  const built = useMemo(() => buildRoom(room.id), [room.id]);
  useEffect(() => () => built.dispose(), [built]);

  useEffect(() => {
    // Reflejos suaves para el metal, la cerámica y el piso pulido.
    const pmrem = new THREE.PMREMGenerator(gl);
    const studio = new RoomEnvironment();
    const env = pmrem.fromScene(studio, 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.3;
    scene.background = new THREE.Color(built.back);
    invalidate();
    return () => { scene.environment = null; scene.background = null; env.dispose(); studio.dispose(); pmrem.dispose(); };
  }, [gl, scene, built, invalidate]);

  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    invalidate();
    return () => { gl.shadowMap.autoUpdate = true; };
  }, [gl, built, row, invalidate]);

  const { sun } = built;
  return (
    <>
      <primitive object={built.group} />
      <directionalLight
        color={sun.color} intensity={sun.power} position={sun.at} castShadow
        shadow-mapSize={[2048, 2048]} shadow-radius={5} shadow-bias={-0.0003} shadow-normalBias={0.012}
      >
        <orthographicCamera attach="shadow-camera" args={[-2.7, 2.7, 2.3, -2.3, 0.1, 9]} />
      </directionalLight>
    </>
  );
}

/** El muro es la misma foto, "planchada" punto por punto: en la oficina la perspectiva se
 *  corrige con las UV, así los cuadros siguen a la misma escala que en la vista inicial. */
function Wall({ room }) {
  const photo = useTexture(room.photo);
  useEffect(() => () => { if (room.photo.startsWith('blob:')) useTexture.clear(room.photo); }, [room.photo]);
  const geometry = useMemo(() => {
    const k = room.pxPerCm;
    // De frente se usa la foto completa; en ángulo, solo el tramo de muro que existe.
    // De más a cada lado, para que al girar no se vea el vacío: ahí la foto se repite en espejo.
    const x0 = room.turn ? -150 : -(room.center.x + 512) / k;
    const x1 = room.turn ? 135 : (1536 - room.center.x) / k;
    const y1 = room.turn ? 85 : (room.center.y + 300) / k;
    const y0 = room.turn ? -72 : -(1324 - room.center.y) / k;
    const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0, room.turn ? 48 : 1, room.turn ? 24 : 1);
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const p = wallToPhoto(room, pos.getX(i), pos.getY(i));
      g.attributes.uv.setXY(i, p.x, 1 - p.y);
    }
    g.scale(M, M, M);
    return g;
  }, [room]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useMemo(() => { photo.colorSpace = THREE.SRGBColorSpace; photo.anisotropy = 8; photo.wrapS = photo.wrapT = THREE.MirroredRepeatWrapping; }, [photo]);

  return (
    <>
      <mesh geometry={geometry}><meshBasicMaterial map={photo} /></mesh>
      {/* La foto ya trae su luz; esta capa solo recibe la sombra de los cuadros */}
      <mesh position-z={0.001} receiveShadow>
        <planeGeometry args={[4, 3]} />
        <shadowMaterial transparent opacity={0.6} />
      </mesh>
    </>
  );
}

function useGlow() {
  const glow = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,.55)');
    g.addColorStop(0.55, 'rgba(255,255,255,.14)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  useEffect(() => () => glow.dispose(), [glow]);
  return glow;
}

/** Bastidor con los cantos en espejo (idea y recorte vienen de WallProjector). */
function CanvasFrame({ item, glow, modeled }) {
  const art = useTexture(item.piece.image);
  const w = item.width * M;
  const h = item.height * M;
  const d = DEPTH_CM * M;

  const materials = useMemo(() => {
    const crop = (rx, ry, ox, oy) => {
      const tex = art.clone();
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
      tex.repeat.set(rx, ry);
      tex.offset.set(ox, oy);
      return tex;
    };
    const mat = (map, color) => new THREE.MeshStandardMaterial({ map, color, roughness: 0.75, metalness: 0 });
    // Medio punto porcentual de recorte tapa la línea clara que dejan algunas orillas.
    const face = crop(0.99, 0.99, 0.005, 0.005);
    // En la sala modelada la luz es cálida y cambiaría los colores de la obra: el frente va tal cual.
    const front = modeled ? new THREE.MeshBasicMaterial({ map: face, color: '#f4f4f4', toneMapped: false }) : mat(face, '#ffffff');
    return [
      mat(crop(d / w, 1, 1, 0), '#bbbbbb'), // derecha
      mat(crop(d / w, 1, -d / w, 0), '#bbbbbb'), // izquierda
      mat(crop(1, d / h, 0, 1), '#dddddd'), // arriba
      mat(crop(1, d / h, 0, -d / h), '#999999'), // abajo
      front,
      new THREE.MeshStandardMaterial({ color: '#2a221a' }),
    ];
  }, [art, w, h, d, modeled]);
  useEffect(() => () => materials.forEach((m) => { m.map?.dispose(); m.dispose(); }), [materials]);

  // La foto del cliente crea una dirección nueva en cada recorte: sin esto se acumulan en memoria.
  const url = item.piece.image;
  useEffect(() => () => {
    if (!url.startsWith('blob:')) return;
    useTexture.clear(url);
    art.dispose();
  }, [url, art]);

  return (
    <group position-x={item.x * M}>
      {glow && (
        <mesh position-z={0.002} scale={[w + 0.6, h + 0.6, 1]}>
          <planeGeometry />
          <meshBasicMaterial map={glow} color={item.piece.accent} transparent opacity={0.6} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      )}
      <mesh position-z={d / 2 + 0.003} material={materials} castShadow>
        <boxGeometry args={[w, h, d]} />
      </mesh>
    </group>
  );
}

/** Entra desde el punto donde se tomó la foto hasta quedar cerca de los cuadros. */
function Approach({ room, row, modeled }) {
  const { camera, size, invalidate } = useThree();
  const controls = useThree((s) => s.controls);
  const progress = useRef(0);
  const calm = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  const { near, from, y } = useMemo(() => {
    if (modeled) {
      const view = modeledView(row, size.width / size.height);
      return { near: view.distance, from: view.distance * 1.35, y: view.y };
    }
    const from = (FOCAL / room.pxPerCm) * M;
    const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const byHeight = (row.height * M * 1.35) / 2 / half;
    const byWidth = (row.width * M * 1.3) / 2 / half / (size.width / size.height);
    return { near: Math.min(from, Math.max(byHeight, byWidth) + DEPTH_CM * M), from, y: 0 };
  }, [row, size, room, modeled]);

  useEffect(() => { progress.current = 0; invalidate(); }, [near, invalidate]);
  useFrame((_, delta) => {
    if (!controls) return;
    if (progress.current >= 1) {
      if (!modeled) return;
      // Al acercarse, la mira sube del centro del cuarto a los cuadros: si no, se acercaría al hueco del muro.
      const shift = y * THREE.MathUtils.smoothstep(controls.getDistance(), 1.1, near * 0.95) - controls.target.y;
      if (Math.abs(shift) < 0.0005) return;
      controls.target.y += shift;
      camera.position.y += shift;
      controls.update();
      return;
    }
    progress.current = calm ? 1 : Math.min(1, progress.current + Math.min(delta, 0.05) / 1.1);
    // Alejarse más enseñaría dónde termina la foto.
    controls.maxDistance = progress.current === 1 ? Math.min(from, near * (modeled ? 1.12 : 1.3)) : from;
    controls.target.set(0, y, 0);
    const e = 1 - (1 - progress.current) ** 3;
    // Llega un poco de lado: de frente el volumen del bastidor no se nota.
    const angle = (modeled ? -0.3 : -0.42) * e;
    const distance = THREE.MathUtils.lerp(from, near, e);
    camera.position.set(Math.sin(angle) * distance, y + (modeled ? 0.2 : 0.04) * e, Math.cos(angle) * distance);
    controls.update();
    invalidate();
  });
  return null;
}

/** Si el celular no alcanza a dibujar fluido mientras se gira, baja la nitidez una sola vez.
 *  Solo mide cuadros seguidos: entre un toque y otro la escena está quieta a propósito. */
function KeepSmooth() {
  const setDpr = useThree((s) => s.setDpr);
  const slow = useRef({ frames: 0, time: 0, done: false });
  useFrame((_, delta) => {
    const m = slow.current;
    if (m.done || delta > 0.25) return;
    m.frames += 1; m.time += delta;
    if (m.frames < 24) return;
    if (m.time / m.frames > 0.03) { m.done = true; setDpr(1); }
    m.frames = 0; m.time = 0;
  });
  return null;
}

/** En la sala modelada llega a donde se ven los cuadros junto con el mueble: eso es lo que
 *  dice si la medida le queda. Con el botón de acercar se ve la obra de cerca. */
const FURNITURE = 2.2;
function modeledView(row, aspect) {
  const top = (row.height * M) / 2 + 0.16;
  const bottom = FLOOR - 0.02;
  const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const wide = Math.max(row.width * M + 0.3, aspect < 1 ? FURNITURE * 0.82 : FURNITURE);
  const distance = Math.max((top - bottom) / 2 / half, wide / 2 / half / aspect);
  return { distance: Math.min(distance, 6.2), y: (top + bottom) / 2 };
}

export default function Sala3D({ items, room, onClose, onError }) {
  const t = useT();
  const box = useRef(null);
  const controls = useRef(null);
  const [ready, setReady] = useState(false);
  const row = useMemo(() => layoutRow(items), [items]);
  const modeled = isModeled(room);

  useEffect(() => {
    const el = box.current;
    el.focus({ preventScroll: true });
    // La rueda es de la página: si el 3D se la queda, el cliente ya no puede bajar.
    // El gesto de pellizco del touchpad llega con ctrlKey y ese sí acerca.
    const wheel = (e) => { if (!e.ctrlKey) e.stopPropagation(); };
    el.addEventListener('wheel', wheel, { capture: true });
    return () => el.removeEventListener('wheel', wheel, { capture: true });
  }, []);

  const zoom = (factor) => {
    const c = controls.current;
    if (!c) return;
    const camera = c.object;
    const distance = THREE.MathUtils.clamp(camera.position.distanceTo(c.target) * factor, c.minDistance, c.maxDistance);
    camera.position.sub(c.target).setLength(distance).add(c.target);
    c.update();
  };
  const turn = (step) => {
    const c = controls.current;
    if (!c) return;
    const spherical = new THREE.Spherical().setFromVector3(c.object.position.clone().sub(c.target));
    spherical.theta = THREE.MathUtils.clamp(spherical.theta + step, -TURN, TURN);
    c.object.position.setFromSpherical(spherical).add(c.target);
    c.update();
  };
  // Sin limpiar, la imagen que falló por mala señal queda en memoria como error y reintentar no sirve.
  const fail = () => {
    useTexture.clear([room.photo, ...items.map((i) => i.piece.image)]);
    onError();
  };

  const onKeyDown = (e) => {
    const action = {
      ArrowLeft: () => turn(-0.12), ArrowRight: () => turn(0.12),
      '+': () => zoom(0.85), '-': () => zoom(1.18), Escape: onClose,
    }[e.key];
    if (!action) return;
    e.preventDefault();
    action();
  };

  const round = 'grid h-11 w-11 place-items-center rounded-full border border-white/25 bg-black/75 text-white transition-colors hover:border-neon-blue hover:text-neon-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-blue';
  const back = (room.pxPerCm ? FOCAL / room.pxPerCm : 400) * M;

  // `!pan-y`: OrbitControls pone touch-action: none en línea y el dedo dejaría de mover la página.
  return (
    <div
      ref={box}
      tabIndex={0}
      onKeyDown={onKeyDown}
      role="application"
      aria-label={t('Sala en 3D. Flechas para girar, más y menos para acercar, Escape para salir.', '3D room. Arrows to turn, plus and minus to zoom, Escape to exit.')}
      className="absolute inset-0 z-20 [&_*]:![touch-action:pan-y] cursor-grab bg-black outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neon-blue active:cursor-grabbing"
    >
      <Boundary onError={fail}>
        <Canvas
          key={modeled ? 'modelada' : 'foto'}
          flat={!modeled}
          shadows={modeled ? 'percentage' : true}
          frameloop="demand"
          dpr={[1, 1.75]}
          camera={{ position: [0, 0, back], fov: FOV, near: 0.05, far: 20 }}
        >
          {!modeled && (
            <>
              <ambientLight intensity={1.9} />
              <directionalLight
                position={[-room.shadow.x * 0.22, room.shadow.y * 0.2, 2]}
                intensity={1.7} castShadow
                shadow-mapSize={[1024, 1024]} shadow-radius={6} shadow-bias={-0.0004}
              >
                <orthographicCamera attach="shadow-camera" args={[-1.6, 1.6, 1.2, -1.2, 0.1, 6]} />
              </directionalLight>
            </>
          )}
          <Suspense fallback={null}>
            <Scene room={room} row={row} modeled={modeled} onReady={() => setReady(true)} />
          </Suspense>
          <OrbitControls
            ref={controls} makeDefault enablePan={false} dampingFactor={0.08}
            minDistance={0.35} maxDistance={back}
            minAzimuthAngle={-TURN} maxAzimuthAngle={TURN}
            minPolarAngle={modeled ? 1.36 : 1.15} maxPolarAngle={modeled ? 1.68 : 1.8} rotateSpeed={0.6}
          />
        </Canvas>
      </Boundary>

      {!ready && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center" role="status">
          <span className="flex items-center gap-3 text-base text-white">
            <Loader2 className="h-6 w-6 animate-spin text-neon-blue motion-reduce:animate-none" aria-hidden="true" />
            {t('Abriendo la sala', 'Opening the room')}
          </span>
        </div>
      )}

      <div className="absolute bottom-3 right-3 flex gap-2">
        <button type="button" className={round} onClick={() => zoom(1.25)} aria-label={t('Alejar', 'Zoom out')}><Minus size={20} aria-hidden="true" /></button>
        <button type="button" className={round} onClick={() => zoom(0.8)} aria-label={t('Acercar', 'Zoom in')}><Plus size={20} aria-hidden="true" /></button>
        <button type="button" className={round} onClick={onClose} aria-label={t('Salir del 3D', 'Exit 3D')}><X size={20} aria-hidden="true" /></button>
      </div>
    </div>
  );
}

function Scene({ room, row, modeled, onReady }) {
  const glow = useGlow();
  // Se monta hasta que cargaron las texturas (Suspense), por eso aquí ya está lista.
  useEffect(() => { onReady(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      {modeled ? <ModeledRoom room={room} row={row} /> : <Wall room={room} />}
      {row.placed.map((item, i) => <CanvasFrame key={`${item.piece.slug}-${i}`} item={item} modeled={modeled} glow={modeled ? null : glow} />)}
      <Approach room={room} row={row} modeled={modeled} />
      {modeled && <KeepSmooth />}
    </>
  );
}
