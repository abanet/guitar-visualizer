#!/usr/bin/env python3
"""Plantillas imprimibles de la tienda Ko-fi (BanetMasa), rediseño 2026-12-04.

Alberto 12-04: las dos plantillas gratis de Ko-fi ("Plantilla de mástil completo de la guitarra (12 trastes)" y
"Plantilla para acordes o arpegios", hechas en 2024 con fondo amarillo) "son muy cutres pero pueden ser útiles":
mismo contenido, más diseño. Lo que cambia y por qué:
  - fondo blanco (el amarillo gastaba tinta y al escribir encima con lápiz no se lee bien);
  - cabecera y pie con la marca (fondos de ChatGPT, ver FONDOS) y QR a la tienda, para que lo impreso lleve el canal;
  - cuerdas con su nombre (E A D G B E) y grosor creciente, cejuela marcada y números de traste;
  - acordes/arpegios: línea para el nombre y casilla de "traste inicial" en vez de los puntos fijos en 3-5-7
    (con los puntos fijos el diagrama solo valía empezando en el traste 1).
Todo vectorial (reportlab 3.6, como generate-spider-pdf.py), una página A4 vertical cada una.

Uso: python3 scripts/generate-plantillas-kofi.py [--out-dir ~/guitar-visualizer-assets/kofi/plantillas]
"""
import argparse
from pathlib import Path

from PIL import Image
from reportlab.graphics import renderPDF
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

ROJO = HexColor('#e1251b')
NEGRO = HexColor('#111111')
GRIS = HexColor('#8a8f96')
GRIS_TRASTE = HexColor('#b9bdc3')
GRIS_PUNTO = HexColor('#d5d8dc')
CUERDAS = ['E', 'B', 'G', 'D', 'A', 'E']          # de arriba abajo: 1ª (aguda) arriba, como en la tablatura
GROSOR = [0.45, 0.55, 0.7, 0.9, 1.1, 1.3]
W, H = A4
M = 34                                           # margen lateral

# 12-04 (Alberto: "quiero unos diseños óptimos"): cabecera, recuadro del QR y pie son fondos de ChatGPT con el
# centro EN BLANCO (como el Spider: si ChatGPT dibuja los mástiles salen trastes torcidos o cuerdas de más).
# Aquí solo va lo exacto: mástiles, rótulos y un QR de verdad. Medidas en px de los fondos (1054x1492):
FONDOS = Path('~/guitar-visualizer-assets/kofi/plantillas/fondos').expanduser()
FPX = (1054, 1492)
LINEA_CAB, LINEA_PIE = 213, 1452                 # línea roja de la cabecera y del pie
QR_PX = (859, 20, 1028, 189)
X_PX = (24, 1030)                                # extremos de las líneas rojas = ancho útil
URL_QR = 'https://ko-fi.com/banetmasa/shop'
K = W / FPX[0]                                   # puntos por px; el fondo es casi A4 y se centra en alto
DY = (H - FPX[1] * K) / 2
px = lambda x: x * K
py = lambda y: H - DY - y * K


def fondo(c, nombre):
    """Pone el fondo de ChatGPT y el QR; devuelve (x0, x1, y_top, y_bot) del área libre en puntos."""
    im = Image.open(FONDOS / nombre).convert('RGB')
    c.drawImage(ImageReader(im.resize((im.width * 2, im.height * 2), Image.LANCZOS)), 0, DY, W, FPX[1] * K)
    x0, y0, x1, y1 = QR_PX
    qx, qy, qw, qh = px(x0), py(y1), px(x1) - px(x0), py(y0) - py(y1)
    c.setFillColor(NEGRO); c.setFont('Helvetica-Bold', 5.6)
    c.drawCentredString(qx + qw / 2, qy + 6, 'MÁS PLANTILLAS · KO-FI')
    lado = min(qw, qh) - 24
    w = QrCodeWidget(URL_QR, barLevel='M')
    b = w.getBounds()
    d = Drawing(lado, lado, transform=[lado / (b[2] - b[0]), 0, 0, lado / (b[3] - b[1]), 0, 0]); d.add(w)
    renderPDF.draw(d, c, qx + (qw - lado) / 2, qy + 6 + (qh - 6 - lado) / 2 + 2)
    return px(X_PX[0]) + 4, px(X_PX[1]) - 4, py(LINEA_CAB) - 16, py(LINEA_PIE) + 14


