# 🐶 Villa Pug: El Hechizo del Estambre Púrpura

Juego de acción cooperativo en 3D, con vista desde arriba como Archero, basado
en el cuento en video **"Villa Pug: Un Cuento Mágico – Capítulo 1"**
(https://www.youtube.com/watch?v=uhutFf_yuTA). Protagonistas: **Matías, el pug
detective**, y **Gio, la gata valiente**. Se juega solo (Gio con IA) o **en
pareja en el mismo teléfono**.

Este documento es el contexto completo del proyecto: historia, mecánicas,
arquitectura, cómo verificarlo y qué sigue. Si retomas el juego, empieza aquí.

---

## 1. Dónde está el juego

| Dónde | Enlace / ruta | Para qué |
|---|---|---|
| **Artifact publicado** | https://claude.ai/artifact/XjR6cHKT6E5AcMedM2erXa | Jugar y compartir sin levantar nada. Es privado: solo lo abre quien tenga acceso. |
| **Página en NovaFrame** | `/juego-matias` | La versión integrada en el sitio Next.js. |

Las dos corren **el mismo código** (`src/components/villa/`). El artifact es un
HTML de un solo archivo **generado** desde el repo:

```bash
node scripts/armar-artifact.mjs           # → artifact/villa-pug.html (three.js desde jsDelivr)
node scripts/armar-artifact.mjs --local   # → artifact/villa-pug.local.html (para probar sin red)
node scripts/probar-juego.mjs movil 60    # lo juega de verdad 60 s y comprueba que va
```

y luego se publica `artifact/villa-pug.html` en **la misma URL** del artifact.

Local: `npm install --ignore-scripts && npm run dev` → http://localhost:3000/juego-matias

---

## 2. La historia (Capítulo 1)

La bruja del estambre púrpura embrujó a los gatos del barrio y secuestró a las
nietas de la Abuelita. Matías y Gio cruzan cinco lugares del cuento,
**liberando** a los gatos hechizados (no se mata a nadie: el estambre se rompe,
el gato recupera su color y se va dando saltitos).

| # | Mundo | Qué pasa | Jefe | Al terminar | Video (s) |
|---|---|---|---|---|---|
| 1 | La Plaza de Villa Pug | La banca de la Abuelita está vacía; hilos por todas partes | Gran Gato Ovillo | Mensaje tejido de la bruja | 0–136 |
| 2 | El Bosque Peligroso | La Abuelita abre el portal con sus agujas | Gran Gato Ovillo | **Rescatan a Mona**, se une | 136–272 |
| 3 | La Cabaña de Raíces | La puerta está sellada con raíces y runas | Gran Gato Ovillo | El cristal mágico late | 272–338 |
| 4 | El Cristal y el Portal | Pugs rígidos que embisten | Gran Gato Ovillo | **Rescatan a Maya**, se une | 338–486 |
| 5 | La Guarida de la Bruja | Juntar las patas en la runa | **La Bruja del Estambre** | Villa Pug a salvo | 486–520 |

Los textos están en `MUNDOS` (`datos.js`). Los segundos del video salieron de
la transcripción con tiempos; **el fragmento de cada mundo se desbloquea al
terminarlo** (botón "▶ Ver esta parte del cuento" en el panel de cierre). El
video se incrusta desde `youtube-nocookie.com` con `start`/`end`; siempre hay un
enlace de respaldo a YouTube por si el navegador o la página bloquean el
reproductor. Mientras suena el video el juego se calla y, al seguir, recupera
el volumen que tenía.

### Personajes

| Personaje | Rol | Modelo (`modelos.js`) |
|---|---|---|
| **Matías** | Jugador 1. Pug detective | `crearPug({ detective: true })`: gorro de cuadros, collar rojo con placa, lupa |
| **Gio** | Jugador 2 o IA. Gata naranja atigrada | `crearGato({ bufanda: '#33c0b0' })`: ojos verdes, pecho blanco, bufanda turquesa |
| **La Abuelita** | Da los regalos (cartas) | `crearPug({ abuelita: true })`: lentes, chal rosa, agujas y ovillo. Aparece en los paneles |
| **Mona** | Nieta, se rescata en el mundo 2 | Cachorra pug color miel con moño rosa. Ayuda disparando corazones |
| **Maya** | Nieta, se rescata en el mundo 4 | Cachorra pug negra con moño amarillo. Ayuda disparando corazones |
| Gatos hechizados | Enemigos | Pelo gris lila, ojos púrpura brillantes, estambre enredado y aura en el piso |
| Gran Gato Ovillo | Jefe de los mundos 1–4 | Gato envuelto en estambre, con corona |
| La Bruja del Estambre | Jefe final | Túnica, sombrero doblado y tres ovillos que orbitan |

> **Pendiente de confirmar con el dueño:** los colores reales de Mona y Maya
> (se pusieron miel y negro), y si "Abuela Mona" del video es la Abuelita.

---

## 3. Cómo se juega

- **Mover:** arrastrar el dedo (joystick flotante) o teclado.
- **Disparar:** automático, **solo cuando estás quieto** (la regla de Archero).
  Apunta al gato más cercano.
- **Sala despejada →** la Abuelita teje **3 regalos**, se elige 1 para el equipo,
  se abre la puerta de arriba y se cruza para pasar.
- **Cada mundo:** 3 salas + jefe (el último, 2 + la bruja).
- **Runa de las Patas:** tras liberar 8 gatos, si Matías y Gio se juntan y se
  quedan quietos 1.6 s, la runa estalla y libera a todos los gatos de la
  pantalla (a los jefes les quita 30–34 %). Es el ataque en pareja.
- **Caer y levantarse:** si uno cae, el otro se acerca y en 1.8 s lo levanta.
  Si caen los dos, se acaba la partida.

### Controles

| | Solo (1 jugador) | Pareja (2 jugadores) |
|---|---|---|
| Táctil | Cualquier parte mueve a Matías | Mitad izquierda: Matías · mitad derecha: Gio |
| Teclado | WASD o flechas: Matías | WASD: Matías · flechas: Gio |
| Otros | `P`/`Esc` pausa · `Espacio`/`Enter` empezar/seguir · `1-3` elegir regalo | igual |

---

## 4. Arquitectura

```
src/components/villa/
  datos.js     Tablas y utilidades puras: héroes, gatos, mundos, cartas, récord
  motor.js     Simulación (unidades de mundo), entrada, fases, IA de Gio
  modelos.js   Personajes, proyectiles, obstáculos y decorado con figuras three.js
  escena.js    Render three.js: cámara, luces, mundos, partículas y capa 2D
  sonido.js    WebAudio: efectos y cajita musical por mundo (sin archivos)
  interfaz.js  HUD, historia, regalos y pantallas en DOM puro + CSS propio
src/components/VillaPug.jsx      Carcasa React: solo monta interfaz.js
src/app/juego-matias/page.js     Ruta; esconde el botón de WhatsApp y el cursor dibujado
scripts/armar-artifact.mjs       Aplana los módulos en un solo HTML
scripts/probar-juego.mjs         Prueba jugando con Playwright
```

Dependencias en una dirección: `interfaz → motor → (escena, sonido) → modelos → datos`.
El **motor nunca dibuja** y la **escena nunca decide**: la escena lee el
estado `E` cada cuadro y los `E.eventos` (disparo, impacto, liberado, runa…)
para lanzar partículas y sonidos.

### Contrato del motor

`crearJuego(lienzo, { onEstado, contenedor })` devuelve:

| Método | Qué hace |
|---|---|
| `empezar(modo)` | `1` solo (Gio IA) o `2` pareja |
| `continuar()` | Cierra el panel de historia |
| `elegirCarta(i)` | Regalo 0-2 |
| `alternarPausa()`, `pausar()` | |
| `silenciar(bool)`, `silenciado()` | Se guarda en `localStorage` |
| `destruir()` | Quita listeners, WebGL y audio |
| `fase()` | `inicio · historia · jugando · pausa · carta · fin · victoria` |
| `irAMundo(n, sala)`, `estado()` | **Solo pruebas** |

`onEstado` recibe un resumen (`fase, modo, puntos, mundo, sala, heroes[], ayudantes[], runa, jefe, cartas, historia…`)
como mucho ~12 veces por segundo, solo cuando algo cambió.

### Render (escena.js)

- **Estilo:** `MeshToonMaterial` con rampa de 4 tonos + **contorno por casco
  invertido** (copia `BackSide` un poco mayor de cada pieza, color café oscuro).
  Sin addons de three: así el artifact solo importa `three.module.js`.
- **Luz:** hemisférica + sol direccional con sombras PCF suaves, ACES, sRGB.
  Cada mundo tiene su paleta, niebla y piso pintado en un `<canvas>` (adoquín,
  pasto, tierra con runas, losas de cristal, piedra con hilos).
- **Cámara:** perspectiva inclinada 58°, FOV 30. Se aleja lo justo para que la
  arena quepa a lo ancho; si a lo alto no cabe (pantallas apaisadas), sigue al
  grupo. La niebla empieza **detrás** de la arena (`d + 8`): si empieza antes,
  todo el campo sale deslavado.
- **Animación:** el motor resuelve muelles amortiguados (`muelle`/`resolverMuelle`)
  para cuerpo, orejas, cola, estirón y agachón; `posar()` los aplica a los
  modelos: trote en diagonal, rebote, respiración, parpadeo, cola de gato que
  ondula segmento a segmento, anticipación antes de disparar, destello corto al
  recibir golpe, hit-stop (`congelar`) y sacudida de cámara.
- **Partículas:** dos sistemas `THREE.Points` con shader propio (aditivo para
  luz, normal para polvo). Ráfagas al disparar, liberar, aparecer, la runa…
- **Capa 2D:** barras sobre los gatos dañados, vida bajo cada héroe, P1/P2,
  aro para levantar al compañero, línea "¡Junten sus patas!" y joysticks.
- **Ataques:** Matías ladra (estira el cuello y abre el hocico) y Gio lanza el
  ovillo con un zarpazo de la pata delantera (`h.ataque`, 0.18 s). Fogonazo,
  chispas y aro en la boca del disparo; estela continua en cada proyectil.
- **Ondas:** 28 aros reciclados en el piso (`onda()`): impactos, liberaciones,
  la runa, el escudo, al levantar al compañero y al despejar la sala. Al
  aparecer un gato, el aro se **cierra** (portal de estambre).
- **Números que saltan:** `+10` al liberar, "¡Bloqueado!", "¡Arriba!",
  "¡Runa de las Patas!", con entrada en rebote (ease-out-back).
- **Avisos de peligro:** línea roja con flecha donde va a embestir el pug y
  aro punteado alrededor del jefe antes de su ráfaga.
- **Movimiento:** se inclinan hacia dentro en las curvas, polvito en cada
  pisada (del color del piso del mundo), capa del detective que ondea, ojos
  entrecerrados de gusto en los gatos liberados y cejas de enojo en los hechizados.
- **Golpes:** viñeta roja en la pantalla, la ficha del HUD tiembla, burbuja
  azul mientras queda Bufanda mágica. La sacudida de cámara usa trauma² con
  senos (no ruido por cuadro, que zumba).
- **Movimiento reducido:** botón en la pausa (se guarda en `localStorage`):
  sin sacudida y con destellos y viñeta suaves.

### Detalles que conviene no romper

- **Sin `setPointerCapture`** en el lienzo: se tragaba el `click` de los botones.
- **`:where(.vp) button`** en el CSS: con `.vp button` la regla base ganaba en
  especificidad a `.vp-btn` y los botones salían sin color.
- **El destello de golpe dura la primera parte del golpe** (`k·2.5−1.5`): si no,
  un gato que recibe disparos seguidos se queda blanco todo el rato.
- **Nombres únicos entre módulos:** el artifact junta todo en un mismo ámbito;
  `armar-artifact.mjs` falla si dos módulos declaran el mismo nombre.
- **Ningún módulo re-exporta** (`export { X } from`): no sobrevive al aplanado.

---

## 5. Equilibrio

### Héroes

| | Vida | Velocidad | Cadencia | Daño | Proyectil |
|---|---|---|---|---|---|
| Matías | 100 | 4.3 | 0.46 s | 10 | Hueso |
| Gio | 85 | 4.9 | 0.34 s | 7 | Ovillo |
| Mona / Maya | — | siguen al grupo | 1.1 s | 6 | Corazón |

### Gatos

| Tipo | Hechizo (vida) | Vel. | Puntos | Qué hace |
|---|---|---|---|---|
| Hechizado | 22 | 1.9 | 10 | Persigue |
| Veloz | 14 | 3.2 | 16 | Persigue rápido |
| Tejedor | 26 | 1.4 | 24 | Guarda distancia y lanza ovillos púrpura |
| Ovillo (gordo) | 80 | 1.0 | 34 | Lento y duro |
| Pug hechizado | 34 | 1.6 | 28 | Se agacha, tiembla y embiste |
| Gran Gato Ovillo | 420 (+35 %/mundo) | 0.95 | 180 | Ráfagas de 10 ovillos |
| Bruja | 900 | flota en ocho | 600 | Ráfagas de 14 + 3 dirigidos; llama refuerzos al 66 % y 33 % |

Escala por sala: vida ×(1 + 0.11·sala), daño ×(1 + 0.05·sala). Gatos por sala:
`min(13, 4 + round(sala·0.75) + salaEnMundo)`.

### Regalos de la Abuelita

Doble disparo (×4), A los lados, Cola de ojo, Rebote (×3), Aguja fina (×3),
Patitas veloces (×5), Mordisco (×5), Zapatitos (×4), Croquetas (×9), Olfato de
detective (×2), Bufanda mágica (×3), Abrazo (×3). Se aplican a los dos héroes.
Los íconos son estilo calcomanía (contorno oscuro + relleno blanco + detalle de
color) y la carta muestra en rayitas cuántos niveles llevan y cuál suma.

---

## 6. Verificación

```bash
node scripts/armar-artifact.mjs --local
node scripts/probar-juego.mjs movil 60
node scripts/probar-juego.mjs escritorio 30
node scripts/probar-juego.mjs url http://localhost:3000/juego-matias/   # con npm run dev corriendo
```

El bot juega (se mueve, se para a disparar, elige regalos, cruza puertas) y
falla si hay errores de JS, no libera ningún gato, la página se desborda o el
lienzo no llena la pantalla. Deja capturas en `artifact/capturas/` (ignorado
por git). Los FPS se informan pero no se exigen: el Chromium sin GPU dibuja
WebGL por software (5–10 fps); en un teléfono real va a la tasa de la pantalla.

Última pasada: móvil 60 s → 128 puntos, 1 regalo, sin errores. Next.js en
móvil y escritorio → sin errores, sin desborde. Los 5 mundos y las salas de
jefe se revisaron con capturas.

---

## 7. Skills instaladas

En `.claude/skills/` (detalle, origen y licencias en su `README.md`). Cada
archivo se revisó antes de copiarlo.

| Para qué | Skills |
|---|---|
| Diseño y UI | frontend-design, game-visuals, game-ui-ux, frontend-ui-engineering, web-design-guidelines |
| Juego | game-feel, level-design, input-systems, audio-design, roguelike |
| three.js y rendimiento | threejs-scene-setup, threejs-materials-lighting, performance-optimization |
| Verificar | webapp-testing, web-game-playtest, verification-before-completion, systematic-debugging |
| Forma de trabajar | writing-plans, incremental-implementation, test-driven-development |

---

## 8. Hoja de ruta

### Siguiente
- **Mona y Maya reales:** colores y detalles según las perritas de verdad.
- **Capítulo 2:** nuevos mundos siguiendo el siguiente video del cuento.
- **Abuelita en escena:** que aparezca en 3D tejiendo junto a la puerta al repartir regalos.
- **Rendimiento en teléfonos viejos:** bajar sombras y contornos si los FPS caen
  (cada pieza con contorno son dos dibujos).

### Más adelante
- Mejoras permanentes entre partidas (bufandas de la Abuelita).
- Tabla de récords compartida.
- Voz narrada del cuento en los paneles de historia.

---

## 9. Problemas conocidos del repo (no del juego)

- **El export estático falla** en `/admin/orders` y `/deployment-hub` porque
  Firebase necesita credenciales que no están en el entorno. `npx next build`
  compila (`✓ Compiled successfully`) y revienta después al exportar esas
  páginas. Es previo al juego; `npm run dev` funciona.
- **Si un `next build` falla a medias**, el siguiente `next dev` puede responder
  500 en todas las rutas. Se arregla con `rm -rf .next`.
- **Tailwind v4 codifica entidades HTML** dentro de `url()` generados por clases
  `bg-[url('https://...')]`; se arregló con `postcss-decode-urls.cjs`. No vuelvas
  a usar esas clases con URLs externas.
- **`node_modules/next/dist/docs/`** no existe en esta versión, aunque `AGENTS.md`
  lo pida.
- **`npm install` a secas falla** compilando el paquete nativo `canvas`. Usa
  `npm install --ignore-scripts`.
- **`three` está aliasado** en `next.config.mjs` a `src/three-compat.js` (añade
  constantes que quitó three r152). `import * as THREE from 'three'` funciona igual.
- **El círculo negro con una "N"** en las capturas de `next dev` es el indicador
  de desarrollo de Next.js, no parte del juego.
