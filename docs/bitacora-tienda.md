# Bitácora de la tienda

Para retomar el ciclo de mejoras sin repetir trabajo. Reglas y archivos: `superpowers/plans/2026-12-29-tienda-mejora-completa.md`.

## 1 de enero de 2027: Regalos, papel que cobra vida

- **Motor.** `src/components/regalos/papel/motor.js` se genera con `node scripts/traer-papel.mjs ruta/muestra.js`; no editarlo a mano. El dibujo y la animación vienen tal cual del muestrario. Luna, Árbol y Universos están aprobados: no cambiarlos.
- **Piezas.** Textos, límites y mensaje de WhatsApp en `src/config/papel.js`. No tienen precio aprobado: se cotizan y no entran al carrito.
- **Código.** Solo estas piezas personalizadas llevan código por pedido; los cuadros normales se ven abriendo la cámara.
- **Collage.** Sigue abajo, en `#collage`, con su compra de siempre.
- Nombres, fotos y videos de clientes nunca van en este repositorio, que es público.
- Sin probar: iPhone real. La cámara todavía no carga videos de clientes.

## 1 de enero de 2027: «Tu foto también es arte»

- **Estilos en el teléfono.** `src/components/obras/arte.js` pinta la foto con la tarjeta gráfica: Pintura, Cómic, Neón, Pop y Blanco y negro. Todo se mide en milésimas del cuadro, para que la pantalla y el archivo de impresión tengan los mismos trazos. Si el equipo no puede, se ofrece por WhatsApp.
- **Tres cuadros.** Cada uno a su precio de lista y cuenta como tres para el envío. El pop no parte la foto: la repite entera en tres colores (`repeatsOf`).
- **Medida recomendada.** `bestSize` (encuadre.js) dice la más grande que la foto aguanta nítida.
- **Pedido.** La foto lista para imprimir se guarda en el dispositivo (`src/lib/mis-fotos.js`, IndexedDB) y se manda con el menú de compartir; en computadora se guarda. Se borra al confirmar el envío. El renglón lleva una clave corta, la misma del archivo.
- **Inicio.** Cuarto real con 3D; mientras no hay foto, el ejemplo es «La joven de la perla» y lo dice.
- Sin probar: compartir el archivo desde un iPhone real.

## 1 de enero de 2027: juegos sin tirones y selector de medidas

- **Tirones en los juegos.** Ya andando iban a 60 cuadros por segundo, pero al abrir un juego, y otra vez en cada cambio de medida, la página se congelaba alrededor de medio segundo: armaba todo de un jalón. `src/components/vivo/porPartes.js` arma una pieza por cuadro, conserva las obras al cambiar de medida y ensaya cada material antes de enseñarlo. Es la misma composición de `juntos.js` del taller: si aquel cambia, hay que traer el cambio.
- **Entrada al 3D.** La foto se queda hasta que la obra está viva, máximo 2.5 segundos.
- **Calidad automática.** `useRitmo` decide con la mediana: unos saltos al armar ya no bajan la nitidez para siempre.
- **Bloques negros en «Ver en grande».** Los brillos sumaban opacidad sobre el lienzo transparente. `clearGlow` (escena.js) los deja sumar solo luz.
- **Medidas.** La fila que se cortaba a un lado ahora es una cuadrícula con precio. Con más de 6 medidas hay botones de más chica y más grande, y la lista completa se abre al tocar el centro.

## Ciclo 1 (28-dic-2026)
- Hecho: portada, obras, ficha, sala 3D, arma tu pared, tu foto, carrito, pedido por WhatsApp, realidad aumentada y ayuda.
- Medido en Chromium con el sitio compilado, a 360, 820 y 1440 px, 10 páginas: 0 scroll horizontal, 0 textos menores de 14 px, 0 toques menores de 44 px, 0 imágenes rotas, 0 errores. JavaScript inicial de la portada: 439 → 127 kB.
- Compra completa con WhatsApp interceptado en los tres tamaños. 50 pruebas pasan.
- Un error de hidratación (React 418) salió una vez y no se repitió en 1,680 cargas. Vigilar. El 31-dic volvió a salir una vez en la prueba general y no se repitió en 72 cargas más.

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
- Falta el sí final de Jesus. Destino: proyecto de Vercel `novaframe` (novaframe-one.vercel.app). Reemplaza el despliegue `dpl_HQoeZWiyfxpL1e43cGEFzx5MFXgp` del 4-may-2026; para regresar se restaura ese.
- Matías no sale: la firma de los azulejos no es de Jesus y se repite con el mismo trazo en las tres versiones.

