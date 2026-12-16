'use client';

/**
 * Carcasa React de "Matías contra los gatos zombi".
 *
 * Toda la lógica vive en ./matias/engine.js (JS puro sobre canvas). Este
 * componente solo monta el canvas, pinta el HUD y las pantallas, y traduce
 * teclado y clics en llamadas al motor.
 *
 * Ver docs/JUEGO_MATIAS.md
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { crearJuego, leerRecord, MEJORAS, VIDAS_MAX } from './matias/engine';

const HuesoIcono = ({ apagado }) => (
  <svg
    viewBox="0 0 26 24"
    className={`w-[13px] h-3 ${apagado ? 'opacity-20' : ''}`}
    aria-hidden="true"
  >
    <g fill="#f2ece0" stroke="#8d8676" strokeWidth="1.4">
      <rect x="5" y="9" width="16" height="6" rx="3" />
      <circle cx="5.5" cy="8.5" r="3.6" />
      <circle cx="5.5" cy="15.5" r="3.6" />
      <circle cx="20.5" cy="8.5" r="3.6" />
      <circle cx="20.5" cy="15.5" r="3.6" />
    </g>
  </svg>
);

export default function MatiasGame() {
  const lienzoRef = useRef(null);
  const juegoRef = useRef(null);

  const [hud, setHud] = useState({
    fase: 'inicio',
    puntos: 0,
    oleada: 1,
    vidas: VIDAS_MAX,
    efectos: { hueso: 0, pelota: 0 },
    record: 0,
  });

  // El motor se monta una sola vez y vive hasta que se desmonta el componente.
  useEffect(() => {
    const lienzo = lienzoRef.current;
    if (!lienzo) return;

    const juego = crearJuego(lienzo, { onEstado: setHud });
    juegoRef.current = juego;
    setHud((h) => ({ ...h, record: leerRecord() }));

    return () => {
      juego.destruir();
      juegoRef.current = null;
    };
  }, []);

  // Los efectos activos cuentan hacia atrás: refrescamos el HUD a 10 Hz.
  useEffect(() => {
    if (hud.fase !== 'jugando') return;
    const id = setInterval(() => {
      setHud((h) => {
        const e = h.efectos;
        if (e.hueso <= 0 && e.pelota <= 0) return h;
        return {
          ...h,
          efectos: {
            hueso: Math.max(0, e.hueso - 100),
            pelota: Math.max(0, e.pelota - 100),
          },
        };
      });
    }, 100);
    return () => clearInterval(id);
  }, [hud.fase]);

  const empezar = useCallback(() => juegoRef.current?.empezar(), []);
  const alternarPausa = useCallback(() => juegoRef.current?.alternarPausa(), []);

  // Teclado: espacio/enter arranca o reanuda, P pausa.
  useEffect(() => {
    const onKey = (ev) => {
      const fase = juegoRef.current?.fase();
      if (ev.code === 'Space' || ev.code === 'Enter') {
        if (fase === 'inicio' || fase === 'fin') { ev.preventDefault(); empezar(); }
        else if (fase === 'pausa') { ev.preventDefault(); alternarPausa(); }
      }
      if (ev.key === 'p' || ev.key === 'P') { ev.preventDefault(); alternarPausa(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [empezar, alternarPausa]);

  // Si la pestaña se va al fondo, pausamos para no castigar al jugador.
  useEffect(() => {
    const onVis = () => { if (document.hidden) juegoRef.current?.pausar(); };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const { fase, puntos, oleada, vidas, efectos, record } = hud;
  const enPartida = fase === 'jugando';

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-5rem)] gap-3 px-4 py-4">
      <div
        className="relative w-full max-w-[880px] flex-1 min-h-[420px] max-h-[660px] overflow-hidden rounded-xl border-2 border-[#2d4435] bg-[#0b1410] shadow-[0_18px_50px_rgba(0,0,0,.6)]"
        style={{ touchAction: 'none' }}
      >
        {/* Absoluto a propósito: si el canvas participara del layout, sus
            atributos width/height realimentarían la altura del marco. */}
        <canvas ref={lienzoRef} className="absolute inset-0 block h-full w-full cursor-crosshair" />

        {/* HUD superior */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 bg-gradient-to-b from-[#060b09]/90 to-transparent px-3 py-2 font-mono text-[10px] leading-relaxed">
          <div className="text-neon-yellow drop-shadow-[0_2px_0_#000]">
            <small className="block text-[8px] text-white/45">PUNTOS</small>
            <span className="text-lg font-bold tabular-nums">{puntos}</span>
          </div>
          <div className="text-center text-[#e4443a] drop-shadow-[0_2px_0_#000]">
            <small className="block text-[8px] text-white/45">OLEADA</small>
            <span className="text-lg font-bold tabular-nums">{oleada}</span>
          </div>
          <div className="flex max-w-[110px] flex-wrap justify-end gap-[3px] pt-1">
            {Array.from({ length: VIDAS_MAX }, (_, i) => (
              <HuesoIcono key={i} apagado={i >= vidas} />
            ))}
          </div>
        </div>

        {/* Mejoras activas */}
        <div className="pointer-events-none absolute bottom-3 left-3 flex flex-col gap-1 font-mono text-[9px]">
          {['hueso', 'pelota'].map((clase) =>
            efectos[clase] > 0 ? (
              <div
                key={clase}
                className="flex items-center gap-1.5 rounded border bg-[#060b09]/80 px-2 py-1"
                style={{ color: MEJORAS[clase].color, borderColor: 'currentColor' }}
              >
                <b className="font-normal">{MEJORAS[clase].etiqueta}</b>
                <i className="not-italic opacity-60 tabular-nums">
                  {(efectos[clase] / 1000).toFixed(1)}s
                </i>
              </div>
            ) : null
          )}
        </div>

        {/* Pantallas de inicio / pausa / fin */}
        {!enPartida && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#060b09]/90 px-6 py-8 text-center backdrop-blur-[3px]">
            {fase === 'inicio' && (
              <>
                <h1 className="max-w-[18ch] text-balance font-mono text-lg font-bold leading-relaxed text-neon-yellow drop-shadow-[0_3px_0_#000] sm:text-2xl">
                  MATÍAS CONTRA LOS GATOS ZOMBI
                </h1>
                <p className="max-w-[40ch] text-sm leading-relaxed text-white/60">
                  Los gatos zombi del barrio vienen por{' '}
                  <b className="font-bold text-white">Matías</b>, y él solo tiene
                  sus huesos. Apunta: él dispara solo.
                </p>
                <ul className="max-w-[32ch] space-y-1.5 text-left text-[13px] text-white/60">
                  <li>· Mueve el dedo o el ratón para apuntar</li>
                  <li>· Dispara automáticamente al gato más cercano</li>
                  <li>· Recoge croquetas, huesos y pelotas</li>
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
                    OLEADA
                    <b className="text-base font-normal text-white tabular-nums">{oleada}</b>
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
              className="rounded font-mono text-[11px] font-bold text-[#060b09] bg-neon-yellow px-5 py-3 shadow-[0_4px_0_#a8762a] transition-transform active:translate-y-[3px] active:shadow-[0_1px_0_#a8762a]"
            >
              {fase === 'pausa' ? 'SEGUIR' : fase === 'fin' ? 'OTRA VEZ' : 'EMPEZAR'}
            </button>
          </div>
        )}
      </div>

      <p className="text-center text-xs leading-relaxed text-white/45">
        Vista cenital · <b className="font-bold text-[#d9a86c]">Matías</b> defiende
        el centro ·{' '}
        <kbd className="rounded border border-[#2d4435] bg-[#1d2c22] px-1.5 py-0.5 font-mono text-[10px] text-white">
          P
        </kbd>{' '}
        pausa
      </p>
    </div>
  );
}
