'use client';

import { useEffect, useRef, useState } from 'react';
import { useT } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';

/** El cuadro de la página que cobra vida al tocarlo, con el mismo efecto que se ve en la cámara.
 *  El lienzo ocupa todo el contenedor `relative` más cercano, para que las burbujas lo crucen. */
export default function CuadroVivo({ piece, className = '' }) {
  const t = useT();
  const canvasRef = useRef(null);
  const imageRef = useRef(null);
  const sceneRef = useRef(null);
  const isMountedRef = useRef(true);
  // still -> loading -> alive; failed si el navegador no puede dibujarlo.
  const [state, setState] = useState('still');

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  const toggle = async () => {
    if (state === 'loading') return;
    if (state === 'alive') {
      // Se congela y se desvanece sobre la imagen quieta: así no brinca.
      sceneRef.current.stop();
      setState('still');
      return;
    }
    if (!sceneRef.current) {
      setState('loading');
      try {
        const [{ createScene }] = await Promise.all([import('./escena'), imageRef.current.decode()]);
        if (!isMountedRef.current) return;
        sceneRef.current = createScene({ canvas: canvasRef.current, image: imageRef.current });
      } catch (cause) {
        console.warn('Demostración AR:', cause);
        if (isMountedRef.current) setState('failed');
        return;
      }
    }
    sceneRef.current.play();
    setState('alive');
  };

  const label = {
    still: t('Toca para despertarlo', 'Tap to wake him up'),
    loading: t('Preparando el baño…', 'Running the bath…'),
    alive: t('Detener', 'Stop'),
    failed: t('Intentar de nuevo', 'Try again'),
  }[state];

  return (
    <div className={className} data-cuadro-vivo={state}>
      <button type="button" onClick={toggle} aria-pressed={state === 'alive'} className="group block w-full text-left">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imageRef}
          src={piece.image}
          alt={piece.name}
          width="1400"
          height="1155"
          fetchPriority="high"
          className="block h-auto w-full shadow-[0_2rem_4rem_-1rem_rgb(47_214_168/0.35)]"
        />
        <span
          className={cn(
            'relative z-10 mt-4 flex min-h-14 w-full items-center justify-center rounded-lg px-6 text-lg font-extrabold transition-colors',
            state === 'alive' ? 'border border-white/40 bg-black text-white group-hover:border-white' : 'bg-neon-blue text-black group-hover:bg-white',
          )}
        >
          {label}
        </span>
      </button>
      {state === 'failed' && (
        <p role="alert" className="mt-3 text-base text-white/80">
          {t(
            'Este navegador no pudo dibujar la animación. Prueba en otro, o ábrela con la cámara de tu teléfono.',
            'This browser could not draw the animation. Try another one, or open it with your phone camera.',
          )}
        </p>
      )}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-0 size-full transition-opacity duration-500 motion-reduce:transition-none',
          state === 'alive' ? 'opacity-100' : 'opacity-0',
        )}
      />
    </div>
  );
}
