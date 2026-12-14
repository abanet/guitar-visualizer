#!/usr/bin/env node
/*
 * Final animado de los LICKS (vocabulario de blues y rock), v2 del 12-13: UNO para los mayores y UNO para los menores.
 *
 * Por qué (Alberto, 12-08 y 12-13): todo vídeo nuevo lleva un final "original y llamativo al tiempo que elegante" y
 * acaba con el fundido al logo (add-end-logo-fade.js). La v1 (mástil de luz que redibujaba el lick) "no está a la
 * altura de los otros", y para no trabajar en tantos finales pidió "uno espectacular de las frases de blues mayor y lo
 * usamos en todos", y otro para las menores. Por eso la animación y el sonido son SIEMPRE los mismos dentro de cada
 * tema; del vídeo solo cambian el letrero (nombre del lick y tempos) y el último fotograma, que se funde al empezar.
 *
 * El final es un cierre de banda de blues: la base se despide, entra la banda de verdad (2 compases del render de
 * BiaB a 100 bpm), la guitarra sube la escala del tema nota a nota (cada nota se enciende como un tubo de neón), hace
 * un remate y la banda corta en seco en el golpe final; ahí estalla todo y se enciende el letrero de neón.
 *   mayor: club de ladrillo con focos cálidos; escala de blues mayor (b3 violeta), turnaround cromático con La pedal
 *          y E9 → Bb9 → A9 (shuffle en tresillos, base blues12-A).
 *   menor: medianoche azul con humo y luna; escala de blues menor (b5 violeta), respuesta con bending y F9 → E7#9 → Am9
 *          (corcheas rectas, base roadhouse).
 *
 * Necesita el .json que deja _proto-frases.js en modo seguido al lado del vídeo (finNotas = fin de la última nota).
 * Uso: node scripts/add-final-lick.js <video.mp4> --out <salida.mp4> [--tema mayor|menor] [--solo-final]
 *      (--solo-final: los últimos 4 s tocados + el final, para revisar)
 */
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const { renderGuitarTrack } = require('./lib/_proto-guitar-ks');
const PHRASES = { ...require('./_proto-frases-data'), ...require('./_proto-frases-mayor-data'), ...require('./_proto-frases-menor2-data'), ...require('./_proto-frases-turn-data') };   // + menores por formas y turnarounds (12-14)

const a = { _: [] };
for (let i = 2; i < process.argv.length; i++) { const k = process.argv[i]; if (k.startsWith('--')) { const n = process.argv[i + 1]; if (n === undefined || n.startsWith('--')) a[k.slice(2)] = true; else { a[k.slice(2)] = n; i++; } } else a._.push(k); }
const IN = a._[0];
if (!IN || !a.out) { console.error('Uso: node scripts/add-final-lick.js <video.mp4> --out <salida.mp4> [--tema mayor|menor] [--solo-final]'); process.exit(1); }
const meta = JSON.parse(fs.readFileSync(IN.replace(/\.mp4$/, '.json'), 'utf8')), P = PHRASES[meta.frase];
const TEMA = a.tema || (P.keyTag === 'A' ? 'mayor' : 'menor');
const FPS = 25, LOGO_FADE = 1.4, BASE_FADE = 0.9, W = 1600, H = 900;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'final-lick-'));
const ff = (...x) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...x], { maxBuffer: 1 << 28 });
const fq = midi => 440 * Math.pow(2, (midi - 69) / 12);
const ASSETS = path.join(os.homedir(), 'guitar-visualizer-assets/FrasesAm');

// ---- Partitura del final (fija por tema). Tiempos en s desde que entra el final; la banda entra en T0. ----
const BPM = 100, b = 60 / BPM, T0 = 1.2, TH = T0 + 8 * b;   // TH: golpe final (1er tiempo del 3er compás)
const DUR = TH + 5.2;
const MAYOR = TEMA === 'mayor';
// Escala que se enciende (bolas): midi, nombre, intervalo, tipo (t tónica, b blue note).
const ESC = MAYOR
  ? [[57, 'A', 'T', 't'], [59, 'B', '2'], [60, 'C', 'b3', 'b'], [61, 'C#', '3'], [64, 'E', '5'], [66, 'F#', '6'], [69, 'A', 'T', 't']]
  : [[57, 'A', 'T', 't'], [60, 'C', 'b3'], [62, 'D', '4'], [63, 'Eb', 'b5', 'b'], [64, 'E', '5'], [67, 'G', 'b7'], [69, 'A', 'T', 't']];
