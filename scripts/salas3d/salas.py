"""Las tres salas. Medidas tomadas de las fotos que ya usa la tienda (ver rooms.js)."""
import math, random
from base import *

W, D, H = 3.2, 6.4, 2.78   # medio ancho, fondo y alto del cuarto


def shell(wall, side, back, floor, ceil, skirt=None, win=None, frame=None, reveal=.22, door=None):
    """Cuarto cerrado por los cuatro lados: el cliente puede recorrerlo. `win` = (y0, y1, z0, z1) en el muro izquierdo."""
    quad(2 * W, H, (0, 0, H / 2), (math.pi / 2, 0, 0), wall)
    quad(2 * W, D, (0, -D / 2, 0), (0, 0, 0), floor)
    quad(2 * W, D, (0, -D / 2, H), (math.pi, 0, 0), ceil)
    quad(D, H, (W, -D / 2, H / 2), (math.pi / 2, 0, -math.pi / 2), side)
    quad(2 * W, H, (0, -D, H / 2), (math.pi / 2, 0, math.pi), back)
    if win:
        a, b, z0, z1 = win
        def left(y0, y1, za, zb):
            quad(y1 - y0, zb - za, (-W, (y0 + y1) / 2, (za + zb) / 2), (math.pi / 2, 0, math.pi / 2), side)
        left(b, 0, 0, H); left(-D, a, 0, H); left(a, b, z1, H)
        if z0 > .01: left(a, b, 0, z0)
        xr = -W - reveal
        quad(reveal, b - a, (-W - reveal / 2, (a + b) / 2, z0), (0, 0, 0), floor if z0 < .01 else side)
        quad(reveal, b - a, (-W - reveal / 2, (a + b) / 2, z1), (math.pi, 0, 0), side)
        quad(reveal, z1 - z0, (-W - reveal / 2, b, (z0 + z1) / 2), (math.pi / 2, 0, 0), side)
        quad(reveal, z1 - z0, (-W - reveal / 2, a, (z0 + z1) / 2), (math.pi / 2, 0, math.pi), side)
        n = frame['panes']; t = frame.get('t', .05); m = frame['mat']; x = xr + .05
        for i in range(n + 1):
            yy = a + (b - a) * i / n
            box((.07, t, z1 - z0), (x, min(max(yy, a + t / 2), b - t / 2), (z0 + z1) / 2), m, bevel=.004)
        for zz in [z0 + t / 2, z1 - t / 2, *frame.get('bars', [])]:
            box((.07, b - a, t), (x, (a + b) / 2, zz), m, bevel=.004)
    else:
        quad(D, H, (-W, -D / 2, H / 2), (math.pi / 2, 0, math.pi / 2), side)
    if skirt:
        box((2 * W, .014, .09), (0, -.007, .045), skirt, bevel=.003); box((2 * W, .014, .09), (0, -D + .007, .045), skirt, bevel=.003)
        for y0, y1 in ([(-D, door - .5), (door + .5, 0)] if door else [(-D, 0)]): box((.014, y1 - y0, .09), (W - .007, (y0 + y1) / 2, .045), skirt, bevel=.003)
        for y0, y1 in ([(-D, win[0]), (win[1], 0)] if win and win[2] < .1 else [(-D, 0)]): box((.014, y1 - y0, .09), (-W + .007, (y0 + y1) / 2, .045), skirt, bevel=.003)


def door(y, leaf, trim, metal):
    """Puerta cerrada en el muro derecho, con marco, tableros y manija."""
    x = W
    for q in (-1, 1): box((.03, .08, 2.18), (x - .015, y + q * .46, 1.09), trim, bevel=.004, grain='z')
    box((.036, 1.03, .08), (x - .018, y, 2.2), trim, bevel=.004)
    box((.012, .84, 2.13), (x - .006, y, 1.07), leaf, bevel=.002, grain='z')
    for z, h in ((.52, .74), (1.5, 1.02)):
        for dy, dz, sy, sz in ((-.29, 0, .022, h), (.29, 0, .022, h), (0, h / 2, .6, .022), (0, -h / 2, .6, .022)): box((.014, sy, sz), (x - .017, y + dy, z + dz), leaf, bevel=.005, grain='z')
    cyl(.026, .012, (x - .018, y + .34, 1.02), metal, rot=(0, math.pi / 2, 0), seg=24); tube([(x - .02, y + .34, 1.02), (x - .065, y + .34, 1.02), (x - .065, y + .21, 1.02)], .009, metal, seg=12)


def plate(at, axis, white, holes=2):
    """Contacto o apagador. `axis`: x para los muros laterales, y para los de frente."""
    s_ = (.008, .075, .115) if axis == 'x' else (.075, .008, .115); box(s_, at, white, bevel=.003)
    for i in range(holes): box((.012, .03, .034) if axis == 'x' else (.03, .012, .034), (at[0], at[1], at[2] + (i - (holes - 1) / 2) * .044), white, bevel=.003)


def panels(y0, y1, n, m, z0=.25, z1=2.45, x=None):
    """Molduras rectangulares en el muro derecho: rompen el muro liso y agarran la luz."""
    x = (W if x is None else x) - .009; w = (y1 - y0) / n
    for i in range(n):
        c = y0 + w * (i + .5); a = w - .2
        for za, zb in ((z0, .92), (1.06, z1)):
            for dy, dz, sy, sz in ((-a / 2, 0, .034, zb - za), (a / 2, 0, .034, zb - za), (0, (zb - za) / 2, a, .034), (0, -(zb - za) / 2, a, .034)): box((.022, sy, sz), (x, c + dy, (za + zb) / 2 + dz), m, bevel=.008)


def cove(ceil, strip, color='#ffffff'):
    """Cajillo frente al muro de los cuadros: esconde la tira que lo baña de color."""
    box((2 * W, .03, .13), (0, -.2, H - .065), ceil, bevel=.003)
    box((2 * W - .1, .012, .008), (0, -.17, H - .02), strip, bevel=0)
    light('AREA', (0, -.1, H - .02), color, 60, size=5.9, sy=.08, to=(0, -.1, 0), layer='led')


