import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  // ── STATIC EXPORT ──
  // Genera un build 100% estático (HTML/CSS/JS) que se puede subir
  // a Hostinger, Netlify, Cloudflare Pages o cualquier hosting.
  // Elimina la dependencia del Image Optimization API de Vercel.
  output: 'export',

  // Permitir trailing slash para compatibilidad con hosting estático
  trailingSlash: true,

  images: {
    // Las imágenes se sirven directamente sin proxy de Next.js.
    // Esto elimina el pipeline /_next/image que fallaba en móvil.
    unoptimized: true,
  },
  webpack: (config, { isServer }) => {
    // MindAR 1.2.5 (última versión publicada) importa `sRGBEncoding`, una constante
    // que Three.js eliminó. Le damos una versión compatible SOLO a los archivos de MindAR.
    //
    // Por qué no un alias global: `three` sin `$` también captura las subrutas
    // (`three/src/...`, `three/addons/...`) y rompía @react-three/xr, que las necesita.
    config.module.rules.push({
      test: /[\\/]node_modules[\\/]mind-ar[\\/]dist[\\/]/,
      resolve: {
        alias: { three$: path.resolve(__dirname, 'src/three-compat.js') },
      },
    });

    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
      };
    }
    return config;
  },
};

export default nextConfig;
