// Sonido de las obras animadas con código. Usa un solo AudioContext para todas: iOS permite pocos.
import { musicLeader } from "./magic-rules.js";
import { CON_MUSICA, crearMusica } from "./taller/musica.js";
import { montarSonido } from "./taller/sonidos.js";

// `tunes`: los sonidos que podrían hacer falta, para tenerlos listos.
export function createMagicSound(tunes = []) {
  let context;
  let output;
  let recording = null;
  let isOn = false;
  let wanted = [];
  // Dos músicas a la vez chocan: con varios cuadros la lleva uno y los demás dejan solo su ambiente.
  // `clock` es el cuadro que marca los compases; en una colección es el primero de los que se ven.
  let leader = null; // { id, clock }
  const active = new Map(); // id -> { sound, gain, leads }

  function sync() {
    if (!context) return;
    const list = isOn && !document.hidden ? wanted : [];
    for (const [id, { sound, gain }] of active) {
      if (list.some((item) => item.id === id)) continue;
      sound.parar();
      setTimeout(() => gain.disconnect(), 800);
      active.delete(id);
    }
    leader = musicLeader(leader, list.filter(({ sonido }) => CON_MUSICA.includes(sonido)));
    for (const { id, sonido, volumen } of list) {
      const leads = leader?.id === id;
      const previous = active.get(id);
      if (previous?.leads === leads) continue;
      if (previous) {
        previous.sound.parar();
        setTimeout(() => previous.gain.disconnect(), 800);
      }
      const gain = context.createGain();
      gain.gain.value = volumen / 100;
      gain.connect(output);
      const sound = montarSonido(context, gain, sonido, { sinMusica: !leads });
      // Al tomar o soltar la música no se repite el sonido de entrada: el cuadro ya estaba ahí.
      if (!previous) sound.entrada(context.currentTime + 0.05);
      active.set(id, { sound, gain, leads });
    }
  }

  // Los instrumentos se calculan la primera vez que se tocan, y eso detenía la imagen hasta un cuarto de
  // segundo justo al despertar el cuadro. Aquí se tocan antes, en silencio y en ratos cortos, mientras la
  // persona apunta. Quedan guardados en el mismo contexto.
  function prepare() {
    if (context) return;
    create();
    // En pausa hasta que la persona encienda el sonido: así no interrumpe la música de su teléfono.
    context.suspend().catch(() => {});
    const nowhere = context.createGain();
    const names = [...new Set(tunes)].filter((tune) => CON_MUSICA.includes(tune));
    let music;
    let part = 0;
    const next = () => {
      if (context.state === "closed") return;
      if (part === 0) {
        if (!names.length) return;
        music = crearMusica(context, nowhere, names.shift());
      }
      music.tramo(context.currentTime, part);
      music.callar(context.currentTime);
      part = (part + 1) % 6;
      setTimeout(next, 40);
    };
    setTimeout(next, 40);
  }

  const connected = new WeakSet();
  function create() {
    if (context) return;
    context = new (window.AudioContext ?? window.webkitAudioContext)();
    // Evita que truene cuando suenan tres obras a la vez.
    output = context.createDynamicsCompressor();
    output.connect(context.destination);
  }
  function open() {
    create();
    context.resume().catch(() => {});
  }

  const timer = setInterval(() => {
    if (context?.state !== "running") return;
    for (const { sound } of active.values()) sound.programar(context.currentTime + 0.05, context.currentTime + 0.6);
  }, 200);
  document.addEventListener("visibilitychange", sync);

  return {
    prepare,
    // Encender tiene que llamarse dentro de un toque: antes de eso el navegador no deja sonar.
    setOn(value) {
      isOn = value;
      if (isOn) open();
      sync();
    },
    // `sounds`: [{ id, sonido, volumen, members }] de lo que se ve en este momento. `members`, solo en las
    // colecciones, son los cuadros que la forman.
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
      const target = name === "compas" && leader?.clock === id ? leader.id : id;
      active.get(target)?.sound.momento(name, context.currentTime + 0.02 + delay, duration, count);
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
