import ArmaRegalo from '@/components/regalos/ArmaRegalo';
import PapelVivo from '@/components/regalos/papel/PapelVivo';
import { shareData } from '@/config/compartir';

const title = 'Regalos: papel que cobra vida e invitaciones';
const description = 'Cuadros, tarjetas e invitaciones con sus nombres que cobran vida con el celular. Para parejas, bodas, XV años, cumpleaños, bebés y graduaciones.';

export const metadata = { title, description, alternates: { canonical: '/regalos/' }, ...shareData({ title, description, url: '/regalos/' }) };

export default function Page() {
  return (
    <>
      <PapelVivo />
      <ArmaRegalo />
    </>
  );
}
