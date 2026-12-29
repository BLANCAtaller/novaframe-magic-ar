"""Las tres salas. Medidas tomadas de las fotos que ya usa la tienda (ver rooms.js)."""
import math, random
from base import *

W, D, H = 3.2, 6.4, 2.78   # medio ancho, fondo y alto del cuarto


def shell(wall, side, back, floor, ceil, skirt=None, win=None, frame=None, reveal=.22):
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
        box((2 * W, .014, .09), (0, -.007, .045), skirt, bevel=.003)
        box((.014, D, .09), (W - .007, -D / 2, .045), skirt, bevel=.003)


def lamp_shade(at, r1, r2, h, bulb, color='#ffb469', glow=2.2):
    m = mat('pantalla', '#ffe2b8', rough=1, emit=glow)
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
    fabric = mat('tela', '#5c5c5f', 'weave', 5, rough=1, bump=1.4)
    dark = mat('tela_osc', '#2f3034', 'weave', 5, rough=1, bump=1.4)
    wool = mat('lana', '#cdbda2', 'knit', 5, rough=1, bump=2)
    oak = mat('roble', '#a5774c', 'wood', 1.1, rough=.5)
    wall = mat('muro', '#5a5a59', 'plaster', .5, rough=.92)
    side = mat('muro2', '#a69c8f', 'plaster', .5, rough=.92)
    shell(wall, side, side, mat('piso', '#a19b92', 'floor', .42, rough=.32), mat('techo', '#d8d4cc', 'plaster', .5), skirt=mat('zoclo', '#38383a', rough=.6),
          win=(-5.4, -.55, 0, 2.5), frame=dict(panes=4, mat=steel, t=.05))
    box((3.1, 2.1, .02), (0, -1.45, .01), mat('tapete', '#c2b49d', 'rug', 1.6, rough=1, bump=2.4), bevel=.008)
    body = sofa((0, -.56, 0), fabric)
    pillow((.5, .5, 9), (-.66, -.6, .7), wool, (-.38, .06, .2), 1)
    pillow((.48, .48, 9), (.72, -.55, .7), dark, (-.36, -.08, -.22), 2)
    drape((.62, 1.55), (.4, -.62, 1.02), mat('manta', '#d6c8b0', 'knit', 5, rough=1, bump=2), body, frames=70, cuts=70, thick=.012, rot=.08, bend=.25, crumple=.03, seed=3)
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
    # Luz: día por el ventanal y foco cálido al muro
    sky('#cfe0f5', 1.0)
    light('AREA', (-W - .5, -3, 1.4), '#f1f3f6', 340, size=4.7, sy=2.4, to=(0, -2.6, 1))
    light('SUN', (-6, -4, 5), '#fff0d8', 1.5, to=(-1.2, -2.6, 0), angle=.03)
    for sx in (-.75, .75): light('SPOT', (sx, -1.25, 2.72), '#ffe2bd', 110, size=.05, to=(sx, 0, 1.6), spot=85); cyl(.045, .012, (sx, -1.25, H - .005), mat('foco', '#ffe9cf', emit=9), seg=24)
    return dict(cam=((-1.2, -4.6, 1.5), (0, 0, 1.15)), view='jardin')


