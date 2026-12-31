// Animaciones que Jesus ya aprobó. Las usan el taller y el visor de realidad aumentada: se cambian solo aquí.
export const ovalo = (x, y, rx, ry = rx / 0.8) => ({ x, y, rx, ry });
export const contorno = (...puntos) => ({ puntos });
export const capa = (id, tipo, nombre, formas, params, tiempo) => ({ id, tipo, nombre, formas, params, ...tiempo });

// Zonas medidas sobre la pintura real (copia de Google Art Project, dominio público) recortada a 5:4,
// sin la orilla de lienzo sin pintar: 1870 x 1496 px desde (24, 7) de la copia de 1920 x 1520.
const HORIZONTE = [[0, 0.275], [0.07, 0.245], [0.14, 0.255], [0.365, 0.26], [0.4, 0.295], [0.44, 0.31], [0.48, 0.285], [0.5, 0.285], [0.55, 0.32], [0.6, 0.35], [0.65, 0.372], [0.69, 0.373], [0.72, 0.36], [0.77, 0.37], [0.85, 0.4], [0.88, 0.415], [0.89, 0.44], [0.935, 0.452], [0.925, 0.475], [0.96, 0.49], [1, 0.485]];
const ARBOLEDA = [[0, 0.2], [0.12, 0.23], [0.37, 0.22], [0.46, 0.25], [0.54, 0.23], [0.6, 0.235], [0.7, 0.26], [0.75, 0.28], [0.9, 0.28], [1, 0.27]];
const TORRE = [[0.54, 0.23], [0.548, 0.4], [0.582, 0.4], [0.592, 0.23]]; // con aire alrededor, o se inclina
const subir = (puntos, cuanto) => puntos.map(([x, y]) => [x, y + cuanto]);
const alReves = (puntos) => [...puntos].reverse();
const cielo = (cuanto) => contorno(...subir(HORIZONTE, cuanto), [1, 1], [0, 1]);
const conTorre = [...ARBOLEDA.slice(0, 4), ...TORRE, ...ARBOLEDA.slice(6)];

const ASTROS_NOCHE = [ovalo(0.352, 0.466, 0.062), ovalo(0.095, 0.955, 0.045), ovalo(0.34, 0.96, 0.037), ovalo(0.615, 0.918, 0.045), ovalo(0.23, 0.826, 0.036), ovalo(0.713, 0.768, 0.04), ovalo(0.322, 0.673, 0.026), ovalo(0.124, 0.518, 0.028)];
export const NOCHE_ESTRELLADA = {
  entrada: "pintar", superficie: "lisa", levanta: "claro", relieve: 0, oleo: 60, movimiento: 0, rafaga: 80, sonido: "elisa", volumen: 72, duracion: 15,
  capas: [
    capa("lejos", "plano", "Cielo, lejos", [cielo(0)], { profundidad: -60, suave: 60 }),
    capa("colinas", "plano", "Colinas, a media distancia", [contorno(...conTorre, ...alReves(HORIZONTE))], { profundidad: -20, suave: 60 }),
    capa("cerca", "plano", "Pueblo, cerca", [contorno([0, 0], [1, 0], ...alReves(conTorre))], { profundidad: 25, suave: 22 }),
    capa("colinas-ondulan", "ondular", "Las colinas ondulan", [contorno(...subir(ARBOLEDA, 0.02), ...alReves(subir(HORIZONTE, -0.01)))], { intensidad: 16, velocidad: 22, suave: 90 }),
    capa("viento", "pincelada", "Viento del cielo", [cielo(0.025)], { intensidad: 45, velocidad: 22, suave: 70 }),
    capa("remolino", "remolino", "Remolino grande", [ovalo(0.5, 0.657, 0.14)], { intensidad: 55, velocidad: 18, sentido: "derecha", suave: 100 }),
    capa("remolino-2", "remolino", "Remolino chico", [ovalo(0.677, 0.522, 0.08)], { intensidad: 45, velocidad: 24, sentido: "derecha", suave: 100 }),
    capa("luna", "brillar", "Halo de la luna", [ovalo(0.917, 0.825, 0.085)], { intensidad: 40, velocidad: 26, color: "#ffb52e", orden: "juntas", halo: 85, tocar: "chispas", suave: 100 }),
    capa("estrellas", "brillar", "Halos de las estrellas", [ovalo(0.352, 0.466, 0.062), ovalo(0.095, 0.955, 0.045), ovalo(0.225, 0.97, 0.025), ovalo(0.34, 0.96, 0.037), ovalo(0.405, 0.937, 0.025), ovalo(0.615, 0.918, 0.045), ovalo(0.23, 0.826, 0.036), ovalo(0.713, 0.768, 0.04), ovalo(0.322, 0.673, 0.026), ovalo(0.034, 0.546, 0.022), ovalo(0.124, 0.518, 0.028)], { intensidad: 50, velocidad: 38, color: "#ffe07a", orden: "destiempo", halo: 75, tocar: "chispas", suave: 100 }),
    capa("ventanas", "brillar", "Ventanas del pueblo", [[0.485, 0.135], [0.69, 0.135], [0.74, 0.165], [0.775, 0.117], [0.589, 0.063], [0.825, 0.08], [0.61, 0.063], [0.797, 0.118], [0.9, 0.07]].map(([x, y]) => ovalo(x, y, 0.011)), { intensidad: 70, velocidad: 45, color: "#ff9a2e", orden: "una", tocar: "nada", suave: 60 }),
    capa("noche", "anochecer", "La noche se hace profunda", [], { intensidad: 42, respeta: 55, suave: 60 }, { inicio: 7, fin: 14 }),
    capa("cipres", "salir", "Ciprés", [
      contorno([0.18, 0], [0.145, 0.05], [0.125, 0.1], [0.114, 0.19], [0.13, 0.25], [0.147, 0.3], [0.134, 0.4], [0.138, 0.46], [0.15, 0.51], [0.141, 0.6], [0.141, 0.7], [0.157, 0.61], [0.168, 0.69], [0.179, 0.7], [0.175, 0.8], [0.176, 0.9], [0.187, 0.96], [0.2, 0.93], [0.195, 0.85], [0.192, 0.78], [0.202, 0.74], [0.216, 0.7], [0.217, 0.61], [0.228, 0.57], [0.236, 0.5], [0.245, 0.42], [0.257, 0.41], [0.264, 0.35], [0.278, 0.32], [0.284, 0.37], [0.295, 0.415], [0.301, 0.36], [0.332, 0.32], [0.36, 0.265], [0.378, 0.2], [0.382, 0.1], [0.385, 0]),
      contorno([0.385, 0], [0.383, 0.1], [0.393, 0.17], [0.41, 0.2], [0.436, 0.225], [0.416, 0.185], [0.408, 0.15], [0.42, 0.11], [0.45, 0.08], [0.465, 0.04], [0.468, 0]),
    ], { intensidad: 24, velocidad: 24, grosor: 25, giro: 8, llama: 55, cuerpo: 80, suave: 12 }),
    capa("trazos-vivos", "pinceladas", "Pinceladas del cielo", [cielo(0.045)], { densidad: 38, tamano: 20, velocidad: 8, alcance: 38, color: null }),
    capa("espiral", "espiral", "El remolino sube", [ovalo(0.5, 0.657, 0.17)], { densidad: 26, tamano: 26, velocidad: 14, alcance: 55, sentido: "derecha", color: null }, { inicio: 5, fin: 14.5 }),
    capa("chimeneas", "humo", "Humo de las chimeneas", [ovalo(0.64, 0.115, 0.012), ovalo(0.7, 0.175, 0.012), ovalo(0.835, 0.13, 0.012)], { cantidad: 12, tamano: 14, velocidad: 24, alcance: 22, color: "#c9d6ea" }),
    capa("fugaz", "fugaz", "Estrella fugaz", [ovalo(0.46, 0.95, 0.02)], { cuantas: 3, tamano: 30, velocidad: 40, alcance: 48, direccion: 335, color: "#fff1c4" }, { inicio: 7.6, fin: 10 }),
    // Mientras el remolino sube, las estrellas dejan el cielo, giran alrededor del cuadro y vuelven a su sitio.
    capa("ronda", "ronda", "Las estrellas salen a girar", ASTROS_NOCHE, { tamano: 44, alcance: 80, sentido: "derecha", color: "#ffe58a" }, { inicio: 8.6, fin: 13.6 }),
    capa("polvo", "luciernagas", "Polvo de luz en el aire", [ovalo(0.5, 0.6, 0.5, 0.4)], { cantidad: 60, tamano: 15, velocidad: 28, alcance: 75, color: "#ffe9a6" }),
  ],
};

// Noche estrellada sobre el Ródano. Zonas medidas sobre la copia de Wikimedia (dominio público) sin su orilla
// de lienzo: 5367 x 4161 px desde (16, 12) de la copia de 5407 x 4191.
const AZOTEAS = [[0, 0.64], [0.05, 0.655], [0.092, 0.605], [0.1, 0.65], [0.112, 0.685], [0.128, 0.65], [0.135, 0.605], [0.17, 0.645], [0.2, 0.61], [0.3, 0.6], [0.4, 0.6], [0.49, 0.59], [0.5, 0.57], [0.605, 0.57], [0.613, 0.592], [0.625, 0.568], [0.75, 0.563], [0.9, 0.565], [1, 0.57]];
const RIBERA = [[0, 0.42], [0.07, 0.465], [0.15, 0.495], [0.25, 0.52], [0.35, 0.53], [0.5, 0.542], [0.65, 0.542], [0.8, 0.528], [1, 0.522]];
const PLAYA = [[0, 0.09], [0.1, 0.1], [0.2, 0.12], [0.3, 0.155], [0.4, 0.2], [0.375, 0.265], [0.385, 0.315], [0.46, 0.302], [0.6, 0.302], [0.7, 0.3], [0.76, 0.265], [0.84, 0.22], [0.92, 0.2], [1, 0.19]];
// Los mástiles quedan fuera del agua, o se doblarían con las olas.
const MASTILES = [[0.452, 0.302], [0.452, 0.45], [0.47, 0.45], [0.47, 0.302], [0.494, 0.302], [0.494, 0.485], [0.512, 0.485], [0.512, 0.302], [0.6, 0.302], [0.6, 0.49], [0.618, 0.49], [0.618, 0.302]];
const cieloRodano = (cuanto) => contorno(...subir(AZOTEAS, cuanto), [1, 1], [0, 1]);

