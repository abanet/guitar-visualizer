#!/usr/bin/env node
/*
 * Short vertical (1080x1920) que lleva a UNA lista de ejercicios del canal.
 *
 * Decisión de Alberto (12-10): un Short muy atractivo por cada lista de ejercicios completa, uno por
 * semana, para que la gente entre en los ejercicios. El generador de los Shorts de octubre (terceras,
 * triadas…) vivía en un scratchpad y se perdió: este va en el repo y se alimenta de un JSON por lista.
 *
 * Estructura (≈30 s):
 *   1. Gancho (0–2,8 s): pregunta grande arriba, el ejercicio ya sonando debajo (el movimiento engancha).
 *   2. Cortes (K × ~3 s): trozos de vídeos reales de la lista, de tonalidades/formas distintas y cada vez
 *      a más tempo (se oye que acelera), con el nombre de la serie arriba y una píldora con lo que suena.
 *   3. Cifras (~5 s): lo que hay en la lista (nº de vídeos, tonalidades, formas, tempos), contando.
 *   4. Llamada (~4 s): "Lista completa en el canal" + flecha al enlace de vídeo relacionado de Studio.
 *
 * Capas: el vídeo de fondo lo monta ffmpeg (recorte del mástil escalado a lo ancho; en 3-4 el mismo
 * ejercicio sigue, borroso y oscuro); los textos se dibujan en HTML con Playwright fotograma a fotograma
 * (PNG con alfa) y ffmpeg los superpone. Todo determinista: render(t) no usa animaciones CSS.
 *
 * Uso: node scripts/generate-short-lista.js --config shorts/lista-x.json [--out x.mp4] [--solo-fotogramas 1,12,25]
 *
 * Config (JSON):
 * {
 *   "serie": "CONECTANDO ARPEGIOS", "titulo": "I7 → IV7", "subtitulo": "dominantes de 7ª · CAGED",
 *   "gancho": ["¿Cambias de acorde", "sin perder el arpegio?"],
 *   "recorte": [x, y, w, h],              // zona del vídeo de 1600x900 que va en grande (por defecto, todo)
 *   "duracionCorte": 3.0,
 *   "clips": [{ "f": "/ruta/video.mp4", "t": 40, "etiqueta": "C · Forma E · 65 bpm" }, …],
 *   "cifras": [["180", "vídeos"], ["12", "tonalidades"], ["5", "formas CAGED"], ["65→100", "bpm"]],
 *   "llamada": ["Lista completa", "en el canal"], "pie": "Toca el enlace de abajo ▼"
 * }
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, execFileSync } = require('child_process');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const cfgPath = arg('config');
if (!cfgPath) { console.error('Falta --config'); process.exit(1); }
const C = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
const OUT = arg('out', cfgPath.replace(/\.json$/, '.mp4'));
const W = 1080, H = 1920, FPS = 25;
const DC = C.duracionCorte || 3.0;
const K = C.clips.length;
// "ganchoDur" (12-13): el gancho del Spider es una frase más larga ('Spider: calienta cada día antes de tocar').
const T_GANCHO = C.ganchoDur || 2.8;
const T_CORTES = K * DC;
const T_CIFRAS = 5.2, T_LLAMADA = 4.3;
const TOTAL = T_CORTES + T_CIFRAS + T_LLAMADA;
// Capas: trozos del vídeo apilados, cada uno escalado a 1080 de ancho. Por defecto una sola ("recorte",
// centrada algo por debajo del centro). Con "capas" se apilan varias desde "capasY" (p. ej. la rejilla de
// acordes del blues encima y el mástil debajo). Un clip puede traer sus propias "capas" (mismo número y
// alto) para encuadrar su forma: en el blues cada forma CAGED cae en otra zona del mástil.
const escala = r => Math.round(r[3] * W / r[2] / 2) * 2;
let CAPAS0 = C.capas || [C.recorte || [0, 0, 1600, 900]];
const ALTOS = CAPAS0.map(escala);
const SEP = 24;
const ALTO_TOTAL = ALTOS.reduce((a, b) => a + b, 0) + SEP * (ALTOS.length - 1);
const CLIP_Y = C.capasY || Math.round((H - ALTO_TOTAL) / 2 / 2) * 2 + 40;
const CLIP_H = ALTO_TOTAL;

// "encuadreAuto": j (índice de capa) → la capa j de cada clip se encuadra sola sobre las notas que se ven.
// Alberto (12-13): "en los short algunas posiciones no salen completas": el encuadre a mano (1000 de 1600 px)
// cortaba notas en las formas que caen en un extremo del mástil (Forma A del blues menor, Forma C del mayor), y
// copiar los encuadres de una tonalidad a otra no vale (cada forma cae en otro sitio). Se miran 3 fotogramas del
// trozo (las notas pueden aparecer a mitad), se buscan columnas con manchas anchas (≥10 px: los círculos de las
// notas, también las fantasma; los trastes y la cejuela son más estrechos y las cuerdas son la línea base) y se
// centra el recorte en ellas con margen. Si no caben en el ancho base, se abre el recorte manteniendo la
// proporción (mismo alto en pantalla, el mástil algo más pequeño). Sin la opción, nada cambia.
function encuadreAuto(f, t, [x0, y0, w0, h0]) {
  const FW = 1600, FH = 900, filas = h0 - 60;   // fuera los números de traste de abajo
  let lo = Infinity, hi = -1;
  for (const dt of [0.2, DC / 2, DC - 0.2]) {
    const buf = execFileSync('ffmpeg', ['-v', 'error', '-ss', String(t + dt), '-i', f, '-frames:v', '1', '-vf',
      `scale=${FW}:${FH},crop=${FW}:${filas}:0:${y0}`, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { maxBuffer: 1e8 });
    const col = new Array(FW).fill(0);
    for (let y = 0; y < filas; y++) for (let x = 0; x < FW; x++) if (buf[y * FW + x] > 55) col[x]++;
    const base = [...col].sort((a, b) => a - b)[FW >> 1];
    let run = 0;
    for (let x = 0; x < FW; x++) {
      if (col[x] > base + 5) { if (++run >= 10) { lo = Math.min(lo, x - run + 1); hi = Math.max(hi, x); } } else run = 0;
    }
  }
  if (hi < 0) return [x0, y0, w0, h0];   // nada detectado: el encuadre que traía
  const MARGEN = 60;
  const w = Math.min(FW, Math.max(w0, hi - lo + 2 * MARGEN));
  const h = Math.min(FH, Math.round(h0 * w / w0));
  const x = Math.max(0, Math.min(FW - w, Math.round((lo + hi) / 2 - w / 2)));
  // Crece solo hacia ARRIBA (Alberto, 12-13: justo debajo del mástil está la leyenda y salía medio cortada).
  const y = Math.max(0, y0 + h0 - h);
  return [x, y, w, h].map(v => Math.round(v / 2) * 2);
}
if (Number.isInteger(C.encuadreAuto)) {
  const j = C.encuadreAuto;
  C.clips.forEach((c) => {
    const cs = (c.capas || CAPAS0).map(r => r.slice());
    cs[j] = encuadreAuto(c.f, c.t, (C.capas || CAPAS0)[j]);   // parte siempre del encuadre base, no del de otro clip
    c.capas = cs;
    console.log(`  encuadre ${c.etiqueta}: [${cs[j].join(', ')}]`);
  });
}
const LOGO = path.join(os.homedir(), 'guitar-visualizer-assets/logo/logo_pua_alfa.png');
const ANTON = path.join(os.homedir(), 'Library/Fonts/Anton-Regular.ttf');

// ── Capa de textos ───────────────────────────────────────────────────────────────────────────────────
const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Anton;src:url('file://${ANTON}')}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;background:transparent;overflow:hidden;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#fff}
.abs{position:absolute;left:0;width:${W}px;text-align:center}
.anton{font-family:Anton;letter-spacing:1px;text-transform:uppercase}
#velo{position:absolute;inset:0}
#gancho{top:250px}
#gancho div{font-size:92px;line-height:1.08;font-weight:900;text-shadow:0 6px 30px rgba(0,0,0,.9)}
#gancho div:last-child{color:#ffc928}
#cab{top:250px}
#serie{font-size:34px;letter-spacing:8px;color:#9fb2ff;font-weight:800}
#titulo{font-size:150px;line-height:1.05;color:#fff;text-shadow:0 0 28px rgba(91,124,255,.95),0 0 60px rgba(91,124,255,.6)}
#sub{font-size:36px;color:#cfd6e6;font-weight:600;margin-top:6px}
#pildora{top:${CLIP_Y + CLIP_H + 50}px}
#pildora span{display:inline-block;background:#ffc928;color:#111;font-weight:900;font-size:46px;padding:12px 34px;border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.6)}
#barra{position:absolute;left:140px;width:800px;top:${CLIP_Y + CLIP_H + 160}px;height:10px;border-radius:5px;background:rgba(255,255,255,.15);overflow:hidden}
#barra i{display:block;height:100%;width:0;background:linear-gradient(90deg,#1b8aa0,#5b7cff,#ffc928)}
#acel{top:${CLIP_Y + CLIP_H + 190}px;font-size:32px;color:#cfd6e6;font-weight:700;letter-spacing:4px}
#cifras{top:430px}
#cifras .c{margin:0 auto 34px;width:820px;display:flex;align-items:baseline;justify-content:center;gap:26px}
#cifras b{font-family:Anton;font-size:150px;line-height:1;color:#fff;text-shadow:0 0 26px rgba(91,124,255,.9)}
#cifras em{font-style:normal;font-size:56px;font-weight:800;color:#ffc928;text-align:left}
#llamada{top:560px}
#llamada .l1{font-size:120px;line-height:1.05}
#llamada .l2{font-size:120px;line-height:1.05;color:#9fb2ff;font-style:italic;text-shadow:0 0 30px rgba(91,124,255,.95)}
#boton{margin:70px auto 0;display:inline-block;border:5px solid #5bd6ff;border-radius:60px;padding:22px 56px;font-size:56px;font-weight:900;box-shadow:0 0 40px rgba(91,214,255,.6),inset 0 0 20px rgba(91,214,255,.3)}
#pie{margin-top:46px;font-size:44px;font-weight:800;color:#ffc928}
#logo{position:absolute;left:${W / 2 - 90}px;top:1330px;width:180px}
#marca{top:1530px;font-size:38px;font-weight:800;color:#cfd6e6;letter-spacing:2px}
</style></head><body>
<div id="velo"></div>
<div id="gancho" class="abs">${C.gancho.map(l => `<div>${l}</div>`).join('')}</div>
<div id="cab" class="abs"><div id="serie">${C.serie}</div><div id="titulo" class="anton">${C.titulo}</div><div id="sub">${C.subtitulo || ''}</div></div>
<div id="pildora" class="abs"><span id="pt"></span></div>
<div id="barra"><i id="bi"></i></div>
<div id="acel" class="abs">${C.barra === undefined ? '▲ CADA VEZ MÁS RÁPIDO' : C.barra}</div>
<div id="cifras" class="abs">${C.cifras.map(([n, e]) => `<div class="c"><b data-n="${n}">${n}</b><em>${e}</em></div>`).join('')}</div>
<div id="llamada" class="abs"><div class="l1 anton">${C.llamada[0]}</div><div class="l2 anton">${C.llamada[1]}</div>
  <div id="boton">▶ ${C.boton || 'Ver la lista'}</div><div id="pie">${C.pie || ''}</div></div>
<img id="logo" src="file://${LOGO}"><div id="marca" class="abs">@banetmasa</div>
<script>
const P=${JSON.stringify({ K, DC, T_GANCHO, T_CORTES, T_CIFRAS, T_LLAMADA, TOTAL, etiquetas: C.clips.map(c => c.etiqueta) })};
const $=id=>document.getElementById(id);
const cl=x=>Math.max(0,Math.min(1,x));
const ease=x=>1-Math.pow(1-cl(x),3);
const pop=x=>{x=cl(x);const c1=1.7,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};
function vis(el,o,dy=0,s=1){el.style.opacity=o;el.style.transform='translateY('+dy+'px) scale('+s+')'}
// cuenta hasta el número; si no es un entero (p. ej. "65→100"), aparece tal cual
function cuenta(b,x){const n=b.dataset.n;if(/^\\d+$/.test(n)){b.textContent=Math.round(+n*ease(x))}else b.textContent=n}
window.render=function(t){
  const tc=P.T_CORTES, tf=tc+P.T_CIFRAS;
  // 1. gancho: entra con rebote y se va hacia arriba
  const g=t<P.T_GANCHO?pop(t/0.45):0, gs=t<P.T_GANCHO?1:0;
  const gOut=cl((t-(P.T_GANCHO-0.35))/0.35);
  vis($('gancho'),gs*(1-gOut),-60*gOut,0.6+0.4*g);
  // 2. cabecera de la serie durante los cortes
  const cIn=cl((t-P.T_GANCHO+0.1)/0.4), cOut=cl((t-tc+0.3)/0.3);
  vis($('cab'),t<tc?cIn*(1-cOut):0,30*(1-ease(cIn)),0.85+0.15*pop(cIn));
  // píldora del corte en curso (entra en cada corte)
  if(t<tc){const i=Math.min(P.K-1,Math.floor(t/P.DC)),lt=t-i*P.DC;$('pt').textContent=P.etiquetas[i];
    vis($('pildora'),cl(lt/0.25)*(1-cOut),20*(1-ease(lt/0.3)),0.8+0.2*pop(lt/0.35));
    $('bi').style.width=(100*cl(t/tc))+'%';vis($('barra'),(1-cOut)*cl(t/0.5),0);vis($('acel'),(1-cOut)*cl((t-P.T_GANCHO)/0.5),0)}
  else{vis($('pildora'),0);vis($('barra'),0);vis($('acel'),0)}
  // 3. cifras, una detrás de otra
  const fs=[...document.querySelectorAll('#cifras .c')];
  const enC=t>=tc&&t<tf, fOut=cl((t-tf+0.3)/0.3);
  $('cifras').style.opacity=enC?1-fOut:0;
  fs.forEach((f,i)=>{const x=(t-tc-0.2-i*0.55)/0.5;vis(f,cl(x),40*(1-ease(x)),0.7+0.3*pop(x));cuenta(f.querySelector('b'),(t-tc-0.2-i*0.55)/0.9)});
  // 4. llamada; el botón late
  const lIn=t>=tf?cl((t-tf)/0.4):0;
  vis($('llamada'),lIn,40*(1-ease(lIn)),0.8+0.2*pop(lIn));
  $('boton').style.transform='scale('+(1+0.05*Math.sin((t-tf)*2*Math.PI*1.6)*(t>=tf+0.6?1:0))+')';
  // logo y marca, de principio a fin en la llamada; en los cortes, la marca discreta
  const lo=t>=tf?cl((t-tf-0.5)/0.4):0;vis($('logo'),lo,0,0.7+0.3*pop(lo));vis($('marca'),t>=tf?lo:0);
  // velo oscuro tras el texto del gancho, para que se lea sobre el ejercicio
  $('velo').style.background=t<P.T_GANCHO?'linear-gradient(180deg,rgba(5,7,12,'+(0.85*(1-gOut))+') 0%,rgba(5,7,12,0) 45%)':'transparent';
};
</script></body></html>`;

// "precorte" (12-13): con los vídeos del Spider el fondo salía CONGELADO desde el 2º corte (mismo fotograma hasta el
// final, también bajo las cifras): ffmpeg no casaba las marcas de tiempo al leer varios trozos de esos ficheros
// en un mismo grafo. Con la opción, cada trozo se corta antes a un fichero propio (vídeo+audio, tiempos desde 0)
// y el grafo trabaja sobre esos. Sin la opción, igual que siempre.
function precortar(tmp) {
  const corta = (f, t, d, n) => { const o = path.join(tmp, n + '.mp4');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(t), '-i', f, '-t', String(d), '-r', String(FPS),
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-c:a', 'aac', '-b:a', '256k', o]); return o; };
  const ult = C.clips[C.clips.length - 1];
  const fin = corta(ult.f, ult.t + DC, T_CIFRAS + T_LLAMADA, 'fin');
  C.clips.forEach((c, i) => { c.f = corta(c.f, c.t, DC, 'corte' + i); c.t = 0; });
  C.finCortado = fin;
  if (C.audio) C.audio = { f: corta(C.audio.f, C.audio.t, TOTAL, 'audio'), t: 0 };
}

function ffmpegFondo(salida) {
  // Fondo + audio: K cortes recortados y escalados a lo ancho, centrados sobre negro; luego el último
  // ejercicio sigue, ampliado a pantalla completa, borroso y oscuro, bajo las cifras y la llamada.
  const ins = [], fil = [], va = [], aa = [];
  const ult = C.clips[K - 1];
  C.clips.forEach((c, i) => {
    ins.push('-ss', String(c.t), '-t', String(DC), '-i', c.f);
    const cs = c.capas || CAPAS0;
    const ramas = cs.map((_, j) => `[s${i}_${j}]`).join('');
    fil.push(`[${i}:v]split=${cs.length}${ramas}`);
    let y = CLIP_Y, prev = `[b${i}]`;
    fil.push(`color=c=0x07090e:s=${W}x${H}:r=${FPS}:d=${DC}[b${i}]`);
    cs.forEach(([x0, y0, w0, h0], j) => {
      fil.push(`[s${i}_${j}]crop=${w0}:${h0}:${x0}:${y0},scale=${W}:${ALTOS[j]},setsar=1[c${i}_${j}]`);
      const sig = j === cs.length - 1 ? `[o${i}]` : `[m${i}_${j}]`;
      fil.push(`${prev}[c${i}_${j}]overlay=0:${y}:shortest=1${sig}`);
      prev = sig; y += ALTOS[j] + SEP;
    });
    fil.push(`[o${i}]fps=${FPS},format=yuv420p[v${i}]`);
    fil.push(`[${i}:a]atrim=0:${DC},asetpts=PTS-STARTPTS,afade=t=in:d=0.04,afade=t=out:st=${DC - 0.06}:d=0.06[a${i}]`);
    va.push(`[v${i}]`); aa.push(`[a${i}]`);
  });
  const fin = T_CIFRAS + T_LLAMADA;
  if (C.finCortado) ins.push('-t', String(fin), '-i', C.finCortado);
  else ins.push('-ss', String(ult.t + DC), '-t', String(fin), '-i', ult.f);
  fil.push(`[${K}:v]scale=-2:${H},crop=${W}:${H},boxblur=18:2,eq=brightness=-0.28:saturation=0.7,setsar=1,fps=${FPS},format=yuv420p[vf]`);
  fil.push(`[${K}:a]atrim=0:${fin},asetpts=PTS-STARTPTS,volume=0.8,afade=t=out:st=${fin - 1.6}:d=1.6[af]`);
  fil.push(`${va.join('')}[vf]concat=n=${K + 1}:v=1:a=0[v]`);
  if (C.audio) {
    // Audio continuo: la base de UN vídeo sin cortes de principio a fin (las imágenes saltan de forma en
    // forma a los mismos instantes, así que todo cuadra con el compás que se ve)
    ins.push('-ss', String(C.audio.t), '-t', String(TOTAL), '-i', C.audio.f);
    fil.push(`[${K + 1}:a]atrim=0:${TOTAL},asetpts=PTS-STARTPTS,afade=t=in:d=0.3,afade=t=out:st=${TOTAL - 1.8}:d=1.8[a]`);
    aa.forEach((x, i) => fil.push(`[a${i}]anullsink`)); fil.push('[af]anullsink');
  } else fil.push(`${aa.join('')}[af]concat=n=${K + 1}:v=0:a=1[a]`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...ins, '-filter_complex', fil.join(';'), '-map', '[v]', '-map', '[a]',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-c:a', 'aac', '-b:a', '192k', '-t', String(TOTAL), salida]);
}

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'short-lista-'));
  const fondo = path.join(tmp, 'fondo.mp4');
  console.log(`Short ${path.basename(OUT)}: ${K} cortes × ${DC} s + cifras + llamada = ${TOTAL.toFixed(1)} s`);
  if (C.precorte) precortar(tmp);
  ffmpegFondo(fondo);
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const hp = path.join(tmp, 'capa.html'); fs.writeFileSync(hp, html);
  await page.goto('file://' + hp); await page.evaluate(() => document.fonts.ready);
  const solo = arg('solo-fotogramas');
  if (solo) {
    // Comprobación rápida: fotogramas sueltos ya compuestos (fondo + capa) en PNG junto al config
    for (const s of solo.split(',').map(Number)) {
      await page.evaluate(t => window.render(t), s);
      const capa = path.join(tmp, `capa${s}.png`);
      await page.screenshot({ path: capa, omitBackground: true });
      const o = OUT.replace(/\.mp4$/, `_t${s}.png`);
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(s), '-i', fondo, '-i', capa, '-filter_complex', 'overlay', '-frames:v', '1', o]);
      console.log(' ', o);
    }
    await browser.close(); return;
  }
  const N = Math.round(TOTAL * FPS);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-i', fondo, '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
    '-filter_complex', '[0:v][1:v]overlay=format=auto,format=yuv420p[v]', '-map', '[v]', '-map', '0:a',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-c:a', 'copy', '-movflags', '+faststart', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0; f < N; f++) {
    await page.evaluate(t => window.render(t), f / FPS);
    const buf = await page.screenshot({ omitBackground: true });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 125 === 0) process.stdout.write(`  ${f}/${N}\r`);
  }
  ff.stdin.end();
  await new Promise((r, j) => ff.on('close', c => c ? j(new Error('ffmpeg ' + c)) : r()));
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('Hecho:', OUT);
})().catch(e => { console.error(e); process.exit(1); });
