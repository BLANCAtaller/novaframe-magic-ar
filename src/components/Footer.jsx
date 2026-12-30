'use client';

import Link from 'next/link';
import { useT } from '@/contexts/LanguageContext';
import { CAMERA, INSTAGRAM_URL } from '@/config/store';
import { NOVAFRAME_WHATSAPP } from '@/lib/phone';

const FACEBOOK = 'https://www.facebook.com/profile.php?id=61573485158694';

const linkClass = 'inline-flex min-h-11 min-w-11 items-center text-base text-white/80 underline-offset-4 hover:text-white hover:underline';

export default function Footer() {
  const t = useT();
  const groups = [
    {
      title: t('Comprar', 'Shop'),
      links: [
        ['/obras/', t('Obras', 'Artwork')],
        ['/arma-tu-pared/', t('Arma tu pared', 'Build your wall')],
        ['/tu-foto/', t('Tu foto', 'Your photo')],
        ['/regalos/', t('Regalos', 'Gifts')],
        ['/carrito/', t('Carrito', 'Cart')],
      ],
    },
    {
      title: t('Conocer', 'Learn'),
      links: [
        ['/realidad-aumentada/', CAMERA.live ? t('Cámara', 'Camera') : t('Realidad aumentada', 'Augmented reality')],
        ['/support/', t('Ayuda', 'Help')],
        ['/#galeria-611', 'Galería 611'],
        ['/privacidad/', t('Aviso de privacidad', 'Privacy notice')],
        [`https://wa.me/${NOVAFRAME_WHATSAPP}`, 'WhatsApp'],
        [INSTAGRAM_URL, 'Instagram'],
        [FACEBOOK, 'Facebook'],
      ],
    },
  ];

  return (
    // El espacio de abajo deja libre el botón flotante de WhatsApp en teléfono.
    <footer className="relative z-10 border-t border-white/10 bg-black pb-28 pt-12 lg:pb-12">
      <div className="mx-auto grid max-w-[90rem] gap-10 px-4 sm:px-6 md:grid-cols-[1fr_auto] md:gap-24">
        <div>
          <img src="/images/branding/logo_v3.webp" alt="NovaFrame" width="985" height="394" loading="lazy" className="-ml-2 h-20 w-auto" />
          <p className="mt-4 max-w-sm text-base text-white/80">
            {t('Cuadros impresos en lona. Entregamos en Chihuahua y enviamos a otras ciudades de México.', 'Art printed on canvas. We deliver in Chihuahua and ship to other cities in Mexico.')}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:gap-20">
          {groups.map(({ title, links }) => (
            <div key={title}>
              <h2 className="text-base font-extrabold text-white">{title}</h2>
              <ul className="mt-2">
                {links.map(([href, label]) => (
                  <li key={href}>
                    {href.startsWith('http')
                      ? <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>{label}</a>
                      : <Link href={href} className={linkClass}>{label}</Link>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </footer>
  );
}