const ASTROS_RODANO = [ovalo(0.55, 0.832, 0.05), ovalo(0.385, 0.88, 0.042), ovalo(0.258, 0.835, 0.044), ovalo(0.476, 0.865, 0.038), ovalo(0.679, 0.877, 0.04), ovalo(0.692, 0.797, 0.046), ovalo(0.622, 0.772, 0.042), ovalo(0.05, 0.816, 0.04), ovalo(0.918, 0.804, 0.036), ovalo(0.863, 0.702, 0.038), ovalo(0.408, 0.658, 0.022), ovalo(0.982, 0.775, 0.036)];

export const RODANO = {
  entrada: "pintar", superficie: "lisa", levanta: "claro", relieve: 0, oleo: 60, movimiento: 0, rafaga: 60, sonido: "danubio", volumen: 72, duracion: 15,
  capas: [
    capa("lejos", "plano", "Cielo, lejos", [cieloRodano(0)], { profundidad: -60, suave: 60 }),
    capa("agua", "plano", "Río y ciudad, a media distancia", [contorno(...PLAYA, ...alReves(AZOTEAS))], { profundidad: -20, suave: 60 }),
    capa("cerca", "plano", "Playa, cerca", [contorno([0, 0], [1, 0], ...alReves(PLAYA))], { profundidad: 25, suave: 40 }),
    capa("viento", "pincelada", "Viento del cielo", [cieloRodano(0.03)], { intensidad: 40, velocidad: 20, suave: 70 }),
    // A la mitad del ciclo se hace de noche cerrada, las estrellas grandes caen a su reflejo y del río suben faroles.
    capa("noche", "anochecer", "Cae la noche", [], { intensidad: 78, respeta: 55, suave: 60 }, { inicio: 6.4, fin: 13.6 }),
    capa("vacias", "anochecer", "Las estrellas ya no están", ASTROS_RODANO, { intensidad: 80, respeta: 0, suave: 100 }, { inicio: 7.2, fin: 13.4 }),
    capa("rio", "reflejar", "Las luces ondulan en el río", [contorno(...PLAYA.slice(0, 7), ...MASTILES, ...PLAYA.slice(9), ...alReves(RIBERA))], { intensidad: 50, velocidad: 32, color: "#ffd257", tocar: "onda", suave: 8 }),
    capa("estrellas", "brillar", "Halos de las estrellas", [
      ovalo(0.55, 0.832, 0.05), ovalo(0.385, 0.88, 0.042), ovalo(0.258, 0.835, 0.044), ovalo(0.476, 0.865, 0.038), ovalo(0.679, 0.877, 0.04), ovalo(0.692, 0.797, 0.046), ovalo(0.622, 0.772, 0.042), ovalo(0.05, 0.816, 0.04),
      ovalo(0.918, 0.804, 0.036), ovalo(0.982, 0.775, 0.036), ovalo(0.863, 0.702, 0.038), ovalo(0.371, 0.98, 0.03), ovalo(0.539, 0.985, 0.03), ovalo(0.684, 0.985, 0.032), ovalo(0.92, 0.895, 0.022), ovalo(0.408, 0.658, 0.022),
      ovalo(0.392, 0.742, 0.02), ovalo(0.662, 0.66, 0.022), ovalo(0.333, 0.765, 0.018), ovalo(0.755, 0.658, 0.014), ovalo(0.784, 0.87, 0.014), ovalo(0.126, 0.952, 0.018), ovalo(0.944, 0.648, 0.014),
    ], { intensidad: 30, velocidad: 38, color: "#e9f28a", orden: "destiempo", halo: 42, tocar: "chispas", suave: 100 }),
    capa("faroles", "brillar", "Faroles de la orilla", [[0.172, 0.565], [0.268, 0.565], [0.375, 0.564], [0.452, 0.566], [0.553, 0.558], [0.571, 0.556], [0.632, 0.55], [0.66, 0.545], [0.687, 0.547], [0.725, 0.548], [0.802, 0.538], [0.887, 0.538], [0.93, 0.538], [0.972, 0.538]].map(([x, y]) => ovalo(x, y, 0.014)), { intensidad: 60, velocidad: 40, color: "#ffb03a", orden: "destiempo", halo: 45, tocar: "chispas", suave: 80 }),
    capa("pareja", "salir", "La pareja pasea", [
      contorno([0.712, 0], [0.715, 0.014], [0.722, 0.03], [0.722, 0.09], [0.718, 0.12], [0.72, 0.145], [0.728, 0.168], [0.736, 0.178], [0.731, 0.188], [0.736, 0.2], [0.75, 0.202], [0.76, 0.188], [0.756, 0.178], [0.768, 0.17], [0.77, 0.182], [0.78, 0.19], [0.79, 0.186], [0.793, 0.17], [0.812, 0.152], [0.817, 0.125], [0.811, 0.11], [0.814, 0.075], [0.813, 0.03], [0.808, 0]),
    ], { camina: 45, direccion: 160, intensidad: 30, velocidad: 20, grosor: 10, giro: 0, llama: 0, cuerpo: 45, suave: 10 }),
    capa("trazos-vivos", "pinceladas", "Pinceladas del cielo", [cieloRodano(0.045)], { densidad: 24, tamano: 16, velocidad: 9, alcance: 46, color: null }),
    // Primero giran fuera del cuadro; al volver a su lugar, caen.
    capa("ronda", "ronda", "Las estrellas salen a girar", ASTROS_RODANO, { tamano: 40, alcance: 75, sentido: "izquierda", color: "#f2f08c" }, { inicio: 2.4, fin: 7 }),
    capa("salta-agua", "salpicar", "El río salpica", [contorno([0.1, 0.42], [0.95, 0.42], [0.95, 0.5], [0.1, 0.5])], { cantidad: 130, tamano: 13, velocidad: 42, alcance: 70, direccion: 90, color: "#a9dcf2" }, { inicio: 8.2, fin: 11.4 }),
    capa("caen", "astros", "Las estrellas caen al río", ASTROS_RODANO, { tamano: 46, alcance: 52, horizonte: 53, color: "#f2f08c" }, { inicio: 6.8, fin: 10.4 }),
    capa("faroles-suben", "farolillos", "Del río suben faroles", [contorno([0.1, 0.36], [0.35, 0.3], [0.5, 0.3], [0.72, 0.3], [0.95, 0.28], [0.95, 0.46], [0.3, 0.46], [0.1, 0.42])], { cantidad: 58, tamano: 66, alcance: 100, color: "#ffa73a" }, { inicio: 8.6, fin: 14.8 }),
    capa("fugaz", "fugaz", "Estrella fugaz", [ovalo(0.2, 0.95, 0.02)], { cuantas: 3, tamano: 28, velocidad: 40, alcance: 45, direccion: 338, color: "#fff1c4" }, { inicio: 3.6, fin: 6 }),
  ],
};

// Terraza de café por la noche. Zonas medidas sobre la copia de Wikimedia (dominio público) completa: 2348 x 2945 px.
const TEJADOS = [[0.33, 1], [0.332, 0.932], [0.42, 0.9], [0.505, 0.86], [0.5, 0.78], [0.503, 0.705], [0.56, 0.692], [0.548, 0.636], [0.612, 0.638], [0.614, 0.71], [0.626, 0.735], [0.64, 0.71], [0.645, 0.675], [0.675, 0.7], [0.68, 0.742], [0.7, 0.757], [0.735, 0.777], [0.742, 0.802], [0.75, 0.775], [0.775, 0.775], [0.772, 0.825], [0.8, 0.88], [0.825, 0.88], [0.825, 0.945], [0.84, 0.96], [0.84, 1]];
const cieloTerraza = contorno(...TEJADOS);
const TOLDO = [[0.15, 0.862], [0.24, 0.81], [0.35, 0.755], [0.45, 0.71], [0.55, 0.672], [0.52, 0.49], [0.42, 0.52], [0.33, 0.545], [0.29, 0.6], [0.24, 0.7]];

