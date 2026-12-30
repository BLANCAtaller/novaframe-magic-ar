import { shareData } from '@/config/compartir';
import ArmaTuPared from '@/components/sala/ArmaTuPared';

const description = 'Elige hasta tres cuadros, míralos juntos a escala en una sala, cambia el orden y agrégalos al carrito.';

export const metadata = {
  title: 'Arma tu pared',
  description,
  alternates: { canonical: '/arma-tu-pared/' },
  ...shareData({ title: 'Arma tu pared en NovaFrame', description, url: '/arma-tu-pared/' }),
};

export default function ArmaTuParedPage() {
  return <ArmaTuPared />;
}
