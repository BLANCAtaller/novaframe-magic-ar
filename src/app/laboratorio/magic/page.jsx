import Redirigir from '@/components/obras/Redirigir';

export const metadata = { robots: { index: false } };

export default function MagicLabPage() {
  return <Redirigir to="/tu-foto/" />;
}
