/**
 * Sonido de Villa Pug, generado al vuelo con WebAudio: no hay archivos.
 *
 * Mezcla:  música ─┐
 *          efectos ─┼─ maestro ─ compresor ─ salida
 *          ambiente ┘        (más un eco corto compartido)
 *
 * - Música: guitarra, marimba, bajo y cajón. Un tema por lugar; la percusión
 *   entra cuando hay peligro.
 * - Voces: cada personaje "habla" con su propio gruñidito mientras se escribe
 *   su texto.
 * - Ambiente del pueblo: viento, pájaros, agua cerca de la laguna, grillos.
 *
 * El navegador no deja sonar nada hasta el primer toque: `despertar()` se
 * llama desde cualquier gesto del jugador.
 */

const CLAVE_VOLUMEN = 'villapug.volumen.v1';

const MAYOR = [0, 2, 4, 5, 7, 9, 11], MENOR = [0, 2, 3, 5, 7, 8, 10], FRIGIA = [0, 1, 4, 5, 7, 8, 10];

/**
 * Temas. `raiz` en semitonos desde La 440; `grados` es el acorde de cada compás
 * (1 a 7); cada compás de melodía tiene un signo por pulso: grado, ' = octava
 * arriba, "," = octava abajo, "." = silencio.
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
};

/** Cómo "habla" cada quien: tono, forma y qué tan rápido. */
const VOCES = {
  matias: { f: 205, forma: 'sawtooth', boca: 700 }, gio: { f: 480, forma: 'triangle', boca: 1500 },
  abuelita: { f: 255, forma: 'sawtooth', boca: 900, tiembla: 9 }, maya: { f: 330, forma: 'triangle', boca: 1200 },
  chopper: { f: 390, forma: 'sawtooth', boca: 1300 }, topper: { f: 430, forma: 'sawtooth', boca: 1450 },
  darwin: { f: 165, forma: 'sawtooth', boca: 620 }, chuy: { f: 145, forma: 'square', boca: 520 },
  jesus: { f: 350, forma: 'triangle', boca: 1800, tiembla: 14 }, bruja: { f: 230, forma: 'sawtooth', boca: 1000, tiembla: 22 },
};

