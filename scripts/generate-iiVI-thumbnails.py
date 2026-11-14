#!/usr/bin/env python3
"""Miniaturas de "Arpegios sobre el ii-V-I" (progresivo 50-100 BPM, 12 tonalidades × 5 formas CAGED).

Plantilla de ChatGPT (11-12, versión jazz pedida por Alberto: "como este movimiento es muy de jazz igual le venía bien
una miniatura más jazzy"; título "ii - V - I" sin los 7, también decisión suya). Hermana de la del I7 → IV7
(generate-cambios-arpegio-thumbnails.py), con los mismos tres huecos medidos sobre esta plantilla (1670x941):
  - pincelada amarilla → la tonalidad a secas ("C", "F#"…; decisión de Alberto 11-12; --estilo acordes/ambos guarda las otras pruebas),
  - placa turquesa     → "Forma <X>",
  - raya de "TEMPO"    → "50-100 BPM".
La casilla del centro dice "ACORDES DE SÉPTIMA": NO "3ª y 7ª destacadas" (los vídeos no las destacan; Alberto, 11-12).

Uso:
  python3 scripts/generate-iiVI-thumbnails.py [--only C_FormaE] [--out <dir>] [--tempo "50-100 BPM"]
Deja Cambio_ii-V-I_progresivo-<K>_Forma<X>.jpg (el mismo nombre que el vídeo) en
~/guitar-visualizer-assets/miniaturas-ii-V-I/progresivo.
"""
import argparse
import importlib.util
from pathlib import Path

from PIL import Image, ImageDraw

_aqui = Path(__file__).parent
_spec = importlib.util.spec_from_file_location('bpm_thumbs', _aqui / 'generate-bpm-thumbnails.py')
_bpm = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_bpm)
_spec2 = importlib.util.spec_from_file_location('cambios_thumbs', _aqui / 'generate-cambios-arpegio-thumbnails.py')
_cam = importlib.util.module_from_spec(_spec2)
_spec2.loader.exec_module(_cam)

ASSETS = '~/guitar-visualizer-assets/miniaturas-ii-V-I'
# Sin la raya amarilla bajo TEMPO (Alberto 11-12: "quita el subrayado que hay bajo el tempo"; fondo liso casi negro,
# rellenado interpolando entre la fila de encima y la de debajo).
PLANTILLA = 'plantilla_iiVI_jazz_v1_sinraya.png'
# Huecos medidos sobre la plantilla (11-12): pincelada (zona densa 1082-1619 × 56-209), interior de la placa
# (borde cian 1159-1612 × 216-360) y encima de la raya de tempo (1205-1417, y 895).
BOX_TONO = (1080, 70, 1630, 198)
BOX_PLACA = (1190, 238, 1585, 340)
# Estilo "ambos": la tonalidad arriba en grande y los tres acordes debajo, dentro de la misma pincelada.
BOX_TONO_ARRIBA = (1110, 58, 1600, 140)
BOX_ACORDES_ABAJO = (1140, 146, 1570, 200)
BOX_TEMPO = (1205, 864, 1420, 906)
AMARILLO = (255, 222, 0)
# ii7 - V7 - Imaj7 de cada tonalidad, con el deletreo de la tonalidad (Db: Ebm7 Ab7 Dbmaj7, no D#m7…).
IIVI = {'C': ('Dm7', 'G7', 'Cmaj7'), 'G': ('Am7', 'D7', 'Gmaj7'), 'D': ('Em7', 'A7', 'Dmaj7'), 'A': ('Bm7', 'E7', 'Amaj7'),
        'E': ('F#m7', 'B7', 'Emaj7'), 'B': ('C#m7', 'F#7', 'Bmaj7'), 'F#': ('G#m7', 'C#7', 'F#maj7'), 'Db': ('Ebm7', 'Ab7', 'Dbmaj7'),
        'Ab': ('Bbm7', 'Eb7', 'Abmaj7'), 'Eb': ('Fm7', 'Bb7', 'Ebmaj7'), 'Bb': ('Cm7', 'F7', 'Bbmaj7'), 'F': ('Gm7', 'C7', 'Fmaj7')}
FORMAS = ['C', 'A', 'G', 'E', 'D']


def medidas(acordes, tam, font_path):
    f = _bpm.ImageFont.truetype(font_path, tam)
    bbs = [f.getbbox(a) for a in acordes]
    hueco = tam * 0.8
    ancho = sum(b[2] - b[0] for b in bbs) + hueco * (len(acordes) - 1)
    alto = max(b[3] for b in bbs) - min(b[1] for b in bbs)
    return f, bbs, hueco, ancho, alto