## Revisión de seguridad (29-dic-2026)
- Sin claves, costos ni márgenes en lo que se publica. La única clave en el historial es la pública de Firebase, que va en cualquier página web.
- Pedidos y solicitudes de ayuda: leerlos sin sesión devuelve 403. Falta confirmar que las reglas publicadas en Firebase son las de `firestore.rules`: `products` responde 200 sin sesión (vacía) y aquí se niega.
- `limpiar-salida.mjs` deja fuera la cámara, el compilador, las API viejas, videos e imágenes de solo bazar. `/magic/` lleva a la página de realidad aumentada. Si la rama del AR se une a esta, hay que quitar `magic`, `ar` e `images/products` de `NOT_STORE`.
- Encabezados de seguridad en `vercel.json`. La cámara queda bloqueada en la tienda (`Permissions-Policy`): cambiarla al traer el AR.
- Dependencias: de 26 avisos a 7; los que quedan son de herramientas de compilación, no llegan al navegador.

## Salas modeladas en 3D (29-dic-2026)

- Causa de que se viera plano: el "3D" era la foto pegada en un muro. Ahora sala, recámara y oficina están modeladas en código (`src/components/sala/habitaciones.js` y `formas.js`), sin descargar modelos ni texturas. La foto de la pared del cliente sigue usando el muro plano.
- Peso extra: unos 10 kB comprimidos, solo al tocar "Ver en 3D". Hasta 74 mallas y 71 mil triángulos. Las sombras se calculan una sola vez.
- Abrir la sala en Chromium sin tarjeta gráfica: de 1.0-2.9 s a 2.7-5.1 s. Falta medir en un iPhone real; si gira lento, baja la nitidez sola.

## Envío y otras medidas (29-dic-2026, sin publicar)

- Envío fuera de la ciudad de Chihuahua: `SHIPPING` en `src/config/store.js`. $180 por pieza, gratis si las obras suman más de $3,000 (con $3,000 exactos se cobra).
- Las obras impresas también se piden en otras medidas de la lista que no recorten demasiado (`sizesToTry` en `src/data/catalog.js`). En el pedido salen como «otra medida, por confirmar».
- Probado en Chromium a 360, 820 y 1440: ficha, carrito, mensaje y sala 3D. Sin probar en iPhone.

## Secciones de la página anterior, rehechas (29-dic-2026, noche)

- Marco y luz LED en cada ficha, «Tu foto» y regalos; se ven en la obra, en la sala y en 3D. Van en el pedido como «por cotizar» y nunca suman al total (`src/config/acabados.js`).
- Envío por código postal (`src/lib/envio.js`), formas de pago y plazo de 1 a 3 días solo para obras ya impresas.
- `/regalos/`: collage en capas con fotos que no salen del teléfono, nombres, fecha, canción con código real y video por cotizar.
- Inicio: regalo en capas, dudas con partículas y Galería 611. Ayuda: dudas frecuentes. `/privacidad/`: aviso con lo que pide el artículo 15 de la ley.
- Contador de visitas de Vercel, sin cookies: necesita activarse en el proyecto y volver a publicar.
- Probado en Chromium a 360, 820, 1280 y 1440 px: sin desbordes ni fallas de accesibilidad de axe; pedido completo hasta el enlace de WhatsApp, sin enviarlo.

## Sin probar
Teléfono real, Safari, HEIC, abrir la app de WhatsApp, guardado real en Firestore, cámara apuntando a un cuadro impreso.

## Siguientes mejoras
- Recorrido con un lector de pantalla real (VoiceOver o TalkBack).
- 41 componentes viejos sin uso en `src/components`: borrarlos solo con el sí de Jesus.
- Fotos sin plástico de Astronauta Espacial y Nubes Rosas (las debe tomar Jesus).

## Redirecciones con diagonal final (29-dic-2026)

