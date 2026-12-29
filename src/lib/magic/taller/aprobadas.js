// Animaciones que Jesus ya aprobó. Las usan el taller y el visor de realidad aumentada: se cambian solo aquí.
const ovalo = (x, y, rx, ry = rx / 0.8) => ({ x, y, rx, ry });
const contorno = (...puntos) => ({ puntos });
const capa = (id, tipo, nombre, formas, params, tiempo) => ({ id, tipo, nombre, formas, params, ...tiempo });

// Zonas medidas sobre la pintura real (copia de Google Art Project, dominio público) recortada a 5:4,
// sin la orilla de lienzo sin pintar: 1870 x 1496 px desde (24, 7) de la copia de 1920 x 1520.
const HORIZONTE = [[0, 0.275], [0.07, 0.245], [0.14, 0.255], [0.365, 0.26], [0.4, 0.295], [0.44, 0.31], [0.48, 0.285], [0.5, 0.285], [0.55, 0.32], [0.6, 0.35], [0.65, 0.372], [0.69, 0.373], [0.72, 0.36], [0.77, 0.37], [0.85, 0.4], [0.88, 0.415], [0.89, 0.44], [0.935, 0.452], [0.925, 0.475], [0.96, 0.49], [1, 0.485]];
const ARBOLEDA = [[0, 0.2], [0.12, 0.23], [0.37, 0.22], [0.46, 0.25], [0.54, 0.23], [0.6, 0.235], [0.7, 0.26], [0.75, 0.28], [0.9, 0.28], [1, 0.27]];
const TORRE = [[0.54, 0.23], [0.548, 0.4], [0.582, 0.4], [0.592, 0.23]]; // con aire alrededor, o se inclina
const subir = (puntos, cuanto) => puntos.map(([x, y]) => [x, y + cuanto]);
const alReves = (puntos) => [...puntos].reverse();
const cielo = (cuanto) => contorno(...subir(HORIZONTE, cuanto), [1, 1], [0, 1]);
const conTorre = [...ARBOLEDA.slice(0, 4), ...TORRE, ...ARBOLEDA.slice(6)];