def recamara():
    black = mat('negro', '#141416', rough=.35, metal=.8)
    wall = mat('muro', '#4a4847', 'plaster', .5, rough=.95)
    side = mat('muro2', '#8d857b', 'plaster', .5, rough=.95)
    dark = mat('madera', '#4d3a2c', 'wood', 1.0, rough=.55)
    velvet = mat('terciopelo', '#45403d', 'pile', 3, rough=.95, bump=.6)
    linen = mat('lino', '#75706b', 'weave', 7, rough=1, bump=.7)
    shell(wall, side, side, mat('piso', '#6b4e39', 'planks', .9, rough=.42), mat('techo', '#a8a29a', 'plaster', .5), skirt=mat('zoclo', '#2c2a2a', rough=.6),
          win=(-4.6, -1.2, 0, 2.5), frame=dict(panes=2, mat=black, t=.05))
    # Cajillo: la luz baja del techo y raspa el muro
    box((2 * W, .03, .12), (0, -.2, H - .06), mat('techo', '#a8a29a', 'plaster', .5), bevel=.003)
    light('AREA', (0, -.1, H - .02), '#ffc58c', 60, size=5.8, sy=.08, to=(0, -.1, 0))
    box((3.5, 2.6, .025), (0, -1.75, .0125), mat('tapete', '#7d7873', 'pile', 1.4, rough=1, bump=2), bevel=.01)
    # Cama
    box((2.08, 2.14, .27), (0, -1.12, .175), dark, bevel=.006)
    box((1.96, 2.0, .06), (0, -1.12, .03), black, bevel=.002)
    for s in (-1, 1): cushion((1.02, .11, .7), (s * .513, -.062, .64), velvet, pressure=4, shrink=-.02, bevel=.035, cuts=26, seed=s, soft=.16)
    mattress = box((1.9, 1.96, .26), (0, -1.1, .43), linen, bevel=.05, seg=4)
    drape((2.46, 1.72), (0, -1.36, .64), linen, [mattress, *[o for o in STATIC if o.data.materials[0] == dark][:1]], frames=60, cuts=78, thick=.018, bend=1.2, crumple=.02, seed=2, smooth=3)
    for s in (-1, 1):
        cushion((.72, .15, .46), (s * .47, -.22, .79), linen, rot=(-.42, 0, s * .02), pressure=7, shrink=-.09, bevel=0, cuts=30, seed=s + 3, soft=.85)
        cushion((.7, .14, .44), (s * .45, -.38, .75), mat('lino2', '#928c85', 'weave', 7, rough=1, bump=.7), rot=(-.6, 0, s * -.03), pressure=7, shrink=-.09, bevel=0, cuts=30, seed=s + 6, soft=.85)
    cushion((.62, .12, .32), (0, -.55, .71), velvet, rot=(-.62, 0, .02), pressure=7, shrink=-.08, bevel=0, cuts=26, seed=11, soft=.85)
    body = [o for o in STATIC if o.data.materials[0] == linen][:2]
    drape((2.42, .6), (0, -1.66, .74), mat('manta', '#3b3836', 'knit', 5, rough=1, bump=2), body, frames=55, cuts=84, thick=.014, rot=.03, bend=.4, crumple=.03, seed=6)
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
    # Cortinas: velo claro y cortina pesada
    veil = curtain(-W + .1, -4.75, -1.05, .02, 2.62, mat('velo', '#e6e0d6', 'weave', 8, rough=1, emit=.9), waves=26, depth=.022, seed=2)
    veil.visible_shadow = veil.visible_diffuse = False  # deja pasar el día, como un velo de verdad
    heavy = mat('cortina', '#4a4541', 'weave', 6, rough=1)
    curtain(-W + .2, -1.5, -.75, .02, 2.64, heavy, waves=6, depth=.05, seed=1); curtain(-W + .2, -5.2, -4.4, .02, 2.64, heavy, waves=6, depth=.05, seed=5)
    tube([(-W + .15, -5.3, 2.66), (-W + .15, -.6, 2.66)], .012, black, straight=True)
    # Banca al pie, clóset y espejo al fondo
    cushion((1.3, .42, .12), (0, -2.5, .43), velvet, pressure=4, shrink=-.03, bevel=.03, cuts=28, seed=21, soft=.4)
    for q in (-1, 1):
        for r in (-1, 1): box((.03, .03, .38), (q * .58, -2.5 + r * .16, .19), black, bevel=.003)
    box((1.24, .36, .025), (0, -2.5, .365), black, bevel=.003)
    for i in range(5): box((.6, .04, 2.45), (-.4 + i * .606, -D + .05, 1.24), dark, bevel=.004, grain='z'); box((.012, .02, .3), (-.4 + i * .606 + .25, -D + .078, 1.1), black, bevel=.002)
    cushion((.7, .7, .4), (-2.0, -D + .75, .22), velvet, pressure=4, shrink=-.04, bevel=.06, cuts=22, seed=30, soft=.45)
    sky('#c6d2e4', 1.0)
    light('AREA', (-W - .5, -2.9, 1.4), '#e8edf4', 620, size=3.4, sy=2.4, to=(0, -2.4, .9))
    for sx in (-.7, .7): light('SPOT', (sx, -1.2, 2.72), '#ffd9b0', 90, size=.05, to=(sx, 0, 1.62), spot=75); cyl(.045, .012, (sx, -1.2, H - .005), mat('foco', '#ffe9cf', emit=9), seg=24)
    return dict(cam=((-1.1, -4.8, 1.55), (0, 0, 1.1)), view='velo')


