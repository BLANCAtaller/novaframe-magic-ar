import Camara from '@/components/ar/Camara';
import ProximaObra from '@/components/ar/ProximaObra';
import RealidadAumentada from '@/components/ar/RealidadAumentada';
import { CAMERA } from '@/config/store';
import { findPiece } from '@/data/catalog';

const piece = findPiece('matias-bubble-bath');

export const metadata = {
  title: CAMERA.live ? 'Cámara de realidad aumentada' : 'Realidad aumentada',
  description: CAMERA.live
    ? 'Apunta la cámara de tu teléfono a La noche estrellada, La gran ola o cualquiera de las obras que reconoce y míralas moverse, sin instalar nada.'
    : piece
    ? 'Mira a Matías en la Bañera cobrar vida y pruébalo con la cámara de tu teléfono, sin comprar y sin instalar nada.'
    : 'Cuadros que se mueven al apuntarles con la cámara del teléfono. Pide que te avisemos cuando llegue el primero a la tienda.',
};

export default function RealidadAumentadaPage() {
  if (CAMERA.live) return <Camara />;
  return piece ? <RealidadAumentada /> : <ProximaObra />;
}
