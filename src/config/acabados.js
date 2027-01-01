/**
 * Marco, luz y regalo que el cliente puede pedir en su cuadro.
 *
 * El marco y la luz tienen precio fijo y se suman al total, menos en las medidas grandes
 * (Jesus, 29-dic-2026). Esas, y el diseño del regalo, viajan en el pedido como «por cotizar» y él
 * responde por WhatsApp antes de cobrar.
 */
import { SPLIT, cleanPhoto, styleOf } from './foto-arte.js';

export const FRAME_PRICE = 200;
export const LIGHT_PRICE = 200;
export const QUOTED_FINISH_SIZES = ['80x100cm', '90x120cm', '100x140cm'];

export const FRAMES = [
  { id: 'none', es: 'Sin marco', en: 'No frame' },
  { id: 'wood', es: 'Madera', en: 'Wood', color: '#8a5a33', css: 'linear-gradient(135deg,#b98352,#7a4b28 45%,#a06c3f 60%,#5f3a1e)' },
  { id: 'white', es: 'Blanco', en: 'White', color: '#ece9e3', css: 'linear-gradient(135deg,#fff,#d9d5cd 55%,#f5f2ec)' },
  { id: 'black', es: 'Negro', en: 'Black', color: '#17171a', css: 'linear-gradient(135deg,#4a4a50,#17171a 40%,#2c2c31 65%,#0c0c0e)' },
  { id: 'silver', es: 'Plata', en: 'Silver', color: '#b9bec6', css: 'linear-gradient(135deg,#f4f6f8,#8d949d 38%,#dfe3e8 58%,#747b85)' },
  { id: 'gold', es: 'Oro', en: 'Gold', color: '#c99a3a', css: 'linear-gradient(135deg,#ffe9a8,#a87416 40%,#f2cd6b 60%,#855808)' },
];

export const LIGHTS = [
  { id: 'none', es: 'Sin luz', en: 'No light', note: { es: 'Solo el cuadro', en: 'Just the print' } },
  { id: 'rgb', es: 'Luz de color', en: 'Color light', note: { es: 'LED RGB detrás del cuadro', en: 'RGB LED behind the print' } },
  { id: 'music', es: 'Al ritmo', en: 'To the beat', note: { es: 'Un sensor sigue tu música', en: 'A sensor follows your music' } },
  { id: 'app', es: 'Desde el celular', en: 'From your phone', note: { es: 'Cambias el color con una app', en: 'Change the color with an app' } },
];

const byId = (list, id) => list.find((o) => o.id === id) ?? null;
export const frameOf = (id) => (id === 'none' ? null : byId(FRAMES, id));
export const lightOf = (id) => (id === 'none' ? null : byId(LIGHTS, id));

/** Lo que cabe en cada dato del regalo; el mensaje de WhatsApp tiene un largo máximo. */
export const GIFT_LIMITS = { names: 40, date: 30, song: 200 };
export const GIFT_PHOTOS = 4;

const text = (value, max) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** Deja solo lo que se puede pedir. Devuelve null si no hay nada de regalo. */
export function cleanGift(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const gift = {};
  for (const [key, max] of Object.entries(GIFT_LIMITS)) {
    const value = text(raw[key], max);
    if (value) gift[key] = value;
  }
  const photos = Math.floor(Number(raw.photos));
  if (photos >= 2) gift.photos = Math.min(photos, GIFT_PHOTOS);
  if (raw.video === true) gift.video = true;
  return Object.keys(gift).length ? gift : null;
}

/** Marco, luz y regalo de un renglón, sin los que van en «ninguno». */
export function cleanExtras(line, isCustom) {
  const extras = {};
  if (frameOf(line?.frame)) extras.frame = line.frame;
  if (lightOf(line?.light)) extras.light = line.light;
  const gift = isCustom ? cleanGift(line?.gift) : null;
  if (gift) extras.gift = gift;
  return isCustom ? { ...extras, ...cleanPhoto(line) } : extras;
}

export const hasExtras = ({ frame, light, gift, style, panels, photo }) => Boolean(frameOf(frame) || lightOf(light) || gift || style || panels || photo);

const hasFinish = ({ frame, light }) => Boolean(frameOf(frame) || lightOf(light));

/** El marco o la luz de este cuadro no tienen precio fijo por su medida. */
export const isFinishQuoted = (line) => hasFinish(line) && QUOTED_FINISH_SIZES.includes(line.size);

/** Lo que suman el marco y la luz a cada cuadro. */
export const finishPrice = (line) => (isFinishQuoted(line) ? 0
  : (frameOf(line.frame) ? FRAME_PRICE : 0) + (lightOf(line.light) ? LIGHT_PRICE : 0));

/** Renglones con lo que lleva cada cuadro: { text, price }. Sin precio se cotiza aparte, salvo los `included`. */
export function extrasRows(line, lang = 'es') {
  const { frame, light, gift, style, panels } = line;
  const en = lang === 'en';
  const fixed = (price) => (isFinishQuoted(line) ? {} : { price });
  const rows = [];
  if (panels) rows.push({ text: en ? `Split into ${SPLIT} prints` : `Partida en ${SPLIT} cuadros`, included: true });
  if (style) rows.push({ text: en ? `Style: ${styleOf(style).en}` : `Estilo: ${styleOf(style).es}`, included: true });
  if (frame) rows.push({ text: en ? `Frame: ${frameOf(frame).en}` : `Marco: ${frameOf(frame).es}`, ...fixed(FRAME_PRICE) });
  if (light) rows.push({ text: en ? `LED light: ${lightOf(light).en}` : `Luz LED: ${lightOf(light).es}`, ...fixed(LIGHT_PRICE) });
  if (gift?.photos) rows.push({ text: en ? `Collage of ${gift.photos} photos` : `Collage de ${gift.photos} fotos` });
  if (gift?.names) rows.push({ text: en ? `Names: ${gift.names}` : `Nombres: ${gift.names}` });
  if (gift?.date) rows.push({ text: en ? `Date: ${gift.date}` : `Fecha: ${gift.date}` });
  if (gift?.song) rows.push({ text: en ? `Song: ${gift.song}` : `Canción: ${gift.song}` });
  if (gift?.video) rows.push({ text: en ? 'Video that plays on the phone' : 'Video que se ve con el celular' });
  return rows;
}
