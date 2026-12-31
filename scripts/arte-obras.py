"""Versión para pantalla de las obras: 1400 px y 600 px en su lado más largo.

Los archivos de impresión no van en el repositorio, que es público. Se parte de las copias
reducidas y ya recortadas del taller, y nunca se agrandan.
Uso: python3 scripts/arte-obras.py /ruta/a/copias/del/taller slug [slug...]
Con slug=42:82 la imagen se recorta al centro a la medida impresa.
"""
import sys
from pathlib import Path

from PIL import Image

carpeta = Path(sys.argv[1])
for pedido in sys.argv[2:]:
    slug, _, medida = pedido.partition('=')
    arte = Image.open(carpeta / f'{slug}.webp').convert('RGB')
    if medida:
        ancho, alto = map(int, medida.split(':'))
        w = min(arte.width, arte.height * ancho / alto)
        h = w * alto / ancho
        x, y = (arte.width - w) / 2, (arte.height - h) / 2
        arte = arte.crop((round(x), round(y), round(x + w), round(y + h)))
    for lado, sufijo, calidad in ((1400, '', 80), (600, '-600', 80)):
        copia = arte.copy()
        copia.thumbnail((lado, lado), Image.LANCZOS)
        copia.save(f'public/images/obras/{slug}{sufijo}.webp', quality=calidad, method=6)
    print(slug, arte.size, round(arte.width / arte.height, 3))
