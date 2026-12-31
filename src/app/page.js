import Compra from '@/components/home/Compra';
import GiftStory from '@/components/home/GiftStory';
import HomeHero from '@/components/home/HomeHero';
import ReadyWorks from '@/components/home/ReadyWorks';
import Workshop from '@/components/home/Workshop';
import YourPhoto from '@/components/home/YourPhoto';
import YourSpace from '@/components/home/YourSpace';
import SeMueve from '@/components/vivo/SeMueve';

export default function Home() {
  return (
    <>
      <HomeHero />
      {/* Lo que nadie más ofrece va primero; sin cámara publicada la sección no aparece. */}
      <SeMueve />
      <ReadyWorks />
      <YourSpace />
      {/* Tu foto va antes: es lo que se puede vender muchas veces; de las obras ya impresas solo hay una. */}
      <YourPhoto />
      <GiftStory />
      <Compra />
      <Workshop />
    </>
  );
}
