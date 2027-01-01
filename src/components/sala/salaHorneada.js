import * as THREE from 'three';
import { gunzipSync } from 'three/examples/jsm/libs/fflate.module.js';
import { LAYERS, LuzDelCuarto } from './luzDelCuarto.js';
import { ventana } from './ventana.js';

/**
 * Carga una sala hecha en Blender (scripts/salas3d). La luz, las sombras y sus rebotes ya
 * vienen calculados, así que el teléfono solo pega texturas: se ve como foto y gira más
 * fluido que con luces en vivo. Los colores van aparte de la luz: por eso se puede pintar.
 *
 * Coordenadas: metros, el muro de los cuadros es z = 0 y el cuarto queda en z > 0;
 * y = 0 es el centro de la fila (150 cm del piso).
 */
export { CEILING, DEPTH, FLOOR, HALF_WIDTH } from './medidas.js';

const BASE = '/salas3d/';

/** Lo que cada sala necesita además de su archivo: ventana (`z` y alto sobre el piso), muebles que hay que
 *  rodear (`solid`: x, x, z, z, alto; el primero es el que queda bajo los cuadros) y lo que cuelga del techo (`hang`: x, x, z, z, altura libre). */
export const EXTRAS = {
  sala: {
    window: { place: 'jardin', z: [0.95, 5.4], y: [0, 2.42] }, focus: 2.3,
    solid: [[-1.2, 1.2, 0, 1.05, 0.95], [1.27, 1.78, 0, 0.75, 1.1], [1.88, 2.36, 0, 0.68, 1.75], [-0.46, 0.46, 1.3, 2.2, 0.5], [0.4, 2.2, 6, 6.4, 2.1],
      [-2.05, -1.05, 4.9, 5.8, 0.95], [2.75, 3.2, 1.4, 3.3, 1.15], [-3, -2.4, 0.15, 0.75, 1.6], [2.4, 3.05, 5.65, 6.25, 1.25]],
  },
  recamara: {
    window: { place: 'jardin', z: [1.2, 4.6], y: [0, 2.42] }, focus: 2.1,
    solid: [[-1.08, 1.08, 0, 2.3, 0.95], [-1.72, -1.13, 0, 0.46, 1.1], [1.13, 1.72, 0, 0.46, 1.1], [-0.66, 0.66, 2.25, 2.75, 0.52],
      [-2.75, -1.75, 5.05, 6.05, 0.95], [-1.85, -1.4, 5.8, 6.2, 1.7], [2.7, 3.2, 2.1, 3.7, 1.35], [2.45, 3.05, 0.35, 0.9, 1.4]],
  },
  oficina: {
    window: { place: 'ciudad', z: [1.1, 5.3], y: [0.85, 2.45] }, focus: 2.15,
    solid: [[-1.08, 1.08, 0, 0.72, 1.05], [-0.65, 0.05, 0.85, 1.45, 0.92], [-2.85, -2.25, 0.3, 0.95, 1.8], [-0.25, 2.05, 6, 6.4, 1.8],
      [2.25, 3.2, 1.75, 3.75, 0.9], [1.2, 1.9, 2.4, 3.1, 0.48], [-1.45, 0.35, 4.3, 5.2, 0.85], [-2.9, -2.3, 5.55, 6.15, 1.4]],
  },
  comedor: {
    window: { place: 'jardin', z: [1.1, 4.9], y: [0, 2.42] }, focus: 2.3,
    solid: [[-1, 1, 0, 0.47, 0.83], [-1.5, 1.5, 1.85, 3.7, 0.98], [-3.2, 1.85, 5.75, 6.4, 1.15], [1.85, 2.85, 5.65, 6.4, 2],
      [2.65, 3.2, 0.95, 1.75, 1.15], [-3, -2.4, 0.2, 0.8, 1.6], [2.5, 3.05, 0.15, 0.7, 1.15]],
    hang: [[-0.75, 0.75, 2.5, 3, 1.95]],
  },
  cafe: {
    window: { place: 'ciudad', z: [0.9, 5.2], y: [0.45, 2.5] }, focus: 2.3,
    solid: [[-2.3, 2.3, 0, 1.7, 0.95], [-2.4, -0.7, 2.35, 3.15, 0.95], [0.95, 2.2, 2.15, 3.4, 0.95], [-1.55, 3.2, 4.65, 6.4, 1.6],
      [-1, 1.1, 4.05, 4.65, 0.8], [-3.2, -2.75, 1.2, 4.95, 1.2], [-3, -2.4, 0.15, 0.75, 1.7], [2.45, 3.05, 0.2, 0.8, 1.5], [-3, -2.4, 5.45, 6.05, 1.2]],
    hang: [[-3.2, 3.2, 1.4, 1.7, 2.6], [-3.2, 3.2, 2.95, 3.25, 2.6], [-3.2, 3.2, 4.5, 4.8, 2.6], [-0.75, 2.25, 4.85, 5.15, 1.95]],
  },
};

