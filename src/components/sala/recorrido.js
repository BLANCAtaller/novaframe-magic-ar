import { CEILING, DEPTH, FLOOR, HALF_WIDTH } from './medidas.js';

/**
 * Cómo se mueve el cliente por la sala, sin nada de pantalla ni de three: así se puede probar.
 *
 * La cámara mira a un punto (`x`, `y`, `z`) desde `d` metros, girada `yaw` y subida `pitch`.
 * Girar rodea ese punto, así un cuadro se ve de lado sin perderlo; caminar mueve el punto.
 */
export const FOV = 42;
const WALL = 0.22; // lo más que se acerca la cámara a un muro
export const NEAREST = 0.28;
const FARTHEST = 6;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const half = Math.tan((FOV * Math.PI) / 360);

/** Punto de llegada: los cuadros junto con el mueble, que es lo que dice si la medida queda.
 *  `close`: un solo cuadro que cobra vida se ve desde más cerca, con solo el respaldo como referencia. */
export function startView({ width, height, focus, aspect, close = false }) {
  const top = height / 2 + 0.2;
  const bottom = FLOOR + (close ? 0.62 : 0.1);
  const wide = Math.max(width + 0.3, (aspect < 1 ? focus * 0.8 : focus) * (close ? 0.62 : 1));
  const air = aspect < 1 ? 1.08 : 1.45;
  const d = clamp(Math.max((top - bottom) / 2 / half, wide / 2 / half / aspect) * air, 1.5, DEPTH - 0.6);
  // Una fila ancha en un teléfono parado no cabe ni desde el fondo del cuarto: se abre el lente.
  const fov = clamp((Math.atan((wide / 2 / aspect) * (air / d)) * 360) / Math.PI, FOV, 68);
  return { x: 0, y: (top + bottom) / 2, z: 0, yaw: -0.3, pitch: 0.06, d, fov };
}

/** Mantiene el punto dentro del cuarto. Pegado al muro no se gira hacia atrás de él. */
export function settle(v) {
  const z = clamp(v.z, 0, DEPTH - 0.7);
  const free = 1.32 + 40 * smooth(z, 0.25, 1);
  let { yaw } = v;
  if (free < Math.PI) yaw = clamp(Math.atan2(Math.sin(yaw), Math.cos(yaw)), -free, free);
  return {
    x: clamp(v.x, -HALF_WIDTH + 0.4, HALF_WIDTH - 0.4),
    y: clamp(v.y, FLOOR + 0.35, CEILING - 0.3),
    z,
    yaw,
    pitch: clamp(v.pitch, -0.5, 1.05),
    d: clamp(v.d, NEAREST, FARTHEST),
    fov: v.fov ?? FOV,
  };
}

/** Dónde queda la cámara: antes del muro, por encima de los muebles (`solid`) y por debajo de lo que cuelga (`hang`). */
export function cameraAt(v, solid = [], hang = []) {
  const dir = [Math.sin(v.yaw) * Math.cos(v.pitch), Math.sin(v.pitch), Math.cos(v.yaw) * Math.cos(v.pitch)];
  const from = [v.x, v.y, v.z];
  const low = [-HALF_WIDTH + WALL, FLOOR + 0.2, WALL];
  const high = [HALF_WIDTH - WALL, CEILING - 0.14, DEPTH - WALL - 0.1];
  let d = v.d;
  dir.forEach((c, i) => {
    if (c > 1e-4) d = Math.min(d, Math.max(0.05, (high[i] - from[i]) / c));
    else if (c < -1e-4 && from[i] > low[i]) d = Math.min(d, Math.max(0.05, (low[i] - from[i]) / c));
  });
  const [x, y0, z] = from.map((p, i) => p + dir[i] * d);
  let y = y0;
  solid.forEach(([x0, x1, z0, z1, h]) => {
    const out = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
    const over = FLOOR + h + 0.16;
    y = Math.max(y, over - smooth(out, 0.12, 0.6) * (over - FLOOR - 0.2));
  });
  // Bajo una lámpara o una viga se agacha, para no meter la cabeza en ella.
  hang.forEach(([x0, x1, z0, z1, h]) => {
    const out = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
    const under = FLOOR + h - 0.14;
    y = Math.min(y, under + smooth(out, 0.08, 0.5) * (CEILING - 0.1 - under));
  });
  return { x, y: Math.min(y, CEILING - 0.1), z, d };
}

