#!/usr/bin/env node
/*
 * tema-carretera.js — vídeo para TOCAR e IMPROVISAR sobre un tema de Band-in-a-Box (12-14).
 *
 * Por qué (Alberto, 12-14): "coger un tema de biab… exportarlo y hacer un vídeo en el que se visualicen los acordes
 * que van sonando. Algo que sirva para practicar sobre el tema sabiendo el acorde que suena en cada momento. Antes lo
 * hacía grabando el vídeo de biab pero no es una visualización muy bonita". Eligió: carretera de acordes (vienen hacia
 * la línea de "ahora", ancho = duración, con su forma) + acorde grande con su diagrama + capa para improvisar
 * (escala del tema, notas del acorde encendidas en el mástil, nota cambiada en violeta). "Cuanto más práctico mejor…
 * se trata de que la gente pueda tocar sobre el vídeo e improvisar".
 *
 * Entrada: el MusicXML que exporta BiaB (acordes con su posición exacta, compás y tempo) y el audio de la banda
 * exportado de la misma canción (con la melodía/solista silenciados). Nada sacado de oído ni de webs.
 *
 * Uso: node scripts/tema-carretera.js --xml tema.XML --audio tema.m4a --titulo "…" [--subtitulo "…"]
 *        [--bpm 82] (tempo inicial real) [--tonalidad Am] [--desde N --compases M] [--out dir]
 *        [--final] (en un clip, añade el final animado + logo; el tema entero lo lleva siempre)
 *        [--frame carretera] (el diseño 1) [--foto 9.5] (un fotograma PNG)
 *        [--vuelta 11] [--inicio 1] [--secciones "Estrofa:8,Enlace:3"]   (estructura; si no, se detecta la vuelta)
 */
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');

const A = {}; for (let i = 2; i < process.argv.length; i++) { const k = process.argv[i]; if (k.startsWith('--')) { const v = process.argv[i + 1]; if (v === undefined || v.startsWith('--')) A[k.slice(2)] = true; else { A[k.slice(2)] = v; i++; } } }
const exp = p => path.resolve(String(p).replace(/^~/, os.homedir()));
if (!A.xml || !A.audio || !A.titulo) { console.error('Uso: node scripts/tema-carretera.js --xml tema.XML --audio tema.m4a --titulo "…"'); process.exit(1); }

// ── MusicXML: acordes (harmony) con su posición en negras, compás y tempo ──
const xml = fs.readFileSync(exp(A.xml), 'utf8');
const part = xml.match(/<part [^>]*>([\s\S]*?)<\/part>/)[1];
const KIND = { major: '', minor: 'm', 'dominant': '7', 'major-seventh': 'maj7', 'minor-seventh': 'm7', diminished: 'dim', 'diminished-seventh': 'dim7',
  'half-diminished': 'm7b5', augmented: 'aug', 'major-sixth': '6', 'minor-sixth': 'm6', 'suspended-fourth': 'sus4', 'suspended-second': 'sus2', 'dominant-ninth': '9', 'minor-ninth': 'm9', 'major-ninth': 'maj9' };
