/**
 * Inventario físico: las únicas 14 piezas ya impresas, una de cada una.
 *
 * Van separadas del catálogo porque son piezas únicas con precio cerrado:
 * el catálogo se imprime sobre pedido y suma cargos por medida, marco y LED.
 * Los precios vienen de la Lista de Precios de Notion, que es la oficial.
 * Al vender una pieza, cambia su `unitsInStock` a 0 y sale de la página.
 */
const PIECES = [
  ['astronauta-wormhole', 'Astronauta Wormhole', '34x56cm', 399, 'Espacio', 'Astronauta cruzando un agujero de gusano de luz azul y violeta.'],
  ['marilyn-pop-art', 'Marilyn Pop Art', '42x82cm', 549, 'Pop Art', 'Retrato pop en rojos intensos con trazos de pintura.'],
  ['estatua-bubblegum', 'Estatua Bubblegum', '42x82cm', 549, 'Pop Art', 'Escultura clásica con lentes rosas, audífonos y globo de chicle.'],
  ['mario-vitral', 'Mario Vitral', '42x82cm', 549, 'Personajes', 'Mario en salto, con estilo de vitral de colores.'],
  ['pato-millonario', 'Pato Millonario', '42x52cm', 420, 'Personajes', 'Pato magnate con sombrero de copa sobre recortes de finanzas.'],
  ['geisha-pop-art', 'Geisha Pop Art', '42x82cm', 549, 'Pop Art', 'Geisha tatuada con lentes, en negro, crema y rojo.'],
  ['mickey-grafiti', 'Mickey Grafiti LV', '30x36cm', 299, 'Personajes', 'Personaje irreverente sobre un fondo lleno de grafiti.'],
  ['jack-daniels-vintage', "Jack Daniel's Vintage", '60x80cm', 690, 'Vintage', 'Etiqueta clásica de whiskey en blanco y negro, para bar o sala.'],
  ['cyberpunk-rojo', 'Cyberpunk Rojo', '42x82cm', 549, 'Urbano', 'Figura urbana futurista sobre fondo rojo.'],
  ['mickey-money', 'Mickey Money $$', '34x56cm', 399, 'Personajes', 'Personaje con corona y signos de pesos en los ojos, sobre billetes.'],
  ['joker', 'Joker', '60x80cm', 690, 'Personajes', 'Retrato oscuro del villano, en tonos azul y negro.'],
  ['astronauta-espacial', 'Astronauta Espacial', '53x56cm', 499, 'Espacio', 'Astronauta frente a la luz del sol. Formato casi cuadrado.'],
  ['astronauta-nubes-rosas', 'Astronauta Nubes Rosas', '42x82cm', 549, 'Espacio', 'Astronauta flotando entre nubes rosas y cielo turquesa.'],
  ['city-reflection', 'City Reflection', '42x82cm', 549, 'Urbano', 'Una ciudad reflejada en los lentes de un rostro en rosa.'],
];

export const STOCK_PIECES = PIECES.map(([slug, name, size, price, category, description]) => ({
  id: `stock-${slug}`,
  slug: `stock-${slug}`,
  name,
  size,
  price,
  category,
  description,
  imageUrl: `/images/stock/${slug}.webp`,
  imageUrlColor: `/images/stock/${slug}.webp`,
  inStock: true,
  unitsInStock: 1,
  variants: ['color'],
}));

export const AVAILABLE_STOCK = STOCK_PIECES.filter((piece) => piece.unitsInStock > 0);

export const STOCK_CATEGORIES = [...new Set(AVAILABLE_STOCK.map((piece) => piece.category))];
