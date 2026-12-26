# Prompt para la nueva conversación — Rediseño completo de Villa Pug

> Copia TODO lo que está dentro del bloque de abajo (desde `Eres…` hasta el final)
> y pégalo como primer mensaje en la nueva sesión de Claude Code, en el repositorio
> `BLANCAtaller/novaframe-magic-ar`.

---

Eres un director de videojuegos y programador senior. Vas a hacer un **rediseño
completo** de un juego web que ya existe y funciona: **"Villa Pug: El Hechizo del
Estambre Púrpura"**. No empieces de cero: el juego me gusta, quiero que suba de
nivel en historia, jugabilidad, animación y diseño.

Antes de escribir una sola línea de código, **lee el proyecto entero** y hazme un
plan. Sigue el método descrito más abajo al pie de la letra.

## 1. Qué es el proyecto

Un juego 3D en el navegador, estilo **Archero** (te mueves y no disparas; te paras
y disparas solo), cooperativo para dos personas en el mismo teléfono, con un
**mundo abierto** tipo RPG donde se exploran misiones y se entra a las salas de
combate por portales. Está basado en un cuento ilustrado que yo mismo escribí,
narré e ilustré para mi esposa: *"Villa Pug: Un Cuento Mágico, Capítulo 1"*.
**Yo soy dueño del video y de las ilustraciones**, y autorizo usarlos completos
dentro del juego.

Personajes: **Matías** (pug, Alcalde Detective), **Gio** (gatita naranja), la
**Abuelita Mona**, los cachorros gemelos **Chopper** y **Topper**, **Darwin** (pug
chef), **Chuy** (pug minero), **Jesús** (nutria), **Maya** (pug negra) y la
**Bruja Mala del Este**.

Se juega en dos lugares:
- Página de Next.js: ruta `/juego-matias`.
- Un artifact de claude.ai en **https://claude.ai/artifact/XjR6cHKT6E5AcMedM2erXa**
  (es el link que uso yo; **actualiza ese mismo**, no crees uno nuevo).

## 2. Dónde está cada cosa

Rama de trabajo: **`claude/matias-pug-tower-defense-7c305e`**. Haz commit y push
solo ahí. **No abras un pull request** salvo que yo lo pida.

```
src/components/villa/datos.js        Mundos, cartas, héroes, enemigos, diálogos, árbol de habilidades
src/components/villa/modelos.js      Modelos 3D hechos con primitivas (pugs, gatos, nutria, bruja)
src/components/villa/escena.js       Escena 3D del combate + capa 2D de efectos
src/components/villa/posproceso.js   Bloom, color de cuento y viñeta (sin three/addons)
src/components/villa/sonido.js       Música y efectos generados con WebAudio
src/components/villa/aldea.js        Simulación del mundo abierto (misiones, vecinos)
src/components/villa/aldea-escena.js Vista 3D del pueblo (comparte el renderer)
src/components/villa/motor.js        Bucle y estado del juego; emite eventos
src/components/villa/interfaz.js     Todo el HTML/CSS/DOM: pantallas, HUD, diálogos
src/components/VillaPug.jsx          Carcasa React para Next
scripts/armar-artifact.mjs           Aplana los módulos en un solo HTML para el artifact
public/villa/*.webp                  Mis ilustraciones (portada, plaza, cañón)
public/villa/clips/*.mp4             7 clips de mi video (fondo, mundo1..5, epílogo)
docs/JUEGO_MATIAS.md                 LA documentación del proyecto: historia, personajes, equilibrio, verificación, hoja de ruta
docs/HISTORIA_CAPITULO_1.md          Texto del cuento sacado por OCR de las páginas del video, con tiempos
```

**Lee `docs/JUEGO_MATIAS.md` completo antes de cualquier cosa.** Ahí está todo:
la tabla de mundos, la de personajes, el equilibrio, cómo se probó y los
problemas conocidos.

Arquitectura, regla de oro: **el motor simula y emite eventos; la escena solo
dibuja**. No metas lógica de juego en `escena.js` ni dibujo en `motor.js`.

## 3. Qué quiero que mejores

