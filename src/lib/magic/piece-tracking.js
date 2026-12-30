// Sigue todos los cuadros a la vez. Los que se ven se miden; los que no, se sostienen en su lugar con lo
// que se movió la cámara. Eso se sabe, en este orden, por otro cuadro que sí se ve, por el resto de la
// imagen o por el sensor de giro del teléfono.
import { estimateMotion, joinMotions, movePose, moveWith, turnSize, undoMotion } from "./camera-motion.js";
import { createFollower, shareInView } from "./plane-tracker.js";

// Parte del cuadro que debe verse para fiarse de él al colocar a otro: con una orilla la inclinación
// queda mal medida, y al cuadro de al lado ese error le llega multiplicado.
const RELIABLE_SHARE = 0.85;

const STILL = { turn: [0, 0, 0], grow: 1 };
// Giro, en radianes por segundo, desde el que la imagen sale borrosa.
const CALM_TURN = 0.35;
const CLEAR_TURN = 1.2;
// Sin saber cuánto se movió la cámara se supone que siguió igual por este tiempo. Después no se dibuja.
const BLIND_MS = 130;
// El buscador contesta sobre una imagen de hace un momento: se recuerda lo que pasó desde entonces.
const HISTORY_MS = 3000;
// Vistas guardadas para no ir sumando errores: al volver a mirar el mismo lugar se compara con ellas.
const MAX_VIEWS = 6;
const VIEW_REACH = 0.42; // radianes, unos 24 grados: más allá ya casi no comparten nada
const VIEW_APART = 0.2;
const VIEW_AGREEMENT = 0.8;

const copyLevels = (frame, into) => frame.map((image, level) => {
  // Las dos más grandes no se comparan.
  if (level < 2) return null;
  const { data, width, height } = image;
  const old = into[level]?.data;
  const copy = old?.length === data.length ? old : new Float32Array(data.length);
  copy.set(data);
  return { data: copy, width, height };
});

// El movimiento visto en un cuadro. El giro se toma de su centro: la inclinación de un cuadro lejano
// tiembla más de un grado, y eso a un lado son muchos pixeles.
function motionOf({ from, to }) {
  const [before, now] = [from, to].map((pose) => [pose[9] / pose[11], pose[10] / pose[11]]);
  const roll = Math.atan2(from[0] * to[3] - from[3] * to[0], from[0] * to[0] + from[3] * to[3]);
  return { turn: [Math.atan(before[1]) - Math.atan(now[1]), Math.atan(now[0]) - Math.atan(before[0]), roll], grow: from[11] / to[11] };
}

