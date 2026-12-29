'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PIECES } from '@/data/catalog';

/** Dirección vieja del configurador. Sigue en enlaces ya compartidos, así que lleva a la
 *  obra que pedían; si ya no se vende en línea, a todas las obras. */
export default function ConfigurarViejo() {
  const router = useRouter();
  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get('slug')?.replace(/^stock-/, '');
    router.replace(PIECES.some((p) => p.slug === slug) ? `/obra/${slug}/` : '/obras/');
  }, [router]);
  return <div className="min-h-[60vh]" />;
}
