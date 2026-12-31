"""Texturas que se repiten (tela, madera, concreto...). Se generan aquí: no hay fotos de terceros."""
import sys, json
import numpy as np
from PIL import Image

rng = np.random.default_rng(7)


def field(n, beta=2.0, lo=1, hi=None, ax=1.0, ay=1.0):
    """Ruido que se repite sin costura. `ax`/`ay` lo estiran para vetas."""
    f = np.fft.fftfreq(n) * n
    fx, fy = np.meshgrid(f / ax, f / ay)
    r = np.hypot(fx, fy); r[0, 0] = 1
    amp = r ** (-beta / 2 - .5) * (r >= lo)
    if hi: amp *= np.exp(-(r / hi) ** 2)
    amp[0, 0] = 0
    x = np.real(np.fft.ifft2(np.fft.fft2(rng.standard_normal((n, n))) * amp))
    return x / x.std()


def grid(n):
    a = (np.arange(n) + .5) / n
    return np.meshgrid(a, a)


def light(h, k):
    """Sombreado leve del relieve, con la luz arriba a la izquierda."""
    return (np.roll(h, 1, 0) - np.roll(h, -1, 0) + np.roll(h, 1, 1) - np.roll(h, -1, 1)) * k


def threads(n, count, twist=3):
    u, v = grid(n); T = 2 * np.pi
    j = field(n, 1.2) * .06
    a = np.abs(np.sin(np.pi * (u * count + j))); b = np.abs(np.sin(np.pi * (v * count + np.roll(j, 9, 0))))
    over = (np.floor(u * count + j) + np.floor(v * count + np.roll(j, 9, 0))) % 2
    h = np.where(over > .5, a ** .6 * (.65 + .35 * b), b ** .6 * (.65 + .35 * a))
    fib = np.sin(T * (v * count * twist + u * count)) * over + np.sin(T * (u * count * twist + v * count)) * (1 - over)
    return h + .05 * fib


def weave(n):
    h = threads(n, 40)
    return 1 + .42 * (h - h.mean()) + .05 * field(n, 1.6) + .05 * field(n, .2), None


def knit(n):
    u, v = grid(n); c = 22
    x = (u * c) % 1 - .5; y = v * c * 1.25 + np.abs(x) * 1.1
    loop = np.abs(np.sin(np.pi * y)) ** .7 * np.cos(np.pi * x) ** .5
    return 1 + .4 * (loop - loop.mean()) + .05 * field(n, 1.5) + .06 * field(n, .1), None


def rug(n):
    u, v = grid(n); c = 48
    h = np.abs(np.sin(np.pi * v * c)) ** .6 * (.7 + .3 * np.abs(np.sin(np.pi * (u * c * .5 + np.floor(v * c) * .5))))
    s = field(n, .8, ax=.2) * .07
    return 1 + .5 * (h - h.mean()) + s + .06 * field(n, 0), None


def pile(n):
    h = field(n, .6, lo=30)
    return 1 + .1 * h + .07 * field(n, 1.8, hi=14) + light(h, .05), None


def wood(n):
    u, v = grid(n)
    warp = field(n, 2.6, hi=10, ax=.25) * .055
    d = v * 7 + warp * 7
    ring = (d % 1); late = ring ** 5 * (1 - ring ** 30)
    fine = field(n, .8, lo=2, ax=.02); pore = field(n, .2, lo=30, ax=.03)
    t = 1 - .3 * late + .05 * fine - .09 * np.clip(pore - 1.1, 0, 2) + .06 * field(n, 2, hi=5, ax=.3)
    rgb = np.stack([t ** .85, t, t ** 1.18], -1)
    return rgb, None


def planks(n):
    """8 duelas de unos 20 cm; cada una con su propia veta y tono."""
    base = wood(n)[0] ** .7; out = np.zeros((n, n, 3)); rows = 8
    for r in range(rows):
        a, b = r * n // rows, (r + 1) * n // rows
        sh = rng.integers(n); tone = 1 + rng.uniform(-.13, .13); cut = rng.integers(n); tone2 = 1 + rng.uniform(-.13, .13)
        s = np.roll(base, (rng.integers(n), sh), (0, 1))[a:b]
        s2 = np.roll(base, (rng.integers(n), rng.integers(n)), (0, 1))[a:b]
        m = (np.arange(n) < cut)[None, :, None]
        out[a:b] = np.where(m, s * tone, s2 * tone2)
        out[a:a + 3] *= .42; out[a:b, cut:cut + 3] *= .42; out[a:b, :3] *= .42
    return out, None


def plaster(n):
    # Pintura con rodillo: grano parejo y muy fino. Nada de nubes grandes, que se veían como manchas.
    h = field(n, .9, lo=24, hi=170)
    return 1 + .012 * h + light(h, .012) + .006 * field(n, 0), None


def floor(n):
    """Concreto pulido: nubes suaves, agregado fino y alguna grieta apenas visible."""
    return 1 + .03 * field(n, 2.0, lo=2) + .025 * field(n, 1.6, lo=8) - .05 * np.clip(field(n, .3, lo=60) - 2, 0, 2) + .012 * field(n, 0), None


