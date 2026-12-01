#!/usr/bin/env python3
"""Base progresiva para el RECORRIDO de las 4 rutas de formas cercanas (ii–V–I y ii–V–i menor), parcheando un .SGU.

Por qué (Alberto, 11-14): en la base progresiva de siempre el tempo sube cada 8 compases, lo mismo que dura una ruta,
así que cada ruta sonaba a un tempo distinto y nunca se daban las cuatro al mismo. "El cambio de velocidad debería
ocurrir una vez se ha dado la vuelta a todas": tramos de 32 compases (4 rutas × 2 vueltas), 50→100 de 10 en 10.

Lo que se sabe del formato (comprobado comparando plantillas, 11-14):
  - tempo inicial: byte 0x1c;
  - tipos de acorde desde 0x25 y fundamentales a continuación: dos tablas de 1020 casillas (4 por compás) comprimidas
    así: un byte distinto de 0 es un valor, y "00 n" son n ceros seguidos;
  - tras las fundamentales: 01 01 <último compás del estribillo> <nº de estribillos>;
  - ajustes por compás (solo en las progresivas): bloque comprimido igual, entre "… c1 f2 d2" + 2 bytes con la
    longitud del bloque comprimido (little-endian) + 10 ceros, y "f2 dc 47 06"; los 4 últimos bytes del fichero
    apuntan al "f2" de esa primera sección;
    cada compás ocupa 256 bytes, el compás b del estribillo e está en el registro e*256 + b y su tempo en el byte 2.
    El bloque tiene sitio para 5 estribillos, así que 6 tramos de 32 compases van como 3 estribillos de 64 compases
    con cambio de tempo en los compases 1 y 33.

Uso: make-biab-progresivo-rutas.py   →  …/CambiosArpegio/Cambio_ii-V-I_C_progresivo_rutas.SGU y el del menor.
Estructura resultante: 2 compases de cuenta + 192 compases (50,60,70,80,90,100 × 32) + compás final.
"""
import sys
DIR = '/Volumes/BanetMasa/CanalGuitarra/BandInABox/Propios/CambiosArpegio/'
TEMPOS = [50, 60, 70, 80, 90, 100]


def dec(d):
    out, i = bytearray(), 0
    while i < len(d):
        if d[i] == 0: out += bytes(d[i + 1]); i += 2
        else: out.append(d[i]); i += 1
    return out


def enc(o):
    out, i = bytearray(), 0
    while i < len(o):
        if o[i] == 0:
            j = i
            while j < len(o) and o[j] == 0: j += 1
            n = j - i
            while n > 0: k = min(255, n); out += bytes([0, k]); n -= k
            i = j
        else: out.append(o[i]); i += 1
    return bytes(out)


def tabla(b, ini):
    """Lee una tabla de 1020 casillas comprimida que empieza en `ini`; devuelve (casillas, fin)."""
    out, i = bytearray(), ini
    while len(out) < 1020:
        if b[i] == 0: out += bytes(b[i + 1]); i += 2
        else: out.append(b[i]); i += 1
    assert len(out) == 1020, 'tabla de acordes inesperada'
    return out, i


for nombre in ('Cambio_ii-V-I_C_progresivo', 'Cambio_ii-V-i_menor_C_progresivo'):
    b = open(DIR + nombre + '.SGU', 'rb').read()
    assert b[0x1c] == 50, 'tempo inicial inesperado'
    tipos, f1 = tabla(b, 0x25)
    raices, f2 = tabla(b, f1)
    assert b[f2:f2 + 4] == bytes([1, 1, 32, 3]), 'cabecera de estribillos inesperada'
    # acordes: los 32 compases (128 casillas) se repiten para llenar 64; el acorde final pasa a la casilla 256
    def doble(t):
        assert not any(t[129:]), 'hay acordes después del compás final'
        n = bytearray(1020); n[0:128] = t[0:128]; n[128:256] = t[0:128]; n[256] = t[128]; return n
    cab = enc(doble(tipos)) + enc(doble(raices)) + bytes([1, 1, 64, 3])
    resto = b[f2 + 4:]
    # ajustes por compás
    a = resto.find(bytes([0xc1, 0xf2, 0xd2])); z = resto.find(bytes([0xf2, 0xdc, 0x47, 0x06]), a + 5)
    assert a > 0 and z > a, 'no encuentro el bloque de ajustes por compás'
    # tras la marca hay 10 bytes a cero que no son parte de la tabla (se dejan como están)
    ini = a + 5 + 10; bloque = resto[ini:z]; d = dec(bloque)
    assert not any(resto[a + 5:ini]), 'cabecera del bloque inesperada'
    assert enc(d) == bloque and len(d) == 6 * 256 * 256, 'bloque de ajustes inesperado'
    viejos = [(i, v) for i, v in enumerate(d) if v]
    assert [v for _, v in viejos] == [55, 60, 65, 70, 75, 80, 85, 90, 95, 100] and all(i % 256 == 2 for i, _ in viejos), 'cambios de tempo inesperados'
    for i, _ in viejos: d[i] = 0
    k = 1
    for est in (1, 2, 3):
        for compas in (1, 33):
            if est == 1 and compas == 1: continue   # el primer tramo es el tempo inicial
            d[(est * 256 + compas) * 256 + 2] = TEMPOS[k]; k += 1
    # Los dos últimos bytes de la marca ("26 0c" = 3110) son la LONGITUD del bloque comprimido, no parte de la marca
    # (11-15: la primera exportación salió entera a 50 bpm; al cambiar los tempos el bloque mide otra cosa y BiaB,
    # con la longitud vieja, descartaba todos los cambios de tempo). Se comprueba en la plantilla y se reescribe.
    assert int.from_bytes(resto[a + 3:a + 5], 'little') == len(bloque), 'la longitud del bloque no está donde se esperaba'
    nd = enc(d)
    nuevo = b[:0x25] + cab + resto[:a + 3] + len(nd).to_bytes(2, 'little') + resto[a + 5:ini] + nd + resto[z:]
    # Y los 4 últimos bytes del fichero son la POSICIÓN de la primera sección ("f2 d2 …", justo tras el "c1"): si la
    # tabla de acordes cambia de tamaño hay que moverla, o BiaB no encuentra los ajustes por compás (11-15, pruebas
    # D y E: con estribillo de 64 y los acordes originales los tempos salían; con los acordes doblados, ninguno).
    sec = f2 + 4 + a + 1
    assert int.from_bytes(b[-4:], 'little') == sec and b[sec] == 0xf2, 'el puntero final a las secciones no está donde se esperaba'
    sec2 = 0x25 + len(cab) + a + 1
    assert nuevo[sec2] == 0xf2
    nuevo = nuevo[:-4] + sec2.to_bytes(4, 'little')
    out = DIR + nombre + '_rutas.SGU'
    open(out, 'wb').write(nuevo)
    print(out, len(b), '→', len(nuevo), 'bytes')
