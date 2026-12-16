# 🐶 Matías contra los gatos zombi

> Juego de acción en vista cenital, con la mecánica de **Archero**: te mueves
> con el dedo, y **al pararte** Matías dispara solo al gato más cercano. Cada
> sala que despejas te deja elegir una de tres cartas de mejora.
>
> **Estado:** jugable y completo (v2) · **Ruta:** `/juego-matias`

---

## 1. Para qué existe este documento

Es el contexto completo del juego: qué es, cómo está hecho, cómo se equilibra
y qué falta. Si retomas el proyecto (tú o un agente) después de semanas, con
leer esto debería bastar para no tener que reconstruir las decisiones.

---

## 2. Dónde está el juego

| Dónde | Enlace / ruta | Para qué |
|---|---|---|
| **Artifact publicado** | https://claude.ai/artifact/XjR6cHKT6E5AcMedM2erXa | Jugar y compartir sin levantar nada. Es privado: solo lo abre quien tenga acceso. |
| **Página en NovaFrame** | `/juego-matias` | La versión integrada en el sitio Next.js. |

El artifact es un HTML autocontenido **generado** desde el repo; la versión del
repo es la **fuente canónica**. Si cambias el juego:

```bash
node scripts/armar-artifact.mjs     # regenera artifact/matias-zombi.html
node scripts/probar-juego.mjs       # lo juega de verdad y comprueba que va
```

y luego vuelve a publicar ese HTML en **la misma URL** del artifact.

### Correrlo en local

```bash
npm install --ignore-scripts   # los scripts nativos de `canvas` fallan y no hacen falta
npm run dev
# abre http://localhost:3000/juego-matias
```

---

## 3. Concepto

Vista cenital (plano planta). Matías se mueve libre por el patio. Los gatos
zombi entran por los bordes y van a por él.

La regla que define el juego, copiada de Archero:

> **Mientras te mueves no disparas. En cuanto te paras, Matías dispara solo.**

Eso convierte cada sala en una pregunta constante: ¿me quedo quieto medio
segundo más para rematar a este gato, o me muevo ya porque el escupidor me
tiene encarado? No hay botón de disparo; se juega con un dedo.

Al matar al último gato de una sala, la pantalla se abre y salen **tres
cartas**. Eliges una, se acumula para el resto de la partida, y empieza la sala
siguiente. Cada 5 salas hay un **jefe** con escoltas.

La partida es una sola corrida: si Matías cae, se empieza de cero. Lo que
persiste entre partidas es solo el récord de puntos.

---

## 4. Arquitectura

```
src/
├── app/juego-matias/page.js        Ruta. 'use client' + dynamic(ssr:false).
├── components/
│   ├── MatiasGame.jsx              Carcasa React: HUD, pantallas, draft, teclado.
│   └── matias/
│       ├── nucleo.js               Tablas, constantes y utilidades puras. Sin DOM.
│       ├── dibujo.js               Todo el pintado sobre el canvas.
│       └── engine.js               Simulación, entradas y bucle.
artifact/
├── cascara.html                    Marcado y estilos del artifact (sin <script>).
├── pegamento.js                    Conecta el motor a un HUD de DOM plano.
└── matias-zombi.html               GENERADO. No editar a mano.
scripts/
├── armar-artifact.mjs              Monta el HTML de un solo archivo.
└── probar-juego.mjs                Juega una partida real con Playwright.
docs/JUEGO_MATIAS.md                Este documento.
```

**Por qué el motor está separado de React:** el bucle corre a 60 fps y toca
cientos de objetos por cuadro; pasar eso por el estado de React sería tirar
rendimiento a la basura. El motor es JS puro y solo avisa a React cuando cambia
algo que el HUD muestra. Además así el mismo motor sirve para el artifact HTML,
que no tiene React.

