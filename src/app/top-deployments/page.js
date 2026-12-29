import Redirigir from '@/components/obras/Redirigir';

export const metadata = { robots: { index: false } };

export default function TopDeploymentsPage() {
  return <Redirigir to="/obras/" />;
}