def ceiling_spots(xs, ys):
    for x in xs:
        for y in ys: cyl(.052, .012, (x, y, H - .004), mat('aro', '#e8e4dc', rough=.5), seg=28); cyl(.04, .014, (x, y, H - .005), mat('foco', '#ffe9cf', emit=9), seg=24); light('SPOT', (x, y, H - .06), '#ffdfb8', 34, size=.05, to=(x, y, 0), spot=110)


def plant(at, h, clay, leaf_mat, stem, n=16, wide=.24, seed=5, curl=.35):
    """Planta de piso de hojas grandes."""
    gx, gy, gz = at
    lathe([(0, 0), (.15, 0), (.19, .06), (.2, .3), (.19, .34), (.175, .34), (.17, .3), (0, .29)], at, clay); cyl(.17, .01, (gx, gy, gz + .3), mat('tierra', '#2a1d14', 'pile', 6, rough=1), seg=32, bevel=0)
    rnd = random.Random(seed)
    for i in range(n):
        a = i * 2.4; t0 = (i + 1) / n; hh = h * (.35 + .65 * t0); ln = rnd.uniform(.26, .4) * (1.1 - .3 * t0); el = .1 + .75 * t0 + rnd.uniform(-.1, .1); q = .16 + .1 * (1 - t0)
        s0 = (gx, gy, gz + .3); s1 = (gx + .05 * math.cos(a), gy + .05 * math.sin(a), gz + .3 + hh * .6); s2 = (gx + q * math.cos(a), gy + q * math.sin(a), gz + .3 + hh)
        tube([s0, s1, s2], .006, stem, seg=6)
        bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=12, y_segments=6, size=.5)
        for v in bm.verts:
            t = v.co.x + .5; k = math.sin(math.pi * t ** .7) ** .8 if 0 < t < 1 else 0; w_ = v.co.y * 2
            v.co.y = w_ * wide * (k + .02); v.co.z = abs(w_) * .06 * k - curl * t * t + .012 * math.sin(t * 22) * abs(w_); v.co.x = t
        me = bpy.data.meshes.new('h'); bm.to_mesh(me); bm.free(); o = new('h', me)
        m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .008
        o.scale = (ln, ln, ln); o.rotation_euler = (rnd.uniform(-.2, .2), -el, a); o.location = s2; finish(freeze(o), leaf_mat, smooth=80)


def armchair(at, rot, fabric, wood, seed=0):
    """Butaca de un cuerpo con patas de madera. `rot`: hacia dónde mira, 0 = al frente (-y)."""
    c, s_ = math.cos(rot), math.sin(rot); p = lambda x, y, z: (at[0] + x * c - y * s_, at[1] + x * s_ + y * c, at[2] + z)
    cushion((.6, .62, .16), p(0, -.02, .4), fabric, rot=(0, 0, rot), pressure=4.5, shrink=-.05, bevel=.035, cuts=26, seed=seed, soft=.45)
    cushion((.66, .16, .52), p(0, .3, .66), fabric, rot=(-.2, 0, rot), pressure=4.5, shrink=-.05, bevel=.04, cuts=26, seed=seed + 1, soft=.4)
    for q in (-1, 1): cushion((.12, .68, .3), p(q * .37, .02, .46), fabric, rot=(0, 0, rot), pressure=3, shrink=-.03, bevel=.035, cuts=22, seed=seed + 2 + q, soft=.25)
    box((.78, .66, .06), p(0, .02, .29), fabric, bevel=.015, rot=(0, 0, rot))
    for q in (-1, 1):
        for f in (-1, 1): cyl(.016, .27, p(q * .32, .02 + f * .27, .135), wood, r2=.024, seg=16)


def curtains(y0, y1, z1, heavy, rod, w=.55, seed=1, ends=None):
    curtain(-W + .13, y1 - w * .35, y1 + .22, .015, z1, heavy, waves=round(w * 11), depth=.042, seed=seed); curtain(-W + .13, y0 - .22, y0 + w * .35, .015, z1, heavy, waves=round(w * 11), depth=.042, seed=seed + 4)
    tube([(-W + .13, y0 - .32, z1 + .02), (-W + .13, y1 + .3, z1 + .02)], .012, rod, straight=True)
    for y in (y0 - .3, y1 + .28): cyl(.02, .03, (-W + .13, y, z1 + .02), rod, rot=(math.pi / 2, 0, 0), seg=20); tube([(-W, y, z1 + .02), (-W + .13, y, z1 + .02)], .007, rod, straight=True)


def terrace(a, b, tile):
    """Terraza al otro lado del ventanal: une el piso con el jardín."""
    quad(2.2, b - a + 3, (-W - .22 - 1.1, (a + b) / 2, -.03), (0, 0, 0), tile)


def lamp_shade(at, r1, r2, h, bulb, color='#ffb469', glow=2.2):
    m = mat('pantalla', '#ffe2b8', rough=1, emit=glow, bake='#e8dccb')
    ob = cyl(r1, h, at, m, r2=r2, caps=False, seg=48)
    ob.visible_shadow = True
    light('POINT', (at[0], at[1], at[2]), color, bulb, size=.05)
    return ob


def books(at, specs, rot=0):
    z = at[2]
    for i, (w, d, h, c) in enumerate(specs):
        r = rot + (i % 2) * .16 - .05
        box((w - .006, d - .006, h - .006), (at[0], at[1], z + h / 2), mat('papel', '#d9d0bd', 'plaster', 6), bevel=.001, rot=(0, 0, r))
        cover = mat('libro' + c, c, rough=.6)
        box((w, d, .003), (at[0], at[1], z + .0015), cover, bevel=.001, rot=(0, 0, r)); box((w, d, .003), (at[0], at[1], z + h - .0015), cover, bevel=.001, rot=(0, 0, r))
        z += h


