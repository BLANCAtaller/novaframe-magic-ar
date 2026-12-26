# Mensaje para empezar la conversación nueva

Copia todo lo que está debajo de la línea.

---

Vas a continuar mi videojuego "Villa Pug: El Hechizo del Estambre Púrpura". Ya existe y funciona; no empieces de cero. La tarea es unir el modo historia con los mundos abiertos en un solo viaje, según un plan que ya aprobé.

Trabaja en el repositorio BLANCAtaller/novaframe-magic-ar, en la rama claude/matias-pug-tower-defense-7c305e. Si no estás en ella, cámbiate antes de leer nada. Lee en este orden:
1. docs/PLAN_VIAJE_UNICO.md: el plan aprobado, las etapas y los riesgos.
2. docs/JUEGO_MATIAS.md: cómo funciona todo el juego y cómo se prueba.
3. docs/HISTORIA_CAPITULO_1.md: mi cuento. Puedes ampliarlo, no contradecirlo.

El plan ya está aprobado: empieza con las etapas 1 y 2 sin volver a pedirme permiso. Al terminar la etapa 2, actualiza mi link y detente para que yo la juegue.

Reglas:
- Haz commit y push solo en esa rama. El pull request #1 ya existe; no abras otro.
- Mi juego está en https://claude.ai/artifact/XjR6cHKT6E5AcMedM2erXa. Actualiza siempre ese mismo artifact (slug f8de3f8d-abd3-4a4d-a22d-d693a2b7aba9) y no crees otro. Se sube artifact/villa-pug.html como index.html. Conserva los demás archivos que ya tiene, como los videos.
- No pierdas partidas guardadas. Ya terminé el juego: debo conservar nivel, ropa, galletas y videos, y poder empezar el viaje nuevo.
- Mis ilustraciones y mi video son míos y se quedan. El arte nuevo se hace con código, sin descargar modelos ni cambiar de motor (three.js y DOM, sin three/addons).
- Mantén la regla del combate (quieto dispara, en movimiento no) y el modo de dos jugadores en el mismo teléfono.
- Debe verse bien en celular vertical y acostado, tablet y computadora.
- No alargues la historia con misiones de relleno: usa las que ya existen.
- Las simulaciones y los datos van separados del dibujo, como ya está el proyecto.
- npm install falla; usa npm install --ignore-scripts. El error de Firebase en /deployment-hub y /admin/orders no es del juego; no lo toques.
- Háblame en español de México, con palabras sencillas. Prueba todo antes de decirme que funciona y dime claro qué no pudiste comprobar.
