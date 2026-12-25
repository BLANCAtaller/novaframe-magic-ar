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
node scripts/pruebas/jugar.mjs /tmp/f 390x844     # un bot lo juega (ver sección 6)
```

y luego se publica `artifact/villa-pug.html` en **la misma URL** del artifact.

Local: `npm install --ignore-scripts && npm run dev` → http://localhost:3000/juego-matias

---

## 2. La historia (Capítulo 1)

La historia sigue el video del autor, **"Villa Pug: Un Cuento Mágico"** (8:25
min, libro ilustrado con narración). El texto completo de cada página, sacado
del video, está en [`docs/HISTORIA_CAPITULO_1.md`](HISTORIA_CAPITULO_1.md).
En resumen: la Banca de la Abuelita Mona está vacía; el Alcalde Detective Matías
sigue un rastro de migas y lana púrpura hasta una cabaña tejida donde la Bruja
Mala del Este tiene a la Abuelita; la bruja huye convertida en cuervo de tres
ojos y los manda a un bosque lejano; para volver, todos juntan sus habilidades,
abren la puerta de raíces y tejen un portal a casa. Epílogo: los Matías, Chopper
y Topper de la fiesta son **dobles de sombra**; los verdaderos escapan de una
jaula mágica bajo la luna llena (gancho del Capítulo 2).

En el juego se **liberan** gatos hechizados (no se mata a nadie: el estambre se
rompe, el gato recupera su color y se va dando saltitos).

| # | Mundo | Qué pasa | Jefe | Al terminar | Video (s) |
|---|---|---|---|---|---|
| 1 | La Banca de la Abuelita | Banca vacía, migas, ladrón de galletas | Gran Gato Ovillo | Hilo púrpura hacia el bosque | 0–60 |
| 2 | El Bosque de los Susurros | Darwin, Chuy y Jesús; arbustos que miran; hongos de luz | La Rama Espinosa | Aparece la cabaña de lana | 60–103 |
| 3 | La Cabaña de Lana | Redes de estambre, la Abuelita cautiva | **La Bruja Mala del Este** | Rescatan a la Abuelita y a Chopper; la bruja se vuelve cuervo | 103–240 |
| 4 | El Bosque Lejano | Niebla, cristales y pugs de sombra | Los dobles de sombra | Rescatan a Topper | 240–290 |
| 5 | La Puerta de Raíces | Runas; cada amigo aporta su habilidad | La Puerta de Raíces | La puerta se abre | 290–369 |
| 6 | El Caldero | Tejer el portal mientras el caldero ruge | El Caldero Rugiente | Vuelven a casa… ¿todos? | 369–437 |
| 7 | La Jaula del Espejo | Los verdaderos Matías, Chopper y Topper escapan | El Espejo Encantado | Fin del Capítulo 1 | 437–505 |

Los segundos son los del archivo original del autor; el video de YouTube puede
estar desfasado unos segundos (ajustar `video` en `MUNDOS` si hace falta).

Los textos están en `MUNDOS` (`datos.js`). Cada mundo tiene `dialogo` (al
entrar) y `dialogoCierre` (al vencer al jefe): listas de `[quién, texto]` que se
muestran como novela visual, una línea a la vez, con retrato, nombre en el color
de quien habla y texto escrito letra por letra (tocar completa la línea; volver a
tocar pasa a la siguiente; "Saltar" va a la última). Quién puede hablar está en
`HABLANTES`. Al cerrar un mundo se muestran **estrellas** (1-3 según los golpes
recibidos) y las cifras del mundo. El fragmento de video de cada mundo se
desbloquea al terminarlo (`youtube-nocookie.com` con `start`/`end`, más un
enlace de respaldo a YouTube).

### Personajes

| Personaje | Rol | Modelo (`modelos.js`) |
|---|---|---|
| **Matías, el Alcalde Detective** | Jugador 1 | `crearPug({ detective: true })`: gorro de cuadros, capa, lupa |
| **Gio** | Jugador 2 o IA. La gatita naranja que guía | `crearGato({ bufanda: '#33c0b0' })` |
| **La Abuelita Mona** | Da los regalos; capturada por la bruja hasta el mundo 3 | `crearPug({ abuelita: true, gordura: 1.75 })`: color confirmado por el autor; es **la más gordita de todos** (panza, pompas, papada). Chal corto de punto, mandil bordado, flor en el chongo |
| **Chopper el Intrépido** | Gemelo; se rescata en el mundo 3 y ayuda con corazones | `crearPug({ cachorro: true, panoleta: '#e04b3c' })` |
| **Topper el Inquieto** | Gemelo; se rescata en el mundo 4 | `crearPug({ cachorro: true, panoleta: '#3aa0e0' })` |
| **Darwin, el Pug Chef** | Vecino de la plaza (misión del Callejón) | `crearPug({ oficio: 'chef' })`: gorro, mandil, cucharón |
| **Chuy, el Pug Minero** | Vecino de la orilla del bosque | `crearPug({ oficio: 'minero' })`: casco con lámpara, pico |
| **Jesús, la Nutria Minera** | Vecina del bosque (misión de los hongos) | `crearNutria()` |
| **Maya** | Amiga del detective (misión "Bosque libre"). No sale en el video: la pidió el autor. **No es pug negra** (lo confirmó el autor); el color miel está confirmado | `crearPug({ pelo: '#e9b877', gordura: 0.92, corona })`: corona de flores y rebozo |
| Yoda, el Guardia Real | Solo en diálogo (revela su máscara en el final) | — |
| Gatos hechizados / pugs de sombra | Enemigos | Ojos púrpura, estambre enredado |
| Gato ladrón | Mundo 1, sala 2: huye con las galletas | Gato con canasta |
| Gran Gato Ovillo | Jefe de los mundos 1–4 (por ahora) | Gato envuelto en estambre, con corona; se hace bola y rueda |
| La Bruja Mala del Este | Jefe final | Piel verde, túnica, sombrero y ovillos que orbitan |

#### Cómo se distingue cada quien

- `rasgos` en `crearPug` (y en `ELENCO`, retratos.js) cambia la cara: `ancho`, `alto`,
  `cachete`, `hocico`, `iris`, `ojos`, `ceja`, `canas`, `pecas`, `tizne`, `colmillos`,
  `diente`, `oreja` (−1 o 1: cuál queda parada). Chopper tiene pecas; Topper, un dientito;
  Chuy, colmillos y tizne; Darwin es cachetón; la Abuelita tiene canas.
- `gordura` arriba de 1.5 agrega panza que cuelga, pompas y doble papada. **La forma de
  Matías (gordura 1, sin rasgos) y la de Gio no se deben cambiar** sin revisar la ropa
  de la tienda con `galeria-ropa.mjs`: las prendas están cortadas a su medida.

- **Gemelos** (`traje`): Chopper lleva gogles de aviador y capa; Topper, gorra con hélice que
  gira. En los combates salen de `crearDelElenco`, igual que en el pueblo.
- **Jesús:** overol con tirantes, cinturón y bolsitas de minerales; ya abre la boca al hablar.
- **Hechizados:** todos llevan la espiral de la bruja en la frente y una hebra suelta. Gato
  común: vendas de estambre; veloz: cresta de púas; ovillo: agujas clavadas; pug: cuernos de
  estambre, colmillos y collar; Gran Gato Ovillo: corona con piedras y gorro de terciopelo.
- **Pelaje:** `conPinceladas` (modelos.js) pinta vetas en el sombreado de los personajes y las
  apaga de lejos. Solo se aplica a lo que pasa por `compactar`.

#### Cómo se mueven (`animacion.js`)

- **Gestos de ocio:** cada 6.4 s, si no están ocupados. Pugs: ladean la cabeza, olfatean,
  se rascan, se sacuden, bostezan. Gatos: se lamen la pata, se estiran, se sacuden,
  bostezan. En combate no salen (`serio: true`).
- **Peso:** `userData.peso` hace que la panza rebote tarde, que se bamboleen más y que
  respiren más hondo.
- **Mirada:** el globo del ojo (`bola`) brinca de un punto a otro; `miraX`/`miraY` lo dirigen.
- **Hablar:** `habla` mueve la quijada en el pueblo. En los diálogos, el retrato alterna dos
  fotos (`clave` y `clave~`, con la boca abierta) mientras se escribe el texto.

- **Ataques:** cada uno sale del lado contrario al anterior (`U.zurdo`).
- **Fiesta:** al despejar una sala, dos brincos y una vuelta (`fiesta`, de 1.5 s a 0). Si el
  jugador se mueve, se corta.
- **Sonido de los gestos:** `posar` los anota en `GESTOS_HECHOS` y el motor los toca según la
  distancia al héroe.

### Arte del autor

Ilustraciones propias del autor en `public/villa/` (WebP, redimensionadas):
`portada.webp` (fondo de la pantalla de inicio), `plaza.webp` (fondo de los
paneles de historia) y `canon.webp` (avance del Capítulo 2 en la pantalla
final). En Next se sirven desde `/villa/…`; el artifact las incrusta como
`data:` en `window.VILLA_ARTE` (ver `scripts/armar-artifact.mjs`). Otras
referencias que mandó (sprites de pugs con lanzagalletas, mineros zombi,
escenarios de minas y trenes) quedan como dirección de arte del Capítulo 2.

### Clips del video dentro del juego

El autor es dueño del video y autorizó usarlo completo en el juego. Los clips
están en `public/villa/clips/` (H.264 + AAC, 640 px, `+faststart`, ≈20 MB en
total; MP4 y no WebM para que funcionen en iPhone):

| Archivo | Tramo del video | Dónde sale |
|---|---|---|
| `fondo.mp4` | 0:00–0:07 + 0:17–0:25, sin audio | Fondo animado de la pantalla de inicio |
| `mundo1.mp4` … `mundo6.mp4` | el `video` de cada mundo en `datos.js` | Mudo y en bucle al empezar el mundo (franja «Del cuento»); completo con sonido al terminarlo («▶ Ver esta parte del cuento») |
| `epilogo.mp4` | 7:17–8:25 | El video del mundo 7, y botón en la pantalla final |

La ruta sale de `globalThis.VILLA_CLIPS` (`clips/` en el artifact, que los
publica como archivos junto a la página) o `/villa/clips/` en Next. Con
«Movimiento reducido» no se reproducen los videos de ambiente. Mientras suena un
clip, el juego se silencia y al salir recupera su sonido.

Regenerar (desde el original):
`ffmpeg -ss A -to B -i villa.mp4 -vf "scale=640:-2,fps=24" -c:v libx264 -preset slow -crf 30 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 64k mundoN.mp4`

**Cine a pantalla completa (`cine.js`).** Los videos se abren llenando toda la
pantalla (en un teléfono vertical giran), con pausa, regresar, barra de tiempo y
lupa para acercar el texto del libro. Usan las copias grandes `*-hd.mp4`
(1280×720, 58 MB en total; el artifact admite 32 MB por archivo y 64 MB por
envío). Se abren desde el cuento («Ver en grande») y desde el diario («El cuento
en video»). Copias grandes: dos pasadas a 900 kb/s, `hqdn3d`, 24 fps, AAC 96k,
`+faststart`. Cortes en segundos: 0–60, 60–103, 103–240, 240–290,
290–369, 369–437 y epílogo 437–505.

### Acabado de imagen (posprocesado)

`src/components/villa/posproceso.js`, sin `three/addons`: la escena se dibuja en
HDR a una textura con MSAA ×4; lo que pasa del umbral de luz (magia, portales,
chispas, faroles) se desenfoca a 1/4 y 1/8 de la pantalla y se suma como
resplandor; luego un toque de color de cuento (sombras moradas, luces doradas,
+8 % de saturación) y una viñeta. El tone mapping ACES y sRGB se aplican al
final, igual que sin posprocesado. Lo usan el combate y el pueblo. Con
«Movimiento reducido» el resplandor baja a la mitad; si el navegador falla, se
apaga solo y se dibuja directo.

### Cómo se sacó la historia del video (para próximos capítulos)

1. Descargar el archivo (Drive) a una carpeta temporal.
2. Audio → texto con tiempos: `ffmpeg -i video.mp4 -vn -ac 1 -ar 16000 audio.wav`
   y `faster-whisper` (modelo `medium`, `language="es"`). Ojo: la versión de
   PyAV del paquete falla al abrir archivos; pasarle el audio como arreglo.
3. Escenas: `ffmpeg -vf "scale=320:-2,select='gt(scene,0.25)',showinfo"` y
   juntar los cuadros en hojas de 5×4 con la marca de tiempo (≈1 500 tokens por
   hoja; el capítulo 1 fueron 9 hojas).
4. Texto de las páginas del libro: OCR con `tesseract -l spa` sobre cuadros a
   2560 px en los momentos clave. La narración del audio es escasa; **el texto
   del cuento está en las páginas**.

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
- **Dificultad** (se elige en la pantalla de inicio y se recuerda):
  **Cuento** (tranquilo), **Aventura** (la de siempre, ahora más dura) y
  **Leyenda** (hordas). Ver la tabla en Equilibrio.
- **Disparo súper:** cada 6.º disparo (menos con *Disparo estelar*) sale dorado,
  grande, con 2.5× de daño y atraviesa 2 gatos más. Un aro dorado a los pies
  avisa que el siguiente es súper. Además, cada golpe tiene 10 % de **crítico** (×2).
- **Pollito que cura:** una pierna de pollo asada que baja en paracaídas rosa con
  una columna de luz. Se recoge pisándola: cura 40 % al que la toma y 15 % al
  compañero. Cae al azar al liberar gatos (7 % en Aventura, 40 % de los
  campeones, 2 de cada jefe) y como **última salvación**: si un héroe baja de
  25 % de vida, la Abuelita lanza uno cerca (1 por sala; 2 en Cuento). Dura 14 s
  en el piso y parpadea los últimos 3.
- **Campeones:** gatos más grandes, con aura roja y estrella dorada encima;
  2.3× de vida, 1.3× de daño y 3× de puntos.
- **Caer y levantarse:** si uno cae, el otro se acerca y en 1.8 s lo levanta.
  Si caen los dos, se acaba la partida.

### Matías y Gio juegan distinto (`reglas-mundo.js`)

- **Matías se planta:** quieto un momento entra en *foco* (círculo de luz):
  +50 % de daño y su **lupa** devuelve los disparos que le llegan de frente.
- **Gio corre:** al moverse deja un **hilo**; si encierra o cruza a varios gatos los
  jala y los junta. Matías les pega +35 % mientras están enredados.

### Las salas (`salas.js`)

Siete mundos × (3 salas largas + 1 de jefe). Cada sala larga mide 14.8 × 36 y
tiene **tres partes** separadas por barreras de estambre: al cumplir el objetivo
de una parte la barrera se deshace, el grupo avanza y la cámara lo sigue. Cada
parte tiene título, objetivo y líneas de diálogo al empezar y al terminar.

| Objetivo (`clave`) | Qué se hace |
|---|---|
| `liberar` | Liberar a todos los gatos |
| `ladron` | Atrapar al gato de la canasta antes de que escape |
| `migas` | Seguir un rastro hasta la pista de ese mundo |
| `nudos` | Cortar nudos: mientras vivan, de ellos salen gatos |
| `circulo` | Acompañar a un amigo dentro de su círculo mientras trabaja |
| `encender` | Quedarse un momento junto a cada farol, hongo, vela o runa |
| `campeon` | Un gato campeón con escolta |

**Jefes (`jefes.js`), uno por mundo:** el Gran Gato Ovillo rueda y se marea; la
Rama saca raíces donde tiembla el piso; el rayo de la bruja se devuelve con la
lupa; a los dobles hay que pegarles juntos; la Puerta se abre despertando runas;
el Caldero se vence pasando por cuatro puntos para tejer; el Espejo devuelve los
tiros cuando brilla.

**Punto de control.** Al caer se repite la sala con los mismos regalos (en
Leyenda se repite el mundo). Cada caída seguida en la misma sala da «ánimo»:
+12 % de daño y +10 % de aguante, hasta cuatro veces.

Las pistas se guardan en `villapug.pistas.v1` y se leen en el Diario.

### Cuando alguien cae, y cómo se evita que una sala se trabe

- **Solo:** si cae Matías, los controles pasan a Gio (`repartirMandos` en `motor.js`), con 1.8 s de protección y al menos 35 % de vida.
  Al levantarlo, el mando regresa a él. **De a dos:** los controles de quien cayó también mueven al compañero si este no se mueve.
- **Flecha guía** (`guiaSala` en `reglas-mundo.js`): señala al caído, la salida, lo que falta encender, las migas o el último gato.
- Si ya no hay gatos y falta un encargo, sale el cartel "¡Ya casi! Falta algo".
- Un gato (o el último nudo) que nadie toca en 20 s reaparece cerca. El círculo avanza solo, más lento, tras el doble de su tiempo.
- Pruebas: `node --test scripts/pruebas/bloqueos.test.mjs` (las 21 salas) y `node scripts/pruebas/relevo.mjs <carpeta> <ancho>x<alto> [mundo]`.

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
  animacion.js Poses, gestos y desenredo de los personajes
  plaza.js     Decorado del mundo 1 (plaza mexicana de noche, según la ilustración del autor)
  guion.js     Frases dentro de la partida y pistas de la bruja
  reglas-mundo.js  Objetivos por sala, ladrón, migas, foco, lupa e hilo
  jefes.js     Fases de los jefes
  salas.js     Las 63 partes: objetivo, textos y diálogos de cada una
  bestias.js   Conducta de los enemigos nuevos (acechador, trampero, sombra, cuervo)
  escultura.js, personajes.js  Personajes esculpidos
  escenarios.js  Piso, orillas y decorado de los mundos 2 a 7
  bestiario.js   Modelos de cuervo, nudo, jefes fijos, barrera, red y luces
  estilo.js    Todo el CSS (los tamaños de pantalla van al final)
  fuentes.js   Caprasimo y Fredoka incrustadas (licencia OFL 1.1)
  motor.js     Simulación (unidades de mundo), entrada, fases, IA de Gio
  modelos.js   Personajes, proyectiles, obstáculos y decorado con figuras three.js
  escena.js    Render three.js: cámara, luces, mundos, partículas y capa 2D
  sonido.js    WebAudio: efectos y cajita musical por mundo (sin archivos)
  interfaz.js  HUD, historia, regalos y pantallas en DOM puro + CSS propio
  aldea.js         Mundo abierto: mapa, vecinos, misiones, objetos, gatos sueltos, guardado
  aldea-escena.js  Pueblo en 3D (mismo WebGLRenderer), cámara que sigue, capa 2D y minimapa
src/components/VillaPug.jsx      Carcasa React: solo monta interfaz.js
src/app/juego-matias/page.js     Ruta; esconde el botón de WhatsApp y el cursor dibujado
scripts/armar-artifact.mjs       Aplana los módulos en un solo HTML
scripts/pruebas/                 Pruebas (sección 6)
```

