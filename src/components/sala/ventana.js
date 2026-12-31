import * as THREE from 'three';
import { FLOOR, HALF_WIDTH } from './medidas.js';

/**
 * Lo que se ve por la ventana. Una foto plana pegada afuera se delataba al voltear: esto es una
 * vista panorámica que envuelve la ventana y se mueve con quien camina, como algo que está lejos.
 */
const RADIUS = 8;
const LOW = -35; // grados que cubre la vista hacia abajo y hacia arriba
const HIGH = 45;
const NEAR = { jardin: 0.35, ciudad: 0.94 }; // 1: tan lejos que no cambia de lugar al caminar

function dome() {
  const across = 48;
  const up = 24;
  const position = [];
  const uv = [];
  const index = [];
  for (let j = 0; j <= up; j += 1) {
    const el = THREE.MathUtils.lerp(-88, 88, j / up);
    for (let i = 0; i <= across; i += 1) {
      const az = THREE.MathUtils.lerp(-Math.PI / 2, Math.PI / 2, i / across);
      const e = (el * Math.PI) / 180;
      position.push(-Math.cos(e) * Math.cos(az) * RADIUS, Math.sin(e) * RADIUS, -Math.cos(e) * Math.sin(az) * RADIUS);
      uv.push(i / across, (el - LOW) / (HIGH - LOW));
    }
  }
  for (let j = 0; j < up; j += 1) for (let i = 0; i < across; i += 1) { const a = j * (across + 1) + i; index.push(a, a + 1, a + across + 1, a + 1, a + across + 2, a + across + 1); }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}

// Los saltos de línea importan: three solo reconoce un #include al empezar la línea
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

/** `load(archivo)` baja una vista. `lean`: sin el reflejo en el vidrio. */
export function ventana({ place, z, y }, { load, lean }) {
  const group = new THREE.Group();
  const files = new Map();
  const outside = new THREE.Mesh(dome(), new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { a: { value: null }, b: { value: null }, k: { value: 1 }, pa: { value: 1 }, pb: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D a, b; uniform float k, pa, pb;
      void main() { gl_FragColor = vec4( mix( texture2D( a, vUv ).rgb * pa, texture2D( b, vUv ).rgb * pb, k ), 1.0 ); ${OUT} }`,
  }));
  const home = new THREE.Vector3(-HALF_WIDTH, -0.1, (z[0] + z[1]) / 2);
  outside.position.copy(home);
  outside.frustumCulled = false;
  group.add(outside);

  // El vidrio devuelve un poco del cuarto. De día casi no se nota; de noche es lo que hace creíble a la ventana.
  const glass = lean ? null : new THREE.Mesh(new THREE.PlaneGeometry(z[1] - z[0], y[1] - y[0]), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { map: { value: null }, power: { value: 0 } },
    vertexShader: 'varying vec3 at; void main() { vec4 w = modelMatrix * vec4( position, 1.0 ); at = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 at; uniform sampler2D map; uniform float power;
      void main() {
        vec3 v = normalize( at - cameraPosition );
        vec3 r = vec3( - v.x, v.yz );
        vec3 far = max( ( vec3( 3.2, 1.28, 6.4 ) - at ) / r, ( vec3( -3.2, -1.5, 0.0 ) - at ) / r );
        vec3 d = normalize( at + r * min( min( far.x, far.y ), far.z ) - vec3( 0.0, -0.2, 2.6 ) );
        vec2 uv = vec2( atan( d.z, d.x ) * 0.15915494 + 0.5, asin( clamp( d.y, -1.0, 1.0 ) ) * 0.31830989 + 0.5 );
        float fresnel = 0.09 + 0.8 * pow( 1.0 - abs( v.x ), 5.0 );
        // Sin el corte del giro (donde termina la imagen) no sale una raya vertical.
        gl_FragColor = vec4( textureLod( map, uv, 0.0 ).rgb * power * fresnel, 1.0 ); ${OUT}
      }`,
  }));
  if (glass) {
    glass.position.set(-HALF_WIDTH - 0.07, FLOOR + (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
    glass.rotation.y = Math.PI / 2;
    glass.renderOrder = 2;
    group.add(glass);
  }

  return {
    group,
    need(hour) {
      const file = `v-${place}-${hour}`;
      if (!files.has(hour)) files.set(hour, load(file).then((map) => { files.set(hour, map); }, (error) => { files.delete(hour); throw error; }));
      return files.get(hour);
    },
    show(hour, power) {
      const u = outside.material.uniforms;
      u.a.value = u.b.value ?? files.get(hour);
      u.pa.value = u.b.value ? u.pb.value : power;
      u.b.value = files.get(hour);
      u.pb.value = power;
    },
    blend(k, light, strength) {
      outside.material.uniforms.k.value = k;
      if (!glass) return;
      glass.material.uniforms.map.value = light.targets.reflejo.texture;
      glass.material.uniforms.power.value = light.top.reflejo * strength;
    },
    follow(camera) { outside.position.lerpVectors(home, camera.position, NEAR[place]); },
    dispose() {
      files.forEach((map) => map.isTexture && map.dispose());
      outside.material.dispose();
      glass?.material.dispose();
    },
  };
}
