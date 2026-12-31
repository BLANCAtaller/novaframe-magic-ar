// Lo que pasa entre los cuadros de un juego cuando se ven juntos. Quien dibuja (taller o cámara) solo pide el suyo:
//   const p = crearPuente({ tipo: "jackpot", ...params }, duracion); escena.add(p.object); p.update(segundos, lugares, tiempo)
import { crearPuerta } from "./puerta.js";
import { crearJackpot } from "./jackpot.js";

const CREAR = { puerta: crearPuerta, jackpot: crearJackpot };
export const PUENTES = Object.keys(CREAR);
export const crearPuente = ({ tipo, ...params }, duracion) => CREAR[tipo](params, duracion);
