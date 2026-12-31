"""python hornear.py <sala> <carpeta de salida> [muestras] [lado]: modela, hornea la luz y exporta."""
import sys, time, json, math
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import numpy as np
from PIL import Image
from base import *
import base, salas

rid, out = sys.argv[1], sys.argv[2]
SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 64
SIDE = int(sys.argv[4]) if len(sys.argv) > 4 else 1024
t0 = time.time()
def log(*a): print('##', round(time.time() - t0), *a, flush=True)

scene = reset(); info = salas.ROOMS[rid](); log('modelo')


def join(obs, name):
    """Una sola malla por mapa: Blender hornea objeto por objeto y cada uno cuesta medio segundo."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        for n in [l.name for l in o.data.uv_layers if l.name != 'tile']: o.data.uv_layers.remove(o.data.uv_layers[n])
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.join(); obs[0].name = name
    return obs[0]


def box_uv(ob):
    """uv0 en metros, proyectada por la cara que más mira a cada eje; la veta sigue a `grain`."""
    me = ob.data; g = ob.get('grain', 'x')
    uv = me.uv_layers.get('tile') or me.uv_layers.new(name='tile')
    co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi)
    pn = np.empty(len(me.polygons) * 3); me.polygons.foreach_get('normal', pn); ax = np.abs(pn.reshape(-1, 3)).argmax(1)
    tot = np.empty(len(me.polygons), int); me.polygons.foreach_get('loop_total', tot); ax = np.repeat(ax, tot)
    p = co[vi]
    pairs = {'x': {0: (1, 2), 1: (0, 2), 2: (0, 1)}, 'y': {0: (1, 2), 1: (0, 2), 2: (1, 0)}, 'z': {0: (2, 1), 1: (2, 0), 2: (0, 1)}}[g]
    r = np.zeros((len(p), 2))
    for a, (i, j) in pairs.items():
        m = ax == a; r[m] = p[m][:, (i, j)]
    s = base.MATS[me.materials[0].name]['scale']
    uv.data.foreach_set('uv', (r * s).ravel().astype('f'))


def atlas(obs):
    """uv1: cada superficie con su propio lugar en el mapa de luz."""
    for o in obs:
        for n in [l.name for l in o.data.uv_layers if l.name != 'tile']: o.data.uv_layers.remove(o.data.uv_layers[n])
        l = o.data.uv_layers.new(name='luz'); o.data.uv_layers.active = l; l.active_render = True
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0, area_weight=.2, correct_aspect=False, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(margin=3 / SIDE, margin_method='FRACTION', rotate=True, shape_method='AABB')
    bpy.ops.object.mode_set(mode='OBJECT')


for o in STATIC + SHELL: box_uv(o)
for m in base.MATS.values():
    b = next(n for n in m['bl'].node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Metallic'].default_value = 0

veils = [o for o in STATIC if not o.visible_shadow and o.data.materials[0].name == 'velo']
JOBS = [('muebles', [join([o for o in STATIC if o not in veils], 'muebles'), *veils]), ('cuarto', [join(SHELL, 'cuarto')])]
TEXELS = SIDE, SPP
for name, obs in JOBS:
    # Los muebles tienen pliegues finos: van al doble de detalle, con menos muestras porque luego se limpia el ruido.
    SIDE, SPP = (TEXELS[0] * 2, TEXELS[1] // 2) if name == 'muebles' else (TEXELS[0] * 3 // 2, TEXELS[1])
    atlas(obs); log('atlas', name)
    img = bpy.data.images.new(name, SIDE, SIDE, float_buffer=True, alpha=True); img.colorspace_settings.name = 'Non-Color'
    for m in base.MATS.values():
        nt = m['bl'].node_tree; n = nt.nodes.get('bake') or nt.nodes.new('ShaderNodeTexImage'); n.name = 'bake'; n.image = img; nt.nodes.active = n
    # Una pasada por capa de luz, todas sobre el mismo atlas
    scene.cycles.samples = SPP
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    for layer in LAYERS:
        only(layer)
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6, margin_type='ADJACENT_FACES', use_clear=True)
        a = np.empty(SIDE * SIDE * 4, 'f'); img.pixels.foreach_get(a); a = a.reshape(SIDE, SIDE, 4)[::-1]
        np.save(f'{out}/{rid}-{name}-{layer}.npy', a[..., :3].astype('float32'))
        log('luz', name, layer, float(np.percentile(a, 99.8)))

# Panorama del propio cuarto para los reflejos de metal, vidrio y piso pulido
c = bpy.data.cameras.new('p'); c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'
o = bpy.data.objects.new('p', c); scene.collection.objects.link(o); o.location = (0, -2.6, 1.3); o.rotation_euler = (math.pi / 2, 0, 0)
scene.camera = o; r = scene.render; r.resolution_x, r.resolution_y = 1024, 512; scene.cycles.samples = 48
r.image_settings.file_format = 'OPEN_EXR'
for layer in LAYERS:
    only(layer); r.filepath = f'{out}/{rid}-pano-{layer}.exr'; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(r.filepath); a = np.empty(1024 * 512 * 4, 'f'); im.pixels.foreach_get(a); np.save(f'{out}/{rid}-pano-{layer}.npy', a.reshape(512, 1024, 4)[::-1, :, :3])
log('panorama')

# Geometría compacta: enteros de 16 bits, un grupo por material
blob = bytearray(); groups = []
def put(a):
    while len(blob) % 4: blob.append(0)
    at = len(blob); blob.extend(a.tobytes()); return at

for name, obs in JOBS:
    by = {}
    for o in obs:
        me = o.data; me.calc_loop_triangles(); nt = len(me.loop_triangles)
        tl = np.empty(nt * 3, int); me.loop_triangles.foreach_get('loops', tl)
        mi = np.empty(nt, int); me.loop_triangles.foreach_get('material_index', mi)
        co = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', co)
        vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi)
        nn = np.empty(len(me.loops) * 3, 'f'); me.corner_normals.foreach_get('vector', nn)
        uv = [np.empty(len(me.loops) * 2, 'f') for _ in 'ab']
        me.uv_layers['tile'].data.foreach_get('uv', uv[0]); me.uv_layers['luz'].data.foreach_get('uv', uv[1])
        for i, m in enumerate(me.materials):
            t = tl.reshape(-1, 3)[mi == i].ravel()
            if len(t): by.setdefault(m.name, []).append((co.reshape(-1, 3)[vi][t], nn.reshape(-1, 3)[t], uv[0].reshape(-1, 2)[t], uv[1].reshape(-1, 2)[t]))
    for mname, parts in by.items():
        P, N, A, B = (np.concatenate(x) for x in zip(*parts))
        P = np.stack([P[:, 0], P[:, 2] - 1.5, -P[:, 1]], 1); N = np.stack([N[:, 0], N[:, 2], -N[:, 1]], 1)
        lo, hi = P.min(0), P.max(0); size = np.maximum(hi - lo, 1e-5); ua, ub = A.min(0), A.max(0); us = np.maximum(ub - ua, 1e-5)
        p = np.round((P - lo) / size * 65535).astype('<u2'); q = np.round(N * 127).astype('i1')
        a = np.round((A - ua) / us * 65535).astype('<u2'); b = np.round(B.clip(0, 1) * 65535).astype('<u2')
        key = np.concatenate([p, a, b, q.astype('i2').view('<u2')], 1)
        _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
        idx = inv.reshape(-1)
        d = base.MATS[mname]
        groups.append(dict(mat=mname, map=name, color=d['color'], tile=d['tile'], rough=d['rough'], metal=d['metal'], emit=d['emit'], scale=d['scale'], glow=d['glow'],
                           min=[round(float(x), 5) for x in lo], size=[round(float(x), 5) for x in size], uv0=[round(float(x), 5) for x in (*ua, *us)],
                           verts=len(first), index=len(idx),
                           pos=put(np.pad(p[first], ((0, 0), (0, 1)))), nor=put(np.pad(q[first], ((0, 0), (0, 1)))), uvA=put(a[first]), uvB=put(b[first]),
                           idx=put(idx.astype('<u4' if len(first) > 65535 else '<u2'))))
open(f'{out}/{rid}.bin', 'wb').write(blob)
json.dump(dict(groups=groups, view=info['view']), open(f'{out}/{rid}-geo.json', 'w'))
log('fin', len(blob), sum(g['index'] // 3 for g in groups), 'triángulos', sum(g['verts'] for g in groups), 'vértices')
