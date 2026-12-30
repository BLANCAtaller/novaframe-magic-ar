'use client';

import { useEffect, useMemo } from 'react';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { frameOf, lightOf } from '@/config/acabados';
import { DEPTH_CM } from './rooms';

const D = DEPTH_CM / 100;

/** Sombra suave del cuadro en el muro. `shadowBlur` y no `filter`: Safari no tiene el segundo. */
function shadowTexture(w, h) {
  const px = 190 / Math.max(w, h);
  const margin = 0.16;
  const c = document.createElement('canvas');
  c.width = Math.ceil((w + margin * 2) * px);
  c.height = Math.ceil((h + margin * 2) * px);
  const ctx = c.getContext('2d');
  const rect = (blur, alpha, dy, grow) => {
    ctx.shadowColor = `rgba(0,0,0,${alpha})`;
    ctx.shadowBlur = blur * px;
    ctx.shadowOffsetX = 4000;
    ctx.shadowOffsetY = dy * px;
    ctx.fillRect((margin - grow) * px - 4000, (margin - grow) * px, (w + grow * 2) * px, (h + grow * 2) * px);
  };
  rect(0.15, 0.5, 0.045, 0); // la que cae, por los focos del techo
  rect(0.035, 0.75, 0.012, 0.002); // la de contacto: dice que toca la pared
  return { map: new THREE.CanvasTexture(c), size: [w + margin * 2, h + margin * 2] };
}

/** Resplandor de la tira LED en el muro: fuerte pegado al cuadro y se apaga hacia afuera. */
function ledTexture(w, h, spread) {
  const px = 160 / Math.max(w, h);
  const c = document.createElement('canvas');
  c.width = Math.ceil((w + spread * 2) * px);
  c.height = Math.ceil((h + spread * 2) * px);
  const ctx = c.getContext('2d');
  const colors = ctx.createLinearGradient(0, 0, c.width, c.height);
  colors.addColorStop(0.1, '#00e5ff');
  colors.addColorStop(0.5, '#7a3cff');
  colors.addColorStop(0.9, '#ff1fb4');
  ctx.shadowColor = '#fff';
  ctx.shadowOffsetX = 4000;
  for (const [blur, alpha] of [[0.95, 0.75], [0.4, 0.8], [0.12, 1]]) {
    ctx.globalAlpha = alpha;
    ctx.shadowBlur = blur * spread * px;
    ctx.fillRect(spread * px - 4000, spread * px, w * px, h * px);
  }
  ctx.shadowColor = 'transparent';
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = colors;
  ctx.fillRect(0, 0, c.width, c.height);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

const LED_SPREAD = 0.42;
const BAR = 0.03; // ancho de la moldura, en metros

/** Bastidor con la imagen doblada en los cantos. Si la medida no tiene la forma de la obra, recorta el centro. */
export default function CuadroEnSala({ art: url, id, x, y, width: w, height: h, light, selected, frame, led }) {
  const art = useTexture(url);
  const materials = useMemo(() => {
    const image = art.image.width / art.image.height;
    const sx = Math.min(1, w / h / image) * 0.99; // medio punto por lado tapa la orilla clara de algunas fotos
    const sy = Math.min(1, image / (w / h)) * 0.99;
    const ox = (1 - sx) / 2;
    const oy = (1 - sy) / 2;
    const face = (rx, ry, tx, ty, shade) => {
      const map = art.clone();
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 16;
      map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping;
      map.repeat.set(rx, ry);
      map.offset.set(tx, ty);
      // La luz de la sala es cálida y cambiaría los colores de la obra: va tal cual, solo un poco más tenue.
      return new THREE.MeshBasicMaterial({ map, color: new THREE.Color().setScalar(light * shade), toneMapped: false });
    };
    const ex = (D / w) * sx;
    const ey = (D / h) * sy;
    return [
      face(ex, sy, ox + sx - ex, oy, 0.42), face(ex, sy, ox, oy, 0.55), // derecha, izquierda
      face(sx, ey, ox, oy + sy - ey, 0.95), face(sx, ey, ox, oy, 0.22), // arriba, abajo
      face(sx, sy, ox, oy, 1),
      new THREE.MeshBasicMaterial({ color: '#1a1410' }),
    ];
  }, [art, w, h, light]);
  useEffect(() => () => materials.forEach((m) => { m.map?.dispose(); m.dispose(); }), [materials]);
  const shadow = useMemo(() => shadowTexture(w, h), [w, h]);
  useEffect(() => () => shadow.map.dispose(), [shadow]);

  const lit = Boolean(lightOf(led));
  const glow = useMemo(() => (lit ? ledTexture(w, h, LED_SPREAD) : null), [lit, w, h]);
  useEffect(() => () => glow?.dispose(), [glow]);
  const wood = frameOf(frame)?.color;

  // La foto del cliente crea una dirección nueva en cada recorte: sin esto se acumulan en memoria.
  useEffect(() => () => {
    if (!url.startsWith('blob:')) return;
    useTexture.clear(url);
    art.dispose();
  }, [url, art]);

  const e = 0.012;
  return (
    <group position={[x, y, 0]}>
      <mesh position-z={0.003} raycast={() => null}>
        <planeGeometry args={shadow.size} />
        <meshBasicMaterial map={shadow.map} transparent depthWrite={false} />
      </mesh>
      <mesh position-z={D / 2 + 0.004} material={materials} userData={{ cuadro: id }}>
        <boxGeometry args={[w, h, D]} />
      </mesh>
      {glow && (
        <mesh position-z={0.0045} raycast={() => null}>
          <planeGeometry args={[w + LED_SPREAD * 2, h + LED_SPREAD * 2]} />
          <meshBasicMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      )}
      {/* Cada lado de la moldura con su propio tono: la luz cae de arriba */}
      {wood && [[0, h / 2 + BAR / 2, w + BAR * 2, BAR, 1], [0, -h / 2 - BAR / 2, w + BAR * 2, BAR, 0.62], [-w / 2 - BAR / 2, 0, BAR, h, 0.86], [w / 2 + BAR / 2, 0, BAR, h, 0.74]].map(([px, py, sw, sh, tone]) => (
        <mesh key={`marco${px}|${py}`} position={[px, py, D / 2 + 0.008]} raycast={() => null}>
          <boxGeometry args={[sw, sh, D + 0.012]} />
          <meshBasicMaterial color={new THREE.Color(wood).multiplyScalar(light * tone)} toneMapped={false} />
        </mesh>
      ))}
      {selected && [[0, h / 2 + e, w + e * 3, e], [0, -h / 2 - e, w + e * 3, e], [-w / 2 - e, 0, e, h + e * 2], [w / 2 + e, 0, e, h + e * 2]].map(([px, py, sw, sh]) => (
        <mesh key={`${px}|${py}`} position={[px, py, D]} raycast={() => null}>
          <planeGeometry args={[sw, sh]} /><meshBasicMaterial color="#00ffff" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}
