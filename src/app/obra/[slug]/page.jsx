import { notFound } from 'next/navigation';
import Ficha from '@/components/obra/Ficha';
import { SITE_URL } from '@/config/store';
import { PIECES, dimensionsOf, findPiece, priceOf, sizeLabel } from '@/data/catalog';
import { formatNumber } from '@/lib/utils';

export const dynamicParams = false;
export const generateStaticParams = () => PIECES.map(({ slug }) => ({ slug }));

const cheapest = (piece) => Math.min(...piece.sizes.map((size) => priceOf(piece, size)));

export async function generateMetadata({ params }) {
  const piece = findPiece((await params).slug);
  if (!piece) return {};
  const many = piece.sizes.length > 1;
  const price = `${many ? 'desde ' : ''}$${formatNumber(cheapest(piece))} MXN`;
  const title = `${piece.name}, ${price}`;
  const description = `${piece.description.es} ${many ? `${piece.sizes.length} medidas, se imprime sobre pedido.` : `${sizeLabel(piece)}, pieza única lista para entregar.`}`;
  const url = `/obra/${piece.slug}/`;
  const { width, height } = dimensionsOf(piece);
  // Se declara el tamaño para que WhatsApp arme el cuadro de vista previa a la primera.
  const scale = 1400 / Math.max(width, height);
  const image = { url: piece.image, width: Math.round(width * scale), height: Math.round(height * scale), alt: piece.name };
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: 'website', locale: 'es_MX', siteName: 'NovaFrame', title, description, url, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [piece.image] },
  };
}

function productData(piece) {
  const isStock = piece.type === 'stock';
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: piece.name,
    description: piece.description.es,
    category: piece.category,
    sku: piece.slug,
    image: [piece.image, piece.photo].filter(Boolean).map((src) => `${SITE_URL}${src}`),
    brand: { '@type': 'Brand', name: 'NovaFrame' },
    offers: piece.sizes.map((size) => ({
      '@type': 'Offer',
      name: sizeLabel(piece, size),
      url: `${SITE_URL}/obra/${piece.slug}/`,
      priceCurrency: 'MXN',
      price: priceOf(piece, size),
      availability: `https://schema.org/${isStock ? 'InStock' : 'MadeToOrder'}`,
      ...(isStock && { inventoryLevel: { '@type': 'QuantitativeValue', value: 1 } }),
    })),
  };
}

export default async function ObraPage({ params }) {
  const piece = findPiece((await params).slug);
  if (!piece) notFound();
  return (
    <>
      <script
        type="application/ld+json"
        // "<" escapado para que ningún texto del catálogo pueda cerrar la etiqueta.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productData(piece)).replace(/</g, '\\u003c') }}
      />
      {/* key: al pasar de una obra a otra, medida y pestaña empiezan de nuevo */}
      <Ficha key={piece.slug} slug={piece.slug} />
    </>
  );
}
