# Plan: un solo viaje (unir el cuento y los mundos abiertos)

**Estado:** aprobado por el autor el 26 de diciembre de 2026 ("adelante, me gusta tu plan"). Nada programado todavía.
**Punto de partida:** rama `claude/matias-pug-tower-defense-7c305e`, commit `fedc730`.
**Lee antes:** `docs/JUEGO_MATIAS.md` (todo el juego) y `docs/HISTORIA_CAPITULO_1.md` (el cuento del autor).

## 1. Qué pidió el autor

> "el juego de modo historia y las cosas que creaste de Villa Pug y el mundo abierto no están conectados […] la idea es
> que todo esté conectado: llegar a las partes de la historia del cuento a través del mundo abierto […] explorar el
> pueblo y los mundos abiertos que ya tienes creados para llegar a las partes del cuento que ya tienes hechas."

## 2. Cómo está hoy

- La portada tiene dos botones: `data-jugar` (los 7 mundos seguidos, sin pisar el pueblo) y `data-explorar` (el pueblo). Están en `interfaz.js`.
- El pueblo sí llega a los 7 mundos: `PORTALES_ALDEA` y las misiones `exp1`…`exp7` en `aldea.js`. Todos los portales están en el pueblo.
- Las tres tierras (`tierras.js`) son historias aparte, con su propio avance. Se entra por `PASAJES_PUEBLO`.
- Contradicciones: el cuento los deja perdidos lejos de casa del 3:50 al 6:47, pero el juego los regresa al pueblo entre
  capítulos. Y en Bosque Hondo se busca a la Abuelita *después* de haberla rescatado.

## 3. El viaje

| # | Tierra | Qué se hace caminando | Capítulo de combate | Cómo se sale |
|---|---|---|---|---|
| 1 | Villa Pug | Banca vacía, ovillos, callejón, huellas (`bienvenida`, `ovillos`, `callejon`, `huellas`) | 1. La Banca de la Abuelita | El hilo púrpura entra al bosque: se abre el arco |
| 2 | Bosque Hondo | Buscar a la Abuelita: Doña Vela, pantuflas, la manada de Bruma, Don Roble | 2. El Bosque de los Susurros y 3. La Cabaña de Lana | La rescatan; la bruja huye como cuervo y los manda lejos |
| 3 | Valle de Medianoche | Perdidos y sin Topper: Izel, encender ofrendas, huir de El Descosido | 4. El Bosque Lejano | Encuentran a Topper; Izel les habla del faro |
| 4 | Costa Caracola | Devolverle la luz al faro (caracolas, perlas) | — | La luz del faro señala la cabaña |
| 5 | Bosque Hondo, otra vez | Cabaña cerrada con raíces; reunir hongos y bellotas (`hongos`, `ingredientes`) | 5. La Puerta de Raíces y 6. El Caldero | Tejen el portal a casa |
| 6 | Villa Pug | Fiesta y sospecha (`sospecha`, `cristal`) | 7. La Jaula del Espejo | Fin del Capítulo 1 |

El valle, la costa, sus vecinos y El Descosido son inventos del juego: se pueden mover. Lo que dice el cuento, no.
En el capítulo 7 los verdaderos Matías, Chopper y Topper están presos en la bodega de la cabaña, lejos del pueblo.
El jugador acompaña la sospecha de la Abuelita en el pueblo y de ahí pasa a jugar con los presos.

## 4. Decisiones

**Aprobadas con el plan**
- Un solo botón de historia. Los capítulos se alcanzan caminando.
- Cada portal vive en la tierra que le toca.
- Se reutilizan las misiones que ya existen: 2 o 3 obligatorias por tierra y las demás opcionales. No inflar la historia.
- Los videos del autor siguen saliendo al terminar cada capítulo.
- Se conservan nivel, árbol, ropa, galletas, botones y videos. Se puede empezar el viaje nuevo o repetir capítulos desde el diario.

**Propuestas que el autor vio y no objetó (confirmar solo si algo las complica)**
- Desde que la bruja los manda lejos hasta tejer el portal **no se puede volver al pueblo**. Un carrito lleva la tienda y La Canasta.
- El orden valle → costa → bosque.

**Por decidir con el autor**
- El pasado de la bruja (tejía con la Abuelita; su estambre era hermoso pero no calentaba). Ya hay pistas en el juego y nunca contestó.
- Si el capítulo 7 en Aventura es demasiado difícil. El bot casi nunca lo terminó.

## 5. Cómo hacerlo