Dependencias en una dirección: `interfaz → motor → (escena, sonido) → modelos → datos`.
El **motor nunca dibuja** y la **escena nunca decide**: la escena lee el
estado `E` cada cuadro y los `E.eventos` (disparo, impacto, liberado, runa…)
para lanzar partículas y sonidos.

### Contrato del motor

`crearJuego(lienzo, { onEstado, contenedor })` devuelve:

| Método | Qué hace |
|---|---|
| `empezar(modo, dificultad?, desde?)` | `1` solo (Gio IA) o `2` pareja; `cuento · aventura · leyenda`; `desde` = mundo donde continuar (da 2 regalos por mundo saltado) |
| `dificultad(clave?)` | Cambia y devuelve la dificultad (se guarda en `localStorage`) |
| `continuar()` | Cierra el panel de historia |
| `elegirCarta(i)` | Regalo 0-2 |
| `alternarPausa()`, `pausar()` | |
| `silenciar(bool)`, `silenciado()` | Se guarda en `localStorage` |
| `destruir()` | Quita listeners, WebGL y audio |
| `fase()` | `inicio · historia · jugando · pausa · carta · fin · victoria · arbol · aldea · charla · diario` |
| `arbol(abrir?)` | Abre/cierra el árbol de habilidades (solo desde inicio, fin o victoria) |
| `aprender(clave)` | Gasta puntos en una habilidad; devuelve `false` si no se puede |
| `reiniciarArbol()` | Devuelve todos los puntos gastados |
| `explorar()` | Entra al pueblo (mundo abierto) |
| `interactuar()` | Hablar con un vecino o cruzar un portal |
| `volverAldea()`, `otra()` | Tras perder una expedición: volver al pueblo o reintentar el portal |
| `salirAldea()` | Del pueblo a la pantalla de inicio |
| `irAMundo(n, sala)`, `estado()`, `pollo()`, `xp(n)`, `aldea()`, `terminarMundo()`, `adelantar(s, piloto)` | **Solo pruebas** |

