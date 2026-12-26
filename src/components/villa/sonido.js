/**
 * Sonido de Villa Pug, generado al vuelo con WebAudio: no hay archivos.
 *
 * Mezcla:  música ─┐
 *          efectos ─┼─ maestro ─ compresor ─ salida
 *          ambiente ┘        (más un eco corto compartido y un tope suave)
 *
 * - Música: guitarra, marimba, bajo y cajón. Un tema por lugar; la percusión
 *   entra cuando hay peligro.
 * - Voces: cada personaje "habla" con su propio gruñidito mientras se escribe
 *   su texto.
 * - Ambiente: viento, agua, mar, neblina y los animales de cada tierra.
 * - Animales y demonio: una sola "garganta" (cuerda vocal, boca y aliento) que
 *   cambia de curva según quién la usa. Cada uno trae varias tomas.
 *
 * Los eventos nuevos aceptan `vol` (0 lejos … 1 junto a ti) y `pan` (-1
 * izquierda … 1 derecha). Lo lejano, además, suena más opaco.
 *
 * El navegador no deja sonar nada hasta el primer toque: `despertar()` se
 * llama desde cualquier gesto del jugador.
 */

const CLAVE_VOLUMEN = 'villapug.volumen.v1';

const MAYOR = [0, 2, 4, 5, 7, 9, 11], MENOR = [0, 2, 3, 5, 7, 8, 10], FRIGIA = [0, 1, 4, 5, 7, 8, 10];
const DORICA_TEMA = [0, 2, 3, 5, 7, 9, 10], ARMONICA_TEMA = [0, 2, 3, 5, 7, 8, 11];

/**
 * Temas. `raiz` en semitonos desde La 440; `grados` es el acorde de cada compás
 * (1 a 7); cada compás de melodía tiene un signo por pulso: grado, ' = octava
 * arriba, "," = octava abajo, "." = silencio.
 *
 * `nivel` empareja qué tan fuerte se oye cada tema junto a los demás.
 * `patron` (opcional) cambia el acompañamiento de siempre. Por pulso: `arp` y
 * `bajo` son grados sobre el acorde (null = calla); `rasgueo` usa D (abajo) y u
 * (arriba); `golpes` usa g grave, s seco, m maraca, c madera y h corazón.
 */
const TEMAS = {
  aldea: { raiz: -7, escala: MAYOR, pulso: 0.205, grados: [1, 5, 4, 1, 6, 4, 5, 1], lider: 'marimba', melodia: [
    "5 . 5 6 5 3", "2 . 2 3 2 .", "4 . 4 5 4 2", "3 . . 1 2 3", "6 . 6 7 6 5", "4 . 6 1' . 6", "7 . 5 4 2 7,", "1 . . . . ."] },
  mundo0: { raiz: -5, escala: MENOR, pulso: 0.215, grados: [1, 4, 5, 1, 6, 7, 5, 1], lider: 'guitarra', melodia: [
    "1 . 3 5 . 5 4 3", "4 . 6 1' . . 6 4", "5 . 4 3 2 . 7, .", "1 . . . 5 . . .", "6 . 1' 6 5 . 4 .", "7 . 5 7 2' . . .", "5 . 4 . 2 . 3 .", "1 . . . . . . ."] },
  mundo1: { raiz: -9, escala: MENOR, pulso: 0.25, grados: [1, 6, 4, 5], lider: 'celesta', melodia: [
    "1' . . 5 . . 3 .", ". . 6 . 5 . 3 .", "4 . . 6 . 4 . .", "5 . 7, . 2 . . ."] },
  mundo2: { raiz: -2, escala: MENOR, pulso: 0.23, grados: [1, 7, 6, 5], lider: 'marimba', melodia: [
    "1 3 5 3 1 3 5 .", "7, 2 4 2 7, 2 4 .", "6, 1 3 1 6, 1 3 .", "5, 7, 2 4 3 2 7, ."] },
  mundo3: { raiz: 0, escala: MAYOR, pulso: 0.26, grados: [1, 3, 6, 4], lider: 'celesta', melodia: [
    "5 . 1' . 7 . 5 .", "3 . 7 . 5 . . .", "6 . 1' . 3' . 2' .", "1' . 6 . 4 . . ."] },
  mundo4: { raiz: -8, escala: FRIGIA, pulso: 0.185, grados: [1, 2, 1, 7, 1, 2, 7, 1], lider: 'guitarra', melodia: [
    "1 . 1 3 2 1 . .", "2 . 4 3 2 1 2 .", "3 . 5 4 3 2 1 .", "7, . 2 1 7, . . .", "1' . 1' 7 6 5 . .", "6 . 5 4 3 2 . .", "2 3 4 2 1 7, 2 .", "1 . . . 1 . . ."] },
  mundo5: { raiz: -10, escala: MENOR, pulso: 0.165, grados: [1, 1, 6, 7, 1, 4, 5, 5], lider: 'marimba', melodia: [
    "1 1 . 3 . 1 5 .", "1 1 . 3 . 5 4 3", "6, . 1 3 . 1 6, .", "7, . 2 4 . 2 7, .", "1' . 7 5 . 3 5 .", "4 . 6 1' . 6 4 .", "5 4 3 2 5 4 3 2", "5 . . 2 5 . 7 ."] },
  mundo6: { raiz: -4, escala: MENOR, pulso: 0.275, grados: [1, 5, 6, 3, 4, 1, 2, 5], lider: 'celesta', melodia: [
    "1' . . 7 1' . 5 .", "5 . . 4 5 . 2 .", "3 . 6 . 1' . . .", "7 . 5 . 3 . . .", "4 . 6 . 1' . 6 .", "5 . . 3 1 . . .", "2 . 4 . 6 . 4 .", "5 . . . 7 . . ."] },

  // Las Tierras.
  hondo: { raiz: -7, nivel: 0.72, escala: DORICA_TEMA, pulso: 0.27, grados: [1, 4, 1, 7, 3, 4, 5, 1, 3, 7, 4, 1, 3, 7, 5, 1], lider: 'flauta', melodia: [
    "5 . . 6 5 . 3 .", "4 . . . 6 . 5 .", "3 . 2 . 1 . . .", "2 . 4 . 7, . . .", "3 . 5 . 7 . 6 5", "6 . . 1' 6 . 4 .", "5 . . 4 2 . 3 .", "1 . . . . . . .",
    "7 . . 6 5 . 3 .", "4 . 2 . 7, . 2 .", "6 . . 5 4 . 6 .", "5 . . . 3 . . .", "3' . . 2' 7 . 5 .", "2' . . 7 4 . . .", "5 . 7 . 4 . 2 .", "1 . . . . . . ."],
  patron: { octava: 0, volLider: 0.15, arp: [0, 4, 7, 9, 7, 4, 7, 4], arpCon: 'guitarra', volArp: 0.085, bajo: [0, null, null, null, null, null, 4, null], volBajo: 0.24, golpes: 'g..m..m.', volGolpe: 0.035, colchon: 0.03 } },
  costa: { raiz: -5, nivel: 1.35, escala: MAYOR, pulso: 0.165, grados: [1, 4, 5, 1, 6, 2, 5, 1, 4, 5, 1, 6, 4, 5, 1, 1], lider: 'arpa', melodia: [
    "3 5 1' 5 3 5", "4 6 1' . 6 4", "7, 2 5 4 2 7,", "1 3 5 3 . .", "6 . 1' 6 3 .", "2 4 6 5 4 2", "5 . 4 3 2 7,", "1 . . 5 . .",
    "6 1' 6 . 4 6", "5 . 7 2' 7 5", "3 . 5 1' . 5", "6 5 3 . 1 .", "4 . 6 4 . 6", "7 . 5 4 . 2", "3 . 1 5, . 3", "1 . . . . ."],
  patron: { octava: 1, volLider: 0.17, rasgueo: ['D.uD.u', 'D.D.Du'], volRasgueo: 0.062, bajo: [0, null, null, 4, null, null], volBajo: 0.24, golpes: 'g.sm.s', volGolpe: 0.05 } },
  medianoche: { raiz: -9, nivel: 1.25, escala: ARMONICA_TEMA, pulso: 0.265, grados: [1, 4, 5, 1, 6, 2, 5, 1, 4, 1, 5, 1, 6, 4, 5, 5], lider: 'cajita', melodia: [
    "5 . 3 . 1 .", "4 . . 6 5 4", "2 . 7, . 2 .", "1 . . . . .", "3 . 6 . 1' .", "6 . . 5 4 2", "5 . 4 2 7, .", "1 . . . . .",
    "6 . . 5 4 .", "5 . . 3 1 .", "7, . 2 . 4 .", "3 . . . . .", "6 . 1' . 3' .", "1' . 6 . 4 .", "5 . . 4 2 .", "7, . 2 . 5 ."],
  patron: { octava: 1, volLider: 0.13, desafina: 14, acorde: [0, 0, 1, 0, 1, 0], acordeCon: 'organillo', volAcorde: 0.026, bajo: [0, null, null, null, null, null], volBajo: 0.27, golpes: 'g.m.m.', volGolpe: 0.028, colchon: 0.016 } },
  persecucion: { raiz: -12, escala: FRIGIA, pulso: 0.112, grados: [1, 1, 2, 1, 1, 7, 2, 2], lider: 'cuerdas', melodia: [
    "1' . . . 2' . 1' .", "5 . . . . . 6 .", "2' . . . 4' . 2' .", "1' . 7 . 6 . 5 .", "1' . . . 5' . . .", "4' . 2' . 7 . 4 .", "2' 1' 2' 1' 2' 1' 2' 3'", "4' . 5' . 6' . . ."],
  patron: { octava: 1, volLider: 0.05, disonante: true, sinDescanso: true, arp: [0, 0, 1, 0, 0, 4, 1, 0], arpCon: 'cuerdas', volArp: 0.045, bajo: [0, null, 0, 0, null, 0, 1, null], volBajo: 0.24, golpes: 'hs.h.s.s', volGolpe: 0.1 } },
  canasta: { raiz: -3, nivel: 1.18, escala: MAYOR, pulso: 0.15, grados: [1, 6, 2, 5, 1, 4, 5, 1], lider: 'marimba', melodia: [
    "3 . 5 3 . 1 3 .", "6 . 5 . 3 . 1 .", "4 . 2 4 . 6 . 4", "5 . . 7, 2 . . .", "5 3 . 5 1' . 5 .", "6 . 4 6 . 1' . .", "7 6 5 . 4 . 2 .", "1 . 1 . 1' . . ."],
  patron: { octava: 1, volLider: 0.17, arp: [null, 4, null, 2, null, 4, null, 2], arpCon: 'pizzi', arpOctava: 0, volArp: 0.09, bajo: [0, null, null, null, 4, null, null, null], volBajo: 0.24, golpes: 'g.c.mcc.', volGolpe: 0.05 } },
  boutique: { raiz: -4, escala: MAYOR, pulso: 0.205, grados: [1, 6, 2, 5, 3, 6, 2, 5], lider: 'clarinete', melodia: [
    "5 . . 7 6 . 5 .", "3 . . . 1 . 2 3", "4 . . 6 5 . 4 .", "2 . . . . . 7, .", "7 . . 6 5 . 3 .", "1' . . . 6 . . .", "4 . 6 . 1' . 6 .", "5 . . 4 2 . . ."],
  patron: { octava: 0, volLider: 0.1, arp: [0, null, 4, 6, null, 4, 2, null], arpCon: 'guitarra', arpOctava: 0, volArp: 0.1, acorde: [0, 0, 0, 1, 0, 0, 1, 0], acordeCon: 'celesta', volAcorde: 0.02, bajo: [0, null, null, 4, null, null, 4, null], volBajo: 0.22, golpes: 'g.mm.mms', volGolpe: 0.03 } },
};

/** Quién se oye a lo lejos en cada tierra y qué tan seguido (peso). */
const CANTOS_TIERRA = {
  aldea: { dia: { pajaro: 9, paloma: 1.4, gallina: 0.8, gallo: 0.6, pollito: 0.8 }, noche: { grillo: 8, buho: 0.8, rana: 0.8 } },
  hondo: { dia: { zorzal: 6, pajaro: 3, carpintero: 1.6, paloma: 1.4, ardilla: 1, buho: 0.5, rama: 1.2 }, noche: { buho: 3, grillo: 5, rana: 2, rama: 1.5, lobo: 0.3 } },
  costa: { dia: { gaviota: 6, pelicano: 0.8, boya: 1.6, cangrejo: 0.8, pajaro: 1 }, noche: { grillo: 4, boya: 2, rana: 1.5, gaviota: 0.6 } },
  medianoche: { dia: { grillo: 6, buho: 2.4, campana: 1.3, rana: 0.8, lobo: 0.45, calaca: 0.6 }, noche: { grillo: 6, buho: 2.4, campana: 1.6, lobo: 0.6, calaca: 0.8 } },
};

/** Cómo "habla" cada quien: tono, forma y qué tan rápido. */
const VOCES = {
  matias: { f: 205, forma: 'sawtooth', boca: 700 }, gio: { f: 480, forma: 'triangle', boca: 1500 },
  abuelita: { f: 255, forma: 'sawtooth', boca: 900, tiembla: 9 }, maya: { f: 330, forma: 'triangle', boca: 1200 },
  chopper: { f: 390, forma: 'sawtooth', boca: 1300 }, topper: { f: 430, forma: 'sawtooth', boca: 1450 },
  darwin: { f: 165, forma: 'sawtooth', boca: 620 }, chuy: { f: 145, forma: 'square', boca: 520 },
  jesus: { f: 350, forma: 'triangle', boca: 1800, tiembla: 14 }, bruja: { f: 230, forma: 'sawtooth', boca: 1000, tiembla: 22 },
  // Las Tierras. `dur` alarga la sílaba, `cada` (ms) la espacia, `aire` le pone aliento.
  bruma: { f: 118, forma: 'sawtooth', boca: 560, tiembla: 5, dur: 0.1, cada: 85, aire: 0.25 },
  roble: { f: 80, forma: 'sawtooth', boca: 400, tiembla: 4, dur: 0.17, cada: 150, aire: 0.2 },
  vela: { f: 310, forma: 'triangle', boca: 620, tiembla: 12, dur: 0.12, cada: 105, aire: 0.15 },
  concha: { f: 208, forma: 'sawtooth', boca: 780, tiembla: 17, dur: 0.11, cada: 100, aire: 0.2 },
  pelayo: { f: 268, forma: 'square', boca: 1150, tiembla: 9 }, xochi: { f: 820, forma: 'triangle', boca: 2400, dur: 0.055 },
  izel: { f: 278, forma: 'triangle', boca: 1250, dur: 0.085 }, cempa: { f: 372, forma: 'sawtooth', boca: 1750, tiembla: 10, dur: 0.09 },
  descosido: { f: 92, forma: 'sawtooth', boca: 1500, tiembla: 28, dur: 0.15, cada: 120, aire: 5 },
};