export const TERRAZA = {
  entrada: "pintar", superficie: "lisa", levanta: "claro", relieve: 0, oleo: 60, movimiento: 0, rafaga: 50, sonido: "musette", volumen: 72, duracion: 15,
  capas: [
    capa("lejos", "plano", "Cielo, lejos", [cieloTerraza], { profundidad: -70, suave: 35 }),
    capa("calle", "plano", "La calle, a media distancia", [contorno([0.5, 0.4], [0.525, 0.5], ...TEJADOS.slice(7), [1, 1], [1, 0.4])], { profundidad: -30, suave: 45 }),
    capa("piso", "plano", "Mesas y empedrado, cerca", [contorno([0, 0], [1, 0], [1, 0.33], [0.6, 0.3], [0.13, 0.25], [0, 0.25])], { profundidad: 20, suave: 100 }),
    capa("viento", "pincelada", "Viento del cielo", [cieloTerraza], { intensidad: 35, velocidad: 20, suave: 60 }),
    capa("arbol", "ondular", "El árbol se mece", [contorno([0.755, 0.69], [0.785, 0.73], [0.85, 0.78], [0.87, 0.86], [0.95, 0.91], [1, 0.92], [1, 0.6], [0.86, 0.605], [0.83, 0.66])], { intensidad: 48, velocidad: 28, suave: 60 }),
    capa("toldo", "ondular", "El toldo se mueve con el aire", [contorno(...TOLDO)], { intensidad: 18, velocidad: 24, suave: 60 }),
    capa("lampara-mece", "mecer", "La lámpara se balancea", [ovalo(0.379, 0.525, 0.032, 0.036)], { intensidad: 60, velocidad: 38, apoyo: "arriba", suave: 60 }),
    capa("clientes", "mecer", "La gente platica", [ovalo(0.32, 0.375, 0.06, 0.03), ovalo(0.47, 0.375, 0.05, 0.035)], { intensidad: 12, velocidad: 40, apoyo: "abajo", suave: 60 }),
    // Se va la luz de la calle, vuelve la lámpara y con ella una guirnalda que sale del cuadro y cruza al otro lado.
    capa("apagon", "anochecer", "Se apaga la calle", [], { intensidad: 88, respeta: 0, suave: 60 }, { inicio: 6.3, fin: 14.3 }),
    capa("lampara-alumbra", "alumbrar", "La lámpara alumbra la calle", [ovalo(0.379, 0.523, 0.03)], { intensidad: 52, velocidad: 45, alcance: 42, color: "#ffc04a", tocar: "nada", suave: 60 }, { inicio: 7.5, fin: 14.5 }),
    capa("calle-toque", "alumbrar", "Donde tocas se enciende", [contorno([0, 0], [1, 0], [1, 0.62], [0.55, 0.66], [0.15, 0.86], [0, 0.6])], { intensidad: 0, velocidad: 45, alcance: 20, color: "#ffc861", tocar: "luz", suave: 20 }),
    capa("luz-toldo", "brillar", "La luz llena el toldo", [contorno(...TOLDO)], { intensidad: 14, velocidad: 30, color: "#ffc94a", orden: "juntas", halo: 0, tocar: "nada", suave: 100 }),
    capa("lampara", "brillar", "La lámpara parpadea", [ovalo(0.379, 0.523, 0.026, 0.036)], { intensidad: 60, velocidad: 55, color: "#ffd84a", orden: "juntas", halo: 80, tocar: "chispas", suave: 100 }),
    capa("estrellas", "brillar", "Halos de las estrellas", [
      ovalo(0.725, 0.974, 0.024), ovalo(0.634, 0.81, 0.024), ovalo(0.543, 0.759, 0.024), ovalo(0.507, 0.929, 0.018), ovalo(0.692, 0.887, 0.016), ovalo(0.6, 0.986, 0.014), ovalo(0.57, 0.87, 0.012), ovalo(0.592, 0.73, 0.014), ovalo(0.687, 0.774, 0.014), ovalo(0.806, 0.919, 0.016), ovalo(0.389, 0.959, 0.012), ovalo(0.443, 0.962, 0.012), ovalo(0.597, 0.68, 0.016), ovalo(0.717, 0.834, 0.01), ovalo(0.757, 0.838, 0.01), ovalo(0.577, 0.91, 0.009), ovalo(0.653, 0.927, 0.009),
    ], { intensidad: 45, velocidad: 38, color: "#fff0a0", orden: "destiempo", halo: 60, tocar: "chispas", suave: 100 }),
    capa("ventanas", "brillar", "Ventanas de la calle", [[0.796, 0.768], [0.82, 0.772], [0.708, 0.617], [0.728, 0.613], [0.769, 0.638], [0.818, 0.624], [0.854, 0.638], [0.682, 0.488]].map(([x, y]) => ovalo(x, y, 0.009, 0.02)), { intensidad: 65, velocidad: 45, color: "#ff9a2e", orden: "una", halo: 0, tocar: "nada", suave: 60 }),
    capa("mesero", "salir", "El mesero va y viene", [contorno([0.402, 0.345], [0.4, 0.39], [0.392, 0.397], [0.402, 0.41], [0.404, 0.436], [0.411, 0.443], [0.421, 0.44], [0.424, 0.425], [0.433, 0.41], [0.43, 0.39], [0.424, 0.385], [0.42, 0.345])], { camina: 34, direccion: 345, intensidad: 12, velocidad: 20, grosor: 8, giro: 0, llama: 0, cuerpo: 40, suave: 10 }),
    capa("mujer", "salir", "La mujer de rojo se aleja", [contorno([0.661, 0.4], [0.66, 0.44], [0.656, 0.443], [0.662, 0.456], [0.663, 0.465], [0.672, 0.466], [0.68, 0.452], [0.683, 0.43], [0.691, 0.41], [0.693, 0.393], [0.67, 0.392])], { camina: 26, direccion: 165, intensidad: 4, velocidad: 20, grosor: 6, giro: 0, llama: 0, cuerpo: 30, suave: 10 }),
    capa("pareja", "salir", "La pareja cruza la plaza", [contorno([0.708, 0.362], [0.706, 0.4], [0.709, 0.44], [0.713, 0.456], [0.73, 0.455], [0.74, 0.43], [0.744, 0.456], [0.757, 0.458], [0.768, 0.442], [0.778, 0.425], [0.777, 0.4], [0.774, 0.38], [0.786, 0.364], [0.76, 0.355], [0.744, 0.356], [0.738, 0.37], [0.72, 0.36])], { camina: 38, direccion: 300, intensidad: 8, velocidad: 20, grosor: 8, giro: 0, llama: 0, cuerpo: 40, suave: 10 }),
    capa("hombre", "salir", "El hombre de amarillo pasea", [contorno([0.63, 0.339], [0.625, 0.345], [0.617, 0.38], [0.618, 0.4], [0.627, 0.408], [0.632, 0.418], [0.64, 0.414], [0.655, 0.4], [0.661, 0.392], [0.656, 0.38], [0.655, 0.34])], { camina: 26, direccion: 8, intensidad: 6, velocidad: 20, grosor: 8, giro: 0, llama: 0, cuerpo: 40, suave: 10 }),
    capa("trazos-vivos", "pinceladas", "Pinceladas del cielo", [cieloTerraza], { densidad: 14, tamano: 13, velocidad: 9, alcance: 40, color: null }),
    // Las estrellas grandes salen a dar vueltas fuera del cuadro antes de que se apague la calle y regresan ya encendida.
    capa("ronda", "ronda", "Las estrellas salen a girar", [ovalo(0.725, 0.974, 0.024), ovalo(0.634, 0.81, 0.024), ovalo(0.543, 0.759, 0.024), ovalo(0.507, 0.929, 0.018), ovalo(0.692, 0.887, 0.016), ovalo(0.592, 0.73, 0.014), ovalo(0.806, 0.919, 0.016), ovalo(0.597, 0.68, 0.016), ovalo(0.389, 0.959, 0.012), ovalo(0.57, 0.87, 0.012)], { tamano: 40, alcance: 70, sentido: "derecha", color: "#fff0a0" }, { inicio: 2.8, fin: 9.4 }),
    capa("titilan", "estrellas", "El cielo titila", [cieloTerraza], { cantidad: 60, tamano: 24, velocidad: 42, alcance: 45, color: "#fff3b8" }),
    capa("hojas", "petalos", "Hojas del árbol al viento", [contorno([0.5, 0.05], [1, 0.05], [1, 0.9], [0.8, 0.85])], { cantidad: 60, tamano: 9, velocidad: 34, alcance: 60, color: "#a9b545" }),
    capa("vapor", "humo", "Café caliente en las mesas", [ovalo(0.435, 0.27, 0.03, 0.004), ovalo(0.68, 0.312, 0.03, 0.004), ovalo(0.24, 0.268, 0.02, 0.004), ovalo(0.335, 0.357, 0.02, 0.004)], { cantidad: 26, tamano: 20, velocidad: 36, alcance: 20, color: "#f2e6cf" }),
    capa("fiesta", "cohetes", "Chispas de fiesta sobre la calle", [contorno([0.45, 0.78], [0.9, 0.78], [0.9, 0.98], [0.45, 0.98])], { cantidad: 240, tamano: 36, velocidad: 44, alcance: 100, color: "#ffd873" }, { inicio: 10.4, fin: 14.6 }),
    capa("guirnalda", "guirnalda", "Guirnalda de luces", [ovalo(0.35, 0.755, 0.01), ovalo(0.86, 0.8, 0.01), ovalo(0.55, 0.66, 0.01), ovalo(0.99, 0.6, 0.01), ovalo(0.16, 0.86, 0.01), ovalo(0.8, 0.93, 0.01)], { tamano: 74, alcance: 75, color: "#ffc04a" }, { inicio: 7.8, fin: 14.6 }),
    capa("luciernagas", "luciernagas", "Luces que salen del café", [contorno([0.15, 0.25], [0.6, 0.25], [0.95, 0.35], [0.9, 0.5], [0.5, 0.55], [0.2, 0.5])], { cantidad: 70, tamano: 18, velocidad: 30, alcance: 75, color: "#ffd76a" }, { inicio: 8, fin: 14.6 }),
    capa("espiral", "espiral", "El cielo gira", [ovalo(0.62, 0.86, 0.13)], { densidad: 20, tamano: 21, velocidad: 25, alcance: 45, sentido: "derecha", color: null }, { inicio: 8.4, fin: 14 }),
    capa("fugaz", "fugaz", "Estrella fugaz", [ovalo(0.38, 0.97, 0.02)], { cuantas: 2, tamano: 18, velocidad: 40, alcance: 24, direccion: 325, color: "#fff1c4" }, { inicio: 3.4, fin: 5.8 }),
  ],
};

// La gran ola de Kanagawa. Zonas medidas sobre la copia de Wikimedia (dominio público) sin el margen de
// papel: 8168 x 5554 px desde (28, 42) de la copia de 8242 x 5640.
const CRESTA = [[0.095, 0.665], [0.15, 0.77], [0.22, 0.855], [0.29, 0.91], [0.37, 0.935], [0.42, 0.915], [0.46, 0.89], [0.515, 0.84], [0.52, 0.79], [0.575, 0.76], [0.612, 0.68]];
const GARRAS = [[0.44, 0.7], [0.4, 0.78], [0.38, 0.88], [0.42, 0.915], [0.46, 0.89], [0.515, 0.84], [0.52, 0.79], [0.575, 0.76], [0.612, 0.68], [0.6, 0.61], [0.57, 0.57], [0.53, 0.59], [0.49, 0.61]];
const VALLE = [[0, 0.61], [0.05, 0.62], ...CRESTA, [0.57, 0.57], [0.49, 0.61], [0.42, 0.65], [0.405, 0.55], [0.43, 0.43], [0.48, 0.335], [0.53, 0.28], [0.58, 0.28]];
const BARCA_CERCA = [[0.41, 0.26], [0.44, 0.215], [0.48, 0.18], [0.59, 0.13], [0.7, 0.115], [0.79, 0.145], [0.84, 0.14], [0.77, 0.075], [0.7, 0.048], [0.62, 0.042], [0.55, 0.05], [0.49, 0.09], [0.44, 0.16]];
const BARCA_LEJOS = [[0.56, 0.32], [0.62, 0.285], [0.73, 0.295], [0.8, 0.33], [0.82, 0.39], [0.89, 0.47], [0.935, 0.49], [0.91, 0.42], [0.85, 0.335], [0.77, 0.27], [0.7, 0.24], [0.64, 0.24]];
const BARCA_IZQUIERDA = [[0.03, 0.55], [0.08, 0.45], [0.16, 0.4], [0.255, 0.345], [0.2, 0.29], [0.13, 0.3], [0.09, 0.37], [0.05, 0.46]];
const cieloOla = contorno([0.68, 0.56], [0.66, 0.95], [1, 0.95], [1, 0.68], [0.9, 0.6]);

