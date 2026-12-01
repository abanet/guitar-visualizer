#!/usr/bin/env python3
"""Miniaturas de "Arpegios sobre el ii-V-i menor" (12-01): mismo esquema que generate-iiVI-thumbnails.py con su propia
plantilla (acento carmesí y "ii - V - i"); idea de Alberto: una familia común para todas las progresiones. En la
pincelada va la tonalidad menor ("Am"). Uso: python3 generate-iiVi-menor-thumbnails.py [--only Am_FormaC]
"""
import importlib.util
import sys
from pathlib import Path

_spec = importlib.util.spec_from_file_location('iivi', Path(__file__).parent / 'generate-iiVI-thumbnails.py')
m = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(m)
m.ASSETS = '~/guitar-visualizer-assets/miniaturas-ii-V-i-menor'
m.PLANTILLA = 'plantilla_iiVi_menor_v1.png'
m.IIVI = {k: ('', '', '') for k in ('Am', 'Em', 'Bm', 'F#m', 'Dbm', 'Abm', 'Ebm', 'Bbm', 'Fm', 'Cm', 'Gm', 'Dm')}

if __name__ == '__main__':
    base = sys.argv[1:]
    for serie, tempo, prefijo in (('progresivo', '50-100 BPM', 'Cambio_ii-V-i_menor_progresivo'), ('fijo', '80 BPM', 'Cambio_ii-V-i_menor')):
        sys.argv = [sys.argv[0], '--tempo', tempo, '--prefijo', prefijo, '--out', f'{m.ASSETS}/{serie}', *base]
        m.main()
