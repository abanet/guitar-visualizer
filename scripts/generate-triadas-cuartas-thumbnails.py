#!/usr/bin/env python3
"""Miniaturas de "Triadas Machine · por cuartas" (48 vídeos de triadas-cuartas-v2).

Por qué (11-11): la serie de cuartas completa la de quintas, así que lleva su mismo diseño. Las 4 plantillas
(una por calidad, con el robot y "… POR CUARTAS") las hizo ChatGPT a partir de las miniaturas de quintas de Alberto,
con la etiqueta vacía y la zona de abajo limpia. Aquí solo se estampa el texto: "CUERDAS 321" dentro de la etiqueta
y la inversión debajo, como en la serie de quintas (no se retoca nada más de la imagen).

Uso: python3 scripts/generate-triadas-cuartas-thumbnails.py [--solo Mayores] [--out <dir>]
Deja <Calidad>_cuerdasNNN_<fundamental|inv1|inv2>.jpg en triadas-cuartas-v2/miniaturas/.
"""
import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

BASE = Path.home() / 'guitar-visualizer-assets' / 'triadas-cuartas-v2'
F_ETIQ = '/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf'
F_INV = '/System/Library/Fonts/Supplemental/Arial Black.ttf'
# Mayúsculas o no, como en la miniatura de quintas de cada calidad.
ESTILO = {'Mayores': True, 'Menores': False, 'Disminuidas': True, 'Aumentadas': True}
INV = {'fundamental': ('FUNDAMENTAL', 'Fundamental'), 'inv1': ('1ª INVERSIÓN', '1ª inversión'), 'inv2': ('2ª INVERSIÓN', '2ª inversión')}


def ajusta(draw, texto, fuente, ancho, alto):
    """El tamaño mayor que cabe en ancho × alto (por tinta real)."""
    for t in range(200, 10, -2):
        f = ImageFont.truetype(fuente, t)
        x0, y0, x1, y1 = draw.textbbox((0, 0), texto, font=f)
        if x1 - x0 <= ancho and y1 - y0 <= alto:
            return f
    return ImageFont.truetype(fuente, 12)


def centra(draw, texto, f, cx, cy, **kw):
    x0, y0, x1, y1 = draw.textbbox((0, 0), texto, font=f, stroke_width=kw.get('stroke_width', 0))
    draw.text((cx - (x0 + x1) / 2, cy - (y0 + y1) / 2), texto, font=f, **kw)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--solo')
    p.add_argument('--out', default=str(BASE / 'miniaturas'))
    a = p.parse_args()
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    cajas = json.load(open(BASE / 'plantillas' / 'cajas.json'))
    for q, caja in cajas.items():
        if a.solo and q != a.solo:
            continue
        x0, y0, x1, y1 = caja['box']
        cx, cy, w, h = (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0
        h = min(h, 120)   # la etiqueta medida puede incluir algo del brillo de alrededor
        oscuro = tuple(int(c * 0.35) for c in caja['color'])
        for v in sorted((BASE / q).glob('triads_cuerdas*_*.mp4')):
            cuerdas, inv = v.stem.split('_')[1].replace('cuerdas', ''), v.stem.split('_')[2]
            im = Image.open(BASE / 'plantillas' / f'plantillaTriadasCuartas_{q}.png').convert('RGB')
            d = ImageDraw.Draw(im)
            etiq = f'CUERDAS {cuerdas}'
            centra(d, etiq, ajusta(d, etiq, F_ETIQ, w * 0.8, h * 0.6), cx, cy, fill='white')
            texto = INV[inv][0 if ESTILO[q] else 1]
            fi = ajusta(d, texto, F_INV, 640, 118)
            centra(d, texto, fi, cx, y1 + 100, fill='white', stroke_width=8, stroke_fill=oscuro)
            dest = out / f'{q}_cuerdas{cuerdas}_{inv}.jpg'
            im.save(dest, quality=92)
            print('✓', dest.name)


if __name__ == '__main__':
    main()