export const GRAN_OLA = {
  entrada: "aparecer", superficie: "lisa", levanta: "claro", relieve: 0, oleo: 0, movimiento: 0, rafaga: 0, sonido: "sakura", volumen: 72, duracion: 15,
  capas: [
    capa("fuji-lejos", "plano", "Cielo y Fuji, al fondo", [contorno(...VALLE.slice(14), [0.75, 0.29], [0.94, 0.51], [1, 0.59], [1, 1], [0, 1], [0, 0.7], ...CRESTA)], { profundidad: -70, suave: 60 }),
    capa("ola-cerca", "plano", "La ola, al frente", [contorno(...VALLE, [0.45, 0.2], [0.38, 0], [0, 0])], { profundidad: 40, suave: 80 }),
    capa("ola", "crecer", "La ola crece y rompe", [contorno([0.24, 0.36], [0.24, 0.99], [0.6, 0.99], [0.66, 0.75], [0.6, 0.36])], { intensidad: 78, giro: 80, sentido: "derecha", tocar: "agua", suave: 100 }),
    capa("garras", "ondular", "Las garras de espuma se curvan", [contorno(...GARRAS)], { intensidad: 22, velocidad: 34, suave: 80 }),
    capa("espuma", "ondular", "Hierve la espuma", [contorno([0, 0.6], [0.3, 0.64], [0.38, 0.55], [0.3, 0.5], [0.12, 0.45], [0, 0.4]), contorno([0.03, 0], [0.03, 0.24], [0.2, 0.28], [0.36, 0.36], [0.41, 0.27], [0.38, 0])], { intensidad: 16, velocidad: 30, suave: 80 }),
    capa("oleaje", "ondular", "El mar se mece", [contorno([0.45, 0], [0.42, 0.25], [0.5, 0.28], [0.6, 0.24], [0.75, 0.23], [1, 0.35], [1, 0])], { intensidad: 14, velocidad: 24, suave: 90 }),
    // Las barcas dan 3 y 2 vueltas exactas por ciclo, para que no brinquen al repetir.
    capa("barca-1", "desplazar", "Barca de enfrente", [contorno(...BARCA_CERCA)], { intensidad: 14, velocidad: 40, direccion: 90, suave: 100 }),
    capa("barca-2", "desplazar", "Barca junto al Fuji", [contorno(...BARCA_LEJOS)], { intensidad: 10, velocidad: 28.3, direccion: 100, suave: 100 }),
    capa("barca-3", "desplazar", "Barca bajo la ola", [contorno(...BARCA_IZQUIERDA)], { intensidad: 12, velocidad: 40, direccion: 80, suave: 100 }),
    capa("remeros", "desplazar", "Los remeros se agachan", [ovalo(0.77, 0.115, 0.07, 0.035), ovalo(0.86, 0.385, 0.05, 0.06), ovalo(0.21, 0.32, 0.025, 0.02)], { intensidad: 14, velocidad: 40, direccion: 90, suave: 100 }, { inicio: 7, fin: 10.2 }),
    // El cielo se cierra mientras la ola sube, un relámpago la alumbra al romper y luego aclara.
    capa("tormenta", "anochecer", "Se cierra el cielo", [], { intensidad: 74, respeta: 0, suave: 60 }, { inicio: 2.4, fin: 11.8 }),
    // Primero caen rayos sobre el horizonte; al romper, saltan de la cresta hacia quien mira; uno más se aleja.
    capa("rayos-cielo", "rayos", "Rayos sobre el mar", [ovalo(0.86, 0.93, 0.02), ovalo(0.68, 0.96, 0.02), ovalo(0.95, 0.86, 0.02)], { tamano: 50, alcance: 62, direccion: 262, color: "#9cc2ff" }, { inicio: 3.4, fin: 6.9 }),
    capa("rayos-ola", "rayos", "Rayos que salen de la ola", [ovalo(0.44, 0.87, 0.02), ovalo(0.3, 0.9, 0.02), ovalo(0.56, 0.74, 0.02), ovalo(0.18, 0.8, 0.02), ovalo(0.5, 0.83, 0.02), ovalo(0.37, 0.92, 0.02)], { tamano: 72, alcance: 88, direccion: 82, color: "#8fb8ff" }, { inicio: 7.5, fin: 10.2 }),
    capa("rayo-lejos", "rayos", "El último rayo", [ovalo(0.8, 0.95, 0.02)], { tamano: 36, alcance: 50, direccion: 275, color: "#b9d2ff" }, { inicio: 11, fin: 11.9 }),
    capa("aguacero", "lluvia", "El aguacero", [], { cantidad: 190, tamano: 26, velocidad: 92, alcance: 70, color: "#c9dcea" }, { inicio: 2.9, fin: 11 }),
    capa("golpe", "temblar", "Retumba el golpe", [], { intensidad: 16, velocidad: 90, suave: 0 }, { inicio: 7.7, fin: 8.7 }),
    capa("nubes", "recorrer", "Pasan las nubes", [cieloOla], { intensidad: 22, velocidad: 6, direccion: 0, suave: 100 }),
    capa("salpica", "gotas", "Rompe y salpica hacia ti", [contorno(...GARRAS)], { cantidad: 240, tamano: 10, velocidad: 45, alcance: 78, direccion: 40, color: "#f4efdb" }, { inicio: 7.5, fin: 11 }),
    capa("salpica-cresta", "gotas", "La cresta estalla", [contorno([0.2, 0.8], [0.37, 0.93], [0.5, 0.84], [0.42, 0.74], [0.25, 0.7])], { cantidad: 240, tamano: 17, velocidad: 45, alcance: 100, direccion: 75, color: "#f4efdb" }, { inicio: 7.7, fin: 11.6 }),
    capa("nieva", "caer", "La espuma nieva sobre el Fuji", [contorno([0.5, 0.6], [0.6, 0.75], [0.76, 0.72], [0.74, 0.5], [0.56, 0.45])], { cantidad: 90, tamano: 1, velocidad: 28, alcance: 34, color: "#f4efdb" }, { inicio: 8.2, fin: 14.4 }),
  ],
};

// Astronauta Wormhole. Zonas medidas sobre la foto enderezada del cuadro impreso (900 x 1482 px): no hay original.
// El brazo derecho se queda en el cuadro: la foto lo corta y afuera se vería como una tabla.
const ASTRONAUTA = [[0.713, 0.629], [0.711, 0.652], [0.733, 0.673], [0.778, 0.684], [0.822, 0.684], [0.861, 0.673], [0.88, 0.652], [0.882, 0.622], [0.907, 0.605], [0.917, 0.565], [0.956, 0.551], [0.969, 0.526], [0.987, 0.504], [0.993, 0.48], [0.997, 0.433], [0.997, 0.386], [0.996, 0.345], [0.989, 0.315], [0.967, 0.308], [0.942, 0.318], [0.933, 0.335], [0.942, 0.356], [0.967, 0.366], [0.97, 0.406], [0.967, 0.433], [0.944, 0.457], [0.911, 0.474], [0.891, 0.47], [0.867, 0.443], [0.842, 0.426], [0.822, 0.399], [0.794, 0.352], [0.761, 0.305], [0.722, 0.278], [0.689, 0.244], [0.653, 0.231], [0.636, 0.207], [0.642, 0.187], [0.64, 0.163], [0.627, 0.146], [0.578, 0.138], [0.52, 0.144], [0.496, 0.158], [0.5, 0.18], [0.516, 0.207], [0.533, 0.238], [0.556, 0.265], [0.572, 0.298], [0.583, 0.339], [0.589, 0.362], [0.556, 0.352], [0.511, 0.335], [0.472, 0.315], [0.45, 0.288], [0.417, 0.258], [0.391, 0.231], [0.378, 0.207], [0.38, 0.187], [0.371, 0.165], [0.351, 0.148], [0.307, 0.144], [0.256, 0.155], [0.238, 0.17], [0.249, 0.194], [0.269, 0.216], [0.283, 0.238], [0.306, 0.278], [0.322, 0.318], [0.344, 0.345], [0.4, 0.366], [0.467, 0.403], [0.533, 0.443], [0.572, 0.467], [0.606, 0.491], [0.617, 0.521], [0.622, 0.545], [0.583, 0.538], [0.533, 0.518], [0.494, 0.497], [0.461, 0.487], [0.436, 0.467], [0.417, 0.44], [0.389, 0.433], [0.369, 0.443], [0.367, 0.467], [0.394, 0.487], [0.417, 0.514], [0.45, 0.538], [0.5, 0.558], [0.556, 0.578], [0.6, 0.602], [0.667, 0.615]];
const AGUJERO = [0.555, 0.64];

export const WORMHOLE = {
  entrada: "aparecer", superficie: "lisa", levanta: "claro", relieve: 0, oleo: 0, movimiento: 0, rafaga: 0, sonido: "cosmos", volumen: 75, duracion: 15,
  capas: [
    capa("fondo", "plano", "El túnel, muy al fondo", [ovalo(0.45, 0.64, 0.42, 0.26)], { profundidad: -95, suave: 100 }),
    capa("corriente", "pincelada", "La luz corre por el túnel", [], { intensidad: 62, velocidad: 42, sentido: "derecha", suave: 60 }),
    capa("tunel", "remolino", "El agujero gira", [ovalo(0.44, 0.635, 0.3, 0.17)], { intensidad: 70, velocidad: 42, sentido: "derecha", suave: 90 }),
    capa("sol", "brillar", "La estrella naranja", [ovalo(0.108, 0.693, 0.035)], { intensidad: 60, velocidad: 40, color: "#ff9a3c", orden: "juntas", halo: 70, tocar: "chispas", suave: 100 }),
    capa("nucleo", "brillar", "El centro late", [ovalo(...AGUJERO, 0.04)], { intensidad: 45, velocidad: 52, color: "#d9a8ff", orden: "juntas", halo: 90, tocar: "chispas", suave: 100 }),
    // La pintura entera se abre: detrás de él queda un túnel sin fondo.
    capa("portal", "portal", "El agujero de gusano se abre", [ovalo(...AGUJERO, 1, 1)], { intensidad: 100, velocidad: 48, sentido: "derecha", suave: 0 }, { inicio: 2, fin: 14.2 }),
    capa("astronauta", "salir", "El astronauta flota libre y se sale del cuadro", [contorno(...ASTRONAUTA)], { intensidad: 70, velocidad: 24, grosor: 14, giro: 45, llama: 0, cuerpo: 60, camina: 0, direccion: 0, flota: 100, filo: 80, color: "#a9b8ff", suave: 8 }),
    capa("alumbra", "alumbrar", "El portal alumbra al astronauta", [ovalo(...AGUJERO, 0.03)], { intensidad: 30, velocidad: 60, alcance: 45, color: "#b9a0ff", tocar: "luz", suave: 60 }, { inicio: 2.4, fin: 14 }),
    capa("polvo", "estrellas", "Polvo de estrellas", [], { cantidad: 110, tamano: 18, velocidad: 45, alcance: 95, color: "#d8e4ff" }),
    capa("fugaz", "fugaz", "Meteoros", [ovalo(0.15, 0.95, 0.02)], { cuantas: 4, tamano: 30, velocidad: 50, alcance: 75, direccion: 325, color: "#cfe0ff" }, { inicio: 0.4, fin: 2.8 }),
    capa("velocidad", "hiper", "Luces que salen disparadas hacia ti", [ovalo(...AGUJERO, 0.03)], { cantidad: 170, tamano: 26, velocidad: 52, alcance: 80, color: "#9fbcff" }, { inicio: 2.6, fin: 13.8 }),
    capa("anillos", "anillos", "Anillos que rodean el cuadro", [ovalo(...AGUJERO, 0.03)], { cantidad: 6, tamano: 40, velocidad: 38, alcance: 70, color: "#a98bff" }, { inicio: 3, fin: 13.4 }),
    capa("rocas", "rocas", "Meteoritos en órbita", [ovalo(...AGUJERO, 0.03)], { cantidad: 16, tamano: 60, velocidad: 38, alcance: 60, color: "#b48cff" }, { inicio: 3.4, fin: 13.6 }),
    capa("rastro", "rastro", "El rastro del astronauta", [ovalo(...AGUJERO, 0.03)], { cantidad: 150, tamano: 34, velocidad: 45, alcance: 50, color: "#bcd0ff" }),
    capa("descargas", "rayos", "Energía del agujero", [ovalo(0.3, 0.72, 0.02), ovalo(0.55, 0.76, 0.02), ovalo(0.24, 0.58, 0.02), ovalo(0.45, 0.78, 0.02), ovalo(0.65, 0.72, 0.02)], { tamano: 78, alcance: 90, direccion: 100, color: "#b79bff" }, { inicio: 5.6, fin: 10.6 }),
    capa("estallido", "chispas", "Chispas del centro", [ovalo(0.52, 0.64, 0.12, 0.07)], { cantidad: 170, tamano: 34, velocidad: 50, alcance: 100, color: "#cdbcff" }, { inicio: 5.6, fin: 12.6 }),
    capa("orbita", "ronda", "Luces en órbita alrededor del cuadro", [[0.3, 0.72], [0.24, 0.6], [0.36, 0.55], [0.55, 0.75], [0.62, 0.68], [0.42, 0.77], [0.108, 0.693]].map(([x, y]) => ovalo(x, y, 0.03)), { tamano: 34, alcance: 78, sentido: "derecha", color: "#c9b6ff" }, { inicio: 7.6, fin: 13.6 }),
  ],
};

