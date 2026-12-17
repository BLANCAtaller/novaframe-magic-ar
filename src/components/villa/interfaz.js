/**
 * Interfaz de Villa Pug en DOM puro: HUD, historia, regalos y pantallas.
 *
 * Es la misma para la página de Next.js y para el artifact de claude.ai, así
 * que solo hay un lugar donde se cambia. `montarVillaPug(contenedor)` crea
 * todo dentro del contenedor y devuelve una función para desmontarlo.
 */

import { crearJuego } from './motor.js';
import { CARTAS, VIDEO_ID, MUNDOS } from './datos.js';

const CSS = /* css */ `
.vp{--tinta:#2a1b2e;--crema:#fff6e6;--oro:#ffc94d;--rosa:#ff8fb1;--lila:#b98cff;--verde:#6ee07a;
  position:relative;width:100%;height:100%;overflow:hidden;background:#1b1224;color:var(--crema);
  font-family:'Fredoka','Baloo 2',ui-rounded,system-ui,sans-serif;user-select:none;-webkit-user-select:none;
  touch-action:none;-webkit-tap-highlight-color:transparent;border-radius:inherit}
.vp canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
:where(.vp) button{font:inherit;color:inherit;cursor:pointer;border:0;background:none;touch-action:manipulation}
.vp a.vp-btn{text-decoration:none}
.vp [hidden]{display:none!important}
.vp-hud{position:absolute;inset:0;pointer-events:none;padding:max(10px,env(safe-area-inset-top)) 10px 10px;display:flex;flex-direction:column;gap:8px}
.vp-barra{display:flex;align-items:center;gap:8px}
.vp-chip{background:rgba(32,18,40,.72);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);border:1.5px solid rgba(255,246,230,.16);
  border-radius:999px;padding:5px 12px;font-weight:600;font-size:13px;line-height:1.2;box-shadow:0 4px 14px rgba(0,0,0,.25)}
.vp-mundo{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;border-radius:16px;padding:6px 12px}
.vp-mundo b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--oro)}
.vp-puntos{display:flex;gap:4px}
.vp-punto{width:9px;height:9px;border-radius:50%;background:rgba(255,246,230,.2)}
.vp-punto.ya{background:var(--oro)}
.vp-punto.ahora{background:var(--crema);box-shadow:0 0 0 2px rgba(255,201,77,.6)}
.vp-punto.jefe{border-radius:2px;transform:rotate(45deg) scale(.9)}
.vp-boton-hud{pointer-events:auto;width:40px;height:40px;border-radius:50%;display:grid;place-items:center}
.vp-boton-hud svg{width:20px;height:20px}
.vp-marcador{font-variant-numeric:tabular-nums;text-align:right}
.vp-marcador small{display:block;font-size:10px;opacity:.7;font-weight:500;letter-spacing:.06em}
.vp-heroes{display:flex;gap:8px}
.vp-heroe{display:flex;align-items:center;gap:7px;padding:4px 10px 4px 4px;border-radius:999px;min-width:0;flex:0 1 auto}
.vp-heroe.caido{opacity:.55;filter:grayscale(.6)}
.vp-cara{width:30px;height:30px;flex:none;border-radius:50%;overflow:hidden;background:#3a2846}
.vp-vida{display:flex;flex-direction:column;gap:3px;min-width:70px}
.vp-vida span{font-size:11px;font-weight:600;line-height:1}
.vp-tubo{height:7px;border-radius:9px;background:rgba(255,246,230,.18);overflow:hidden}
.vp-tubo i{display:block;height:100%;border-radius:9px;background:var(--verde);transition:width .2s}
.vp-jefe{align-self:center;width:min(86%,420px);text-align:center;border-radius:14px;padding:6px 12px}
.vp-jefe b{font-size:12px;color:var(--rosa);letter-spacing:.04em}
.vp-jefe .vp-tubo{height:9px;margin-top:4px}
.vp-jefe .vp-tubo i{background:linear-gradient(90deg,#9b4be0,#ff5fd2)}
.vp-abajo{margin-top:auto;display:flex;justify-content:center}
.vp-runa{display:flex;align-items:center;gap:8px;border-radius:999px;padding:5px 12px 5px 6px;transition:transform .2s}
.vp-runa.lista{border-color:var(--oro);box-shadow:0 0 18px rgba(255,201,77,.5);animation:vp-latido 1.1s ease-in-out infinite}
.vp-runa svg{width:24px;height:24px}
.vp-runa .vp-tubo{width:88px}
.vp-runa .vp-tubo i{background:linear-gradient(90deg,#ffc94d,#fff0a8)}
.vp-runa span{font-size:12px;font-weight:600}
@keyframes vp-latido{50%{transform:scale(1.06)}}
.vp-aviso{position:absolute;left:0;right:0;top:34%;text-align:center;font-weight:700;font-size:clamp(24px,7vw,40px);color:var(--crema);
  text-shadow:0 3px 0 #2a1b2e,0 0 24px rgba(185,140,255,.8);pointer-events:none;opacity:0;transform:scale(.8);transition:opacity .25s,transform .35s cubic-bezier(.2,1.6,.4,1)}
.vp-aviso.ver{opacity:1;transform:scale(1)}
.vp-pantalla{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:18px;
  background:radial-gradient(ellipse at 50% 30%,rgba(60,30,80,.55),rgba(18,10,26,.88));overflow-y:auto;animation:vp-entra .35s ease-out}
@keyframes vp-entra{from{opacity:0}}
.vp-panel{width:min(100%,440px);background:linear-gradient(180deg,#fff8ec,#f6e6cc);color:var(--tinta);border-radius:24px;
  padding:22px 20px 18px;box-shadow:0 18px 50px rgba(0,0,0,.45),inset 0 0 0 3px #e9cf9f,inset 0 0 0 7px #fff8ec,inset 0 0 0 8.5px #d8b77d;text-align:center;
  animation:vp-sube .45s cubic-bezier(.2,1.3,.4,1)}
@keyframes vp-sube{from{transform:translateY(24px) scale(.96);opacity:0}}
.vp-panel h1{font-size:clamp(28px,8vw,38px);line-height:1;margin:2px 0 4px;color:#7a3fb8;letter-spacing:-.01em}
.vp-panel h2{font-size:22px;line-height:1.15;margin:0 0 10px;color:#7a3fb8}
.vp-sub{font-size:14px;font-weight:600;color:#b0577a;margin:0 0 12px}
.vp-panel p{font-size:15.5px;line-height:1.45;margin:0 0 10px;color:#4a3346}
.vp-panel p.aparece{opacity:0;animation:vp-texto .6s ease-out forwards}
@keyframes vp-texto{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.vp-acciones{display:flex;flex-direction:column;gap:9px;margin-top:14px}
.vp-btn{display:flex;align-items:center;justify-content:center;gap:8px;min-height:50px;border-radius:16px;padding:10px 16px;font-weight:700;font-size:17px;
  background:linear-gradient(180deg,#ffd96b,#ffb92e);color:#4a2a10;box-shadow:0 4px 0 #c9871b,0 8px 16px rgba(201,135,27,.3);transition:transform .08s}
.vp-btn:active{transform:translateY(3px);box-shadow:0 1px 0 #c9871b}
.vp-btn.lila{background:linear-gradient(180deg,#c9a4ff,#a070f0);color:#fff;box-shadow:0 4px 0 #7445c0,0 8px 16px rgba(116,69,192,.3)}
.vp-btn.lila:active{box-shadow:0 1px 0 #7445c0}
.vp-btn.suave{background:#f0dcc0;color:#6a4a3a;box-shadow:0 3px 0 #d2b690;min-height:44px;font-size:15px}
.vp-btn small{display:block;font-size:12px;font-weight:500;opacity:.85}
.vp-btn .vp-col{display:flex;flex-direction:column;align-items:flex-start;text-align:left;line-height:1.15}
.vp-nota{font-size:12.5px;color:#7a6272;margin-top:12px;line-height:1.4}
.vp-retrato{display:flex;justify-content:center;gap:10px;margin:4px 0 10px}
.vp-retrato .vp-cara{width:58px;height:58px;box-shadow:0 0 0 3px #fff,0 0 0 5px #e9cf9f}
.vp-video{position:relative;width:100%;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#000;margin:6px 0 4px}
.vp-video iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.vp-enlace{font-size:13px;color:#7a3fb8;font-weight:600;text-decoration:underline}
.vp-cartas{display:grid;gap:10px;margin-top:10px}
.vp-carta{display:flex;align-items:center;gap:12px;text-align:left;border-radius:16px;padding:12px;background:#fffaf2;
  box-shadow:0 0 0 2px currentColor inset,0 4px 0 rgba(0,0,0,.08);transition:transform .1s;animation:vp-sube .45s cubic-bezier(.2,1.3,.4,1) backwards}
.vp-carta:nth-child(2){animation-delay:.08s}.vp-carta:nth-child(3){animation-delay:.16s}
.vp-carta:active{transform:scale(.97)}
.vp-carta .vp-icono{position:relative;width:54px;height:54px;flex:none;border-radius:16px;display:grid;place-items:center;
  background:radial-gradient(circle at 30% 25%,rgba(255,255,255,.55),transparent 45%),currentColor;box-shadow:inset 0 -4px 0 rgba(0,0,0,.18),0 3px 8px rgba(0,0,0,.15);
  animation:vp-flota 2.4s ease-in-out infinite}
.vp-carta:nth-child(2) .vp-icono{animation-delay:-.8s}.vp-carta:nth-child(3) .vp-icono{animation-delay:-1.6s}
.vp-carta .vp-icono svg{width:36px;height:36px;filter:drop-shadow(0 2px 0 rgba(0,0,0,.2))}
@keyframes vp-flota{50%{transform:translateY(-3px) rotate(-4deg)}}
.vp-pips{display:flex;gap:3px;margin-top:5px}
.vp-pips i{width:12px;height:5px;border-radius:3px;background:#ead8bf}
.vp-pips i.ya{background:currentColor;opacity:.55}
.vp-pips i.nuevo{background:currentColor;animation:vp-brilla .9s ease-in-out infinite}
@keyframes vp-brilla{50%{opacity:.35}}
.vp-heroe.golpe{animation:vp-sacude .35s}
@keyframes vp-sacude{20%{transform:translateX(-4px);background:rgba(200,40,60,.8)}40%{transform:translateX(4px)}60%{transform:translateX(-2px)}80%{transform:translateX(2px)}}
.vp-carta b{display:block;color:var(--tinta);font-size:16px}
.vp-carta span{display:block;color:#6a5262;font-size:13px;line-height:1.3}
.vp-carta em{font-style:normal;font-size:11px;font-weight:700;color:#b0577a}
.vp-tecla{display:inline-block;min-width:20px;padding:0 5px;border-radius:6px;background:#efe0c8;font-size:12px;font-weight:700;color:#6a4a3a}
@media (min-width:700px){.vp-hud{padding:14px 16px}.vp-chip{font-size:14px}}
`;

