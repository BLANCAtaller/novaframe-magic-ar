/**
 * Motor de "Matías contra los gatos zombi".
 *
 * Es JavaScript puro sobre <canvas>: no sabe nada de React ni de Next.js.
 * El componente que lo monta le pasa el canvas y recibe el estado del HUD
 * por callback. Así el mismo motor sirve para la página de Next.js y para
 * la versión publicada como artifact.
 *
 * Ver docs/JUEGO_MATIAS.md para el diseño, el balance y la hoja de ruta.
 */

// ─────────────────────────── Constantes de diseño ───────────────────────────

export const VIDAS_MAX = 5;
export const CLAVE_RECORD = 'matias.record.v1';

/** Cadencia base de disparo en ms. La mejora "Ráfaga" la multiplica por 0.45. */
const CADENCIA = 400;
/** Velocidad del hueso en px/s (antes de escalar por tamaño de pantalla). */
const VEL_HUESO = 460;
/** Radio de colisión de Matías, sin escalar. */
const RADIO_PUG = 21;
/** Cuánto dura la puntería manual tras el último movimiento del puntero. */
const MANUAL_MS = 1300;

/** Tipos de gato zombi. `hp` escala con la oleada; `r` y `vel` con la pantalla. */
export const TIPOS = {
  comun: { r: 16, vel: 46, hp: 3, puntos: 10, cuerpo: '#6b9e4a', prof: '#3c5f2b' },
  veloz: { r: 13, vel: 104, hp: 2, puntos: 18, cuerpo: '#8fc25f', prof: '#4d7232' },
  gordo: { r: 25, vel: 26, hp: 11, puntos: 32, cuerpo: '#587f3d', prof: '#2e4a22' },
  jefe: { r: 40, vel: 24, hp: 68, puntos: 150, cuerpo: '#7d5ba6', prof: '#3f2a58' },
};

/** Mejoras que sueltan los gatos al morir. `dura` 0 = efecto instantáneo. */
export const MEJORAS = {
  croqueta: { color: '#ff7b6b', etiqueta: 'Croqueta', dura: 0 },
  hueso: { color: '#f2ece0', etiqueta: 'Ráfaga', dura: 9000 },
  pelota: { color: '#58c6e8', etiqueta: 'Triple', dura: 9000 },
};

// ─────────────────────────────── Utilidades ─────────────────────────────────

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function leerRecord() {
  try {
    return parseInt(window.localStorage.getItem(CLAVE_RECORD) || '0', 10) || 0;
  } catch {
    return 0;
  }
}

function guardarRecord(valor) {
  try {
    window.localStorage.setItem(CLAVE_RECORD, String(valor));
  } catch {
    /* modo privado o almacenamiento bloqueado: el récord solo vive esta sesión */
  }
}

// ──────────────────────────────── El motor ──────────────────────────────────

/**
 * @param {HTMLCanvasElement} lienzo  Debe estar posicionado en absoluto dentro
 *   de `contenedor`, para que cambiar sus atributos width/height no realimente
 *   el layout. Si el canvas se mide a sí mismo mientras define la altura de su
 *   padre, el mundo se queda con la altura inicial y el fondo no cubre todo.
 * @param {{ onEstado?: (e: object) => void, contenedor?: HTMLElement }} opciones
 * @returns {{ empezar: () => void, alternarPausa: () => void, destruir: () => void, fase: () => string }}
 */
