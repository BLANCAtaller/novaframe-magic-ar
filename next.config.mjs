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
  eslint: {
    ignoreDuringBuilds: true,
  },


  // Permitir trailing slash para compatibilidad con hosting estático
  trailingSlash: true,

  images: {
    // Las imágenes se sirven directamente sin proxy de Next.js.
    // Esto elimina el pipeline /_next/image que fallaba en móvil.
    unoptimized: true,
  },
  webpack: (config, { isServer }) => {
    // MindAR 1.2.5 importa `sRGBEncoding`, que Three.js eliminó. Se le da una versión
    // compatible SOLO a sus archivos: un alias global rompe @react-three/xr.
    config.module.rules.push({
      test: /[\\/]node_modules[\\/]mind-ar[\\/]dist[\\/]/,
      resolve: { alias: { three$: path.resolve(__dirname, 'src/three-compat.js') } },
    });
    if (!isServer) {
      config.resolve.fallback = { ...config.resolve.fallback, fs: false };
    }
    return config;
  },
};

export default nextConfig;
