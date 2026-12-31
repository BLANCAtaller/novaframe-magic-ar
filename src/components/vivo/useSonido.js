'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * El sonido de lo que se está viendo. Nace apagado: solo suena si la persona lo pide.
 * `source`: { sound: { animation, video }, onEvent } de la obra viva, o null mientras no hay ninguna.
 * `id` cambia cuando la misma fuente pasa a otra obra.
 */
export function useSonido({ source, id, playing }) {
  const player = useRef(null);
  const [sound, setSound] = useState(false);

  useEffect(() => {
    const music = player.current;
    if (!music || !source) { music?.encender(false); return undefined; }
    const { animation, video } = source.sound;
    music.setAnimacion({ sonido: animation.sonido ?? 'ninguno', volumen: animation.volumen ?? 60 });
    music.setVideo(video ?? null);
    music.andar(playing);
    music.encender(sound);
    source.onEvent = (...event) => music.momento(...event);
    return () => { source.onEvent = null; music.setVideo(null); };
  }, [source, id, sound, playing]);

  useEffect(() => {
    const onHide = () => player.current?.esconder(document.hidden);
    document.addEventListener('visibilitychange', onHide);
    return () => { document.removeEventListener('visibilitychange', onHide); player.current?.encender(false); };
  }, []);

  const toggle = useCallback(async () => {
    if (!player.current) {
      try {
        const { crearSonido } = await import('@/lib/magic/taller/sonidos');
        player.current = crearSonido();
      } catch { return; } // sin red: se queda en silencio
    }
    // Dentro del toque: después el teléfono ya no deja abrir el audio.
    if (!sound && source) player.current.encender(true);
    setSound(!sound);
  }, [sound, source]);

  return [sound, toggle];
}
