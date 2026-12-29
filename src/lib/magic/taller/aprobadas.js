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
