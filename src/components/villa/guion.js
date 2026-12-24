/**
 * Lo que se dice mientras se juega: globos cortos que no detienen la partida.
 *
 * Cada momento tiene varias líneas posibles; la primera vez sale la primera y
 * después van rotando. `MUNDO_n` manda sobre `COMUN`. Las pistas cuentan poco
 * a poco por qué la bruja hizo lo que hizo; se guardan en el Diario.
 */

const COMUN = {
  sala: [],
  lupa: [['matias', '¡Mi lupa devuelve sus hilos! Si me quedo firme, no pasan.']],
  hilo: [['gio', '¡Los junté con mi hilo! ¡Ahora, Matías!']],
  caido: [['matias', '¡Aguanta! Voy por ti.'], ['gio', '¡No te duermas, alcalde!']],
  'jefe-mareado': [['gio', '¡Está mareado! ¡Ahora, ahora!']],
  'jefe-mitad': [['matias', 'El estambre se afloja. ¡No aflojemos nosotros!']],
};

const PORMUNDO = [
  {
    'sala-1': [['matias', 'Hasta las bugambilias están llenas de hilo púrpura. Con cuidado: no son malos, están hechizados.']],
    'sala-2': [['topper', '¡Eh! ¡Ese gato se lleva las galletas de la Abuelita!']],
    'sala-3': [['chopper', '¡Migas! Esas sí no nos las comimos… todavía.']],
    'ladron-libre': [['gio', '¡Recuperamos las galletas! Come una, te hace falta.']],
    'ladron-escapo': [['topper', 'Se fue con todo y canasta… Ya habrá más galletas.']],
    pista: [['matias', 'Una aguja vieja, igualita a las de la Abuelita. Pero esta no es suya.']],
    'jefe-sala': [['matias', '¡Es enorme! Rueda en línea recta… ¡que se estrelle solito!']],
    'jefe-mareado': [['gio', '¡Chocó y está mareado! ¡Ahora!']],
  },
];

/** Una pista por mundo: `[título, texto]`. Mientras no exista, no hay migas. */
export const PISTAS = [
  ['La otra aguja', 'Bajo la banca había una aguja de tejer gemela a la de la Abuelita, fría como el hielo. ¿Quién más tejía aquí?'],
];

/** Línea para un momento, o null si no toca decir nada. `veces` cuenta las anteriores. */
export function linea(mundo, momento, veces = 0) {
  const lista = PORMUNDO[mundo]?.[momento] || COMUN[momento];
  if (!lista?.length) return null;
  return lista[veces % lista.length];
}