def concrete(n):
    """Concreto colado: 2 x 2 placas por textura, con juntas, orificios del molde y poros."""
    u, v = grid(n)
    t = 1 + .03 * field(n, 2.0, lo=2) + .035 * field(n, 1.7, lo=5) + .02 * field(n, 0)
    tone = np.array([[1.03, .96], [.98, 1.04]]); t = t * tone[(v * 2).astype(int), (u * 2).astype(int)]
    p = field(n, 1.0, lo=40); pore = np.clip(p - 2.35, 0, 1); t = t - .5 * np.clip(pore * 3, 0, 1) + light(np.clip(pore * 3, 0, 1), .2)
    streak = field(n, 1.6, ay=.12, hi=60); t -= .025 * np.clip(streak, 0, 3)
    x = (u * 2) % 1; y = (v * 2) % 1
    e = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y)) * 1.0
    e = e + .0006 * field(n, 1.5, lo=20)
    t = t * (1 - .62 * np.exp(-(e / .0035) ** 2)) + .06 * np.exp(-((e - .009) / .003) ** 2)
    for cx in (.16, .84):
        for cy in (.18, .82):
            r = np.hypot(x - cx, y - cy)
            t = t * (1 - .6 * (1 / (1 + np.exp((r - .0135) * 1500)))) + .07 * np.exp(-((r - .017) / .002) ** 2)
    return np.stack([t * 1.01, t, t * .985], -1), None


def leather(n):
    h = field(n, .9, lo=20, hi=130); v = np.abs(h)
    return 1 + .1 * np.clip(v, 0, 1.2) + .07 * field(n, 2) + light(v, .05), None


SIZE = dict(weave=512, knit=512, rug=512, pile=512, leather=512, wood=1024, planks=1024, plaster=512, floor=1024, concrete=1024)


def stucco(n):
    """Pasta aplicada con llana: pasadas curvas que se enciman."""
    h = np.zeros((n, n)); u, v = grid(n)
    for _ in range(150):
        cx, cy, r, w, a0, z = rng.random(), rng.random(), rng.uniform(.07, .2), rng.uniform(.02, .05), rng.uniform(0, 6.283), rng.uniform(.3, 1)
        x = (u - cx + .5) % 1 - .5; y = (v - cy + .5) % 1 - .5; q = np.hypot(x, y); a_ = np.cos(np.arctan2(y, x) - a0)
        m = np.clip(1 - np.abs(q - r) / w, 0, 1) ** .5 * np.clip((a_ - .2) * 3, 0, 1); h = h * (1 - m * .8) + z * m * .8
    f = field(n, 1.4, lo=8)
    return 1 + .1 * (h - h.mean()) + light(h + .05 * f, .9) + .012 * f, None


def bricks(n):
    """Tabique a soga, 4 piezas por 12 hiladas. Devuelve el natural y uno ya pintado, que solo trae relieve."""
    u, v = grid(n); rows, cols = 12, 4; wob = field(n, 1.6, lo=6) * .0012
    y = (v + wob) * rows; r = np.floor(y).astype(int) % rows; x = (u + np.roll(wob, 40, 0)) * cols + (r % 2) * .5; c = np.floor(x).astype(int) % cols
    dx = np.minimum(x % 1, 1 - x % 1) / cols; dy = np.minimum(y % 1, 1 - y % 1) / rows; e = np.minimum(dx, dy) + .0011 * field(n, 1.2, lo=14)
    face = 1 / (1 + np.exp(-(e - .0062) * 1900)); rough = field(n, 1.0, lo=20); spots = np.clip(field(n, .8, lo=30) - 1.5, 0, 1.5)
    tone = rng.uniform(-1, 1, (rows, cols, 3)); k = tone[r, c]
    base = np.stack([.62 + .1 * k[..., 0], .3 + .055 * k[..., 0] + .025 * k[..., 1], .215 + .04 * k[..., 0] + .025 * k[..., 2]], -1) * (1 + .06 * rough - .16 * spots)[..., None]
    burnt = (tone[..., 1] > .72)[r, c]; base[burnt] *= .8
    mortar = np.array([.92, .86, .78]) * (1 + .05 * rough)[..., None]
    relief = light(face * (1 + .05 * rough), .2)[..., None]
    natural = base * face[..., None] + mortar * .6 * (1 - face[..., None]) + relief
    painted = 1 + .035 * rough - .07 * (1 - face) + light(face * (1 + .06 * rough), .3) - .05 * spots
    return natural, painted


def slats(n):
    """Listones de madera parados, 16 por textura, con su sombra entre uno y otro."""
    u, v = grid(n); k = 16; veta = wood(n)[0].transpose(1, 0, 2); out = np.zeros((n, n, 3)); w = n // k
    for i in range(k): out[:, i * w:(i + 1) * w] = np.roll(veta, (rng.integers(n), rng.integers(n)), (0, 1))[:, i * w:(i + 1) * w] * (1 + rng.uniform(-.09, .09))
    x = (u * k) % 1; gap = 1 / (1 + np.exp(-(x - .3) * 60)); edge = np.exp(-((x - .35) / .03) ** 2) * .22 - np.exp(-((x - .99) / .05) ** 2) * .3
    return out * (.13 + .87 * gap + edge)[..., None], None


SIZE.update(stucco=1024, bricks=1024, slats=1024)


if __name__ == '__main__':
    out = sys.argv[1]; info = {}
    todo = []
    for k, n in SIZE.items():
        if len(sys.argv) > 2 and k not in sys.argv[2:]: continue
        t, extra = globals()[k](n); todo.append((k, t))
        if extra is not None: todo.append((f'{k}2', extra))
    for k, t in todo:
        if t.ndim == 2: t = np.repeat(t[..., None], 3, -1)
        # En luz lineal y con brillo promedio de 0.5. El tabique natural conserva su color.
        t = np.clip(t / t.mean() * (.27 if k == 'bricks' else .5), 0, 1)
        info[k] = [round(float(x), 4) for x in t.mean((0, 1))]
        s = np.where(t <= .0031308, t * 12.92, 1.055 * t ** (1 / 2.4) - .055)
        Image.fromarray((s * 255 + rng.uniform(0, 1, s.shape)).clip(0, 255).astype('uint8')).save(f'{out}/{k}.webp', quality=82, method=6)
    print(json.dumps(info))
