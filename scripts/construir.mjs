// Construye el sitio. En la dirección pública deja solo la cámara y las piezas públicas.
//
// Lo privado se incluye únicamente en una vista previa de Vercel o en una computadora. Si no se sabe
// dónde está corriendo, se construye la versión pública: equivocarse hacia ese lado no expone nada.
// Para probar aquí la pública: SOLO_PUBLICAS=1 node scripts/construir.mjs
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const { VERCEL_ENV, CI, VERCEL, SOLO_PUBLICAS } = process.env;
const isPrivate = !SOLO_PUBLICAS && (VERCEL_ENV === "preview" || (!CI && !VERCEL));
const root = resolve(import.meta.dirname, "..");

function build(folder, env = {}) {
  const { status } = spawnSync(process.execPath, [join(root, "node_modules/next/dist/bin/next"), "build"], {
    cwd: folder, stdio: "inherit", env: { ...process.env, ...env },
  });
  if (status !== 0) process.exit(status ?? 1);
}

if (isPrivate) {
  build(root);
  process.exit(0);
}

// Se trabaja en una copia, dentro del proyecto para que encuentre sus dependencias: así las páginas de
// la tienda vieja ni se construyen, y los archivos originales no se tocan.
const { PRIVATE_IDS } = await import("../src/config/private-pieces.js");
const copy = mkdtempSync(join(root, ".camara-"));
try {
  for (const name of ["src", "next.config.mjs", "package.json", "postcss.config.mjs", "jsconfig.json"]) {
    if (existsSync(join(root, name))) cpSync(join(root, name), join(copy, name), { recursive: true });
  }
  for (const name of readdirSync(join(copy, "src/app"))) {
    if (!["magic", "globals.css"].includes(name)) rmSync(join(copy, "src/app", name), { recursive: true });
  }
  cpSync(join(root, "scripts/camara/layout.js"), join(copy, "src/app/layout.js"));
  // Aunque no se usen, las animaciones privadas quedarían escritas en el código: aquí ni siquiera están.
  writeFileSync(join(copy, "src/config/private-pieces.js"), "export const privatePieces = () => [];\nexport const privateCollections = () => [];\n");
  rmSync(join(copy, "src/lib/magic/taller/aprobadas-bazar.js"));
  // Solo lo que la cámara usa: las obras públicas, el detector de personas y el icono.
  const hidden = [...PRIVATE_IDS, "assets", "index.html", "nocturno-whistler"];
  for (const name of readdirSync(join(root, "public/ar"))) {
    if (!hidden.includes(name)) cpSync(join(root, "public/ar", name), join(copy, "public/ar", name), { recursive: true });
  }
  for (const name of ["favicon.ico", "favicon.svg"]) cpSync(join(root, "public", name), join(copy, "public", name));
  symlinkSync(join(root, "node_modules"), join(copy, "node_modules"));

  build(copy, { NEXT_PUBLIC_SOLO_PUBLICAS: "1" });

  const out = join(root, "out");
  rmSync(out, { recursive: true, force: true });
  renameSync(join(copy, "out"), out);
} finally {
  rmSync(copy, { recursive: true, force: true });
}
