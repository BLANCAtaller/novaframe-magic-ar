'use client';

/**
 * Carcasa React de "Matías contra los gatos zombi".
 *
 * Toda la lógica vive en ./matias/ (JS puro sobre canvas). Este componente
 * solo monta el canvas, pinta el HUD, las pantallas y el draft de cartas, y
 * traduce teclado y toques en llamadas al motor.
 *
 * Ver docs/JUEGO_MATIAS.md
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { crearJuego } from './matias/engine';
import { CARTAS, VIDA_INICIAL, leerRecord } from './matias/nucleo';

const ESTADO_INICIAL = {
  fase: 'inicio',
  puntos: 0,
  sala: 1,
  vida: VIDA_INICIAL,
  vidaMax: VIDA_INICIAL,
  escudo: 0,
  quedan: 0,
  mejoras: {},
  cartas: [],
  record: 0,
};

/** Pictograma de cada carta. Son trazos sueltos, no hace falta más. */
function IconoCarta({ tipo, color }) {
  const comun = {
    width: 34, height: 34, viewBox: '0 0 24 24', fill: 'none',
    stroke: color, strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round',
  };
  switch (tipo) {
    case 'hueso':
      return <svg {...comun}><path d="M7 12h10" /><circle cx="5.5" cy="10" r="2.2" /><circle cx="5.5" cy="14" r="2.2" /><circle cx="18.5" cy="10" r="2.2" /><circle cx="18.5" cy="14" r="2.2" /></svg>;
    case 'lados':
      return <svg {...comun}><path d="M12 4v16" /><path d="m4 12 4-3v6z" /><path d="m20 12-4-3v6z" /></svg>;
    case 'atras':
      return <svg {...comun}><path d="M12 20V7" /><path d="m8 11 4-4 4 4" /><path d="M5 21h14" /></svg>;
    case 'rebote':
      return <svg {...comun}><path d="M3 5v14" /><path d="M21 5v14" /><path d="m6 9 9 4-9 4" /></svg>;
    case 'flecha':
      return <svg {...comun}><path d="M3 12h18" /><path d="m15 7 5 5-5 5" /><path d="M9 7v10" /></svg>;
    case 'rayo':
      return <svg {...comun}><path d="M13 2 4 14h6l-1 8 9-12h-6z" /></svg>;
    case 'colmillo':
      return <svg {...comun}><path d="M5 4h14v5a7 7 0 0 1-7 7 7 7 0 0 1-7-7z" /><path d="M9 16v4M15 16v4" /></svg>;
    case 'pata':
      return <svg {...comun}><ellipse cx="12" cy="15" rx="5" ry="4.5" /><circle cx="6" cy="9" r="2" /><circle cx="10" cy="6" r="2" /><circle cx="14" cy="6" r="2" /><circle cx="18" cy="9" r="2" /></svg>;
    case 'croqueta':
      return <svg {...comun}><path d="M12 19c-6-4-8-8-5-11 2-2 4 0 5 2 1-2 3-4 5-2 3 3 1 7-5 11z" /></svg>;
    case 'olfato':
      return <svg {...comun}><circle cx="12" cy="12" r="3" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3" /></svg>;
    case 'escudo':
      return <svg {...comun}><path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6z" /></svg>;
    case 'gota':
      return <svg {...comun}><path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z" /></svg>;
    default:
      return <svg {...comun}><circle cx="12" cy="12" r="8" /></svg>;
  }
}

