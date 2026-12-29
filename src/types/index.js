/**
 * NovaFrame Product & Cart Schemas
 * ════════════════════════════════════
 */

export const CATEGORIES = ['Matías Pug', 'Pokémon GB', 'Alice Protocol', 'Mario Steampunk', 'Cultura Geek', 'Finanzas', 'Arte Figurativo', 'Street Art'];

export const PRODUCT_VARIANTS = {
  COLOR: {
    id: 'color',
    name: 'Standard Color',
    description: 'Alta fidelidad cromática. Acabado vibrante sobre lona premium.',
    priceOffset: 0,
  }
};

export const SIZE_PRICES = {
  '36x46cm': 130,
  '40x50cm': 155,
  '38x78cm': 200,
  '60x80cm': 300,
  '70x100cm': 430,
  '100x150cm': 880,
  '150x200cm': 1680,
};

export const FINISH_PRICES = {
  'Lona': 0,
};

export const SAMPLE_PRODUCTS = [
  // ── CATÁLOGO SOBRE PEDIDO ──
  // Lo que ya está impreso vive en src/data/stockPieces.js. Estas piezas decían
  // tener 10 unidades que no existen, así que se marcan sin stock.
  {
    id: 'p45', slug: 'boss-bunny',
    name: 'Boss Bunny // Executive Order',
    description: 'La personificación del liderazgo en el inframundo digital.',
    price: 2450, size: '45x60cm',
    imageUrl: '/images/products/boss-bunny/color/boss-bunny.webp',
    imageUrlColor: '/images/products/boss-bunny/color/boss-bunny.webp',
    category: 'Finanzas', tags: ['BUNNY', 'BOSS', 'POWER'],
    rarity: 'Epic', nodeId: 'NF-BNY-EXE',
    featured: false, isBestSeller: false, salesCount: 0,
    shape: 'Vertical', theme: 'Dark',
    inStock: false, unitsInStock: 0, variants: ['color'],
    arData: {
      enabled: true,
      targetIndex: 1,
      video: '/videos/logo_anim.mp4',
      plane: { width: 1, height: 1.2 },
      crop: { repeat: "1 1", offset: "0 0" }
    }
  },
  {
    id: 'p46', slug: 'hong-kong-mcduck',
    name: 'McDuck // Hong Kong Finance',
    description: 'Prosperidad neón en el distrito financiero.',
    price: 3800, size: '60x80cm',
    imageUrl: '/images/products/hong-kong-mcduck/color/hong-kong-mcduck.webp',
    imageUrlColor: '/images/products/hong-kong-mcduck/color/hong-kong-mcduck.webp',
    category: 'Finanzas', tags: ['MCDUCK', 'NEON', 'HK'],
    rarity: 'Legendary', nodeId: 'NF-HK-DUCK',
    featured: false, isBestSeller: false, salesCount: 0,
    shape: 'Horizontal', theme: 'Cyber',
    inStock: false, unitsInStock: 0, variants: ['color']
  },
  {
    id: 'p47', slug: 'chaos-mona-lisa',
    name: 'Chaos Mona Lisa // Disruptive Theory',
    description: 'Iconografía clásica fragmentada.',
    price: 5200, size: '70x100cm',
    imageUrl: '/images/products/mona-lisa/color/chaos-mona-lisa.webp',
    imageUrlColor: '/images/products/mona-lisa/color/chaos-mona-lisa.webp',
    category: 'Arte Figurativo', tags: ['DA VINCI', 'CHAOS', 'ART'],
    rarity: 'Zenith', nodeId: 'NF-ML-CHAOS',
    featured: false, isBestSeller: false, salesCount: 0,
    shape: 'Vertical', theme: 'Organic',
    inStock: false, unitsInStock: 0, variants: ['color']
  },
  {
    id: 'p48', slug: 'alice-wonderland-street',
    name: 'Alice // Wonderland Street Mural',
    description: 'Esencia rebelde en graffiti de alta fidelidad.',
    price: 3200, size: '50x70cm',
    imageUrl: '/images/products/alice-wonderland-street/color/alice_wonderland_street_high_res.webp',
    imageUrlColor: '/images/products/alice-wonderland-street/color/alice_wonderland_street_high_res.webp',
    category: 'Alice Protocol', tags: ['ALICE', 'STREET', 'WONDERLAND'],
    rarity: 'Legendary', nodeId: 'NF-ALC-STR',
    featured: false, isBestSeller: false, salesCount: 0,
    shape: 'Vertical', theme: 'Urban',
    inStock: false, unitsInStock: 0, variants: ['color'],
    arData: {
      enabled: true,
      targetIndex: 2,
      video: '/videos/logo_anim.mp4',
      plane: { width: 1.5, height: 1 },
      crop: { repeat: "1 1", offset: "0 0" }
    }
  },
  {
    id: 'p49', slug: 'wonderland-alice',
    name: 'Wonderland Alice Protocol',
    description: 'Reinterpretación técnica del viaje a través del espejo.',
    price: 2800, size: '45x60cm',
    imageUrl: '/images/products/wonderland-alice/color/wonderland-alice.webp',
    imageUrlColor: '/images/products/wonderland-alice/color/wonderland-alice.webp',
    category: 'Alice Protocol', tags: ['ALICE', 'CLASSIC', 'WONDERLAND'],
    rarity: 'Epic', nodeId: 'NF-ALC-CLS',
    featured: false, isBestSeller: false, salesCount: 0,
    shape: 'Vertical', theme: 'Cyber',
    inStock: false, unitsInStock: 0, variants: ['color']
  },
  {
    id: 'p50', slug: 'wonderland-mcduck',
    name: 'McDuck // Wonderland Protocol',
    description: 'Avaricia y locura en el protocolo Wonderland.',
    price: 1950, size: '40x50cm',
    imageUrl: '/images/products/wonderland-mcduck/paint-by-numbers/wonderland-mcduck.webp',
    imageUrlColor: '/images/products/wonderland-mcduck/paint-by-numbers/wonderland-mcduck.webp',
    category: 'Finanzas', tags: ['MCDUCK', 'WONDERLAND'],
    rarity: 'Common', nodeId: 'NF-WND-DUCK',
    featured: false, isBestSeller: false, salesCount: 0,
    shape: 'Vertical', theme: 'Organic',
    inStock: false, unitsInStock: 0, variants: ['color']
  },
  {
    id: 'p51-stock', slug: 'yoshi-ruby-stock',
    name: 'Yoshi // Ruby Cosmic',
    description: 'Esencia de aventura en gemas cósmicas.',
    price: 4500, size: '60x80cm',
    imageUrl: '/images/products/yoshi-ruby/color/yoshi-ruby-cosmic.webp',
    imageUrlColor: '/images/products/yoshi-ruby/color/yoshi-ruby-cosmic.webp',
    category: 'Mario Steampunk', rarity: 'Zenith', nodeId: 'NF-YSH-STK',
    inStock: false, unitsInStock: 0, variants: ['color']
  },
  {
    id: 'p52-stock', slug: 'pokemon-gb-stock',
    name: 'Pokémon GB // Desert Ruins',
    description: 'Captura los ecosistemas clásicos de Kanto.',
    price: 3150, size: '50x50cm',
    imageUrl: '/images/products/pokemon-gb/color/pokemon-gb-desert.webp',
    imageUrlColor: '/images/products/pokemon-gb/color/pokemon-gb-desert.webp',
    category: 'Pokémon GB', rarity: 'Zenith', nodeId: 'NF-PKM-STK',
    inStock: false, unitsInStock: 0, variants: ['color']
  },
  {
    id: 'p53-stock', slug: 'capital-king-stock',
    name: 'Capital Is King // Executive',
    description: 'La trilogía definitiva sobre el poder financiero.',
    price: 4800, size: '70x100cm',
    imageUrl: '/images/products/capital-king/color/capital-is-king-v1.webp',
    imageUrlColor: '/images/products/capital-king/color/capital-is-king-v1.webp',
    category: 'Finanzas', rarity: 'Zenith', nodeId: 'NF-CAP-STK',
    inStock: false, unitsInStock: 0, variants: ['color'],
    arData: {
      enabled: true,
      targetIndex: 1,
      video: '/ar/assets/videos/scrooge.mp4',
      plane: { width: 1, height: 1.25 },
      crop: { repeat: "1 1", offset: "0 0" }
    }
  },
  {
    id: 'p54-stock', slug: 'alice-geometric-stock',
    name: 'Alice // Geometric Protocol',
    description: 'Fragmentación poligonal del País de las Maravillas.',
    price: 3200, size: '60x60cm',
    imageUrl: '/images/products/alice-geometric/color/alice-geometric-v1.webp',
    imageUrlColor: '/images/products/alice-geometric/color/alice-geometric-v1.webp',
    category: 'Alice Protocol', rarity: 'Legendary', nodeId: 'NF-ALC-STK',
    inStock: false, unitsInStock: 0, variants: ['color']
  },
  {
    id: 'p1', slug: 'bunny-ambition-wealth',
    name: 'Ambition // Money Bunny',
    description: 'Símbolo de la ambición y el poder en el nuevo orden digital.',
    price: 3450, size: '60x80cm',
    imageUrl: '/images/products/bunny-ambition/color/bunny_ambition_wealth_high_res.webp',
    imageUrlColor: '/images/products/bunny-ambition/color/bunny_ambition_wealth_high_res.webp',
    category: 'Finanzas', tags: ['MONEY', 'BUNNY', 'ZENITH'],
    rarity: 'Zenith', nodeId: 'NF-BNY-777',
    featured: true, isBestSeller: true, salesCount: 2840,
    shape: 'Vertical', theme: 'Cyber',
    inStock: false, unitsInStock: 0, variants: ['color']
  },
  {
    id: 'p13', slug: 'savage-mona-lisa',
    name: 'Savage Mona Lisa',
    description: 'Iconografía clásica bajo el prisma de la disrupción industrial.',
    price: 3100, size: '50x70cm',
    imageUrl: '/images/products/mona-lisa/color/savage-mona-lisa.webp',
    imageUrlColor: '/images/products/mona-lisa/color/savage-mona-lisa.webp',
    category: 'Arte Figurativo', tags: ['MONA LISA', 'SAVAGE', 'ART'],
    rarity: 'Epic', nodeId: 'NF-ML-01',
    featured: true, isBestSeller: false, salesCount: 0,
    shape: 'Vertical', theme: 'Organic',
    inStock: false, unitsInStock: 0, variants: ['color']
  },
  {
    id: 'p19', slug: 'pikachu-steampunk',
    name: 'Pikachu // Steampunk Mutation',
    description: 'Eléctrico, industrial y mecánico. La evolución final del icono de Kanto.',
    price: 2850, size: '60x60cm',
    imageUrl: '/images/products/pikachu-steampunk/color/pikachu-steampunk.webp',
    imageUrlColor: '/images/products/pikachu-steampunk/color/pikachu-steampunk.webp',
    category: 'Cultura Geek', tags: ['PIKACHU', 'STEAMPUNK', 'POKEMON'],
    rarity: 'Legendary', nodeId: 'NF-PK-STEAM',
    featured: false, isBestSeller: false, salesCount: 0,
    shape: 'Cuadrado', theme: 'Cyber',
    inStock: false, unitsInStock: 0, variants: ['color']
  },
  {
    id: 'p10', slug: 'wall-street-mcduck',
    name: 'Scrooge // Wall Street Protocol',
    description: 'Avaricia, poder y el distrito financiero. El alma del capital.',
    price: 3250, size: '50x70cm',
    imageUrl: '/images/products/wall-street-mcduck/color/wall-street-mcduck.webp',
    imageUrlColor: '/images/products/wall-street-mcduck/color/wall-street-mcduck.webp',
    category: 'Finanzas', tags: ['MCDUCK', 'WALL STREET', 'MONEY'],
    rarity: 'Epic', nodeId: 'NF-MCD-WS',
    featured: false, isBestSeller: false, salesCount: 0,
    shape: 'Vertical', theme: 'Dark',
    inStock: false, unitsInStock: 0, variants: ['color']
  },
  {
    id: 'p4', slug: 'napoleon-rebellion',
    name: 'Napoleon // Empire Rebellion',
    description: 'Liderazgo histórico bajo una estética disruptiva.',
    price: 3600, size: '60x80cm',
    imageUrl: '/images/products/napoleon-rebellion/color/napoleon_empire_rebellion_high_res.webp',
    imageUrlColor: '/images/products/napoleon-rebellion/color/napoleon_empire_rebellion_high_res.webp',
    category: 'Arte Figurativo', tags: ['NAPOLEON', 'POWER', 'HISTORY'],
    rarity: 'Legendary', nodeId: 'NF-NAP-01',
    featured: false, isBestSeller: false, salesCount: 0,
    shape: 'Vertical', theme: 'Urban',
    inStock: false, unitsInStock: 0, variants: ['color']
  },
  {
    id: 'p51', slug: 'money-mickey',
    name: 'Money Mickey // Cash Flow',
    description: 'Mickey Mouse en una composición de arte urbano centrada en el flujo de capital.',
    price: 2650, size: '50x70cm',
    imageUrl: '/images/products/money-mickey/color/money-mickey_high_res.jpg',
    imageUrlColor: '/images/products/money-mickey/color/money-mickey_high_res.jpg',
    category: 'Street Art', tags: ['MONEY', 'MICKEY', 'STREET ART'],
    rarity: 'Epic', nodeId: 'NF-MM-CASH',
    featured: true, isBestSeller: true, salesCount: 1250,
    shape: 'Vertical', theme: 'Urban',
    inStock: false, unitsInStock: 0, variants: ['color']
  },

  // ── CATÁLOGO (obras que puedes hacer, no en stock físico) ──
  {
    id: 'p-yoshi-ruby', slug: 'yoshi-ruby',
    name: 'Yoshi // Ruby Cosmic Series',
    description: 'La esencia de la aventura transformada en gemas cósmicas. Serie técnica con variaciones de alta fidelidad.',
    price: 185,
    imageUrl: '/images/products/yoshi-ruby/color/yoshi-ruby-cosmic.webp',
    imageUrlColor: '/images/products/yoshi-ruby/color/yoshi-ruby-cosmic.webp',
    category: 'Mario Steampunk', tags: ['YOSHI', 'NINTENDO', 'COSMIC', 'SERIES'],
    rarity: 'Zenith', nodeId: 'NF-YSH-COL',
    featured: true, isBestSeller: false, salesCount: 0,
    shape: 'Vertical', theme: 'Cyber', variants: ['color']
  },
  {
    id: 'p-pokemon-gb', slug: 'pokemon-gb',
    name: 'Pokémon GB // World Explorer Series',
    description: 'Trilogía de alta resolución que captura los ecosistemas clásicos de Kanto en estética 8-bit.',
    price: 185,
    imageUrl: '/images/products/pokemon-gb/color/pokemon-gb-desert.webp',
    imageUrlColor: '/images/products/pokemon-gb/color/pokemon-gb-desert.webp',
    category: 'Pokémon GB', tags: ['POKEMON', 'RETRO', 'SERIES', 'EXPEDITION'],
    rarity: 'Zenith', nodeId: 'NF-PKM-COL',
    featured: true, isBestSeller: true, salesCount: 1540,
    shape: 'Vertical', theme: 'Lustre', variants: ['color']
  },
  {
    id: 'p-capital-king', slug: 'capital-king',
    name: 'Capital Is King // Executive Protocols',
    description: 'La trilogía definitiva sobre el poder financiero. Del Oro Imperial a la Obsidiana Profunda.',
    price: 185,
    imageUrl: '/images/products/capital-king/color/capital-is-king-v1.webp',
    imageUrlColor: '/images/products/capital-king/color/capital-is-king-v1.webp',
    category: 'Finanzas', tags: ['CAPITAL', 'POWER', 'SERIES'],
    rarity: 'Zenith', nodeId: 'NF-CAP-COL',
    featured: true, isBestSeller: false, salesCount: 0,
    shape: 'Vertical', theme: 'Dark', variants: ['color'],
    arData: {
      enabled: true,
      targetIndex: 1,
      video: '/ar/assets/videos/scrooge.mp4',
      plane: { width: 1, height: 1.25 },
      crop: { repeat: "1 1", offset: "0 0" }
    }
  },
  {
    id: 'p-alice-geometric', slug: 'alice-geometric',
    name: 'Alice // Geometric Polygon Protocol',
    description: 'Megacolección de 9 piezas que explora la fragmentación poligonal del País de las Maravillas.',
    price: 185,
    imageUrl: '/images/products/alice-geometric/color/alice-geometric-v1.webp',
    imageUrlColor: '/images/products/alice-geometric/color/alice-geometric-v1.webp',
    category: 'Alice Protocol', tags: ['ALICE', 'POLYGON', 'GEOMETRIC', 'SERIES'],
    rarity: 'Zenith', nodeId: 'NF-ALC-GEO-COL',
    featured: true, isBestSeller: false, salesCount: 0,
    shape: 'Cuadrado', theme: 'Cyber', variants: ['color']
  },
  {
    id: 'p-matias-bath', slug: 'matias-bubble-bath',
    name: 'Matías // The Bubble Bath Collection',
    description: 'Serie técnica que captura la evolución del protocolo de higiene de Matías.',
    price: 185,
    imageUrl: '/images/products/matias-bubble-bath/color/matias-bubble-bath-v1.webp',
    imageUrlColor: '/images/products/matias-bubble-bath/color/matias-bubble-bath-v1.webp',
    category: 'Matías Pug', tags: ['MATIAS', 'PUG', 'DOG', 'BATH', 'ZENITH'],
    rarity: 'Zenith', nodeId: 'NF-MAT-COL',
    featured: true, isBestSeller: false, salesCount: 0,
    shape: 'Vertical', theme: 'Lustre', variants: ['color'],
    arData: {
      enabled: true,
      targetIndex: 0,
      video: '/ar/assets/videos/matias-final.mp4',
      plane: { width: 1, height: 1 },
      crop: { repeat: "1 1", offset: "0 0" }
    }
  },
  {
    id: 'p38', slug: 'courage-berserk',
    name: 'Courage // The Black Swordsman Series',
    description: 'Quinteto de piezas de alta fidelidad que documentan la lucha interna y externa del guerrero.',
    price: 185,
    imageUrl: '/images/products/courage-berserk/color/courage-berserk-v1.webp',
    imageUrlColor: '/images/products/courage-berserk/color/courage-berserk-v1.webp',
    category: 'Cultura Geek', tags: ['BERSERK', 'COURAGE', 'ANIME', 'SERIES'],
    rarity: 'Legendary', nodeId: 'NF-CRG-COL',
    featured: true, isBestSeller: true, salesCount: 342,
    shape: 'Vertical', theme: 'Dark', variants: ['color']
  },
  {
    id: 'p-lego-alice', slug: 'lego-alice',
    name: 'Lego Alice // Brick Protocol',
    description: 'Construcción modular de la realidad wonderland.',
    price: 185,
    imageUrl: '/images/products/lego-alice/color/lego-alice-v1.webp',
    imageUrlColor: '/images/products/lego-alice/color/lego-alice-v1.webp',
    category: 'Alice Protocol', tags: ['LEGO', 'ALICE', 'BRICK'],
    rarity: 'Zenith', nodeId: 'NF-LGO-ALC',
    featured: true, shape: 'Vertical', theme: 'Cyber', variants: ['color']
  },
  {
    id: 'p-alice-pixel', slug: 'alice-pixel',
    name: 'Alice Pixel // Genesis Protocol',
    description: 'El origen digital de la Reina de Corazones.',
    price: 185,
    imageUrl: '/images/products/alice-pixel/color/alice-pixel-cosmic.webp',
    imageUrlColor: '/images/products/alice-pixel/color/alice-pixel-cosmic.webp',
    category: 'Alice Protocol', tags: ['PIXEL', 'ALICE', '8-BIT'],
    rarity: 'Legendary', nodeId: 'NF-ALC-PXL',
    featured: true, shape: 'Vertical', theme: 'Cyber', variants: ['color']
  },
  {
    id: 'p-cyber-bunny', slug: 'cyber-bunny',
    name: 'Cyber Bunny // High Frequency',
    description: 'Protocolo de alta frecuencia en estética leporina.',
    price: 185,
    imageUrl: '/images/products/cyber-bunny/color/cyber_bunny_v1.webp',
    imageUrlColor: '/images/products/cyber-bunny/color/cyber_bunny_v1.webp',
    category: 'Cultura Geek', tags: ['BUNNY', 'CYBER', 'TECH'],
    rarity: 'Epic', nodeId: 'NF-CYB-BNY',
    featured: true, shape: 'Vertical', theme: 'Cyber', variants: ['color']
  },
  {
    id: 'p-charmander', slug: 'charmander-evolution',
    name: 'Charmander // Cyber Heritage',
    description: 'Evolución ígnea bajo protocolos de red.',
    price: 185,
    imageUrl: '/images/products/charmander-evolution/color/charmander-cyber.webp',
    imageUrlColor: '/images/products/charmander-evolution/color/charmander-cyber.webp',
    category: 'Pokémon GB', tags: ['CHARMANDER', 'POKEMON', 'FIRE'],
    rarity: 'Legendary', nodeId: 'NF-PKM-CHR',
    featured: true, shape: 'Vertical', theme: 'Lustre', variants: ['color']
  },
  {
    id: 'p-alice-awakening', slug: 'alice-awakening',
    name: 'Alice Awakening // Protocol Start',
    description: 'El despertar de la consciencia en el Jardín de las Rosas.',
    price: 185,
    imageUrl: '/images/products/alice-awakening/color/alice_awakening_protocol.webp',
    imageUrlColor: '/images/products/alice-awakening/color/alice_awakening_protocol.webp',
    category: 'Alice Protocol', tags: ['ALICE', 'AWAKENING', 'FLOWER'],
    rarity: 'Zenith', nodeId: 'NF-ALC-AWK',
    featured: true, shape: 'Vertical', theme: 'Organic', variants: ['color']
  },
  {
    id: 'p-alice-dreaming', slug: 'alice-dreaming',
    name: 'Alice Dreaming // Data Stream',
    description: 'Protocolo de inmersión en el subconsciente digital.',
    price: 185,
    imageUrl: '/images/products/alice-dreaming/color/alice_dreaming_data.webp',
    imageUrlColor: '/images/products/alice-dreaming/color/alice_dreaming_data.webp',
    category: 'Alice Protocol', tags: ['ALICE', 'DREAM', 'DATA'],
    rarity: 'Epic', nodeId: 'NF-ALC-DRM',
    featured: true, shape: 'Vertical', theme: 'Cyber', variants: ['color']
  },
  {
    id: 'p-alice-typography', slug: 'alice-typography',
    name: 'Alice // Typographic Studio',
    description: 'La arquitectura del lenguaje en el protocolo Wonderland.',
    price: 185,
    imageUrl: '/images/products/alice-typography/color/alice_typography_urban.webp',
    imageUrlColor: '/images/products/alice-typography/color/alice_typography_urban.webp',
    category: 'Alice Protocol', tags: ['ALICE', 'TYPO', 'URBAN'],
    rarity: 'Legendary', nodeId: 'NF-ALC-TYP',
    featured: true, shape: 'Vertical', theme: 'Urban', variants: ['color']
  },
  {
    id: 'p-chrono-rabbit', slug: 'chrono-rabbit',
    name: 'Chrono Rabbit // Zenith Flow',
    description: 'El guardián del tiempo en el núcleo NovaFrame.',
    price: 185,
    imageUrl: '/images/products/chrono-rabbit/color/chrono_rabbit_zenith.webp',
    imageUrlColor: '/images/products/chrono-rabbit/color/chrono_rabbit_zenith.webp',
    category: 'Cultura Geek', tags: ['RABBIT', 'TIME', 'CHRONO'],
    rarity: 'Zenith', nodeId: 'NF-CHR-RB',
    featured: true, shape: 'Vertical', theme: 'Cyber', variants: ['color']
  },
  {
    id: 'p-white-rabbit-lego', slug: 'white-rabbit-lego',
    name: 'White Rabbit // Lego Protocol',
    description: 'Instanciación modular del heraldo de Wonderland.',
    price: 185,
    imageUrl: '/images/products/white-rabbit-lego/color/white-rabbit-lego-v1.webp',
    imageUrlColor: '/images/products/white-rabbit-lego/color/white-rabbit-lego-v1.webp',
    category: 'Alice Protocol', tags: ['LEGO', 'RABBIT', 'WHITE'],
    rarity: 'Zenith', nodeId: 'NF-WRL-LGO',
    featured: true, shape: 'Vertical', theme: 'Lustre', variants: ['color']
  },
  {
    id: 'p-mario-steam', slug: 'mario-steampunk',
    name: 'Mario // Steampunk Revolution',
    description: 'El fontanero del Reino Champiñón bajo protocolos de ingeniería a vapor.',
    price: 185,
    imageUrl: '/images/products/mario-steampunk/paint-by-numbers/mario-pbn-v1.webp',
    imageUrlColor: '/images/products/mario-steampunk/paint-by-numbers/mario-pbn-v1.webp',
    category: 'Mario Steampunk', tags: ['MARIO', 'STEAMPUNK'],
    rarity: 'Legendary', nodeId: 'NF-MAR-STEAM',
    featured: true, shape: 'Vertical', theme: 'Cyber', variants: ['color']
  },
  {
    id: 'p-multiverse-series', slug: 'multiverse-series',
    name: 'The Multiverse Series // Protocol Evolution',
    description: 'Exploración técnica a través de 8 dimensiones paralelas de una misma obra maestra.',
    price: 185,
    imageUrl: '/images/products/multiverse-series/color/v1.webp',
    imageUrlColor: '/images/products/multiverse-series/color/v1.webp',
    category: 'Cultura Geek', tags: ['MULTIVERSE', 'DIMENSION', 'EVOLUTION', 'SERIES'],
    rarity: 'Legendary', nodeId: 'NF-MLT-COL',
    featured: false, isBestSeller: false, salesCount: 0,
    shape: 'Vertical', theme: 'Cyber', variants: ['color']
  }
];
