"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { ALL_PIECES_ID, findPieces, LEGACY_QR_PIECE_ID, MAGIC_COLLECTIONS } from "@/config/magic-registry";
import { findOrderPiece } from "@/config/orders";
import { describeCameraError, limitZoom, listNames, parsePrintSize, scanningMessage } from "@/lib/magic/magic-rules";
import { createMagicSound } from "@/lib/magic/magic-sound";
import { askTurnSensor } from "@/lib/magic/turn-sensor";
import MagicRecorder from "./MagicRecorder";
import { ErrorPanel, GalleryWall, HelpPanel, IntroPanel, StartingPanel } from "./MagicPanels";

// Tiempo tras el que conviene decir algo más: que la carga va lenta o cómo encuadrar mejor.
const PATIENCE_MS = 9000;
const HINT_MS = 6000;
const TOUCH_TYPES = { pointerdown: "start", pointermove: "move", pointerup: "end", pointercancel: "end" };

// El motor pesa más de 1 MB: se descarga aparte para que la entrada aparezca de inmediato.
const loadEngine = () => import("@/lib/magic/magic-engine");

const ZOOMS = [1, 2, 3];

function fingerDistance(fingers) {
  const [[x1, y1], [x2, y2]] = fingers.values();
  return Math.max(1, Math.hypot(x2 - x1, y2 - y1));
}

const roundButtonClass =
  "pointer-events-auto flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-full bg-black/70 text-white focus-visible:outline-2 focus-visible:outline-white";

// Los QR anteriores traen la medida de su cuadro. Ya no hace falta, porque la cámara la mide,
// pero sirve de punto de partida mientras no se vean las orillas.
// El de un pedido personalizado trae su código: solo se busca esa pieza, con los recuerdos de su dueño.
function loadPieces(id) {
  const params = new URLSearchParams(window.location.search);
  const ordered = findOrderPiece(params.get("pedido"));
  if (ordered) return [ordered];
  const pieces = findPieces(id);
  const print = parsePrintSize(params.get("cuadro"));
  if (!print) return pieces;
  const measuredId = pieces.length === 1 ? pieces[0].id : LEGACY_QR_PIECE_ID;
  return pieces.map((piece) => (piece.id === measuredId ? { ...piece, print } : piece));
}

const introFor = (pieces) =>
  pieces.length > 3
    ? `Apunta la cámara a tu cuadro NovaFrame. Reconoce ${pieces.length} obras y, si ve varias juntas, las mueve a la vez.`
    : `Apunta la cámara a ${listNames(pieces)}. Si están juntos, se mueven a la vez.`;

const NOTHING_SEEN = { playing: [], loading: [], together: [], failed: [], people: "off", isDark: false, isUnknown: false };