async function bytes(id) {
  const response = await fetch(`${BASE}${id}.bin`);
  if (!response.ok) throw new Error(`sala ${id}: ${response.status}`);
  return gunzipSync(new Uint8Array(await response.arrayBuffer()));
}

function texture(loader, file, { repeat = false, srgb = true } = {}) {
  return loader.loadAsync(`${BASE}${file}.webp`).then((map) => {
    if (srgb) map.colorSpace = THREE.SRGBColorSpace;
    if (repeat) { map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8; }
    return map;
  });
}

/**
 * El reflejo del cuarto, en su lugar: se calcula dónde pega el rayo en los muros, así la ventana se
 * refleja en el piso frente a la ventana. Y solo donde hay luz: sin esto brilla hasta debajo de la cama.
 */
function onlyReflections(shader) {
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment
      .replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );', `reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
        vec3 at = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz;
        vec3 far = max( ( vec3( 3.2, 1.28, 6.4 ) - at ) / reflectVec, ( vec3( -3.2, -1.5, 0.0 ) - at ) / reflectVec );
        reflectVec = normalize( at + reflectVec * max( 0.0, min( min( far.x, far.y ), far.z ) ) - vec3( 0.0, -0.2, 2.6 ) );`))
    .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps
      .replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '')
      .replace('#ifdef USE_CLEARCOAT', `#ifdef USE_LIGHTMAP
      radiance *= clamp( dot( lightMapIrradiance, vec3( 0.21, 0.72, 0.07 ) ) * 0.9, 0.0, 1.0 );
    #endif
    #ifdef USE_CLEARCOAT`));
}

/** Lo que brilla (focos, pantallas, tiras): su brillo sigue a su capa de luz, y apagado se ve como el objeto que es. */
function glowing(shader) {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;')
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vec3( vGlow, pow( vGlow, 1.4 ), pow( vGlow, 2.0 ) );');
}

