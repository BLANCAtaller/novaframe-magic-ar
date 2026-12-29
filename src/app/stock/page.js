import Redirigir from '@/components/obras/Redirigir';

export const metadata = { robots: { index: false } };

export default function StockPage() {
  return <Redirigir to="/obras/" />;
}
