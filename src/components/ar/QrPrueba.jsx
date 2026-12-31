'use client';

import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { AR_PATH } from '@/config/store';
import { useT } from '@/contexts/LanguageContext';

/** QR hacia la cámara en esta misma página, sea la publicada o una vista previa. */
export default function QrPrueba() {
  const t = useT();
  const [url, setUrl] = useState('');
  useEffect(() => setUrl(`${window.location.origin}${AR_PATH}`), []);

  return (
    <div className="size-56 rounded-2xl bg-white p-4">
      {url && (
        <QRCodeSVG
          value={url}
          level="M"
          title={t('Código QR para abrir la cámara de realidad aumentada en tu teléfono', 'QR code that opens the augmented reality camera on your phone')}
          className="size-full"
        />
      )}
    </div>
  );
}
