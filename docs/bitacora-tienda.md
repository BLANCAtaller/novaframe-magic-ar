# Bitácora de la tienda

Para retomar el ciclo de mejoras sin repetir trabajo. Reglas y archivos: `superpowers/plans/2026-12-29-tienda-mejora-completa.md`.

## Ciclo 1 (28-dic-2026)
- Hecho: portada, obras, ficha, sala 3D, arma tu pared, tu foto, carrito, pedido por WhatsApp, realidad aumentada y ayuda.
- Medido en Chromium con el sitio compilado, a 360, 820 y 1440 px, 10 páginas: 0 scroll horizontal, 0 textos menores de 14 px, 0 toques menores de 44 px, 0 imágenes rotas, 0 errores. JavaScript inicial de la portada: 439 → 127 kB.
- Compra completa con WhatsApp interceptado en los tres tamaños. 50 pruebas pasan.
- Un error de hidratación (React 418) salió una vez y no se repitió en 1,680 cargas. Vigilar.

## Sin probar
Teléfono real, Safari, HEIC, abrir la app de WhatsApp, guardado real en Firestore, cámara apuntando a un cuadro impreso.

## Siguientes mejoras
- Nombres de obras en inglés.
- Pasar las obras elegidas en la sala del inicio a `/arma-tu-pared/?obras=`.
- Pasada de accesibilidad con teclado y lector en toda la tienda.
- 41 componentes viejos sin uso en `src/components`: borrarlos solo con el sí de Jesus.
- Fotos sin plástico de Astronauta Espacial y Nubes Rosas (las debe tomar Jesus).