`onEstado` recibe un resumen (`fase, modo, puntos, mundo, sala, heroes[], ayudantes[], runa, jefe, cartas, historia…`)
como mucho ~12 veces por segundo, solo cuando algo cambió. Incluye `banner`
(`{ id, tipo, titulo, sub }`): la interfaz lo muestra cuando cambia el `id`
("¡Sala liberada!", el nombre del jefe al aparecer, "¡Jefe liberado!").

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
- **Estelas:** cada proyectil arrastra una cinta de luz plana (textura de
  lágrima, aditiva) que se alarga con la velocidad; la del súper es dorada y
  el doble de ancha, con halo y chispas.
- **Impactos:** número de daño pequeño en cada golpe; el crítico sale grande
  ("¡20!") con destello naranja, más chispas en la dirección del golpe y un
  pequeño hit-stop. Los gatos reciben un empujón hacia atrás (los jefes no).
- **Al despejar:** cartel "¡Sala liberada!" con rayos que giran y confeti, aros
  dorados y fuegos artificiales de estambre de colores.
- **Regalos:** la Abuelita dice una frase en un globo; las cartas entran
  volteándose; las **raras** (borde azul) y **épicas** (borde morado) tienen un
  brillo que las cruza. La elegida crece con un borde dorado, las otras caen y
  sale confeti antes de aplicarse.
