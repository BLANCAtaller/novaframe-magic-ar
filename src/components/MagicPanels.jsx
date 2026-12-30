"use client";

// Pantallas de la experiencia AR que no tocan la cámara: solo reciben datos y avisan toques.
import { MessageCircle } from "lucide-react";
import { HELP_URL } from "@/config/magic-registry";
import { MAX_PIECES_AT_ONCE } from "@/lib/magic/magic-rules";

const focusClass = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";
const buttonClass =
  `min-h-14 w-full rounded-lg bg-neon-cyan px-6 text-lg font-bold text-black transition-transform active:scale-[0.98] ${focusClass}`;
const linkClass = `inline-flex min-h-11 items-center gap-2 text-base underline underline-offset-4 ${focusClass}`;

const GAP_CM = 7;

// Los cuadros colgados en una pared, con su tamaño real entre sí. El que tiene video se mueve:
// enseña qué va a pasar antes de pedir el permiso de cámara.
export function GalleryWall({ pieces }) {
  const shown = pieces.slice(0, MAX_PIECES_AT_ONCE);
  const width = shown.reduce((total, { print }) => total + print.width, GAP_CM * (shown.length - 1));
  const height = Math.max(...shown.map(({ print }) => print.height));
  return (
    <div className="min-h-0 flex-1 bg-[radial-gradient(120%_90%_at_50%_0%,#5b6067_0%,#2b2e33_55%,#000_100%)] px-6 pt-16 pb-4">
      {/* Los cuadros se miden contra el hueco que deja el texto (cqw y cqh), no contra la pantalla:
          en un teléfono chico, un error con pasos los encoge en vez de quedar debajo de ellos. */}
      <div className="grid size-full place-items-center [container-type:size]">
        <div
          className="flex items-center"
          // Cuánto mide un centímetro en pantalla para que quepan todos a lo ancho y a lo alto.
          style={{ "--cm": `min(100cqw / ${width}, 100cqh / ${height}, 0.4rem)`, gap: `calc(var(--cm) * ${GAP_CM})` }}
        >
          {shown.map((piece) => (
            <div
              key={piece.id}
              className="relative overflow-hidden rounded-[2px] shadow-[0_1.25rem_2rem_-0.5rem_rgb(0_0_0/0.75)]"
              style={{ width: `calc(var(--cm) * ${piece.print.width})`, aspectRatio: piece.print.width / piece.print.height }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={piece.reference} alt={`Cuadro ${piece.name}`} className="size-full object-cover" />
              {piece.video && (
                <video
                  src={piece.video}
                  autoPlay muted loop playsInline aria-hidden tabIndex={-1}
                  // Un poco más grande que el cuadro para esconder las barras negras del video.
                  className="absolute inset-0 size-full scale-[1.025] object-cover motion-reduce:hidden"
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function IntroPanel({ title, intro, onOpen }) {
  return (
    <>
      <h1 className="font-display text-4xl font-bold leading-tight text-balance">{title}</h1>
      <p className="mt-3 mb-6 text-lg text-white/80 text-pretty">{intro}</p>
      <button type="button" onClick={onOpen} className={buttonClass}>Abrir cámara</button>
      <p className="mt-4 text-sm text-white/70">La imagen de tu cámara no sale de este teléfono.</p>
    </>
  );
}

const STEPS = {
  downloading: { title: "Preparando tus cuadros", help: "Si tu teléfono pregunta por el movimiento, toca Permitir: ayuda a que la animación no se suelte del cuadro." },
  permission: { title: "Toca Permitir", help: "Tu teléfono pregunta si esta página puede usar la cámara." },
  preparing: { title: "Ya casi", help: "Ten tu cuadro a la vista, con buena luz." },
};

export function StartingPanel({ step, isSlow }) {
  const { title, help } = STEPS[step];
  return (
    <>
      <h1 className="font-display text-4xl font-bold leading-tight">{title}</h1>
      <p className="mt-3 mb-6 text-lg text-white/80">
        {isSlow && step !== "permission" ? "Va más lento de lo normal. No cierres esta página." : help}
      </p>
      {/* La animación va aquí para no tocar la hoja de estilos del sitio. */}
      <style>{"@keyframes magic-loading { from { transform: translateX(-100%) } to { transform: translateX(300%) } }"}</style>
      <div className="h-1 overflow-hidden rounded-full bg-white/20" aria-hidden>
        <div className="h-full w-1/3 animate-[magic-loading_1.4s_ease-in-out_infinite] rounded-full bg-neon-cyan motion-reduce:w-full motion-reduce:animate-pulse" />
      </div>
    </>
  );
}

const ACTIONS = { retry: "Intentar de nuevo", reload: "Recargar", copy: "Copiar enlace" };

export function ErrorPanel({ error, isCopied, onAction }) {
  return (
    <>
      <h1 className="font-display text-3xl font-bold leading-tight text-balance">{error.title}</h1>
      <p className="mt-3 text-lg text-white/80">{error.help}</p>
      {error.steps && (
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-base text-white/90 marker:text-white/60">
          {error.steps.map((step) => <li key={step} className="pl-1">{step}</li>)}
        </ol>
      )}
      <button type="button" onClick={onAction} className={`mt-6 ${buttonClass}`}>
        {isCopied ? "Enlace copiado" : ACTIONS[error.action]}
      </button>
      <HelpLink />
    </>
  );
}

function HelpLink() {
  return (
    <a href={HELP_URL} target="_blank" rel="noreferrer" className={`mt-3 ${linkClass}`}>
      <MessageCircle aria-hidden className="size-5" />
      Pedir ayuda por WhatsApp
    </a>
  );
}

// Se abre encima de la cámara, que sigue buscando: si reconoce el cuadro, se cierra sola.
export function HelpPanel({ pieces, onClose }) {
  return (
    <section
      aria-labelledby="magic-help-title"
      className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-2xl bg-black/90 px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="mx-auto max-w-md">
        <h2 id="magic-help-title" className="font-display text-2xl font-bold">Cuadros que cobran vida</h2>
        <ul className={`mt-4 grid gap-x-4 gap-y-5 ${pieces.length > 3 ? "grid-cols-3" : "auto-cols-fr grid-flow-col"}`}>
          {pieces.map((piece) => (
            <li key={piece.id} className="min-w-0 text-sm text-white/90">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={piece.reference} alt="" className={`mb-2 w-full rounded-[2px] object-contain ${pieces.length > 3 ? "h-20 object-left-bottom" : "h-28 object-left"}`} />
              {piece.name}
            </li>
          ))}
        </ul>
        <ul className="mt-5 list-disc space-y-1.5 pl-5 text-base text-white/90 marker:text-white/50">
          <li>El color debe ser el mismo; otras versiones no tienen animación.</li>
          <li>Muévete a un lado si una lámpara se refleja en el cuadro.</li>
          <li>Limpia el lente y sostén el teléfono firme un par de segundos.</li>
        </ul>
        <button type="button" onClick={onClose} className={`mt-6 ${buttonClass}`}>Seguir buscando</button>
        <HelpLink />
      </div>
    </section>
  );
}
