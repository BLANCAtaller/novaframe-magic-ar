// Sonido de las obras animadas con código. Usa un solo AudioContext para todas: iOS permite pocos.
import { montarSonido } from "./taller/sonidos.js";

export function createMagicSound() {
  let context;
  let output;
  let recording = null;
  let isOn = false;
  let wanted = [];
  const active = new Map(); // id -> { sound, gain }

  function sync() {
    if (!context) return;
    const list = isOn && !document.hidden ? wanted : [];
    for (const [id, { sound, gain }] of active) {
      if (list.some((item) => item.id === id)) continue;
      sound.parar();
      setTimeout(() => gain.disconnect(), 800);
      active.delete(id);
    }
    for (const { id, sonido, volumen } of list) {
      if (active.has(id)) continue;
      const gain = context.createGain();
      gain.gain.value = volumen / 100;
      gain.connect(output);
      const sound = montarSonido(context, gain, sonido);
      sound.entrada(context.currentTime + 0.05);
      active.set(id, { sound, gain });
    }
  }

  const connected = new WeakSet();
  function open() {
    if (!context) {
      context = new (window.AudioContext ?? window.webkitAudioContext)();
      // Evita que truene cuando suenan tres obras a la vez.
      output = context.createDynamicsCompressor();
      output.connect(context.destination);
    }
    context.resume().catch(() => {});
  }

  const timer = setInterval(() => {
    if (context?.state !== "running") return;
    for (const { sound } of active.values()) sound.programar(context.currentTime + 0.05, context.currentTime + 0.6);
  }, 200);
  document.addEventListener("visibilitychange", sync);

  return {
    // Encender tiene que llamarse dentro de un toque: antes de eso el navegador no deja sonar.
    setOn(value) {
      isOn = value;
      if (isOn) open();
      sync();
    },
    // `sounds`: [{ id, sonido, volumen }] de lo que se ve en este momento.
    setPlaying(sounds) {
      wanted = sounds.filter(({ sonido }) => sonido && sonido !== "ninguno");
      sync();
    },
    // La campanita de cuando un toque hace estallar algo en esa obra.
    strike(id) {
      active.get(id)?.sound.golpe(context.currentTime + 0.01);
    },
    // Un momento fuerte de la obra (rompe la ola, se encienden las estrellas): suena dentro de `delay`
    // segundos y dura `duration`; `count` es cuántas figuras lo hacen.
    moment(id, name, delay, duration, count) {
      // Con el sonido apagado o en pausa se pierde a propósito: guardado, sonaría tarde y todo junto.
      if (context?.state !== "running") return;
      active.get(id)?.sound.momento(name, context.currentTime + 0.02 + delay, duration, count);
    },
    // Lo que suena, para meterlo al video. `videos` son los <video> de las obras; `voice`, el
    // micrófono si la persona lo aceptó. Devuelve null si no hay nada que grabar.
    startRecording(videos, voice) {
      if (!isOn && !voice) return null;
      open();
      recording = context.createMediaStreamDestination();
      output.connect(recording);
      if (voice) context.createMediaStreamSource(voice).connect(recording);
      // A partir de aquí el sonido del video sale por `output`. Solo se puede hacer una vez por video.
      if (isOn) {
        for (const video of videos) {
          if (connected.has(video)) continue;
          connected.add(video);
          context.createMediaElementSource(video).connect(output);
        }
      }
      return recording.stream;
    },
    stopRecording() {
      if (recording) output.disconnect(recording);
      recording = null;
    },
    dispose() {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
      context?.close();
    },
  };
}