**Por qué tres módulos y no uno:** `engine.js` llegó a 1 800 líneas mezclando
tablas de equilibrio, geometría de dibujo y lógica de juego. Ahora `nucleo.js`
se puede leer entero para entender el equilibrio sin ver una sola llamada a
`ctx`, y `dibujo.js` se puede tocar para cambiar el aspecto sin riesgo de
romper la simulación.

### Contrato del motor

```js
const juego = crearJuego(lienzo, { onEstado, contenedor });

juego.empezar();           // arranca o reinicia la partida
juego.alternarPausa();     // pausa / reanuda (no hace nada durante el draft)
juego.elegirCarta(i);      // 0, 1 o 2 — solo vale en la fase 'carta'
juego.pausar();            // pausa sin reanudar (pestaña en segundo plano)
juego.fase();              // 'inicio' | 'jugando' | 'pausa' | 'carta' | 'fin'
juego.instantanea();       // copia serializable del estado
juego.restaurar(datos);    // vuelve a una instantánea
juego.destruir();          // quita listeners y para el bucle
```

`onEstado` recibe, solo cuando algo cambia:

```js
{ fase, record, puntos, sala, vida, vidaMax, escudo, quedan, mejoras, cartas }
```

- `quedan` — gatos que faltan para despejar la sala (los que están en pantalla
  más los que aún no han aparecido).
- `mejoras` — objeto `{ clave: nivel }` con todas las cartas acumuladas.
- `cartas` — las tres claves ofrecidas; solo tiene sentido en la fase `'carta'`.

### Un solo motor, dos carcasas

| | React (`MatiasGame.jsx`) | Artifact (`pegamento.js`) |
|---|---|---|
| Pantallas | Renderizado condicional | Atributo `[hidden]` sobre `.pantalla` |
| HUD | Estado de React | Escritura directa en el DOM |
| Cartas | `<button>` por carta en JSX | DOM reconstruido al cambiar la mano |

Las dos consumen el mismo `onEstado`. **Si cambias ese contrato, hay que tocar
las dos.** El script `probar-juego.mjs` sirve para ambas porque lee el HUD por
la etiqueta de cada cifra (`<small>PUNTOS</small>` y su hermano), no por `id`.

Importante para el generador: `scripts/armar-artifact.mjs` aplana los módulos
quitando las líneas `import` y los prefijos `export`. Por eso **ningún módulo
debe re-exportar** (`export { X } from './otro.js'`): al quitarle el `export`
quedaría código inválido. React importa cada constante de su módulo de origen.

### Animación: rig de muelles

La calidad del movimiento no sale de senos sueltos sino de un rig pequeño de
muelles amortiguados (`muelle` / `resolverMuelle`). Un muelle tiene posición,
velocidad y objetivo; se le dan impulsos a la velocidad y él solo hace el
rebote y el sobretiro. Eso es lo que da peso.

`resolverMuelle` integra en subpasos fijos de 1/120 s. **No lo cambies a un
solo paso:** con `dt` de 50 ms un muelle rígido se dispara a infinito y el
personaje desaparece de la pantalla.

**Matías** (`E.pug.rig`):

| Articulación | Qué hace |
|---|---|
| `cuerpo` | El torso persigue al cañón **con retraso**: la cabeza gira primero |
| `agacho` | Anticipación — se agazapa en los últimos 150 ms antes del tiro |
| `estira` | Squash & stretch: se estira al disparar, se aplasta al recibir |
| `orejaI` / `orejaD` | Inercia: al girar salen despedidas al lado contrario |
| `papada` | Los cachetes rebotan solos |
| `cola` | Mueve más rápido cuanto más corre |

La cara también anticipa: entrecierra los ojos y se le marcan las arrugas
mientras carga el disparo (`E.pug.carga`).

**Los gatos** llevan tres muelles (`giro`, `cabeza`, `aplaste`) y un ciclo de
marcha de trote diagonal: pata delantera izquierda con trasera derecha. El
cuerpo se aplasta al aterrizar y se estira en lo alto del brinco, y la sombra
encoge cuando el gato sube.