export const NOCHE_ESTRELLADA = {
  entrada: "pintar", superficie: "lisa", levanta: "claro", relieve: 0, oleo: 60, movimiento: 0, rafaga: 80, sonido: "noche", volumen: 35, duracion: 15,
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
    capa("cipres", "salir", "Ciprés", [
      contorno([0.18, 0], [0.145, 0.05], [0.125, 0.1], [0.114, 0.19], [0.13, 0.25], [0.147, 0.3], [0.134, 0.4], [0.138, 0.46], [0.15, 0.51], [0.141, 0.6], [0.141, 0.7], [0.157, 0.61], [0.168, 0.69], [0.179, 0.7], [0.175, 0.8], [0.176, 0.9], [0.187, 0.96], [0.2, 0.93], [0.195, 0.85], [0.192, 0.78], [0.202, 0.74], [0.216, 0.7], [0.217, 0.61], [0.228, 0.57], [0.236, 0.5], [0.245, 0.42], [0.257, 0.41], [0.264, 0.35], [0.278, 0.32], [0.284, 0.37], [0.295, 0.415], [0.301, 0.36], [0.332, 0.32], [0.36, 0.265], [0.378, 0.2], [0.382, 0.1], [0.385, 0]),
      contorno([0.385, 0], [0.383, 0.1], [0.393, 0.17], [0.41, 0.2], [0.436, 0.225], [0.416, 0.185], [0.408, 0.15], [0.42, 0.11], [0.45, 0.08], [0.465, 0.04], [0.468, 0]),
    ], { intensidad: 24, velocidad: 24, grosor: 25, giro: 8, llama: 55, cuerpo: 80, suave: 12 }),
    capa("trazos-vivos", "pinceladas", "Pinceladas del cielo", [cielo(0.045)], { densidad: 38, tamano: 20, velocidad: 8, alcance: 38, color: null }),
    capa("espiral", "espiral", "El remolino sube", [ovalo(0.5, 0.657, 0.17)], { densidad: 26, tamano: 26, velocidad: 14, alcance: 55, sentido: "derecha", color: null }, { inicio: 5, fin: 14.5 }),
    capa("chimeneas", "humo", "Humo de las chimeneas", [ovalo(0.64, 0.115, 0.012), ovalo(0.7, 0.175, 0.012), ovalo(0.835, 0.13, 0.012)], { cantidad: 12, tamano: 14, velocidad: 24, alcance: 22, color: "#c9d6ea" }),
    capa("fugaz", "fugaz", "Estrella fugaz", [ovalo(0.46, 0.95, 0.02)], { cuantas: 3, tamano: 30, velocidad: 40, alcance: 48, direccion: 335, color: "#fff1c4" }, { inicio: 7.6, fin: 10 }),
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

export const RODANO = {
  entrada: "pintar", superficie: "lisa", levanta: "claro", relieve: 0, oleo: 60, movimiento: 0, rafaga: 60, sonido: "rio", volumen: 35, duracion: 15,
  capas: [
    capa("lejos", "plano", "Cielo, lejos", [cieloRodano(0)], { profundidad: -60, suave: 60 }),
    capa("agua", "plano", "Río y ciudad, a media distancia", [contorno(...PLAYA, ...alReves(AZOTEAS))], { profundidad: -20, suave: 60 }),
    capa("cerca", "plano", "Playa, cerca", [contorno([0, 0], [1, 0], ...alReves(PLAYA))], { profundidad: 25, suave: 40 }),
    capa("viento", "pincelada", "Viento del cielo", [cieloRodano(0.03)], { intensidad: 40, velocidad: 20, suave: 70 }),
    capa("rio", "reflejar", "Las luces ondulan en el río", [contorno(...PLAYA.slice(0, 7), ...MASTILES, ...PLAYA.slice(9), ...alReves(RIBERA))], { intensidad: 50, velocidad: 32, color: "#ffd257", suave: 8 }),
    capa("estrellas", "brillar", "Halos de las estrellas", [
      ovalo(0.55, 0.832, 0.05), ovalo(0.385, 0.88, 0.042), ovalo(0.258, 0.835, 0.044), ovalo(0.476, 0.865, 0.038), ovalo(0.679, 0.877, 0.04), ovalo(0.692, 0.797, 0.046), ovalo(0.622, 0.772, 0.042), ovalo(0.05, 0.816, 0.04),
      ovalo(0.918, 0.804, 0.036), ovalo(0.982, 0.775, 0.036), ovalo(0.863, 0.702, 0.038), ovalo(0.371, 0.98, 0.03), ovalo(0.539, 0.985, 0.03), ovalo(0.684, 0.985, 0.032), ovalo(0.92, 0.895, 0.022), ovalo(0.408, 0.658, 0.022),
      ovalo(0.392, 0.742, 0.02), ovalo(0.662, 0.66, 0.022), ovalo(0.333, 0.765, 0.018), ovalo(0.755, 0.658, 0.014), ovalo(0.784, 0.87, 0.014), ovalo(0.126, 0.952, 0.018), ovalo(0.944, 0.648, 0.014),
    ], { intensidad: 30, velocidad: 38, color: "#e9f28a", orden: "destiempo", halo: 42, tocar: "chispas", suave: 100 }),
    capa("faroles", "brillar", "Faroles de la orilla", [[0.172, 0.565], [0.268, 0.565], [0.375, 0.564], [0.452, 0.566], [0.553, 0.558], [0.571, 0.556], [0.632, 0.55], [0.66, 0.545], [0.687, 0.547], [0.725, 0.548], [0.802, 0.538], [0.887, 0.538], [0.93, 0.538], [0.972, 0.538]].map(([x, y]) => ovalo(x, y, 0.014)), { intensidad: 60, velocidad: 40, color: "#ffb03a", orden: "destiempo", halo: 45, tocar: "chispas", suave: 80 }),
    capa("pareja", "salir", "La pareja pasea", [
      contorno([0.712, 0], [0.715, 0.014], [0.722, 0.03], [0.722, 0.09], [0.718, 0.12], [0.72, 0.145], [0.728, 0.168], [0.736, 0.178], [0.731, 0.188], [0.736, 0.2], [0.75, 0.202], [0.76, 0.188], [0.756, 0.178], [0.768, 0.17], [0.77, 0.182], [0.78, 0.19], [0.79, 0.186], [0.793, 0.17], [0.812, 0.152], [0.817, 0.125], [0.811, 0.11], [0.814, 0.075], [0.813, 0.03], [0.808, 0]),
    ], { camina: 45, direccion: 160, intensidad: 9, velocidad: 20, grosor: 10, giro: 0, llama: 0, cuerpo: 45, suave: 10 }),
    capa("trazos-vivos", "pinceladas", "Pinceladas del cielo", [cieloRodano(0.045)], { densidad: 20, tamano: 14, velocidad: 7, alcance: 24, color: null }),
    capa("fugaz", "fugaz", "Estrella fugaz", [ovalo(0.2, 0.95, 0.02)], { cuantas: 3, tamano: 28, velocidad: 40, alcance: 45, direccion: 338, color: "#fff1c4" }, { inicio: 7.6, fin: 10 }),
  ],
};

// Terraza de café por la noche. Zonas medidas sobre la copia de Wikimedia (dominio público) completa: 2348 x 2945 px.
const TEJADOS = [[0.33, 1], [0.332, 0.932], [0.42, 0.9], [0.505, 0.86], [0.5, 0.78], [0.503, 0.705], [0.56, 0.692], [0.548, 0.636], [0.612, 0.638], [0.614, 0.71], [0.626, 0.735], [0.64, 0.71], [0.645, 0.675], [0.675, 0.7], [0.68, 0.742], [0.7, 0.757], [0.735, 0.777], [0.742, 0.802], [0.75, 0.775], [0.775, 0.775], [0.772, 0.825], [0.8, 0.88], [0.825, 0.88], [0.825, 0.945], [0.84, 0.96], [0.84, 1]];
const cieloTerraza = contorno(...TEJADOS);
const TOLDO = [[0.15, 0.862], [0.24, 0.81], [0.35, 0.755], [0.45, 0.71], [0.55, 0.672], [0.52, 0.49], [0.42, 0.52], [0.33, 0.545], [0.29, 0.6], [0.24, 0.7]];

export const TERRAZA = {
  entrada: "pintar", superficie: "lisa", levanta: "claro", relieve: 0, oleo: 60, movimiento: 0, rafaga: 50, sonido: "cafe", volumen: 35, duracion: 15,
  capas: [
    capa("lejos", "plano", "Cielo, lejos", [cieloTerraza], { profundidad: -70, suave: 35 }),
    capa("calle", "plano", "La calle, a media distancia", [contorno([0.5, 0.4], [0.525, 0.5], ...TEJADOS.slice(7), [1, 1], [1, 0.4])], { profundidad: -30, suave: 45 }),
    capa("piso", "plano", "Mesas y empedrado, cerca", [contorno([0, 0], [1, 0], [1, 0.33], [0.6, 0.3], [0.13, 0.25], [0, 0.25])], { profundidad: 20, suave: 100 }),
    capa("viento", "pincelada", "Viento del cielo", [cieloTerraza], { intensidad: 35, velocidad: 20, suave: 60 }),
    capa("arbol", "ondular", "El árbol se mece", [contorno([0.755, 0.69], [0.785, 0.73], [0.85, 0.78], [0.87, 0.86], [0.95, 0.91], [1, 0.92], [1, 0.6], [0.86, 0.605], [0.83, 0.66])], { intensidad: 28, velocidad: 24, suave: 60 }),
    capa("toldo", "ondular", "El toldo se mueve con el aire", [contorno(...TOLDO)], { intensidad: 8, velocidad: 18, suave: 60 }),
    capa("luz-toldo", "brillar", "La luz llena el toldo", [contorno(...TOLDO)], { intensidad: 14, velocidad: 30, color: "#ffc94a", orden: "juntas", halo: 0, tocar: "nada", suave: 100 }),
    capa("lampara", "brillar", "La lámpara parpadea", [ovalo(0.379, 0.523, 0.026, 0.036)], { intensidad: 60, velocidad: 55, color: "#ffd84a", orden: "juntas", halo: 80, tocar: "chispas", suave: 100 }),
    capa("estrellas", "brillar", "Halos de las estrellas", [
      ovalo(0.725, 0.974, 0.024), ovalo(0.634, 0.81, 0.024), ovalo(0.543, 0.759, 0.024), ovalo(0.507, 0.929, 0.018), ovalo(0.692, 0.887, 0.016), ovalo(0.6, 0.986, 0.014), ovalo(0.57, 0.87, 0.012), ovalo(0.592, 0.73, 0.014), ovalo(0.687, 0.774, 0.014), ovalo(0.806, 0.919, 0.016), ovalo(0.389, 0.959, 0.012), ovalo(0.443, 0.962, 0.012), ovalo(0.597, 0.68, 0.016), ovalo(0.717, 0.834, 0.01), ovalo(0.757, 0.838, 0.01), ovalo(0.577, 0.91, 0.009), ovalo(0.653, 0.927, 0.009),
    ], { intensidad: 45, velocidad: 38, color: "#fff0a0", orden: "destiempo", halo: 60, tocar: "chispas", suave: 100 }),
    capa("ventanas", "brillar", "Ventanas de la calle", [[0.796, 0.768], [0.82, 0.772], [0.708, 0.617], [0.728, 0.613], [0.769, 0.638], [0.818, 0.624], [0.854, 0.638], [0.682, 0.488]].map(([x, y]) => ovalo(x, y, 0.009, 0.02)), { intensidad: 65, velocidad: 45, color: "#ff9a2e", orden: "una", halo: 0, tocar: "nada", suave: 60 }),
    capa("mujer", "salir", "La mujer de rojo se aleja", [contorno([0.661, 0.4], [0.66, 0.44], [0.656, 0.443], [0.662, 0.456], [0.663, 0.465], [0.672, 0.466], [0.68, 0.452], [0.683, 0.43], [0.691, 0.41], [0.693, 0.393], [0.67, 0.392])], { camina: 26, direccion: 165, intensidad: 4, velocidad: 20, grosor: 6, giro: 0, llama: 0, cuerpo: 30, suave: 10 }),
    capa("pareja", "salir", "La pareja cruza la plaza", [contorno([0.708, 0.362], [0.706, 0.4], [0.709, 0.44], [0.713, 0.456], [0.73, 0.455], [0.74, 0.43], [0.744, 0.456], [0.757, 0.458], [0.768, 0.442], [0.778, 0.425], [0.777, 0.4], [0.774, 0.38], [0.786, 0.364], [0.76, 0.355], [0.744, 0.356], [0.738, 0.37], [0.72, 0.36])], { camina: 38, direccion: 300, intensidad: 8, velocidad: 20, grosor: 8, giro: 0, llama: 0, cuerpo: 40, suave: 10 }),
    capa("hombre", "salir", "El hombre de amarillo pasea", [contorno([0.63, 0.339], [0.625, 0.345], [0.617, 0.38], [0.618, 0.4], [0.627, 0.408], [0.632, 0.418], [0.64, 0.414], [0.655, 0.4], [0.661, 0.392], [0.656, 0.38], [0.655, 0.34])], { camina: 26, direccion: 8, intensidad: 6, velocidad: 20, grosor: 8, giro: 0, llama: 0, cuerpo: 40, suave: 10 }),
    capa("trazos-vivos", "pinceladas", "Pinceladas del cielo", [cieloTerraza], { densidad: 14, tamano: 11, velocidad: 7, alcance: 22, color: null }),
    capa("fugaz", "fugaz", "Estrella fugaz", [ovalo(0.38, 0.97, 0.02)], { cuantas: 2, tamano: 18, velocidad: 40, alcance: 24, direccion: 325, color: "#fff1c4" }, { inicio: 7.6, fin: 10 }),
  ],
};
