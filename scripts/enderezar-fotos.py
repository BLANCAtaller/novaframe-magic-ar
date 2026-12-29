"""Endereza las fotos de las piezas para poder colgarlas en la vista previa.

La foto original trae pared, plástico y perspectiva: puesta tal cual en una sala
se ve como una foto pegada. Aquí se recorta el cuadro por sus cuatro esquinas y
se lleva a su proporción real en cm. No se retoca ni se inventa nada del arte.
Uso: python3 scripts/enderezar-fotos.py
"""
import numpy as np
from PIL import Image

# slug: (medida en cm, esquinas arriba-izq, arriba-der, abajo-der, abajo-izq)
PIEZAS = {
    'astronauta-wormhole': ((34, 56), [(20, 26), (893, 10), (866, 1370), (60, 1356)]),
    'geisha-pop-art': ((42, 82), [(8, 10), (731, 12), (707, 1378), (20, 1372)]),
    'astronauta-espacial': ((53, 56), [(26, 54), (942, 52), (975, 966), (20, 1006)]),
    'astronauta-nubes-rosas': ((42, 82), [(30, 56), (700, 70), (664, 1364), (30, 1332)]),
    'city-reflection': ((42, 82), [(6, 44), (750, 34), (706, 1356), (24, 1352)]),
    'estatua-bubblegum': ((42, 82), [(76, 44), (782, 54), (712, 1348), (38, 1332)]),
    'marilyn-pop-art': ((42, 82), [(2, 22), (774, 8), (716, 1350), (68, 1354)]),
    'mario-vitral': ((42, 82), [(4, 54), (724, 112), (720, 1352), (54, 1352)]),
    'pato-millonario': ((42, 52), [(46, 28), (996, 16), (972, 1258), (22, 1196)]),
    'mickey-grafiti': ((30, 36), [(54, 66), (984, 10), (972, 1130), (38, 1120)]),
    'jack-daniels-vintage': ((60, 80), [(32, 28), (962, 18), (922, 1232), (38, 1232)]),
    'cyberpunk-rojo': ((42, 82), [(86, 54), (734, 52), (734, 1350), (32, 1350)]),
    'mickey-money': ((34, 56), [(46, 8), (956, 26), (878, 1206), (98, 1220)]),
    'joker': ((60, 80), [(14, 48), (972, 24), (968, 1190), (96, 1234)]),
}

for slug, ((ancho, alto), esquinas) in PIEZAS.items():
    H = 1400
    W = round(H * ancho / alto)
    destino = [(0, 0), (W, 0), (W, H), (0, H)]
    A, b = [], []
    for (x, y), (u, v) in zip(destino, esquinas):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        b += [u, v]
    coef = np.linalg.solve(np.array(A, float), np.array(b, float))
    foto = Image.open(f'public/images/stock/{slug}.webp').convert('RGB')
    plana = foto.transform((W, H), Image.PERSPECTIVE, coef, Image.BICUBIC)
    plana.save(f'public/images/obras/{slug}.webp', quality=86)
    plana.resize((W * 600 // H, 600), Image.LANCZOS).save(f'public/images/obras/{slug}-600.webp', quality=80)
