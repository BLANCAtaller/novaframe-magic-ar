import Redirigir from '@/components/obras/Redirigir';

export const metadata = { robots: { index: false } };

export default function DeploymentHubPage() {
  return <Redirigir to="/carrito/" />;
}