def sofa(at, fabric, w=2.3):
    x, y, _ = at
    legs = mat('negro', '#141416', rough=.35, metal=.8)
    base = [box((w - .06, .86, .13), (x, y, .245), fabric, bevel=.02, seg=3)]
    box((w - .1, .8, .03), (x, y, .17), legs, bevel=.004)
    for s in (-1, 1):
        base.append(cushion((.19, .92, .4), (x + s * (w / 2 - .095), y, .42), fabric, pressure=3, shrink=-.03, bevel=.03, cuts=22, seed=s, soft=.22))
        for f in (-1, 1):
            box((.03, .05, .16), (x + s * (w / 2 - .12), y + f * .36, .08), legs, bevel=.004)
    base.append(cushion((w - .36, .16, .5), (x, y + .37, .55), fabric, pressure=3, shrink=-.03, bevel=.035, cuts=30, seed=5, soft=.2))
    cw = (w - .38) / 2
    for s in (-1, 1):
        base.append(cushion((cw - .006, .74, .17), (x + s * cw / 2, y - .1, .4), fabric, pressure=4.5, shrink=-.05, bevel=.035, cuts=30, seed=s + 8, soft=.42))
        base.append(cushion((cw - .012, .19, .46), (x + s * cw / 2, y + .19, .7), fabric, rot=(-.17, 0, s * .008), pressure=5, shrink=-.07, bevel=.04, cuts=30, seed=s + 12, soft=.5))
    return base


def pillow(size, at, material, rot, seed=0):
    return cushion((size[0], .03, size[1]), at, material, rot=rot, pressure=size[2], shrink=-.05, bevel=0, cuts=28, seed=seed)


def vase(at, clay, twig, bud, n=7, seed=1):
    rnd = random.Random(seed)
    lathe([(0, 0), (.05, 0), (.088, .05), (.095, .11), (.062, .175), (.028, .215), (.026, .25), (.037, .268), (.031, .266), (.02, .24)], at, clay)
    for i in range(n):
        a = rnd.uniform(0, 6.28); lean = rnd.uniform(.06, .2); h = rnd.uniform(.3, .52)
        P = [(at[0] + math.cos(a) * lean * t ** 1.6 + rnd.uniform(-.008, .008), at[1] + math.sin(a) * lean * t ** 1.6 + rnd.uniform(-.008, .008), at[2] + .2 + h * t) for t in (0, .33, .66, 1)]
        tube(P, .0016, twig, seg=6)
        for k in range(9):
            t = .35 + .65 * k / 8; j = min(int(t * 3), 2); u = t * 3 - j
            c = [P[j][q] * (1 - u) + P[j + 1][q] * u for q in range(3)]
            bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=6, radius=.0085)
            me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); o = new('b', me)
            o.scale = (1, 1, 1.5); o.location = (c[0] + rnd.uniform(-.008, .008), c[1] + rnd.uniform(-.008, .008), c[2]); o.rotation_euler = (rnd.uniform(-.6, .6), rnd.uniform(-.6, .6), 0)
            finish(freeze(o), bud, smooth=80)


