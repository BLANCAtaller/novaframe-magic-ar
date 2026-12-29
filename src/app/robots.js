import { SITE_URL } from '@/config/store';

export const dynamic = 'force-static';

export default function robots() {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/compile', '/laboratorio', '/magic'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
