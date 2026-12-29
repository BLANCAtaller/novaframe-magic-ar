import * as THREE from 'three';
import { gunzipSync } from 'three/examples/jsm/libs/fflate.module.js';

/**
 * Carga una sala hecha en Blender (scripts/salas3d). La luz, las sombras y sus rebotes ya
 * vienen calculados en dos imágenes, así que el teléfono solo pega texturas: se ve como
 * foto y gira más fluido que con luces en vivo.
 *
 * Coordenadas: metros, el muro de los cuadros es z = 0 y el cuarto queda en z > 0;
 * y = 0 es el centro de la fila (150 cm del piso).
 */
export const FLOOR = -1.5;
export const HALF_WIDTH = 3.2;
export const DEPTH = 6.4;
export const CEILING = 1.28;

const BASE = '/salas3d/';
const BAKED = ['sala', 'recamara', 'oficina'];
export const isModeled = (room) => BAKED.includes(room.id);

/** Lo que cada sala necesita además de su archivo: ventana, brillo y muebles que hay que rodear. */
export const EXTRAS = {
  sala: {
    view: { file: 'v-jardin', power: 1.5 }, exposure: 0.62, art: 0.93, focus: 2.3,
    solid: [[-1.2, 1.2, 0, 1.05, 0.95], [1.27, 1.78, 0, 0.75, 1.1], [1.88, 2.36, 0, 0.68, 1.75], [-0.46, 0.46, 1.3, 2.2, 0.5], [0.4, 2.2, 6, 6.4, 2.1]],
  },
  recamara: {
    view: { file: 'v-jardin', power: 1.2 }, exposure: 0.7, art: 0.84, focus: 2.1,
    solid: [[-1.08, 1.08, 0, 2.3, 0.95], [-1.72, -1.13, 0, 0.46, 1.1], [1.13, 1.72, 0, 0.46, 1.1], [-0.66, 0.66, 2.25, 2.75, 0.52], [-2.4, -1.6, 5.2, 6.1, 0.46]],
  },
  oficina: {
    view: { file: 'v-ciudad', power: 1.5 }, exposure: 0.6, art: 0.88, focus: 2.15,
    solid: [[-1.08, 1.08, 0, 0.72, 1.05], [-0.65, 0.05, 0.85, 1.45, 0.92], [-3, -2.1, 0.2, 1.1, 1.75], [-0.25, 2.05, 6, 6.4, 1.8]],
  },
};

const cache = new Map();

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

/** El reflejo del cuarto solo aparece donde hay luz: sin esto brilla hasta debajo de la cama. */
function onlyReflections(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps
    .replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '')
    .replace('#ifdef USE_CLEARCOAT', `#ifdef USE_LIGHTMAP
      radiance *= clamp( dot( lightMapIrradiance, vec3( 0.21, 0.72, 0.07 ) ) * 0.9, 0.0, 1.0 );
    #endif
    #ifdef USE_CLEARCOAT`));
}

function materialFor(g, { tiles, light, geo }) {
  const color = new THREE.Color(g.color);
  if (g.emit > 1.5) return new THREE.MeshBasicMaterial({ color: color.multiplyScalar(g.emit * 1.9), vertexColors: true, side: THREE.DoubleSide });
  const map = g.tile ? tiles[g.tile] : null;
  if (map) color.multiplyScalar(2); // las texturas de tela y madera promedian 50% de brillo
  const common = { color, map, lightMap: light[g.map], lightMapIntensity: geo.light[g.map] * Math.PI, side: THREE.DoubleSide };
  // El velo de la ventana: con toda su luz sería una mancha blanca y no se verían los pliegues.
  if (g.emit) return new THREE.MeshLambertMaterial({ ...common, lightMapIntensity: common.lightMapIntensity * 0.1, emissive: new THREE.Color(g.color), emissiveIntensity: g.emit * 0.26 });
  // Telas y muros mate no reflejan nada: el material más ligero que hay.
  if (g.rough >= 0.85) return new THREE.MeshBasicMaterial(common);
  const material = new THREE.MeshStandardMaterial({ ...common, roughness: g.rough, metalness: g.metal, envMapIntensity: geo.light.reflejo });
  if (map) { material.roughnessMap = map; material.roughness = Math.min(1, g.rough * 2); }
  material.onBeforeCompile = onlyReflections;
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
  if (g.emit > 1.5) {
    // Una pantalla de lámpara brilla más a la altura del foco que en las orillas.
    const glow = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) {
      const t = (raw[i * 4 + 1] / 65535 - 0.45) * 2;
      const k = g.mat === 'pantalla' ? 1 - 0.55 * Math.min(1, t * t) : 1;
      glow.set([k, k ** 1.4, k ** 2], i * 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(glow, 3));
  }
  const Index = n > 65535 ? Uint32Array : Uint16Array;
  geometry.setIndex(new THREE.BufferAttribute(new Index(buffer, at + g.idx, g.index), 1));
  return geometry;
}

async function build(id) {
  const loader = new THREE.TextureLoader();
  const extra = EXTRAS[id];
  const [data, muebles, cuarto, reflejo, view] = await Promise.all([
    bytes(id), texture(loader, `${id}-muebles`), texture(loader, `${id}-cuarto`), texture(loader, `${id}-reflejo`), texture(loader, extra.view.file),
  ]);
  const { buffer, byteOffset } = data;
  const length = new DataView(buffer, byteOffset).getUint32(0, true);
  const geo = JSON.parse(new TextDecoder().decode(data.subarray(4, 4 + length)));
  const at = byteOffset + 4 + length;
  const names = [...new Set(geo.groups.map((g) => g.tile).filter(Boolean))];
  const maps = await Promise.all(names.map((name) => texture(loader, `t-${name}`, { repeat: true })));
  const tiles = Object.fromEntries(names.map((name, i) => [name, maps[i]]));
  const light = { muebles, cuarto };
  Object.values(light).forEach((map) => { map.channel = 1; map.anisotropy = 4; });

  const group = new THREE.Group();
  geo.groups.forEach((g) => {
    const mesh = new THREE.Mesh(geometryOf(g, buffer, at), materialFor(g, { tiles, light, geo }));
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
  });
  // Lo que se ve afuera, a un metro del vidrio: al moverse por el cuarto cambia de lugar.
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), new THREE.MeshBasicMaterial({ map: view, color: new THREE.Color().setScalar(extra.view.power) }));
  outside.position.set(-HALF_WIDTH - 1.6, 0.1, 3);
  outside.rotation.y = Math.PI / 2;
  group.add(outside);
  reflejo.mapping = THREE.EquirectangularReflectionMapping;
  return { group, reflejo };
}

/** Promesa compartida por sala; si falla se olvida, para que "inténtalo otra vez" sí vuelva a pedirla. */
export function loadRoom(id) {
  if (!cache.has(id)) cache.set(id, build(id).catch((error) => { cache.delete(id); throw error; }));
  return cache.get(id);
}

export function disposeRoom(id) {
  const pending = cache.get(id);
  cache.delete(id);
  pending?.then(({ group, reflejo }) => {
    group.traverse((o) => {
      o.geometry?.dispose();
      ['map', 'lightMap', 'roughnessMap'].forEach((k) => o.material?.[k]?.dispose());
      o.material?.dispose();
    });
    reflejo.dispose();
  }, () => {});
}
