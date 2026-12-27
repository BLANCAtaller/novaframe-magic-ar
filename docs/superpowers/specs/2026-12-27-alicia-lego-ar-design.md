# Alicia Lego en realidad aumentada: diseño

**Para qué:** que Jesús (y después un cliente) abra un enlace o QR en su teléfono, apunte al cuadro impreso y lo vea cobrar vida, sin instalar nada.

## Qué se ve
1. **Entrada:** la obra a pantalla completa, una frase y un botón, "Abrir cámara". El toque es necesario: iOS solo permite cámara, video y sonido después de una acción de la persona.
2. **Búsqueda:** silueta tenue del cuadro para encuadrar. A los 10 s sin reconocerlo, consejos concretos.
3. **El momento:** la animación se arma ladrillo por ladrillo, en 3D, sobre el cuadro real. Al terminar, los ladrillos se retiran, se ve la impresión y vuelve a empezar. Esto también oculta el salto del bucle.
4. **Controles:** sonido y cerrar.
5. **Errores:** cada causa (permiso negado, sin cámara, cámara ocupada, navegador sin soporte) dice qué hacer.

## Enfoques considerados
| Enfoque | Ventaja | Por qué sí o no |
|---|---|---|
| **MindAR + Three.js, corregido** | Ya reconoce el cuadro; funciona en iPhone y Android | **Elegido** |
| WebXR | Coloca objetos en el espacio | Safari de iPhone no lo soporta |
| Servicio de pago (8th Wall o similar) | Seguimiento más estable | Costo mensual; no hace falta para validar un cuadro |

## Límites
- Solo Alicia Lego v1 (la azul, la que coincide con `alice.mind` y con la animación).
- No se tocan proyectos de Vercel, Villa Pug ni el catálogo.
- La cámara se procesa en el teléfono; no se envía ni se guarda.

## Ampliación: un QR para todos los cuadros
- **Un solo enlace, `/magic/`**, reconoce todas las piezas de `src/config/magic-registry.js` y anima hasta 3 a la vez.
- **La medida no va en el QR.** `print-detector.js` compara la cámara con la obra completa y encuentra dónde acaba la impresión. Si un reflejo o el encuadre no dejan ver las orillas, no adivina: usa la medida habitual y vuelve a medir.
- **La misma comparación confirma la pieza**, porque MindAR confunde a Alicia con el Conejo Blanco Lego.
- **Matías no tiene video:** su animación se dibuja desde la imagen (`bath-effect.js`). Si llega un video, basta cambiar su `effect`.
- **Límites conocidos:** se supone un recorte centrado de menos de 45 %; el botón de sonido vale para todas las piezas a la vez.