/** Caritas para el HUD y los paneles. */
const CARAS = {
  matias: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#f6d9a8"/><ellipse cx="30" cy="36" rx="22" ry="20" fill="#e0b077"/>
    <ellipse cx="12" cy="24" rx="7" ry="9" fill="#2f2622" transform="rotate(-30 12 24)"/><ellipse cx="48" cy="24" rx="7" ry="9" fill="#2f2622" transform="rotate(30 48 24)"/>
    <path d="M10 22 Q30 2 50 22 Z" fill="#c69a62"/><path d="M14 20 Q30 14 46 20" stroke="#7c5530" stroke-width="3" fill="none"/>
    <circle cx="22" cy="32" r="5.5" fill="#fff"/><circle cx="38" cy="32" r="5.5" fill="#fff"/><circle cx="23" cy="33" r="3.4" fill="#1a1210"/><circle cx="39" cy="33" r="3.4" fill="#1a1210"/>
    <ellipse cx="30" cy="44" rx="10" ry="7" fill="#2f2622"/><ellipse cx="30" cy="40" rx="4" ry="2.6" fill="#0e0909"/></svg>`,
  gio: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#ffe0bd"/><path d="M10 26 L14 6 L26 18 Z" fill="#f29a4a"/><path d="M50 26 L46 6 L34 18 Z" fill="#f29a4a"/>
    <ellipse cx="30" cy="36" rx="21" ry="18" fill="#f29a4a"/><path d="M30 18 v8 M23 19 l2 6 M37 19 l-2 6" stroke="#c0621f" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="30" cy="44" rx="9" ry="6" fill="#fff3e2"/><ellipse cx="22" cy="34" rx="4.6" ry="5.2" fill="#7bd65b"/><ellipse cx="38" cy="34" rx="4.6" ry="5.2" fill="#7bd65b"/>
    <ellipse cx="22" cy="34" rx="1.4" ry="4" fill="#120c10"/><ellipse cx="38" cy="34" rx="1.4" ry="4" fill="#120c10"/><path d="M28 41 h4 l-2 2 z" fill="#ff9db4"/>
    <path d="M10 52 Q30 60 50 52 L50 60 L10 60 Z" fill="#33c0b0"/></svg>`,
  abuelita: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#ffe3ec"/><ellipse cx="30" cy="12" rx="9" ry="7" fill="#e9e2d8"/><ellipse cx="30" cy="34" rx="22" ry="20" fill="#d9c3a0"/>
    <ellipse cx="12" cy="24" rx="7" ry="9" fill="#5a4a44" transform="rotate(-30 12 24)"/><ellipse cx="48" cy="24" rx="7" ry="9" fill="#5a4a44" transform="rotate(30 48 24)"/>
    <circle cx="22" cy="31" r="6.5" fill="#e9f6ff" stroke="#c9a14a" stroke-width="2"/><circle cx="38" cy="31" r="6.5" fill="#e9f6ff" stroke="#c9a14a" stroke-width="2"/>
    <circle cx="22" cy="32" r="2.6" fill="#1a1210"/><circle cx="38" cy="32" r="2.6" fill="#1a1210"/><ellipse cx="30" cy="43" rx="9" ry="6" fill="#5a4a44"/>
    <path d="M6 60 Q30 44 54 60 Z" fill="#d4587f"/></svg>`,
  mona: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#ffe0ea"/><ellipse cx="30" cy="34" rx="22" ry="20" fill="#e7bd86"/>
    <ellipse cx="12" cy="26" rx="7" ry="9" fill="#2f2622" transform="rotate(-30 12 26)"/><ellipse cx="48" cy="26" rx="7" ry="9" fill="#2f2622" transform="rotate(30 48 26)"/>
    <circle cx="22" cy="32" r="6" fill="#fff"/><circle cx="38" cy="32" r="6" fill="#fff"/><circle cx="23" cy="33" r="4" fill="#1a1210"/><circle cx="39" cy="33" r="4" fill="#1a1210"/>
    <ellipse cx="30" cy="43" rx="9" ry="6" fill="#2f2622"/><path d="M38 12 l-7 -5 v10 z M38 12 l7 -5 v10 z" fill="#ff8fb1"/></svg>`,
  maya: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#fff3c4"/><ellipse cx="30" cy="34" rx="22" ry="20" fill="#3a3330"/>
    <ellipse cx="12" cy="26" rx="7" ry="9" fill="#1e1a18" transform="rotate(-30 12 26)"/><ellipse cx="48" cy="26" rx="7" ry="9" fill="#1e1a18" transform="rotate(30 48 26)"/>
    <circle cx="22" cy="32" r="6" fill="#fff"/><circle cx="38" cy="32" r="6" fill="#fff"/><circle cx="23" cy="33" r="4" fill="#1a1210"/><circle cx="39" cy="33" r="4" fill="#1a1210"/>
    <ellipse cx="30" cy="43" rx="9" ry="6" fill="#1e1a18"/><path d="M38 12 l-7 -5 v10 z M38 12 l7 -5 v10 z" fill="#ffd35c"/></svg>`,
};

/**
 * Íconos de los regalos, estilo calcomanía: la figura se pinta dos veces,
 * primero gruesa y oscura (el contorno) y encima en blanco, más un brillo.
 */
const ICONOS = {
  hueso: '<rect x="6" y="10.4" width="12" height="3.2" rx="1.4"/><circle cx="6" cy="9.8" r="2.5"/><circle cx="6" cy="14.2" r="2.5"/><circle cx="18" cy="9.8" r="2.5"/><circle cx="18" cy="14.2" r="2.5"/>',
  lados: '<path d="M2.5 12 8 7v3.2h8V7l5.5 5-5.5 5v-3.2H8V17z"/>',
  atras: '<path d="M12 2.8 18 9h-3.8v6.6H9.8V9H6z"/><rect x="5.5" y="17.6" width="13" height="3.4" rx="1.7"/>',
  rebote: '<rect x="2.6" y="3.5" width="3.2" height="17" rx="1.6"/><rect x="18.2" y="3.5" width="3.2" height="17" rx="1.6"/><path d="M7.5 6.5 16 12l-8.5 5.5 2.4-5.5z"/>',
  flecha: '<path d="M2.5 10.4h11.2V6.6L21.5 12l-7.8 5.4v-3.8H2.5z"/><rect x="7" y="5" width="2.6" height="14" rx="1.3"/>',
  rayo: '<path d="M14 1.8 4.6 13.6h6.2l-1.6 8.6L19.4 10h-6.6z"/>',
  colmillo: '<path d="M3.8 4.5h16.4V9a8 8 0 0 1-3.8 6.8l-1.2 5.4-3.2-4.4-3.2 4.4-1.2-5.4A8 8 0 0 1 3.8 9z"/>',
  pata: '<ellipse cx="12" cy="15.6" rx="5.2" ry="4.4"/><ellipse cx="5.2" cy="10.2" rx="2.2" ry="2.7"/><ellipse cx="9.4" cy="5.8" rx="2.2" ry="2.7"/><ellipse cx="14.6" cy="5.8" rx="2.2" ry="2.7"/><ellipse cx="18.8" cy="10.2" rx="2.2" ry="2.7"/>',
  croqueta: '<path d="M12 3.2c4.6 0 8.4 3.6 8.4 8.6S16.4 20.8 12 20.8s-8.4-4-8.4-9S7.4 3.2 12 3.2z"/>',
  olfato: '<circle cx="10" cy="10" r="6.8"/><rect x="13.6" y="15.4" width="8.4" height="3.6" rx="1.8" transform="rotate(45 17.8 17.2)"/>',
  escudo: '<path d="M12 2.4 20.2 5.6v6.2c0 5-3.6 8.6-8.2 10-4.6-1.4-8.2-5-8.2-10V5.6z"/>',
  corazon: '<path d="M12 21.2S3.2 15.8 3.2 9.6A4.8 4.8 0 0 1 12 7a4.8 4.8 0 0 1 8.8 2.6c0 6.2-8.8 11.6-8.8 11.6z"/>',
};
/** Detalles de color encima del blanco. */
const DETALLES = {
  croqueta: '<circle cx="9" cy="10" r="1.3"/><circle cx="14.5" cy="9" r="1.3"/><circle cx="12" cy="14.5" r="1.3"/>',
  olfato: '<circle cx="10" cy="10" r="4.2"/>',
  escudo: '<path d="M12 6v12c-3-1.2-5-3.8-5-7V7.8z"/>',
  corazon: '<circle cx="8.6" cy="10" r="1.6" fill="#fff"/>',
};
const icono = (tipo, color = '#ff8fb1') =>
  `<svg viewBox="0 0 24 24"><g fill="#2a1b2e" stroke="#2a1b2e" stroke-width="3.4" stroke-linejoin="round">${ICONOS[tipo] || ''}</g>` +
  `<g fill="#fffaf0">${ICONOS[tipo] || ''}</g><g fill="${color}" opacity=".85">${DETALLES[tipo] || ''}</g>` +
  '<path d="M6 5.5c1.5-1.2 3.4-1.6 5-1.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".9"/></svg>';

const SVG_PAUSA = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg>';
const SVG_SONIDO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/></svg>';
const SVG_MUDO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="m17 9 5 6M22 9l-5 6"/></svg>';
const SVG_RUNA = '<svg viewBox="0 0 24 24" fill="#ffc94d"><ellipse cx="12" cy="15" rx="5" ry="4.5"/><circle cx="6" cy="9" r="2"/><circle cx="10" cy="5.5" r="2"/><circle cx="14" cy="5.5" r="2"/><circle cx="18" cy="9" r="2"/></svg>';

const urlVideo = (inicio) => `https://www.youtube.com/watch?v=${VIDEO_ID}&t=${inicio}s`;

/**
 * @param {HTMLElement} contenedor Con alto definido. Se llena por completo.
 * @returns {() => void} desmontar
 */
export function montarVillaPug(contenedor) {
  if (!document.getElementById('vp-estilos')) {
    const st = document.createElement('style');
    st.id = 'vp-estilos';
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  if (!document.getElementById('vp-fuente')) {
    const ln = document.createElement('link');
    ln.id = 'vp-fuente';
    ln.rel = 'stylesheet';
    ln.href = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&display=swap';
    document.head.appendChild(ln);
  }

  const raiz = document.createElement('div');
  raiz.className = 'vp';
  raiz.innerHTML = `
    <canvas></canvas>
    <div class="vp-hud" data-hud hidden>
      <div class="vp-barra">
        <div class="vp-chip vp-mundo"><b data-mundo></b><div class="vp-puntos" data-salas></div></div>
        <div class="vp-chip vp-marcador"><small>PUNTOS</small><span data-puntos>0</span></div>
        <button class="vp-chip vp-boton-hud" data-mudo aria-label="Sonido"></button>
        <button class="vp-chip vp-boton-hud" data-pausa aria-label="Pausa">${SVG_PAUSA}</button>
      </div>
      <div class="vp-heroes" data-heroes></div>
      <div class="vp-chip vp-jefe" data-jefe hidden><b data-jefe-nombre></b><div class="vp-tubo"><i data-jefe-vida></i></div></div>
      <div class="vp-abajo"><div class="vp-chip vp-runa" data-runa>${SVG_RUNA}<div><span data-runa-texto>Runa de las Patas</span><div class="vp-tubo"><i data-runa-vida></i></div></div></div></div>
    </div>
    <div class="vp-aviso" data-aviso></div>
    <div class="vp-pantalla" data-p="inicio">
      <div class="vp-panel">
        <div class="vp-retrato"><div class="vp-cara">${CARAS.matias}</div><div class="vp-cara">${CARAS.gio}</div></div>
        <h1>Villa Pug</h1>
        <p class="vp-sub">Capítulo 1 · El Hechizo del Estambre Púrpura</p>
        <p>La bruja embrujó a los gatos del barrio con su estambre. El detective <b>Matías</b> y la valiente <b>Gio</b> los van a liberar y a rescatar a las nietas de la Abuelita.</p>
        <div class="vp-acciones">
          <button class="vp-btn" data-jugar="1"><span class="vp-col">1 jugador<small>Tú eres Matías · Gio te acompaña</small></span></button>
          <button class="vp-btn lila" data-jugar="2"><span class="vp-col">2 jugadores en este teléfono<small>Izquierda: Matías · Derecha: Gio</small></span></button>
        </div>
        <p class="vp-nota">Arrastra el dedo para moverte. <b>Quieto, disparas solo.</b><br>Teclado: <span class="vp-tecla">WASD</span> Matías · <span class="vp-tecla">←↑↓→</span> Gio · <span class="vp-tecla">P</span> pausa</p>
        <p class="vp-nota" data-record></p>
      </div>
    </div>
    <div class="vp-pantalla" data-p="historia" hidden>
      <div class="vp-panel">
        <div class="vp-retrato" data-h-caras></div>
        <h2 data-h-titulo></h2>
        <div data-h-texto></div>
        <div data-h-video hidden></div>
        <div class="vp-acciones">
          <button class="vp-btn" data-continuar>Continuar</button>
          <button class="vp-btn suave" data-ver-video>▶ Ver esta parte del cuento</button>
          <a class="vp-enlace" data-h-enlace target="_blank" rel="noopener">Abrir el cuento en YouTube</a>
        </div>
      </div>
    </div>
    <div class="vp-pantalla" data-p="carta" hidden>
      <div class="vp-panel">
        <div class="vp-retrato"><div class="vp-cara">${CARAS.abuelita}</div></div>
        <h2>La Abuelita tejió tres regalos</h2>
        <p class="vp-sub" style="margin:0">Elige uno para el equipo</p>
        <div class="vp-cartas" data-cartas></div>
      </div>
    </div>
    <div class="vp-pantalla" data-p="pausa" hidden>
      <div class="vp-panel"><h2>Pausa</h2><p data-pausa-info></p>
        <div class="vp-acciones"><button class="vp-btn" data-seguir>Seguir jugando</button><button class="vp-btn suave" data-calma></button><button class="vp-btn suave" data-salir>Volver al inicio</button></div></div>
    </div>
    <div class="vp-pantalla" data-p="fin" hidden>
      <div class="vp-panel">
        <div class="vp-retrato"><div class="vp-cara">${CARAS.matias}</div><div class="vp-cara">${CARAS.gio}</div></div>
        <h2>¡Uy! El estambre ganó esta vez</h2>
        <p data-fin-texto></p>
        <div class="vp-acciones"><button class="vp-btn" data-otra>Intentar otra vez</button><button class="vp-btn suave" data-salir>Volver al inicio</button></div>
      </div>
    </div>
    <div class="vp-pantalla" data-p="victoria" hidden>
      <div class="vp-panel">
        <div class="vp-retrato"><div class="vp-cara">${CARAS.matias}</div><div class="vp-cara">${CARAS.gio}</div><div class="vp-cara">${CARAS.mona}</div><div class="vp-cara">${CARAS.maya}</div></div>
        <h1>¡Villa Pug está a salvo!</h1>
        <p>La runa brilló, la jaula se deshizo y las nietas volvieron a casa. La Abuelita terminó su bufanda… y tejió una para cada uno.</p>
        <p data-vic-texto></p>
        <div class="vp-acciones"><button class="vp-btn" data-otra>Jugar de nuevo</button>
          <a class="vp-btn lila" href="${urlVideo(0)}" target="_blank" rel="noopener">Ver el cuento completo</a></div>
        <p class="vp-nota">Fin del Capítulo 1</p>
      </div>
    </div>`;
  contenedor.appendChild(raiz);

  const $ = (s) => raiz.querySelector(s);
  const $$ = (s) => [...raiz.querySelectorAll(s)];
  const lienzo = $('canvas');
  const pantallas = Object.fromEntries($$('[data-p]').map((el) => [el.dataset.p, el]));

  let ultimo = null;
  let modoActual = 1;
  let firmaCartas = '';
  let firmaHistoria = '';
  let firmaHeroes = '';
  let avisoReloj = 0;
  /** Mientras suena el video, el juego se calla; al seguir se restaura. */
  let mudoAntesVideo = null;

  const fijar = (el, v) => { if (el && el.textContent !== String(v)) el.textContent = v; };

  function mostrar(cual) {
    for (const [n, el] of Object.entries(pantallas)) el.hidden = n !== cual;
    $('[data-hud]').hidden = !['jugando', 'carta', 'pausa'].includes(cual) && cual !== null;
  }

  function aviso(texto) {
    const el = $('[data-aviso]');
    el.textContent = texto;
    el.classList.add('ver');
    clearTimeout(avisoReloj);
    avisoReloj = setTimeout(() => el.classList.remove('ver'), 1400);
  }

  function pintarHistoria(h) {
    const firma = `${h.tipo}-${h.mundo}`;
    if (firma === firmaHistoria) return;
    firmaHistoria = firma;
    $('[data-h-titulo]').textContent = h.tipo === 'intro' ? h.titulo : '¡Mundo superado!';
    const caras = h.tipo === 'intro'
      ? (h.mundo === 1 ? ['abuelita', 'matias', 'gio'] : ['matias', 'gio'])
      : (MUNDOS[h.mundo].cautiva ? [MUNDOS[h.mundo].cautiva, 'matias', 'gio'] : ['matias', 'gio']);
    $('[data-h-caras]').innerHTML = caras.map((c) => `<div class="vp-cara">${CARAS[c]}</div>`).join('');
    $('[data-h-texto]').innerHTML = h.parrafos.map((p, i) => `<p class="aparece" style="animation-delay:${0.15 + i * 0.5}s">${p}</p>`).join('');
    const vid = $('[data-h-video]');
    vid.hidden = true;
    vid.innerHTML = '';
    // El video de cada mundo se ofrece al terminarlo, como premio.
    const verBtn = $('[data-ver-video]');
    verBtn.hidden = h.tipo !== 'cierre';
    const enlace = $('[data-h-enlace]');
    enlace.hidden = h.tipo !== 'cierre';
    enlace.href = urlVideo(h.video[0]);
    $('[data-continuar]').textContent = h.tipo === 'intro' ? '¡Vamos!' : (h.mundo === MUNDOS.length - 1 ? 'Ver el final' : 'Seguir la aventura');
  }

  function verVideo() {
    const h = ultimo?.historia;
    if (!h) return;
    const vid = $('[data-h-video]');
    if (!vid.hidden) return;
    const [a, b] = h.video;
    vid.innerHTML = `<div class="vp-video"><iframe src="https://www.youtube-nocookie.com/embed/${VIDEO_ID}?start=${a}&end=${b}&rel=0&playsinline=1&autoplay=1"
      title="Villa Pug: Un Cuento Mágico" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`;
    vid.hidden = false;
    if (mudoAntesVideo === null) mudoAntesVideo = juego.silenciado();
    juego.silenciar(true);
    $('[data-ver-video]').hidden = true;
  }

  function pintarCartas(e) {
    const firma = e.cartas.join(',');
    if (firma === firmaCartas) return;
    firmaCartas = firma;
    const caja = $('[data-cartas]');
    caja.innerHTML = '';
    e.cartas.forEach((clave, i) => {
      const c = CARTAS[clave];
      const nivel = e.mejoras[clave] || 0;
      const b = document.createElement('button');
      b.className = 'vp-carta';
      b.style.color = c.color;
      const pips = c.max > 1
        ? `<div class="vp-pips">${Array.from({ length: c.max }, (_, k) => `<i class="${k < nivel ? 'ya' : k === nivel ? 'nuevo' : ''}"></i>`).join('')}</div>`
        : '';
      b.innerHTML = `<div class="vp-icono">${icono(c.icono, c.color)}</div><div><b>${c.nombre}</b><span>${c.texto}</span>${pips}</div>`;
      b.addEventListener('click', () => juego.elegirCarta(i));
      caja.appendChild(b);
    });
  }

  function pintarHud(e) {
    fijar($('[data-mundo]'), `Mundo ${e.mundo + 1} · ${e.nombreMundo}`);
    fijar($('[data-puntos]'), e.puntos);
    const salas = $('[data-salas]');
    if (salas.childElementCount !== e.salasMundo) {
      salas.innerHTML = Array.from({ length: e.salasMundo }, (_, i) => `<i class="vp-punto${i === e.salasMundo - 1 ? ' jefe' : ''}"></i>`).join('');
    }
    [...salas.children].forEach((p, i) => {
      p.classList.toggle('ya', i < e.sala - 1);
      p.classList.toggle('ahora', i === e.sala - 1);
    });

    const firma = e.heroes.map((h) => h.clave + h.ia).join() + '|' + e.ayudantes.join();
    const caja = $('[data-heroes]');
    if (firma !== firmaHeroes) {
      firmaHeroes = firma;
      caja.innerHTML = e.heroes.map((h) => `
        <div class="vp-chip vp-heroe" data-h="${h.clave}"><div class="vp-cara">${CARAS[h.clave]}</div>
          <div class="vp-vida"><span>${h.nombre}${h.ia ? ' · IA' : ''}</span><div class="vp-tubo"><i></i></div></div></div>`).join('') +
        e.ayudantes.map((a) => `<div class="vp-chip vp-heroe" style="padding:4px"><div class="vp-cara">${CARAS[a]}</div></div>`).join('');
    }
    for (const h of e.heroes) {
      const el = caja.querySelector(`[data-h="${h.clave}"]`);
      if (!el) continue;
      el.classList.toggle('caido', h.caido);
      // Sacudida roja de la ficha cuando baja la vida.
      if (el.dataset.vida && h.vida < Number(el.dataset.vida)) {
        el.classList.remove('golpe');
        void el.offsetWidth;
        el.classList.add('golpe');
      }
      el.dataset.vida = h.vida;
      const k = h.vida / h.vidaMax;
      const barra = el.querySelector('i');
      barra.style.width = `${Math.round(k * 100)}%`;
      barra.style.background = k > 0.35 ? '' : '#ff6b6b';
    }

    const jefe = $('[data-jefe]');
    jefe.hidden = !e.jefe;
    if (e.jefe) {
      fijar($('[data-jefe-nombre]'), e.jefe.nombre.toUpperCase());
      $('[data-jefe-vida]').style.width = `${Math.round((e.jefe.hp / e.jefe.hpMax) * 100)}%`;
    }

    const runa = $('[data-runa]');
    runa.classList.toggle('lista', e.runa.lista);
    $('[data-runa-vida]').style.width = `${Math.round((e.runa.lista ? e.runa.carga : e.runa.progreso) * 100)}%`;
    fijar($('[data-runa-texto]'), e.runa.lista ? (e.runa.carga > 0 ? '¡Cargando la runa!' : '¡Runa lista! Júntense') : 'Runa de las Patas');

    $('[data-mudo]').innerHTML = juego.silenciado() ? SVG_MUDO : SVG_SONIDO;
  }

  function alEstado(e) {
    const antes = ultimo;
    ultimo = e;
    modoActual = e.modo;
    fijar($('[data-record]'), e.record ? `Récord: ${e.record} puntos` : '');

    if (e.fase === 'inicio') mostrar('inicio');
    else if (e.fase === 'historia') { pintarHistoria(e.historia); mostrar('historia'); }
    else if (e.fase === 'carta') { pintarCartas(e); mostrar('carta'); }
    else if (e.fase === 'pausa') { fijar($('[data-pausa-info]'), `Mundo ${e.mundo + 1}, sala ${e.sala} · ${e.liberados} gatos liberados`); mostrar('pausa'); }
    else if (e.fase === 'fin') {
      fijar($('[data-fin-texto]'), `Liberaron ${e.liberados} gatos y llegaron al mundo ${e.mundo + 1}. Puntos: ${e.puntos}${e.puntos >= e.record && e.puntos ? ' · ¡nuevo récord!' : ''}`);
      mostrar('fin');
    } else if (e.fase === 'victoria') {
      fijar($('[data-vic-texto]'), `Liberaron ${e.liberados} gatos · ${e.puntos} puntos.`);
      mostrar('victoria');
    } else mostrar(null);

    if (e.fase !== 'carta') firmaCartas = '';
    if (e.fase !== 'historia') firmaHistoria = '';
    if (e.fase === 'jugando' || e.fase === 'carta' || e.fase === 'pausa') pintarHud(e);

    // Avisos grandes.
    if (antes && e.fase === 'jugando') {
      if (antes.fase === 'historia') aviso(e.nombreMundo);
      else if (antes.salaGlobal !== e.salaGlobal) aviso(e.esJefe ? '¡Cuidado!' : `Sala ${e.sala}`);
      else if (!antes.puerta && e.puerta) aviso('¡La puerta se abrió!');
      else if (!antes.runa.lista && e.runa.lista) aviso('¡Runa lista!');
      else if (antes.ayudantes.length < e.ayudantes.length) aviso(`¡${e.ayudantes.at(-1) === 'mona' ? 'Mona' : 'Maya'} se une!`);
    }
  }

  const juego = crearJuego(lienzo, { onEstado: alEstado, contenedor: raiz });
  function textoCalma() {
    $('[data-calma]').textContent = juego.calmado() ? 'Movimiento reducido: sí' : 'Movimiento reducido: no';
  }
  textoCalma();

  // Botones.
  raiz.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.jugar) juego.empezar(Number(b.dataset.jugar));
    else if (b.hasAttribute('data-continuar')) {
      if (mudoAntesVideo !== null) { juego.silenciar(mudoAntesVideo); mudoAntesVideo = null; }
      $('[data-h-video]').innerHTML = '';
      juego.continuar();
    }
    else if (b.hasAttribute('data-ver-video')) verVideo();
    else if (b.hasAttribute('data-pausa') || b.hasAttribute('data-seguir')) juego.alternarPausa();
    else if (b.hasAttribute('data-otra')) juego.empezar(modoActual);
    else if (b.hasAttribute('data-salir')) location.reload();
    else if (b.hasAttribute('data-calma')) { juego.calma(!juego.calmado()); textoCalma(); }
    else if (b.hasAttribute('data-mudo')) { juego.silenciar(!juego.silenciado()); $('[data-mudo]').innerHTML = juego.silenciado() ? SVG_MUDO : SVG_SONIDO; }
  });

  function alTecla(ev) {
    const f = juego.fase();
    const k = ev.key.toLowerCase();
    if (k === 'p' || k === 'escape') { if (f === 'jugando' || f === 'pausa') { ev.preventDefault(); juego.alternarPausa(); } return; }
    if (k === ' ' || k === 'enter') {
      if (f === 'inicio') { ev.preventDefault(); juego.empezar(1); }
      else if (f === 'historia') { ev.preventDefault(); juego.continuar(); }
      else if (f === 'fin' || f === 'victoria') { ev.preventDefault(); juego.empezar(modoActual); }
      return;
    }
    if (f === 'carta' && ['1', '2', '3'].includes(k)) juego.elegirCarta(Number(k) - 1);
  }
  window.addEventListener('keydown', alTecla);
  const alOcultar = () => { if (document.hidden) juego.pausar(); };
  document.addEventListener('visibilitychange', alOcultar);

  return Object.assign(
    function desmontar() {
      window.removeEventListener('keydown', alTecla);
      document.removeEventListener('visibilitychange', alOcultar);
      clearTimeout(avisoReloj);
      juego.destruir();
      raiz.remove();
    },
    { juego },
  );
}