En la vista previa ya subida, `/stock` redirigía y `/magic/` daba 404: Vercel compara la
diagonal final. Ahora cada redirección está con y sin ella, y `tests/redirecciones.test.mjs` lo cuida.

## Cuartos realistas y para recorrer (29-dic-2026, tarde)
- Sustituyen a las salas modeladas en el navegador. Se modelan en Blender desde código y la luz se calcula una vez (`scripts/salas3d`): el teléfono solo pega imágenes, por eso puede verse como foto sin pedirle más trabajo.
- Un dedo gira, dos dedos caminan y acercan. Tocar un cuadro deja moverlo y cambiar su medida con precio de lista. Todas las medidas se agregan al carrito; las que no están impresas salen como «por confirmar».
- Cada cuarto pesa alrededor de 1 MB y se descarga solo al tocar «Ver en 3D».
- Frase principal «Un QR para todos tus cuadros», con aviso de que todavía no está disponible.

## Imagen al compartir (29-dic-2026, noche)
- «Tu foto» se compartía sin imagen: Next reemplaza `openGraph` del layout, no lo combina. Ahora toda página usa `shareData` (`src/config/compartir.js`) y una prueba lo cuida. «Las obras» y «Arma tu pared» pasan de una foto vertical en webp a la imagen apaisada en JPG.

## Botón «Cámara» (29-dic-2026, noche)
- Listo y apagado: `CAMERA.live` en `src/config/store.js`. Se cambia a `true` solo cuando https://novaframe-magic-ar.vercel.app/magic/ funcione en vivo. Al encenderlo cambian el menú, el inicio, la pestaña, la ayuda y la ficha de Astronauta Wormhole.
- La pestaña enseña los cinco cuadros que reconoce antes de abrir la cámara, porque las demás obras de la tienda no se mueven.
- Probado encendido a 360, 820 y 1440 px en español e inglés: sin desbordes, sin errores y sin fallas de axe. Sin probar: la cámara misma desde la tienda.
- Subir a esta rama ya no crea despliegues (`git.deploymentEnabled` en `vercel.json`): cada subida gastaba unos 8 de los 100 diarios. La vista previa y la publicación se piden aparte.

## Revisión completa (29-dic-2026, noche), sin publicar
- Con la cámara encendida: icono en la barra del teléfono (desde 360 px), «Cámara» tercera en el menú y primera en «Conocer» al pie, aviso «Se mueve con la cámara» en la tarjeta de Wormhole y los cinco cuadros en el inicio.
- «Tu foto» pasa antes de la cámara en el inicio y dice desde cuánto cuesta. Espera el sí de Jesus.
- Falta para vender más, y depende de Jesus: arte limpio (Geisha, Espacial y City Reflection muestran reflejos o plástico), formas de pago, plazo de entrega, ejemplos reales de «Tu foto», aviso de privacidad (nombre y domicilio) y medir visitas.

## Cámara encendida (29-dic-2026, 21:10)
- Dirección comprobada en línea: /magic/ abre sin sesión; Alicia y Matías dan 404. `CAMERA.live = true`.
- «Tu foto» sube un lugar en el inicio con «Desde $549»: sí de Jesus en la tarjeta (21:11).

## Cinco obras en pausa, clásicos y lista del 30-dic-2026
- En pausa (`PAUSED_PIECES`): Wormhole, Geisha, Espacial, City Reflection y Bubblegum. Nada se borró; sus enlaces viejos llevan a «Las obras» y sus imágenes no se publican.
- Sobre pedido: La noche estrellada y La gran ola, de dominio público. Solo las medidas en que su archivo da 100 puntos por pulgada o más.
- Obras con la lista del 30-dic; «Tu foto» y regalos conservan la del 29 (`PHOTO_PRICE_LIST`).
- Probado en Chromium a 390, 820 y 1440 px: 11 páginas, compra hasta WhatsApp sin enviarla, sala 3D y axe. Sin probar: iPhone real.

## Dos Van Gogh más (sin publicar)
- Noche sobre el Ródano (30x36 a 90x120) y Terraza de café (30x36 y 42x52), sobre pedido y con la lista del 30-dic. La Terraza no llega a 60x80: su archivo baja de 100 puntos por pulgada.
- Probado en Chromium a 390, 820 y 1440 px: 13 páginas, compra hasta WhatsApp sin enviarla, sala 3D y axe.

