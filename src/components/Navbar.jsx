'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, useMotionTemplate, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from 'framer-motion';
import { Camera, Menu, ShoppingCart, X } from 'lucide-react';
import { CAMERA } from '@/config/store';
import { useCart } from '@/contexts/CartContext';
import { useLang, useT } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';

const CAMERA_PAGE = '/realidad-aumentada/';

const LINKS = [
  { href: '/', es: 'Inicio', en: 'Home' },
  { href: '/obras/', es: 'Obras', en: 'Artwork' },
  ...(CAMERA.live ? [{ href: CAMERA_PAGE, es: 'Cámara', en: 'Camera' }] : []),
  { href: '/arma-tu-pared/', es: 'Arma tu pared', en: 'Build your wall' },
  ...(CAMERA.live ? [] : [{ href: CAMERA_PAGE, es: 'Realidad aumentada', en: 'Augmented reality' }]),
  { href: '/tu-foto/', es: 'Tu foto', en: 'Your photo' },
  { href: '/regalos/', es: 'Regalos', en: 'Gifts' },
  { href: '/support/', es: 'Ayuda', en: 'Help' },
];

const withSlash = (path) => (path?.endsWith('/') ? path : `${path}/`);

function isCurrent(href, pathname) {
  const path = withSlash(pathname);
  if (href === '/') return path === '/';
  // La ficha de una pieza (/obra/…) pertenece a "Obras".
  if (href === '/obras/' && path.startsWith('/obra/')) return true;
  return path.startsWith(href);
}

const LOGO = '/images/branding/logo_v3.webp';

