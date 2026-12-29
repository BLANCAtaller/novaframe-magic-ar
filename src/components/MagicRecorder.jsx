"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Download, Mic, MicOff, RotateCcw, Share2, Volume2, VolumeX } from "lucide-react";
import { BRAND } from "@/config/brand";
import { recordingCrop } from "@/lib/magic/magic-rules";
import { canRecord, createRecorder, MAX_RECORDING_SECONDS } from "@/lib/magic/recorder";

const roundButton =
  "pointer-events-auto flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-full bg-black/70 text-white focus-visible:outline-2 focus-visible:outline-white";
const wideButton =
  "flex min-h-14 w-full items-center justify-center gap-2 rounded-full px-6 text-lg font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

const STORY_TEXT = `Mi cuadro cobró vida con ${BRAND.name}${BRAND.instagram ? ` @${BRAND.instagram}` : ""}`;

const stopTracks = (stream) => stream?.getTracks().forEach((track) => track.stop());

// Botones de abajo mientras se ve la animación: sonido, grabar y voz. Al terminar, el video grabado.
export default function MagicRecorder({ engineRef, soundRef, videosRef, isPlaying, hasSound, isMuted, isPeopleUnavailable, onToggleSound, onRecordingChange }) {
  const recorderRef = useRef(null);
  const [voice, setVoice] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [clip, setClip] = useState(null); // { file, url }
  const [notice, setNotice] = useState("");

  const stop = () => recorderRef.current?.stop();

  useEffect(() => {
    if (!isRecording) return;
    const started = performance.now();
    const timer = setInterval(() => {
      const elapsed = (performance.now() - started) / 1000;
      setSeconds(Math.floor(elapsed));
      if (elapsed >= MAX_RECORDING_SECONDS) recorderRef.current?.stop();
    }, 200);
    // Si cambian de app la cámara se detiene: mejor cerrar el video con lo que ya hay.
    const handleVisibility = () => document.hidden && recorderRef.current?.stop();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [isRecording]);

  useEffect(() => () => stopTracks(voice), [voice]);
  useEffect(() => () => clip && URL.revokeObjectURL(clip.url), [clip]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const toggleVoice = async () => {
    if (voice) return setVoice(null);
    try {
      setVoice(await navigator.mediaDevices.getUserMedia({ audio: true }));
    } catch {
      setNotice("Sin permiso para el micrófono. El video saldrá sin voces.");
    }
  };

  const finish = (file) => {
    engineRef.current?.setFrameListener(null);
    soundRef.current?.stopRecording();
    recorderRef.current = null;
    setIsRecording(false);
    onRecordingChange(false);
    if (file) setClip({ file, url: URL.createObjectURL(file) });
    else setNotice("No se pudo grabar. Usa la grabación de pantalla de tu teléfono.");
  };

  const start = () => {
    const engine = engineRef.current;
    if (!engine) return;
    try {
      const recorder = createRecorder({
        audio: soundRef.current.startRecording([...videosRef.current.values()], voice),
        onStop: finish,
      });
      recorderRef.current = recorder;
      engine.setFrameListener((frame) => {
        try {
          recorder.draw(frame);
        } catch (cause) {
          console.error("Grabación:", cause);
          finish(null);
        }
      });
      engine.preparePeople();
      setSeconds(0);
      setIsRecording(true);
      onRecordingChange(true);
    } catch (cause) {
      console.error("Grabación:", cause);
      finish(null);
    }
  };

  if (clip) return <ClipPanel clip={clip} onAgain={() => setClip(null)} />;
  if (!isPlaying && !isRecording) return null;

  const canShowRecord = canRecord();
  return (
    <>
      {isRecording && <RecordingFrame />}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {(notice || (isRecording && isPeopleUnavailable)) && (
          <p role="alert" className="max-w-sm rounded-lg bg-black/75 px-4 py-3 text-center text-base text-balance">
            {notice || "En este teléfono la animación tapa a quien pase delante. Pónganse a un lado del cuadro."}
          </p>
        )}
        {isRecording && (
          <p className="rounded-full bg-black/70 px-4 py-1 text-base tabular-nums">
            {seconds} de {MAX_RECORDING_SECONDS} s
          </p>
        )}
        <div className="grid w-full max-w-xs grid-cols-[1fr_auto_1fr] items-center">
          <span className="justify-self-start">
            {hasSound && !isRecording && (
              <button type="button" onClick={onToggleSound} aria-label={isMuted ? "Activar sonido" : "Quitar sonido"} className={roundButton}>
                {isMuted ? <VolumeX aria-hidden className="size-6" /> : <Volume2 aria-hidden className="size-6" />}
              </button>
            )}
          </span>
          {canShowRecord && (
            <button
              type="button"
              onClick={isRecording ? stop : start}
              aria-label={isRecording ? "Terminar video" : "Grabar video"}
              className="pointer-events-auto grid size-18 place-items-center rounded-full border-4 border-white bg-black/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span className={`bg-red-600 transition-all motion-reduce:transition-none ${isRecording ? "size-7 rounded-md" : "size-14 rounded-full"}`} />
            </button>
          )}
          <span className="justify-self-end">
            {canShowRecord && !isRecording && (
              <button type="button" onClick={toggleVoice} aria-pressed={Boolean(voice)} aria-label="Grabar voces" className={roundButton}>
                {voice ? <Mic aria-hidden className="size-6" /> : <MicOff aria-hidden className="size-6" />}
              </button>
            )}
          </span>
        </div>
      </div>
    </>
  );
}

// Oscurece lo que no sale en el video.
function RecordingFrame() {
  const ref = useRef(null);
  const [crop, setCrop] = useState(null);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setCrop(recordingCrop(entry.contentRect)));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {crop && (
        <div
          className="absolute outline-[100vmax] outline-black/45"
          style={{ left: crop.x, top: crop.y, width: crop.width, height: crop.height }}
        />
      )}
    </div>
  );
}