def sala():
    steel = mat('negro', '#141416', rough=.35, metal=.8)
    fabric = mat('tela', '#5c5c5f', 'weave', 5, rough=1, bake='#8a8784')
    dark = mat('acento', '#2f3034', 'weave', 5, rough=1, bake='#77736e')
    wool = mat('claro', '#cdbda2', 'knit', 5, rough=1)
    oak = mat('roble', '#a5774c', 'wood', 1.1, rough=.5)
    wall = mat('muro', '#5a5a59', 'plaster', .5, rough=.92, bake='#8f8c87')
    side = mat('muro2', '#b5aca0', 'plaster', .5, rough=.92, bake='#aaa49b'); trim = mat('moldura', '#d9d4ca', rough=.6)
    shell(wall, side, side, mat('piso', '#b08a62', 'planks', .6, rough=.36), mat('techo', '#dcd8d0', 'plaster', .5), skirt=trim,
          win=(-5.4, -.95, 0, 2.42), frame=dict(panes=4, mat=steel, t=.05), door=-4.55)
    cove(mat('techo', '#dcd8d0', 'plaster', .5), mat('tira', '#ffffff', emit=1, glow='led')); terrace(-5.4, -.95, mat('terraza', '#8f7a63', 'planks', .9, rough=.7))
    curtains(-5.4, -.95, 2.6, mat('cortina', '#cfc6b8', 'weave', 6, rough=1, bake='#cfc9c0'), steel)
    box((3.1, 2.1, .02), (0, -1.45, .01), mat('tapete', '#c2b49d', 'rug', 1.6, rough=1, bake='#aaa39a'), bevel=.008)
    body = sofa((0, -.56, 0), fabric)
    pillow((.5, .5, 9), (-.66, -.6, .7), wool, (-.38, .06, .2), 1)
    pillow((.48, .48, 9), (.72, -.55, .7), dark, (-.36, -.08, -.22), 2)
    drape((.62, 1.55), (.4, -.62, 1.02), wool, body, frames=70, cuts=70, thick=.012, rot=.08, bend=.25, crumple=.03, seed=3)
    # Mesa lateral, jarrón y libros
    tx, ty = 1.52, -.5
    box((.46, .46, .032), (tx, ty, .5), oak, bevel=.004)
    for s in (-1, 1): box((.036, .42, .484), (tx + s * .19, ty, .242), oak, bevel=.003, grain='z')
    box((.344, .4, .022), (tx, ty, .16), oak, bevel=.003)
    clay = mat('barro', '#d8cfc0', 'plaster', 3, rough=.8)
    vase((tx + .07, ty + .05, .516), clay, mat('rama', '#5e4630', rough=.9), mat('brote', '#e9dfcb', rough=1))
    books((tx - .09, ty - .12, .516), [(.2, .14, .024, '#7a3830'), (.18, .13, .02, '#26343a')], .3)
    # Lámpara de pie
    lx, ly = 2.12, -.42
    cyl(.15, .02, (lx, ly, .01), steel, seg=48); cyl(.01, 1.42, (lx, ly, .72), steel, seg=16, bevel=0)
    lamp_shade((lx, ly, 1.55), .22, .18, .32, 26)
    # Mesa de centro
    cx, cy = 0, -1.75
    cyl(.44, .03, (cx, cy, .36), oak, seg=72, bevel=.006)
    for a in range(3):
        q = a * 2.094 + .4; cyl(.016, .36, (cx + .28 * math.cos(q), cy + .28 * math.sin(q), .175), steel, rot=(.16 * -math.sin(q), .16 * math.cos(q), 0), seg=16)
    lathe([(0, .006), (.07, .004), (.12, .03), (.145, .065), (.139, .066), (.112, .036), (.06, .014), (0, .014)], (cx + .12, cy + .08, .375), clay)
    books((cx - .16, cy - .06, .376), [(.28, .21, .026, '#c9c2b4'), (.25, .18, .022, '#b4552f')], -.2)
    # Fondo del cuarto: librero y sillón, para cuando el cliente se da la vuelta
    bx = 1.3
    for z in (.02, .42, .82, 1.22, 1.62, 2.02): box((1.7, .32, .028), (bx, -D + .17, z), oak, bevel=.002)
    for x in (-.836, 0, .836): box((.028, .32, 2.03), (bx + x, -D + .17, 1.02), oak, bevel=.002, grain='z')
    rnd = random.Random(4)
    for z in (.434, .834, 1.234, 1.634):
        for s in (-1, 1):
            x = bx + (s - 1) * .41 + .02 if s == 1 else bx - .8
            end = x + rnd.uniform(.3, .6)
            while x < end:
                w = rnd.uniform(.018, .045); h = rnd.uniform(.2, .31)
                box((w, rnd.uniform(.15, .21), h), (x + w / 2, -D + .16, z + h / 2), mat('libro' + (c := rnd.choice(['#7a3830', '#26343a', '#c9c2b4', '#b4552f', '#3f4a3c', '#8c7a5c'])), c, rough=.6), bevel=.002)
                x += w + .001
    lathe([(0, 0), (.06, 0), (.1, .08), (.07, .18), (.05, .2)], (bx + .6, -D + .17, 1.236), clay)
    # Lo que se ve al voltear: butaca con lámpara de arco, aparador, puerta, plantas y molduras
    armchair((-1.55, -5.35, 0), 2.55, dark, oak, 40); cushion((.42, .1, .3), (-1.5, -5.42, .62), wool, rot=(-.35, 0, 2.55), pressure=7, shrink=-.08, bevel=0, cuts=22, seed=50, soft=.8)
    cyl(.2, .025, (-.85, -6.0, .4), oak, seg=48); cyl(.014, .4, (-.85, -6.0, .2), steel, seg=16); cyl(.12, .012, (-.85, -6.0, .008), steel, seg=40); books((-.85, -6.0, .413), [(.2, .15, .022, '#3f4a3c'), (.17, .13, .018, '#c9c2b4')], .5)
    cyl(.16, .02, (-2.55, -6.0, .01), steel, seg=48); tube([(-2.55, -6.0, .02), (-2.55, -6.0, 1.5), (-2.3, -5.88, 1.86), (-1.95, -5.7, 1.8)], .011, steel, seg=14)
    lathe([(.03, .16), (.09, .13), (.15, .06), (.17, 0)], (-1.95, -5.7, 1.62), steel, soft=False); cyl(.05, .06, (-1.95, -5.7, 1.68), mat('foco', '#ffe9cf', emit=9), seg=20); light('SPOT', (-1.95, -5.7, 1.63), '#ffc98f', 60, size=.05, to=(-1.7, -5.45, 0), spot=120)
    leaf = mat('hoja2', '#456b3f', rough=.5); stem = mat('tallo', '#4d5a35', rough=.7)
    plant((-2.72, -.42, 0), 1.35, clay, leaf, stem, 15, .24, 5); plant((2.72, -5.95, 0), .95, mat('canasta', '#b08d5f', 'rug', 9, rough=.95), leaf, stem, 14, .3, 9, .5)
    # Aparador flotante con objetos
    ax, ay = W - .22, -2.35
    box((.42, 1.9, .46), (ax, ay, .42), oak, bevel=.004, grain='y')
    for i in range(3): box((.012, .616, .42), (ax - .213, ay - .632 + i * .632, .42), oak, bevel=.004, grain='y'); box((.012, .14, .01), (ax - .222, ay - .632 + i * .632, .59), steel, bevel=.002)
    for q in (-1, 1): box((.36, .04, .19), (ax, ay + q * .8, .095), steel, bevel=.003)
    vase((ax, ay + .66, .65), clay, mat('rama', '#5e4630', rough=.9), mat('brote', '#e9dfcb', rough=1), 6, 7); books((ax, ay - .1, .65), [(.24, .18, .026, '#26343a'), (.22, .16, .022, '#b4552f'), (.18, .14, .02, '#d9d3c6')], .1)
    lathe([(0, .004), (.05, .004), (.09, .03), (.12, .08), (.114, .08), (.086, .036), (0, .012)], (ax, ay + .24, .65), clay)
    cyl(.05, .02, (ax, ay - .68, .66), steel, seg=32); cyl(.008, .24, (ax, ay - .68, .78), steel, seg=12, bevel=0); lamp_shade((ax, ay - .68, .98), .13, .1, .2, 12)
    panels(-3.95, -.12, 3, side); door(-4.55, trim, trim, steel); plate((W - .004, -3.93, 1.1), 'x', trim, 1); plate((.2, -D + .004, .32), 'y', trim); plate((2.75, -.004, .32), 'y', trim)
    # Luz: día por el ventanal, focos cálidos y tira de color
    sky('#cfe0f5', 1.0)
    light('AREA', (-W - .5, -3.2, 1.35), '#f1f3f6', 330, size=4.4, sy=2.3, to=(0, -2.8, 1), layer='dia')
    light('SUN', (-6, -4, 5), '#fff0d8', 3.4, to=(-1.6, -2.2, 0), angle=.02, layer='dia')
    for sx in (-.75, .75): light('SPOT', (sx, -1.25, 2.72), '#ffe2bd', 110, size=.05, to=(sx, 0, 1.6), spot=85); cyl(.052, .012, (sx, -1.25, H - .004), mat('aro', '#e8e4dc', rough=.5), seg=28); cyl(.04, .014, (sx, -1.25, H - .005), mat('foco', '#ffe9cf', emit=9), seg=24)
    ceiling_spots((-1.9, 0, 1.9), (-3.0, -5.0))
    light('AREA', (0, -.08, .12), '#ffffff', 26, size=2.2, sy=.05, to=(0, -.3, 2), layer='led2'); light('AREA', (ax + .1, ay, .15), '#ffffff', 14, size=.06, sy=1.8, to=(ax - .5, ay, 0), layer='led2'); light('AREA', (0, -D + .1, H - .03), '#ffffff', 40, size=5.9, sy=.05, to=(0, -D + .1, 0), layer='led2')
    return dict(cam=((-1.2, -4.6, 1.5), (0, 0, 1.15)), view='jardin')


