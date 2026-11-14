#!/usr/bin/env python3
"""Bases de UN acorde para las fichas de acorde, parcheando un .SGU (sin teclear en BiaB).

Por qué (Alberto, 11-13): todas las fichas de la colección llevan el mismo estilo de base; el elegido es el de
AcordeParaTetradas*_50Compases_90bpm.SGU (_SP_COOL, 90 bpm). Esas bases están en C y duran 50 compases (10 × 5
estribillos); el vídeo de la ficha usa 120, así que aquí se cambian tres cosas del fichero:
  - tipo de acorde: offsets 0x21, 0x24, 0x27, 0x2a (compases 1, 9, 11 = final y 33);
  - fundamental:    offsets 0x33, 0x36, 0x39, 0x3c (C=1, Db=2 … A=10, Bb=11, B=12);
  - estribillos:    offset 0x48 (0x47 = último compás del estribillo, 10) → 12 estribillos = 120 compases.
Códigos de tipo comprobados en el XML exportado: 1 mayor, 16 m, 19 m7, 6 Maj7, 64 "7", 32 m7b5, 33 dim.

Uso: make-biab-ficha-acorde.py Am7 D7 Gmaj7 Bm7b5 E7 Am   →  …/MonoAcordes/FichaAcorde/FichaAcorde_<acorde>_120Compases_90bpm.SGU
"""
import re, sys, os
DIR = '/Volumes/BanetMasa/CanalGuitarra/BandInABox/Propios/MonoAcordes'
BASE = DIR + '/AcordeParaTetradasm7_50Compases_90bpm.SGU'
TIPOS = {'': 1, 'm': 16, 'm7': 19, 'maj7': 6, '7': 64, 'm7b5': 32, 'dim': 33}
RAICES = {'C': 1, 'C#': 2, 'Db': 2, 'D': 3, 'D#': 4, 'Eb': 4, 'E': 5, 'F': 6, 'F#': 7, 'Gb': 7, 'G': 8, 'G#': 9, 'Ab': 9, 'A': 10, 'A#': 11, 'Bb': 11, 'B': 12}
ESTRIBILLOS = 12
base = open(BASE, 'rb').read()
# La plantilla tiene que ser la que se describe arriba; si BiaB la reescribe con otro formato, mejor parar que estropear.
assert [base[o] for o in (0x21, 0x24, 0x27, 0x2a)] == [19] * 4 and [base[o] for o in (0x33, 0x36, 0x39, 0x3c)] == [1] * 4 and base[0x47:0x49] == bytes([10, 5]), 'plantilla inesperada'
os.makedirs(DIR + '/FichaAcorde', exist_ok=True)
for ac in sys.argv[1:]:
    m = re.match(r'^([A-G][#b]?)(.*)$', ac)
    tipo, raiz = TIPOS[m.group(2)], RAICES[m.group(1)]
    b = bytearray(base)
    for o in (0x21, 0x24, 0x27, 0x2a): b[o] = tipo
    for o in (0x33, 0x36, 0x39, 0x3c): b[o] = raiz
    b[0x48] = ESTRIBILLOS
    out = f'{DIR}/FichaAcorde/FichaAcorde_{ac}_120Compases_90bpm.SGU'
    open(out, 'wb').write(b)
    print(out)