def oficina():
    black = mat('negro', '#17171a', rough=.4, metal=.8)
    concrete = mat('concreto', '#6f6c69', 'concrete', .5, rough=.85)
    light_c = mat('concreto2', '#a19d97', 'concrete', .5, rough=.9)
    oak = mat('nogal', '#7a5136', 'wood', 1.0, rough=.45)
    shell(concrete, light_c, light_c, mat('piso', '#96928c', 'floor', .42, rough=.26), mat('techo', '#8f8c88', 'concrete', .4),
          win=(-5.3, -1.1, .85, 2.45), frame=dict(panes=5, mat=black, t=.04, bars=[1.38, 1.92]))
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
    leather = mat('cuero', '#6b4630', 'leather', 3, rough=.5, bump=.8); sx, sy = -.32, -1.12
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
    # Planta grande junto a la ventana
    gx, gy = -2.55, -.62
    lathe([(0, 0), (.15, 0), (.19, .06), (.2, .3), (.19, .34), (.175, .34), (.17, .3), (0, .29)], (gx, gy, 0), mat('barro', '#d5ccbe', 'plaster', 3, rough=.8))
    big = mat('hoja2', '#3f5f3c', rough=.45); rnd = random.Random(5)
    for i in range(15):
        a = i * 2.4; h = .5 + .075 * i; ln = rnd.uniform(.26, .4); el = rnd.uniform(.1, .7)
        s0 = (gx, gy, .3); s1 = (gx + .05 * math.cos(a), gy + .05 * math.sin(a), .3 + h * .6); s2 = (gx + .16 * math.cos(a), gy + .16 * math.sin(a), .3 + h)
        tube([s0, s1, s2], .006, mat('tallo', '#4d5a35', rough=.7), seg=6)
        bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=10, y_segments=6, size=.5)
        for v in bm.verts:
            t = v.co.x + .5; k = math.sin(math.pi * t ** .7) ** .8 if 0 < t < 1 else 0; w_ = v.co.y * 2
            v.co.y = w_ * .24 * (k + .02); v.co.z = abs(w_) * .06 * k - .35 * t * t + .015 * math.sin(t * 22) * abs(w_); v.co.x = t
        me = bpy.data.meshes.new('h'); bm.to_mesh(me); bm.free(); o = new('h', me)
        m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .008
        o.scale = (ln, ln, ln); o.rotation_euler = (rnd.uniform(-.2, .2), -el, a); o.location = s2; finish(freeze(o), big, smooth=80)
    sky('#cfdcf0', 1.0)
    light('AREA', (-W - .5, -3.2, 1.7), '#e6eefc', 300, size=4.2, sy=1.6, to=(0, -2.8, .6))
    light('SUN', (-6, -5, 5), '#ffeacb', 3.2, to=(-.8, -2.6, 0), angle=.03)
    return dict(cam=((-1.2, -4.4, 1.55), (0, 0, 1.15)), view='ciudad')


ROOMS = dict(sala=sala, recamara=recamara, oficina=oficina)
