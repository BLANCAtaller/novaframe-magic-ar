'use client';

import { useEffect, useMemo } from 'react';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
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

/** Bastidor con la imagen doblada en los cantos. Si la medida no tiene la forma de la obra, recorta el centro. */
export default function CuadroEnSala({ art: url, id, x, y, width: w, height: h, light, selected }) {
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
      {selected && [[0, h / 2 + e, w + e * 3, e], [0, -h / 2 - e, w + e * 3, e], [-w / 2 - e, 0, e, h + e * 2], [w / 2 + e, 0, e, h + e * 2]].map(([px, py, sw, sh]) => (
        <mesh key={`${px}|${py}`} position={[px, py, D]} raycast={() => null}>
          <planeGeometry args={[sw, sh]} /><meshBasicMaterial color="#00ffff" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}
