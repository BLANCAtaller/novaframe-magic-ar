# Bitácora de la tienda

Para retomar el ciclo de mejoras sin repetir trabajo. Reglas y archivos: `superpowers/plans/2026-12-29-tienda-mejora-completa.md`.

## Ciclo 1 (28-dic-2026)
- Hecho: portada, obras, ficha, sala 3D, arma tu pared, tu foto, carrito, pedido por WhatsApp, realidad aumentada y ayuda.
- Medido en Chromium con el sitio compilado, a 360, 820 y 1440 px, 10 páginas: 0 scroll horizontal, 0 textos menores de 14 px, 0 toques menores de 44 px, 0 imágenes rotas, 0 errores. JavaScript inicial de la portada: 439 → 127 kB.
- Compra completa con WhatsApp interceptado en los tres tamaños. 50 pruebas pasan.
- Un error de hidratación (React 418) salió una vez y no se repitió en 1,680 cargas. Vigilar.

## Ciclo 2 (28-dic-2026)
- Las obras elegidas en la sala del inicio pasan a `/arma-tu-pared/`.
- Revisión automática de accesibilidad (axe) en 8 páginas, ES a 390 px y EN a 1440 px: solo salía el botón de WhatsApp fuera de una región; corregido.
- Los nombres de las obras no se traducen: son títulos y deben coincidir con el pedido que recibe Jesus.

## Ciclo 3 (28-dic-2026)
- «Arma tu pared» acepta una foto de la pared del cliente (`sala/escala.js`, `sala/AjustePared.jsx`): dos líneas sobre algo medido dan la escala. La foto no sale del dispositivo. Sirve también en 3D.
- La obra viaja de su tarjeta a la ficha (`obras/vuelo.js`, View Transitions); si el navegador no puede, el enlace abre normal.
- 53 pruebas pasan; compra completa y auditoría de 10 páginas repetidas en tres tamaños, sin errores.

## Ciclo 4 (29-dic-2026)
- Precios de la Lista aprobada el 28-dic-2026: cambiaron los 16.
- Piezas, medidas, precio y existencia salen de `src/data/catalogo-publico.js`, que genera `scripts/actualizar-catalogo.mjs` desde un JSON con solo datos públicos. Si trae otro campo, no actualiza nada.

## Ciclo 5 (29-dic-2026)
- La foto de la pared del cliente también sirve en la ficha (`sala/MiPared.jsx`). Se mide una vez y vale para todas las obras mientras la pestaña siga abierta.
- Al terminar de medir, la página sube al resultado: en teléfono quedaba fuera de la pantalla.

- El primer catálogo del taller ya alimenta la tienda: 6 piezas y 16 precios, iguales a los que había.

## Ciclo 6 (29-dic-2026)
- Botón para compartir cada obra e imágenes nuevas para el enlace (`scripts/imagenes-compartir.py`).
- `scripts/limpiar-salida.mjs` corre tras compilar y deja fuera de lo publicado las imágenes de piezas de solo bazar (antes se abrían con su dirección). La salida bajó de 76 a 33 MB. No borra nada del repositorio. El panel viejo de AR en /admin pierde sus miniaturas.

## Ciclo 7 (29-dic-2026)
- «Tu foto» se ve en las tres salas y en la pared del cliente (`useSala` y `SalaControles`, compartidos con la ficha).
- Compra completa solo con teclado, del catálogo a WhatsApp, en 360 y 1440. Un título de primer nivel por página y sin saltos. No se probó con un lector de pantalla real.

## Ciclo 8 (29-dic-2026)
- Velocidad en teléfono simulado (Chromium, 390 px, procesador 4 veces más lento, 1.6 Mb/s, archivos con brotli): la obra principal aparece en 1.2 s en la portada (antes 3.2) y 1.1 s en la ficha (antes 3.2). La miniatura se precarga y cubre el hueco mientras llega la imagen completa.
- Quedan más lentas: realidad aumentada 2.3 s, carrito 2.1 s, arma tu pared 1.9 s.

## Matías en pausa (29-dic-2026)
- La firma de los azulejos no es de Jesus. `PAUSED_PIECES` en `src/config/store.js` lo saca de la tienda, de la cámara y de `out/`; los archivos siguen en el repositorio. Para reactivarlo basta quitarlo de esa lista.
- La pestaña de realidad aumentada queda explicando qué es y con aviso por WhatsApp, porque ninguna otra pieza de la web la tiene.
- Instagram en el pie de página: @novaframe.art.

## Antes de publicar
- Matías: la imagen trae una firma en los azulejos (arriba a la derecha) y la estrella de IA (abajo a la derecha). Falta que Jesus confirme de quién es la firma.

## Sin probar
Teléfono real, Safari, HEIC, abrir la app de WhatsApp, guardado real en Firestore, cámara apuntando a un cuadro impreso.

## Siguientes mejoras
- Recorrido con un lector de pantalla real (VoiceOver o TalkBack).
- 41 componentes viejos sin uso en `src/components`: borrarlos solo con el sí de Jesus.
- Fotos sin plástico de Astronauta Espacial y Nubes Rosas (las debe tomar Jesus).
