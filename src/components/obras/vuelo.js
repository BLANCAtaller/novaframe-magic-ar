/** Cuánto se espera a la página nueva. Durante la espera la pantalla está quieta: más se siente trabado. */
const MAX_WAIT_MS = 600;
const NAME = 'obra-en-vuelo';

const nextFrame = () => new Promise((resolve) => { setTimeout(resolve, 16); });

/**
 * Va a la ficha llevando la obra desde la tarjeta hasta su lugar grande.
 * Devuelve false si el navegador no puede: entonces el enlace abre como siempre.
 */
export function flyToWork(router, href, picture) {
  if (!document.startViewTransition || !picture || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;

  const main = () => document.querySelector('[data-obra-principal]');
  const previous = main();
  picture.style.viewTransitionName = NAME;
  const transition = document.startViewTransition(async () => {
    picture.style.viewTransitionName = '';
    router.push(href);
    const limit = performance.now() + MAX_WAIT_MS;
    while (performance.now() < limit) {
      const target = main();
      if (target && target !== previous && target.complete) {
        target.style.viewTransitionName = NAME;
        return;
      }
      await nextFrame();
    }
  });
  // Si se corta (otra navegación, pestaña oculta), la página cambia igual: no es una falla.
  transition.ready.catch(() => {});
  transition.finished.catch(() => {}).then(() => { const target = main(); if (target) target.style.viewTransitionName = ''; });
  return true;
}
