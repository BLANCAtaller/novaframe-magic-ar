// Animaciones que Jesus ya aprobó. Las usan el taller y el visor de realidad aumentada: se cambian solo aquí.
const ovalo = (x, y, rx, ry = rx / 0.792) => ({ x, y, rx, ry });
const contorno = (...puntos) => ({ puntos });
const capa = (id, tipo, nombre, formas, params, tiempo) => ({ id, tipo, nombre, formas, params, ...tiempo });

export const NOCHE_ESTRELLADA = {
  entrada: "pintar", superficie: "lisa", levanta: "claro", relieve: 0, oleo: 60, movimiento: 0, rafaga: 80, sonido: "noche", volumen: 35, duracion: 15,
  capas: [
    capa("lejos", "plano", "Cielo, lejos", [contorno([0, 0.3], [0.1, 0.315], [0.3, 0.325], [0.42, 0.315], [0.555, 0.355], [0.565, 0.43], [0.62, 0.43], [0.63, 0.385], [0.66, 0.4], [0.78, 0.4], [0.88, 0.47], [1, 0.51], [1, 1], [0, 1])], { profundidad: -60, suave: 60 }),
    capa("colinas", "plano", "Colinas, a media distancia", [contorno([0, 0.2], [0.3, 0.24], [0.45, 0.25], [0.56, 0.265], [0.561, 0.35], [0.625, 0.375], [0.626, 0.275], [0.75, 0.3], [0.88, 0.33], [1, 0.38], [1, 0.51], [0.88, 0.47], [0.78, 0.4], [0.66, 0.4], [0.55, 0.355], [0.42, 0.315], [0.3, 0.325], [0.1, 0.315], [0, 0.3])], { profundidad: -20, suave: 60 }),
    capa("cerca", "plano", "Pueblo, cerca", [contorno([0, 0], [1, 0], [1, 0.36], [0.88, 0.31], [0.75, 0.28], [0.64, 0.255], [0.635, 0.45], [0.55, 0.45], [0.545, 0.245], [0.45, 0.23], [0.3, 0.22], [0, 0.18])], { profundidad: 25, suave: 22 }),
    capa("colinas-ondulan", "ondular", "Las colinas ondulan", [contorno([0, 0.22], [0.45, 0.27], [0.55, 0.28], [0.65, 0.29], [0.88, 0.34], [1, 0.39], [1, 0.5], [0.88, 0.46], [0.78, 0.39], [0.66, 0.38], [0.55, 0.34], [0.42, 0.31], [0, 0.29])], { intensidad: 16, velocidad: 22, suave: 90 }),
    capa("viento", "pincelada", "Viento del cielo", [contorno([0, 0.33], [0.3, 0.35], [0.42, 0.34], [0.55, 0.38], [0.66, 0.425], [0.78, 0.425], [0.88, 0.495], [1, 0.535], [1, 1], [0, 1])], { intensidad: 45, velocidad: 22, suave: 70 }),
    capa("remolino", "remolino", "Remolino grande", [ovalo(0.475, 0.635, 0.14)], { intensidad: 55, velocidad: 18, sentido: "derecha", suave: 100 }),
    capa("remolino-2", "remolino", "Remolino chico", [ovalo(0.625, 0.545, 0.085)], { intensidad: 45, velocidad: 24, sentido: "derecha", suave: 100 }),
    capa("luna", "brillar", "Halo de la luna", [ovalo(0.915, 0.83, 0.085)], { intensidad: 40, velocidad: 26, color: "#ffb52e", orden: "juntas", halo: 85, tocar: "chispas", suave: 100 }),
    capa("estrellas", "brillar", "Halos de las estrellas", [ovalo(0.325, 0.47, 0.058), ovalo(0.05, 0.75, 0.042), ovalo(0.14, 0.915, 0.042), ovalo(0.02, 0.55, 0.028), ovalo(0.385, 0.895, 0.04), ovalo(0.6, 0.885, 0.04), ovalo(0.7, 0.69, 0.04), ovalo(0.485, 0.955, 0.025), ovalo(0.275, 0.965, 0.025), ovalo(0.79, 0.93, 0.025)], { intensidad: 50, velocidad: 38, color: "#ffe07a", orden: "destiempo", halo: 75, tocar: "chispas", suave: 100 }),
    capa("ventanas", "brillar", "Ventanas del pueblo", [[0.4462, 0.125], [0.848, 0.1425], [0.592, 0.155], [0.9105, 0.0625], [0.53, 0.146], [0.7113, 0.14], [0.4855, 0.0625], [0.82, 0.065], [0.6775, 0.14], [0.9462, 0.0625], [0.7775, 0.161], [0.5195, 0.0625], [0.935, 0.1625], [0.715, 0.0575]].map(([x, y]) => ovalo(x, y, 0.011)), { intensidad: 70, velocidad: 45, color: "#ff9a2e", orden: "una", tocar: "nada", suave: 60 }),
    capa("cipres", "salir", "Ciprés", [
      contorno([0.095, 0], [0.11, 0.12], [0.105, 0.22], [0.135, 0.33], [0.14, 0.45], [0.165, 0.55], [0.17, 0.66], [0.195, 0.76], [0.2, 0.86], [0.222, 0.985], [0.238, 0.87], [0.25, 0.78], [0.258, 0.66], [0.282, 0.56], [0.28, 0.45], [0.308, 0.36], [0.312, 0.24], [0.345, 0.14], [0.37, 0]),
      contorno([0.33, 0], [0.335, 0.1], [0.355, 0.2], [0.372, 0.26], [0.385, 0.18], [0.395, 0.08], [0.4, 0]),
    ], { intensidad: 24, velocidad: 24, grosor: 25, giro: 8, llama: 55, cuerpo: 80, suave: 12 }),
    capa("trazos-vivos", "pinceladas", "Pinceladas del cielo", [contorno([0, 0.35], [0.3, 0.37], [0.42, 0.36], [0.55, 0.42], [0.66, 0.45], [0.78, 0.45], [0.88, 0.52], [1, 0.56], [1, 1], [0, 1])], { densidad: 38, tamano: 20, velocidad: 8, alcance: 38, color: null }),
    capa("espiral", "espiral", "El remolino sube", [ovalo(0.475, 0.635, 0.17)], { densidad: 26, tamano: 26, velocidad: 14, alcance: 55, sentido: "derecha", color: null }, { inicio: 5, fin: 14.5 }),
    capa("chimeneas", "humo", "Humo de las chimeneas", [ovalo(0.53, 0.2, 0.012), ovalo(0.72, 0.195, 0.012), ovalo(0.83, 0.195, 0.012)], { cantidad: 12, tamano: 14, velocidad: 24, alcance: 22, color: "#c9d6ea" }),
    capa("fugaz", "fugaz", "Estrella fugaz", [ovalo(0.42, 0.93, 0.02)], { cuantas: 3, tamano: 30, velocidad: 40, alcance: 48, direccion: 335, color: "#fff1c4" }, { inicio: 7.6, fin: 10 }),
  ],
};