const tr = b / 3, sx = b / 4;   // tresillo (mayor, shuffle) y semicorchea (menor, corcheas rectas)
const paso = MAYOR ? tr : sx;
const ESC_T = ESC.map((_, i) => T0 + i * paso);
const guit = [];   // eventos de la guitarra: { t, m (midi o lista), d, bend, vib }
const nota = (t, m, d, o = {}) => guit.push({ t, m, d, ...o });
let golpes;   // acordes del remate, para la animación: [{ t, nombre }]
if (MAYOR) {
  nota(T0 - 2 * tr, 52, tr); nota(T0 - tr, 56, tr);                                   // anacrusa: E, G# → A
  ESC.forEach(([m], i) => nota(ESC_T[i], m, i === 6 ? 2 * tr : tr));
  // Turnaround cromático con La pedal (tiempos 3-4 del compás 1 y 1-2 del 2): G, F#, F, E bajo el A agudo.
  [67, 66, 65, 64].forEach((m, k) => { const t = T0 + (2 + k) * b; nota(t, [m, 69], 2 * tr); nota(t + 2 * tr, 69, tr); });
  nota(T0 + 6 * b, [52, 56, 62, 66, 71], b * 1.4);                                    // E9
  nota(T0 + 7 * b + 2 * tr, [58, 62, 68, 72, 77], tr);                               // Bb9 (anticipado)
  nota(TH, [57, 61, 67, 71, 76], 3.6, { vib: true });                                 // A9
  golpes = [{ t: T0 + 6 * b, nombre: 'E9' }, { t: T0 + 7 * b + 2 * tr, nombre: 'Bb9' }, { t: TH, nombre: 'A9' }];
} else {
  nota(T0 - 2 * sx, 64, sx); nota(T0 - sx, 67, sx);                                   // anacrusa: E, G → A
  ESC.forEach(([m], i) => nota(ESC_T[i], m, i === 6 ? 3 * sx : sx));
  nota(T0 + 2 * b, 72, b, { bend: 2 });                                               // C → D (bending de tono)
  nota(T0 + 3 * b, 69, b / 2); nota(T0 + 3.5 * b, 67, b / 2, { lig: true });
  nota(T0 + 4 * b, 64, b / 2); nota(T0 + 4.5 * b, 69, 1.5 * b, { vib: true });
  nota(T0 + 6 * b, [53, 57, 63, 67, 72], b * 0.9);                                    // F9
  nota(T0 + 7 * b, [52, 56, 62, 67], b * 0.9);                                        // E7#9
  nota(TH, [45, 52, 55, 60, 71], 3.6, { vib: true });                                 // Am9
  golpes = [{ t: T0 + 6 * b, nombre: 'F9' }, { t: T0 + 7 * b, nombre: 'E7#9' }, { t: TH, nombre: 'Am9' }];
}
const pulsos = Array.from({ length: 8 }, (_, k) => T0 + k * b);
const titulo = a.titulo || '¡LICK DOMINADO!';
const sub = `${P.name}  ·  ${meta.tempos[0]} → ${meta.lastBpm} bpm`;

