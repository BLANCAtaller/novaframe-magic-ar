/**
 * Interfaz de Villa Pug en DOM puro: HUD, historia, regalos y pantallas.
 *
 * Es la misma para la página de Next.js y para el artifact de claude.ai, así
 * que solo hay un lugar donde se cambia. `montarVillaPug(contenedor)` crea
 * todo dentro del contenedor y devuelve una función para desmontarlo.
 */

import { crearJuego } from './motor.js';
import { AYUDANTES, CARTAS, VIDEO_ID, MUNDOS, DIFICULTADES, CLAVES_DIFICULTAD, HABLANTES, RAMAS, HABILIDADES, puedeAprender } from './datos.js';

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
.vp-video iframe,.vp-video video{position:absolute;inset:0;width:100%;height:100%;border:0;object-fit:contain;background:#000}
.vp-video{box-shadow:0 0 0 3px #ffc94d,0 10px 28px rgba(0,0,0,.45);animation:vp-cine-entra .45s cubic-bezier(.2,1.4,.4,1)}
@keyframes vp-cine-entra{from{transform:scale(.86);opacity:0}to{transform:none;opacity:1}}
.vp-cine{position:relative;width:100%;aspect-ratio:21/9;border-radius:14px;overflow:hidden;margin:2px 0 8px;background:#120a1c;box-shadow:inset 0 0 0 2px rgba(255,201,77,.55)}
.vp-cine video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:saturate(1.15)}
.vp-cine::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(18,10,28,.45),transparent 30%,transparent 70%,rgba(18,10,28,.6));pointer-events:none}
.vp-cine span{position:absolute;left:10px;bottom:7px;z-index:1;font-size:10.5px;letter-spacing:.18em;text-transform:uppercase;color:#ffd98a;text-shadow:0 1px 3px #000}
.vp-fondo-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 1.2s;pointer-events:none}
.vp-fondo-video.lista{opacity:.55}
.vp-pantalla[data-p="inicio"] > .vp-panel{position:relative;z-index:1}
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
.vp-heroe.peligro{box-shadow:0 0 0 2px #ff5b6b,0 0 16px rgba(255,70,90,.7);animation:vp-peligro .7s ease-in-out infinite}
@keyframes vp-peligro{50%{box-shadow:0 0 0 2px #ff5b6b,0 0 4px rgba(255,70,90,.2)}}
/* Dificultad */
.vp-dif{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:4px 0 6px;padding:4px;border-radius:16px;background:#efdcc0}
.vp-dif button{border-radius:12px;padding:8px 4px;font-weight:700;font-size:14px;color:#7a5a46;transition:background .15s,transform .1s}
.vp-dif button.si{background:#fff8ec;color:#7a3fb8;box-shadow:0 2px 0 #d2b690}
.vp-dif button[data-dif=leyenda].si{color:#c2245a}
.vp-dif-texto{font-size:12.5px;color:#7a6272;margin:0 0 4px;min-height:1.3em}
/* Cuento con diálogos */
.vp-cuento{padding-top:18px}
.vp-cuento h2{margin-bottom:6px}
.vp-dialogo{position:relative;text-align:left;margin:38px 0 4px;padding:14px 14px 12px 14px;border-radius:18px;background:#fffdf8;
  box-shadow:0 0 0 2.5px var(--quien,#7a3fb8) inset,0 6px 0 rgba(0,0,0,.06);cursor:pointer;min-height:132px}
.vp-quien{display:flex;align-items:center;gap:10px;margin:-36px 0 8px -4px}
.vp-quien .vp-cara{width:64px;height:64px;box-shadow:0 0 0 3px #fff,0 0 0 5.5px var(--quien,#7a3fb8),0 6px 14px rgba(0,0,0,.2);animation:vp-pop .4s cubic-bezier(.2,1.6,.4,1)}
.vp-quien b{background:var(--quien,#7a3fb8);color:#fff;font-size:14px;padding:4px 12px;border-radius:999px;margin-top:22px;box-shadow:0 2px 0 rgba(0,0,0,.15)}
.vp-quien.bruja .vp-cara{animation:vp-pop .4s cubic-bezier(.2,1.6,.4,1),vp-tiembla .25s .4s 2}
@keyframes vp-pop{from{transform:scale(.4) rotate(-12deg);opacity:0}}
@keyframes vp-tiembla{25%{transform:translateX(-3px) rotate(-3deg)}75%{transform:translateX(3px) rotate(3deg)}}
.vp-linea{font-size:16.5px!important;line-height:1.45!important;color:#3a2638!important;margin:0!important;min-height:3em}
.vp-linea.narra{font-style:italic;color:#5a4060!important}
.vp-pasos{display:flex;gap:5px;justify-content:center;margin-top:10px}
.vp-pasos i{width:7px;height:7px;border-radius:50%;background:#e6d2b6;transition:all .2s}
.vp-pasos i.ya{background:var(--quien,#7a3fb8);opacity:.45}
.vp-pasos i.ahora{background:var(--quien,#7a3fb8);width:18px;border-radius:4px}
.vp-sigue{position:absolute;right:12px;bottom:8px;font-size:12px;color:#b09080;animation:vp-flota 1s ease-in-out infinite}
.vp-saltar{position:absolute;top:10px;right:12px;font-size:12px;font-weight:600;color:#a08070;padding:4px 8px;border-radius:8px;background:#f4e6d0}
.vp-premio{margin:2px 0 14px}
.vp-estrellas{display:flex;justify-content:center;gap:6px;margin:0 0 8px}
.vp-estrellas svg{width:54px;height:54px;opacity:0;animation:vp-estrella .55s cubic-bezier(.2,1.8,.4,1) forwards;filter:drop-shadow(0 3px 0 rgba(0,0,0,.15))}
.vp-estrellas svg:nth-child(2){width:66px;height:66px;margin-top:-10px;animation-delay:.25s}.vp-estrellas svg:nth-child(3){animation-delay:.5s}
@keyframes vp-estrella{from{opacity:0;transform:scale(2.4) rotate(-40deg)}to{opacity:1;transform:none}}
.vp-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.vp-stats div{background:#fffaf2;border-radius:12px;padding:6px 2px;box-shadow:0 0 0 1.5px #ecd6b4 inset;animation:vp-sube .4s .7s backwards}
.vp-stats b{display:block;font-size:18px;color:#7a3fb8}
.vp-stats span{font-size:10.5px;color:#8a7080;font-weight:600}
/* Banner de sala liberada / jefe */
.vp-banner{position:absolute;left:0;right:0;top:24%;display:grid;place-items:center;pointer-events:none;z-index:3}
.vp-banner[hidden]{display:none}
.vp-rayos{position:absolute;width:340px;height:340px;border-radius:50%;
  background:repeating-conic-gradient(from 0deg,rgba(255,216,107,.35) 0 10deg,transparent 10deg 20deg);
  -webkit-mask:radial-gradient(circle,#000 20%,transparent 68%);mask:radial-gradient(circle,#000 20%,transparent 68%);
  animation:vp-gira 6s linear infinite,vp-aparece 1.9s ease-out forwards}
.vp-cinta{position:relative;text-align:center;padding:10px 34px 12px;color:#4a2a10;
  background:linear-gradient(180deg,#ffe28a,#ffb92e);border-radius:14px;box-shadow:0 5px 0 #c9871b,0 12px 30px rgba(0,0,0,.35);
  animation:vp-cinta 1.9s cubic-bezier(.2,1.5,.4,1) forwards}
.vp-cinta::before,.vp-cinta::after{content:'';position:absolute;top:12px;width:30px;height:100%;background:#e8a020;z-index:-1;border-radius:4px}
.vp-cinta::before{left:-18px;clip-path:polygon(0 0,100% 0,100% 100%,0 100%,30% 50%)}
.vp-cinta::after{right:-18px;clip-path:polygon(0 0,100% 0,70% 50%,100% 100%,0 100%)}
.vp-cinta b{display:block;font-size:clamp(24px,7.5vw,36px);line-height:1.05;letter-spacing:-.01em;text-shadow:0 2px 0 rgba(255,255,255,.5)}
.vp-cinta small{display:block;font-size:13px;font-weight:600;opacity:.85;margin-top:2px}
.vp-banner.jefe .vp-cinta{background:linear-gradient(180deg,#c98bff,#7b2cc9);color:#fff;box-shadow:0 5px 0 #4e1a8a,0 12px 30px rgba(0,0,0,.4)}
.vp-banner.jefe .vp-cinta::before,.vp-banner.jefe .vp-cinta::after{background:#5a1f9e}
.vp-banner.jefe .vp-cinta b{text-shadow:0 2px 0 rgba(0,0,0,.25)}
.vp-banner.jefe .vp-rayos{background:repeating-conic-gradient(from 0deg,rgba(200,80,255,.35) 0 10deg,transparent 10deg 20deg)}
@keyframes vp-cinta{0%{transform:scale(.2) rotate(-8deg);opacity:0}14%{transform:scale(1.12) rotate(2deg);opacity:1}24%{transform:scale(1) rotate(0)}82%{transform:scale(1);opacity:1}100%{transform:scale(.9) translateY(-30px);opacity:0}}
@keyframes vp-aparece{0%{opacity:0;transform:scale(.3)}15%{opacity:1}80%{opacity:1}100%{opacity:0;transform:scale(1.2)}}
@keyframes vp-gira{to{rotate:360deg}}
.vp-confeti{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:4}
.vp-confeti i{position:absolute;top:-12px;width:9px;height:14px;border-radius:2px;animation:vp-cae linear forwards}
@keyframes vp-cae{to{transform:translate(var(--dx),110vh) rotate(var(--r));opacity:.9}}
/* Regalos de la Abuelita: entran volteándose, con rareza */
.vp-globo{position:relative;display:inline-block;background:#fff;border-radius:14px;padding:6px 12px;font-size:14px;font-weight:600;color:#c2456f;
  box-shadow:0 2px 0 #ecd6b4;margin:0 0 8px;animation:vp-pop .4s .1s cubic-bezier(.2,1.6,.4,1) backwards}
.vp-globo::before{content:'';position:absolute;top:-7px;left:50%;margin-left:-7px;border:7px solid transparent;border-top:0;border-bottom-color:#fff}
.vp-cartas{perspective:900px}
.vp-carta{position:relative;overflow:hidden;animation:vp-voltea .55s cubic-bezier(.2,1.3,.4,1) backwards;transform-origin:50% 50%}
.vp-carta:nth-child(2){animation-delay:.12s}.vp-carta:nth-child(3){animation-delay:.24s}
@keyframes vp-voltea{from{transform:rotateY(100deg) scale(.8);opacity:0}}
.vp-carta.rara{box-shadow:0 0 0 2.5px #58a8ff inset,0 0 16px rgba(88,168,255,.45),0 4px 0 rgba(0,0,0,.08)}
.vp-carta.epica{box-shadow:0 0 0 2.5px #b05cff inset,0 0 22px rgba(176,92,255,.6),0 4px 0 rgba(0,0,0,.08);background:linear-gradient(160deg,#fffaf2 60%,#f4e4ff)}
.vp-carta.rara::after,.vp-carta.epica::after{content:'';position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.75) 50%,transparent 65%);transform:translateX(-120%);animation:vp-destello 2.6s 0.7s ease-in-out infinite}
@keyframes vp-destello{40%,100%{transform:translateX(120%)}}
.vp-rareza{position:absolute;top:6px;right:8px;font-size:9.5px;font-weight:800;letter-spacing:.08em;padding:2px 7px;border-radius:6px;color:#fff;background:#58a8ff}
.vp-carta.epica .vp-rareza{background:linear-gradient(90deg,#b05cff,#ff5fd2)}
.vp-carta.elegida{animation:vp-elegida .6s cubic-bezier(.2,1.5,.4,1) forwards;z-index:2}
.vp-carta.fuera{animation:vp-fuera .4s ease-in forwards}
@keyframes vp-elegida{30%{transform:scale(1.08)}100%{transform:scale(1.04);box-shadow:0 0 0 3px #ffc94d inset,0 0 30px rgba(255,201,77,.9)}}
@keyframes vp-fuera{to{transform:translateY(20px) scale(.9);opacity:0}}
/* ── Diseño general: tema de tejido (puntadas, ovillos) ── */
.vp-pantalla{background:radial-gradient(ellipse at 50% 30%,rgba(70,34,96,.6),rgba(16,9,24,.9)),
  radial-gradient(circle,rgba(255,220,150,.16) 1.5px,transparent 2px) 0 0/28px 28px;animation:vp-entra .35s ease-out,vp-deriva 24s linear infinite}
@keyframes vp-deriva{to{background-position:0 0,28px 280px}}
/* ── Arte del cuento (ilustraciones del autor) ── */
.vp-pantalla[data-p="inicio"]{background:linear-gradient(180deg,rgba(16,9,24,.15),rgba(16,9,24,.55) 55%,rgba(16,9,24,.92)),var(--arte-portada) 62% 35%/cover no-repeat,#1a0f24;animation:vp-entra .35s ease-out}
.vp-pantalla[data-p="historia"]{background:linear-gradient(180deg,rgba(22,12,34,.55),rgba(16,9,24,.88)),var(--arte-plaza) center/cover no-repeat,#1a0f24;animation:vp-entra .35s ease-out}
.vp-pantalla[data-p="inicio"] > .vp-panel{background-color:rgba(255,248,236,.94)}
.vp-avance{position:relative;margin:12px 0 4px;border-radius:16px;overflow:hidden;aspect-ratio:3/1;background:#2a1a10 var(--arte-canon) center/cover no-repeat;box-shadow:0 6px 18px rgba(0,0,0,.35);text-align:left}
.vp-avance::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(20,8,4,.85),rgba(20,8,4,.1) 70%)}
.vp-avance > div{position:absolute;left:14px;top:50%;transform:translateY(-50%);z-index:1;color:#fff3dc;max-width:62%}
.vp-avance small{display:block;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#ffc14d}
.vp-avance b{display:block;font-size:19px;line-height:1.1;margin:2px 0}
.vp-avance span{font-size:12.5px;opacity:.9}
.vp-panel{position:relative;background:
  repeating-linear-gradient(45deg,rgba(214,180,120,.07) 0 6px,transparent 6px 12px),
  repeating-linear-gradient(-45deg,rgba(214,180,120,.07) 0 6px,transparent 6px 12px),
  linear-gradient(180deg,#fff9ee,#f6e5c8)}
.vp-panel::before{content:'';position:absolute;inset:11px;border:2px dashed rgba(196,150,90,.55);border-radius:17px;pointer-events:none}
.vp-panel::after{content:'';position:absolute;top:-14px;right:22px;width:34px;height:34px;border-radius:50%;
  background:repeating-linear-gradient(60deg,transparent 0 4px,rgba(255,255,255,.35) 4px 6px),radial-gradient(circle at 35% 30%,#d9a8ff,#8a4ad8 70%);
  box-shadow:0 3px 0 #5d2a9e,0 6px 12px rgba(0,0,0,.25);animation:vp-ovillo 4s ease-in-out infinite}
@keyframes vp-ovillo{50%{transform:rotate(25deg) translateY(-3px)}}
.vp-panel > *{position:relative}
.vp-logo{margin:2px 0 2px;line-height:.9;font-weight:700;letter-spacing:-.02em}
.vp-logo .vp-villa{display:block;font-size:20px;color:#c2456f;letter-spacing:.3em;text-transform:uppercase;margin-bottom:2px}
.vp-logo .vp-pug{display:inline-flex;font-size:clamp(54px,16vw,72px)}
.vp-logo .vp-pug span{display:inline-block;background:linear-gradient(180deg,#c49bff 10%,#7a3fb8 80%);-webkit-background-clip:text;background-clip:text;color:transparent;
  -webkit-text-stroke:2px #4e1a8a;filter:drop-shadow(0 4px 0 #4e1a8a) drop-shadow(0 8px 10px rgba(78,26,138,.3));animation:vp-letra 2.8s ease-in-out infinite}
.vp-logo .vp-pug span:nth-child(2){animation-delay:.15s}.vp-logo .vp-pug span:nth-child(3){animation-delay:.3s}
@keyframes vp-letra{0%,70%,100%{transform:none}80%{transform:translateY(-8px) rotate(-4deg)}90%{transform:translateY(0) scaleY(.92)}}
.vp-cinta-sub{display:inline-block;margin:8px 0 10px;padding:5px 16px;border-radius:999px;background:#7a3fb8;color:#fff;font-size:13px;font-weight:600;box-shadow:0 3px 0 #4e1a8a}
.vp-btn{position:relative;overflow:hidden}
.vp-btn::after{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.55) 50%,transparent 60%);transform:translateX(-120%);animation:vp-destello 3.4s 1s ease-in-out infinite;pointer-events:none}
.vp-btn.suave::after{display:none}
.vp-btn svg{width:30px;height:30px;flex:none}
.vp-retrato .vp-cara{animation:vp-pop .5s cubic-bezier(.2,1.6,.4,1) backwards}
.vp-retrato .vp-cara:nth-child(2){animation-delay:.1s}.vp-retrato .vp-cara:nth-child(3){animation-delay:.2s}.vp-retrato .vp-cara:nth-child(4){animation-delay:.3s}
/* HUD */
.vp-chip{background:linear-gradient(180deg,rgba(52,30,66,.82),rgba(30,16,40,.82))}
.vp-marcador{display:flex;align-items:center;gap:6px}
.vp-marcador svg{width:22px;height:22px;flex:none}
.vp-marcador span{display:inline-block;font-size:16px;font-weight:700;color:var(--oro)}
.vp-marcador.sube span{animation:vp-sube-num .35s cubic-bezier(.2,1.8,.4,1)}
@keyframes vp-sube-num{40%{transform:scale(1.35);color:#fff}}
.vp-tubo{position:relative;box-shadow:inset 0 1px 2px rgba(0,0,0,.4)}
.vp-tubo i{position:relative;background:linear-gradient(180deg,#9dff8a,#45c45a)!important;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.5)}
.vp-tubo.bajo i{background:linear-gradient(180deg,#ff9a9a,#e8445a)!important}
.vp-tubo s{position:absolute;left:0;top:0;bottom:0;border-radius:9px;background:#fff6e6;opacity:.75;transition:width .5s .35s ease-out}
.vp-jefe .vp-tubo i{background:linear-gradient(180deg,#e09bff,#9b4be0 60%,#ff5fd2)!important}
.vp-runa .vp-tubo i{background:linear-gradient(180deg,#fff0a8,#ffc94d)!important}
.vp-jefe b::before{content:'👑 '}
.vp-jefe{animation:vp-pop .5s cubic-bezier(.2,1.6,.4,1)}
.vp-vida span{display:flex;justify-content:space-between;gap:6px}
.vp-vida em{font-style:normal;opacity:.75;font-variant-numeric:tabular-nums}
.vp-pausa-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:6px 0 4px}
.vp-pausa-stats div{background:#fffaf2;border-radius:12px;padding:8px 2px;box-shadow:0 0 0 1.5px #ecd6b4 inset}
.vp-pausa-stats b{display:block;font-size:19px;color:#7a3fb8}
.vp-pausa-stats span{font-size:11px;color:#8a7080;font-weight:600}
.vp-triste .vp-cara{filter:saturate(.7);animation:vp-triste 2.4s ease-in-out infinite}
@keyframes vp-triste{50%{transform:translateY(3px) rotate(-4deg)}}
/* ── Árbol de habilidades ── */
.vp-nivelbar{display:flex;align-items:center;gap:8px;margin:2px 0 8px;padding:6px 8px 6px 6px;border-radius:14px;background:#fffaf2;box-shadow:0 0 0 1.5px #ecd6b4 inset}
.vp-insignia{flex:none;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:15px;color:#fff;
  background:radial-gradient(circle at 35% 30%,#c9a4ff,#7a3fb8);box-shadow:0 2px 0 #4e1a8a,inset 0 0 0 2px rgba(255,255,255,.35)}
.vp-nivelbar .vp-col2{flex:1;min-width:0;text-align:left}
.vp-nivelbar small{display:block;font-size:11px;color:#8a7080;font-weight:600;margin-bottom:3px}
.vp-nivelbar .vp-tubo{height:8px;background:#ecdcc4}
.vp-tubo.xp i{background:linear-gradient(180deg,#e0c0ff,#9a5ae8)!important}
.vp-btn-arbol{flex:none;display:flex;align-items:center;gap:5px;padding:8px 11px;border-radius:12px;font-weight:700;font-size:13px;color:#fff;
  background:linear-gradient(180deg,#7fd36a,#3f9e4a);box-shadow:0 3px 0 #2b7a35;position:relative}
.vp-btn-arbol svg{width:18px;height:18px}
.vp-btn-arbol em{position:absolute;top:-7px;right:-7px;min-width:19px;height:19px;border-radius:10px;background:#ff5b6b;color:#fff;font-style:normal;font-size:11px;
  display:grid;place-items:center;padding:0 4px;box-shadow:0 0 0 2px #fff;animation:vp-latido 1.1s ease-in-out infinite}
.vp-btn-arbol em:empty{display:none}
.vp-arbol{width:min(100%,520px);padding:20px 14px 16px}
.vp-pantalla > .vp-panel{margin:auto}
.vp-pantalla{align-items:flex-start}
.vp-fila-hud{display:flex;gap:8px;align-items:center}
.vp-fila-hud .vp-heroes{flex-wrap:wrap;min-width:0}
.vp-fila-hud .vp-nivel-hud{margin-left:auto;flex:none}
.vp-ar-puntos{display:inline-flex;align-items:center;gap:6px;font-weight:700;color:#3f9e4a;font-size:14px;margin:0 0 8px}
.vp-ar-puntos b{font-size:20px}
.vp-ramas{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
.vp-rama{display:flex;flex-direction:column;align-items:center;gap:0;padding:6px 2px 8px;border-radius:14px;background:rgba(255,255,255,.45)}
.vp-rama-cab{display:flex;flex-direction:column;align-items:center;gap:2px;margin-bottom:6px}
.vp-rama-cab .vp-cara{width:38px;height:38px;box-shadow:0 0 0 2.5px var(--rama)}
.vp-rama-cab b{font-size:12.5px;color:var(--rama);line-height:1.1}
.vp-rama-cab span{font-size:9.5px;color:#8a7080;line-height:1.1}
.vp-nodo{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:0}
.vp-nodo + .vp-nodo{margin-top:12px}
.vp-nodo + .vp-nodo::before{content:'';position:absolute;top:-12px;left:50%;width:4px;height:12px;margin-left:-2px;border-radius:2px;background:#e0ccae}
.vp-nodo.conectado::before{background:var(--rama)}
.vp-circulo{width:50px;height:50px;border-radius:50%;display:grid;place-items:center;background:#efe2cc;box-shadow:0 3px 0 #d2b690;transition:transform .15s}
.vp-circulo svg{width:30px;height:30px}
.vp-nodo.bloqueada .vp-circulo{filter:grayscale(1);opacity:.5}
.vp-nodo.disponible .vp-circulo{background:#fffaf2;box-shadow:0 0 0 3px var(--rama),0 3px 0 #d2b690,0 0 14px var(--rama);animation:vp-latido 1.2s ease-in-out infinite}
.vp-nodo.aprendida .vp-circulo{background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.6),transparent 50%),var(--rama);box-shadow:0 3px 0 rgba(0,0,0,.25),inset 0 0 0 2px rgba(255,255,255,.4)}
.vp-nodo.elegido .vp-circulo{transform:scale(1.12);outline:3px solid #2a1b2e;outline-offset:2px}
.vp-nodo.recien .vp-circulo{animation:vp-aprende .6s cubic-bezier(.2,1.8,.4,1)}
@keyframes vp-aprende{0%{transform:scale(.6)}50%{transform:scale(1.35) rotate(10deg)}100%{transform:scale(1.12)}}
.vp-candado{position:absolute;top:30px;right:calc(50% - 30px);font-size:13px}
.vp-nodo .vp-pips{margin-top:0}
.vp-nodo .vp-pips i{width:8px;height:4px}
.vp-nodo .vp-pips i.ya{background:var(--rama);opacity:1}
.vp-ar-detalle{margin:12px 0 0;padding:12px;border-radius:16px;background:#fffdf8;box-shadow:0 0 0 2px var(--rama,#e6d2b6) inset;text-align:left;min-height:88px}
.vp-ar-detalle h3{margin:0 0 2px;font-size:17px;color:var(--rama,#7a3fb8)}
.vp-ar-detalle p{margin:0 0 8px!important;font-size:14px!important}
.vp-ar-detalle .vp-fila{display:flex;align-items:center;gap:8px;justify-content:space-between}
.vp-ar-detalle small{font-size:12px;color:#8a7080;font-weight:600}
.vp-aprender{border-radius:12px;padding:9px 14px;font-weight:700;font-size:14px;color:#fff;background:linear-gradient(180deg,#7fd36a,#3f9e4a);box-shadow:0 3px 0 #2b7a35}
.vp-aprender:disabled{background:#d8c8b0;box-shadow:0 3px 0 #bba78a;color:#fff8ec;cursor:default}
.vp-hud .vp-nivel-hud{display:flex;align-items:center;gap:6px;padding:4px 10px 4px 4px;border-radius:999px}
.vp-nivel-hud .vp-insignia{width:28px;height:28px;font-size:12px}
.vp-nivel-hud .vp-tubo{width:46px;height:6px}
@media (max-width:360px){.vp-circulo{width:42px;height:42px}.vp-circulo svg{width:24px;height:24px}}
@media (min-width:700px){.vp-hud{padding:14px 16px}.vp-chip{font-size:14px}}
/* ── Mundo abierto ── */
.vp-btn.verde{background:linear-gradient(180deg,#8ee07a,#4caf6a);color:#fff;box-shadow:0 4px 0 #2f8a4a,0 8px 16px rgba(47,138,74,.3)}
.vp-btn.verde:active{box-shadow:0 1px 0 #2f8a4a}
.vp-btn .vp-nuevo{position:absolute;top:6px;right:10px;font-size:10px;font-weight:700;letter-spacing:.08em;background:#fff;color:#2f8a4a;border-radius:999px;padding:1px 7px}
.vp-hud-aldea .vp-mundo small{font-size:11px;opacity:.8;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vp-mision{pointer-events:auto;cursor:pointer;align-self:flex-start;max-width:min(58%,300px);text-align:left;background:rgba(32,18,40,.78);
  backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);border:1.5px solid rgba(255,246,230,.16);border-left:4px solid var(--oro);
  border-radius:14px;padding:7px 12px 8px;box-shadow:0 4px 14px rgba(0,0,0,.25);color:var(--crema);margin-inline:max(0px,calc((100% - 620px)/2)) 0}
.vp-mision small{display:block;font-size:10px;letter-spacing:.1em;font-weight:700;color:var(--oro);opacity:.9}
.vp-mision b{display:block;font-size:14px;line-height:1.2}
.vp-mision span{display:block;font-size:12px;opacity:.85;line-height:1.3;margin-top:2px}
.vp-mision em{display:inline-block;margin-top:5px;font-style:normal;font-weight:700;font-size:12px;background:var(--oro);color:var(--tinta);border-radius:999px;padding:1px 9px}
.vp-mision.nueva{animation:vp-pop .5s cubic-bezier(.2,1.6,.4,1)}
.vp-accion{pointer-events:auto;display:flex;align-items:center;gap:8px;min-height:54px;padding:10px 22px;border-radius:999px;font-weight:700;font-size:17px;
  background:linear-gradient(180deg,#ffd76a,#ffb43a);color:var(--tinta);box-shadow:0 4px 0 #c98a1a,0 10px 24px rgba(0,0,0,.35);
  margin-bottom:max(6px,env(safe-area-inset-bottom));animation:vp-latido 1.4s ease-in-out infinite}
.vp-accion svg{width:22px;height:22px}
.vp-accion.cerrado{background:linear-gradient(180deg,#cdbfdc,#a594bc);box-shadow:0 4px 0 #7a6a92,0 10px 24px rgba(0,0,0,.35);animation:none}
.vp-accion:active{transform:translateY(3px);box-shadow:0 1px 0 #c98a1a}
@keyframes vp-latido{50%{transform:scale(1.05)}}
.vp-diario{list-style:none;margin:10px 0 4px;padding:0;display:grid;gap:6px;text-align:left;max-height:46vh;overflow-y:auto}
.vp-diario li{display:flex;gap:10px;align-items:flex-start;background:#fffaf0;border:1.5px solid #ecd9b8;border-radius:12px;padding:8px 10px}
.vp-diario li i{flex:none;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:700;font-size:13px;background:#efe0c8;color:#9a7a5a}
.vp-diario li b{display:block;font-size:14px;color:var(--tinta)}
.vp-diario li span{display:block;font-size:12px;color:#6a5262;line-height:1.3}
.vp-diario li.hecha{opacity:.7}.vp-diario li.hecha i{background:#6ee07a;color:#fff}
.vp-diario li.activa,.vp-diario li.nueva{border-color:var(--oro);box-shadow:0 0 0 3px rgba(255,201,77,.3)}
.vp-diario li.activa i,.vp-diario li.nueva i{background:var(--oro);color:var(--tinta)}
.vp-diario li.bloqueada b{color:#a89484}.vp-diario li.bloqueada span{visibility:hidden}
@media (prefers-reduced-motion:reduce){.vp-accion{animation:none}}
/* En pantallas anchas las filas del HUD se quedan del ancho de un teléfono, centradas sobre la arena. */
.vp-barra,.vp-fila-hud{width:100%;max-width:620px;margin-inline:auto}
.vp-hud-aldea .vp-fila-hud{padding-right:0}
/* Tablet, laptop y PC: el juego ocupa toda la pantalla, así que los paneles y el HUD crecen con ella. */
@media (min-width:700px) and (min-height:700px){.vp-hud>*{zoom:1.15}}
@media (min-width:700px) and (min-height:940px){.vp-panel{zoom:1.15}.vp-hud>*{zoom:1.25}}
@media (min-width:1200px) and (min-height:1040px){.vp-panel{zoom:1.3}.vp-hud>*{zoom:1.35}}
@media (min-width:1700px) and (min-height:1300px){.vp-panel{zoom:1.45}.vp-hud>*{zoom:1.5}}
@media (min-width:900px) and (min-height:600px){.vp-panel{width:min(100%,480px)}}
/* Celular acostado: poca altura, paneles más compactos y regalos en dos columnas. */
@media (max-height:520px) and (orientation:landscape){
  .vp-pantalla{padding:10px}.vp-panel{zoom:.82;width:min(100%,640px)}.vp-hud>*{zoom:.85}
  .vp-cartas{grid-template-columns:1fr 1fr}.vp-desc{display:none}
}
@media (prefers-reduced-motion:reduce){.vp-rayos,.vp-carta::after,.vp-btn::after,.vp-pantalla,.vp-logo span,.vp-panel::after{animation:none!important}.vp-confeti{display:none}}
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
  maya: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#fff3c4"/><ellipse cx="30" cy="34" rx="22" ry="20" fill="#3a3330"/>
    <ellipse cx="12" cy="26" rx="7" ry="9" fill="#1e1a18" transform="rotate(-30 12 26)"/><ellipse cx="48" cy="26" rx="7" ry="9" fill="#1e1a18" transform="rotate(30 48 26)"/>
    <circle cx="22" cy="32" r="6" fill="#fff"/><circle cx="38" cy="32" r="6" fill="#fff"/><circle cx="23" cy="33" r="4" fill="#1a1210"/><circle cx="39" cy="33" r="4" fill="#1a1210"/>
    <ellipse cx="30" cy="43" rx="9" ry="6" fill="#1e1a18"/><path d="M38 12 l-7 -5 v10 z M38 12 l7 -5 v10 z" fill="#ffd35c"/></svg>`,
  chopper: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#ffe2dc"/><ellipse cx="30" cy="34" rx="22" ry="20" fill="#e3b47c"/>
    <ellipse cx="12" cy="26" rx="7" ry="9" fill="#2f2622" transform="rotate(-30 12 26)"/><ellipse cx="48" cy="26" rx="7" ry="9" fill="#2f2622" transform="rotate(30 48 26)"/>
    <circle cx="22" cy="32" r="6" fill="#fff"/><circle cx="38" cy="32" r="6" fill="#fff"/><circle cx="23" cy="33" r="4" fill="#1a1210"/><circle cx="39" cy="33" r="4" fill="#1a1210"/>
    <ellipse cx="30" cy="43" rx="9" ry="6" fill="#2f2622"/><path d="M14 54 L30 60 L46 54 L30 50 Z" fill="#e04b3c"/></svg>`,
  topper: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#dcefff"/><ellipse cx="30" cy="34" rx="22" ry="20" fill="#d9a873"/>
    <ellipse cx="12" cy="26" rx="7" ry="9" fill="#2f2622" transform="rotate(-30 12 26)"/><ellipse cx="48" cy="26" rx="7" ry="9" fill="#2f2622" transform="rotate(30 48 26)"/>
    <circle cx="22" cy="32" r="6" fill="#fff"/><circle cx="38" cy="32" r="6" fill="#fff"/><circle cx="23" cy="33" r="4" fill="#1a1210"/><circle cx="39" cy="33" r="4" fill="#1a1210"/>
    <ellipse cx="30" cy="43" rx="9" ry="6" fill="#2f2622"/><path d="M14 54 L30 60 L46 54 L30 50 Z" fill="#3aa0e0"/></svg>`,
  darwin: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#fff6e6"/><ellipse cx="30" cy="34" rx="22" ry="20" fill="#dcae76"/>
    <ellipse cx="12" cy="26" rx="7" ry="9" fill="#2f2622" transform="rotate(-30 12 26)"/><ellipse cx="48" cy="26" rx="7" ry="9" fill="#2f2622" transform="rotate(30 48 26)"/>
    <circle cx="22" cy="32" r="6" fill="#fff"/><circle cx="38" cy="32" r="6" fill="#fff"/><circle cx="23" cy="33" r="4" fill="#1a1210"/><circle cx="39" cy="33" r="4" fill="#1a1210"/>
    <ellipse cx="30" cy="43" rx="9" ry="6" fill="#2f2622"/><path d="M16 16 Q12 2 24 4 Q30 -2 36 4 Q48 2 44 16 Z" fill="#fbf7ef" stroke="#d8d0c0"/><rect x="16" y="14" width="28" height="5" fill="#ece4d4"/></svg>`,
  chuy: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#e8eefc"/><ellipse cx="30" cy="34" rx="22" ry="20" fill="#d8a96f"/>
    <ellipse cx="12" cy="26" rx="7" ry="9" fill="#2f2622" transform="rotate(-30 12 26)"/><ellipse cx="48" cy="26" rx="7" ry="9" fill="#2f2622" transform="rotate(30 48 26)"/>
    <circle cx="22" cy="32" r="6" fill="#fff"/><circle cx="38" cy="32" r="6" fill="#fff"/><circle cx="23" cy="33" r="4" fill="#1a1210"/><circle cx="39" cy="33" r="4" fill="#1a1210"/>
    <ellipse cx="30" cy="43" rx="9" ry="6" fill="#2f2622"/><path d="M10 20 Q30 0 50 20 Z" fill="#f2c230"/><rect x="8" y="18" width="44" height="4" rx="2" fill="#d9a51c"/><circle cx="30" cy="11" r="3.5" fill="#fff6b0"/></svg>`,
  jesus: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#dff3ee"/><ellipse cx="30" cy="36" rx="19" ry="17" fill="#7a5536"/>
    <circle cx="15" cy="24" r="5" fill="#7a5536"/><circle cx="45" cy="24" r="5" fill="#7a5536"/><ellipse cx="30" cy="44" rx="11" ry="7" fill="#d9b48a"/>
    <circle cx="23" cy="33" r="3.2" fill="#1d140f"/><circle cx="37" cy="33" r="3.2" fill="#1d140f"/><ellipse cx="30" cy="40" rx="3.5" ry="2.5" fill="#1a1210"/>
    <path d="M18 44 h-12 M18 47 h-11 M42 44 h12 M42 47 h11" stroke="#f4ead8" stroke-width="1"/><path d="M14 22 Q30 6 46 22 Z" fill="#f2c230"/></svg>`,
  bruja: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#3a1d52"/><ellipse cx="30" cy="40" rx="18" ry="16" fill="#9a8ab0"/>
    <path d="M14 30 L22 14 L28 28 Z M46 30 L38 14 L32 28 Z" fill="#9a8ab0"/><path d="M4 24 Q30 30 56 24 L30 -2 Z" fill="#5a2d8a"/><rect x="12" y="20" width="36" height="5" rx="2" fill="#ffb347"/>
    <ellipse cx="23" cy="38" rx="4.5" ry="5" fill="#d8ff5a"/><ellipse cx="37" cy="38" rx="4.5" ry="5" fill="#d8ff5a"/><ellipse cx="23" cy="38" rx="1.3" ry="4" fill="#120c10"/><ellipse cx="37" cy="38" rx="1.3" ry="4" fill="#120c10"/>
    <path d="M18 31 l8 3 M42 31 l-8 3" stroke="#24102c" stroke-width="2.4" stroke-linecap="round"/><path d="M25 48 q5 3 10 0" stroke="#24102c" stroke-width="2" fill="none" stroke-linecap="round"/>
    <circle cx="50" cy="50" r="7" fill="#c05cff"/><path d="M44 48 q6 -4 12 2 M45 53 q6 -3 11 1" stroke="#f3d6ff" stroke-width="1.4" fill="none"/></svg>`,
  narra: `<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#f4e4ff"/><path d="M8 18 Q19 13 30 19 L30 48 Q19 42 8 47 Z" fill="#fff" stroke="#7a3fb8" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M52 18 Q41 13 30 19 L30 48 Q41 42 52 47 Z" fill="#fffaf0" stroke="#7a3fb8" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M13 24 h11 M13 29 h11 M13 34 h8 M36 24 h11 M36 29 h11 M36 34 h8" stroke="#c9a4ff" stroke-width="2" stroke-linecap="round"/>
    <path d="M44 6 l2 4 4 1 -4 2 -2 4 -2 -4 -4 -2 4 -1z" fill="#ffc94d"/><path d="M14 8 l1.3 2.6 2.6.7 -2.6 1.3 -1.3 2.6 -1.3 -2.6 -2.6 -1.3 2.6 -.7z" fill="#ff8fb1"/></svg>`,
};

const SVG_ESTRELLA = (llena) => `<svg viewBox="0 0 24 24"><path d="M12 2.2l2.9 6.2 6.7.8-5 4.6 1.4 6.6L12 17.1l-6 3.3 1.4-6.6-5-4.6 6.7-.8z"
  fill="${llena ? '#ffc94d' : '#e6d2b6'}" stroke="${llena ? '#c9871b' : '#cdb594'}" stroke-width="1.6" stroke-linejoin="round"/>${llena ? '<path d="M8.5 8.8l2-.3" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>' : ''}</svg>`;

const FRASES_ABUELITA = [
  '¡Les tejí algo especial!', 'Recién salidos de mis agujas', 'Escojan con cariño, mis niños',
  'Un regalito para mis valientes', '¡Con esto la bruja no podrá!', 'Punto por punto, con amor',
];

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
  estrella: '<path d="M12 2.2l2.9 6.2 6.7.8-5 4.6 1.4 6.6L12 17.1l-6 3.3 1.4-6.6-5-4.6 6.7-.8z"/>',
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

const SVG_PATA = (c = '#4a2a10') => `<svg viewBox="0 0 24 24" fill="${c}"><ellipse cx="12" cy="15.6" rx="5.2" ry="4.4"/><ellipse cx="5.2" cy="10.2" rx="2.2" ry="2.7"/><ellipse cx="9.4" cy="5.8" rx="2.2" ry="2.7"/><ellipse cx="14.6" cy="5.8" rx="2.2" ry="2.7"/><ellipse cx="18.8" cy="10.2" rx="2.2" ry="2.7"/></svg>`;
const SVG_DOS_PATAS = `<svg viewBox="0 0 32 24" fill="#fff"><g transform="translate(0 4) scale(.7)"><ellipse cx="12" cy="15.6" rx="5.2" ry="4.4"/><ellipse cx="5.2" cy="10.2" rx="2.2" ry="2.7"/><ellipse cx="9.4" cy="5.8" rx="2.2" ry="2.7"/><ellipse cx="14.6" cy="5.8" rx="2.2" ry="2.7"/><ellipse cx="18.8" cy="10.2" rx="2.2" ry="2.7"/></g><g transform="translate(14 0) scale(.7)" opacity=".85"><ellipse cx="12" cy="15.6" rx="5.2" ry="4.4"/><ellipse cx="5.2" cy="10.2" rx="2.2" ry="2.7"/><ellipse cx="9.4" cy="5.8" rx="2.2" ry="2.7"/><ellipse cx="14.6" cy="5.8" rx="2.2" ry="2.7"/><ellipse cx="18.8" cy="10.2" rx="2.2" ry="2.7"/></g></svg>`;
const SVG_HUESO = '<svg viewBox="0 0 24 24"><g fill="#fff3dc" stroke="#8a5a20" stroke-width="1.6"><rect x="6" y="10.2" width="12" height="3.6" rx="1.6"/><circle cx="6" cy="9.6" r="2.6"/><circle cx="6" cy="14.4" r="2.6"/><circle cx="18" cy="9.6" r="2.6"/><circle cx="18" cy="14.4" r="2.6"/></g></svg>';
/**
 * Ilustraciones del autor. En Next salen de /public/villa; el artifact las trae
 * incrustadas en `globalThis.VILLA_ARTE` (ver scripts/armar-artifact.mjs).
 */
function arte(clave) {
  return globalThis.VILLA_ARTE?.[clave] || `/villa/${clave}.webp`;
}

const SVG_ARBOL = '<svg viewBox="0 0 24 24" fill="#fff"><circle cx="12" cy="8" r="6"/><circle cx="7" cy="11" r="4"/><circle cx="17" cy="11" r="4"/><rect x="10.6" y="12" width="2.8" height="9" rx="1.2"/></svg>';
const SVG_LIBRO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5z" fill="currentColor" fill-opacity=".25"/><path d="M12 6v13.5"/></svg>';
const SVG_MAPA = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="#fff" fill-opacity=".25"/><path d="M9 4v14M15 6v14"/><circle cx="17.5" cy="9" r="1.6" fill="#fff"/></svg>';
const SVG_HABLAR = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 5h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8l-5 4v-4H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" opacity=".9"/><circle cx="8" cy="11" r="1.4" fill="#ffd76a"/><circle cx="12" cy="11" r="1.4" fill="#ffd76a"/><circle cx="16" cy="11" r="1.4" fill="#ffd76a"/></svg>';
const SVG_PORTAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><ellipse cx="12" cy="12" rx="7" ry="9"/><path d="M12 7c2.5 1 3 4 1 6s-4 1-3-1" stroke-linecap="round"/></svg>';
const SVG_PAUSA = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg>';
const SVG_SONIDO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/></svg>';
const SVG_MUDO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="m17 9 5 6M22 9l-5 6"/></svg>';
const SVG_RUNA = '<svg viewBox="0 0 24 24" fill="#ffc94d"><ellipse cx="12" cy="15" rx="5" ry="4.5"/><circle cx="6" cy="9" r="2"/><circle cx="10" cy="5.5" r="2"/><circle cx="14" cy="5.5" r="2"/><circle cx="18" cy="9" r="2"/></svg>';

/** Clips del cuento (del video del autor). En Next viven en /villa/clips; en el artifact, junto a la página. */
const CLIPS = globalThis.VILLA_CLIPS ?? '/villa/clips/';
const clip = (nombre) => `${CLIPS}${nombre}.mp4`;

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
        <div class="vp-chip vp-marcador" data-marcador aria-label="Puntos">${SVG_HUESO}<span data-puntos>0</span></div>
        <button class="vp-chip vp-boton-hud" data-mudo aria-label="Sonido"></button>
        <button class="vp-chip vp-boton-hud" data-pausa aria-label="Pausa">${SVG_PAUSA}</button>
      </div>
      <div class="vp-fila-hud"><div class="vp-heroes" data-heroes></div>
        <div class="vp-chip vp-nivel-hud" title="Nivel"><div class="vp-insignia" data-hud-nivel>1</div><div class="vp-tubo xp"><i data-hud-xp></i></div></div></div>
      <div class="vp-chip vp-jefe" data-jefe hidden><b data-jefe-nombre></b><div class="vp-tubo"><s data-jefe-rastro></s><i data-jefe-vida></i></div></div>
      <div class="vp-abajo"><div class="vp-chip vp-runa" data-runa>${SVG_RUNA}<div><span data-runa-texto>Runa de las Patas</span><div class="vp-tubo"><i data-runa-vida></i></div></div></div></div>
    </div>
    <div class="vp-hud vp-hud-aldea" data-hud-aldea hidden>
      <div class="vp-barra">
        <div class="vp-chip vp-mundo"><b data-al-zona>Villa Pug</b><small data-al-sub></small></div>
        <button class="vp-chip vp-boton-hud" data-diario aria-label="Diario de misiones">${SVG_LIBRO}</button>
        <button class="vp-chip vp-boton-hud" data-mudo aria-label="Sonido"></button>
      </div>
      <div class="vp-fila-hud"><div class="vp-heroes">
        <div class="vp-chip vp-heroe" data-al-heroe><div class="vp-cara">${CARAS.matias}</div>
          <div class="vp-vida"><span>Matías<em data-al-vida></em></span><div class="vp-tubo"><s data-al-rastro></s><i data-al-barra></i></div></div></div></div>
        <div class="vp-chip vp-nivel-hud" title="Nivel"><div class="vp-insignia" data-niv-n>1</div><div class="vp-tubo xp"><i data-niv-xp></i></div></div></div>
      <button class="vp-mision" data-al-mision data-diario><small data-al-num>MISIÓN</small><b data-al-titulo></b><span data-al-texto></span><em data-al-progreso hidden></em></button>
      <div class="vp-abajo"><button class="vp-accion" data-interactuar hidden><span data-al-icono></span><span data-al-accion></span></button></div>
    </div>
    <div class="vp-aviso" data-aviso></div>
    <div class="vp-banner" data-banner hidden><div class="vp-rayos"></div><div class="vp-cinta"><b data-banner-titulo></b><small data-banner-sub></small></div></div>
    <div class="vp-confeti" data-confeti></div>
    <div class="vp-pantalla" data-p="inicio">
      <video class="vp-fondo-video" data-fondo-video muted loop playsinline preload="none" aria-hidden="true"></video>
      <div class="vp-panel">
        <div class="vp-retrato"><div class="vp-cara">${CARAS.matias}</div><div class="vp-cara">${CARAS.gio}</div></div>
        <h1 class="vp-logo"><span class="vp-villa">Villa</span><span class="vp-pug"><span>P</span><span>u</span><span>g</span></span></h1>
        <span class="vp-cinta-sub">Capítulo 1 · El Hechizo del Estambre Púrpura</span>
        <p class="vp-desc">La Banca de la Abuelita Mona está vacía y la Bruja Mala del Este hechizó a los gatos con su estambre. El Alcalde Detective <b>Matías</b> y la valiente gatita <b>Gio</b> siguen el rastro para rescatarla.</p>
        <div class="vp-nivelbar"><div class="vp-insignia" data-niv-n>1</div><div class="vp-col2"><small data-niv-texto>Nivel 1</small><div class="vp-tubo xp"><i data-niv-xp></i></div></div>
          <button class="vp-btn-arbol" data-abrir-arbol>${SVG_ARBOL}Árbol<em data-niv-puntos></em></button></div>
        <div class="vp-dif" role="radiogroup" aria-label="Dificultad">${CLAVES_DIFICULTAD.map((k) => `<button role="radio" data-dif="${k}">${DIFICULTADES[k].nombre}</button>`).join('')}</div>
        <p class="vp-dif-texto" data-dif-texto></p>
        <div class="vp-acciones" style="margin-top:8px">
          <button class="vp-btn verde" data-explorar>${SVG_MAPA}<span class="vp-col">Explorar Villa Pug<small>Mundo abierto · misiones · portales</small></span><span class="vp-nuevo">NUEVO</span></button>
          <button class="vp-btn" data-jugar="1">${SVG_PATA()}<span class="vp-col">1 jugador<small>Tú eres Matías · Gio te acompaña</small></span></button>
          <button class="vp-btn lila" data-jugar="2">${SVG_DOS_PATAS}<span class="vp-col">2 jugadores en este teléfono<small>Izquierda: Matías · Derecha: Gio</small></span></button>
        </div>
        <p class="vp-nota">Arrastra el dedo para moverte. <b>Quieto, disparas solo.</b><br>Teclado: <span class="vp-tecla">WASD</span> Matías · <span class="vp-tecla">←↑↓→</span> Gio · <span class="vp-tecla">P</span> pausa</p>
        <p class="vp-nota" data-record></p>
      </div>
    </div>
    <div class="vp-pantalla" data-p="historia" hidden>
      <div class="vp-panel vp-cuento">
        <h2 data-h-titulo></h2>
        <div class="vp-premio" data-h-premio hidden></div>
        <div class="vp-dialogo" data-dialogo>
          <button class="vp-saltar" data-saltar>Saltar ▸▸</button>
          <div class="vp-quien" data-quien><div class="vp-cara" data-quien-cara></div><b data-quien-nombre></b></div>
          <p class="vp-linea" data-linea></p>
          <div class="vp-pasos" data-pasos></div>
        </div>
        <div class="vp-cine" data-h-cine hidden><video muted loop playsinline preload="none" aria-hidden="true"></video><span>Del cuento</span></div>
        <div data-h-video hidden></div>
        <div class="vp-acciones">
          <button class="vp-btn" data-continuar>Continuar</button>
          <button class="vp-btn suave" data-ver-video>▶ Ver esta parte del cuento</button>
          <a class="vp-enlace" data-h-enlace target="_blank" rel="noopener">Verlo también en YouTube</a>
        </div>
      </div>
    </div>
    <div class="vp-pantalla" data-p="carta" hidden>
      <div class="vp-panel">
        <div class="vp-retrato"><div class="vp-cara">${CARAS.abuelita}</div></div>
        <div class="vp-globo" data-globo>¡Les tejí algo especial!</div>
        <h2 data-cartas-titulo>La Abuelita tejió tres regalos</h2>
        <p class="vp-sub" style="margin:0">Elige uno para el equipo</p>
        <div class="vp-cartas" data-cartas></div>
      </div>
    </div>
    <div class="vp-pantalla" data-p="arbol" hidden>
      <div class="vp-panel vp-arbol">
        <h2>Árbol de habilidades</h2>
        <div class="vp-nivelbar"><div class="vp-insignia" data-niv-n>1</div><div class="vp-col2"><small data-niv-texto>Nivel 1</small><div class="vp-tubo xp"><i data-niv-xp></i></div></div></div>
        <div class="vp-ar-puntos">✦ <b data-ar-puntos>0</b> puntos para aprender</div>
        <div class="vp-ramas" data-ramas></div>
        <div class="vp-ar-detalle" data-ar-detalle></div>
        <div class="vp-acciones"><button class="vp-btn" data-cerrar-arbol>Listo</button><button class="vp-btn suave" data-reiniciar-arbol>Devolver todos los puntos</button></div>
        <p class="vp-nota">Liberar gatos da experiencia. Cada nivel da 1 punto. Lo aprendido se queda para siempre (en este teléfono).</p>
      </div>
    </div>
    <div class="vp-pantalla" data-p="pausa" hidden>
      <div class="vp-panel"><h2>Pausa</h2><p data-pausa-info style="margin:0"></p>
        <div class="vp-pausa-stats"><div><b data-pa-gatos>0</b><span>gatos libres</span></div><div><b data-pa-puntos>0</b><span>puntos</span></div><div><b data-pa-dif></b><span>dificultad</span></div></div>
        <div class="vp-acciones"><button class="vp-btn" data-seguir>Seguir jugando</button><button class="vp-btn suave" data-calma></button><button class="vp-btn suave" data-salir>Volver al inicio</button></div></div>
    </div>
    <div class="vp-pantalla" data-p="diario" hidden>
      <div class="vp-panel">
        <h2>Diario del detective</h2>
        <p class="vp-sub" data-di-progreso></p>
        <div class="vp-nivelbar"><div class="vp-insignia" data-niv-n>1</div><div class="vp-col2"><small data-niv-texto>Nivel 1</small><div class="vp-tubo xp"><i data-niv-xp></i></div></div>
          <button class="vp-btn-arbol" data-abrir-arbol>${SVG_ARBOL}Árbol<em data-niv-puntos></em></button></div>
        <ol class="vp-diario" data-diario-lista></ol>
        <div class="vp-acciones"><button class="vp-btn" data-cerrar-diario>Seguir explorando</button><button class="vp-btn suave" data-calma></button><button class="vp-btn suave" data-salir-aldea>Volver al inicio</button></div>
      </div>
    </div>
    <div class="vp-pantalla" data-p="fin" hidden>
      <div class="vp-panel">
        <div class="vp-retrato vp-triste"><div class="vp-cara">${CARAS.matias}</div><div class="vp-cara">${CARAS.gio}</div></div>
        <h2>¡Uy! El estambre ganó esta vez</h2>
        <p data-fin-texto></p>
        <p class="vp-sub" data-xp-ganada></p>
        <div class="vp-nivelbar"><div class="vp-insignia" data-niv-n>1</div><div class="vp-col2"><small data-niv-texto>Nivel 1</small><div class="vp-tubo xp"><i data-niv-xp></i></div></div>
          <button class="vp-btn-arbol" data-abrir-arbol>${SVG_ARBOL}Árbol<em data-niv-puntos></em></button></div>
        <div class="vp-acciones"><button class="vp-btn verde" data-volver-aldea hidden>Volver al pueblo</button><button class="vp-btn" data-otra data-otra-texto>Intentar otra vez</button><button class="vp-btn suave" data-salir>Volver al inicio</button></div>
      </div>
    </div>
    <div class="vp-pantalla" data-p="victoria" hidden>
      <div class="vp-panel">
        <div class="vp-retrato"><div class="vp-cara">${CARAS.matias}</div><div class="vp-cara">${CARAS.gio}</div><div class="vp-cara">${CARAS.abuelita}</div><div class="vp-cara">${CARAS.chopper}</div><div class="vp-cara">${CARAS.topper}</div></div>
        <h1>¡De vuelta en Villa Pug!</h1>
        <p>Tejieron el camino a casa entre todos y la plaza estalló en una fiesta. Pero la Abuelita Mona sospecha: Matías, Chopper y Topper están demasiado callados…</p>
        <p data-vic-texto></p>
        <div data-vic-video hidden></div>
        <button class="vp-btn lila" data-ver-epilogo>▶ Ver el epílogo del cuento</button>
        <p class="vp-sub" data-xp-ganada></p>
        <div class="vp-nivelbar"><div class="vp-insignia" data-niv-n>1</div><div class="vp-col2"><small data-niv-texto>Nivel 1</small><div class="vp-tubo xp"><i data-niv-xp></i></div></div>
          <button class="vp-btn-arbol" data-abrir-arbol>${SVG_ARBOL}Árbol<em data-niv-puntos></em></button></div>
        <div class="vp-acciones"><button class="vp-btn" data-otra>Jugar de nuevo</button>
          <a class="vp-btn suave" href="${urlVideo(0)}" target="_blank" rel="noopener">Cuento completo en YouTube</a></div>
        <div class="vp-avance" role="img" aria-label="Avance del Capítulo 2: un cañón minero al atardecer"><div><small>Próximamente · Capítulo 2</small><b>La Fuga y la Promesa</b><span>Los verdaderos Matías, Chopper y Topper escaparon bajo la luna llena. Villa Pug está lejos… y unos impostores viven sus vidas.</span></div></div>
        <p class="vp-nota">Fin del Capítulo 1</p>
      </div>
    </div>`;
  for (const k of ['portada', 'plaza', 'canon']) raiz.style.setProperty('--arte-' + k, `url("${arte(k)}")`);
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

  let enPueblo = false;
  /** Reproduce un video mudo de ambiente solo si se ve y no se pidió movimiento reducido. */
  function ambiente(video, src, activo) {
    if (!video) return;
    if (!activo || ultimoCalma()) { video.pause(); return; }
    if (!video.src.endsWith(src)) {
      video.classList.remove('lista');
      video.src = src;
      video.addEventListener('playing', () => video.classList.add('lista'), { once: true });
    }
    video.play().catch(() => {});
  }
  function pararVideos(caja) {
    caja.querySelectorAll('video').forEach((v) => v.pause());
    caja.innerHTML = '';
    caja.hidden = true;
  }
  function mostrar(cual) {
    for (const [n, el] of Object.entries(pantallas)) el.hidden = n !== cual;
    ambiente($('[data-fondo-video]'), clip('fondo'), cual === 'inicio');
    if (cual !== 'victoria') { pararVideos($('[data-vic-video]')); $('[data-ver-epilogo]').hidden = false; }
    if (cual !== 'victoria' && cual !== 'historia' && mudoAntesVideo !== null) { juego.silenciar(mudoAntesVideo); mudoAntesVideo = null; }
    $('[data-hud]').hidden = enPueblo || (!['jugando', 'carta', 'pausa'].includes(cual) && cual !== null);
    $('[data-hud-aldea]').hidden = !enPueblo || cual !== null;
  }

  function aviso(texto) {
    const el = $('[data-aviso]');
    el.textContent = texto;
    el.classList.add('ver');
    clearTimeout(avisoReloj);
    avisoReloj = setTimeout(() => el.classList.remove('ver'), 1400);
  }

  // ── Cuento con diálogos: una línea a la vez, escrita letra por letra ──
  let lineas = [];
  let lineaActual = 0;
  let escribiendo = 0;
  let textoCompleto = '';

  function escribir(texto) {
    clearInterval(escribiendo);
    const el = $('[data-linea]');
    textoCompleto = texto;
    let n = 0;
    el.textContent = '';
    if (ultimoCalma()) { el.textContent = texto; escribiendo = 0; return; }
    escribiendo = setInterval(() => {
      n += 2;
      el.textContent = texto.slice(0, n);
      if (n >= texto.length) { clearInterval(escribiendo); escribiendo = 0; }
    }, 22);
  }
  const ultimoCalma = () => { try { return juego.calmado(); } catch { return false; } };

  function mostrarLinea(i) {
    lineaActual = i;
    const [quien, texto] = lineas[i];
    const H = HABLANTES[quien] || HABLANTES.narra;
    const caja = $('[data-dialogo]');
    caja.style.setProperty('--quien', H.color);
    const q = $('[data-quien]');
    q.className = `vp-quien ${quien}`;
    const cara = $('[data-quien-cara]');
    cara.innerHTML = CARAS[quien] || CARAS.narra;
    // Reinicia la animación de entrada del retrato.
    cara.style.animation = 'none'; void cara.offsetWidth; cara.style.animation = '';
    $('[data-quien-nombre]').textContent = H.nombre;
    $('[data-linea]').className = `vp-linea ${quien === 'narra' ? 'narra' : ''}`;
    escribir(texto);
    $('[data-pasos]').innerHTML = lineas.map((_, k) => `<i class="${k < i ? 'ya' : k === i ? 'ahora' : ''}"></i>`).join('');
    const ultima = i === lineas.length - 1;
    $('[data-saltar]').hidden = ultima;
    const h = histActual;
    const vuelta = ultimo?.expedicion !== null && ultimo?.expedicion !== undefined;
    $('[data-continuar]').textContent = !ultima ? 'Siguiente ▸'
      : h?.tipo === 'charla' ? 'Entendido'
      : h?.tipo === 'intro' ? '¡Vamos!' : vuelta ? 'Volver al pueblo' : (h?.mundo === MUNDOS.length - 1 ? 'Ver el final' : 'Seguir la aventura');
    const fin = ultima && h?.tipo === 'cierre';
    $('[data-ver-video]').hidden = !fin || !$('[data-h-video]').hidden;
    $('[data-h-enlace]').hidden = !fin;
  }

  /** Avanza el cuento. Devuelve true si ya no quedan líneas. */
  function avanzarCuento() {
    if (escribiendo) { clearInterval(escribiendo); escribiendo = 0; $('[data-linea]').textContent = textoCompleto; return false; }
    if (lineaActual < lineas.length - 1) { mostrarLinea(lineaActual + 1); return false; }
    return true;
  }

  let histActual = null;
  function pintarHistoria(h) {
    const firma = `${h.tipo}-${h.mundo}`;
    if (firma === firmaHistoria) return;
    firmaHistoria = firma;
    histActual = h;
    $('[data-h-titulo]').textContent = h.tipo === 'intro' || h.tipo === 'charla' ? h.titulo : '¡Mundo superado!';
    lineas = h.dialogo?.length ? h.dialogo : h.parrafos.map((p) => ['narra', p]);
    const premio = $('[data-h-premio]');
    premio.hidden = !h.stats;
    if (h.stats) {
      const st = h.stats;
      const min = Math.floor(st.tiempo / 60), seg = String(Math.floor(st.tiempo % 60)).padStart(2, '0');
      premio.innerHTML = `<div class="vp-estrellas">${[1, 2, 3].map((k) => SVG_ESTRELLA(k <= st.estrellas)).join('')}</div>
        <div class="vp-stats"><div><b>${st.liberados}</b><span>gatos libres</span></div><div><b>${st.golpes}</b><span>golpes</span></div>
        <div><b>${st.pollos}</b><span>pollitos</span></div><div><b>${min}:${seg}</b><span>tiempo</span></div></div>`;
      if (st.estrellas === 3) confeti(40);
    }
    pararVideos($('[data-h-video]'));
    // Al empezar un mundo, un avance mudo del cuento acompaña la charla.
    const cine = $('[data-h-cine]');
    const conCine = h.tipo === 'intro' && h.mundo >= 0 && !ultimoCalma();
    cine.hidden = !conCine;
    ambiente(cine.querySelector('video'), clip(`mundo${h.mundo + 1}`), conCine);
    // El video de cada mundo se ofrece al terminarlo, como premio.
    $('[data-h-enlace]').href = urlVideo(h.video[0]);
    mostrarLinea(0);
  }

  // ── Banner y confeti ──
  let firmaBanner = 0;
  let relojBanner = 0;
  function banner(b) {
    if (!b || b.id === firmaBanner) return;
    firmaBanner = b.id;
    // Cambiar de zona en el pueblo: solo un aviso discreto.
    if (b.tipo === 'zona') { aviso(b.titulo); return; }
    const el = $('[data-banner]');
    el.className = `vp-banner ${b.tipo === 'jefe' ? 'jefe' : ''}`;
    $('[data-banner-titulo]').textContent = b.titulo;
    $('[data-banner-sub]').textContent = b.sub || '';
    el.hidden = true; void el.offsetWidth; el.hidden = false;
    // Se esconde al terminar su animación (con respaldo por si no corre).
    clearTimeout(relojBanner);
    const id = b.id;
    const esconder = () => { if (firmaBanner === id) el.hidden = true; };
    el.querySelector('.vp-cinta').addEventListener('animationend', esconder, { once: true });
    relojBanner = setTimeout(esconder, 3500);
    if (b.tipo !== 'jefe') confeti(b.tipo === 'jefe-vencido' ? 60 : 30);
  }

  function confeti(n) {
    if (ultimoCalma()) return;
    const caja = $('[data-confeti]');
    const colores = ['#ffc94d', '#ff8fb1', '#9fe0ff', '#9dff8a', '#c79bf0', '#fff6e6'];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('i');
      const dur = 1.4 + Math.random() * 1.2;
      c.style.cssText = `left:${Math.random() * 100}%;background:${colores[i % colores.length]};--dx:${(Math.random() - 0.5) * 160}px;--r:${(Math.random() - 0.5) * 1080}deg;animation-duration:${dur}s;animation-delay:${Math.random() * 0.3}s;${Math.random() < 0.4 ? 'border-radius:50%;width:9px;height:9px;' : ''}`;
      caja.appendChild(c);
      setTimeout(() => c.remove(), (dur + 0.4) * 1000);
    }
  }

  function verVideo() {
    const h = ultimo?.historia;
    if (!h) return;
    const vid = $('[data-h-video]');
    if (!vid.hidden) return;
    vid.innerHTML = `<div class="vp-video"><video src="${clip(`mundo${h.mundo + 1}`)}" controls autoplay playsinline preload="auto" title="Villa Pug: Un Cuento Mágico"></video></div>`;
    vid.hidden = false;
    if (mudoAntesVideo === null) mudoAntesVideo = juego.silenciado();
    juego.silenciar(true);
    $('[data-ver-video]').hidden = true;
  }

  function verEpilogo() {
    const caja = $('[data-vic-video]');
    caja.innerHTML = `<div class="vp-video"><video src="${clip('epilogo')}" controls autoplay playsinline preload="auto" title="Villa Pug: epílogo"></video></div>`;
    caja.hidden = false;
    if (mudoAntesVideo === null) mudoAntesVideo = juego.silenciado();
    juego.silenciar(true);
    $('[data-ver-epilogo]').hidden = true;
  }

  function pintarCartas(e) {
    const firma = e.cartas.join(',');
    if (firma === firmaCartas) return;
    firmaCartas = firma;
    const numeros = ['', 'un regalo', 'dos regalos', 'tres regalos', 'cuatro regalos'];
    $('[data-cartas-titulo]').textContent = `La Abuelita tejió ${numeros[e.cartas.length] || 'regalos'}`;
    const caja = $('[data-cartas]');
    caja.innerHTML = '';
    e.cartas.forEach((clave, i) => {
      const c = CARTAS[clave];
      const nivel = e.mejoras[clave] || 0;
      const b = document.createElement('button');
      b.className = `vp-carta ${c.rareza || ''}`;
      b.style.color = c.color;
      const pips = c.max > 1
        ? `<div class="vp-pips">${Array.from({ length: c.max }, (_, k) => `<i class="${k < nivel ? 'ya' : k === nivel ? 'nuevo' : ''}"></i>`).join('')}</div>`
        : '';
      const tag = c.rareza ? `<i class="vp-rareza">${c.rareza === 'epica' ? 'ÉPICA' : 'RARA'}</i>` : '';
      b.innerHTML = `${tag}<div class="vp-icono">${icono(c.icono, c.color)}</div><div><b>${c.nombre}</b><span>${c.texto}</span>${pips}</div>`;
      b.addEventListener('click', () => elegir(i));
      caja.appendChild(b);
    });
    const globo = $('[data-globo]');
    globo.textContent = FRASES_ABUELITA[Math.floor(Math.random() * FRASES_ABUELITA.length)];
    globo.style.animation = 'none'; void globo.offsetWidth; globo.style.animation = '';
    eligiendo = false;
  }

  /** La carta elegida brilla, las otras se van, confeti, y luego se aplica. */
  let eligiendo = false;
  function elegir(i) {
    if (eligiendo) return;
    const cartas = $$('.vp-carta');
    if (!cartas[i]) return;
    eligiendo = true;
    cartas.forEach((c, k) => c.classList.add(k === i ? 'elegida' : 'fuera'));
    confeti(26);
    setTimeout(() => juego.elegirCarta(i), ultimoCalma() ? 120 : 560);
  }

  function pintarHud(e) {
    fijar($('[data-mundo]'), `Mundo ${e.mundo + 1} · ${e.nombreMundo}`);
    const pts = $('[data-puntos]');
    if (pts.textContent !== String(e.puntos)) {
      pts.textContent = e.puntos;
      const m = $('[data-marcador]');
      m.classList.remove('sube'); void m.offsetWidth; m.classList.add('sube');
    }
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
          <div class="vp-vida"><span>${h.nombre}${h.ia ? ' · IA' : ''}<em></em></span><div class="vp-tubo"><s></s><i></i></div></div></div>`).join('') +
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
      el.classList.toggle('peligro', !h.caido && k < 0.25);
      const barra = el.querySelector('i');
      barra.style.width = `${Math.round(k * 100)}%`;
      el.querySelector('s').style.width = `${Math.round(k * 100)}%`;
      el.querySelector('.vp-tubo').classList.toggle('bajo', k <= 0.35);
      fijar(el.querySelector('em'), h.caido ? '' : Math.ceil(h.vida));
    }

    const jefe = $('[data-jefe]');
    jefe.hidden = !e.jefe;
    if (e.jefe) {
      fijar($('[data-jefe-nombre]'), e.jefe.nombre.toUpperCase());
      const kj = `${Math.round((e.jefe.hp / e.jefe.hpMax) * 100)}%`;
      $('[data-jefe-vida]').style.width = kj;
      $('[data-jefe-rastro]').style.width = kj;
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

    pintarNivel(e.arbol);
    enPueblo = !!e.aldea;
    if (e.fase === 'aldea') { pintarAldea(e.aldea); mostrar(null); banner(e.aldea.banner); }
    else if (e.fase === 'charla' && e.charla) {
      pintarHistoria({ tipo: 'charla', mundo: e.charla.id, titulo: e.charla.zona, dialogo: e.charla.lineas, parrafos: [], video: [0, 0], stats: null });
      mostrar('historia');
    } else if (e.fase === 'diario') { pintarDiario(e.aldea); mostrar('diario'); }
    else if (e.fase === 'inicio') mostrar('inicio');
    else if (e.fase === 'arbol') { pintarArbol(e.arbol); mostrar('arbol'); }
    else if (e.fase === 'historia') { pintarHistoria(e.historia); mostrar('historia'); }
    else if (e.fase === 'carta') { pintarCartas(e); mostrar('carta'); }
    else if (e.fase === 'pausa') {
      fijar($('[data-pausa-info]'), `Mundo ${e.mundo + 1} · ${e.nombreMundo} · sala ${e.sala}`);
      fijar($('[data-pa-gatos]'), e.liberados);
      fijar($('[data-pa-puntos]'), e.puntos);
      fijar($('[data-pa-dif]'), DIFICULTADES[e.dificultad]?.nombre || '');
      mostrar('pausa');
    }
    else if (e.fase === 'fin') {
      fijar($('[data-fin-texto]'), `Liberaron ${e.liberados} gatos y llegaron al mundo ${e.mundo + 1}. Puntos: ${e.puntos}${e.puntos >= e.record && e.puntos ? ' · ¡nuevo récord!' : ''}`);
      const deExpedicion = e.expedicion !== null && e.expedicion !== undefined;
      $('[data-volver-aldea]').hidden = !deExpedicion;
      fijar($('[data-otra-texto]'), deExpedicion ? 'Reintentar el portal' : 'Intentar otra vez');
      $$('[data-xp-ganada]').forEach((el) => fijar(el, e.xpPartida ? `+${e.xpPartida} de experiencia` : ''));
      mostrar('fin');
    } else if (e.fase === 'victoria') {
      fijar($('[data-vic-texto]'), `Liberaron ${e.liberados} gatos · ${e.puntos} puntos · ${DIFICULTADES[e.dificultad]?.nombre || ''}.`);
      if (antes?.fase !== 'victoria') confeti(80);
      $$('[data-xp-ganada]').forEach((el) => fijar(el, e.xpPartida ? `+${e.xpPartida} de experiencia` : ''));
      mostrar('victoria');
    } else mostrar(null);

    if (e.fase !== 'carta') firmaCartas = '';
    if (e.fase !== 'historia' && e.fase !== 'charla') firmaHistoria = '';
    if (e.fase === 'jugando' || e.fase === 'carta' || e.fase === 'pausa') pintarHud(e);
    if (e.fase === 'jugando') banner(e.banner);
    if (e.fase === 'inicio') pintarDificultad(e.dificultad);

    // Avisos grandes.
    if (antes && e.fase === 'jugando') {
      if (antes.fase === 'historia') aviso(e.nombreMundo);
      else if (antes.salaGlobal !== e.salaGlobal && !e.esJefe) aviso(`Sala ${e.sala}`);
      else if (!antes.puerta && e.puerta) aviso('¡La puerta se abrió!');
      else if (!antes.runa.lista && e.runa.lista) aviso('¡Runa lista!');
      else if (antes.ayudantes.length < e.ayudantes.length) aviso(`¡${AYUDANTES[e.ayudantes.at(-1)]?.nombre || 'Alguien'} se une!`);
    }
  }

  // ── Mundo abierto ──
  let firmaMision = '';
  let vidaAldea = null;
  function pintarAldea(a) {
    fijar($('[data-al-zona]'), a.zona);
    fijar($('[data-al-sub]'), a.fin ? '¡Capítulo 1 completo!' : `Misión ${Math.min(a.mision?.numero || a.total, a.total)} de ${a.total}`);
    const m = a.mision;
    const tarjeta = $('[data-al-mision]');
    tarjeta.hidden = !m;
    if (m) {
      fijar($('[data-al-num]'), m.paso === 'entregar' ? '¡LISTO! REPORTA' : m.paso === 'dar' ? 'NUEVA MISIÓN' : 'MISIÓN');
      fijar($('[data-al-titulo]'), m.titulo);
      fijar($('[data-al-texto]'), m.texto);
      const pr = $('[data-al-progreso]');
      pr.hidden = !m.progreso;
      fijar(pr, m.progreso);
      const firma = `${m.titulo}|${m.paso}`;
      if (firma !== firmaMision) {
        firmaMision = firma;
        tarjeta.classList.remove('nueva'); void tarjeta.offsetWidth; tarjeta.classList.add('nueva');
      }
    }
    const el = $('[data-al-heroe]');
    const k = a.vida / a.vidaMax;
    if (vidaAldea !== null && a.vida < vidaAldea) { el.classList.remove('golpe'); void el.offsetWidth; el.classList.add('golpe'); }
    vidaAldea = a.vida;
    $('[data-al-barra]').style.width = `${Math.round(k * 100)}%`;
    $('[data-al-rastro]').style.width = `${Math.round(k * 100)}%`;
    el.querySelector('.vp-tubo').classList.toggle('bajo', k <= 0.35);
    el.classList.toggle('peligro', k < 0.25);
    fijar($('[data-al-vida]'), a.vida);
    const b = $('[data-interactuar]');
    b.hidden = !a.accion;
    if (a.accion) {
      fijar($('[data-al-accion]'), a.accion.texto);
      const icono = a.accion.portal ? SVG_PORTAL : SVG_HABLAR;
      const ic = $('[data-al-icono]');
      if (ic.dataset.tipo !== String(!!a.accion.portal)) { ic.innerHTML = icono; ic.dataset.tipo = String(!!a.accion.portal); }
      b.classList.toggle('cerrado', a.accion.portal && !a.accion.abierto);
    }
    $$('[data-mudo]').forEach((x) => { x.innerHTML = juego.silenciado() ? SVG_MUDO : SVG_SONIDO; });
  }

  function pintarDiario(a) {
    if (!a) return;
    const hechas = a.diario.filter((d) => d.estado === 'hecha').length;
    fijar($('[data-di-progreso]'), a.fin ? '¡Capítulo 1 completo! Puedes seguir explorando.' : `${hechas} de ${a.total} misiones cumplidas`);
    const lista = $('[data-diario-lista]');
    const firma = a.diario.map((d) => d.estado).join();
    if (lista.dataset.firma === firma) return;
    lista.dataset.firma = firma;
    lista.innerHTML = a.diario.map((d, i) => `<li class="${d.estado}"><i>${d.estado === 'hecha' ? '✓' : d.estado === 'bloqueada' ? '?' : i + 1}</i>
      <div><b>${d.estado === 'bloqueada' ? '???' : d.titulo}</b><span>${d.texto}</span></div></li>`).join('');
    const activa = lista.querySelector('.activa,.nueva');
    if (activa) activa.scrollIntoView({ block: 'nearest' });
    textoCalma();
  }

  // ── Nivel y árbol de habilidades ──
  let habSel = null;
  let recien = null;
  function pintarNivel(a) {
    if (!a) return;
    const k = Math.max(0, Math.min(1, (a.xp - a.xpNivel) / Math.max(1, a.xpSiguiente - a.xpNivel)));
    $$('[data-niv-n]').forEach((el) => fijar(el, a.nivel));
    $$('[data-niv-texto]').forEach((el) => fijar(el, `Nivel ${a.nivel} · ${a.xp - a.xpNivel}/${a.xpSiguiente - a.xpNivel} XP`));
    $$('[data-niv-xp]').forEach((el) => { el.style.width = `${Math.round(k * 100)}%`; });
    $$('[data-niv-puntos]').forEach((el) => fijar(el, a.puntos > 0 ? a.puntos : ''));
    fijar($('[data-hud-nivel]'), a.nivel);
    $('[data-hud-xp]').style.width = `${Math.round(k * 100)}%`;
  }

  function pintarArbol(a) {
    fijar($('[data-ar-puntos]'), a.puntos);
    const caja = $('[data-ramas]');
    caja.innerHTML = RAMAS.map((R) => {
      const nodos = Object.entries(HABILIDADES).filter(([, H]) => H.rama === R.clave).sort((x, y) => x[1].fila - y[1].fila);
      return `<div class="vp-rama" style="--rama:${R.color}"><div class="vp-rama-cab"><div class="vp-cara">${CARAS[R.quien]}</div><b>${R.nombre}</b><span>${R.texto}</span></div>` +
        nodos.map(([clave, H]) => {
          const n = a.aprendidas[clave] || 0;
          const abierta = !H.requiere || (a.aprendidas[H.requiere] || 0) > 0;
          const estado = n > 0 ? 'aprendida' : puedeAprender(a, clave) ? 'disponible' : abierta ? '' : 'bloqueada';
          const pips = `<div class="vp-pips">${Array.from({ length: H.max }, (_, i) => `<i class="${i < n ? 'ya' : ''}"></i>`).join('')}</div>`;
          return `<button class="vp-nodo ${estado} ${abierta && H.requiere ? 'conectado' : ''} ${habSel === clave ? 'elegido' : ''} ${recien === clave ? 'recien' : ''}" data-hab="${clave}" aria-label="${H.nombre}">
            <div class="vp-circulo">${icono(H.icono, R.color)}</div>${abierta ? '' : '<span class="vp-candado">🔒</span>'}${pips}</button>`;
        }).join('') + '</div>';
    }).join('');
    recien = null;
    const det = $('[data-ar-detalle]');
    if (!habSel) {
      det.style.removeProperty('--rama');
      det.innerHTML = '<p style="text-align:center;margin:18px 0!important">Toca una habilidad para ver qué hace.</p>';
      return;
    }
    const H = HABILIDADES[habSel];
    const R = RAMAS.find((r) => r.clave === H.rama);
    const n = a.aprendidas[habSel] || 0;
    let motivo = '';
    if (n >= H.max) motivo = '¡Al máximo!';
    else if (H.requiere && !(a.aprendidas[H.requiere] > 0)) motivo = `Primero aprende «${HABILIDADES[H.requiere].nombre}»`;
    else if (a.puntos < H.costo) motivo = `Te ${H.costo - a.puntos === 1 ? 'falta 1 punto' : `faltan ${H.costo - a.puntos} puntos`}`;
    det.style.setProperty('--rama', R.color);
    det.innerHTML = `<h3>${H.nombre}</h3><p>${H.texto}</p>
      <div class="vp-fila"><small>Nivel ${n} de ${H.max} · cuesta ${H.costo} ✦${motivo ? `<br>${motivo}` : ''}</small>
      <button class="vp-aprender" data-aprender ${puedeAprender(a, habSel) ? '' : 'disabled'}>${n ? 'Mejorar' : 'Aprender'}</button></div>`;
  }

  function pintarDificultad(clave) {
    $$('[data-dif]').forEach((b) => { b.classList.toggle('si', b.dataset.dif === clave); b.setAttribute('aria-checked', String(b.dataset.dif === clave)); });
    fijar($('[data-dif-texto]'), DIFICULTADES[clave]?.texto || '');
  }

  const juego = crearJuego(lienzo, { onEstado: alEstado, contenedor: raiz });
  function textoCalma() {
    $$('[data-calma]').forEach((el) => { el.textContent = juego.calmado() ? 'Movimiento reducido: sí' : 'Movimiento reducido: no'; });
  }
  textoCalma();

  // Botones.
  function seguirCuento() {
    if (!avanzarCuento()) return;
    if (mudoAntesVideo !== null) { juego.silenciar(mudoAntesVideo); mudoAntesVideo = null; }
    $('[data-h-video]').innerHTML = '';
    juego.continuar();
  }

  raiz.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) {
      if (ev.target.closest('[data-dialogo]')) seguirCuento();
      return;
    }
    if (b.dataset.jugar) juego.empezar(Number(b.dataset.jugar));
    else if (b.hasAttribute('data-explorar')) juego.explorar();
    else if (b.hasAttribute('data-interactuar')) juego.interactuar();
    else if (b.hasAttribute('data-diario') || b.hasAttribute('data-cerrar-diario')) juego.alternarPausa();
    else if (b.hasAttribute('data-salir-aldea')) juego.salirAldea();
    else if (b.hasAttribute('data-volver-aldea')) juego.volverAldea();
    else if (b.hasAttribute('data-abrir-arbol')) { habSel = null; juego.arbol(true); }
    else if (b.hasAttribute('data-cerrar-arbol')) juego.arbol(false);
    else if (b.dataset.hab) { habSel = b.dataset.hab; if (ultimo) pintarArbol(ultimo.arbol); }
    else if (b.hasAttribute('data-aprender')) {
      recien = habSel; // antes de aprender: el motor repinta al avisar
      if (juego.aprender(habSel)) confeti(18); else recien = null;
    }
    else if (b.hasAttribute('data-reiniciar-arbol')) juego.reiniciarArbol();
    else if (b.dataset.dif) { juego.dificultad(b.dataset.dif); pintarDificultad(b.dataset.dif); }
    else if (b.hasAttribute('data-saltar')) { clearInterval(escribiendo); escribiendo = 0; mostrarLinea(lineas.length - 1); }
    else if (b.hasAttribute('data-continuar')) seguirCuento();
    else if (b.hasAttribute('data-ver-video')) verVideo();
    else if (b.hasAttribute('data-ver-epilogo')) verEpilogo();
    else if (b.hasAttribute('data-pausa') || b.hasAttribute('data-seguir')) juego.alternarPausa();
    else if (b.hasAttribute('data-otra')) juego.otra();
    else if (b.hasAttribute('data-salir')) location.reload();
    else if (b.hasAttribute('data-calma')) { juego.calma(!juego.calmado()); textoCalma(); }
    else if (b.hasAttribute('data-mudo')) { juego.silenciar(!juego.silenciado()); $$('[data-mudo]').forEach((x) => { x.innerHTML = juego.silenciado() ? SVG_MUDO : SVG_SONIDO; }); }
  });

  function alTecla(ev) {
    const f = juego.fase();
    const k = ev.key.toLowerCase();
    if (k === 'p' || k === 'escape') { if (['jugando', 'pausa', 'aldea', 'diario'].includes(f)) { ev.preventDefault(); juego.alternarPausa(); } return; }
    if (f === 'aldea' && (k === 'e' || k === ' ' || k === 'enter')) { ev.preventDefault(); juego.interactuar(); return; }
    if (k === ' ' || k === 'enter') {
      if (f === 'inicio') { ev.preventDefault(); juego.empezar(1); }
      else if (f === 'historia' || f === 'charla') { ev.preventDefault(); seguirCuento(); }
      else if (f === 'fin' || f === 'victoria') { ev.preventDefault(); juego.otra(); }
      return;
    }
    if (f === 'carta' && ['1', '2', '3'].includes(k)) elegir(Number(k) - 1);
  }
  window.addEventListener('keydown', alTecla);
  const alOcultar = () => { if (document.hidden) juego.pausar(); };
  document.addEventListener('visibilitychange', alOcultar);

  return Object.assign(
    function desmontar() {
      window.removeEventListener('keydown', alTecla);
      document.removeEventListener('visibilitychange', alOcultar);
      clearTimeout(avisoReloj);
      clearTimeout(relojBanner);
      clearInterval(escribiendo);
      juego.destruir();
      raiz.remove();
    },
    { juego },
  );
}