## 31-dic-2026: primeros cambios de diseño (pedidos por Jesus)

- La portada abre con La noche estrellada en movimiento; debajo, un teléfono que se arrastra sobre el cuadro y enseña la realidad aumentada. Son grabaciones de las animaciones aprobadas (`scripts/grabar-animaciones.cjs`), sin cambiarlas, y solo de las obras que la cámara pública reconoce.
- Nubes Rosas usa la imagen limpia (`scripts/arte-nubes-rosas.py`). Está reconstruida desde la foto: sirve para pantalla, no para imprimir más grande.
- Botones redondeados en toda la tienda. Los cuadros siguen con esquinas rectas, como son.
- «Tu foto» se prueba en una pared clara desde la portada. Entrega, pago y pasos para comprar quedaron en una sola sección.

## 31-dic-2026: obras que se giran en la portada
- La portada usa el motor del taller (`src/lib/magic/taller`, copia sin cambios) en vez de grabaciones: las cinco obras se animan y se giran con el dedo. Se descarga aparte, después de la página. Si el teléfono no puede, se queda la imagen quieta.
- De lado gira la obra; hacia arriba o abajo, la página se desplaza.
- El teléfono que se arrastra ya no se suelta: antes Safari podía tomar el gesto como desplazamiento. Conserva el punto de donde se agarra. El cuadro quieto se ve más claro.

## 31-dic-2026: 32 obras y portada sin repetidas
- Regresan Wormhole, Geisha, Espacial y Bubblegum con arte limpio. City Reflection sigue en pausa: solo hay foto con plástico.
- 20 clásicos de dominio público sobre pedido (`src/data/clasicos.js`), solo en medidas con 100 ppp o más.
- Kronos, Llamada al Cielo y Puerta púrpura solo en 34x56: sus archivos son chicos, imprimir una prueba antes de entregar.
- `src/data/portada.js` reparte las obras por sección para que ninguna se repita; lo cuida `tests/portada.test.mjs`.
- En la portada cada animación tiene su giro máximo (`yaw` en `escena.js`): vistas muy de lado, las figuras que salen del cuadro se deforman.

## 31-dic-2026: secciones debajo de la portada
- «Un solo QR despierta todos tus cuadros»: 6 obras para probar con el teléfono (antes 3). Tres también salen en la portada: solo hay nueve animadas.
- Probada del catálogo: 6 obras (4 en teléfono) y botón a /obras/. En teléfono bajó de 2,856 a unos 1,180 px.

## 31-dic-2026: piezas principales y textos sin QR
- El título de la sección del teléfono ya no habla de un QR: basta abrir la cámara desde la página.
- Por decisión de Jesus entran a la venta Alicia Lego, Matías en la bañera, Mickey Money, Pato Millonario y Mickey Grafiti. Las cuatro primeras son la probada del catálogo en el inicio. Para quitar una: agregar su slug a `PAUSED_PIECES` y publicar; sus imágenes tampoco salen.
- Los archivos de los dos Mickey y de Pato son chicos: solo se vende la pieza ya impresa (`OTHER_SIZES` en `catalog.js`). Alicia también en 34x56; Matías también en 30x36 y 42x52.
- El Matías del inicio es el rosa (pedido de Jesus): sobre pedido en 50x50. Él ya imprimió uno; falta saber la medida y si se vende. El verde, ya impreso, sigue en el catálogo.
- Mona Lisa Gangster solo en 30x36 y sobre pedido: su archivo es chico, imprimir una prueba antes de entregar.

