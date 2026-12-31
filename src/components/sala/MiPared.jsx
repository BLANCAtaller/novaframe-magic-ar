'use client';

import { useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { cropOf, cropToUrl, openPhoto } from '@/components/obras/foto';
import { useT } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';
import RoomPicker from './RoomPicker';
import { fitsInRoom, getRoom } from './rooms';

const FOCUS = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white';

// La pared ya medida vive aquí mientras la pestaña esté abierta: se mide una vez y sirve
// en todas las fichas y en Arma tu pared. No se guarda ni se sube: es una foto de su casa.
let saved = { photo: null, wall: null };

/** El botón para verla queda debajo de la foto: en teléfono, sin esto, el resultado aparece
 *  fuera de la pantalla. Espera un cuadro a que el ajuste se cierre. */
export function showResult(ref) {
  requestAnimationFrame(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.scrollIntoView({ block: 'start' });
  });
}

/** Foto de la pared del cliente y su escala. `wall` es una sala como las de rooms.js. */
export function useMiPared() {
  const [{ photo, wall }, setState] = useState(saved);
  const [adjusting, setAdjusting] = useState(false);
  const [opening, setOpening] = useState(false);
  const keep = (next) => { saved = next; setState(next); };

  /** Devuelve false si el navegador no pudo leer la foto. */
  const open = async (file) => {
    setOpening(true);
    try {
      const opened = await openPhoto(file);
      // De una foto vertical interesa la parte alta: abajo casi siempre salen muebles.
      const square = await cropToUrl(opened, cropOf(opened, { width: 1, height: 1 }, { x: 0.5, y: 0.35, zoom: 1 }));
      URL.revokeObjectURL(opened.url);
      if (!square) return false;
      if (saved.photo) URL.revokeObjectURL(saved.photo);
      keep({ photo: square, wall: null });
      setAdjusting(true);
      return true;
    } catch {
      return false;
    } finally {
      setOpening(false);
    }
  };

  const save = (next) => { keep({ photo, wall: next }); setAdjusting(false); };

  return { photo, wall, adjusting, setAdjusting, opening, open, save };
}

/** `active`: la sala que se ve ahora es la del cliente. */
export function MiParedBotones({ pared, active, label, onFile, onBack }) {
  const t = useT();
  const input = useRef(null);
  const { photo, wall, adjusting, setAdjusting, opening } = pared;
  const rescale = active || !wall;

  return (
    <div className="flex flex-wrap gap-2">
      <input
        ref={input} type="file" accept="image/*" className="hidden"
        onChange={(e) => { const [file] = e.target.files; e.target.value = ''; if (file) onFile(file); }}
      />
      <button type="button" onClick={() => input.current.click()} disabled={opening} className={cn('inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-neon-blue px-4 text-base font-bold text-neon-blue transition-colors hover:bg-neon-blue hover:text-black sm:flex-none', FOCUS)}>
        <Camera size={20} aria-hidden="true" />
        {opening ? t('Abriendo tu foto…', 'Opening your photo…') : photo ? t('Cambiar mi pared', 'Change my wall') : label}
      </button>
      {photo && !adjusting && (
        <button type="button" onClick={() => (rescale ? setAdjusting(true) : onBack())} className={cn('inline-flex min-h-[52px] flex-1 items-center justify-center rounded-2xl border-2 border-white/30 px-4 text-base font-bold transition-colors hover:border-white sm:flex-none', FOCUS)}>
          {rescale ? t('Ajustar la escala', 'Adjust the scale') : t('Volver a mi pared', 'Back to my wall')}
        </button>
      )}
    </div>
  );
}

/** Elegir sala o la pared propia para una sola obra: lo usan la ficha y Tu foto. */
export function useSala() {
  const pared = useMiPared();
  // Quien ya midió su pared en otra obra ve esta ahí mismo.
  const [room, setRoom] = useState(pared.wall ? 'mia' : 'sala');
  const [failed, setFailed] = useState(false);
  const stage = useRef(null);
  const mine = room === 'mia' ? pared.wall : null;

  return {
    pared, room, failed, stage, mine,
    place: mine ?? getRoom(room),
    openFile: async (file) => {
      const opened = await pared.open(file);
      setFailed(!opened);
      if (opened) setRoom('sala');
    },
    hang: (wall) => { pared.save(wall); setRoom('mia'); showResult(stage); },
    pick: (id) => { pared.setAdjusting(false); setRoom(id); },
  };
}

export function SalaControles({ sala, items }) {
  const t = useT();
  const { pared, room, failed, mine } = sala;
  return (
    <>
      <MiParedBotones
        pared={pared} active={room === 'mia'} onFile={sala.openFile} onBack={() => sala.pick('mia')}
        label={t('Verla en una foto de mi pared', 'See it on a photo of my wall')}
      />
      <p role="status" className="text-base text-white/85 empty:hidden">
        {failed && t('No pudimos abrir esa foto. Prueba con otra en JPG o PNG.', 'We could not open that photo. Try another one in JPG or PNG.')}
        {!failed && mine && items.length === 1 && !fitsInRoom(items, mine) && t('Esta medida es más ancha que el espacio que marcaste.', 'This size is wider than the space you marked.')}
      </p>
      <RoomPicker value={room} onChange={sala.pick} />
    </>
  );
}
