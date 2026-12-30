import ArmaRegalo from '@/components/regalos/ArmaRegalo';
import { shareData } from '@/config/compartir';

const title = 'Regalos: collage con fotos, nombres y su canción';
const description = 'Arma un cuadro con sus fotos, sus nombres y la canción que se abre al escanearlo. Míralo en capas antes de pedirlo.';

export const metadata = { title, description, alternates: { canonical: '/regalos/' }, ...shareData({ title, description, url: '/regalos/' }) };

export default function Page() {
  return <ArmaRegalo />;
}
