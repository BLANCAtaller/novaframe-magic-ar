# 🐶 Matías contra los gatos zombi

> Videojuego de torreta en vista cenital. Matías, un pug, defiende el centro
> del patio de oleadas de gatos zombi lanzándoles huesos.
>
> **Estado:** jugable y completo (v1) · **Ruta:** `/juego-matias`

---

## 1. Para qué existe este documento

Es el contexto completo del juego: qué es, cómo está hecho, cómo se equilibra
y qué falta. Si retomas el proyecto (tú o un agente) después de semanas, con
leer esto debería bastar para no tener que reconstruir las decisiones.

---

## 2. Dónde está el juego

| Dónde | Enlace / ruta | Para qué |
|---|---|---|
| **Artifact publicado** | https://claude.ai/artifact/XjR6cHKT6E5AcMedM2erXa | Jugar y compartir sin levantar nada. Es privado: solo lo abre quien tenga acceso. |
| **Página en NovaFrame** | `/juego-matias` | La versión integrada en el sitio Next.js. |

El artifact es un HTML autocontenido; la versión del repo es la **fuente
canónica**. Si cambias el juego, cambia el repo y vuelve a publicar el artifact
desde ahí.

### Correrlo en local

```bash
npm install --ignore-scripts   # los scripts nativos de `canvas` fallan y no hacen falta
npm run dev
# abre http://localhost:3000/juego-matias
```

---

## 3. Concepto

Vista cenital (plano planta). Matías está fijo abajo al centro. Los gatos zombi
entran por los cuatro bordes y van directos hacia él. Matías apunta y dispara
**solo**; el jugador puede tomar el control de la puntería moviendo el dedo o el
ratón, y si lo suelta 1.3 s la torreta vuelve a apuntar automáticamente al gato
más cercano.

La idea es que se pueda jugar con una mano, en el celular, y que también se
deje ver sin tocar nada.

---

## 4. Arquitectura

```
src/
├── app/juego-matias/page.js        Ruta. 'use client' + dynamic(ssr:false).
├── components/
│   ├── MatiasGame.jsx              Carcasa React: HUD, pantallas, teclado.
│   └── matias/engine.js            Motor: simulación y dibujo en canvas.
docs/JUEGO_MATIAS.md                Este documento.
```

**Por qué el motor está separado de React:** el bucle corre a 60 fps y toca
cientos de objetos por cuadro; pasar eso por el estado de React sería tirar
rendimiento a la basura. El motor es JS puro y solo avisa a React cuando cambia
algo que el HUD muestra (puntos, oleada, vidas, mejoras, fase). Además así el
mismo motor sirve para el artifact HTML, que no tiene React.

### Contrato del motor

```js
import { crearJuego } from './matias/engine';

const juego = crearJuego(canvas, {
  onEstado: ({ fase, puntos, oleada, vidas, efectos, record }) => { /* ... */ },
});

juego.empezar();         // nueva partida
juego.alternarPausa();   // pausa / reanuda
juego.pausar();          // pausa (idempotente)
juego.fase();            // 'inicio' | 'jugando' | 'pausa' | 'fin'
juego.destruir();        // cancela el rAF y quita los listeners
```

### Detalles técnicos que conviene no romper

- **`output: 'export'`.** El sitio es estático, así que la página del juego debe
  ser cliente puro. Por eso `'use client'` en `page.js` y `dynamic(..., { ssr: false })`.
  Un `dynamic` con `ssr: false` dentro de un Server Component **no compila**.
- **Escala por tamaño de pantalla (`ESC`).** Los personajes, las velocidades y
  los radios de colisión se multiplican por `ESC = clamp(min(W,H)/470, 0.95, 1.75)`.
  Sin esto, en un monitor grande Matías se ve diminuto y el patio queda vacío.
  Si tocas tamaños, acuérdate de escalar **también** las colisiones, no solo el
  dibujo.
- **Nada de `setPointerCapture` en el canvas.** Captura el puntero y los clics de
  los botones que están encima nunca llegan a su destino: el botón de "Empezar"
  deja de funcionar con ratón y con dedo. Ya pasó una vez.
- **El fondo se cachea** en un canvas aparte (`hierba`) y solo se regenera al
  redimensionar. Dibujar las matas de césped cada cuadro costaba demasiado.
- **Delta time.** Todo se mueve en px/segundo, no por cuadro, y `dt` está topado
  a 50 ms para que volver de una pestaña en segundo plano no teletransporte a
  los gatos encima de Matías.
- **`localStorage` tolerante a fallos.** El récord se lee y escribe dentro de
  `try/catch`: en modo privado o con el almacenamiento bloqueado simplemente no
  persiste, y el juego sigue funcionando.

---

## 5. Diseño del juego

### 5.1 Enemigos

| Gato | Radio | Vel. (px/s) | Vida base | Puntos | Aparece desde | Nota |
|---|---|---|---|---|---|---|
| Común | 16 | 46 | 3 | 10 | Oleada 1 | El de relleno |
| Veloz | 13 | 104 | 2 | 18 | Oleada 3 (45 %) | Te obliga a priorizar |
| Gordo | 25 | 26 | 11 | 32 | Oleada 6 (18 %) | Esponja; suelta botín al 26 % |
| **Jefe** | 40 | 24 | 68 | 150 | Cada 5 oleadas | Corona dorada, quita 2 vidas, siempre suelta botín |

