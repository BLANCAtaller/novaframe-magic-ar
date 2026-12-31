// Fuente única del motor de animación: la usan el visor de realidad aumentada y el taller de efectos,
// que se compila desde esta misma carpeta. Un cambio aquí llega a los dos.
//
// Qué puede hacer una capa. Esta lista arma los menús, los controles, la validación y lo que se le
// explica a Claude cuando la persona pide una animación escribiéndola: agregar un tipo es agregarlo
// aquí y dibujarlo en motor.js.
//
// Una animación: { entrada, superficie, levanta, relieve, movimiento, sonido, volumen, duracion, capas: [...] }
// Una capa: { id, tipo, nombre, formas, params, inicio, fin, visible }. `formas` son óvalos
// {x, y, rx, ry} o contornos {puntos: [[x, y], ...]}, de 0 a 1 desde abajo a la izquierda de la obra;
// sin formas, la capa ocupa toda la obra. `fin` null significa hasta el final. `conjunto: true` es una
// capa que solo aparece cuando la obra se ve junto a otras de su colección (ver collections.js).

export const MAX_ZONAS = 20;
export const MAX_EMISORES = 10;
export const MAX_PARTICULAS = 240;

export const PARAMS = {
  intensidad: { nombre: "Intensidad" },
  velocidad: { nombre: "Velocidad" },
  grosor: { nombre: "Grosor" },
  giro: { nombre: "Inclinación" },
  cantidad: { nombre: "Cantidad", max: MAX_PARTICULAS },
  tamano: { nombre: "Tamaño" },
  alcance: { nombre: "Qué tan lejos llega" },
  direccion: { nombre: "Dirección", max: 360, unidad: "°" },
  suave: { nombre: "Borde suave" },
  apoyo: { nombre: "Gira desde", opciones: { abajo: "Abajo", centro: "Centro", arriba: "Arriba", izquierda: "Izquierda", derecha: "Derecha" } },
  sentido: { nombre: "Sentido", opciones: { derecha: "Derecha", izquierda: "Izquierda" } },
  color: { nombre: "Color", color: true },
  llama: { nombre: "Ondula como llama" },
  flota: { nombre: "Flota sin gravedad" },
  filo: { nombre: "Luz en el contorno" },
  avanza: { nombre: "Sale entera del cuadro", min: 0, max: 100, ayuda: "Avanza hacia ti sin doblarse, crece más allá del marco y regresa a su lugar" },
  aire: { nombre: "Viento en el cabello", min: 0, max: 100, ayuda: "Levanta lo marcado en la primera capa que ondula" },
  salta: { nombre: "Salta y golpea", min: 0, max: 100, ayuda: "Cuando sale entera, brinca al compás para pegarle al bloque" },
  late: { nombre: "Baila con la música", min: 0, max: 100, ayuda: "Asiente en cada golpe y se ladea de un lado al otro" },
  cubo: { nombre: "Se vuelve caja", min: 0, max: 100, ayuda: "Se esconde mientras el bloque de verdad está afuera" },
  cuerpo: { nombre: "Forma redonda" },
  camina: { nombre: "Camina y regresa" },
  halo: { nombre: "Anillos en el aire" },
  respeta: { nombre: "Respeta lo encendido" },
  horizonte: { nombre: "Altura del horizonte" },
  densidad: { nombre: "Cuántas pinceladas", min: 5 },
  profundidad: { nombre: "Lejos o cerca", min: -100, max: 100 },
  cuantas: { nombre: "Cuántas", min: 1, max: 5 },
  orden: { nombre: "Cómo laten sus zonas", opciones: { juntas: "Juntas", destiempo: "A destiempo", una: "Una a una" } },
  tocar: { nombre: "Al tocarla", opciones: { nada: "Nada", chispas: "Estalla en chispas", agua: "Salpica agua", onda: "Hace ondas de luz", luz: "Se enciende ahí" } },
};

// Familias: dan color a la línea de tiempo y a los efectos.
export const FAMILIAS = { movimiento: "Movimiento", luz: "Luz y color", particulas: "Partículas" };
export const familiaDe = (tipo) => (TIPOS[tipo].clase === "emisor" ? "particulas" : [11, 12, 13, 17].includes(TIPOS[tipo].codigo) ? "luz" : "movimiento");