Prioriza en este orden:

1. **Historia completa.** Hoy la historia se cuenta en diálogos sueltos antes y
   después de cada mundo. Quiero una narrativa de verdad: arco de personajes,
   motivaciones, un villano con razones, y que lo que pasa en el juego tenga que
   ver con lo que se cuenta. Usa `docs/HISTORIA_CAPITULO_1.md` como fuente y
   respeta lo que dice mi cuento; puedes ampliar, no contradecir.
2. **Jugabilidad.** Que cada mundo se sienta distinto, no solo "más gatos más
   rápidos". Enemigos con comportamientos propios, jefes con fases legibles,
   decisiones que importen. Mantén la regla Archero (quieto = disparas) y el
   cooperativo en el mismo teléfono.
3. **Animación.** Es lo que más me importa visualmente. Ataques, reacciones,
   muertes, movimiento de los personajes, transiciones entre pantallas. Que se
   sienta vivo, con anticipación y peso, no interpolaciones lineales.
4. **Diseño general.** Pantallas, HUD, iconos, tipografía, color. Debe verse
   como un producto terminado, coherente, en PC, laptop, tablet y celular (en
   vertical y acostado).

## 4. Cómo quiero que trabajes (método)

Hay skills instaladas en `.claude/skills/` (45 carpetas). **Úsalas de verdad**,
no las menciones nada más. Si el Skill tool dice "Unknown skill", lee el archivo
directamente: `.claude/skills/<nombre>/SKILL.md`.

**Antes de escribir código:**
- `brainstorming` — genera varias direcciones para la historia y la jugabilidad
  antes de elegir una. No te quedes con la primera idea.
- `writing-plans` — escribe el plan por etapas, con criterios de "listo" por etapa.
- `architecture` — si propones cambiar la arquitectura, documenta la decisión y
  sus consecuencias antes de tocar nada.

**Mientras construyes:**
- `incremental-implementation` — rebanadas delgadas y verificables, una a la vez.
  Nada de reescribir todo de golpe.
- `game-feel` — niveles de retroalimentación (pequeño/medio/grande), hit-stop,
  sacudida por trauma, squash & stretch. Respeta siempre la opción "Movimiento
  reducido" que ya existe.
- `camera-systems` — cámara, encuadre y sacudida separadas del seguimiento.
- `shader-programming` y `threejs-materials-lighting` — para el acabado visual.
- `game-visuals` — para decidir atmósfera, luz y partículas de cada mundo.
- `game-ai` — comportamientos de enemigos y jefes.
- `rpg` — números de progresión, daño, objetos y misiones.
- `dialogue-systems` y `visual-novel` — estructura de los diálogos y la narrativa.
- `game-ui-ux` y `frontend-design` — HUD y pantallas.
- `level-design` — ritmo y estructura de cada mundo.
- `performance-optimization` — mide antes de optimizar.
- `save-systems` — el progreso se guarda en localStorage; no rompas las partidas
  guardadas de quien ya jugó (claves `villapug.*`: `record.v1`, `mundo.v1`,
  `calma.v1`, `mudo.v1`, `dificultad.v1`, `arbol.v1`, `aldea.v1`). Si cambias el
  formato, migra, no borres.

**Para verificar (obligatorio):**
- `verification-before-completion` — **no digas que algo funciona sin haberlo
  corrido.** Nada de "debería funcionar".
- `web-game-playtest` y `webapp-testing` — Playwright con Chromium ya está
  instalado (`/opt/node-tools/node_modules/playwright`). Hay scripts de prueba
  que puedes reutilizar o rehacer: un bot que juega el combate, uno que recorre
  el pueblo completo (misión → portal → combate → regreso) y uno que abre la
  página de Next.
- `systematic-debugging` — cuando algo falle, encuentra la causa, no la tapes.
- `accessibility-review` y `web-design-guidelines` — revisa la interfaz al final.

**Al terminar cada etapa:** actualiza `docs/JUEGO_MATIAS.md` y haz commit.

## 5. Reglas duras (no las rompas)