(async () => {
  // ---- Corte: la última nota suena entera y un pulso más; la base se despide con un fundido corto ----
  const corte = meta.finNotas + 60 / meta.lastBpm;
  const basePng = path.join(tmp, 'base.png');
  ff('-ss', String(corte - 0.08), '-i', IN, '-frames:v', '1', basePng);

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.setContent(`<html><body style="margin:0;background:#000"><canvas id="c" width="${W}" height="${H}"></canvas></body></html>`);
  await page.evaluate(async (G) => {
    const { W, H } = G, cv = document.getElementById('c'), c = cv.getContext('2d');
    const im = new Image(); await new Promise(r => { im.onload = r; im.src = G.img; });
    const bl = document.createElement('canvas'); bl.width = W; bl.height = H; const bc = bl.getContext('2d'); bc.filter = 'blur(14px)'; bc.drawImage(im, 0, 0, W, H);
    const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x)), lerp = (p, q, x) => p + (q - p) * x;
    const eOut = x => 1 - Math.pow(1 - clamp(x), 3), eSoft = x => (x = clamp(x), x * x * (3 - 2 * x));
    const eBack = x => { x = clamp(x); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
    const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const rgba = (col, al) => `rgba(${col[0]},${col[1]},${col[2]},${clamp(al)})`;
    const MAYOR = G.MAYOR;
    const RED = [255, 70, 70], TEAL = [60, 220, 235], VIOL = [205, 130, 255];
    // Paleta del tema: neón del letrero, luz de los focos y fondo.
    const NEON = MAYOR ? [255, 170, 60] : [120, 170, 255], NEON2 = MAYOR ? [255, 90, 140] : [205, 130, 255];
    const LUZ1 = MAYOR ? [255, 175, 90] : [90, 140, 255], LUZ2 = MAYOR ? [255, 120, 60] : [170, 110, 255];
    const FUENTE = '"Arial Rounded MT Bold", "Arial Rounded Bold", Arial';

    // ---- Fondo fijo: pared de ladrillo (mayor) o noche con luna (menor), pintado una vez ----
    const fondo = document.createElement('canvas'); fondo.width = W; fondo.height = H; const fc = fondo.getContext('2d');
    if (MAYOR) {
      const r = rng(11), BW = 128, BH = 44;
      fc.fillStyle = '#1a0f0b'; fc.fillRect(0, 0, W, H);
      for (let y = 0, fila = 0; y < H; y += BH, fila++) for (let x = (fila % 2) * -BW / 2; x < W; x += BW) {
        const l = 17 + r() * 9, h = 8 + r() * 12; fc.fillStyle = `hsl(${h},${38 + r() * 12}%,${l}%)`; fc.fillRect(x + 3, y + 3, BW - 6, BH - 6);
        for (let k = 0; k < 6; k++) { fc.fillStyle = `rgba(0,0,0,${.08 + r() * .1})`; fc.fillRect(x + 3 + r() * (BW - 20), y + 3 + r() * (BH - 12), 6 + r() * 18, 3 + r() * 6); }
        fc.fillStyle = 'rgba(255,220,190,.05)'; fc.fillRect(x + 3, y + 3, BW - 6, 3);
      }
    } else {
      const g = fc.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#060a1c'); g.addColorStop(.6, '#0c1030'); g.addColorStop(1, '#05060f'); fc.fillStyle = g; fc.fillRect(0, 0, W, H);
      const r = rng(5); for (let k = 0; k < 160; k++) { fc.fillStyle = `rgba(220,230,255,${.15 + r() * .5})`; fc.beginPath(); fc.arc(r() * W, r() * H * .55, .5 + r() * 1.3, 0, 7); fc.fill(); }
      const mx = 1310, my = 150, mg = fc.createRadialGradient(mx, my, 20, mx, my, 260); mg.addColorStop(0, 'rgba(210,220,255,.35)'); mg.addColorStop(1, 'rgba(210,220,255,0)'); fc.fillStyle = mg; fc.fillRect(0, 0, W, H);
      fc.fillStyle = '#e8ecff'; fc.beginPath(); fc.arc(mx, my, 58, 0, 7); fc.fill(); fc.fillStyle = '#0a0e26'; fc.beginPath(); fc.arc(mx + 26, my - 14, 52, 0, 7); fc.fill();   // luna creciente
      fc.fillStyle = '#04050c'; const rr = rng(9); let x = 0; while (x < W) { const w = 60 + rr() * 120, h = 90 + rr() * 210; fc.fillRect(x, H - h, w, h); for (let k = 0; k < 8; k++) if (rr() < .5) { fc.fillStyle = `rgba(255,210,140,${.2 + rr() * .4})`; fc.fillRect(x + 8 + rr() * (w - 20), H - h + 12 + rr() * (h - 30), 6, 9); fc.fillStyle = '#04050c'; } x += w + 4; }   // ciudad
    }
    const vig = c.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 950); vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,.85)');

    // ---- Bolas de la escala: en arco; cada una se enciende con su nota ----
    const NB = G.ESC.length, BX0 = 330, BX1 = 1270;
    const bola = i => ({ x: lerp(BX0, BX1, i / (NB - 1)), y: 455 - 70 * Math.sin(Math.PI * i / (NB - 1)) });
    const colOf = e => e[3] === 't' ? RED : e[3] === 'b' ? VIOL : TEAL;
    const r1 = rng(3), CHISPAS = Array.from({ length: 220 }, () => ({ i: Math.floor(r1() * NB), ang: r1() * Math.PI * 2, v: 250 + r1() * 650, r: 1.5 + r1() * 3, vida: .9 + r1() * 1.4 }));
    const r2 = rng(8), BRASAS = Array.from({ length: 60 }, () => ({ x: r2() * W, v: 30 + r2() * 70, r: 1 + r2() * 2.2, ph: r2() * 6, t0: r2() * 4 }));
    const r3 = rng(21), HUMO = Array.from({ length: 16 }, () => ({ x: r3() * W, y: 300 + r3() * 600, r: 180 + r3() * 260, v: 8 + r3() * 18, ph: r3() * 6 }));
    // Parpadeo de neón al encenderse: secuencia fija de encendido/apagado y luego fijo con un temblor leve.
    const PARP = [1, 0, 0, 1, 1, 0, 1, 0, 0, 0, 1, 1, 1, 0, 1, 1, 1, 1];
    const neonOn = u => u < 0 ? 0 : u < PARP.length / 25 ? PARP[Math.floor(u * 25)] : .93 + .07 * Math.sin(u * 37) * Math.sin(u * 13);
    function neonTexto(txt, x, y, size, col, on, ancho = 3) {
      if (on <= 0) return;
      c.save(); c.font = `${size}px ${FUENTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.globalAlpha = on; c.shadowColor = rgba(col, 1);
      c.shadowBlur = 60; c.lineWidth = ancho * 4; c.strokeStyle = rgba(col, .35); c.strokeText(txt, x, y);
      c.shadowBlur = 24; c.lineWidth = ancho * 1.8; c.strokeStyle = rgba(col, .95); c.strokeText(txt, x, y);
      c.shadowBlur = 6; c.lineWidth = ancho * .7; c.strokeStyle = 'rgba(255,250,240,.95)'; c.strokeText(txt, x, y);
      c.restore();
    }
    function foco(x0, x1, col, al) {   // cono de luz desde arriba hasta un charco en el suelo
      if (al <= 0) return; c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createLinearGradient(x0, -40, x1, 820); g.addColorStop(0, rgba(col, .30 * al)); g.addColorStop(1, rgba(col, .03 * al));
      c.fillStyle = g; c.beginPath(); c.moveTo(x0 - 18, -40); c.lineTo(x0 + 18, -40); c.lineTo(x1 + 230, 820); c.lineTo(x1 - 230, 820); c.closePath(); c.fill();
      const p = c.createRadialGradient(x1, 790, 10, x1, 790, 300); p.addColorStop(0, rgba(col, .22 * al)); p.addColorStop(1, rgba(col, 0)); c.fillStyle = p; c.save(); c.translate(x1, 790); c.scale(1, .3); c.translate(-x1, -790); c.fillRect(x1 - 300, 490, 600, 600); c.restore();
      c.restore();
    }

    window.dibuja = (t) => {
      const { ESC, ESC_T, TH, DUR, golpes, pulsos } = G;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
      // Golpe final: temblor de cámara que se apaga en 0,35 s.
      const dh = t - TH, sh = dh > 0 && dh < .35 ? 12 * (1 - dh / .35) : 0;
      const z = 1 + .035 * eSoft(t / DUR);
      c.translate(W / 2 + sh * Math.sin(t * 90), H / 2 + sh * Math.cos(t * 77)); c.scale(z, z); c.translate(-W / 2, -H / 2);
      // Del último fotograma al fondo del tema.
      const ft = eSoft(t / .9);
      c.drawImage(fondo, 0, 0, W, H);
      c.fillStyle = `rgba(0,0,0,${MAYOR ? .6 : .35})`; c.fillRect(0, 0, W, H);
      if (ft < 1) { c.globalAlpha = 1 - ft; c.drawImage(im, 0, 0, W, H); c.globalAlpha = (1 - ft) * ft * 2; c.drawImage(bl, 0, 0, W, H); c.globalAlpha = 1; }
      // Pulso de la banda (cada tiempo), para que todo respire con la música.
      const pul = pulsos.reduce((acc, p) => t >= p ? Math.exp(-(t - p) * 7) : acc, 0);
      // Focos: barren mientras suena la banda y se clavan en el centro en el golpe.
      const fa = clamp((t - .4) / .8), cierra = eSoft((t - (TH - .3)) / .5);
      const sw1 = lerp(400 + 260 * Math.sin(t * 1.3), 800, cierra), sw2 = lerp(1200 - 260 * Math.sin(t * 1.1 + 1), 800, cierra);
      foco(250, sw1, LUZ1, fa * (.8 + .25 * pul)); foco(1350, sw2, LUZ2, fa * (.8 + .25 * pul));
      if (!MAYOR) for (const h of HUMO) { const x = ((h.x + t * h.v) % (W + 600)) - 300, y = h.y + 30 * Math.sin(t * .4 + h.ph); const g = c.createRadialGradient(x, y, 0, x, y, h.r); g.addColorStop(0, `rgba(150,170,230,${.06 * fa})`); g.addColorStop(1, 'rgba(150,170,230,0)'); c.fillStyle = g; c.fillRect(x - h.r, y - h.r, h.r * 2, h.r * 2); }
      c.fillStyle = vig; c.fillRect(0, 0, W, H);

      // ---- La escala: tubo de neón que une las notas y bolas que se encienden al sonar ----
      const contrae = MAYOR ? eSoft((t - (TH - .25)) / .25) : eSoft((t - (TH - .6)) / .6);   // se recogen antes del golpe
      const pos = i => { const p = bola(i); return { x: lerp(p.x, 800, .14 * contrae), y: lerp(p.y, 440, .14 * contrae) }; };
      if (dh <= 0) {
        c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
        for (let i = 1; i < NB; i++) { if (t < ESC_T[i]) break; const p = pos(i - 1), q = pos(i), u = eOut((t - ESC_T[i]) / .12);
          c.shadowBlur = 22; c.shadowColor = rgba(NEON, 1); c.strokeStyle = rgba(NEON, .55 + .3 * pul); c.lineWidth = 7; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(lerp(p.x, q.x, u), lerp(p.y, q.y, u)); c.stroke();
          c.shadowBlur = 0; c.strokeStyle = 'rgba(255,248,235,.9)'; c.lineWidth = 2; c.stroke(); }
        c.restore();
        ESC.forEach((e, i) => {
          if (t < ESC_T[i]) return;
          const u = t - ESC_T[i], { x, y } = pos(i), col = colOf(e), R = 38 * eBack(u / .35) * (1 + .07 * pul) * (1 + .25 * Math.exp(-u * 8));
          c.save(); const halo = c.createRadialGradient(x, y, R * .6, x, y, R * 3); halo.addColorStop(0, rgba(col, .45 * Math.exp(-u * 2) + .18)); halo.addColorStop(1, rgba(col, 0)); c.fillStyle = halo; c.fillRect(x - R * 3, y - R * 3, R * 6, R * 6);
          c.shadowBlur = 30; c.shadowColor = rgba(col, 1); c.beginPath(); c.arc(x, y, R, 0, 7); c.fillStyle = rgba(col, .92); c.fill(); c.shadowBlur = 0; c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.9)'; c.stroke();
          c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${Math.round(R * .62)}px ${FUENTE}`; c.fillText(e[1], x, y + 1);
          c.globalAlpha = clamp(u / .3); c.font = `600 22px "Helvetica Neue", Helvetica, Arial`; c.fillStyle = rgba(col, 1); c.shadowBlur = 10; c.shadowColor = rgba(col, 1); c.fillText(e[2], x, y + R + 30);
          c.restore();
        });
        // Nombre de la escala, en neón pequeño, cuando ya está entera.
        neonTexto(MAYOR ? 'ESCALA DE BLUES MAYOR' : 'ESCALA DE BLUES MENOR', 800, 245, 34, NEON2, neonOn(t - (ESC_T[NB - 1] + .2)) * (1 - contrae), 2);
        // Acordes del remate: el nombre salta bajo la escala con cada golpe.
        golpes.slice(0, 2).forEach((g, k) => { const u = t - g.t, nx = golpes[k + 1].t; if (u < 0 || t >= nx) return;
          const s = eBack(u / .2); c.save(); c.translate(800, 640); c.scale(s, s); neonTexto(g.nombre, 0, 0, 76, k ? NEON2 : NEON, 1, 3); c.restore(); });
      }

      // ---- Golpe final: destello, ondas, las bolas estallan en chispas y se enciende el letrero ----
      if (dh > 0) {
        const u = dh;
        if (u < .5) { c.fillStyle = `rgba(255,248,235,${.75 * (1 - u / .5) ** 2})`; c.fillRect(0, 0, W, H); }
        for (let k = 0; k < 3; k++) { const v = (u - k * .09) / 1.3; if (v <= 0 || v >= 1) continue; c.save(); c.strokeStyle = rgba(k === 1 ? NEON2 : NEON, .7 * (1 - v)); c.lineWidth = 6 * (1 - v) + 1; c.shadowBlur = 20; c.shadowColor = rgba(NEON, 1); c.beginPath(); c.ellipse(800, 440, 60 + eOut(v) * 900, 40 + eOut(v) * 520, 0, 0, 7); c.stroke(); c.restore(); }
        c.save(); c.globalCompositeOperation = 'lighter';
        for (const k of CHISPAS) { const v = u / k.vida; if (v >= 1) continue; const p = pos(k.i), d = k.v * eOut(Math.min(1, u * 1.6)) * .9, px = p.x + Math.cos(k.ang) * d, py = p.y + Math.sin(k.ang) * d * .8 + 260 * u * u;
          const col = colOf(G.ESC[k.i]); c.fillStyle = rgba(col, .95 * (1 - v)); c.beginPath(); c.arc(px, py, k.r * (1 - v * .5), 0, 7); c.fill(); }
        c.restore();
        // Letrero de neón y su reflejo en el suelo.
        const on = neonOn(u - .12), sub = clamp((u - .9) / .6);
        c.save(); c.translate(800, 405); const s = .96 + .04 * eOut(u / .6); c.scale(s, s);
        neonTexto(G.titulo, 0, 0, 118, NEON, on, 4);
        c.restore();
        c.save(); c.translate(800, 700); c.scale(1, -.42); c.filter = 'blur(3px)'; c.globalAlpha = .12; neonTexto(G.titulo, 0, 0, 118, NEON, on, 4); c.restore();
        const fl = c.createLinearGradient(0, 600, 0, 900); fl.addColorStop(0, 'rgba(0,0,0,0)'); fl.addColorStop(1, 'rgba(0,0,0,.75)'); c.fillStyle = fl; c.fillRect(0, 600, W, 300);
        if (sub > 0) { c.save(); c.globalAlpha = sub; c.font = `500 30px "Helvetica Neue", Helvetica, Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(255,245,230,.92)'; c.shadowBlur = 16; c.shadowColor = rgba(NEON2, .9); c.fillText(G.sub, 800, 535 + 10 * (1 - sub)); c.restore(); }
        // El acorde final, pequeño, sobre el letrero.
        neonTexto(golpes[2].nombre, 800, 262, 48, NEON2, neonOn(u - .45), 2);
        // Brasas que suben despacio.
        c.save(); c.globalCompositeOperation = 'lighter';
        for (const k of BRASAS) { const v = u - k.t0 * .3; if (v < 0) continue; const y = 900 - ((v * k.v + k.t0 * 90) % 1000), x = k.x + 20 * Math.sin(v * 1.3 + k.ph); c.fillStyle = rgba(MAYOR ? [255, 160, 80] : [160, 190, 255], .55 * clamp(v / .8) * (.6 + .4 * Math.sin(v * 5 + k.ph))); c.beginPath(); c.arc(x, y, k.r, 0, 7); c.fill(); }
        c.restore();
      }
    };
  }, { img: 'data:image/png;base64,' + fs.readFileSync(basePng).toString('base64'), W, H, MAYOR, ESC, ESC_T, TH, T0, DUR, titulo, sub, golpes, pulsos });
  const nf = Math.round(DUR * FPS), dir = path.join(tmp, 'f'); fs.mkdirSync(dir);
  const canvas = await page.$('#c');
  for (let i = 0; i < nf; i++) { await page.evaluate(t => window.dibuja(t), i / FPS); await canvas.screenshot({ path: path.join(dir, `f${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 94 }); }
  await browser.close();

  // ---- Sonido: la banda de verdad (2 compases del render a 100 bpm + el golpe del 3º con cola de sala) y encima la
  // misma guitarra de los vídeos (Karplus-Strong). Todo acaba antes del fundido al logo. ----
  const ev = [];
  for (const n of guit) {
    const ms = Array.isArray(n.m) ? n.m : [n.m];
    ms.forEach((m, k) => { const f = fq(m), e = { t: n.t + k * 0.014, freq: f, main: k === 0, cut: n.d * 0.97 };
      if (n.bend) { const fT = f * Math.pow(2, n.bend / 12); e.bend = [[0.03, f], [Math.min(0.18, n.d * 0.45), fT]]; e.vib = { from: n.d * .5, rate: 5.5, cents: 18 }; }
      if (n.vib) e.vib = { from: 0.35, rate: 5.2, cents: ms.length > 1 ? 10 : 24 };
      if (n.lig) e.soft = true;
      ev.push(e); });
  }
  const gtr = path.join(tmp, 'gtr.wav'); fs.writeFileSync(gtr, renderGuitarTrack(ev, DUR));
  const bar = 4 * b, cuenta = 2 * bar;
  const [base, bvol, desde] = MAYOR ? [path.join(ASSETS, 'blues12-A/BluesA_Render_100.aiff'), 0.92, cuenta + 22 * bar]   // compases 11-12 de la 2ª vuelta (A7 E7)
                                    : [path.join(ASSETS, 'biblioteca-roadhouse/FrasesRoadhouse_Render_100.aiff'), 1.3, cuenta + 20 * bar];
  const banda = path.join(tmp, 'banda.wav'), golpe = path.join(tmp, 'golpe.wav');
  ff('-ss', desde.toFixed(4), '-t', (2 * bar).toFixed(4), '-i', base, '-af', `afade=t=in:d=0.03,afade=t=out:st=${(2 * bar - 0.02).toFixed(3)}:d=0.02,volume=${bvol}`, '-ar', '44100', '-ac', '2', banda);
  ff('-ss', (desde + 2 * bar).toFixed(4), '-t', '0.9', '-i', base, '-af', `afade=t=out:st=0.05:d=0.8:curve=exp,volume=${bvol},apad=pad_dur=3,aecho=0.8:0.6:70|130|210|330:0.35|0.25|0.18|0.12`, '-ar', '44100', '-ac', '2', golpe);
  const wav = path.join(tmp, 'final.wav'), fadeSt = DUR - LOGO_FADE - 1.3;
  const d0 = Math.round(T0 * 1000), d1 = Math.round(TH * 1000);
  ff('-i', gtr, '-i', banda, '-i', golpe, '-filter_complex',
    `[0:a]volume=0.65[g];[1:a]adelay=${d0}|${d0}[b];[2:a]adelay=${d1}|${d1}[h];[g][b][h]amix=inputs=3:normalize=0:duration=first,afade=t=out:st=${fadeSt.toFixed(2)}:d=1.2,alimiter=limit=0.95[a]`,
    '-map', '[a]', '-ar', '44100', '-ac', '2', wav);
  const fin = path.join(tmp, 'final.mp4');
  ff('-framerate', String(FPS), '-i', path.join(dir, 'f%04d.jpg'), '-i', wav, '-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '17', '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-t', String(DUR), fin);

  // ---- Empalme: vídeo hasta el corte (la base se funde) + final; luego el fundido al logo ----
  const ini = a['solo-final'] ? Math.max(0, corte - 4) : 0, lc = corte - ini, ms = Math.round(lc * 1000);
  const junto = path.join(tmp, 'junto.mp4');
  execFileSync('nice', ['-n', '10', 'ffmpeg', '-loglevel', 'error', '-y', '-threads', '4', '-ss', String(ini), '-i', IN, '-i', fin, '-filter_complex',
    `[0:v]trim=0:${lc.toFixed(3)},setpts=PTS-STARTPTS,fps=25,format=yuv420p[v0];[1:v]setpts=PTS-STARTPTS,fps=25,format=yuv420p[v1];[v0][v1]concat=n=2:v=1:a=0[v];` +
    `[0:a]atrim=0:${(lc + BASE_FADE).toFixed(3)},asetpts=PTS-STARTPTS,afade=t=out:st=${lc.toFixed(3)}:d=${BASE_FADE},apad[a0];[1:a]adelay=${ms}|${ms}[a1];[a0][a1]amix=inputs=2:normalize=0:duration=longest[am]`,
    '-map', '[v]', '-map', '[am]', '-t', String(lc + DUR), '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-c:a', 'aac', '-b:a', '192k', junto]);
  fs.mkdirSync(path.dirname(path.resolve(a.out)), { recursive: true });
  execFileSync('node', [path.join(__dirname, 'add-end-logo-fade.js'), junto, '--out', path.resolve(a.out), '--fade', String(LOGO_FADE)], { stdio: 'inherit' });
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('✓', a.out, `(${TEMA}, corte ${corte.toFixed(3)} s, final ${DUR.toFixed(1)} s)`);
})().catch(e => { console.error(e); process.exit(1); });
