"""python ver.py <sala> <salida.png> [muestras] [capas]: retrata el cuarto hacia sus cuatro lados, sin hornear."""
import sys, time; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from base import *; import areas
from PIL import Image
rid, out = sys.argv[1], sys.argv[2]; spp = int(sys.argv[3]) if len(sys.argv) > 3 else 40; layer = sys.argv[4] if len(sys.argv) > 4 else None
t = time.time(); reset(); areas.ROOMS[rid](); only(layer)
print('MODELO', round(time.time() - t, 1), 's', sum(len(o.data.polygons) for o in STATIC + SHELL), 'caras')
shots = [((-1.2, -5.2, 1.5), (0, 0, 1.15)), ((2.2, -4.6, 1.5), (-3.2, -2.4, 1.2)), ((-1.6, -.9, 1.5), (.6, -6.4, 1.1)), ((-2.6, -4.6, 1.5), (3.2, -2.4, 1.1))]
sheet = Image.new('RGB', (1560, 1040))
for i, (at, to) in enumerate(shots):
    preview(out, at, to, fov=52, res=(780, 520), spp=spp, exposure=-.6); sheet.paste(Image.open(out).convert('RGB'), (i % 2 * 780, i // 2 * 520))
sheet.save(out.replace('.png', '.jpg'), quality=90); print('LISTO', round(time.time() - t, 1))
