"""python empacar.py <carpeta horneada> <public/salas3d> [salas]: limpia el ruido de la luz y arma los archivos de la web."""
import sys, json, gzip, os, shutil
import numpy as np, bpy
from PIL import Image, ImageDraw
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True)


def denoise(a, tag):
    """El mismo limpiador que usa Blender en sus renders: se fotografía el mapa de frente, pixel por pixel, con una muestra."""
    h, w = a.shape[:2]; bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
    img = bpy.data.images.new(tag, w, h, float_buffer=True, alpha=False); img.colorspace_settings.name = 'Non-Color'
    img.pixels.foreach_set(np.dstack([a[::-1], np.ones((h, w), 'f')]).astype('f').ravel()); img.update()
    bpy.ops.mesh.primitive_plane_add(size=1); m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    t, e, o = (nt.nodes.new('ShaderNode' + n) for n in ('TexImage', 'Emission', 'OutputMaterial')); t.image = img; t.interpolation = 'Closest'
    nt.links.new(t.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], o.inputs[0]); bpy.context.object.data.materials.append(m)
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 1; k = bpy.data.objects.new('c', c); k.location.z = 1; s.collection.objects.link(k); s.camera = k
    s.render.engine = 'CYCLES'; s.cycles.samples = 1; s.cycles.pixel_filter_type = 'BOX'; s.cycles.use_denoising = True; s.cycles.denoising_input_passes = 'RGB'
    s.render.resolution_x, s.render.resolution_y = w, h; s.view_settings.view_transform = 'Raw'
    s.render.image_settings.file_format = 'OPEN_EXR'; s.render.filepath = f'{src}/{tag}-out.exr'; bpy.ops.render.render(write_still=True)
    r = bpy.data.images.load(s.render.filepath, check_existing=False); r.colorspace_settings.name = 'Non-Color'
    b = np.empty(w * h * 4, 'f'); r.pixels.foreach_get(b); b = b.reshape(h, w, 4)[::-1, :, :3]
    print('LIMPIO', tag, 'brillo antes y después', round(float(a.mean()), 3), round(float(b.mean()), 3)); return b


def fill(layers):
    """Donde un mueble tapa el muro la luz es cero, y al suavizar la imagen ese negro se asoma como una raya junto a
    molduras y patas. Se rellena con la luz de al lado; los puntos que quedan tapados de todos modos no se ven."""
    dark = np.pad(sum(a.sum(-1) for a in layers) < .06, 1)
    hidden = dark[1:-1, 1:-1] | dark[:-2, 1:-1] | dark[2:, 1:-1] | dark[1:-1, :-2] | dark[1:-1, 2:]   # y el punto de la orilla, medio tapado
    layers = [a.copy() for a in layers]
    for _ in range(14):
        ok = np.pad(~hidden, 1); n = np.zeros(hidden.shape, 'f'); add = [np.zeros_like(a) for a in layers]
        for dy, dx in ((0, 1), (2, 1), (1, 0), (1, 2)):
            cut = (slice(dy, dy + hidden.shape[0]), slice(dx, dx + hidden.shape[1])); w = ok[cut]; n += w
            for k, a in enumerate(layers): add[k] += np.pad(a, ((1, 1), (1, 1), (0, 0)))[cut] * w[..., None]
        new = hidden & (n > 0)
        for a, b in zip(layers, add): a[new] = b[new] / n[new][:, None]
        hidden &= ~new
    return layers


def calm(a):
    """Chispas sueltas (sol que rebota en algo pequeño): ningún punto brilla mucho más que la mitad de sus vecinos.
    Sin esto, el limpiador las toma por textura y deja manchas de arena en muros y puertas."""
    around = np.stack([np.roll(a, (y, x), (0, 1)) for y in (-1, 0, 1) for x in (-1, 0, 1)]); mid = np.median(around, 0)
    return np.minimum(a, mid * 1.25 + .01)


def spots(geo, blob, side, want):
    """Los puntos del mapa que ocupan los triángulos que cumplan `want(grupo, triángulos)`."""
    im = Image.new('L', (side, side)); draw = ImageDraw.Draw(im)
    for g in geo['groups']:
        uv = np.frombuffer(blob, '<u2', g['verts'] * 2, g['uvB']).reshape(-1, 2) / 65535
        tri = (uv[np.frombuffer(blob, '<u4' if g['verts'] > 65535 else '<u2', g['index'], g['idx'])] * side).reshape(-1, 3, 2)
        for t in tri[want(g, tri)]: draw.polygon([(x, side - y) for x, y in t], fill=255, outline=255)
    return np.asarray(im) > 0


def slim(name):
    """Cantos más angostos que un punto y medio del mapa."""
    def want(g, t):
        e = t - np.roll(t, 1, 1); area = np.abs(e[:, 0, 0] * e[:, 1, 1] - e[:, 0, 1] * e[:, 1, 0]); long = np.sqrt((e ** 2).sum(-1)).max(1)
        return (area / np.maximum(long, 1e-6) < 2) & (long > 3) & (g['map'] == name)
    return want


# Zoclos, marcos, puertas, remate del techo y tableros de la pared: superficies parejas donde cualquier grano o raya se nota
LISAS = ('moldura', 'techo', 'muro2', 'cocina')


