#!/usr/bin/env python3
"""Miniaturas de los vídeos de COLABORACIÓN con profesores (12-07).

Decisión de Alberto (12-07): "lo más importante es el ejercicio… mejor no poner la colaboración en la plantilla, ya se
pone la colaboración en la descripción y en el título". Así que cada colaboración usa la miniatura de SU serie, sin
nada que diga «colaboración» (la plantilla de ChatGPT con «COLABORACIÓN» queda descartada):
  - ii-V-I de Adrián Lombardi → plantilla jazz de "Arpegios sobre el ii-V-I" (pincelada "12 TONOS", placa, tempo).
  - Ligados de José Luis Arrazola → plantilla de TÉCNICA de mano izquierda (etiqueta, círculo de bpm, nivel).
Solo se estampa texto; las plantillas no se retocan.
12-07 (Alberto: "si se va a mezclar con los ejercicios que tengo yo en la lista, podría interesar en el thumbnail indicar
en pequeño… así dentro de la lista se ve cuáles son del canal y cuáles colaboraciones"): píldora pequeña oscura con
borde turquesa "Ejercicio de <profesor>" (la misma fórmula que el título y la descripción).

Uso: python3 scripts/generate-colab-thumbnails.py
Deja <vídeo>.jpg en ~/guitar-visualizer-assets/colaboradores/miniaturas/.
"""
import importlib.util
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

AQUI = Path(__file__).parent
A = Path.home() / 'guitar-visualizer-assets'
OUT = A / 'colaboradores/miniaturas'


def carga(nombre, fichero):
    spec = importlib.util.spec_from_file_location(nombre, AQUI / fichero)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


_bpm = carga('bpm_thumbs', 'generate-bpm-thumbnails.py')
_ii = carga('iivi_thumbs', 'generate-iiVI-thumbnails.py')


TURQ = (38, 198, 218)


def pildora(img, texto, x, y, alto, font_path, ancla='izq'):
    """Píldora "Ejercicio de …": fondo casi negro semitransparente, borde turquesa, texto blanco."""
    f = ImageFont.truetype(font_path, int(alto * 0.5))
    x0, y0, x1, y1 = f.getbbox(texto); w = x1 - x0 + alto * 0.9
    if ancla == 'der': x -= w
    capa = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(capa)
    d.rounded_rectangle((x, y, x + w, y + alto), radius=alto / 2, fill=(10, 10, 12, 215), outline=TURQ + (255,), width=max(2, int(alto * 0.06)))
    d.text((x + w / 2 - (x0 + x1) / 2, y + alto / 2 - (y0 + y1) / 2), texto, font=f, fill='white')
    img.paste(Image.alpha_composite(img.convert('RGBA'), capa).convert('RGB'))


def iivi():
    font = str(Path('~/Library/Fonts/Anton-Regular.ttf').expanduser())
    img = Image.open(A / 'miniaturas-ii-V-I' / _ii.PLANTILLA).convert('RGB')
    for texto, caja, color, tope in (('12 TONOS', _ii.BOX_TONO, (8, 8, 8), 130), ('Cadena de ii-V-I', _ii.BOX_PLACA, (255, 255, 255), 90),
                                     ('60-140 BPM', _ii.BOX_TEMPO, _ii.AMARILLO, 60)):
        _bpm.estampar(img, texto, caja, _bpm.tamano_que_cabe(texto, caja, font, tope, 0), color, 0, (0, 0, 0))
    pildora(img, 'Ejercicio de Adrián Lombardi', 1590, 366, 68, F, 'der')   # bajo la placa, alineada a su derecha
    img.save(OUT / 'Colab_6CuerdasOnline_iiVI_12tonos_60-140bpm.jpg', quality=93)


