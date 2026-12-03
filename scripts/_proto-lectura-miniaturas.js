#!/usr/bin/env node
/*
 * Miniaturas de LECTURA RÍTMICA (TodoRitmos), 12-03. Plantilla de ChatGPT por nivel (fondo crema, sello LECTURA RÍTMICA,
 * etiqueta NIVEL n) + el ritmo real de un compás del ejercicio (VexFlow, lib/_proto-lectura-thumb.html) + su título.
 * Plan aprobado por Alberto 12-03; antes de hacer las 36 se le enseñan 3-4 de muestra.
 *
 * Qué compás sale: el que más figuras distintas tiene (el que mejor "enseña" el ejercicio); empate → el primero.
 * COMPAS fuerza otro cuando ese criterio no acierta.
 *
 * Uso: node scripts/_proto-lectura-miniaturas.js [--solo n1_01,n2_05] [--out <dir>]
 */
const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');
const EJ = require('./_proto-lectura-data');

const A = path.join(os.homedir(), 'guitar-visualizer-assets', 'miniaturas-lectura');
const VF_PATH = path.join(os.homedir(), 'guitar-visualizer-assets', 'vendor', 'vexflow-5.0.0.js');
const DUR = { w: 4, hd: 3, h: 2, qd: 1.5, q: 1, '8d': 0.75, '8': 0.5, '16': 0.25 };
// Compases forzados (índices desde 0) donde el criterio automático no enseña el ejercicio (12-03): las claves son de DOS
// compases (3-2), y en el funk el compás con más figuras distintas era el más vacío.
const COMPAS = { n1_02: [0], n1_09: [0], n3_05: [0, 1], n3_06: [0, 1], n3_07: [0] };

const args = {}; for (let i = 2; i < process.argv.length; i++) if (process.argv[i].startsWith('--')) args[process.argv[i].slice(2)] = process.argv[i + 1];
const OUT = path.resolve(args.out || path.join(A, 'miniaturas'));
const solo = args.solo ? args.solo.split(',') : null;

const parse = (bar) => bar.trim().split(/\s+/).map(tok => { const m = tok.match(/^(w|hd|h|qd|q|8d|8|16)(r?)(~?)(>?)$/); if (!m) throw new Error('figura: ' + tok); return { d: m[1], r: !!m[2], tie: !!m[3], acc: !!m[4] }; });
function elegir(id, e) {
  const bars = e.bars.split('|');
  if (COMPAS[id]) return COMPAS[id].map(i => parse(bars[i]));
  let best = 0, bestN = -1;
  // A igualdad de figuras distintas, el que más acentos, silencios, ligaduras y puntillos tiene (n1_12: el compás 1
  // solo llevaba un acento y no se veía de qué iba el ejercicio).
  bars.forEach((b, i) => { const t = b.trim().split(/\s+/), n = new Set(t).size * 100 + t.filter(x => /[r~>]|d$|^(qd|hd|8d)/.test(x)).length; if (n > bestN) { bestN = n; best = i; } });
  // 2/4 y 3/4: dos compases seguidos (uno solo quedaba casi vacío); el elegido y el siguiente (o el anterior si es el último).
  const sel = e.ts[0] <= 3 ? (best + 1 < bars.length ? [best, best + 1] : [best - 1, best]) : [best];
  const out = sel.map(i => parse(bars[i]));
  // Una ligadura al final de lo dibujado apuntaría a una nota que no sale: se quita.
  const last = out[out.length - 1]; if (last.length && last[last.length - 1].tie) last[last.length - 1].tie = false;
  return out;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ channel: 'chrome', headless: true });   // como el resto de generadores: el Chrome del sistema
  const page = await b.newPage({ viewport: { width: 1672, height: 941 } });
  await page.goto('file://' + path.join(__dirname, 'lib', '_proto-lectura-thumb.html') + '?vf=' + encodeURIComponent('file://' + VF_PATH));
  await page.waitForFunction(() => typeof VexFlow !== 'undefined');
  for (const [id, e] of Object.entries(EJ)) {
    if (solo && !solo.includes(id)) continue;
    const nivel = id.slice(1, 2), bg = path.join(A, `plantilla_nivel${nivel}.png`);
    if (!fs.existsSync(bg)) { console.log('✗ falta', bg); continue; }
    await page.evaluate(d => render(d), { bg: 'file://' + bg, title: e.name, ts: e.ts, bars: elegir(id, e) });
    const png = path.join(OUT, id + '.png');
    await page.screenshot({ path: png });
    console.log('✓', id, e.name);
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
