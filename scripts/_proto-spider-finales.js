#!/usr/bin/env node
/*
 * Finales del Spider (12-03): demos de la librería scripts/lib/spider-finales.js sobre el final real de un vídeo.
 * Cada demo = los últimos 4 s tocados del vídeo + el final animado con su sonido (guitarra Karplus-Strong).
 * Uso: node scripts/_proto-spider-finales.js --video <Spider01_….mp4> --frase cuerdaProg --seq 1 [--solo ola,fuegos] [--out dir]
 */
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const { renderGuitarTrack } = require('./lib/_proto-guitar-ks');

const args = {}; for (let i = 2; i < process.argv.length; i++) if (process.argv[i].startsWith('--')) args[process.argv[i].slice(2)] = process.argv[i + 1];
const D = require('./_proto-spider-data.js'), P = D[args.frase];
const OUT = path.resolve(args.out || path.join(os.homedir(), 'guitar-visualizer-assets/spider/videos/finales-demo'));
const FPS = 25, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'finales-'));
fs.mkdirSync(OUT, { recursive: true });
const ff = (...a) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...a]);

(async () => {
  // Duración del vídeo y dónde acaba lo tocado: la cola son 4 pulsos al último tempo (COLA de _proto-tecnica.js, sin rótulo final;
  // medido en Spider01: el salto a la posición 1 llega a dur − 1,85 s).
  let info = ''; try { execFileSync('ffmpeg', ['-i', args.video], { stdio: 'pipe' }); } catch (e) { info = e.stderr.toString(); }
  const m = info.match(/Duration: (\d+):(\d+):([\d.]+)/), dur = +m[1] * 3600 + +m[2] * 60 + +m[3];
  // Dónde acaba lo tocado: el mp4 dura ~2 s más de lo que calcula el motor (último fotograma del concat), así que se
  // MIDE: el último cambio grande de imagen en los 8 s finales es el salto de la cola a la posición inicial.
  const raw = execFileSync('ffmpeg', ['-loglevel', 'error', '-ss', String(dur - 8), '-i', args.video, '-vf', 'fps=25,scale=160:90,format=gray', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 26 }), NPX = 160 * 90;
  let salto = -1; for (let k = 1; k < raw.length / NPX; k++) { let d = 0; for (let q = 0; q < NPX; q++) d += Math.abs(raw[k * NPX + q] - raw[(k - 1) * NPX + q]); if (d > 20000) salto = k; }
  const finToca = dur - 8 + salto / 25 - 0.12;
  console.log('fin de lo tocado', finToca.toFixed(2), 's de', dur.toFixed(2));
  const pre = path.join(tmp, 'pre.mp4'), basePng = path.join(tmp, 'base.png');
  ff('-ss', String(finToca - 4), '-i', args.video, '-t', '4', '-vf', 'fps=25,format=yuv420p', '-c:v', 'libx264', '-crf', '18', '-c:a', 'aac', '-ar', '44100', '-ac', '2', pre);
  ff('-ss', String(finToca - 0.05), '-i', args.video, '-frames:v', '1', basePng);

  // Bolas de la última posición tocada (como dedosPos de _proto-tecnica.js).
  const V = P.vueltas[P.vueltas.length - 1].filter(it => !it.r), lastPos = V[V.length - 1].pos, seen = new Set();
  const balls = V.filter(it => it.pos === lastPos).filter(it => !seen.has(it.s + ':' + it.f) && seen.add(it.s + ':' + it.f)).map(it => ({ s: it.s, f: it.f, label: String(it.fg) }));
  const frets = P.vueltas.flatMap(v => v.filter(it => !it.r).map(it => it.f)), fretMin = Math.max(1, Math.min(...frets) - 1), fretMax = Math.max(...frets) + 1;

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await page.goto('file://' + path.join(__dirname, 'lib', '_proto-tecnica-frame.html'));
  await page.evaluate(d => render(d), { title: 'Spider · reto anual de calentamiento', subtitle: P.name, fretMin, fretMax, notes: [], badges: false });
  await page.addScriptTag({ path: path.join(__dirname, 'lib', 'spider-finales.js') });
  await page.evaluate(g => FINAL.prepara(g), { balls, seq: +args.seq, fretMin, fretMax, img: 'data:image/png;base64,' + fs.readFileSync(basePng).toString('base64'),
    banner: ['¡CALENTAMIENTO COMPLETADO!', `Secuencia ${args.seq} · Apunta tu tempo limpio en el PDF`] });
  const lista = args.solo ? args.solo.split(',') : await page.evaluate(() => FINAL.lista);
  const hechos = [];
  for (const [k, n] of lista.entries()) {
    const fd = await page.evaluate(n => FINAL.dur(n), n), nf = Math.round(fd * FPS), dir = path.join(tmp, n); fs.mkdirSync(dir);
    for (let i = 0; i < nf; i++) { await page.evaluate(([n, t]) => FINAL.dibuja(n, t), [n, i / FPS]); await page.screenshot({ path: path.join(dir, `f${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 92 }); }
    // Sonido: las notas del final con la guitarra del motor; el rasgueo final, más largo.
    const notas = await page.evaluate(n => FINAL.notas(n), n);
    const wav = path.join(tmp, n + '.wav'); fs.writeFileSync(wav, renderGuitarTrack(notas.map(x => ({ t: x.t, freq: 440 * Math.pow(2, (x.midi - 69) / 12), cut: x.fin ? 3 : undefined })), fd + 0.5, { drive: 2 }));
    const fin = path.join(tmp, n + '.mp4');
    ff('-framerate', String(FPS), '-i', path.join(dir, 'f%04d.jpg'), '-i', wav, '-filter:a', 'volume=0.55,afade=t=out:st=' + (fd - 1.2) + ':d=1.2', '-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '18', '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-t', String(fd), fin);
    // --completo <mp4>: el vídeo entero hasta donde acaba lo tocado + este final (12-03, Alberto: "genera ya los vídeos
    // finales cada uno con diferente final"). El audio original (la base acaba su último compás) sigue debajo del final.
    if (args.completo) {
      const FT = finToca.toFixed(3), ms = Math.round(finToca * 1000);
      execFileSync('nice', ['-n', '19', 'ffmpeg', '-loglevel', 'error', '-y', '-threads', '2', '-i', args.video, '-i', fin, '-filter_complex',
        `[0:v]trim=0:${FT},setpts=PTS-STARTPTS,fps=25,format=yuv420p[v0];[1:v]setpts=PTS-STARTPTS,fps=25,format=yuv420p[v1];[v0][v1]concat=n=2:v=1:a=0[v];` +
        `[0:a]asetpts=PTS-STARTPTS,apad[a0];[1:a]adelay=${ms}|${ms}[a1];[a0][a1]amix=inputs=2:normalize=0:duration=longest[am]`,
        '-map', '[v]', '-map', '[am]', '-t', String(finToca + fd), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', args.completo]);
      console.log('✓', args.completo, (finToca + fd).toFixed(1) + ' s'); continue;
    }
    const out = path.join(OUT, `Final${String(k + 1).padStart(2, '0')}_${n}.mp4`), list = path.join(tmp, n + '.txt');
    fs.writeFileSync(list, `file '${pre}'\nfile '${fin}'\n`);
    ff('-f', 'concat', '-safe', '0', '-i', list, '-c:v', 'libx264', '-crf', '18', '-c:a', 'aac', '-movflags', '+faststart', out);
    // Fotograma del momento fuerte para la hoja.
    fs.copyFileSync(path.join(dir, `f${String(Math.min(nf - 1, Math.round((await page.evaluate(n => FINAL.banner(n), n) - 0.6) * FPS))).padStart(4, '0')}.jpg`), path.join(tmp, `hoja_${n}_a.jpg`));
    fs.copyFileSync(path.join(dir, `f${String(nf - 15).padStart(4, '0')}.jpg`), path.join(tmp, `hoja_${n}_b.jpg`));
    hechos.push(n); console.log('✓', out, fd + ' s');
  }
  await browser.close();
  console.log('TMP', tmp);
})().catch(e => { console.error(e); process.exit(1); });
