"""python empacar.py <carpeta horneada> <public/salas3d>: limpia el ruido de la luz y arma los archivos de la web."""
import sys, json, gzip, os, shutil
import numpy as np, bpy
from PIL import Image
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


def save(a, path, q):
    """Luz de alto rango en 8 bits: se divide entre su tope y se guarda con curva sRGB. Devuelve el tope."""
    top = float(np.percentile(a.max(-1), 99.7)); t = np.clip(a / top, 0, 1)
    s = np.where(t <= .0031308, t * 12.92, 1.055 * np.maximum(t, 1e-9) ** (1 / 2.4) - .055) * 255
    s = s + np.random.default_rng(1).uniform(-.5, .5, s.shape)   # sin esto, los degradados del muro salen en franjas
    Image.fromarray(np.round(s).clip(0, 255).astype('uint8')).save(path, quality=q, method=6); return round(top, 4)


for rid in ('sala', 'recamara', 'oficina'):
    if not os.path.exists(f'{src}/{rid}-geo.json') or (len(sys.argv) > 3 and rid not in sys.argv[3:]): continue
    geo = json.load(open(f'{src}/{rid}-geo.json')); geo['light'] = {}
    for name in ('muebles', 'cuarto'):
        a = denoise(np.load(f'{src}/{rid}-{name}.npy'), f'{rid}-{name}')
        geo['light'][name] = save(a, f'{out}/{rid}-{name}.webp', 88)
    geo['light']['reflejo'] = save(np.load(f'{src}/{rid}-pano.npy'), f'{out}/{rid}-reflejo.webp', 80)
    head = json.dumps(geo, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
    blob = len(head).to_bytes(4, 'little') + head + open(f'{src}/{rid}.bin', 'rb').read()
    open(f'{out}/{rid}.bin', 'wb').write(gzip.compress(blob, 9, mtime=0))

for t in ('weave', 'knit', 'rug', 'pile', 'leather', 'wood', 'planks', 'plaster', 'floor', 'concrete'): shutil.copy(f'{src}/{t}.webp', f'{out}/t-{t}.webp')
for v in ('jardin', 'ciudad'): shutil.copy(f'{src}/v-{v}.webp', f'{out}/v-{v}.webp')
print({f: os.path.getsize(f'{out}/{f}') // 1024 for f in sorted(os.listdir(out))})
