import { shareData } from '@/config/compartir';
import TuFoto from '@/components/obras/TuFoto';

const description = 'Elige una foto, acomódala y mírala en la medida que quieras antes de pedir tu cuadro impreso en lona. Tu foto no se sube.';

export const metadata = {
  title: 'Tu foto en un cuadro',
  description,
  alternates: { canonical: '/tu-foto/' },
  ...shareData({ title: 'Tu foto en un cuadro — NovaFrame', description, url: '/tu-foto/' }),
};

export default function TuFotoPage() {
  return <TuFoto />;
}