- **Efectos de cómic por ataque** (capa 2D, `fx2d` en `escena.js`):
  - Matías: tres **arcos de ladrido** salen del hocico; al pegar, **estrella
    "¡pum!"** y astillas de hueso.
  - Gio: tres **zarpazos** curvos; el ovillo deja un **hilo naranja ondulado** y
    al pegar hace un **remolino** de estambre.
  - Corazones: laten en vuelo y revientan en un corazón.
  - Súper: hilo dorado. Estambre enemigo: hilo morado y salpicadura al escupir.
  - Pug que embiste: **líneas de velocidad** y polvo. Tejedor: partículas que se
    juntan mientras carga.
- **Diseño «papel picado y talavera»:** contorno tinta, paneles color cal con franja
  de azulejo, y cempasúchil, bugambilia, turquesa y azul talavera. El **morado se
  reserva para el hechizo y los jefes**. Títulos en Caprasimo, texto en Fredoka.
  La portada usa la ilustración del autor a pantalla completa; entre pantallas
  cruza un ovillo rodando (`telon()`).
- **Movimiento reducido:** botón en la pausa (se guarda en `localStorage`):
  sin sacudida y con destellos y viñeta suaves.

### Detalles que conviene no romper

- **Pantalla completa en todos los tamaños:** el marco ya no tiene `max-width`
  (ni en el artifact ni en `VillaPug.jsx`). La cámara (`distanciaCamara`)
  encuadra la arena por ancho o por fondo, así que en pantallas anchas se ve la
  aldea a los lados. Los paneles y el HUD crecen con `zoom` según el alto
  (tablet/laptop/PC); las filas del HUD miden como máximo 620 px y van
  centradas. En celular acostado (alto ≤ 520 px) los paneles se compactan, se
  oculta la descripción del inicio y los regalos van en dos columnas.
  Probado en 1920×1080, 1366×768, 1180×820, 820×1180, 844×390 y 390×844.