/** Camina: `ahead` y `side` en metros, según hacia dónde se mira. */
export function walk(v, ahead, side) {
  let { d } = v;
  let forward = ahead;
  // Hacia atrás primero se aleja del cuadro sin dejar de verlo; hasta topar con el muro, retrocede.
  if (forward < 0) {
    const room = Math.max(0, cameraAt({ ...v, d: FARTHEST }).d - v.d);
    const step = Math.min(room, -forward);
    d += step; forward += step;
  }
  const next = settle({
    ...v, d,
    x: v.x - Math.sin(v.yaw) * forward + Math.cos(v.yaw) * side,
    z: v.z - Math.cos(v.yaw) * forward - Math.sin(v.yaw) * side,
  });
  // Con la mira ya en el muro, lo que falta por avanzar acerca la cámara.
  if (forward > 0) {
    const moved = (v.x - next.x) * Math.sin(v.yaw) + (v.z - next.z) * Math.cos(v.yaw);
    next.d = clamp(cameraAt(next).d - Math.max(0, forward - moved), NEAREST, FARTHEST);
  }
  return next;
}

/** Acerca (`factor` < 1) hacia `to`, el punto de la pared que está bajo los dedos. */
export function zoom(v, factor, to) {
  const real = cameraAt(v).d;
  const d = clamp(real * factor, NEAREST, FARTHEST);
  const pull = to && factor < 1 ? 1 - d / real : 0;
  return settle({ ...v, d, x: v.x + ((to?.x ?? 0) - v.x) * pull, y: v.y + ((to?.y ?? 0) - v.y) * pull });
}

export const turn = (v, yaw, pitch = 0) => settle({ ...v, yaw: v.yaw + yaw, pitch: v.pitch + pitch });

/** Dentro de la pared, y alineado con otro cuadro si quedó casi a su altura o a su lado. */
export function hangAt({ x, y, width, height }, others = []) {
  let nx = x;
  let ny = y;
  const near = (a, b) => Math.abs(a - b) < 0.035;
  others.forEach((o) => {
    if (near(ny, o.y)) ny = o.y;
    else if (near(ny + height / 2, o.y + o.height / 2)) ny = o.y + o.height / 2 - height / 2;
    else if (near(ny - height / 2, o.y - o.height / 2)) ny = o.y - o.height / 2 + height / 2;
    if (near(nx, o.x)) nx = o.x;
  });
  const maxX = HALF_WIDTH - 0.05 - width / 2;
  return { x: clamp(nx, -maxX, maxX), y: clamp(ny, FLOOR + 0.12 + height / 2, CEILING - 0.05 - height / 2) };
}

const AIR = 0.05; // lo menos que se deja entre dos cuadros que acomoda el cliente
const touch = (a, b) => Math.abs(a.x - b.x) < (a.width + b.width) / 2 + AIR - 1e-6 && Math.abs(a.y - b.y) < (a.height + b.height) / 2 + AIR - 1e-6;
export const anyTouch = (frames) => frames.some((a, i) => frames.slice(i + 1).some((b) => touch(a, b)));

/** Como `hangAt`, pero nunca encima de otro: pasa al hueco libre más cercano, o null si ya no hay. */
export function hangFree(frame, others) {
  const at = hangAt(frame, others);
  const free = (p) => !others.some((o) => touch({ ...frame, ...p }, o));
  if (free(at)) return at;
  const sides = others.flatMap((o) => {
    const dx = (o.width + frame.width) / 2 + AIR;
    const dy = (o.height + frame.height) / 2 + AIR;
    return [{ ...at, x: o.x - dx }, { ...at, x: o.x + dx }, { ...at, y: o.y - dy }, { ...at, y: o.y + dy }];
  });
  const from = (p) => Math.hypot(p.x - frame.x, p.y - frame.y);
  return sides.map((p) => hangAt({ ...frame, ...p })).filter(free).sort((a, b) => from(a) - from(b))[0] ?? null;
}

/** Al crecer un cuadro, los demás se recorren hacia afuera sin cambiar de lado. null si así ya no caben. */
export function pushApart(frames, id) {
  const grown = frames.find((f) => f.id === id);
  const settled = [{ ...grown, ...hangAt(grown) }];
  frames.filter((f) => f !== grown).sort((a, b) => Math.abs(a.x - grown.x) - Math.abs(b.x - grown.x)).forEach((f) => {
    const side = f.x < grown.x ? -1 : 1;
    let next = { ...f };
    for (let hit = settled.find((o) => touch(next, o)); hit; hit = settled.find((o) => touch(next, o))) {
      next = { ...next, x: hit.x + side * ((hit.width + next.width) / 2 + AIR) };
    }
    settled.push({ ...next, ...hangAt(next) });
  });
  return anyTouch(settled) ? null : settled;
}

/** Altura de la fila: el centro a 150 cm del piso, y más arriba si un cuadro alto quedaría detrás del mueble. */
export function rowHeight(frames, furniture) {
  const tallest = Math.max(...frames.map((f) => f.height));
  return clamp(FLOOR + furniture + 0.08 + tallest / 2, 0, Math.max(0, CEILING - 0.1 - tallest / 2));
}
