// Animaciones de piezas que solo se venden en persona (personajes o personas con derechos). Van aparte de
// aprobadas.js para que la cámara pública no cargue ni su nombre: solo la versión privada importa este archivo.
import { ovalo, contorno, capa } from "./aprobadas.js";

// MARILYN: la foto de la rejilla. Sale entera del cuadro, el aire que sube del metro le mueve el cabello, vuelan
// sus fotos y listones de seda, los fotógrafos no paran y ella manda un beso.
const FIGURA_MARILYN = [[0.474, 0.975], [0.539, 0.970], [0.598, 0.959], [0.636, 0.939], [0.649, 0.913], [0.647, 0.883], [0.711, 0.859], [0.761, 0.837], [0.796, 0.807], [0.820, 0.773], [0.828, 0.733], [0.821, 0.693], [0.808, 0.660], [0.784, 0.627], [0.761, 0.595], [0.725, 0.570], [0.681, 0.555], [0.723, 0.547], [0.788, 0.544], [0.844, 0.533], [0.885, 0.510], [0.909, 0.473], [0.908, 0.433], [0.891, 0.393], [0.867, 0.353], [0.838, 0.300], [0.808, 0.253], [0.778, 0.207], [0.743, 0.153], [0.713, 0.107], [0.687, 0.060], [0.669, 0.000], [0.118, 0.000], [0.113, 0.067], [0.142, 0.107], [0.199, 0.125], [0.192, 0.167], [0.166, 0.227], [0.140, 0.293], [0.126, 0.360], [0.123, 0.433], [0.128, 0.507], [0.146, 0.547], [0.193, 0.577], [0.267, 0.589], [0.223, 0.592], [0.204, 0.620], [0.204, 0.647], [0.187, 0.667], [0.130, 0.695], [0.123, 0.713], [0.178, 0.720], [0.152, 0.760], [0.154, 0.793], [0.195, 0.813], [0.201, 0.847], [0.231, 0.873], [0.278, 0.893], [0.290, 0.927], [0.332, 0.953], [0.397, 0.970]];
const FONDO_MARILYN = [[[0, 1], [0.42, 1], [0.3, 0.96], [0.18, 0.89], [0.14, 0.8], [0.1, 0.7], [0.18, 0.62], [0.12, 0.54], [0.1, 0.3], [0.12, 0], [0, 0]], [[0.5, 1], [1, 1], [1, 0], [0.72, 0], [0.8, 0.2], [0.92, 0.42], [0.9, 0.53], [0.78, 0.57], [0.84, 0.72], [0.76, 0.86], [0.67, 0.93]]];
// Pasan de la orilla de la figura para que las puntas se levanten del todo; por dentro terminan antes del rostro.
const CABELLO = [
  [[0.05, 0.62], [0.05, 0.8], [0.12, 0.92], [0.27, 1], [0.3, 0.93], [0.3, 0.85], [0.28, 0.76], [0.29, 0.66], [0.25, 0.61]],
  [[0.27, 1], [0.74, 1], [0.7, 0.88], [0.63, 0.905], [0.5, 0.925], [0.38, 0.92], [0.3, 0.93]],
  [[0.7, 0.9], [0.9, 0.86], [0.9, 0.62], [0.8, 0.565], [0.7, 0.565], [0.72, 0.62], [0.745, 0.72], [0.72, 0.8]],
];
const JOYAS = [[0.72, 0.665, 0.035, 0.03], [0.36, 0.63, 0.035, 0.025], [0.6, 0.445, 0.03, 0.02], [0.645, 0.455, 0.035, 0.028]];
export const MARILYN = {
  entrada: "aparecer", superficie: "lisa", levanta: "claro", relieve: 0, oleo: 24, movimiento: 0, rafaga: 0, sonido: "estreno", volumen: 76, duracion: 15,
  capas: [
    capa("fondo", "plano", "El muro pintado, lejos", FONDO_MARILYN.map((f) => contorno(...f)), { profundidad: -30, suave: 90 }),
    capa("figura", "salir", "Marilyn sale del cuadro", [contorno(...FIGURA_MARILYN)], { avanza: 100, aire: 100, intensidad: 0, velocidad: 20, grosor: 10, giro: 0, llama: 0, cuerpo: 34, camina: 0, direccion: 0, flota: 0, filo: 0, suave: 6 }),
    capa("cabello", "ondular", "El cabello que levanta el aire", CABELLO.map((f) => contorno(...f)), { intensidad: 12, velocidad: 46, suave: 45 }),
    capa("pintura", "pincelada", "La pintura del muro escurre", FONDO_MARILYN.map((f) => contorno(...f)), { intensidad: 46, velocidad: 34, suave: 22 }),
    capa("noche", "anochecer", "Cae la noche en la avenida", [], { intensidad: 44, respeta: 55, suave: 60 }, { inicio: 0.8, fin: 14.2 }),
    capa("rojo", "brillar", "Los rojos del muro se encienden", [ovalo(0.25, 0.94, 0.12, 0.06), ovalo(0.84, 0.59, 0.08, 0.05), ovalo(0.08, 0.3, 0.09, 0.14)], { intensidad: 48, velocidad: 80, color: "#ff2438", orden: "destiempo", halo: 0, suave: 80 }, { inicio: 1.5, fin: 14.2 }),
    capa("turquesa", "brillar", "El turquesa se enciende", [ovalo(0.86, 0.13, 0.14, 0.08)], { intensidad: 45, velocidad: 60, color: "#19d8dc", orden: "juntas", halo: 0, tocar: "luz", suave: 80 }, { inicio: 1.5, fin: 14.2 }),
    capa("labios", "destellar", "Brilla el labial", [ovalo(0.505, 0.728, 0.075, 0.026)], { intensidad: 80, velocidad: 56, direccion: 20, color: "#ffffff", suave: 30 }),
    capa("joyas", "brillar", "Las joyas centellean", JOYAS.map((j) => ovalo(...j)), { intensidad: 82, velocidad: 92, color: "#eaf4ff", orden: "destiempo", halo: 0, tocar: "chispas", suave: 60 }),
    capa("rejilla", "rejilla", "Sube el aire por la rejilla", [], { tamano: 46, alcance: 62, color: "#f1f4ff" }, { inicio: 0.6, fin: 14.7 }),
    capa("reflectores", "reflectores", "Reflectores de la avenida", [], { tamano: 46, alcance: 66, color: "#fff0cf" }, { inicio: 0.8, fin: 14.3 }),
    capa("marquesina", "marquesina", "Focos de cine alrededor", [], { cantidad: 96, tamano: 46, color: "#ffcf73" }, { inicio: 0.6, fin: 14.7 }),
    capa("publico", "publico", "Flashazos por todos lados", [], { cantidad: 52, tamano: 50, alcance: 66, color: "#cfe0ff" }, { inicio: 1, fin: 14.5 }),
    capa("camaras", "camaras", "Los fotógrafos la rodean", [], { cantidad: 8, tamano: 48, alcance: 80, color: "#e6eeff" }, { inicio: 1.4, fin: 14.2 }),
    capa("fotos", "fotos", "Sus fotos vuelan con el viento", [ovalo(0.5, 0.78, 0.31, 0.2)], { cantidad: 15, tamano: 46, alcance: 66, color: "#eaf2ff" }, { inicio: 2.4, fin: 14 }),
    capa("seda", "seda", "Listones de seda suben con el aire", [], { cantidad: 3, tamano: 46, alcance: 66, color: "#d3122c" }, { inicio: 3.2, fin: 13.2 }),
    capa("diamantes", "diamantes", "Diamantes que salen de sus joyas", JOYAS.map((j) => ovalo(...j)), { cantidad: 26, tamano: 44, alcance: 64, color: "#dcecff" }, { inicio: 5, fin: 13.6 }),
    capa("beso", "beso", "Manda un beso hacia ti", [ovalo(0.505, 0.728, 0.075, 0.026)], { cantidad: 26, tamano: 50, alcance: 66, color: "#d3122c" }, { inicio: 7, fin: 13.4 }),
  ],
};

