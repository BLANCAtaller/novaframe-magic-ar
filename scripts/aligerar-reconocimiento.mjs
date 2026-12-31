// Aprieta el archivo que compila MindAR para que la cámara abra más rápido.
// Uso: node scripts/aligerar-reconocimiento.mjs entrada.mind public/ar/<id>/puntos.mind
import { readFileSync, writeFileSync } from "node:fs";
import { decode, encode } from "@msgpack/msgpack";
import { packPoints } from "../src/lib/magic/packed-points.js";

const [input, output] = process.argv.slice(2);
const { v, dataList } = decode(readFileSync(input));
if (dataList.length !== 1) throw new Error(`${input} trae ${dataList.length} cuadros; se compila uno por archivo`);
const [{ targetImage, matchingData }] = dataList;
writeFileSync(output, encode({
  v,
  dataList: [{
    targetImage: { width: targetImage.width, height: targetImage.height },
    matchingData: matchingData.map(({ scale, maximaPoints, minimaPoints }) => ({
      scale, maximaPoints: packPoints(maximaPoints), minimaPoints: packPoints(minimaPoints),
    })),
  }],
}));