let div = 1, beats = 4, beatType = 4, bpm = Number(A.bpm) || 0, fifths = 0, modo = '', pos = 0; const acordes = [], tempos = []; let compases = 0, compasQ = 4;
for (const mm of part.matchAll(/<measure [^>]*>([\s\S]*?)<\/measure>/g)) {
  const body = mm[1], ini = pos; let cur = 0, maxc = 0;
  const d = body.match(/<divisions>(\d+)/); if (d) div = +d[1];
  const t = body.match(/<beats>(\d+)<\/beats>\s*<beat-type>(\d+)/); if (t) { beats = +t[1]; beatType = +t[2]; }
  const s = body.match(/<sound [^>]*tempo="([\d.]+)"/); if (s) tempos.push({ q: ini, bpm: +s[1] });
  const k = body.match(/<fifths>(-?\d+)/); if (k) fifths = +k[1]; const mo = body.match(/<mode>(\w+)/); if (mo) modo = mo[1];
  for (const el of body.matchAll(/<(harmony|note|backup|forward)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
    const [, tag, inner] = el; const dur = +(inner.match(/<duration>(\d+)/) || [0, 0])[1];
    if (tag === 'harmony') { const st = inner.match(/<root-step>(\w)/)[1], al = +(inner.match(/<root-alter>(-?\d+)/) || [0, 0])[1];
      const kind = (inner.match(/<kind[^>]*>([^<]*)/) || [0, 'major'])[1].trim(), txt = (inner.match(/<kind text="([^"]*)"/) || [0, null])[1];
      const bajo = inner.match(/<bass-step>(\w)/);
      let q = KIND[kind] !== undefined ? KIND[kind] : (txt || ''); if (txt && /^(m|m7|7|maj7|Maj7|m7b5|dim|6|m6|9|sus4)$/.test(txt)) q = txt.replace('Maj7', 'maj7');
      acordes.push({ c: st + (al > 0 ? '#' : al < 0 ? 'b' : '') + q + (bajo ? '' : ''), q: ini + cur / div }); }
    else if (tag === 'note') { if (!/<chord\s*\/>/.test(inner)) cur += dur; }
    else if (tag === 'backup') cur -= dur; else cur += dur;
    maxc = Math.max(maxc, cur);
  }
  compasQ = beats * 4 / beatType; pos = ini + compasQ; compases++;
}
// Compases de cuenta: los del principio sin acordes (BiaB exporta los 2 de entrada); el compás 1 es el del primer acorde.
const vacios = Math.round(acordes[0].q / compasQ), qCuenta = vacios * compasQ;
acordes.forEach(a => a.q -= qCuenta); tempos.forEach(t => t.q -= qCuenta); compases -= vacios;
// Compases vacíos del final (BiaB exporta uno de más tras el último acorde): no cuentan.
compases = Math.min(compases, Math.floor(acordes[acordes.length - 1].q / compasQ + 1e-6) + 1);
// Mapa de tempo: el inicial de --bpm si se da (al exportar, el script de audio puede dejar otro en la canción) y los
// cambios de compás (ritardando del final…) del XML.
if (A.bpm) { tempos.splice(0, tempos.length, ...tempos.filter(t => t.q > 0)); tempos.unshift({ q: -qCuenta, bpm: Number(A.bpm) }); }
tempos.sort((a, b) => a.q - b.q); bpm = tempos[0].bpm;
const compuesto = beatType === 8 && beats % 3 === 0;
const pulsoQ = compuesto ? 1.5 : 4 / beatType, pulsosCompas = Math.round(compasQ / pulsoQ);
// BiaB escribe el tempo en pulsos (en 12/8, negras con puntillo): segundos por negra
const fQ = compuesto ? 1 / 1.5 : beatType / 4;                 // segundos por negra = 60 / bpm * fQ
const segDe = q => { let t = 0; for (let i = 0; i < tempos.length; i++) { const a = tempos[i].q, b = i + 1 < tempos.length ? tempos[i + 1].q : Infinity; if (q <= a) break; t += (Math.min(q, b) - a) * 60 / tempos[i].bpm * fQ; } return t; };
const qDe = t => { let acc = 0; for (let i = 0; i < tempos.length; i++) { const a = tempos[i].q, b = i + 1 < tempos.length ? tempos[i + 1].q : Infinity, sq = 60 / tempos[i].bpm * fQ; if (acc + (b - a) * sq >= t) return a + (t - acc) / sq; acc += (b - a) * sq; } };
// eventos: un acorde hasta el siguiente distinto
const eventos = []; for (const a of acordes) { if (eventos.length && eventos[eventos.length - 1].c === a.c) continue; eventos.push({ c: a.c, ini: a.q }); }
eventos.forEach((e, i) => e.dur = (i + 1 < eventos.length ? eventos[i + 1].ini : compases * compasQ) - e.ini);
// ── Estructura (12-14, Alberto: "me gustaría que se viera la estructura del tema") ──
// El XML de BiaB no marca secciones, pero sí repite el chorus: la vuelta es el periodo P (en compases) que más compases
// cubre repitiéndose desde --inicio (por defecto el compás 1), tolerando ~10 % de compases con alguna variación (BiaB
// escribe a veces Bb donde la vuelta anterior tenía Bb7). Lo de antes es Intro, lo de después Final.
// --vuelta P lo fija a mano; --secciones "Estrofa:8,Enlace:3" pone nombre a las partes de cada vuelta (si no, "Vuelta").
const firma = b => { const a0 = b * compasQ, a1 = a0 + compasQ; return eventos.filter(e => e.ini < a1 - 1e-6 && e.ini + e.dur > a0 + 1e-6).map(e => e.c.replace(/7$/, '')).join(' '); };
const firmas = Array.from({ length: compases }, (_, b) => firma(b));
const inicio = Math.max(0, Number(A.inicio || 1) - 1);
function vueltasDe(P) { let n = 0; for (;;) { const o = inicio + (n + 1) * P; if (o + P > compases) break; let mal = 0; for (let i = 0; i < P; i++) if (firmas[o + i] !== firmas[inicio + i]) mal++; if (mal > Math.max(1, Math.floor(P * .1))) break; n++; } return n + 1; }
let P = Number(A.vuelta || 0);
if (!P) { let mejor = 0; for (let p = 4; p <= (compases - inicio) / 2; p++) { const n = vueltasDe(p); if (n >= 2 && n * p > mejor) { mejor = n * p; P = p; } } }
const estructura = { vueltas: [], partes: [], nVueltas: 0 };
const secs = A.secciones ? String(A.secciones).split(',').map(x => { const [nombre, n] = x.split(':'); return { nombre: nombre.trim(), n: Number(n) }; }) : null;
if (P) {
  const nV = vueltasDe(P); estructura.nVueltas = nV;
  if (inicio > 0) { estructura.vueltas.push({ nombre: 'Intro', corto: 'Intro', ini: 0, fin: inicio }); estructura.partes.push({ nombre: 'Intro', ini: 0, fin: inicio, v: 0 }); }
  for (let k = 0; k < nV; k++) { const ini = inicio + k * P, v = estructura.vueltas.length; estructura.vueltas.push({ nombre: `Vuelta ${k + 1}`, corto: String(k + 1), num: k + 1, ini, fin: ini + P });
    if (secs && secs.reduce((t, x) => t + x.n, 0) === P) { let o = ini; for (const x of secs) { estructura.partes.push({ nombre: x.nombre, ini: o, fin: o + x.n, v }); o += x.n; } }
    else estructura.partes.push({ nombre: 'Vuelta', ini, fin: ini + P, v }); }
  const f = inicio + nV * P; if (f < compases) { estructura.vueltas.push({ nombre: 'Final', corto: 'Final', ini: f, fin: compases }); estructura.partes.push({ nombre: 'Final', ini: f, fin: compases, v: estructura.vueltas.length - 1 }); }
} else {
  // Sin vuelta fija (12-14, All of Me de BiaB va A·B·A·C·A·B…): FRASES de --frase compases (8), con la misma letra
  // las que coinciden (≤ 1 compás distinto) y la partitura por páginas de 4 frases.
  const L = Number(A.frase || 8), frases = [];
  for (let b = 0; b < compases; b += L) frases.push({ ini: b, fin: Math.min(compases, b + L) });
  const modelos = [];
  frases.forEach(f => { const sig = firmas.slice(f.ini, f.fin);
    let k = modelos.findIndex(m => sig.reduce((t, x, i) => t + (x !== m[i] ? 1 : 0), 0) <= 1);
    if (k < 0) { modelos.push(sig); k = modelos.length - 1; } f.nombre = String.fromCharCode(65 + k); });
  for (let p = 0; p * 4 < frases.length; p++) { const fs4 = frases.slice(p * 4, p * 4 + 4);
    estructura.vueltas.push({ nombre: `Compases ${fs4[0].ini + 1}–${fs4[fs4.length - 1].fin}`, corto: '', ini: fs4[0].ini, fin: fs4[fs4.length - 1].fin });
    fs4.forEach(f => estructura.partes.push({ nombre: f.nombre, ini: f.ini, fin: f.fin, v: p })); }
  estructura.forma = frases.map(f => f.nombre).join(' ');
}
// Tonalidad: --tonalidad, si no la del primer acorde (lo habitual en un tema)
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, NOM = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const ton = (A.tonalidad || eventos[0].c).match(/^([A-G])([b#]?)(m?)(?!aj)/);
const tonica = (PC[ton[1]] + (ton[2] === 'b' ? -1 : ton[2] === '#' ? 1 : 0) + 12) % 12, menor = !!ton[3];
const escala = (menor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map(i => (tonica + i) % 12);
// Análisis armónico (12-14): grado funcional, rol y escala de cada acorde, con el contexto del siguiente.
const { analizar } = require('./lib/analisis-armonico');
analizar(eventos, tonica, menor).forEach((o, i) => eventos[i].an = o);
const tonNom = NOM[tonica], NOMES = { C: 'Do', 'C♯': 'Do♯', D: 'Re', 'E♭': 'Mi♭', E: 'Mi', F: 'Fa', 'F♯': 'Fa♯', G: 'Sol', 'A♭': 'La♭', A: 'La', 'B♭': 'Si♭', B: 'Si' };
const song = { titulo: A.titulo, subtitulo: A.subtitulo || 'Toca e improvisa sobre el tema', bpm, compasTxt: `${beats}/${beatType}`, compases, compasQ, pulsoQ, pulsosCompas, eventos, estructura,
  tonica, modo: menor ? 'menor' : 'mayor', tonNom, tonalidadNombre: `${tonNom}${menor ? 'm' : ''}`, tonalidadLarga: `${tonNom} ${menor ? 'menor' : 'mayor'}`, escala,
  escalaNombre: `${tonNom} ${menor ? 'menor natural' : 'mayor'}`,
  escalaConsejo: menor ? `o la pentatónica de ${tonNom} menor (sin 2ª ni ♭6)` : `o la pentatónica de ${tonNom} mayor (sin 4ª ni 7ª)` };

const DESDE = Number(A.desde || 0), NCLIP = Number(A.compases || 0), FPS = 25;
const OUT = exp(A.out || path.join(os.homedir(), 'Downloads', 'Temas', A.titulo.replace(/\W+/g, '')));
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  // el audio empieza en la cuenta (q = -qCuenta, t = 0)
  const q0 = NCLIP ? (DESDE - 1) * compasQ : -qCuenta, q1 = NCLIP ? q0 + NCLIP * compasQ : compases * compasQ + compasQ;
  // Final animado (12-14, como todo vídeo nuevo): entra 1 s después del último golpe de la banda y dura FIN s; luego
  // add-end-logo-fade.js funde al logo. En el tema entero siempre; en un clip, con --final (para la demo).
  const CON_FINAL = !A.frame && (!NCLIP || A.final), FIN = 7, ultimo = eventos[eventos.length - 1];
  const tFin = segDe(ultimo.ini) + 1.0;
  const t0 = segDe(q0), dur = (CON_FINAL ? tFin + FIN : segDe(q1)) - t0, n = Math.round(dur * FPS);
  console.log(`estructura: ${estructura.forma || estructura.vueltas.map(v => `${v.nombre} ${v.ini + 1}-${v.fin}`).join(' · ')}`);
  console.log(`${eventos.length} acordes · ${compases} compases ${beats}/${beatType} · ${bpm} bpm · ${song.tonalidadNombre} · ${n} fotogramas`);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gv-carretera-'));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await page.goto('file://' + path.join(__dirname, 'lib', A.frame === 'carretera' ? 'carretera-frame.html' : 'tema-frame.html'));
  await page.evaluate(s => init(s), song);
  // --foto C[.f]: un solo fotograma PNG en el compás C (fracción opcional) para enseñar un diseño sin grabar
  if (A.foto) { const q = (Number(A.foto) - 1) * compasQ, f = path.join(OUT, `foto_c${A.foto}.png`); await page.evaluate(x => draw(x), q); await page.screenshot({ path: f }); await browser.close(); console.log('✓ ' + f); return; }
  for (let i = 0; i < n; i++) {
    const t = t0 + i / FPS;
    if (CON_FINAL && t >= tFin) await page.evaluate(x => finale(x), t - tFin); else await page.evaluate(x => draw(x), qDe(t));
    await page.screenshot({ path: path.join(tmp, `f${String(i).padStart(6, '0')}.jpg`), type: 'jpeg', quality: 92 });
    if (i % 500 === 0) process.stdout.write(`  ${i}/${n}\n`);
  }
  await browser.close();
  const nombre = `${A.titulo.replace(/\W+/g, '')}${NCLIP ? `_prueba_c${DESDE}-${DESDE + NCLIP - 1}` : ''}.mp4`, out = path.join(OUT, nombre);
  execFileSync('nice', ['-n', '19', 'ffmpeg', '-loglevel', 'error', '-y', '-framerate', String(FPS), '-i', path.join(tmp, 'f%06d.jpg'), '-ss', t0.toFixed(3), '-t', dur.toFixed(3), '-i', exp(A.audio),
    '-map', '0:v', '-map', '1:a', '-vf', 'format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-af', 'apad', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', CON_FINAL ? out.replace(/\.mp4$/, '_sinLogo.mp4') : out]);
  if (CON_FINAL) { execFileSync('node', [path.join(__dirname, 'add-end-logo-fade.js'), out.replace(/\.mp4$/, '_sinLogo.mp4'), '--out', out, '--fade', '1.4'], { stdio: 'inherit' }); fs.rmSync(out.replace(/\.mp4$/, '_sinLogo.mp4')); }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`✓ ${out} (${dur.toFixed(1)} s)`);
})().catch(e => { console.error(e); process.exitCode = 1; });
