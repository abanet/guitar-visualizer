#!/usr/bin/env python3
"""Miniaturas de la serie de TÉCNICA (11-11): plantilla de ChatGPT (tecnica/plantillas/plantillaTecnica.png, con la
etiqueta dorada y el círculo vacíos) + nombre del ejercicio en la etiqueta y tempo en el círculo ("80 BPM" en los
fijos, "50-120 BPM" en el incremental). Solo se estampa texto; la imagen no se retoca.

Uso: python3 scripts/generate-tecnica-thumbnails.py   (recorre ~/Downloads/Tecnica-propuestas/v2 y v2/fijos)
Deja <vídeo>.jpg en ~/guitar-visualizer-assets/tecnica/miniaturas/.
"""
import re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

PLD = Path.home() / 'guitar-visualizer-assets/tecnica/plantillas'
# 11-11 (Alberto: "estandarizar las miniaturas… todas las de una misma técnica, con una imagen que tenga que ver con
# la técnica" y "también tendrá que poner el nivel"): misma maqueta para toda la técnica, imagen por FAMILIA (mano
# izquierda: trinos, ligados…; mano derecha con púa: púa alterna, salto de cuerda, palm mute…) e insignia de nivel.
FAMILIA = {'trinos': 'plantillaTecnica_ManoIzquierda.png', 'puaUnaCuerda': 'plantillaTecnicaPua.png'}
NIVEL = {'trinos': 'Inicial', 'puaUnaCuerda': 'Inicial'}
COLOR_NIVEL = {'Inicial': '#3fae5f', 'Intermedio': '#e08a2e', 'Avanzado': '#d64545'}
OUT = Path.home() / 'guitar-visualizer-assets/tecnica/miniaturas'
SRC = Path.home() / 'Downloads/Tecnica-propuestas/v2'
F = '/System/Library/Fonts/Supplemental/Arial Black.ttf'
NOMBRE = {'trinos': 'TRINOS', 'puaUnaCuerda': 'PÚA ALTERNA'}
RECT = (30, 224, 690, 380)      # etiqueta dorada (medida sobre las plantillas a 1280×720; ChatGPT la deja igual en las dos)
CIRC = (160, 536, 112)          # centro y radio interior del círculo


def ajusta(d, t, w, h):
    for s in range(220, 10, -2):
        f = ImageFont.truetype(F, s); x0, y0, x1, y1 = d.textbbox((0, 0), t, font=f)
        if x1 - x0 <= w and y1 - y0 <= h:
            return f
    return ImageFont.truetype(F, 12)


def centra(d, t, f, cx, cy, **kw):
    x0, y0, x1, y1 = d.textbbox((0, 0), t, font=f); d.text((cx - (x0 + x1) / 2, cy - (y0 + y1) / 2), t, font=f, **kw)


OUT.mkdir(parents=True, exist_ok=True)
for v in sorted(list(SRC.glob('Tecnica_*.mp4')) + list((SRC / 'fijos').glob('Tecnica_*.mp4'))):
    m = re.match(r'Tecnica_\d+_(\w+?)(_fijo)?_(\d+)(?:-(\d+))?bpm$', v.stem)
    if not m or m.group(1) not in NOMBRE:
        continue
    im = Image.open(PLD / FAMILIA[m.group(1)]).convert('RGB')
    if im.size != (1280, 720): im = im.resize((1280, 720), Image.LANCZOS)
    d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = RECT
    centra(d, NOMBRE[m.group(1)], ajusta(d, NOMBRE[m.group(1)], (x1 - x0) * 0.86, (y1 - y0) * 0.58), (x0 + x1) / 2, (y0 + y1) / 2, fill='#111111')
    cx, cy, r = CIRC
    tempo = m.group(3) if m.group(2) else f'{m.group(3)}-{m.group(4)}'
    centra(d, tempo, ajusta(d, tempo, r * 1.5, r * 0.75), cx, cy - r * 0.16, fill='white')
    centra(d, 'BPM', ajusta(d, 'BPM', r * 0.9, r * 0.32), cx, cy + r * 0.5, fill='#e2b34f')
    # Insignia de nivel, a la derecha del círculo.
    nivel = 'NIVEL ' + NIVEL[m.group(1)].upper(); fn = ajusta(d, nivel, 250, 34)
    bx0, by0, bx1, by1 = d.textbbox((0, 0), nivel, font=fn); bw, bh = bx1 - bx0 + 44, 64; X, Y = 300, 504
    d.rounded_rectangle((X, Y, X + bw, Y + bh), radius=32, fill=COLOR_NIVEL[NIVEL[m.group(1)]])
    centra(d, nivel, fn, X + bw / 2, Y + bh / 2, fill='white')
    im.save(OUT / f'{v.stem}.jpg', quality=92); print('✓', v.stem)
