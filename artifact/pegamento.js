/**
 * Pegamento del artifact: conecta el motor a un HUD de DOM plano.
 *
 * Este archivo se inserta dentro de un <script> junto a nucleo.js, dibujo.js y
 * engine.js (ver scripts/armar-artifact.mjs), así que puede usar sus nombres
 * directamente: CARTAS, VIDA_INICIAL, crearJuego, leerRecord…
 *
 * En la página de Next.js el mismo motor lo consume src/components/MatiasGame.jsx.
 * Si cambias el contrato de `onEstado`, tienes que tocar los dos.
 */

const $ = (id) => document.getElementById(id);

const marco = $('marco');
const lienzo = $('lienzo');

const pantallas = {
  inicio: $('inicio'),
  despejada: $('despejada'),
  pausa: $('pausa'),
  fin: $('fin'),
};

const hud = {
  puntos: $('puntos'),
  sala: $('sala'),
  quedan: $('quedan'),
  sangre: $('sangre'),
  numVida: $('num-vida'),
  escudo: $('escudo'),
  mejoras: $('mejoras'),
};

/** Pictogramas de las cartas; mismas claves que CARTAS[*].icono. */
const ICONOS = {
  hueso: '<path d="M7 12h10"/><circle cx="5.5" cy="10" r="2.2"/><circle cx="5.5" cy="14" r="2.2"/><circle cx="18.5" cy="10" r="2.2"/><circle cx="18.5" cy="14" r="2.2"/>',
  lados: '<path d="M12 4v16"/><path d="m4 12 4-3v6z"/><path d="m20 12-4-3v6z"/>',
  atras: '<path d="M12 20V7"/><path d="m8 11 4-4 4 4"/><path d="M5 21h14"/>',
  rebote: '<path d="M3 5v14"/><path d="M21 5v14"/><path d="m6 9 9 4-9 4"/>',
  flecha: '<path d="M3 12h18"/><path d="m15 7 5 5-5 5"/><path d="M9 7v10"/>',
  rayo: '<path d="M13 2 4 14h6l-1 8 9-12h-6z"/>',
  colmillo: '<path d="M5 4h14v5a7 7 0 0 1-7 7 7 7 0 0 1-7-7z"/><path d="M9 16v4M15 16v4"/>',
  pata: '<ellipse cx="12" cy="15" rx="5" ry="4.5"/><circle cx="6" cy="9" r="2"/><circle cx="10" cy="6" r="2"/><circle cx="14" cy="6" r="2"/><circle cx="18" cy="9" r="2"/>',
  croqueta: '<path d="M12 19c-6-4-8-8-5-11 2-2 4 0 5 2 1-2 3-4 5-2 3 3 1 7-5 11z"/>',
  olfato: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>',
  escudo: '<path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6z"/>',
  gota: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>',
};

function icono(tipo, color) {
  return (
    `<svg viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.7" ` +
    `stroke-linecap="round" stroke-linejoin="round">${ICONOS[tipo] || ''}</svg>`
  );
}

/** Deja visible solo la pantalla pedida; `null` las esconde todas. */
function mostrar(cual) {
  for (const [nombre, el] of Object.entries(pantallas)) {
    el.hidden = nombre !== cual;
  }
}

let ultimasCartas = '';

function pintarCartas(cartas, mejoras) {
  // Reconstruir el DOM en cada fotograma rompería el :active del dedo, así que
  // solo se rehace cuando cambia la mano.
  const firma = cartas.join(',');
  if (firma === ultimasCartas) return;
  ultimasCartas = firma;

  const cajon = $('cartas');
  cajon.textContent = '';

  cartas.forEach((clave, i) => {
    const c = CARTAS[clave];
    const nivel = mejoras[clave] || 0;

    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'carta';
    boton.style.color = c.color;
    boton.innerHTML =
      icono(c.icono, c.color) +
      `<span class="nombre">${c.nombre}</span>` +
      `<span class="texto">${c.texto}</span>` +
      (nivel > 0 ? `<span class="nivel">ya tienes ×${nivel}</span>` : '');
    boton.addEventListener('click', () => juego.elegirCarta(i));
    cajon.appendChild(boton);
  });
}

