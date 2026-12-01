# Prueba 11-15: Alberto quiere que estos dos se distingan de los de la serie (que suben y bajan dentro de una forma):
# plantilla sin lema (la de las pentatónicas), "TRIADAS EN SUBIDA" en la pincelada y el recorrido abajo, en color.
import importlib.util, sys
from pathlib import Path
from PIL import Image, ImageFont
sp = importlib.util.spec_from_file_location('pat', 'scripts/generate-patrones-thumbnails.py'); pat = importlib.util.module_from_spec(sp); sp.loader.exec_module(pat)
b = pat._bpm; font = str(Path('~/Library/Fonts/Anton-Regular.ttf').expanduser())
tpl = Image.open(Path(pat.PENTA_TEMPLATE).expanduser()).convert('RGB')
out = Path(sys.argv[1]); out.mkdir(exist_ok=True)
PIN = sys.argv[2]; ABAJO = sys.argv[3]; COLOR = tuple(int(x) for x in sys.argv[4].split(','))
f_ej = b.tamano_que_cabe(PIN, pat.BOX_EJ, font, 104, 0)
f_tono = b.tamano_que_cabe('Db MAYOR', pat.BOX_TONO, font, 160, 0)
f_placa = b.tamano_que_cabe('Abierta · Tresillos', pat.BOX_PLACA, font, 80, 0)
tam = 62
while pat.espaciado(None, ABAJO, ImageFont.truetype(font, tam), 0, 0, tam * 0.22, None) > pat.ANCHO_ESCALA: tam -= 2
f_ab = ImageFont.truetype(font, tam); f_lema = ImageFont.truetype(pat.LEMA_FONT[0], 28, index=pat.LEMA_FONT[1])
for stem, placa in (('EscalasPorTriadas_C_Abierta1aCuerda_Negras_50-100bpm', 'Abierta · Negras'), ('EscalasPorTriadas_C_Abierta1aCuerda_Tresillos_60-120bpm', 'Abierta · Tresillos')):
    img = tpl.copy()
    b.estampar(img, PIN, pat.BOX_EJ, f_ej, (8, 8, 8), 0, (0, 0, 0))
    b.estampar(img, placa, pat.BOX_PLACA, f_placa, (255, 255, 255), 0, (0, 0, 0))
    b.estampar(img, 'C MAYOR', pat.BOX_TONO, f_tono, (255, 255, 255), 0, (0, 0, 0))
    pat.espaciado(img, ABAJO, f_ab, pat.CX_ABAJO, pat.CY_ESCALA, tam * 0.22, COLOR, ref='DELTRASTE')
    pat.espaciado(img, 'DE LENTO A RÁPIDO', f_lema, pat.CX_ABAJO, pat.CY_LEMA, 28 * 0.45, (235, 235, 235))
    img.save(out / (stem + '.jpg'), quality=93)
print('ok', tam)
