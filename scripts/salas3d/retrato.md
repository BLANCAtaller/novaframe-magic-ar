# Agregar un cuarto o rehacer su foto

1. Modelar el cuarto en `areas.py` y agregarlo a `ROOMS`. Vista rápida: `python ver.py <cuarto> vista.png`.
2. Calcular su luz: `python hornear.py <cuarto> <carpeta> 96 1024` (20 a 35 minutos) y `python empacar.py <carpeta> ../../public/salas3d <cuarto>`.
3. En `src/components/sala/`: `EXTRAS` en `salaHorneada.js` (muebles que la cámara no atraviesa y lámparas que cuelgan), la ficha en `rooms.js` y el nombre del asiento en `Decorar.jsx`.
4. Foto de la vista en 2D, con el mismo motor de la tienda:

```
cd scripts/salas3d/retrato
npx esbuild entrada.js --bundle --outfile=b.js
node retrato.js <cuarto> giro vista     # seis lados, para revisar
node retrato.js <cuarto> foto foto.png  # de frente
```

La foto se guarda en `public/images/environments/` a 1024 x 1024, en webp.

## Escala

La cámara está a 11.16 ÷ (px por cm) metros de la pared, a 135 cm del piso, y el horizonte queda en y = 480.
Con 2.6 px/cm, el centro del cuadro (a 150 cm del piso) queda en y = 480 - 15 x 2.6 = 441.
Si se cambia la escala, cambiar `pxPerCm` y `center` en `rooms.js`.
