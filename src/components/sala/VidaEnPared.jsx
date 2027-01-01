'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GAMES } from '@/data/colecciones';
import { buildGame, buildWork, canAnimate, cropOf, settle, syncVideo, yawOf } from '@/components/vivo/animadas';
import { rehearse } from '@/components/vivo/porPartes';
import { DEPTH_CM } from './rooms';
import { useRitmo } from './useRitmo';

const FRONT = DEPTH_CM / 100 + 0.006; // apenas delante de la cara del cuadro, para que no se encimen
const REST_MS = 350; // espera a que el cuadro se quede quieto antes de rehacer lo que une a un juego
const MAX_ALIVE = 3; // las mismas que anima a la vez la cámara
const clamp01 = (n) => Math.min(1, Math.max(0, n));

/** Vista muy de lado, lo que flota se aplasta contra el cuadro: así fue diseñado y así no se deforma. */
const flatten = (yaw, limit) => (1 - 0.35 * clamp01((yaw - 0.35) / 0.5)) * (1 - 0.8 * clamp01((yaw - limit) / 0.35));

/** Una obra o un juego ya armados, puestos en la pared. `build` baja y arma; `fit` da su lugar y escala;
 *  `release` la suelta. */
function Viva({ build, release = (made) => made.effect.dispose(), fit, limit, playing, light, onLive }) {
  const { gl, camera, scene, invalidate } = useThree();
  const [ready, setReady] = useState(null);
  const group = useRef(null);
  const out = useRef(playing ? 1 : 0); // 0: guardada en el cuadro, 1: afuera
  const latest = useRef({});
  latest.current = { build, release, onLive };
  const trial = useRef(null); // el ensayo en curso: { step, done }

  useEffect(() => {
    let alive = true;
    let made = null;
    let compiling = null;
    latest.current.build().then(async (next) => {
      made = next;
      if (!alive) { latest.current.release(next); next.video?.pause(); return; }
      settle(next.effect, next.animation);
      // Se compila antes de enseñarla: si no, la sala se congela mientras entra.
      compiling = gl.compileAsync(next.effect.object, camera, scene).catch(() => {}).then(() => alive && new Promise((done) => {
        trial.current = { step: rehearse(gl, next.effect.object), done };
        invalidate();
      }));
      await compiling;
      if (!alive) return;
      setReady(next);
      latest.current.onLive({
        sound: { animation: next.animation, video: next.video ?? null },
        set onEvent(fn) { next.effect.alSuceso = fn; },
      });
      invalidate();
    }).catch(() => { if (alive) latest.current.onLive(null); }); // sin su imagen queda el cuadro quieto
    return () => {
      alive = false;
      trial.current?.done();
      trial.current = null;
      latest.current.onLive(null);
      if (!compiling) return;
      made.video?.pause();
      made.video?.removeAttribute('src');
      // three revisa los materiales mientras compila: soltarlos antes lo hace fallar.
      compiling.then(() => latest.current.release(made));
    };
  }, [gl, camera, scene, invalidate]);

  const place = useMemo(() => (ready ? fit(ready) : null), [ready, fit]);
  useEffect(() => { if (light) ready?.effect.setCalidad('ligera'); }, [ready, light]);
  useEffect(() => { syncVideo(ready?.video, playing); invalidate(); }, [ready, playing, invalidate]);

  useFrame((_, delta) => {
    // Va dentro del cuadro: la sala se dibuja enseguida encima del ensayo y nadie lo ve.
    if (trial.current) {
      if (!trial.current.step()) { trial.current.done(); trial.current = null; }
      invalidate();
    }
    if (!ready || !group.current) return;
    // Al apagarla se mete en el cuadro y desaparece: queda la obra normal, no una animación detenida.
    const step = Math.min(0.05, delta) / 0.35;
    if (out.current !== Number(playing)) { out.current = clamp01(out.current + (playing ? step : -step)); invalidate(); }
    group.current.visible = out.current > 0;
    const { x, scale } = place;
    group.current.scale.set(scale, scale, scale * Math.max(0.001, out.current) * flatten(Math.abs(Math.atan2(camera.position.x - x, camera.position.z)), limit));
    if (!playing) return;
    syncVideo(ready.video, true);
    ready.effect.update(Math.min(0.05, delta));
    invalidate();
  });

  // Los toques son del cuadro, no de lo que sale de él.
  return ready && (
    <group ref={group} position={[place.x, place.y, FRONT]} raycast={() => false}>
      <primitive object={ready.effect.object} dispose={null} />
    </group>
  );
}

function ObraViva({ frame, ...rest }) {
  const { piece, x, y, width, height } = frame;
  const area = useRef(null);
  const fit = useCallback((made) => {
    // Igual que al imprimir: en otra medida la imagen se recorta, no se estira.
    const crop = cropOf(made.image, { width, height });
    const key = `${width}x${height}`;
    // Recortar rehace el relieve: solo al cambiar de medida, no mientras se arrastra.
    if (area.current?.made !== made || area.current.key !== key) made.effect.setArea({ x: crop.x, y: crop.y, width: crop.w, height: crop.h });
    area.current = { made, key };
    return { x, y, scale: width / crop.w };
  }, [x, y, width, height]);
  return <Viva build={() => buildWork(piece.slug, piece.image)} fit={fit} limit={yawOf(piece.slug)} {...rest} />;
}