// MARIO VITRAL: el cuadro es una máquina de juego. Él sale, brinca al ritmo y le pega al bloque; al cuarto golpe
// el vitral estalla, sus vidrios giran alrededor y se vuelven a armar.
const FIGURA_MARIO = [[0.372, 0.706], [0.404, 0.701], [0.420, 0.687], [0.431, 0.663], [0.428, 0.627], [0.428, 0.600], [0.434, 0.567], [0.442, 0.571], [0.487, 0.581], [0.494, 0.605], [0.472, 0.613], [0.446, 0.632], [0.443, 0.652], [0.462, 0.659], [0.501, 0.662], [0.505, 0.681], [0.535, 0.704], [0.583, 0.715], [0.643, 0.715], [0.701, 0.701], [0.741, 0.677], [0.756, 0.647], [0.781, 0.613], [0.806, 0.573], [0.808, 0.547], [0.796, 0.525], [0.772, 0.523], [0.770, 0.508], [0.749, 0.488], [0.719, 0.481], [0.716, 0.465], [0.693, 0.457], [0.658, 0.453], [0.704, 0.447], [0.751, 0.435], [0.796, 0.413], [0.814, 0.390], [0.836, 0.377], [0.856, 0.360], [0.886, 0.350], [0.912, 0.327], [0.915, 0.307], [0.902, 0.273], [0.874, 0.255], [0.824, 0.249], [0.789, 0.253], [0.757, 0.277], [0.744, 0.300], [0.737, 0.327], [0.745, 0.343], [0.730, 0.355], [0.709, 0.369], [0.693, 0.367], [0.684, 0.359], [0.687, 0.327], [0.689, 0.293], [0.669, 0.260], [0.649, 0.240], [0.663, 0.227], [0.704, 0.220], [0.754, 0.210], [0.794, 0.200], [0.809, 0.180], [0.801, 0.140], [0.791, 0.107], [0.781, 0.080], [0.754, 0.060], [0.719, 0.052], [0.683, 0.057], [0.648, 0.075], [0.641, 0.103], [0.653, 0.115], [0.613, 0.129], [0.563, 0.149], [0.531, 0.173], [0.511, 0.207], [0.490, 0.235], [0.442, 0.242], [0.412, 0.249], [0.397, 0.239], [0.377, 0.212], [0.360, 0.193], [0.367, 0.173], [0.347, 0.147], [0.312, 0.135], [0.271, 0.142], [0.226, 0.172], [0.181, 0.189], [0.146, 0.212], [0.129, 0.247], [0.139, 0.273], [0.169, 0.289], [0.216, 0.291], [0.251, 0.287], [0.284, 0.313], [0.310, 0.340], [0.347, 0.355], [0.379, 0.351], [0.385, 0.387], [0.390, 0.407], [0.378, 0.425], [0.386, 0.439], [0.407, 0.445], [0.426, 0.452], [0.390, 0.469], [0.368, 0.503], [0.349, 0.539], [0.334, 0.572], [0.328, 0.589], [0.320, 0.592], [0.291, 0.605], [0.261, 0.633], [0.257, 0.660], [0.269, 0.680], [0.302, 0.693], [0.337, 0.701]];
const VITRAL = [contorno([0.045, 0.513], [0.382, 0.513], [0.422, 0.467], [0.382, 0.360], [0.281, 0.320], [0.151, 0.293], [0.045, 0.293]), contorno([0.724, 0.473], [0.955, 0.513], [0.955, 0.293], [0.920, 0.333], [0.804, 0.427]), contorno([0.060, 0.687], [0.251, 0.687], [0.261, 0.600], [0.342, 0.573], [0.372, 0.537], [0.045, 0.537]), contorno([0.744, 0.687], [0.804, 0.777], [0.905, 0.720], [0.910, 0.653], [0.955, 0.537], [0.814, 0.537], [0.804, 0.593])];
export const MARIO = {
  entrada: "aparecer", superficie: "lisa", levanta: "claro", relieve: 0, oleo: 0, movimiento: 0, rafaga: 0, sonido: "juego", volumen: 74, duracion: 15,
  capas: [
    capa("caja", "salir", "El bloque se vuelve caja", [contorno([0.092, 0.839], [0.104, 0.845], [0.269, 0.860], [0.357, 0.817], [0.357, 0.705], [0.302, 0.695], [0.186, 0.688], [0.088, 0.715])], { cubo: 100, intensidad: 0, velocidad: 20, grosor: 4, giro: 0, llama: 0, cuerpo: 0, camina: 0, direccion: 0, flota: 0, filo: 0, suave: 4 }),
    capa("mario", "salir", "Mario sale y brinca", [contorno(...FIGURA_MARIO)], { avanza: 100, salta: 100, intensidad: 0, velocidad: 20, grosor: 12, giro: 0, llama: 0, cuerpo: 40, camina: 0, direccion: 0, flota: 0, filo: 0, suave: 4 }),
    capa("hondo", "plano", "El paisaje, lejos tras el vitral", VITRAL, { profundidad: -55, suave: 40 }),
    capa("ojo", "parpadear", "Parpadea", [ovalo(0.580, 0.567, 0.034, 0.028)], { intensidad: 100, velocidad: 38, suave: 20 }),
    capa("rueditas", "girar", "Giran los engranes pintados", [ovalo(0.683, 0.810, 0.033, 0.022)], { velocidad: 40, sentido: "derecha", suave: 0 }),
    capa("trigo", "ondular", "El trigo se mece", [contorno([0.181, 0.000], [0.201, 0.107], [0.382, 0.160], [0.543, 0.140], [0.643, 0.107], [0.603, 0.053], [0.593, 0.000])], { intensidad: 34, velocidad: 42, suave: 50 }),
    capa("noche", "anochecer", "Se apaga el taller", [], { intensidad: 40, respeta: 60, suave: 60 }, { inicio: 1, fin: 14.2 }),
    capa("vitral", "brillar", "El vitral se enciende por partes", VITRAL, { intensidad: 78, velocidad: 70, color: "#6fb8ff", orden: "destiempo", halo: 0, tocar: "luz", suave: 40 }, { inicio: 1, fin: 14.4 }),
    capa("reflejo", "destellar", "Un reflejo cruza el vidrio", VITRAL, { intensidad: 70, velocidad: 34, direccion: 25, color: "#e8f4ff", suave: 20 }),
    capa("lava", "brillar", "El volcán arde", [ovalo(0.826, 0.707, 0.048, 0.033)], { intensidad: 95, velocidad: 82, color: "#ff5a1e", orden: "juntas", halo: 0, tocar: "chispas", suave: 70 }, { inicio: 1.6, fin: 14.2 }),
    capa("faroles", "brillar", "Pantallas, medallón y luna", [ovalo(0.472, 0.397, 0.058, 0.040), ovalo(0.688, 0.427, 0.040, 0.021), ovalo(0.503, 0.928, 0.044, 0.029), ovalo(0.872, 0.453, 0.056, 0.039)], { intensidad: 80, velocidad: 88, color: "#ffe2a0", orden: "destiempo", halo: 0, tocar: "chispas", suave: 60 }, { inicio: 1.2, fin: 14.3 }),
    capa("engranes", "engranes", "Engranes de reloj tras el marco", [], { color: "#d9a441" }, { inicio: 0.4, fin: 14.8 }),
    capa("bloque", "bloque", "El bloque sale y espera el golpe", [contorno([0.096, 0.838], [0.266, 0.853], [0.265, 0.727], [0.096, 0.715])], { tamano: 45, alcance: 60, color: "#ffe9c4" }, { inicio: 2.2, fin: 13.4 }),
    capa("monedas", "monedas", "Monedas de latón con cada golpe", [], { cantidad: 130, tamano: 52, alcance: 76, color: "#f2b440" }, { inicio: 4.5, fin: 13.9 }),
    capa("vidrios", "vidrios", "El vitral estalla y se vuelve a armar", VITRAL, { cantidad: 110, tamano: 66, alcance: 66, color: "#ffffff" }, { inicio: 10, fin: 14.6 }),
    capa("estrellas", "ronda", "Las estrellas rojas dan la vuelta", [ovalo(0.169, 0.660, 0.024, 0.016), ovalo(0.256, 0.595, 0.018, 0.012), ovalo(0.243, 0.523, 0.020, 0.013)], { tamano: 42, alcance: 66, sentido: "derecha", color: "#ff5a4a" }, { inicio: 5.4, fin: 12.6 }),
    capa("erupcion", "salpicar", "Brasas del volcán", [ovalo(0.826, 0.717, 0.016, 0.005)], { cantidad: 46, tamano: 16, velocidad: 45, alcance: 46, direccion: 80, color: "#ff8a3a" }, { inicio: 1.6, fin: 14.2 }),
    capa("vapor", "humo", "Vapor de la taza", [ovalo(0.854, 0.927, 0.050, 0.008)], { cantidad: 12, tamano: 34, velocidad: 38, alcance: 40, color: "#efe4f2" }),
    capa("tubo", "humo", "Vapor del tubo", [ovalo(0.744, 0.083, 0.111, 0.008)], { cantidad: 14, tamano: 42, velocidad: 46, alcance: 40, color: "#dfe9e6" }),
  ],
};