export function crearJuego(lienzo, { onEstado, contenedor } = {}) {
  const ctx = lienzo.getContext('2d');
  if (!ctx) throw new Error('No se pudo obtener el contexto 2D del canvas');

  const caja = contenedor || lienzo.parentElement || lienzo;

  let W = 800;
  let H = 600;
  let dpr = 1;
  let ESC = 1;
  let hierba = null;
  let rafId = 0;
  let vivo = true;

  let E = null;
  let fase = 'inicio'; // inicio | jugando | pausa | fin
  let record = leerRecord();

  const puntero = { x: 0, y: 0, activo: false, ultimo: 0 };

  const baseX = () => W / 2;
  const baseY = () => H - Math.min(104, H * 0.17);
  const rPug = () => RADIO_PUG * ESC;
  const apuntandoAMano = () =>
    puntero.activo && performance.now() - puntero.ultimo < MANUAL_MS;

  function notificar() {
    onEstado?.({
      fase,
      record,
      puntos: E ? E.puntos : 0,
      oleada: E ? E.oleada : 1,
      vidas: E ? E.vidas : VIDAS_MAX,
      efectos: E ? { ...E.efectos } : { hueso: 0, pelota: 0 },
    });
  }

  // ── Dimensionado ──────────────────────────────────────────────────────────

  function medir() {
    const r = caja.getBoundingClientRect();
    W = Math.max(280, Math.round(r.width));
    H = Math.max(320, Math.round(r.height));
    // Los personajes crecen con el patio: en un monitor grande se verían diminutos.
    ESC = clamp(Math.min(W, H) / 470, 0.95, 1.75);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    lienzo.width = Math.round(W * dpr);
    lienzo.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    hierba = null; // obliga a repintar el fondo cacheado
  }

  const observador = new ResizeObserver(medir);
  observador.observe(caja);

  // ── Ciclo de vida de la partida ───────────────────────────────────────────

  function nuevaPartida() {
    E = {
      gatos: [], huesos: [], chispas: [], botines: [], avisos: [],
      puntos: 0, vidas: VIDAS_MAX, oleada: 0,
      porSalir: 0, intervalo: 1500, desdeSpawn: 0,
      desdeDisparo: 0, descanso: 2600,
      combo: 0, comboReloj: 0,
      angulo: -Math.PI / 2, retroceso: 0, parpadeo: 0,
      sacudida: 0, reloj: 0,
      efectos: { hueso: 0, pelota: 0 },
    };
  }

  function empezar() {
    nuevaPartida();
    fase = 'jugando';
    siguienteOleada();
    E.descanso = 2600;
    notificar();
  }

  function alternarPausa() {
    if (fase === 'jugando') fase = 'pausa';
    else if (fase === 'pausa') fase = 'jugando';
    else return;
    notificar();
  }

  function terminar() {
    fase = 'fin';
    if (E.puntos > record) {
      record = E.puntos;
      guardarRecord(record);
    }
    notificar();
  }

  // ── Oleadas ───────────────────────────────────────────────────────────────

  function siguienteOleada() {
    E.oleada++;
    const n = E.oleada;
    E.porSalir = 5 + Math.round(n * 2.6);
    E.intervalo = Math.max(380, 1500 - n * 85);
    if (n % 5 === 0) {
      E.porSalir += 1;
      aviso('¡GATO JEFE!', '#c79bf0');
    } else {
      aviso('OLEADA ' + n, '#ffc14d');
    }
    notificar();
  }

  function tipoParaOleada() {
    const n = E.oleada;
    if (n % 5 === 0 && E.porSalir === 1) return 'jefe';
    const d = Math.random();
    if (n >= 6 && d < 0.18) return 'gordo';
    if (n >= 3 && d < 0.45) return 'veloz';
    return 'comun';
  }

  function soltarGato() {
    const tipo = tipoParaOleada();
    const t = TIPOS[tipo];
    const lado = Math.floor(Math.random() * 4);
    const m = t.r * ESC + 26;
    let x, y;
    if (lado === 0) { x = rnd(0, W); y = -m; }
    else if (lado === 1) { x = W + m; y = rnd(0, H); }
    else if (lado === 2) { x = rnd(0, W); y = H + m; }
    else { x = -m; y = rnd(0, H); }

    const escala = 1 + (E.oleada - 1) * 0.16;
    const hp = Math.round(
      t.hp * (tipo === 'jefe' ? 1 + (E.oleada / 5 - 1) * 0.5 : escala)
    );
    E.gatos.push({
      tipo, x, y,
      r: t.r * ESC,
      vel: t.vel * ESC * (tipo === 'jefe' ? 1 : 1 + (E.oleada - 1) * 0.02),
      hp, hpMax: hp, angulo: 0, paso: Math.random() * 10, golpe: 0,
    });
  }

  // ── Efectos visuales ──────────────────────────────────────────────────────

  function chispas(x, y, color, n, fuerza = 150) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = rnd(fuerza * 0.3, fuerza);
      E.chispas.push({
        x, y,
        vx: Math.cos(a) * v * ESC, vy: Math.sin(a) * v * ESC,
        r: rnd(1.6, 4.2) * ESC, color,
        vida: rnd(0.3, 0.75), total: 0.75,
      });
    }
  }

  function aviso(texto, color) {
    E.avisos.push({ texto, color, vida: 1.7, total: 1.7 });
  }

  // ── Disparo ───────────────────────────────────────────────────────────────

  function disparar() {
    const bx = baseX(), by = baseY();
    const a = E.angulo;
    const salida = rPug() + 6 * ESC;
    const angulos = E.efectos.pelota > 0 ? [a - 0.26, a, a + 0.26] : [a];
    for (const ang of angulos) {
      E.huesos.push({
        x: bx + Math.cos(ang) * salida,
        y: by + Math.sin(ang) * salida,
        vx: Math.cos(ang) * VEL_HUESO * ESC,
        vy: Math.sin(ang) * VEL_HUESO * ESC,
        giro: Math.random() * Math.PI,
        dano: 1,
      });
    }
    E.retroceso = 1;
    chispas(bx + Math.cos(a) * salida, by + Math.sin(a) * salida, '#ffd98a', 3, 90);
  }

  // ── Simulación ────────────────────────────────────────────────────────────

  function avanzar(dt) {
    E.reloj += dt;
    E.retroceso = Math.max(0, E.retroceso - dt * 7);
    E.parpadeo = Math.max(0, E.parpadeo - dt);
    E.sacudida = Math.max(0, E.sacudida - dt * 2.6);
    for (const k in E.efectos) E.efectos[k] = Math.max(0, E.efectos[k] - dt * 1000);

    if (E.porSalir <= 0 && E.gatos.length === 0) {
      E.descanso -= dt * 1000;
      if (E.descanso <= 0) { siguienteOleada(); E.descanso = 2600; }
    } else if (E.porSalir > 0) {
      E.desdeSpawn += dt * 1000;
      if (E.desdeSpawn >= E.intervalo) { E.desdeSpawn = 0; soltarGato(); E.porSalir--; }
    }

    const bx = baseX(), by = baseY();

    // Puntería: el gato más cercano, salvo que el jugador esté apuntando a mano.
    let objetivo = null;
    let mejor = Infinity;
    for (const g of E.gatos) {
      const d = Math.hypot(g.x - bx, g.y - by);
      if (d < mejor) { mejor = d; objetivo = g; }
    }
    const manual = apuntandoAMano();
    let deseado = E.angulo;
    if (manual) deseado = Math.atan2(puntero.y - by, puntero.x - bx);
    else if (objetivo) deseado = Math.atan2(objetivo.y - by, objetivo.x - bx);

    let giro = deseado - E.angulo;
    while (giro > Math.PI) giro -= Math.PI * 2;
    while (giro < -Math.PI) giro += Math.PI * 2;
    E.angulo += giro * Math.min(1, dt * 14);

    E.desdeDisparo += dt * 1000;
    const cadencia = E.efectos.hueso > 0 ? CADENCIA * 0.45 : CADENCIA;
    if (E.desdeDisparo >= cadencia && (objetivo || manual)) {
      E.desdeDisparo = 0;
      disparar();
    }

    for (let i = E.huesos.length - 1; i >= 0; i--) {
      const h = E.huesos[i];
      h.x += h.vx * dt; h.y += h.vy * dt; h.giro += dt * 13;
      if (h.x < -40 || h.x > W + 40 || h.y < -40 || h.y > H + 40) E.huesos.splice(i, 1);
    }

    for (const g of E.gatos) {
      const dx = bx - g.x, dy = by - g.y;
      const d = Math.hypot(dx, dy) || 1;
      g.angulo = Math.atan2(dy, dx);
      g.x += (dx / d) * g.vel * dt;
      g.y += (dy / d) * g.vel * dt;
      g.paso += dt * (g.vel / 12);
      g.golpe = Math.max(0, g.golpe - dt * 5);
    }

    let cambioHud = false;

    // Huesos contra gatos
    for (let i = E.huesos.length - 1; i >= 0; i--) {
      const h = E.huesos[i];
      for (let j = E.gatos.length - 1; j >= 0; j--) {
        const g = E.gatos[j];
        if (Math.hypot(h.x - g.x, h.y - g.y) > g.r + 5 * ESC) continue;
        E.huesos.splice(i, 1);
        g.hp -= h.dano;
        g.golpe = 1;
        chispas(h.x, h.y, TIPOS[g.tipo].cuerpo, 5, 130);
        if (g.hp <= 0) {
          E.gatos.splice(j, 1);
          E.combo++;
          E.comboReloj = 2.2;
          const mult = 1 + Math.floor(E.combo / 5) * 0.5;
          E.puntos += Math.round(TIPOS[g.tipo].puntos * mult);
          cambioHud = true;
          chispas(g.x, g.y, TIPOS[g.tipo].prof,
            g.tipo === 'jefe' ? 44 : 16, g.tipo === 'jefe' ? 320 : 190);
          if (g.tipo === 'jefe') { E.sacudida = 1; aviso('¡JEFE ABATIDO!', '#c79bf0'); }
          const umbral = g.tipo === 'jefe' ? 1 : g.tipo === 'gordo' ? 0.26 : 0.075;
          if (Math.random() < umbral) {
            const pool = E.vidas < VIDAS_MAX
              ? ['croqueta', 'hueso', 'pelota']
              : ['hueso', 'pelota'];
            E.botines.push({
              x: g.x, y: g.y,
              clase: pool[Math.floor(Math.random() * pool.length)],
              vida: 11, giro: 0,
            });
          }
        }
        break;
      }
    }

    if (E.comboReloj > 0) {
      E.comboReloj -= dt;
      if (E.comboReloj <= 0) E.combo = 0;
    }

    // Botines
    for (let i = E.botines.length - 1; i >= 0; i--) {
      const b = E.botines[i];
      b.vida -= dt;
      b.giro += dt * 2.4;
      if (b.vida <= 0) { E.botines.splice(i, 1); continue; }
      if (Math.hypot(b.x - bx, b.y - by) < rPug() + 24 * ESC) {
        E.botines.splice(i, 1);
        const m = MEJORAS[b.clase];
        if (b.clase === 'croqueta') E.vidas = Math.min(VIDAS_MAX, E.vidas + 1);
        else E.efectos[b.clase] = m.dura;
        cambioHud = true;
        aviso(m.etiqueta.toUpperCase(), m.color);
        chispas(bx, by, m.color, 14, 170);
      }
    }

    // Gatos contra Matías
    for (let i = E.gatos.length - 1; i >= 0; i--) {
      const g = E.gatos[i];
      if (Math.hypot(g.x - bx, g.y - by) > g.r + rPug() - 4 * ESC) continue;
      E.gatos.splice(i, 1);
      E.combo = 0;
      E.vidas -= g.tipo === 'jefe' ? 2 : 1;
      E.parpadeo = 0.9;
      E.sacudida = 1;
      cambioHud = true;
      chispas(bx, by, '#e4443a', 20, 220);
      if (E.vidas <= 0) { terminar(); return; }
    }

    for (let i = E.chispas.length - 1; i >= 0; i--) {
      const p = E.chispas[i];
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.94; p.vy *= 0.94;
      p.vida -= dt;
      if (p.vida <= 0) E.chispas.splice(i, 1);
    }
    for (let i = E.avisos.length - 1; i >= 0; i--) {
      E.avisos[i].vida -= dt;
      if (E.avisos[i].vida <= 0) E.avisos.splice(i, 1);
    }

    if (cambioHud) notificar();
  }

  // ── Dibujo ────────────────────────────────────────────────────────────────

  function fondo() {
    if (!hierba) {
      hierba = document.createElement('canvas');
      hierba.width = Math.round(W * dpr);
      hierba.height = Math.round(H * dpr);
      const g = hierba.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);

      const lin = g.createLinearGradient(0, 0, 0, H);
      lin.addColorStop(0, '#0a120e');
      lin.addColorStop(1, '#18291e');
      g.fillStyle = lin;
      g.fillRect(0, 0, W, H);

      g.strokeStyle = 'rgba(120,180,130,.045)';
      g.lineWidth = 1;
      for (let x = 0; x <= W; x += 46) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, H); g.stroke(); }
      for (let y = 0; y <= H; y += 46) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); g.stroke(); }

      for (let i = 0; i < Math.round((W * H) / 2600); i++) {
        const x = Math.random() * W, y = Math.random() * H;
        g.strokeStyle = `rgba(${(90 + Math.random() * 50) | 0},${(140 + Math.random() * 60) | 0},90,.14)`;
        g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-2.5, 2.5), y - rnd(3, 7)); g.stroke();
      }

      const vin = g.createRadialGradient(
        W / 2, H / 2, Math.min(W, H) * 0.3,
        W / 2, H / 2, Math.max(W, H) * 0.78
      );
      vin.addColorStop(0, 'rgba(0,0,0,0)');
      vin.addColorStop(1, 'rgba(0,0,0,.6)');
      g.fillStyle = vin;
      g.fillRect(0, 0, W, H);
    }
    ctx.drawImage(hierba, 0, 0, W, H);
  }

  function pintarBase(t) {
    const bx = baseX(), by = baseY();
    const pulso = 0.5 + Math.sin(t * 2.2) * 0.5;
    const r = (56 + pulso * 4) * ESC;
    const g = ctx.createRadialGradient(bx, by, 6, bx, by, r);
    g.addColorStop(0, 'rgba(255,193,77,.13)');
    g.addColorStop(1, 'rgba(255,193,77,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(255,193,77,${0.16 + pulso * 0.1})`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([7, 9]);
    ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }

  function pintarMatias(t) {
    const bx = baseX(), by = baseY();
    const herido = E.parpadeo > 0 && Math.floor(E.parpadeo * 14) % 2 === 0;

    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(ESC, ESC);

    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.beginPath(); ctx.ellipse(0, 15, 23, 9, 0, 0, Math.PI * 2); ctx.fill();

    ctx.rotate(E.angulo + Math.PI / 2);
    if (E.retroceso > 0) ctx.translate(0, E.retroceso * 3);

    const piel = herido ? '#ffffff' : '#d9a86c';
    const borde = herido ? '#ffffff' : '#8d6137';
    const resp = Math.sin(t * 3.4) * 0.7;

    // cola rizada
    ctx.strokeStyle = borde; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 15);
    ctx.quadraticCurveTo(9 + Math.sin(t * 5) * 2.5, 21, 3, 25);
    ctx.stroke();

    ctx.fillStyle = borde;
    ctx.beginPath(); ctx.ellipse(-13, 11, 6, 5, -0.35, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(13, 11, 6, 5, 0.35, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = piel;
    ctx.strokeStyle = borde; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 4 + resp * 0.3, 17, 15 + resp * 0.4, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    const vaiven = Math.sin(t * 6) * 2;
    ctx.fillStyle = piel;
    ctx.beginPath(); ctx.ellipse(-14, -2 + vaiven, 6.5, 5, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(14, -2 - vaiven, 6.5, 5, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.beginPath(); ctx.arc(0, -13, 15, 0, Math.PI * 2);
    ctx.fillStyle = piel; ctx.fill(); ctx.stroke();

    // orejas caídas de pug
    ctx.fillStyle = herido ? '#e8e8e8' : '#4a3426';
    ctx.beginPath(); ctx.moveTo(-12, -22); ctx.quadraticCurveTo(-19, -20, -16, -10); ctx.quadraticCurveTo(-12, -14, -11, -20); ctx.fill();
    ctx.beginPath(); ctx.moveTo(12, -22); ctx.quadraticCurveTo(19, -20, 16, -10); ctx.quadraticCurveTo(12, -14, 11, -20); ctx.fill();

    // máscara oscura del hocico
    ctx.fillStyle = herido ? '#dddddd' : '#2b2320';
    ctx.beginPath(); ctx.ellipse(0, -9, 9.5, 7.5, 0, 0, Math.PI * 2); ctx.fill();

    // arrugas de la frente
    ctx.strokeStyle = borde; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-6, -21); ctx.quadraticCurveTo(0, -24, 6, -21); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5, -24.5); ctx.quadraticCurveTo(0, -27, 5, -24.5); ctx.stroke();

    ctx.fillStyle = '#120d0b';
    ctx.beginPath(); ctx.arc(-6.5, -16.5, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(6.5, -16.5, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-5.2, -18, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(7.8, -18, 1.5, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#0d0a09';
    ctx.beginPath(); ctx.ellipse(0, -11, 3.6, 2.8, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#e8718a';
    ctx.beginPath(); ctx.ellipse(0, -4.5 + Math.sin(t * 7) * 0.6, 3, 4, 0, 0, Math.PI * 2); ctx.fill();

    // lanzahuesos
    ctx.fillStyle = E.efectos.hueso > 0 ? '#ffd98a' : '#cfd6cc';
    ctx.strokeStyle = '#6c7a6d'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(-3.4, -36, 6.8, 16, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8d9a8d';
    ctx.beginPath(); ctx.roundRect(-5.2, -25, 10.4, 4.4, 2); ctx.fill();

    const fulgor = clamp(1 - E.desdeDisparo / 130, 0, 1);
    if (fulgor > 0) {
      const g = ctx.createRadialGradient(0, -37, 0, 0, -37, 13 * fulgor);
      g.addColorStop(0, `rgba(255,217,138,${0.85 * fulgor})`);
      g.addColorStop(1, 'rgba(255,217,138,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -37, 13 * fulgor, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  function pintarGato(g, t) {
    const T = TIPOS[g.tipo];
    const brinco = Math.abs(Math.sin(g.paso)) * (g.tipo === 'gordo' ? 1.2 : 2.6) * ESC;
    const herido = g.golpe > 0;

    ctx.save();
    ctx.translate(g.x, g.y - brinco);

    ctx.fillStyle = 'rgba(0,0,0,.4)';
    ctx.beginPath(); ctx.ellipse(0, g.r * 0.72 + brinco, g.r * 0.82, g.r * 0.3, 0, 0, Math.PI * 2); ctx.fill();

    ctx.rotate(g.angulo - Math.PI / 2);
    const s = g.r / 16;
    ctx.scale(s, s);

    const cuerpo = herido ? '#ffffff' : T.cuerpo;
    const prof = herido ? '#dddddd' : T.prof;

    ctx.strokeStyle = prof; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 13);
    ctx.quadraticCurveTo(13 + Math.sin(g.paso * 1.3) * 7, 19, 15, 9);
    ctx.stroke();

    ctx.fillStyle = cuerpo;
    ctx.strokeStyle = prof; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(0, 4, 13, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // calvas necróticas
    ctx.fillStyle = prof;
    ctx.beginPath(); ctx.ellipse(-7, 1, 3.6, 2.6, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6, 7, 2.6, 3.4, -0.4, 0, Math.PI * 2); ctx.fill();

    // costillas al aire
    ctx.strokeStyle = 'rgba(240,240,225,.4)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-4, 8); ctx.lineTo(4, 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, 11); ctx.lineTo(3, 11); ctx.stroke();

    ctx.fillStyle = cuerpo; ctx.strokeStyle = prof; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, -10, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // una oreja mordida
    ctx.fillStyle = prof;
    ctx.beginPath(); ctx.moveTo(-10, -17); ctx.lineTo(-6, -27); ctx.lineTo(-1.5, -17); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(10, -17); ctx.lineTo(7, -24); ctx.lineTo(4, -22); ctx.lineTo(2, -17); ctx.closePath(); ctx.fill();

    const brillo = 0.65 + Math.sin(t * 5 + g.paso) * 0.35;
    for (const ox of [-4.8, 4.8]) {
      const gr = ctx.createRadialGradient(ox, -11, 0, ox, -11, 7);
      gr.addColorStop(0, `rgba(255,59,47,${brillo})`);
      gr.addColorStop(1, 'rgba(255,59,47,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(ox, -11, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255,120,90,${brillo})`;
      ctx.beginPath(); ctx.arc(ox, -11, 3.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1a0603';
      ctx.beginPath(); ctx.ellipse(ox, -11, 0.9, 2.6, 0, 0, Math.PI * 2); ctx.fill();
    }

    ctx.fillStyle = prof;
    ctx.beginPath(); ctx.ellipse(0, -5, 5.4, 4.2, 0, 0, Math.PI * 2); ctx.fill();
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

    ctx.restore();

    if (g.hp < g.hpMax) {
      const an = g.r * 2.1;
      const al = g.tipo === 'jefe' ? 6 : 4;
      const bx2 = g.x - an / 2;
      const by2 = g.y - g.r - brinco - 13;
      ctx.fillStyle = 'rgba(0,0,0,.65)';
      ctx.fillRect(bx2 - 1, by2 - 1, an + 2, al + 2);
      const f = g.hp / g.hpMax;
      ctx.fillStyle = f > 0.5 ? '#7ddc5c' : f > 0.25 ? '#ffc14d' : '#e4443a';
      ctx.fillRect(bx2, by2, an * f, al);
    }
  }

  function pintarHueso(h) {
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
        ctx.beginPath(); ctx.arc(sx, sy, 2.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function pintarBotin(b, t) {
    const m = MEJORAS[b.clase];
    const flota = Math.sin(t * 3.5 + b.giro) * 3;
    if (b.vida < 3 && Math.floor(b.vida * 7) % 2 === 0) return; // parpadea al caducar

    ctx.save();
    ctx.translate(b.x, b.y + flota);
    ctx.scale(ESC, ESC);

    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 19);
    g.addColorStop(0, m.color + '66');
    g.addColorStop(1, m.color + '00');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = m.color;
    ctx.strokeStyle = 'rgba(0,0,0,.45)';
    ctx.lineWidth = 1.4;

    if (b.clase === 'croqueta') {
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.bezierCurveTo(-9, -1, -6, -9, 0, -4.5);
      ctx.bezierCurveTo(6, -9, 9, -1, 0, 6);
      ctx.fill(); ctx.stroke();
    } else if (b.clase === 'hueso') {
      ctx.rotate(b.giro);
      ctx.beginPath(); ctx.roundRect(-7, -2.5, 14, 5, 2.5); ctx.fill(); ctx.stroke();
      for (const sx of [-7, 7]) for (const sy of [-3, 3]) {
        ctx.beginPath(); ctx.arc(sx, sy, 3.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    } else {
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(-2.5, -2.5, 6.5, 0.3, 1.9); ctx.stroke();
    }
    ctx.restore();
  }

  function pintarAvisos() {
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
      const y = H * 0.3 - (1 - p) * 26 + i * 26;
      ctx.strokeText(a.texto, cx, y);
      ctx.fillText(a.texto, cx, y);
      ctx.restore();
    });

    if (E.combo >= 5) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, E.comboReloj);
      ctx.font = `${Math.max(10, Math.min(14, W / 42))}px "Press Start 2P", ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = 'rgba(0,0,0,.8)';
      ctx.fillStyle = '#ffc14d';
      const txt = `COMBO x${(1 + Math.floor(E.combo / 5) * 0.5).toFixed(1)}`;
      ctx.strokeText(txt, cx, baseY() - 70);
      ctx.fillText(txt, cx, baseY() - 70);
      ctx.restore();
    }
  }

  function pintar(t) {
    ctx.save();
    if (E && E.sacudida > 0) {
      const s = E.sacudida * 7;
      ctx.translate(rnd(-s, s), rnd(-s, s));
    }
    fondo();
    if (!E) { ctx.restore(); return; }

    pintarBase(t);
    for (const b of E.botines) pintarBotin(b, t);
    for (const p of E.chispas) {
      ctx.save();
      ctx.globalAlpha = clamp(p.vida / p.total, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    for (const g of E.gatos) pintarGato(g, t);
    for (const h of E.huesos) pintarHueso(h);
    pintarMatias(t);
    pintarAvisos();
    ctx.restore();
  }

  // ── Entrada ───────────────────────────────────────────────────────────────

  function posicion(ev) {
    const r = caja.getBoundingClientRect();
    const p = ev.touches ? ev.touches[0] : ev;
    if (!p) return;
    puntero.x = p.clientX - r.left;
    puntero.y = p.clientY - r.top;
    puntero.activo = true;
    puntero.ultimo = performance.now();
  }

  function soltarPuntero() { puntero.activo = false; }
  function tocarMoviendo(ev) { ev.preventDefault(); posicion(ev); }

  // Sin setPointerCapture: capturaría el puntero en el canvas y los clics de los
  // botones del HUD que están encima nunca llegarían a su destino.
  lienzo.addEventListener('pointermove', posicion);
  lienzo.addEventListener('pointerdown', posicion);
  lienzo.addEventListener('pointerleave', soltarPuntero);
  lienzo.addEventListener('touchmove', tocarMoviendo, { passive: false });

  // ── Bucle ─────────────────────────────────────────────────────────────────

  medir();
  notificar();

  let anterior = performance.now();
  function cuadro(ahora) {
    if (!vivo) return;
    const dt = Math.min(0.05, (ahora - anterior) / 1000);
    anterior = ahora;
    if (fase === 'jugando' && E) avanzar(dt);
    pintar(ahora / 1000);
    rafId = requestAnimationFrame(cuadro);
  }
  rafId = requestAnimationFrame(cuadro);

  function destruir() {
    vivo = false;
    cancelAnimationFrame(rafId);
    observador.disconnect();
    lienzo.removeEventListener('pointermove', posicion);
    lienzo.removeEventListener('pointerdown', posicion);
    lienzo.removeEventListener('pointerleave', soltarPuntero);
    lienzo.removeEventListener('touchmove', tocarMoviendo);
  }

  return {
    empezar,
    alternarPausa,
    destruir,
    fase: () => fase,
    pausar: () => { if (fase === 'jugando') { fase = 'pausa'; notificar(); } },
  };
}