La frecuencia del paso sale de la velocidad real, no de una constante:
`paso += dt * clamp(TAU * vel / (r * 1.7), 3.2, 15)`. Sin eso el tanque
resbalaba como sobre hielo y el veloz vibraba.

**Hit-stop.** Al conectar un golpe el tiempo de juego se ralentiza unos
cuadros (`congelar`): 20 ms en un impacto normal, 55 ms en una muerte, 220 ms
al abatir a un jefe, 100 ms cuando Matías recibe. Se ralentiza `dt`, **no** se
para el bucle: parar en seco se siente a cuelgue.

**Muertes.** Los gatos abatidos no desaparecen: pasan a `E.restos`, salen
despedidos en la dirección del hueso, ruedan, rebotan contra el suelo
(aplastándose al tocar), se les apagan los ojos a dos cruces y se desvanecen a
gris verdoso. Además dejan una mancha permanente en la capa `manchas`, que se
va borrando muy despacio: el patio se ensucia conforme avanzas.

### Detalles técnicos que conviene no romper

- **`output: 'export'`.** El sitio es estático, así que la página del juego debe
  ser cliente puro. Por eso `'use client'` en `page.js` y `dynamic(..., { ssr: false })`.
  Un `dynamic` con `ssr: false` dentro de un Server Component **no compila**.
- **El canvas va en `position: absolute`** dentro del marco. Si participa del
  layout, sus atributos `width`/`height` realimentan la altura del contenedor y
  el mundo se queda congelado en el tamaño inicial. Se mide **el contenedor**,
  nunca el propio canvas. Ya pasó una vez.
- **Escala por tamaño de pantalla (`ESC`).** Los personajes, las velocidades y
  los radios de colisión se multiplican por `ESC`. Si tocas tamaños, acuérdate
  de escalar **también** las colisiones, no solo el dibujo.
- **Nada de `setPointerCapture` en el canvas.** Captura el puntero y los clics de
  los botones que están encima nunca llegan a su destino: el botón de "Empezar"
  deja de funcionar con ratón y con dedo. Ya pasó una vez.
- **`.pantalla[hidden] { display: none }` en el artifact.** El `display: flex`
  de `.pantalla` gana al `display: none` que el navegador aplica por el atributo
  `[hidden]`; sin esa regla el velo de inicio no se quita nunca y se juega
  detrás de una capa opaca. Ya pasó una vez.
- **El fondo se cachea** en un canvas aparte (`hierba`) y solo se regenera al
  redimensionar. Dibujar las matas de césped cada cuadro costaba demasiado.
- **Delta time.** Todo se mueve en px/segundo, no por cuadro, y `dt` está topado
  a 50 ms para que volver de una pestaña en segundo plano no teletransporte a
  los gatos encima de Matías.
- **`localStorage` tolerante a fallos.** El récord se lee y escribe dentro de
  `try/catch`: en modo privado o con el almacenamiento bloqueado simplemente no
  persiste, y el juego sigue funcionando.

---

## 5. Diseño del juego

### 5.1 Gatos zombi

Valores base, en `nucleo.js → TIPOS`. `r` y `vel` se escalan con la pantalla;
`hp` y `dano` con la sala.

| Tipo | r | vel | hp | daño | puntos | Qué hace |
|---|---|---|---|---|---|---|
| **Corredor** | 15 | 74 | 4 | 9 | 10 | Va directo. El relleno. |
| **Veloz** | 12 | 126 | 3 | 7 | 16 | Rápido y frágil; castiga quedarse quieto. |
| **Escupidor** | 15 | 54 | 5 | 6 | 24 | Mantiene 250 px de distancia y escupe cada 1,75 s. |
| **Tanque** | 24 | 38 | 18 | 17 | 34 | Lento y duro; te obliga a dar vueltas. |
| **Jefe** | 36 | 46 | 95 | 24 | 180 | Cada 5 salas. Dispara ráfagas de 10 balas en abanico. |

