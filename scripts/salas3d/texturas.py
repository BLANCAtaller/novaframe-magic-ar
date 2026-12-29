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
    """5 duelas de unos 20 cm; cada una con su propia veta y tono."""
    base = wood(n)[0]; out = np.zeros((n, n, 3)); rows = 5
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
    h = field(n, 2.2, lo=2); s = field(n, 1.2, lo=6, ax=.5)
    return 1 + .015 * h + light(h, .06) + .01 * s + .008 * field(n, 0), None


def floor(n):
    """Concreto pulido: nubes suaves, agregado fino y alguna grieta apenas visible."""
    return 1 + .05 * field(n, 2.4) + .03 * field(n, 1.6, lo=8) - .05 * np.clip(field(n, .3, lo=60) - 2, 0, 2) + .012 * field(n, 0), None


def concrete(n):
    """Concreto colado: 2 x 2 placas por textura, con juntas, orificios del molde y poros."""
    u, v = grid(n)
    t = 1 + .055 * field(n, 2.3) + .045 * field(n, 1.7, lo=5) + .02 * field(n, 0)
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


def paint(rgb, blur):
    from PIL import ImageFilter
    im = Image.fromarray((np.clip(rgb, 0, 1) * 255).astype('uint8'))
    w = Image.new('RGB', (im.width + 160, im.height)); w.paste(im, (80, 0)); w.paste(im.crop((0, 0, 80, im.height)), (im.width + 80, 0)); w.paste(im.crop((im.width - 80, 0, im.width, im.height)), (0, 0))
    return w.filter(ImageFilter.GaussianBlur(blur)).crop((80, 0, im.width + 80, im.height))


def garden():
    """Jardín fuera de foco: cielo, copas de árboles, arbustos y pasto."""
    n = 1024; u, v = grid(n)
    sky = np.array([.86, .91, .97]) * (1 - v[..., None]) + np.array([.97, .97, .95]) * v[..., None]
    img = sky.copy(); leaf = field(n, 1.2, lo=8); big = field(n, 2.2, hi=9)
    for top, dark, lite in ((.36, (.36, .45, .36), (.62, .69, .55)), (.5, (.17, .25, .14), (.45, .55, .28)), (.68, (.1, .17, .08), (.36, .48, .2))):
        edge = top + .07 * np.roll(big, int(top * 900), 1) + .02 * np.roll(leaf, int(top * 700), 1)
        m = 1 / (1 + np.exp(-(v - edge) * 90)); g = np.clip(.45 + .28 * np.roll(leaf, int(top * 500), 0) + .18 * np.roll(big, 99, 0), 0, 1)
        img = img * (1 - m[..., None]) + (np.array(dark) * (1 - g[..., None]) + np.array(lite) * g[..., None]) * m[..., None]
    m = 1 / (1 + np.exp(-(v - .8) * 120)); g = np.clip(.6 + .12 * field(n, 1, ay=.3), 0, 1)
    img = img * (1 - m[..., None]) + np.array([.5, .62, .28]) * g[..., None] * m[..., None]
    return paint(img[256:768 + 200], 5).resize((1024, 512))


def city():
    """Edificios a lo lejos, con bruma."""
    n = 1024; h = 512; img = np.linspace(.98, .93, h)[:, None, None] * np.array([.93, .97, 1.0]) * np.ones((h, n, 1))
    for haze, base in ((.72, 210), (.45, 270), (.15, 330)):
        x = -20
        while x < n:
            w = int(rng.integers(34, 90)); top = int(base + rng.integers(-90, 60)); c = np.array([.5, .56, .63]) * rng.uniform(.8, 1.15) * (1 - haze) + np.array([.9, .94, .98]) * haze
            a, b = max(0, x), min(n, x + w)
            if b > a:
                img[top:, a:b] = c
                for yy in range(top + 8, h, 11): img[yy:yy + 5, a + 3:b - 3] = c * (1.16 if rng.random() > .35 else .82)
            x += w + int(rng.integers(-6, 26))
    return paint(img, 6)


if __name__ == '__main__':
    out = sys.argv[1]; info = {}
    for k, n in SIZE.items():
        t = globals()[k](n)[0]
        if t.ndim == 2: t = np.repeat(t[..., None], 3, -1)
        t = np.clip(t / t.mean() * .5, 0, 1)           # en luz lineal, con promedio 0.5
        info[k] = [round(float(x), 4) for x in t.mean((0, 1))]
        s = np.where(t <= .0031308, t * 12.92, 1.055 * t ** (1 / 2.4) - .055)
        Image.fromarray((s * 255 + rng.uniform(0, 1, s.shape)).clip(0, 255).astype('uint8')).save(f'{out}/{k}.webp', quality=82, method=6)
    garden().save(f'{out}/v-jardin.webp', quality=82); city().save(f'{out}/v-ciudad.webp', quality=82)
    print(json.dumps(info))