## 31-dic-2026: ver en grande, colecciones y juegos
- `vivo/EnGrande.jsx`: visor a pantalla completa con el motor del taller. Recibe obras o juegos; se abre en Cámara y en Obras. `Obra3D` con `free` y `escena.js` arman también los juegos (`crearJuntos`).
- `data/colecciones.js`: secciones, juegos y su acomodo. Una obra que sale de la tienda se quita sola de su sección y desarma su juego.
- Juego completo: 10% menos (`GAME_DISCOUNT`), calculado en `lib/cart.js`. No toca marco, luz ni envío, y se quita si falta una obra. El envío gratis cuenta el total ya con descuento.
- Alicia necesita su video y también su imagen: de ella salen los colores de las piezas sueltas.
- Las animaciones no se sueltan de memoria mientras three compila: hacía fallar el cambio rápido de obra.
- Plazo sobre pedido: 3 a 5 días (`ORDER_DAYS`). «Tu foto» y regalos siguen sin plazo.
- Chromium de prueba no lee H.264: para ver a Alicia hay que darle una copia WebM.

## 31-dic, «Mídela» en el inicio
- La foto del cuarto ya no se inclina al tocarla en 2D: ese giro era el ángulo raro que vio el dueño.
- Una obra a la vez, seis distintas, y juegos completos. Al entrar en 3D la animación arranca sola, con pausa y sonido apagado.
- `useRitmo` baja la nitidez y deja una sola obra viva si el teléfono va lento. Falta probarlo en un iPhone real.

## 31-dic, medidas, acomodo y botón de realidad aumentada
- Un solo botón apaga y enciende la realidad aumentada en la sala: apagada, la obra queda como cuadro normal.
- Las obras propias (`own` en `catalog.js`) se ofrecen en todas las medidas de la lista que respetan su forma. Las que no son la suya van por confirmar (`needsCheck`) y nunca prometen fecha. No se rehace ningún archivo hasta que alguien pida la medida. `NEVER_SIZES` cuida la firma de los dos Matías.
- La fila de un juego se calcula con las medidas de ese momento y los cuadros nunca se enciman; una prueba recorre todas las combinaciones. Si no cabe en la foto, se avisa y se ofrece el 3D.
- En la computadora del dueño no se veían las animaciones: Windows tenía apagados los efectos de animación y el sitio lo respetaba en todo. Ahora solo se respeta en adornos y transiciones; la obra viva sí corre y se puede pausar.

## 31-dic, cuarto 3D: temas y realismo
- Botón «Decorar» (`sala/Decorar.jsx`): seis temas, y pared, acabado, sillón y luz por separado. Las opciones viven en `sala/cuarto.js` y se guardan en el teléfono.
- Los tres cuartos se modelaron de nuevo en `scripts/salas3d/`. La luz se calcula en cuatro capas (día, focos y dos tiras) que se combinan en el navegador, así que cambiar de tema no descarga otro cuarto.
- La luz de cada tema se ajusta para que el cuadro se vea casi igual de claro en todos: hay una prueba que lo cuida (`tests/cuarto.test.mjs`).
- Probado en Chromium: 3 cuartos x 6 temas girando a seis lados, teléfono, tablet, teclado, versión ligera y compra hasta el carrito. Falta un iPhone real.
- Pendiente menor: de muy cerca, las puertas muestran una línea fina cortada en sus molduras.

## 31-dic, cuartos: el cuadro se quedaba sin cuarto

- Falla: cambiar de medida dentro del 3D volvía a bajar y armar el cuarto completo, porque el efecto que lo carga dependía de una función que cambiaba en cada render. El cuadro quedaba flotando mientras tanto, o para siempre si la carga fallaba.
- Ahora el cuarto se arma una vez, reintenta dos veces si no baja y, si no hay modo, regresa al anterior con un aviso.
- Nuevo: cambiar de cuarto sin salir del 3D. Se conservan obra, medida, tema y animación.
- Si la página abierta es de una versión anterior, ofrece «Actualizar».
- Las plantas se desvanecen cuando la cámara pasa pegada a ellas.

## 31-dic, áreas nuevas: comedor y cafetería
- Dos cuartos más en «Mídela», Mi pared y el 3D, modelados en `scripts/salas3d/areas.py` con las mismas cuatro capas de luz y los seis temas.
- Su foto en 2D sale del propio cuarto 3D, así que la escala es exacta. Pasos para agregar otro: `scripts/salas3d/retrato.md`.
- La cámara ahora también se agacha bajo lámparas y vigas (`hang` en `salaHorneada.js`).
- `.gitignore`: la línea de `certificates` se había pegado con otra y dejó de protegerla. Se corrigió; no se subió ninguna clave.
