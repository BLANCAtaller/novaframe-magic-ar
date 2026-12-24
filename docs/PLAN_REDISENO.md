# Plan de rediseño de Villa Pug

**Estado: propuesto. No se escribe código del juego hasta que el autor lo apruebe.**

Meta: que el Capítulo 1 se sienta como jugar el cuento, no como una partida con
el cuento pegado al principio y al final.

## 1. Lo que encontré al leer el proyecto

| # | Hallazgo | Dónde |
|---|---|---|
| 1 | **El juego contradice el cuento.** La pelea contra la bruja ocurre en la cabaña (2:04–3:35) y ahí huye como cuervo. En el juego, la cabaña tiene de jefe a un gato gigante y la bruja «vuelve» en el mundo 5, donde el cuento tiene al caldero. | `MUNDOS` en `datos.js` |
| 2 | Cuatro de los cinco jefes son el mismo gato con el mismo único ataque. | `guardian` |
| 3 | Las salas de todos los mundos piden lo mismo: liberar a todos. Cambia el color, no lo que haces. | `prepararSala` |
| 4 | Solo dos enemigos comunes tienen conducta propia (tejedor y pug). Los demás caminan hacia ti. | `avanzarEnemigo` |
| 5 | Matías y Gio juegan casi igual: cambian números y proyectil. | `HEROES` |
| 6 | La bruja no tiene motivo. «Quiere una bufanda» y ya. | diálogos |
| 7 | Las habilidades de Darwin, Chuy, Jesús y los gemelos se cuentan, pero nunca se juegan. | mundo 5 |
| 8 | La cámara de combate está tan arriba que se ven sombreros y espaldas, no caras. Mejorar animación sin arreglar esto se notaría poco. | `INCLINACION` 58° |
| 9 | Todo camina con el mismo ciclo. Los gatos liberados cambian de modelo de golpe; no hay animación de desenredarse. | `posar`, `sincronizar` |
| 10 | El inicio junta logo, texto, nivel, dificultad, tres modos y controles en una pantalla. En el HUD el nombre del mundo sale cortado. | `interfaz.js` |

## 2. Historia

### Direcciones que consideré

- **A. El frío de la bruja (elegida).** La bruja tiene un motivo y cada mundo
  revela un pedazo.
- **B. El caso del detective.** Todo como investigación con pistas y
  sospechosos. Queda bien con Matías, pero el cuento revela a la culpable en la
  cabaña: a la mitad ya no habría misterio.
- **C. Los dobles entre nosotros.** Empezar con los impostores. Muy intrigante,
  pero arruina la sorpresa del epílogo.

De B tomo las pistas como objetos que se encuentran; de C, señales sutiles de
los dobles antes del final.

### Lo que se agrega (ampliación propia, sujeta a aprobación)

El cuento dice que ella quiere «una bufanda mágica para el invierno», que usa
una aguja como varita y que las agujas de la Abuelita son de madera antigua. De
ahí sale todo:

- La aguja de la bruja y las de la Abuelita son **del mismo juego**. De jóvenes
  tejían juntas en la Banca.
- La bruja quiso tejer más rápido con magia. Su estambre salió púrpura:
  precioso, pero **no calienta**. Se fue avergonzada y nadie la buscó.
- Lleva años con frío. Por eso roba a la Abuelita: necesita algo tejido con
  cariño. Por eso hechiza gatos: son calientitos y así no se le van.
- No se vuelve buena. Huye, como en el cuento, y deja a los dobles. Pero el
  jugador entiende por qué, y queda sembrado el Capítulo 2.

### Arcos

| Personaje | Empieza | Termina |
|---|---|---|
| Matías | Cree que un detective resuelve solo | Pide ayuda: la puerta solo se abre entre todos |
| Gio | Llega sola, no confía | Dice «mi familia» por primera vez |
| Abuelita Mona | Rescatada | La que manda; carga la culpa de no haber buscado a su amiga |
| Chopper y Topper | Los que se comieron las pistas | Los que rompen la red y, al final, la jaula |
| La bruja | Una risa detrás de una puerta | Alguien con frío que eligió mal |

### Cómo se cuenta

- Diálogos cortos **dentro** de las salas (globos que no detienen el juego).
- Una pista por mundo que se guarda en el Diario del detective con ilustración.
- Los clips del video siguen al abrir y cerrar cada mundo.
- **Epílogo jugable** (7:38–8:12): Matías con Chopper y Topper atrapados en la
  jaula; juntan las patas y rompen la runa. Hoy solo se lee.

## 3. Jugabilidad

### Direcciones que consideré

- **A. Una regla nueva por mundo, sacada del cuento (elegida).**
- **B. Más roguelike:** mapas al azar y muchas más cartas. Rejugable, pero
  diluye la historia.