- **Sin `setPointerCapture`** en el lienzo: se tragaba el `click` de los botones.
- **`:where(.vp) button`** en el CSS: con `.vp button` la regla base ganaba en
  especificidad a `.vp-btn` y los botones salían sin color.
- **El destello de golpe dura la primera parte del golpe** (`k·2.5−1.5`): si no,
  un gato que recibe disparos seguidos se queda blanco todo el rato.
- **Nombres únicos entre módulos:** el artifact junta todo en un mismo ámbito;
  `armar-artifact.mjs` falla si dos módulos declaran el mismo nombre.
- **La capa 2D va justo encima del lienzo 3D** y **debajo** del HUD y las
  pantallas, y solo pinta en fase `jugando`: antes las barras de vida salían
  encima del panel de regalos.
- **El cartel se esconde con `animationend`**, no con un reloj fijo: con
  WebGL por software la animación CSS arranca tarde y un reloj la cortaba.
- **Ningún módulo re-exporta** (`export { X } from`): no sobrevive al aplanado.

### Mundo abierto (aldea.js + aldea-escena.js)

Botón **"Explorar Villa Pug"** en el inicio. Un pueblo de 68×68 unidades con
siete zonas (Plaza, Casa de la Abuelita, El Callejón, Orilla del Bosque,
Camino de Raíces, Colina de Cristal, Pantano Púrpura), caminos de tierra y
**cinco portales**: cada uno lleva a uno de los mundos de combate. Al cruzar
un portal el motor arranca una **expedición** a ese mundo
(`empezar(modo, dif, mundo)`); al terminar su cierre vuelve al pueblo junto al
portal y la misión pasa a "reportar". Si pierden, la pantalla de fin ofrece
"Volver al pueblo" o "Reintentar el portal".

- **Regla de combate igual:** quieto, Matías lanza huesos solo; Gio lo sigue
  y lanza ovillos (en modo 2 lo maneja la segunda persona). Gatos hechizados
  rondan cada zona según el avance y persiguen a Matías si lo ven. Si Matías
  se desmaya, despierta en casa de la Abuelita. La vida se recupera lejos del
  peligro.
- **Experiencia:** gatos liberados (10-14) y misiones suman al mismo árbol de
  habilidades; los bonos del árbol (vida, daño, velocidad, cadencia, crítico)
  se aplican también en el pueblo.
- **Guía:** marcador "!" (misión nueva) o "?" (reportar) sobre los vecinos,
  aro dorado en el piso, flecha en el borde con la distancia y minimapa.
- **Diálogos:** usan el mismo panel del cuento (`fase 'charla'`).
- **Guardado:** `villapug.aldea.v1` = `{ mision, paso, cuenta, recogidos, x, z, fin }`.

| # | Misión | Quién | Objetivo | XP |
|---|---|---|---|---|
| 1 | La banca vacía | Chopper | Hablar | 30 |
| 2 | La bufanda a medio terminar | Topper | Recoger 6 ovillos | 90 |
| 3 | Ojos púrpura | Darwin | Liberar 5 gatos en el Callejón | 120 |
| 4 | Huellas púrpura | (sola) | Seguir 4 huellas hasta el portal | 80 |
| 5 | La Banca de la Abuelita | (sola) → Chopper | Expedición al mundo 1 | 200 |
| 6 | El Bosque de los Susurros | Chopper → Chuy | Expedición al mundo 2 | 250 |
| 7 | Luz del bosque | Jesús | Recoger 5 hongos luminosos | 150 |
| 8 | La Cabaña de Lana | (sola) → Abuelita | Expedición al mundo 3 (rescata a la Abuelita y a Chopper) | 280 |
| 9 | El Bosque Lejano | (sola) → Abuelita | Expedición al mundo 4 (rescata a Topper) | 320 |
| 10 | Bosque libre | Maya | Liberar 8 gatos en el bosque | 200 |
| 11 | La Puerta de Raíces | (sola) → Abuelita | Expedición al mundo 5 | 420 |
| 12 | Ingredientes estables | Darwin | 6 bellotas doradas | 220 |
| 13 | El Caldero | (sola) → Abuelita | Expedición al mundo 6 | 600 |
| 14 | Sonrisas que no llegan | Abuelita | Hablar: ese Matías no es Matías | 150 |
| 15 | El reflejo equivocado | Maya | Liberar 8 gatos en la Colina de Cristal | 320 |
| 16 | La Jaula del Espejo | (sola) | Expedición al mundo 7 → fin del capítulo | 900 |

`mision` se guarda como índice: las misiones nuevas van **siempre al final**.
Quien ya había terminado el capítulo corto (11 misiones) sigue en la 12, y
conserva todos sus videos (`villapug.capitulos.v2`).

Quién está en el pueblo (`presente` en `aldea.js`): la Abuelita vuelve al
completar el mundo 3; los gemelos se van con el grupo al empezar la misión 8;
Chopper vuelve con la Abuelita y Topper al completar el mundo 4. Los portales ya
abiertos se pueden repetir para ganar experiencia.

**Arte.** `pueblo-natura.js` (árboles por especie, pasto, flores, milpa, agua,
piso y mapa) y `pueblo-arte.js` (iglesia, alcaldía, kiosco, casas, puestos,
molino, portales, animales). Todo es código. Lo que tapa a Matías se vuelve
transparente a su alrededor (`MIRILLA`).

