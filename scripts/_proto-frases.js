#!/usr/bin/env node
/*
 * PROTOTIPO "vocabulario": vídeo para practicar UNA frase sobre una base, de lento a rápido, con una vuelta
 * de "escucha" y otra de "tu turno" por tempo. Mástil con la zona de la pentatónica de fondo, tablatura con
 * figuras y dedos, y técnicas que se ven y se oyen: bending (con el círculo naranja que viaja hasta la nota
 * que suena), ligados, deslizamientos, vibrato y dobles cuerdas.
 * Frases en scripts/_proto-frases-data.js (La menor). Fotograma a fotograma, como generate-scale-sequences.js.
 *
 * Uso: node scripts/_proto-frases.js --frase clasico --tempos 80,90 --backing ~/guitar-visualizer-assets/FrasesAm/biblioteca
 *        [--backing-vol 1.3] [--notes-vol 0.65] [--out <dir>] [--num 1]
 */
const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const execFileP = promisify(execFile);
const { renderToneTrackInPage } = require('./lib/_proto-pluck-audio');
const { renderGuitarTrack } = require('./lib/_proto-guitar-ks');
const PHRASES = { ...require('./_proto-frases-data'), ...require('./_proto-frases-mayor-data'), ...require('./_proto-frases-menor2-data'), ...require('./_proto-frases-turn-data') };   // + licks mayores (12-13) + menores por formas y turnarounds (12-14)

const OPEN_MIDI = [40, 45, 50, 55, 59, 64];
const NAMES_STD = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'], NAMES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const PENTA = [9, 0, 2, 4, 7];

// Base: trozos de los renders a tempo fijo (2 compases de cuenta + música), uno por tempo.
async function buildBacking(dir, tempos, lapBeats, tailBeats, out, formOff, seguido) {
  const files = fs.readdirSync(dir), sr = 44100, segs = [];
  const fileFor = bpm => { const f = files.find(x => new RegExp(`_Render_${bpm}\\.(aiff?|wav|m4a)$`, 'i').test(x)); if (!f) throw new Error(`Falta la base de ${bpm} bpm en ${dir}`); return path.join(dir, f); };
  let T = 0;
  const add = (bpm, fromBeat, beats, fade) => { const b = 60 / bpm, n = Math.round((T + beats * b) * sr) - Math.round(T * sr); segs.push({ file: fileFor(bpm), s0: Math.round(fromBeat * b * sr), n, fade }); T += beats * b; };
  add(tempos[0], 0, 8, 0.008);
  // formOff (turnarounds, 11-01): las dos vueltas salen del mismo trozo del blues (p. ej. compases 9-12), para que la
  // frase caiga siempre en su sitio de la forma; el compás 12 (V) enlaza bien con el 9 (V).
  // seguido (12-13): una sola vuelta por tempo, también con formOff.
  if (formOff !== undefined && seguido) tempos.forEach((bpm, i) => { const last = i === tempos.length - 1; add(bpm, 8 + formOff, lapBeats + (last ? tailBeats : 0), last ? tailBeats * 60 / bpm : 0.008); });
  else if (formOff !== undefined) tempos.forEach((bpm, i) => { const last = i === tempos.length - 1, h = lapBeats / 2; add(bpm, 8 + formOff, h, 0.008); add(bpm, 8 + formOff, h + (last ? tailBeats : 0), last ? tailBeats * 60 / bpm : 0.008); });
  else tempos.forEach((bpm, i) => { const last = i === tempos.length - 1; add(bpm, 8, lapBeats + (last ? tailBeats : 0), last ? tailBeats * 60 / bpm : 0.008); });
  const fc = segs.map((g, k) => `[${k}:a]aresample=${sr},atrim=start_sample=${g.s0}:end_sample=${g.s0 + g.n},asetpts=PTS-STARTPTS,afade=t=out:st=${(g.n / sr - g.fade).toFixed(4)}:d=${g.fade.toFixed(4)}[a${k}]`).join(';')
    + ';' + segs.map((_, k) => `[a${k}]`).join('') + `concat=n=${segs.length}:v=0:a=1[a]`;
  await execFileP('ffmpeg', ['-loglevel', 'error', '-y', ...segs.flatMap(g => ['-i', g.file]), '-filter_complex', fc, '-map', '[a]', '-ar', String(sr), '-ac', '2', out]);
}

