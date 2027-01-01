'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { CUSTOM_PIECE } from '@/data/catalog';
import { createArt, panelUrls } from './arte';
import { loadImage } from './foto';

/** El pintor de la foto abierta. Null mientras carga. */
export function useArte(photo) {
  const [art, setArt] = useState(null);
  useEffect(() => {
    if (!photo) return undefined;
    let current = true;
    let made;
    loadImage(photo.url).then((image) => {
      if (!current) return;
      made = createArt(image, photo);
      setArt(made);
    }).catch(() => {});
    return () => { current = false; made?.dispose(); setArt(null); };
  }, [photo]);
  return art;
}

/**
 * La foto ya pintada, como piezas para la sala: [{ piece, size, frame, light }].
 * Las anteriores se quedan hasta que llegan las nuevas: una medida nunca se ve con el recorte de otra.
 */
export function useCuadros({ art, crop, style, panels, name, landscape, size, finish, active = true }) {
  const [hung, setHung] = useState(null); // { urls, key }
  const key = crop && [crop.x, crop.y, crop.width, crop.height].join();
  useEffect(() => {
    if (!active || !art || !key) return undefined;
    let current = true;
    // Una pausa corta: al arrastrar o cambiar rápido solo se pinta la última.
    const timer = setTimeout(async () => {
      const urls = await panelUrls(art, crop, style, panels);
      if (!urls) return;
      if (current) setHung({ urls, key }); else urls.forEach((url) => URL.revokeObjectURL(url));
    }, 90);
    return () => { current = false; clearTimeout(timer); };
  }, [art, key, style, panels, active]); // eslint-disable-line react-hooks/exhaustive-deps
  // Se sueltan después del cambio: el 3D todavía puede estar leyendo las anteriores.
  useEffect(() => () => { if (hung) setTimeout(() => hung.urls.forEach((url) => URL.revokeObjectURL(url)), 4000); }, [hung]);

  const shown = useRef(null);
  const next = useMemo(
    () => (hung?.key === key ? hung?.urls.map((url) => ({ piece: { ...CUSTOM_PIECE, name, landscape, image: url, thumb: url }, size, ...finish })) : null),
    [hung, key, name, landscape, size, finish],
  );
  if (next) shown.current = next;
  return shown.current;
}