El **escupidor** es el que hace que el juego no sea "quédate quieto y gana":
tiene una animación de carga antes de disparar, así que se puede leer y
esquivar, pero solo si te mueves.

### 5.2 Salas

`plantillaSala(n)`:

- **Cada 5 salas:** un jefe más `min(4, 1 + n/5)` escoltas.
- **El resto:** `min(14, 3 + round(n × 1.25))` gatos, con la mezcla abriéndose
  por sala — el veloz entra en la 2, el escupidor en la 3, el tanque en la 7.

`escalaSala(n)` sube la vida un 17 % y el daño un 6 % por sala. La vida sube
más rápido que el daño a propósito: la partida debe alargarse por volumen de
enemigos, no porque cada gato te mate de dos toques.

No salen todos a la vez: hay como mucho 6 gatos vivos y uno nuevo cada 620 ms.

### 5.3 Matías

| | Valor |
|---|---|
| Vida | 100 (la Croqueta sube el máximo) |
| Velocidad | 158 px/s |
| Radio | 17 |
| Cadencia | un hueso cada 430 ms |
| Daño por hueso | 10 |
| Invulnerabilidad tras recibir | 0,75 s |

Puntería: estando quieto apunta al gato **más cercano**; en movimiento el
cañón mira hacia donde corre, para que al frenar dispare hacia delante.

### 5.4 Cartas

Doce cartas, acumulables hasta su `max`. Se ofrecen tres al azar entre las que
aún tienen hueco.

| Carta | Efecto | Máx. |
|---|---|---|
| Hueso extra | +1 hueso hacia el frente | 4 |
| Huesos laterales | También dispara a los lados | 1 |
| Hueso trasero | También dispara hacia atrás | 1 |
| Rebote | Los huesos rebotan en los muros | 3 |
| Perforante | Atraviesan un gato más | 3 |
| Ráfaga | Dispara un 16 % más rápido | 5 |
| Mordisco | +22 % de daño | 5 |
| Patas rápidas | +11 % de velocidad | 4 |
| Croqueta | Cura 35 y sube 12 la vida máxima | 9 |
| Olfato | Los huesos persiguen al gato | 2 |
| Collar antipulgas | Aguanta un golpe en cada sala | 3 |
| Sed de hueso | Recupera 4 de vida por gato | 3 |

Las combinaciones son el punto: *Hueso extra ×4 + laterales + trasero* llena la
pantalla de huesos; *Olfato + Rebote* hace que los huesos no se pierdan nunca;
*Sed de hueso + Croqueta* aguanta salas largas.

---

## 6. Controles

| Acción | Teclado | Táctil / ratón |
|---|---|---|
| Mover | `WASD` o flechas | Arrastrar en cualquier punto del campo |
| Disparar | — automático al estar quieto — | |
| Elegir carta | `1`, `2`, `3` | Tocar la carta |
| Empezar / reintentar | `Espacio` o `Enter` | Botón |
| Pausa | `P` | — |

El joystick es **flotante**: aparece donde pongas el dedo, no en una posición
fija. Así se juega igual con la izquierda que con la derecha, y en una pantalla
de teléfono no hay que mirar dónde está el mando.

En el móvil, el marco ocupa toda la altura disponible (`100svh`), la página no
hace scroll (`touch-action: none` y `overscroll-behavior: none`), y en la ruta
de NovaFrame se esconden el botón flotante de WhatsApp y el cursor dibujado:
los dos caían encima del campo de juego.

---

## 7. Verificación

```bash
node scripts/probar-juego.mjs                              # el artifact
node scripts/probar-juego.mjs http://localhost:3000/juego-matias/
```

El script abre un Chromium sin cabeza y **juega**: arranca, mueve y para en
ciclos, atiende los drafts de cartas, prueba la pausa y mide los fps. Falla si
no se anota un punto, si no se despeja ni una sala, si no sale el draft, si la
pausa no funciona, si baja de 30 fps, si hay desborde horizontal en móvil, si
el campo no llena la pantalla del teléfono, o si hay un error de consola.