function parseArgs(argv) {
  const a = {};
  for (let i = 2; i < argv.length; i++) if (argv[i].startsWith('--')) a[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
  return a;
}

(async () => {
  const args = parseArgs(process.argv), P = PHRASES[args.frase];
  if (!P) { console.error(`--frase: ${Object.keys(PHRASES).join(' | ')}`); process.exit(1); }
  // --seguido (Alberto 12-13: "vamos a generar los licks mayores y menores sin el espacio para escuchar… todos igual y
  // todos con final"): los menores, escritos antes de la regla, se regeneran como los mayores sin tocar sus datos.
  if (args.seguido) Object.assign(P, { seguido: true, sinCodigo: true });
  const NAMES = P.flats ? NAMES_FLAT : NAMES_STD, ROOT_PC = P.rootPc === undefined ? 9 : P.rootPc;
  // --tempos auto: el inicio sale de la figura más rápida de la frase, para tocar ~2,7 notas/s (lo que dan las
  // corcheas a 80, que a Alberto le parece cómodo): corcheas 80, tresillos 55, semicorcheas 40. Luego +5 hasta el tope (ver abajo).
  const autoTempos = () => { const dmin = Math.min(...P.items.filter(it => !it.r && !it.x).map(it => (P.swing && Math.abs(it.d - 0.5) < 1e-6 ? 1 / 3 : it.d))); const lo = P.form ? 50 : 40;   // en swing la corchea corta dura 1/3
    // Tope (Alberto 12-13: "de lento a muy rápido", mayores y menores igual): hasta 8 notas/s en la figura más rápida
    // escrita (semicorcheas 120, tresillos 160) y nunca más de 180 bpm (corcheas: 6 n/s). Bases BiaB hasta 180.
    const dw = Math.min(...P.items.filter(it => !it.r && !it.x).map(it => it.d));
    const t0 = Math.min(80, Math.max(lo, Math.round(2.7 * 60 * dmin / 5) * 5)), hi = Math.min(180, Math.max(t0 + 40, Math.round(8 * 60 * dw / 5) * 5)); const out = []; for (let t = t0; t <= hi; t += 5) out.push(t); return out; };   // de 5 en 5 (Alberto 11-02: de 10 en 10 era demasiado salto)
  const tempos = !args.tempos || args.tempos === 'auto' ? autoTempos() : String(args.tempos).split(',').map(Number).filter(x => x > 0);
  // Notas por segundo de la figura más rápida (escalera de tempos de los licks mayores, como en el Spider).
  const NPB = 1 / Math.min(...P.items.filter(it => !it.r && !it.x).map(it => it.d));
  const backingDir = path.resolve(String(args.backing || P.backing || (P.form ? '~/guitar-visualizer-assets/FrasesAm/blues12-A' : '~/guitar-visualizer-assets/FrasesAm/biblioteca-roadhouse')).replace(/^~/, os.homedir()));
  const outDir = path.resolve(String(args.out || '~/Downloads/Bendings-prueba/demos').replace(/^~/, os.homedir()));
  fs.mkdirSync(outDir, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gv-frase-'));
  const EPS = 1e-6, key = n => n.s + ':' + n.f, fq = midi => 82.4069 * Math.pow(2, (midi - 40) / 12);

  // Frase: instante de cada nota, nota anterior (para ligados y deslizamientos) y silencios hasta completar el compás.
  const items = P.items.map(it => ({ ...it }));
  let at = 0, lastNote;
  items.forEach((it, i) => { it.at = at; at += it.d; if (!it.r) { it.prev = lastNote; lastNote = i; if ((it.lig || it.slide) && (it.prev === undefined || items[it.prev].s !== it.s)) throw new Error(`nota ${i}: ligado o deslizamiento sin nota anterior en la misma cuerda`); } });
  const seqBeats = Math.round(at * 1e6) / 1e6, lapBeats = P.noRest ? seqBeats : Math.ceil((seqBeats + 2 - EPS) / 4) * 4;   // noRest: patrón en bucle, sin compás de respiro
  const bendTxt = s => (s === 2 ? '1' : s === 1 ? '½' : s === 0.5 ? '¼' : s === 3 ? '1½' : String(s / 2));
  // Intervalo de cada nota respecto a la tónica (mejora nº 3, 11-02: "entender qué está pasando"): va en la fila de
  // debajo de la tablatura (los dedos ya están en el mástil). Con bending, "4→5": de dónde sale y a qué nota llega.
  // Nota de LLEGADA: la que cierra una idea (antes de un pulso o más de silencio, o al final): se recuadra.
  const IVN = ['T', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'], ivOf = midi => IVN[(midi % 12 - ROOT_PC + 12) % 12];
  const landOf = i => { let rest = 0; for (let j = i + 1; j < items.length; j++) { if (!items[j].r) return rest >= 1 - EPS; rest += items[j].d; } return true; };
  // Acordes (Alberto 11-02: "cuando suena un acorde poner cuál es"): el de la base en cada compás de la vuelta
  // (P.chords, o el blues en La de la sección T: compases 9-12 = E7 D7 A7 E7, o Am7 en el vamp) y, sobre la tablatura,
  // el nombre del acorde que toca la frase cuando suenan 3 notas o más (el de la base en ese compás).
  const lapBars = Math.round((P.noRest ? seqBeats : Math.ceil((seqBeats + 2 - EPS) / 4) * 4) / 4);
  const CHORDS = P.chords || (P.form ? ['E7', 'D7', 'A7', 'E7'] : P.scale ? null : Array(lapBars).fill('Am7'));
  const TAB = items.map((it, i) => it.r ? { r: true, at: it.at, d: it.d } : { at: it.at, d: it.d, iv: it.x ? '' : ivOf(OPEN_MIDI[it.s] + it.f) + (it.bend >= 1 ? '→' + ivOf(OPEN_MIDI[it.s] + it.f + it.bend) : ''), land: !it.x && landOf(i), chord: it.acorde || (CHORDS && (it.also || []).length >= 2 ? CHORDS[Math.floor(it.at / 4 + EPS) % CHORDS.length] : undefined), notes: [{ s: it.s, f: it.f }, ...(it.also || []).map(o => ({ s: o.s, f: o.f }))], fg: it.fg, prev: it.prev,
    x: it.x, pick: it.strum, acc: it.acc, pm: it.pm, bend: it.bend ? (it.rel || it.pre ? 'updown' : 'up') : undefined, txt: it.bend ? bendTxt(it.bend) : '', vib: it.vib, lig: it.lig, slide: it.slide });
  // Turnarounds (P.secuencia, 12-14): el nombre del acorde solo cuando cambia (con un acorde repetido en corcheas, los
  // nombres se montaban unos sobre otros: "Am(maj7)Am(maj7)…").
  if (P.secuencia) { let prev; TAB.forEach(t => { if (t.r) return; if (t.chord && t.chord === prev) t.chord = undefined; else prev = t.chord; }); }
  for (let a = seqBeats; a < lapBeats - EPS;) { const whole = Math.abs(a - Math.round(a)) < EPS, len = whole && Math.round(a) % 2 === 0 && lapBeats - a >= 2 - EPS ? 2 : whole && lapBeats - a >= 1 - EPS ? 1 : Math.min(0.5, Math.ceil(a - EPS) - a || 0.5); TAB.push({ r: true, at: a, d: len }); a += len; }

  // Swing (mejora nº 5, 11-02): la tablatura se queda en corcheas; para el sonido y los fotogramas, cada pulso cuyas
  // notas caen solo en la parte fuerte o en la "y" se reparte 2/3 + 1/3. Los pulsos con tresillos o semicorcheas no se tocan.
  if (P.swing) {
    const straight = new Set(); items.forEach(it => { const fr = it.at - Math.floor(it.at + EPS); if (fr > EPS && Math.abs(fr - 0.5) > EPS) straight.add(Math.floor(it.at + EPS)); });
    const sw = x => { const b = Math.floor(x + EPS), fr = x - b; if (straight.has(b) || fr < EPS) return x; return b + (fr <= 0.5 + EPS ? fr * 4 / 3 : 2 / 3 + (fr - 0.5) * 2 / 3); };
    items.forEach(it => { const a0 = sw(it.at), a1 = sw(it.at + it.d); it.at = a0; it.d = a1 - a0; });
  }
  // Notas del mástil: la pentatónica dentro de la ventana de trastes (fondo) más las de la frase.
  const notes = new Map();
  const addNote = (s, f) => { const midi = OPEN_MIDI[s] + f, k = s + ':' + f; if (!notes.has(k)) notes.set(k, { s, f, midi, label: NAMES[midi % 12], isRoot: midi % 12 === ROOT_PC, isBlue: P.blue !== undefined ? midi % 12 === (ROOT_PC + P.blue) % 12 : !P.scale && midi % 12 === (ROOT_PC + 6) % 12 }); };   // isBlue: blue note (5ª disminuida), en violeta; con P.blue (licks mayores, 12-13) la b3 (C en A), como en la escala de blues mayor
  if (P.win) for (let s = 0; s < 6; s++) for (let f = P.win[0]; f <= P.win[1]; f++) if ((P.scale || PENTA).includes((OPEN_MIDI[s] + f) % 12)) addNote(s, f);   // P.scale: fondo de otra escala (p. ej. dórica en las de jazz)
  // Dedos: ya NO se muestran por defecto (Alberto 11-02: "muchas veces no sale lo que me parece más cómodo"; los
  // escribí sin guitarra). Con --dedos vuelven a salir en el mástil. En su lugar, la placa lleva el INTERVALO de cada
  // nota respecto a la tónica (Alberto, 11-03: "yo pondría el intervalo o nada"); --sin-intervalos la quita.
  const fingerOf = {};
  items.filter(it => !it.r).forEach(it => [it, ...(it.also || [])].forEach(o => { addNote(o.s, o.f); if (fingerOf[key(o)] === undefined) fingerOf[key(o)] = o.fg; }));
  const N = [...notes.values()];
  const frets = [...N.map(n => n.f), ...items.filter(it => it.bend >= 1).map(it => it.f + it.bend)];
  const fretMin = Math.max(1, Math.min(...frets) - 1), fretMax = Math.max(...frets) + 1;

  // Bending: sube rápido (0,2 s como mucho, a cualquier tempo) y, si vuelve, baja al final de la nota.
  const ease = x => x * x * (3 - 2 * x), ramp = (x, [a, b2]) => x <= a ? 0 : x >= b2 ? 1 : ease((x - a) / (b2 - a));
  const bendOf = (it, b) => { const up1 = Math.min(0.42, it.d * 0.45, 0.04 + 0.2 / b), d1 = Math.min(it.d, 1) * 0.92;
    if (it.pre) return { up: [0, 0.001], down: [Math.max(0.3, d1 - 0.35 / b), d1] };   // pre-bend (11-01): se estira ANTES de atacar y se baja
    return { up: [0.04, up1], down: it.rel ? [Math.max(up1 + 0.04, d1 - 0.2 / b), d1] : undefined }; };
  const prog = (bd, x) => ramp(x, bd.up) * (bd.down ? 1 - ramp(x, bd.down) : 1);
  const bendMark = (it, p) => ({ p, toFret: it.f + it.bend, txt: it.bend === 2 ? '1 tono' : it.bend === 1 ? '½ tono' : it.bend === 3 ? '1 tono y ½' : it.bend === 4 ? '2 tonos' : '¼ de tono', to: it.bend >= 1 ? NAMES[(OPEN_MIDI[it.s] + it.f + it.bend) % 12] : '', full: it.bend >= 1 });

  const steps = [];
  const pendState = () => { const st = new Map(N.map(n => [key(n), 'ghost'])); items.filter(it => !it.r).forEach(it => [it, ...(it.also || [])].forEach(o => st.set(key(o), 'pend'))); return st; };
  const first = items.find(it => !it.r);
  // Rótulo de presentación durante la cuenta (mejora nº 3): "qué trabaja" sale de la lista de frases
  // (~/guitar-visualizer-assets/vocabulario-blues-rock-lista.md, por el número de la frase) y la nota final de la frase.
  let intro;
  try { const md = fs.readFileSync(path.join(os.homedir(), 'guitar-visualizer-assets', 'vocabulario-blues-rock-lista.md'), 'utf8');
    const row = args.num && md.split('\n').find(l => l.startsWith(`| ${String(args.num).replace(/^0+(?=\d)/, '')} |`));
    const que = P.que || (row ? row.split('|')[3].replace(/\*\(.*?\)\*/g, '').trim() : undefined);   // P.que primero (licks mayores: su código E1… no está en la lista de los menores)
    const last = [...items].reverse().find(it => !it.r && !it.x), lastMidi = OPEN_MIDI[last.s] + last.f + (last.bend && !last.rel ? last.bend : 0);
    if (que) intro = { que, end: `${ivOf(lastMidi) === 'T' ? 'la tónica' : 'la ' + ivOf(lastMidi)} (${NAMES[lastMidi % 12]})` };
  } catch (e) { /* sin lista: sin rótulo */ }
  // Silencios pulso a pulso (el metrónomo visual sigue marcando); lead = avisa de la primera nota de la vuelta.
  const rest = (beats, b, from, bpm, lap, next, cur) => { if (beats < EPS) return; const n = Math.max(1, Math.round(beats / 0.5)); for (let k = 0; k < n; k++) steps.push({ state: pendState(), dur: b * beats / n, caption: '', metro: { bpm, beat: Math.floor(from + k * beats / n + EPS) % 4, next }, lap, cur, pos: lap === 0 && from === 0 && cur === -1 ? undefined : from + k * beats / n, bend: first.bend ? { [key(first)]: bendMark(first, 0) } : {} }); };
  const pushLap = (b, bpm, lap, mute) => {
    const st = pendState();
    items.forEach((it, i) => {
      const metroAt = x => ({ bpm, beat: Math.floor(it.at + x + EPS) % 4 }), caption = P.seguido ? '' : mute ? 'TU TURNO' : 'ESCUCHA';   // P.seguido (licks mayores, 12-13): siempre sonando, sin rótulo
      if (it.r) { const n = Math.max(1, Math.round(it.d / 0.5)); for (let k = 0; k < n; k++) steps.push({ state: new Map(st), dur: b * it.d / n, caption, metro: metroAt(k * it.d / n), lap, cur: i, pos: it.at + k * it.d / n, bend: {} }); return; }
      const keys = [it, ...(it.also || [])].map(key), n = Math.max(1, Math.round(it.bend ? it.d * 24 : it.d / 0.5)), slice = it.d / n, bd = it.bend ? bendOf(it, b) : null;
      const f = fq(OPEN_MIDI[it.s] + it.f), fT = f * Math.pow(2, (it.bend || 0) / 12);
      for (let k = 0; k < n; k++) {
        const snap = new Map(st); keys.forEach(k2 => snap.set(k2, it.x ? 'active' : 'flash'));
        // Rasgueo: las cuerdas entran escalonadas (abajo = de graves a agudas) y el acorde se corta en el golpe siguiente.
        const strumSounds = () => { const ns = [it, ...(it.also || [])].sort((p, q) => (it.strum === 'u' ? q.s - p.s : p.s - q.s));
          return it.x ? [{ mute: true }] : ns.map((o, oi) => ({ freq: fq(OPEN_MIDI[o.s] + o.f), off: oi * 0.008, cut: it.pm ? 0.09 : it.d * b * 0.9 })); };
        const sounds = k || mute ? undefined : it.strum ? strumSounds() : [{ main: true, freq: f, soft: !!it.lig, slide: !!it.slide,
          bend: bd ? [[bd.up[0] * b, f], [bd.up[1] * b, fT], ...(bd.down ? [[bd.down[0] * b, fT], [bd.down[1] * b, f]] : [])] : undefined,
          vib: it.vib ? { from: bd ? bd.up[1] * b + 0.08 : Math.min(0.35, 0.4 * b), rate: 5.5, cents: 22 } : undefined },
          ...(it.also || []).map(o => ({ freq: fq(OPEN_MIDI[o.s] + o.f) }))];
        steps.push({ state: snap, dur: b * slice, caption, metro: metroAt(k * slice), lap, cur: i, pos: it.at + k * slice, sounds, mx: it.x ? keys : undefined, bend: bd ? { [key(it)]: bendMark(it, prog(bd, (k + 1) * slice)) } : {},
          vibKey: it.vib ? key(it) : undefined, lig: it.lig ? { key: key(it), t: it.lig, from: items[it.prev].f } : undefined, slide: it.slide ? { key: key(it), from: items[it.prev].f } : undefined });
      }
      keys.forEach(k2 => st.set(k2, 'active'));
    });
  };
  const b0 = 60 / tempos[0];
  // Rótulo "QUÉ TRABAJA" solo en el PRIMER compás de la cuenta (Alberto, 11-03: "tapa la figura del mástil que el
  // estudiante tiene que ver para posicionar la mano"): en el segundo compás ya se ve la figura limpia antes de entrar.
  const nIntro = steps.length; rest(8, b0, 0, tempos[0], 0, undefined, -1);                                    // la base trae 2 compases de cuenta
  for (let k = nIntro, t = 0; k < steps.length; t += steps[k].dur, k++) if (t < 4 * b0 - 1e-4) steps[k].intro = true;
  let finNotas;
  tempos.forEach((bpm, li) => {
    const b = 60 / bpm, gap = lapBeats - seqBeats;
    // P.seguido (Alberto 12-13: "lo de tu turno lo habíamos quitado"; ya en técnica y lectura desde el 11-11): una sola
    // vuelta por tempo y siempre sonando. El tiempo en que acaba la última nota va al .json de al lado (para el final animado).
    if (P.seguido) { pushLap(b, bpm, li, false); if (li === tempos.length - 1) finNotas = steps.reduce((x, s) => x + s.dur, 0); rest(gap, b, seqBeats, bpm, li, tempos[li + 1], items.length); return; }
    pushLap(b, bpm, li, false); rest(gap, b, seqBeats, bpm, li, undefined, items.length);
    pushLap(b, bpm, li, true); rest(gap, b, seqBeats, bpm, li, tempos[li + 1], items.length);
  });
  steps.push({ state: pendState(), dur: 4 * 60 / tempos[tempos.length - 1], caption: '', cur: -1, bend: {} });   // un compás más, en fundido
  console.log(`${P.name}: ${seqBeats} pulsos de frase + ${lapBeats - seqBeats} de respiro = ${lapBeats / 4} compases por vuelta`);

  // Fotogramas: una sola página; los estados repetidos se renderizan una vez.
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await page.goto('file://' + path.join(__dirname, 'lib', '_proto-frases-frame.html'));
  const cache = new Map(); let nPng = 0;
  // --audio-only: sin fotogramas ni vídeo (pruebas de sonido mientras otro vídeo se está renderizando).
  for (const s of (args['audio-only'] ? [] : steps)) {
    const data = { title: P.title || (P.scale ? 'Vocabulario de jazz · La menor' : 'Vocabulario de blues y rock · La menor'), subtitle: (args.num && !P.sinCodigo ? `Frase ${args.num} · ` : '') + P.name, caption: s.caption, metro: s.metro, intro: s.intro ? intro : undefined, chord: CHORDS && s.pos !== undefined ? CHORDS[Math.floor(s.pos / 4 + EPS) % CHORDS.length] : undefined,
      // P.secuencia (turnarounds, Alberto 12-14: "no salen los acordes de la secuencia arriba marcando el que suena"):
      // fila con los acordes de la vuelta (compás de la base + acorde) y el que suena encendido. Sin ella, nada cambia.
      seq: P.secuencia && CHORDS ? { items: CHORDS.map((c, i) => ({ c, bar: (P.form ? P.form.fromBar : 1) + i })), on: s.pos === undefined ? -1 : Math.floor(s.pos / 4 + EPS) % CHORDS.length } : undefined,
      ladder: s.lap === undefined ? undefined : { tempos, cur: s.lap, ...(P.seguido ? { sub: tempos.map(t => String(+(t / 60 * NPB).toFixed(1)).replace('.', ',').replace(/,0$/, '') + ' n/s') } : {}) }, fretMin, fretMax, badges: true, tab: { beats: lapBeats, items: TAB, cur: s.cur >= items.length && s.pos !== undefined ? TAB.findIndex(t => s.pos > t.at - EPS && s.pos < t.at + t.d - EPS) : s.cur,   // en el respiro, el silencio de relleno que toca
        rowLabel: P.rowLabel || 'intervalo', swing: !!P.swing, pulse: s.pos === undefined ? undefined : Math.floor(s.pos + EPS) % lapBeats },
      notes: N.map(n => ({ string: n.s, fret: n.f, label: n.label, isRoot: n.isRoot, isBlue: n.isBlue, iv: args.dedos ? fingerOf[key(n)] : args['sin-intervalos'] ? undefined : ivOf(n.midi), state: s.state.get(key(n)), bend: s.bend[key(n)], mx: !!(s.mx && s.mx.includes(key(n))), vib: s.vibKey === key(n),
        lig: s.lig && s.lig.key === key(n) ? s.lig : undefined, slide: s.slide && s.slide.key === key(n) ? s.slide : undefined })) };
    const sig = JSON.stringify(data);
    if (!cache.has(sig)) {
      await page.evaluate(d => render(d), data);
      const png = path.join(tmp, `f${String(nPng++).padStart(4, '0')}.png`);
      await page.screenshot({ path: png });
      cache.set(sig, png);
    }
    s.png = cache.get(sig);
  }

  // Audio: los ligados y deslizamientos no son notas nuevas, se cuelgan de la anterior de su voz.
  let t = 0; const events = [];
  steps.forEach(s => { (s.sounds || []).forEach(e => events.push({ ...e, t: t + (e.off || 0) })); t += s.dur; });
  const total = t, main = events.filter(e => e.main);
  for (let i = main.length - 1; i > 0; i--) {
    const e = main[i], pv = main[i - 1];
    if (!e.soft && !e.slide) continue;
    const gap = e.t - pv.t;
    pv.ligs = [{ at: gap, freq: e.freq, dur: e.slide ? Math.min(0.12, 0.45 * gap) : undefined }, ...(e.ligs || []).map(l => ({ ...l, at: l.at + gap }))];
    if (e.vib) pv.vib = { ...e.vib, from: e.vib.from + gap };
    e.gone = true;
  }
  const evs = events.filter(e => !e.gone);
  const wav = path.join(tmp, 'notas.wav'), CHUNK = 40, parts = [];
  // --tone ks (por defecto): guitarra por modelo físico de cuerda (lib/_proto-guitar-ks.js); --tone synth: el pluck antiguo.
  const KS = String(args.tone || 'ks') !== 'synth';
  if (KS) fs.writeFileSync(wav, renderGuitarTrack(evs, total + 4));
  for (let a = 0; !KS && a < total; a += CHUNK) {
    const ev = evs.filter(e => e.t >= a && e.t < a + CHUNK).map(e => ({ t: e.t - a, freq: e.freq, bend: e.bend, vib: e.vib, ligs: e.ligs, mute: e.mute, cut: e.cut }));
    if (!ev.length) continue;
    const w = path.join(tmp, `notas-${parts.length}.wav`);
    fs.writeFileSync(w, Buffer.from(await page.evaluate(renderToneTrackInPage, { events: ev, total: Math.min(CHUNK, total - a) + 4 }), 'base64'));
    parts.push({ w, a });
  }
  if (!KS) await execFileP('ffmpeg', ['-loglevel', 'error', '-y', ...parts.flatMap(p => ['-i', p.w]), '-filter_complex',
    parts.map((p, k) => `[${k}:a]adelay=${Math.round(p.a * 44100)}S|${Math.round(p.a * 44100)}S[p${k}]`).join(';') + ';' + parts.map((_, k) => `[p${k}]`).join('') + `amix=inputs=${parts.length}:normalize=0[a]`,
    '-map', '[a]', '-ar', '44100', '-ac', '2', wav]);
  await browser.close();

  if (args['audio-only']) {
    const bw0 = path.join(tmp, 'base.wav'); await buildBacking(backingDir, tempos, P.seguido ? lapBeats : lapBeats * 2, 4, bw0, P.form ? (P.form.fromBar - 1) * 4 : undefined, P.seguido);
    const outA = path.join(outDir, `Frase_${args.frase}_sonido.m4a`);
    await execFileP('ffmpeg', ['-loglevel', 'error', '-y', '-i', wav, '-i', bw0, '-filter_complex', `[0:a]volume=${parseFloat(args['notes-vol'] || 0.65)}[n];[1:a]volume=${parseFloat(args['backing-vol'] || P.backingVol || 1.3)}[b];[n][b]amix=inputs=2:normalize=0:duration=shortest,alimiter=limit=0.95[a]`, '-map', '[a]', '-c:a', 'aac', '-b:a', '192k', outA]);
    fs.rmSync(tmp, { recursive: true, force: true }); console.log(`✓ ${outA}`); return;
  }
  const list = path.join(tmp, 'list.txt');
  fs.writeFileSync(list, steps.map(s => `file '${s.png}'\nduration ${s.dur.toFixed(4)}`).join('\n') + `\nfile '${steps[steps.length - 1].png}'\n`);
  const bw = path.join(tmp, 'base.wav'); await buildBacking(backingDir, tempos, P.seguido ? lapBeats : lapBeats * 2, 4, bw, P.form ? (P.form.fromBar - 1) * 4 : undefined, P.seguido);
  const out = path.join(outDir, `${args.num ? 'Frase' + String(args.num).padStart(2, '0') + '_' : 'Frase_'}${args.frase}_${P.keyTag || 'Am'}_${tempos[0]}-${tempos[tempos.length - 1]}bpm.mp4`);
  await execFileP('nice', ['-n', '19', 'ffmpeg', '-loglevel', 'error', '-y', '-threads', '2', '-f', 'concat', '-safe', '0', '-i', list, '-i', wav, '-i', bw,
    '-filter_complex', `[1:a]volume=${parseFloat(args['notes-vol'] || 0.65)}[n];[2:a]volume=${parseFloat(args['backing-vol'] || P.backingVol || 1.3)}[b];[n][b]amix=inputs=2:normalize=0,alimiter=limit=0.95[a]`, '-map', '0:v', '-map', '[a]',
    '-vf', 'fps=25,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { maxBuffer: 1 << 24 });
  fs.rmSync(tmp, { recursive: true, force: true });
  if (P.seguido) fs.writeFileSync(out.replace(/\.mp4$/, '.json'), JSON.stringify({ frase: args.frase, finNotas, total, tempos, lastBpm: tempos[tempos.length - 1] }));
  console.log(`✓ ${out} (${total.toFixed(1)} s, ${steps.length} pasos, ${nPng} fotogramas distintos)`);
})().catch(e => { console.error(e.stderr || e); process.exitCode = 1; });
