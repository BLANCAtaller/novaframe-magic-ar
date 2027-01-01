// Armar y estrenar una animación sin detener la página. Hacerlo de un jalón congelaba la sala más de medio
// segundo en una computadora con buena tarjeta de video (medido el 1-ene-2027), y otra vez en cada cambio de medida.
import * as THREE from 'three';
import { crearEfecto } from '@/lib/magic/taller/motor';
import { crearPuente, PUENTES } from '@/lib/magic/taller/puente';

/** Deja que el navegador dibuje un cuadro. Con la pestaña tapada no hay cuadros: se sigue de todos modos. */
export const breathe = () => new Promise((resolve) => {
  const timer = setTimeout(resolve, 100);
  requestAnimationFrame(() => setTimeout(() => { clearTimeout(timer); resolve(); }));
});

/**
 * Lo mismo que `crearJuntos` del taller (juntos.js), pero una pieza por cuadro y pudiendo conservar las obras:
 * al cambiar una medida solo se rehace lo que las une. Si juntos.js cambia, hay que traer el cambio aquí.
 *
 * partes: { imagen, animacion, lugar, recorte } de cada obra. `works`: las de la vez anterior, o null.
 */
export async function assemble({ aspect, imagen, animacion, partes, works }) {
  const object = new THREE.Group();
  const made = works ?? [];
  for (let i = made.length; i < partes.length; i++) {
    const { imagen: image, animacion: own } = partes[i];
    await breathe();
    made.push({ effect: crearEfecto({ piece: { aspect: image.naturalHeight / image.naturalWidth }, image, animacion: own }), crop: '0,0,1,1' });
  }
  for (const [i, { lugar: l, recorte: r }] of partes.entries()) {
    const { effect } = made[i];
    const crop = [r.x, r.y, r.w, r.h].join();
    if (made[i].crop !== crop) {
      await breathe();
      effect.setArea({ x: r.x, y: r.y, width: r.w, height: r.h });
      made[i].crop = crop;
    }
    effect.object.scale.setScalar(l.w / r.w);
    effect.object.position.set(l.x + l.w / 2 - 0.5, (l.y + l.h / 2 - 0.5) * aspect, 0);
    effect.object.children[0].renderOrder = -1; // primero todas las pinturas
    effect.alSuceso = (...event) => all.alSuceso?.(...event);
    object.add(effect.object);
  }
  await breathe();
  const joins = animacion.capas.find((c) => PUENTES.includes(c.tipo) && c.visible !== false);
  const bridge = joins ? crearPuente({ tipo: joins.tipo, ...joins.params }, animacion.duracion) : null;
  const places = partes.map(({ lugar: l }) => ({ aspect: (l.h * aspect) / l.w, matrix: new THREE.Matrix4().makeScale(l.w, l.w, l.w).setPosition(l.x + l.w / 2 - 0.5, (l.y + l.h / 2 - 0.5) * aspect, 0) }));
  if (bridge) { bridge.completa(); object.add(bridge.object); await breathe(); }
  const across = crearEfecto({ piece: { aspect }, image: imagen, animacion: { ...animacion, capas: animacion.capas.filter((c) => !PUENTES.includes(c.tipo)) } });
  across.object.children[0].material.visible = false;
  object.add(across.object);
  const effects = [...made.map((m) => m.effect), across];
  const each = (run) => effects.forEach(run);
  const moveBridge = (seconds = 0) => bridge?.update(seconds, places, across.tiempo);

  const all = {
    object,
    works: made,
    alSuceso: null,
    get tiempo() { return across.tiempo; },
    set tiempo(t) { each((e) => { e.tiempo = t; }); moveBridge(); },
    setCalidad(quality) { each((e) => e.setCalidad(quality)); },
    play() { each((e) => e.play()); },
    update(seconds) { each((e) => e.update(seconds)); moveBridge(seconds); },
    /** Suelta lo que une al juego. Las obras se quedan para la siguiente medida, salvo que se pida todo. */
    dispose(keepWorks = false) {
      across.dispose();
      bridge?.dispose();
      if (!keepWorks) made.forEach((m) => m.effect.dispose());
    },
  };
  return all;
}

const WARM = 31; // capa que solo usa este ensayo
const view = new THREE.PerspectiveCamera();
view.layers.set(WARM);

/**
 * Ensaya una animación antes de enseñarla: sube una textura o estrena un material a la vez. La primera vez
 * que algo se dibuja la tarjeta de video detiene todo, y juntas esas pausas se ven como un tirón.
 * Devuelve `step()`, que da un paso y contesta false al terminar. Lo que dibuja lo borra el cuadro que sigue.
 */
export function rehearse(gl, object) {
  const textures = new Set();
  const meshes = new Map(); // material → un objeto que lo use
  object.traverse((o) => {
    for (const m of [o.material].flat().filter((x) => x?.visible)) {
      if (!meshes.has(m)) meshes.set(m, o);
      for (const value of [m.map, ...Object.values(m.uniforms ?? {}).map((u) => u?.value)]) {
        if (value?.isTexture && !value.isRenderTargetTexture && !value.isVideoTexture) textures.add(value);
      }
    }
  });
  const jobs = [
    ...[...textures].map((texture) => () => gl.initTexture(texture)),
    ...[...new Set(meshes.values())].map((mesh) => () => {
      const hidden = [];
      for (let o = mesh; o; o = o.parent) if (!o.visible) { o.visible = true; hidden.push(o); }
      const { frustumCulled } = mesh;
      const { mask } = mesh.layers;
      mesh.frustumCulled = false;
      mesh.layers.set(WARM);
      gl.render(object, view);
      mesh.layers.mask = mask;
      mesh.frustumCulled = frustumCulled;
      hidden.forEach((o) => { o.visible = false; });
    }),
  ];
  return () => {
    // Lo que ya estaba listo sale en nada: se siguen juntando hasta que uno cueste.
    const start = performance.now();
    while (jobs.length && performance.now() - start < 3) jobs.shift()();
    return jobs.length > 0;
  };
}