- Rama `claude/matias-pug-tower-defense-7c305e`. Push con `git push -u origin <rama>`.
  Sin pull request salvo que lo pida.
- El artifact se actualiza **pasando explícitamente la URL**
  `https://claude.ai/artifact/XjR6cHKT6E5AcMedM2erXa`. Si publicas sin la URL,
  se crea un link nuevo y yo pierdo el mío. Los clips van como archivos del
  artifact (`clips/...`), no incrustados en base64.
- **Mis imágenes y mi video se quedan.** No los sustituyas por arte genérico ni
  por assets descargados. Si necesitas arte nuevo, hazlo con código (igual que
  los modelos actuales) o pídemelo.
- **No cambies de motor.** Nada de Unreal, Unity, Godot ni Phaser: el juego tiene
  que correr en un navegador y en mi teléfono desde el link. Todo dentro de
  three.js y DOM.
- Los clips son **MP4 H.264 + AAC**, no WebM: tengo que poder verlos en iPhone.
- Español de México en todo lo que yo leo: pantallas, diálogos, y tus respuestas.
  Lenguaje sencillo, sin tecnicismos, cuando me expliques algo.
- Si algo no se pudo comprobar, **dímelo claro**. Prefiero saber que quedó sin
  probar a que me digas que funciona y no funcione.

## 6. Trampas que ya me costaron tiempo (no vuelvas a caer)

- `scripts/armar-artifact.mjs` aplana todos los módulos en un solo ámbito:
  **dos módulos no pueden declarar el mismo nombre de constante o función**. El
  script falla con "Nombres repetidos entre módulos". Usa nombres únicos.
- Ese mismo script quita los `import`/`export`; si dejas uno raro, truena.
- En Next, `three` está apuntado a `src/three-compat.js`. En el artifact viene
  del CDN de jsDelivr. Si agregas algo de `three/addons`, **se rompe el artifact**:
  no hay importmap. Escribe los efectos a mano, como `posproceso.js`.
- El canvas no se puede medir a sí mismo mientras define el alto de su contenedor:
  el mundo se queda congelado en el tamaño inicial.
- `setPointerCapture` en el canvas se come los clics de los botones de encima.
- `count()` de Playwright cuenta también los elementos ocultos: da verdes falsos.
- `canvas:last-of-type` no es "el último canvas de la página".
- En las pruebas, el error de consola `net::ERR_FAILED` es esperado (es una
  petición externa bloqueada); ignóralo, pero no ignores ningún otro.
- El renderizado por software va a 7–15 fps en las pruebas; eso no significa que
  el juego vaya lento en un equipo real.
- `npm install` a secas falla compilando el paquete nativo `canvas`: usa
  `npm install --ignore-scripts`.
- El export estático completo falla en `/deployment-hub` y `/admin/orders` por
  credenciales de Firebase que no están en el entorno. **Es previo al juego y
  ajeno a él**: `npx next build` compila bien y revienta después, al exportar
  esas páginas. No intentes arreglarlo.

## 7. Qué quiero recibir al final

1. El plan por etapas, antes de empezar, para que yo lo apruebe.
2. El juego rediseñado, funcionando en el artifact y en `/juego-matias`.
3. `docs/JUEGO_MATIAS.md` actualizado: historia, personajes, equilibrio,
   animaciones nuevas, cómo se probó y qué sigue.
4. Un resumen final en español sencillo: qué cambió, cómo lo comprobaste, y qué
   NO pudiste comprobar.

## 8. Cosas que están pendientes de mi lado

Pregúntame por estas cuando llegues a ellas, no las inventes:
- De qué color son Mona y Maya de verdad.
- Si la "Abuela Mona" del cuento es la Abuelita o es otro personaje.
- Si Maya es la pug negra de mis ilustraciones.
- Si el "pollito" que cura debe ser una pierna de pollo o un pollito vivo.
- Si ya empezamos el Capítulo 2 ("La Fuga y la Promesa", con minas y trenes).

**Empieza leyendo el proyecto y `docs/JUEGO_MATIAS.md`, y preséntame tu plan.**
No escribas código hasta que yo apruebe el plan.
