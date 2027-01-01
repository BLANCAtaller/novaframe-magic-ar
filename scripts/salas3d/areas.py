"""Otras áreas para ver los cuadros: comedor y cafetería. Usan las mismas medidas de cuarto que salas.py."""
from mathutils import Matrix
from salas import *
import salas


def again(mark, spots):
    """Repite lo modelado desde `mark` en otros lugares: (x, y, giro). Inflar cada cojín de nuevo costaría minutos."""
    made = STATIC[mark:]
    for x, y, r in spots[1:]:
        for o in made:
            c = new(o.name, o.data.copy()); c['grain'] = o.get('grain', 'x'); c.data.transform(Matrix.Translation((x, y, 0)) @ Matrix.Rotation(r, 4, 'Z')); STATIC.append(c)
    x, y, r = spots[0]
    for o in made: o.data.transform(Matrix.Translation((x, y, 0)) @ Matrix.Rotation(r, 4, 'Z'))


def chair(fabric, wood, seed=0):
    """Silla de comedor tapizada, centrada en el origen; mira hacia +y (la mesa)."""
    cushion((.46, .45, .075), (0, 0, .465), fabric, pressure=4, shrink=-.03, bevel=.025, cuts=16, seed=seed, soft=.4)
    box((.44, .43, .03), (0, 0, .425), wood, bevel=.006)
    # Respaldo curvo: abraza la espalda y se ve ligero desde atrás
    bm = bmesh.new(); nu, nv = 14, 7; V = []
    for j in range(nv + 1):
        t = j / nv; row = []
        for i in range(nu + 1):
            a = (i / nu - .5) * 1.75; r = .27
            row.append(bm.verts.new((r * math.sin(a) * (1 - .04 * t), -r * math.cos(a) + .035 - .05 * t, .6 + .25 * t + .02 * math.cos(a * 1.8) * t)))
        V.append(row)
    for a, b in zip(V, V[1:]):
        for i in range(nu): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    me = bpy.data.meshes.new('r'); bm.to_mesh(me); bm.free(); o = new('r', me)
    m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .042; m.offset = 0
    m = o.modifiers.new('b', 'BEVEL'); m.width = .014; m.segments = 2; m.limit_method = 'ANGLE'
    finish(freeze(o), fabric, smooth=60)
    for q in (-1, 1):
        tube([(q * .195, .185, .42), (q * .215, .215, 0)], .014, wood, straight=True)
        tube([(q * .2, -.19, .42), (q * .225, -.25, 0)], .014, wood, straight=True); tube([(q * .19, -.18, .4), (q * .175, -.205, .7)], .012, wood, straight=True)


def bistro(fabric, metal, seed=0):
    """Silla de café, de metal delgado con asiento tapizado; mira hacia +y."""
    cyl(.2, .03, (0, 0, .445), metal, seg=32, bevel=.006); cushion((.38, .38, .05), (0, 0, .478), fabric, pressure=3, shrink=-.02, bevel=.02, cuts=12, seed=seed, soft=.35)
    for q in (-1, 1): tube([(q * .14, .13, .44), (q * .19, .19, 0)], .0105, metal, straight=True); tube([(q * .15, -.13, .44), (q * .2, -.2, 0)], .0105, metal, straight=True)
    tube([(-.17, -.12, .44), (-.18, -.19, .7), (-.1, -.225, .86), (.1, -.225, .86), (.18, -.19, .7), (.17, -.12, .44)], .0115, metal, seg=10)
    tube([(-.175, -.18, .66), (0, -.225, .665), (.175, -.18, .66)], .009, metal, seg=8); tube([(-.165, -.2, .76), (0, -.235, .765), (.165, -.2, .76)], .009, metal, seg=8)


def round_table(at, top, metal, r=.33):
    x, y, _ = at
    cyl(r, .024, (x, y, .738), top, seg=56, bevel=.006); cyl(r - .02, .01, (x, y, .721), metal, seg=48)
    cyl(.022, .7, (x, y, .36), metal, seg=20, bevel=0); cyl(.2, .016, (x, y, .01), metal, seg=48, bevel=.005); cyl(.05, .05, (x, y, .035), metal, r2=.022, seg=24)


def cup(at, china, coffee=True, r=.04):
    x, y, z = at
    lathe([(0, .003), (.04, .003), (.072, .012), (.07, .015), (.04, .007), (0, .007)], at, china, seg=28, soft=False)
    lathe([(.018, .008), (.03, .02), (r, .045), (r + .001, .062), (r - .003, .062), (r - .004, .046), (0, .044)], at, china, seg=24, soft=False)
    if coffee: cyl(r - .004, .002, (x, y, z + .054), mat('cafe', '#3a1f10', rough=.2), seg=24, bevel=0)
    tube([(x + r - .003, y, z + .054), (x + r + .018, y, z + .05), (x + r + .012, y, z + .03), (x + r - .012, y, z + .026)], .0035, china, seg=6)


def setting(at, rot, china, metal, cloth, glass):
    """Lugar en la mesa: mantelito, dos platos, cubiertos, servilleta y vaso."""
    c, s = math.cos(rot), math.sin(rot); p = lambda x, y, z: (at[0] + x * c - y * s, at[1] + x * s + y * c, at[2] + z)
    cyl(.18, .004, p(0, 0, .002), cloth, seg=40, bevel=0)
    for r, z in ((.132, .004), (.1, .014)): lathe([(0, 0), (r * .62, 0), (r, .012), (r - .002, .016), (r * .62, .006), (0, .006)], p(0, 0, z), china, seg=36, soft=False)
    box((.06, .15, .012), p(0, 0, .028), mat('servilleta', '#d8cdb9', 'weave', 7, rough=1), rot=(0, 0, rot + .1), bevel=.004)
    for x, w in ((-.165, .012), (.16, .01), (.18, .01)): box((w, .19, .003), p(x, 0, .006), metal, rot=(0, 0, rot), bevel=.001)
    lathe([(0, 0), (.03, 0), (.036, .1), (.034, .1), (.028, .008), (0, .008)], p(.15, .17, 0), glass, seg=22, soft=False)


