import { PUBLIC_CATALOG } from './catalogo-publico.js';

/**
 * Inventario físico: piezas ya impresas, una de cada una. El taller solo manda las que
 * pueden ir en la web; las de solo bazar tienen texto aquí, pero no aparecen.
 *
 * Van separadas del catálogo porque son piezas únicas con precio cerrado:
 * el catálogo se imprime sobre pedido y suma cargos por medida, marco y LED.
 * Nombre, medida, precio y existencia vienen de catalogo-publico.js; aquí solo
 * viven los textos. Con `units` en 0 la pieza sale de la página.
 */
const TEXTS = [
  ['alicia-lego', 'Personajes', 'Alicia armada con bloques de colores, entre hongos, engranes y el gato sonriente.'],
  ['matias-banera', 'Mascotas', 'Un pug con puro, espuma hasta el pecho y cero preocupaciones.'],
  ['astronauta-wormhole', 'Espacio', 'Astronauta cruzando un agujero de gusano de luz azul y violeta.'],
  ['marilyn-pop-art', 'Pop Art', 'Retrato pop en rojos intensos con trazos de pintura.'],
  ['estatua-bubblegum', 'Pop Art', 'Escultura clásica con lentes rosas, audífonos y globo de chicle.'],
  ['mario-vitral', 'Personajes', 'Mario en salto, con estilo de vitral de colores.'],
  ['pato-millonario', 'Personajes', 'Pato magnate con sombrero de copa sobre recortes de finanzas.'],
  ['geisha-pop-art', 'Pop Art', 'Geisha tatuada con lentes, en negro, crema y rojo.'],
  ['mickey-grafiti', 'Personajes', 'Personaje que se tapa los ojos con una seña grosera, sobre un fondo lleno de grafiti.'],
  ['jack-daniels-vintage', 'Vintage', 'Etiqueta clásica de whiskey en blanco y negro, para bar o sala.'],
  ['cyberpunk-rojo', 'Urbano', 'Figura urbana futurista sobre fondo rojo.'],
  ['mickey-money', 'Personajes', 'Personaje con corona y signos de pesos en los ojos, sobre billetes.'],
  ['joker', 'Personajes', 'Retrato oscuro del villano, en tonos azul y negro.'],
  ['astronauta-espacial', 'Espacio', 'Astronauta frente a la luz del sol. Formato casi cuadrado.'],
  ['astronauta-nubes-rosas', 'Espacio', 'Astronauta flotando entre nubes rosas y cielo turquesa.'],
  ['city-reflection', 'Urbano', 'Una ciudad reflejada en los lentes de un rostro en rosa.'],
];

// Aprobadas para la web el 31-dic-2026. El taller todavía las exporta como de solo bazar; en
// cuanto las mande en catalogo.json, manda ese dato y su renglón de aquí se puede quitar.
const APPROVED = [
  { slug: 'alicia-lego', name: 'Alicia Lego', size: '40x60cm', units: 1 },
  { slug: 'mickey-money', name: 'Mickey Money', size: '34x56cm', units: 1 },
  { slug: 'pato-millonario', name: 'Pato Millonario', size: '42x52cm', units: 1 },
  { slug: 'mickey-grafiti', name: 'Mickey Grafiti', size: '30x36cm', units: 1 },
];

export const STOCK_PIECES = TEXTS.flatMap(([slug, category, description]) => {
  const data = [...PUBLIC_CATALOG.pieces, ...APPROVED].find((piece) => piece.slug === slug);
  if (!data) return [];
  return [{
    id: `stock-${slug}`,
    slug: `stock-${slug}`,
    name: data.name,
    size: data.size,
    price: PUBLIC_CATALOG.prices[data.size],
    category,
    description,
    imageUrl: `/images/stock/${slug}.webp`,
    imageUrlColor: `/images/stock/${slug}.webp`,
    inStock: data.units > 0,
    unitsInStock: data.units,
    variants: ['color'],
  }];
});

export const AVAILABLE_STOCK = STOCK_PIECES.filter((piece) => piece.unitsInStock > 0);

export const STOCK_CATEGORIES = [...new Set(AVAILABLE_STOCK.map((piece) => piece.category))];
