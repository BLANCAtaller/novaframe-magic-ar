"""Herramientas para modelar las salas en Blender (pip install bpy) y hornear su luz.

Metros, Z arriba. El muro de los cuadros es y = 0 y el cuarto queda en y < 0.
Se hornea en vez de iluminar en vivo porque un celular no puede calcular rebotes de luz:
así la sala se ve como fotografía y además gira más fluida.
"""
import math, random
import bpy, bmesh
from mathutils import Vector, noise

MATS = {}      # nombre -> datos para la web
STATIC = []    # muebles
SHELL = []     # muros, piso y techo
LAYERS = ('dia', 'focos', 'led', 'led2')  # cada una se hornea aparte; la web las suma y les da color


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear(); STATIC.clear(); SHELL.clear()
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.use_denoising = True
    s.cycles.sample_clamp_indirect = 4
    s.cycles.max_bounces = 8
    s.cycles.diffuse_bounces = 6
    s.view_settings.view_transform = 'AgX'
    s.world = bpy.data.worlds.new('w')
    return s


def lin(hexa):
    v = [int(hexa[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in v]


def mat(name, color, tile=None, scale=1.0, rough=.9, metal=0.0, emit=0.0, spec=.5, bump=1.0, bake=None, glow='focos'):
    """`tile` es la textura que se repite en la web; `scale`, sus repeticiones por metro.
    `bake` es el color con que rebota la luz: neutro en lo que el cliente puede pintar de otro color."""
    if name in MATS:
        return MATS[name]['bl']
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*lin(bake or color), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*lin(color), 1)
        b.inputs['Emission Strength'].default_value = emit
    MATS[name] = dict(bl=m, color=color, tile=tile, scale=scale, rough=rough, metal=metal, emit=emit, bump=bump, glow=glow)
    return m


def finish(ob, material, smooth=40, group=None, grain='x'):
    ob.data.materials.clear()
    ob.data.materials.append(material)
    if smooth:
        for p in ob.data.polygons:
            p.use_smooth = True
        ob.data.set_sharp_from_angle(angle=math.radians(smooth))
    ob['grain'] = grain
    (STATIC if group is None else group).append(ob)
    return ob


def new(name, me):
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def freeze(ob):
    """Deja la malla como se ve, con modificadores y posición ya aplicados."""
    bpy.context.view_layer.update()
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=bpy.context.evaluated_depsgraph_get())
    me.transform(ob.matrix_world)
    out = new(ob.name, me)
    bpy.data.objects.remove(ob)
    return out


