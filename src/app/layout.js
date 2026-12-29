import { Geist, Space_Grotesk } from 'next/font/google';
import './globals.css';
import { SITE_URL } from '@/config/store';
import { CartProvider } from '@/contexts/CartContext';
import { DeploymentProvider } from '@/contexts/DeploymentContext';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { TerminalProvider } from '@/contexts/TerminalContext';
import CartDrawer from '@/components/carrito/CartDrawer';
import CustomCursor from '@/components/CustomCursor';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import ParticleBackground from '@/components/ParticleBackground';
import WhatsAppFAB from '@/components/WhatsAppFAB';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });

// Solo la usan los títulos de la experiencia de cámara: no se adelanta en toda la tienda.
const spaceGrotesk = Space_Grotesk({ variable: '--font-space-grotesk', subsets: ['latin'], preload: false });

const title = 'NovaFrame — Cuadros en lona impresa';
const description = 'Cuadros impresos en lona: piezas listas, tu foto en la medida que elijas y uno que cobra vida con la cámara del teléfono. Entrega en Chihuahua.';
const shareImage = { url: '/images/branding/compartir.jpg', width: 1200, height: 630, alt: 'Tres cuadros de NovaFrame junto al logo del cubo' };

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: '%s — NovaFrame' },
  description,
  openGraph: { type: 'website', locale: 'es_MX', siteName: 'NovaFrame', title, description, images: [shareImage] },
  twitter: { card: 'summary_large_image', title, description, images: [shareImage] },
  icons: {
    icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }],
    apple: '/images/branding/icono-180.png',
  },
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'NovaFrame', statusBarStyle: 'black-translucent' },
};

export const viewport = { themeColor: '#000000', colorScheme: 'dark' };

export default function RootLayout({ children }) {
  return (
    <html
      lang="es-MX"
      suppressHydrationWarning
      className={`${geistSans.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      {/* `clip` y no `hidden`: con `hidden` dejarían de funcionar las barras fijas dentro de la página. */}
      <body suppressHydrationWarning className="flex min-h-full flex-col overflow-x-clip bg-black text-white selection:bg-neon-pink selection:text-black">
        <LanguageProvider>
          <CartProvider>
            {/* Los usan las páginas anteriores mientras se terminan de reemplazar. */}
            <DeploymentProvider>
              <TerminalProvider>
                <Navbar />
                <ParticleBackground />
                {/* Cuadrícula de la marca, casi invisible. */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none fixed inset-0 z-[1] bg-[linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] bg-[size:100px_100px] opacity-[0.03]"
                />
                <main id="contenido" tabIndex={-1} className="relative z-10 grow pt-16 outline-none xl:pt-20">
                  {children}
                </main>
                <Footer />
                <WhatsAppFAB />
                <CartDrawer />
                <CustomCursor />
              </TerminalProvider>
            </DeploymentProvider>
          </CartProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