export default function MatiasGame() {
  const lienzoRef = useRef(null);
  const marcoRef = useRef(null);
  const juegoRef = useRef(null);

  const [hud, setHud] = useState(ESTADO_INICIAL);

  // El motor se monta una sola vez y vive hasta que se desmonta el componente.
  useEffect(() => {
    const lienzo = lienzoRef.current;
    if (!lienzo) return;

    const juego = crearJuego(lienzo, {
      onEstado: setHud,
      contenedor: marcoRef.current,
    });
    juegoRef.current = juego;
    setHud((h) => ({ ...h, record: leerRecord() }));

    return () => {
      juego.destruir();
      juegoRef.current = null;
    };
  }, []);

  const empezar = useCallback(() => juegoRef.current?.empezar(), []);
  const alternarPausa = useCallback(() => juegoRef.current?.alternarPausa(), []);
  const elegirCarta = useCallback((i) => juegoRef.current?.elegirCarta(i), []);

  // Teclado: espacio/enter arranca o reanuda, P pausa, 1-3 elige carta.
  useEffect(() => {
    const onKey = (ev) => {
      const fase = juegoRef.current?.fase();
      if (ev.code === 'Space' || ev.code === 'Enter') {
        if (fase === 'inicio' || fase === 'fin') { ev.preventDefault(); empezar(); }
        else if (fase === 'pausa') { ev.preventDefault(); alternarPausa(); }
      }
      if ((ev.key === 'p' || ev.key === 'P') && fase !== 'carta') {
        ev.preventDefault();
        alternarPausa();
      }
      if (fase === 'carta' && ['1', '2', '3'].includes(ev.key)) {
        ev.preventDefault();
        elegirCarta(Number(ev.key) - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [empezar, alternarPausa, elegirCarta]);

  // Si la pestaña se va al fondo, pausamos para no castigar al jugador.
  useEffect(() => {
    const onVis = () => { if (document.hidden) juegoRef.current?.pausar(); };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const { fase, puntos, sala, vida, vidaMax, escudo, quedan, mejoras, cartas, record } = hud;
  const enPartida = fase === 'jugando';
  const eligiendo = fase === 'carta';
  const salud = Math.max(0, Math.min(1, vida / vidaMax));

  const activas = Object.entries(mejoras || {})
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);

  return (
    <div
      className="flex w-full flex-col items-center gap-2 px-2 pb-2 pt-1 sm:gap-3 sm:px-4 sm:pb-4"
      /* 100svh = alto de ventana sin la barra del navegador que se oculta al
         desplazar; con `vh` el marco se sale por debajo en el móvil. Los 5rem
         son el `pt-20` que el layout le pone al <main>. */
      style={{ minHeight: 'calc(100svh - 5rem)' }}
    >
      <div
        ref={marcoRef}
        className="relative w-full max-w-[880px] min-h-[380px] flex-1 select-none overflow-hidden rounded-xl border-2 border-[#2d4435] bg-[#0b1410] shadow-[0_18px_50px_rgba(0,0,0,.6)] sm:max-h-[700px]"
        style={{ touchAction: 'none', WebkitUserSelect: 'none', overscrollBehavior: 'none' }}
      >
        {/* Absoluto a propósito: si el canvas participara del layout, sus
            atributos width/height realimentarían la altura del marco. */}
        <canvas
          ref={lienzoRef}
          className="absolute inset-0 block h-full w-full cursor-crosshair touch-none select-none"
        />

        {/* HUD superior */}
        <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-[#060b09]/90 to-transparent px-3 pb-4 pt-2">
          <div className="flex items-start justify-between gap-2 font-mono text-[10px]">
            <div className="text-neon-yellow drop-shadow-[0_2px_0_#000]">
              <small className="block text-[8px] text-white/45">PUNTOS</small>
              <span className="text-base font-bold tabular-nums sm:text-lg">{puntos}</span>
            </div>
            <div className="text-center text-white drop-shadow-[0_2px_0_#000]">
              <small className="block text-[8px] text-white/45">SALA</small>
              <span className="text-base font-bold tabular-nums sm:text-lg">{sala}</span>
            </div>
            <div className="text-right text-[#e4443a] drop-shadow-[0_2px_0_#000]">
              <small className="block text-[8px] text-white/45">GATOS</small>
              <span className="text-base font-bold tabular-nums sm:text-lg">{quedan}</span>
            </div>
          </div>

          {/* Barra de vida */}
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-black/50 bg-black/55">
              <div
                className="h-full rounded-full transition-[width] duration-150"
                style={{
                  width: `${salud * 100}%`,
                  background:
                    salud > 0.5 ? '#7ddc5c' : salud > 0.25 ? '#ffc14d' : '#e4443a',
                }}
              />
            </div>
            <span className="font-mono text-[9px] tabular-nums text-white/60">
              {Math.round(vida)}/{vidaMax}
            </span>
            {escudo > 0 && (
              <span className="font-mono text-[9px] text-[#58c6e8]">◈{escudo}</span>
            )}
          </div>
        </div>

        {/* Mejoras acumuladas */}
        {activas.length > 0 && enPartida && (
          <div className="pointer-events-none absolute bottom-2 left-2 flex max-w-[55%] flex-wrap gap-1">
            {activas.map(([clave, n]) => (
              <span
                key={clave}
                className="rounded border bg-[#060b09]/75 px-1.5 py-0.5 font-mono text-[9px]"
                style={{ color: CARTAS[clave].color, borderColor: 'currentColor' }}
                title={CARTAS[clave].nombre}
              >
                {CARTAS[clave].nombre.split(' ')[0]}
                {n > 1 && <b className="ml-1 font-normal opacity-70">×{n}</b>}
              </span>
            ))}
          </div>
        )}

        {/* Draft de cartas entre salas */}
        {eligiendo && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#060b09]/92 px-3 py-6 text-center backdrop-blur-[3px]">
            <h2 className="font-mono text-sm font-bold text-[#7ddc5c] drop-shadow-[0_3px_0_#000]">
              ¡SALA {sala} DESPEJADA!
            </h2>
            <p className="text-xs text-white/55">Elige una mejora para Matías</p>
            <div className="grid w-full max-w-[560px] grid-cols-3 gap-2 sm:gap-3">
              {cartas.map((clave, i) => {
                const c = CARTAS[clave];
                const nivel = mejoras[clave] || 0;
                return (
                  <button
                    key={clave}
                    onClick={() => elegirCarta(i)}
                    className="flex flex-col items-center gap-1.5 rounded-lg border-2 bg-[#0e1a13] px-1.5 py-3 transition-transform active:translate-y-[2px] sm:px-3 sm:py-4"
                    style={{ borderColor: c.color }}
                  >
                    <IconoCarta tipo={c.icono} color={c.color} />
                    <b
                      className="font-mono text-[10px] leading-tight sm:text-[11px]"
                      style={{ color: c.color }}
                    >
                      {c.nombre}
                    </b>
                    <span className="text-[10px] leading-snug text-white/55 sm:text-[11px]">
                      {c.texto}
                    </span>
                    {nivel > 0 && (
                      <span className="font-mono text-[9px] text-white/35">
                        ya tienes ×{nivel}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="font-mono text-[9px] text-white/30">
              Toca una carta · o pulsa 1, 2, 3
            </p>
          </div>
        )}

        {/* Pantallas de inicio / pausa / fin */}
        {!enPartida && !eligiendo && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 overflow-y-auto bg-[#060b09]/92 px-6 py-8 text-center backdrop-blur-[3px]">
            {fase === 'inicio' && (
              <>
                <h1 className="max-w-[18ch] text-balance font-mono text-base font-bold leading-relaxed text-neon-yellow drop-shadow-[0_3px_0_#000] sm:text-2xl">
                  MATÍAS CONTRA LOS GATOS ZOMBI
                </h1>
                <p className="max-w-[40ch] text-sm leading-relaxed text-white/60">
                  Despeja el patio sala por sala. Entre sala y sala, Matías
                  escoge una mejora.
                </p>
                <ul className="max-w-[34ch] space-y-1.5 text-left text-[13px] text-white/60">
                  <li>· Arrastra el dedo para moverlo (o <b className="font-bold text-white">WASD</b>)</li>
                  <li>· <b className="font-bold text-white">Al parar dispara solo</b> al gato más cercano</li>
                  <li>· Esquiva los escupitajos verdes</li>
                </ul>
                {record > 0 && (
                  <p className="font-mono text-[10px] text-white/45">
                    RÉCORD <b className="text-neon-yellow">{record}</b>
                  </p>
                )}
              </>
            )}

            {fase === 'pausa' && (
              <>
                <h2 className="font-mono text-base font-bold text-white drop-shadow-[0_3px_0_#000]">
                  EN PAUSA
                </h2>
                <p className="text-sm text-white/60">Matías te espera.</p>
              </>
            )}

            {fase === 'fin' && (
              <>
                <h2 className="font-mono text-lg font-bold text-[#e4443a] drop-shadow-[0_3px_0_#000] sm:text-xl">
                  ¡MATÍAS CAYÓ!
                </h2>
                <p className="max-w-[38ch] text-sm text-white/60">
                  {puntos >= record && puntos > 0
                    ? '¡Nuevo récord! Los gatos no se lo esperaban.'
                    : 'Los gatos zombi se llevaron el patio. Otra ronda.'}
                </p>
                <div className="flex flex-wrap justify-center gap-6 font-mono text-[10px] text-white/45">
                  <div className="flex flex-col gap-1.5">
                    PUNTOS
                    <b className="text-base font-normal text-neon-yellow tabular-nums">{puntos}</b>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    SALA
                    <b className="text-base font-normal text-white tabular-nums">{sala}</b>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    RÉCORD
                    <b className="text-base font-normal text-neon-yellow tabular-nums">{record}</b>
                  </div>
                </div>
              </>
            )}

            <button
              onClick={fase === 'pausa' ? alternarPausa : empezar}
              className="rounded bg-neon-yellow px-5 py-3 font-mono text-[11px] font-bold text-[#060b09] shadow-[0_4px_0_#a8762a] transition-transform active:translate-y-[3px] active:shadow-[0_1px_0_#a8762a]"
            >
              {fase === 'pausa' ? 'SEGUIR' : fase === 'fin' ? 'OTRA VEZ' : 'EMPEZAR'}
            </button>
          </div>
        )}
      </div>

      <p className="hidden text-center text-xs leading-relaxed text-white/45 sm:block">
        Arrastra para mover ·{' '}
        <b className="font-bold text-[#d9a86c]">al parar, Matías dispara solo</b> ·{' '}
        <kbd className="rounded border border-[#2d4435] bg-[#1d2c22] px-1.5 py-0.5 font-mono text-[10px] text-white">
          P
        </kbd>{' '}
        pausa
      </p>
    </div>
  );
}