// ---------- Astronauta Nubes Rosas ----------
const ASTRONAUTA_NUBES = [[0.483, 0.611], [0.442, 0.606], [0.405, 0.598], [0.412, 0.583], [0.403, 0.565], [0.402, 0.546], [0.38, 0.543], [0.363, 0.528], [0.353, 0.507], [0.333, 0.486], [0.315, 0.462], [0.312, 0.435], [0.327, 0.42], [0.343, 0.41], [0.353, 0.415], [0.352, 0.429], [0.37, 0.433], [0.393, 0.462], [0.407, 0.47], [0.403, 0.441], [0.412, 0.415], [0.42, 0.388], [0.425, 0.351], [0.437, 0.323], [0.467, 0.325], [0.493, 0.333], [0.502, 0.367], [0.51, 0.388], [0.518, 0.363], [0.512, 0.333], [0.537, 0.318], [0.568, 0.311], [0.58, 0.32], [0.573, 0.343], [0.588, 0.388], [0.595, 0.433], [0.593, 0.474], [0.597, 0.495], [0.617, 0.492], [0.647, 0.474], [0.657, 0.456], [0.65, 0.441], [0.66, 0.433], [0.672, 0.439], [0.685, 0.427], [0.7, 0.433], [0.71, 0.451], [0.707, 0.47], [0.693, 0.484], [0.667, 0.507], [0.643, 0.528], [0.623, 0.541], [0.597, 0.552], [0.597, 0.574], [0.583, 0.587], [0.567, 0.589], [0.568, 0.599], [0.53, 0.607]];
const CIELO_NUBES = [[0.453, 1.0], [0.497, 0.967], [0.483, 0.893], [0.46, 0.86], [0.55, 0.836], [0.623, 0.785], [0.592, 0.753], [0.53, 0.712], [0.483, 0.7], [0.5, 0.684], [0.567, 0.689], [0.603, 0.647], [0.733, 0.651], [0.817, 0.684], [0.95, 0.696], [0.967, 0.753], [1.0, 0.785], [1.0, 0.869], [0.933, 0.889], [0.913, 0.93], [0.833, 0.942], [0.927, 0.959], [0.937, 0.988], [1.0, 0.993], [1.0, 1.0]];
const NUBES_CERCA = [[0.0, 0.343], [0.1, 0.376], [0.217, 0.425], [0.333, 0.351], [0.433, 0.318], [0.583, 0.302], [0.7, 0.26], [0.8, 0.359], [1.0, 0.458], [1.0, 0.0], [0.0, 0.0]];
const LUCERO = [0.8, 0.8];
export const NUBES_ROSAS = {
  entrada: "aparecer", superficie: "lisa", levanta: "claro", relieve: 0, oleo: 0, movimiento: 10, rafaga: 0, sonido: "nubes", volumen: 75, duracion: 15,
  capas: [
    capa("fondo", "plano", "El cielo, muy lejos", [contorno(...CIELO_NUBES)], { profundidad: -95, suave: 70 }),
    capa("cerca", "plano", "Las nubes de abajo, cerca", [contorno(...NUBES_CERCA)], { profundidad: 55, suave: 90 }),
    capa("corren", "ondular", "Las nubes se mueven", [ovalo(0.15, 0.75, 0.3, 0.25), ovalo(0.15, 0.35, 0.3, 0.2), ovalo(0.85, 0.4, 0.28, 0.25)], { intensidad: 34, velocidad: 20, suave: 100 }),
    capa("respiran", "latir", "Las nubes de abajo respiran", [ovalo(0.5, 0.12, 0.6, 0.16)], { intensidad: 30, velocidad: 30, suave: 100 }),
    capa("noche", "anochecer", "El cielo se hace de noche", [contorno(...CIELO_NUBES)], { intensidad: 88, respeta: 15, suave: 34 }, { inicio: 1.6, fin: 14 }),
    capa("tarde", "anochecer", "Baja la luz para que brille lo demás", [], { intensidad: 34, respeta: 80, suave: 60 }, { inicio: 1.8, fin: 14 }),
    capa("sol", "brillar", "El sol detrás de las nubes", [ovalo(0.77, 0.625, 0.09, 0.03)], { intensidad: 62, velocidad: 32, color: "#ffc27a", orden: "juntas", halo: 45, tocar: "chispas", suave: 100 }),
    capa("alumbra", "alumbrar", "El sol alumbra las nubes", [ovalo(0.8, 0.62, 0.05)], { intensidad: 26, velocidad: 45, alcance: 35, color: "#ffd2a0", tocar: "luz", suave: 60 }, { inicio: 2, fin: 14 }),
    capa("casco", "destellar", "Brilla su casco", [ovalo(0.492, 0.575, 0.06, 0.033)], { intensidad: 90, velocidad: 52, direccion: 25, color: "#ffffff", suave: 20 }),
    capa("astronauta", "salir", "El astronauta sale del cuadro sobre una nube", [contorno(...ASTRONAUTA_NUBES)], { intensidad: 70, velocidad: 24, grosor: 14, giro: 35, llama: 0, cuerpo: 60, camina: 0, direccion: 90, flota: 100, filo: 8, color: "#ffd9ec", suave: 8 }),
    capa("nubes", "nubes", "Las nubes se desbordan del marco", [ovalo(0.17, 0.4, 0.16, 0.075), ovalo(0.17, 0.79, 0.15, 0.08), ovalo(0.82, 0.42, 0.15, 0.07)], { cantidad: 154, tamano: 46, velocidad: 28, alcance: 60, color: "#ff78b4" }, { inicio: 1.2, fin: 14.4 }),
    capa("planeta", "planeta", "Un planeta sale del cielo", [ovalo(...LUCERO, 0.05)], { tamano: 44, alcance: 62, color: "#2fb7b5" }, { inicio: 3.4, fin: 13.8 }),
    capa("estrellas", "estrellas", "Estrellas en el cielo", [contorno(...CIELO_NUBES)], { cantidad: 90, tamano: 22, velocidad: 45, alcance: 70, color: "#fff0d8" }),
    capa("fugaz", "fugaz", "Estrellas fugaces", [ovalo(0.55, 0.95, 0.02)], { cuantas: 4, tamano: 36, velocidad: 50, alcance: 80, direccion: 325, color: "#ffe2f2" }, { inicio: 2.2, fin: 5 }),
    capa("rastro", "rastro", "Polvo de estrellas tras él", [ovalo(...LUCERO, 0.03)], { cantidad: 170, tamano: 40, velocidad: 42, alcance: 60, color: "#ffd0ea" }),
    capa("rayos", "rayos", "Relámpagos entre las nubes", [ovalo(0.1, 0.42, 0.02), ovalo(0.92, 0.36, 0.02), ovalo(0.2, 0.7, 0.02), ovalo(0.85, 0.5, 0.02)], { tamano: 58, alcance: 80, direccion: 80, color: "#ffa3f0" }, { inicio: 6, fin: 11 }),
    capa("ronda", "ronda", "Estrellas en órbita alrededor del cuadro", [[0.6, 0.9], [0.7, 0.95], [0.84, 0.88], [0.72, 0.8], [0.62, 0.74], [0.9, 0.77], [0.78, 0.7]].map(([x, y]) => ovalo(x, y, 0.03)), { tamano: 36, alcance: 72, sentido: "izquierda", color: "#ffe6a8" }, { inicio: 7, fin: 13.4 }),
    capa("luces", "luciernagas", "Luces que suben de las nubes", [ovalo(0.5, 0.2, 0.5, 0.2)], { cantidad: 80, tamano: 20, velocidad: 28, alcance: 75, color: "#ffd9a0" }),
  ],
};

