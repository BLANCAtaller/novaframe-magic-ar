// Motor AR: une el seguimiento de MindAR con la obra animada en Three.js.
// No sabe nada de React; MagicScanner lo maneja con start() y dispose().
import * as THREE from "three";
import { MindARThree } from "mind-ar/dist/mindar-image-three.prod.js";
import { isRevealing, printedArea, REVEAL_SECONDS } from "./magic-rules";
import { brickVertexShader, brickFragmentShader } from "./brick-shader";

// Si MindAR falla al preparar el seguimiento, su promesa nunca termina y la persona
// se quedaría mirando "Preparando" para siempre.
const START_TIMEOUT_MS = 45000;

const ROWS = 32;

class PhoneMindAR extends MindARThree {
  // MindAR se traga el motivo del fallo (rechaza con `undefined`). Pedimos la cámara nosotros
  // para poder decir si faltó permiso, si está ocupada o si el navegador no la soporta.
  async _startVideo() {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw Object.assign(new Error("getUserMedia no disponible"), { name: "UnsupportedBrowser" });
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: "environment",
        // Por defecto llega 640x480, que se ve borroso a pantalla completa. Más de esto
        // hace lento el seguimiento, que analiza cada cuadro a esta misma resolución.
        width: { ideal: 960 },
        height: { ideal: 720 },
      },
    });

    // Si cerraron la pantalla mientras se pedía el permiso, hay que apagar la cámara aquí:
    // dispose() ya corrió y no alcanzó a ver este stream.
    if (this.disposed) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    Object.assign(video.style, {
      position: "absolute",
      top: "0",
      left: "0",
      zIndex: "-2",
      // MindAR ensancha la cámara más allá de la pantalla para llenarla. Tailwind pone
      // max-width: 100% a todo <video>; eso la encogía y la obra quedaba descuadrada.
      maxWidth: "none",
    });
    video.srcObject = stream;
    this.video = video;
    this.container.appendChild(video);
    // play() también espera a los metadatos, así que al terminar ya hay ancho y alto.
    await video.play();
  }

  async _startAR() {
    if (this.disposed) return;
    await super._startAR();
  }

  // MindAR llama a resize() con cada giro del teléfono, pero falla si el controlador
  // todavía no existe (por ejemplo, al girar con el aviso de permiso abierto).
  resize() {
    if (this.controller && !this.disposed) super.resize();
  }

  dispose() {
    this.disposed = true;
    this.controller?.dispose();
    this.video?.srcObject?.getTracks().forEach((track) => track.stop());
    this.video?.remove();
    this.renderer.setAnimationLoop(null);
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.cssRenderer.domElement.remove();
  }
}

// Un solo objeto instanciado: cientos de ladrillos en una sola llamada de dibujo.
function createBricks({ texture, config }) {
  const { aspect, print, videoVisibleRange, videoShiftX } = config;
  const area = printedArea({ aspect, print });
  // Las columnas siguen la proporción del cuadro para que los ladrillos salgan cuadrados.
  const columns = Math.round((ROWS * print.width) / print.height);
  const count = columns * ROWS;

  const geometry = new THREE.InstancedBufferGeometry();
  const box = new THREE.BoxGeometry(1, 1, 1);
  geometry.index = box.index;
  geometry.setAttribute("position", box.attributes.position);
  geometry.setAttribute("normal", box.attributes.normal);

  const cells = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    cells[i * 3] = i % columns;
    cells[i * 3 + 1] = Math.floor(i / columns);
    cells[i * 3 + 2] = Math.random();
  }
  geometry.setAttribute("cell", new THREE.InstancedBufferAttribute(cells, 3));
  geometry.instanceCount = count;

  const material = new THREE.ShaderMaterial({
    vertexShader: brickVertexShader,
    fragmentShader: brickFragmentShader,
    uniforms: {
      map: { value: texture },
      grid: { value: new THREE.Vector2(columns, ROWS) },
      aspect: { value: aspect },
      area: { value: new THREE.Vector4(area.x, area.y, area.width, area.height) },
      videoShiftX: { value: videoShiftX },
      visibleRange: { value: new THREE.Vector2(...videoVisibleRange) },
      reveal: { value: 0 },
    },
  });

  const mesh = new THREE.Mesh(geometry, material);
  // El shader mueve los vértices, así que Three.js no puede calcular bien si está en pantalla.
  mesh.frustumCulled = false;
  return { mesh, uniforms: material.uniforms, dispose: () => { geometry.dispose(); material.dispose(); } };
}

