/**
 * Las salas de Villa Pug, contadas por partes.
 *
 * Cada mundo tiene tres salas largas y cada sala tres partes ("actos"). Una
 * barrera de estambre separa las partes: se deshace al cumplir el objetivo.
 * Aquí viven los objetivos y todo lo que se dice; las reglas están en
 * reglas-mundo.js.
 *
 * Un acto: { clave, titulo, texto, dice, fin, … }
 *   liberar            liberar a todos los gatos de esa parte
 *   ladron             un gato se lleva la canasta y huye
 *   migas              un rastro que termina en la pista de ese mundo
 *   nudos  {n}         nudos de estambre que sueltan gatos hasta que se cortan
 *   circulo {quien,dura}  acompañar a un amigo dentro de su círculo
 *   encender {n,cosa}  quedarse un momento junto a cada cosa
 *   campeon            un gato campeón con su escolta
 * `gatos` multiplica cuántos salen y `tipos` cambia cuáles.
 * `dice` se oye al empezar y `fin` al cumplirlo: [[quién, texto], …].
 */

import { ARENA } from './datos.js';

export const SALAS = [
  // ── 1 · La Banca de la Abuelita ──
  [
    [
      { clave: 'liberar', titulo: 'La plaza en silencio', texto: 'Quieto disparas; corriendo esquivas', gatos: 0.7,
        dice: [['matias', 'Hasta las bugambilias tienen hilo púrpura. Con cuidado: no son malos, están hechizados.']],
        fin: [['gio', 'Este gato es don Bigotes, el de la panadería. ¡Ya despertó!']] },
      { clave: 'nudos', n: 2, titulo: 'Nudos en la fuente', texto: 'Corta los nudos: de ahí salen los gatos', gatos: 0.6,
        dice: [['matias', 'El estambre sale de esos nudos. Si los cortamos, dejan de llegar.']],
        fin: [['chopper', '¡Se deshizo solito! Digo… lo deshicieron ustedes.']] },
      { clave: 'circulo', quien: 'topper', dura: 13, titulo: 'Topper busca un olor', texto: 'Quédense en su círculo mientras olfatea', gatos: 0.9,
        dice: [['topper', '¡Huele a galleta! No me dejen solo mientras encuentro por dónde se fue.']],
        fin: [['topper', '¡Por allá! Alguien pasó corriendo con una canasta.']] },
    ],
    [
      { clave: 'ladron', titulo: '¡Atrapa al ladrón!', texto: 'Libera al gato de la canasta antes de que escape', gatos: 0.6,
        dice: [['topper', '¡Eh! ¡Ese gato se lleva las galletas de la Abuelita!']], fin: [] },
      { clave: 'encender', n: 3, cosa: 'farol', titulo: 'Los faroles apagados', texto: 'Párense junto a cada farol para encenderlo',
        dice: [['gio', 'Alguien apagó los faroles. A oscuras no se ve el hilo.']],
        fin: [['matias', 'Con luz se ve clarito: el hilo va hacia la banca.']] },
      { clave: 'campeon', titulo: 'El guardián del portón', texto: 'Libera al gato campeón', gatos: 0.7,
        dice: [['matias', 'Ese es más grande y trae escolta. ¡No le den la espalda!']],
        fin: [['gio', 'Dice que una señora de sombrero picudo le regaló una galleta… y ya no supo más.']] },
    ],
    [
      { clave: 'liberar', titulo: 'La calle de la banca', texto: 'Libera a los gatos del camino',
        dice: [['chopper', '¡Migas! Esas sí no nos las comimos… todavía.']], fin: [] },
      { clave: 'migas', titulo: 'Sigue las migas', texto: 'Pisa el rastro: lleva a una pista', gatos: 0.7,
        dice: [['matias', 'El rastro es fresco. Paso a paso, sin saltarse ninguna.']], fin: [] },
      { clave: 'nudos', n: 3, titulo: 'La banca enredada', texto: 'Corta los nudos que cubren la banca', gatos: 0.8, tipos: ['veloz', 'hechizado', 'tejedor'],
        dice: [['gio', '¡La banca está envuelta en estambre! Vamos a destaparla.']],
        fin: [['matias', 'Una bufanda a medio terminar… y algo muy grande que ronca detrás del portón.']] },
    ],
  ],
  // ── 2 · El Bosque de los Susurros ──
  [
    [
      { clave: 'liberar', titulo: 'Los arbustos miran', texto: 'Cuidado: algunos arbustos tienen ojos', tipos: ['acechador', 'hechizado'], gatos: 0.8,
        dice: [['gio', 'Yo conozco este bosque. Si un arbusto te mira… no es un arbusto.']], fin: [] },
      { clave: 'encender', n: 3, cosa: 'hongo', titulo: 'Hongos de luz', texto: 'Despierta a los hongos para ver el sendero',
        dice: [['jesus', 'Los hongos se encienden si alguien les hace compañía. Son tímidos.']],
        fin: [['jesus', '¡Miren qué bonitos! Ya se ve el sendero.']] },
      { clave: 'circulo', quien: 'darwin', dura: 17, titulo: 'El estofado de Darwin', texto: 'Cuiden la olla dentro del círculo',
        dice: [['darwin', '¡Estofado de bellotas! Le faltan unos minutos y a esos gatos les encantó el olor. ¡Cúbranme!']],
        fin: [['darwin', '¡Listo! Un cucharón para cada valiente.']], cura: 0.4 },
    ],
    [
      { clave: 'nudos', n: 3, titulo: 'El árbol amarrado', texto: 'Corta los nudos que aprietan las raíces',
        dice: [['chuy', '¡El hilo está ahorcando a este árbol! Corten los nudos, yo aflojo la tierra.']],
        fin: [['chuy', 'Ya respira el pobre. Y miren: más hilo, y va para el fondo.']] },
      { clave: 'circulo', quien: 'chuy', dura: 17, titulo: 'Chuy escarba', texto: 'Quédense con Chuy mientras excava', tipos: ['acechador', 'veloz', 'veloz'],
        dice: [['chuy', 'Aquí abajo suena hueco. Denme un momentito y no dejen que me salten encima.']],
        fin: [['chuy', '¡Un botón negro de abrigo! La Abuelita no usa botones negros.']] },
      { clave: 'campeon', titulo: 'El vigía de las hojas', texto: 'Libera al campeón escondido', tipos: ['acechador', 'tejedor'], campeon: 'acechador',
        dice: [['gio', 'Shhh. El más grande está quietecito… esperando que nos distraigamos.']],
        fin: [['gio', '¡Miau! Nadie se esconde mejor que una gata naranja.']] },
    ],
    [
      { clave: 'migas', titulo: 'El hilo púrpura', texto: 'Sigan los pedacitos de hilo hasta la pista', gatos: 0.8,
        dice: [['matias', 'Pedacitos de lana cada tres pasos. Alguien quería que la siguiéramos.']], fin: [] },
      { clave: 'liberar', titulo: 'Los gatos tejedores', texto: 'Esquiven los hilos pegajosos del suelo', tipos: ['trampero', 'tejedor', 'acechador'],
        dice: [['matias', 'Esos lanzan redes al suelo. Si las pisan caminan lento; con unos tiros se rompen.']], fin: [] },
      { clave: 'nudos', n: 4, titulo: 'La rama espinosa', texto: 'Corta los nudos antes del claro',
        dice: [['jesus', 'El río de estambre pasa por aquí. ¡Hay que cortarlo!']],
        fin: [['gio', 'La cabaña está detrás de ese árbol. Pero ese árbol… se está moviendo.']] },
    ],
  ],
  // ── 3 · La Cabaña de Lana ──
  [
    [
      { clave: 'liberar', titulo: 'El recibidor de lana', texto: 'Todo aquí adentro está tejido', tipos: ['trampero', 'veloz', 'hechizado'],
        dice: [['matias', 'Paredes de lana, piso de lana… Es hermosa. Y está helada.']],
        fin: [['gio', 'Qué raro. Tanto estambre y nada calienta.']] },
      { clave: 'nudos', n: 3, titulo: 'Los telares vivos', texto: 'Corta los nudos de los telares', tipos: ['tejedor', 'veloz'],
        dice: [['bruja', '¡No toquen mis telares! ¡Tardé años en tejerlos!']],
        fin: [['matias', 'Eso no sonó a maldad. Sonó a que le dolió.']] },
      { clave: 'circulo', quien: 'darwin', dura: 18, titulo: 'Un cucharón resbaloso', texto: 'Cubran a Darwin mientras prepara el piso',
        dice: [['darwin', 'Un poco de estofado en el piso y la bruja se nos va de hocico. ¡Cúbranme!']],
        fin: [['darwin', 'Piso resbaloso, servido.']] },
    ],
    [
      { clave: 'migas', titulo: 'Galletas de trampa', texto: 'Sigan las migas por el pasillo', gatos: 0.9,
        dice: [['bruja', '¿Les gustaron mis galletas? Eran solo para atraerlos a mi trampa de estambre.']], fin: [] },
      { clave: 'encender', n: 4, cosa: 'vela', titulo: 'Las velas de la Abuelita', texto: 'Enciendan las velas para que sepa que llegaron', tipos: ['gordo', 'tejedor', 'veloz'],
        dice: [['abuelita', '¿Quién anda ahí? ¡Mis niños, no entren, es una trampa!']],
        fin: [['abuelita', '¡Vi la luz! Sigo tejiendo. Cada puntada nos da un segundo más.']] },
      { clave: 'campeon', titulo: 'El gato del candado', texto: 'Libera al gordo que cuida la llave', campeon: 'gordo', tipos: ['trampero', 'hechizado'],
        dice: [['matias', 'Ese gordito trae un candado en el collar. Es quien cuida la puerta.']], fin: [['gio', 'Ya. Dice que ronca porque el collar le aprieta. ¡Pobre!']] },
    ],
    [
      { clave: 'liberar', titulo: 'La red mágica', texto: 'Los gemelos cayeron en una red: abran paso', gatos: 1.15, tipos: ['trampero', 'veloz', 'gordo'],
        dice: [['chopper', '¡Nos atrapó! ¡Pero esta red sabe a regaliz! ¡La estamos mordiendo!']], fin: [] },
      { clave: 'circulo', quien: 'abuelita', dura: 21, titulo: 'Agujas de madera antigua', texto: 'Protejan a la Abuelita mientras abre el candado', tipos: ['veloz', 'cuervo', 'hechizado'],
        dice: [['abuelita', 'Mis agujas no son solo para bufandas. Denme un ratito con este candado.']],
        fin: [['abuelita', '¡CLIC! Ahora sí. Es hora de enseñarle modales a esta bruja.']], cura: 0.3 },
      { clave: 'nudos', n: 4, titulo: 'La última puerta', texto: 'Corta los nudos de la sala de la bruja', tipos: ['cuervo', 'tejedor', 'veloz'],
        dice: [['bruja', '¡Suficiente! ¡Serán el ingrediente principal de mi estofado de pesadilla!']],
        fin: [['matias', 'Cuando lance su rayo verde, yo pongo la lupa. Quieto y de frente.']] },
    ],
  ],
  // ── 4 · El Bosque Lejano ──
  [
    [
      { clave: 'liberar', titulo: 'Niebla fría', texto: 'Manténganse juntos: la luz los acompaña', tipos: ['sombra', 'acechador'],
        dice: [['abuelita', '¡Manténganse juntos! Encontraremos el camino a casa, pase lo que pase.']], fin: [['chopper', '¿Y Topper? ¡Estaba aquí hace un segundo!']] },
      { clave: 'encender', n: 4, cosa: 'farol', titulo: 'Un camino de faroles', texto: 'Enciendan los faroles para que Topper los vea', tipos: ['sombra', 'veloz'],
        dice: [['matias', 'Si dejamos luces encendidas, Topper puede seguirlas.']],
        fin: [['chopper', '¡Oí un ladrido! ¡Por allá!']] },
      { clave: 'liberar', titulo: 'Caras conocidas', texto: 'Las sombras cambian de lugar al primer golpe', tipos: ['sombra', 'pug', 'sombra'], gatos: 1.1,
        dice: [['gio', 'Se mueven rígidos y sonríen sin alegría. Alguien los copió.']],
        fin: [['matias', 'Son moldes. La bruja estaba practicando… ¿para copiar a quién?']] },
    ],
    [
      { clave: 'circulo', quien: 'jesus', dura: 20, titulo: 'El río escondido', texto: 'Quédense con Jesús mientras escucha el agua', tipos: ['sombra', 'cuervo'],
        dice: [['jesus', 'Hay agua debajo de la niebla. Si la escucho bien, sabré para dónde corre.']],
        fin: [['jesus', 'Corre hacia la cabaña. El bosque entero desemboca ahí.']] },
      { clave: 'nudos', n: 4, titulo: 'Ramas como garras', texto: 'Corta los nudos que mueven los árboles', tipos: ['sombra', 'trampero'],
        dice: [['abuelita', 'Esos árboles no son malos: los jalan con hilos, como títeres.']], fin: [] },
      { clave: 'campeon', titulo: 'El primer molde', texto: 'Libera a la sombra más grande', campeon: 'sombra', tipos: ['pug', 'cuervo'],
        dice: [['chopper', '¡Esa sombra trae el paliacate de mi hermano!']],
        fin: [['chopper', '¡Topper pasó por aquí! ¡Aguanta, hermano!']] },
    ],
    [
      { clave: 'migas', titulo: 'Las migas de Topper', texto: 'Solo él deja migas así: síganlas', tipos: ['sombra', 'veloz'],
        dice: [['chopper', 'Migas de galleta de canela. ¡Esas las traía Topper en la bolsa!']], fin: [] },
      { clave: 'encender', n: 5, cosa: 'farol', titulo: 'La luna no alcanza', texto: 'Enciendan los cinco faroles', tipos: ['sombra', 'cuervo', 'tejedor'], gatos: 1.1,
        dice: [['abuelita', 'Mi aguja brilla poquito. Necesitamos más luz para lo que viene.']], fin: [] },
      { clave: 'liberar', titulo: 'El cerco de sombras', texto: 'Rompan el cerco para llegar a Topper', tipos: ['sombra', 'pug', 'cuervo'], gatos: 1.3,
        dice: [['topper', '¡Aquí estoy! ¡Hay dos que se parecen a ustedes y no me caen bien!']], fin: [] },
    ],
  ],
  // ── 5 · La Puerta de Raíces ──
  [
    [
      { clave: 'liberar', titulo: 'De vuelta a la cabaña', texto: 'Abran camino hasta la puerta', tipos: ['tejedor', 'gordo', 'sombra'],
        dice: [['abuelita', 'La fuerza bruta no sirve aquí. Cada quien va a usar lo que sabe hacer.']], fin: [] },
      { clave: 'encender', n: 4, cosa: 'runa', titulo: 'La vibración correcta', texto: 'Hagan sonar cada runa con la lupa', tipos: ['tejedor', 'veloz', 'trampero'],
        dice: [['matias', 'Estas runas no son cerrojos: son un acertijo. Hay que hacerlas vibrar todas.']],
        fin: [['matias', '¡Suenan en el mismo tono! Una parte resuelta.']] },
      { clave: 'circulo', quien: 'darwin', dura: 21, titulo: 'Receta contra raíces', texto: 'Cubran a Darwin mientras mezcla especias', tipos: ['gordo', 'cuervo', 'veloz'],
        dice: [['darwin', 'Savia de luna y polvo de hongo sombrío. Con canela y paciencia se anula.']],
        fin: [['darwin', '¡Miren cómo se marchitan! Le puse chile, por si acaso.']], cura: 0.3 },
    ],
    [
      { clave: 'nudos', n: 5, titulo: 'Los pilares de Chuy', texto: 'Rompan los puntos de tensión', tipos: ['gordo', 'trampero', 'pug'],
        dice: [['chuy', 'Estas raíces tienen puntos débiles, como una mina. Yo los marco y ustedes les pegan.']],
        fin: [['topper', '¡Y nosotros hicimos distracciones estratégicas!']] },
      { clave: 'circulo', quien: 'jesus', dura: 22, titulo: 'Desviar el río', texto: 'Quédense con Jesús mientras mueve la corriente', tipos: ['cuervo', 'sombra', 'tejedor'],
        dice: [['jesus', 'La energía corre como agua. Si le abro otro cauce, la puerta se queda seca.']],
        fin: [['jesus', '¡Ahí va! Que se la lleve la corriente.']] },
      { clave: 'campeon', titulo: 'El guardia dormido', texto: 'Libera al campeón de las raíces', campeon: 'gordo', tipos: ['trampero', 'acechador', 'cuervo'],
        dice: [['yoda', 'Yo cuidar la espalda. Ustedes, al grandote.']], fin: [] },
    ],
    [
      { clave: 'migas', titulo: 'El último hilo', texto: 'Gio siente el hilo principal: síganlo', tipos: ['sombra', 'tejedor', 'veloz'],
        dice: [['gio', 'Yo siento la magia como un hilo… ¡y los hilos se desenredan!']], fin: [] },
      { clave: 'liberar', titulo: 'El patio de raíces', texto: 'Los gatos más fuertes cuidan la entrada', tipos: ['gordo', 'pug', 'trampero', 'cuervo'], gatos: 1.35, dice: [], fin: [] },
      { clave: 'encender', n: 5, cosa: 'runa', titulo: 'Todos a la vez', texto: 'Despierten las cinco runas', tipos: ['sombra', 'gordo', 'cuervo'], gatos: 1.1,
        dice: [['abuelita', '¡Equipo Villa Pug, a trabajar!']],
        fin: [['yoda', 'Despertar la puerta parece. Enojada estar.']] },
    ],
  ],
  // ── 6 · El Caldero ──
  [
    [
      { clave: 'liberar', titulo: 'Una luz extraña', texto: 'El caldero ya los sintió llegar', tipos: ['cuervo', 'tejedor', 'gordo'],
        dice: [['matias', 'El caldero ruge solo. Está vivo… o casi.']], fin: [] },
      { clave: 'nudos', n: 5, titulo: 'Hilos salvajes', texto: 'Corten los nudos que alimentan el caldero', tipos: ['cuervo', 'veloz', 'trampero'],
        dice: [['abuelita', '¡Cada nudo le da más fuerza! ¡Córtenlos!']], fin: [] },
      { clave: 'circulo', quien: 'chuy', dura: 23, titulo: 'Anclar la magia', texto: 'Cubran a Chuy mientras clava el ancla', tipos: ['pug', 'cuervo', 'gordo'],
        dice: [['chuy', 'Si no la amarramos a la tierra, esta magia nos lleva volando. ¡Denme tiempo!']],
        fin: [['chuy', '¡Clavada! De aquí no se mueve.']] },
    ],
    [
      { clave: 'migas', titulo: 'El rincón de la bruja', texto: 'Sigan el rastro hasta su silla', tipos: ['sombra', 'tejedor'],
        dice: [['gio', 'Aquí vivía. Hay una silla chiquita… y otra igual, vacía.']], fin: [] },
      { clave: 'circulo', quien: 'jesus', dura: 23, titulo: 'Calmar las olas', texto: 'Quédense con Jesús junto al hilo líquido', tipos: ['trampero', 'cuervo', 'sombra'],
        dice: [['jesus', '¡Son olas de estambre líquido! Yo las calmo, pero no me suelten.']], fin: [['jesus', 'Shhh… Ya. Quietecitas.']] },
      { clave: 'campeon', titulo: 'La mano derecha', texto: 'Libera al último gran campeón', campeon: 'tejedor', tipos: ['gordo', 'pug', 'cuervo'], gatos: 1.1,
        dice: [['bruja', '¡Ese es mi mejor tejedor! ¡No me lo quiten también!']],
        fin: [['matias', '«También», dijo. ¿A quién más perdió?']] },
    ],
    [
      { clave: 'encender', n: 5, cosa: 'vela', titulo: 'Ingredientes estables', texto: 'Enciendan los cinco fogones de Darwin', tipos: ['cuervo', 'sombra', 'trampero'],
        dice: [['darwin', '¡A fuego parejo! Si uno se apaga, el portal se corta como la leche.']], fin: [] },
      { clave: 'liberar', titulo: 'La marea púrpura', texto: 'Resistan: es todo lo que le queda', tipos: ['gordo', 'pug', 'cuervo', 'trampero', 'sombra'], gatos: 1.5, dice: [], fin: [] },
      { clave: 'circulo', quien: 'abuelita', dura: 26, titulo: 'Tejer el camino a casa', texto: 'Cuiden a la Abuelita mientras teje el portal', tipos: ['veloz', 'cuervo', 'pug'], cura: 0.4,
        dice: [['abuelita', '¡Rápido! ¡Debemos tejer el camino a casa! Punto por punto, sin prisa.']],
        fin: [['abuelita', 'Falta un solo punto… ¡y el caldero no quiere soltarlo!']] },
    ],
  ],
  // ── 7 · La Jaula del Espejo ──
  [
    [
      { clave: 'nudos', n: 3, titulo: 'Jaula en la oscuridad', texto: 'Rompan los barrotes de estambre', tipos: ['sombra', 'veloz'],
        dice: [['matias', 'Todos creen que volvimos. Pero seguimos aquí… y en Villa Pug hay alguien con mi cara.']],
        fin: [['gio', '¡Miau! Ese Matías no sabía rascarme la oreja. Seguí el hilo y los encontré.']] },
      { clave: 'encender', n: 4, cosa: 'vela', titulo: 'La bodega oscura', texto: 'Enciendan velas para ver la salida', tipos: ['sombra', 'acechador', 'cuervo'],
        dice: [['topper', 'No me gusta esta oscuridad. Me mira.']], fin: [] },
      { clave: 'liberar', titulo: 'Los moldes guardados', texto: 'Son todas las copias que hizo la bruja', tipos: ['sombra', 'pug', 'sombra'], gatos: 1.4,
        dice: [['chopper', 'Hay sombras de Darwin, de Chuy… ¡Iba a copiar a todo el pueblo!']], fin: [] },
    ],
    [
      { clave: 'circulo', quien: 'chopper', dura: 24, titulo: 'El coraje de Chopper', texto: 'Cubran a Chopper mientras embiste la reja', tipos: ['pug', 'sombra', 'gordo'],
        dice: [['chopper', '¡Yo la tumbo! Soy intrépido. Solo… no dejen que me muerdan la cola.']],
        fin: [['chopper', '¡Crac! ¿Vieron eso? ¿Lo vieron?']] },
      { clave: 'circulo', quien: 'topper', dura: 24, titulo: 'La energía de Topper', texto: 'Cubran a Topper mientras busca una herramienta', tipos: ['cuervo', 'trampero', 'sombra'],
        dice: [['topper', 'Hilo, no. Hueso, no. Cuchara, no… ¡Un momento, un momento!']],
        fin: [['topper', '¡Una cuchara doblada! ¡Es perfecta para todo!']] },
      { clave: 'campeon', titulo: 'El carcelero', texto: 'Libera al campeón de la bodega', campeon: 'pug', tipos: ['cuervo', 'gordo', 'trampero'], gatos: 1.15,
        dice: [['matias', 'Él también era una copia, y se quedó aquí solo. Vamos a soltarlo.']], fin: [] },
    ],
    [
      { clave: 'migas', titulo: 'La lupa de la verdad', texto: 'Sigan las marcas hasta la runa oculta', tipos: ['sombra', 'tejedor', 'cuervo'],
        dice: [['matias', 'La lupa muestra marcas en el piso. Alguien dejó una salida.']], fin: [] },
      { clave: 'encender', n: 5, cosa: 'runa', titulo: 'Lógica, coraje y energía', texto: 'Unan las patas sobre cada runa', tipos: ['sombra', 'pug', 'gordo'], gatos: 1.2,
        dice: [['matias', 'Mi lógica, tu coraje y tu energía. Las patas juntas, a la de tres.']], fin: [] },
      { clave: 'liberar', titulo: 'Frente al espejo', texto: 'El espejo manda todo lo que tiene', tipos: ['sombra', 'cuervo', 'pug', 'gordo', 'trampero'], gatos: 1.6,
        dice: [['gio', 'En ese espejo se ve la plaza. ¡Y ahí está el impostor, comiéndose TUS galletas!']], fin: [] },
    ],
  ],
];

/** Tamaño de cada sala: larga por partes, o redonda para el jefe. */
export function medidaSala(esJefe) { return esJefe ? { x: 7.2, z: 10.6 } : { x: 7.4, z: 18 }; }

/** Ajusta la arena a la sala. Todos los módulos leen ARENA al momento. */
export function fijarArena(m) { ARENA.x = m.x; ARENA.z = m.z; }

/** Pedazos de la sala, de abajo (0) hacia arriba: { z0 (arriba), z1 (abajo) }. */
export function zonasDeSala(n) {
  const largo = (ARENA.z * 2) / n;
  return Array.from({ length: n }, (_, i) => ({ z0: ARENA.z - largo * (i + 1), z1: ARENA.z - largo * i }));
}
