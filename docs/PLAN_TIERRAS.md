# Plan: Las Tierras de Villa Pug

Pedido del autor: más mundos abiertos con misiones e historias propias, un
minijuego de combinar tres, galletas como dinero, personalizar a Matías, mejor
arte y sonidos de lugar, aliados del bosque (lobo, oso) y un demonio espeluznante
del que solo se puede huir.

## Las tierras (además del pueblo)

| Clave | Nombre | Carácter | Vecinos |
|---|---|---|---|
| `hondo` | Bosque Hondo | Bosque enorme y viejo, luz verde entre rayos dorados, río, cuevas, casa del búho | lobo **Bruma**, oso **Don Roble**, búho **Doña Vela** |
| `costa` | Costa Caracola | Playa de mediodía, mar turquesa, faro, muelle, barco encallado, manglar | tortuga **Capitana Concha**, pelícano **Pelayo**, ajolote **Xochi** |
| `medianoche` | Valle de Medianoche | Noche de luna, neblina, cempasúchil que brilla, panteón de fiesta, ofrendas con velas | xoloitzcuintle **Izel**, gata calaca **Doña Cempa** |

**El Descosido** vive en el Valle de Medianoche: muñeco altísimo y flaco, hecho de
retazos negros mal cosidos, hilos sueltos que arrastra, cara de trapo pálido con
ojos de botón (uno le cuelga) y una sonrisa cosida de oreja a oreja. No se le
puede pegar. Corre más que Matías; solo se escapa llegando a la luz de una
ofrenda. Da miedo de verdad, sin sangre.

## Reglas para todos los módulos

- Todo dentro de `src/components/villa/`, en JS sin dependencias; solo `three`
  (nada de `three/addons`). Todo se hace con código: cero archivos descargados.
- `scripts/armar-artifact.mjs` aplana los módulos en UN ámbito: ningún nombre de
  nivel superior (const, let, function, class) puede repetirse entre archivos.
  Usa nombres con apellido propio de tu módulo. Los `import` van al inicio, con
  la forma `import … from '…';`, y sin alias (`as`). Nada de re-exportar.
- La simulación no dibuja y la escena no decide.
- Comentarios y textos en español de México, con acentos. Lenguaje sencillo.
- Personajes: miran a +z, pies en y=0, un pug mide ~1.25 de alto a escala 1.
  Se arman con `esculpir`/`cortarTela` (escultura.js) y `pieza`/`toon`/`GEO`
  (modelos.js), terminan en `compactar(...)` y traen `userData.partes`.
- Colores: el púrpura es SOLO del hechizo y los jefes.
- Diseños originales: no imitar personajes de otros juegos o películas.
- Respetar «Movimiento reducido» (calma): sin sacudidas ni destellos fuertes.
- Presupuesto en teléfono: cada tierra ≤ 0.9 M de triángulos por cuadro con sombras.

## Contrato del arte de cada tierra (`arte-hondo.js`, `arte-costa.js`, `arte-medianoche.js`)

`montarX(mapa)` recibe la tierra de `tierras.js` (usa `mapa.decor`, `caminos`,
`zonas`, `rio`, `orilla`, `muelle`, `luces`, `lado`) y devuelve:

- `raiz`: THREE.Group con piso, agua, plantas, construcciones y horizonte.
- `luz`: `{ aire, cielo, suelo, ambiente, sol, solFuerza, solDir: [x,y,z], borde, bordeFuerza, neblina: [cerca, lejos] }`.
- `avanzar(dt, t, ctx)`: animación. `ctx = { x, z, heroe, zona, brillo, polvo, calma, mision, fin, encendida(id) }`.
  `brillo`/`polvo` son los emisores de partículas (`emitir(x, y, z, { n, vel, vy, vida, tam, colores, gravedad, … })`).
- `recortar(x, z, medio)`: deja solo las plantas instanciadas cercanas.
- `soltar()`: libera geometrías, materiales y texturas propias.

`pintarMapaX(c, w, mapa)`: mapa bonito visto desde arriba en un canvas de w×w;
cubre un cuadrado de lado `(mapa.lado.x + 8) * 2` centrado en el origen.

Las piezas `tipo: 'choque'` son invisibles. No se mueven piezas ni choques: la
simulación ya las usa. `x` a la derecha, `z` hacia la cámara.