// El David de los audífonos: la bomba de chicle crece fuera del cuadro y truena; todo baila al mismo compás.
const CABEZA_ESTATUA = [0.08, 0.84, 0.07, 0.93, 0.2, 0.975, 0.42, 1, 0.66, 0.985, 0.78, 0.94, 0.75, 0.88, 0.84, 0.85, 0.83, 0.79, 0.82, 0.7, 0.8, 0.55, 0.77, 0.52, 0.66, 0.46, 0.5, 0.38, 0.3, 0.36, 0.22, 0.42, 0.13, 0.52, 0.16, 0.6, 0.13, 0.7, 0.07, 0.77];
const FIGURA_ESTATUA = [0.07, 0.93, 0.2, 0.975, 0.42, 1, 0.66, 0.985, 0.78, 0.94, 0.86, 0.85, 0.94, 0.77, 1, 0.76, 1, 0.58, 0.82, 0.565, 0.8, 0.52, 0.87, 0.39, 0.96, 0.37, 1, 0.34, 1, 0, 0, 0, 0, 0.27, 0.12, 0.31, 0.27, 0.36, 0.22, 0.42, 0.13, 0.52, 0.09, 0.535, 0, 0.54, 0, 0.72, 0.07, 0.72, 0.07, 0.84];
const FONDO_ESTATUA = [[0.8, 1, 1, 1, 1, 0.79, 0.88, 0.8, 0.8, 0.93], [0, 0.53, 0.09, 0.525, 0.2, 0.42, 0.24, 0.37, 0.1, 0.32, 0, 0.28], [0.83, 0.56, 1, 0.58, 1, 0.38, 0.88, 0.4, 0.82, 0.5], [0, 1, 0.18, 0.99, 0.06, 0.92, 0.05, 0.78, 0, 0.74]];
const LENTE_IZQ = [0.28, 0.75, 0.145, 0.066], LENTE_DER = [0.65, 0.78, 0.138, 0.063];
export const ESTATUA = {
  entrada: "aparecer", superficie: "lisa", levanta: "claro", relieve: 0, oleo: 0, movimiento: 6, rafaga: 0, sonido: "chicle", volumen: 78, duracion: 15,
  capas: [
    capa("fondo", "plano", "El grafiti, lejos", FONDO_ESTATUA.map((f) => contorno(...f)), { profundidad: -85, suave: 45 }),
    capa("figura", "plano", "La estatua, cerca", [contorno(...FIGURA_ESTATUA)], { profundidad: 45, suave: 60 }),
    capa("ritmo", "mecer", "Mueve la cabeza con la música", [contorno(...CABEZA_ESTATUA)], { intensidad: 20, velocidad: 80, apoyo: "abajo", suave: 60 }),
    capa("cachete", "latir", "Los cachetes se inflan", [ovalo(0.52, 0.61, 0.24, 0.07)], { intensidad: 22, velocidad: 60, suave: 90 }),
    capa("audifonos", "latir", "Los audífonos retumban", [ovalo(0.08, 0.63, 0.12, 0.1), ovalo(0.9, 0.67, 0.12, 0.1)], { intensidad: 42, velocidad: 100, suave: 60 }),
    capa("neon", "brillar", "Los audífonos se encienden", [ovalo(0.08, 0.63, 0.09, 0.085), ovalo(0.9, 0.67, 0.09, 0.09)], { intensidad: 72, velocidad: 100, color: "#ff3fa4", orden: "juntas", halo: 60, tocar: "chispas", suave: 70 }),
    capa("lentes", "destellar", "Brillan los lentes", [ovalo(...LENTE_IZQ), ovalo(...LENTE_DER)], { intensidad: 95, velocidad: 58, direccion: 30, color: "#ffffff", suave: 14 }),
    capa("colores", "colorear", "La pista de baile se refleja en los lentes", [ovalo(...LENTE_IZQ), ovalo(...LENTE_DER)], { intensidad: 60, velocidad: 62, suave: 18 }, { inicio: 7.6, fin: 14 }),
    capa("grafiti", "brillar", "El grafiti se prende", FONDO_ESTATUA.slice(0, 3).map((f) => contorno(...f)), { intensidad: 45, velocidad: 80, color: "#19d3e6", orden: "destiempo", halo: 0, suave: 60 }, { inicio: 2, fin: 14.2 }),
    capa("noche", "anochecer", "Se apaga la luz para la fiesta", [], { intensidad: 52, respeta: 62, suave: 60 }, { inicio: 1.6, fin: 14.2 }),
    capa("alumbra", "alumbrar", "Luz de los audífonos sobre la cara", [ovalo(0.1, 0.62, 0.05), ovalo(0.88, 0.66, 0.05)], { intensidad: 42, velocidad: 80, alcance: 42, color: "#2fe0f0", suave: 60 }, { inicio: 2, fin: 14 }),
    capa("goma", "goma", "La bomba de chicle crece y truena", [ovalo(0.538, 0.627, 0.113, 0.0515)], { cantidad: 90, tamano: 46, alcance: 62, color: "#f0409a" }, { inicio: 0.4, fin: 14.6 }),
    capa("notas", "notas", "Notas que salen de los audífonos", [ovalo(0.1, 0.64, 0.06, 0.07), ovalo(0.9, 0.68, 0.06, 0.07)], { cantidad: 30, tamano: 50, velocidad: 42, alcance: 66, color: "#ff4fa8" }),
    capa("ecualizador", "ecualizador", "El marco salta con la música", [], { cantidad: 132, tamano: 42, alcance: 52, color: "#ff3f9f" }, { inicio: 1, fin: 14.8 }),
    capa("rayos", "rayos", "Descargas de los audífonos", [ovalo(0.06, 0.6, 0.02), ovalo(0.94, 0.65, 0.02), ovalo(0.06, 0.68, 0.02), ovalo(0.94, 0.72, 0.02)], { tamano: 52, alcance: 72, direccion: 80, color: "#7df3ff" }, { inicio: 7.6, fin: 12.6 }),
    capa("ronda", "ronda", "Luces de fiesta alrededor del cuadro", [[0.3, 0.9], [0.5, 0.95], [0.7, 0.9], [0.8, 0.75], [0.2, 0.75]].map(([x, y]) => ovalo(x, y, 0.03)), { tamano: 32, alcance: 78, sentido: "derecha", color: "#ffe27a" }, { inicio: 8, fin: 14 }),
    capa("brillos", "luciernagas", "Chispas de colores", [ovalo(0.5, 0.35, 0.5, 0.35)], { cantidad: 70, tamano: 20, velocidad: 36, alcance: 75, color: "#ff9ad2" }),
  ],
};

// ASTRONAUTA ESPACIAL: horizonte de sucesos. Sale del cuadro mientras se abre un agujero negro sobre su hombro; un cometa
// cruza por enfrente, cae dentro y todo estalla en el golpe fuerte. Zonas medidas sobre el recorte impreso de la original.
const ASTRONAUTA_ESPACIAL = [[0.5574, 0.9961], [0.6068, 0.9944], [0.6167, 0.9747], [0.6521, 0.9648], [0.6973, 0.9418], [0.7287, 0.922], [0.727, 0.903], [0.7385, 0.8709], [0.7839, 0.8676], [0.8168, 0.8536], [0.8292, 0.8182], [0.8168, 0.7878], [0.8004, 0.7671], [0.7937, 0.7342], [0.7798, 0.7013], [0.7814, 0.6766], [0.8028, 0.642], [0.8209, 0.5941], [0.839, 0.553], [0.8522, 0.5118], [0.8539, 0.4706], [0.8703, 0.4295], [0.8802, 0.3924], [0.8753, 0.3553], [0.8885, 0.3405], [0.905, 0.3265], [0.9139, 0.2647], [0.9197, 0.2153], [0.9222, 0.1741], [0.9206, 0.1329], [0.905, 0.0835], [0.8967, 0.0423], [0.8885, 0], [0.8687, 0], [0.8621, 0.0752], [0.8498, 0.0984], [0.8333, 0.0851], [0.8275, 0.1041], [0.8333, 0.1411], [0.8225, 0.1824], [0.8127, 0.2318], [0.7921, 0.2812], [0.7757, 0.3059], [0.7699, 0.2911], [0.7798, 0.24], [0.7863, 0.1906], [0.8011, 0.1329], [0.7929, 0], [0.2542, 0], [0.2477, 0.0917], [0.2345, 0.1329], [0.2271, 0.1741], [0.2271, 0.2318], [0.2148, 0.2565], [0.2098, 0.3059], [0.2115, 0.3322], [0.2312, 0.3371], [0.2205, 0.3635], [0.2246, 0.4212], [0.2403, 0.4665], [0.2494, 0.4937], [0.2732, 0.5283], [0.2856, 0.5612], [0.3103, 0.6024], [0.3391, 0.6519], [0.3696, 0.6781], [0.3539, 0.7013], [0.3539, 0.7424], [0.3696, 0.7556], [0.335, 0.7631], [0.3383, 0.833], [0.3515, 0.8742], [0.3638, 0.8891], [0.405, 0.8824], [0.4067, 0.9154], [0.4379, 0.9178], [0.4478, 0.9088], [0.4667, 0.9319], [0.4998, 0.9566], [0.5327, 0.9714], [0.5557, 0.9747]];
export const ESPACIAL = {
  entrada: "aparecer", superficie: "lisa", levanta: "claro", relieve: 0, oleo: 0, movimiento: 0, rafaga: 0, sonido: "abismo", volumen: 66, duracion: 15,
  capas: [
    capa("fondo", "plano", "El espacio, muy al fondo", [ovalo(0.1508, 0.8083, 0.2807, 0.2965), ovalo(0.9273, 0.413, 0.1123, 0.3954)], { profundidad: -90, suave: 100 }),
    capa("astronauta", "salir", "El astronauta sale del cuadro", [contorno(...ASTRONAUTA_ESPACIAL)], { avanza: 100, late: 30, intensidad: 0, velocidad: 20, grosor: 16, giro: 0, llama: 0, cuerpo: 85, camina: 0, direccion: 0, flota: 0, filo: 10, color: "#9cc4ff", suave: 4 }, { inicio: 1.2, fin: 14 }),
    capa("noche", "anochecer", "La luz se va hacia el agujero", [], { intensidad: 52, respeta: 60, suave: 60 }, { inicio: 1.4, fin: 14 }),
    capa("sol", "brillar", "El sol arde detrás del hombro", [ovalo(0.801, 0.6798, 0.0468, 0.0494)], { intensidad: 58, velocidad: 40, color: "#ff8a45", orden: "juntas", halo: 60, tocar: "chispas", suave: 100 }),
    capa("alumbra", "alumbrar", "El sol le da en el traje", [ovalo(0.815, 0.6798, 0.0374)], { intensidad: 34, velocidad: 48, alcance: 42, color: "#ff9a5c", tocar: "luz", suave: 60 }, { inicio: 2, fin: 14 }),
    capa("visor", "destellar", "El reflejo corre por el visor", [ovalo(0.5858, 0.8281, 0.145, 0.1235)], { intensidad: 85, velocidad: 52, direccion: 25, color: "#cfe8ff", suave: 16 }),
    capa("faros", "brillar", "Las luces del casco parpadean", [ovalo(0.3828, 0.8548, 0.0187, 0.0217), ovalo(0.7046, 0.5276, 0.0122, 0.0138)], { intensidad: 80, velocidad: 96, color: "#ff5a3c", orden: "destiempo", halo: 24, tocar: "luz", suave: 50 }, { inicio: 2, fin: 14 }),
    capa("estrellas", "estrellas", "Estrellas que salen del cuadro", [], { cantidad: 60, tamano: 8, velocidad: 45, alcance: 95, color: "#dbe8ff" }),
    capa("agujero", "agujero", "Se abre un agujero negro", [], { alcance: 60 }),
    capa("escombros", "escombros", "Asteroides alrededor del cuadro", [], { tamano: 55, alcance: 65 }),
    capa("cometa", "cometa", "Un cometa cruza y cae en el agujero", [], { tamano: 50, alcance: 60, color: "#8fd8ff" }, { inicio: 3.6, fin: 11.4 }),
    capa("mira", "mira", "La mira del casco sigue al cometa", [ovalo(0.5858, 0.8281, 0.145, 0.1235)], { tamano: 45, alcance: 60, color: "#bfe6ff" }, { inicio: 2.8, fin: 11 }),
    capa("velocidad", "hiper", "Esquirlas del estallido", [ovalo(0.97, 0.90, 0.0281)], { cantidad: 110, tamano: 18, velocidad: 72, alcance: 85, color: "#ffb27a" }, { inicio: 10, fin: 13 }),
    capa("brasas", "luciernagas", "Brasas flotando", [ovalo(0.5, 0.35, 0.5, 0.35)], { cantidad: 60, tamano: 13, velocidad: 48, alcance: 80, color: "#ff7a3c" }, { inicio: 2.4, fin: 14.4 }),
  ],
};

