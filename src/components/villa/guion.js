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
    'ladron-libre': [['gio', '¡Recuperamos las galletas! Come una, te hace falta.']],
    'ladron-escapo': [['topper', 'Se fue con todo y canasta… Ya habrá más galletas.']],
    pista: [['matias', 'Una aguja vieja, igualita a las de la Abuelita. Pero esta no es suya.']],
    'jefe-sala': [['matias', '¡Es enorme! Rueda en línea recta… ¡que se estrelle solito!']],
    'jefe-mareado': [['gio', '¡Chocó y está mareado! ¡Ahora!']],
  },
  {
    pista: [['gio', 'Este hilo es precioso… pero está helado. No abriga nada.']],
    'jefe-sala': [['jesus', '¡El árbol entero está amarrado! Las raíces salen donde tiembla el piso.']],
    'jefe-mareado': [['chuy', '¡Se cansó! ¡Denle a la corteza ahora!']],
    'jefe-mitad': [['gio', '¡Los arbustos vienen a ayudarle!']],
  },
  {
    pista: [['matias', 'Dos firmas bordadas: una dice «Mona». La otra la descosieron.']],
    'jefe-sala': [['bruja', '¡Por fin visitas, Alcalde! ¡Prueben mi rayo verde!']],
    rayo: [['matias', 'Cuando me apunte me quedo quieto y de frente. ¡La lupa hace el resto!']],
    'rayo-vuelve': [['darwin', '¡Le regresó su propio rayo! ¡Ahora, todos!'], ['bruja', '¡Mi sombrero! ¡Eso es trampa!']],
    resbala: [['darwin', '¡Estofado resbaloso! Receta de la casa.']],
    'jefe-mitad': [['abuelita', '¡Más fuerte, mis niños! ¡Que mis agujas les ayudan!']],
  },
  {
    pista: [['chopper', '¡El paliacate de Topper! Y junto, un molde de papel… con su silueta.']],
    'jefe-sala': [['abuelita', '¡Son ustedes, pero al revés! ¡Juntos, no se separen!']],
    'jefe-mitad': [['matias', 'Quedó uno solo… y está furioso.']],
  },
  {
    pista: [['abuelita', '«Si algún día quieres tejer conmigo, la puerta está abierta»… Es mi letra. Nunca contestó.']],
    'jefe-sala': [['matias', 'Las tres runas sostienen las raíces. ¡Hay que despertarlas!']],
    abierta: [['chuy', '¡Se aflojó! ¡Péguenle al centro!']],
    'jefe-mitad': [['yoda', 'Más enojada, la puerta está. Más cerca, nosotros.']],
  },
  {
    pista: [['gio', 'Una silla chiquita con su nombre tachado. Y otra que dice «para mi amiga».']],
    'jefe-sala': [['abuelita', '¡Pasen el hilo por los cuatro puntos! ¡Así se teje un portal!']],
    abierta: [['darwin', '¡Ya hirvió! ¡Ahora, antes de que se tape!']],
    'jefe-mitad': [['jesus', '¡Olas más grandes! ¡Yo las aguanto, ustedes sigan!']],
  },
  {
    pista: [['matias', 'En el marco dice: «Para verlas tejer, aunque no me inviten».']],
    'jefe-sala': [['bruja', '¡Miren qué bien viven sin ustedes! ¡Nadie los extraña!']],
    refleja: [['gio', '¡Cuando brilla devuelve los tiros! ¡Corran, no disparen!'], ['topper', '¡A correr! ¡Eso sí sé hacerlo!']],
    abierta: [['chopper', '¡Se está cuarteando! ¡Con todo!']],
    'jefe-mitad': [['matias', 'A mí sí me extrañan. Gio vino hasta acá por nosotros.']],
  },
];

/** Una pista por mundo: `[título, texto]`. Mientras no exista, no hay migas. */
export const PISTAS = [
  ['La otra aguja', 'Bajo la banca había una aguja de tejer gemela a la de la Abuelita, fría como el hielo. ¿Quién más tejía aquí?'],
  ['Lana que no abriga', 'El hilo púrpura es el más bonito que Gio ha visto. Pero está helado: lo tejieron con prisa y sin cariño.'],
  ['Dos firmas', 'Una colcha vieja con dos nombres bordados. Uno es «Mona». El otro lo descosieron punto por punto.'],
  ['Moldes de papel', 'La bruja cortó siluetas de Matías, Chopper y Topper. Planeaba copiarlos desde antes de que llegaran.'],
  ['La carta sin respuesta', '«Si algún día quieres tejer conmigo, la puerta está abierta. —Mona». El sobre nunca se abrió.'],
  ['Dos sillas', 'Junto al caldero hay dos sillas pequeñas. Una dice «para mi amiga» y nadie la ha usado en muchos años.'],
  ['La ventana de la bruja', 'El espejo no se hizo para espiar: se hizo para ver tejer a alguien que estaba lejos. Falta saber cómo recuperar Villa Pug.'],
];

/** Línea para un momento, o null si no toca decir nada. `veces` cuenta las anteriores. */
export function linea(mundo, momento, veces = 0) {
  const lista = PORMUNDO[mundo]?.[momento] || COMUN[momento];
  if (!lista?.length) return null;
  return lista[veces % lista.length];
}
