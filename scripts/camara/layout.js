// Página base de la dirección pública, que solo tiene la cámara. La del sitio trae el menú, el
// catálogo y los precios viejos; esos viven en la tienda, que es otro proyecto.
import "./globals.css";

export const metadata = {
  title: "Cámara NovaFrame",
  description: "Apunta la cámara a tu cuadro NovaFrame y mira cómo cobra vida.",
  icons: { icon: "/favicon.svg", apple: "/favicon.svg" },
  metadataBase: new URL("https://novaframe-magic-ar.vercel.app"),
};

export const viewport = { themeColor: "#000000" };

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className="bg-black text-white antialiased">{children}</body>
    </html>
  );
}
