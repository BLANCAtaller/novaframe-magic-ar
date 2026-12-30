'use client';

import { WORKSHOP } from '@/config/store';
import { useT } from '@/contexts/LanguageContext';
import { NOVAFRAME_WHATSAPP } from '@/lib/phone';
import { cn } from '@/lib/utils';
import { bodyText, container, secondaryButton, sectionTitle } from './ui';

/** Galería 611: que se sepa que hay un lugar y una máquina de verdad detrás de la página. */
export default function Workshop() {
  const t = useT();
  const whatsapp = `https://wa.me/${NOVAFRAME_WHATSAPP}?text=${encodeURIComponent(t('Hola, me gustaría visitar Galería 611.', 'Hi, I would like to visit Galería 611.'))}`;
  return (
    <section id="galeria-611" aria-labelledby="titulo-taller" className="scroll-mt-20 border-t border-white/15 bg-black py-16 sm:py-24">
      <div className={cn(container, 'grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-20')}>
        <div>
          <h2 id="titulo-taller" className={cn(sectionTitle, 'sm:text-7xl lg:text-8xl')}>{WORKSHOP.name}</h2>
          <p className={cn(bodyText, 'mt-6')}>{t('Aquí imprimimos tus cuadros, en Chihuahua. Si quieres verlos en persona, escríbenos y acordamos una cita.', 'This is where we print your pieces, in Chihuahua. If you want to see them in person, message us and we will set up a visit.')}</p>
          <address className="mt-6 text-lg font-bold not-italic leading-snug">{t('Colonia', 'Neighborhood:')} {WORKSHOP.area}<br />C.P. {WORKSHOP.postalCode}, {WORKSHOP.city}</address>
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={cn(secondaryButton, 'mt-8 w-full sm:w-auto')}>{t('Pedir una cita por WhatsApp', 'Ask for a visit on WhatsApp')}</a>
        </div>
        <div className="mx-auto w-full max-w-[26rem] border-l-4 border-t-4 border-[#00ffff] pl-4 pt-4">
          <img src="/images/taller/impresora.webp" alt={t('La impresora de gran formato del taller', 'The large-format printer in the workshop')} width="750" height="684" loading="lazy" className="block w-full" />
        </div>
      </div>
    </section>
  );
}
