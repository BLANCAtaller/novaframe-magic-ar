import HomeHero from '@/components/home/HomeHero';
import HowToBuy from '@/components/home/HowToBuy';
import LivingArt from '@/components/home/LivingArt';
import ReadyWorks from '@/components/home/ReadyWorks';
import YourPhoto from '@/components/home/YourPhoto';
import YourSpace from '@/components/home/YourSpace';

export default function Home() {
  return (
    <>
      <HomeHero />
      <ReadyWorks />
      <YourSpace />
      {/* Tu foto va antes: es lo que se puede vender muchas veces; las obras listas son únicas. */}
      <YourPhoto />
      <LivingArt />
      <HowToBuy />
    </>
  );
}