# Ligados: (vídeo, etiqueta, tempo, nivel). Nivel por el tempo de arranque y la figura (Alberto 12-07: los seisillos
# "a 40 ya son de nivel medio"; por eso empiezan en tresillos, pero el ejercicio sigue siendo intermedio).
LIGADOS = [
    ('Colab_Arrazola_Ligados1_tiron-al-aire_60-120bpm', 'LIGADOS · AL AIRE', '60-120', 'Inicial'),
    ('Colab_Arrazola_Ligados2_martillo_60-120bpm', 'LIGADOS · MARTILLO', '60-120', 'Inicial'),
    ('Colab_Arrazola_Ligados3_tiron_60-120bpm', 'LIGADOS · TIRÓN', '60-120', 'Inicial'),
    ('Colab_Arrazola_Ligados4_cromatico_50-120bpm', 'LIGADOS · CROMÁTICO', '50-120', 'Intermedio'),
    ('Colab_Arrazola_Ligados5_1-3-4-tresillos_50-120bpm', 'LIGADOS · 1-3-4', '50-120', 'Intermedio'),
    ('Colab_Arrazola_Ligados6_HPPHH_50-120bpm', 'LIGADOS · H P P H H', '50-120', 'Intermedio'),
    ('Colab_Arrazola_Ligados7_PHHPP_50-120bpm', 'LIGADOS · P H H P P', '50-120', 'Intermedio'),
]
F = '/System/Library/Fonts/Supplemental/Arial Black.ttf'
RECT, CIRC = (30, 224, 690, 380), (160, 536, 112)   # los mismos huecos que generate-tecnica-thumbnails.py
COLOR_NIVEL = {'Inicial': '#3fae5f', 'Intermedio': '#e08a2e', 'Avanzado': '#d64545'}


def ajusta(d, t, w, h):
    for s in range(220, 10, -2):
        f = ImageFont.truetype(F, s); x0, y0, x1, y1 = d.textbbox((0, 0), t, font=f)
        if x1 - x0 <= w and y1 - y0 <= h:
            return f
    return ImageFont.truetype(F, 12)


def centra(d, t, f, cx, cy, **kw):
    x0, y0, x1, y1 = d.textbbox((0, 0), t, font=f); d.text((cx - (x0 + x1) / 2, cy - (y0 + y1) / 2), t, font=f, **kw)


def ligados():
    tpl = Image.open(A / 'tecnica/plantillas/plantillaTecnica_ManoIzquierda.png').convert('RGB')
    if tpl.size != (1280, 720): tpl = tpl.resize((1280, 720), Image.LANCZOS)
    # Un solo tamaño de etiqueta para los 7 (el que cabe en la más larga), como en las demás series.
    d0 = ImageDraw.Draw(tpl.copy()); x0, y0, x1, y1 = RECT
    fe = min((ajusta(d0, e, (x1 - x0) * 0.86, (y1 - y0) * 0.58) for _, e, _, _ in LIGADOS), key=lambda f: f.size)
    for nombre, etiqueta, tempo, nivel in LIGADOS:
        im = tpl.copy(); d = ImageDraw.Draw(im)
        centra(d, etiqueta, fe, (x0 + x1) / 2, (y0 + y1) / 2, fill='#111111')
        cx, cy, r = CIRC
        centra(d, tempo, ajusta(d, tempo, r * 1.5, r * 0.75), cx, cy - r * 0.16, fill='white')
        centra(d, 'BPM', ajusta(d, 'BPM', r * 0.9, r * 0.32), cx, cy + r * 0.5, fill='#e2b34f')
        t = 'NIVEL ' + nivel.upper(); fn = ajusta(d, t, 250, 34)
        bx0, _, bx1, _ = d.textbbox((0, 0), t, font=fn); bw, bh = bx1 - bx0 + 44, 64; X, Y = 300, 504
        d.rounded_rectangle((X, Y, X + bw, Y + bh), radius=32, fill=COLOR_NIVEL[nivel])
        centra(d, t, fn, X + bw / 2, Y + bh / 2, fill='white')
        pildora(im, 'Ejercicio de José Luis Arrazola', 300, 588, 50, F)   # bajo la insignia de nivel
        im.save(OUT / f'{nombre}.jpg', quality=92)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    iivi(); ligados()
    print('✓', len(list(OUT.glob('*.jpg'))), 'miniaturas en', OUT)
