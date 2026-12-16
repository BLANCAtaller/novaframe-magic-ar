'use client';
import dynamic from 'next/dynamic';

const MatiasGame = dynamic(() => import('@/components/MatiasGame'), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-screen items-center justify-center bg-black font-mono text-xl text-yellow-400">
      Cargando a Matías...
    </div>
  ),
});

export default function JuegoMatiasPage() {
  return (
    <>
      {/*
        El botón flotante de WhatsApp vive fijo en la esquina inferior derecha
        con z-[100]: justo donde cae el pulgar al jugar en el móvil, y se abría
        WhatsApp a media partida. Aquí estorba, así que se esconde solo en esta
        ruta.
      */}
      <style>{`
        .whatsapp-fab { display: none !important; }
        /* El cursor dibujado a mano tapa a Matías y las cartas; sobre el canvas
           queremos la cruz de puntería, no un anillo flotante. */
        .cursor-ring, .cursor-dot { display: none !important; }
        body { overscroll-behavior-y: contain; }
      `}</style>
      <MatiasGame />
    </>
  );
}