def recamara():
    black = mat('negro', '#141416', rough=.35, metal=.8)
    wall = mat('muro', '#4a4847', 'plaster', .5, rough=.95, bake='#8f8c87')
    side = mat('muro2', '#a39a8e', 'plaster', .5, rough=.95, bake='#aaa49b'); trim = mat('moldura', '#cfc9be', rough=.6)
    dark = mat('madera', '#4d3a2c', 'wood', 1.0, rough=.55)
    velvet = mat('acento', '#45403d', 'pile', 3, rough=.95, bake='#77736e')
    linen = mat('tela', '#8a847d', 'weave', 7, rough=1, bake='#a39f9a')
    shell(wall, side, side, mat('piso', '#6b4e39', 'planks', .9, rough=.42), mat('techo', '#cbc6bd', 'plaster', .5), skirt=trim,
          win=(-4.6, -1.2, 0, 2.42), frame=dict(panes=2, mat=black, t=.05), door=-5.2)
    terrace(-4.6, -1.2, mat('terraza', '#8f7a63', 'planks', .9, rough=.7))
    # Cajillo: la luz baja del techo y raspa el muro
    cove(mat('techo', '#cbc6bd', 'plaster', .5), mat('tira', '#ffffff', emit=1, glow='led'))
    light('AREA', (0, -.1, H - .02), '#ffc58c', 60, size=5.8, sy=.08, to=(0, -.1, 0))
    box((3.5, 2.6, .025), (0, -1.75, .0125), mat('tapete', '#8d8781', 'pile', 1.4, rough=1, bake='#aaa39a'), bevel=.01)
    # Cama
    box((2.08, 2.14, .27), (0, -1.12, .175), dark, bevel=.006)
    box((1.96, 2.0, .06), (0, -1.12, .03), black, bevel=.002)
    for s in (-1, 1): cushion((1.02, .11, .7), (s * .513, -.062, .64), velvet, pressure=4, shrink=-.02, bevel=.035, cuts=26, seed=s, soft=.16)
    mattress = box((1.9, 1.96, .26), (0, -1.1, .43), linen, bevel=.05, seg=4)
    drape((2.46, 1.72), (0, -1.36, .64), linen, [mattress, *[o for o in STATIC if o.data.materials[0] == dark][:1]], frames=60, cuts=78, thick=.018, bend=1.2, crumple=.02, seed=2, smooth=3)
    for s in (-1, 1):
        cushion((.72, .15, .46), (s * .47, -.22, .79), linen, rot=(-.42, 0, s * .02), pressure=7, shrink=-.09, bevel=0, cuts=30, seed=s + 3, soft=.85)
        cushion((.7, .14, .44), (s * .45, -.38, .75), mat('claro', '#c9c1b5', 'weave', 7, rough=1), rot=(-.6, 0, s * -.03), pressure=7, shrink=-.09, bevel=0, cuts=30, seed=s + 6, soft=.85)
    cushion((.62, .12, .32), (0, -.55, .71), velvet, rot=(-.62, 0, .02), pressure=7, shrink=-.08, bevel=0, cuts=26, seed=11, soft=.85)
    body = [o for o in STATIC if o.data.materials[0] == linen][:2]
    drape((2.42, .6), (0, -1.66, .74), mat('manta', '#3b3836', 'knit', 5, rough=1, bake='#77736e'), body, frames=55, cuts=84, thick=.014, rot=.03, bend=.4, crumple=.03, seed=6)
    # Burós, lámparas y detalles
    for s in (-1, 1):
        bx = s * 1.42
        box((.58, .42, .028), (bx, -.23, .5), dark, bevel=.003); box((.58, .42, .028), (bx, -.23, .1), dark, bevel=.003)
        for q in (-1, 1): box((.026, .42, .374), (bx + q * .277, -.23, .3), dark, bevel=.002, grain='z')
        box((.522, .02, .17), (bx, -.44, .395), dark, bevel=.004); box((.16, .012, .012), (bx, -.456, .395), black, bevel=.002)
        box((.52, .36, .09), (bx, -.22, .045), black, bevel=.002)
        jar = mat('ceramica', '#3a3431', rough=.28)
        lathe([(0, 0), (.07, 0), (.1, .06), (.112, .13), (.095, .2), (.05, .245), (.03, .26), (.03, .275), (0, .276)], (bx + s * .06, -.2, .514), jar)
        cyl(.008, .12, (bx + s * .06, -.2, .84), black, seg=12, bevel=0)
        lamp_shade((bx + s * .06, -.2, .95), .19, .135, .24, 20, color='#ffb878', glow=2.0)
    books((-1.55, -.33, .514), [(.2, .14, .022, '#c9c2b4'), (.17, .12, .02, '#5b3a33')], .2)
    glass = mat('vidrio', '#cfd6d8', rough=.08)
    lathe([(0, 0), (.032, 0), (.035, .09), (.033, .09), (.03, .006), (0, .006)], (1.28, -.33, .514), glass, soft=False)
    # Cortinas: velo recogido a media ventana, que deja ver el jardín, y cortina pesada
    veil = curtain(-W + .1, -4.7, -3.0, .02, 2.6, mat('velo', '#efeae2', 'weave', 8, rough=1), waves=17, depth=.024, seed=2)
    veil.visible_shadow = veil.visible_diffuse = False  # deja pasar el día, como un velo de verdad
    heavy = mat('cortina', '#4a4541', 'weave', 6, rough=1, bake='#a09a92')
    curtain(-W + .2, -1.5, -.75, .02, 2.62, heavy, waves=6, depth=.05, seed=1); curtain(-W + .2, -5.2, -4.4, .02, 2.62, heavy, waves=6, depth=.05, seed=5)
    tube([(-W + .15, -5.3, 2.64), (-W + .15, -.6, 2.64)], .012, black, straight=True)
    # Banca al pie, clóset y espejo al fondo
    cushion((1.3, .42, .12), (0, -2.5, .43), velvet, pressure=4, shrink=-.03, bevel=.03, cuts=28, seed=21, soft=.4)
    for q in (-1, 1):
        for r in (-1, 1): box((.03, .03, .38), (q * .58, -2.5 + r * .16, .19), black, bevel=.003)
    box((1.24, .36, .025), (0, -2.5, .365), black, bevel=.003)
    # Clóset de muro a muro, butaca de lectura, cómoda y puerta
    for i in range(7): box((.644, .05, 2.62), (-.98 + i * .65, -D + .17, 1.36), dark, bevel=.004, grain='z'); box((.014, .025, 1.1), (-.98 + i * .65 + (.28 if i % 2 else -.28), -D + .205, 1.15), black, bevel=.003)
    box((4.6, .18, .05), (.97, -D + .09, .025), black, bevel=.002); box((4.62, .2, .11), (.97, -D + .1, H - .055), side, bevel=.002); box((.05, .2, 2.7), (-1.33, -D + .1, 1.36), dark, bevel=.003, grain='z')
    oakleg = mat('pata', '#6b4c33', 'wood', 1, rough=.5); armchair((-2.25, -5.55, 0), 2.45, mat('claro', '#c9c1b5', 'weave', 7, rough=1), oakleg, 60)
    cyl(.14, .02, (-1.62, -6.0, .01), black, seg=48); cyl(.01, 1.36, (-1.62, -6.0, .69), black, seg=16, bevel=0); lamp_shade((-1.62, -6.0, 1.48), .2, .15, .28, 20, color='#ffb878', glow=2.0)
    ax, ay = W - .24, -2.9
    box((.46, 1.5, .74), (ax, ay, .47), dark, bevel=.004, grain='y')
    for i in range(3):
        for q in (-1, 1): box((.014, .73, .226), (ax - .233, ay + q * .372, .22 + i * .243), dark, bevel=.004, grain='y'); box((.014, .16, .012), (ax - .243, ay + q * .372, .22 + i * .243), black, bevel=.002)
    for q in (-1, 1):
        for f in (-1, 1): box((.035, .035, .1), (ax + f * .18, ay + q * .7, .05), black, bevel=.002)
    clay = mat('barro', '#d8cfc0', 'plaster', 3, rough=.8); vase((ax, ay + .48, .84), clay, mat('rama', '#5e4630', rough=.9), mat('brote', '#e9dfcb', rough=1), 7, 3); books((ax, ay - .05, .84), [(.24, .18, .026, '#5b3a33'), (.2, .15, .022, '#c9c2b4')], .15)
    lathe([(0, 0), (.04, 0), (.055, .03), (.05, .09), (.03, .11), (.027, .11), (.04, .085), (0, .02)], (ax, ay - .45, .84), mat('ceramica', '#3a3431', rough=.28))
    plant((2.75, -.62, 0), 1.1, clay, mat('hoja2', '#456b3f', rough=.5), mat('tallo', '#4d5a35', rough=.7), 15, .24, 12)
    panels(-4.6, -.12, 4, side); door(-5.2, trim, trim, black); plate((W - .004, -4.62, 1.1), 'x', trim, 1); plate((2.0, -.004, .32), 'y', trim)
    sky('#c6d2e4', 1.0)
    light('AREA', (-W - .5, -2.9, 1.35), '#eef0f4', 330, size=3.3, sy=2.3, to=(0, -2.4, .9), layer='dia')
    light('SUN', (-6, -4, 5), '#fff0d8', 3.4, to=(-1.6, -1.9, 0), angle=.02, layer='dia')
    for sx in (-.7, .7): light('SPOT', (sx, -1.2, 2.72), '#ffd9b0', 90, size=.05, to=(sx, 0, 1.62), spot=75); cyl(.052, .012, (sx, -1.2, H - .004), mat('aro', '#e8e4dc', rough=.5), seg=28); cyl(.04, .014, (sx, -1.2, H - .005), mat('foco', '#ffe9cf', emit=9), seg=24)
    ceiling_spots((-1.6, 1.6), (-3.3, -5.1))
    for q in (-1, 1): light('AREA', (q * 1.06, -1.12, .06), '#ffffff', 16, size=.06, sy=2.0, to=(q * 2, -1.12, 0), layer='led2')
    light('AREA', (0, -.05, .3), '#ffffff', 22, size=2.0, sy=.04, to=(0, -.05, 2), layer='led2'); light('AREA', (0, -2.22, .06), '#ffffff', 14, size=1.9, sy=.06, to=(0, -3, 0), layer='led2'); light('AREA', (.9, -D + .27, H - .03), '#ffffff', 34, size=4.4, sy=.05, to=(.9, -D + .27, 0), layer='led2')
    return dict(cam=((-1.1, -4.8, 1.55), (0, 0, 1.1)), view='jardin')


