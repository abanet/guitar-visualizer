#!/usr/bin/env node
/*
 * Final animado para los vídeos de CAMBIO DE ARPEGIOS de 7ª (serie I7-V7, 12-08).
 *
 * Por qué (Alberto, 12-08): "recuerda que ya queremos tener un final bonito y original en cada vídeo… algo original y
 * llamativo al tiempo que elegante" (y desde ese día, en TODOS los vídeos nuevos). Los vídeos de sesión acababan con
 * el último acorde quieto y el fundido al logo de la app. Aquí, cuando la base deja de sonar, entra un final propio:
 * el CÍRCULO DE QUINTAS de las 12 dominantes. Se enciende el I7 (rojo, como la tónica), un arco de luz viaja al V7
 * (turquesa), un cometa recorre las 12 tonalidades ("ahora en todas") y vuelve al I7, que resuelve; letrero y, después,
 * el fundido al logo de siempre (add-end-logo-fade.js, regla del 12-05).
 *
 * v2 (Alberto, tras la 1ª demo: "corta la música, todavía se escucha algo cuando sale… quiero algo más llamativo,
 * suave y profesional"): el sonido del final acaba ANTES del fundido al logo (el logo sale en silencio) y la base se
 * despide con un fundido de 2,5 s (las bases no traen acorde final: se cortaban en seco); fondo desenfocado con partículas de luz y un zoom de cámara lento;
 * píldoras de cristal que entran con fundido (sin rebote); arcos con estela; letrero de cristal oscuro con borde y
 * título dorados; y el sonido, un piano eléctrico suave (FM) con reverberación en vez de la guitarra pulsada.
 *
 * Los nombres del I y del destino salen de la SESIÓN (deletreados como en el vídeo: F#7 → C#7, Db7 → Ab7); el resto
 * del círculo, con los nombres habituales del círculo de quintas.
 *
 * Uso: node scripts/add-final-cambio-arpegio.js <video.mp4> --sesion <sesión.json> --out <salida.mp4>
 *        [--titulo "¡CAMBIO DOMINADO!"] [--solo-final]   (--solo-final: los últimos 4 s tocados + el final, para revisar)
 */
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');

const a = { _: [] };
for (let i = 2; i < process.argv.length; i++) { const k = process.argv[i]; if (k.startsWith('--')) { const n = process.argv[i + 1]; if (n === undefined || n.startsWith('--')) a[k.slice(2)] = true; else { a[k.slice(2)] = n; i++; } } else a._.push(k); }
const IN = a._[0];
if (!IN || !a.sesion || !a.out) { console.error('Uso: node scripts/add-final-cambio-arpegio.js <video.mp4> --sesion <sesión.json> --out <salida.mp4> [--solo-final]'); process.exit(1); }
// DUR: el final entero; add-end-logo-fade.js funde a negro los últimos 1,4 s (END_FADE_SEC) y luego deja 2 s de logo.
const FPS = 25, DUR = 9.4, LOGO_FADE = 1.4, BASE_FADE = 2.5, W = 1600, H = 900;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'final-cambio-'));
const ff = (...x) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...x], { maxBuffer: 1 << 28 });

