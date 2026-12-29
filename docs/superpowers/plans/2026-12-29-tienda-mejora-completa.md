# Mejora completa de la tienda

**Pedido de Jesus (28-dic-2026):** mejorar, no rehacer: le encanta la página actual. Animaciones, diseño, funcionalidad, objetos e imágenes; vista previa del arte con el 3D que ya existe; elegir entre las piezas; una pestaña de realidad aumentada; compra de inicio a fin; teléfono, tablet y computadora. Ciclo continuo hasta que diga alto. Nada se publica sin su sí.

## Reglas
- Identidad que se conserva: negro, logo del cubo, luz neón cian `#00ffff` y magenta `#ff00ff`, glitch, titulares enormes en negritas ("EL ARTE ES MUTACIÓN").
- El arte manda: la luz de cada pantalla sale del color de la obra (`piece.accent`). Un solo gesto llamativo por pantalla.
- Tono espacial solo en titulares. Botones, precios, pasos y errores en español claro: "Agregar al carrito", nunca "SINTETIZAR". Nada de texto decorativo tipo `SYS_01 //`.
- Texto normal ≥ 16 px, secundario ≥ 14 px; contraste AA; toque ≥ 44 px; foco visible; `prefers-reduced-motion` respetado; sin scroll horizontal de 360 a 1920 px.
- Prohibido inventar: ventas, clientes, testimonios, calificaciones, plazos, garantías, materiales, urgencia. Solo `store.js`, `catalog.js` y lo que ya se ve en la obra.
- Precios solo con `priceOf()`. Nunca costos ni márgenes en el repo.
- Todo texto visible en español e inglés con `useT()`: `t('Español', 'English')`.
- Comentarios en español que digan el porqué. No borrar archivos viejos: dejar de usarlos.
- Piezas con derechos (Alicia, Mickey, etc.) solo en persona: no aparecen en la web ni como ejemplo de AR (Jesus, 28-dic-2026).
- No tocar la experiencia `/magic/`: es la versión probada en teléfono por Jesus.

## Rutas
| Ruta | Qué es |
|---|---|
| `/` | Inicio |
| `/obras/` | Todas las piezas |
| `/obra/[slug]/` | Ficha, medida, vista en tu espacio, comprar |
| `/arma-tu-pared/` | Elegir varias piezas y verlas juntas a escala |
| `/realidad-aumentada/` | Pestaña AR: demostración y cómo probarla |
| `/tu-foto/` | Foto propia por medida |
| `/carrito/` | Carrito, datos y WhatsApp |
| `/support/` | Ayuda |
| viejas | `/stock` `/marketplace` `/top-deployments` → `/obras/`; `/deployment-hub` → `/carrito/`; `/laboratorio` → `/tu-foto/`; `/laboratorio/configurar?slug=` → `/obra/slug/`; `/ar-viewer` → `/realidad-aumentada/` |

## Piezas de código compartidas (listas)
`src/config/store.js`, `src/data/catalog.js`, `src/lib/cart.js`, `src/lib/orders.js`, `src/contexts/CartContext.jsx` (`useCart()`), `useT()` en `LanguageContext.jsx`.

## Tareas (dueño único por archivo)
- [ ] A Inicio: `src/app/page.js`, `src/components/home/*`
- [ ] B Ficha, sala 3D y arma tu pared: `src/app/obra`, `src/app/arma-tu-pared`, `src/components/obra/*`, `src/components/sala/*`
- [ ] C Obras, tarjeta y tu foto: `src/app/obras`, `src/app/tu-foto`, `src/components/obras/*`
- [ ] D Carrito y pedido: `src/app/carrito`, `src/components/carrito/*`
- [ ] E Marco del sitio y AR: Navbar, Footer, WhatsAppFAB, layout, globals.css, sitemap, robots, 404, support, `src/app/realidad-aumentada`, rutas viejas
- [ ] F Revisión: navegador en 3 tamaños, código, accesibilidad, peso
- [ ] Ciclos siguientes: ver `docs/bitacora-tienda.md`

## Por confirmar con Jesus
Entrega; que "Tu foto" use la lista de precios por medida.