def dome(at, metal, r=.17, drop=None, power=45, cord=None):
    """Lámpara colgante de campana, con su cable y su foco."""
    x, y, z = at; tube([(x, y, H), (x, y, z + .2)], .004, cord or metal, seg=6, straight=True); cyl(.045, .02, (x, y, H - .01), metal, seg=24)
    # Media elipse con puntos de sobra: con cinco se le veían las esquinas a contraluz.
    curve = [(math.cos(i * math.pi / 22), math.sin(i * math.pi / 22)) for i in range(11)]
    lathe([(.02, .21), (.03, .198), *[(r * c, .19 * q) for c, q in reversed(curve)], *[((r - .006) * c, .183 * q) for c, q in curve]], at, metal, seg=44, soft=False)
    cyl(.042, .05, (x, y, z + .075), mat('foco', '#ffe9cf', emit=9), seg=20); light('SPOT', (x, y, z + .02), '#ffcf98', power, size=.06, to=(x, y, 0), spot=125)


def comedor():
    black = mat('negro', '#141416', rough=.35, metal=.8); steel = mat('acero', '#b4b6ba', rough=.3, metal=.9)
    oak = mat('roble', '#a5774c', 'wood', 1.1, rough=.5)
    fabric = mat('tela', '#5c5c5f', 'weave', 5, rough=1, bake='#8a8784'); wool = mat('claro', '#cdbda2', 'knit', 5, rough=1)
    wall = mat('muro', '#5a5a59', 'plaster', .5, rough=.92, bake='#8f8c87'); side = mat('muro2', '#b5aca0', 'plaster', .5, rough=.92, bake='#aaa49b'); trim = mat('moldura', '#d9d4ca', rough=.6)
    clay = mat('barro', '#d8cfc0', 'plaster', 3, rough=.8); dark_clay = mat('ceramica', '#3a3431', rough=.28); china = mat('porcelana', '#e9e4da', rough=.3); glass = mat('vidrio', '#cfd6d8', rough=.08)
    leaf, stem = mat('hoja2', '#456b3f', rough=.5), mat('tallo', '#4d5a35', rough=.7)
    shell(wall, side, side, mat('piso', '#b08a62', 'planks', .6, rough=.36), mat('techo', '#dcd8d0', 'plaster', .5), skirt=trim, win=(-4.9, -1.1, 0, 2.42), frame=dict(panes=3, mat=black, t=.05), door=-4.75)
    cove(mat('techo', '#dcd8d0', 'plaster', .5), mat('tira', '#ffffff', emit=1, glow='led')); terrace(-4.9, -1.1, mat('terraza', '#8f7a63', 'planks', .9, rough=.7))
    curtains(-4.9, -1.1, 2.6, mat('cortina', '#cfc6b8', 'weave', 6, rough=1, bake='#cfc9c0'), black, .5)

    # Aparador bajo los cuadros: puertas de duela y, encima, cosas a los lados para dejar libre el centro
    box((2.0, .44, .035), (0, -.24, .8), oak, bevel=.004); box((2.0, .44, .03), (0, -.24, .2), oak, bevel=.004); box((1.94, .02, .57), (0, -.05, .5), oak, bevel=.002)
    for x in (-.985, .985): box((.03, .44, .6), (x, -.24, .5), oak, bevel=.003, grain='z')
    for i in range(4):
        x = -.72 + i * .48; box((.468, .014, .556), (x, -.44, .5), oak, bevel=.002, grain='z')
        for k in range(11): box((.024, .014, .55), (x - .213 + k * .0426, -.453, .5), oak, bevel=.005, grain='z', seg=1)
        box((.012, .012, .12), (x + (.2 if i % 2 == 0 else -.2), -.468, .56), black, bevel=.002)
    for x in (-.86, .86):
        for y in (-.1, -.38): cyl(.014, .19, (x, y, .095), black, r2=.018, seg=14)
    lathe([(0, 0), (.06, 0), (.09, .05), (.1, .12), (.085, .19), (.045, .23), (.025, .245), (.025, .26), (0, .261)], (-.78, -.24, .818), dark_clay); cyl(.007, .1, (-.78, -.24, 1.11), black, seg=10, bevel=0); lamp_shade((-.78, -.24, 1.22), .16, .12, .2, 14)
    vase((.8, -.24, .818), clay, mat('rama', '#5e4630', rough=.9), mat('brote', '#e9dfcb', rough=1), 6, 4); books((.52, -.26, .818), [(.25, .18, .026, '#b4552f'), (.22, .16, .022, '#26343a')], .15)
    lathe([(0, .004), (.05, .004), (.09, .03), (.12, .075), (.114, .075), (.086, .036), (0, .012)], (-.45, -.26, .818), clay)

    # Mesa para seis, puesta
    tx, ty = 0, -2.75; top = .765
    box((3.1, 2.3, .02), (tx, ty, .01), mat('tapete', '#c2b49d', 'rug', 1.6, rough=1, bake='#aaa39a'), bevel=.008)
    box((2.0, .94, .04), (tx, ty, .745), oak, bevel=.012, seg=3); box((1.7, .7, .05), (tx, ty, .7), oak, bevel=.004)
    for q in (-1, 1):
        for f in (-1, 1): tube([(tx + q * .8, ty + f * .3, .72), (tx + q * .9, ty + f * .4, 0)], .026, oak, seg=16, straight=True)
    mark = len(STATIC); chair(fabric, oak, 70)
    again(mark, [(-.52, ty - .68, 0), (.5, ty - .7, .05), (-.5, ty + .68, math.pi + .04), (.54, ty + .7, math.pi - .05), (-1.25, ty + .02, -math.pi / 2), (1.27, ty - .03, math.pi / 2 + .06)])
    box((1.5, .32, .004), (tx, ty, top + .002), mat('acento', '#2f3034', 'weave', 5, rough=1, bake='#77736e'), bevel=.001)
    mark = len(STATIC); setting((0, 0, top), 0, china, steel, wool, glass)
    again(mark, [(-.52, ty - .28, 0), (.5, ty - .28, 0), (-.5, ty + .28, math.pi), (.52, ty + .28, math.pi)])
    lathe([(0, .004), (.07, .004), (.13, .035), (.165, .085), (.158, .085), (.122, .042), (0, .014)], (tx + .3, ty, top + .004), dark_clay)
    for i, (x, y, z, r, c) in enumerate([(-.05, -.04, .06, .04, '#d9892b'), (.05, -.03, .06, .038, '#d9892b'), (0, .055, .062, .041, '#b8342a'), (.005, 0, .115, .037, '#8fa83a'), (.075, .045, .07, .034, '#b8342a')]):
        lathe([(0, 0), (r * .6, r * .18), (r, r * .95), (r * .62, r * 1.75), (.004, r * 1.72)], (tx + .3 + x, ty + y, top + z - r), mat('fruta' + c, c, rough=.45), seg=20)
    # Centro de mesa bajo: uno alto taparía los cuadros desde el otro lado
    lathe([(0, 0), (.06, 0), (.085, .03), (.085, .075), (.078, .075), (.075, .06), (0, .06)], (tx - .22, ty, top + .004), clay)
    for i in range(26):
        a = i * 2.4; q = .015 + .05 * i / 26; h = .17 - .07 * i / 26; e = (tx - .22 + 2.0 * q * math.cos(a), ty + 2.0 * q * math.sin(a), top + .05 + h)
        tube([(tx - .22 + q * .5 * math.cos(a), ty + q * .5 * math.sin(a), top + .06), (tx - .22 + 1.3 * q * math.cos(a), ty + 1.3 * q * math.sin(a), top + .03 + h * .8), e], .0035, leaf, seg=5)
        if i % 2: lathe([(0, 0), (.011, .002), (.018, .009), (.0185, .016), (.012, .025), (0, .022)], (e[0], e[1], e[2] - .008), mat('flor', '#e6c9b8', rough=1), seg=20)
    for x, h in ((.02, .19), (.09, .14)): cyl(.011, h, (tx + x, ty + .02, top + h / 2 + .02), mat('vela', '#f0e8d8', rough=.7), seg=14); cyl(.032, .02, (tx + x, ty + .02, top + .014), black, seg=24)
    for q in (-.52, .52): dome((tx + q, ty, 1.98), black, .19, power=52)

    # Cocina abierta al fondo: es lo que se ve al voltear
    front = mat('cocina', '#5d6a60', rough=.55); stone = mat('cubierta', '#e2ddd3', 'plaster', 2, rough=.3); y0 = -D
    box((5.0, .58, .78), (-.7, y0 + .3, .49), front, bevel=.003); box((4.98, .5, .1), (-.7, y0 + .26, .05), black, bevel=0); box((5.03, .64, .035), (-.685, y0 + .32, .898), stone, bevel=.005)
    for i in range(8):
        x = -2.89 + i * .62
        if i == 4: continue
        parts = [(.604, .74, .49)] if i % 3 else [(.604, .2, .76), (.604, .26, .52), (.604, .26, .25)]
        for w, h, z in parts:
            box((w, .016, h), (x, y0 + .597, z), front, bevel=.003)
            for dx, dz, sx, sz in ((-w / 2 + .035, 0, .045, h - .02), (w / 2 - .035, 0, .045, h - .02), (0, h / 2 - .033, w - .118, .045), (0, -h / 2 + .033, w - .118, .045)): box((sx, .012, sz), (x + dx, y0 + .608, z + dz), front, bevel=.003, seg=1)
            box((.16, .014, .012), (x, y0 + .632, z + h / 2 - .06), mat('laton', '#b08a4a', rough=.35, metal=.8), bevel=.003)
    box((5.0, .012, .62), (-.7, y0 + .008, 1.225), mat('azulejo', '#e6e1d6', 'bricks2', 2.2, rough=.35), bevel=0)
    ox = -2.89 + 4 * .62   # estufa
    box((.58, .03, .6), (ox, y0 + .6, .52), black, bevel=.006); box((.44, .012, .3), (ox, y0 + .618, .5), mat('pantalla_off', '#0b0c10', rough=.12), bevel=.004); tube([(ox - .22, y0 + .65, .74), (ox + .22, y0 + .65, .74)], .009, steel, seg=12, straight=True)
    for i in range(5): cyl(.017, .02, (ox - .2 + i * .1, y0 + .622, .83), steel, rot=(math.pi / 2, 0, 0), seg=18)
    box((.56, .5, .012), (ox, y0 + .32, .922), black, bevel=.003)
    for q in (-1, 1):
        for f in (-1, 1): cyl(.075, .012, (ox + q * .14, y0 + .32 + f * .12, .934), mat('quemador', '#2a2a2d', rough=.6), seg=28)
    lathe([(0, 0), (.1, 0), (.115, .02), (.115, .13), (.11, .13), (.108, .02), (0, .012)], (ox - .14, y0 + .2, .94), steel, seg=32, soft=False); cyl(.112, .01, (ox - .14, y0 + .2, 1.073), steel, seg=32); cyl(.014, .02, (ox - .14, y0 + .2, 1.09), black, seg=14)
    box((.62, .46, .05), (ox, y0 + .24, 1.76), steel, bevel=.004); box((.28, .26, 1.0), (ox, y0 + .14, 2.28), steel, bevel=.004)
    # Tarja con llave
    box((.52, .38, .012), (-1.72, y0 + .32, .913), steel, bevel=.004); box((.46, .32, .008), (-1.72, y0 + .32, .918), mat('tarja', '#6f7277', rough=.35, metal=.8), bevel=0); tube([(-1.72, y0 + .1, .91), (-1.72, y0 + .1, 1.2), (-1.72, y0 + .17, 1.28), (-1.72, y0 + .27, 1.24), (-1.72, y0 + .28, 1.16)], .011, steel, seg=14)
    # Repisas con loza, a los lados de la campana
    rnd = random.Random(6)
    for x0, x1 in ((-3.17, -.75), (-.07, 1.78)):
        for z in (1.56, 1.96):
            box((x1 - x0, .24, .03), ((x0 + x1) / 2, y0 + .125, z), oak, bevel=.003); x = x0 + .14
            while x < x1 - .12:
                k = rnd.choice('ptvbc'); at = (x, y0 + .13, z + .016)
                if k == 'p':
                    for j in range(5): lathe([(0, 0), (.06, 0), (.095, .01), (.093, .013), (0, .005)], (at[0], at[1], at[2] + j * .011), china, seg=28, soft=False)
                    x += .24
                elif k == 't': [lathe([(0, 0), (.03, 0), (.036, .1), (.034, .1), (.028, .008), (0, .008)], (x + d, at[1], at[2]), glass, seg=18, soft=False) for d in (-.02, .06)]; x += .2
                elif k == 'v': lathe([(0, 0), (.045, 0), (.07, .06), (.05, .14), (.03, .17), (.034, .19)], at, rnd.choice([clay, dark_clay]), seg=28); x += .19
                elif k == 'b': lathe([(0, 0), (.04, 0), (.08, .05), (.076, .05), (.036, .008), (0, .008)], at, clay, seg=28, soft=False); lathe([(0, 0), (.04, 0), (.08, .05), (.076, .05), (.036, .008), (0, .008)], (at[0], at[1], at[2] + .02), china, seg=28, soft=False); x += .22
                else: cyl(.042, .13, (x, at[1], at[2] + .065), glass, seg=24); cyl(.044, .018, (x, at[1], at[2] + .138), oak, seg=24); x += .13
    # Sobre la cubierta: tabla, cafetera, hierbas y frutas
    box((.3, .02, .4), (-1.12, y0 + .06, 1.11), oak, rot=(-.12, 0, 0), bevel=.008, grain='z'); box((.22, .02, .3), (-.94, y0 + .09, 1.06), mat('nogal', '#7a5136', 'wood', 1.0, rough=.45), rot=(-.15, 0, 0), bevel=.008, grain='z')
    box((.2, .3, .3), (.72, y0 + .3, 1.066), black, bevel=.012); cyl(.055, .12, (.72, y0 + .47, .99), glass, seg=24); box((.17, .12, .04), (.72, y0 + .48, 1.2), black, bevel=.008)
    lathe([(0, 0), (.05, 0), (.066, .02), (.07, .09), (.062, .11), (.056, .1), (0, .095)], (-2.35, y0 + .25, .916), clay)
    for i in range(16): a = i * 2.4; q = .02 + .03 * (i / 16); tube([(-2.35, y0 + .25, 1.0), (-2.35 + q * math.cos(a), y0 + .25 + q * math.sin(a), 1.1), (-2.35 + 2.4 * q * math.cos(a), y0 + .25 + 2.4 * q * math.sin(a), 1.13 + .06 * (i % 3))], .004, leaf, seg=5)
    # Refrigerador
    box((.86, .66, 1.95), (2.36, y0 + .34, .99), steel, bevel=.012, grain='z')
    for q in (-1, 1): box((.418, .02, 1.22), (2.36 + q * .213, y0 + .68, 1.33), steel, bevel=.006, grain='z'); tube([(2.36 + q * .04, y0 + .72, 1.0), (2.36 + q * .04, y0 + .72, 1.6)], .009, black, seg=10, straight=True)
    box((.846, .02, .62), (2.36, y0 + .68, .39), steel, bevel=.006); tube([(2.1, y0 + .72, .62), (2.62, y0 + .72, .62)], .009, black, seg=10, straight=True)

    # Carrito de bebidas junto al muro derecho
    ax, ay = W - .3, -1.35; brass = mat('laton', '#b08a4a', rough=.35, metal=.8)
    for z in (.22, .78): box((.4, .78, .018), (ax, ay, z), oak, bevel=.003, grain='y')
    for q in (-1, 1):
        for f in (-1, 1): tube([(ax + q * .19, ay + f * .37, .06), (ax + q * .19, ay + f * .37, .9)], .009, brass, seg=10, straight=True); cyl(.035, .018, (ax + q * .19, ay + f * .37, .036), black, rot=(0, math.pi / 2, 0), seg=20)
        tube([(ax + q * .19, ay - .37, .9), (ax + q * .19, ay + .37, .9)], .009, brass, seg=10, straight=True)
    for i, (dx, dy, h, c) in enumerate([(-.05, -.26, .3, '#2f4a33'), (.05, -.18, .27, '#6b3a1c'), (-.06, -.08, .31, '#26343a'), (.06, .02, .25, '#c9a35a')]):
        lathe([(0, 0), (.036, 0), (.038, .02), (.038, h * .6), (.014, h * .76), (.013, h), (0, h)], (ax + dx, ay + dy, .789), mat('botella' + c, c, rough=.12), seg=24, soft=False)
    for dy in (.14, .22, .3): lathe([(0, 0), (.03, 0), (.004, .006), (.004, .09), (.034, .13), (.036, .17), (.03, .2), (.028, .2), (.033, .168), (.002, .1)], (ax - .04, ay + dy, .789), glass, seg=20, soft=False)
    lathe([(0, 0), (.09, 0), (.11, .16), (.105, .16), (.085, .01), (0, .01)], (ax, ay - .15, .229), steel, seg=32, soft=False); books((ax, ay + .18, .229), [(.26, .2, .03, '#7a3830'), (.24, .18, .026, '#3f4a3c'), (.22, .17, .024, '#c9c2b4')], 1.6)
    plant((-2.72, -.5, 0), 1.35, clay, leaf, stem, 15, .24, 5); plant((2.76, -.42, 0), .85, mat('canasta', '#b08d5f', 'rug', 9, rough=.95), leaf, stem, 13, .3, 9, .5)
    panels(-4.1, -.12, 4, side); door(-4.75, trim, trim, black); plate((W - .004, -4.14, 1.1), 'x', trim, 1); plate((1.4, -.004, .32), 'y', trim)
    sky('#cfe0f5', 1.0)
    light('AREA', (-W - .5, -3.0, 1.35), '#f1f3f6', 330, size=3.8, sy=2.3, to=(0, -2.6, 1), layer='dia'); light('SUN', (-6, -4, 5), '#fff0d8', 3.4, to=(-1.6, -2.2, 0), angle=.02, layer='dia')
    for sx in (-.75, .75): light('SPOT', (sx, -1.25, 2.72), '#ffe2bd', 110, size=.05, to=(sx, 0, 1.6), spot=85); cyl(.052, .012, (sx, -1.25, H - .004), mat('aro', '#e8e4dc', rough=.5), seg=28); cyl(.04, .014, (sx, -1.25, H - .005), mat('foco', '#ffe9cf', emit=9), seg=24)
    ceiling_spots((-2.45, -.2, 1.9), (-5.15,))
    for x0, x1 in ((-3.17, -.75), (-.07, 1.78)): light('AREA', ((x0 + x1) / 2, y0 + .2, 1.53), '#ffdcae', 9, size=x1 - x0 - .1, sy=.03, to=((x0 + x1) / 2, y0 + .2, 0))
    light('AREA', (0, -.24, .14), '#ffffff', 22, size=1.8, sy=.05, to=(0, -.24, 0), layer='led2'); light('AREA', (-.7, y0 + .66, .1), '#ffffff', 26, size=4.9, sy=.05, to=(-.7, y0 + .8, 0), layer='led2'); light('AREA', (-.55, y0 + .1, H - .03), '#ffffff', 40, size=4.6, sy=.05, to=(-.55, y0 + .1, 0), layer='led2')
    return dict(cam=((-1.2, -4.6, 1.5), (0, 0, 1.15)), view='jardin')