def raw_box(size, at, rot=(0, 0, 0), cuts=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if cuts:
        for axis, n in enumerate(cuts):
            if n > 1:
                es = [e for e in bm.edges if abs((e.verts[0].co - e.verts[1].co).normalized()[axis]) > .99]
                bmesh.ops.subdivide_edges(bm, edges=es, cuts=n - 1, use_grid_fill=True)
    me = bpy.data.meshes.new('box'); bm.to_mesh(me); bm.free()
    ob = new('box', me); ob.location = at; ob.rotation_euler = rot
    return ob


def box(size, at, material, bevel=.004, rot=(0, 0, 0), seg=2, group=None, grain='x'):
    ob = raw_box(size, at, rot)
    if bevel:
        m = ob.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = seg; m.limit_method = 'NONE'
    return finish(freeze(ob), material, group=group, grain=grain)


def cyl(r, h, at, material, r2=None, seg=32, rot=(0, 0, 0), bevel=.002, caps=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=caps, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    me = bpy.data.meshes.new('cyl'); bm.to_mesh(me); bm.free()
    ob = new('cyl', me); ob.location = at; ob.rotation_euler = rot
    if bevel and caps:
        m = ob.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = 2; m.limit_method = 'ANGLE'
    return finish(freeze(ob), material)


def tube(points, r, material, seg=10, closed=False, straight=False):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = max(1, seg // 4 - 1); cu.use_fill_caps = True; cu.resolution_u = 6
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(points) - 1); sp.use_cyclic_u = closed
    for bp, p in zip(sp.bezier_points, points):
        bp.co = p; bp.handle_left_type = bp.handle_right_type = 'VECTOR' if straight else 'AUTO'
    return finish(freeze(new('tube', cu)), material)


def lathe(profile, at, material, seg=40, soft=True):
    pts = profile
    if soft:
        out = []
        P = [profile[0], *profile, profile[-1]]
        for i in range(1, len(P) - 2):
            for k in range(5):
                t = k / 5; a, b, c, d = P[i - 1:i + 3]
                out.append(tuple(.5 * ((2 * b[j]) + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
        pts = [*out, profile[-1]]
    bm = bmesh.new(); rings = []
    for r, z in pts:
        r = max(r, 1e-4)
        rings.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for a in (2 * math.pi * i / seg for i in range(seg))])
    for A, B in zip(rings, rings[1:]):
        for i in range(seg):
            bm.faces.new((A[i], A[(i + 1) % seg], B[(i + 1) % seg], B[i]))
    me = bpy.data.meshes.new('lathe'); bm.to_mesh(me); bm.free()
    ob = new('lathe', me); ob.location = at
    return finish(freeze(ob), material, smooth=60)


def simulate(ob, frames, **k):
    """Tela de verdad: el simulador hace las arrugas y las caídas."""
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = frames
    m = ob.modifiers.new('cloth', 'CLOTH'); c = m.settings
    c.quality = k.get('quality', 6); c.mass = k.get('mass', .3)
    c.tension_stiffness = c.compression_stiffness = k.get('stiff', 15)
    c.shear_stiffness = k.get('shear', 5); c.bending_stiffness = k.get('bend', .5)
    c.effector_weights.gravity = k.get('gravity', 1)
    c.shrink_min = k.get('shrink', 0)
    if 'pressure' in k:
        c.use_pressure = True; c.uniform_pressure_force = k['pressure']
    m.collision_settings.use_collision = k.get('collide', False)
    m.collision_settings.distance_min = .006
    m.collision_settings.collision_quality = 4
    m.point_cache.frame_start = 1; m.point_cache.frame_end = frames
    for f in range(1, frames + 1):
        sc.frame_set(f)
    out = freeze(ob)
    sc.frame_set(1)
    return out


def collider(ob):
    ob.modifiers.new('col', 'COLLISION'); ob.collision.thickness_outer = .008; ob.collision.cloth_friction = 25
    return ob


def cushion(size, at, material, rot=(0, 0, 0), pressure=5, shrink=-.06, seed=0, cuts=26, bevel=.03, sub=0, soft=1.0):
    """Cojín inflado con el simulador. `shrink` negativo da tela de sobra: de ahí salen las arrugas."""
    big = max(size)
    ob = raw_box(size, (0, 0, 0), cuts=[max(3, round(cuts * s / big)) for s in size])
    if bevel:
        m = ob.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = 2; m.limit_method = 'ANGLE'
    ob = freeze(ob)
    for v in ob.data.vertices:
        v.co += noise.noise_vector(v.co * 9 + Vector((seed * 7.3, 0, 0))) * .003
    rest = [v.co.copy() for v in ob.data.vertices]
    ob = simulate(ob, 32, gravity=0, pressure=pressure, shrink=shrink, bend=.6, mass=.25)
    # `soft` mezcla lo inflado con la forma cortada: 1 es almohada, 0.3 es cojín firme de sofá.
    for v, r in zip(ob.data.vertices, rest):
        v.co = r.lerp(v.co, soft)
    # El simulador deja escalones finos; se suavizan sin perder los pliegues.
    m = ob.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = 2
    if sub:
        m = ob.modifiers.new('sub', 'SUBSURF'); m.levels = sub
    ob.location = at; ob.rotation_euler = rot
    return finish(freeze(ob), material, smooth=80)


def drape(size, at, material, colliders, frames=60, cuts=60, thick=.012, rot=0, bend=.4, sub=0, crumple=.0, seed=0, smooth=3, stiff=12):
    """Tela que cae sobre los muebles: edredón o manta."""
    n = (round(cuts * size[0] / max(size)), round(cuts * size[1] / max(size)))
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=n[0], y_segments=n[1], size=.5)
    for v in bm.verts:
        v.co.x *= size[0]; v.co.y *= size[1]
        q = v.co * 3 + Vector((seed * 5.1, seed, 0))
        v.co.z += crumple * noise.noise(q); v.co.x += crumple * .5 * noise.noise(q + Vector((9, 0, 0)))
    me = bpy.data.meshes.new('cloth'); bm.to_mesh(me); bm.free()
    ob = new('cloth', me); ob.location = at; ob.rotation_euler = (0, 0, rot); ob = freeze(ob)
    cols = []
    for c in colliders:
        d = new('col', c.data.copy()); cols.append(collider(d))
    ob = simulate(ob, frames, bend=bend, collide=True, quality=8, stiff=stiff)
    for d in cols:
        bpy.data.objects.remove(d)
    m = ob.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = smooth
    if thick:
        m = ob.modifiers.new('t', 'SOLIDIFY'); m.thickness = thick; m.offset = 1
    if sub:
        m = ob.modifiers.new('sub', 'SUBSURF'); m.levels = sub
    return finish(freeze(ob), material, smooth=80)


def quad(w, h, at, rot, material, group=None, cuts=1):
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=cuts, y_segments=cuts, size=.5)
    for v in bm.verts:
        v.co.x *= w; v.co.y *= h
    me = bpy.data.meshes.new('q'); bm.to_mesh(me); bm.free()
    ob = new('q', me); ob.location = at; ob.rotation_euler = rot
    return finish(freeze(ob), material, smooth=0, group=SHELL if group is None else group)


def curtain(x, y0, y1, z0, z1, material, waves=9, depth=.05, seed=0):
    """Cortina junto al muro lateral, con pliegues que se abren hacia abajo."""
    bm = bmesh.new(); nu, nv = waves * 12, 24; V = []
    for j in range(nv + 1):
        t = j / nv; row = []
        for i in range(nu + 1):
            u = i / nu
            ph = u * waves * 2 * math.pi + 1.3 * noise.noise(Vector((u * 4, t * .8, seed)))
            d = depth * (.55 + .45 * t) * (1 + .5 * noise.noise(Vector((u * 7, t, seed + 4))))
            row.append(bm.verts.new((x + math.sin(ph) * d, y0 + (y1 - y0) * u + .25 * d * math.sin(2 * ph), z1 + (z0 - z1) * t)))
        V.append(row)
    for a, b in zip(V, V[1:]):
        for i in range(nu):
            bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    me = bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free()
    return finish(new('c', me), material, smooth=80)


def light(kind, at, color, power, size=.1, to=None, spot=None, sy=None, angle=None, layer='focos'):
    L = bpy.data.lights.new('l', kind); L.color = lin(color); L.energy = power
    if kind == 'AREA':
        L.shape = 'RECTANGLE'; L.size = size; L.size_y = sy or size
    elif kind == 'SUN':
        L.angle = angle or .02
    else:
        L.shadow_soft_size = size
    if spot:
        L.spot_size = math.radians(spot); L.spot_blend = .9
    ob = bpy.data.objects.new('l', L); bpy.context.scene.collection.objects.link(ob); ob.location = at; ob['layer'] = layer
    if to is not None:
        ob.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    return ob


def only(layer):
    """Deja prendida una sola capa de luz."""
    for o in bpy.data.objects:
        if o.type == 'LIGHT': o.hide_render = layer is not None and o['layer'] != layer
    w = bpy.context.scene.world; b = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    if 'power' not in w: w['power'] = b.inputs[1].default_value
    b.inputs[1].default_value = w['power'] if layer in (None, 'dia') else 0
    for m in MATS.values():
        if m['emit']: next(n for n in m['bl'].node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Emission Strength'].default_value = m['emit'] if layer in (None, m['glow']) else 0


def sky(color, power):
    w = bpy.context.scene.world; w.use_nodes = True
    b = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    b.inputs[0].default_value = (*lin(color), 1); b.inputs[1].default_value = power


def preview(path, at, to, fov=50, res=(960, 540), spp=48, exposure=0):
    s = bpy.context.scene
    c = bpy.data.cameras.new('c'); c.sensor_fit = 'VERTICAL'; c.angle = math.radians(fov); c.clip_start = .02
    o = bpy.data.objects.new('c', c); s.collection.objects.link(o); o.location = at
    o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    s.camera = o; s.render.resolution_x, s.render.resolution_y = res; s.cycles.samples = spp
    s.view_settings.exposure = exposure; s.render.filepath = path
    bpy.ops.render.render(write_still=True)
