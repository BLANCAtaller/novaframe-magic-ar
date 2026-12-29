import ArmaTuPared from '@/components/sala/ArmaTuPared';

const description = 'Elige hasta tres cuadros, míralos juntos a escala real en una sala, cambia el orden y agrégalos al carrito.';

export const metadata = {
  title: 'Arma tu pared',
  description,
  alternates: { canonical: '/arma-tu-pared/' },
  openGraph: { title: 'Arma tu pared en NovaFrame', description, url: '/arma-tu-pared/', images: ['/images/obras/city-reflection.webp'] },
};

export default function ArmaTuParedPage() {
  return <ArmaTuPared />;
}
