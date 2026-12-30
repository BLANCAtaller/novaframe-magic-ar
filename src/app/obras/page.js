import { shareData } from '@/config/compartir';
import Catalogo from '@/components/obras/Catalogo';

const description = 'Cuadros impresos en lona: piezas únicas listas para entregar y obras sobre pedido en la medida que elijas. Mira precios y medidas.';

export const metadata = {
  title: 'Las obras: cuadros en lona',
  description,
  alternates: { canonical: '/obras/' },
  ...shareData({ title: 'Las obras de NovaFrame', description, url: '/obras/' }),
};

export default function ObrasPage() {
  return <Catalogo />;
}
