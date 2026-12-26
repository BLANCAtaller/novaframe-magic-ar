/**
 * Sistema de diseño de Villa Pug: colores, letras, botones, paneles y HUD.
 * Primero la base común; después las piezas del tema, que mandan.
 */

export const CSS = /* css */ `
.vp canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
:where(.vp) button{font:inherit;color:inherit;cursor:pointer;border:0;background:none;touch-action:manipulation}
.vp a.vp-btn{text-decoration:none}
.vp [hidden]{display:none!important}
.vp-barra{display:flex;align-items:center;gap:8px}
.vp-boton-hud svg{width:20px;height:20px}
.vp-heroe.caido{opacity:.55;filter:grayscale(.6)}
.vp-abajo{margin-top:auto;display:flex;justify-content:center}
@keyframes vp-latido{50%{transform:scale(1.06)}}
.vp-aviso.ver{opacity:1;transform:scale(1)}
@keyframes vp-entra{from{opacity:0}}
@keyframes vp-sube{from{transform:translateY(24px) scale(.96);opacity:0}}
.vp-panel p.aparece{opacity:0;animation:vp-texto .6s ease-out forwards}
@keyframes vp-texto{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.vp-acciones{display:flex;flex-direction:column;gap:9px;margin-top:14px}
.vp-btn .vp-col{display:flex;flex-direction:column;align-items:flex-start;text-align:left;line-height:1.15}
.vp-retrato{display:flex;justify-content:center;gap:10px;margin:4px 0 10px}
.vp-cine video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:saturate(1.15)}
.vp-fondo-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 1.2s;pointer-events:none}
.vp-cartas{display:grid;gap:10px;margin-top:10px}
.vp-carta:nth-child(2){animation-delay:.08s}.vp-carta:nth-child(3){animation-delay:.16s}
.vp-carta:active{transform:scale(.97)}
.vp-carta:nth-child(2) .vp-icono{animation-delay:-.8s}.vp-carta:nth-child(3) .vp-icono{animation-delay:-1.6s}
@keyframes vp-flota{50%{transform:translateY(-3px) rotate(-4deg)}}
.vp-pips{display:flex;gap:3px;margin-top:5px}
.vp-pips i{width:12px;height:5px;border-radius:3px;background:#ead8bf}
.vp-pips i.ya{background:currentColor;opacity:.55}
.vp-pips i.nuevo{background:currentColor;animation:vp-brilla .9s ease-in-out infinite}
@keyframes vp-brilla{50%{opacity:.35}}
.vp-heroe.golpe{animation:vp-sacude .35s}
.vp-carta em{font-style:normal;font-size:11px;font-weight:700;color:#b0577a}
.vp-tecla{display:inline-block;min-width:20px;padding:0 5px;border-radius:6px;background:#efe0c8;font-size:12px;font-weight:700;color:#6a4a3a}
/* Dificultad */
/* Cuento con diálogos */
.vp-cuento{padding-top:18px}
.vp-quien.bruja .vp-cara{animation:vp-pop .4s cubic-bezier(.2,1.6,.4,1),vp-tiembla .25s .4s 2}
@keyframes vp-pop{from{transform:scale(.4) rotate(-12deg);opacity:0}}
@keyframes vp-tiembla{25%{transform:translateX(-3px) rotate(-3deg)}75%{transform:translateX(3px) rotate(3deg)}}
.vp-pasos{display:flex;gap:5px;justify-content:center;margin-top:10px}
.vp-pasos i.ya{background:var(--quien,#7a3fb8);opacity:.45}
.vp-pasos i.ahora{background:var(--quien,#7a3fb8);width:18px;border-radius:4px}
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
.vp-banner[hidden]{display:none}
@keyframes vp-cinta{0%{transform:scale(.2) rotate(-8deg);opacity:0}14%{transform:scale(1.12) rotate(2deg);opacity:1}24%{transform:scale(1) rotate(0)}82%{transform:scale(1);opacity:1}100%{transform:scale(.9) translateY(-30px);opacity:0}}
@keyframes vp-aparece{0%{opacity:0;transform:scale(.3)}15%{opacity:1}80%{opacity:1}100%{opacity:0;transform:scale(1.2)}}
@keyframes vp-gira{to{rotate:360deg}}
.vp-confeti{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:4}
.vp-confeti i{position:absolute;top:-12px;width:9px;height:14px;border-radius:2px;animation:vp-cae linear forwards}
@keyframes vp-cae{to{transform:translate(var(--dx),110vh) rotate(var(--r));opacity:.9}}
/* Regalos de la Abuelita: entran volteándose, con rareza */
.vp-cartas{perspective:900px}
.vp-carta:nth-child(2){animation-delay:.12s}.vp-carta:nth-child(3){animation-delay:.24s}
@keyframes vp-voltea{from{transform:rotateY(100deg) scale(.8);opacity:0}}
@keyframes vp-destello{40%,100%{transform:translateX(120%)}}
.vp-carta.elegida{animation:vp-elegida .6s cubic-bezier(.2,1.5,.4,1) forwards;z-index:2}
.vp-carta.fuera{animation:vp-fuera .4s ease-in forwards}
@keyframes vp-fuera{to{transform:translateY(20px) scale(.9);opacity:0}}
/* ── Diseño general: tema de tejido (puntadas, ovillos) ── */
/* ── Arte del cuento (ilustraciones del autor) ── */
.vp-avance{position:relative;margin:12px 0 4px;border-radius:16px;overflow:hidden;aspect-ratio:3/1;background:#2a1a10 var(--arte-canon) center/cover no-repeat;box-shadow:0 6px 18px rgba(0,0,0,.35);text-align:left}
.vp-avance::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(20,8,4,.85),rgba(20,8,4,.1) 70%)}
.vp-avance > div{position:absolute;left:14px;top:50%;transform:translateY(-50%);z-index:1;color:#fff3dc;max-width:62%}
.vp-avance small{display:block;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#ffc14d}
.vp-avance b{display:block;font-size:19px;line-height:1.1;margin:2px 0}
.vp-avance span{font-size:12.5px;opacity:.9}
.vp-panel > *{position:relative}
.vp-retrato .vp-cara:nth-child(2){animation-delay:.1s}.vp-retrato .vp-cara:nth-child(3){animation-delay:.2s}.vp-retrato .vp-cara:nth-child(4){animation-delay:.3s}
/* HUD */
.vp-marcador svg{width:22px;height:22px;flex:none}
.vp-marcador.sube span{animation:vp-sube-num .35s cubic-bezier(.2,1.8,.4,1)}
@keyframes vp-sube-num{40%{transform:scale(1.35);color:#fff}}
.vp-pausa-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:6px 0 4px}
.vp-pausa-stats div{background:#fffaf2;border-radius:12px;padding:8px 2px;box-shadow:0 0 0 1.5px #ecd6b4 inset}
.vp-pausa-stats b{display:block;font-size:19px;color:#7a3fb8}
.vp-pausa-stats span{font-size:11px;color:#8a7080;font-weight:600}
.vp-triste .vp-cara{filter:saturate(.7);animation:vp-triste 2.4s ease-in-out infinite}
@keyframes vp-triste{50%{transform:translateY(3px) rotate(-4deg)}}
/* ── Árbol de habilidades ── */
.vp-nivelbar .vp-col2{flex:1;min-width:0;text-align:left}
.vp-btn-arbol svg{width:18px;height:18px}
.vp-btn-arbol em{position:absolute;top:-7px;right:-7px;min-width:19px;height:19px;border-radius:10px;background:#ff5b6b;color:#fff;font-style:normal;font-size:11px;
  display:grid;place-items:center;padding:0 4px;box-shadow:0 0 0 2px #fff;animation:vp-latido 1.1s ease-in-out infinite}
.vp-btn-arbol em:empty{display:none}
.vp-pantalla > .vp-panel{margin:auto}
.vp-fila-hud{display:flex;gap:8px;align-items:center}
.vp-fila-hud .vp-heroes{flex-wrap:wrap;min-width:0}
.vp-fila-hud .vp-nivel-hud{margin-left:auto;flex:none}
.vp-nivel-hud .vp-insignia{width:28px;height:28px;font-size:12px}
.vp-nivel-hud .vp-tubo{width:46px;height:6px}
/* ── Mundo abierto ── */
.vp-mision em{display:inline-block;margin-top:5px;font-style:normal;font-weight:700;font-size:12px;background:var(--oro);color:var(--tinta);border-radius:999px;padding:1px 9px}
.vp-mision.nueva{animation:vp-pop .5s cubic-bezier(.2,1.6,.4,1)}
.vp-accion svg{width:22px;height:22px}
@keyframes vp-latido{50%{transform:scale(1.05)}}
.vp-diario li.hecha{opacity:.7}.vp-diario li.bloqueada span{visibility:hidden}
@media (prefers-reduced-motion:reduce){.vp-accion{animation:none}}
/* ═══ Sistema de diseño ═══
   Tinta: el mismo contorno de los personajes. Cal: pared encalada. Talavera,
   cempasúchil, bugambilia y turquesa salen de la ilustración de la plaza.
   El púrpura queda reservado para el hechizo y los jefes. */
.vp{--tinta:#1d1526;--noche:#14233f;--cal:#f6f8f3;--cal2:#dfe9e6;--talavera:#2446a6;--cempa:#ffb52e;--bugambilia:#d9276f;--turquesa:#127a74;--hechizo:#9b4be0;
  --crema:#fff6e6;--oro:#ffc94d;--rosa:#ff8fb1;--lila:#b98cff;--verde:#6ee07a;--gris:#4d5570;
  --linea:2.5px solid var(--tinta);--titulo:'Caprasimo','Cooper Black',Georgia,serif;
  --azulejo:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='28' height='14'%3E%3Crect width='28' height='14' fill='%23f6f8f3'/%3E%3Cpath d='M0 0L7 7L0 14M14 0L7 7L14 14' fill='%232446a6'/%3E%3Cpath d='M14 0L21 7L14 14M28 0L21 7L28 14' fill='%23127a74'/%3E%3Cpath d='M7 3.4L10.6 7L7 10.6L3.4 7z' fill='%23ffb52e'/%3E%3Cpath d='M21 3.4L24.6 7L21 10.6L17.4 7z' fill='%23d9276f'/%3E%3C/svg%3E");
  position:relative;width:100%;height:100%;overflow:hidden;background:var(--noche);color:var(--crema);
  font-family:'Fredoka',ui-rounded,system-ui,sans-serif;user-select:none;-webkit-user-select:none;
  touch-action:none;-webkit-tap-highlight-color:transparent;border-radius:inherit}
.vp button:focus-visible,.vp a:focus-visible{outline:3px solid #fff;outline-offset:2px;box-shadow:0 0 0 6px var(--talavera)}
/* Panel de cal con franja de azulejos */
.vp-panel{position:relative;width:min(100%,440px);background:linear-gradient(var(--cal),#e9f0ec);color:var(--tinta);border:var(--linea);border-radius:20px;
  padding:34px 20px 20px;box-shadow:0 6px 0 var(--tinta),0 24px 60px rgba(4,8,22,.55);text-align:center;animation:vp-sube .4s cubic-bezier(.2,1.25,.4,1)}
.vp-panel::before{content:'';position:absolute;inset:0 0 auto;height:14px;background:var(--azulejo) center/28px 14px;border-bottom:var(--linea);border-radius:17px 17px 0 0;pointer-events:none}
.vp-panel h1{font:400 clamp(28px,8vw,38px)/1.05 var(--titulo);margin:4px 0 8px;color:var(--talavera)}
.vp-panel h2{font:400 26px/1.1 var(--titulo);margin:0 0 10px;color:var(--talavera);text-wrap:balance}
.vp-panel p{font-size:16px;line-height:1.45;margin:0 0 10px;color:#33304a}
.vp-sub{font-size:15px;font-weight:500;color:var(--gris);margin:0 0 12px}
.vp-nota{font-size:13px;color:var(--gris);margin-top:12px;line-height:1.4}
.vp-enlace{font-size:14px;color:var(--talavera);font-weight:600;text-decoration:underline;padding:8px}
.vp-pantalla{position:absolute;inset:0;display:flex;align-items:flex-start;justify-content:center;padding:18px;background:linear-gradient(rgba(12,20,42,.62),rgba(10,14,32,.86));overflow-y:auto;animation:vp-entra .25s ease-out;touch-action:pan-y}
/* Botones: color plano, tinta y sombra dura */
.vp-btn{position:relative;display:flex;align-items:center;justify-content:center;gap:10px;min-height:52px;border-radius:14px;padding:10px 18px;font-weight:600;font-size:18px;line-height:1.15;
  background:var(--cempa);color:var(--tinta);border:var(--linea);box-shadow:0 4px 0 var(--tinta);transition:transform .08s,box-shadow .08s,filter .15s}
.vp-btn:hover{filter:brightness(1.06)}
.vp-btn:active{transform:translateY(4px);box-shadow:0 0 0 var(--tinta)}
.vp-btn.lila{background:var(--bugambilia);color:#fff}
.vp-btn.lila:active,.vp-btn.verde:active{box-shadow:0 0 0 var(--tinta)}
.vp-btn.verde{background:var(--turquesa);color:#fff}
.vp-btn.suave{background:#fff;color:var(--tinta);min-height:46px;font-size:16px;box-shadow:0 3px 0 var(--tinta)}
.vp-btn small{display:block;font-size:13px;font-weight:500;opacity:.9}
.vp-btn svg{width:28px;height:28px;flex:none}
.vp-btn-arbol{position:relative;display:flex;align-items:center;gap:6px;min-height:44px;border-radius:12px;padding:8px 14px;font-weight:600;font-size:15px;color:#fff;background:var(--turquesa);border:var(--linea);box-shadow:0 3px 0 var(--tinta)}
.vp-btn-arbol{flex:none}
.vp-btn-arbol em,.vp-btn em{position:absolute;top:-9px;right:-7px;min-width:22px;height:22px;border-radius:11px;background:var(--bugambilia);color:#fff;font-style:normal;font-size:12px;font-weight:700;display:grid;place-items:center;padding:0 5px;border:2px solid var(--tinta)}
.vp-btn em:empty{display:none}
/* Retratos: medallón con tinta */
.vp-cara{width:36px;height:36px;flex:none;border-radius:50%;overflow:hidden;background:var(--cal);border:2px solid var(--tinta)}
.vp-cara svg{display:block;width:100%;height:100%}
.vp-retrato .vp-cara{width:62px;height:62px;border-width:2.5px;animation:vp-pop .4s cubic-bezier(.2,1.6,.4,1) backwards}
/* Barras */
.vp-tubo{position:relative;height:9px;border-radius:6px;background:rgba(8,10,26,.65);overflow:hidden;border:1.5px solid var(--tinta)}
.vp-tubo i{position:relative;display:block;height:100%;background:linear-gradient(#a6f08a 45%,#55c553 45%);transition:width .2s}
.vp-tubo.bajo i{background:linear-gradient(#ff9d92 45%,#e33d4e 45%)}
.vp-tubo s{position:absolute;left:0;top:0;bottom:0;background:#fff;opacity:.85;transition:width .5s .35s ease-out}
.vp-tubo.xp i{background:linear-gradient(#8fc2ff 45%,#3d6ee0 45%)}
.vp-jefe .vp-tubo i{background:linear-gradient(#df9dff 45%,#9b4be0 45%)}
/* ── HUD ── */
.vp-hud{position:absolute;inset:0;pointer-events:none;padding:max(10px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));display:flex;flex-direction:column;gap:8px}
.vp-chip{background:rgba(17,24,48,.82);border:2px solid var(--tinta);border-radius:14px;padding:5px 10px;font-weight:600;font-size:14px;line-height:1.2}
.vp-boton-hud{pointer-events:auto;width:44px;height:44px;border-radius:12px;padding:0;display:grid;place-items:center;flex:none;background:var(--cal);color:var(--tinta);box-shadow:0 3px 0 var(--tinta)}
.vp-boton-hud:active{transform:translateY(3px);box-shadow:none}
.vp-heroes{display:flex;gap:6px;min-width:0}
.vp-heroe{position:relative;display:flex;align-items:center;gap:0;padding:0;border:0;background:none;min-width:0;border-radius:14px}
.vp-heroe .vp-cara{width:42px;height:42px;z-index:1}
.vp-vida{min-width:0;margin-left:-7px}
.vp-vida .vp-tubo{width:66px;height:14px;border-width:2px;border-radius:0 8px 8px 0}
.vp-vida span{display:block;font-size:12px;font-weight:600;line-height:1.15;padding-left:10px;text-shadow:0 1px 0 var(--tinta),0 0 4px var(--tinta)}
.vp-vida em{display:none}
.vp-ayudante{margin-left:-10px}.vp-ayudante .vp-cara{width:30px;height:30px}
.vp-heroe.peligro{animation:vp-peligro .7s ease-in-out infinite}
@keyframes vp-peligro{50%{filter:drop-shadow(0 0 7px #ff3b52)}}
@keyframes vp-sacude{20%{transform:translateX(-5px) rotate(-3deg);filter:brightness(1.8) saturate(2)}40%{transform:translateX(5px) rotate(3deg)}60%{transform:translateX(-2px)}80%{transform:translateX(2px)}}
.vp-marcador{margin-left:auto;display:flex;align-items:center;gap:6px;background:none;border:0;padding:0;font-variant-numeric:tabular-nums}
.vp-marcador span{font-size:19px;font-weight:700;color:#fff;text-shadow:0 2px 0 var(--tinta),0 0 5px var(--tinta)}
.vp-objetivo{align-self:center;display:flex;align-items:center;gap:10px;max-width:100%}
.vp-objetivo b{font-size:14.5px;font-weight:600}
.vp-objetivo.bien{background:var(--turquesa)}
.vp-objetivo.urge{background:#a81f3d;animation:vp-latido .6s ease-in-out infinite}
.vp-puntos{display:flex;gap:4px}
.vp-punto{width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.28)}
.vp-punto.ya{background:var(--cempa)}
.vp-punto.ahora{background:#fff;box-shadow:0 0 0 2px var(--cempa)}
.vp-jefe{align-self:center;width:min(100%,420px);text-align:center;background:none;border:0;padding:0;animation:vp-pop .5s cubic-bezier(.2,1.6,.4,1)}
.vp-jefe b{display:block;font:400 19px/1.1 var(--titulo);color:#fff;text-shadow:0 2px 0 var(--tinta),0 0 6px var(--tinta)}
.vp-jefe .vp-tubo{height:16px;border-width:2.5px;margin-top:3px;border-radius:9px}
.vp-runa{display:flex;flex-direction:column;align-items:center;gap:4px;background:none;border:0;padding:0}
.vp-runa-aro{width:54px;height:54px;border-radius:50%;display:grid;place-items:center;border:var(--linea);background:conic-gradient(var(--cempa) calc(var(--k,0)*1turn),rgba(17,24,48,.85) 0)}
.vp-runa-aro svg{width:40px;height:40px;padding:6px;border-radius:50%;background:var(--noche);box-sizing:border-box}
.vp-runa span{font-size:14px;font-weight:600;text-shadow:0 1px 0 var(--tinta),0 0 5px var(--tinta)}
.vp-runa span:empty{display:none}
.vp-runa.lista .vp-runa-aro{animation:vp-latido .9s ease-in-out infinite;box-shadow:0 0 0 4px rgba(255,181,46,.35),0 0 26px rgba(255,181,46,.9)}
/* Globo: lo que dicen mientras se juega, sin parar la partida */
.vp-dicho{align-self:center;margin-top:auto;display:flex;align-items:center;gap:0;max-width:min(100%,460px);animation:vp-dicho .35s cubic-bezier(.2,1.4,.4,1)}
.vp-dicho .vp-cara{width:56px;height:56px;border-width:2.5px;z-index:1}
.vp-dicho p{margin:0 0 0 -12px;padding:9px 14px 10px 22px;background:var(--cal);color:var(--tinta);border:var(--linea);border-radius:14px;font-size:15px;font-weight:500;line-height:1.3;text-align:left}
.vp-dicho:not([hidden]) + .vp-abajo{margin-top:0}
@keyframes vp-dicho{from{transform:translateY(16px) scale(.92);opacity:0}}
/* ── Portada: la ilustración manda ── */
.vp-pantalla[data-p="inicio"]{padding:0;background:var(--arte-portada) 62% 22%/cover no-repeat,var(--noche);animation:vp-entra .35s ease-out}
.vp-fondo-video.lista{opacity:.28}
.vp-portada{position:relative;z-index:1;width:100%;min-height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:flex-end;gap:12px;
  padding:64px max(18px,calc((100% - 444px)/2)) max(18px,env(safe-area-inset-bottom));background:linear-gradient(transparent 22%,rgba(10,18,42,.72) 50%,rgba(10,18,42,.94) 72%)}
.vp-picado{position:absolute;z-index:2;top:0;left:0;right:0;height:46px;pointer-events:none;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='46'%3E%3Cpath d='M0 3Q110 13 220 3' fill='none' stroke='%231d1526' stroke-width='2'/%3E%3Cg fill-rule='evenodd'%3E%3Cpath fill='%23d9276f' d='M6 4h46v28l-6 6-6-6-6 6-6-6-5 6-6-6-5 6-6-6zM29 12a5 5 0 100 10 5 5 0 000-10zM14 12l4 4-4 4-4-4zM44 12l4 4-4 4-4-4zM22 27h14l-7 4z'/%3E%3Cpath fill='%23ffb52e' d='M60 7h46v28l-6 6-6-6-6 6-6-6-5 6-6-6-5 6-6-6zM83 14l6 7-6 7-6-7zM68 14a3 3 0 100 6 3 3 0 000-6zM98 14a3 3 0 100 6 3 3 0 000-6z'/%3E%3Cpath fill='%23127a74' d='M114 7h46v28l-6 6-6-6-6 6-6-6-5 6-6-6-5 6-6-6zM137 14a5 5 0 100 10 5 5 0 000-10zM122 15l4 4-4 4-4-4zM152 15l4 4-4 4-4-4z'/%3E%3Cpath fill='%23f6f8f3' d='M168 4h46v28l-6 6-6-6-6 6-6-6-5 6-6-6-5 6-6-6zM191 11l6 7-6 7-6-7zM176 11a3 3 0 100 6 3 3 0 000-6zM206 11a3 3 0 100 6 3 3 0 000-6z'/%3E%3C/g%3E%3C/svg%3E") center top/220px 46px;transform-origin:top;animation:vp-mece 5s ease-in-out infinite}
@keyframes vp-mece{50%{transform:skewX(2deg)}}
.vp-logo{margin:0;font:400 clamp(60px,19vw,88px)/.84 var(--titulo);color:#fff;text-align:left;letter-spacing:-.02em;-webkit-text-stroke:10px var(--tinta);paint-order:stroke fill;filter:drop-shadow(0 5px 0 var(--tinta))}
.vp-logo span{display:block}
.vp-logo span + span{color:var(--cempa);margin-left:.35em}
.vp-capitulo{margin:10px 0 4px;font-size:17px;font-weight:500;line-height:1.3;color:#fff;text-wrap:balance}
.vp-principal{min-height:66px;font-size:21px}
.vp-principal .vp-col{align-items:flex-start}
.vp-par{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.vp-par .vp-btn{font-size:16px;padding:8px 10px;min-height:54px}
.vp-opcion{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;border:var(--linea);border-radius:13px;overflow:hidden;background:rgba(246,248,243,.14)}
.vp-opcion button{min-height:44px;padding:6px 4px;font-weight:600;font-size:15px;color:#fff}
.vp-opcion button + button{border-left:var(--linea)}
.vp-opcion button.si{background:var(--cal);color:var(--tinta)}
.vp-portada p.vp-nota{margin:0;color:#dfe6f5;font-size:14px}
.vp-reinicio{align-self:center;min-height:44px;padding:4px 12px;color:#dfe6f5;font-size:14px;font-weight:500;text-decoration:underline;text-underline-offset:3px}
/* ── Cuento: escena a pantalla completa y el diálogo abajo ── */
.vp-pantalla[data-p="historia"]{padding:18px 14px max(16px,env(safe-area-inset-bottom));background:linear-gradient(rgba(12,20,46,.25),rgba(12,20,46,.35) 40%,rgba(10,14,32,.9)),var(--arte-plaza) center/cover no-repeat,var(--noche);animation:vp-entra .35s ease-out}
.vp-panel.vp-cuento{margin:0 auto;width:min(100%,560px);min-height:100%;box-sizing:border-box;display:flex;flex-direction:column;background:none;border:0;box-shadow:none;padding:0;animation:none}
.vp-panel.vp-cuento::before{display:none}
.vp-cuento h2{order:0;font-size:clamp(28px,8vw,42px);line-height:1;color:#fff;-webkit-text-stroke:6px var(--tinta);paint-order:stroke fill;margin:18px 0 12px}
.vp-cuento .vp-premio{order:1}.vp-cuento .vp-cine{order:2}
.vp-cuento .vp-dialogo{order:3;margin-top:auto}.vp-cuento .vp-acciones{order:4}
.vp-cine{position:relative;width:100%;aspect-ratio:16/9;border-radius:16px;overflow:hidden;margin:0 0 12px;background:var(--noche);border:var(--linea);box-shadow:0 0 0 5px var(--cal),0 0 0 7.5px var(--tinta);box-sizing:border-box}
.vp-cine::after{display:none}
.vp-cine{display:block;padding:0;font:inherit;cursor:pointer}
.vp-cine span{position:absolute;right:8px;bottom:8px;padding:6px 12px;border-radius:9px;background:var(--cal);color:var(--tinta);border:2px solid var(--tinta);font-size:14px;font-weight:600}
.vp-dialogo{position:relative;text-align:left;margin:54px 0 0;padding:26px 16px 14px;border-radius:18px;background:var(--cal);border:var(--linea);box-shadow:0 5px 0 var(--quien,var(--talavera)),0 5px 0 2.5px var(--tinta);cursor:pointer;min-height:148px;box-sizing:border-box}
.vp-quien{display:flex;align-items:flex-end;gap:8px;margin:-74px 0 8px -4px}
.vp-quien .vp-cara{width:88px;height:88px;border-width:3px;box-shadow:0 0 0 4px var(--quien,var(--talavera)),0 0 0 6.5px var(--tinta);animation:vp-pop .35s cubic-bezier(.2,1.6,.4,1)}
.vp-quien b{font:400 20px/1 var(--titulo);background:none;box-shadow:none;color:var(--tinta);padding:0 0 6px 6px;margin:0}
.vp-linea{font-size:18px!important;line-height:1.4!important;color:var(--tinta)!important;margin:0!important;min-height:4.2em}
.vp-linea.narra{font-style:normal;color:#33304a!important}
.vp-saltar{position:absolute;top:6px;right:8px;min-height:40px;font-size:14px;font-weight:600;color:var(--gris);padding:4px 10px;background:none}
.vp-pasos i{width:8px;height:8px;border-radius:50%;background:#c3cdd2;transition:width .2s}
.vp-cuento .vp-stats div{animation-delay:.3s}
.vp-stats div,.vp-pausa-stats div{background:var(--cal);color:var(--tinta);border:2px solid var(--tinta);border-radius:12px;padding:8px 2px}
.vp-stats b,.vp-pausa-stats b{display:block;font:400 21px/1.1 var(--titulo);color:var(--talavera)}
.vp-stats span,.vp-pausa-stats span{font-size:12.5px;color:var(--gris);font-weight:500}
/* ── Carteles ── */
.vp-banner{position:absolute;left:0;right:0;top:22%;display:grid;place-items:center;pointer-events:none;z-index:3;padding:0 14px}
.vp-rayos{display:none}
.vp-cinta{position:relative;text-align:center;padding:14px 30px 16px;color:var(--tinta);background:var(--cempa);border:3px solid var(--tinta);border-radius:12px;box-shadow:0 6px 0 var(--tinta);max-width:min(100%,460px);box-sizing:border-box;animation:vp-cinta 2.3s cubic-bezier(.2,1.5,.4,1) forwards}
.vp-cinta::before,.vp-cinta::after{display:none}
.vp-cinta b{display:block;font:400 clamp(28px,8.4vw,42px)/1 var(--titulo);text-shadow:none;text-wrap:balance}
.vp-cinta small{display:block;font-size:16px;font-weight:500;line-height:1.3;opacity:1;margin-top:6px}
.vp-banner.nivel{top:auto;bottom:29%}
.vp-banner.nivel .vp-cinta{padding:8px 18px 10px;max-width:290px;border-width:2.5px;box-shadow:0 4px 0 var(--tinta)}
.vp-banner.nivel .vp-cinta b{font-size:22px}
.vp-banner.nivel .vp-cinta small{font-size:13px;margin-top:3px}
.vp-banner.objetivo .vp-cinta{background:var(--cal)}
.vp-banner.objetivo .vp-cinta b{color:var(--talavera)}
.vp-banner.pista .vp-cinta{background:var(--talavera);color:#fff}
.vp-banner.jefe .vp-cinta{background:var(--hechizo);color:#fff;box-shadow:0 6px 0 var(--tinta),0 0 60px rgba(155,75,224,.8)}
.vp-banner.jefe .vp-cinta b{text-shadow:0 3px 0 var(--tinta)}
.vp-aviso{position:absolute;left:0;right:0;top:32%;text-align:center;font:400 clamp(26px,7.5vw,42px)/1.05 var(--titulo);color:#fff;-webkit-text-stroke:7px var(--tinta);paint-order:stroke fill;text-shadow:none;pointer-events:none;opacity:0;transform:scale(.8);transition:opacity .2s,transform .3s cubic-bezier(.2,1.6,.4,1)}
/* ── Regalos ── */
.vp-carta{position:relative;overflow:hidden;display:flex;align-items:center;gap:14px;text-align:left;border-radius:16px;padding:12px;background:#fff;border:var(--linea);box-shadow:0 4px 0 var(--tinta);transition:transform .1s;animation:vp-voltea .5s cubic-bezier(.2,1.3,.4,1) backwards}
.vp-carta:hover{transform:translateY(-3px)}
.vp-carta .vp-icono{position:relative;width:62px;height:62px;flex:none;border-radius:14px;display:grid;place-items:center;background:currentColor;border:var(--linea);box-shadow:inset 0 -7px 0 rgba(0,0,0,.16);animation:vp-flota 2.4s ease-in-out infinite}
.vp-carta .vp-icono svg{width:42px;height:42px}
.vp-carta b{display:block;color:var(--tinta);font:400 19px/1.1 var(--titulo);margin-bottom:3px;padding-right:52px}
.vp-carta span{display:block;color:#3f4058;font-size:14.5px;line-height:1.3}
.vp-carta.rara{background:linear-gradient(110deg,#fff 55%,#cfe4ff);box-shadow:0 4px 0 var(--talavera),0 4px 0 2.5px var(--tinta)}
.vp-carta.epica{background:linear-gradient(110deg,#fff 50%,#ffd6e6);box-shadow:0 4px 0 var(--bugambilia),0 4px 0 2.5px var(--tinta)}
.vp-rareza{position:absolute;top:8px;right:8px;font-size:12px;font-weight:600;letter-spacing:0;font-style:normal;padding:2px 8px;border-radius:7px;color:#fff;background:var(--talavera)}
.vp-carta.epica .vp-rareza{background:var(--bugambilia)}
@keyframes vp-elegida{30%{transform:scale(1.08) rotate(-1deg)}100%{transform:scale(1.04);background:var(--cempa)}}
.vp-globo{position:relative;display:inline-block;background:#fff;border:2px solid var(--tinta);border-radius:12px;padding:6px 14px;font-size:15px;font-weight:500;color:var(--tinta);margin:0 0 10px;animation:vp-pop .4s .1s cubic-bezier(.2,1.6,.4,1) backwards}
.vp-globo::before{content:'';position:absolute;top:-8px;left:50%;width:12px;height:12px;margin-left:-7px;background:#fff;border:solid var(--tinta);border-width:2px 0 0 2px;transform:rotate(45deg)}
/* ── Nivel, árbol y diario ── */
.vp-insignia{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font:400 17px/1 var(--titulo);color:#fff;background:var(--talavera);border:var(--linea)}
.vp-nivelbar{display:flex;align-items:center;gap:10px;margin:4px 0 10px;padding:8px;border-radius:14px;background:#fff;border:2px solid var(--tinta)}
.vp-nivelbar small{display:block;font-size:13px;color:var(--gris);font-weight:500;margin-bottom:3px}
.vp-nivelbar .vp-tubo{height:10px;background:var(--cal2)}
.vp-diario{list-style:none;margin:10px 0 4px;padding:0;display:grid;gap:0;text-align:left;max-height:46vh;overflow-y:auto;border-top:2px solid var(--cal2)}
.vp-diario li{display:flex;gap:10px;align-items:flex-start;padding:10px 4px;border-bottom:2px solid var(--cal2)}
.vp-diario li i{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:700;font-size:14px;background:var(--cal2);color:var(--gris)}
.vp-diario li b{display:block;font-size:16px;font-weight:600;color:var(--tinta)}
.vp-diario li span{display:block;font-size:14px;color:var(--gris);line-height:1.35}
.vp-diario li.hecha i{background:var(--turquesa);color:#fff}
.vp-diario li.activa,.vp-diario li.nueva{background:#ffe9bd;border-radius:10px;padding:10px 8px}
.vp-diario li.activa i,.vp-diario li.nueva i{background:var(--cempa);color:var(--tinta)}
.vp-diario li.bloqueada b{color:#6d7488}
.vp-diario li.pista i{background:var(--talavera);color:#fff}
.vp-seccion{font:400 19px/1.1 var(--titulo);color:var(--tinta);text-align:left;margin:14px 0 0}
/* ── Pueblo ── */
.vp-mundo{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px;background:none;border:0;padding:0 4px;text-shadow:0 2px 0 var(--tinta),0 0 6px var(--tinta)}
.vp-mundo b{font:400 21px/1.1 var(--titulo);color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vp-hud-aldea .vp-mundo small{font-size:14px;opacity:1;font-weight:500}
.vp-hud .vp-nivel-hud{display:flex;align-items:center;gap:5px;background:none;border:0;padding:0}
.vp-mision{pointer-events:auto;cursor:pointer;align-self:flex-start;max-width:min(66%,300px);text-align:left;background:var(--cal)!important;border:var(--linea)!important;border-radius:14px;padding:8px 12px 10px!important;box-shadow:0 3px 0 var(--tinta);color:var(--tinta)!important;margin-inline:max(0px,calc((100% - 620px)/2)) 0}
.vp-mision small{display:block;font-size:12.5px;letter-spacing:0;text-transform:none;font-weight:600;color:var(--bugambilia);opacity:1}
.vp-mision b{display:block;font-size:16px;font-weight:600;line-height:1.2}
.vp-mision span{display:block;font-size:14px;opacity:1;color:#3f4058;line-height:1.3;margin-top:2px}
.vp-accion{pointer-events:auto;display:flex;align-items:center;gap:8px;min-height:56px;padding:10px 24px;border-radius:16px;font-weight:600;font-size:18px;background:var(--cempa);color:var(--tinta);border:var(--linea);box-shadow:0 4px 0 var(--tinta);animation:vp-latido 1.4s ease-in-out infinite}
.vp-accion.cerrado{background:#b9c2cf;box-shadow:0 4px 0 var(--tinta);animation:none}
.vp-accion:active{transform:translateY(4px);box-shadow:none}
/* ── Detalles ── */
.vp-pantalla{z-index:5}
.vp-pips i{background:#c3cdd2}
.vp-tecla{background:var(--cal2);color:var(--tinta);font-size:13px}
.vp-diario li.bloqueada span{display:none}
.vp-cine:not(:has(video.lista)){display:none}
.vp-cuento > *{flex-shrink:0}
.vp-cuento .vp-premio{margin-bottom:84px}
.vp-btn.suave svg{color:var(--turquesa)}
/* ── Telón: un ovillo que rueda y se lleva la pantalla ── */
.vp-viaje{overflow:hidden}.vp-viaje>div{position:relative;z-index:1;padding:34px 44px;text-shadow:0 2px 0 rgba(12,8,24,.75),0 0 18px rgba(12,8,24,.8);background:radial-gradient(closest-side,rgba(12,8,24,.62),rgba(12,8,24,0))}.vp-viaje-mapa{position:absolute;inset:-6%;background:center/cover;opacity:.55;animation:vp-vuelo 7s ease-out forwards}
@keyframes vp-vuelo{from{transform:scale(1.35) rotate(-2deg)}to{transform:scale(1.02)}}
.vp-telon{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:9}
.vp-telon i{position:absolute;top:50%;left:0;border-radius:50%;border:4px solid var(--tinta);box-sizing:border-box;background:
  repeating-radial-gradient(ellipse 60% 100% at 20% 50%,transparent 0 3.2%,rgba(29,21,38,.28) 3.2% 3.8%),
  repeating-radial-gradient(ellipse 100% 45% at 60% 110%,transparent 0 4%,rgba(255,255,255,.2) 4% 4.8%),radial-gradient(circle at 40% 30%,#c98bff,#8a3fd0 45%,#5a1f9e)}
.vp-calma .vp-telon{display:none}
.vp-calma .vp-btn,.vp-calma .vp-carta .vp-icono,.vp-calma .vp-picado,.vp-calma .vp-heroe,.vp-calma .vp-accion{animation:none}
/* ── Tamaños de pantalla (al final: ajustan todo lo anterior) ── */
.vp-pantalla > .vp-panel:not(.vp-cuento){margin:auto}
.vp-barra,.vp-fila-hud{width:100%;max-width:620px;margin-inline:auto}
/* Sala de cine: el cuento a pantalla completa */
.vp-sala-cine{position:absolute;inset:0;z-index:60;background:#050308;overflow:hidden;color:#fff;animation:vp-entra .25s ease-out}
.vp-sala-cine[hidden]{display:none}
.vp-lienzo-cine{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);overflow:hidden}
.vp-lienzo-cine.acostado{transform:translate(-50%,-50%) rotate(90deg)}
.vp-lienzo-cine video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;touch-action:none;cursor:pointer}
.cerca .vp-lienzo-cine video{cursor:grab}
.vp-sala-cine button{width:48px;height:48px;flex:none;display:grid;place-items:center;border:0;border-radius:12px;background:rgba(10,6,16,.72);color:#fff;cursor:pointer;padding:0}
.vp-sala-cine button[hidden]{display:none}
.vp-sala-cine button svg{width:26px;height:26px}
.vp-sala-cine button:focus-visible,.vp-sala-cine input:focus-visible{outline:3px solid var(--cempa);outline-offset:2px}
.vp-sala-cine button[aria-pressed=true]{background:var(--cempa);color:var(--tinta)}
.vp-cine-alto,.vp-cine-bajo{position:absolute;left:0;right:0;display:flex;align-items:center;gap:8px;padding:10px max(14px,env(safe-area-inset-left)) 10px max(14px,env(safe-area-inset-right));opacity:0;transition:opacity .25s;pointer-events:none}
.vp-cine-alto{top:0;background:linear-gradient(rgba(5,3,8,.75),transparent)}
.vp-cine-alto b{flex:1;font:400 20px/1.2 Caprasimo,serif;text-shadow:0 2px 6px #000}
.vp-cine-bajo{bottom:0;background:linear-gradient(transparent,rgba(5,3,8,.8));padding-top:24px}
.mandos .vp-cine-alto,.mandos .vp-cine-bajo,.vp-cine-alto:has(:focus-visible),.vp-cine-bajo:has(:focus-visible){opacity:1}
.mandos .vp-cine-alto>*,.mandos .vp-cine-bajo>*{pointer-events:auto}
.vp-cine-bajo span{font-size:15px;font-variant-numeric:tabular-nums;white-space:nowrap}
.vp-cine-bajo input{flex:1;min-width:40px;height:44px;margin:0;background:none;-webkit-appearance:none;appearance:none;cursor:pointer}
.vp-cine-bajo input::-webkit-slider-runnable-track{height:8px;border-radius:4px;background:linear-gradient(90deg,var(--cempa) var(--k,0%),rgba(255,255,255,.35) var(--k,0%))}
.vp-cine-bajo input::-moz-range-track{height:8px;border-radius:4px;background:linear-gradient(90deg,var(--cempa) var(--k,0%),rgba(255,255,255,.35) var(--k,0%))}
.vp-cine-bajo input::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;margin-top:-7px;border-radius:50%;background:#fff;border:3px solid var(--tinta)}
.vp-cine-aviso{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);margin:0;padding:10px 18px;border-radius:12px;background:rgba(10,6,16,.85);font-size:18px;font-weight:600;white-space:nowrap;opacity:0;transition:opacity .3s;pointer-events:none}
.vp-cine-aviso.ver{opacity:1}
/* El cuento por partes, en el diario */
.vp-mapa{position:relative;width:min(100%,560px);aspect-ratio:1;margin:4px auto 0;border:var(--linea);border-radius:14px;overflow:hidden;background:#e9d3b4;box-shadow:0 4px 0 var(--tinta)}
.vp-mapa canvas{position:absolute;inset:0;width:100%;height:100%}
.vp-ver-mapa{margin:12px auto 0;width:min(100%,560px)}.vp-ver-mapa svg{width:24px;height:24px}
.vp-mapa-sala{position:absolute;inset:0;z-index:20;background:radial-gradient(circle at 50% 40%,#3a2a4e,#140d22);animation:vp-entra .2s ease-out}.vp-mapa-sala[hidden]{display:none}
.vp-mapa-sala .vp-mapa-marco{position:absolute;inset:0;overflow:auto;display:grid;padding:12px;touch-action:pan-x pan-y;overscroll-behavior:contain;scrollbar-width:none}
.vp-mapa-sala .vp-mapa-marco::-webkit-scrollbar{display:none}
.vp-mapa-sala .vp-mapa{width:max(700px,min(calc(100cqh - 24px),calc(100cqw - 24px)));margin:auto;flex:none}
.vp-mapa-sala{container-type:size}
.vp-mapa-sala .vp-pin{font-size:15px;max-width:150px;padding:6px 12px}.vp-mapa-sala .vp-pin-vecino{width:40px;height:40px;border-width:2.5px}.vp-mapa-sala .vp-pin-yo{width:50px;height:50px}
.vp-cerrar-mapa{position:absolute!important;right:14px;top:max(14px,env(safe-area-inset-top));z-index:3;width:52px;height:52px;border:var(--linea);border-radius:14px;background:var(--cal);color:var(--tinta);display:grid;place-items:center;box-shadow:0 4px 0 var(--tinta)}.vp-cerrar-mapa svg{width:26px;height:26px}
.vp-pin{z-index:2}.vp-mapa .vp-pin-vecino{display:none}.vp-mapa-sala .vp-mapa .vp-pin-vecino{display:block}
.vp-pin-vecino{position:absolute;width:25px;height:25px;transform:translate(-50%,-50%);pointer-events:none;border-width:1.5px;box-shadow:0 2px 4px rgba(20,10,30,.45)}
.vp-pin{position:absolute;transform:translate(-50%,-50%);min-height:44px;min-width:44px;max-width:104px;padding:4px 9px;border-radius:12px;border:2px solid var(--tinta);background:rgba(255,250,238,.93);color:var(--tinta);font:600 13px/1.1 Fredoka,system-ui,sans-serif;box-shadow:0 3px 0 var(--tinta);cursor:pointer}
.vp-pin:active{transform:translate(-50%,calc(-50% + 3px));box-shadow:none}
.vp-pin.cerrado{width:34px;height:34px;min-width:0;min-height:0;padding:0;display:grid;place-items:center;border:0;background:none;color:#5a3d52;box-shadow:none;cursor:default;font:28px/1 Caprasimo,Georgia,serif;text-shadow:0 2px 0 rgba(255,255,255,.7)}
.vp-pin-meta{position:absolute;width:18px;height:18px;transform:translate(-50%,-34px) rotate(45deg);background:var(--cempa);border:2.5px solid var(--tinta);pointer-events:none;z-index:2}
.vp-mapa .vp-pin-yo{position:absolute;width:34px;height:34px;transform:translate(-50%,-52px);border:2.5px solid var(--tinta);border-radius:50%;overflow:hidden;pointer-events:none;z-index:3}
.vp-partes{display:grid;gap:8px}
.vp-parte{display:flex;align-items:center;gap:10px;min-height:48px;padding:6px 12px;border-radius:12px;border:2px solid var(--tinta);background:var(--talavera);color:#fff;font:600 16px/1.2 Fredoka,sans-serif;text-align:left;cursor:pointer}
.vp-parte i{width:28px;height:28px;flex:none;display:grid;place-items:center;border-radius:50%;background:var(--cempa);color:var(--tinta);font-style:normal;font-weight:700}
.vp-parte.cerrada{background:var(--cal2);color:#5b5866;border-style:dashed;cursor:default}
.vp-parte.cerrada i{background:#c9cfcf}
@media (max-width:360px){.vp-vida .vp-tubo{width:50px}}
@media (max-width:430px){.vp-ayudante .vp-cara{width:24px;height:24px;border-width:2px}.vp-heroe:not(.vp-ayudante) + .vp-ayudante{margin-left:-2px}}
.vp-hud.vp-hud-aldea>*{max-width:none;width:100%;box-sizing:border-box}.vp-hud.vp-hud-aldea>.vp-mision{width:auto;max-width:min(66%,340px);align-self:flex-start;margin-inline:0}
/* ── Retratos 3D ── */
.vp-r3{display:block;width:100%;height:100%;background:radial-gradient(circle at 50% 35%,#fff6dc,#f3cf9b) center/cover no-repeat}
.con-retratos .vp-r3{background-color:#f6dcae}
.vp-r3[data-r="gio"],.vp-r3[data-r="topper"]{background-color:#bfe6ee}.vp-r3[data-r="abuelita"],.vp-r3[data-r="maya"]{background-color:#ffd3df}.vp-r3[data-r="bruja"]{background-color:#d9b8f2}.vp-r3[data-r="jesus"],.vp-r3[data-r="chuy"]{background-color:#c9e6c4}
.con-retratos .vp-cuento .vp-dialogo{margin-top:auto}.con-retratos .vp-cuento::before{content:'';order:2;flex:none;height:clamp(130px,25vh,205px)}.con-retratos .vp-cuento .vp-premio{margin-bottom:0}
.con-retratos .vp-quien{position:absolute;left:8px;bottom:100%;margin:0;gap:0;transform-origin:50% 100%}
.con-retratos .vp-quien:not(.narra) .vp-cara{width:clamp(150px,27vh,220px);height:clamp(150px,27vh,220px);border:0;border-radius:0;box-shadow:none;background:none;overflow:visible;transform-origin:50% 100%;filter:drop-shadow(0 0 0 var(--tinta)) drop-shadow(0 6px 10px rgba(10,14,32,.45))}
.con-retratos .vp-quien:not(.narra) .vp-r3{background-color:transparent}
.con-retratos .vp-quien b{align-self:flex-end;margin:0 0 -17px -14px;padding:7px 16px 8px;border-radius:12px;border:var(--linea);background:var(--quien,var(--talavera));color:#fff;font-size:19px;z-index:1;text-align:left}
.con-retratos .vp-quien.narra{bottom:calc(100% - 26px)}.con-retratos .vp-quien.narra b{margin:0 0 8px 8px}
.vp-quien.habla .vp-r3{animation:vp-habla .24s ease-in-out infinite alternate;transform-origin:50% 100%}
.vp-quien .vp-r3{position:relative}
/* La primera línea del texto le deja su lugar al botón Saltar. */
.vp-linea::before{content:"";float:right;width:58px;height:1em}
.vp-quien .vp-r3::after{content:"";position:absolute;inset:0;background:center/cover no-repeat;opacity:0}
.vp-quien.abre .vp-r3::after{opacity:1}
@keyframes vp-habla{from{transform:scale(1.02,.975)}to{transform:scale(.985,1.03) rotate(.6deg)}}
.vp-calma .vp-quien.habla .vp-r3{animation:none}
.vp-pantalla[data-p="historia"].en-pueblo{background:linear-gradient(transparent 45%,rgba(18,12,40,.62))}
.en-pueblo .vp-cuento h2{visibility:hidden;height:0;margin:0}
/* ── Misión ── */
.vp-mision{display:flex;align-items:center;gap:10px;position:relative}
.vp-mision[hidden]{display:none}
.vp-mision .vp-cara{display:block;width:46px;height:46px;margin:0;border:2.5px solid var(--tinta)}
.vp-mision .vp-r3{margin:0}
.vp-mision .vp-mision-texto{display:block;min-width:0;margin:0}
.vp-mision em{flex:none;margin:0 0 0 auto;font:400 18px/1 var(--titulo);background:var(--cempa);border:2px solid var(--tinta);border-radius:10px;padding:5px 8px}
.vp-mision.lista{background:var(--cempa)!important}.vp-mision.lista small{color:#7a2340}
/* ── Sonido ── */
.vp-sonido{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;align-items:center;margin:12px 0 0;padding:10px 14px 12px;border:2px solid var(--tinta);border-radius:14px;background:#fff;text-align:left}
.vp-sonido legend{padding:0 6px;font:400 16px/1 var(--titulo);color:var(--tinta)}
.vp-sonido .vp-boton-hud{grid-row:1/3;width:52px;height:52px;border:2px solid var(--tinta)}
.vp-sonido label{display:grid;grid-template-columns:66px 1fr;align-items:center;gap:10px;font-size:15px;font-weight:600;min-height:36px}
.vp-sonido.mudo label{opacity:.45}
.vp-sonido input{appearance:none;-webkit-appearance:none;width:100%;height:36px;margin:0;background:none;cursor:pointer;touch-action:none}
.vp-sonido input::-webkit-slider-runnable-track{height:12px;border-radius:8px;border:2px solid var(--tinta);background:linear-gradient(90deg,var(--turquesa) var(--va,50%),var(--cal2) var(--va,50%))}
.vp-sonido input::-webkit-slider-thumb{-webkit-appearance:none;width:26px;height:26px;margin-top:-9px;border-radius:50%;background:var(--cempa);border:2.5px solid var(--tinta)}
.vp-sonido input::-moz-range-track{height:10px;border-radius:8px;border:2px solid var(--tinta);background:var(--cal2)}
.vp-sonido input::-moz-range-progress{height:10px;border-radius:8px;background:var(--turquesa)}
.vp-sonido input::-moz-range-thumb{width:22px;height:22px;border-radius:50%;background:var(--cempa);border:2.5px solid var(--tinta)}
.vp-boton-hud svg{pointer-events:none}
.vp-mudo-inicio{position:absolute;right:14px;top:max(14px,env(safe-area-inset-top));z-index:3}
/* ── Árbol de habilidades ── */
.vp-panel.vp-arbol{zoom:1;width:min(100%,460px);padding:18px 12px 16px;color:#fff;background:radial-gradient(circle 2px at 18% 9%,#fff 98%,transparent),radial-gradient(circle 1.5px at 72% 6%,#ffe9a8 98%,transparent),radial-gradient(circle 1.5px at 88% 22%,#fff 98%,transparent),radial-gradient(circle 2px at 8% 34%,#ffe9a8 98%,transparent),radial-gradient(circle 1.5px at 40% 15%,#fff 98%,transparent),linear-gradient(#1a2352,#2f2f6b 62%,#3c3a72)}
.vp-arbol::before{border-color:rgba(255,255,255,.22)!important}
.vp-arbol h2{color:#fff;margin-bottom:6px}
.vp-arbol .vp-nota{color:#cfd3f0}
.vp-ar-cabeza{display:flex;align-items:center;gap:8px}.vp-ar-cabeza .vp-nivelbar{flex:1;margin:0;min-width:0;padding:5px 10px 5px 6px}
.vp-ar-puntos{flex:none;display:inline-flex;align-items:center;gap:8px;margin:0;padding:5px 12px 5px 6px;border-radius:20px;background:var(--cempa);color:var(--tinta);border:2px solid var(--tinta);font-weight:600;font-size:15px}
.vp-ar-puntos b{min-width:30px;height:30px;display:grid;place-items:center;border-radius:50%;background:#fff;border:2px solid var(--tinta);box-sizing:border-box;font:400 18px/1 var(--titulo)}
.vp-pestanas{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:4px}
.vp-pestanas button{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 2px 7px;border-radius:14px;color:#dfe2fa;background:rgba(255,255,255,.08);border:2px solid transparent;font-family:inherit}
.vp-pestanas .vp-cara{display:block;width:48px;height:48px;border:2.5px solid var(--rama)}
.vp-pestanas b{font-size:13.5px;font-weight:600}.vp-pestanas small{font-size:12.5px;opacity:.85}
.vp-pestanas button.si{background:var(--rama);color:var(--tinta);border-color:var(--tinta)}
.vp-pestanas button.si .vp-cara{border-color:var(--tinta)}
.vp-pestanas button i{position:absolute;top:5px;right:12px;width:13px;height:13px;border-radius:50%;background:#8df06f;border:2.5px solid #1a1630}
.vp-arbolito{display:none}.vp-arbolito.ver{display:block;animation:vp-brota .4s cubic-bezier(.2,1.3,.4,1)}
@keyframes vp-brota{from{transform:translateY(26px) scale(.94);opacity:0}}
.vp-arbolito header{display:flex;flex-direction:column;align-items:center;margin:10px 0 0}
.vp-arbolito header b{display:none;font:400 21px/1.1 var(--titulo);color:var(--rama)}
.vp-arbolito header span{display:none;font-size:14.5px;color:#dfe2fa}
.vp-copa{position:relative;width:clamp(246px,calc((100vh - 478px)*.68),350px);aspect-ratio:340/500;margin:0 auto}
.vp-tronco{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.vp-savia{animation:vp-savia 2.6s linear infinite;opacity:.75}
@keyframes vp-savia{from{stroke-dashoffset:70}to{stroke-dashoffset:0}}
.vp-hab{position:absolute;width:132px;margin-left:-66px;margin-top:-35px;padding:0;display:flex;flex-direction:column;align-items:center;gap:1px;color:#fff;font-family:inherit;background:none;border:0;cursor:pointer}
.vp-medalla{position:relative;display:grid;place-items:center;width:70px;height:70px;transition:transform .18s cubic-bezier(.2,1.6,.4,1)}
.vp-medalla>svg{width:34px;height:34px;grid-area:1/1;position:relative}
.vp-medalla>svg.vp-aro{width:100%;height:100%}
.vp-hab b{position:relative;z-index:1;font-size:13.5px;font-weight:600;line-height:1.1;text-align:center;white-space:nowrap;padding:2px 7px 3px;border-radius:8px;background:rgba(26,22,48,.86)}
.vp-hab.corona{margin-top:-44px}.vp-hab.corona .vp-medalla{width:88px;height:88px}.vp-hab.corona .vp-medalla>svg:not(.vp-aro):not(.vp-cerrojo){width:44px;height:44px}
.vp-hab.corona .vp-medalla::before{content:'';position:absolute;inset:-9px;background:conic-gradient(from 0deg,var(--rama) 0 8deg,transparent 8deg 30deg,var(--rama) 30deg 38deg,transparent 38deg 60deg,var(--rama) 60deg 68deg,transparent 68deg 90deg,var(--rama) 90deg 98deg,transparent 98deg 120deg,var(--rama) 120deg 128deg,transparent 128deg 150deg,var(--rama) 150deg 158deg,transparent 158deg 180deg,var(--rama) 180deg 188deg,transparent 188deg 210deg,var(--rama) 210deg 218deg,transparent 218deg 240deg,var(--rama) 240deg 248deg,transparent 248deg 270deg,var(--rama) 270deg 278deg,transparent 278deg 300deg,var(--rama) 300deg 308deg,transparent 308deg 330deg,var(--rama) 330deg 338deg,transparent 338deg);border-radius:50%;opacity:.35}
.vp-hab.corona.llena .vp-medalla::before{opacity:1;animation:vp-gira 14s linear infinite}
@keyframes vp-gira{to{transform:rotate(1turn)}}
.vp-hab.cerrada .vp-medalla>svg:not(.vp-aro):not(.vp-cerrojo){filter:grayscale(1);opacity:.4}
.vp-hab.cerrada b{color:#b9b7d6}
.vp-medalla>svg.vp-cerrojo{position:absolute;right:-2px;bottom:-2px;width:25px;height:25px}
.vp-mas{position:absolute;right:-5px;top:-3px;width:27px;height:27px;display:grid;place-items:center;border-radius:50%;background:#8df06f;border:2.5px solid #1a1630;color:#1a1630;font:700 21px/1 Fredoka,sans-serif;box-sizing:border-box;padding-bottom:2px}
.vp-hab.puede .vp-medalla{animation:vp-latido 1.5s ease-in-out infinite}
.vp-hab.elegida .vp-medalla{transform:scale(1.13);animation:none}
.vp-hab.elegida .vp-medalla::after{content:'';position:absolute;inset:-5px;border:3.5px solid #fff;border-radius:50%}
.vp-hab.elegida b{background:#fff;color:var(--tinta)}
.vp-hab.recien .vp-medalla{animation:vp-florece .75s cubic-bezier(.2,1.5,.4,1)}
.vp-hab.recien .vp-aro{animation:vp-gira .75s cubic-bezier(.2,.9,.3,1)}
@keyframes vp-florece{0%{transform:scale(.5)}35%{transform:scale(1.5) rotate(9deg);filter:brightness(1.7)}100%{transform:scale(1.13)}}
.vp-calma .vp-hab *,.vp-calma .vp-savia,.vp-calma .vp-arbolito{animation:none!important}
.vp-ar-detalle{position:sticky;bottom:0;z-index:3;display:grid;grid-template-columns:auto 1fr;gap:4px 12px;align-items:center;margin:8px 0 0;padding:12px;border-radius:16px;background:var(--cal);color:var(--tinta);border:var(--linea);box-shadow:0 5px 0 var(--rama),0 5px 0 2.5px var(--tinta);text-align:left}
.vp-det-icono{width:58px;height:58px;border-radius:16px;border:var(--linea);display:grid;place-items:center;align-self:start}
.vp-det-icono svg{width:40px;height:40px}
.vp-ar-detalle h3{margin:0;font:400 20px/1.1 var(--titulo);color:var(--tinta)}
.vp-ar-detalle p{margin:2px 0 0!important;font-size:15px!important;line-height:1.3!important;color:#3f4058!important}
.vp-cambio{display:flex;align-items:center;gap:8px;margin-top:7px;font-size:14.5px;font-weight:600;line-height:1.2}
.vp-cambio small{display:block;font-size:12.5px;font-weight:500;color:var(--gris)}
.vp-cambio>svg{width:20px;height:20px;flex:none;color:var(--gris)}
.vp-cambio .nuevo{color:#1c7a4f}
.vp-ar-detalle>.vp-btn{grid-column:1/-1;margin:6px 0 3px;min-height:46px;display:flex;justify-content:center;align-items:center;gap:10px}
.vp-ar-detalle>.vp-btn small{font-size:14px;font-weight:600;opacity:.9;margin:0}
.vp-ar-detalle>.vp-det-pie{grid-column:1/-1;margin-top:8px!important;padding:8px 10px;border-radius:10px;background:var(--cal2);text-align:center;font-weight:600}
@media (min-width:700px) and (min-height:600px){.vp-hud{padding:16px 18px}.vp-hud>*{zoom:1.15}}
@media (min-width:900px) and (min-height:600px){
  .vp-panel{width:min(100%,480px)}
  .vp-dicho{align-self:flex-start;max-width:300px}
  /* PC y tablet acostada: los botones a la izquierda y la ilustración libre a la derecha. */
  .vp-pantalla[data-p="inicio"]{background-position:center 30%;justify-content:flex-start}
  .vp-portada{margin:0;width:min(46%,560px);min-width:440px;padding:56px 36px 32px 56px;background:linear-gradient(90deg,rgba(10,18,42,.94) 55%,transparent);justify-content:center}
  .vp-logo{font-size:clamp(84px,9vw,132px)}
}
@media (min-width:700px) and (min-height:940px){.vp-panel{zoom:1.15}.vp-hud>*{zoom:1.25}.vp-portada{zoom:1.15}}
@media (min-width:1200px) and (min-height:1040px){.vp-panel{zoom:1.3}.vp-hud>*{zoom:1.35}}
@media (min-width:1700px) and (min-height:1300px){.vp-panel{zoom:1.45}.vp-hud>*{zoom:1.5}}
/* Pantalla ancha: la runa va a la orilla para no tapar a los héroes. */
@media (min-width:700px) and (min-aspect-ratio:1/1){[data-hud] .vp-abajo{position:absolute;right:24px;bottom:20px}}
/* Celular acostado: poca altura. */
@media (max-height:520px) and (orientation:landscape){
  .vp-pantalla{padding:10px}.vp-panel{zoom:.82;width:min(100%,680px)}.vp-hud>*{zoom:.88}
  .vp-cartas{grid-template-columns:repeat(3,1fr)}.vp-cartas:has(> :nth-child(4)){grid-template-columns:1fr 1fr}
  .vp-carta b{font-size:17px;padding-right:0}.vp-carta.rara,.vp-carta.epica{padding-top:32px}
  .vp-abajo{position:absolute;right:16px;bottom:14px}.vp-dicho{align-self:flex-start;max-width:44%}
  .vp-estrellas svg{width:38px;height:38px}.vp-estrellas svg:nth-child(2){width:46px;height:46px}.vp-estrellas{margin:0 0 4px}
  .vp-quien{margin-top:-58px}.vp-quien .vp-cara{width:66px;height:66px}.vp-cuento .vp-premio{margin-bottom:46px}
  .vp-banner{top:12%}
  .vp-pantalla[data-p="inicio"]{background-position:center 25%}
  .vp-portada{margin:0;width:100%;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);column-gap:24px;row-gap:8px;align-content:center;justify-content:normal;padding:44px 28px 14px;background:linear-gradient(90deg,transparent,rgba(10,18,42,.9) 50%)}
  .vp-portada > *{grid-column:2}
  .vp-portada .vp-logo{grid-column:1;grid-row:1/4;align-self:center;font-size:76px}
  .vp-portada .vp-capitulo{grid-column:1;grid-row:4;text-shadow:0 2px 0 var(--tinta),0 0 8px var(--tinta)}
  .vp-principal{min-height:54px}
  .vp-panel.vp-cuento{zoom:1;width:min(100%,760px)}
  .vp-cuento h2{font-size:26px;margin:0 0 4px}
  .vp-cuento .vp-cine{position:absolute;right:16px;top:12px;width:132px;margin:0;z-index:2;box-shadow:none}.vp-cuento .vp-cine span{right:4px;bottom:4px;padding:3px 7px;font-size:12px}
  .vp-dialogo{min-height:0}
  .vp-linea{min-height:2.8em;font-size:16px!important}
  .vp-cuento .vp-acciones{flex-direction:row;margin-top:12px;justify-content:center}
  .vp-cuento .vp-btn{min-height:44px;flex:1}
}
/* El árbol completo cuando hay ancho: las cuatro ramas juntas y el detalle abajo. */
@media (min-width:1120px) and (min-height:560px){
  .vp-panel.vp-arbol{width:min(100%,1180px);zoom:1;padding:18px 24px}
  .vp-pestanas{display:none}
  .vp-ramas{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
  .vp-arbolito,.vp-arbolito.ver{display:block;animation:none}
  .vp-arbolito header b,.vp-arbolito header span{display:block}
  .vp-arbolito .vp-copa{width:min(100%,clamp(250px,calc((100vh - 330px)*.68),350px))}
  .vp-hab{margin-top:-28px}.vp-medalla{width:56px;height:56px}.vp-medalla>svg{width:28px;height:28px}
  .vp-hab.corona{margin-top:-35px}.vp-hab.corona .vp-medalla{width:70px;height:70px}.vp-hab.corona .vp-medalla>svg:not(.vp-aro):not(.vp-cerrojo){width:36px;height:36px}
  .vp-hab b{font-size:12.5px}
  .vp-ar-detalle{grid-template-columns:auto 1fr auto;max-width:860px;margin-inline:auto}
  .vp-ar-detalle>.vp-btn{grid-column:3;min-width:190px;margin:0}.vp-ar-detalle>.vp-det-pie{grid-column:3;margin:0!important;max-width:230px}
  .vp-arbol .vp-acciones{flex-direction:row;justify-content:center}
}
@media (min-width:1120px) and (min-height:860px){.vp-hab{margin-top:-35px}.vp-medalla{width:70px;height:70px}.vp-medalla>svg{width:34px;height:34px}.vp-hab.corona{margin-top:-44px}.vp-hab.corona .vp-medalla{width:88px;height:88px}.vp-hab b{font-size:13.5px}}
@media (max-height:520px) and (orientation:landscape){
  .con-retratos .vp-cuento::before{height:92px}.con-retratos .vp-quien{margin:0}
  .con-retratos .vp-quien:not(.narra) .vp-cara{width:118px;height:118px}
  /* Acostado: el árbol a la izquierda y la habilidad elegida siempre a la vista. */
  .vp-panel.vp-arbol{zoom:1;width:min(100%,780px);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:14px;align-items:start}
  .vp-arbol h2,.vp-ar-cabeza,.vp-pestanas,.vp-arbol .vp-nota{grid-column:1/-1}
  .vp-arbol h2,.vp-arbol .vp-nota{display:none}
  .vp-pestanas button{flex-direction:row;justify-content:center;gap:6px;padding:4px}.vp-pestanas .vp-cara{width:30px;height:30px}.vp-pestanas button i{top:-3px;right:-2px}
  .vp-ramas{grid-column:1;grid-row:4/6}.vp-arbol .vp-ar-detalle{grid-column:2;grid-row:4;position:sticky;top:6px;bottom:auto}
  .vp-arbol .vp-acciones{grid-column:2;grid-row:5}
}
@media (prefers-reduced-motion:reduce){.vp-pantalla,.vp-picado,.vp-heroe,.vp-accion,.vp-carta .vp-icono,.vp-hab *,.vp-savia,.vp-quien.habla .vp-r3{animation:none!important}.vp-confeti{display:none}}
/* ── Tierras, galletas, tienda y persecución ── */
.vp-galletas{display:flex;align-items:center;gap:6px;padding:5px 11px 5px 7px}.vp-galletas svg{width:26px;height:26px;flex:none}.vp-galletas b{font:400 19px/1 var(--titulo);font-variant-numeric:tabular-nums}
.vp-galletas.suma{animation:vp-pop .35s cubic-bezier(.2,1.6,.4,1)}
.vp-hud.vp-hud-aldea>.vp-huye{align-self:center;width:auto;margin:6px auto 0;padding:9px 20px 11px;text-align:center;background:#0d0912;color:#fff;border:3px solid #fff;border-radius:6px;box-shadow:0 0 0 3px #0d0912}
.vp-hud-aldea.huyendo .vp-mision{display:none}.vp-hud-aldea{transition:opacity .15s}.vp-hud-aldea.atrapado{opacity:0}
.vp-huye[hidden]{display:none}.vp-huye b{display:block;font:400 30px/1 var(--titulo);color:#ffb03a}.vp-huye span{display:block;margin-top:4px;font-size:15px;font-weight:600}
.vp-accion.urge{background:#ffb03a;animation:vp-late .32s ease-in-out infinite alternate}@keyframes vp-late{to{transform:scale(1.07)}}
.vp-calma .vp-accion.urge,.vp-calma .vp-galletas.suma{animation:none}
.vp-locales{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:12px 0 4px}.vp-locales .vp-nota{grid-column:1/-1;margin:0}.vp-btn.rosa{background:var(--bugambilia);color:#fff}
.vp-local{position:absolute;inset:0;z-index:30}.vp-local[hidden]{display:none}
.vp-viaje{display:grid;place-items:center;text-align:center;color:#fff;background:#1f2440!important}
.vp-viaje[hidden]{display:none}.vp-viaje[data-tierra=hondo]{background:#17382c!important}.vp-viaje[data-tierra=costa]{background:#0f5a78!important}.vp-viaje[data-tierra=medianoche]{background:#0b0e20!important}.vp-viaje[data-tierra=aldea]{background:#7a3a2a!important}
.vp-viaje small{display:block;font-size:17px;font-weight:600}.vp-viaje b{display:block;font:400 clamp(34px,9vw,60px)/1.05 var(--titulo);margin:4px 0 10px}.vp-viaje p{margin:0 auto;font-size:17px;max-width:30ch}
.vp-viaje i{display:block;width:76px;height:76px;margin:0 auto 18px;border-radius:50%;border:7px solid #ffc94d;border-right-color:transparent;animation:vp-ovillo 1s linear infinite}
@keyframes vp-ovillo{to{transform:rotate(1turn)}}.vp-calma .vp-viaje i{animation:none}
@media (orientation:landscape){.vp-hud.vp-hud-aldea>.vp-huye{position:absolute;top:10px;left:50%;transform:translateX(-50%);margin:0;padding:5px 18px 7px;max-width:46%}.vp-huye b{font-size:24px}.vp-huye span{font-size:14px;margin-top:1px}}
@media (max-height:520px) and (orientation:landscape){.vp-huye b{font-size:19px}.vp-huye span{font-size:12.5px}}
`;