const zona = (codigo, nombre, ayuda, params) => ({ clase: "zona", codigo, nombre, ayuda, params: { ...params, suave: params.suave ?? 30 } });
const emisor = (codigo, nombre, ayuda, params) => ({ clase: "emisor", codigo, nombre, ayuda, params: { cantidad: 60, tamano: 40, velocidad: 45, alcance: 50, ...params } });

export const TIPOS = {
  salir: zona(1, "Salir del cuadro", "La figura se despega y flota al frente", { intensidad: 45, velocidad: 45, grosor: 40, giro: 30, llama: 0, cuerpo: 0, camina: 0, direccion: 0, flota: 0, filo: 0, avanza: 0, aire: 0, salta: 0, late: 0, cubo: 0, color: "#9fc4ff", suave: 10 }),
  levantar: zona(2, "Levantar", "La zona toma volumen sin despegarse", { intensidad: 50, velocidad: 40 }),
  mecer: zona(3, "Mecer", "Se balancea desde un punto, como una cabeza o una rama", { intensidad: 35, velocidad: 35, apoyo: "abajo", suave: 60 }),
  girar: zona(4, "Girar", "Da vueltas completas, como un engrane", { velocidad: 35, sentido: "derecha", suave: 0 }),
  latir: zona(5, "Latir o respirar", "Crece y regresa", { intensidad: 40, velocidad: 50, suave: 60 }),
  desplazar: zona(6, "Ir y venir", "Se mueve en una dirección y regresa", { intensidad: 35, velocidad: 40, direccion: 90, suave: 50 }),
  temblar: zona(7, "Temblar", "Vibra", { intensidad: 30, velocidad: 70 }),
  ondular: zona(8, "Ondular", "Se mueve como agua, tela o pelo", { intensidad: 40, velocidad: 50, suave: 50 }),
  recorrer: zona(9, "Fluir", "La textura corre sin parar: nubes, humo o cascada", { intensidad: 50, velocidad: 40, direccion: 0, suave: 60 }),
  parpadear: zona(10, "Parpadear", "Cierra un ojo; usa una capa por ojo", { intensidad: 100, velocidad: 46, suave: 20 }),
  brillar: zona(11, "Encender", "Late una luz de color", { intensidad: 60, velocidad: 50, color: "#ff9a2e", orden: "juntas", halo: 0, tocar: "nada", suave: 80 }),
  colorear: zona(12, "Cambiar de color", "Los colores giran por el arcoíris", { intensidad: 60, velocidad: 30 }),
  destellar: zona(13, "Destello", "Un reflejo cruza la zona", { intensidad: 60, velocidad: 45, direccion: 20, color: "#ffffff" }),
  pincelada: zona(14, "Seguir la pincelada", "La pintura fluye por donde van sus trazos", { intensidad: 55, velocidad: 35, sentido: "derecha", suave: 50 }),

  remolino: zona(15, "Remolino", "Gira despacio sobre su centro, más rápido adentro", { intensidad: 50, velocidad: 30, sentido: "derecha", suave: 70 }),
  reflejar: zona(17, "Reflejos en el agua", "Las luces se quiebran y brillan sobre las olas", { intensidad: 55, velocidad: 35, color: "#ffd27a", tocar: "nada", suave: 40 }),
  anochecer: zona(22, "Anochecer", "La zona se oscurece y solo queda lo encendido", { intensidad: 60, respeta: 70, suave: 60 }),
  alumbrar: zona(23, "Luz que alumbra", "Una lámpara de verdad: ilumina la pintura a su alrededor y marca sus relieves", { intensidad: 60, velocidad: 45, alcance: 40, color: "#ffc65c", tocar: "nada", suave: 60 }),
  plano: zona(16, "Profundidad", "Al mirar de lado, la zona queda más lejos o más cerca", { profundidad: -50, suave: 50 }),

  portal: zona(30, "Portal", "Desde su centro la pintura se abre en un túnel de luz con fondo de verdad; con horario se abre y se cierra", { intensidad: 85, velocidad: 45, sentido: "derecha", suave: 60 }),
  crecer: zona(19, "Ola que crece y rompe", "Empieza en calma, se levanta, se inclina al romper y regresa; una vez por ciclo", { intensidad: 60, giro: 50, sentido: "derecha", tocar: "agua", suave: 80 }),

  burbujas: emisor(1, "Burbujas", "Suben y revientan", { velocidad: 40 }),
  chispas: emisor(2, "Chispas", "Salen hacia ti con el color de la obra", { color: null }),
  humo: emisor(3, "Humo", "Sube y se abre", { cantidad: 14, tamano: 60, velocidad: 40, color: "#dbe0e6" }),
  fuego: emisor(4, "Fuego", "Llamas que suben", { cantidad: 90, velocidad: 65, alcance: 35 }),
  nieve: emisor(5, "Nieve", "Cae despacio frente al cuadro", { cantidad: 110, tamano: 25, color: "#ffffff" }),
  lluvia: emisor(6, "Lluvia", "Gotas rápidas", { cantidad: 140, tamano: 40, velocidad: 85, color: "#bfe6ff" }),
  petalos: emisor(7, "Pétalos", "Caen girando", { cantidad: 45, color: "#ff8fb1" }),
  corazones: emisor(8, "Corazones", "Suben flotando", { cantidad: 30, color: "#ff3b5c" }),
  estrellas: emisor(9, "Estrellas", "Aparecen y titilan", { cantidad: 50, color: "#ffe9a3" }),
  salpicar: emisor(11, "Salpicar", "Sale disparado y cae: espuma, gotas o brasas", { cantidad: 90, tamano: 25, direccion: 90, color: "#ffffff" }),
  gotas: emisor(20, "Gotas de grabado", "Puntos con contorno de tinta que saltan hacia ti; con horario, un solo golpe", { cantidad: 120, tamano: 22, direccion: 90, color: "#f4efdb" }),
  caer: emisor(21, "Espuma que cae", "Puntos con contorno de tinta que bajan despacio desde la zona", { cantidad: 60, tamano: 14, velocidad: 25, color: "#f4efdb" }),
  astros: { clase: "emisor", codigo: 24, nombre: "Estrellas que caen", ayuda: "Cada figura se desprende y cae hacia su reflejo; al tocar el agua hace ondas de luz", params: { tamano: 45, alcance: 60, horizonte: 50, color: "#f4f3a0" } },
  ronda: { clase: "emisor", codigo: 28, nombre: "Ronda de estrellas", ayuda: "Cada figura se desprende, da vueltas por fuera del cuadro con su estela y regresa a su lugar", params: { tamano: 40, alcance: 60, sentido: "derecha", color: "#fff0a0" } },
  farolillos: emisor(25, "Farolillos", "Faroles de papel que suben flotando y salen del cuadro; con horario, una sola vez", { cantidad: 40, tamano: 45, alcance: 70, color: "#ffb347" }),
  luciernagas: emisor(26, "Luciérnagas", "Luces chicas que vagan hacia ti y parpadean", { cantidad: 60, tamano: 18, velocidad: 25, color: "#ffd76a" }),
  guirnalda: { clase: "emisor", codigo: 27, nombre: "Guirnalda de luces", ayuda: "Focos colgados que salen del cuadro y se encienden uno por uno; cada par de figuras es un cable", params: { tamano: 40, alcance: 60, color: "#ffc861" } },
  rayos: { clase: "emisor", codigo: 29, nombre: "Rayos", ayuda: "De cada figura sale un relámpago con ramas que cruza el marco hacia ti y alumbra la pintura; caen uno tras otro", params: { tamano: 45, alcance: 70, direccion: 90, color: "#a9c8ff" } },
  anillos: emisor(31, "Anillos de luz", "Nacen en su centro y crecen hacia ti hasta rodear el cuadro", { cantidad: 7, tamano: 40, velocidad: 40, alcance: 70, color: "#a98bff" }),
  hiper: emisor(32, "Velocidad de la luz", "Líneas de luz que salen disparadas de su centro y cruzan el marco hacia ti", { cantidad: 140, tamano: 30, velocidad: 50, alcance: 75, color: "#9fbcff" }),
  rocas: emisor(33, "Meteoritos", "Rocas que giran alrededor del cuadro", { cantidad: 14, tamano: 45, velocidad: 35, alcance: 60, color: "#b48cff" }),
  rastro: emisor(34, "Rastro de luz", "Chispas que va dejando la figura que flota", { cantidad: 120, tamano: 30, velocidad: 45, alcance: 45, color: "#bcd0ff" }),
  nubes: emisor(35, "Nubes que se desbordan", "Nubes con volumen que salen del marco, con relámpagos por dentro; la primera lleva a la figura que flota", { cantidad: 150, tamano: 45, velocidad: 25, alcance: 55, color: "#ff7eb6" }),
  planeta: { clase: "emisor", codigo: 36, nombre: "Planeta con anillos", ayuda: "Nace en su centro y crece hasta asomarse del cuadro, con sus lunas", params: { cantidad: 3, tamano: 45, alcance: 60, color: "#2fb7b5" } },
  goma: { clase: "emisor", codigo: 37, nombre: "Bomba de chicle", ayuda: "Se infla desde su centro en tres soplidos, sale del cuadro y truena a la mitad de su horario; quedan bolas bailando al compás", params: { cantidad: 80, tamano: 45, alcance: 60, color: "#f0409a" } },
  notas: emisor(38, "Notas musicales", "Salen volando hacia los lados y bailan al compás", { cantidad: 26, tamano: 45, velocidad: 40, alcance: 60, color: "#ff4fa8" }),
  ecualizador: { clase: "emisor", codigo: 39, nombre: "Ecualizador", ayuda: "Barras de luz alrededor del cuadro que saltan con la música", params: { cantidad: 120, tamano: 40, alcance: 60, color: "#ff3f9f" } },
  beso: emisor(40, "Beso que sale del cuadro", "Un beso brillante se despega de su centro, vuela hacia ti y truena en besos y corazones; una vez en su horario", { cantidad: 26, tamano: 45, alcance: 60, color: "#d3122c" }),
  camaras: emisor(41, "Cámaras con flash", "Cámaras antiguas se asoman por fuera del marco y disparan al compás; su luz pega en la obra", { cantidad: 6, tamano: 45, alcance: 60, color: "#dfe8ff" }),
  diamantes: emisor(42, "Diamantes", "Salen volando de su zona, giran alrededor del cuadro y al final caen; con horario, una vez", { cantidad: 34, tamano: 45, alcance: 60, color: "#dcecff" }),
  reflectores: { clase: "emisor", codigo: 43, nombre: "Reflectores de estreno", ayuda: "Cuatro haces de luz barren el cielo detrás del cuadro y pasan sobre la obra", params: { tamano: 45, alcance: 60, color: "#fff0cf" } },
  telon: { clase: "emisor", codigo: 44, nombre: "Telón de terciopelo", ayuda: "Tapa la obra, se abre al empezar y se cierra antes de repetir", params: { color: "#a80f1e" } },
  marquesina: emisor(45, "Focos de marquesina", "Focos alrededor del marco con luz que corre al compás", { cantidad: 96, tamano: 45, color: "#ffcf73" }),
  rejilla: { clase: "emisor", codigo: 46, nombre: "Rejilla con vapor", ayuda: "Al pie del cuadro, una rejilla de banqueta por donde sube vapor iluminado, a ráfagas", params: { tamano: 45, alcance: 60, color: "#f1f4ff" } },
  fotos: emisor(47, "Fotos al viento", "Copias de la zona marcada, impresas con margen blanco, que suben volando entre líneas de aire", { cantidad: 14, tamano: 45, alcance: 60, color: "#eaf2ff" }),
  seda: emisor(48, "Listones de seda", "Suben en espiral alrededor del cuadro llevados por el aire; una vez en su horario", { cantidad: 3, tamano: 45, alcance: 60, color: "#d3122c" }),
  publico: emisor(49, "Flashazos del público", "Destellos de cámaras lejanas alrededor del cuadro", { cantidad: 46, tamano: 45, alcance: 60, color: "#cfe0ff" }),
  bloque: { clase: "emisor", codigo: 50, nombre: "Bloque que se golpea", ayuda: "La cara marcada con cuatro esquinas se vuelve una caja que sale del cuadro, brinca con cada golpe y regresa", params: { tamano: 45, alcance: 60, color: "#ffc65c" } },
  monedas: emisor(51, "Monedas de latón", "Brotan del bloque con cada golpe y caen girando", { cantidad: 60, tamano: 45, alcance: 60, color: "#f2b440" }),
  engranes: { clase: "emisor", codigo: 52, nombre: "Engranes tras el marco", ayuda: "Ruedas de reloj que asoman alrededor del cuadro y avanzan un diente en cada golpe de la música", params: { color: "#d9a441" } },
  vidrios: emisor(53, "Vitral que estalla", "Pedazos de vidrio de la obra vuelan, giran alrededor del cuadro y regresan a su lugar; una vez en su horario", { cantidad: 90, tamano: 45, alcance: 60, color: "#ffffff" }),
  latas: { clase: "emisor", codigo: 54, nombre: "Latas de aerosol", ayuda: "Tres latas se agitan y pintan solas alrededor del cuadro", params: { tamano: 45, alcance: 60 } },
  manchas: emisor(55, "Manchas en la pared", "Pintura que revienta detrás del marco en cada golpe de la música y escurre", { cantidad: 34, tamano: 45, alcance: 60 }),
  goterones: emisor(56, "Goterones del marco", "Pintura fresca que cuelga y baja de la orilla de abajo", { cantidad: 26, tamano: 45, alcance: 60 }),
  chorros: emisor(57, "Pintura que salta", "Gotas que salen disparadas hacia ti en cada golpe", { cantidad: 120, tamano: 45, alcance: 60 }),
  neones: { clase: "emisor", codigo: 58, nombre: "Dibujos de neón", ayuda: "Corona, corazón, rayo, estrella, espiral y flecha que se trazan solos alrededor del marco", params: { tamano: 45, alcance: 60 } },
  ojos: emisor(59, "Signos de oro en los ojos", "De cada ojo marcado salta un signo de pesos de oro, da vueltas como tragamonedas y suelta otros más chicos en cada golpe", { cantidad: 60, tamano: 45, alcance: 60, color: "#ffb52e" }),
  billetes: emisor(60, "Lluvia de billetes", "Billetes de fantasía que llueven alrededor y estallan hacia ti en cada golpe", { cantidad: 90, tamano: 45, alcance: 60 }),
  champana: { clase: "emisor", codigo: 61, nombre: "Botella que descorcha", ayuda: "Se agita, vuela el corcho y la espuma sale disparada en cada golpe", params: { tamano: 45, alcance: 60 } },
  lingotes: { clase: "emisor", codigo: 62, nombre: "Lingotes de oro", ayuda: "Caen uno por uno y se apilan al pie del cuadro", params: {} },
  coronaoro: { clase: "emisor", codigo: 63, nombre: "Corona con piedras", ayuda: "Cae sobre el marco, gira y brinca con la música", params: { tamano: 45 } },
  letras: { clase: "emisor", codigo: 64, nombre: "Letras de metal", ayuda: "Cada figura marcada se vuelve una letra gruesa de metal que sale del cuadro, baila y da la vuelta en el golpe fuerte; una figura dentro de otra es su hueco", params: { alcance: 60, color: "#ffcf7a" } },
  servida: { clase: "emisor", codigo: 65, nombre: "Botella que sirve", ayuda: "Una botella cuadrada llena un vaso con hielo junto al cuadro y salpica en cada golpe", params: { tamano: 45, alcance: 60 } },
  barriles: { clase: "emisor", codigo: 66, nombre: "Barriles de roble", ayuda: "Llegan rodando, se apilan al pie del cuadro y brincan con la música", params: { tamano: 45 } },
  llamarada: { clase: "emisor", codigo: 67, nombre: "Marco en llamas", ayuda: "Flamas detrás del marco que crecen en cada golpe de la música y alumbran la obra", params: { alcance: 60 } },
  boveda: { clase: "emisor", codigo: 68, nombre: "Puerta de bóveda", ayuda: "Tapa la obra al empezar; gira el volante, se recorren los pasadores y se abre en dos hojas. Se cierra antes de repetir", params: {} },
  tesoro: { clase: "emisor", codigo: 69, nombre: "Montón de monedas", ayuda: "Monedas de oro que se derraman, se amontonan al pie del cuadro y saltan en cada golpe", params: { tamano: 45, alcance: 60, color: "#ffbf3f" } },
  cinta: { clase: "emisor", codigo: 70, nombre: "Cinta de cotizaciones", ayuda: "Pantalla de focos que corre alrededor de la parte de arriba del cuadro", params: { tamano: 45, alcance: 60 } },
  velas: { clase: "emisor", codigo: 71, nombre: "Gráfica que se dispara", ayuda: "Barras de bolsa detrás del marco y una flecha de oro que sigue la figura marcada, sale del cuadro y sube en cada golpe", params: { alcance: 60, color: "#ffc247" } },
  agujero: { clase: "emisor", codigo: 76, nombre: "Agujero negro", ayuda: "Se abre junto al cuadro, dobla la luz de su disco y estalla en dos chorros en el golpe fuerte", params: { alcance: 60 } },
  cometa: { clase: "emisor", codigo: 77, nombre: "Cometa", ayuda: "Cruza por enfrente del cuadro, el agujero negro lo atrapa y se lo traga", params: { tamano: 45, alcance: 60, color: "#8fd8ff" } },
  escombros: { clase: "emisor", codigo: 78, nombre: "Campo de asteroides", ayuda: "Rocas con brasas que rodean el cuadro y salen disparadas hacia ti en cada golpe", params: { tamano: 45, alcance: 60 } },
  mira: { clase: "emisor", codigo: 79, nombre: "Mira táctica", ayuda: "Líneas finas sobre la figura marcada y un seguro que persigue al cometa", params: { tamano: 45, alcance: 60, color: "#bfe6ff" } },
  sombrilla: { clase: "emisor", codigo: 80, nombre: "Sombrilla de papel", ayuda: "Se abre de golpe detrás de la figura y gira", params: { alcance: 60, color: "#d3171f" } },
  faroles: { clase: "emisor", codigo: 81, nombre: "Farolillos de papel", ayuda: "Bajan alrededor del cuadro y se encienden uno por uno", params: { tamano: 50, alcance: 60, color: "#e0261c" } },
  dragon: { clase: "emisor", codigo: 82, nombre: "Dragón de tinta", ayuda: "Rodea el cuadro, se asoma hacia ti y ruge brasas en el golpe fuerte", params: { tamano: 50, alcance: 60, color: "#d3171f" } },
  solrojo: { clase: "emisor", codigo: 83, nombre: "Sol que se parte", ayuda: "Arde detrás de la figura y el corte fuerte lo abre en dos", params: { alcance: 60, color: "#e02a30" } },
  katana: { clase: "emisor", codigo: 84, nombre: "Katana y brochazos", ayuda: "Ronda el cuadro y corta el aire en cada golpe", params: { tamano: 50, alcance: 60, color: "#e0202a" } },
  estrellas4: { clase: "emisor", codigo: 85, nombre: "Estrellas de acero", ayuda: "Giran alrededor y salen disparadas hacia ti", params: { tamano: 50, alcance: 60, color: "#ff2f38" } },
  neolluvia: { clase: "emisor", codigo: 86, nombre: "Lluvia de neón", ayuda: "Hilos de luz que caen por fuera del cuadro", params: { tamano: 50, alcance: 60, color: "#ff2f38" } },
  portalcielo: { clase: "emisor", codigo: 88, nombre: "Portal de nubes", ayuda: "El anillo de nubes se despega, gira hacia ti y deja ver el cosmos adentro", params: { tamano: 50, alcance: 60, color: "#ffc27a" } },
  columna: { clase: "emisor", codigo: 89, nombre: "Columna de luz", ayuda: "Baja del cielo a la cima; cada golpe abre un anillo de luz", params: { tamano: 50, alcance: 60, color: "#ffb866" } },
  bandada: { clase: "emisor", codigo: 90, nombre: "Bandada", ayuda: "Aves blancas que salen del árbol y suben en espiral hacia la luz", params: { tamano: 50, alcance: 60, color: "#ffd08a" } },
  islas: { clase: "emisor", codigo: 91, nombre: "Tierra que flota", ayuda: "Pedazos de tierra se levantan alrededor del cuadro", params: { tamano: 50, alcance: 60, color: "#ffb866" } },
  desborde: { clase: "emisor", codigo: 92, nombre: "Espuma que se desborda", ayuda: "Sube, cuelga del marco y salpica en cada golpe; deja un gorro en la cabeza", params: { tamano: 50, alcance: 60, color: "#fff6e6" } },
  pompas: { clase: "emisor", codigo: 93, nombre: "Pompas con retrato", ayuda: "Pompas de jabón que suben y revientan; las grandes llevan el retrato adentro", params: { tamano: 50, alcance: 60, color: "#ffffff" } },
  patitos: { clase: "emisor", codigo: 94, nombre: "Patitos de hule", ayuda: "Navegan por la espuma y brincan con la música; uno le cae en la cabeza", params: { tamano: 50, alcance: 60, color: "#ffcc1f" } },
  aroshumo: { clase: "emisor", codigo: 95, nombre: "Anillos y corazones de humo", ayuda: "Salen de la brasa y crecen hacia ti", params: { tamano: 50, alcance: 60, color: "#ff6a1c" } },
  volado: { clase: "emisor", codigo: 96, nombre: "Volado", ayuda: "La moneda de la mano da vueltas en el aire en cada golpe y crece hasta el frente en el fuerte", params: { tamano: 50, alcance: 60, color: "#ff6a1c" } },
  zanahorias: { clase: "emisor", codigo: 97, nombre: "Cohetes de zanahoria", ayuda: "Despegan del pie del cuadro en cada golpe y revientan en luces", params: { tamano: 50, alcance: 60, color: "#ff8a1c" } },
  huerta: { clase: "emisor", codigo: 98, nombre: "Huerta de oro", ayuda: "Zanahorias de oro que brotan al pie del cuadro y bailan con la música", params: { tamano: 50, alcance: 60, color: "#ffb52e" } },
  cohetes: emisor(12, "Fuegos artificiales", "Estallan y sus chispas caen hacia ti", { cantidad: 200, tamano: 20, velocidad: 40, color: "#ffc65c" }),
  fugaz: { clase: "emisor", codigo: 14, nombre: "Estrella fugaz", ayuda: "Cruza con su estela; con horario pasa una vez, en ese momento", params: { cuantas: 1, tamano: 35, velocidad: 40, alcance: 60, direccion: 335, color: "#fff1c4" } },
  pinceladas: { clase: "emisor", codigo: 17, nombre: "Pinceladas vivas", ayuda: "Los trazos de la obra se despegan, vuelan y dejan sombra", params: { densidad: 50, tamano: 22, velocidad: 25, alcance: 45, color: null } },
  espiral: { clase: "emisor", codigo: 18, nombre: "Espiral", ayuda: "Los trazos giran en espiral y suben hacia ti; con horario sube y regresa", params: { densidad: 30, tamano: 26, velocidad: 25, alcance: 50, sentido: "derecha", color: null } },
  // Solo en colecciones: necesita otro cuadro al cual llegar.
  viajar: { ...emisor(13, "Luces viajeras", "Cruzan de un cuadro a otro", { cantidad: 140, tamano: 25, velocidad: 35, color: "#ffe9a3" }), soloJuntas: true },
  puerta: { clase: "emisor", codigo: 87, nombre: "Puerta roja", ayuda: "Un sol, un torii y un hilo rojo que unen los dos cuadros", params: { tamano: 50, alcance: 60, color: "#e0202a" }, soloJuntas: true },
  jackpot: { clase: "emisor", codigo: 99, nombre: "Tragamonedas", ayuda: "Los cuadros juntos se vuelven una máquina de premios: palanca, rodillos y lluvia de monedas", params: { tamano: 50, alcance: 60, color: "#ffc23a" }, soloJuntas: true },
  bloques: emisor(10, "Bloques", "Piezas con botón que salen y regresan", { velocidad: 35, color: null }),
};

