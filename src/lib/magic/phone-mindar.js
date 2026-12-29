// MindAR adaptado a teléfonos: cámara, óptica y varios cuadros a la vez.
import { MindARThree } from "mind-ar/dist/mindar-image-three.prod.js";
import { focalLength } from "./magic-rules";

// Mientras anima un cuadro, buscar otros cuesta tanto como seguirlo. Hacerlo en 1 de cada 10
// vueltas deja fluido lo que ya se ve, y el cuadro nuevo aparece en menos de un segundo. En un
// teléfono lento esas 10 vueltas pueden ser 10 segundos: por eso también cuenta el tiempo.
const SEARCH_EVERY = 10;
const SEARCH_MS = 1500;
const IGNORE_MS = 2000;

export class PhoneMindAR extends MindARThree {
  constructor({ targetsData, targetCount, ...options }) {
    super({ ...options, imageTargetSrc: null });
    this.targetsData = targetsData;
    this.ignoredUntil = Array(targetCount).fill(0);
  }

  // Tras perder el cuadro, MindAR repite unas vueltas su última posición: ya no es de fiar.
  isTracking(targetIndex) {
    return this.controller.trackingStates[targetIndex].isTracking;
  }

  // Suelta un cuadro que resultó ser otro. Si lo siguiera, ocuparía el lugar de uno verdadero;
  // y sin la pausa, MindAR lo volvería a confundir en la siguiente vuelta.
  ignoreForAWhile(targetIndex) {
    this.ignoredUntil[targetIndex] = performance.now() + IGNORE_MS;
    this.controller.trackingStates[targetIndex].isTracking = false;
  }

  // MindAR crea su controlador y lo usa enseguida, sin dejar un punto para configurarlo.
  // Con este setter lo ajustamos justo al nacer.
  set controller(controller) {
    this._controller = controller;
    if (!controller) return;

    // MindAR supone una lente de 45°, pero la cámara principal de un teléfono abre unos 62°.
    // Con la lente equivocada, al ver el cuadro de lado la obra se salía de su borde.
    const { inputWidth: width, inputHeight: height } = controller;
    const f = focalLength(width, height);
    controller.projectionTransform = [[f, 0, width / 2], [0, f, height / 2], [0, 0, 1]];
    controller.projectionMatrix = controller._glProjectionMatrix({
      projectionTransform: controller.projectionTransform,
      width,
      height,
      near: 10,
      far: 100000,
    });

    // Ya los descargamos y revisamos nosotros; MindAR solo sabe pedirlos por dirección.
    controller.addImageTargets = async () => controller.addImageTargetsFromBuffer(this.targetsData);

    const search = controller._detectAndMatch.bind(controller);
    let turn = 0;
    let lastSearch = 0;
    controller._detectAndMatch = async (image, targetIndexes) => {
      const candidates = targetIndexes.filter((index) => performance.now() > this.ignoredUntil[index]);
      const isTracking = controller.trackingStates.some((state) => state.isTracking);
      // Un cuadro que se acaba de perder por un temblor se busca en cada vuelta. Si esperara su
      // turno, MindAR lo daría por perdido y su animación empezaría otra vez desde cero.
      const isRecovering = candidates.some((index) => controller.trackingStates[index].showing);
      const isDue = ++turn % SEARCH_EVERY === 0 || performance.now() - lastSearch > SEARCH_MS;
      const isWaiting = isTracking && !isRecovering && !isDue;
      if (isWaiting || candidates.length === 0) return { targetIndex: -1, modelViewTransform: null };
      const found = await search(image, candidates);
      // Se cuenta desde que terminó: si buscar es lo lento, no debe acaparar el teléfono.
      lastSearch = performance.now();
      return found;
    };
  }

  get controller() {
    return this._controller;
  }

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
