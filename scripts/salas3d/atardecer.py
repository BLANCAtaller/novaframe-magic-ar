"""python atardecer.py <carpeta>: la vista de la tarde, con la luz del día que se va y los focos que ya prendieron."""
import sys
import numpy as np
from PIL import Image
out = sys.argv[1]
def read(f):
    s = np.asarray(Image.open(f).convert('RGB'), 'f') / 255; return np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4)
for v in ('jardin', 'ciudad'):
    d, n = read(f'{out}/v-{v}-dia.png'), read(f'{out}/v-{v}-noche.png'); h, w, _ = d.shape
    el = np.linspace(45, -35, h)[:, None, None]; az = np.linspace(-90, 90, w)[None, :, None]
    # El sol ya bajó: naranja pegado al horizonte, rosa arriba y azul en lo alto
    t = np.clip(el / 45, 0, 1); a, b, c = (np.array(x) for x in ((1.25, .52, .2), (.8, .36, .34), (.2, .24, .46)))
    grad = np.where(t < .35, a + (b - a) * (t / .35), b + (c - b) * ((t - .35) / .65)); glow = np.exp(-((az + 18) / 38) ** 2 - (el / 13) ** 2) * np.array([1.0, .45, .12])
    lum = d @ np.array([.21, .72, .07]); blue = np.clip((d[..., 2] - d[..., 0]) * 5 + (lum - .35) * 2.2, 0, 1)[..., None] * np.clip((el - (1 if v == 'ciudad' else 4)) / 4, 0, 1)
    cloud = (.72 + .5 * np.clip(lum, 0, 1))[..., None]; sky = (grad + glow) * cloud
    land = d * np.array([.95, .62, .42]) + glow * (.2 if v == 'ciudad' else .05)
    img = land * (1 - blue) + sky * blue + n * .8
    s = np.clip(img, 0, 1); s = np.where(s <= .0031308, s * 12.92, 1.055 * np.maximum(s, 1e-9) ** (1 / 2.4) - .055)
    im = Image.fromarray((s * 255 + np.random.default_rng(2).uniform(0, 1, s.shape)).clip(0, 255).astype('uint8')); im.save(f'{out}/v-{v}-tarde.png'); im.save(f'{out}/v-{v}-tarde.webp', quality=78, method=6)
