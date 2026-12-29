import { redirect } from 'next/navigation';

export const metadata = { robots: { index: false } };

// Dirección anterior de la realidad aumentada; puede seguir guardada o compartida.
export default function ArViewerPage() {
  redirect('/realidad-aumentada/');
}
