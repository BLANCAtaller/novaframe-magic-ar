import GiftStory from '@/components/home/GiftStory';
import HomeHero from '@/components/home/HomeHero';
import HowToBuy from '@/components/home/HowToBuy';
import LivingArt from '@/components/home/LivingArt';
import Promises from '@/components/home/Promises';
import ReadyWorks from '@/components/home/ReadyWorks';
import Workshop from '@/components/home/Workshop';
import YourPhoto from '@/components/home/YourPhoto';
import YourSpace from '@/components/home/YourSpace';

export default function Home() {
  return (
    <>
      <HomeHero />
      <ReadyWorks />
      <YourSpace />
      {/* Tu foto va antes: es lo que se puede vender muchas veces; de las obras ya impresas solo hay una. */}
      <YourPhoto />
      <GiftStory />
      <LivingArt />
      <Promises />
      <HowToBuy />
      <Workshop />
    </>
  );
}