function ClipPanel({ clip, onAgain }) {
  const [isCopied, setIsCopied] = useState(false);
  const [canShare] = useState(() => navigator.canShare?.({ files: [clip.file] }) ?? false);

  const share = () => {
    // Solo el archivo: con texto, algunos teléfonos comparten el texto y dejan fuera el video.
    navigator.share({ files: [clip.file] }).catch(() => {});
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(STORY_TEXT);
      setIsCopied(true);
    } catch {
      window.prompt("Copia este texto:", STORY_TEXT);
    }
  };

  return (
    <div role="dialog" aria-label="Tu video" className="absolute inset-0 flex flex-col items-center gap-4 bg-black px-6 pt-20 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <video src={clip.url} controls autoPlay loop playsInline className="min-h-0 max-w-full flex-1 rounded-lg" />
      <div className="flex w-full max-w-sm flex-col gap-3">
        {canShare && (
          <button type="button" onClick={share} className={`${wideButton} bg-white text-black`}>
            <Share2 aria-hidden className="size-5" /> Compartir o guardar
          </button>
        )}
        {!canShare && (
          <a href={clip.url} download={clip.file.name} className={`${wideButton} bg-white text-black`}>
            <Download aria-hidden className="size-5" /> Guardar video
          </a>
        )}
        <div className="rounded-lg bg-white/10 p-4 text-base">
          <p>{BRAND.instagram ? `Al subir tu historia, menciona a @${BRAND.instagram} para que la compartamos.` : "¿Lo subes a tus historias? Lleva este texto."}</p>
          <button type="button" onClick={copy} className="mt-2 flex min-h-12 items-center gap-2 text-left font-semibold underline underline-offset-4">
            <Copy aria-hidden className="size-5 shrink-0" /> {isCopied ? "Texto copiado" : `Copiar “${STORY_TEXT}”`}
          </button>
        </div>
        <button type="button" onClick={onAgain} className={`${wideButton} border border-white/40`}>
          <RotateCcw aria-hidden className="size-5" /> Grabar otro
        </button>
      </div>
    </div>
  );
}