// ---- Acordes de la sesión ----
const ses = fs.readFileSync(a.sesion, 'utf8');
const nombres = [...new Set([...ses.matchAll(/"name":"([A-G][#b]?)7 arpegio \(auto, forma ([A-G])/g)].map(m => m[1] + '|' + m[2]))];
if (nombres.length !== 2) { console.error('La sesión no trae exactamente dos arpegios de 7ª:', nombres); process.exit(1); }
const [I, X] = nombres.map(s => { const [n, f] = s.split('|'); return { n, f }; });
const PC = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const pcI = PC[I.n], pcX = PC[X.n];
const CIRC = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'];   // por quintas, nombres habituales
const k0 = CIRC.findIndex(n => PC[n] === pcI);
const ring = CIRC.slice(k0).concat(CIRC.slice(0, k0)).map(n => (PC[n] === pcI ? I.n : PC[n] === pcX ? X.n : n) + '7');
const kX = ring.findIndex(n => n === X.n + '7');   // 1 para el V7 (una quinta arriba); 11 para el IV7
const titulo = a.titulo || '¡CAMBIO DOMINADO!';
const sub = `${I.n}7 → ${X.n}7  ·  Forma ${I.f}  ·  Ahora, en las 12 tonalidades`;
const grado = kX === 1 ? 'V7' : kX === 11 ? 'IV7' : '?';

// Tiempos del final (s desde que entra): I7 se enciende; viaje al destino; cometa; resolución; letrero.
const T = { I: 1.9, V0: 2.6, V1: 3.25, C0: 3.9, C1: 5.4, R: 5.55, B: 5.8 };

// ---- Sonido: piano eléctrico FM (portadora + moduladora 1:1 con índice que decae, y una "púa" 14:1 muy corta) con
// reverberación Schroeder en estéreo. Suave y limpio; se apaga del todo antes del fundido al logo. ----
function pianoElectrico(notas, total, SR = 44100) {
  const n = Math.ceil(total * SR), dry = new Float32Array(n);
  for (const e of notas) {
    const f = 440 * Math.pow(2, (e.midi - 69) / 12), i0 = Math.round(e.t * SR), len = Math.min(n - i0, Math.round((e.dur || 2.4) * SR)), vel = e.vel || .5;
    for (let j = 0; j < len; j++) {
      const t = j / SR, env = Math.min(1, t / .004) * Math.exp(-t * (1.6 + f / 900)) * (j > len - 2200 ? (len - j) / 2200 : 1);
      const idx = 1.6 * Math.exp(-t * 6), tine = .35 * Math.exp(-t * 40) * Math.sin(2 * Math.PI * f * 14 * t);
      dry[i0 + j] += vel * env * Math.sin(2 * Math.PI * f * t + idx * Math.sin(2 * Math.PI * f * t) + tine);
    }
  }
  // Reverberación: 4 peines en paralelo + 2 pasa-todo, con retardos distintos por canal (estéreo).
  const verb = (delays) => {
    const out = new Float32Array(n);
    for (const d of delays.c) { const buf = new Float32Array(d); let k = 0, lp = 0; for (let j = 0; j < n; j++) { const y = buf[k]; lp = y * .7 + lp * .3; buf[k] = dry[j] + lp * .82; k = (k + 1) % d; out[j] += y * .25; } }
    for (const d of delays.a) { const buf = new Float32Array(d); let k = 0; for (let j = 0; j < n; j++) { const y = buf[k], x = out[j]; buf[k] = x + y * .5; out[j] = y - x * .5; k = (k + 1) % d; } }
    return out;
  };
  const L = verb({ c: [1557, 1617, 1491, 1422], a: [225, 556] }), Rr = verb({ c: [1580, 1640, 1514, 1445], a: [248, 579] });
  const wav = Buffer.alloc(44 + n * 4);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 4, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22);
  wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(n * 4, 40);
  let pk = 1e-9; for (let j = 0; j < n; j++) pk = Math.max(pk, Math.abs(dry[j] * .6 + L[j]), Math.abs(dry[j] * .6 + Rr[j]));
  for (let j = 0; j < n; j++) { const g = .7 / pk; wav.writeInt16LE(Math.round(32767 * Math.max(-1, Math.min(1, (dry[j] * .6 + L[j]) * g))), 44 + j * 4); wav.writeInt16LE(Math.round(32767 * Math.max(-1, Math.min(1, (dry[j] * .6 + Rr[j]) * g))), 46 + j * 4); }
  return wav;
}

(async () => {
  // ---- Dónde acaba la música: el último instante con sonido claro en los 25 s finales ----
  let info = ''; try { execFileSync('ffmpeg', ['-i', IN], { stdio: 'pipe' }); } catch (e) { info = e.stderr.toString(); }
  const m = info.match(/Duration: (\d+):(\d+):([\d.]+)/), dur = +m[1] * 3600 + +m[2] * 60 + +m[3];
  const desde = Math.max(0, dur - 25), SR = 8000;
  const pcm = execFileSync('ffmpeg', ['-loglevel', 'error', '-ss', String(desde), '-i', IN, '-ac', '1', '-ar', String(SR), '-f', 's16le', '-'], { maxBuffer: 1 << 26 });
  const s16 = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length >> 1), win = SR / 20, rms = [];
  for (let i = 0; i + win <= s16.length; i += win) { let q = 0; for (let j = 0; j < win; j++) q += s16[i + j] * s16[i + j]; rms.push(Math.sqrt(q / win)); }
  const ref = [...rms].sort((x, y) => x - y)[Math.floor(rms.length * .6)];
  let last = rms.length - 1; while (last > 0 && rms[last] < ref * .08) last--;
  // Las bases de BiaB de estas series NO tienen acorde final: la banda toca a pleno volumen y el fichero se corta en
  // seco al acabar el último compás (medido en Cambio_I7-V7-C.m4a). Alberto (12-08, demo v2): "sigue cortando la
  // música". Así que la base se despide con un fundido de BASE_FADE s y el final entra medio segundo ANTES de que el
  // fichero se corte (ese trozo ya va casi en silencio); nunca dentro del fundido al logo de la app (últimos 3,4 s).
  const finMusica = desde + (last + 1) / 20, corte = Math.min(finMusica - 0.5, dur - 3.6);
  console.log(`música hasta ${corte.toFixed(2)} s de ${dur.toFixed(2)} · ${I.n}7 (forma ${I.f}) → ${X.n}7 (forma ${X.f})`);

  const basePng = path.join(tmp, 'base.png');
  ff('-ss', String(corte - 0.08), '-i', IN, '-frames:v', '1', basePng);

  // ---- Fotogramas del final ----
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.setContent(`<html><body style="margin:0;background:#000"><canvas id="c" width="${W}" height="${H}"></canvas></body></html>`);
  await page.evaluate(async ({ img, ring, kX, titulo, sub, grado, W, H, T, DUR, LOGO_FADE }) => {
    const cv = document.getElementById('c'), c = cv.getContext('2d');
    const im = new Image(); await new Promise(r => { im.onload = r; im.src = img; });
    // Fondo desenfocado, una sola vez (el filtro en cada fotograma sería lento).
    const bl = document.createElement('canvas'); bl.width = W; bl.height = H; const bc = bl.getContext('2d'); bc.filter = 'blur(10px)'; bc.drawImage(im, 0, 0, W, H);
    const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, x) => a + (b - a) * x;
    const eOut = x => 1 - Math.pow(1 - clamp(x), 3), eIO = x => (x = clamp(x), x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const eSoft = x => (x = clamp(x), x * x * (3 - 2 * x));
    const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    let SAL = 1; const RED = [229, 57, 53], TEAL = [38, 198, 218], GOLD = [226, 179, 79];
    const rgba = (col, al) => `rgba(${col[0]},${col[1]},${col[2]},${al})`;
    const C = { x: 800, y: 368 }, R = 238, PR = 40;
    const ang = k => -Math.PI / 2 + k * Math.PI * 2 / 12, pos = k => ({ x: C.x + Math.cos(ang(k)) * R, y: C.y + Math.sin(ang(k)) * R });
    function rrect(x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
    // Partículas de luz (bokeh) que suben despacio.
    const r0 = rng(9), BOKEH = Array.from({ length: 38 }, () => ({ x: r0() * W, y: r0() * H, r: 6 + r0() * 26, v: 8 + r0() * 18, a: .05 + r0() * .12, col: r0() < .7 ? GOLD : TEAL, ph: r0() * 6 }));
    // Píldora de cristal: degradado oscuro con reflejo arriba, aro dorado en degradado; encendida = color con halo.
    function pill(k, ap, on, col, txt) {
      if (ap <= 0.01) return; const p = pos(k), s = lerp(.82, 1, eOut(ap));
      c.save(); c.translate(p.x, p.y); c.scale(s, s); c.globalAlpha = clamp(ap) * SAL;
      if (on > 0) { c.save(); const halo = c.createRadialGradient(0, 0, PR * .6, 0, 0, PR * 2.3); halo.addColorStop(0, rgba(col, .45 * on)); halo.addColorStop(1, rgba(col, 0)); c.fillStyle = halo; c.fillRect(-PR * 2.4, -PR * 2.4, PR * 4.8, PR * 4.8); c.restore(); }
      const g = c.createLinearGradient(0, -PR, 0, PR); g.addColorStop(0, 'rgba(46,50,60,.95)'); g.addColorStop(1, 'rgba(14,15,20,.95)');
      c.beginPath(); c.arc(0, 0, PR, 0, 7); c.fillStyle = g; c.fill();
      if (on > 0) { const gc = c.createLinearGradient(0, -PR, 0, PR); gc.addColorStop(0, rgba(col.map(v => Math.min(255, v + 40)), on)); gc.addColorStop(1, rgba(col.map(v => v * .7), on)); c.beginPath(); c.arc(0, 0, PR, 0, 7); c.fillStyle = gc; c.fill(); }
      const ref = c.createLinearGradient(0, -PR, 0, 0); ref.addColorStop(0, 'rgba(255,255,255,.22)'); ref.addColorStop(1, 'rgba(255,255,255,0)');
      c.beginPath(); c.ellipse(0, -PR * .42, PR * .72, PR * .42, 0, 0, 7); c.fillStyle = ref; c.fill();
      const ar = c.createLinearGradient(-PR, -PR, PR, PR); ar.addColorStop(0, '#f6dc96'); ar.addColorStop(.5, '#b98a2e'); ar.addColorStop(1, '#f1cf7a');
      c.beginPath(); c.arc(0, 0, PR, 0, 7); c.lineWidth = 2; c.strokeStyle = on > .5 ? 'rgba(255,255,255,.85)' : ar; c.stroke();
      c.fillStyle = '#fff'; c.font = `600 ${txt.length > 3 ? 24 : 27}px "Helvetica Neue", Helvetica, Arial`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.shadowBlur = 6; c.shadowColor = 'rgba(0,0,0,.6)'; c.fillText(txt, 0, 1); c.restore();
    }
    // Luz que viaja por el círculo con estela (degradado de transparente a intenso), de k1 a k2 en sentido horario.
    function estela(k1, k2, u, col, w, largo = .9) {
      if (u <= 0) return; const a1 = ang(k1), a2 = ang(k2 < k1 ? k2 + 12 : k2), ae = lerp(a1, a2, u), as = Math.max(a1, ae - largo);
      const N = 40; c.save(); c.lineCap = 'round';
      for (let i = 0; i < N; i++) { const q0 = lerp(as, ae, i / N), q1 = lerp(as, ae, (i + 1) / N), al = Math.pow((i + 1) / N, 1.6);
        c.strokeStyle = rgba(col, al); c.lineWidth = w * (.4 + .6 * al); c.shadowBlur = 18 * al; c.shadowColor = rgba(col, al); c.beginPath(); c.arc(C.x, C.y, R, q0, q1); c.stroke(); }
      const hx = C.x + Math.cos(ae) * R, hy = C.y + Math.sin(ae) * R, hg = c.createRadialGradient(hx, hy, 0, hx, hy, w * 4); hg.addColorStop(0, 'rgba(255,255,255,.95)'); hg.addColorStop(.35, rgba(col, .7)); hg.addColorStop(1, rgba(col, 0));
      c.fillStyle = hg; c.beginPath(); c.arc(hx, hy, w * 4, 0, 7); c.fill(); c.restore();
    }
    window.dibuja = (t) => {
      const sal = SAL = 1 - clamp((t - (DUR - LOGO_FADE - .35)) / .35);   // todo se recoge un poco antes del logo
      c.clearRect(0, 0, W, H);
      // Cámara: zoom lento y continuo.
      const z = 1 + .035 * eSoft(t / DUR); c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2);
      // Fondo: el último fotograma se desenfoca y se oscurece (el ejercicio queda detrás).
      const bt = eSoft(t / 1.1); c.drawImage(im, 0, 0, W, H); c.globalAlpha = bt; c.drawImage(bl, 0, 0, W, H); c.globalAlpha = 1;
      c.fillStyle = `rgba(5,6,10,${.8 * bt})`; c.fillRect(0, 0, W, H);
      const vg = c.createRadialGradient(C.x, C.y, 80, C.x, C.y, 820); vg.addColorStop(0, rgba(GOLD, .09 * clamp(t - .6))); vg.addColorStop(.6, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${.5 * bt})`); c.fillStyle = vg; c.fillRect(0, 0, W, H);
      for (const b of BOKEH) { const al = b.a * clamp((t - .3) / 1.2) * (.7 + .3 * Math.sin(t * 1.3 + b.ph)), y = ((b.y - t * b.v) % H + H) % H;
        const g = c.createRadialGradient(b.x, y, 0, b.x, y, b.r); g.addColorStop(0, rgba(b.col, al)); g.addColorStop(1, rgba(b.col, 0)); c.fillStyle = g; c.beginPath(); c.arc(b.x, y, b.r, 0, 7); c.fill(); }
      c.globalAlpha = sal;
      // Aro del círculo: se traza desde arriba con un brillo suave.
      const aro = eIO((t - .35) / 1.4); if (aro > 0) { c.save(); c.strokeStyle = rgba(GOLD, .4); c.lineWidth = 1.6; c.shadowBlur = 10; c.shadowColor = rgba(GOLD, .6); c.beginPath(); c.arc(C.x, C.y, R, -Math.PI / 2, -Math.PI / 2 + aro * Math.PI * 2); c.stroke(); c.restore(); }
      // Arcos de luz, DEBAJO de las píldoras para no tapar los nombres.
      if (t > T.V0) { const u = eIO((t - T.V0) / (T.V1 - T.V0)); if (kX === 1) estela(0, 1, u, TEAL, 5, .5); else estela(kX, 12, u, TEAL, 5, .5); }
      if (t > T.C0) { const u = eIO((t - T.C0) / (T.C1 - T.C0)); c.save(); c.globalAlpha = sal * (1 - clamp((t - T.C1) / .5)); estela(kX, 12, u, GOLD, 4, 1.4); c.restore(); }
      const kCom = kX + eIO((t - T.C0) / (T.C1 - T.C0)) * (12 - kX);
      for (let k = 0; k < 12; k++) {
        const ap = (t - (.5 + k * .085)) / .55;
        let on = 0, col = GOLD;
        if (k === 0) { on = eSoft((t - T.I) / .35); col = RED; }
        else if (k === kX) { on = eSoft((t - T.V1) / .3); col = TEAL; }
        else if (t > T.C0) { const d = kCom - (k < kX ? k + 12 : k); if (d >= 0) on = .75 * Math.exp(-d * .9) + .12 * clamp(d); }
        pill(k, ap, on, col, ring[k]);
      }
      // Centro: grado y acordes, con degradado y brillo suave.
      const tx = eSoft((t - 1.7) / .7);
      if (tx > 0) {
        c.save(); c.globalAlpha = tx * sal; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '500 26px "Helvetica Neue", Helvetica, Arial'; c.fillStyle = rgba(GOLD, .95); c.letterSpacing = '6px'; c.fillText(`I7  →  ${grado}`, C.x, C.y - 58); c.letterSpacing = '0px';
        // Con alteraciones (Eb7 → Bb7, F#7 → C#7) el texto a 70 px pisaba las píldoras de los lados (vista en el lote
        // del 12-09): se reduce el cuerpo hasta que el grupo quepa en el hueco del anillo (~340 px). C7 → G7 queda igual.
        const a1 = ring[0], a2 = ring[kX], sep = '  →  ', fnt = s => `700 ${s}px "Helvetica Neue", Helvetica, Arial`;
        c.font = fnt(70); let fs = 70; const anc = () => c.measureText(a1).width + c.measureText(sep).width + c.measureText(a2).width;
        if (anc() > 340) { fs = Math.floor(70 * 340 / anc()); c.font = fnt(fs); }
        const w1 = c.measureText(a1).width, wA = c.measureText(sep).width, w2 = c.measureText(a2).width, x0 = C.x - (w1 + wA + w2) / 2, yT = C.y + 16 - (70 - fs) * .3;
        c.textAlign = 'left'; c.shadowBlur = 24; c.shadowColor = rgba(RED, .7); c.fillStyle = rgba(RED.map(v => Math.min(255, v + 25)), 1); c.fillText(a1, x0, yT);
        c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,.6)'; c.fillText(sep, x0 + w1, yT);
        c.globalAlpha = tx * sal * eSoft((t - T.V1 + .15) / .4); c.shadowBlur = 24; c.shadowColor = rgba(TEAL, .7); c.fillStyle = rgba(TEAL, 1); c.fillText(a2, x0 + w1 + wA, yT);
        c.restore();
      }
      // Resolución: destello suave que se abre desde el I7.
      if (t > T.R) {
        const u = (t - T.R) / 1.6, p = pos(0);
        if (u < 1) { c.save(); const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, 60 + u * 520); g.addColorStop(0, `rgba(255,240,220,${.35 * (1 - u)})`); g.addColorStop(.4, rgba(RED, .12 * (1 - u))); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
          c.strokeStyle = `rgba(255,255,255,${.35 * (1 - u)})`; c.lineWidth = 1.5; c.beginPath(); c.arc(p.x, p.y, PR + u * 200, 0, 7); c.stroke(); c.restore(); }
      }
      // Letrero: tarjeta de cristal oscuro con borde dorado; entra subiendo y con fundido; un reflejo recorre el título.
      if (t > T.B) {
        const u = eOut((t - T.B) / .8), y = 760 + (1 - u) * 24, w = 860, h = 118;
        c.save(); c.globalAlpha = u * sal; c.translate(800, y);
        c.shadowBlur = 40; c.shadowColor = 'rgba(0,0,0,.6)'; rrect(-w / 2, -h / 2, w, h, 18); c.fillStyle = 'rgba(14,15,20,.86)'; c.fill(); c.shadowBlur = 0;
        const bd = c.createLinearGradient(-w / 2, 0, w / 2, 0); bd.addColorStop(0, 'rgba(226,179,79,.15)'); bd.addColorStop(.5, 'rgba(246,220,150,.95)'); bd.addColorStop(1, 'rgba(226,179,79,.15)');
        c.lineWidth = 1.5; c.strokeStyle = bd; c.stroke();
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 46px "Helvetica Neue", Helvetica, Arial'; c.letterSpacing = '3px';
        const tg = c.createLinearGradient(0, -40, 0, 0); tg.addColorStop(0, '#fff1c4'); tg.addColorStop(1, '#d9a441'); c.fillStyle = tg; c.fillText(titulo, 0, -16);
        const tw = c.measureText(titulo).width, sx = -tw / 2 - 160 + ((t - T.B - .4) * 520) % (tw + 900);
        c.save(); c.globalCompositeOperation = 'source-atop'; const sg = c.createLinearGradient(sx, 0, sx + 120, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.8)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = sg; c.fillText(titulo, 0, -16); c.restore();
        c.letterSpacing = '1px'; c.font = '500 21px "Helvetica Neue", Helvetica, Arial'; c.fillStyle = 'rgba(235,228,210,.85)'; c.fillText(sub, 0, 30);
        c.strokeStyle = rgba(GOLD, .5); c.lineWidth = 1; c.beginPath(); c.moveTo(-w / 2 + 60, 6); c.lineTo(-tw / 2 - 30, 6); c.moveTo(tw / 2 + 30, 6); c.lineTo(w / 2 - 60, 6); c.stroke();
        c.restore();
      }
      c.globalAlpha = 1; c.restore();
    };
  }, { img: 'data:image/png;base64,' + fs.readFileSync(basePng).toString('base64'), ring, kX, titulo, sub, grado, W, H, T, DUR, LOGO_FADE });
  const nf = Math.round(DUR * FPS), dir = path.join(tmp, 'f'); fs.mkdirSync(dir);
  const canvas = await page.$('#c');
  for (let i = 0; i < nf; i++) { await page.evaluate(t => window.dibuja(t), i / FPS); await canvas.screenshot({ path: path.join(dir, `f${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 94 }); }
  await browser.close();

  // ---- Sonido: arpegio del I7, arpegio del destino, tónicas del círculo (muy suaves) y el I7 abierto que resuelve ----
  const rI = 52 + ((pcI - 4 + 12) % 12), rX0 = 52 + ((pcX - 4 + 12) % 12), rX = rX0 - (rX0 - rI > 6 ? 12 : 0);
  const arp = (r, t0) => [0, 4, 7, 10, 12].map((iv, i) => ({ t: t0 + i * .13, midi: r + iv, vel: .42, dur: 2.2 }));
  // Entrada: el I7 muy suave mientras la base se despide, para que no quede un hueco en silencio hasta el primer arpegio.
  const notas = [...[0, 7, 10, 16].map((iv, i) => ({ t: .15 + i * .06, midi: rI - 12 + iv, vel: .13, dur: 3.2 })), ...arp(rI, T.I), ...arp(rX, T.V1)];
  for (let k = 1; k <= 12 - kX; k++) { const kk = (kX + k) % 12, pc = PC[ring[kk].replace(/7$/, '')]; notas.push({ t: T.C0 + (k - .5) * (T.C1 - T.C0) / (12 - kX), midi: 76 + ((pc - pcI + 12) % 12), vel: .16, dur: 1.4 }); }
  [0, 7, 10, 16, 19, 24].forEach((iv, i) => notas.push({ t: T.R + i * .045, midi: rI - 12 + iv, vel: .4, dur: DUR - T.R - LOGO_FADE - .2 }));
  const wav = path.join(tmp, 'final.wav'); fs.writeFileSync(wav, pianoElectrico(notas, DUR));
  const fin = path.join(tmp, 'final.mp4');
  // El sonido acaba ANTES del fundido al logo (el logo sale en silencio, Alberto 12-08).
  const fadeSt = DUR - LOGO_FADE - 1.1;
  ff('-framerate', String(FPS), '-i', path.join(dir, 'f%04d.jpg'), '-i', wav, '-filter:a', `volume=0.8,afade=t=out:st=${fadeSt}:d=1.0`,
    '-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '17', '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-t', String(DUR), fin);

  // ---- Empalme: vídeo hasta el corte (la base se apaga en BASE_FADE s) + final; luego el fundido al logo ----
  const ini = a['solo-final'] ? Math.max(0, corte - 4) : 0, lc = corte - ini, ms = Math.round(lc * 1000);
  const junto = path.join(tmp, 'junto.mp4');
  execFileSync('nice', ['-n', '10', 'ffmpeg', '-loglevel', 'error', '-y', '-threads', '4', '-ss', String(ini), '-i', IN, '-i', fin, '-filter_complex',
    `[0:v]trim=0:${lc.toFixed(3)},setpts=PTS-STARTPTS,fps=25,format=yuv420p[v0];[1:v]setpts=PTS-STARTPTS,fps=25,format=yuv420p[v1];[v0][v1]concat=n=2:v=1:a=0[v];` +
    `[0:a]atrim=0:${lc.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=out:st=${Math.max(0, lc - BASE_FADE).toFixed(3)}:d=${BASE_FADE},apad[a0];[1:a]adelay=${ms}|${ms}[a1];[a0][a1]amix=inputs=2:normalize=0:duration=longest[am]`,
    '-map', '[v]', '-map', '[am]', '-t', String(lc + DUR), '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-c:a', 'aac', '-b:a', '192k', junto]);
  fs.mkdirSync(path.dirname(path.resolve(a.out)), { recursive: true });
  execFileSync('node', [path.join(__dirname, 'add-end-logo-fade.js'), junto, '--out', path.resolve(a.out), '--fade', String(LOGO_FADE)], { stdio: 'inherit' });
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('✓', a.out, `(corte ${corte.toFixed(3)} s)`);
})().catch(e => { console.error(e); process.exit(1); });
