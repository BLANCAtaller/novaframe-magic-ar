'use client';

import { useEffect, useState } from 'react';
import { readPhoto } from '@/lib/mis-fotos';

/** La foto del cliente como quedó, guardada en su propio navegador. Null si ya no está. */
export function useMiFoto(id) {
  const [photo, setPhoto] = useState(null);
  useEffect(() => {
    if (!id) return undefined;
    let current = true;
    let url;
    readPhoto(id).then((found) => {
      if (!current || !found) return;
      url = URL.createObjectURL(found.mini);
      setPhoto({ ...found, url });
    });
    return () => { current = false; setPhoto(null); if (url) URL.revokeObjectURL(url); };
  }, [id]);
  return photo;
}