def close(a, where, n=2):
    """En esos cantos el cálculo cae a medias dentro de la pieza y sale una raya negra cortada: toman la luz de junto."""
    def pick(x, f):
        for ax in (0, 1): x = f(np.stack([np.roll(x, d, ax) for d in range(-n, n + 1)]), 0)
        return x
    b = a.copy(); b[where] = np.maximum(a, pick(pick(a, np.max), np.min) * .85)[where]; return b


def smooth(a, r=4, eps=.03, only=None):
    """Lo que el limpiador dejó con grano se alisa donde la luz casi no cambia; las sombras marcadas quedan igual (filtro guiado).
    `only`: promedia nada más entre esos puntos, para que una pieza oscura de junto en el mapa no manche la orilla."""
    def box(x):
        for ax in (0, 1):
            c = np.cumsum(np.pad(x, [(r + 1, r) if k == ax else (0, 0) for k in range(x.ndim)], mode='edge'), ax, dtype='d')
            n = x.shape[ax]; x = (np.take(c, range(2 * r + 1, n + 2 * r + 1), ax) - np.take(c, range(n), ax)) / (2 * r + 1)
        return x
    if only is not None:
        plain, w = box, only[..., None].astype('d'); n = np.maximum(plain(w), 1e-6); box = lambda x: plain(x * w) / n
    l = np.log(np.maximum(a, 0) + .02); mid = box(l); var = np.maximum(box(l * l) - mid * mid, 0); k = var / (var + eps)
    return np.maximum(np.exp(box(k) * l + box(mid * (1 - k))) - .02, 0).astype('f')


def save(a, path, q):
    """Luz de alto rango en 8 bits: se divide entre su tope y se guarda con curva sRGB. Devuelve el tope."""
    peak = a.max(-1); top = float(np.percentile(peak[peak > 0], 99.8)); t = np.maximum(a, 0) / top
    t = t / np.maximum(t.max(-1, keepdims=True), 1)   # recortar los tres colores por igual: si no, junto a las lámparas sale verde
    s = np.where(t <= .0031308, t * 12.92, 1.055 * np.maximum(t, 1e-9) ** (1 / 2.4) - .055) * 255
    s = s + np.random.default_rng(1).uniform(-.5, .5, s.shape)   # sin esto, los degradados del muro salen en franjas
    Image.fromarray(np.round(s).clip(0, 255).astype('uint8')).save(path, quality=q, method=6); return round(top, 4)


for rid in ('sala', 'recamara', 'oficina', 'comedor', 'cafe'):
    if not os.path.exists(f'{src}/{rid}-geo.json') or (len(sys.argv) > 3 and rid not in sys.argv[3:]): continue
    geo = json.load(open(f'{src}/{rid}-geo.json')); geo['light'] = {}
    LAYERS = ('dia', 'focos', 'led', 'led2')
    full = {name: dict(zip(LAYERS, fill([np.load(f'{src}/{rid}-{name}-{layer}.npy') for layer in LAYERS]))) for name in ('muebles', 'cuarto')}
    blob = open(f'{src}/{rid}.bin', 'rb').read(); curtain = spots(geo, blob, full['muebles']['dia'].shape[0], lambda g, t: np.full(len(t), g['mat'] == 'cortina'))
    flat = spots(geo, blob, full['muebles']['dia'].shape[0], lambda g, t: np.full(len(t), g['map'] == 'muebles' and g['mat'] in LISAS))
    for name, maps in full.items():
        where = spots(geo, blob, maps['dia'].shape[0], slim(name))
        for layer in LAYERS:
            maps[layer] = close(maps[layer], where)
            if name == 'muebles': maps[layer] = close(maps[layer], flat, 3)
    for layer in LAYERS:
        for name in full:
            a = smooth(denoise(calm(full[name][layer]), f'{rid}-{name}-{layer}'))
            if name == 'muebles': a[flat] = smooth(a, 6, .6, flat)[flat]   # piezas lisas y claras: ahí el grano se nota mucho
            if name == 'muebles' and curtain.any():
                # La tela deja pasar luz: sin esto, los pliegues de espaldas a la ventana salen negros
                a[curtain] = smooth(a, 8, .5)[curtain] * .75 + a[curtain].mean(0) * .4
            geo['light'][f'{name}-{layer}'] = save(a, f'{out}/{rid}-{name}-{layer}.webp', 86 if name == 'muebles' else 94)
        geo['light'][f'reflejo-{layer}'] = save(np.load(f'{src}/{rid}-pano-{layer}.npy'), f'{out}/{rid}-reflejo-{layer}.webp', 80)
    head = json.dumps(geo, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
    blob = len(head).to_bytes(4, 'little') + head + open(f'{src}/{rid}.bin', 'rb').read()
    open(f'{out}/{rid}.bin', 'wb').write(gzip.compress(blob, 9, mtime=0))

for t in ('weave', 'knit', 'rug', 'pile', 'leather', 'wood', 'planks', 'plaster', 'floor', 'concrete', 'stucco', 'bricks', 'bricks2', 'slats'): shutil.copy(f'{src}/{t}.webp', f'{out}/t-{t}.webp')
for v in ('jardin', 'ciudad'):
    for h in ('dia', 'tarde', 'noche'): shutil.copy(f'{src}/v-{v}-{h}.webp', f'{out}/v-{v}-{h}.webp')
print({f: os.path.getsize(f'{out}/{f}') // 1024 for f in sorted(os.listdir(out))})