export const OBRA = {
  entrada: { nombre: "Al empezar", opciones: { aparecer: "Aparece", pintar: "Se pinta sola" } },
  superficie: { nombre: "Superficie", opciones: { lisa: "Lisa", bloques: "Piezas armables" } },
  levanta: { nombre: "Qué se levanta", opciones: { claro: "Lo claro", oscuro: "Lo oscuro", centro: "El centro" } },
  relieve: { nombre: "Relieve" },
  oleo: { nombre: "Grosor del óleo" },
  movimiento: { nombre: "Movimiento general" },
  rafaga: { nombre: "Ráfaga de viento" },
  sonido: { nombre: "Sonido", opciones: { estreno: "Noche de estreno", juego: "Juego de relojería", grafiti: "Ritmo de barrio", lujo: "Mambo de lujo", cantina: "Blues de cantina", bolsa: "Golpe maestro", abismo: "Horizonte de sucesos", tinta: "Tokio de tinta", filo: "Filo rojo", destino: "Hilo del destino", cielo: "Llamada al cielo", bano: "La hora del baño", ambicion: "Funk de la ambición", fortuna: "Premio mayor", ninguno: "Ninguno", burbujas: "Burbujas", magia: "Campanas", mecanico: "Reloj", lluvia: "Lluvia", fuego: "Fuego", viento: "Viento", corazon: "Latido", mar: "Mar", ola: "Ola que rompe", cohetes: "Cohetes", noche: "Noche", rio: "Río", cafe: "Café", vacio: "Espacio profundo", sueno: "Entre nubes", chicle: "Ritmo con bajo", elisa: "Para Elisa, al piano", danubio: "El Danubio azul", musette: "Vals de café", sakura: "Sakura, koto y tambores", canon: "Canon de Pachelbel", cosmos: "Viaje espacial", nubes: "Sobre las nubes" } },
  volumen: { nombre: "Volumen" },
  duracion: { nombre: "Duración del ciclo", min: 3, max: 20, unidad: " s" },
};

