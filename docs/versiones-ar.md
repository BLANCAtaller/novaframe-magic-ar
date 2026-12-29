# Versiones del AR

| Fecha | Commit | Estado |
|---|---|---|
| 27-dic-2026 | `e509d5ccb1577db5a11c9fa4fbfc04e14987af7a` | **Versión buena.** Alicia Lego y Matías probados por Jesús en su celular, con los cuadros reales. |

Para volver a ella sin perder lo posterior: `git switch -c ar-buena e509d5c`.

## Dirección fija (preparada, sin publicar)
- **QR de los clientes:** `https://novaframe-magic-ar.vercel.app/magic/`. Es del proyecto `novaframe-magic-ar`, que no tiene nada publicado.
- **La tienda es otro proyecto** (`novaframe`, en `novaframe-one.vercel.app`) y no se toca. No publicar esta rama ahí: le faltan páginas que la tienda sí tiene.
- **Para publicar:** promover a producción la vista previa de esta rama, solo en el proyecto `novaframe-magic-ar`.
- **Cuidado con `main`:** un cambio ahí vuelve a publicar este proyecto con el código de `main`, que no tiene este AR.
