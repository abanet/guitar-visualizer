#!/usr/bin/env python3
"""Miniaturas de los 24 vídeos del Spider 2027 (uno por digitación, día N = combinación N del PDF).

Plantilla de ChatGPT con los huecos vacíos (12-09, encargo en spider/encargo-miniatura-spider-calentamiento.md):
hueco negro grande = digitación, cinta roja = "DÍA NN", recuadro pequeño = "60–130 BPM". Las cajas se midieron sobre
la plantilla v1 (píxeles oscuros / rojos); si se cambia la plantilla, volver a medirlas.

Uso: python3 scripts/generate-spider-thumbnails.py [--solo N] [--plantilla …] [--out …]
"""
import argparse, os, re, sys
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(__file__))
ASSETS = os.path.expanduser('~/guitar-visualizer-assets/spider')
VIDEOS = os.path.join(ASSETS, 'videos/digitaciones/con-final/final')

# Mismas 24 combinaciones y en el mismo orden que generate-spider-pdf.py (día N = combinación N).
import importlib.util
_spec = importlib.util.spec_from_file_location('spdf', os.path.join(os.path.dirname(__file__), 'generate-spider-pdf.py'))
try:
    _m = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(_m); COMBINACIONES = _m.COMBINACIONES
except Exception:
    COMBINACIONES = None

CAJA_DIG = (44, 330, 838, 704)     # interior del hueco negro grande
CAJA_DIA = (60, 772, 870, 894)     # cinta roja (paralelogramo: se centra en su parte central)
CAJA_BPM = (1212, 778, 1630, 890)  # recuadro pequeño de abajo a la derecha


def ajusta(d, texto, caja, fuente, tam_max, relleno=0.86):
    x0, y0, x1, y1 = caja
    tam = tam_max
    while tam > 10:
        f = ImageFont.truetype(fuente, tam)
        l, t, r, b = d.textbbox((0, 0), texto, font=f)
        if r - l <= (x1 - x0) * relleno and b - t <= (y1 - y0) * relleno:
            break
        tam -= 2
    l, t, r, b = d.textbbox((0, 0), texto, font=f)
    return f, ((x0 + x1) / 2 - (l + r) / 2, (y0 + y1) / 2 - (t + b) / 2)


def miniatura(plantilla, fuente, dia, comb, bpm, out):
    im = Image.open(plantilla).convert('RGB')
    d = ImageDraw.Draw(im)
    # Digitación: dedos en blanco, guiones en amarillo (como el borde del hueco) para que se lea el orden de un vistazo.
    partes = comb.split('-')
    x0, y0, x1, y1 = CAJA_DIG
    tam = 360
    while True:
        f = ImageFont.truetype(fuente, tam)
        sep = tam * .07  # aire a cada lado del guion
        anchos = [d.textlength(p, font=f) for p in partes]
        wg = d.textlength('-', font=f)
        total = sum(anchos) + 3 * (wg + 2 * sep)
        l, t, r, b = d.textbbox((0, 0), '1234', font=f)
        if total <= (x1 - x0) * .88 and b - t <= (y1 - y0) * .72:
            break
        tam -= 4
    x = (x0 + x1) / 2 - total / 2
    y = (y0 + y1) / 2 - (t + b) / 2
    for i, p in enumerate(partes):
        d.text((x, y), p, font=f, fill='white')
        x += anchos[i]
        if i < len(partes) - 1:
            d.text((x + sep, y), '-', font=f, fill=(250, 196, 40))
            x += wg + 2 * sep
    f, pos = ajusta(d, f'DÍA {dia:02d}', CAJA_DIA, fuente, 140, .9)
    d.text(pos, f'DÍA {dia:02d}', font=f, fill='white')
    f, pos = ajusta(d, bpm, CAJA_BPM, fuente, 90, .82)
    d.text(pos, bpm, font=f, fill='white')
    im.save(out, quality=92)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--plantilla', default=os.path.join(ASSETS, 'miniaturas/plantilla_spider_v1.png'))
    p.add_argument('--font', default='~/Library/Fonts/Anton-Regular.ttf')
    p.add_argument('--out', default=os.path.join(ASSETS, 'miniaturas'))
    p.add_argument('--solo', type=int)
    a = p.parse_args()
    fuente = os.path.expanduser(a.font)
    # Los datos salen de los nombres de los vídeos (Spider_dia03_1243_60-130bpm.mp4) y se cruzan con el PDF.
    for fn in sorted(os.listdir(VIDEOS)):
        m = re.match(r'Spider_dia(\d+)_(\d{4})_(\d+)-(\d+)bpm\.mp4$', fn)
        if not m:
            continue
        dia, comb = int(m[1]), '-'.join(m[2])
        if a.solo and dia != a.solo:
            continue
        if COMBINACIONES and COMBINACIONES[dia - 1] != comb:
            sys.exit(f'✗ {fn}: el PDF dice {COMBINACIONES[dia - 1]} para el día {dia}')
        out = os.path.join(a.out, fn.replace('.mp4', '.jpg'))
        miniatura(a.plantilla, fuente, dia, comb, f'{m[3]}–{m[4]} BPM', out)
        print('✓', out)


if __name__ == '__main__':
    main()