export const QUIETA = { entrada: "aparecer", superficie: "lisa", levanta: "claro", relieve: 0, oleo: 0, movimiento: 0, rafaga: 0, sonido: "ninguno", volumen: 60, duracion: 8, capas: [] };

export const nuevoId = () => Math.random().toString(36).slice(2, 9);
export const crearCapa = (tipo, formas = []) => ({ id: nuevoId(), tipo, nombre: TIPOS[tipo].nombre, formas, params: { ...TIPOS[tipo].params }, inicio: 0, fin: null, visible: true });

// ---------- validación ----------
// Todo lo que viene de fuera (guardado, pegado o escrito por Claude) pasa por aquí antes de usarse.

const numero = (v, min, max, base) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : base);
const uno = (v) => numero(v, 0, 1, 0.5);

function limpiarValor(def, valor, base) {
  if (def.opciones) return Object.hasOwn(def.opciones, valor) ? valor : base;
  if (def.color) return /^#[0-9a-f]{6}$/i.test(valor) || (valor === null && base === null) ? valor : base;
  return numero(valor, def.min ?? 0, def.max ?? 100, base);
}

function limpiarForma(forma) {
  if (Array.isArray(forma?.puntos)) {
    const puntos = forma.puntos.filter((p) => Array.isArray(p) && p.length === 2).slice(0, 200).map((p) => p.map(uno));
    return puntos.length > 2 ? { puntos } : null;
  }
  if (typeof forma?.x !== "number" || typeof forma?.y !== "number") return null;
  return { x: uno(forma.x), y: uno(forma.y), rx: numero(forma.rx, 0.004, 1, 0.1), ry: numero(forma.ry, 0.004, 1, 0.1) };
}