**Qué se puede hacer (`SITIOS`, `BOTONES`, `RUTINAS` en `aldea.js`).** Tocar el
kiosco (los vecinos bailan), beber de la fuente (cura), sonar la campana, comer
galletas (velocidad), pedir un deseo en el pozo, asomarse al muelle, leer el
tablero y buscar los 12 botones de la Abuelita. Los vecinos tienen rutinas. El
diario trae un mapa: tocar un lugar ya visitado lleva ahí (`juego.viajar`).

**Peso.** Solo se dibujan las plantas cercanas (`recortarPlantas`): de 0.7 a
0.95 millones de triángulos por cuadro en teléfono y hasta 1.3 en laptop, con
sombras. Si el equipo baja de unos 33 cuadros por segundo durante 4 segundos,
`cuidarFluidez` reduce nitidez y sombras, y después quita el pasto. No está
medido en un teléfono real.

**No romper:** el pueblo y el combate comparten el `WebGLRenderer`
(`escena.render`); cada uno tiene su `Scene`, su cámara y su capa 2D, y al
cambiar de modo la otra capa se limpia (`escena.limpiarCapa`,
`vistaAldea.mostrar`). La decoración se genera con semilla fija y deja libres
vecinos, portales y objetos de misión (lo comprueba la simulación de prueba).

---

### Otras tierras, galletas y minijuego

El pueblo ya no es el único mundo abierto. Tres arcos llevan a tres tierras con historia propia.
Son historias inventadas para el juego, no vienen del video; no contradicen el cuento.

| Tierra | Se abre | Historia | Vecinos | Se rescata |
|---|---|---|---|---|
| **Bosque Hondo** | al rescatar a la Abuelita (mundo 2) | 8 misiones: buscar a la Abuelita, que volvió al bosque de noche | Doña Vela (búho), Bruma (loba, te acompaña y pelea), Don Roble (oso) | lobos |
| **Costa Caracola** | desde la misión 4 del pueblo | 6 misiones: el faro que se quedó sin luz | Capitana Concha (tortuga), Capitán Pelayo (pelícano), Xochi (ajolote) | cangrejos |
| **Valle de Medianoche** | tras el mundo 3 | 7 misiones: ofrendas apagadas y El Descosido | Izel (xolo), Doña Cempa (catrina gatuna) | ánimas |

Quien ya terminó el Capítulo 1 las encuentra todas abiertas.

- **Datos:** `tierras.js` (zonas, misiones, decorado, `FAUNA`). **Reglas:** `aldea.js`, que sirve para cualquier mapa (`crearAldea({ mapa })`).
- **Dibujo:** `aldea-escena.js` + un módulo de arte por tierra (`arte-hondo.js`, `arte-costa.js`, `arte-medianoche.js`; contrato en `docs/PLAN_TIERRAS.md`). El pueblo queda siempre armado; las demás se arman al llegar y se sueltan al irse.
- **Guardado:** cada tierra en `villapug.tierra.<clave>.v1`. Las misiones se guardan por número: agrega las nuevas al final.
- **El Descosido** (`A.descosido`): no se le puede ganar. Corre 1.36 veces lo que Matías; solo se escapa entrando a la luz de una ofrenda encendida (radio 3.3). Se le puede aventar un ovillo una vez por persecución. Si alcanza a Matías, quita hasta 15 galletas y Matías despierta en una luz. La feria es zona segura.
- **Galletas** (`bolsa.js`, `villapug.bolsa.v1`): dan misiones, gatos libres, galletas tiradas, tesoros, canastas, salas de combate (10) y mundos (60). Quien ya había jugado recibe un regalo único (40 + 25 por misión hecha).
- **Tienda** «Estambres y Trapitos» (`ropa.js`, `boutique.js`): sombreros, lentes, cuello, espalda, pelaje y huellas para Matías y Gio. La ropa se ve en el pueblo, en los combates y en los retratos.
- **La Canasta de la Abuelita** (`canasta.js`, `canasta-vista.js`): juntar tres. 20 niveles y luego infinitos. Se juega junto a la plaza, desde el diario y en tres misiones.
- **Sonidos de lugar:** `voces()` en `motor.js` hace sonar a los animales y vecinos que quedan a menos de 11 pasos.

Pruebas: `tierras.test.mjs`, `canasta.test.mjs`, `ropa.test.mjs` y, en navegador, `viajar.mjs <carpeta> <tamaño> <hondo|costa|medianoche|locales|coco|arcos|aldea>` (`locales` compra una boina con toques; `arcos` cruza y regresa; `coco` se deja alcanzar), `boutique.mjs` y `canasta.mjs`.

### Mapas ilustrados y caminos

- **Retratos (`public/villa/mapas/*.webp`):** son fotos del propio mundo 3D vistas en ángulo. Se hornean con
  `node scripts/armar-artifact.mjs --local && node scripts/hornear-mapas.mjs` (menos de un minuto) y **hay que repetirlo
  cada vez que cambie el arte de una tierra**. Después se arma el artifact normal, que los lleva incrustados.
- **`mapa-vista.js`** pone encima el pergamino, el listón con el nombre, la rosa de los vientos y nubes sobre lo no visitado.
  Lo usan el diario, el mapa en grande, el minimapa (solo el retrato) y el letrero de viaje. Mientras carga el retrato se ve el mapa viejo.
- **Mapa en grande:** el mismo marco se muda a `data-mapa-sala` y regresa al cerrar. Los nombres se apartan de las caras (`separarPines`).
- **`arte-caminos.js`:** orillas de camino por tierra, letreros en los cruces y sombras de nubes o rayos de luz.
- **Criaturas (`criaturas.js`):** las aves tienen gestos propios (`acicala`, `sacude`, `ladea`, `aletea`) y abren el pico al hablar.
- Detrás del diario y del árbol el pueblo se dibuja solo de vez en cuando, para no gastar batería.
- Prueba: `node scripts/pruebas/mapa.mjs <carpeta> <ancho>x<alto> <aldea|hondo|costa|medianoche>`.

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
| Ladrón | 60 | 4.1 | — | Huye con las galletas |
| Acechador | 34 | 2.1 | 26 | Se hace pasar por arbusto y brinca |
| Trampero | 30 | 1.7 | 26 | Lanza redes que hacen lento |
| Pug de niebla | 38 | 2.5 | 30 | Cambia de lugar al primer golpe y a media vida |
| Cuervo | 24 | 3.4 | 24 | Vuela, da vueltas y se deja caer |
| Nudo | 105 | 0 | 12 | No ataca: de él salen gatos |