La vida escala con la oleada: `hp = base × (1 + (oleada−1) × 0.16)`. El jefe usa
su propia curva, más suave: `1 + (oleada/5 − 1) × 0.5`.

### 5.2 Oleadas

- Gatos por oleada: `5 + round(oleada × 2.6)`
- Intervalo entre apariciones: `max(380, 1500 − oleada × 85)` ms
- La oleada siguiente empieza 2.6 s después de limpiar la anterior
- Cada 5 oleadas sale un jefe al final de la tanda

### 5.3 Matías

- 5 vidas (huesos en el HUD)
- Cadencia base 400 ms; con "Ráfaga" baja a 180 ms
- Hueso a 460 px/s, 1 de daño
- El giro de la torreta es suave (`dt × 14`), no instantáneo

### 5.4 Mejoras

| Botín | Efecto | Duración |
|---|---|---|
| 🍖 Croqueta | +1 vida (solo aparece si falta vida) | instantáneo |
| 🦴 Ráfaga | Cadencia ×2.2 | 9 s |
| 🔵 Triple | Dispara 3 huesos en abanico | 9 s |

Probabilidad de soltar botín: 7.5 % normal, 26 % gordo, 100 % jefe. Caducan a
los 11 s y parpadean los últimos 3.

### 5.5 Combos

Cada muerte sube el combo; se reinicia a los 2.2 s sin matar, o al recibir daño.
Multiplicador: `1 + floor(combo/5) × 0.5`. A partir de x1.5 se muestra en pantalla.

---

## 6. Controles

| Entrada | Acción |
|---|---|
| Dedo / ratón sobre el patio | Apuntar a mano (caduca a los 1.3 s) |
| *(nada)* | Torreta automática al gato más cercano |
| `Espacio` / `Enter` | Empezar o reanudar |
| `P` | Pausa |
| Pestaña en segundo plano | Pausa automática |

---

## 7. Verificación

El juego se probó con Playwright en headless:

- **Arranque:** la pantalla de inicio desaparece al pulsar el botón (esto
  destapó el bug de `setPointerCapture`).
- **Partida autónoma, sin tocar el ratón:** 90 puntos y oleada 2 a los 12 s;
  243 puntos, oleada 3 y 4 vidas a los 37 s. O sea: la torreta se defiende sola
  pero recibe daño, que es la curva que se buscaba.
- **Móvil (390×780):** sin scroll horizontal, HUD y botones legibles.
- **Consola:** sin errores.

Para repetirlo, levanta `npm run dev` y apunta un script de Playwright a
`/juego-matias`, o abre el HTML del artifact directamente.

---

## 8. Hoja de ruta

### Siguiente
- [ ] **Sonido.** Ladrido al disparar, maullido al morir, música de fondo. Debe
      arrancar desde un gesto del usuario (los navegadores bloquean el autoplay).
- [ ] **Tabla de récords local** con las 5 mejores partidas, no solo la mejor.
- [ ] **Pantalla de oleada superada** con un resumen corto en vez del aviso flotante.

### Más adelante
- [ ] **Más tipos de gato:** uno que escupe bolas de pelo a distancia, otro que
      se divide en dos al morir.
- [ ] **Mejoras permanentes** entre partidas (más vidas, más cadencia) compradas
      con los puntos acumulados.
- [ ] **Matías con movimiento limitado** izquierda/derecha, en vez de fijo.
- [ ] **Récords compartidos.** Requiere backend; Firestore ya está en el proyecto.

### Ideas sueltas
- Skins de Matías (con bufanda, con gorrito)
- Modo "patio infinito" sin oleadas, dificultad continua
- Compartir el resultado como imagen

---

## 9. Problemas conocidos del repo (no del juego)

Estos ya existían y se arreglaron o se documentaron al montar el juego:

- **Tailwind v4 codifica entidades HTML** (`&#x27;`, `&amp;`) dentro de los
  `url()` que genera a partir de clases arbitrarias tipo `bg-[url('https://...')]`
  encontradas en el JSX. El `css-loader` de webpack lo interpreta como una ruta
  de módulo y rompe el build con `Can't resolve './&'`. Se arregló con el plugin
  `postcss-decode-urls.cjs`, y además se pasaron esas clases a estilos inline.
  **No vuelvas a meter `bg-[url('https://...')]` con URLs externas.**
- **El build estático completo falla** en `/admin/orders` y `/deployment-hub`
  porque Firebase necesita credenciales que no están en el entorno de build.
  Es ajeno al juego; `npm run dev` funciona.
- **`node_modules/next/dist/docs/`** no existe en esta versión de Next.js, aunque
  `AGENTS.md` dice que se lea antes de escribir código. No hay guía empaquetada.
- **`npm install` a secas falla** compilando el paquete nativo `canvas`. Usa
  `npm install --ignore-scripts`.
