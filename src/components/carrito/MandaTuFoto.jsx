'use client';

import { Download, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useT } from '@/contexts/LanguageContext';
import { readPhoto } from '@/lib/mis-fotos';
import { cn } from '@/lib/utils';
import { FOCUS } from './CartLines';

const button = cn('flex min-h-14 items-center justify-center gap-3 rounded-2xl border border-white/60 px-6 text-center text-lg font-bold transition-colors hover:border-neon-blue hover:text-neon-blue', FOCUS);

function download(file) {
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement('a'), { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000); // a que el navegador termine de guardarla
}

/** La foto ya acomodada y con su estilo, lista para el chat. Si no está guardada, queda la indicación de mandarla. */
export default function MandaTuFoto({ items }) {
  const t = useT();
  const ids = items.map((l) => l.photo).filter(Boolean).join();
  const [files, setFiles] = useState([]);
  // Compartir exige que el archivo esté listo en el momento del toque: por eso se leen antes.
  useEffect(() => {
    let current = true;
    Promise.all(ids.split(',').filter(Boolean).map(readPhoto)).then((found) => {
      if (current) setFiles(found.filter(Boolean).map(({ file, name }) => new File([file], name, { type: 'image/jpeg' })));
    });
    return () => { current = false; };
  }, [ids]);

  const many = items.length > 1;
  const canShare = files.length > 0 && Boolean(navigator.canShare?.({ files }));
  const share = () => navigator.share({ files }).catch(() => {}); // cerrar el menú no es un error

  return (
    <div className="mt-6 max-w-xl border-l-4 border-neon-blue pl-5">
      <p className="text-xl font-bold leading-relaxed">
        {many ? t('Después manda tus fotos en ese mismo chat.', 'Then send your photos in that same chat.') : t('Después manda tu foto en ese mismo chat.', 'Then send your photo in that same chat.')}
      </p>
      {files.length > 0 && (
        <>
          <p className="mt-2 text-base leading-relaxed text-white/85">
            {t('Ya la preparamos como la dejaste: con su recorte, su estilo y tamaño para imprimir. Si WhatsApp te deja, mándala como documento para que no pierda calidad.', 'We prepared it just as you left it: cropped, styled and sized for printing. If WhatsApp lets you, send it as a document so it keeps its quality.')}
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            {canShare && <button type="button" onClick={share} className={button}><Share2 size={22} aria-hidden="true" />{many ? t('Compartir mis fotos', 'Share my photos') : t('Compartir mi foto', 'Share my photo')}</button>}
            <button type="button" onClick={() => files.forEach(download)} className={button}><Download size={22} aria-hidden="true" />{t('Guardarla', 'Save it')}</button>
          </div>
        </>
      )}
    </div>
  );
}
