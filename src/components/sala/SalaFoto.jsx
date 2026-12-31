'use client';

import { Suspense, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { Vida } from './VidaEnPared';
import { DEPTH_CM, FOCAL, layoutRow, wallToPhoto } from './rooms';

const M = 0.01; // la escena está en metros y el catálogo en centímetros
const FOV = 35;
const TURN = 0.6; // tope de giro: más allá se nota que la sala es una foto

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
function CanvasFrame({ item, glow }) {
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
    return [
      mat(crop(d / w, 1, 1, 0), '#bbbbbb'), // derecha
      mat(crop(d / w, 1, -d / w, 0), '#bbbbbb'), // izquierda
      mat(crop(1, d / h, 0, 1), '#dddddd'), // arriba
      mat(crop(1, d / h, 0, -d / h), '#999999'), // abajo
      mat(face, '#ffffff'),
      new THREE.MeshStandardMaterial({ color: '#2a221a' }),
    ];
  }, [art, w, h, d]);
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
function Approach({ room, row }) {
  const { camera, size, invalidate } = useThree();
  const controls = useThree((s) => s.controls);
  const progress = useRef(0);
  const calm = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  const { near, from, y } = useMemo(() => {
    const from = (FOCAL / room.pxPerCm) * M;
    const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const byHeight = (row.height * M * 1.35) / 2 / half;
    // En una fila, la orilla más cercana a la cámara se ve más grande: necesita más aire.
    const byWidth = (row.width * M * (row.placed.length > 1 ? 1.55 : 1.3)) / 2 / half / (size.width / size.height);
    return { near: Math.min(from, Math.max(byHeight, byWidth) + DEPTH_CM * M), from, y: 0 };
  }, [row, size, room]);

  useEffect(() => { progress.current = 0; invalidate(); }, [near, invalidate]);
  useFrame((_, delta) => {
    if (!controls) return;
    if (progress.current >= 1) return;
    progress.current = calm ? 1 : Math.min(1, progress.current + Math.min(delta, 0.05) / 1.1);
    // Alejarse más enseñaría dónde termina la foto.
    controls.maxDistance = progress.current === 1 ? Math.min(from, near * 1.3) : from;
    controls.target.set(0, y, 0);
    const e = 1 - (1 - progress.current) ** 3;
    // Llega un poco de lado: de frente el volumen del bastidor no se nota.
    const angle = -0.42 * e;
    const distance = THREE.MathUtils.lerp(from, near, e);
    camera.position.set(Math.sin(angle) * distance, y + 0.04 * e, Math.cos(angle) * distance);
    controls.update();
    invalidate();
  });
  return null;
}

function Scene({ room, row, onReady }) {
  const glow = useGlow();
  // Se monta hasta que cargaron las texturas (Suspense), por eso aquí ya está lista.
  useEffect(() => { onReady(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <Wall room={room} />
      {row.placed.map((item, i) => <CanvasFrame key={`${item.piece.slug}-${i}`} item={item} glow={glow} />)}
      <Approach room={room} row={row} />
    </>
  );
}

/** La pared del cliente en 3D: es una foto plana, así que se gira y se acerca, pero no se recorre. */
export default function SalaFoto({ items, frames, room, api, onReady, vida }) {
  const controls = useRef(null);
  const row = useMemo(() => layoutRow(items), [items]);
  const back = (FOCAL / room.pxPerCm) * M;

  useImperativeHandle(api, () => ({
    zoom(factor) {
      const c = controls.current;
      if (!c) return;
      const camera = c.object;
      const distance = THREE.MathUtils.clamp(camera.position.distanceTo(c.target) * factor, c.minDistance, c.maxDistance);
      camera.position.sub(c.target).setLength(distance).add(c.target);
      c.update();
    },
    turn(step) {
      const c = controls.current;
      if (!c) return;
      const spherical = new THREE.Spherical().setFromVector3(c.object.position.clone().sub(c.target));
      spherical.theta = THREE.MathUtils.clamp(spherical.theta + step, -TURN, TURN);
      c.object.position.setFromSpherical(spherical).add(c.target);
      c.update();
    },
  }), []);

  return (
    <Canvas flat shadows frameloop="demand" dpr={[1, 1.75]} camera={{ position: [0, 0, back], fov: FOV, near: 0.05, far: 20 }}>
      <ambientLight intensity={1.9} />
      <directionalLight
        position={[-room.shadow.x * 0.22, room.shadow.y * 0.2, 2]}
        intensity={1.7} castShadow
        shadow-mapSize={[1024, 1024]} shadow-radius={6} shadow-bias={-0.0004}
      >
        <orthographicCamera attach="shadow-camera" args={[-1.6, 1.6, 1.2, -1.2, 0.1, 6]} />
      </directionalLight>
      <Suspense fallback={null}><Scene room={room} row={row} onReady={onReady} /></Suspense>
      <Vida frames={frames} {...vida} />
      <OrbitControls
        ref={controls} makeDefault enablePan={false} dampingFactor={0.08}
        minDistance={0.35} maxDistance={back}
        minAzimuthAngle={-TURN} maxAzimuthAngle={TURN}
        minPolarAngle={1.15} maxPolarAngle={1.8} rotateSpeed={0.6}
      />
    </Canvas>
  );
}