Jefes (vida base): Ovillo 1050, Rama 1150, Bruja 1100, dobles 620 cada uno,
Puerta 1350, Caldero 1450, Espejo 1500. Cuántos gatos trae cada parte lo decide
`plantillaActo` (`datos.js`) y cuánto se endurecen, `escalaSala`.

### Dificultad (`DIFICULTADES`)

| | Cuento | Aventura | Leyenda |
|---|---|---|---|
| Gatos por parte (×) | 0.85 | 1.2 | 1.6 |
| A la vez (máx.) | 6 | 10 | 13 |
| Segundos entre apariciones | 0.75 | 0.5 | 0.3 |
| Vida / daño / velocidad de gatos | ×0.9 / ×0.8 / ×0.95 | ×1.25 / ×1.3 / ×1.1 | ×1.65 / ×1.9 / ×1.22 |
| Recarga de los que disparan | ×1.15 | ×0.82 | ×0.62 |
| Campeones | no | 9 % | 17 % |
| Pollito al liberar | 8 % | 3.5 % | 2 % |
| Pollitos de salvación por sala | 2 | 1 | 0 |
| Al caer | se repite la sala | se repite la sala | se repite el mundo |

**Medido con el bot** (`simular.mjs`, campaña de siete mundos): Cuento, 3–6 min
por mundo y casi sin caídas; Aventura, 5–19 min por mundo y 0–6 caídas; en
Leyenda el bot no pasa. Nivel al terminar el capítulo en Aventura: 60 a 70. El
bot varía mucho según los regalos que le toquen; una persona no juega igual.

### Regalos de la Abuelita

Doble disparo (×4, épica), A los lados (rara), Cola de ojo (rara), Rebote (×3,
rara), Aguja fina (×3), Patitas veloces (×5), Mordisco (×5), Zapatitos (×4),
Croquetas (×9), Olfato de detective (×2, épica), Bufanda mágica (×3), Abrazo
(×3), Disparo estelar (×3, rara: el súper sale cada 5.º, 4.º y 3.º disparo). Se aplican a los dos héroes.
Los íconos son estilo calcomanía (contorno oscuro + relleno blanco + detalle de
color) y la carta muestra en rayitas cuántos niveles llevan y cuál suma.

### Árbol de habilidades (RPG)

28 habilidades, 7 por rama. Cada nivel de experiencia da 1 punto; llegar al nivel
n pide `60(n-1) + 35(n-1)²` de experiencia. Basta **uno** de los caminos que se
indican para abrir la siguiente. Los puntos se pueden devolver todos. Los datos
viven en `datos.js`, el dibujo en `arbol-vista.js` y las pruebas en
`scripts/pruebas/arbol.test.mjs`.

**Detective** (Matías pega más fuerte)

| Habilidad | Al máximo | Niveles | Costo | Se abre con |
|---|---|---|---|---|
| Colmillos afilados | +24 % de daño | 3 | 1 | — |
| Ojo de detective | +12 % de críticos | 3 | 1 | Colmillos afilados |
| Lupa mágica | Críticos ×2.6 | 1 | 2 | Ojo de detective |
| Gran ladrido | 2 tiros antes | 2 | 2 | Lupa mágica |
| Patas firmes | +50 % de rapidez | 2 | 1 | Ojo de detective |
| Espejo de la verdad | +60 % de fuerza y recarga | 2 | 2 | Patas firmes |
| Caso resuelto | Libera con 20 % de vida | 1 | 3 | Gran ladrido o Espejo de la verdad |

**Agilidad** (Gio corre, enreda y esquiva)

| Habilidad | Al máximo | Niveles | Costo | Se abre con |
|---|---|---|---|---|
| Patitas ligeras | +15 % de velocidad | 3 | 1 | — |
| Reflejos | +18 % de rapidez al disparar | 3 | 1 | Patitas ligeras |
| Esquiva felina | 16 % de esquivar | 2 | 2 | Reflejos |
| Doble desde el inicio | Doble disparo al empezar | 1 | 3 | Esquiva felina |
| Hilo veloz | +40 % de recarga | 2 | 1 | Reflejos |
| Nudo ciego | +70 % de tiempo enredados | 2 | 2 | Hilo veloz |
| Siete vidas | Una salvada por sala | 1 | 3 | Doble desde el inicio o Nudo ciego |

**Cuidado** (Más vida para los dos)

| Habilidad | Al máximo | Niveles | Costo | Se abre con |
|---|---|---|---|---|
| Suéter tejido | +30 de vida | 3 | 1 | — |
| Caldo de pollo | +20 % de curación | 2 | 1 | Suéter tejido |
| Canasta llena | +6 % de que caiga una | 2 | 2 | Caldo de pollo |
| Abrazo de abuela | 1 escudo por sala | 1 | 3 | Canasta llena |
| Té de canela | +15 % de vida por sala | 3 | 1 | Caldo de pollo |
| Remiendo | +10 de vida por escudo | 1 | 2 | Té de canela |
| Canción de cuna | Una vez por sala | 1 | 3 | Abrazo de abuela o Remiendo |

**Equipo** (La runa, los cachorros y los regalos)

| Habilidad | Al máximo | Niveles | Costo | Se abre con |
|---|---|---|---|---|
| Patas unidas | 3 gatos menos | 3 | 1 | — |
| ¡Levántate! | +50 % de rapidez | 2 | 1 | Patas unidas |
| Abuelita generosa | 4 regalos | 1 | 2 | ¡Levántate! |
| Fortuna | +30 % de experiencia | 2 | 2 | Abuelita generosa |
| Cachorros valientes | +60 % de daño de los amigos | 2 | 1 | ¡Levántate! |
| Runa que cura | +30 % de vida | 2 | 2 | Cachorros valientes |
| Mejor juntos | +15 % de daño juntos | 1 | 3 | Fortuna o Runa que cura |


