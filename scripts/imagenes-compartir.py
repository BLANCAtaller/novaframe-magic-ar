"""Imagen que se ve al compartir el enlace de una obra: colgada en el muro de la sala.

La obra llena casi todo el alto y no va a escala: en un chat se ve del tamaño de un
sello y ahí lo que importa es reconocerla. Sin precio, para que no quede viejo cuando
cambie la lista: el precio va en el texto del enlace.
Uso: python3 scripts/imagenes-compartir.py
"""
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ALTO_MAX, ANCHO_MAX = 556, 690
PIEZAS = {
    'astronauta-wormhole': (34, 56), 'geisha-pop-art': (42, 82), 'astronauta-espacial': (53, 56),
    'astronauta-nubes-rosas': (42, 82), 'city-reflection': (42, 82), 'estatua-bubblegum': (42, 82),
    'matias-bubble-bath': (52, 42),
    'la-noche-estrellada': (52, 42), 'la-gran-ola': (90, 60),
    'noche-sobre-el-rodano': (52, 42), 'terraza-de-cafe': (42, 52),
}

sala = Image.open('public/images/environments/sala_minimalista.webp').convert('RGB')
fondo = sala.crop((215, 236, 855, 572)).resize((1200, 630), Image.LANCZOS)
# El logo trae fondo negro: al sumarlo en modo pantalla, el negro desaparece.
logo = Image.open('public/images/branding/logo_v3.webp').convert('RGB')
logo.thumbnail((230, 80))
capa = Image.new('RGB', fondo.size)
capa.paste(logo, (28, 28))
fondo = ImageChops.screen(fondo, capa)

for slug, (ancho, alto) in PIEZAS.items():
    k = min(ALTO_MAX / alto, ANCHO_MAX / ancho)
    w, h = round(ancho * k), round(alto * k)
    x, y = (1200 - w) // 2, (630 - h) // 2 - 6
    img = fondo.copy()
    sombra = Image.new('L', img.size)
    ImageDraw.Draw(sombra).rectangle((x + 8, y + 14, x + w + 12, y + h + 18), fill=200)
    img.paste((0, 0, 0), mask=sombra.filter(ImageFilter.GaussianBlur(16)))
    img.paste(Image.open(f'public/images/obras/{slug}.webp').convert('RGB').resize((w, h), Image.LANCZOS), (x, y))
    img.save(f'public/images/compartir/{slug}.jpg', quality=84, optimize=True, progressive=True)
