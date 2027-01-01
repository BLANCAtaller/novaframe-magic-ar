/**
 * Piezas de papel que cobran vida (/regalos/). El dibujo vive en components/regalos/papel/motor.js;
 * aquí está lo que se lee antes de que cargue y lo que va en el pedido.
 * `first` y `second` son sus dos renglones: [etiqueta, ejemplo] en español e inglés.
 * `many`: se pide por cantidad, como las invitaciones. Ninguna tiene precio aprobado: todas se cotizan.
 */
const p = (id, back, name, title, what, alive, first, second, many = false) => ({ id, back, name, title, what, alive, first, second, many });
const l = (es, en) => ({ es, en });

export const PAPER_LIMITS = { first: 22, second: 44, count: 999 };

export const PAPER_GROUPS = [
  {
    id: 'parejas',
    name: l('Para parejas', 'For couples'),
    pieces: [
      p('luna', '#3a2c74', l('Luna', 'Moon'), l('La luna es de ustedes', 'The moon is yours'),
        l('Cuadro impreso con sus nombres y su frase.', 'Printed picture with your names and your line.'),
        l('Salen cuatro recuerdos en video.', 'Four video memories come out.'),
        [l('Nombres', 'Names'), 'Ana y Luis'], [l('Su frase', 'Your line'), 'hasta la luna y de regreso']),
      p('arbol', '#f0a08c', l('Árbol', 'Tree'), l('El amor que echó raíces', 'Love that took root'),
        l('Cuadro impreso para aniversario o 14 de febrero.', 'Printed picture for anniversaries or Valentine’s Day.'),
        l('Salen cuatro recuerdos en video y vuelan hojas de corazón.', 'Four video memories come out and heart leaves fly.'),
        [l('Nombres', 'Names'), 'Sofía y Mateo'], [l('Fecha o frase', 'Date or line'), 'juntos desde 2019']),
      p('universo', '#1f5f74', l('Universos', 'Universes'), l('Tú y yo en todos los universos', 'You and me in every universe'),
        l('Cuadro impreso con ustedes dos en seis mundos.', 'Printed picture with the two of you in six worlds.'),
        l('Cada mundo se vuelve video.', 'Each world turns into a video.'),
        [l('Nombres', 'Names'), 'Tú y yo'], [l('Su frase', 'Your line'), 'en todos los universos']),
      p('carta', '#c8415a', l('Carta', 'Letter'), l('Una carta que florece', 'A letter in bloom'),
        l('Tarjeta doblada, con tu mensaje adentro.', 'Folded card with your message inside.'),
        l('El sobre florece y salen cuatro recuerdos en video.', 'The envelope blooms and four video memories come out.'),
        [l('Para', 'To'), 'Para ti, Fernanda'], [l('Mensaje', 'Message'), 'feliz 14 de febrero']),
      p('anillo', '#22405e', l('Anillo', 'Ring'), l('La pregunta que brilla', 'The question that shines'),
        l('Tarjeta doblada con la caja de un anillo.', 'Folded card with a ring box.'),
        l('El anillo sube y brilla entre cuatro recuerdos en video.', 'The ring rises and shines among four video memories.'),
        [l('La pregunta', 'The question'), '¿Te casas conmigo?'], [l('De quién', 'From'), 'con todo mi amor, Daniel']),
    ],
  },
  {
    id: 'fiestas',
    name: l('Invitaciones y festejos', 'Invitations and parties'),
    pieces: [
      p('boda', '#2f5a4a', l('Boda', 'Wedding'), l('Una invitación que florece', 'An invitation in bloom'),
        l('Invitación impresa con dos puertas y su sobre.', 'Printed invitation with two doors and its envelope.'),
        l('Se abren las puertas y salen cuatro recuerdos en video.', 'The doors open and four video memories come out.'),
        [l('Novios', 'Couple'), 'Elena y Diego'], [l('Fecha y lugar', 'Date and place'), '14 de noviembre, Chihuahua'], true),
      p('xv', '#7b2a63', l('XV años', 'Quince'), l('Sus XV, como de cuento', 'A storybook quinceañera'),
        l('Invitación con forma de arco y su sobre.', 'Arch-shaped invitation with its envelope.'),
        l('El vestido gira entre cuatro recuerdos en video.', 'The dress twirls among four video memories.'),
        [l('Quinceañera', 'Quinceañera'), 'Valentina'], [l('Fecha y lugar', 'Date and place'), '20 de marzo, 7 de la noche'], true),
      p('fiesta', '#0f8f8c', l('Fiesta', 'Party'), l('La fiesta empieza en la invitación', 'The party starts with the invitation'),
        l('Invitación que también sirve de recuerdo de mesa.', 'Invitation that doubles as a table keepsake.'),
        l('Salen cuatro recuerdos en video y el pastel prende sus velas.', 'Four video memories come out and the cake lights its candles.'),
        [l('Festejado', 'Birthday star'), 'Emiliano cumple 6'], [l('Fecha y lugar', 'Date and place'), 'sábado 6 de febrero, 4 de la tarde'], true),
      p('bebe', '#4679c4', l('Bebé', 'Baby'), l('Un anuncio que llega volando', 'News that flies in'),
        l('Tarjeta redonda para baby shower, bautizo o anuncio.', 'Round card for a baby shower, baptism or announcement.'),
        l('La cigüeña sale volando con cuatro recuerdos en video.', 'The stork flies out with four video memories.'),
        [l('Nombre', 'Name'), 'Bienvenida, Lucía'], [l('Evento y fecha', 'Event and date'), 'baby shower, 27 de febrero'], true),
      p('grado', '#b9862b', l('Grado', 'Graduation'), l('Lo lograste, y se celebra', 'You did it, let’s celebrate'),
        l('Invitación o recuerdo de graduación.', 'Graduation invitation or keepsake.'),
        l('El birrete vuela y salen cuatro recuerdos en video.', 'The cap flies and four video memories come out.'),
        [l('Quien se gradúa', 'Graduate'), 'Mariana Robles'], [l('Carrera y fecha', 'Degree and date'), 'Arquitectura, generación 2027'], true),
    ],
  },
];

export const PAPER = PAPER_GROUPS.flatMap(({ pieces }) => pieces);

/** Mensaje del pedido. Lo que el cliente no escribió se dice, para no imprimir el ejemplo. */
export function paperMessage(piece, { first, second, count }) {
  const clean = (text) => text.replace(/[*_~`\n\r]/g, ' ').trim();
  const row = ([label], text) => `${label.es}: ${clean(text) || 'por definir'}`;
  return [
    'Hola, quiero un papel que cobra vida de NovaFrame:',
    '',
    `*${piece.name.es}: ${piece.title.es}*`,
    row(piece.first, first),
    row(piece.second, second),
    `Cantidad: ${count}`,
    '',
    '¿Me dicen medidas, precio y fecha de entrega?',
  ].join('\n');
}
