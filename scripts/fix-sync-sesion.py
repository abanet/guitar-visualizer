#!/usr/bin/env python3
"""Mide y corrige el desfase imagen-audio de un vídeo de sesión (generate-videos-from-sessions.js).

Por qué (Alberto, 2026-11-05, muestra del ii-V-I): "el primer punto del metrónomo que se enciende con el primer golpe
es el segundo círculo" → la imagen iba ~600 ms ADELANTADA (casi un pulso). Una medida solo de fase (módulo un pulso)
no lo ve, así que aquí se compara el encendido del PUNTO 1 (el grande, el del primer tiempo) con el primer golpe
fuerte del audio, que en las bases de BiaB es el tiempo 1 del compás 3, tras 2 compases de cuenta en silencio.
Después desplaza la imagen (tpad clonando el primer fotograma si va adelantada, o recorte si va retrasada) y vuelve
a medir. Los guiones de octubre (sync.py y fixsync_corto.py) se perdieron con el scratchpad; esto los sustituye.

Uso: python3 scripts/fix-sync-sesion.py <video.mp4> --bpm <tempo inicial> [--out <salida.mp4>] [--solo-medir]
Requiere ffmpeg y numpy. Vídeo de 1600x900 con el metrónomo de 4 puntos arriba a la derecha.
"""
import argparse, subprocess
import numpy as np

W, H, FPS = 1600, 900, 25.0
PUNTOS = [(1422, 90), (1454, 91), (1483, 91), (1512, 91)]


def primer_golpe(v):
    pcm = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', v, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], capture_output=True).stdout
    a = np.frombuffer(pcm, np.int16).astype(float)
    env = np.sqrt(np.convolve(a ** 2, np.ones(40) / 40, 'same'))[::40]
    return float(np.argmax(env > env.max() * 0.15) * 40 / 8000)


def encendidos_punto1(v, desde, dur):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(desde), '-t', str(dur), '-i', v, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
    fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W)
    out, prev = [], None
    for i, f in enumerate(fr):
        # el punto 1 es más grande y siempre algo más claro: se le resta peso para no confundirlo con "encendido"
        act = int(np.argmax([f[y - 3:y + 4, x - 3:x + 4].mean() * (0.6 if k == 0 else 1) for k, (x, y) in enumerate(PUNTOS)]))
        if act == 0 and prev not in (None, 0):
            out.append(desde + i / FPS)
        prev = act
    return out


def medir(v, bpm=None):
    # --bpm (11-12, Alberto con el ii-V-I progresivo: "en el de 50 tampoco va sincronizado"): el estilo Smooth Jazz
    # Poppy mete una semicorchea de anacrusa antes del tiempo 1 y "el primer golpe fuerte" caía en ella (270 ms antes
    # a 50 bpm). BiaB siempre da 2 compases de cuenta en silencio a tempo inicial, así que el tiempo 1 del compás 3
    # está en 8 pulsos exactos: con el bpm inicial no hace falta adivinarlo del audio.
    t_a = 480.0 / bpm if bpm else primer_golpe(v)
    if bpm:
        # Con --bpm, además, el desfase es la MEDIANA de los compases 1-8 (11-12, Cambio I7-IV7 Bb Forma D: el primer
        # encendido llegaba 80 ms antes que los demás y corregir con él dejaba el resto 80 ms tarde). Los 8 primeros
        # compases van siempre al tempo inicial en todos los progresivos.
        bar = 240.0 / bpm
        ons = encendidos_punto1(v, max(0, t_a - bar / 2), 8.5 * bar)
        difs = [min(ons, key=lambda x: abs(x - (t_a + k * bar))) - (t_a + k * bar) for k in range(8) if ons]
        difs = [d for d in difs if abs(d) < bar / 2]
        if not difs:
            raise SystemExit('no encuentro el encendido del punto 1')
        d = float(np.median(difs))
        return t_a, t_a + d, d
    ons = encendidos_punto1(v, max(0, t_a - 4), 8)
    if not ons:
        raise SystemExit('no encuentro el encendido del punto 1')
    t_v = min(ons, key=lambda t: abs(t - t_a))
    return t_a, t_v, t_v - t_a      # negativo = imagen adelantada


def main():
    p = argparse.ArgumentParser()
    p.add_argument('video')
    p.add_argument('--out')
    p.add_argument('--solo-medir', action='store_true')
    p.add_argument('--bpm', type=float, help='tempo INICIAL de la base: el tiempo 1 se toma en 2 compases de cuenta (recomendado)')
    a = p.parse_args()
    t_a, t_v, d = medir(a.video, a.bpm)
    print(f'primer golpe {t_a:.2f} s, punto 1 {t_v:.2f} s → imagen {"adelantada" if d < 0 else "retrasada"} {abs(d)*1000:.0f} ms')
    if a.solo_medir:
        return
    if abs(d) < 0.03:
        # 11-12: con --out, el vídeo ya bueno se copia tal cual. Antes no se escribía nada y el lote del ii-V-I fijo
        # se quedó sin C Forma E (20 ms) en la carpeta de salida.
        if a.out:
            import shutil
            shutil.copyfile(a.video, a.out)
            print('ya estaba bien → copiado tal cual a', a.out)
        return
    out = a.out or a.video.replace('.mp4', '_sincronizado.mp4')
    # Imagen adelantada → hay que retrasarla d segundos. Con --bpm el hueco del principio se rellena con la imagen de
    # UN COMPÁS DESPUÉS (durante la cuenta es la misma y el metrónomo marca el mismo pulso), no clonando el primer
    # fotograma: en Bb Forma D (11-12) el vídeo empezaba con el punto 2 encendido y el clon dejaba el arranque sin
    # su "1" (Alberto: "no se ilumina el primer golpe del comienzo del vídeo").
    if d < 0 and a.bpm and -d < 240.0 / a.bpm:
        bar = 240.0 / a.bpm
        fc = (f'[0:v]trim=start={bar + d:.3f}:end={bar:.3f},setpts=PTS-STARTPTS[pre];'
              f'[0:v]setpts=PTS-STARTPTS[all];[pre][all]concat=n=2:v=1:a=0[v]')
        args = ['-filter_complex', fc, '-map', '[v]', '-map', '0:a']
    else:
        vf = f'tpad=start_duration={-d:.3f}:start_mode=clone' if d < 0 else f'trim=start={d:.3f},setpts=PTS-STARTPTS'
        args = ['-vf', vf]
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', a.video, *args, '-c:v', 'libx264', '-crf', '18', '-preset', 'fast',
                    '-c:a', 'copy', '-shortest', out], check=True)
    print('corregido →', out, '·', 'ahora: %+.0f ms' % (medir(out, a.bpm)[2] * 1000))


if __name__ == '__main__':
    main()