---

## 6. Verificación

```bash
node --test "scripts/pruebas/*.test.mjs"          # reglas y partidas guardadas (sin navegador)
node scripts/armar-artifact.mjs --local           # antes de las que siguen
node scripts/pruebas/simular.mjs  todos 1 aventura   # campaña completa sin navegador: tiempos, caídas y nivel
node scripts/pruebas/jugar.mjs    /tmp/f 390x844 0 1 cuento   # bot en el navegador: mundo, jugadores, dificultad; foto de cada parte
node scripts/pruebas/jefe-veces.mjs 3 10 cuento 2   # repite una pelea de jefe: cuánto tarda y cuántas caídas
node scripts/pruebas/sonido.mjs   dedo            # botones y volumen con toques reales
node scripts/pruebas/momentos.mjs /tmp/f 390x844  # jefe, ladrón, hilo, lupa y pista
node scripts/pruebas/pueblo.mjs   /tmp/f 390x844  # misión → portal → combate → regreso
node scripts/pruebas/explorar.mjs /tmp/f 390x844  # lugares, botones, mapa y viaje
node scripts/pruebas/vistas-pueblo.mjs /tmp/f 390x844 plaza,bosque   # fotos y peso por zona
node scripts/pruebas/cine.mjs     /tmp/f 390x844 32   # video a pantalla completa
node scripts/pruebas/pantallas.mjs /tmp/f 390x844 a   # a: inicio…cierre · b: árbol, pueblo, diario
node scripts/pruebas/foto.mjs     /tmp/f 390x844 0 3 4   # una sala concreta
```

Fallan con cualquier error de consola. Nada de esto mide qué tan divertido es ni
la fluidez en un teléfono real.

Una sola partida del bot no prueba nada: los dobles de sombra (mundo 4) tardan de medio minuto a
13 minutos según el azar. Antes de culpar a un cambio, repite la pelea en las dos versiones con `jefe-veces.mjs`.

---

### Sonido, retratos y siluetas

- **Sonido** (`sonido.js`): canales de música, efectos y ambiente. Un tema por
  mundo y uno del pueblo; voces por personaje, pasos según el piso, agua y
  pájaros. Se guarda en `villapug.volumen.v1`. La clave vieja `mudo.v1` ya no se lee.
- **Voces:** cada sílaba dice la vocal que se está escribiendo (`voz(quien, vocal)`). Los
  vecinos tienen sonidos propios al pasar cerca: la Abuelita tararea y choca las agujas,
  Darwin prueba el guiso, Chuy pica y silba, Maya riega y canta, los gemelos ladran agudo.
  `sonidos-nuevos.mjs` mide que todos suenen y que ninguno se pase de volumen.
- **Prueba de sonido:** `node scripts/pruebas/sonido.mjs raton` (y `dedo`) toca los
  botones de verdad y mide la señal. Un `.click()` por código no detecta el error
  que hubo: el HUD rehacía el ícono 10 veces por segundo y se comía el toque. Por eso
  `pintarSonido`, `pintarArbol` y los pines del mapa solo escriben si algo cambió.
- **Retratos** (`retratos.js`): fotos de los modelos 3D tomadas al abrir el juego,
  con un segundo render que se cierra al terminar. Si falla, quedan los dibujos SVG.
- **Siluetas** (`conSilueta` en `modelos.js`): sustituyen a la mirilla que abría un
  hoyo en las casas. Orden de dibujo: escenario 0, silueta 2, personaje 3, pasto 4.

## 7. Skills instaladas

En `.claude/skills/` (detalle, origen y licencias en su `README.md`). Cada
archivo se revisó antes de copiarlo.

| Para qué | Skills |
|---|---|
| Diseño y UI | frontend-design, game-visuals, game-ui-ux, frontend-ui-engineering, web-design-guidelines |
| Juego | game-feel, level-design, input-systems, audio-design, roguelike |
| three.js y rendimiento | threejs-scene-setup, threejs-materials-lighting, performance-optimization |
| Verificar | webapp-testing, web-game-playtest, verification-before-completion, systematic-debugging |
| Forma de trabajar | writing-plans, incremental-implementation, test-driven-development, brainstorming, receiving-code-review |
| Arquitectura y calidad | architecture, testing-strategy, documentation, tech-debt |
| Revisión de diseño | design-critique, accessibility-review, design-system |
| Juego (2.ª tanda) | camera-systems, shader-programming, dialogue-systems, visual-novel, create-game-assets, game-ai, rpg, threejs-gltf-loading, physics-tuning, save-systems |

Estándar del equipo: la página «Skills» de Notion. De ahí se revisó
`chaseai-yt/council` (MIT, sin riesgos) pero **no se instaló**: necesita las
CLI de Codex y Gemini, que este entorno no tiene; sirve en la máquina propia.
**Unreal Engine 5 no se usa**: su salida no corre en un navegador ni en el link
de claude.ai, y su editor pide una GPU y decenas de GB. El salto de calidad se
hizo dentro de three.js (posprocesado, clips, efectos).

---

## 8. Hoja de ruta

### Siguiente
- **Capítulo 2 · La Fuga y la Promesa:** Matías, Chopper y Topper escapan de la
  jaula y buscan volver a Villa Pug; dirección de arte steampunk de cañones,
  minas y trenes (referencias del autor). Enemigos: mineros hechizados.
- **Pasado de la bruja:** falta que el autor lo apruebe; por ahora solo hay pistas ligeras.
- **Abuelita en escena:** que aparezca en 3D tejiendo junto a la puerta al repartir regalos.
- **Rendimiento en teléfonos viejos:** bajar sombras y contornos si los FPS caen
  (cada pieza con contorno son dos dibujos).

### Más adelante
- Más ramas del árbol y habilidades activas con botón.
- Mundo abierto: día y noche, más tierras, más ropa y muebles para la casa de la Abuelita.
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
