"""Imagen de Astronauta Nubes Rosas sin el plástico de la foto.

Sale de la versión que se limpió para su animación (no es el original: las nubes de arriba
a la izquierda, que el plástico tapaba, están reconstruidas). La fuente no se sube a GitHub.
Uso: python3 scripts/arte-nubes-rosas.py <imagen-limpia.webp>
"""
import sys
from PIL import Image, ImageDraw, ImageFilter

img = Image.open(sys.argv[1]).convert('RGB')
# La reconstrucción dejó una línea recta donde empieza la nube lisa: se difumina solo esa franja.
franja = Image.new('L', img.size)
ImageDraw.Draw(franja).rectangle((-60, 768, 250, 812), fill=255)
img.paste(img.filter(ImageFilter.GaussianBlur(16)), mask=franja.filter(ImageFilter.GaussianBlur(14)))

ancho, alto = img.size
nuevo = round(ancho * 82 / 42)  # la medida que se vende
arriba = (alto - nuevo) // 2
img = img.crop((0, arriba, ancho, arriba + nuevo))
for lado, nombre in ((1400, ''), (600, '-600')):
    img.resize((round(lado * 42 / 82), lado), Image.LANCZOS).save(f'public/images/obras/astronauta-nubes-rosas{nombre}.webp', quality=86, method=6)
