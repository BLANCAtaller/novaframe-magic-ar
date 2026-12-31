// Cuadro Luna: dónde va cada capa de su hoja de papel. Los números los escribe el horno que la dibuja; el ancho
// de la obra es 1 y su centro (0, 0). `z` es hasta dónde sale (negativo: se hunde) y `floor`, la capa que
// recibe su sombra.
const SWING = { x: 0.06, y: 0.72, pace: 0.9, phase: 0 };

export const LUNA_PAPER = {
  sheet: "/ar/cuadro-luna/capas.webp",
  shadows: "/ar/cuadro-luna/sombras.webp",
  back: "#1f2148", wall: "#2a3580", shade: "#04061c",
  depth: 0.2,
  glow: { color: "#ffd98a", x: -0.1, y: 0.09, z: 0.1, size: 1.5, under: 10 },
  // Estrellas fugaces: entran por un lado y salen del cuadro por el otro.
  trails: [
    { color: "#fff3cf", from: [0.75, 0.95, 0.05], to: [-0.85, 0.2, 0.5], every: 7, wait: 3 },
    { color: "#9fb0ff", from: [-0.8, 1, 0.1], to: [0.85, 0.35, 0.45], every: 9, wait: 6 },
    { color: "#ff8fb0", from: [0.9, 0.5, 0.3], to: [-0.7, -0.35, 0.55], every: 11, wait: 9 },
  ],
  flyers: { count: 34, colors: ["#ffd76a", "#fff3cf", "#ff8fb0", "#9fb0ff"], reach: { x: 0.6, y: 0.84 } },
  layers: [
  { id: "aro1", x: 0.0, y: -0.0, w: 1.1265, h: 1.6286, uv: [0.0, 0.6104, 0.2695, 0.3896], z: -0.13, floor: "back", isFlat: true },
  { id: "aro2", x: 0.0041, y: -0.0, w: 1.1347, h: 1.6286, uv: [0.2695, 0.6104, 0.2715, 0.3896], z: -0.05, floor: "aro1", isFlat: true },
  { id: "hilo0", x: -0.31, y: 0.6429, w: 0.1314, h: 0.28, uv: [0.0, 0.3525, 0.0449, 0.0957], z: 0.03, floor: "aro2", sway: 0.06, delay: 0.00, pivot: { x: -0.31, y: 0.745, pace: 1.25, phase: 0.0 } },
  { id: "hilo1", x: -0.15, y: 0.6793, w: 0.1486, h: 0.2071, uv: [0.356, 0.3774, 0.0508, 0.0708], z: 0.1, floor: "aro2", sway: 0.06, delay: 0.04, pivot: { x: -0.15, y: 0.745, pace: 1.25, phase: 1.7 } },
  { id: "hilo2", x: 0.18, y: 0.6836, w: 0.1657, h: 0.1986, uv: [0.6812, 0.3804, 0.0566, 0.0679], z: 0.17, floor: "aro2", sway: 0.06, delay: 0.08, pivot: { x: 0.18, y: 0.745, pace: 1.25, phase: 3.4 } },
  { id: "hilo3", x: 0.29, y: 0.6479, w: 0.1314, h: 0.27, uv: [0.311, 0.356, 0.0449, 0.0923], z: 0.03, floor: "aro2", sway: 0.06, delay: 0.12, pivot: { x: 0.29, y: 0.745, pace: 1.25, phase: 5.1 } },
  { id: "hilo4", x: 0.41, y: 0.5993, w: 0.1486, h: 0.3671, uv: [0.0571, 0.4849, 0.0508, 0.1255], z: 0.1, floor: "aro2", sway: 0.06, delay: 0.16, pivot: { x: 0.41, y: 0.745, pace: 1.25, phase: 6.8 } },
  { id: "hilo5", x: -0.415, y: 0.5457, w: 0.1671, h: 0.4743, uv: [0.0, 0.4482, 0.0571, 0.1621], z: 0.17, floor: "aro2", sway: 0.06, delay: 0.20, pivot: { x: -0.415, y: 0.745, pace: 1.25, phase: 8.5 } },
  { id: "ola1", x: 0.001, y: -0.5469, w: 1.1122, h: 0.5224, uv: [0.1079, 0.4854, 0.2661, 0.125], z: -0.01, floor: "aro2", isFlat: true },
  { id: "ola2", x: 0.0, y: -0.5796, w: 1.1102, h: 0.4571, uv: [0.7056, 0.501, 0.2656, 0.1094], z: 0.05, floor: "ola1", isFlat: true },
  { id: "luna", x: -0.0221, y: 0.3286, w: 0.7471, h: 1.1143, uv: [0.541, 0.6191, 0.2554, 0.3809], z: 0.12, floor: "aro1", sway: 0.075, pivot: SWING },
  { id: "el", x: 0.0271, y: -0.015, w: 0.3029, h: 0.5014, uv: [0.8706, 0.8286, 0.1035, 0.1714], z: 0.15, floor: "luna", sway: 0.075, pivot: SWING },
  { id: "ella", x: 0.1429, y: -0.0071, w: 0.2171, h: 0.5029, uv: [0.7964, 0.8281, 0.0742, 0.1719], z: 0.18, floor: "luna", sway: 0.075, pivot: SWING },
  { id: "nube1", x: -0.3607, y: -0.3243, w: 0.3757, h: 0.2057, uv: [0.4067, 0.3779, 0.1284, 0.0703], z: 0.24, floor: "ola2", drift: -0.13, float: 0.014, delay: 0.1 },
  { id: "nube2", x: 0.3493, y: -0.3643, w: 0.4271, h: 0.2057, uv: [0.5352, 0.3779, 0.146, 0.0703], z: 0.27, floor: "ola2", drift: 0.13, float: 0.014, delay: 0.15 },
  { id: "ola3", x: 0.001, y: -0.6122, w: 1.1122, h: 0.3918, uv: [0.0449, 0.3545, 0.2661, 0.0938], z: 0.12, floor: "ola2", isFlat: true },
  { id: "letrero", x: -0.0021, y: -0.5586, w: 0.97, h: 0.3629, uv: [0.374, 0.4863, 0.3315, 0.124], z: 0.25, floor: "ola3", float: 0.006, delay: 0.1 },
  ],
};
