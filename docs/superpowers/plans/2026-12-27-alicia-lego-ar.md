# Alicia Lego AR: plan de implementación

**Goal:** `/magic/alice-lego/` funciona de punta a punta en un teléfono.
**Architecture:** la interfaz (React) no sabe de Three.js; el motor (`magic-engine`) no sabe de React; las reglas puras van aparte para probarlas con `node --test`.
**Spec:** `docs/superpowers/specs/2026-12-27-alicia-lego-ar-design.md`

## Global Constraints
- Node 26.x, Next 15, `output: 'export'`.
- Comentarios en español que expliquen el porqué.

## Review Focus
- Permiso de cámara negado: dice cómo activarlo y deja reintentar.
- Cerrar mientras carga: la cámara se apaga.
- Girar el teléfono durante el permiso: no falla.
- Volver de otra app: la cámara y el video siguen.
- Navegador interno de Instagram/Facebook sin cámara: pide abrir Safari o Chrome.

## Tareas
- [x] 1. Build en Node 26.
- [x] 2. `src/lib/magic/magic-rules.js`: `describeCameraError(error) -> {title, help}` y `isRevealing({time, duration}) -> boolean`. Prueba: `tests/magic-rules.test.mjs`.
- [x] 3. Video con arranque rápido: `public/ar/alice-lego/animacion.mp4`.
- [x] 4. `src/lib/magic/magic-engine.js`: `createMagicEngine({container, video, config, onFound, onLost, onCameraEnded}) -> {start(), dispose()}`.
- [x] 5. `src/components/MagicScanner.jsx`: entrada, búsqueda, controles y errores.
- [x] 6. Portal `/ar-viewer` y generador de QR apuntan a la experiencia que funciona.
- [x] 7. Prueba en Chromium con cámara simulada, revisión y despliegue de vista previa.
- [ ] 8. Prueba con el cuadro impreso en un teléfono real (iPhone y Android): la cámara simulada no cubre reflejos, enfoque ni rendimiento.