export function limpiarAnimacion(dato) {
  const limpia = { capas: [] };
  for (const [campo, def] of Object.entries(OBRA)) limpia[campo] = limpiarValor(def, dato?.[campo], QUIETA[campo]);
  const cupo = { zona: MAX_ZONAS, emisor: MAX_EMISORES };
  const ids = new Set();
  for (const capa of Array.isArray(dato?.capas) ? dato.capas : []) {
    if (!Object.hasOwn(TIPOS, capa?.tipo)) continue;
    const tipo = TIPOS[capa.tipo];
    if (cupo[tipo.clase]-- <= 0) continue;
    const params = {};
    for (const [nombre, base] of Object.entries(tipo.params)) params[nombre] = limpiarValor(PARAMS[nombre], capa.params?.[nombre], base);
    const inicio = numero(capa.inicio, 0, limpia.duracion - 0.5, 0);
    const fin = typeof capa.fin === "number" && capa.fin < limpia.duracion ? numero(capa.fin, inicio + 0.5, limpia.duracion, null) : null;
    const id = typeof capa.id === "string" && capa.id && !ids.has(capa.id) ? capa.id.slice(0, 20) : nuevoId();
    ids.add(id);
    limpia.capas.push({
      id, tipo: capa.tipo, params, inicio, fin,
      nombre: String(capa.nombre || tipo.nombre).slice(0, 40),
      formas: (Array.isArray(capa.formas) ? capa.formas : []).slice(0, 24).map(limpiarForma).filter(Boolean),
      visible: capa.visible !== false,
      conjunto: capa.conjunto === true,
    });
  }
  return limpia;
}

// Lo que la persona ajustó en la primera muestra, antes de que hubiera capas.
export function desdeReceta(r) {
  const capas = TIPOS[r.particulas] ? [{ ...crearCapa(r.particulas), params: { ...TIPOS[r.particulas].params, cantidad: r.cantidad, alcance: r.alcance * 100, velocidad: r.velocidad * 100 } }] : [];
  return limpiarAnimacion({ ...r, relieve: r.relieve * 100, movimiento: r.movimiento * 100, volumen: (r.volumen ?? 0.6) * 100, capas });
}