Deja capturas en `artifact/capturas/`. **Míralas.** Es lo único que detecta los
fallos visuales: el bug de `.pantalla[hidden]` pasaba todas las comprobaciones
de DOM mientras un velo opaco tapaba la partida.

Dos trampas al escribir estas pruebas, por si tocas el script:

- `locator.count()` **cuenta también lo oculto**. El artifact tiene las cuatro
  pantallas siempre en el DOM con `[hidden]`, así que preguntar por el número
  de coincidencias de "CAYÓ" daba la partida por terminada en el primer
  fotograma. Hay que usar `isVisible()`.
- `canvas:last-of-type` **no es** "el último canvas de la página": casa con
  cualquiera que sea el último entre sus hermanos, y devolvía el canvas del
  fondo de partículas. Usa `[...document.querySelectorAll('canvas')].pop()`.

Resultados de la última pasada (16-12-2026):

| | Artifact | Ruta de Next |
|---|---|---|
| fps | 50 | 55 |
| Salas despejadas | 2 | 7 |
| Errores de consola | 0 | 0 |
| Móvil 390×780 | sin desborde | sin desborde |

---

## 8. Hoja de ruta

### Siguiente

- **Sonido.** Es lo que más se nota que falta: ladrido al disparar, maullido
  al morir, un golpe seco en el hit-stop. Con WebAudio y osciladores, sin
  archivos.
- **Más variedad de salas.** Ahora todas son un rectángulo con rocas al azar.
  Plantillas dibujadas a mano (pasillos, columnas, un corral) cambiarían mucho.
- **Cartas malditas.** Archero las tiene: mucho poder a cambio de algo. Por
  ejemplo "+50 % de daño pero −25 de vida máxima".

### Más adelante

- Cofre cada 10 salas con dos cartas de golpe
- Mascotas: un segundo perrito que dispara solo
- Tabla de récords por sala alcanzada, no solo por puntos
- Gatos que se parten en dos al morir

### Ideas sueltas

- Un modo "pasear" sin enemigos, solo para ver a Matías
- Compartir el resultado como imagen
- Que el fondo cambie de patio a casa a calle según la sala

---

## 9. Problemas conocidos del repo (no del juego)

Estos ya existían y se arreglaron o se documentaron al montar el juego:

- **Tailwind v4 codifica entidades HTML** (`&#x27;`, `&amp;`) dentro de los
  `url()` que genera a partir de clases arbitrarias tipo `bg-[url('https://...')]`
  encontradas en el JSX. El `css-loader` de webpack lo interpreta como una ruta
  de módulo y rompe el build con `Can't resolve './&'`. Se arregló con el plugin
  `postcss-decode-urls.cjs`, y además se pasaron esas clases a estilos inline.
  **No vuelvas a meter `bg-[url('https://...')]` con URLs externas.**
- **El build estático completo falla** en `/admin/orders` y `/deployment-hub`
  porque Firebase necesita credenciales que no están en el entorno de build.
  `npx next build` compila bien (`✓ Compiled successfully`) y revienta después,
  al exportar esas dos páginas. Es ajeno al juego; `npm run dev` funciona.
- **Si un `next build` falla a medias**, deja `.next/` sin
  `prerender-manifest.json` y el siguiente `next dev` responde 500 en todas las
  rutas. Se arregla con `rm -rf .next`.
- **`node_modules/next/dist/docs/`** no existe en esta versión de Next.js, aunque
  `AGENTS.md` dice que se lea antes de escribir código. No hay guía empaquetada.
- **`npm install` a secas falla** compilando el paquete nativo `canvas`. Usa
  `npm install --ignore-scripts`.
- **El círculo negro con una "N"** abajo a la izquierda en las capturas es el
  indicador de desarrollo de Next.js, no un elemento del juego. En producción
  no sale.
