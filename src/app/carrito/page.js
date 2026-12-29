import CartPage from '@/components/carrito/CartPage';

export const metadata = {
  title: 'Tu carrito | NovaFrame',
  description: 'Revisa tus cuadros y manda tu pedido por WhatsApp.',
  robots: { index: false, follow: true },
};

export default function Page() {
  return <CartPage />;
}