export default function Navbar() {
  const pathname = usePathname();
  const { lang, setLang } = useLang();
  const t = useT();
  const { count, open: openCart } = useCart();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navRef = useRef(null);
  const menuButtonRef = useRef(null);

  // Glitch de la marca: los colores se separan según qué tan rápido se desliza la página.
  const reduceMotion = useReducedMotion();
  const { scrollY, scrollYProgress } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const range = reduceMotion ? [0, 0, 0] : [3, 0, -3];
  const split = useTransform(velocity, [-2000, 0, 2000], range, { clamp: true });
  const splitBack = useTransform(split, (x) => -x);
  const ghost = useTransform(split, [-3, 0, 3], [0.7, 0, 0.7]);
  const textShadow = useMotionTemplate`${split}px 0 0 rgba(0,255,255,${ghost}), ${splitBack}px 0 0 rgba(255,0,255,${ghost})`;

  // Los lectores de pantalla pronuncian según el idioma declarado en la página.
  useEffect(() => { document.documentElement.lang = lang === 'EN' ? 'en' : 'es-MX'; }, [lang]);

  useEffect(() => setIsMenuOpen(false), [pathname]);

  useEffect(() => {
    if (!isMenuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      setIsMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    // Si se sale del menú con el tabulador, el menú taparía lo que tiene el foco.
    const onFocusIn = (e) => { if (!navRef.current?.contains(e.target)) setIsMenuOpen(false); };
    // Al girar la tableta aparece el menú horizontal y este panel ya no se ve.
    const wide = window.matchMedia('(min-width: 1280px)');
    const onWide = () => { if (wide.matches) setIsMenuOpen(false); };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('focusin', onFocusIn);
    wide.addEventListener('change', onWide);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('focusin', onFocusIn);
      wide.removeEventListener('change', onWide);
    };
  }, [isMenuOpen]);

  const cartLabel = count > 0
    ? t(`Abrir carrito, ${count} ${count === 1 ? 'pieza' : 'piezas'}`, `Open cart, ${count} ${count === 1 ? 'item' : 'items'}`)
    : t('Abrir carrito, está vacío', 'Open cart, it is empty');

  return (
    <>
    <a
      href="#contenido"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[70] focus:rounded-2xl focus:bg-white focus:px-5 focus:py-3 focus:text-base focus:font-extrabold focus:text-black"
    >
      {t('Saltar al contenido', 'Skip to content')}
    </a>
    <nav ref={navRef} aria-label={t('Principal', 'Main')} className="fixed inset-x-0 top-0 z-50 h-16 border-b border-white/10 bg-black xl:h-20">
      <div className="mx-auto flex h-full max-w-[90rem] items-center justify-between gap-2 px-4 sm:px-6">
        <Link href="/" aria-label={t('NovaFrame, ir al inicio', 'NovaFrame, go to home')} className="relative flex h-11 min-w-0 shrink items-center">
          <img src={LOGO} alt="" width="985" height="394" fetchPriority="high" className="h-11 w-auto max-w-full object-contain xl:h-14" />
          {/* El logo trae fondo negro: en modo "screen" solo se suma su color. */}
          {[split, splitBack].map((x, i) => (
            <motion.img
              key={i} src={LOGO} alt="" aria-hidden="true" width="985" height="394"
              style={{ x, opacity: ghost }}
              className="pointer-events-none absolute left-0 h-11 w-auto max-w-full object-contain mix-blend-screen xl:h-14"
            />
          ))}
        </Link>

        <ul className="hidden items-center xl:flex">
          {LINKS.map(({ href, es, en }) => {
            const current = isCurrent(href, pathname);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={current ? 'page' : undefined}
                  className={cn(
                    'group relative flex h-11 items-center whitespace-nowrap px-4 text-sm font-extrabold uppercase tracking-wide transition-colors',
                    current ? 'text-white' : 'text-white/70 hover:text-white',
                  )}
                >
                  <motion.span style={{ textShadow }}>{t(es, en)}</motion.span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute inset-x-4 bottom-1 h-0.5 origin-left bg-neon-blue transition-transform duration-200 motion-reduce:transition-none',
                      current ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100',
                    )}
                  />
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="flex shrink-0 items-center">
          <div role="group" aria-label={t('Idioma', 'Language')} className="flex">
            {[['ES', 'Español'], ['EN', 'English']].map(([code, name]) => (
              <button
                key={code}
                type="button"
                data-lang={code}
                aria-label={name}
                aria-pressed={lang === code}
                onClick={() => setLang(code)}
                className="group grid size-11 place-items-center"
              >
                <span
                  className={cn(
                    'rounded px-1.5 py-1 text-sm font-extrabold leading-none transition-colors',
                    lang === code ? 'bg-neon-pink text-black' : 'text-white/70 group-hover:text-white',
                  )}
                >
                  {code}
                </span>
              </button>
            ))}
          </div>

          {/* En teléfono y tableta el menú va cerrado: quien ya tiene su cuadro llega aquí con un toque.
              En pantallas de menos de 360 px no cabe junto al logo y queda solo en el menú. */}
          {CAMERA.live && (
            <Link href={CAMERA_PAGE} aria-label={t('Cámara de realidad aumentada', 'Augmented reality camera')} className="hidden size-11 place-items-center text-white transition-colors hover:text-neon-blue min-[360px]:grid xl:hidden">
              <Camera aria-hidden="true" size={22} />
            </Link>
          )}

          <button type="button" onClick={openCart} aria-label={cartLabel} aria-haspopup="dialog" className="relative grid size-11 place-items-center text-white transition-colors hover:text-neon-blue">
            <ShoppingCart aria-hidden="true" size={22} />
            {count > 0 && (
              <span aria-hidden="true" className="absolute right-0 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-neon-blue px-1 text-sm font-extrabold leading-none text-black">
                {count}
              </span>
            )}
          </button>

          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setIsMenuOpen((v) => !v)}
            aria-expanded={isMenuOpen}
            aria-controls="menu-principal"
            aria-label={isMenuOpen ? t('Cerrar menú', 'Close menu') : t('Abrir menú', 'Open menu')}
            className="grid size-11 place-items-center text-neon-blue xl:hidden"
          >
            {isMenuOpen ? <X aria-hidden="true" size={28} /> : <Menu aria-hidden="true" size={28} />}
          </button>
        </div>
      </div>

      <motion.div
        aria-hidden="true"
        style={{ scaleX: scrollYProgress }}
        className="pointer-events-none absolute inset-x-0 -bottom-px h-0.5 origin-left bg-gradient-to-r from-neon-pink to-neon-blue"
      />

      <div
        id="menu-principal"
        hidden={!isMenuOpen}
        className="absolute inset-x-0 top-full h-[calc(100dvh-4rem+2px)] overflow-y-auto overscroll-contain bg-black px-4 pb-10 pt-4 sm:px-6 xl:hidden"
      >
        <ul>
          {LINKS.map(({ href, es, en }) => {
            const current = isCurrent(href, pathname);
            return (
              <li key={href} className="border-b border-white/10">
                <Link
                  href={href}
                  aria-current={current ? 'page' : undefined}
                  onClick={() => setIsMenuOpen(false)}
                  className={cn(
                    'flex min-h-16 items-center py-3 text-[clamp(1.75rem,8.5vw,3.25rem)] font-black uppercase leading-none tracking-tighter',
                    current ? 'text-neon-blue' : 'text-white active:text-neon-blue',
                  )}
                >
                  {t(es, en)}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
    </>
  );
}