// `sensor` es opcional: { turnBetween(desde, hasta), learn(desde, hasta, giro) }.
export function createPieceTracking(references, sensor = null) {
  const followers = references.map(createFollower);
  // La última posición segura de cada cuadro y hacia dónde miraba la cámara entonces.
  const anchors = references.map(() => null);
  // Cómo estaban acomodados la última vez que se vieron juntos: together[i][k] = [posición de i, la de k].
  const together = references.map(() => []);
  let previous = []; // la imagen anterior, reducida
  let spare = [];
  let lastTime = 0;
  let lastMotion = STILL;
  let looking = STILL; // hacia dónde mira la cámara, desde que empezó
  let views = [];
  let blindFor = 0;
  let history = [];
  let wasFollowing = false;
  let turn = 0;
  let reliable = [];

  const between = (from, to) => joinMotions(undoMotion(from), to);
  const nearestView = () => views.reduce((best, view) => {
    const relative = between(view.looking, looking);
    const apart = turnSize(relative.turn);
    return !best || apart < best.apart ? { view, relative, apart } : best;
  }, null);

  // Donde debe estar un cuadro según otro que sí se ve. Cuelgan quietos, así que el acomodo de entonces
  // sigue valiendo, y no arrastra lo que se haya errado mientras no se veía ninguno.
  function besideSeen(index) {
    const seen = followers.reduce((top, { result }, k) => (reliable[k] && together[index][k] && !(top?.count >= result.count) ? { k, count: result.count } : top), null);
    if (!seen) return null;
    const [pose, other] = together[index][seen.k];
    return moveWith(pose, other, followers[seen.k].result.pose);
  }

  function saveView(frame) {
    if (nearestView()?.apart < VIEW_APART) return;
    views.push({ frame, looking });
    // La primera es la del cuadro en su lugar: esa no se suelta.
    if (views.length > MAX_VIEWS) views.splice(1, 1);
  }

  // Ningún cuadro a la vista: se compara la imagen completa.
  function lookAround(frame, focal, time) {
    // Lo último que se vio con un cuadro en su lugar es la referencia. Las de antes ya no sirven: la
    // persona pudo caminar, y desde otro sitio las cosas no se ven igual de separadas.
    if (wasFollowing && previous.length > 0) views = [{ frame: copyLevels(previous, []), looking }];
    const hint = sensor?.turnBetween(lastTime, time) ?? null;
    const seen = previous.length > 0 ? estimateMotion(previous, frame, focal, hint) : null;
    const motion = seen ?? (hint && { turn: hint, grow: 1 });
    blindFor = motion ? 0 : blindFor + time - lastTime;
    if (seen?.agreement > 0.85) sensor?.learn(lastTime, time, seen.turn);
    const step = motion ?? (blindFor <= BLIND_MS ? lastMotion : STILL);
    looking = joinMotions(looking, step);

    // La primera manda mientras alcance, porque es la que no trae errores sumados.
    const [first] = views;
    const direct = first && between(first.looking, looking);
    const nearest = first && turnSize(direct.turn) < VIEW_REACH ? { view: first, relative: direct, apart: 0 } : nearestView();
    const fix = nearest?.apart < VIEW_REACH ? estimateMotion(nearest.view.frame, frame, focal, nearest.relative.turn) : null;
    if (fix?.agreement > VIEW_AGREEMENT) {
      looking = joinMotions(nearest.view.looking, fix);
      blindFor = 0;
    } else if (seen && isCalmTurn(step.turn, time) && followers.some(({ isActive }) => isActive)) {
      saveView(copyLevels(frame, []));
    }
    return step;
  }

  const isCalmTurn = (turn, time, limit = CALM_TURN) => (turnSize(turn) * 1000) / Math.max(1, time - lastTime) < limit;

  return {
    followers,
    // Coloca un cuadro que el buscador encontró en la imagen de esa hora.
    found(index, pose, time) {
      let now = pose;
      for (const past of history) if (past.time > time) now = past.move(now);
      followers[index].start(now, lastTime);
      anchors[index] = { pose: now, looking };
    },
    // Busca los cuadros en la imagen recién tomada. Devuelve la posición de cada uno, o null si no se sabe.
    update(frame, focal, time) {
      const poses = followers.map((follower) => follower.update(frame, focal, time));
      reliable = followers.map(({ result }, i) => result !== null && shareInView(result.pose, focal, references[i].aspect, frame[0]) >= RELIABLE_SHARE);
      if (previous.length > 0) {
        const best = followers.reduce((top, { step }) => (step && !(top?.count >= step.count) ? step : top), null);
        let motion;
        let move;
        if (best) {
          motion = motionOf(best);
          looking = joinMotions(looking, motion);
          sensor?.learn(lastTime, time, motion.turn);
          blindFor = 0;
          move = (pose) => moveWith(pose, best.from, best.to);
        } else {
          motion = lookAround(frame, focal, time);
          move = (pose) => movePose(pose, motion);
        }
        lastMotion = motion;
        history.push({ time, move });
        while (history[0].time < time - HISTORY_MS) history.shift();
        const isCalm = isCalmTurn(motion.turn, time);
        // Uno por imagen y solo cuando ya se distingue algo: borroso no lo encontraría, y ese rato se
        // sentiría como un tirón.
        const isClear = isCalmTurn(motion.turn, time, CLEAR_TURN);
        turn = (turn + 1) % followers.length;
        const waiting = followers.map((_, i) => (turn + i) % followers.length).find((i) => !poses[i] && followers[i].isActive && !followers[i].isAway);
        followers.forEach((follower, i) => {
          if (!poses[i] && follower.isActive) {
            const beside = besideSeen(i);
            const expected = beside ?? (best || !anchors[i] ? move(follower.pose) : movePose(anchors[i].pose, between(anchors[i].looking, looking)));
            const held = follower.hold(expected, frame, focal, time, { isCalm, canSearch: isClear && i === waiting });
            poses[i] = blindFor > BLIND_MS && !follower.result ? null : held;
          }
          // Junto a un cuadro que sí se ve, el lugar supuesto también es seguro.
          if (follower.result || best) anchors[i] = follower.isActive ? { pose: follower.pose, looking } : null;
        });
        followers.forEach((one, i) => followers.forEach((other, k) => {
          if (i !== k && isCalm && reliable[i] && reliable[k]) together[i][k] = [one.result.pose, other.result.pose];
        }));
        wasFollowing = followers.some(({ result }) => result);
      }
      [previous, spare] = [copyLevels(frame, spare), previous];
      lastTime = time;
      return poses;
    },
  };
}