// GEISHA POP ART: Tokio de tinta. Se abre una sombrilla roja detrás de ella, bajan farolillos y un dragón de tinta rodea el
// cuadro hasta asomarse y rugir. Zonas medidas sobre la imagen reconstruida, que calca la geometría del cuadro impreso.
const FIGURA_GEISHA = [[0.0, 0.0], [0.0, 0.3164], [0.03, 0.3303], [0.1, 0.3379], [0.16, 0.3251], [0.225, 0.3282], [0.252, 0.3753], [0.255, 0.4112], [0.243, 0.447], [0.225, 0.4982], [0.185, 0.5392], [0.165, 0.5392], [0.16, 0.488], [0.154, 0.447], [0.11, 0.47], [0.075, 0.5084], [0.068, 0.5597], [0.08, 0.6109], [0.098, 0.6672], [0.045, 0.6815], [0.0, 0.7107], [0.0, 0.9631], [0.06, 0.9734], [0.13, 0.9785], [0.18, 0.9744], [0.222, 0.9488], [0.262, 0.9119], [0.34, 0.9191], [0.42, 0.9242], [0.51, 0.9309], [0.56, 0.9616], [0.61, 0.977], [0.68, 0.9836], [0.735, 0.9821], [0.77, 0.9539], [0.8, 0.9309], [0.86, 0.9155], [0.895, 0.8771], [0.905, 0.831], [0.872, 0.7952], [0.862, 0.7491], [0.885, 0.703], [0.925, 0.6621], [0.955, 0.6109], [0.98, 0.5494], [0.982, 0.4854], [0.86, 0.4839], [0.822, 0.5136], [0.8, 0.5648], [0.782, 0.6109], [0.768, 0.5904], [0.765, 0.5545], [0.752, 0.5136], [0.7, 0.5008], [0.65, 0.4803], [0.642, 0.4368], [0.645, 0.3907], [0.69, 0.3728], [0.73, 0.3497], [0.8, 0.3472], [0.87, 0.3507], [0.935, 0.3318], [0.985, 0.3088], [1.0, 0.2832], [1.0, 0.0]];
export const GEISHA = {
  entrada: "aparecer", superficie: "lisa", levanta: "claro", relieve: 0, oleo: 0, movimiento: 0, rafaga: 0, sonido: "tinta", volumen: 66, duracion: 15,
  capas: [
    capa("fondo", "plano", "La calle roja, al fondo", [ovalo(0.09, 0.5084, 0.09, 0.1741), ovalo(0.8, 0.4214, 0.13, 0.0666)], { profundidad: -80, suave: 100 }),
    capa("geisha", "salir", "Ella sale del cuadro", [contorno(...FIGURA_GEISHA)], { avanza: 72, late: 24, intensidad: 0, velocidad: 20, grosor: 14, giro: 0, llama: 0, cuerpo: 60, camina: 0, direccion: 0, flota: 0, filo: 16, color: "#ff3a2c", suave: 4 }, { inicio: 0.9, fin: 14.2 }),
    capa("noche", "anochecer", "Cae la noche en el barrio", [], { intensidad: 34, respeta: 70, suave: 60 }, { inicio: 1.2, fin: 14 }),
    capa("lentes", "destellar", "La ciudad corre por sus lentes", [ovalo(0.353, 0.6943, 0.112, 0.0553), ovalo(0.692, 0.6969, 0.108, 0.0533)], { intensidad: 78, velocidad: 50, direccion: 20, color: "#ffb45a", suave: 14 }),
    capa("neon", "brillar", "El reflejo naranja late", [ovalo(0.35, 0.6672, 0.095, 0.0236), ovalo(0.69, 0.6672, 0.09, 0.0225)], { intensidad: 46, velocidad: 48, color: "#ff8a2a", orden: "juntas", halo: 30, tocar: "luz", suave: 70 }, { inicio: 1.5, fin: 14 }),
    capa("brasa", "brillar", "La brasa del cigarro", [ovalo(0.684, 0.5934, 0.02, 0.0102)], { intensidad: 90, velocidad: 36, color: "#ff5a1e", orden: "juntas", halo: 34, tocar: "chispas", suave: 60 }),
    capa("humo", "humo", "Humo que sube", [ovalo(0.69, 0.6006, 0.014, 0.0072)], {}),
    capa("sombrilla", "sombrilla", "Se abre una sombrilla de papel", [], { alcance: 60, color: "#d3171f" }, { inicio: 2.3, fin: 13.4 }),
    capa("faroles", "faroles", "Farolillos que se encienden", [], { tamano: 50, alcance: 60, color: "#e0261c" }, { inicio: 1.2, fin: 14.7 }),
    capa("dragon", "dragon", "El dragón rodea el cuadro y ruge", [], { tamano: 50, alcance: 60, color: "#d3171f" }),
    capa("petalos", "petalos", "Pétalos de cerezo", [], { cantidad: 26, color: "#f2a3b3" }),
    capa("chispas", "luciernagas", "Brasas flotando", [ovalo(0.5, 0.35, 0.5, 0.35)], { cantidad: 45, tamano: 12, velocidad: 46, alcance: 80, color: "#ff6a34" }, { inicio: 2, fin: 14.4 }),
  ],
};