def tam_que_cabe(acordes, caja, font_path):
    for tam in range(130, 20, -1):
        *_, ancho, alto = medidas(acordes, tam, font_path)
        if ancho <= caja[2] - caja[0] and alto <= caja[3] - caja[1]:
            return tam
    return 20


def estampar_progresion(img, acordes, caja, font_path, color, tam):
    """"Dm7 → G7 → Cmaj7" centrado en la caja: acordes y, entre ellos, la flecha dibujada (la Anton no trae "→")."""
    f, bbs, hueco, ancho, _ = medidas(acordes, tam, font_path)
    cx, cy = (caja[0] + caja[2]) / 2, (caja[1] + caja[3]) / 2
    top, bot = min(b[1] for b in bbs), max(b[3] for b in bbs)
    y = cy - (top + bot) / 2
    x = cx - ancho / 2
    d = ImageDraw.Draw(img)
    for i, (a, bb) in enumerate(zip(acordes, bbs)):
        d.text((x - bb[0], y), a, font=f, fill=color)
        x += bb[2] - bb[0]
        if i < len(acordes) - 1:
            _cam.flecha(img, x + hueco * 0.15, x + hueco * 0.85, cy, max(4, tam * 0.09), color)
            x += hueco


def main():
    p = argparse.ArgumentParser(description='Miniaturas de arpegios sobre el ii-V-I.')
    p.add_argument('--font', default='~/Library/Fonts/Anton-Regular.ttf')
    p.add_argument('--only')
    p.add_argument('--tempo', default='50-100 BPM')
    p.add_argument('--prefijo', default='Cambio_ii-V-I_progresivo')
    p.add_argument('--out', default=ASSETS + '/progresivo')
    # --estilo (11-12, Alberto: "en las miniaturas pondría la tonalidad más que los tres acordes... o ambas cosas"):
    # acordes = solo "Dm7 → G7 → Cmaj7"; tono = solo "C MAYOR" grande; ambos = "C MAYOR" grande y los acordes debajo.
    # Elegido (11-12): "tono", y sin "MAYOR" ("por defecto se entiende que es mayor"): la tonalidad a secas, como en
    # las miniaturas de blues ("nunca hemos puesto más que la tonalidad", 11-01).
    p.add_argument('--estilo', choices=['acordes', 'tono', 'ambos'], default='tono')
    args = p.parse_args()
    font_path = str(Path(args.font).expanduser())
    out_dir = Path(args.out).expanduser()
    out_dir.mkdir(parents=True, exist_ok=True)
    tpl = Image.open(Path(ASSETS).expanduser() / PLANTILLA).convert('RGB')
    f_placa = _bpm.tamano_que_cabe('Forma C', BOX_PLACA, font_path, 90, 0)
    f_tempo = _bpm.tamano_que_cabe(args.tempo, BOX_TEMPO, font_path, 60, 0)
    # Un solo tamaño para todas (el de la progresión más ancha), como en las demás series.
    tam = min(tam_que_cabe(v, BOX_TONO, font_path) for v in IIVI.values())
    tono = lambda k: k if args.estilo == 'tono' else f'{k} MAYOR'
    f_tono = _bpm.ImageFont.truetype(font_path, _bpm.tamano_uniforme([tono(k) for k in IIVI], BOX_TONO if args.estilo == 'tono' else BOX_TONO_ARRIBA, font_path, 130, 0))
    tam_abajo = min(tam_que_cabe(v, BOX_ACORDES_ABAJO, font_path) for v in IIVI.values())
    n = 0
    for k, acordes in IIVI.items():
        for forma in FORMAS:
            nombre = f"{args.prefijo}-{k.replace('#', 's')}_Forma{forma}"
            if args.only and args.only not in nombre:
                continue
            img = tpl.copy()
            if args.estilo == 'acordes':
                estampar_progresion(img, acordes, BOX_TONO, font_path, (8, 8, 8), tam)
            elif args.estilo == 'tono':
                _bpm.estampar(img, tono(k), BOX_TONO, f_tono, (8, 8, 8), 0, (0, 0, 0))
            else:
                _bpm.estampar(img, tono(k), BOX_TONO_ARRIBA, f_tono, (8, 8, 8), 0, (0, 0, 0))
                estampar_progresion(img, acordes, BOX_ACORDES_ABAJO, font_path, (8, 8, 8), tam_abajo)
            _bpm.estampar(img, f'Forma {forma}', BOX_PLACA, f_placa, (255, 255, 255), 0, (0, 0, 0))
            _bpm.estampar(img, args.tempo, BOX_TEMPO, f_tempo, AMARILLO, 0, (0, 0, 0))
            img.save(out_dir / f'{nombre}.jpg', quality=93)
            n += 1
    print(f'Listo: {n} miniaturas en {out_dir} (tamaño de los acordes: {tam})')


if __name__ == '__main__':
    main()
