import * as THREE from 'three';

/**
 * La luz del cuarto viene calculada en cuatro capas: día, focos y dos tiras de color. Aquí se
 * suman en una sola imagen, cada una con su peso y su color. Se hace una vez por cambio y no en
 * cada cuadro, así que un cuarto de noche cuesta lo mismo que uno de día.
 */
export const LAYERS = ['dia', 'focos', 'led', 'led2'];
const MAPS = ['muebles', 'cuarto', 'reflejo'];

const vertexShader = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
const fragmentShader = `
  varying vec2 vUv;
  uniform sampler2D dia, focos, led, led2;
  uniform vec3 wdia, wfocos, wled, wled2;
  uniform float shift;
  void main() {
    vec2 at = vec2( fract( vUv.x + shift ), vUv.y );
    vec3 c = texture2D( dia, at ).rgb * wdia + texture2D( focos, at ).rgb * wfocos + texture2D( led, at ).rgb * wled + texture2D( led2, at ).rgb * wled2;
    // Grano menor a un tono: sin él, los degradados del muro salen en franjas.
    float grain = fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - 0.5;
    gl_FragColor = vec4( c + grain * 0.0078 * pow( max( c, vec3( 0.0004 ) ), vec3( 0.56 ) ), 1.0 );
  }`;

export class LuzDelCuarto {
  /** `load(nombre)` baja una imagen; `tops` es el tope con que se guardó cada una; `size`, los pixeles de cada mapa. */
  constructor({ gl, load, tops, size }) {
    Object.assign(this, { gl, load, tops });
    this.files = new Map();
    this.top = { muebles: 1, cuarto: 1, reflejo: 1 };
    const target = (w, h, mipmaps) => {
      const rt = new THREE.WebGLRenderTarget(w, h, {
        colorSpace: THREE.SRGBColorSpace, depthBuffer: false, generateMipmaps: mipmaps,
        minFilter: mipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter,
      });
      rt.texture.channel = w === h ? 1 : 0;
      rt.texture.anisotropy = mipmaps ? 4 : 1;
      return rt;
    };
    this.targets = { muebles: target(size.muebles, size.muebles, true), cuarto: target(size.cuarto, size.cuarto, true), reflejo: target(1024, 512, false) };
    this.targets.reflejo.texture.mapping = THREE.EquirectangularReflectionMapping;
    this.targets.reflejo.texture.wrapS = THREE.RepeatWrapping;
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    this.black.needsUpdate = true;
    const uniforms = { shift: { value: 0 } };
    LAYERS.forEach((k) => { uniforms[k] = { value: this.black }; uniforms[`w${k}`] = { value: new THREE.Vector3() }; });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false }));
    this.quad.frustumCulled = false;
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.pmrem = new THREE.PMREMGenerator(gl);
  }

  /** Baja las capas que hagan falta para esos pesos. La de neón solo la descarga quien la usa. */
  async need(weights) {
    const used = LAYERS.filter((k) => weights[k].some((v) => v > 0));
    await Promise.all(used.flatMap((k) => MAPS.map((m) => {
      const name = `${m}-${k}`;
      if (!this.files.has(name)) {
        this.files.set(name, this.load(name).then((map) => {
          map.colorSpace = THREE.SRGBColorSpace;
          map.generateMipmaps = false;
          map.minFilter = THREE.LinearFilter;
          this.files.set(name, map);
        }).catch((error) => { this.files.delete(name); throw error; }));
      }
      return this.files.get(name);
    })));
  }

  /** Suma las capas. `reflect`: también rehace el reflejo del piso, que cuesta más. */
  mix(weights, reflect) {
    const { gl, quad } = this;
    const u = quad.material.uniforms;
    const before = gl.getRenderTarget();
    (reflect ? MAPS : MAPS.slice(0, 2)).forEach((m) => {
      const ready = LAYERS.map((k) => { const map = this.files.get(`${m}-${k}`); return map?.isTexture && weights[k].some((v) => v > 0) ? map : null; });
      const top = Math.max(1e-3, LAYERS.reduce((sum, k, i) => sum + (ready[i] ? Math.max(...weights[k]) * this.tops[`${m}-${k}`] : 0), 0));
      LAYERS.forEach((k, i) => {
        u[k].value = ready[i] ?? this.black;
        u[`w${k}`].value.fromArray(weights[k]).multiplyScalar((ready[i] ? this.tops[`${m}-${k}`] : 0) / top);
      });
      u.shift.value = m === 'reflejo' ? 0.25 : 0; // Blender y three no empiezan a contar el giro en el mismo lugar
      this.top[m] = top;
      gl.setRenderTarget(this.targets[m]);
      gl.render(quad, this.camera);
    });
    gl.setRenderTarget(before);
    if (reflect) this.env = this.pmrem.fromEquirectangular(this.targets.reflejo.texture, this.env);
  }

  /** Suelta de la tarjeta gráfica las imágenes sueltas: ya están sumadas. Si se cambia la luz, vuelven a subir. */
  rest() { this.files.forEach((map) => map.isTexture && map.dispose()); }

  dispose() {
    this.rest();
    this.files.clear();
    Object.values(this.targets).forEach((rt) => rt.dispose());
    this.env?.dispose();
    this.pmrem.dispose();
    this.black.dispose();
    this.quad.geometry.dispose();
    this.quad.material.dispose();
  }
}