def mastil(c, x0, y_top, ancho, trastes, sep, numeros=True, puntos=True, abierta=16, nombres=True):
    """Mástil horizontal: cuerda 1ª arriba. x0 = borde izquierdo (incluye la columna de nombres y la de al aire)."""
    xn = x0 + (9 if nombres else 0) + abierta     # cejuela
    paso = (x0 + ancho - xn) / trastes
    ys = [y_top - i * sep for i in range(6)]
    # Puntos de posición entre las cuerdas 3ª y 4ª (doble en el 12).
    if puntos:
        c.setFillColor(GRIS_PUNTO)
        ymed = (ys[2] + ys[3]) / 2
        for t in (3, 5, 7, 9, 15, 17, 19, 21):
            if t <= trastes:
                c.circle(xn + (t - 0.5) * paso, ymed, sep * 0.28, stroke=0, fill=1)
        if trastes >= 12:
            for yy in ((ys[1] + ys[2]) / 2, (ys[3] + ys[4]) / 2):
                c.circle(xn + 11.5 * paso, yy, sep * 0.28, stroke=0, fill=1)
    # Trastes.
    c.setStrokeColor(GRIS_TRASTE); c.setLineWidth(0.9)
    for t in range(1, trastes + 1):
        x = xn + t * paso
        c.line(x, ys[0], x, ys[5])
    # Cejuela.
    c.setStrokeColor(NEGRO); c.setLineWidth(3)
    c.line(xn, ys[0] + 0.6, xn, ys[5] - 0.6)
    # Cuerdas (también por la columna de al aire, para poder marcar notas al aire).
    c.setStrokeColor(HexColor('#3a3a3a'))
    for i, y in enumerate(ys):
        c.setLineWidth(GROSOR[i])
        c.line(xn - abierta + 3, y, x0 + ancho, y)
    if nombres:
        c.setFillColor(GRIS); c.setFont('Helvetica-Bold', 6.3)
        for i, y in enumerate(ys):
            c.drawCentredString(x0 + 4, y - 2.2, CUERDAS[i])
    if numeros:
        c.setFillColor(NEGRO); c.setFont('Helvetica-Bold', 7)
        for t in range(1, trastes + 1):
            c.setFillColor(ROJO if t in (5, 12) else NEGRO if t in (3, 7, 9) else GRIS)
            c.drawCentredString(xn + (t - 0.5) * paso, ys[5] - 11, str(t))
    return xn, paso, ys


def plantilla_mastil(out):
    c = canvas.Canvas(str(out), pagesize=A4)
    c.setTitle('BanetMasa · Plantilla de mástil completo (12 trastes)'); c.setAuthor('BanetMasa')
    xa, xb, ytop, ybot = fondo(c, 'fondo_plantilla_mastil.png')
    M_, ancho = xa, xb - xa
    n, sep = 7, 10
    alto = (ytop - ybot) / n
    for k in range(n):
        top = ytop - k * alto
        # Línea para el título de cada mástil (escala, tonalidad, forma…).
        c.setFillColor(GRIS); c.setFont('Helvetica', 6.5)
        c.drawString(M_, top - 6, 'TÍTULO')
        c.setStrokeColor(GRIS_TRASTE); c.setLineWidth(0.5)
        c.line(M_ + 26, top - 7, M_ + 250, top - 7)
        c.drawString(M_ + 266, top - 6, 'TONALIDAD')
        c.line(M_ + 307, top - 7, M_ + 380, top - 7)
        mastil(c, M_, top - 22, ancho, 12, sep)
    c.showPage(); c.save()


def plantilla_acordes(out):
    c = canvas.Canvas(str(out), pagesize=A4)
    c.setTitle('BanetMasa · Plantilla para acordes o arpegios'); c.setAuthor('BanetMasa')
    xa, xb, ytop, ybot = fondo(c, 'fondo_plantilla_acordes.png')
    cols, filas, sep = 2, 5, 15
    gap = 28
    wbox = (xb - xa - gap) / cols
    alto = (ytop - ybot) / filas
    for f in range(filas):
        for col in range(cols):
            x = xa + col * (wbox + gap)
            top = ytop - f * alto
            c.setFillColor(GRIS); c.setFont('Helvetica', 6.5)
            c.drawString(x, top - 7, 'NOMBRE')
            c.setStrokeColor(GRIS_TRASTE); c.setLineWidth(0.5)
            c.line(x + 30, top - 8, x + wbox - 62, top - 8)
            # Casilla del traste inicial: el diagrama vale para cualquier posición.
            c.drawString(x + wbox - 56, top - 7, 'TRASTE')
            c.setStrokeColor(NEGRO); c.setLineWidth(0.7)
            c.roundRect(x + wbox - 24, top - 12, 24, 13, 2.5, stroke=1, fill=0)
            mastil(c, x, top - 32, wbox, 8, sep, numeros=False, puntos=False, abierta=14)
    c.showPage(); c.save()


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--out-dir', default='~/guitar-visualizer-assets/kofi/plantillas')
    p.add_argument('--font', default='~/Library/Fonts/Anton-Regular.ttf')
    a = p.parse_args()
    d = Path(a.out_dir).expanduser(); d.mkdir(parents=True, exist_ok=True)
    pdfmetrics.registerFont(TTFont('Anton', str(Path(a.font).expanduser())))
    plantilla_mastil(d / 'BANETMASA_Plantilla_Mastil_12_trastes.pdf')
    plantilla_acordes(d / 'BANETMASA_Plantilla_Acordes_Arpegios.pdf')
    print('Listo:', d)


if __name__ == '__main__':
    main()
