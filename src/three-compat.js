// Puente entre MindAR 1.2.5 y las versiones actuales de Three.js.
// next.config.mjs entrega este archivo únicamente a los módulos de MindAR;
// el resto del sitio importa el Three.js real.
export * from 'three';

// Three.js retiró esta constante. MindAR solo la asigna a `renderer.outputEncoding`,
// propiedad que Three.js ya ignora, así que basta con que exista. El color correcto
// lo da `renderer.outputColorSpace`, que ya es sRGB por defecto.
export const sRGBEncoding = 3001;
