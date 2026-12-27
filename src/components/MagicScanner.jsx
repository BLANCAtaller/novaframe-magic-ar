"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Volume2, VolumeX, X } from "lucide-react";
import { MAGIC_REGISTRY } from "@/config/magic-registry";
import { describeCameraError, parsePrintSize } from "@/lib/magic/magic-rules";

const HINT_DELAY_MS = 10000;

// El motor pesa más de 1 MB: se descarga aparte para que la entrada aparezca de inmediato.
const loadEngine = () => import("@/lib/magic/magic-engine");

const buttonClass =
  "min-h-14 w-full rounded-lg bg-neon-cyan px-6 text-lg font-bold text-black transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";
const iconButtonClass =
  "pointer-events-auto grid size-12 place-items-center rounded-full bg-black/60 text-white focus-visible:outline-2 focus-visible:outline-white";

export default function MagicScanner({ id = "default" }) {
  const config = MAGIC_REGISTRY[id] ?? MAGIC_REGISTRY.default;
  // El QR de cada cuadro trae su medida: la misma obra se vende en varios tamaños.
  const print = parsePrintSize(new URLSearchParams(window.location.search).get("cuadro")) ?? config.print;
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const engineRef = useRef(null);
  // intro -> starting -> scanning <-> found; cualquiera puede pasar a error
  const [phase, setPhase] = useState("intro");
  const [error, setError] = useState(null);
  const [isMuted, setIsMuted] = useState(true);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    // Adelanta la descarga mientras la persona lee la entrada. Si falla no importa:
    // se vuelve a intentar al tocar el botón, y ahí sí se muestra el error.
    loadEngine().catch(() => {});

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (phase !== "scanning") return;
    const timer = setTimeout(() => setShowHint(true), HINT_DELAY_MS);
    return () => {
      clearTimeout(timer);
      setShowHint(false);
    };
  }, [phase]);

  const fail = (cause) => {
    console.error("Experiencia AR:", cause);
    engineRef.current?.dispose();
    engineRef.current = null;
    setError(describeCameraError(cause));
    setPhase("error");
  };

  const openCamera = async () => {
    const container = containerRef.current;
    const video = videoRef.current;
    setPhase("starting");

    // iOS solo deja reproducir más tarde un video que ya se reprodujo dentro de un toque.
    // Tiene que ir antes de cualquier `await`; después ya no cuenta como toque.
    video.play().catch(() => {});
    video.pause();

    let engine;
    // Tras un reintento, el motor anterior todavía puede terminar o fallar: ya no cuenta.
    const isStale = () => engine && engineRef.current !== engine;

    try {
      const { createMagicEngine } = await loadEngine();
      // Cerraron la pantalla mientras se descargaba el motor.
      if (!container.isConnected) return;
      engine = createMagicEngine({
        container,
        video,
        config: { ...config, print },
        onFound: () => setPhase("found"),
        onLost: () => setPhase("scanning"),
        onFailure: fail,
      });
      engineRef.current = engine;
      await engine.start();
      if (isStale()) return;
      // Pudo encontrar el cuadro (o fallar) antes de llegar aquí; no hay que pisar ese estado.
      setPhase((current) => (current === "starting" ? "scanning" : current));
    } catch (cause) {
      if (!isStale()) fail(cause);
    }
  };

  const toggleSound = () => {
    const video = videoRef.current;
    video.muted = !video.muted;
  };

  const isCameraOn = phase === "scanning" || phase === "found";

  // Va directo en <body> porque el <main> del sitio tiene su propio z-index y dejaría
  // el menú y el botón de WhatsApp por encima de la cámara.
  return createPortal(
    <div className="fixed inset-0 z-[10000] overflow-hidden bg-black font-sans text-white">
      <div ref={containerRef} className="absolute inset-0 isolate overflow-hidden" />
      <video
        ref={videoRef}
        src={config.video}
        muted
        playsInline
        preload="auto"
        // El motor también puede silenciarlo si iOS lo exige; así el botón nunca miente.
        onVolumeChange={(event) => setIsMuted(event.currentTarget.muted)}
        // Oculto sin display:none, que en iOS puede detener el video que usa la textura.
        className="pointer-events-none absolute size-px opacity-0"
      />

      {!isCameraOn && (
        <div className="absolute inset-0 flex flex-col justify-end bg-black">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={config.artwork} alt={`Cuadro ${config.name}`} className="absolute inset-0 size-full object-cover object-top" />
          <div className="absolute inset-0 bg-linear-to-t from-black from-30% via-black/70 via-45% to-transparent to-75%" />
          <div className="relative mx-auto w-full max-w-md px-6 pb-[max(2rem,env(safe-area-inset-bottom))]" aria-live="polite">
            {phase === "intro" && (
              <>
                <h1 className="font-display text-4xl font-bold leading-tight">Despierta a Alicia</h1>
                <p className="mt-3 mb-6 text-lg text-white/80">
                  Apunta la cámara a tu cuadro y mira cómo se arma, ladrillo por ladrillo.
                </p>
                <button type="button" onClick={openCamera} className={buttonClass}>Abrir cámara</button>
                <p className="mt-4 text-sm text-white/70">
                  La imagen de tu cámara no sale de este teléfono.{" "}
                  <a href={config.artwork} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                    Ver el cuadro para probar en otra pantalla
                  </a>
                </p>
              </>
            )}
            {phase === "starting" && (
              <>
                <h1 className="font-display text-4xl font-bold leading-tight">Preparando la cámara</h1>
                <p className="mt-3 mb-6 text-lg text-white/80">Si tu teléfono pide permiso, toca Permitir.</p>
              </>
            )}
            {phase === "error" && (
              <>
                <h1 className="font-display text-3xl font-bold leading-tight">{error.title}</h1>
                <p className="mt-3 mb-6 text-lg text-white/80">{error.help}</p>
                <button type="button" onClick={openCamera} className={buttonClass}>Intentar de nuevo</button>
              </>
            )}
          </div>
        </div>
      )}

      {phase === "scanning" && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-5 px-6">
          {/* La silueta enseña qué buscar y a qué distancia ponerse. */}
          <div
            className="h-[62%] rounded-md bg-cover bg-center opacity-20 outline-2 outline-offset-4 outline-white"
            style={{ aspectRatio: print.width / print.height, backgroundImage: `url(${config.artwork})` }}
          />
          <p role="status" className="max-w-xs rounded-lg bg-black/70 px-4 py-3 text-center text-base">
            {showHint
              ? "Acércate hasta llenar la silueta. Evita reflejos y busca más luz."
              : "Encuadra el cuadro completo"}
          </p>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-between p-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <button
          type="button"
          onClick={toggleSound}
          aria-label={isMuted ? "Activar sonido" : "Quitar sonido"}
          className={`${iconButtonClass} ${isCameraOn ? "" : "invisible"}`}
        >
          {isMuted ? <VolumeX aria-hidden /> : <Volume2 aria-hidden />}
        </button>
        {/* Recarga completa a propósito: libera la memoria de video que MindAR deja reservada. */}
        <button type="button" onClick={() => window.location.assign("/")} aria-label="Cerrar" className={iconButtonClass}>
          <X aria-hidden />
        </button>
      </div>
    </div>,
    document.body
  );
}