export default function MagicScanner({ id = ALL_PIECES_ID }) {
  const [pieces] = useState(() => loadPieces(id));
  const [firstPiece] = pieces;
  const isSingle = pieces.length === 1;
  const containerRef = useRef(null);
  const videosRef = useRef(new Map());
  const engineRef = useRef(null);
  const soundRef = useRef(null);
  // Si el navegador no puede abrir la cámara (el de Instagram, por ejemplo), lo decimos al entrar
  // y no después de que la persona ya tocó el botón.
  const [error, setError] = useState(() =>
    navigator.mediaDevices?.getUserMedia ? null : describeCameraError({ name: "UnsupportedBrowser" })
  );
  // intro -> starting -> camera; cualquiera puede pasar a error
  const [phase, setPhase] = useState(error ? "error" : "intro");
  const [step, setStep] = useState("downloading");
  const [status, setStatus] = useState(NOTHING_SEEN);
  const [hasFound, setHasFound] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isTakingLong, setIsTakingLong] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [hintsShown, setHintsShown] = useState([]);
  const [zoom, setZoom] = useState(1);
  const [measures, setMeasures] = useState("");
  const fingersRef = useRef(new Map()); // id -> posición
  const pinchRef = useRef(null); // { distance, zoom } al poner el segundo dedo

  const isPlaying = phase === "camera" && status.playing.length > 0;
  // Al grabar no se tapa la imagen con la guía, aunque el cuadro se pierda un momento.
  const isScanning = phase === "camera" && !isPlaying && !isRecording;

  // Solo importan las colecciones que se pueden completar con estos cuadros.
  const [collections] = useState(() => MAGIC_COLLECTIONS.filter(({ obras, minimo }) => pieces.filter((piece) => obras.includes(piece.obra)).length >= minimo));

  useEffect(() => {
    // Adelanta la descarga mientras la persona lee la entrada. Si falla no importa:
    // se vuelve a intentar al tocar el botón, y ahí sí se muestra el error.
    loadEngine().catch(() => {});

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    soundRef.current = createMagicSound([...pieces.map(({ animation }) => animation?.sonido), ...collections.map(({ animacion }) => animacion.sonido)]);
    return () => {
      soundRef.current.dispose();
      document.body.style.overflow = previousOverflow;
      engineRef.current?.dispose();
      engineRef.current = null;
    };
    // Las piezas no cambian mientras la cámara está abierta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (phase !== "starting" && !isScanning) return;
    const timer = setTimeout(() => setIsTakingLong(true), PATIENCE_MS);
    return () => {
      clearTimeout(timer);
      setIsTakingLong(false);
    };
  }, [phase, isScanning]);

  // La pista de que se puede tocar sale una sola vez por cuadro, unos segundos.
  const hinted = pieces.find((piece) => piece.hint && status.playing.includes(piece.id) && !hintsShown.includes(piece.id));
  const hintedId = hinted?.id;
  useEffect(() => {
    if (!hintedId || phase !== "camera") return;
    const timer = setTimeout(() => setHintsShown((shown) => [...shown, hintedId]), HINT_MS);
    return () => clearTimeout(timer);
  }, [hintedId, phase]);

  const changeZoom = (value) => {
    const next = limitZoom(value);
    engineRef.current?.setZoom(next);
    setZoom(next);
  };

  // Un dedo toca la animación; con dos se acerca o se aleja la imagen.
  const handlePointer = (event) => {
    const fingers = fingersRef.current;
    const { type, pointerId, clientX, clientY } = event;
    const isDown = type === "pointerdown";
    if (isDown) event.currentTarget.setPointerCapture(pointerId);
    if (isDown || (type === "pointermove" && fingers.has(pointerId))) fingers.set(pointerId, [clientX, clientY]);

    if (isDown && fingers.size === 2) {
      // El primer dedo ya había tocado algo: se suelta, porque era para acercar.
      engineRef.current?.touch("end", clientX, clientY);
      pinchRef.current = { distance: fingerDistance(fingers), zoom };
    }
    const pinch = pinchRef.current;
    if (!pinch) engineRef.current?.touch(TOUCH_TYPES[type], clientX, clientY);
    else if (type === "pointermove" && fingers.size === 2) changeZoom((pinch.zoom * fingerDistance(fingers)) / pinch.distance);

    if (isDown || type === "pointermove") return;
    fingers.delete(pointerId);
    // Al levantar un dedo, el otro no debe empezar a tocar cosas.
    if (fingers.size === 0) pinchRef.current = null;
  };

  const fail = (cause) => {
    console.error("Experiencia AR:", cause);
    engineRef.current?.dispose();
    engineRef.current = null;
    setError(describeCameraError(cause, navigator.userAgent));
    setPhase("error");
  };

  const togetherNames = collections.filter(({ id: collectionId }) => status.together.includes(collectionId)).map(({ nombre }) => nombre);

  const handleStatus = (next) => {
    setStatus(next);
    soundRef.current?.setPlaying([
      ...pieces.filter((piece) => piece.animation && next.playing.includes(piece.id)).map((piece) => ({ id: piece.id, ...piece.animation })),
      ...collections.filter((collection) => next.together.includes(collection.id)).map(({ id: collectionId, animacion, obras }) => ({
        id: collectionId,
        ...animacion,
        members: pieces.filter((piece) => obras.includes(piece.obra) && next.playing.includes(piece.id)).map((piece) => piece.id),
      })),
    ]);
    if (next.playing.length === 0) return;
    setHasFound(true);
    setIsHelpOpen(false);
  };

  const openCamera = async () => {
    const container = containerRef.current;
    const videos = videosRef.current;
    setStatus(NOTHING_SEEN);
    setZoom(1);
    setStep("downloading");
    setPhase("starting");
    soundRef.current.prepare();

    // El sensor de giro ayuda a que la animación no se suelte. También se pide dentro del toque; diga lo que
    // diga la persona, la cámara sigue.
    const motionAnswer = askTurnSensor();

    // iOS solo deja reproducir más tarde un video que ya se reprodujo dentro de un toque.
    // Tiene que ir antes de cualquier `await`; después ya no cuenta como toque.
    for (const video of videos.values()) {
      video.play().catch(() => {});
      video.pause();
    }

    let engine;
    // Tras un reintento, el motor anterior todavía puede terminar o fallar: ya no cuenta.
    const isStale = () => engine && engineRef.current !== engine;

    try {
      // Se espera la respuesta para no encimar la pregunta del sensor con la de la cámara.
      const [{ createMagicEngine }] = await Promise.all([loadEngine(), motionAnswer]);
      // Cerraron la pantalla mientras se descargaba el motor.
      if (!container.isConnected) return;
      engine = createMagicEngine({
        container,
        pieces,
        collections,
        videos,
        onStep: setStep,
        onStatus: handleStatus,
        onVideoBlocked: () => setMuted(true),
        onTouched: (pieceId) => soundRef.current?.strike(pieceId),
        onMoment: (...moment) => soundRef.current?.moment(...moment),
        onMeasure: new URLSearchParams(window.location.search).has("medir") ? setMeasures : undefined,
        onFailure: fail,
      });
      engineRef.current = engine;
      await engine.start();
      if (!isStale()) setPhase("camera");
    } catch (cause) {
      if (!isStale()) fail(cause);
    }
  };

  const setMuted = (muted) => {
    for (const video of videosRef.current.values()) video.muted = muted;
    soundRef.current.setOn(!muted);
    setIsMuted(muted);
  };

  const handleErrorAction = async () => {
    if (error.action === "retry") openCamera();
    if (error.action === "reload") window.location.reload();
    if (error.action === "copy") {
      try {
        await navigator.clipboard.writeText(window.location.href);
        setIsCopied(true);
      } catch {
        // Algunos navegadores internos no dejan copiar: al menos se puede seleccionar a mano.
        window.prompt("Copia este enlace:", window.location.href);
      }
    }
  };

  // Solo hay sonido en las piezas con video o con animación del taller; en las demás el botón no haría nada.
  const hasSound = isPlaying && pieces.some((piece) => (piece.video || piece.animation) && status.playing.includes(piece.id));

  // Va directo en <body> porque el <main> del sitio tiene su propio z-index y dejaría
  // el menú y el botón de WhatsApp por encima de la cámara.
  return createPortal(
    <div data-magic-phase={isPlaying ? "playing" : phase} className="fixed inset-0 z-[10000] overflow-hidden bg-black font-sans text-white">
      <div
        ref={containerRef}
        onPointerDown={handlePointer}
        onPointerMove={handlePointer}
        onPointerUp={handlePointer}
        onPointerCancel={handlePointer}
        // Sin touch-none el navegador tomaría el arrastre como desplazar la página.
        className="absolute inset-0 isolate touch-none overflow-hidden select-none"
      />
      {pieces.filter((piece) => piece.video ?? piece.memories).map((piece) => (
        <video
          key={piece.id}
          ref={(video) => {
            videosRef.current.set(piece.id, video);
            return () => videosRef.current.delete(piece.id);
          }}
          src={piece.video ?? piece.memories.video}
          muted
          playsInline
          preload="auto"
          // Oculto sin display:none, que en iOS puede detener el video que usa la textura.
          className="pointer-events-none absolute size-px opacity-0"
        />
      ))}

      {phase !== "camera" && (
        // Con el teléfono acostado no cabe una cosa sobre otra: se ponen lado a lado.
        <div className="absolute inset-0 flex flex-col bg-black [@media(max-height:500px)]:flex-row">
          <GalleryWall pieces={pieces} />
          <div
            className="mx-auto w-full max-w-md shrink-0 overflow-y-auto px-6 pt-6 pb-[max(2rem,env(safe-area-inset-bottom))] [@media(max-height:500px)]:max-w-[50%] [@media(max-height:500px)]:pt-16"
            aria-live="polite"
          >
            {phase === "intro" && (
              <IntroPanel
                title={isSingle ? firstPiece.title : "Despierta tus cuadros"}
                intro={isSingle ? firstPiece.intro : introFor(pieces)}
                onOpen={openCamera}
              />
            )}
            {phase === "starting" && <StartingPanel step={step} isSlow={isTakingLong} />}
            {phase === "error" && <ErrorPanel error={error} isCopied={isCopied} onAction={handleErrorAction} />}
          </div>
        </div>
      )}

      {isScanning && !isHelpOpen && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center px-6 pt-24 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className="grid min-h-0 w-full flex-1 place-items-center">
            {/* La silueta enseña qué buscar y a qué distancia ponerse. */}
            {isSingle ? (
              <div
                className="rounded-[2px] bg-cover bg-center opacity-25 outline-2 outline-offset-4 outline-white"
                style={{
                  aspectRatio: firstPiece.print.width / firstPiece.print.height,
                  // Lo más grande que quepa, sea el cuadro vertical u horizontal.
                  width: `min(100%, 55dvh * ${firstPiece.print.width / firstPiece.print.height})`,
                  backgroundImage: `url(${firstPiece.reference})`,
                }}
              />
            ) : (
              <ViewfinderCorners />
            )}
          </div>
          <p role="status" className="mt-6 max-w-sm rounded-lg bg-black/75 px-4 py-3 text-center text-lg text-balance">
            {scanningMessage({ status, pieces, hasFound, isTakingLong })}
          </p>
          <button type="button" onClick={() => setIsHelpOpen(true)} className={`mt-3 px-5 ${roundButtonClass}`}>
            Ayuda
          </button>
        </div>
      )}
      {isScanning && isHelpOpen && <HelpPanel pieces={pieces} onClose={() => setIsHelpOpen(false)} />}

      {isPlaying && togetherNames.length > 0 && (
        <p role="status" className="pointer-events-none absolute inset-x-0 top-[max(1.25rem,env(safe-area-inset-top))] mx-auto w-fit max-w-[60vw] rounded-full bg-black/70 px-4 py-2 text-center text-base">
          Colección reunida: {togetherNames.join(" y ")}
        </p>
      )}

      {isPlaying && togetherNames.length === 0 && hinted && !isRecording && (
        <p role="status" className="pointer-events-none absolute inset-x-0 top-[max(1.25rem,env(safe-area-inset-top))] mx-auto w-fit max-w-[60vw] rounded-2xl bg-black/70 px-4 py-2 text-center text-base text-balance">
          {hinted.hint}
        </p>
      )}

      {phase === "camera" && !isHelpOpen && <ZoomButtons zoom={zoom} onChange={changeZoom} />}
      {phase === "camera" && measures && (
        <pre className="pointer-events-none absolute top-[max(4.5rem,calc(env(safe-area-inset-top)+3.5rem))] left-2 rounded bg-black/70 p-2 font-mono text-[11px] whitespace-pre-wrap">{measures}</pre>
      )}

      {phase === "camera" && (
        <MagicRecorder
          engineRef={engineRef}
          soundRef={soundRef}
          videosRef={videosRef}
          isPlaying={isPlaying}
          hasSound={hasSound}
          isMuted={isMuted}
          isPeopleUnavailable={status.people === "unavailable"}
          onToggleSound={() => setMuted(!isMuted)}
          onRecordingChange={setIsRecording}
        />
      )}

      {/* Recarga completa a propósito: libera la memoria de video que MindAR deja reservada. */}
      <button
        type="button"
        onClick={() => window.location.assign("/")}
        aria-label="Cerrar"
        className={`absolute top-[max(1rem,env(safe-area-inset-top))] right-4 ${roundButtonClass}`}
      >
        <X aria-hidden />
      </button>
    </div>,
    document.body
  );
}