export function crearSonido() {
  let ctx = null;
  let maestro = null;
  let musicaGan = null;
  let musicaBaja = null;
  let efectosGan = null;
  let ambienteGan = null;
  let eco = null;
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
        maestro.connect(comp).connect(ctx.destination);
        const bus = (v) => { const g = ctx.createGain(); g.gain.value = v; g.connect(maestro); return g; };
        musicaGan = bus(curva(vol.musica) * 1.1);
        musicaBaja = ctx.createGain();
        musicaBaja.connect(musicaGan);
        efectosGan = bus(curva(vol.efectos) * 1.5);
        ambienteGan = bus(curva(vol.efectos) * 0.9);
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
        for (const g of [musicaGan, efectosGan]) g.connect(eco);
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

  /** "¡Guau!": garganta con filtro que se abre y se cierra, más un soplo de aire. */
  function ladrido(tam = 1, v = 0.4, t = 0) {
    if (!ctx) return;
    const t0 = ctx.currentTime + t, f = (300 / tam) * (0.92 + Math.random() * 0.16), dur = 0.13 * tam;
    const o = ctx.createOscillator(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f * 0.8, t0);
    o.frequency.exponentialRampToValueAtTime(f * 1.35, t0 + dur * 0.25);
    o.frequency.exponentialRampToValueAtTime(f * 0.55, t0 + dur);
    b.type = 'bandpass'; b.Q.value = 1.8;
    b.frequency.setValueAtTime(500, t0);
    b.frequency.exponentialRampToValueAtTime(1500 / tam, t0 + dur * 0.35);
    b.frequency.exponentialRampToValueAtTime(420, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.03);
    o.connect(b).connect(g).connect(efectosGan);
    o.start(t0); o.stop(t0 + dur + 0.05);
    ruido({ t, dur: 0.05, vol: v * 0.3, filtro: 1400, tipo: 'bandpass' });
  }

  function evento(ev) {
    if (!ctx || vol.mudo) return;
    switch (ev.tipo) {
      case 'boton':
        tono(520, { dur: 0.05, tipo: 'triangle', vol: 0.13, hasta: 760 });
        break;
      case 'paso':
        if (ev.suelo === 'piedra') { ruido({ dur: 0.035, vol: 0.09, filtro: 1900 + Math.random() * 500, tipo: 'bandpass' }); tono(170 + Math.random() * 30, { dur: 0.04, vol: 0.05, hasta: 100 }); }
        else ruido({ dur: 0.07, vol: 0.055, filtro: 800 + Math.random() * 500, tipo: 'bandpass' });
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
          if (limitar('dg', 70)) tono(880 + Math.random() * 120, { dur: 0.08, tipo: 'triangle', vol: 0.12, hasta: 1300 });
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
          // Maullido feliz: sube y baja con vibrato, más un brillito.
          const f = 620 + Math.random() * 180;
          tono(f, { dur: 0.28, tipo: 'sawtooth', vol: 0.05, hasta: f * 1.45, vibrato: 18, ataque: 0.03 });
          tono(f * 1.01, { dur: 0.28, tipo: 'sine', vol: 0.12, hasta: f * 1.5, vibrato: 18, ataque: 0.03 });
          tono(hz(27 + Math.floor(Math.random() * 4) * 2), { t: 0.12, dur: 0.25, vol: 0.08 });
        }
        break;
      case 'aparece':
        if (limitar('ap', 120)) tono(180, { dur: 0.35, tipo: 'sine', vol: 0.08, hasta: 420, ataque: 0.1 });
        if (ev.jefe) [0, 0.25, 0.5].forEach((t) => tono(70, { t, dur: 0.3, tipo: 'sine', vol: 0.35, hasta: 45 }));
        break;
      case 'herido':
        tono(200, { dur: 0.2, tipo: 'square', vol: 0.1, hasta: 90 });
        ruido({ dur: 0.1, vol: 0.15, filtro: 700 });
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
        if (limitar('esc', 150)) tono(320, { dur: 0.18, tipo: 'sine', vol: 0.08, hasta: 700 });
        break;
      case 'embiste':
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
      s.connect(g).connect(musicaBaja);
      s.start(t0); s.stop(t0 + Math.min(1.5, dur + 0.7));
      return;
    }
    // Marimba y celesta: seno con un armónico que se apaga antes.
    const [m, k, cae] = instrumento === 'marimba' ? [3.93, 0.32, 0.42] : instrumento === 'celesta' ? [4, 0.2, 1.3] : [2, 0.3, 0.5];
    for (const [mult, amp, largo] of [[1, 1, cae], [m, k, cae * 0.3]]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f * mult;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(v * amp, t0 + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + largo + 0.02);
      o.connect(g).connect(musicaBaja);
      o.start(t0); o.stop(t0 + largo + 0.05);
    }
  }

  function golpeCajon(t0, grave, v) {
    if (grave) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(130, t0); o.frequency.exponentialRampToValueAtTime(52, t0 + 0.12);
      g.gain.setValueAtTime(v * 1.6, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
      o.connect(g).connect(musicaBaja); o.start(t0); o.stop(t0 + 0.22);
      return;
    }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = ruidoBlanco;
    f.type = 'bandpass'; f.frequency.value = 3800; f.Q.value = 0.8;
    g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
    s.connect(f).connect(g).connect(musicaBaja); s.start(t0, Math.random()); s.stop(t0 + 0.08);
  }

  const semitono = (T, grado, octava = 0) => T.raiz + T.escala[(grado - 1) % 7] + 12 * (octava + Math.floor((grado - 1) / 7));

  /** Programa la música un poco por adelantado (patrón clásico de WebAudio). */
  function programar() {
    if (!ctx || ctx.state !== 'running') return;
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
    cantar();
  }

  /** Pájaros de día, grillos en lo oscuro. */
  function cantar() {
    if (!sitioAmbiente || ctx.currentTime < proxPajaro) return;
    const { oscuro = 0, arboles = 0.5 } = sitioAmbiente;
    proxPajaro = ctx.currentTime + 1.2 + Math.random() * 4.5;
    if (oscuro > 0.5) { for (let i = 0; i < 6; i++) tono(4300, { t: i * 0.055, dur: 0.03, vol: 0.03, destino: ambienteGan }); return; }
    if (Math.random() > 0.35 + arboles * 0.65) return;
    const f = 2100 + Math.random() * 1500, n = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) tono(f * (1 + (i % 2) * 0.16), { t: i * 0.11, dur: 0.08, vol: 0.05, hasta: f * (1.25 - (i % 3) * 0.16), destino: ambienteGan, ataque: 0.015 });
  }

  /** Dónde está el jugador: { agua, arboles, oscuro } de 0 a 1. `null` apaga el ambiente. */
  function ambiente(a) {
    sitioAmbiente = a;
    if (!ctx) return;
    const t = ctx.currentTime;
    viento.g.gain.setTargetAtTime(a ? 0.05 + (a.arboles || 0) * 0.07 : 0, t, 0.8);
    viento.f.frequency.setTargetAtTime(330 + Math.sin(t * 0.4) * 130, t, 0.8);
    agua.g.gain.setTargetAtTime(a ? (a.agua || 0) * 0.16 : 0, t, 0.5);
  }

  /** Cambia el tema: 'aldea' o el número de mundo. */
  function musica(cual) {
    const nuevo = typeof cual === 'number' ? `mundo${cual}` : cual;
    if (nuevo === tema) return;
    tema = nuevo;
    paso = 0;
    peligro = 0;
    if (ctx) siguiente = Math.max(siguiente, ctx.currentTime + 0.25);
  }

  /** 0 = paz, 1 = jefe. Sube rápido y baja despacio para no brincar. */
  function tension(k) { peligro += (k - peligro) * (k > peligro ? 0.25 : 0.04); }

  /** Una sílaba de quien habla. */
  function voz(quien) {
    const V = VOCES[quien];
    if (!ctx || !V || vol.mudo || !limitar('voz', 62)) return;
    const t0 = ctx.currentTime, f = V.f * (0.88 + Math.random() * 0.3), dur = 0.075;
    const o = ctx.createOscillator(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = V.forma;
    o.frequency.setValueAtTime(f, t0);
    o.frequency.exponentialRampToValueAtTime(f * (Math.random() < 0.5 ? 1.18 : 0.84), t0 + dur);
    b.type = 'bandpass'; b.frequency.value = V.boca * (0.8 + Math.random() * 0.5); b.Q.value = 1.6;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.3, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    if (V.tiembla) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 26; lg.gain.value = V.tiembla; l.connect(lg).connect(o.frequency); l.start(t0); l.stop(t0 + dur); }
    o.connect(b).connect(g).connect(efectosGan);
    o.start(t0); o.stop(t0 + dur + 0.02);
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
    ambienteGan.gain.setTargetAtTime(curva(vol.efectos) * 0.9, t, 0.03);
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

  return { despertar, evento, musica, tension, ambiente, voz, silenciar, callar, volumen, silenciado: () => vol.mudo, destruir };
}
