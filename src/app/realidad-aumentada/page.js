import ProximaObra from '@/components/ar/ProximaObra';
import RealidadAumentada from '@/components/ar/RealidadAumentada';
import { findPiece } from '@/data/catalog';

const piece = findPiece('matias-bubble-bath');

export const metadata = {
  title: 'Realidad aumentada',
  description: piece
    ? 'Mira a Matías en la Bañera cobrar vida y pruébalo con la cámara de tu teléfono, sin comprar y sin instalar nada.'
    : 'Cuadros que se mueven al apuntarles con la cámara del teléfono. Pide que te avisemos cuando llegue el primero a la tienda.',
};

export default function RealidadAumentadaPage() {
  return piece ? <RealidadAumentada /> : <ProximaObra />;
}