// Al lado derecho, donde llega el pulgar y no tapa el mensaje ni los botones de grabar.
function ZoomButtons({ zoom, onChange }) {
  const nearest = ZOOMS.findLast((step) => zoom >= step - 0.05);
  return (
    <div role="group" aria-label="Acercar la imagen" className="absolute top-1/2 right-3 flex -translate-y-1/2 flex-col gap-1 rounded-full bg-black/55 p-1">
      {[...ZOOMS].reverse().map((step) => {
        const isActive = step === nearest;
        return (
          <button
            key={step}
            type="button"
            onClick={() => onChange(step)}
            aria-pressed={isActive}
            aria-label={`Acercar ${step} veces`}
            className={`size-12 rounded-full text-base font-semibold tabular-nums focus-visible:outline-2 focus-visible:outline-white ${isActive ? "bg-white text-black" : "text-white"}`}
          >
            {isActive ? `${Number(zoom.toFixed(1))}×` : step}
          </button>
        );
      })}
    </div>
  );
}

// Las cuatro esquinas de un visor: marcan dónde poner los cuadros sin taparlos.
function ViewfinderCorners() {
  const corners = ["top-0 left-0 border-t-4 border-l-4", "top-0 right-0 border-t-4 border-r-4", "bottom-0 left-0 border-b-4 border-l-4", "right-0 bottom-0 border-r-4 border-b-4"];
  return (
    <div aria-hidden className="relative size-full max-h-[70dvh] max-w-lg">
      {corners.map((corner) => <span key={corner} className={`absolute size-10 border-white/80 ${corner}`} />)}
    </div>
  );
}