// LLAMADA AL CIELO: el anillo de nubes se abre sobre quien mira, la luz baja a la montaña, las aves del árbol
// suben por ella y la tierra se levanta. A los diez segundos, el golpe grande.
const MONTANA = [[0.1395, 0.3778], [0.1421, 0.3763], [0.1421, 0.3708], [0.1538, 0.3724], [0.1551, 0.3708], [0.1604, 0.3692], [0.1682, 0.3692], [0.1747, 0.3661], [0.1904, 0.3653], [0.1956, 0.3614], [0.1956, 0.3552], [0.1995, 0.3552], [0.2086, 0.3521], [0.2243, 0.3513], [0.2256, 0.3528], [0.2347, 0.3528], [0.2373, 0.3568], [0.2464, 0.3607], [0.2621, 0.3614], [0.2712, 0.3568], [0.2738, 0.3521], [0.2855, 0.3521], [0.2881, 0.3536], [0.2920, 0.3536], [0.3025, 0.3599], [0.3077, 0.3599], [0.3129, 0.3583], [0.3129, 0.3521], [0.3155, 0.3505], [0.3429, 0.3513], [0.3533, 0.3575], [0.3690, 0.3583], [0.3729, 0.3607], [0.3872, 0.3614], [0.3977, 0.3661], [0.4302, 0.3661], [0.4433, 0.3692], [0.4720, 0.3716], [0.4772, 0.3747], [0.4954, 0.3755], [0.5137, 0.3872], [0.5267, 0.3872], [0.5332, 0.3911], [0.5658, 0.3927], [0.5841, 0.3911], [0.5906, 0.3934], [0.6089, 0.3927], [0.6154, 0.3903], [0.6245, 0.3942], [0.6310, 0.3942], [0.6389, 0.3966], [0.6819, 0.3973], [0.6884, 0.3966], [0.6975, 0.3927], [0.7066, 0.3927], [0.7119, 0.3911], [0.7419, 0.3919], [0.7510, 0.3942], [0.7614, 0.3942], [0.7640, 0.3927], [0.7888, 0.3895], [0.7953, 0.3856], [0.7979, 0.3856], [0.8031, 0.3903], [0.8110, 0.3903], [0.8123, 0.3927], [0.8227, 0.3934], [0.8292, 0.3911], [0.8409, 0.3919], [0.8435, 0.3903], [0.8488, 0.3903], [0.8527, 0.3864], [0.8566, 0.3864], [0.8696, 0.3934], [0.8761, 0.3934], [0.8801, 0.3911], [0.8801, 0.3888], [0.8827, 0.3872], [0.8866, 0.3872], [0.8944, 0.3934], [0.8957, 0.3966], [0.9035, 0.3989], [0.8983, 0.4067], [0.8814, 0.4114], [0.8722, 0.4169], [0.8605, 0.4184], [0.8514, 0.4215], [0.8514, 0.4309], [0.8266, 0.4465], [0.8162, 0.4567], [0.8018, 0.4614], [0.7979, 0.4614], [0.7940, 0.4637], [0.7927, 0.4668], [0.7836, 0.4699], [0.7784, 0.4699], [0.7744, 0.4676], [0.7640, 0.4676], [0.7588, 0.4715], [0.7484, 0.4731], [0.7419, 0.4770], [0.7327, 0.4770], [0.7158, 0.4879], [0.7145, 0.4941], [0.7119, 0.4949], [0.7119, 0.4996], [0.6897, 0.5012], [0.6884, 0.5043], [0.6741, 0.5027], [0.6688, 0.5074], [0.6623, 0.5082], [0.6623, 0.5144], [0.6571, 0.5183], [0.6454, 0.5183], [0.6441, 0.5222], [0.6362, 0.5238], [0.6336, 0.5254], [0.6336, 0.5277], [0.6297, 0.5277], [0.6271, 0.5308], [0.6232, 0.5316], [0.6063, 0.5410], [0.5971, 0.5480], [0.5932, 0.5480], [0.5919, 0.5457], [0.5867, 0.5457], [0.5828, 0.5504], [0.5763, 0.5504], [0.5737, 0.5535], [0.5724, 0.5613], [0.5671, 0.5644], [0.5619, 0.5644], [0.5398, 0.5769], [0.5163, 0.5863], [0.5059, 0.5925], [0.4837, 0.5925], [0.4172, 0.5566], [0.4133, 0.5464], [0.4055, 0.5449], [0.3977, 0.5394], [0.3977, 0.5301], [0.3950, 0.5285], [0.3911, 0.5285], [0.3794, 0.5215], [0.3716, 0.5105], [0.3651, 0.5098], [0.3690, 0.5012], [0.3729, 0.4988], [0.3742, 0.4957], [0.3690, 0.4824], [0.3638, 0.4801], [0.3572, 0.4793], [0.3533, 0.4715], [0.3455, 0.4692], [0.3351, 0.4692], [0.3233, 0.4668], [0.3233, 0.4645], [0.3364, 0.4575], [0.3377, 0.4512], [0.3403, 0.4496], [0.3403, 0.4442], [0.3325, 0.4403], [0.3259, 0.4403], [0.3233, 0.4387], [0.3168, 0.4387], [0.3077, 0.4411], [0.2881, 0.4403], [0.2855, 0.4434], [0.2738, 0.4442], [0.2529, 0.4434], [0.2477, 0.4395], [0.2412, 0.4395], [0.2399, 0.4426], [0.2321, 0.4418], [0.2177, 0.4340], [0.2112, 0.4270], [0.2112, 0.4239], [0.2047, 0.4231], [0.1969, 0.4145], [0.1786, 0.4036], [0.1669, 0.4036], [0.1473, 0.3849], [0.1395, 0.3802]];
const ARBOL = [[0.5632, 0.2631], [0.5593, 0.2631], [0.5502, 0.2670], [0.5411, 0.2670], [0.5372, 0.2693], [0.5372, 0.2732], [0.5332, 0.2763], [0.5293, 0.2779], [0.5202, 0.2779], [0.5150, 0.2795], [0.5098, 0.2826], [0.5020, 0.2834], [0.4980, 0.2865], [0.4980, 0.2881], [0.4954, 0.2888], [0.4954, 0.2912], [0.4863, 0.2943], [0.4850, 0.2959], [0.4733, 0.2966], [0.4668, 0.2998], [0.4589, 0.2998], [0.4550, 0.3013], [0.4446, 0.3021], [0.4394, 0.3005], [0.4342, 0.3005], [0.4302, 0.2982], [0.4250, 0.2982], [0.4159, 0.2912], [0.3977, 0.2904], [0.3950, 0.2920], [0.3833, 0.2912], [0.3820, 0.2873], [0.3716, 0.2873], [0.3703, 0.2865], [0.3703, 0.2818], [0.3677, 0.2802], [0.3677, 0.2771], [0.3598, 0.2748], [0.3559, 0.2748], [0.3546, 0.2732], [0.3520, 0.2732], [0.3468, 0.2701], [0.3429, 0.2701], [0.3377, 0.2670], [0.3377, 0.2623], [0.3442, 0.2584], [0.3442, 0.2553], [0.3377, 0.2529], [0.3299, 0.2529], [0.3246, 0.2490], [0.3220, 0.2490], [0.3220, 0.2428], [0.3155, 0.2404], [0.3129, 0.2326], [0.3181, 0.2303], [0.3181, 0.2287], [0.3364, 0.2287], [0.3429, 0.2279], [0.3455, 0.2264], [0.3455, 0.2248], [0.3598, 0.2248], [0.3611, 0.2240], [0.3611, 0.2201], [0.3585, 0.2162], [0.3703, 0.2162], [0.3716, 0.2194], [0.3859, 0.2201], [0.3885, 0.2217], [0.3950, 0.2217], [0.4003, 0.2194], [0.4029, 0.2194], [0.4107, 0.2155], [0.4120, 0.2123], [0.4159, 0.2100], [0.4211, 0.2084], [0.4263, 0.2084], [0.4289, 0.2069], [0.4289, 0.2037], [0.4211, 0.2022], [0.4211, 0.1998], [0.4276, 0.1936], [0.4289, 0.1874], [0.4198, 0.1842], [0.4094, 0.1850], [0.4055, 0.1827], [0.4029, 0.1827], [0.3977, 0.1795], [0.3950, 0.1764], [0.3898, 0.1749], [0.3872, 0.1710], [0.3885, 0.1639], [0.3859, 0.1624], [0.3729, 0.1593], [0.3651, 0.1561], [0.3625, 0.1561], [0.3572, 0.1530], [0.3468, 0.1522], [0.3429, 0.1499], [0.3403, 0.1499], [0.3312, 0.1468], [0.3207, 0.1468], [0.3181, 0.1452], [0.3116, 0.1452], [0.3077, 0.1429], [0.2842, 0.1413], [0.2803, 0.1397], [0.2790, 0.1374], [0.2751, 0.1351], [0.2712, 0.1343], [0.2712, 0.1327], [0.2686, 0.1311], [0.2699, 0.1265], [0.2738, 0.1249], [0.2803, 0.1241], [0.2960, 0.1241], [0.2999, 0.1257], [0.3155, 0.1257], [0.3168, 0.1249], [0.5163, 0.1249], [0.5176, 0.1257], [0.5606, 0.1257], [0.5606, 0.1280], [0.5632, 0.1296], [0.5684, 0.1296], [0.5684, 0.1311], [0.5711, 0.1327], [0.5763, 0.1335], [0.5802, 0.1358], [0.5841, 0.1358], [0.5867, 0.1444], [0.5789, 0.1452], [0.5711, 0.1499], [0.5684, 0.1499], [0.5658, 0.1514], [0.5658, 0.1530], [0.5606, 0.1530], [0.5489, 0.1577], [0.5489, 0.1593], [0.5385, 0.1632], [0.5346, 0.1671], [0.5176, 0.1678], [0.5150, 0.1694], [0.5137, 0.1733], [0.5072, 0.1749], [0.5072, 0.1780], [0.5046, 0.1795], [0.5046, 0.1811], [0.4980, 0.1827], [0.4980, 0.1874], [0.4967, 0.1881], [0.4863, 0.1874], [0.4811, 0.1850], [0.4759, 0.1850], [0.4733, 0.1866], [0.4641, 0.1866], [0.4615, 0.1897], [0.4589, 0.1905], [0.4446, 0.1913], [0.4433, 0.1920], [0.4446, 0.1983], [0.4537, 0.2069], [0.4563, 0.2116], [0.4694, 0.2178], [0.4707, 0.2217], [0.4798, 0.2217], [0.4824, 0.2233], [0.4902, 0.2233], [0.4928, 0.2256], [0.5189, 0.2256], [0.5293, 0.2217], [0.5332, 0.2217], [0.5385, 0.2233], [0.5528, 0.2233], [0.5541, 0.2264], [0.5632, 0.2264], [0.5658, 0.2287], [0.5737, 0.2287], [0.5737, 0.2303], [0.5711, 0.2311], [0.5711, 0.2358], [0.5763, 0.2381], [0.5763, 0.2420], [0.5711, 0.2451], [0.5698, 0.2482], [0.5658, 0.2490], [0.5658, 0.2584], [0.5632, 0.2592]];
export const LLAMADA = {
  entrada: "aparecer", superficie: "lisa", levanta: "claro", relieve: 0, oleo: 0, movimiento: 0, rafaga: 0, sonido: "cielo", volumen: 66, duracion: 15,
  capas: [
    capa("montana", "salir", "La montaña se levanta", [contorno(...MONTANA)], { avanza: 34, intensidad: 0, velocidad: 12, grosor: 6, giro: 0, llama: 0, cuerpo: 34, camina: 0, direccion: 0, flota: 0, filo: 0, suave: 14 }, { inicio: 0.8, fin: 14.4 }),
    capa("arbol", "salir", "El árbol sale del cuadro", [contorno(...ARBOL)], { avanza: 62, intensidad: 0, velocidad: 18, grosor: 8, giro: 0, llama: 0, cuerpo: 48, camina: 0, direccion: 0, flota: 0, filo: 0, suave: 4 }, { inicio: 1.2, fin: 14.3 }),
    capa("nubes", "ondular", "Las nubes bajas respiran", [contorno([0, 0.42], [0.12, 0.38], [0.3, 0.35], [0.6, 0.36], [0.85, 0.38], [1, 0.49], [1, 0.27], [0.6, 0.29], [0.3, 0.29], [0, 0.26])], { intensidad: 18, velocidad: 26, suave: 70 }),
    capa("lago", "ondular", "El lago se mueve", [contorno([0, 0.105], [0.35, 0.09], [0.7, 0.09], [1, 0.1], [1, 0], [0, 0])], { intensidad: 26, velocidad: 46, suave: 40 }),
    capa("brillo", "reflejar", "La luz se quiebra en el agua", [contorno([0.28, 0.095], [0.75, 0.095], [0.86, 0], [0.2, 0])], { intensidad: 70, velocidad: 42, color: "#ffc878", tocar: "agua", suave: 50 }, { inicio: 0.8, fin: 14.4 }),
    capa("noche", "anochecer", "El mundo se oscurece", [], { intensidad: 26, respeta: 75, suave: 60 }, { inicio: 1, fin: 14.2 }),
    capa("nieve", "brillar", "La cima arde de luz", [contorno([0.42, 0.55], [0.492, 0.594], [0.57, 0.555], [0.53, 0.53], [0.45, 0.525])], { intensidad: 62, velocidad: 50, color: "#ffd99a", orden: "juntas", halo: 0, tocar: "chispas", suave: 70 }, { inicio: 1, fin: 14.2 }),
    capa("portal", "portalcielo", "Se abre el anillo de nubes", [], { tamano: 50, alcance: 60, color: "#ffc27a" }, { inicio: 0.3, fin: 14.8 }),
    capa("columna", "columna", "La luz baja a la montaña", [], { tamano: 46, alcance: 60, color: "#ffb866" }, { inicio: 0.6, fin: 14.7 }),
    capa("islas", "islas", "La tierra flota alrededor", [], { tamano: 50, alcance: 60, color: "#ffb866" }, { inicio: 0.6, fin: 14.7 }),
    capa("bandada", "bandada", "Las aves suben hacia la luz", [], { tamano: 46, alcance: 60, color: "#ffd08a" }, { inicio: 1.6, fin: 14.6 }),
    capa("almas", "luciernagas", "Luces que suben del bosque", [ovalo(0.5, 0.2, 0.5, 0.16)], { cantidad: 46, tamano: 12, velocidad: 34, alcance: 80, color: "#ffd28a" }, { inicio: 1.4, fin: 14.4 }),
  ],
};