/** Lo que cada cuadro mide y dónde quedó, en el orden del juego y como fracción del conjunto. */
function wallOf(frames) {
  const left = Math.min(...frames.map((f) => f.x - f.width / 2));
  const right = Math.max(...frames.map((f) => f.x + f.width / 2));
  const bottom = Math.min(...frames.map((f) => f.y - f.height / 2));
  const top = Math.max(...frames.map((f) => f.y + f.height / 2));
  const w = right - left;
  const h = top - bottom;
  return {
    aspect: h / w,
    sizes: frames.map(({ width, height }) => ({ width, height })),
    places: frames.map((f) => ({ x: (f.x - f.width / 2 - left) / w, y: (f.y - f.height / 2 - bottom) / h, w: f.width / w, h: f.height / h })),
    x: (left + right) / 2, y: (top + bottom) / 2, width: w,
  };
}

const keyOf = (frames) => frames.map((f) => [f.x, f.y, f.width, f.height].map((n) => n.toFixed(3)).join()).join('|');

const keepWorks = (made) => made.effect.dispose(true);

function JuegoVivo({ id, frames, ...rest }) {
  const key = keyOf(frames);
  const [still, setStill] = useState({ key, frames });
  const latest = useRef(frames);
  latest.current = frames;
  useEffect(() => {
    const timer = setTimeout(() => setStill((was) => (was.key === key ? was : { key, frames: latest.current })), REST_MS);
    return () => clearTimeout(timer);
  }, [key]);
  const wall = useMemo(() => wallOf(still.frames), [still]);
  // Las obras ya armadas pasan de una medida a la siguiente. De una en una: dos armados a la vez se las pelearían.
  const works = useRef(null);
  const line = useRef(Promise.resolve());
  const build = () => {
    const next = line.current.then(() => buildGame(id, wall, works.current)).then((made) => { works.current = made.effect.works; return made; });
    line.current = next.catch(() => {});
    return next;
  };
  useEffect(() => () => {
    line.current.then(() => { works.current?.forEach((w) => w.effect.dispose()); works.current = null; });
  }, []);
  const fit = useMemo(() => () => ({ x: wall.x, y: wall.y, scale: wall.width }), [wall]);
  // Mientras se mueve un cuadro del juego se ven quietos: lo que los une depende de dónde queden.
  if (still.key !== key) return null;
  return <Viva key={still.key} build={build} release={keepWorks} fit={fit} limit={0.6} {...rest} />;
}

/**
 * Las animaciones del taller encima de los cuadros de una sala en 3D.
 *
 * frames: los de la sala, en metros. `level`: cuánto le cuesta al teléfono (ver useRitmo).
 * onSource: recibe la obra de la que sale el sonido, o null.
 */
function VidaEnPared({ frames, playing, level, onSource }) {
  const [live, setLive] = useState({});
  const report = useRef(new Map());

  const units = useMemo(() => {
    const left = frames.filter((f) => canAnimate(f.piece.slug));
    const all = [];
    for (const game of GAMES.filter((g) => g.joint)) {
      const parts = game.pieces.map((piece) => left.find((f) => f.piece.slug === piece.slug));
      if (!parts.every(Boolean)) continue;
      parts.forEach((f) => left.splice(left.indexOf(f), 1));
      all.push({ id: `juego-${game.id}`, game: game.id, frames: parts, count: parts.length });
    }
    all.push(...left.map((frame) => ({ id: frame.id, frame, count: 1, selected: frame.selected })));
    let room = level >= 3 ? 1 : MAX_ALIVE;
    // Cuando no alcanza para todas, vive la que la persona está viendo.
    return all.sort((a, b) => Boolean(b.selected) - Boolean(a.selected))
      .filter((unit, i) => { room -= unit.count; return i === 0 || room >= 0; });
  }, [frames, level]);

  const first = units.map((u) => live[u.id]).find(Boolean) ?? null;
  useEffect(() => { onSource(first); }, [first, onSource]);

  return units.map((unit) => {
    if (!report.current.has(unit.id)) report.current.set(unit.id, (source) => setLive((was) => ({ ...was, [unit.id]: source })));
    const common = { playing, light: level >= 2, onLive: report.current.get(unit.id) };
    return unit.game
      ? <JuegoVivo key={unit.id} id={unit.game} frames={unit.frames} {...common} />
      : <ObraViva key={unit.id} frame={unit.frame} {...common} />;
  });
}

/** Va dentro del lienzo: mide sus cuadros por segundo aunque la animación todavía no arranque. */
export function Vida({ started, onSlow, ...rest }) {
  const level = useRitmo();
  useEffect(() => { if (level > 0) onSlow?.(); }, [level, onSlow]);
  return started && <VidaEnPared {...rest} level={level} />;
}