def cafe():
    black = mat('negro', '#17171a', rough=.4, metal=.8); steel = mat('acero', '#b4b6ba', rough=.3, metal=.9); brass = mat('laton', '#b08a4a', rough=.35, metal=.8)
    oak = mat('roble', '#a5774c', 'wood', 1.1, rough=.5); walnut = mat('nogal', '#7a5136', 'wood', 1.0, rough=.45)
    fabric = mat('tela', '#5c5c5f', 'weave', 5, rough=1, bake='#8a8784'); accent = mat('acento', '#33343a', 'weave', 5, rough=1, bake='#77736e'); wool = mat('claro', '#cdbda2', 'knit', 5, rough=1)
    wall = mat('muro', '#5a5a59', 'plaster', .5, rough=.92, bake='#8f8c87'); side = mat('muro2', '#b5aca0', 'plaster', .5, rough=.92, bake='#aaa49b'); trim = mat('moldura', '#d9d4ca', rough=.6)
    marble = mat('marmol', '#e8e4dc', 'plaster', 2, rough=.22); china = mat('porcelana', '#e9e4da', rough=.3); glass = mat('vidrio', '#cfd6d8', rough=.08); clay = mat('barro', '#d8cfc0', 'plaster', 3, rough=.8)
    leaf, stem = mat('hoja2', '#456b3f', rough=.5), mat('tallo', '#4d5a35', rough=.7)
    shell(wall, side, side, mat('piso', '#96928c', 'floor', .42, rough=.26), mat('techo', '#dcd8d0', 'plaster', .5), skirt=trim, win=(-5.2, -.9, .45, 2.5), frame=dict(panes=4, mat=black, t=.045, bars=[2.0]), door=-3.45)

    # Banca corrida con respaldo acanalado, bajo los cuadros
    bw = 4.5; box((bw, .5, .3), (0, -.3, .23), walnut, bevel=.004); box((bw - .06, .44, .08), (0, -.28, .04), black, bevel=0)
    for i in range(3): cushion((bw / 3 - .008, .54, .13), (-bw / 3 + i * bw / 3, -.32, .43), fabric, pressure=4, shrink=-.03, bevel=.03, cuts=34, seed=80 + i, soft=.35)
    n = 30
    for i in range(n):   # cada canal es medio cilindro acolchado
        x = -bw / 2 + (i + .5) * bw / n; w = bw / n / 2 - .001; bm = bmesh.new(); R = []
        for z, k in ((.47, .82), (.5, 1), (.86, 1), (.9, .86), (.915, .55), (.918, .05)): R.append([bm.verts.new((x + w * math.cos(a), -.05 - .052 * k * math.sin(a) - .02 * k, z)) for a in (math.pi * j / 8 for j in range(9))])
        for a, b in zip(R, R[1:]):
            for j in range(8): bm.faces.new((a[j], b[j], b[j + 1], a[j + 1]))
        me = bpy.data.meshes.new('canal'); bm.to_mesh(me); bm.free(); finish(new('canal', me), fabric, smooth=70)
    box((bw + .04, .05, .03), (0, -.03, .935), walnut, bevel=.004)
    for q in (-1, 1): box((.03, .56, .62), (q * (bw / 2 + .012), -.3, .4), walnut, bevel=.004, grain='z')
    pillow((.42, .42, 9), (-1.98, -.24, .68), accent, (-.3, 0, .16), 1); pillow((.4, .4, 9), (1.95, -.24, .67), wool, (-.32, 0, -.14), 2); pillow((.36, .36, 9), (.72, -.22, .65), accent, (-.3, 0, .06), 3)
    for i, x in enumerate((-1.45, 0, 1.45)): round_table((x, -.86, 0), marble, black, .32)
    cup((-1.38, -.95, .751), china); cup((-1.56, -.76, .751), china); cup((.08, -.93, .751), china)
    lathe([(0, 0), (.05, 0), (.08, .01), (.078, .014), (0, .006)], (-.1, -.8, .751), china, seg=32, soft=False)
    lathe([(0, 0), (.036, .004), (.045, .022), (.03, .04), (0, .044)], (-.1, -.8, .757), mat('pan', '#b9783a', rough=.7), seg=22)
    for x in (-1.62, .14, 1.36):   # florerito en cada mesa
        lathe([(0, 0), (.025, 0), (.032, .03), (.016, .075), (.013, .1), (.016, .108)], (x, -.72, .751), mat('botella#2f4a33', '#2f4a33', rough=.12), seg=20)
        for k in range(3): a = k * 2.1 + x; tube([(x, -.72, .84), (x + .015 * math.cos(a), -.72 + .015 * math.sin(a), .92), (x + .04 * math.cos(a), -.72 + .04 * math.sin(a), .96 + .02 * k)], .0018, stem, seg=5); lathe([(0, 0), (.012, .004), (.016, .014), (.006, .02), (0, .018)], (x + .04 * math.cos(a), -.72 + .04 * math.sin(a), .955 + .02 * k), mat('flor', '#e6c9b8', rough=1), seg=12)
    books((1.52, -.94, .751), [(.2, .14, .016, '#b4552f')], .4)
    # Mesas del centro y sillas
    round_table((-1.55, -2.75, 0), marble, black, .36); round_table((1.35, -2.55, 0), marble, black, .36)
    mark = len(STATIC); bistro(accent, black, 90)
    again(mark, [(-1.42, -1.42, .1), (.06, -1.44, -.06), (1.5, -1.4, .04), (-2.12, -2.7, -math.pi / 2 + .1), (-.98, -2.86, math.pi / 2 + .2), (1.3, -3.12, .1), (1.92, -2.45, math.pi / 2 + .15)])
    cup((-1.62, -2.85, .751), china); cup((1.42, -2.62, .751), china); cup((1.22, -2.45, .751), china)
    lathe([(0, .004), (.05, .004), (.09, .03), (.12, .075), (.114, .075), (.086, .036), (0, .012)], (-1.45, -2.66, .751), clay, seg=32)

    # Barra al fondo, con lo que tiene una cafetería de verdad
    x0, x1, by = -1.5, W, -5.0; cx, bl = (x0 + x1) / 2, x1 - x0
    box((bl, .5, 1.0), (cx, by, .52), walnut, bevel=.004); box((bl + .06, .64, .045), (cx - .03, by + .01, 1.06), marble, bevel=.008); box((bl - .04, .46, .08), (cx, by, .04), black, bevel=0)
    for i in range(62): box((.038, .026, .9), (x0 + .04 + i * .0755, by + .262, .55), oak, bevel=.008, grain='z', seg=1)
    tube([(x0 + .1, by + .42, .2), (x1, by + .42, .2)], .017, brass, seg=14, straight=True)
    for i in range(5): tube([(x0 + .3 + i * 1.05, by + .27, .2), (x0 + .3 + i * 1.05, by + .42, .2)], .01, brass, seg=10, straight=True)
    mark = len(STATIC)
    cyl(.17, .035, (0, 0, .75), walnut, seg=40, bevel=.01); cyl(.165, .012, (0, 0, .727), black, seg=36)
    for k in range(4): u = k * math.pi / 2 + math.pi / 4; tube([(.1 * math.cos(u), .1 * math.sin(u), .72), (.21 * math.cos(u), .21 * math.sin(u), 0)], .011, black, seg=10, straight=True)
    tube([(.17 * math.cos(a), .17 * math.sin(a), .27) for a in (math.pi * 2 * k / 16 for k in range(16))], .008, black, seg=8, closed=True)
    again(mark, [(-.75, by + .72, .1), (.05, by + .74, .4), (.85, by + .71, 0)])
    bt = 1.083   # máquina de espresso
    mx = -.35; my = by - .04
    box((.74, .44, .3), (mx, my, bt + .24), steel, bevel=.02, seg=3); box((.72, .4, .05), (mx, my, bt + .06), black, bevel=.006); box((.7, .3, .02), (mx, my, bt + .4), black, bevel=.003)
    for q in (-1, 1):
        for f in (-1, 1): cyl(.02, .04, (mx + q * .32, my + f * .16, bt + .02), black, seg=16)
        cyl(.034, .05, (mx + q * .18, my - .2, bt + .2), steel, seg=24); tube([(mx + q * .18, my - .2, bt + .17), (mx + q * .18, my - .36, bt + .165)], .012, black, seg=12, straight=True); tube([(mx + q * .33, my - .22, bt + .26), (mx + q * .34, my - .27, bt + .2), (mx + q * .33, my - .26, bt + .1)], .006, steel, seg=10)
    for i in range(5): cup((mx - .26 + i * .13, my + .02, bt + .41), china, False, .034)
    box((.17, .22, .34), (mx + .56, my, bt + .17), black, bevel=.015); lathe([(.03, 0), (.045, .02), (.095, .15), (.095, .19), (.09, .19), (.04, .02)], (mx + .56, my, bt + .34), glass, seg=30, soft=False)
    # Vitrina de panes
    vx = 1.15
    box((.95, .42, .03), (vx, by, bt + .015), oak, bevel=.003); box((.95, .42, .02), (vx, by, bt + .39), black, bevel=.003); box((.89, .36, .008), (vx, by, bt + .2), mat('cristal', '#aab4b6', rough=.1), bevel=0)
    for q in (-1, 1):
        for f in (-1, 1): box((.014, .014, .37), (vx + q * .466, by + f * .2, bt + .205), black, bevel=.001)
    bread, cocoa = mat('pan', '#b9783a', rough=.7), mat('panchoco', '#5a3420', rough=.6)
    for z in (bt + .03, bt + .205):
        for i in range(6):
            for f in (-1, 1):
                o = lathe([(0, 0), (.036, .004), (.048, .022), (.034, .044), (0, .05)], (0, 0, 0), bread if (i // 2 + (f > 0)) % 3 else cocoa, seg=18); o.data.transform(Matrix.Translation((vx - .37 + i * .148, by + f * .085, z)) @ Matrix.Rotation(i * .7, 4, 'Z') @ Matrix.Diagonal((1.25, .8, 1, 1)))
    box((.24, .015, .17), (2.05, by - .02, bt + .15), black, rot=(.3, 0, 0), bevel=.006); cyl(.05, .012, (2.05, by, bt + .006), steel, seg=28); cyl(.01, .1, (2.05, by - .01, bt + .06), steel, seg=12)
    vase((2.65, by, bt), clay, mat('rama', '#5e4630', rough=.9), mat('brote', '#e9dfcb', rough=1), 7, 5)
    # Contrabarra: mueble, azulejo y repisas
    box((bl, .4, .86), (cx, -D + .22, .45), walnut, bevel=.004); box((bl + .03, .44, .035), (cx - .015, -D + .23, .9), marble, bevel=.005)
    for i in range(7): box((bl / 7 - .012, .014, .74), (x0 + (i + .5) * bl / 7, -D + .427, .47), walnut, bevel=.003, grain='z'); box((.12, .012, .012), (x0 + (i + .5) * bl / 7, -D + .442, .77), brass, bevel=.002)
    box((bl, .012, 1.72), (cx, -D + .008, 1.78), mat('azulejo', '#dfe5dd', 'bricks2', 2.2, rough=.35), bevel=0)
    rnd = random.Random(12)
    for z in (1.32, 1.72, 2.12):
        box((bl - .3, .22, .032), (cx, -D + .13, z), oak, bevel=.003)
        for k in range(5): box((.012, .2, .1), (x0 + .3 + k * (bl - .6) / 4, -D + .11, z - .06), black, bevel=.001)
        x = x0 + .28
        while x < x1 - .3:
            k = rnd.choice('bbctjp'); at = (x, -D + .13, z + .017)
            if k == 'b':
                for _ in range(rnd.randint(2, 4)):
                    h = rnd.uniform(.24, .31); c = rnd.choice(['#2f4a33', '#6b3a1c', '#26343a', '#c9a35a', '#7a2f2a']); lathe([(0, 0), (.034, 0), (.036, .02), (.036, h * .62), (.013, h * .78), (.012, h), (0, h)], (x, at[1], at[2]), mat('botella' + c, c, rough=.12), seg=18, soft=False); x += .085
                x += .05
            elif k == 'c':
                for q in range(3):
                    for l in range(2): lathe([(0, 0), (.026, 0), (.038, .05), (.035, .05), (.022, .008), (0, .008)], (x + q * .085, at[1], at[2] + l * .042), china, seg=18, soft=False)
                x += .3
            elif k == 't': [lathe([(0, 0), (.03, 0), (.036, .11), (.034, .11), (.028, .008), (0, .008)], (x + q * .08, at[1], at[2]), glass, seg=16, soft=False) for q in range(3)]; x += .28
            elif k == 'j': cyl(.055, .17, (x, at[1], at[2] + .085), mat('granos', '#4a2c1a', 'pile', 9, rough=.7), seg=24); cyl(.057, .025, (x, at[1], at[2] + .18), oak, seg=24); x += .16
            else:
                c = rnd.choice(['#b4552f', '#26343a', '#c9c2b4'])
                for q in range(3): box((.09, .06, .19), (x + q * .1, at[1], at[2] + .095), mat('bolsa' + c, c, rough=.8), bevel=.01); box((.06, .002, .07), (x + q * .1, at[1] + .032, at[2] + .1), china, bevel=0)
                x += .34
    for x in (-.55, .75, 2.05): dome((x, by, 1.95), brass, .15, power=42, cord=black)
    # Pizarrón al lado de la barra, sin letras: aquí no se anuncia nada
    box((1.1, .03, 1.5), (-2.4, -D + .02, 1.5), oak, bevel=.006, grain='z'); box((1.0, .012, 1.4), (-2.4, -D + .04, 1.5), mat('pizarron', '#23292a', 'plaster', 1, rough=.95), bevel=0)
    chalk = mat('gis', '#d8d5cb', rough=1); rnd = random.Random(2)
    for i in range(3):   # tazas dibujadas con gis
        cx_, cz = -2.4, 1.98 - i * .46; yy = -D + .049; k = .11
        tube([(cx_ - k, yy, cz + .08), (cx_ - k * .9, yy, cz - .03), (cx_ - k * .5, yy, cz - .09), (cx_ + k * .5, yy, cz - .09), (cx_ + k * .9, yy, cz - .03), (cx_ + k, yy, cz + .08), (cx_ - k, yy, cz + .08)], .003, chalk, seg=5); tube([(cx_ + k, yy, cz + .05), (cx_ + k * 1.6, yy, cz + .03), (cx_ + k * .85, yy, cz - .04)], .003, chalk, seg=5)
        tube([(cx_ - .16, yy, cz - .13), (cx_ + .16, yy, cz - .13)], .0025, chalk, seg=5)
        for q in (-.05, .02): tube([(cx_ + q, yy, cz + .1), (cx_ + q + .02, yy, cz + .13), (cx_ + q - .01, yy, cz + .16), (cx_ + q + .015, yy, cz + .19)], .0022, chalk, seg=5)
    # Barra angosta frente a la ventana, con bancos
    box((.36, 3.7, .04), (-W + .2, -3.05, .95), walnut, bevel=.006, grain='y')
    for y in (-4.6, -3.05, -1.5): tube([(-W + .02, y, .7), (-W + .3, y, .93)], .01, black, straight=True); tube([(-W + .02, y, .7), (-W + .02, y, .93)], .01, black, straight=True)
    cup((-W + .22, -1.75, .97), china); books((-W + .2, -4.35, .97), [(.24, .18, .02, '#26343a'), (.2, .15, .018, '#c9c2b4')], .2)
    lathe([(0, 0), (.05, 0), (.066, .02), (.07, .09), (.062, .11), (.056, .1), (0, .095)], (-W + .16, -4.7, .97), clay, seg=28)
    for i in range(14): a = i * 2.4; q = .02 + .03 * i / 14; tube([(-W + .16, -4.7, 1.05), (-W + .16 + q * math.cos(a), -4.7 + q * math.sin(a), 1.16), (-W + .16 + 2.2 * q * math.cos(a), -4.7 + 2.2 * q * math.sin(a), 1.2 + .05 * (i % 3))], .004, leaf, seg=5)
    # Luminarias de muro a los lados de los cuadros, vigas y plantas
    for q in (-1, 1):
        cyl(.05, .02, (q * 1.95, -.012, 1.72), brass, rot=(math.pi / 2, 0, 0), seg=28); tube([(q * 1.95, -.02, 1.72), (q * 1.95, -.12, 1.72), (q * 1.95, -.14, 1.78)], .008, brass, seg=10)
        lamp_shade((q * 1.95, -.14, 1.85), .085, .06, .15, 9)
    for y in (-1.55, -3.1, -4.65): box((2 * W, .14, .16), (0, y, H - .08), walnut, bevel=.006)
    plant((-2.72, -.42, 0), 1.45, clay, leaf, stem, 16, .24, 5); plant((2.74, -.5, 0), 1.25, mat('canasta', '#b08d5f', 'rug', 9, rough=.95), leaf, stem, 15, .3, 9, .5); plant((-2.7, -5.75, 0), .95, mat('maceta', '#33343a', rough=.6), leaf, stem, 14, .28, 21)
    # Repisa con café para llevar en el muro derecho
    for z in (1.15, 1.55): box((.2, 1.5, .03), (W - .11, -1.85, z), oak, bevel=.003, grain='y')
    for z, off in ((1.165, 0), (1.565, .1)):
        for i in range(6):
            c = ('#b4552f', '#26343a', '#c9c2b4')[(i + round(off * 10)) % 3]
            if i == 4 - round(off * 20): lathe([(0, 0), (.045, 0), (.07, .06), (.05, .14), (.03, .17), (.034, .19)], (W - .11, -2.42 + i * .22, z), clay, seg=28); continue
            box((.07, .11, .2), (W - .11, -2.42 + i * .22, z + .1), mat('bolsa' + c, c, rough=.8), bevel=.012); box((.002, .07, .07), (W - .146, -2.42 + i * .22, z + .1), china, bevel=0)
    door(-3.45, trim, trim, black); plate((W - .004, -2.82, 1.1), 'x', trim, 1); plate((2.45, -.004, .32), 'y', trim)
    box((2 * W - .06, .02, .016), (0, -.016, H - .02), mat('tira', '#ffffff', emit=1, glow='led'), bevel=0); light('AREA', (0, -.05, H - .03), '#ffffff', 60, size=6, sy=.05, to=(0, -.05, 0), layer='led')
    sky('#cfdcf0', 1.0)
    light('AREA', (-W - .5, -3.05, 1.5), '#e9effb', 330, size=4.3, sy=2.0, to=(0, -2.8, .6), layer='dia'); light('SUN', (-6, -5, 5), '#ffeacb', 3.6, to=(-.8, -2.6, 0), angle=.02, layer='dia')
    box((3.6, .035, .03), (0, -1.3, H - .1), black, bevel=.002)
    for sx in (-1.2, -.4, .4, 1.2):
        cyl(.034, .13, (sx, -1.27, H - .2), black, rot=(.75, 0, 0), seg=28); cyl(.028, .004, (sx, -1.225, H - .249), mat('foco', '#ffe9cf', emit=9), rot=(.75, 0, 0), seg=24, bevel=0); light('SPOT', (sx, -1.2, H - .27), '#ffdcb4', 100, size=.04, to=(sx, 0, 1.45), spot=78)
    ceiling_spots((-1.55, 1.35), (-2.4,)); light('AREA', (cx, -D + .24, 2.1), '#ffdcae', 14, size=bl - .4, sy=.04, to=(cx, -D + .24, 0))
    light('AREA', (0, -.42, .1), '#ffffff', 26, size=4.3, sy=.05, to=(0, -.8, 0), layer='led2'); light('AREA', (cx, by + .3, .1), '#ffffff', 24, size=bl - .1, sy=.05, to=(cx, by + .6, 0), layer='led2'); light('AREA', (cx, -D + .06, H - .03), '#ffffff', 40, size=bl - .1, sy=.05, to=(cx, -D + .06, 0), layer='led2')
    return dict(cam=((-1.2, -4.4, 1.55), (0, 0, 1.15)), view='ciudad')


ROOMS = {**salas.ROOMS, 'comedor': comedor, 'cafe': cafe}
