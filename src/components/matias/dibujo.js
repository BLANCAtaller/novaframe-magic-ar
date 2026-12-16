/**
 * Todo el pintado de "Matías contra los gatos zombi".
 *
 * `crearPintor(ctx)` devuelve un pintor con su propio estado de dibujo: el
 * fondo cacheado, la capa de manchas y los jirones de niebla. El motor le
 * pasa el estado de la partida y él no lo modifica nunca.
 *
 * Convención de ejes de los personajes: dentro de su transformación, −y es
 * SIEMPRE el frente. Si se mueve algo de sitio, hay que respetarlo o la
 * criatura acaba mirando hacia atrás.
 *
 * Ver docs/JUEGO_MATIAS.md
 */

import { TAU, rnd, clamp, mezclar, TIPOS } from './nucleo.js';

export function crearPintor(ctx) {
  let W = 800;
  let H = 600;
  let ESC = 1;
  let dpr = 1;
  let MARGEN = 18;

  /** Fondo estático cacheado: se repinta solo al cambiar de tamaño. */
  let hierba = null;
  /** Capa de manchas que se acumulan donde mueren los gatos. */
  let manchas = null;
  let ctxManchas = null;
  let fundeManchas = 0;
  /** Jirones de niebla; su posición es función pura del tiempo, no se integra. */
  let niebla = [];

  function medir(w, h, esc, d, margen) {
    W = w; H = h; ESC = esc; dpr = d; MARGEN = margen;
    hierba = null;
    manchas = null;
    ctxManchas = null;
    niebla = [];
    for (let i = 0; i < 4; i++) {
      niebla.push({
        x: Math.random() * (W + 300),
        y: Math.random() * H,
        r: rnd(80, 150) * ESC,
        vx: rnd(5, 16),
        a: rnd(0.01, 0.022),
      });
    }
  }

  /** Capa persistente de manchas; se crea perezosamente tras cada `medir`. */
  function capaManchas() {
    if (!manchas) {
      manchas = document.createElement('canvas');
      manchas.width = Math.round(W * dpr);
      manchas.height = Math.round(H * dpr);
      ctxManchas = manchas.getContext('2d');
      ctxManchas.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    return ctxManchas;
  }

  /** Deja una salpicadura permanente en el suelo donde cayó un gato. */
  function mancharSuelo(x, y, r, color) {
    const g = capaManchas();
    g.save();
    g.globalAlpha = 0.34;
    g.fillStyle = color;
    for (let i = 0; i < 9; i++) {
      const a = Math.random() * TAU;
      const d = rnd(0, r * 1.25);
      // Gotas achatadas y de tamaños muy dispares: con elipses parecidas y
      // del verde del gato, el conjunto se leía como un matojo de hojas.
      g.beginPath();
      g.ellipse(
        x + Math.cos(a) * d, y + Math.sin(a) * d,
        rnd(r * 0.1, r * 0.5), rnd(r * 0.06, r * 0.2),
        Math.random() * TAU, 0, TAU
      );
      g.fill();
    }
    g.restore();
  }

  /** Borra las manchas muy despacio, para que no lleguen a tapar el pasto. */
  function envejecerManchas(dt) {
    fundeManchas += dt;
    if (fundeManchas > 0.6 && ctxManchas) {
      fundeManchas = 0;
      ctxManchas.save();
      ctxManchas.globalCompositeOperation = 'destination-out';
      ctxManchas.fillStyle = 'rgba(0,0,0,.035)';
      ctxManchas.fillRect(0, 0, W, H);
      ctxManchas.restore();
    }
  }

  function limpiarManchas() {
    if (ctxManchas) ctxManchas.clearRect(0, 0, W, H);
  }

  // ── Fondo ──────────────────────────────────────────────────────────────

  function fondo() {
    if (!hierba) {
      hierba = document.createElement('canvas');
      hierba.width = Math.round(W * dpr);
      hierba.height = Math.round(H * dpr);
      const g = hierba.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);

      const lin = g.createLinearGradient(0, 0, 0, H);
      lin.addColorStop(0, '#13251a');
      lin.addColorStop(0.55, '#1d3524');
      lin.addColorStop(1, '#27472f');
      g.fillStyle = lin;
      g.fillRect(0, 0, W, H);

      // Manchones de césped: rompen el plano antes de poner una sola brizna.
      for (let i = 0; i < Math.round((W * H) / 24000) + 8; i++) {
        const x = Math.random() * W, y = Math.random() * H;
        const r = rnd(50, 170) * ESC;
        const claro = Math.random() < 0.55;
        const rg = g.createRadialGradient(x, y, 0, x, y, r);
        rg.addColorStop(0, claro ? 'rgba(130,180,112,.2)' : 'rgba(14,30,19,.34)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg;
        g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      }

      // Calvas de tierra. Van con borde difuso y poca opacidad a propósito:
      // con elipse maciza y contorno parecían charcos pegados a la lente.
      for (let i = 0; i < Math.round((W * H) / 90000) + 2; i++) {
        const x = Math.random() * W, y = Math.random() * H;
        const r = rnd(16, 36) * ESC;
        g.save();
        g.translate(x, y);
        g.rotate(Math.random() * TAU);
        g.scale(1, rnd(0.55, 0.85));
        const rg = g.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
        rg.addColorStop(0, 'rgba(74,58,38,.17)');
        rg.addColorStop(0.7, 'rgba(74,58,38,.1)');
        rg.addColorStop(1, 'rgba(74,58,38,0)');
        g.fillStyle = rg;
        g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
        g.restore();
      }

      // Briznas: tres tonos y longitudes mezcladas, inclinadas al mismo viento.
      const briznas = Math.round((W * H) / 1500);
      for (let i = 0; i < briznas; i++) {
        const x = Math.random() * W, y = Math.random() * H;
        const largo = rnd(3, 9) * ESC;
        const viento = rnd(-1, 2.6);
        g.strokeStyle = `rgba(${(78 + Math.random() * 70) | 0},${(126 + Math.random() * 74) | 0},${(72 + Math.random() * 40) | 0},${rnd(0.08, 0.26).toFixed(3)})`;
        g.lineWidth = rnd(0.9, 1.8);
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + viento, y - largo * 0.6, x + viento * 1.8, y - largo);
        g.stroke();
      }

      // Piedritas: le dan escala al patio.
      for (let i = 0; i < Math.round((W * H) / 42000) + 4; i++) {
        const x = Math.random() * W, y = Math.random() * H;
        const r = rnd(2, 5.5) * ESC;
        g.fillStyle = 'rgba(150,152,138,.2)';
        g.beginPath(); g.ellipse(x, y, r, r * 0.7, Math.random() * TAU, 0, TAU); g.fill();
        g.fillStyle = 'rgba(0,0,0,.3)';
        g.beginPath(); g.ellipse(x, y + r * 0.5, r, r * 0.35, 0, 0, TAU); g.fill();
      }

      // Cerca del patio: marca hasta dónde se puede correr.
      g.strokeStyle = 'rgba(12,22,15,.85)';
      g.lineWidth = MARGEN * 2;
      g.strokeRect(0, 0, W, H);
      g.strokeStyle = 'rgba(126,154,112,.22)';
      g.lineWidth = 2;
      g.strokeRect(MARGEN, MARGEN, W - MARGEN * 2, H - MARGEN * 2);

      // Viñeta suave: lo justo para enmarcar. Con más, el patio se vuelve
      // negro y deja de leerse dónde está cada gato.
      const vin = g.createRadialGradient(
        W / 2, H / 2, Math.min(W, H) * 0.42,
        W / 2, H / 2, Math.max(W, H) * 0.85
      );
      vin.addColorStop(0, 'rgba(0,0,0,0)');
      vin.addColorStop(1, 'rgba(0,0,0,.42)');
      g.fillStyle = vin;
      g.fillRect(0, 0, W, H);
    }
    ctx.drawImage(hierba, 0, 0, W, H);
    if (manchas) ctx.drawImage(manchas, 0, 0, W, H);
  }

  /** Jirones de niebla que cruzan el patio; pura función del tiempo. */
  function pintarNiebla(t) {
    ctx.save();
    for (const n of niebla) {
      const x = ((n.x + t * n.vx) % (W + n.r * 2)) - n.r;
      const y = n.y + Math.sin(t * 0.25 + n.x) * 14;
      // Azul frío: en verde cálido la niebla se veía parda, como una mancha.
      const g = ctx.createRadialGradient(x, y, 0, x, y, n.r);
      g.addColorStop(0, `rgba(150,200,210,${n.a})`);
      g.addColorStop(1, 'rgba(150,200,210,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, n.r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  // ── Obstáculos ─────────────────────────────────────────────────────────

  function pintarRoca(roca) {
    const { x, y, r } = roca;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.42)';
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.42, r * 1.02, r * 0.42, 0, 0, TAU); ctx.fill();

    ctx.translate(x, y);
    ctx.rotate(roca.giro);
    const g = ctx.createLinearGradient(-r, -r, r * 0.4, r);
    g.addColorStop(0, '#7b8277');
    g.addColorStop(0.55, '#5a6157');
    g.addColorStop(1, '#3b4239');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#2b312a';
    ctx.lineWidth = 2;
    // Silueta irregular: un círculo perfecto se lee como botón, no como piedra.
    ctx.beginPath();
    roca.perfil.forEach(([a, k], i) => {
      const px = Math.cos(a) * r * k;
      const py = Math.sin(a) * r * k;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,.1)';
    ctx.beginPath(); ctx.ellipse(-r * 0.28, -r * 0.33, r * 0.4, r * 0.26, -0.5, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // ── Matías ─────────────────────────────────────────────────────────────

  function pintarPug(P, t) {
    const R = P.rig;
    const herido = P.invul > 0 && Math.floor(P.invul * 16) % 2 === 0;

    const piel = herido ? '#ffffff' : '#d9a86c';
    const borde = herido ? '#ffffff' : '#8d6137';
    const oreja = herido ? '#e8e8e8' : '#4a3426';
    const hocico = herido ? '#dddddd' : '#2b2320';

    const agacho = clamp(R.agacho.v, -0.5, 1.1);
    const estira = clamp(R.estira.v, -0.6, 0.75);
    const papada = clamp(R.papada.v, -0.7, 0.7);
    const resp = Math.sin(t * 3.1) * 0.6;
    // Al correr el ciclo de marcha manda; parado, solo respira.
    const anda = P.moviendo ? 1 : 0;
    const paso = P.andar;

    ctx.save();
    ctx.translate(P.x, P.y);

    // La sombra vive en el suelo: no gira con el cuerpo.
    ctx.fillStyle = `rgba(0,0,0,${0.42 + agacho * 0.1})`;
    ctx.beginPath();
    ctx.ellipse(
      0, 15 * ESC,
      (23 + agacho * 2.5) * ESC, (9 + agacho * 1.6) * ESC,
      0, 0, TAU
    );
    ctx.fill();

    // Aura de escudo, si lleva collar antipulgas con cargas.
    if (P.escudo > 0) {
      const pulso = 0.5 + Math.sin(t * 4) * 0.5;
      ctx.strokeStyle = `rgba(88,198,232,${0.3 + pulso * 0.3})`;
      ctx.lineWidth = 2 * ESC;
      ctx.beginPath(); ctx.arc(0, 0, 30 * ESC, 0, TAU); ctx.stroke();
    }

    ctx.scale(ESC, ESC);

    // ── Torso: sigue al frente con retraso ──
    ctx.save();
    ctx.rotate(R.cuerpo.v + Math.PI / 2);
    ctx.translate(0, agacho * 2.2);
    ctx.scale(1 - estira * 0.2 + agacho * 0.07, 1 + estira * 0.26 - agacho * 0.1);

    // Cola rizada: el muelle le da el latigazo y el sobretiro.
    ctx.strokeStyle = borde; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 15);
    ctx.quadraticCurveTo(7 + R.cola.v * 5, 22 + R.cola.v * 1.5, 2 + R.cola.v * 7, 25);
    ctx.stroke();

    // Patas traseras: trotan al correr, respiran al estar quieto.
    const tras = anda ? Math.sin(paso) * 4.5 : Math.sin(t * 2.6) * 1.1;
    ctx.fillStyle = borde;
    ctx.beginPath(); ctx.ellipse(-13, 11 - tras, 6, 5, -0.35, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(13, 11 + tras, 6, 5, 0.35, 0, TAU); ctx.fill();

    // Cuerpo rechoncho.
    ctx.fillStyle = piel;
    ctx.strokeStyle = borde; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 4 + resp * 0.3, 17, 15 + resp * 0.4, 0, 0, TAU);
    ctx.fill(); ctx.stroke();

    // Pliegue del lomo: una sola línea y ya se lee el volumen.
    ctx.strokeStyle = 'rgba(0,0,0,.14)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-9, 10); ctx.quadraticCurveTo(0, 13.5, 9, 10);
    ctx.stroke();
    ctx.restore();

    // ── Cabeza y cañón: alineados al frente, no al torso ──
    ctx.save();
    ctx.rotate(P.angulo + Math.PI / 2);
    if (P.retroceso > 0) ctx.translate(0, P.retroceso * 4.6);
    ctx.translate(0, agacho * 3.2);
    ctx.scale(1 - estira * 0.14, 1 + estira * 0.2);

    // Visto desde arriba, −y es el frente. El cañón va debajo de todo y las
    // manos encima, para que se lea que lo agarra.
    ctx.save();
    ctx.translate(0, P.retroceso * 2.6);
    ctx.fillStyle = '#cfd6cc';
    ctx.strokeStyle = '#6c7a6d'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(-3.4, -45, 6.8, 19, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8d9a8d';
    ctx.beginPath(); ctx.roundRect(-5.2, -31, 10.4, 4.4, 2); ctx.fill();
    ctx.restore();

    // Cráneo redondo.
    ctx.fillStyle = piel;
    ctx.strokeStyle = borde; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -14, 15, 0, TAU); ctx.fill(); ctx.stroke();

    // Orejas: nacen en los laterales traseros del cráneo y cuelgan hacia
    // atrás. Cada una lleva su muelle, así que se abren al girar y rebotan.
    ctx.fillStyle = oreja;
    for (const [d, m] of [[-1, R.orejaI.v], [1, R.orejaD.v]]) {
      const mm = clamp(m, -1, 1);
      ctx.save();
      ctx.translate(d * 11.5, -10);
      ctx.rotate(d * mm * 0.5);
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.quadraticCurveTo(d * (11 + mm * 2.5), -4, d * 8, 9 + mm * 3);
      ctx.quadraticCurveTo(d * 1.5, 5, 0, -6);
      ctx.fill();
      ctx.restore();
    }

    // Arrugas de pug. Se marcan al concentrarse para disparar.
    ctx.strokeStyle = borde;
    ctx.lineWidth = 1.6 + P.carga * 0.8;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6.5, -12.5); ctx.quadraticCurveTo(0, -15 - P.carga, 6.5, -12.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5.5, -15.5); ctx.quadraticCurveTo(0, -18 - P.carga, 5.5, -15.5); ctx.stroke();

    // Cachetes colgantes a ambos lados del hocico.
    ctx.fillStyle = piel;
    ctx.strokeStyle = 'rgba(0,0,0,.13)'; ctx.lineWidth = 1.3;
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(d * 9, -19.5 + papada * 1.2, 6.2, 5.6 + papada * 0.8, d * 0.3, 0, TAU);
      ctx.fill(); ctx.stroke();
    }

    // Máscara negra del hocico, achatada como la de un pug de verdad.
    ctx.fillStyle = hocico;
    ctx.beginPath(); ctx.ellipse(0, -22.5, 8, 6.6 + papada * 0.5, 0, 0, TAU); ctx.fill();

    // Ojos saltones. Se entrecierran al apuntar: la anticipación también se
    // lee en la cara.
    const abre = 1 - P.carga * 0.38;
    ctx.fillStyle = '#120d0b';
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(d * 7.8, -18.5, 4.2, 4.2 * abre, 0, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#fff';
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.arc(d * 8.9, -20.2, 1.5 * abre, 0, TAU); ctx.fill();
    }

    // Nariz con su brillito, para que no se funda con la máscara.
    ctx.fillStyle = '#0d0a09';
    ctx.beginPath(); ctx.ellipse(0, -25, 3.4, 2.6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.ellipse(-1.1, -25.9, 1.1, 0.8, -0.4, 0, TAU); ctx.fill();

    // Lengüita: asoma por delante de la máscara. Jadea más al correr.
    ctx.fillStyle = '#e8718a';
    ctx.beginPath();
    ctx.ellipse(0, -30.4 + Math.sin(t * (anda ? 11 : 7)) * 0.6 + papada * 0.6, 2.8, 3.4, 0, 0, TAU);
    ctx.fill();

    // Manitas agarrando el cañón, por encima de todo.
    const vaiven = anda ? Math.sin(paso) * 3.2 : Math.sin(t * 6) * 1.2;
    ctx.fillStyle = piel;
    ctx.strokeStyle = borde; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(-8.6, -30 + vaiven, 5.6, 4.6, -0.35, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(8.6, -30 - vaiven, 5.6, 4.6, 0.35, 0, TAU); ctx.fill(); ctx.stroke();

    const fulgor = clamp(1 - P.desdeDisparo / 130, 0, 1);
    if (fulgor > 0) {
      const g = ctx.createRadialGradient(0, -46, 0, 0, -46, 13 * fulgor);
      g.addColorStop(0, `rgba(255,217,138,${0.85 * fulgor})`);
      g.addColorStop(1, 'rgba(255,217,138,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -46, 13 * fulgor, 0, TAU); ctx.fill();
    }

    ctx.restore();
    ctx.restore();
  }

  /** Fogonazo que ilumina el pasto delante del cañón. */
  function pintarFogonazo(P) {
    const f = clamp(1 - P.desdeDisparo / 110, 0, 1);
    if (f <= 0) return;
    const a = P.angulo;
    const alcance = 150 * ESC * f;
    const mx = P.x + Math.cos(a) * 44 * ESC;
    const my = P.y + Math.sin(a) * 44 * ESC;

    // Elipse estirada en el eje del disparo, no un sector circular: un cono
    // recortado deja aristas rectas y parece el haz de una linterna.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(mx, my);
    ctx.rotate(a);
    ctx.translate(alcance * 0.28, 0);
    ctx.scale(1, 0.62);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, alcance * 0.7);
    g.addColorStop(0, `rgba(255,214,140,${0.26 * f})`);
    g.addColorStop(0.4, `rgba(255,186,96,${0.1 * f})`);
    g.addColorStop(1, 'rgba(255,186,96,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, alcance * 0.7, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // ── Gatos ──────────────────────────────────────────────────────────────

  /**
   * Cuerpo del gato zombi. Asume que la transformación ya está puesta
   * (trasladada, rotada y escalada a unidades de 16 px de radio).
   * La comparten los gatos vivos y los restos.
   */
  function cuerpoGato(g, t, { cuerpo, prof, ciclo, cabeza = 0, muerto = false }) {
    // ── Patas: trote diagonal. Delantera izq. va con trasera der. ──
    // Las zarpas caen FUERA de la silueta del torso (rx 13): si se apoyan
    // más adentro el cuerpo las tapa y el ciclo de marcha no se ve.
    ctx.strokeStyle = prof;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const patas = [
      [-9, -2, 0],
      [9, -2, Math.PI],
      [-9, 9, Math.PI],
      [9, 9, 0],
    ];
    const tranco = TIPOS[g.tipo].zancada;
    for (const [px, py, desfase] of patas) {
      const p = ciclo + desfase;
      const lado = Math.sign(px);
      const avance = muerto ? 0 : Math.cos(p) * 4.2 * tranco;
      // Al levantar, la zarpa se recoge hacia el cuerpo además de subir.
      const levanta = muerto ? 0 : Math.max(0, Math.sin(p));
      const fx = lado * (15.5 - levanta * 1.6);
      const fy = py - avance;
      ctx.beginPath();
      ctx.moveTo(px * 0.8, py);
      ctx.lineTo(fx, fy);
      ctx.stroke();
      // Zarpa algo más clara que la pata: si no, se funde con el contorno.
      ctx.fillStyle = cuerpo;
      ctx.strokeStyle = prof;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(fx, fy - levanta * 2.2, 3, 2.4, lado * 0.3, 0, TAU);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = prof;
      ctx.lineWidth = 3;
    }

    // ── Cola: látigo en dos tramos, se retrasa respecto al cuerpo ──
    const colaA = muerto ? 0.6 : Math.sin(ciclo * 0.62) * 7;
    const colaB = muerto ? 0.3 : Math.sin(ciclo * 0.62 - 0.9) * 9;
    ctx.strokeStyle = prof; ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(0, 13);
    ctx.quadraticCurveTo(8 + colaA, 19, 13 + colaB, 11);
    ctx.stroke();

    // ── Torso ──
    ctx.fillStyle = cuerpo;
    ctx.strokeStyle = prof; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(0, 4, 13, 12, 0, 0, TAU); ctx.fill(); ctx.stroke();

    // Calvas necróticas.
    ctx.fillStyle = prof;
    ctx.beginPath(); ctx.ellipse(-7, 1, 3.6, 2.6, 0.5, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6, 7, 2.6, 3.4, -0.4, 0, TAU); ctx.fill();

    // Costillas al aire.
    ctx.strokeStyle = 'rgba(240,240,225,.4)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-4, 8); ctx.lineTo(4, 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, 11); ctx.lineTo(3, 11); ctx.stroke();

    // ── Cabeza: articulada, se queda atrás al virar ──
    ctx.save();
    ctx.translate(0, -4);
    ctx.rotate(cabeza);
    ctx.translate(0, 4);

    ctx.fillStyle = cuerpo; ctx.strokeStyle = prof; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, -10, 12, 0, TAU); ctx.fill(); ctx.stroke();

    // Una oreja entera y otra mordida.
    ctx.fillStyle = prof;
    ctx.beginPath(); ctx.moveTo(-10, -17); ctx.lineTo(-6, -27); ctx.lineTo(-1.5, -17); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(10, -17); ctx.lineTo(7, -24); ctx.lineTo(4, -22); ctx.lineTo(2, -17); ctx.closePath(); ctx.fill();

    if (muerto) {
      // Ojos apagados: dos cruces. Se lee al instante que ya no viene.
      ctx.strokeStyle = 'rgba(20,8,6,.85)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      for (const ox of [-4.8, 4.8]) {
        ctx.beginPath(); ctx.moveTo(ox - 2.4, -13.4); ctx.lineTo(ox + 2.4, -8.6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ox + 2.4, -13.4); ctx.lineTo(ox - 2.4, -8.6); ctx.stroke();
      }
    } else {
      const brillo = 0.65 + Math.sin(t * 5 + ciclo) * 0.35;
      for (const ox of [-4.8, 4.8]) {
        const gr = ctx.createRadialGradient(ox, -11, 0, ox, -11, 7);
        gr.addColorStop(0, `rgba(255,59,47,${brillo})`);
        gr.addColorStop(1, 'rgba(255,59,47,0)');
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.arc(ox, -11, 7, 0, TAU); ctx.fill();
        ctx.fillStyle = `rgba(255,120,90,${brillo})`;
        ctx.beginPath(); ctx.arc(ox, -11, 3.1, 0, TAU); ctx.fill();
        ctx.fillStyle = '#1a0603';
        ctx.beginPath(); ctx.ellipse(ox, -11, 0.9, 2.6, 0, 0, TAU); ctx.fill();
      }
    }

    // Hocico y colmillos.
    ctx.fillStyle = prof;
    ctx.beginPath(); ctx.ellipse(0, -5, 5.4, 4.2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f4f1e2';
    ctx.beginPath(); ctx.moveTo(-3, -4); ctx.lineTo(-1.9, 0.4); ctx.lineTo(-0.8, -4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0.8, -4); ctx.lineTo(1.9, 0.4); ctx.lineTo(3, -4); ctx.closePath(); ctx.fill();

    ctx.strokeStyle = 'rgba(240,240,225,.35)'; ctx.lineWidth = 0.8;
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(d * 4, -5); ctx.lineTo(d * 11, -7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(d * 4, -4); ctx.lineTo(d * 11, -3); ctx.stroke();
    }

    if (g.tipo === 'jefe') {
      ctx.fillStyle = '#ffc14d';
      ctx.beginPath();
      ctx.moveTo(-9, -22); ctx.lineTo(-6, -30); ctx.lineTo(-3, -24);
      ctx.lineTo(0, -32); ctx.lineTo(3, -24); ctx.lineTo(6, -30); ctx.lineTo(9, -22);
      ctx.closePath(); ctx.fill();
    }

    // Los escupidores llevan un buche hinchado que se nota al cargar.
    if (g.tipo === 'tirador' && !muerto) {
      const carga = clamp(g.cargando || 0, 0, 1);
      ctx.fillStyle = `rgba(190,228,110,${0.45 + carga * 0.5})`;
      ctx.beginPath(); ctx.ellipse(0, -2, 4 + carga * 3, 3.4 + carga * 2.6, 0, 0, TAU); ctx.fill();
    }

    ctx.restore();
  }

  function pintarGato(g, t) {
    const T = TIPOS[g.tipo];
    const herido = g.golpe > 0;

    // Ciclo de marcha: `alto` es 1 con el cuerpo arriba y 0 al tocar suelo.
    const alto = Math.abs(Math.sin(g.paso));
    const bajo = 1 - alto;
    const brinco = alto * (g.tipo === 'tanque' || g.tipo === 'jefe' ? 1.4 : 2.8) * ESC;
    // Squash al aterrizar y stretch en lo alto del brinco: peso, no flotación.
    const ap = clamp(g.aplaste.v, -0.8, 0.5);
    const sx = 1 + bajo * 0.11 - alto * 0.05 - ap * 0.22;
    const sy = 1 - bajo * 0.13 + alto * 0.07 + ap * 0.26;

    ctx.save();
    ctx.translate(g.x, g.y - brinco);

    // La sombra se queda pegada al suelo y encoge cuando el gato sube.
    ctx.fillStyle = `rgba(0,0,0,${0.44 - alto * 0.12})`;
    ctx.beginPath();
    ctx.ellipse(
      0, g.r * 0.72 + brinco,
      g.r * (0.98 - alto * 0.1), g.r * (0.34 - alto * 0.05),
      0, 0, TAU
    );
    ctx.fill();

    ctx.rotate(g.angulo - Math.PI / 2 + g.giro.v * 0.35);
    const s = g.r / 16;
    ctx.scale(s * sx, s * sy);

    cuerpoGato(g, t, {
      cuerpo: herido ? '#ffffff' : T.cuerpo,
      prof: herido ? '#dddddd' : T.prof,
      ciclo: g.paso,
      cabeza: g.cabeza.v,
    });

    ctx.restore();

    if (g.hp < g.hpMax) {
      const an = g.r * 2.1;
      const al = g.tipo === 'jefe' ? 6 : 4;
      const bx = g.x - an / 2;
      const by = g.y - g.r - brinco - 13;
      ctx.fillStyle = 'rgba(0,0,0,.65)';
      ctx.fillRect(bx - 1, by - 1, an + 2, al + 2);
      const f = g.hp / g.hpMax;
      ctx.fillStyle = f > 0.5 ? '#7ddc5c' : f > 0.25 ? '#ffc14d' : '#e4443a';
      ctx.fillRect(bx, by, an * f, al);
    }
  }

  /** Un gato abatido: sale despedido, rueda, rebota y se apaga. */
  function pintarResto(c, t) {
    const T = TIPOS[c.tipo];
    const p = c.vida / c.total;
    const alfa = clamp(p * 2.6, 0, 1); // opaco casi todo el rato, se va al final
    const altura = c.alto * ESC * 2.2;
    const ap = clamp(c.aplaste.v, -0.9, 0.4);

    ctx.save();
    ctx.globalAlpha = alfa;

    ctx.fillStyle = `rgba(0,0,0,${0.4 * alfa})`;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + c.r * 0.72, c.r * 0.8, c.r * 0.3, 0, 0, TAU);
    ctx.fill();

    ctx.translate(c.x, c.y - altura);
    ctx.rotate(c.rot - Math.PI / 2);
    const s = c.r / 16;
    // Tumbado: achatado en el eje largo y más ancho, como cuerpo desplomado.
    ctx.scale(s * (1.1 - ap * 0.25), s * (0.82 + ap * 0.3));

    // Se va apagando a gris verdoso en vez de desaparecer de golpe.
    const apagado = 1 - p;
    cuerpoGato(c, t, {
      cuerpo: mezclar(T.cuerpo, '#2a3328', apagado * 0.65),
      prof: mezclar(T.prof, '#1b211a', apagado * 0.65),
      ciclo: c.paso,
      muerto: true,
    });

    ctx.restore();
  }

  // ── Proyectiles ────────────────────────────────────────────────────────

  function pintarHueso(h) {
    const vel = Math.hypot(h.vx, h.vy);
    const ang = Math.atan2(h.vy, h.vx);

    // Estela: un trazo alargado detrás, en el eje de la velocidad.
    if (vel > 1) {
      const largo = Math.min(34, vel * 0.055) * ESC;
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.rotate(ang);
      const g = ctx.createLinearGradient(-largo, 0, 0, 0);
      g.addColorStop(0, 'rgba(242,236,224,0)');
      g.addColorStop(1, 'rgba(242,236,224,.38)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-largo, 0);
      ctx.lineTo(0, -2.6 * ESC);
      ctx.lineTo(0, 2.6 * ESC);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(h.giro);
    ctx.scale(ESC, ESC);
    ctx.fillStyle = '#f2ece0';
    ctx.strokeStyle = '#b9b19f';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(-5.5, -2, 11, 4, 2); ctx.fill(); ctx.stroke();
    for (const sx of [-5.5, 5.5]) {
      for (const sy of [-2.4, 2.4]) {
        ctx.beginPath(); ctx.arc(sx, sy, 2.5, 0, TAU); ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();
  }

  /** Escupitajo enemigo. Va en verde ácido para no confundirlo con un hueso. */
  function pintarBala(b, t) {
    ctx.save();
    ctx.translate(b.x, b.y);
    const r = b.r;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.6);
    g.addColorStop(0, 'rgba(190,255,110,.5)');
    g.addColorStop(1, 'rgba(190,255,110,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r * 2.6, 0, TAU); ctx.fill();

    ctx.rotate(Math.atan2(b.vy, b.vx));
    ctx.fillStyle = '#bdf06a';
    ctx.strokeStyle = '#5d8a22';
    ctx.lineWidth = 1.2;
    // Gota, no círculo: así se ve hacia dónde va.
    ctx.beginPath();
    ctx.moveTo(r * 1.5, 0);
    ctx.quadraticCurveTo(0, r, -r * 1.8, 0);
    ctx.quadraticCurveTo(0, -r, r * 1.5, 0);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.beginPath(); ctx.ellipse(r * 0.2, -r * 0.3, r * 0.3, r * 0.2, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // ── Botines y avisos ───────────────────────────────────────────────────

  function pintarBotin(b, t) {
    const flota = Math.sin(t * 3.5 + b.giro) * 3;
    if (b.vida < 3 && Math.floor(b.vida * 7) % 2 === 0) return; // parpadea al caducar

    ctx.save();
    ctx.translate(b.x, b.y + flota);
    ctx.scale(ESC, ESC);

    const color = '#ff7b6b';
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 19);
    g.addColorStop(0, color + '66');
    g.addColorStop(1, color + '00');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 19, 0, TAU); ctx.fill();

    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(0,0,0,.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(-9, -1, -6, -9, 0, -4.5);
    ctx.bezierCurveTo(6, -9, 9, -1, 0, 6);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function pintarAvisos(E) {
    const cx = W / 2;
    E.avisos.forEach((a, i) => {
      const p = a.vida / a.total;
      ctx.save();
      ctx.globalAlpha = Math.min(1, p * 2.4);
      ctx.font = `${Math.max(11, Math.min(17, W / 34))}px "Press Start 2P", ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(0,0,0,.8)';
      ctx.fillStyle = a.color;
      const y = H * 0.28 - (1 - p) * 26 + i * 26;
      ctx.strokeText(a.texto, cx, y);
      ctx.fillText(a.texto, cx, y);
      ctx.restore();
    });
  }

  /** Joystick flotante: anillo donde se tocó y pomo donde está el dedo. */
  function pintarJoystick(j) {
    if (!j || !j.activo) return;
    // El mando es una referencia para el pulgar, no un elemento de la escena:
    // relleno casi inexistente y aro fino, o tapa medio campo. Ya pasó una vez.
    const R = j.radio * 0.78;
    ctx.save();
    ctx.fillStyle = '#f2ece0';
    ctx.strokeStyle = '#f2ece0';

    ctx.globalAlpha = 0.07;
    ctx.beginPath(); ctx.arc(j.ox, j.oy, R, 0, TAU); ctx.fill();

    ctx.globalAlpha = 0.3;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(j.ox, j.oy, R, 0, TAU); ctx.stroke();

    // Estela entre el centro y el pulgar: enseña hacia dónde va Matías.
    const px = j.ox + j.dx * R;
    const py = j.oy + j.dy * R;
    if (j.dx || j.dy) {
      ctx.globalAlpha = 0.18;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(j.ox, j.oy);
      ctx.lineTo(px, py);
      ctx.stroke();
    }

    ctx.globalAlpha = 0.42;
    ctx.beginPath(); ctx.arc(px, py, R * 0.3, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(px, py, R * 0.3, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  // ── Escena completa ────────────────────────────────────────────────────

  function pintar(E, t, ui) {
    ctx.save();
    if (E && E.sacudida > 0) {
      const s = E.sacudida * 7;
      ctx.translate(rnd(-s, s), rnd(-s, s));
    }
    fondo();
    if (!E) { pintarNiebla(t); ctx.restore(); return; }

    for (const c of E.restos) pintarResto(c, t);
    for (const b of E.botines) pintarBotin(b, t);
    for (const r of E.rocas) pintarRoca(r);
    pintarFogonazo(E.pug);
    for (const g of E.enemigos) pintarGato(g, t);
    for (const b of E.balas) pintarBala(b, t);
    for (const h of E.huesos) pintarHueso(h);
    pintarPug(E.pug, t);
    for (const p of E.chispas) {
      ctx.save();
      ctx.globalAlpha = clamp(p.vida / p.total, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
      ctx.restore();
    }
    pintarNiebla(t);
    pintarJoystick(ui?.joystick);
    pintarAvisos(E);
    ctx.restore();
  }

  return { medir, pintar, mancharSuelo, envejecerManchas, limpiarManchas };
}
