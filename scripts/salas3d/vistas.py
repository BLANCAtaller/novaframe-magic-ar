"""python vistas.py <carpeta> <jardin|ciudad> <dia|noche>: lo que se ve por la ventana, en media vuelta.

Se modela y se retrata aquí mismo: no hay fotos de terceros. La imagen abarca 180° a lo ancho y
de -35° a 45° de alto; en la web se pega por dentro de media esfera, así cambia al caminar.
"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import numpy as np
from PIL import Image
from base import *

out, which, hour = sys.argv[1:4]
W = int(sys.argv[4]) if len(sys.argv) > 4 else 2048
night = hour == 'noche'
rnd = random.Random(3); rng = np.random.default_rng(3)
s = reset(); s.view_settings.view_transform = 'Standard'


def material(name, color, rough=.8, trans=0, noise_scale=None, dark=.5, emit=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*lin(color), 1); b.inputs['Roughness'].default_value = rough
    if emit: b.inputs['Emission Color'].default_value = (*lin(color), 1); b.inputs['Emission Strength'].default_value = emit
    if noise_scale:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = noise_scale; n.inputs['Detail'].default_value = 8
        g = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(g.outputs['Object'], n.inputs['Vector'])
        r = nt.nodes.new('ShaderNodeValToRGB'); c = lin(color); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[1].position = .7
        r.color_ramp.elements[0].color = (*[x * dark for x in c], 1); r.color_ramp.elements[1].color = (*c, 1)
        nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
    if trans:
        t = nt.nodes.new('ShaderNodeBsdfTranslucent'); t.inputs[0].default_value = (*[min(1, x * 2.2) for x in lin(color)], 1)
        mix = nt.nodes.new('ShaderNodeMixShader'); mix.inputs[0].default_value = trans; o = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
        nt.links.new(b.outputs[0], mix.inputs[1]); nt.links.new(t.outputs[0], mix.inputs[2]); nt.links.new(mix.outputs[0], o.inputs[0])
    return m


def mesh(name, V, F, mats, idx=None, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], [tuple(f) for f in F]); 
    for m in mats: me.materials.append(m)
    if idx is not None: me.polygons.foreach_set('material_index', idx)
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.update(); return me


def place(me, at, scale=1, rot=0):
    o = bpy.data.objects.new(me.name, me); s.collection.objects.link(o); o.location = at; o.scale = (scale,) * 3; o.rotation_euler = (0, 0, rot); return o


def leaves(centers, radii, n, size, flat=.75):
    """Hojas sueltas repartidas en bolas de follaje: la luz pasa entre ellas como en un árbol."""
    k = rng.integers(len(centers), size=n); d = rng.standard_normal((n, 3)); d /= np.linalg.norm(d, axis=1)[:, None]
    p = np.array(centers)[k] + d * (np.array(radii)[k] * rng.uniform(.55, 1.05, n) ** .6)[:, None] * [1, 1, flat]
    a = rng.standard_normal((n, 3)); a /= np.linalg.norm(a, axis=1)[:, None]; b = np.cross(a, rng.standard_normal((n, 3))); b /= np.linalg.norm(b, axis=1)[:, None]
    z = (size * rng.uniform(.6, 1.3, n))[:, None]
    V = np.stack([p - a * z, p + b * z * .42, p + a * z, p - b * z * .42], 1).reshape(-1, 3)
    return V, np.arange(n * 4).reshape(-1, 4)


def tree(kind, leaf, bark):
    h = [3.0, 2.2, 4.0][kind]; V = []; F = []; C = []; R = []
    def limb(a, b, r0, r1):
        a, b = np.array(a, float), np.array(b, float); d = b - a; d /= np.linalg.norm(d); u = np.cross(d, [.3, 1, .2]); u /= np.linalg.norm(u); w = np.cross(d, u); at = len(V)
        for q, r in ((a, r0), (b, r1)):
            for i in range(8): V.append(q + r * (math.cos(i * .785) * u + math.sin(i * .785) * w))
        for i in range(8): F.append((at + i, at + (i + 1) % 8, at + 8 + (i + 1) % 8, at + 8 + i))
    limb((0, 0, 0), (0, 0, h * .55), .13, .09); top = (0, 0, h * .55)
    for i in range(9):
        a = i * 2.4; r = rnd.uniform(.7, 1.5); e = (r * math.cos(a), r * math.sin(a), h * .55 + rnd.uniform(.5, 1.9)); limb(top, e, .06, .02); C.append(e); R.append(rnd.uniform(.55, .95))
    C.append((0, 0, h * .55 + 1.9)); R.append(1.0)
    lv, lf = leaves(C, R, 26000, .055); n = len(V)
    return mesh(f'arbol{kind}', [*V, *lv], [*F, *[tuple(x + n for x in f) for f in lf.tolist()]], [bark, leaf], [0] * len(F) + [1] * len(lf))


def garden():
    green = [material(f'h{i}', c, .55, .35) for i, c in enumerate(('#5d6f42', '#76844a', '#4a5f40', '#8a9058'))]
    bark = material('corteza', '#6b5847', .95, noise_scale=9)
    soil = material('pasto0', '#5d6b3c', 1, noise_scale=1.2, dark=.65)
    place(mesh('suelo', [(-60, 0, -.05), (60, 0, -.05), (60, 80, -.05), (-60, 80, -.05)], [(0, 1, 2, 3)], [soil]), (0, 0, 0))
    # Pasto: un cuadro de briznas que se repite girado
    n = 26000; p = rng.uniform(-1.5, 1.5, (n, 2)); a = rng.uniform(0, 6.28, n); h = rng.uniform(.03, .075, n); lean = rng.normal(0, .025, (n, 2)); w = .0035
    V = np.stack([np.c_[p[:, 0] - w * np.cos(a), p[:, 1] - w * np.sin(a), np.zeros(n)], np.c_[p[:, 0] + w * np.cos(a), p[:, 1] + w * np.sin(a), np.zeros(n)], np.c_[p + lean, h]], 1).reshape(-1, 3)
    patch = mesh('pasto', V, np.arange(n * 3).reshape(-1, 3), [material('brizna', '#7d8a4e', .7, .2)])
    for i in range(-5, 6):
        for j in range(4): place(patch, (i * 3, 1.5 + j * 3 + .9, -.05), 1, rnd.randrange(4) * math.pi / 2)
    # Barda con enredadera, arbustos y árboles
    wall = material('barda', '#cbbfae', .95, noise_scale=1.5, dark=.86)
    bpy.context.view_layer.update()
    # Patio cerrado: la barda da la vuelta, así nunca se ve el horizonte vacío
    for x, y, sx, sy in ((0, 9.6, 19, .2), (-9.4, 4.8, .2, 9.8), (9.4, 4.8, .2, 9.8)): box((sx, sy, 2.7), (x, y, 1.3), wall, bevel=0)
    line = [(x, 9.35) for x in np.arange(-9, 9.1, .45)] + [(q * 9.15, y) for q in (-1, 1) for y in np.arange(.4, 9.2, .45)]
    C = [(x + rnd.uniform(-.15, .15), y + rnd.uniform(-.12, .1), z + rnd.uniform(-.2, .2)) for x, y in line for z in (.2, .8, 1.4, 2.0, 2.5, 2.8) if rnd.random() < .8]
    lv, lf = leaves(C, [rnd.uniform(.26, .5) for _ in C], 420000, .034); place(mesh('hiedra', lv, lf, green, rng.integers(0, 3, len(lf))), (0, 0, 0))
    # Jardinera al pie: arbustos de varios tamaños, pastos altos y flores claras
    bloom = material('flor', '#efe6dc', .8, .3)
    for x, y in [(x, 8.6) for x in np.arange(-8.4, 8.6, .95)] + [(q * 8.4, y) for q in (-1, 1) for y in np.arange(1.2, 8, .95)]:
        r = rnd.uniform(.35, .85); c = [(rnd.uniform(-r, r) * .7, rnd.uniform(-r, r) * .6, r * rnd.uniform(.4, 1.1)) for _ in range(9)]
        lv, lf = leaves(c, [r * rnd.uniform(.35, .7) for _ in c], 11000, rnd.uniform(.022, .045)); tint = rng.integers(0, 4)
        place(mesh('arbusto', lv, lf, [green[tint], bloom], (rng.random(len(lf)) < (.06 if rnd.random() < .4 else 0)).astype(int)), (x + rnd.uniform(-.2, .2), y + rnd.uniform(-.3, .3), 0))
    T = [tree(k, green[k], bark) for k in range(3)]
    for x, y, k, z in ((-3.4, 6.2, 0, 1.15), (4.4, 5.6, 1, 1.35), (-7.2, 4.0, 2, 1.0), (7.6, 2.6, 0, 1.1), (.8, 8.2, 2, 1.05), (-6.2, 12.5, 1, 2.1), (2.6, 13, 2, 1.7), (10, 11.5, 1, 1.9), (-12.5, 7, 0, 1.7), (13, 5, 2, 1.6), (-1.6, 14.5, 0, 2.0), (7, 14.5, 0, 2.0), (-11, 13, 2, 1.8), (-14, 2, 1, 1.8), (14, 1, 0, 1.8)): place(T[k], (x, y, 0), z, rnd.uniform(0, 6))
    # Piedras del camino
    stone = material('piedra', '#b3aba0', .9, noise_scale=6, dark=.8)
    for i in range(7): o = cyl(.3, .05, (2.2 + .25 * math.sin(i), 3 + i * .85, 0), stone, seg=9, bevel=.01)
    if night:
        # Guirnalda de focos entre los árboles y luz al pie de cada uno
        bulb = material('focos', '#ffc27a', 1, emit=60); wire = material('cable', '#111111')
        for (x0, y0), (x1, y1) in (((-3.4, 6.0), (4.4, 5.4)), ((-7.2, 3.8), (-3.4, 6.0)), ((4.4, 5.4), (7.6, 2.4))):
            P = [(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 2.95 - 2.2 * t * (1 - t)) for t in np.linspace(0, 1, 17)]
            tube(P, .006, wire, seg=6)
            for q in P[1:-1]: cyl(.03, .07, (q[0], q[1], q[2] - .06), bulb, seg=12, bevel=0); light('POINT', (q[0], q[1], q[2] - .06), '#ffbd74', 9, size=.03)
        for x, y in ((-3.4, 5.5), (4.4, 4.9), (.8, 7.6), (-7, 3.4)): light('SPOT', (x, y, .15), '#ffd6a0', 260, size=.05, to=(x, y + .7, 3.2), spot=85)


def city():
    glassy = []
    def tower(x, y, w, d, h, tone, haze):
        fx, fz = rnd.choice(((1.1, 3), (1.5, 3.1), (.9, 3.2), (2.4, 3.3))); sky_c = np.array([.05, .065, .11]) if night else np.array([.78, .85, .92]); c = np.array(lin(tone)) * (1 - haze) + sky_c * haze
        m = bpy.data.materials.new('t'); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); L = nt.links; N = nt.nodes.new
        g = N('ShaderNodeTexCoord'); sep = N('ShaderNodeSeparateXYZ'); L.new(g.outputs['Object'], sep.inputs[0])
        add = N('ShaderNodeMath'); L.new(sep.outputs[0], add.inputs[0]); L.new(sep.outputs[1], add.inputs[1])
        def cell(src, size, a, b_):
            q = N('ShaderNodeMath'); q.operation = 'DIVIDE'; L.new(src, q.inputs[0]); q.inputs[1].default_value = size
            f = N('ShaderNodeMath'); f.operation = 'FLOORED_MODULO'; L.new(q.outputs[0], f.inputs[0]); f.inputs[1].default_value = 1
            lo = N('ShaderNodeMath'); lo.operation = 'GREATER_THAN'; L.new(f.outputs[0], lo.inputs[0]); lo.inputs[1].default_value = a
            hi = N('ShaderNodeMath'); hi.operation = 'LESS_THAN'; L.new(f.outputs[0], hi.inputs[0]); hi.inputs[1].default_value = b_
            k = N('ShaderNodeMath'); k.operation = 'MULTIPLY'; L.new(lo.outputs[0], k.inputs[0]); L.new(hi.outputs[0], k.inputs[1])
            fl = N('ShaderNodeMath'); fl.operation = 'FLOOR'; L.new(q.outputs[0], fl.inputs[0]); return k.outputs[0], fl.outputs[0]
        kx, ix = cell(add.outputs[0], fx, .14, .86); kz, iz = cell(sep.outputs[2], fz, .22, .8)
        win = N('ShaderNodeMath'); win.operation = 'MULTIPLY'; L.new(kx, win.inputs[0]); L.new(kz, win.inputs[1])
        com = N('ShaderNodeCombineXYZ'); L.new(ix, com.inputs[0]); L.new(iz, com.inputs[1]); com.inputs[2].default_value = rnd.uniform(0, 99)
        wn = N('ShaderNodeTexWhiteNoise'); L.new(com.outputs[0], wn.inputs[0])
        mix = N('ShaderNodeMix'); mix.data_type = 'RGBA'; L.new(win.outputs[0], mix.inputs[0]); mix.inputs[6].default_value = (*c, 1)
        g_c = np.array([.05, .075, .1]) * (1 - haze) + sky_c * haze; mix.inputs[7].default_value = (*g_c, 1); L.new(mix.outputs[2], b.inputs['Base Color'])
        r = N('ShaderNodeMath'); r.operation = 'MULTIPLY_ADD'; L.new(win.outputs[0], r.inputs[0]); r.inputs[1].default_value = -.68; r.inputs[2].default_value = .8; L.new(r.outputs[0], b.inputs['Roughness'])
        if night:
            on = N('ShaderNodeMath'); on.operation = 'GREATER_THAN'; L.new(wn.outputs[0], on.inputs[0]); on.inputs[1].default_value = rnd.uniform(.6, .93)
            e = N('ShaderNodeMath'); e.operation = 'MULTIPLY'; L.new(on.outputs[0], e.inputs[0]); L.new(win.outputs[0], e.inputs[1])
            e2 = N('ShaderNodeMath'); e2.operation = 'MULTIPLY'; L.new(e.outputs[0], e2.inputs[0]); e2.inputs[1].default_value = 1.5 * (1 - haze); L.new(e2.outputs[0], b.inputs['Emission Strength'])
            ramp = N('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = (*lin('#ffb765'), 1); ramp.color_ramp.elements[1].color = (*lin('#ffe9c8'), 1); L.new(wn.outputs[1], ramp.inputs[0]); L.new(ramp.outputs[0], b.inputs['Emission Color'])
        else:
            b.inputs['Emission Color'].default_value = (*sky_c, 1); b.inputs['Emission Strength'].default_value = haze * .55
        o = raw_box((w, d, h), (0, 0, 0)); o.location = (x, y, h / 2 - 24); o.data.materials.append(m)
        t = raw_box((w * .5, d * .5, 2.6), (x, y, h - 24 + 1.3)); t.data.materials.append(m)
    tones = ['#b8ab98', '#8f8a84', '#a5745a', '#c9c5bd', '#6f7780', '#94765f', '#b9b0a4', '#5d656e']
    for ring, (dist, count, low, high, haze) in enumerate(((60, 15, 12, 25, .1), (105, 20, 18, 36, .26), (180, 26, 24, 64, .48), (320, 34, 34, 96, .7))):
        for i in range(count):
            a = math.pi * (i + .5) / count + rnd.uniform(-.03, .03); d = dist * rnd.uniform(.88, 1.15); w = dist * math.pi / count * rnd.uniform(.6, .92)
            tower(-math.cos(a) * d, math.sin(a) * d, w, w * rnd.uniform(.6, 1), rnd.uniform(low, high), rnd.choice(tones), haze)
    # Copas de árboles de la calle, abajo y al frente
    green = [material(f'h{i}', c, .55, .3) for i, c in enumerate(('#56683f', '#6d7a48', '#485a3e'))]; T = [tree(k, green[k], material('corteza', '#6b5847', .95)) for k in range(3)]
    for i in range(46): a = math.pi * (i + .5) / 46; d = rnd.uniform(17, 38); place(T[i % 3], (-math.cos(a) * d, math.sin(a) * d, -14.5 + rnd.uniform(-1, 1)), rnd.uniform(1.7, 2.6), rnd.uniform(0, 6))
    place(mesh('calle', [(-400, 0, -24), (400, 0, -24), (400, 400, -24), (-400, 400, -24)], [(0, 1, 2, 3)], [material('calle', '#5a5c5e', .9)]), (0, 0, 0))


(garden if which == 'jardin' else city)()
# Cielo en degradado, con nubes suaves de día
w = s.world; w.use_nodes = True; nt = w.node_tree; b = next(n for n in nt.nodes if n.type == 'BACKGROUND'); N = nt.nodes.new; L = nt.links
g = N('ShaderNodeTexCoord'); sep = N('ShaderNodeSeparateXYZ'); L.new(g.outputs['Generated'], sep.inputs[0]); r = N('ShaderNodeValToRGB'); L.new(sep.outputs[2], r.inputs[0])
low, high = (('#2b3350', '#070b1a') if night else ('#e9eef2', '#8fb6db')); r.color_ramp.elements[0].color = (*lin(low), 1); r.color_ramp.elements[1].color = (*lin(high), 1); r.color_ramp.elements[1].position = .75
if night: L.new(r.outputs[0], b.inputs[0])
else:
    mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.4, 1.4, 5); L.new(g.outputs['Generated'], mp.inputs[0]); n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 2.2; n.inputs['Detail'].default_value = 9; L.new(mp.outputs[0], n.inputs['Vector'])
    k = N('ShaderNodeValToRGB'); k.color_ramp.elements[0].position = .5; k.color_ramp.elements[1].position = .72; L.new(n.outputs[0], k.inputs[0]); m = N('ShaderNodeMix'); m.data_type = 'RGBA'; L.new(k.outputs[0], m.inputs[0]); L.new(r.outputs[0], m.inputs[6]); m.inputs[7].default_value = (.95, .96, .97, 1); L.new(m.outputs[2], b.inputs[0])
b.inputs[1].default_value = .55 if night else .95
light('SUN', (0, 0, 9), '#9db4e6' if night else '#fff0d6', .12 if night else 3.4, to=(-3.4, 5, 0) if which == 'ciudad' else (4, 3.4, 0), angle=.02)

c = bpy.data.cameras.new('c'); c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'
c.longitude_min, c.longitude_max = -math.pi / 2, math.pi / 2; c.latitude_min, c.latitude_max = math.radians(-35), math.radians(45); c.clip_start = .05; c.clip_end = 2000
o = bpy.data.objects.new('c', c); s.collection.objects.link(o); o.location = (0, 0, 1.4); o.rotation_euler = (math.pi / 2, 0, 0); s.camera = o
s.render.resolution_x, s.render.resolution_y = W, round(W * 80 / 180); s.cycles.samples = 48; s.cycles.max_bounces = 5
s.render.image_settings.file_format = 'OPEN_EXR'; s.render.filepath = f'{out}/v.exr'; bpy.ops.render.render(write_still=True)
# Fuera de foco como en una foto tomada desde adentro: cada punto de luz se vuelve un disco
H = s.render.resolution_y; im = bpy.data.images.load(s.render.filepath); a = np.empty(W * H * 4, 'f'); im.pixels.foreach_get(a); a = a.reshape(H, W, 4)[::-1, :, :3].clip(0, 12)
R = (4.6 if which == 'ciudad' else 2.6) * W / 2048 * (1.25 if night else 1); q = 12; pad = np.pad(a, ((q, q), (q, q), (0, 0)), 'edge')
y, x = np.mgrid[:pad.shape[0], :pad.shape[1]]; y = np.minimum(y, pad.shape[0] - y); x = np.minimum(x, pad.shape[1] - x); k = np.clip(R + .5 - np.hypot(x, y), 0, 1); k /= k.sum()
a = np.fft.irfft2(np.fft.rfft2(pad, axes=(0, 1)) * np.fft.rfft2(k)[..., None], s=pad.shape[:2], axes=(0, 1))[q:-q, q:-q]
a = np.clip(a, 0, None); a = a / (1 + a * .18)    # hombro suave: lo muy claro no se quema de golpe
t = np.clip(a, 0, 1); t = np.where(t <= .0031308, t * 12.92, 1.055 * np.maximum(t, 1e-9) ** (1 / 2.4) - .055)
im = Image.fromarray((t * 255 + rng.uniform(0, 1, t.shape)).clip(0, 255).astype('uint8')); im.save(f'{out}/v-{which}-{hour}.png'); im.save(f'{out}/v-{which}-{hour}.webp', quality=78, method=6); print('LISTO')