function pintarMejoras(mejoras) {
  const activas = Object.entries(mejoras)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);

  const firma = activas.map(([k, n]) => `${k}${n}`).join(',');
  if (firma === hud.mejoras.dataset.firma) return;
  hud.mejoras.dataset.firma = firma;

  hud.mejoras.innerHTML = activas
    .map(([clave, n]) => {
      const c = CARTAS[clave];
      const corto = c.nombre.split(' ')[0];
      return `<span style="color:${c.color}">${corto}${n > 1 ? `<b>×${n}</b>` : ''}</span>`;
    })
    .join('');
}

let faseActual = 'inicio';

function alEstado(e) {
  faseActual = e.fase;

  hud.puntos.textContent = e.puntos;
  hud.sala.textContent = e.sala;
  hud.quedan.textContent = e.quedan;

  const salud = Math.max(0, Math.min(1, e.vida / e.vidaMax));
  hud.sangre.style.width = `${salud * 100}%`;
  hud.sangre.style.background =
    salud > 0.5 ? '#7ddc5c' : salud > 0.25 ? '#ffc14d' : '#e4443a';
  hud.numVida.textContent = `${Math.round(e.vida)}/${e.vidaMax}`;

  hud.escudo.hidden = !e.escudo;
  if (e.escudo) hud.escudo.textContent = `◈${e.escudo}`;

  pintarMejoras(e.mejoras);
  hud.mejoras.hidden = e.fase !== 'jugando';

  if (e.fase === 'carta') {
    $('sala-hecha').textContent = e.sala;
    pintarCartas(e.cartas, e.mejoras);
    mostrar('despejada');
  } else if (e.fase === 'jugando') {
    ultimasCartas = '';
    mostrar(null);
  } else if (e.fase === 'pausa') {
    mostrar('pausa');
  } else if (e.fase === 'fin') {
    $('fin-puntos').textContent = e.puntos;
    $('fin-sala').textContent = e.sala;
    $('fin-record').textContent = e.record;
    $('texto-fin').textContent =
      e.puntos > 0 && e.puntos >= e.record
        ? '¡Nuevo récord! Los gatos no se lo esperaban.'
        : 'Los gatos zombi se llevaron el patio. Otra ronda.';
    mostrar('fin');
  } else {
    mostrar('inicio');
  }
}

const juego = crearJuego(lienzo, { onEstado: alEstado, contenedor: marco });

// Récord de partidas anteriores en la pantalla de inicio.
const record = leerRecord();
if (record > 0) {
  $('record-ini').textContent = record;
  $('record-inicio').hidden = false;
}

$('btn-empezar').addEventListener('click', () => juego.empezar());
$('btn-otra').addEventListener('click', () => juego.empezar());
$('btn-seguir').addEventListener('click', () => juego.alternarPausa());

// Nada de setPointerCapture en el marco: se tragaba el `click` de los botones
// antes de que llegara a ellos y el juego no arrancaba. Ya pasó una vez.
window.addEventListener('keydown', (ev) => {
  if (ev.code === 'Space' || ev.code === 'Enter') {
    if (faseActual === 'inicio' || faseActual === 'fin') {
      ev.preventDefault();
      juego.empezar();
    } else if (faseActual === 'pausa') {
      ev.preventDefault();
      juego.alternarPausa();
    }
  }
  if ((ev.key === 'p' || ev.key === 'P') && faseActual !== 'carta') {
    ev.preventDefault();
    juego.alternarPausa();
  }
  if (faseActual === 'carta' && (ev.key === '1' || ev.key === '2' || ev.key === '3')) {
    ev.preventDefault();
    juego.elegirCarta(Number(ev.key) - 1);
  }
});

// Si el móvil se bloquea o se cambia de pestaña, pausamos en vez de castigar.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) juego.pausar();
});