- **C. Más RPG:** equipo, inventario, tiendas. Mucho menú para jugar dos en un
  teléfono.

De B tomo elegir camino entre salas.

### Los cinco mundos

| Mundo | Regla propia | Enemigo nuevo | Jefe |
|---|---|---|---|
| 1. La Banca | Enseña a jugar. Migas que llevan a una pista escondida | Gato ladrón: toma galletas y huye | **Gran Gato Ovillo**: rueda y choca; al chocar queda mareado y es cuando se le pega |
| 2. Bosque de los Susurros | Arbustos que susurran antes de que salte alguien; hongos que se encienden al dispararles y alumbran | Gato acechador: ataca por la espalda | **La Rama Espinosa**: raíces que marcan el piso; se vence soltando el hilo púrpura |
| 3. La Cabaña de Lana | Hilos tensos que frenan; se cortan a disparos | Tejedora: tiende hilos entre dos puntos | **La Bruja**: rayo verde que la lupa devuelve si Matías está quieto; charcos de estofado de Darwin; al final, cuervo |
| 4. El Bosque Lejano | «Manténganse juntos»: la aguja de la Abuelita alumbra; fuera de la luz hace frío | Sombra: copia tus pasos con retraso | **Los dobles de sombra**: se mueven como espejo de ustedes |
| 5. La Puerta y el Caldero | La puerta se abre con las habilidades de todos, una sala por paso | Guardián de runa: solo se le pega por un lado | **El Caldero**: hilos salvajes; se gana tejiendo el portal entre los dos |

Tres salas por mundo con objetivos distintos: liberar, proteger, rescatar,
aguantar o resolver. No todas son «libera a todos».

### Matías y Gio dejan de ser iguales

- **Matías, el que se planta:** cuanto más rato quieto, mejor apunta. Su lupa
  devuelve proyectiles si vienen de frente.
- **Gio, la que se mueve:** al correr va dejando un hilo; al detenerse lo jala y
  junta a los gatos que cruzó.
- **Juntos:** los que Gio junta reciben más daño de Matías. La Runa de las Patas
  se queda. Con un solo jugador, Gio hace su parte sola.

### Decisiones que importan

- **Invitado:** antes de cada mundo se elige a un vecino ya disponible (Darwin,
  Chuy, Jesús, Maya) con una ayuda propia.
- **Camino:** después de algunas salas hay dos puertas; se ve qué hay detrás
  (regalo, pista o descanso).
- **Regalos con nombre:** algunos solo de Matías, de Gio o de los dos juntos, y
  combinaciones que cambian el ataque, no solo suben números.

## 4. Animación

1. **Cámara primero:** bajar de 58° a unos 48–50° para ver caras, siempre que la
   arena completa siga cabiendo en un celular vertical. Acercamientos breves en
   jefes y rescates.
2. **Tres tiempos en cada ataque:** anticipación, golpe y recuperación, con
   curvas propias. El disparo sale al instante; la anticipación no puede
   sentirse como retraso.
3. **Peso por personaje:** el pug bambolea, la gata va elástica, el gordo
   retumba, la sombra se desliza.
4. **Desenredarse:** el hilo se tensa, gira, revienta y el pelaje recupera su
   color. Se une el modelo hechizado con el libre.
5. **Caras:** cejas, ojos y boca que cambian (susto, enojo, gusto, cansancio).
6. **Transiciones:** un ovillo que cierra y abre la pantalla entre lugares.
7. Todo respeta **Movimiento reducido**.

## 5. Diseño general

- Inicio con una acción principal, «Continuar el cuento». Lo demás, en segundo
  nivel.
- HUD más ligero: nombre del mundo completo al entrar y luego solo el avance.
- Un solo sistema de color, letra y espacios, documentado.
- Diario del detective como libro con pistas e ilustraciones.
- Los tamaños actuales no pueden empeorar: PC, laptop, tablet y celular en
  vertical y acostado.

## 6. Decisión de arquitectura (ADR-1)

**Contexto.** `motor.js` tiene 1 404 líneas y `escena.js` 1 761. Meter ahí cinco
reglas de mundo y cinco jefes los volvería inmanejables.

**Opciones.** (a) Seguir agregando `if` a esos archivos: rápido hoy, frágil
mañana. (b) Reescribir el motor: alto riesgo de perder lo que ya gusta.
(c) Sacar lo nuevo a módulos con un contrato chico.

**Decisión propuesta: (c).** Se mantiene la regla de oro: el motor simula y emite
eventos; la escena dibuja.

| Archivo nuevo | Contiene |
|---|---|
| `guion.js` | Diálogos, pistas y globos de sala |
| `enemigos.js` | Conducta de cada enemigo |
| `jefes.js` | Fases de cada jefe |
| `reglas-mundo.js` | La regla propia de cada mundo |
| `animacion.js` | Curvas, poses y gestos (sale de `escena.js`) |

