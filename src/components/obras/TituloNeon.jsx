import { cn } from '@/lib/utils';

/** Titular enorme de la marca, con el desfase cian y magenta del glitch pero quieto,
 *  para que se lea bien en teléfono. */
export default function TituloNeon({ children, className }) {
  return (
    <h1
      className={cn('text-[clamp(3.25rem,13vw,9rem)] font-black uppercase tracking-tighter text-white', className, 'leading-[0.88]')}
      style={{ textShadow: '0.035em 0 0 rgba(0,255,255,.55), -0.035em 0 0 rgba(255,0,255,.55)' }}
    >
      {children}
    </h1>
  );
}
