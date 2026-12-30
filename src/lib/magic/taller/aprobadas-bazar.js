// Animaciones de piezas que solo se venden en persona (personajes o personas con derechos). Van aparte de
// aprobadas.js para que la cámara pública no cargue ni su nombre: solo la versión privada importa este archivo.
import { ovalo, contorno, capa } from "./aprobadas.js";

// MARILYN: noche de estreno. El telón se abre, los flashes la buscan, sus joyas se vuelven diamantes y manda un beso.
const FIGURA_MARILYN = [[0.12, 0.7], [0.15, 0.75], [0.15, 0.8], [0.2, 0.84], [0.18, 0.88], [0.27, 0.91], [0.3, 0.95], [0.38, 0.972], [0.5, 0.977], [0.58, 0.965], [0.64, 0.945], [0.655, 0.9], [0.7, 0.86], [0.77, 0.83], [0.81, 0.78], [0.82, 0.73], [0.81, 0.67], [0.79, 0.62], [0.74, 0.575], [0.67, 0.565], [0.7, 0.548], [0.8, 0.543], [0.87, 0.52], [0.91, 0.48], [0.9, 0.42], [0.86, 0.34], [0.81, 0.26], [0.77, 0.19], [0.72, 0.13], [0.69, 0.06], [0.67, 0], [0.12, 0], [0.12, 0.09], [0.19, 0.14], [0.18, 0.2], [0.14, 0.3], [0.125, 0.42], [0.12, 0.5], [0.14, 0.55], [0.21, 0.585], [0.23, 0.6], [0.21, 0.64], [0.17, 0.665]];
const FONDO_MARILYN = [[[0, 1], [0.42, 1], [0.3, 0.96], [0.18, 0.89], [0.14, 0.8], [0.1, 0.7], [0.18, 0.62], [0.12, 0.54], [0.1, 0.3], [0.12, 0], [0, 0]], [[0.5, 1], [1, 1], [1, 0], [0.72, 0], [0.8, 0.2], [0.92, 0.42], [0.9, 0.53], [0.78, 0.57], [0.84, 0.72], [0.76, 0.86], [0.67, 0.93]]];
const CABELLO_IZQ = [[0.12, 0.7], [0.15, 0.78], [0.2, 0.84], [0.18, 0.88], [0.27, 0.91], [0.31, 0.94], [0.33, 0.86], [0.29, 0.77], [0.29, 0.66], [0.21, 0.64]], CABELLO_DER = [[0.66, 0.89], [0.77, 0.83], [0.82, 0.76], [0.82, 0.68], [0.79, 0.61], [0.73, 0.575], [0.71, 0.66], [0.74, 0.74], [0.69, 0.82]];
const JOYAS = [[0.72, 0.665, 0.035, 0.03], [0.36, 0.63, 0.035, 0.025], [0.6, 0.445, 0.03, 0.02], [0.645, 0.455, 0.035, 0.028]];
export const MARILYN = {
  entrada: "aparecer", superficie: "lisa", levanta: "claro", relieve: 0, oleo: 24, movimiento: 0, rafaga: 0, sonido: "estreno", volumen: 76, duracion: 15,
  capas: [
    capa("fondo", "plano", "El muro pintado, lejos", FONDO_MARILYN.map((f) => contorno(...f)), { profundidad: -30, suave: 90 }),
    capa("figura", "plano", "Marilyn, cerca", [contorno(...FIGURA_MARILYN)], { profundidad: 14, suave: 90 }),
    capa("cabello", "ondular", "El cabello se mueve con el aire", [contorno(...CABELLO_IZQ), contorno(...CABELLO_DER)], { intensidad: 18, velocidad: 42, suave: 40 }),
    capa("pintura", "pincelada", "La pintura del muro escurre", FONDO_MARILYN.map((f) => contorno(...f)), { intensidad: 46, velocidad: 34, suave: 22 }),
    capa("noche", "anochecer", "Se apagan las luces de la sala", [], { intensidad: 46, respeta: 55, suave: 60 }, { inicio: 1.2, fin: 14.2 }),
    capa("rojo", "brillar", "Los rojos del muro se encienden", [ovalo(0.25, 0.94, 0.12, 0.06), ovalo(0.84, 0.59, 0.08, 0.05), ovalo(0.08, 0.3, 0.09, 0.14)], { intensidad: 48, velocidad: 80, color: "#ff2438", orden: "destiempo", halo: 0, suave: 80 }, { inicio: 2, fin: 14.2 }),
    capa("turquesa", "brillar", "El turquesa se enciende", [ovalo(0.86, 0.13, 0.14, 0.08)], { intensidad: 45, velocidad: 60, color: "#19d8dc", orden: "juntas", halo: 0, tocar: "luz", suave: 80 }, { inicio: 2, fin: 14.2 }),
    capa("labios", "destellar", "Brilla el labial", [ovalo(0.505, 0.728, 0.075, 0.026)], { intensidad: 80, velocidad: 56, direccion: 20, color: "#ffffff", suave: 30 }),
    capa("joyas", "brillar", "Las joyas centellean", JOYAS.map((j) => ovalo(...j)), { intensidad: 82, velocidad: 92, color: "#eaf4ff", orden: "destiempo", halo: 34, tocar: "chispas", suave: 60 }),
    capa("telon", "telon", "El telón se abre y se cierra", [], { color: "#a80f1e" }),
    capa("reflectores", "reflectores", "Reflectores de estreno", [], { tamano: 46, alcance: 66, color: "#fff0cf" }, { inicio: 1.4, fin: 14 }),
    capa("marquesina", "marquesina", "Focos de marquesina alrededor", [], { cantidad: 96, tamano: 46, color: "#ffcf73" }, { inicio: 1.2, fin: 14.6 }),
    capa("camaras", "camaras", "Los fotógrafos disparan al compás", [], { cantidad: 6, tamano: 46, alcance: 62, color: "#dfe8ff" }, { inicio: 2.5, fin: 14 }),
    capa("diamantes", "diamantes", "Diamantes que salen de sus joyas", JOYAS.map((j) => ovalo(...j)), { cantidad: 38, tamano: 48, alcance: 64, color: "#dcecff" }, { inicio: 3.75, fin: 13.6 }),
    capa("beso", "beso", "Manda un beso hacia ti", [ovalo(0.505, 0.728, 0.075, 0.026)], { cantidad: 28, tamano: 50, alcance: 62, color: "#d3122c" }, { inicio: 6.2, fin: 13.4 }),
    capa("polvo", "luciernagas", "Brillo dorado en el aire", [ovalo(0.5, 0.45, 0.5, 0.45)], { cantidad: 70, tamano: 16, velocidad: 30, alcance: 75, color: "#ffe0a0" }),
  ],
};