**Consecuencias.** Más archivos que registrar en `armar-artifact.mjs`, y nombres
únicos en todos. Mover código sin cambiar conducta es el primer paso y se prueba
aparte.

**Guardado.** Las claves `villapug.*` se conservan. A `aldea.v1` se le agregan
campos con valores por omisión; nunca se borra. Quien ya terminó el capítulo
conserva nivel, árbol y misiones.

## 7. Etapas

Cada una termina jugable, con el artifact actualizado, la documentación al día y
un commit.

| Etapa | Qué se hace | Está lista cuando |
|---|---|---|
| **0. Base** | Pruebas al repo; partidas guardadas de ejemplo; mover código a módulos sin cambiar nada | El bot da el mismo resultado antes y después; las partidas viejas abren |
| **1. Mundo 1 completo** | La Banca con todo: historia, pistas, gato ladrón, jefe nuevo, cámara, animación de Matías y Gio, desenredo | Se juega de principio a fin; el autor lo prueba y da el visto bueno del estilo |
| **2. Bosque y Cabaña** | Mundos 2 y 3, la bruja en su lugar, lupa e hilo | Cada jefe se vence en las tres dificultades; ningún diálogo contradice el cuento |
| **3. Bosque Lejano, Puerta y Caldero** | Mundos 4 y 5, invitados, caminos | La puerta se puede resolver con 1 y con 2 jugadores |
| **4. Epílogo y pueblo** | Epílogo jugable; misiones y charlas del pueblo ajustadas a la historia | Recorrido completo del inicio al «Fin del Capítulo 1» sin trabarse |
| **5. Pantallas** | Inicio, HUD, diario, regalos, transiciones | Seis tamaños sin cortes ni desbordes; revisión de accesibilidad |
| **6. Pulido** | Equilibrio, sonido, rendimiento, repaso final | Todas las pruebas en limpio; resumen de lo que no se pudo comprobar |

La etapa 1 es el punto de control: si el estilo no convence, se corrige ahí y no
después de hacer cinco mundos.

## 8. Cómo se comprueba

- **Reglas sin pantalla:** simulaciones de jefes, reglas de mundo y guardado.
- **Jugando:** un bot en celular y PC, con 1 y 2 jugadores, y el recorrido
  misión → portal → combate → regreso.
- **A la vista:** capturas de cada mundo y de los seis tamaños; cuadros seguidos
  de cada animación importante.
- **Las dos versiones:** artifact local y `/juego-matias`.
- **No se puede comprobar aquí:** fluidez en un teléfono real, cómo carga el link
  de claude.ai y si se siente divertido. Eso lo tiene que probar el autor.

## 9. Riesgos

| Riesgo | Qué se hace |
|---|---|
| Bajar la cámara y que la arena ya no quepa en vertical | Se prueba antes que nada en la etapa 1; si no cabe, cámara que sigue al grupo |
| Más efectos y que vaya lento | Medir dibujos y partículas por sala; calidad automática más baja |
| Que dos jugadores se estorben en la «luz» del mundo 4 | La luz crece cuando están juntos; salir enfría poco a poco, no castiga de golpe |
| Que la bruja pierda chiste al tener motivo | Sigue siendo burlona; su pasado se cuenta en pistas, no en discursos |

## 10. Respuestas del autor y estado

| Tema | Respuesta |
|---|---|
| Pasado de la bruja | **Pendiente.** Mientras, solo hay una pista ligera en el mundo 1, fácil de cambiar |
| Abuelita Mona = un solo personaje | Sin respuesta expresa; se sigue tratando así |
| Colores de Mona y Maya | Confirmados como están. Mona es más gorda que Maya |
| Pollito | Pierna de pollo |
| Capítulo 2 | De acuerdo: primero cerrar bien el 1 |
| Diseño general | Lo quiere mucho mejor: se adelantó a la etapa 1 parte de la etapa 5 (inicio, HUD, regalos, pausa, historia, diario) |

| Pueblo | Lo sentía muy atrás: se adelantó de la etapa 4 el arte, los personajes y la exploración |
| Videos del cuento | Se veían muy chicos: ahora llenan la pantalla y tienen lupa |

| Sonido, árbol, diálogos, minimapa y nutria | Le molestaban: botones que no servían, árbol simple, retratos planos, hoyo en la casa. Rehechos |

| Duración y reto | Lo acabó muy rápido y lo sintió fácil: siete mundos, salas largas por partes con historia, jefe propio en cada mundo, dificultad mayor y niveles más ágiles |

**Estado:** etapas 0 a 4 hechas en lo jugable (los siete mundos, jefes y pueblo). Queda pulir con lo que el autor sienta al jugar.
