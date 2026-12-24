/**
 * Sonido de Villa Pug, generado al vuelo con WebAudio: no hay archivos.
 *
 * - Efectos: ladrido corto del hueso, "plin" del ovillo, maullido feliz al
 *   liberar un gato, campanita de la puerta, acorde de la runa…
 * - Música: una cajita musical distinta por mundo.
 *
 * El navegador no deja sonar nada hasta el primer toque: `despertar()` se
 * llama desde los gestos del jugador.
 */

const CLAVE_MUDO = 'villapug.mudo.v1';

/** Escalas y tempo de la cajita musical por mundo. Notas en semitonos desde La 440. */
const MELODIAS = [
  { bpm: 104, base: 3, notas: [0, 4, 7, 12, 7, 4, 5, 9, 12, 9, 7, 4, 2, 5, 7, 11], bajo: [0, 5, 7, 0] },     // plaza
  { bpm: 88, base: -2, notas: [0, 3, 7, 10, 7, 3, 5, 8, 12, 8, 7, 3, 2, 5, 7, 3], bajo: [0, 8, 5, 7] },      // bosque
  { bpm: 80, base: -4, notas: [0, 2, 3, 7, 3, 2, 0, -2, 0, 3, 5, 7, 8, 7, 5, 3], bajo: [0, -4, -2, 0] },    // raíces
  { bpm: 96, base: 1, notas: [0, 7, 12, 14, 12, 7, 4, 11, 12, 16, 14, 11, 7, 9, 11, 14], bajo: [0, 4, 9, 7] }, // cristal
  { bpm: 112, base: -5, notas: [0, 1, 4, 7, 8, 7, 4, 1, 0, 3, 6, 8, 6, 3, 1, -1], bajo: [0, 1, 0, -1] },    // guarida
];

export function crearSonido() {
  let ctx = null;
  let maestro = null;
  let musicaGan = null;
  let efectosGan = null;
  let mudo = false;
  try { mudo = localStorage.getItem(CLAVE_MUDO) === '1'; } catch { /* sin almacenamiento */ }

  let melodia = 0;
  let siguienteNota = 0;
  let paso = 0;
  let reloj = 0;
  const ultimos = {};

  function despertar() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        maestro = ctx.createGain();
        maestro.gain.value = mudo ? 0 : 0.8;
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.ratio.value = 4;
        maestro.connect(comp).connect(ctx.destination);
        musicaGan = ctx.createGain();
        musicaGan.gain.value = 0.16;
        musicaGan.connect(maestro);
        efectosGan = ctx.createGain();
        efectosGan.gain.value = 0.55;
        efectosGan.connect(maestro);
        siguienteNota = ctx.currentTime + 0.1;
        reloj = window.setInterval(programar, 60);
      }
      if (ctx.state === 'suspended') ctx.resume();
    } catch { /* sin audio */ }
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

  function evento(ev) {
    if (!ctx || mudo) return;
    switch (ev.tipo) {
      case 'disparo':
        if (ev.super) {
          tono(hz(12), { dur: 0.25, tipo: 'triangle', vol: 0.14, hasta: hz(24) });
          tono(hz(19), { t: 0.04, dur: 0.3, tipo: 'sine', vol: 0.1, hasta: hz(31) });
          ruido({ dur: 0.15, vol: 0.12, filtro: 4000, tipo: 'highpass' });
        }
        if (ev.heroe === 'gio') {
          if (limitar('dg', 70)) tono(880 + Math.random() * 120, { dur: 0.08, tipo: 'triangle', vol: 0.12, hasta: 1300 });
        } else if (limitar('dm', 70)) {
          // "¡Guf!" corto: dos osciladores que bajan.
          tono(420, { dur: 0.09, tipo: 'square', vol: 0.07, hasta: 220 });
          tono(260, { dur: 0.1, tipo: 'triangle', vol: 0.12, hasta: 150 });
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

  /** Programa la cajita musical un poco por adelantado (patrón clásico de WebAudio). */
  function programar() {
    if (!ctx || ctx.state !== 'running') return;
    const M = MELODIAS[melodia] || MELODIAS[0];
    const corchea = 60 / M.bpm / 2;
    while (siguienteNota < ctx.currentTime + 0.25) {
      const t = siguienteNota - ctx.currentTime;
      const n = M.notas[paso % M.notas.length];
      tonoMusica(hz(M.base + n + 12), t, corchea * 1.8, 0.22);
      if (paso % 4 === 0) {
        const b = M.bajo[Math.floor(paso / 4) % M.bajo.length];
        tonoMusica(hz(M.base + b - 12), t, corchea * 3.6, 0.3, 'triangle');
      }
      siguienteNota += corchea;
      paso++;
    }
  }

  function tonoMusica(f, t, dur, vol, tipo = 'sine') {
    const t0 = ctx.currentTime + Math.max(0, t);
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = tipo;
    o.frequency.value = f;
    // Armónico suave: suena a campanita de cajita musical.
    o2.type = 'sine';
    o2.frequency.value = f * 3;
    const g2 = ctx.createGain();
    g2.gain.value = 0.12;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    o2.connect(g2).connect(g);
    g.connect(musicaGan);
    o.start(t0); o2.start(t0);
    o.stop(t0 + dur + 0.02); o2.stop(t0 + dur + 0.02);
  }

  function musica(mundo) {
    melodia = mundo;
    paso = 0;
  }

  function silenciar(s) {
    mudo = s;
    try { localStorage.setItem(CLAVE_MUDO, s ? '1' : '0'); } catch { /* sin almacenamiento */ }
    if (maestro) maestro.gain.value = s ? 0 : 0.8;
  }

  function destruir() {
    window.clearInterval(reloj);
    try { ctx?.close(); } catch { /* ya cerrado */ }
    ctx = null;
  }

  return { despertar, evento, musica, silenciar, silenciado: () => mudo, destruir };
}
