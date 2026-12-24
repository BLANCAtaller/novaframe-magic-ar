/**
 * Sala de cine: el video del cuento a pantalla completa.
 *
 * Las páginas del libro traen texto, así que lo importante es que se lean: el
 * video ocupa toda la pantalla, en un teléfono vertical se acuesta para usar el
 * lado largo, se puede pausar para leer y tiene una lupa que se arrastra.
 */

const IC = {
  cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
  pausa: '<path d="M8 5v14M16 5v14" stroke-width="4"/>',
  sigue: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>',
  atras: '<path d="M11 6L4 12l7 6zM20 6l-7 6 7 6z" fill="currentColor"/>',
  lupa: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5M10.5 8v5M8 10.5h5"/>',
  girar: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5"/><rect x="8" y="11" width="8" height="10" rx="1.5"/>',
};
const dibujo = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;
const reloj = (s) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
const AUMENTO = 1.9;

/**
 * @param {HTMLElement} raiz Donde se monta; la sala la cubre por completo.
 * @returns {{ abrir: Function, cerrar: Function, tecla: (ev: KeyboardEvent) => boolean, abierta: () => boolean }}
 */
export function crearCine(raiz, { alAbrir, alCerrar } = {}) {
  const sala = document.createElement('div');
  sala.className = 'vp-sala-cine';
  sala.hidden = true;
  sala.setAttribute('role', 'dialog');
  sala.setAttribute('aria-modal', 'true');
  sala.innerHTML = `<div class="vp-lienzo-cine">
      <video playsinline preload="auto"></video>
      <p class="vp-cine-aviso" data-c-aviso></p>
      <div class="vp-cine-alto"><b data-c-titulo></b><button data-c="girar" aria-label="Girar el video">${dibujo('girar')}</button><button data-c="cerrar" aria-label="Cerrar el video">${dibujo('cerrar')}</button></div>
      <div class="vp-cine-bajo">
        <button data-c="pausa" aria-label="Pausar"></button>
        <button data-c="atras" aria-label="Regresar 10 segundos">${dibujo('atras')}</button>
        <input type="range" min="0" max="1000" value="0" aria-label="Avance del video">
        <span data-c-tiempo>0:00</span>
        <button data-c="lupa" aria-label="Acercar para leer" aria-pressed="false">${dibujo('lupa')}</button>
      </div>
    </div>`;
  raiz.appendChild(sala);
  const q = (s) => sala.querySelector(s);
  const caja = q('.vp-lienzo-cine'), video = q('video'), barra = q('input'), btnPausa = q('[data-c=pausa]');
  let relojMandos = 0, relojAviso = 0, foco = null, girado = true, cerca = false, mx = 0, mz = 0, arrastre = null;

  const vertical = () => sala.clientHeight > sala.clientWidth * 1.15;
  function acomodar() {
    // Acostado: la caja mide lo largo × lo ancho de la pantalla y se gira un cuarto de vuelta.
    const acostar = girado && vertical();
    caja.classList.toggle('acostado', acostar);
    caja.style.width = `${acostar ? sala.clientHeight : sala.clientWidth}px`;
    caja.style.height = `${acostar ? sala.clientWidth : sala.clientHeight}px`;
    q('[data-c=girar]').hidden = !vertical();
    mirar();
  }
  function mirar() {
    const lx = (caja.clientWidth * (AUMENTO - 1)) / 2, lz = (caja.clientHeight * (AUMENTO - 1)) / 2;
    mx = Math.max(-lx, Math.min(lx, mx)); mz = Math.max(-lz, Math.min(lz, mz));
    video.style.transform = cerca ? `translate(${mx}px,${mz}px) scale(${AUMENTO})` : '';
    sala.classList.toggle('cerca', cerca);
    q('[data-c=lupa]').setAttribute('aria-pressed', String(cerca));
  }
  function avisar(t) {
    const el = q('[data-c-aviso]');
    el.textContent = t;
    el.classList.add('ver');
    clearTimeout(relojAviso);
    relojAviso = setTimeout(() => el.classList.remove('ver'), 2600);
  }
  function mandos() {
    sala.classList.add('mandos');
    clearTimeout(relojMandos);
    // En pausa se quedan a la vista solo un momento: tapan el texto del libro.
    relojMandos = setTimeout(() => { if (!sala.contains(document.activeElement) || !document.activeElement.matches(':focus-visible')) sala.classList.remove('mandos'); }, 2800);
  }
  function pintar() {
    btnPausa.innerHTML = dibujo(video.paused ? 'sigue' : 'pausa');
    btnPausa.setAttribute('aria-label', video.paused ? 'Reproducir' : 'Pausar');
    const d = video.duration || 0;
    if (d && document.activeElement !== barra) barra.value = (video.currentTime / d) * 1000;
    barra.style.setProperty('--k', `${d ? (video.currentTime / d) * 100 : 0}%`);
    q('[data-c-tiempo]').textContent = `${reloj(video.currentTime)} / ${reloj(d)}`;
  }
  const alternar = () => { if (video.paused) video.play().catch(() => {}); else video.pause(); };
  const saltarA = (t) => { video.currentTime = Math.max(0, Math.min((video.duration || 0) - 0.1, t)); };

  function abrir({ hd, sd, titulo }) {
    foco = document.activeElement;
    sala.hidden = false;
    sala.setAttribute('aria-label', `Video del cuento: ${titulo}`);
    q('[data-c-titulo]').textContent = titulo;
    girado = true; cerca = false; mx = mz = 0;
    // Si la copia grande no carga, se usa la ligera.
    video.onerror = () => { if (!video.src.endsWith(sd)) { video.src = sd; video.play().catch(() => {}); } else avisar('El video no cargó. Revisa tu conexión.'); };
    video.src = hd;
    alAbrir?.();
    video.play().catch(() => {});
    acomodar();
    mandos();
    if (vertical()) avisar('Gira tu teléfono para verlo en grande');
    q('[data-c=cerrar]').focus({ preventScroll: true });
  }
  function cerrar() {
    if (sala.hidden) return;
    sala.hidden = true;
    video.onerror = null;
    video.pause();
    video.removeAttribute('src');
    video.load();
    clearTimeout(relojMandos); clearTimeout(relojAviso);
    alCerrar?.();
    foco?.focus?.({ preventScroll: true });
  }

  sala.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    mandos();
    if (b.dataset.c === 'cerrar') cerrar();
    else if (b.dataset.c === 'pausa') alternar();
    else if (b.dataset.c === 'atras') saltarA(video.currentTime - 10);
    else if (b.dataset.c === 'girar') { girado = !girado; acomodar(); }
    else if (b.dataset.c === 'lupa') { cerca = !cerca; mirar(); if (cerca) avisar('Arrastra para mover la lupa'); }
  });
  barra.addEventListener('input', () => { mandos(); saltarA((barra.value / 1000) * (video.duration || 0)); });
  // Tocar el video enseña los mandos y pausa; con la lupa, arrastrar lo mueve.
  video.addEventListener('pointerdown', (ev) => { arrastre = { x: ev.clientX, y: ev.clientY, movio: false }; video.setPointerCapture(ev.pointerId); });
  video.addEventListener('pointermove', (ev) => {
    if (!arrastre) { mandos(); return; }
    const dx = ev.clientX - arrastre.x, dy = ev.clientY - arrastre.y;
    if (!arrastre.movio && Math.hypot(dx, dy) < 8) return;
    arrastre = { x: ev.clientX, y: ev.clientY, movio: true };
    if (!cerca) return;
    if (caja.classList.contains('acostado')) { mx += dy; mz -= dx; } else { mx += dx; mz += dy; }
    mirar();
  });
  video.addEventListener('pointerup', () => { if (arrastre && !arrastre.movio) { mandos(); alternar(); } arrastre = null; });
  video.addEventListener('pointercancel', () => { arrastre = null; });
  for (const e of ['play', 'pause', 'timeupdate', 'loadedmetadata']) video.addEventListener(e, pintar);
  video.addEventListener('ended', cerrar);
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { if (!sala.hidden) acomodar(); }).observe(sala);

  return {
    abrir, cerrar, abierta: () => !sala.hidden,
    /** Teclado mientras está abierta. Devuelve true si ya atendió la tecla. */
    tecla(ev) {
      if (sala.hidden) return false;
      const k = ev.key.toLowerCase();
      if (k === 'escape') cerrar();
      else if (k === 'arrowleft') saltarA(video.currentTime - 5);
      else if (k === 'arrowright') saltarA(video.currentTime + 5);
      else if (k === 'l') { cerca = !cerca; mirar(); }
      else if (k === ' ' && !ev.target.closest?.('button')) alternar();
      else if (k === 'tab') {
        // El foco no se sale de la sala.
        const todos = [...sala.querySelectorAll('button:not([hidden]),input')];
        const i = todos.indexOf(document.activeElement) + (ev.shiftKey ? -1 : 1);
        todos[(i + todos.length) % todos.length].focus();
      } else return true;
      mandos();
      if (k !== ' ' || !ev.target.closest?.('button')) ev.preventDefault();
      return true;
    },
  };
}
