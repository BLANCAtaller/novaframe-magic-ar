// Arma un cuarto con el mismo código de la tienda y lo retrata desde donde se le pida.
import * as THREE from 'three';
import { buildRoom } from '../../../src/components/sala/salaHorneada.js';
import { lookOf, START, themed } from '../../../src/components/sala/cuarto.js';
window.lista = async ({ id, tema, luz, W, H, at, to, fov, shift = 0 }) => {
  const gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); gl.setSize(W, H, false); document.body.replaceChildren(gl.domElement);
  const look = lookOf({ ...START, ...(tema ? themed(tema) : {}), ...(luz ? { luz } : {}) }, id);
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = look.exposure;
  const room = await buildRoom(id, { gl, look, light: false }); const scene = new THREE.Scene(); scene.add(room.group);
  window.shoot = (o) => {
    const cam = new THREE.PerspectiveCamera(o.fov, W / H, 0.04, 18); cam.position.set(...o.at); cam.lookAt(...o.to);
    if (o.shift) cam.setViewOffset(W, H, 0, o.shift, W, H);
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    for (let i = 0; i < 4; i += 1) room.tick(1, cam, false);
    room.view.follow(cam); gl.render(scene, cam); return gl.info.render.triangles;
  };
  return window.shoot({ at, to, fov, shift });
};