def oficina():
    black = mat('negro', '#17171a', rough=.4, metal=.8)
    concrete = mat('muro', '#6f6c69', 'concrete', .5, rough=.86, bake='#8f8c87')
    light_c = mat('muro2', '#aaa59e', 'concrete', .5, rough=.9, bake='#aaa49b'); trim = mat('moldura', '#2b2b2e', rough=.5)
    oak = mat('nogal', '#7a5136', 'wood', 1.0, rough=.45)
    shell(concrete, light_c, light_c, mat('piso', '#96928c', 'floor', .42, rough=.26), mat('techo', '#a8a49f', 'concrete', .4), skirt=trim,
          win=(-5.3, -1.1, .85, 2.45), frame=dict(panes=5, mat=black, t=.04, bars=[1.38, 1.92]), door=-5.45)
    # Escritorio
    dy = -.36
    box((2.15, .68, .035), (0, dy, .745), oak, bevel=.004)
    for i in range(3): box((.705, .02, .1), (-.713 + i * .713, dy - .33, .675), oak, bevel=.003)
    box((2.13, .6, .02), (0, dy, .635), oak, bevel=.002)
    for s in (-1, 1): box((.02, .66, .1), (s * 1.064, dy, .675), oak, bevel=.002)
    for s in (-1, 1):
        x = s * 1.02
        for r in (-1, 1): box((.035, .035, .625), (x, dy + r * .3, .3125), black, bevel=.003)
        box((.035, .6, .035), (x, dy, .018), black, bevel=.003); box((.035, .6, .03), (x, dy, .61), black, bevel=.003)
    top = .7635
    # Computadora portátil
    alu = mat('aluminio', '#a9abb0', rough=.35, metal=.9); lx, ly, r = .1, -.4, .12
    def rel(dx, dy_, z): return (lx + dx * math.cos(r) - dy_ * math.sin(r), ly + dx * math.sin(r) + dy_ * math.cos(r), z)
    box((.32, .222, .013), rel(0, 0, top + .0085), alu, bevel=.004, rot=(0, 0, r))
    keys = mat('teclas', '#1c1c1f', rough=.7)
    for i in range(12):
        for j in range(5): box((.0205, .0165, .003), rel(-.13 + i * .0236, .08 - j * .0195, top + .0162), keys, bevel=0, rot=(0, 0, r))
    box((.1, .06, .001), rel(0, -.068, top + .0155), mat('touchpad', '#8f9196', rough=.3, metal=.8), bevel=0, rot=(0, 0, r))
    tilt = -.32
    box((.32, .008, .212), rel(0, .112 + .033, top + .114), alu, bevel=.003, rot=(tilt, 0, r))
    box((.304, .002, .192), rel(0, .112 + .0275, top + .1145), mat('pantalla_off', '#0b0c10', rough=.12), bevel=0, rot=(tilt, 0, r))
    # Taza, libreta, pluma y suculenta
    mug = mat('taza', '#2b2b2e', rough=.35)
    lathe([(0, 0), (.037, 0), (.041, .01), (.041, .09), (.037, .09), (.037, .012), (0, .012)], (.47, -.36, top), mug, soft=False)
    tube([(.51, -.36, top + .07), (.535, -.36, top + .066), (.538, -.36, top + .04), (.51, -.36, top + .024)], .0055, mug, seg=12)
    cyl(.036, .001, (.47, -.36, top + .075), mat('cafe', '#1d0f08', rough=.15), seg=32, bevel=0)
    books((.62, -.47, top), [(.23, .16, .018, '#1d1f23')], -.25)
    tube([(.55, -.5, top + .022), (.68, -.44, top + .022)], .0042, alu, seg=10, straight=True)
    px, py = -.78, -.28
    lathe([(0, 0), (.05, 0), (.066, .02), (.07, .07), (.062, .105), (.056, .105), (.054, .09), (0, .09)], (px, py, top), mat('barro', '#d5ccbe', 'plaster', 3, rough=.8))
    leaf = mat('hoja', '#6f8a68', rough=.55); rnd = random.Random(2)
    for ring, (n, tilt_, ln) in enumerate([(9, .35, .075), (8, .7, .068), (6, 1.05, .055), (4, 1.35, .04)]):
        for i in range(n):
            a = 6.283 * i / n + ring * .4 + rnd.uniform(-.08, .08)
            bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=8, radius=.5)
            for v in bm.verts:
                t = v.co.x + .5; k = math.sin(min(1, t * 1.02) ** .75 * math.pi) ** .6 if 0 < t < 1 else 0
                v.co.y *= .36 * (.35 + .65 * k); v.co.z = v.co.z * .16 * (1 - .4 * t) + .22 * t * t; v.co.x = t
            me = bpy.data.meshes.new('h'); bm.to_mesh(me); bm.free(); o = new('h', me)
            o.scale = (ln, ln, ln); o.rotation_euler = (0, -tilt_, a); o.location = (px, py, top + .1)
            finish(freeze(o), leaf, smooth=80)
    # Silla: asiento de cuero con patas de metal
    leather = mat('tela', '#6b4630', 'leather', 3, rough=.55, bake='#7d7067'); sx, sy = -.32, -1.12
    cushion((.5, .48, .09), (sx, sy, .47), leather, rot=(0, 0, .25), pressure=5, shrink=-.03, bevel=.03, cuts=24, seed=3, soft=.5)
    cr, sr = math.cos(.25), math.sin(.25)
    def ch(dx, d, z): return (sx + dx * cr - d * sr, sy + dx * sr + d * cr, z)
    cushion((.5, .08, .36), ch(0, -.24, .73), leather, rot=(.16, 0, .25), pressure=5, shrink=-.03, bevel=.03, cuts=24, seed=4, soft=.5)
    for s in (-1, 1):
        tube([ch(s * .22, .2, .43), ch(s * .25, .24, .0)], .011, black, straight=True)
        tube([ch(s * .24, -.3, .86), ch(s * .235, -.22, .43), ch(s * .25, -.27, .0)], .011, black, straight=True)
        tube([ch(s * .22, .2, .43), ch(s * .235, -.22, .43)], .011, black, straight=True)
    # Riel con focos, viga y ducto
    box((3.6, .035, .03), (0, -1.3, H - .1), black, bevel=.002)
    for sx_ in (-1.2, -.4, .4, 1.2):
        cyl(.034, .13, (sx_, -1.27, H - .2), black, rot=(.75, 0, 0), seg=28); cyl(.028, .004, (sx_, -1.225, H - .249), mat('foco', '#ffe9cf', emit=9), rot=(.75, 0, 0), seg=24, bevel=0)
        light('SPOT', (sx_, -1.2, H - .27), '#ffdcb4', 120, size=.04, to=(sx_, 0, 1.45), spot=78)
    box((2 * W, .16, .2), (0, -2.9, H - .1), black, bevel=.004)
    cyl(.17, 2 * W, (0, -4.1, H - .24), mat('ducto', '#5b5c60', rough=.4, metal=.85), rot=(0, math.pi / 2, 0), seg=40, bevel=0)
    for i in range(7): cyl(.176, .025, (-2.8 + i * .93, -4.1, H - .24), mat('ducto', '#5b5c60'), rot=(0, math.pi / 2, 0), seg=40, bevel=0)
    # Fondo: repisas con libros y mesa de juntas
    for z in (.3, .8, 1.3, 1.8): box((2.2, .3, .03), (.9, -D + .16, z), oak, bevel=.002)
    for x in (-.19, 1.99): 
        for q in (.04, .28): box((.025, .025, 2.0), (x, -D + q, 1.0), black, bevel=.002)
    rnd = random.Random(8)
    for z in (.316, .816, 1.316):
        x = -.1 + rnd.uniform(0, .2)
        while x < 1.7:
            if rnd.random() < .16: x += rnd.uniform(.12, .3); continue
            w = rnd.uniform(.018, .045); h = rnd.uniform(.2, .3); c = rnd.choice(['#d9d3c6', '#26343a', '#c9c2b4', '#8c3f2a', '#3f4a3c', '#8c7a5c'])
            box((w, rnd.uniform(.15, .21), h), (x, -D + .15, z + h / 2), mat('libro' + c, c, rough=.6), bevel=.002); x += w + .002
    for z, c in ((1.846, '#d5ccbe'), (1.316, '#3a3431')): lathe([(0, 0), (.06, 0), (.1, .08), (.07, .18), (.05, .2)], (1.55 if z > 1.5 else .02, -D + .16, z), mat('jarron' + c, c, rough=.6))
    # Plantas, sala de espera, lámparas colgantes, persiana y puerta
    clay = mat('barro', '#d5ccbe', 'plaster', 3, rough=.8); leaf_, stem_ = mat('hoja2', '#456b3f', rough=.5), mat('tallo', '#4d5a35', rough=.7)
    plant((-2.55, -.62, 0), 1.55, clay, leaf_, stem_, 16, .24, 5); plant((-2.6, -5.85, 0), 1.1, mat('maceta', '#33343a', rough=.6), leaf_, stem_, 15, .3, 8, .5)
    accent = mat('acento', '#3c4148', 'weave', 5, rough=1, bake='#77736e'); wool = mat('claro', '#c9bda8', 'knit', 5, rough=1)
    box((1.9, 2.5, .018), (2.15, -2.75, .009), mat('tapete', '#8c8379', 'rug', 1.6, rough=1, bake='#aaa39a'), bevel=.006)
    mark = len(STATIC); sofa((0, 0, 0), leather, 1.9)
    from mathutils import Matrix
    turn = Matrix.Translation((W - .52, -2.75, 0)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z')
    for o in STATIC[mark:]: o.data.transform(turn)
    pillow((.46, .46, 9), (W - .56, -2.1, .7), accent, (-.36, 0, -math.pi / 2 + .15), 1); pillow((.44, .44, 9), (W - .54, -3.42, .69), wool, (-.38, 0, -math.pi / 2 - .18), 2)
    cyl(.33, .025, (1.55, -2.75, .37), oak, seg=64, bevel=.005)
    for a in range(3): q = a * 2.094; tube([(1.55 + .24 * math.cos(q), -2.75 + .24 * math.sin(q), .36), (1.55 + .3 * math.cos(q), -2.75 + .3 * math.sin(q), 0)], .009, black, straight=True)
    books((1.5, -2.8, .383), [(.26, .2, .022, '#26343a'), (.22, .16, .02, '#c9c2b4')], .4); lathe([(0, .004), (.05, .004), (.075, .03), (.07, .075), (.064, .075), (.066, .034), (0, .012)], (1.72, -2.62, .383), clay)
    # Mesa de juntas con lámparas colgantes
    mx, my = -.55, -4.75
    box((1.7, .8, .035), (mx, my, .735), oak, bevel=.005)
    for q in (-1, 1): tube([(mx + q * .72, my - .32, 0), (mx + q * .72, my - .32, .72), (mx + q * .72, my + .32, .72), (mx + q * .72, my + .32, 0)], .018, black, straight=True)
    for q in (-.38, .38):
        tube([(mx + q, my, H), (mx + q, my, 2.2)], .004, black, seg=6, straight=True); lathe([(.02, .2), (.045, .18), (.13, .06), (.16, 0), (.155, 0), (.125, .055), (.03, .17)], (mx + q, my, 2.0), black, soft=False)
        cyl(.04, .05, (mx + q, my, 2.06), mat('foco', '#ffe9cf', emit=9), seg=20); light('SPOT', (mx + q, my, 2.02), '#ffcf98', 55, size=.05, to=(mx + q, my, 0), spot=125)
    for q in (-.4, .4):
        for f in (-1, 1):
            cx_, cy_ = mx + q, my + f * .66
            cyl(.18, .03, (cx_, cy_, .47), leather, seg=40, bevel=.01)
            for k in range(4): u = k * 1.571 + .785; tube([(cx_ + .12 * math.cos(u), cy_ + .12 * math.sin(u), .455), (cx_ + .19 * math.cos(u), cy_ + .19 * math.sin(u), 0)], .009, black, straight=True)
    books((mx - .3, my + .1, .753), [(.3, .22, .012, '#e4dfd4'), (.21, .15, .018, '#8c3f2a')], .3)
    # Persiana recogida arriba de la ventana
    box((.07, 4.24, .07), (-W + .06, -3.2, 2.55), black, bevel=.006)
    for i in range(9): box((.05, 4.18, .004), (-W + .06, -3.2, 2.5 - i * .011), mat('persiana', '#b9b2a6', rough=.5), bevel=0)
    door(-5.45, trim, trim, mat('aluminio', '#a9abb0', rough=.35, metal=.9)); plate((W - .004, -4.85, 1.1), 'x', mat('placa', '#d9d4ca', rough=.5), 1); plate((1.6, -.004, .32), 'y', mat('placa', '#d9d4ca', rough=.5))
    # Tira de color a la vista, en la esquina del techo y bajo el escritorio
    box((2 * W - .06, .02, .016), (0, -.016, H - .02), mat('tira', '#ffffff', emit=1, glow='led'), bevel=0); light('AREA', (0, -.05, H - .03), '#ffffff', 60, size=6, sy=.05, to=(0, -.05, 0), layer='led')
    light('AREA', (0, -.06, .6), '#ffffff', 26, size=2.0, sy=.04, to=(0, -.1, 0), layer='led2'); light('AREA', (0, -D + .06, H - .03), '#ffffff', 44, size=6, sy=.05, to=(0, -D + .06, 0), layer='led2'); light('AREA', (W - .06, -2.75, .12), '#ffffff', 14, size=.05, sy=1.8, to=(W - .1, -2.75, 2), layer='led2')
    sky('#cfdcf0', 1.0)
    light('AREA', (-W - .5, -3.2, 1.7), '#e6eefc', 300, size=4.2, sy=1.6, to=(0, -2.8, .6), layer='dia')
    light('SUN', (-6, -5, 5), '#ffeacb', 3.6, to=(-.8, -2.6, 0), angle=.02, layer='dia')
    return dict(cam=((-1.2, -4.4, 1.55), (0, 0, 1.15)), view='ciudad')


ROOMS = dict(sala=sala, recamara=recamara, oficina=oficina)