/** Al girar alrededor del cuadro, la cámara puede pasar junto a una planta y una hoja llenaría la pantalla: de cerca se desvanece. */
const PLANT = new Set(['hoja2', 'tallo']);
function stepAside(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
    if (smoothstep(0.9, 1.4, length(vViewPosition)) <= fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))))) discard;`);
}

function materialFor(g, { tiles, light }) {
  const map = g.tile ? tiles.get(g.tile, g.scale, g.scale) : null;
  const common = { color: new THREE.Color(g.color).multiplyScalar(map ? 2 : 1), map, lightMap: light.targets[g.map].texture, side: THREE.DoubleSide };
  if (g.emit) {
    const material = new THREE.MeshLambertMaterial({ ...common, color: new THREE.Color('#d8d0c2'), emissive: new THREE.Color(0) });
    material.onBeforeCompile = glowing;
    return material;
  }
  if (g.mat === 'velo') return new THREE.MeshBasicMaterial({ ...common, transparent: true, opacity: 0.82, depthWrite: false });
  // Telas y muros mate no reflejan nada: el material más ligero que hay.
  if (g.rough >= 0.85) return new THREE.MeshBasicMaterial(common);
  const material = new THREE.MeshStandardMaterial({ ...common, roughness: g.rough, metalness: g.metal });
  if (map) { material.roughnessMap = map; material.roughness = Math.min(1, g.rough * 2); }
  material.onBeforeCompile = onlyReflections;
  if (PLANT.has(g.mat)) {
    material.onBeforeCompile = (shader) => { onlyReflections(shader); stepAside(shader); };
    material.customProgramCacheKey = () => 'planta';
  }
  return material;
}

function geometryOf(g, buffer, at) {
  const n = g.verts;
  const u16 = (offset, size) => new Uint16Array(buffer, at + offset, n * size);
  const raw = u16(g.pos, 4);
  const uvRaw = u16(g.uvA, 2);
  const position = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i += 1) {
    for (let k = 0; k < 3; k += 1) position[i * 3 + k] = g.min[k] + (raw[i * 4 + k] / 65535) * g.size[k];
    for (let k = 0; k < 2; k += 1) uv[i * 2 + k] = g.uv0[k] + (uvRaw[i * 2 + k] / 65535) * g.uv0[k + 2];
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buffer, at + g.nor, n * 4), 4, true));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.setAttribute('uv1', new THREE.BufferAttribute(u16(g.uvB, 2), 2, true));
  if (g.emit) {
    // Una pantalla de lámpara brilla más a la altura del foco que en las orillas.
    const glow = new Float32Array(n).fill(1);
    if (g.mat === 'pantalla') glow.forEach((_, i) => { const t = (raw[i * 4 + 1] / 65535 - 0.45) * 2; glow[i] = 1 - 0.55 * Math.min(1, t * t); });
    geometry.setAttribute('glow', new THREE.BufferAttribute(glow, 1));
  }
  const Index = n > 65535 ? Uint32Array : Uint16Array;
  geometry.setIndex(new THREE.BufferAttribute(new Index(buffer, at + g.idx, g.index), 1));
  return geometry;
}

/** Texturas que se repiten. Cada superficie lleva la suya con su escala, pero la imagen se baja y se sube una sola vez. */
class Tiles {
  constructor(loader) { this.loader = loader; this.base = new Map(); this.made = []; }

  need(names) {
    return Promise.all(names.map((name) => {
      if (!this.base.has(name)) this.base.set(name, texture(this.loader, `t-${name}`, { repeat: true }).then((map) => { this.base.set(name, map); }, (error) => { this.base.delete(name); throw error; }));
      return this.base.get(name);
    }));
  }

  /** La geometría ya trae la escala `own`; `scale` es la que se quiere, en repeticiones por metro. */
  get(name, scale, own) {
    const map = this.base.get(name).clone();
    map.repeat.setScalar(scale / own);
    this.made.push(map);
    return map;
  }

  drop(map) { this.made.splice(this.made.indexOf(map), 1); map.dispose(); }
  dispose() { this.made.forEach((map) => map.dispose()); this.base.forEach((map) => map.isTexture && map.dispose()); }
}

const FADE = 0.8; // segundos que tarda en cambiar de color o de luz
const CYCLE = 14; // segundos de una vuelta del neón que cambia solo
const mixed = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const blend = (a, b, k) => Object.fromEntries(LAYERS.map((l) => [l, mixed(a[l], b[l], k)]));

/**
 * Un cuarto listo para usarse. `look` viene de cuarto.js; `light` es la versión ligera para
 * teléfonos lentos: la misma sala con la mitad de detalle en la luz y sin reflejo en el vidrio.
 */
class Cuarto {
  constructor({ id, gl, geo, buffer, at, tiles, light, view }) {
    Object.assign(this, { gl, tiles, light, view, group: new THREE.Group(), byName: new Map(), k: 1, time: 0, since: 0 });
    geo.groups.forEach((g) => {
      const material = materialFor(g, { tiles, light });
      const mesh = new THREE.Mesh(geometryOf(g, buffer, at), material);
      mesh.matrixAutoUpdate = false;
      if (material.transparent) mesh.renderOrder = 3;
      this.group.add(mesh);
      const list = this.byName.get(g.mat) ?? [];
      list.push({ g, material, tile: g.tile, scale: g.scale, from: material.color.clone(), to: material.color.clone() });
      this.byName.set(g.mat, list);
    });
    this.group.add(view.group);
    this.surfaces = [...this.byName.values()].flat();
    this.id = id;
  }

  /** Cambia de aspecto. Primero baja lo que falte, y solo entonces empieza a cambiar: nunca se ve a medias. */
  async wear(look, now) {
    this.asked = look;
    const names = Object.values(look.paint).map((p) => p.tile).filter(Boolean);
    await Promise.all([this.tiles.need(names), this.light.need(look.luz), this.view.need(look.view)]);
    if (this.asked !== look || this.gone) return; // mientras bajaba, el cliente ya eligió otra cosa
    this.surfaces.forEach((s) => {
      const p = look.paint[s.g.mat];
      if (!p) return;
      const tile = p.tile ?? s.g.tile;
      const scale = p.tile ? p.scale : s.g.scale;
      if (tile && (tile !== s.tile || scale !== s.scale)) {
        const old = s.material.map;
        s.material.map = this.tiles.get(tile, scale, s.g.scale);
        if (s.material.roughnessMap) s.material.roughnessMap = s.material.map;
        this.tiles.drop(old);
        Object.assign(s, { tile, scale });
      }
      s.from.copy(s.material.color);
      s.to.set(p.color).multiplyScalar(tile ? p.gain ?? 2 : 1);
    });
    this.from = this.weights ?? look.luz;
    this.fromExposure = this.exposure ?? look.exposure;
    this.look = look;
    this.view.show(look.view, look.outside);
    this.k = now ? 1 : 0;
    this.time = 0;
    this.pending = true;
  }

  /** Avanza un cuadro. Devuelve true mientras algo siga cambiando. */
  tick(delta, camera, slow) {
    this.view.follow(camera);
    if (!this.look) return false;
    const { look } = this;
    const cycling = look.cambia && this.k >= 1;
    if (!this.pending && !cycling) return false;
    this.k = Math.min(1, this.k + delta / FADE);
    const done = this.k >= 1;
    const e = this.k * this.k * (3 - 2 * this.k);
    let to = look.luz;
    if (cycling) {
      this.time += delta;
      this.since += delta;
      // El neón va despacio: con unos pocos cambios por segundo se ve continuo y casi no cuesta.
      if (!this.pending && this.since < (slow ? 0.25 : 0.066)) return true;
      this.since = 0;
      const w = (1 - Math.cos((this.time / CYCLE) * Math.PI * 2)) / 2;
      const strength = (c) => Math.max(...c);
      const { led, led2 } = look.luz;
      const a = strength(led);
      const b = strength(led2);
      to = { ...look.luz, led: mixed(led, led2.map((v) => (v * a) / b), w), led2: mixed(led2, led.map((v) => (v * b) / a), w) };
    }
    this.weights = done ? to : blend(this.from, to, e);
    this.exposure = this.fromExposure + (look.exposure - this.fromExposure) * e;
    this.gl.toneMappingExposure = this.exposure;
    // El reflejo se rehace al empezar y al terminar; en el neón que cambia, cada tanto.
    const reflect = !this.light.env || (this.pending && done) || (cycling && this.time - (this.lastReflect ?? 0) > 1.5);
    if (reflect) this.lastReflect = this.time;
    this.light.mix(this.weights, reflect);
    this.surfaces.forEach(({ g, material, from, to: color }) => {
      if (this.pending) material.color.lerpColors(from, color, e);
      material.lightMapIntensity = this.light.top[g.map] * Math.PI * (g.mat === 'velo' ? 0.8 : 1);
      if (material.isMeshStandardMaterial) { material.envMap = this.light.env.texture; material.envMapIntensity = this.light.top.reflejo; }
      if (g.emit) material.emissive.fromArray(this.weights[g.glow]).multiply(tint.set(g.color)).multiplyScalar(g.glow === 'led' ? 2.4 : g.emit * 1.9);
    });
    this.view.blend(e, this.light, look.view === 'noche' ? 1 : 0.5);
    if (this.pending && done) {
      this.pending = false;
      if (!look.cambia) this.light.rest();
    }
    return this.pending || look.cambia;
  }

  dispose() {
    this.gone = true;
    this.surfaces.forEach(({ material }) => material.dispose());
    this.group.traverse((o) => o.geometry?.dispose());
    this.view.dispose();
    this.tiles.dispose();
    this.light.dispose();
  }
}

const tint = new THREE.Color();

/** Arma la sala con el aspecto pedido. Quien la pide la suelta con `dispose()`. */
export async function buildRoom(id, { gl, look, light: lean }) {
  const loader = new THREE.TextureLoader();
  const tiles = new Tiles(loader);
  const data = await bytes(id);
  const { buffer, byteOffset } = data;
  const length = new DataView(buffer, byteOffset).getUint32(0, true);
  const geo = JSON.parse(new TextDecoder().decode(data.subarray(4, 4 + length)));
  await tiles.need([...new Set(geo.groups.map((g) => g.tile).filter(Boolean))]);
  const light = new LuzDelCuarto({
    gl, tops: geo.light, load: (name) => texture(loader, `${id}-${name}`),
    size: lean ? { muebles: 1024, cuarto: 768 } : { muebles: 2048, cuarto: 1536 },
  });
  const view = ventana(EXTRAS[id].window, { load: (file) => texture(loader, file), lean });
  const room = new Cuarto({ id, gl, geo, buffer, at: byteOffset + 4 + length, tiles, light, view });
  try { await room.wear(look, true); } catch (error) { room.dispose(); throw error; }
  return room;
}
