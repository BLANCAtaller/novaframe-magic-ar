'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useT } from '@/contexts/LanguageContext';

/** Ruta vieja: vercel.json ya redirige en el servidor; esto cubre otros hospedajes
 *  y los enlaces internos. El enlace queda por si el navegador no redirige solo. */
export default function Redirigir({ to }) {
  const router = useRouter();
  const t = useT();
  useEffect(() => { router.replace(to); }, [router, to]);
  return (
    <div className="grid min-h-[60vh] place-items-center px-6 text-center">
      <p className="text-lg">
        {t('Esta página se mudó.', 'This page has moved.')}{' '}
        <Link href={to} className="inline-flex min-h-11 items-center font-bold text-neon-blue underline underline-offset-4">{t('Ir a la nueva', 'Go to the new one')}</Link>
      </p>
    </div>
  );
}
