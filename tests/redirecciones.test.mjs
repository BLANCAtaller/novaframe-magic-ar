import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Vercel distingue /magic de /magic/: en la vista previa del 29-dic la segunda daba 404.
test('cada dirección vieja redirige con y sin diagonal final', () => {
  const { redirects } = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url)));
  const fuentes = new Set(redirects.map((r) => r.source));
  assert.ok(fuentes.has('/magic/'));
  for (const f of fuentes) assert.ok(fuentes.has(f.endsWith('/') ? f.slice(0, -1) : `${f}/`), f);
});