export function createMagicEngine({ container, video, config, onFound, onLost, onFailure }) {
  let ar;
  let bricks;
  let targetUrl;
  let disposed = false;
  let isTracked = false;

  const texture = new THREE.VideoTexture(video);
  const playArtwork = () => video.play().catch((error) => {
    // pause() cancela un play() pendiente con AbortError: no es un bloqueo, no hay que insistir.
    if (error.name !== "NotAllowedError" || !isTracked || disposed) return;
    // iOS puede negar la reproducción con sonido si pasó mucho desde el último toque.
    // Sin sonido siempre la permite, y es mejor verla muda que congelada.
    video.muted = true;
    return video.play().catch((cause) => console.warn("No se pudo reproducir la obra:", cause));
  });

  const handleVideoError = () => onFailure(video.error);

  const handleVisibility = () => {
    if (document.hidden) {
      video.pause();
      return;
    }
    // Al volver de otra app, iOS deja en pausa la imagen de la cámara.
    ar?.video?.play().catch(() => {});
    if (isTracked) playArtwork();
  };

  async function start() {
    // Pudo fallar en la precarga, antes de que existiera este motor.
    if (video.error) video.load();
    video.addEventListener("error", handleVideoError);

    // MindAR nunca avisa si el archivo de reconocimiento no carga; lo bajamos nosotros.
    const response = await fetch(config.target);
    if (!response.ok) throw new Error(`No se pudo cargar ${config.target}: ${response.status}`);
    const target = await response.blob();
    if (disposed) return;
    targetUrl = URL.createObjectURL(target);

    ar = new PhoneMindAR({
      container,
      imageTargetSrc: targetUrl,
      uiScanning: "no",
      uiLoading: "no",
      uiError: "no",
      // Los valores anteriores (0.0001 y 0.1) suavizaban tanto que la obra se quedaba atrás.
      filterMinCF: 0.001,
      filterBeta: 1000,
      // Aguanta un parpadeo breve del seguimiento sin reiniciar la animación.
      missTolerance: 10,
    });
    // Un iPhone reporta 3; dibujar a 2 se ve igual y calienta mucho menos el teléfono.
    ar.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    bricks = createBricks({ texture, config });
    const anchor = ar.addAnchor(0);
    anchor.group.add(bricks.mesh);

    anchor.onTargetFound = () => {
      isTracked = true;
      playArtwork();
      onFound();
    };
    anchor.onTargetLost = () => {
      isTracked = false;
      // Al reencontrar el cuadro los ladrillos se arman otra vez desde cero.
      bricks.uniforms.reveal.value = 0;
      video.pause();
      onLost();
    };

    await ar._startVideo();
    if (disposed) return;
    ar.video.srcObject.getVideoTracks()[0].addEventListener("ended", () => onFailure({ name: "CameraEnded" }));

    // El tiempo límite empieza después del permiso: responderlo puede tardar lo que sea.
    let timeoutId;
    const timeout = new Promise((_, reject) => {
      timeoutId = setTimeout(() => reject(new Error("El seguimiento no terminó de iniciar")), START_TIMEOUT_MS);
    });
    await Promise.race([ar._startAR(), timeout]).finally(() => clearTimeout(timeoutId));
    if (disposed) return;

    document.addEventListener("visibilitychange", handleVisibility);

    let lastTime = performance.now();
    ar.renderer.setAnimationLoop(() => {
      const now = performance.now();
      const step = (now - lastTime) / 1000 / REVEAL_SECONDS;
      lastTime = now;

      // `version` sube cuando Three.js recibe el primer cuadro del video. Antes de eso
      // los ladrillos saldrían negros y taparían la obra.
      if (isTracked && texture.version > 0) {
        const { reveal } = bricks.uniforms;
        const showing = isRevealing({ time: video.currentTime, duration: video.duration });
        reveal.value = THREE.MathUtils.clamp(reveal.value + (showing ? step : -step), 0, 1);

        // Repetimos a mano, no con `loop`, para esperar a que se retire el último ladrillo.
        if (video.ended && reveal.value === 0) {
          video.currentTime = 0;
          playArtwork();
        }
      }
      ar.renderer.render(ar.scene, ar.camera);
    });
  }

  function dispose() {
    disposed = true;
    document.removeEventListener("visibilitychange", handleVisibility);
    video.removeEventListener("error", handleVideoError);
    video.pause();
    ar?.dispose();
    bricks?.dispose();
    texture.dispose();
    if (targetUrl) URL.revokeObjectURL(targetUrl);
  }

  return { start, dispose };
}