export function crearSonido() {
  let ctx = null;
  let maestro = null;
  let musicaGan = null;
  let musicaBaja = null;
  let efectosGan = null;
  let ambienteGan = null;
  let eco = null;
  let pista = null; // por donde sale el tema actual: así se puede cortar sin esperar sus notas ya programadas
  let lejosGan = null; // animales de fondo, con su eco
  let latidoGan = null;
  let mar = null, marGan = null, nieblas = null; // se arman la primera vez que hacen falta
  let viento = null;
  let agua = null;
  let ruidoBlanco = null;
  // Lo elegido por quien juega. La clave vieja de "mudo" no se lee: el
  // reproductor de video podía dejarla encendida sin querer.
  const vol = { musica: 0.7, efectos: 0.85, mudo: false };
  try { Object.assign(vol, JSON.parse(localStorage.getItem(CLAVE_VOLUMEN) || '{}')); } catch { /* sin almacenamiento */ }
  let callado = false; // mientras suena un video

  let tema = 'aldea';
  let peligro = 0;
  let siguiente = 0;
  let paso = 0;
  let adelanto = 0.3;
  let ultimaVuelta = 0;
  let reloj = 0;
  let sitioAmbiente = null;
  let proxPajaro = 0;
  let fuerzaLatido = 0, proxLatido = 0, proxOla = 0;
  let racha = 0, ultimaMoneda = -9;
  const cajas = []; // grupos de nodos pasajeros, con la hora en que se sueltan
  const tomas = {};
  const ultimos = {};
  const cuerdas = new Map();

  const nivelMaestro = () => (vol.mudo || callado ? 0 : 1);
  const curva = (v) => v * v;

  function despertar() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        // En iPhone, que suene aunque el interruptor lateral esté en silencio, como un video.
        try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* no disponible */ }
        ctx = new AC();
        maestro = ctx.createGain();
        maestro.gain.value = nivelMaestro();
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.ratio.value = 5;
        comp.attack.value = 0.004;
        comp.release.value = 0.2;
        // Tope suave: hasta 0.8 no toca nada; de ahí para arriba redondea en vez de tronar.
        const mitad = ctx.createGain(), tope = ctx.createWaveShaper(), doblez = new Float32Array(2049);
        mitad.gain.value = 0.5;
        for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); doblez[i] = a <= 0.8 ? x : Math.sign(x) * (0.8 + 0.18 * Math.tanh((a - 0.8) / 0.18)); }
        tope.curve = doblez;
        maestro.connect(comp).connect(mitad).connect(tope).connect(ctx.destination);
        const bus = (v) => { const g = ctx.createGain(); g.gain.value = v; g.connect(maestro); return g; };
        musicaGan = bus(curva(vol.musica) * 1.1);
        musicaBaja = ctx.createGain();
        musicaBaja.connect(musicaGan);
        pista = ctx.createGain();
        pista.connect(musicaBaja);
        efectosGan = bus(curva(vol.efectos) * 1.5);
        ambienteGan = bus(curva(vol.efectos) * 0.9);
        lejosGan = bus(curva(vol.efectos) * 0.9);
        latidoGan = ctx.createGain();
        latidoGan.gain.value = 0;
        latidoGan.connect(efectosGan);
        ruidoBlanco = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const r = ruidoBlanco.getChannelData(0);
        for (let i = 0; i < r.length; i++) r[i] = Math.random() * 2 - 1;
        // Eco corto de patio: le da aire a todo sin embarrar.
        const n = Math.floor(ctx.sampleRate * 1.1), ir = ctx.createBuffer(2, n, ctx.sampleRate);
        for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.4); }
        eco = ctx.createConvolver();
        eco.buffer = ir;
        const vuelta = ctx.createGain();
        vuelta.gain.value = 0.22;
        eco.connect(vuelta).connect(maestro);
        for (const g of [musicaGan, efectosGan, lejosGan]) g.connect(eco);
        viento = lecho(420, 0.5, 'lowpass');
        agua = lecho(1100, 0.8, 'bandpass');
        siguiente = ctx.currentTime + 0.15;
        reloj = window.setInterval(programar, 70);
      }
      if (ctx.state !== 'running') ctx.resume();
    } catch { /* sin audio */ }
  }

  /** Un ruido continuo y filtrado (viento, agua) que arranca callado. */
  function lecho(frec, q, tipo) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = ruidoBlanco; s.loop = true;
    f.type = tipo; f.frequency.value = frec; f.Q.value = q;
    g.gain.value = 0;
    s.connect(f).connect(g).connect(ambienteGan);
    s.start();
    return { f, g };
  }

  const hz = (semi) => 440 * Math.pow(2, semi / 12);

  /** Una nota con envolvente rápida. */
  function tono(f, { t = 0, dur = 0.15, tipo = 'sine', vol = 0.3, hasta = null, destino = efectosGan, ataque = 0.005, vibrato = 0 }) {
    if (!ctx) return;
    const t0 = ctx.currentTime + t;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(f, t0);
    if (hasta) o.frequency.exponentialRampToValueAtTime(Math.max(20, hasta), t0 + dur);
    if (vibrato) {
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = 7;
      lg.gain.value = vibrato;
      lfo.connect(lg).connect(o.frequency);
      lfo.start(t0);
      lfo.stop(t0 + dur + 0.05);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(destino);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  /** Ruido filtrado (golpes, soplidos). */
  function ruido({ t = 0, dur = 0.12, vol = 0.2, filtro = 1200, tipo = 'lowpass' }) {
    if (!ctx) return;
    const t0 = ctx.currentTime + t;
    const n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ctx.createBufferSource();
    s.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = tipo;
    f.frequency.value = filtro;
    const g = ctx.createGain();
    g.gain.value = vol;
    s.connect(f).connect(g).connect(efectosGan);
    s.start(t0);
  }

  /** Evita que 30 disparos por segundo saturen: máximo uno cada `ms`. */
  function limitar(clave, ms) {
    const ahora = performance.now();
    if (ultimos[clave] && ahora - ultimos[clave] < ms) return false;
    ultimos[clave] = ahora;
    return true;
  }

  /** "¡Guau!" del combate y los botones: la misma garganta de los animales, en corto. */
  function ladrido(tam = 1, v = 0.4, t = 0) {
    if (!ctx) return;
    const D = caja();
    if (D) guau(D, t, (430 / tam) * az(0.92, 1.1), 0.115 * tam, v * 1.25, 0.4);
  }

  function evento(ev) {
    if (!ctx || vol.mudo) return;
    switch (ev.tipo) {
      case 'boton':
        tono(520, { dur: 0.05, tipo: 'triangle', vol: 0.13, hasta: 760 });
        break;
      case 'paso':
        if (ev.quien === 'gio') ruido({ dur: 0.05, vol: ev.suelo === 'piedra' ? 0.045 : 0.035, filtro: 600 + Math.random() * 300, tipo: 'bandpass' });
        else if (ev.suelo === 'piedra') {
          // Uñitas de pug en la piedra: dos toques casi juntos.
          for (const t of [0, 0.028]) ruido({ t, dur: 0.022, vol: 0.085, filtro: 2300 + Math.random() * 900, tipo: 'bandpass' });
          tono(150 + Math.random() * 30, { dur: 0.05, vol: 0.06, hasta: 90 });
        } else { ruido({ dur: 0.07, vol: 0.06, filtro: 700 + Math.random() * 500, tipo: 'bandpass' }); tono(110 + Math.random() * 20, { dur: 0.05, vol: 0.045, hasta: 70 }); }
        break;
      case 'ladra':
        ladrido(ev.tam || 1, 0.5); ladrido(ev.tam || 1, 0.42, 0.2);
        break;
      case 'disparo':
        if (ev.super) {
          tono(hz(12), { dur: 0.25, tipo: 'triangle', vol: 0.14, hasta: hz(24) });
          tono(hz(19), { t: 0.04, dur: 0.3, tipo: 'sine', vol: 0.1, hasta: hz(31) });
          ruido({ dur: 0.15, vol: 0.12, filtro: 4000, tipo: 'highpass' });
        }
        if (ev.heroe === 'gio') {
          if (limitar('dg', 70)) {
            // Zarpazo que corta el aire; de vez en cuando con su maullidito.
            const D = caja();
            if (D) soplo(D, { dur: 0.13, f: [[0, 1400], [0.5, 4200], [1, 2200]], q: 1.3, amp: [[0, 0], [0.35, 1], [1, 0]], vol: 0.2 });
            tono(880 + Math.random() * 120, { dur: 0.07, tipo: 'triangle', vol: 0.07, hasta: 1300 });
            if (D && Math.random() < 0.16 && limitar('dgm', 1800)) miau(D, 0.02, 700 * az(0.95, 1.08), 0.22, 0.26, [[0, 640], [0.4, 820], [1, 700]]);
          }
        } else if (limitar('dm', 70)) {
          ladrido(1, 0.34);
        }
        break;
      case 'impacto':
        if (ev.critico || ev.super) {
          if (limitar('crit', 60)) {
            ruido({ dur: 0.1, vol: 0.2, filtro: 2600 });
            tono(hz(ev.super ? 19 : 24), { dur: 0.18, tipo: 'triangle', vol: 0.12, hasta: hz(31) });
          }
        } else if (limitar('imp', 45)) ruido({ dur: 0.06, vol: 0.12, filtro: 1800 });
        break;
      case 'pollocae':
        // Silbidito que baja, como algo que cae del cielo.
        tono(1400, { dur: 0.7, tipo: 'sine', vol: 0.07, hasta: 500, vibrato: 10 });
        if (ev.salvacion) [0, 5, 9].forEach((s, i) => tono(hz(s + 12), { t: 0.1 + i * 0.08, dur: 0.3, tipo: 'triangle', vol: 0.12 }));
        break;
      case 'nivel':
        [0, 4, 7, 12, 16, 19, 24].forEach((st, i) => tono(hz(st + 5), { t: i * 0.07, dur: 0.5, tipo: 'triangle', vol: 0.15 }));
        break;
      case 'aprende':
        tono(hz(12), { dur: 0.2, tipo: 'triangle', vol: 0.15, hasta: hz(19) });
        tono(hz(24), { t: 0.08, dur: 0.35, tipo: 'sine', vol: 0.12 });
        break;
      case 'esquiva':
        ruido({ dur: 0.12, vol: 0.1, filtro: 3500, tipo: 'highpass' });
        break;
      case 'pollosuelo':
        tono(160, { dur: 0.12, tipo: 'sine', vol: 0.18, hasta: 90 });
        break;
      case 'pollo':
        // "¡Ñam!" y arpegio de curación.
        tono(300, { dur: 0.08, tipo: 'square', vol: 0.06, hasta: 500 });
        tono(420, { t: 0.09, dur: 0.1, tipo: 'square', vol: 0.06, hasta: 600 });
        [0, 4, 7, 12, 16].forEach((s, i) => tono(hz(s + 7), { t: 0.15 + i * 0.06, dur: 0.35, tipo: 'triangle', vol: 0.13 }));
        break;
      case 'jefe':
        [0, 1, 0, 1].forEach((s, i) => tono(hz(s - 17), { t: i * 0.22, dur: 0.25, tipo: 'sawtooth', vol: 0.06 }));
        break;
      case 'liberado':
        if (ev.jefe) {
          [0, 4, 7, 12, 16].forEach((s, i) => tono(hz(s + 3), { t: i * 0.08, dur: 0.5, tipo: 'triangle', vol: 0.2 }));
        } else if (limitar('lib', 60)) {
          // Maullido feliz de verdad: pregunta hacia arriba y a veces un "prrrt".
          const D = caja({ vol: 0.94 }), f = az(560, 760);
          if (D) {
            if (Math.random() < 0.3) garganta(D, { dur: 0.3, f: [[0, f * 0.7], [0.6, f * 0.95], [1, f * 1.3]], boca: [[0, 380, 1100, 2400], [1, 620, 1900, 2900]], amp: [[0, 0], [0.2, 0.8], [0.8, 1], [1, 0]], vol: 0.34, ronco: [27, 0.85], q: 3 });
            else miau(D, 0, f, az(0.3, 0.42), 0.3, [[0, f * 0.85], [0.35, f * 1.1], [1, f * 1.38]]);
          }
          tono(hz(27 + Math.floor(Math.random() * 4) * 2), { t: 0.12, dur: 0.25, vol: 0.08 });
        }
        break;
      case 'aparece':
        if (limitar('ap', 120)) tono(180, { dur: 0.35, tipo: 'sine', vol: 0.08, hasta: 420, ataque: 0.1 });
        if (ev.jefe) nuevoEvento({ tipo: 'rugido' }); else if (Math.random() < 0.45 && limitar('hz', 900)) nuevoEvento({ tipo: 'hechizo', vol: 0.7 });
        if (ev.jefe) [0, 0.25, 0.5].forEach((t) => tono(70, { t, dur: 0.3, tipo: 'sine', vol: 0.35, hasta: 45 }));
        break;
      case 'herido':
        ruido({ dur: 0.1, vol: 0.15, filtro: 700 });
        tono(150, { dur: 0.16, vol: 0.2, hasta: 60 });
        if (limitar('ay', 160)) {
          // Matías chilla "¡aif!"; Gio bufa.
          const D = caja();
          if (D && ev.heroe === 'gio') { miau(D, 0, 760, 0.2, 0.3, [[0, 700], [0.3, 1050], [1, 620]]); soplo(D, { t: 0.06, dur: 0.24, f: [[0, 5200], [1, 3800]], q: 0.8, amp: [[0, 0], [0.2, 1], [1, 0]], vol: 0.13 }); }
          else if (D) garganta(D, { dur: 0.2, f: [[0, 520], [0.25, 980], [1, 560]], boca: [[0, 700, 1500, 2700], [0.4, 900, 1900, 3000], [1, 480, 1500, 2600]], amp: GOLPE, vol: 0.42, aire: 0.15, q: 4, pesos: [1, 1, 0.5], pecho: 0.05 });
        }
        break;
      case 'cura':
        if (limitar('cura', 150)) [7, 12].forEach((x, i) => tono(hz(x + 3), { t: i * 0.07, dur: 0.25, tipo: 'sine', vol: 0.12 }));
        break;
      case 'cuna':
        [12, 9, 5, 9, 7, 4, 0].forEach((x, i) => tono(hz(x + 3), { t: i * 0.17, dur: 0.45, tipo: 'sine', vol: 0.16, ataque: 0.02 }));
        break;
      case 'escudo':
        tono(1200, { dur: 0.25, tipo: 'sine', vol: 0.15, hasta: 1800 });
        break;
      case 'caido':
        [7, 4, 0, -5].forEach((s, i) => tono(hz(s), { t: i * 0.12, dur: 0.2, tipo: 'triangle', vol: 0.15 }));
        break;
      case 'revive':
        [0, 4, 7, 12].forEach((s, i) => tono(hz(s + 3), { t: i * 0.07, dur: 0.25, tipo: 'triangle', vol: 0.16 }));
        break;
      case 'despejada':
        nuevoEvento({ tipo: 'fiesta', vol: 0.9 });
        [0, 4, 7, 12, 7, 12, 16].forEach((s, i) => tono(hz(s + 3), { t: i * 0.07, dur: 0.22, tipo: 'triangle', vol: 0.14 }));
        break;
      case 'puerta':
        [12, 19, 24].forEach((s, i) => tono(hz(s), { t: i * 0.1, dur: 0.6, vol: 0.12 }));
        break;
      case 'regalo':
        [0, 7, 12, 16, 19].forEach((s, i) => tono(hz(s + 5), { t: i * 0.06, dur: 0.45, vol: 0.1 }));
        break;
      case 'carta':
        tono(hz(15), { dur: 0.3, tipo: 'triangle', vol: 0.15 });
        tono(hz(22), { t: 0.08, dur: 0.4, tipo: 'triangle', vol: 0.12 });
        break;
      case 'runa':
        [0, 4, 7, 11, 14, 19].forEach((s) => tono(hz(s - 2), { dur: 1.6, tipo: 'triangle', vol: 0.1, ataque: 0.02 }));
        ruido({ dur: 0.8, vol: 0.2, filtro: 3000, tipo: 'highpass' });
        tono(60, { dur: 0.8, vol: 0.4, hasta: 35 });
        break;
      case 'rescate':
        [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => tono(hz(s + 3), { t: i * 0.09, dur: 0.5, tipo: 'triangle', vol: 0.14 }));
        break;
      case 'escupe':
        if (limitar('bufido', 260)) nuevoEvento({ tipo: 'bufido', vol: 0.8 });
        if (limitar('esc', 150)) tono(320, { dur: 0.18, tipo: 'sine', vol: 0.08, hasta: 700 });
        break;
      case 'embiste':
        if (limitar('embestida', 260)) nuevoEvento({ tipo: 'embestida', vol: 0.8 });
        ruido({ dur: 0.25, vol: 0.2, filtro: 500 });
        break;
      case 'lupa':
        tono(1500, { dur: 0.35, tipo: 'sine', vol: 0.2, hasta: 2600 });
        tono(hz(24), { t: 0.05, dur: 0.4, tipo: 'triangle', vol: 0.12 });
        break;
      case 'hilo':
        // Hilo que se tensa y truena, como cuerda punteada.
        ruido({ dur: 0.18, vol: 0.14, filtro: 2400, tipo: 'bandpass' });
        tono(240, { dur: 0.2, tipo: 'triangle', vol: 0.18, hasta: 720 });
        tono(hz(15), { t: 0.16, dur: 0.25, tipo: 'triangle', vol: 0.14 });
        break;
      case 'galleta':
        if (limitar('gal', 60)) [0, 0.06].forEach((t) => ruido({ t, dur: 0.05, vol: 0.2, filtro: 2200, tipo: 'bandpass' }));
        tono(hz(19), { t: 0.05, dur: 0.15, tipo: 'triangle', vol: 0.1 });
        break;
      case 'miga':
        // Sube una escala conforme avanza el rastro.
        tono(hz([3, 5, 7, 10, 12, 15, 17, 19, 22, 24][Math.min(9, Math.floor(ev.k * 10))]), { dur: 0.22, tipo: 'triangle', vol: 0.13 });
        break;
      case 'pista':
        [0, 3, 7, 10, 14].forEach((st, i) => tono(hz(st + 3), { t: i * 0.12, dur: 0.7, tipo: 'sine', vol: 0.14, vibrato: 4 }));
        break;
      case 'escapo':
        tono(700, { dur: 0.35, tipo: 'triangle', vol: 0.12, hasta: 220 });
        break;
      case 'enrolla':
        tono(60, { dur: 0.9, tipo: 'sawtooth', vol: 0.1, hasta: 190, ataque: 0.2 });
        break;
      case 'rebote':
        tono(110, { dur: 0.22, tipo: 'sine', vol: 0.4, hasta: 48 });
        ruido({ dur: 0.14, vol: 0.25, filtro: 700 });
        break;
      case 'rompe':
        ruido({ dur: 0.35, vol: 0.35, filtro: 3200, tipo: 'highpass' });
        [0, 0.05, 0.11].forEach((t) => tono(900 + Math.random() * 1400, { t, dur: 0.12, tipo: 'triangle', vol: 0.1 }));
        break;
      case 'mareado':
        [0, 0.18, 0.36, 0.54].forEach((t, i) => tono(hz(i % 2 ? 17 : 21), { t, dur: 0.2, tipo: 'sine', vol: 0.12, vibrato: 14 }));
        break;
      case 'sitio':
        if (ev.sitio === 'campana') [0, 0.55, 1.1, 1.65].forEach((t, i) => { tono(hz(i % 2 ? 7 : 12), { t, dur: 1.8, vol: 0.2 }); tono(hz(i % 2 ? 26 : 31), { t, dur: 0.9, vol: 0.06 }); });
        else if (ev.sitio === 'kiosco') { [0, 0.3, 0.45, 0.6, 0.9, 1.2, 1.35, 1.5].forEach((t, i) => tono(i % 3 ? 150 : 92, { t, dur: 0.2, vol: 0.4, hasta: 50 })); [0, 4, 7, 4, 9, 7, 4, 12].forEach((s, i) => tono(hz(s + 5), { t: i * 0.15, dur: 0.22, tipo: 'triangle', vol: 0.14 })); }
        else if (ev.sitio === 'fuente' || ev.sitio === 'pozo') { ruido({ dur: 0.35, vol: 0.16, filtro: 1500, tipo: 'bandpass' }); [900, 1250, 1050].forEach((f, i) => tono(f, { t: i * 0.09, dur: 0.14, vol: 0.12, hasta: f * 1.5 })); }
        else if (ev.sitio === 'panaderia') { [0, 0.09, 0.19].forEach((t) => ruido({ t, dur: 0.05, vol: 0.2, filtro: 2200, tipo: 'bandpass' })); tono(hz(19), { t: 0.25, dur: 0.25, tipo: 'triangle', vol: 0.12 }); }
        else tono(hz(12), { dur: 0.25, tipo: 'triangle', vol: 0.12 });
        break;
      case 'barrera':
        ruido({ dur: 0.45, vol: 0.2, filtro: 2600, tipo: 'bandpass' });
        [0, 5, 7, 12].forEach((s, i) => tono(hz(s + 5), { t: i * 0.08, dur: 0.4, tipo: 'triangle', vol: 0.14 }));
        break;
      case 'golpepiso':
        if (limitar('piso', 90)) { tono(85, { dur: 0.28, vol: 0.34, hasta: 38 }); ruido({ dur: 0.22, vol: 0.2, filtro: 520 }); }
        break;
      case 'redrota':
        ruido({ dur: 0.1, vol: 0.18, filtro: 2600, tipo: 'bandpass' });
        tono(520, { dur: 0.14, tipo: 'triangle', vol: 0.13, hasta: 980 });
        break;
      case 'brinco':
        ruido({ dur: 0.2, vol: 0.14, filtro: 3200, tipo: 'highpass' });
        tono(260, { dur: 0.16, tipo: 'sawtooth', vol: 0.05, hasta: 620 });
        break;
      case 'corte':
        tono(1500, { dur: 0.1, tipo: 'triangle', vol: 0.14, hasta: 500 });
        [0, 4, 9].forEach((s, i) => tono(hz(s + 15), { t: 0.06 + i * 0.05, dur: 0.3, vol: 0.09 }));
        break;
      case 'niebla':
        if (limitar('niebla', 500)) ruido({ dur: 1.1, vol: 0.1, filtro: 650, tipo: 'bandpass' });
        break;
      case 'enciende':
        [7, 12, 19].forEach((s, i) => tono(hz(s + 5), { t: i * 0.07, dur: 0.7, vol: 0.12 }));
        break;
      case 'amigo':
        [0, 7, 4, 12].forEach((s, i) => tono(hz(s + 7), { t: i * 0.08, dur: 0.3, tipo: 'triangle', vol: 0.13 }));
        break;
      case 'rayo':
        tono(180, { dur: 0.55, tipo: 'sawtooth', vol: 0.09, hasta: 900, vibrato: 22 });
        ruido({ dur: 0.4, vol: 0.12, filtro: 3000, tipo: 'bandpass' });
        break;
      case 'refleja':
        [24, 31, 36].forEach((s, i) => tono(hz(s), { t: i * 0.04, dur: 0.5, vol: 0.13 }));
        tono(1800, { dur: 0.3, tipo: 'triangle', vol: 0.12, hasta: 3200 });
        break;
      case 'espejo':
        [0, 0.07, 0.15].forEach((t) => tono(1400 + Math.random() * 1600, { t, dur: 0.45, vol: 0.09 }));
        break;
      case 'estofado':
        [220, 300, 260].forEach((f, i) => tono(f, { t: i * 0.09, dur: 0.12, vol: 0.16, hasta: f * 1.6 }));
        [0, 4, 7].forEach((s, i) => tono(hz(s + 12), { t: 0.25 + i * 0.07, dur: 0.35, tipo: 'triangle', vol: 0.12 }));
        break;
      case 'viaje':
        [0, 5, 9, 14, 17].forEach((s, i) => tono(hz(s + 3), { t: i * 0.06, dur: 0.4, tipo: 'triangle', vol: 0.12 }));
        ruido({ dur: 0.4, vol: 0.1, filtro: 1800, tipo: 'bandpass' });
        break;
      case 'victoria':
        [0, 4, 7, 12, 7, 12, 16, 19, 24].forEach((s, i) => tono(hz(s + 3), { t: i * 0.12, dur: 0.6, tipo: 'triangle', vol: 0.15 }));
        break;
      case 'derrota':
        [7, 6, 5, 4, 0].forEach((s, i) => tono(hz(s - 5), { t: i * 0.18, dur: 0.4, tipo: 'triangle', vol: 0.14 }));
        break;
      default:
        nuevoEvento(ev);
    }
  }

  // ── Sonidos con lugar: animales, tesoros, minijuego, tienda y demonio ──

  const az = (a, b) => a + Math.random() * (b - a);

  /** Suelta los grupos de nodos que ya terminaron. */
  function barrer() {
    const t = ctx.currentTime;
    for (let i = cajas.length - 1; i >= 0; i--) {
      if (cajas[i].fin > t) continue;
      for (const n of cajas[i].nodos) n.disconnect();
      cajas.splice(i, 1);
    }
  }

  /** Abre la salida de un sonido con distancia y lado. `null` = no vale la pena sonar. */
  function caja({ vol: v = 1, pan = 0 } = {}, destino = efectosGan) {
    if (ctx.state !== 'running') return null;
    v = Math.max(0, Math.min(1, Number(v) || 0));
    barrer();
    if (v < 0.01 || cajas.length > 26) return null;
    const entra = ctx.createGain(), nodos = [entra];
    entra.gain.value = v;
    if (v < 0.95) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400 + 14000 * v; f.Q.value = 0.3; nodos.push(f); }
    pan = Math.max(-1, Math.min(1, Number(pan) || 0));
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; nodos.push(p); }
    nodos.forEach((n, i) => n.connect(nodos[i + 1] || destino));
    const D = { entra, nodos, fin: ctx.currentTime + 0.5 };
    cajas.push(D);
    return D;
  }
  const alargar = (D, fin) => { D.fin = Math.max(D.fin, fin + 0.2); };

  /**
   * Dibuja una curva redonda (sin picos ni pasarse) en un parámetro, por los
   * puntos [0..1 del tiempo, valor]. `tiembla` la hace imperfecta, como lo vivo.
   */
  function trazo(param, puntos, t0, dur, k = 1, col = 1, tiembla = 0) {
    const N = 40, curva2 = new Float32Array(N), n = puntos.length;
    const val = (i) => puntos[i][col], paso2 = (i) => (val(i + 1) - val(i)) / (puntos[i + 1][0] - puntos[i][0]);
    // Pendiente en cada punto; cero en las cimas, para no brincarse el valor.
    const pend = puntos.map((_, i) => {
      if (i === 0 || i === n - 1) return paso2(i ? n - 2 : 0);
      const a = paso2(i - 1), b = paso2(i);
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    });
    for (let j = 0, i = 0; j < N; j++) {
      const x = j / (N - 1);
      while (i < n - 2 && x > puntos[i + 1][0]) i++;
      const h = puntos[i + 1][0] - puntos[i][0], u = (x - puntos[i][0]) / h, u2 = u * u, u3 = u2 * u;
      const y = (2 * u3 - 3 * u2 + 1) * val(i) + (u3 - 2 * u2 + u) * h * pend[i] + (3 * u2 - 2 * u3) * val(i + 1) + (u3 - u2) * h * pend[i + 1];
      curva2[j] = y * k * (tiembla ? 1 + (Math.random() - 0.5) * tiembla : 1);
    }
    param.setValueCurveAtTime(curva2, t0, dur);
  }

  /** Aspereza: el volumen tiembla `rapidez` veces por segundo (gruñido, ronroneo, grito). */
  function rasposo(nodo, [rapidez, hondo], t0, fin) {
    const g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
    g.gain.value = 1 - hondo / 2; lg.gain.value = hondo / 2; l.frequency.value = rapidez;
    l.connect(lg).connect(g.gain); l.start(t0); l.stop(fin);
    nodo.connect(g);
    return g;
  }

  function aireNuevo(t0, fin) {
    const s = ctx.createBufferSource();
    s.buffer = ruidoBlanco; s.loop = true;
    s.start(t0, Math.random() * 1.9); s.stop(fin);
    return s;
  }

  /**
   * La garganta de todos: una cuerda vocal (`f`, curva de tono) más aliento
   * (`aire`) que pasan por tres resonancias de la boca (`boca`: [cuándo, F1, F2, F3]).
   */
  function garganta(D, { t = 0, dur, f, boca, amp, vol: v = 0.3, forma = 'sawtooth', aire = 0, ronco = null, vibra = null, q = 5, pesos = [1, 0.7, 0.3], pecho = 0.2 }) {
    const t0 = ctx.currentTime + t, fin = t0 + dur + 0.03;
    const mezcla = ctx.createGain(), env = ctx.createGain();
    if (f) {
      const o = ctx.createOscillator();
      o.type = forma;
      trazo(o.frequency, f, t0, dur, 1, 1, 0.014);
      if (vibra) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = vibra[0]; lg.gain.value = vibra[1]; l.connect(lg).connect(o.frequency); l.start(t0); l.stop(fin); }
      o.connect(mezcla); o.start(t0); o.stop(fin);
    }
    if (aire) { const a = ctx.createGain(); a.gain.value = aire; aireNuevo(t0, fin).connect(a).connect(mezcla); }
    pesos.forEach((peso, i) => {
      const b = ctx.createBiquadFilter(), g = ctx.createGain();
      b.type = 'bandpass'; b.Q.value = q; g.gain.value = peso;
      trazo(b.frequency, boca, t0, dur, 1, i + 1);
      mezcla.connect(b).connect(g).connect(env);
    });
    if (pecho) { const b = ctx.createBiquadFilter(), g = ctx.createGain(); b.type = 'lowpass'; b.frequency.value = 900; g.gain.value = pecho; mezcla.connect(b).connect(g).connect(env); }
    trazo(env.gain, amp, t0, dur, v);
    (ronco ? rasposo(env, ronco, t0, fin) : env).connect(D.entra);
    alargar(D, fin);
  }

  /** Aire filtrado con curvas de brillo y volumen. */
  function soplo(D, { t = 0, dur, f, q = 1, tipo = 'bandpass', amp = [[0, 1], [1, 0]], vol: v = 0.2, ronco = null }) {
    const t0 = ctx.currentTime + t, fin = t0 + dur + 0.02, b = ctx.createBiquadFilter(), g = ctx.createGain();
    b.type = tipo; b.Q.value = q;
    trazo(b.frequency, f, t0, dur);
    trazo(g.gain, amp, t0, dur, v);
    aireNuevo(t0, fin).connect(b).connect(g);
    (ronco ? rasposo(g, ronco, t0, fin) : g).connect(D.entra);
    alargar(D, fin);
  }

  /** Una nota de las de siempre, pero con lugar. */
  function nota(D, f, o) {
    tono(f, { ...o, destino: D.entra });
    alargar(D, ctx.currentTime + (o.t || 0) + (o.dur || 0.15));
  }
  const acordeEn = (D, semis, cada, o) => semis.forEach((s, i) => nota(D, hz(s), { ...o, t: (o.t || 0) + i * cada }));
  const madera = (D, f, t, v) => { nota(D, f, { t, dur: 0.05, vol: v, ataque: 0.001 }); nota(D, f * 2.7, { t, dur: 0.025, vol: v * 0.4, ataque: 0.001 }); };

  /** Escoge una toma distinta a la anterior. */
  function toma(clave, n) {
    let k = Math.floor(Math.random() * n);
    if (n > 1 && k === tomas[clave]) k = (k + 1) % n;
    tomas[clave] = k;
    return k;
  }

  const GOLPE = [[0, 0], [0.08, 1], [0.45, 0.75], [1, 0]];

  /** Un "¡guau!": la boca va de "u" a "a" y se cierra; el tono brinca y cae. */
  function guau(D, t, f, dur, v, aire = 0.5) {
    garganta(D, { t, dur, f: [[0, f * 0.72], [0.22, f * 1.25], [0.5, f], [1, f * 0.5]],
      boca: [[0, 380, 800, 2300], [0.28, 950, 1500, 2700], [0.6, 820, 1350, 2600], [1, 400, 850, 2300]],
      amp: [[0, 0], [0.07, 1], [0.4, 0.8], [0.72, 0.25], [1, 0]], vol: v, aire, ronco: [az(55, 75), 0.35], q: 3.5, pesos: [1, 1.1, 0.5], pecho: 0.08 });
    soplo(D, { t, dur: 0.03, f: [[0, 1800], [1, 900]], vol: v * 0.35 });
  }
  /** Resoplido chato de pug: aire que hace vibrar el paladar. */
  function resoplido(D, t, dur, v, sube) {
    soplo(D, { t, dur, f: sube ? [[0, 500], [1, 1300]] : [[0, 1100], [1, 480]], q: 1.6, amp: [[0, 0], [0.2, 1], [0.7, 0.8], [1, 0]], vol: v, ronco: [az(38, 52), 0.95] });
    soplo(D, { t, dur, f: [[0, 260], [1, 200]], q: 2, amp: [[0, 0], [0.2, 1], [1, 0]], vol: v * 0.9, ronco: [az(38, 52), 0.95] });
  }
  /** "Miau": m (boca cerrada) → i → a → u, con el tono en arco. */
  function miau(D, t, f, dur, v, curvaTono) {
    garganta(D, { t, dur, f: curvaTono || [[0, f * 0.82], [0.2, f * 1.1], [0.42, f * 1.22], [0.7, f], [1, f * 0.68]],
      boca: [[0, 320, 1000, 2600], [0.1, 420, 2100, 3100], [0.25, 560, 2300, 3300], [0.5, 1050, 1750, 3000], [0.78, 750, 1150, 2700], [1, 420, 850, 2500]],
      amp: [[0, 0], [0.09, 0.3], [0.24, 0.85], [0.5, 1], [0.8, 0.5], [1, 0]], vol: v, aire: 0.12, vibra: [az(5, 7), f * 0.012], q: 4.5, pesos: [1, 1.5, 1], pecho: 0.05 });
  }
  function ronronea(D, t, v) {
    const vez = az(23, 27);
    [[0, 1.05, 1], [1.15, 0.85, 0.7], [2.1, 1.05, 0.9]].forEach(([x, dur, a], i) => {
      soplo(D, { t: t + x, dur, f: [[0, i % 2 ? 420 : 260], [1, i % 2 ? 480 : 230]], q: 0.9, tipo: 'lowpass', amp: [[0, 0], [0.15, 1], [0.85, 0.9], [1, 0]], vol: v * a, ronco: [vez, 1] });
      garganta(D, { t: t + x, dur, f: [[0, vez * 3], [1, vez * 3]], boca: [[0, 180, 420, 900], [1, 170, 400, 900]], amp: [[0, 0], [0.15, 1], [0.85, 0.9], [1, 0]], vol: v * a * 0.6, ronco: [vez, 0.9], q: 1.5 });
    });
  }
  /** Aullido: sube, se planta, se quiebra un poquito y cae. Casi pura nota, con eco de monte. */
  function aullido(D, t, f, dur, v) {
    const puntos = [[0, f * 0.55], [0.13, f * 0.98], [0.2, f * 1.06], [0.5, f], [0.56, f * 1.1], [0.8, f * 0.97], [1, f * 0.62]];
    for (const [cuando, k] of [[0, 1], [0.31, 0.22], [0.66, 0.11]]) {
      garganta(D, { t: t + cuando, dur, f: puntos, boca: [[0, 330, 750, 1500], [0.2, 480, 950, 1900], [0.8, 450, 900, 1800], [1, 330, 700, 1500]],
        amp: [[0, 0], [0.12, 0.7], [0.3, 1], [0.75, 0.8], [1, 0]], vol: v * k, aire: k === 1 ? 0.06 : 0, vibra: [4.6, f * 0.012], q: 2, pesos: [1, 0.35, 0.08], pecho: 0.35 });
    }
  }
  function grunido(D, t, f, dur, v, rapidez) {
    garganta(D, { t, dur, f: [[0, f], [0.4, f * 1.15], [1, f * 0.85]], boca: [[0, 330, 780, 1900], [0.5, 480, 1050, 2200], [1, 320, 760, 1800]],
      amp: [[0, 0], [0.18, 0.8], [0.6, 1], [1, 0]], vol: v, aire: 0.5, ronco: [rapidez, 0.8], vibra: [11, f * 0.06], q: 2.2 });
  }
  /** Sílaba de ave: tono nasal con curva. */
  const pico3 = (D, t, dur, f, v, o = {}) => garganta(D, { t, dur, f, boca: [[0, 900, 2000, 3400], [0.4, 1200, 2500, 3800], [1, 850, 1900, 3300]], amp: GOLPE, vol: v, aire: 0.12, q: 2.5, pesos: [0.6, 1.2, 0.9], pecho: 0.03, ...o });
  const uhu = (D, t, f, dur, v) => { nota(D, f * 0.94, { t, dur, vol: v, hasta: f, ataque: dur * 0.3 }); soplo(D, { t, dur, f: [[0, f * 2], [1, f * 2]], q: 3, amp: [[0, 0], [0.3, 1], [1, 0]], vol: v * 0.12 }); };

  /** Tomas de cada animal: (salida, k = tono al azar). */
  const ANIMALES = {
    pug: [
      (D, k) => { guau(D, 0, 430 * k, 0.12, 0.62); guau(D, 0.21, 470 * k, 0.13, 0.7); },
      (D, k) => { guau(D, 0, 450 * k, 0.11, 0.55); guau(D, 0.17, 440 * k, 0.1, 0.55); guau(D, 0.43, 410 * k, 0.16, 0.72); },
      (D, k) => { guau(D, 0, 400 * k, 0.17, 0.72); resoplido(D, 0.3, 0.2, 0.4, false); },
      (D) => { resoplido(D, 0, 0.17, 0.4, true); resoplido(D, 0.24, 0.27, 0.5, false); },
    ],
    // Los vecinos del cuento, cada quien con lo suyo.
    cachorro: [
      (D, k) => { [0, 0.13, 0.3].forEach((t, i) => guau(D, t, (690 + i * 40) * k, 0.075, 0.4, 0.3)); },
      (D, k) => { guau(D, 0, 720 * k, 0.09, 0.42, 0.3); garganta(D, { t: 0.16, dur: 0.3, f: [[0, 820 * k], [0.4, 1180 * k], [1, 760 * k]], boca: [[0, 500, 1700, 2900], [1, 420, 1500, 2700]], amp: GOLPE, vol: 0.24, aire: 0.1, q: 4, pecho: 0.02 }); },
      (D) => { for (let i = 0; i < 6; i++) soplo(D, { t: i * 0.15, dur: 0.1, f: i % 2 ? [[0, 1500], [1, 900]] : [[0, 1100], [1, 1900]], q: 1.2, amp: GOLPE, vol: 0.2 }); },
    ],
    abuelita: [
      // Tararea una cancioncita mientras teje.
      (D, k) => { const s = toma('tarareo', 2) ? [0, 4, 7, 4, 5, 2] : [7, 5, 4, 0, 2, 0]; s.forEach((n, i) => { const f = 262 * k * Math.pow(2, n / 12), dur = i === s.length - 1 ? 0.6 : 0.3; garganta(D, { t: i * 0.33, dur, f: [[0, f * 0.96], [0.2, f], [1, f * 0.985]], forma: 'triangle', boca: [[0, 300, 900, 2200], [1, 320, 950, 2200]], amp: [[0, 0], [0.18, 1], [0.8, 0.75], [1, 0]], vol: 0.25, aire: 0.05, vibra: [5.5, f * 0.018], q: 2, pecho: 0.3 }); }); },
      // Risita: "jo, jo, jo".
      (D, k) => { [0, 0.19, 0.37, 0.56].forEach((t, i) => { const f = (300 - i * 18) * k; garganta(D, { t, dur: 0.15, f: [[0, f * 1.1], [1, f * 0.85]], boca: [[0, 520, 950, 2400], [1, 440, 850, 2300]], amp: GOLPE, vol: 0.42 - i * 0.05, aire: 0.3, vibra: [7, 8], q: 3, pecho: 0.15 }); }); },
      // Agujas que chocan.
      (D) => { for (let i = 0; i < 7; i++) madera(D, i % 2 ? 1750 : 2150, i * 0.17 + az(0, 0.02), 0.16); },
      (D, k) => { resoplido(D, 0, 0.24, 0.3, true); guau(D, 0.32, 300 * k, 0.17, 0.4, 0.4); },
    ],
    darwin: [
      // "Mmm" de probar el guiso, y el cucharón en la olla.
      (D, k) => garganta(D, { dur: 0.85, f: [[0, 150 * k], [0.35, 205 * k], [0.7, 185 * k], [1, 140 * k]], boca: [[0, 270, 850, 2100], [1, 290, 900, 2100]], amp: [[0, 0], [0.15, 1], [0.8, 0.8], [1, 0]], vol: 0.6, q: 2, pecho: 0.4 }),
      (D) => { [0, 0.16, 0.42].forEach((t) => { nota(D, 940, { t, dur: 0.5, vol: 0.12, ataque: 0.001 }); nota(D, 2510, { t, dur: 0.2, vol: 0.05, ataque: 0.001 }); }); },
      (D) => soplo(D, { dur: 1.3, f: [[0, 5200], [0.5, 6400], [1, 4800]], q: 0.6, amp: [[0, 0], [0.1, 1], [0.5, 0.6], [1, 0]], vol: 0.12, ronco: [37, 0.5] }),
      (D, k) => guau(D, 0, 290 * k, 0.18, 0.55),
    ],
    chuy: [
      (D, k) => { [0, 0.52].forEach((t) => { nota(D, 1480 * k, { t, dur: 0.45, vol: 0.14, ataque: 0.001 }); nota(D, 3890 * k, { t, dur: 0.18, vol: 0.07, ataque: 0.001 }); madera(D, 300, t, 0.3); }); },
      (D, k) => { guau(D, 0, 250 * k, 0.19, 0.62, 0.7); guau(D, 0.28, 235 * k, 0.2, 0.62, 0.7); },
      // Silbido de quien trabaja contento.
      (D, k) => [12, 16, 19, 16, 14].forEach((n, i) => nota(D, hz(n) * k, { t: i * 0.17, dur: 0.2, vol: 0.13, ataque: 0.03, vibrato: 9 })),
    ],
    maya: [
      (D, k) => { guau(D, 0, 540 * k, 0.1, 0.42, 0.3); guau(D, 0.19, 590 * k, 0.11, 0.42, 0.3); },
      (D, k) => [0, 3, 7, 5].forEach((n, i) => { const f = 392 * k * Math.pow(2, n / 12); garganta(D, { t: i * 0.26, dur: 0.27, f: [[0, f * 0.96], [0.3, f], [1, f]], forma: 'triangle', boca: [[0, 760, 1250, 2700], [1, 700, 1200, 2700]], amp: [[0, 0], [0.2, 1], [1, 0]], vol: 0.34, vibra: [6, f * 0.01], q: 2.5, pecho: 0.15 }); }),
      // Regadera.
      (D) => { soplo(D, { dur: 1.1, f: [[0, 3200], [0.5, 4200], [1, 3000]], q: 0.7, amp: [[0, 0], [0.15, 1], [0.8, 0.8], [1, 0]], vol: 0.13 }); for (let i = 0; i < 6; i++) { const f = az(900, 1700); nota(D, f, { t: i * 0.16, dur: 0.05, vol: 0.07, hasta: f * 1.7 }); } },
    ],
    nutria: [
      (D, k) => { const n = 3 + Math.floor(az(0, 3)); for (let i = 0; i < n; i++) garganta(D, { t: i * 0.13, dur: 0.1, f: [[0, 900 * k], [0.4, 1500 * k], [1, 1050 * k]], boca: [[0, 900, 2200, 3300], [1, 700, 2000, 3200]], amp: GOLPE, vol: 0.28, q: 3, pecho: 0.02 }); },
      (D, k) => [0, 0.14, 0.28, 0.42].forEach((t) => madera(D, 640 * k, t, 0.24)),
    ],
    gato: [
      (D, k) => miau(D, 0, 560 * k, az(0.62, 0.85), 0.5),
      (D, k) => { const f = 640 * k; miau(D, 0, f, az(0.32, 0.42), 0.48, [[0, f * 0.85], [0.35, f * 1.05], [1, f * 1.3]]); },
      (D, k) => { miau(D, 0, 600 * k, 0.4, 0.4); miau(D, 0.55, 520 * k, 0.75, 0.5); },
      (D, k) => { // "Prrrt": saludo con la boca cerrada.
        garganta(D, { dur: 0.34, f: [[0, 380 * k], [0.6, 520 * k], [1, 720 * k]], boca: [[0, 380, 1100, 2400], [1, 620, 1900, 2900]], amp: [[0, 0], [0.2, 0.8], [0.8, 1], [1, 0]], vol: 0.5, ronco: [27, 0.85], q: 3 });
      },
      (D) => ronronea(D, 0, 0.5),
    ],
    xolo: [
      (D, k) => { guau(D, 0, 330 * k, 0.17, 0.62, 0.3); guau(D, 0.36, 350 * k, 0.18, 0.66, 0.3); },
      (D, k) => { guau(D, 0, 340 * k, 0.15, 0.55, 0.3); garganta(D, { t: 0.24, dur: 0.95, f: [[0, 330 * k], [0.2, 520 * k], [0.6, 500 * k], [1, 330 * k]], boca: [[0, 700, 1200, 2400], [0.3, 420, 850, 2200], [1, 380, 760, 2100]], amp: [[0, 0], [0.15, 1], [0.6, 0.8], [1, 0]], vol: 0.36, vibra: [6, 7], q: 3 }); },
    ],
    lobo: [
      (D, k) => aullido(D, 0, 430 * k, az(2.8, 3.5), 0.27),
      (D, k) => { aullido(D, 0, 400 * k, 3.1, 0.23); aullido(D, 1.1, 505 * k, 2.5, 0.14); },
    ],
    lobogrunido: [
      (D, k) => grunido(D, 0, 98 * k, az(0.9, 1.2), 0.7, 29),
      (D, k) => { grunido(D, 0, 92 * k, 0.6, 0.6, 27); guau(D, 0.68, 215 * k, 0.17, 0.62, 0.6); },
    ],
    oso: [
      (D, k) => { soplo(D, { dur: 0.32, f: [[0, 380], [1, 700]], q: 0.8, amp: GOLPE, vol: 0.28 }); grunido(D, 0.3, 66 * k, 1.35, 0.66, 21); },
      (D, k) => { [0, 0.42].forEach((t) => soplo(D, { t, dur: 0.3, f: [[0, 700], [1, 320]], q: 0.8, amp: GOLPE, vol: 0.34 })); garganta(D, { t: 0.85, dur: 0.95, f: [[0, 85 * k], [0.4, 112 * k], [1, 70 * k]], boca: [[0, 300, 650, 1700], [0.5, 480, 900, 2000], [1, 300, 620, 1700]], amp: [[0, 0], [0.25, 1], [1, 0]], vol: 0.6, aire: 0.2, ronco: [24, 0.5], q: 2.5 }); },
    ],
    gallo: [
      (D, k) => { // "Ki-ki-ri-kiii".
        pico3(D, 0, 0.13, [[0, 520 * k], [0.5, 700 * k], [1, 640 * k]], 0.3);
        pico3(D, 0.19, 0.15, [[0, 700 * k], [0.5, 860 * k], [1, 800 * k]], 0.34);
        pico3(D, 0.38, 0.13, [[0, 760 * k], [1, 840 * k]], 0.32);
        pico3(D, 0.55, az(0.75, 1), [[0, 820 * k], [0.18, 1010 * k], [0.6, 930 * k], [1, 540 * k]], 0.42, { amp: [[0, 0], [0.08, 1], [0.6, 0.85], [1, 0]], vibra: [8, 14] });
      },
    ],
    gallina: [
      (D, k) => { const n = 3 + Math.floor(az(0, 3)); let t = 0; for (let i = 0; i < n; i++) { pico3(D, t, 0.075, [[0, 520 * k], [1, 330 * k]], 0.34); t += az(0.13, 0.24); } pico3(D, t, 0.3, [[0, 430 * k], [0.4, 820 * k], [1, 560 * k]], 0.38); },
      (D, k) => { [0, 0.17, 0.42].forEach((t) => pico3(D, t, 0.08, [[0, 480 * k], [1, 310 * k]], az(0.24, 0.36))); },
    ],
    pollito: [
      (D, k) => { const n = 3 + Math.floor(az(0, 3)); for (let i = 0; i < n; i++) nota(D, 4300 * k * az(0.95, 1.05), { t: i * az(0.15, 0.19), dur: 0.095, vol: 0.16, hasta: 2900 * k, ataque: 0.012 }); },
      (D, k) => { [0, 0.13].forEach((t) => { nota(D, 3000 * k, { t, dur: 0.05, vol: 0.14, hasta: 4600 * k, ataque: 0.01 }); nota(D, 4500 * k, { t: t + 0.05, dur: 0.07, vol: 0.13, hasta: 3300 * k }); }); },
    ],
    pato: [
      (D, k) => { const n = 2 + Math.floor(az(0, 3)); for (let i = 0; i < n; i++) garganta(D, { t: i * 0.22, dur: 0.17, f: [[0, 235 * k], [0.3, 262 * k], [1, 190 * k]], boca: [[0, 700, 1500, 2700], [0.35, 1150, 1900, 2900], [1, 800, 1450, 2600]], amp: GOLPE, vol: 0.6 * (1 - i * 0.14), aire: 0.25, ronco: [62, 0.4], q: 6, pesos: [0.8, 1, 0.6], pecho: 0.03 }); },
    ],
    paloma: [
      (D, k) => { // "Cu-currucú".
        uhu(D, 0, 440 * k, 0.2, 0.26);
        garganta(D, { t: 0.26, dur: 0.5, f: [[0, 450 * k], [0.3, 560 * k], [1, 430 * k]], forma: 'triangle', boca: [[0, 480, 900, 1500], [1, 440, 850, 1500]], amp: [[0, 0], [0.2, 1], [0.8, 0.7], [1, 0]], vol: 0.36, ronco: [26, 0.7], q: 1.5, pecho: 0.3 });
        uhu(D, 0.86, 430 * k, 0.32, 0.24);
      },
    ],
    rana: [
      (D, k) => { [0, 0.36].forEach((t) => garganta(D, { t, dur: 0.27, f: [[0, 105 * k], [1, 128 * k]], boca: [[0, 500, 1300, 2300], [0.5, 760, 1750, 2600], [1, 560, 1500, 2400]], amp: [[0, 0], [0.15, 0.7], [0.75, 1], [1, 0]], vol: 0.7, ronco: [42, 0.95], q: 6, pecho: 0.05 })); },
      (D, k) => { const n = 4 + Math.floor(az(0, 3)); for (let i = 0; i < n; i++) nota(D, 1150 * k, { t: i * 0.15, dur: 0.09, vol: 0.2, hasta: 1500 * k, tipo: 'triangle', ataque: 0.01 }); },
    ],
    ardilla: [
      (D, k) => { const n = 5 + Math.floor(az(0, 5)); let t = 0; for (let i = 0; i < n; i++) { nota(D, 5200 * k, { t, dur: 0.04, vol: 0.13, hasta: 2300 * k, tipo: 'triangle', ataque: 0.003 }); soplo(D, { t, dur: 0.035, f: [[0, 5200], [1, 3000]], q: 2, vol: 0.2 }); t += az(0.075, 0.12); } },
    ],
    grillo: [
      (D, k) => { const n = 3 + Math.floor(az(0, 3)), f = 4500 * k; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) nota(D, f, { t: i * 0.24 + j * 0.032, dur: 0.024, vol: 0.1, ataque: 0.006 }); },
    ],
    buho: [
      (D, k) => { uhu(D, 0, 360 * k, 0.24, 0.3); uhu(D, 0.42, 350 * k, 0.15, 0.24); uhu(D, 0.62, 365 * k, 0.55, 0.34); },
      (D, k) => { uhu(D, 0, 380 * k, 0.6, 0.32); uhu(D, 0.85, 340 * k, 0.6, 0.26); },
    ],
    gaviota: [
      (D, k) => { const n = 3 + Math.floor(az(0, 3)); let t = 0; for (let i = 0; i < n; i++) { const d = i ? 0.24 - i * 0.02 : 0.5; pico3(D, t, d, [[0, 950 * k], [0.3, 1480 * k], [1, 860 * k]], 0.3, { amp: [[0, 0], [0.15, 1], [0.7, 0.7], [1, 0]] }); t += d + 0.06; } },
      (D, k) => pico3(D, 0, 0.75, [[0, 1000 * k], [0.25, 1650 * k], [0.7, 1500 * k], [1, 900 * k]], 0.32, { vibra: [9, 40] }),
    ],
    pelicano: [
      (D, k) => { [0, 0.3].forEach((t) => garganta(D, { t, dur: 0.24, f: [[0, 150 * k], [1, 112 * k]], boca: [[0, 500, 1100, 2300], [1, 400, 900, 2100]], amp: GOLPE, vol: 0.62, aire: 0.4, ronco: [36, 0.7], q: 3 })); [0.62, 0.72, 0.84].forEach((t) => madera(D, az(420, 520), t, 0.22)); },
    ],
    cangrejo: [
      (D) => { const n = 5 + Math.floor(az(0, 5)); let t = 0; for (let i = 0; i < n; i++) { madera(D, az(1500, 2300), t, az(0.1, 0.17)); t += az(0.045, 0.09); } [0.08, 0.2].forEach((x) => { madera(D, 950, t + x, 0.26); soplo(D, { t: t + x, dur: 0.025, f: [[0, 3200], [1, 2200]], vol: 0.3 }); }); },
    ],
    calaca: [
      (D) => { const n = 8 + Math.floor(az(0, 6)); let t = 0; for (let i = 0; i < n; i++) { madera(D, [620, 740, 930, 1110, 1320][Math.floor(az(0, 5))] * az(0.97, 1.03), t, az(0.12, 0.26)); t += az(0.04, 0.12); } },
      (D) => { // Castañeteo de dientes y risita hueca.
        for (let i = 0; i < 9; i++) madera(D, 1250 + (i % 2) * 180, i * 0.055, 0.17);
        [0.62, 0.78, 0.93, 1.1].forEach((t, i) => garganta(D, { t, dur: 0.11, f: [[0, 340 - i * 24], [1, 260 - i * 20]], forma: 'square', boca: [[0, 620, 1700, 2600], [1, 500, 1500, 2500]], amp: GOLPE, vol: 0.36, aire: 0.6, q: 7, pecho: 0 }));
      },
    ],
  };
  function animal(cual, D) {
    const A = ANIMALES[cual];
    if (Array.isArray(A)) A[toma(cual, A.length)](D, az(0.92, 1.09));
  }

  /** Cosas de fondo que no son un animal de la lista. */
  const LEJANOS = {
    pajaro: (D) => { const f = az(2100, 3600), n = 2 + Math.floor(az(0, 4)); for (let i = 0; i < n; i++) nota(D, f * (1 + (i % 2) * 0.16), { t: i * 0.11, dur: 0.08, vol: 0.2, hasta: f * (1.25 - (i % 3) * 0.16), ataque: 0.015 }); },
    zorzal: (D) => { // Flautita de bosque: frases cortas que contestan.
      const base = az(5, 9); let t = 0;
      for (let i = 0, n = 3 + Math.floor(az(0, 3)); i < n; i++) { const d = az(0.12, 0.34), s = [12, 14, 17, 19, 21, 24][Math.floor(az(0, 6))]; nota(D, hz(base + s), { t, dur: d, vol: 0.24, hasta: hz(base + s + az(-1, 1.5)), ataque: 0.03, vibrato: 14 }); t += d + az(0.02, 0.12); }
    },
    carpintero: (D) => { const n = 9 + Math.floor(az(0, 6)), f = az(520, 720); for (let i = 0; i < n; i++) madera(D, f, i * 0.052, 0.42 * (1 - i / (n * 1.4))); },
    rama: (D) => { madera(D, az(260, 420), 0, 0.5); soplo(D, { dur: 0.05, f: [[0, 2600], [1, 900]], vol: 0.6 }); soplo(D, { t: 0.12, dur: 0.5, f: [[0, 3000], [1, 1800]], q: 0.7, amp: [[0, 0], [0.2, 1], [0.5, 0.3], [0.7, 0.6], [1, 0]], vol: 0.2 }); },
    campana: (D) => { const f = 196 * az(0.98, 1.02); for (const t of Math.random() < 0.5 ? [0] : [0, 2.3]) [[1, 0.4, 3.4], [2.4, 0.2, 2.2], [2.98, 0.14, 1.5], [0.5, 0.22, 3.8]].forEach(([m, v, dur]) => nota(D, f * m, { t, dur, vol: v })); },
    boya: (D) => { [0, az(0.9, 1.3)].forEach((t, i) => [[1, 0.3, 1.6], [2.76, 0.12, 0.8]].forEach(([m, v, dur]) => nota(D, (i ? 610 : 655) * m, { t, dur, vol: v * (i ? 0.6 : 1) }))); },
  };

  const PENTA = [0, 2, 4, 7, 9];
  const escalon = (k) => PENTA[k % 5] + 12 * Math.floor(k / 5);

  /** Vocales susurradas: aire puro con forma de boca. */
  const SUSURRO = { a: [820, 1300, 2600], i: [320, 2300, 3100], o: [480, 900, 2500], u: [340, 750, 2300] };
  function susurra(D, t, letras, v) {
    for (const l of letras) {
      if (l === 's') { soplo(D, { t, dur: 0.42, f: [[0, 5200], [1, 6400]], q: 1.4, amp: [[0, 0], [0.25, 1], [1, 0]], vol: v * 0.55 }); t += 0.3; continue; }
      if (l === 't') { soplo(D, { t, dur: 0.03, f: [[0, 4200], [1, 2600]], vol: v * 1.1 }); t += 0.04; continue; }
      if (l === ' ') { t += 0.18; continue; }
      const F = SUSURRO[l], dur = az(0.2, 0.3);
      garganta(D, { t, dur, boca: [[0, F[0] * 0.8, F[1] * 0.85, F[2]], [0.4, ...F], [1, F[0] * 0.85, F[1] * 0.9, F[2]]], amp: [[0, 0], [0.25, 1], [0.7, 0.8], [1, 0]], vol: v * 2.2, aire: 1, ronco: [az(17, 24), 0.5], q: 7, pecho: 0 });
      t += dur * 0.85;
    }
  }
  /** Cuerdas de hilo tenso: racimo de notas pegadas que rechinan. */
  function racimo(D, t, dur, f0, f1, v, amp, semis = [0, 1, 6, 7.3]) {
    semis.forEach((s) => { const k = Math.pow(2, s / 12); garganta(D, { t, dur, f: [[0, f0 * k], [1, f1 * k]], boca: [[0, 900, 2100, 3600], [1, 1600, 3000, 4600]], amp, vol: v, vibra: [az(9, 13), f0 * 0.012], ronco: [az(13, 17), 0.45], q: 1.2, pesos: [1, 0.7, 0.4], pecho: 0.1 }); });
  }
  const golpeHondo = (D, t, v) => { nota(D, 92, { t, dur: 0.75, vol: v, hasta: 31, ataque: 0.004 }); nota(D, 185, { t, dur: 0.22, vol: v * 0.4, hasta: 60, tipo: 'triangle', ataque: 0.003 }); soplo(D, { t, dur: 0.14, f: [[0, 900], [1, 180]], tipo: 'lowpass', vol: v * 0.7 }); };
  const arrastre = (D, t, dur, v) => soplo(D, { t, dur, f: [[0, 420], [0.3, 1100], [0.55, 600], [0.8, 1300], [1, 380]], q: 0.8, amp: [[0, 0], [0.2, 1], [0.45, 0.35], [0.7, 0.9], [1, 0]], vol: v, ronco: [az(24, 33), 0.35] });

  /** Lo que se oye en cada gesto de ocio. */
  const RUIDITOS = {
    olfatea: (D) => { [0, 0.12, 0.24, 0.5, 0.62].forEach((t) => soplo(D, { t, dur: 0.08, f: [[0, 900], [1, 2300]], q: 1.4, amp: GOLPE, vol: 0.34 })); },
    acicala: (D) => { for (let i = 0; i < 7; i++) { soplo(D, { t: i * 0.11, dur: 0.045, f: [[0, 3200], [1, 1900]], q: 1.1, amp: GOLPE, vol: 0.2 }); madera(D, 1150 + (i % 3) * 140, i * 0.11 + 0.02, 0.07); } },
    aletea: (D) => { [0, 0.17, 0.34, 0.51].forEach((t) => soplo(D, { t, dur: 0.15, f: [[0, 260], [0.4, 820], [1, 300]], q: 0.7, amp: GOLPE, vol: 0.5 })); },
    rasca: (D) => { for (let i = 0; i < 9; i++) { soplo(D, { t: i * 0.105, dur: 0.05, f: [[0, 1800], [1, 1100]], q: 0.8, vol: 0.24 }); madera(D, 170, i * 0.105, 0.12); } },
    sacude: (D) => { for (let i = 0; i < 9; i++) soplo(D, { t: i * 0.082, dur: 0.06, f: [[0, 650 + (i % 2) * 400], [1, 420]], q: 0.7, amp: GOLPE, vol: 0.42 }); },
    estira: (D, k, gato) => garganta(D, { dur: 0.6, f: [[0, 420 * k], [0.5, 640 * k], [1, 470 * k]], boca: [[0, 350, 1400, 2700], [1, 420, 1700, 2800]], amp: [[0, 0], [0.4, 1], [1, 0]], vol: gato ? 0.2 : 0.16, ronco: [31, 0.6], q: 3 }),
    lame: (D) => { [0, 0.26, 0.52, 0.78].forEach((t) => { soplo(D, { t, dur: 0.1, f: [[0, 2600], [1, 3800]], q: 1.6, amp: GOLPE, vol: 0.16 }); nota(D, 900, { t: t + 0.08, dur: 0.03, vol: 0.05, hasta: 1500 }); }); },
    ladea: (D, k, gato) => (gato ? miau(D, 0, 620 * k, 0.24, 0.22, [[0, 540 * k], [1, 860 * k]]) : garganta(D, { dur: 0.26, f: [[0, 330 * k], [0.4, 380 * k], [1, 620 * k]], boca: [[0, 320, 900, 2300], [1, 480, 1300, 2600]], amp: GOLPE, vol: 0.3, aire: 0.1, q: 3 })),
    bosteza: (D, k, gato) => { const f = (gato ? 520 : 300) * k; garganta(D, { dur: 1.05, f: [[0, f * 0.8], [0.3, f * 1.35], [1, f * 0.55]], boca: [[0, 320, 900, 2400], [0.35, 950, 1500, 2800], [1, 420, 850, 2300]], amp: [[0, 0], [0.3, 1], [0.7, 0.6], [1, 0]], vol: 0.3, aire: 0.35, q: 3, pecho: 0.1 }); },
  };

  const NUEVOS = {
    gesto: (D, ev) => RUIDITOS[ev.gesto]?.(D, az(0.93, 1.08) * (ev.cachorro ? 1.45 : 1), ev.especie === 'gato'),
    /** Gato hechizado: maullido chueco con otra voz pegada, medio tono abajo. */
    hechizo: (D) => { const f = az(330, 420); miau(D, 0, f, 0.42, 0.2, [[0, f], [0.4, f * 1.2], [1, f * 0.6]]); garganta(D, { t: 0.02, dur: 0.44, f: [[0, f * 0.53], [0.4, f * 0.6], [1, f * 0.3]], boca: [[0, 380, 1100, 2400], [1, 320, 800, 2200]], amp: GOLPE, vol: 0.22, ronco: [23, 0.8], q: 3 }); },
    bufido: (D) => { soplo(D, { dur: 0.34, f: [[0, 3000], [0.3, 5600], [1, 3600]], q: 0.8, amp: [[0, 0], [0.15, 1], [0.6, 0.6], [1, 0]], vol: 0.2 }); grunido(D, 0, 190, 0.32, 0.2, 34); },
    embestida: (D) => { grunido(D, 0, 120, 0.42, 0.55, 30); soplo(D, { t: 0.1, dur: 0.35, f: [[0, 500], [1, 2200]], amp: [[0, 0], [0.5, 1], [1, 0]], vol: 0.22 }); },
    rugido: (D) => {
      golpeHondo(D, 0, 0.3);
      garganta(D, { t: 0.05, dur: 1.5, f: [[0, 90], [0.25, 190], [0.6, 150], [1, 62]], boca: [[0, 350, 850, 1900], [0.3, 850, 1500, 2600], [1, 320, 700, 1800]], amp: [[0, 0], [0.18, 1], [0.6, 0.85], [1, 0]], vol: 0.55, aire: 0.4, ronco: [26, 0.75], q: 2.4 });
      garganta(D, { t: 0.09, dur: 1.4, f: [[0, 268], [0.25, 565], [0.6, 446], [1, 184]], boca: [[0, 500, 1500, 2700], [0.3, 1000, 2100, 3200], [1, 420, 1200, 2500]], amp: [[0, 0], [0.2, 1], [0.6, 0.7], [1, 0]], vol: 0.2, ronco: [31, 0.6], q: 4 });
    },
    fiesta: (D) => { guau(D, 0.05, 480, 0.1, 0.4, 0.3); guau(D, 0.22, 560, 0.12, 0.45, 0.3); miau(D, 0.42, 720, 0.42, 0.32, [[0, 620], [0.4, 880], [1, 1040]]); },
    animal: (D, ev) => animal(ev.cual, D),
    dinero: (D) => {
      racha = ctx.currentTime - ultimaMoneda < 0.9 ? Math.min(racha + 1, 11) : 0;
      ultimaMoneda = ctx.currentTime;
      const s = 12 + escalon(racha);
      soplo(D, { dur: 0.05, f: [[0, 2600], [1, 1700]], vol: 0.24 });
      nota(D, hz(s), { t: 0.03, dur: 0.14, tipo: 'triangle', vol: 0.15 });
      nota(D, hz(s + 12), { t: 0.055, dur: 0.24, vol: 0.09 });
      madera(D, 380, 0.09, 0.1);
    },
    cofre: (D) => {
      garganta(D, { dur: 0.6, f: [[0, 70], [0.5, 118], [1, 92]], boca: [[0, 500, 1200, 2400], [1, 900, 1900, 2900]], amp: [[0, 0], [0.2, 0.6], [0.8, 1], [1, 0]], vol: 0.3, ronco: [19, 0.95], q: 6, pecho: 0.05 });
      madera(D, 210, 0.62, 0.3);
      acordeEn(D, [5, 9, 12, 17, 21, 24], 0.065, { t: 0.66, dur: 0.6, tipo: 'triangle', vol: 0.13 });
      soplo(D, { t: 0.66, dur: 0.9, f: [[0, 5000], [1, 8500]], q: 0.8, amp: [[0, 0], [0.2, 1], [1, 0]], vol: 0.05 });
    },
    hojas: (D) => { for (let i = 0; i < 4; i++) soplo(D, { t: i * az(0.05, 0.08), dur: az(0.07, 0.15), f: [[0, az(2400, 4600)], [1, az(1600, 3200)]], q: 0.7, amp: [[0, 0], [0.25, 1], [1, 0]], vol: az(0.1, 0.2) }); },
    chapoteo: (D) => {
      soplo(D, { dur: 0.22, f: [[0, 700], [0.3, 1900], [1, 900]], q: 0.7, amp: [[0, 0], [0.12, 1], [1, 0]], vol: 0.26 });
      for (let i = 0; i < 4; i++) { const f = az(420, 900); nota(D, f, { t: 0.04 + i * az(0.04, 0.07), dur: 0.07, vol: 0.11, hasta: f * 1.9, ataque: 0.008 }); }
    },
    secreto: (D) => { acordeEn(D, [8, 11, 14, 18, 20, 23, 26], 0.085, { dur: 0.75, vol: 0.12, vibrato: 3 }); acordeEn(D, [-4, 3, 8], 0, { t: 0.55, dur: 1.4, tipo: 'triangle', vol: 0.07, ataque: 0.2 }); },
    encargo: (D) => { madera(D, 700, 0, 0.16); madera(D, 700, 0.1, 0.16); acordeEn(D, [5, 9, 7, 12], 0.12, { t: 0.2, dur: 0.38, tipo: 'triangle', vol: 0.15 }); },
    encargolisto: (D) => { acordeEn(D, [5, 9, 12, 9, 14, 17], 0.1, { dur: 0.36, tipo: 'triangle', vol: 0.15 }); acordeEn(D, [5, 12, 17, 21], 0, { t: 0.62, dur: 1.1, tipo: 'triangle', vol: 0.08, ataque: 0.01 }); soplo(D, { t: 0.62, dur: 0.6, f: [[0, 6000], [1, 9000]], vol: 0.06 }); },

    'cn-toma': (D) => { nota(D, 520, { dur: 0.06, vol: 0.18, hasta: 780, tipo: 'triangle' }); },
    'cn-cambia': (D) => { soplo(D, { dur: 0.13, f: [[0, 900], [0.5, 2400], [1, 1200]], q: 1.2, amp: [[0, 0], [0.4, 1], [1, 0]], vol: 0.2 }); madera(D, 560, 0.09, 0.15); },
    'cn-no': (D) => { nota(D, 230, { dur: 0.1, vol: 0.17, hasta: 200, tipo: 'triangle' }); nota(D, 180, { t: 0.11, dur: 0.15, vol: 0.17, hasta: 150, tipo: 'triangle' }); },
    'cn-junta': (D, ev) => {
      const k = Math.max(0, Math.min(11, Math.round(ev.dato || 1) - 1));
      [0, 1, 2].forEach((i) => { const s = 5 + escalon(k + i); nota(D, hz(s), { t: i * 0.055, dur: 0.3, vol: 0.18, ataque: 0.003 }); nota(D, hz(s) * 3.93, { t: i * 0.055, dur: 0.08, vol: 0.05, ataque: 0.002 }); });
      soplo(D, { dur: 0.06, f: [[0, 2400], [1, 1500]], vol: 0.2 });
    },
    'cn-especial': (D) => { nota(D, hz(5), { dur: 0.4, tipo: 'sawtooth', vol: 0.05, hasta: hz(29), ataque: 0.05 }); acordeEn(D, [17, 21, 24, 29], 0.05, { t: 0.3, dur: 0.55, tipo: 'triangle', vol: 0.14 }); },
    'cn-rompe': (D) => { nota(D, 150, { dur: 0.25, vol: 0.36, hasta: 48 }); for (let i = 0; i < 5; i++) soplo(D, { t: i * 0.035, dur: 0.07, f: [[0, az(2000, 3800)], [1, 1000]], vol: 0.26 }); acordeEn(D, [24, 19, 28], 0.04, { t: 0.05, dur: 0.25, tipo: 'triangle', vol: 0.09 }); },
    'cn-gana': (D) => { acordeEn(D, [5, 5, 9, 12, 17, 14, 17, 21], 0.11, { dur: 0.35, tipo: 'triangle', vol: 0.16 }); acordeEn(D, [5, 9, 12, 17, 21], 0, { t: 0.95, dur: 1.2, tipo: 'triangle', vol: 0.07 }); [0, 0.33, 0.66, 0.95].forEach((t) => madera(D, 480, t, 0.16)); },
    'cn-pierde': (D) => { acordeEn(D, [9, 7, 5, 2], 0.17, { dur: 0.32, tipo: 'triangle', vol: 0.15 }); nota(D, hz(-3), { t: 0.72, dur: 0.6, tipo: 'triangle', vol: 0.15, hasta: hz(-5), vibrato: 5 }); },

    'bq-prueba': (D) => { soplo(D, { dur: 0.2, f: [[0, 1600], [0.5, 4200], [1, 2600]], q: 0.8, amp: [[0, 0], [0.4, 1], [1, 0]], vol: 0.13 }); acordeEn(D, [20, 24], 0.06, { t: 0.08, dur: 0.3, vol: 0.12 }); },
    'bq-compra': (D) => { [0, 0.05, 0.1].forEach((t) => soplo(D, { t, dur: 0.04, f: [[0, 2700], [1, 1800]], vol: 0.2 })); nota(D, hz(27), { t: 0.17, dur: 0.7, vol: 0.13 }); nota(D, hz(27) * 2.76, { t: 0.17, dur: 0.3, vol: 0.05 }); acordeEn(D, [8, 12, 15, 20], 0.06, { t: 0.24, dur: 0.6, tipo: 'triangle', vol: 0.12 }); },
    'bq-no': (D) => { [0, 0.13].forEach((t) => nota(D, 247, { t, dur: 0.11, vol: 0.16, hasta: 228, tipo: 'triangle' })); },

    'dz-susurro': (D) => {
      const k = toma('dz-susurro', 3);
      racimo(D, 0, 2.6, 1180, 1420, 0.075, [[0, 0], [0.5, 0.35], [0.9, 1], [1, 0]], [0, 1.1]);
      arrastre(D, 0.1, 1.1, 0.2); arrastre(D, 1.5, 0.9, 0.08);
      // Respiración: jala aire y lo suelta temblando.
      garganta(D, { t: 0.3, dur: 0.95, boca: [[0, 500, 1500, 2700], [1, 850, 1900, 3000]], amp: [[0, 0], [0.7, 1], [1, 0]], vol: 0.42, aire: 1, ronco: [13, 0.4], q: 4, pecho: 0 });
      if (k === 0) susurra(D, 1.45, 'atias', 0.42);
      else if (k === 1) susurra(D, 1.45, 'a i', 0.42);
      else garganta(D, { t: 1.45, dur: 1.4, boca: [[0, 800, 1300, 2500], [1, 380, 850, 2200]], amp: [[0, 0], [0.15, 1], [1, 0]], vol: 0.75, aire: 1, ronco: [17, 0.7], q: 4, pecho: 0 });
    },
    'dz-ve': (D) => { golpeHondo(D, 0, 0.5); racimo(D, 0.06, 1.5, 290, 860, 0.15, [[0, 0], [0.1, 0.5], [0.85, 1], [1, 0]]); nota(D, 1900, { t: 0.02, dur: 0.12, vol: 0.09, hasta: 700, tipo: 'triangle' }); },
    'dz-paso': (D) => { nota(D, az(78, 90), { dur: 0.2, vol: 0.4, hasta: 38 }); soplo(D, { dur: 0.09, f: [[0, 700], [1, 220]], tipo: 'lowpass', vol: 0.35 }); arrastre(D, 0.07, az(0.18, 0.26), 0.2); if (Math.random() < 0.4) nota(D, az(900, 1300), { t: 0.05, dur: 0.05, vol: 0.09, hasta: 300, tipo: 'triangle' }); },
    'dz-grito': (D) => {
      const k = az(0.93, 1.07);
      garganta(D, { dur: 1.35, f: [[0, 380 * k], [0.12, 1050 * k], [0.45, 1240 * k], [0.7, 980 * k], [1, 420 * k]], boca: [[0, 700, 1500, 2800], [0.2, 1250, 2300, 3700], [0.7, 1150, 2100, 3500], [1, 600, 1300, 2600]], amp: [[0, 0], [0.1, 1], [0.6, 0.85], [1, 0]], vol: 0.36, aire: 0.7, ronco: [72, 0.85], vibra: [17, 60], q: 3 });
      racimo(D, 0.03, 1.2, 620, 760, 0.085, [[0, 0], [0.12, 1], [0.7, 0.8], [1, 0]], [0, 1.2, 6.1]);
      soplo(D, { dur: 0.5, f: [[0, 1500], [1, 5200]], amp: [[0, 0], [0.3, 1], [1, 0]], vol: 0.2, ronco: [48, 0.9] });
    },
    'dz-atrapa': (D) => {
      golpeHondo(D, 0, 0.55); golpeHondo(D, 0.34, 0.42);
      // Los hilos se enredan, cada vez más apretados.
      for (let i = 0; i < 8; i++) { const t = 0.08 + i * 0.1 - i * i * 0.003; nota(D, 260 + i * 95, { t, dur: 0.11, tipo: 'sawtooth', vol: 0.055, hasta: 620 + i * 150 }); soplo(D, { t, dur: 0.08, f: [[0, 1400], [1, 3200]], vol: 0.13 }); }
      racimo(D, 0.75, 1.1, 340, 150, 0.14, [[0, 0], [0.08, 1], [1, 0]]);
      nota(D, 55, { t: 0.8, dur: 1.3, vol: 0.28, hasta: 36, ataque: 0.1 });
    },
    'dz-salvo': (D) => {
      // El tritono se abre y descansa en un acorde tibio.
      acordeEn(D, [-7, -1], 0, { dur: 0.4, tipo: 'triangle', vol: 0.1, ataque: 0.05 });
      acordeEn(D, [-7, 0, 5, 9, 12], 0.05, { t: 0.32, dur: 2.3, tipo: 'triangle', vol: 0.12, ataque: 0.25 });
      acordeEn(D, [17, 21, 24], 0.16, { t: 0.7, dur: 1.2, vol: 0.09 });
      soplo(D, { t: 0.35, dur: 1.3, f: [[0, 1500], [1, 500]], q: 0.8, amp: [[0, 0], [0.2, 1], [1, 0]], vol: 0.13 });
    },
    'dz-pierde': (D) => {
      racimo(D, 0, 1.2, 640, 250, 0.1, [[0, 0], [0.08, 1], [1, 0]], [0, 1]);
      garganta(D, { t: 0.55, dur: 1.1, boca: [[0, 750, 1300, 2500], [1, 360, 800, 2200]], amp: [[0, 0], [0.2, 1], [1, 0]], vol: 0.7, aire: 1, ronco: [15, 0.6], q: 4, pecho: 0 });
      arrastre(D, 0.9, 0.8, 0.14); arrastre(D, 1.7, 0.6, 0.07);
    },
  };
  function nuevoEvento(ev) {
    // Un tope por sonido: en grupo no se encima el mismo dos veces en un parpadeo.
    if (!NUEVOS[ev.tipo] || !limitar(`n-${ev.tipo}-${ev.cual || ''}`, 45)) return;
    const D = caja(ev);
    if (!D) return;
    NUEVOS[ev.tipo](D, ev);
    // Ante el demonio la música se agacha un momento.
    if (['dz-ve', 'dz-grito', 'dz-atrapa'].includes(ev.tipo)) {
      const t = ctx.currentTime;
      musicaBaja.gain.cancelScheduledValues(t);
      musicaBaja.gain.setTargetAtTime(0.45, t, 0.05);
      musicaBaja.gain.setTargetAtTime(1, t + 1, 0.35);
    }
  }

  // ── Instrumentos ──

  /** Cuerda pulsada (Karplus-Strong): se calcula una vez por nota y se guarda. */
  function cuerda(f) {
    const clave = Math.round(f * 10);
    let b = cuerdas.get(clave);
    if (b) return b;
    const sr = ctx.sampleRate, n = Math.floor(sr * 1.5), N = Math.max(2, Math.round(sr / f));
    b = ctx.createBuffer(1, n, sr);
    const d = b.getChannelData(0), anillo = new Float32Array(N);
    let previo = 0;
    for (let i = 0; i < N; i++) { previo += (Math.random() * 2 - 1 - previo) * 0.55; anillo[i] = previo; }
    for (let i = 0, j = 0; i < n; i++) {
      const k = (j + 1) % N;
      d[i] = anillo[j] * Math.min(1, (n - i) / (sr * 0.2));
      anillo[j] = (anillo[j] + anillo[k]) * 0.4985;
      j = k;
    }
    cuerdas.set(clave, b);
    return b;
  }

  function tocar(instrumento, f, t0, dur, v) {
    if (instrumento === 'guitarra') {
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = cuerda(f);
      g.gain.setValueAtTime(v * 1.7, t0);
      g.gain.setTargetAtTime(0.0001, t0 + dur, 0.12);
      s.connect(g).connect(pista);
      s.start(t0); s.stop(t0 + Math.min(1.5, dur + 0.7));
      return;
    }
    if (instrumento === 'arpa' || instrumento === 'pizzi') {
      const s = ctx.createBufferSource(), g = ctx.createGain(), cola = instrumento === 'arpa' ? 0.9 : 0.16;
      s.buffer = cuerda(f);
      g.gain.setValueAtTime(v * 1.7, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + cola);
      s.connect(g).connect(pista);
      s.start(t0); s.stop(t0 + cola + 0.02);
      return;
    }
    if (SOSTENIDOS[instrumento]) { sostener(SOSTENIDOS[instrumento], f, t0, dur, v); return; }
    // Marimba y celesta: seno con un armónico que se apaga antes.
    const [m, k, cae] = instrumento === 'marimba' ? [3.93, 0.32, 0.42] : instrumento === 'celesta' ? [4, 0.2, 1.3] : instrumento === 'cajita' ? [5.4, 0.16, 1.5] : [2, 0.3, 0.5];
    for (const [mult, amp, largo] of [[1, 1, cae], [m, k, cae * 0.3]]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f * mult;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(v * amp, t0 + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + largo + 0.02);
      o.connect(g).connect(pista);
      o.start(t0); o.stop(t0 + largo + 0.05);
    }
  }

  /** Instrumentos que se sostienen: `capas` son [múltiplo, volumen], `sube` el ataque. */
  const SOSTENIDOS = {
    flauta: { forma: 'triangle', capas: [[1, 1], [2, 0.12]], sube: 0.07, baja: 0.16, brillo: 4, vibra: 0.007 },
    clarinete: { forma: 'square', capas: [[1, 0.6]], sube: 0.035, baja: 0.1, brillo: 3.2, vibra: 0.004 },
    organillo: { forma: 'square', capas: [[1, 0.5], [2.006, 0.35]], sube: 0.02, baja: 0.07, brillo: 5, vibra: 0.006 },
    cuerdas: { forma: 'sawtooth', capas: [[1, 0.7], [1.007, 0.6]], sube: 0.02, baja: 0.06, brillo: 6, vibra: 0.012 },
    colchon: { forma: 'triangle', capas: [[1, 1], [1.004, 0.8]], sube: 0.6, baja: 0.7, brillo: 3, vibra: 0 },
  };
  function sostener(I, f, t0, dur, v) {
    const b = ctx.createBiquadFilter(), g = ctx.createGain(), fin = t0 + dur + I.baja;
    b.type = 'lowpass'; b.frequency.value = Math.min(9000, f * I.brillo);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(v, t0 + I.sube);
    g.gain.setValueAtTime(v, Math.max(t0 + I.sube, t0 + dur));
    g.gain.linearRampToValueAtTime(0, Math.max(t0 + I.sube, t0 + dur) + I.baja);
    b.connect(g).connect(pista);
    let lg = null;
    if (I.vibra && dur > 0.2) {
      const l = ctx.createOscillator();
      lg = ctx.createGain();
      l.frequency.value = 5.2;
      lg.gain.setValueAtTime(0, t0); lg.gain.linearRampToValueAtTime(f * I.vibra, t0 + dur * 0.7);
      l.connect(lg); l.start(t0); l.stop(fin + 0.05);
    }
    for (const [m, a] of I.capas) {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = I.forma; o.frequency.value = f * m; og.gain.value = a;
      if (lg) lg.connect(o.frequency);
      o.connect(og).connect(b); o.start(t0); o.stop(fin + 0.05);
    }
  }

  /** Percusión de los temas con `patron`. */
  function golpePatron(que, t0, v) {
    if (que === 'g') golpeCajon(t0, true, 0.09 + v);
    else if (que === 's') golpeCajon(t0, false, v);
    else if (que === 'm') golpeCajon(t0, false, v * 0.55);
    else if (que === 'c') tocar('marimba', 1150 + Math.random() * 60, t0, 0.05, v);
    else if (que === 'h') corazon(t0, 0.3, pista);
  }

  /** Un golpe de corazón. El armónico de arriba es para que se oiga en bocinas de teléfono. */
  function corazon(t0, v, destino) {
    for (const [f, a, d] of [[68, 1, 0.16], [136, 0.5, 0.09]]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f * 0.6, t0 + d);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v * a, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(g).connect(destino); o.start(t0); o.stop(t0 + d + 0.02);
    }
  }

  function golpeCajon(t0, grave, v) {
    if (grave) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(130, t0); o.frequency.exponentialRampToValueAtTime(52, t0 + 0.12);
      g.gain.setValueAtTime(v * 1.6, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
      o.connect(g).connect(pista); o.start(t0); o.stop(t0 + 0.22);
      return;
    }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = ruidoBlanco;
    f.type = 'bandpass'; f.frequency.value = 3800; f.Q.value = 0.8;
    g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
    s.connect(f).connect(g).connect(pista); s.start(t0, Math.random()); s.stop(t0 + 0.08);
  }

  const semitono = (T, grado, octava = 0) => T.raiz + T.escala[(grado - 1) % 7] + 12 * (octava + Math.floor((grado - 1) / 7));

  /** Programa la música un poco por adelantado (patrón clásico de WebAudio). */
  function programar() {
    if (!ctx || ctx.state !== 'running') return;
    barrer();
    // Si el equipo va lento, este reloj se atrasa: entonces se programa más
    // música por adelantado para que no se corte.
    const ahora = ctx.currentTime, hueco = ahora - ultimaVuelta;
    ultimaVuelta = ahora;
    adelanto = Math.max(0.3, Math.min(1.8, Math.max(hueco * 2.2, adelanto * 0.985)));
    if (siguiente < ahora) siguiente = ahora + 0.08;
    const T = TEMAS[tema] || TEMAS.aldea;
    if (!T.compases) T.compases = T.melodia.map((m) => m.split(' '));
    const largo = T.compases[0].length;
    while (siguiente < ahora + adelanto) {
      const c = Math.floor(paso / largo), i = paso % largo;
      const vuelta = Math.floor(c / T.compases.length) % 4;
      const grado = T.grados[c % T.grados.length];
      const t0 = siguiente + Math.random() * 0.006;
      const nota = T.compases[c % T.compases.length][i];
      if (T.patron) {
        tocarPatron(T, c, i, grado, nota, t0, vuelta);
        siguiente += T.pulso * (1 - peligro * 0.07);
        paso++;
        continue;
      }
      // La tercera vuelta descansa la melodía para que no canse.
      if (nota && nota !== '.' && vuelta !== 2) {
        const f = hz(semitono(T, parseInt(nota, 10), nota.includes("'") ? 1 : nota.includes(',') ? -1 : 0) + (T.lider === 'guitarra' ? 0 : 12));
        tocar(T.lider, f, t0, T.pulso * 2.4, 0.2 + (i === 0 ? 0.05 : 0));
      }
      // Arpegio de guitarra sobre el acorde.
      const arp = largo === 6 ? [0, 2, 4, 2, 4, 2] : [0, 4, 2, 4, 7, 4, 2, 4];
      if (T.lider !== 'guitarra' || i % 2 === 0) tocar('guitarra', hz(semitono(T, grado + arp[i], -1)), t0, T.pulso * 2, 0.085 + (vuelta === 2 ? 0.05 : 0));
      if (i === 0 || (largo === 6 ? i === 3 : i === 4)) tocar('bajo', hz(semitono(T, i ? grado + 4 : grado, -2)), t0, T.pulso * 2, 0.26);
      // Percusión: apenas un susurro en paz, completa en peligro.
      const fuerza = tema === 'aldea' ? 0.05 : 0.03 + peligro * 0.13;
      if (i === 0 || (peligro > 0.6 && i === 5)) golpeCajon(t0, true, 0.1 + peligro * 0.2);
      if (largo === 6 ? i === 2 || i === 4 || i === 5 : i % 2 === 1 || peligro > 0.6) golpeCajon(t0, false, fuerza * (i % 3 === 2 ? 1 : 0.6));
      siguiente += T.pulso * (1 - peligro * 0.07);
      paso++;
    }
    latir(ahora);
    olear(ahora);
    cantar();
  }

  /** Un pulso de los temas que traen su propio acompañamiento. */
  function tocarPatron(T, c, i, grado, nota, t0, vuelta) {
    const P = T.patron, compas = T.compases[c % T.compases.length];
    const pon = (inst, g, oct, dur, v, mas = 0) => tocar(inst, hz(semitono(T, g, oct) + mas), t0, dur, v);
    if (nota && nota !== '.' && (vuelta !== 2 || P.sinDescanso)) {
      let n = 1;
      while (i + n < compas.length && compas[i + n] === '.') n++;
      const oct = P.octava + (nota.includes("'") ? 1 : nota.includes(',') ? -1 : 0), g = parseInt(nota, 10);
      const largoNota = T.pulso * Math.min(n, 5) * 0.92, v = P.volLider * (i === 0 ? 1.15 : 1);
      // La cajita de música está vieja: algunas notas salen un pelito desafinadas.
      pon(T.lider, g, oct, largoNota, v, P.desafina && Math.random() < 0.3 ? (Math.random() - 0.5) * P.desafina / 50 : 0);
      if (P.disonante) pon(T.lider, g, oct, largoNota, v * 0.7, c % 2 ? 6 : 1);
    }
    if (P.arp && P.arp[i] !== null) pon(P.arpCon, grado + P.arp[i], P.arpOctava ?? -1, T.pulso * (P.arpCon === 'cuerdas' ? 0.45 : 2), P.volArp * (vuelta === 2 && !P.sinDescanso ? 1.35 : 1));
    if (P.bajo[i] !== null) pon('bajo', grado + P.bajo[i], T.raiz < -8 ? -1 : -2, T.pulso * 2, P.volBajo);
    if (P.acorde?.[i]) [2, 4, 7].forEach((x) => pon(P.acordeCon, grado + x, 0, T.pulso * 0.8, P.volAcorde));
    if (P.rasgueo) {
      const como = P.rasgueo[c % P.rasgueo.length][i], cuerdasDe = como === 'D' ? [0, 4, 7, 9] : como === 'u' ? [9, 7, 4] : [];
      cuerdasDe.forEach((x, k) => tocar('pizzi', hz(semitono(T, grado + x, -1)), t0 + k * 0.011, T.pulso, P.volRasgueo * (como === 'D' ? 1 : 0.7)));
    }
    if (P.colchon && i === 0) [0, 4, 9].forEach((x) => pon('colchon', grado + x, -1, T.pulso * compas.length * 0.8, P.colchon));
    if (P.golpes[i] !== '.') golpePatron(P.golpes[i], t0, P.volGolpe * (1 + peligro));
  }

  /** Pájaros de día, grillos en lo oscuro. */
  function cantar() {
    if (!sitioAmbiente || ctx.currentTime < proxPajaro) return;
    const { oscuro = 0, arboles = 0.5, lugar, agua: hayAgua = 0 } = sitioAmbiente;
    if (CANTOS_TIERRA[lugar]) {
      proxPajaro = ctx.currentTime + 1.4 + Math.random() * 4.2;
      // Cuando El Descosido anda cerca, los animales se callan. Eso también asusta.
      if (vol.mudo || tema === 'persecucion' || fuerzaLatido > 0.45) return;
      const pesos = { ...CANTOS_TIERRA[lugar][oscuro > 0.5 ? 'noche' : 'dia'] };
      if (hayAgua > 0.4) pesos.rana = (pesos.rana || 0) + 3;
      let k = Math.random() * Object.values(pesos).reduce((x, y) => x + y, 0);
      const quien = Object.keys(pesos).find((q) => (k -= pesos[q]) <= 0) || 'pajaro';
      const D = caja({ vol: az(0.3, 0.62), pan: az(-0.8, 0.8) }, lejosGan);
      if (D) (LEJANOS[quien] || (() => animal(quien, D)))(D);
      return;
    }
    proxPajaro = ctx.currentTime + 1.2 + Math.random() * 4.5;
    if (oscuro > 0.5) { for (let i = 0; i < 6; i++) tono(4300, { t: i * 0.055, dur: 0.03, vol: 0.03, destino: ambienteGan }); return; }
    if (Math.random() > 0.35 + arboles * 0.65) return;
    const f = 2100 + Math.random() * 1500, n = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) tono(f * (1 + (i % 2) * 0.16), { t: i * 0.11, dur: 0.08, vol: 0.05, hasta: f * (1.25 - (i % 3) * 0.16), destino: ambienteGan, ataque: 0.015 });
  }

  /** Olas: cada una llega, revienta y se regresa siseando sobre la arena. */
  function olear(ahora) {
    const k = sitioAmbiente?.mar || 0;
    if (k < 0.03 || !marGan) return;
    if (ahora < proxOla) return;
    proxOla = ahora + az(4, 7);
    const D = caja({ pan: az(-0.5, 0.5) }, marGan);
    if (!D) return;
    const m = az(0.85, 1.2);
    soplo(D, { dur: 5.2 * m, tipo: 'lowpass', q: 0.4, f: [[0, 260], [0.3, 900], [0.42, 1500], [1, 300]], amp: [[0, 0], [0.28, 0.35], [0.38, 1], [0.55, 0.45], [1, 0]], vol: 0.26 });
    soplo(D, { t: 1.7 * m, dur: 3.4 * m, tipo: 'highpass', q: 0.3, f: [[0, 1800], [1, 4600]], amp: [[0, 0], [0.12, 1], [0.4, 0.5], [1, 0]], vol: 0.055 });
  }

  /** El corazón sigue solo mientras `latido(k)` esté prendido. */
  function latir(ahora) {
    if (fuerzaLatido <= 0) { proxLatido = 0; return; }
    if (proxLatido < ahora) proxLatido = ahora + 0.03;
    while (proxLatido < ahora + adelanto) {
      const vueltaLatido = 60 / (62 + fuerzaLatido * 100);
      corazon(proxLatido, 0.4, latidoGan);
      corazon(proxLatido + Math.min(0.26, vueltaLatido * 0.34), 0.27, latidoGan);
      proxLatido += vueltaLatido;
    }
  }
  /** Corazón de quien juega: 0 apagado … 1 muy cerca, fuerte y rápido. Se puede llamar en cada cuadro. */
  function latido(k) {
    const nuevo = Math.max(0, Math.min(1, k || 0)), era = fuerzaLatido;
    fuerzaLatido = nuevo;
    if (!ctx || nuevo === era) return;
    latidoGan.gain.setTargetAtTime(nuevo ? 0.18 + nuevo * 0.82 : 0, ctx.currentTime, nuevo ? 0.12 : 0.2);
  }

  /**
   * Dónde está el jugador: { agua, arboles, oscuro, mar, nieblina } de 0 a 1 y
   * `lugar` ('aldea', 'hondo', 'costa', 'medianoche'). `null` apaga el ambiente.
   */
  function ambiente(a) {
    sitioAmbiente = a;
    if (!ctx) return;
    const t = ctx.currentTime;
    viento.g.gain.setTargetAtTime(a ? 0.05 + (a.arboles || 0) * 0.07 : 0, t, 0.8);
    viento.f.frequency.setTargetAtTime(330 + Math.sin(t * 0.4) * 130, t, 0.8);
    agua.g.gain.setTargetAtTime(a ? (a.agua || 0) * 0.16 : 0, t, 0.5);
    const km = a?.mar || 0, kn = a?.nieblina || 0;
    if (km && !mar) {
      mar = lecho(240, 0.4, 'lowpass');
      marGan = ctx.createGain(); marGan.gain.value = 0; marGan.connect(ambienteGan);
    }
    if (mar) { mar.g.gain.setTargetAtTime(km * 0.16, t, 0.7); marGan.gain.setTargetAtTime(km, t, 0.7); }
    // Neblina: dos silbidos de aire que se pasean despacito, como un susurro.
    if (kn && !nieblas) nieblas = [lecho(620, 5, 'bandpass'), lecho(1450, 9, 'bandpass')];
    if (nieblas) nieblas.forEach((n, i) => {
      n.g.gain.setTargetAtTime(kn * (i ? 0.14 : 0.24) * (0.65 + 0.35 * Math.sin(t * (0.5 + i * 0.27))), t, 0.6);
      n.f.frequency.setTargetAtTime(i ? 1450 + Math.sin(t * 0.61) * 420 : 620 + Math.sin(t * 0.37) * 200, t, 0.7);
    });
  }

  /**
   * Cambia el tema: 'aldea', el número de mundo o una de las tierras.
   * 'persecucion' entra de golpe; al salir de ella la música vuelve despacio.
   */
  function musica(cual) {
    const nuevo = typeof cual === 'number' ? `mundo${cual}` : cual;
    if (nuevo === tema) return;
    const caza = nuevo === 'persecucion', vuelve = tema === 'persecucion';
    tema = nuevo;
    paso = 0;
    peligro = 0;
    if (!ctx) return;
    // Lo que ya estaba programado del tema anterior se desvanece con su propia pista.
    const t = ctx.currentTime, cae = caza ? 0.035 : vuelve ? 0.45 : 0.15;
    pista.gain.setTargetAtTime(0, t, cae);
    cajas.push({ nodos: [pista], fin: t + cae * 8 });
    pista = ctx.createGain();
    pista.connect(musicaBaja);
    siguiente = t + (caza ? 0.04 : vuelve ? 0.8 : 0.25);
    const nivel = TEMAS[tema]?.nivel || 1;
    pista.gain.value = nivel;
    if (vuelve) { pista.gain.setValueAtTime(0, t); pista.gain.setTargetAtTime(nivel, siguiente, 0.9); }
    if (caza) programar();
  }

  /** 0 = paz, 1 = jefe. Sube rápido y baja despacio para no brincar. */
  function tension(k) { peligro += (k - peligro) * (k > peligro ? 0.25 : 0.04); }

  /** Una sílaba de quien habla: dice la vocal que va escrita, con su propio tamaño de boca. */
  const VOCALES = { a: [800, 1300, 2600], e: [520, 1850, 2700], i: [330, 2250, 3000], o: [500, 900, 2500], u: [350, 760, 2350] };
  function voz(quien, vocal = 'aeiou'[Math.floor(Math.random() * 5)]) {
    const V = VOCES[quien];
    if (!ctx || !V || vol.mudo || !limitar('voz', V.cada || 62)) return;
    const D = caja();
    if (!D) return;
    const t0 = ctx.currentTime, letra = vocal.toLowerCase().normalize('NFD')[0], B = VOCALES[letra] || VOCALES.a;
    // Las bocas chicas suben las resonancias; la tilde sube el tono, como al hablar.
    const k = Math.pow(V.boca / 900, 0.4), fuerte = vocal.normalize('NFD').length > 1;
    const f = V.f * az(0.92, 1.12) * (fuerte ? 1.16 : 1), dur = (V.dur || 0.075) * 1.45, sube = Math.random() < 0.5;
    const F = B.map((x) => x * k);
    garganta(D, { dur, f: [[0, f * 0.93], [0.35, f * 1.05], [1, f * (sube ? 1.12 : 0.86)]], forma: V.forma,
      boca: [[0, F[0] * 0.6, F[1] * 0.85, F[2]], [0.3, ...F], [0.75, ...F], [1, F[0] * 0.65, F[1] * 0.88, F[2]]],
      amp: [[0, 0], [0.18, 1], [0.6, 0.8], [1, 0]], vol: V.forma === 'triangle' ? 0.3 : 0.5, aire: Math.min(1.4, (V.aire || 0) * 0.5 + 0.04), vibra: V.tiembla ? [26, V.tiembla] : null, q: 4, pesos: [1, 0.8, 0.35], pecho: 0.22 });
    // La música se hace a un lado mientras alguien habla.
    musicaBaja.gain.cancelScheduledValues(t0);
    musicaBaja.gain.setTargetAtTime(0.5, t0, 0.08);
    musicaBaja.gain.setTargetAtTime(1, t0 + 0.4, 0.4);
  }

  function aplicar() {
    if (!ctx) return;
    const t = ctx.currentTime;
    maestro.gain.setTargetAtTime(nivelMaestro(), t, 0.02);
    musicaGan.gain.setTargetAtTime(curva(vol.musica) * 1.1, t, 0.03);
    efectosGan.gain.setTargetAtTime(curva(vol.efectos) * 1.5, t, 0.03);
    for (const g of [ambienteGan, lejosGan]) g.gain.setTargetAtTime(curva(vol.efectos) * 0.9, t, 0.03);
  }
  function guardar() { try { localStorage.setItem(CLAVE_VOLUMEN, JSON.stringify(vol)); } catch { /* sin almacenamiento */ } }

  /** Botón de sonido: se recuerda para la próxima vez. */
  function silenciar(si) { vol.mudo = si; guardar(); despertar(); aplicar(); if (!si) tono(hz(12), { t: 0.05, dur: 0.18, tipo: 'triangle', vol: 0.2, hasta: hz(19) }); }
  /** Silencio pasajero mientras corre un video: no se guarda. */
  function callar(si) { callado = si; aplicar(); }
  function volumen(cual, v) {
    if (v === undefined) return vol[cual];
    vol[cual] = Math.max(0, Math.min(1, v));
    if (v > 0) vol.mudo = false;
    guardar(); despertar(); aplicar();
    return vol[cual];
  }

  function destruir() {
    window.clearInterval(reloj);
    try { ctx?.close(); } catch { /* ya cerrado */ }
    ctx = null;
  }

  return { despertar, evento, musica, tension, ambiente, latido, voz, silenciar, callar, volumen, silenciado: () => vol.mudo, destruir };
}