**Una sola fuente de verdad.** Un módulo nuevo, `viaje.js`, solo con datos y reglas (sin dibujo): la lista ordenada de pasos.
Cada paso tiene `clave` (texto, no número), `tierra`, `tipo` (`mision` o `capitulo`) y su referencia. De ahí salen el
objetivo en pantalla, qué portales y arcos están abiertos, quién está presente y qué sigue. `aldea.js` y `motor.js` le
preguntan a `viaje.js` en vez de calcularlo cada uno con `P.mision > N`.

Hay que agregarlo a `ORDEN` en `scripts/armar-artifact.mjs`, y sus nombres no pueden repetirse en otros módulos.

**Puntos del código que cambian**

| Dónde | Qué |
|---|---|
| `aldea.js` | `PORTALES_ALDEA`, `INDICE_EXP`, `rescatado`, `portalAbierto`, `pasajeAbierto`, `presente`; las misiones `exp*` dejan de ser solo del pueblo |
| `tierras.js` | Portales de los capítulos 2, 3, 5 y 6 en Bosque Hondo y del 4 en el valle; diálogos y presencia de la Abuelita; condición de cada arco |
| `motor.js` | `empezar`, `explorar`, `iniciarExpedicion` y el regreso: volver a la tierra de donde se salió, no siempre al pueblo |
| `interfaz.js` | Portada con un botón, diario con todo el viaje, repetir capítulos |
| `aldea-escena.js` y `arte-*.js` | Dibujar portales en las tierras, el carrito, los cambios de Bosque Hondo en la segunda visita |
| `public/villa/mapas` | Volver a hornear los mapas de las tierras que cambien |

**Partidas guardadas.** Clave nueva: `villapug.viaje.v1`. No se borra ni se reordena ninguna `villapug.*` anterior, porque
`villapug.aldea.v1` y `villapug.tierra.*.v1` guardan la misión **por número**. Al entrar por primera vez:
- Partida nueva: el viaje empieza en el paso 1.
- Partida a medias: se calcula el paso a partir de los capítulos terminados. Nadie repite un capítulo ganado ni queda encerrado.
- Capítulo 1 terminado (es el caso del autor): todo abierto, y un botón para empezar el viaje nuevo conservando lo ganado.

## 6. Etapas

Cada una termina con pruebas, commit, push y el artifact actualizado.

1. **El hilo del viaje.** `viaje.js`, la migración y sus pruebas. Sin cambios visibles.
   *Listo cuando:* las pruebas recorren el viaje entero y cargan una partida nueva, una a medias en cada capítulo y una terminada.
2. **Ida: pueblo → Bosque Hondo.** Portada con un botón, capítulos 1 a 3 en su lugar, la búsqueda de la Abuelita como historia principal.
   *Listo cuando:* se juega de la portada al rescate sin menús. **Pedir al autor que lo juegue antes de seguir.**
3. **Perdidos: valle → costa.** Capítulo 4, sin regreso al pueblo, carrito, faro.
4. **Regreso y final.** Segunda visita al bosque, capítulos 5 a 7, fiesta y cierre.
5. **Pulido.** Diario con el viaje completo, repetir capítulos, mapas horneados, aligerar el pueblo para teléfonos
   (hoy: 1.15 a 1.5 millones de triángulos por vista, medido en pruebas) y documentación.

## 7. Riesgos que hay que probar

- **Quedarse atorado.** Una prueba debe demostrar que desde cualquier paso siempre hay un siguiente objetivo alcanzable.
- **Perder en un capítulo** estando en otra tierra: debe regresar a esa tierra.
- **Recargar la página** en cada paso, también en la zona sin regreso.
- **Dos jugadores** en el mismo teléfono en todo el viaje.
- **Vecinos en dos lugares a la vez** (Abuelita, Topper, Chopper, Darwin, Chuy, Jesús).

## 8. Pruebas que ya existen (`scripts/pruebas/`)

- Sin navegador: `node --test scripts/pruebas/*.test.mjs` (68 pasan) y `node scripts/pruebas/simular.mjs <mundo 0-6> <veces> <dificultad> [jugadores]`.
- Con navegador, primero `node scripts/armar-artifact.mjs --local`: `pueblo.mjs`, `viajar.mjs`, `jugar.mjs`, `relevo.mjs`, `mapa.mjs`, `pantallas.mjs`, `boutique.mjs`, `sonido.mjs` (sola, sin otras a la vez).
- Tamaños: 390x844, 844x390, 820x1180, 1366x768. Las de navegador tardan cerca de un minuto: correr dos a la vez como máximo.
