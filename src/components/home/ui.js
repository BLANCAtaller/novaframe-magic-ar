// Clases que comparten las secciones del inicio, para que botones y títulos sean iguales.
const FOCUS = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-white';
const BUTTON = `inline-flex min-h-[52px] items-center justify-center rounded-2xl px-6 text-center text-base font-black leading-tight transition-transform duration-200 active:scale-[0.97] motion-reduce:transition-none ${FOCUS}`;

export const focusRing = FOCUS;
export const primaryButton = `${BUTTON} bg-[#00ffff] text-black hover:-translate-y-0.5`;
export const secondaryButton = `${BUTTON} border-2 border-white/50 bg-black/40 text-white hover:-translate-y-0.5 hover:border-white`;
export const sectionTitle = 'text-balance text-[2.5rem] font-black leading-[0.92] tracking-tighter sm:text-6xl lg:text-7xl';
export const bodyText = 'max-w-[34rem] text-pretty text-base leading-relaxed text-white/80 sm:text-lg';
export const container = 'mx-auto w-full max-w-7xl px-5 sm:px-8';
