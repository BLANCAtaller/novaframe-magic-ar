import { SITE_URL } from '@/config/store';
import { PIECES } from '@/data/catalog';

export const dynamic = 'force-static';

const PAGES = ['/', '/obras/', '/arma-tu-pared/', '/realidad-aumentada/', '/tu-foto/', '/regalos/', '/support/', '/privacidad/'];

export default function sitemap() {
  return [...PAGES, ...PIECES.map((piece) => `/obra/${piece.slug}/`)].map((path) => ({ url: `${SITE_URL}${path}` }));
}
