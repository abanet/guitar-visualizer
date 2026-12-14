#!/usr/bin/env node
// 11-10: copia del motor de frases tal como estaba en master (Spider en semicorcheas, cromática a octavas). Al fusionar la
// rama bendings, _proto-frases.js pasó a ser el de los licks (Alberto: "si hay que perder algo que sea el Spider"); para
// no perder nada, el de técnica sigue aquí con su propia página de fotograma (lib/_proto-tecnica-frame.html).
/*
 * PROTOTIPO "vocabulario": vídeo para practicar UNA frase sobre una base, de lento a rápido, con una vuelta
 * de "escucha" y otra de "tu turno" por tempo. Mástil con la zona de la pentatónica de fondo, tablatura con
 * figuras y dedos, y técnicas que se ven y se oyen: bending (con el círculo naranja que viaja hasta la nota
 * que suena), ligados, deslizamientos, vibrato y dobles cuerdas.
 * Frases en scripts/_proto-frases-data.js (La menor). Fotograma a fotograma, como generate-scale-sequences.js.
 *
 * Uso: node scripts/_proto-frases.js --frase clasico --tempos 80,90 --backing ~/guitar-visualizer-assets/FrasesAm/biblioteca
 *        [--backing-vol 1.3] [--notes-vol 0.65] [--out <dir>] [--num 1]
 *        [--datos scripts/_proto-spider-data.js] [--nombre Spider01_cuerda]
 * --datos cambia el fichero de frases (por defecto las de La menor) y --nombre el del vídeo; sin ellos todo
 * sale igual que antes. Lo usan los vídeos del Spider (2026-10-25), que no son pentatónica ni van en La.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const execFileP = promisify(execFile);
const { renderToneTrackInPage } = require('./lib/_proto-pluck-audio');

const OPEN_MIDI = [40, 45, 50, 55, 59, 64];
const NAMES_STD = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], NAMES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const PENTA = [9, 0, 2, 4, 7];

// Base: trozos de los renders a tempo fijo (2 compases de cuenta + música), uno por tempo.
async function buildBacking(dir, tempos, lapBeats, tailBeats, out, entrada = 8, entreVueltas = 0) {   // entreVueltas: pulsos, o función (i) → pulsos
  const files = fs.readdirSync(dir), sr = 44100, segs = [];
  const fileFor = bpm => { const f = files.find(x => new RegExp(`_Render_${bpm}\\.(aiff?|wav|m4a)$`, 'i').test(x)); if (!f) throw new Error(`Falta la base de ${bpm} bpm en ${dir}`); return path.join(dir, f); };
  let T = 0;
  const add1 = (bpm, fromBeat, beats, fade) => { const b = 60 / bpm, n = Math.round((T + beats * b) * sr) - Math.round(T * sr); segs.push({ file: fileFor(bpm), s0: Math.round(fromBeat * b * sr), n, fade }); T += beats * b; };
  // 12-07 (Alberto, colaboración ii-V-I: "la batería que marca el ritmo deja de sonar en un momento dado"): la vuelta de
  // los 12 tonos (192 pulsos) es más larga que el render de cada tempo (~39 compases); el trozo salía corto, todo lo que
  // venía detrás se adelantaba y al final la base se acababa. Si la vuelta no cabe en el render, la música se repite en
  // bloques de 4 compases (dejando 2 compases de margen al final del render). Si cabe, exactamente como antes.
  const durOf = {}, dur = f => durOf[f] !== undefined ? durOf[f] : (durOf[f] = (() => { const r = require('child_process').spawnSync('ffmpeg', ['-hide_banner', '-i', f], { encoding: 'utf8' }); const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(r.stderr || ''); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : Infinity; })());
  // 12-07 (Alberto, seisillos de Arrazola: "empiezan demasiado rápido"; elegida la base a medio tiempo): si no hay render
  // de un tempo pero sí del doble (25 → 50), se usa ese a medio tiempo: cada pulso son dos de la base. La cuenta del
  // render (8 pulsos al doble) se repite hasta llenar la entrada. Con render propio, todo como antes.
  const hay = bpm => files.some(x => new RegExp(`_Render_${bpm}\\.(aiff?|wav|m4a)$`, 'i').test(x));
  const add = (bpm, fromBeat, beats, fade) => { if (!hay(bpm) && hay(bpm * 2)) {
      if (fromBeat < 8) { let left = 2 * beats; while (left > 1e-9) { const take = Math.min(left, 8); addN(bpm * 2, 8 - take, take, left === take ? fade : 0.004); left -= take; } return; }
      return addN(bpm * 2, 8 + 2 * (fromBeat - 8), 2 * beats, fade); }
    return addN(bpm, fromBeat, beats, fade); };
  const addN = (bpm, fromBeat, beats, fade) => { const maxB = dur(fileFor(bpm)) * bpm / 60;
    if (fromBeat + beats <= maxB - 8) return add1(bpm, fromBeat, beats, fade);
    const loop = Math.floor((maxB - 8 - 8) / 16) * 16; if (loop < 16) throw new Error(`La base de ${bpm} bpm es demasiado corta`);
    let from = fromBeat, left = beats; while (left > 1e-9) { const take = Math.min(left, 8 + loop - from); add1(bpm, from, take, take === left ? fade : 0.004); left -= take; from = 8; } };
  add(tempos[0], 8 - entrada, entrada, 0.008);   // entrada = pulsos de cuenta (8 de la base, o solo el último compás)
  tempos.forEach((bpm, i) => { const last = i === tempos.length - 1, pre = i ? (typeof entreVueltas === 'function' ? entreVueltas(i) : entreVueltas) : 0; add(bpm, 8, pre + lapBeats + (last ? tailBeats : 0), last ? tailBeats * 60 / bpm : 0.008); });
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
  const args = parseArgs(process.argv), PHRASES = require(args.datos ? path.resolve(String(args.datos)) : './_proto-frases-data'), P = PHRASES[args.frase];
  if (!P) { console.error(`--frase: ${Object.keys(PHRASES).join(' | ')}`); process.exit(1); }
  // P.sostenidos: todo con sostenidos (cromática a octavas, 11-05: la partitura de Alberto va con C# D# F# G# A#).
  const NAMES = P.flats ? NAMES_FLAT : P.sostenidos ? ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] : NAMES_STD, ROOT_PC = P.rootPc === undefined ? 9 : P.rootPc;
  let tempos = String(args.tempos || '80,90').split(',').map(Number).filter(x => x > 0);
  // P.plan (12-03, Spider progresivo): la lista de tempos viene en los datos, con una versión del ejercicio por tempo
  // (P.vueltas), su rótulo (P.capVueltas) y su página de tablatura (P.paginas). --tramos 0,6,16 elige solo esos tempos
  // (clips de prueba). Sin P.plan, todo como siempre.
  if (P.plan) { const sel = args.tramos ? String(args.tramos).split(',').map(Number) : P.plan.map((_, i) => i);
    P.planSel = sel.map(i => P.plan[i]); tempos = P.planSel.map(t => t.bpm); P.vueltas = sel.map(i => P.vueltas[i]);
    if (P.capVueltas) P.capVueltas = sel.map(i => P.capVueltas[i]); if (P.paginas) P.paginas = sel.map(i => P.paginas[i]); }
  const backingDir = path.resolve(String(args.backing || '~/guitar-visualizer-assets/FrasesAm/biblioteca').replace(/^~/, os.homedir()));
  const outDir = path.resolve(String(args.out || '~/Downloads/Bendings-prueba/demos').replace(/^~/, os.homedir()));
  fs.mkdirSync(outDir, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gv-frase-'));
  const EPS = 1e-6, key = n => n.s + ':' + n.f, fq = midi => 82.4069 * Math.pow(2, (midi - 40) / 12);

  // Frase: instante de cada nota, nota anterior (para ligados y deslizamientos) y silencios hasta completar el compás.
  // P.vueltas (11-11, técnica, Alberto: "bajar por todas las cuerdas y luego subir con una nueva velocidad"): varias
  // versiones del ejercicio, una por vuelta y en rueda (bajada a 60, subida a 65, bajada a 70…). Tienen que durar lo
  // mismo. Sin P.vueltas, P.items en todas las vueltas, como siempre.
  const prep = (raw) => {
    const items = raw.map(it => ({ ...it }));
    let at = 0, lastNote;
    items.forEach((it, i) => { it.at = at; at += it.d; if (!it.r) { it.prev = lastNote; lastNote = i; if ((it.lig || it.slide) && (it.prev === undefined || items[it.prev].s !== it.s)) throw new Error(`nota ${i}: ligado o deslizamiento sin nota anterior en la misma cuerda`); } });
    return { items, seqBeats: Math.round(at * 1e6) / 1e6 };
  };
  let VARS = (P.vueltas || [P.items]).map(prep);
  // --recorrido BPM (11-11, Alberto, vídeos a tempo fijo): "bajo de la sexta a la primera, desplazo un traste y subo,
  // desplazo y bajo… y después se vuelve con desplazamiento hacia la izquierda". Empieza en el traste 1 (el dedo 1 en
  // el 1), cada vuelta un traste más arriba y cambiando de sentido (P.vueltas[0] bajada, [1] subida), y vuelve al 1.
  // Tantas vueltas como quepan en --max-min minutos (5), siempre impares para acabar en el 1; sin pausa entre vueltas.
  const RECORRIDO = args.recorrido ? Number(args.recorrido) : 0;
  if (RECORRIDO) {
    const sb = VARS[0].seqBeats, maxS = 60 * Number(args['max-min'] || 5);
    let pasadas = 1; while ((8 + (pasadas + 2) * sb + 4) * 60 / RECORRIDO <= maxS) pasadas += 2;
    const notas = it => [it, ...(it.also || [])];
    const f0 = Math.min(...VARS.flatMap(v => v.items).filter(it => !it.r).flatMap(notas).map(o => o.f).filter(f => f > 0));
    const sube = (pasadas - 1) / 2, base = [0, 1].map(k => (P.vueltas || [P.items, P.items])[k]);
    VARS = [...Array(pasadas)].map((_, p) => { const o = (p <= sube ? p : 2 * sube - p) + 1 - f0;
      const mueve = it => (it.f > 0 ? { ...it, f: it.f + o } : it);
      return prep(base[p % 2].map(it => (it.r ? it : { ...mueve(it), ...(it.also ? { also: it.also.map(mueve) } : {}) }))); });
    tempos = Array(pasadas).fill(RECORRIDO);
    console.log(`Recorrido a ${RECORRIDO} bpm: ${pasadas} vueltas (traste 1 → ${1 + sube} → 1)`);
  }
  if (VARS.some(v => Math.abs(v.seqBeats - VARS[0].seqBeats) > EPS)) throw new Error('P.vueltas: todas las versiones tienen que durar lo mismo');
  const MID = Math.ceil(tempos.length / 2);   // P.cambioMitad: primer tempo de la segunda mitad
  let { items } = VARS[0];
  const seqBeats = VARS[0].seqBeats, lapBeats = P.noRest || RECORRIDO ? seqBeats : Math.ceil((seqBeats + 2 - EPS) / 4) * 4;   // noRest: patrón en bucle, sin compás de respiro
  const bendTxt = s => (s === 2 ? '1' : s === 1 ? '½' : s === 0.5 ? '¼' : String(s / 2));
  VARS.forEach(v => {
    v.TAB = v.items.map(it => it.r ? { r: true, at: it.at, d: it.d } : { at: it.at, d: it.d, notes: [{ s: it.s, f: it.f }, ...(it.also || []).map(o => ({ s: o.s, f: o.f }))], fg: it.fg, prev: it.prev,
      x: it.x, pick: it.strum, acc: it.acc, pm: it.pm, bend: it.bend ? (it.rel ? 'updown' : 'up') : undefined, txt: it.bend ? bendTxt(it.bend) : '', vib: it.vib, lig: it.lig, slide: it.slide });
    for (let a = seqBeats; a < lapBeats - EPS;) { const whole = Math.abs(a - Math.round(a)) < EPS, len = whole && Math.round(a) % 2 === 0 && lapBeats - a >= 2 - EPS ? 2 : whole && lapBeats - a >= 1 - EPS ? 1 : Math.min(0.5, Math.ceil(a - EPS) - a || 0.5); v.TAB.push({ r: true, at: a, d: len }); a += len; }
  });
  let TAB = VARS[0].TAB, vActual = 0;
  const usaVuelta = (k) => { vActual = k; ({ items, TAB } = VARS[k]); };

  // Notas del mástil: la pentatónica dentro de la ventana de trastes (fondo) más las de la frase.
  const notes = new Map();
  const addNote = (s, f) => { const midi = OPEN_MIDI[s] + f, k = s + ':' + f; if (!notes.has(k)) notes.set(k, { s, f, midi, label: NAMES[midi % 12], isRoot: midi % 12 === ROOT_PC }); };
  if (P.win) for (let s = 0; s < 6; s++) for (let f = P.win[0]; f <= P.win[1]; f++) if (PENTA.includes((OPEN_MIDI[s] + f) % 12)) addNote(s, f);
  const fingerOf = {};
  // Dedos por versión (11-11, Alberto, recorrido a 80: "cuando la posición se desplaza el número de los dedos no se
  // actualiza bien: pone número en todos los trastes, incluso en los que no participan, y la primera nota pone dedo 2").
  // Cada vuelta enseña los dedos de SU posición; las notas que no toca en esa vuelta, sin número.
  VARS.forEach(v => { v.finger = {}; v.items.filter(it => !it.r).forEach(it => [it, ...(it.also || [])].forEach(o => { addNote(o.s, o.f); if (fingerOf[key(o)] === undefined) fingerOf[key(o)] = o.fg; if (v.finger[key(o)] === undefined) v.finger[key(o)] = o.fg; })); });
  const N = [...notes.values()];
  const DEDOS_TRAMO = {}; VARS.forEach(v => v.items.filter(it => !it.r && it.tramo !== undefined).forEach(it => { const m = DEDOS_TRAMO[it.tramo] = DEDOS_TRAMO[it.tramo] || {}; if (m[key(it)] === undefined) m[key(it)] = it.fg; }));
  const frets = [...N.map(n => n.f), ...VARS.flatMap(v => v.items).filter(it => it.bend >= 1).map(it => it.f + it.bend)];
  const fretMin = P.fretMin || Math.max(1, Math.min(...frets) - 1), fretMax = P.fretMax || Math.max(...frets) + 1;

  // Bending: sube rápido (0,2 s como mucho, a cualquier tempo) y, si vuelve, baja al final de la nota.
  const ease = x => x * x * (3 - 2 * x), ramp = (x, [a, b2]) => x <= a ? 0 : x >= b2 ? 1 : ease((x - a) / (b2 - a));
  const bendOf = (it, b) => { const up1 = Math.min(0.42, it.d * 0.45, 0.04 + 0.2 / b), d1 = Math.min(it.d, 1) * 0.92; return { up: [0.04, up1], down: it.rel ? [Math.max(up1 + 0.04, d1 - 0.2 / b), d1] : undefined }; };
  const prog = (bd, x) => ramp(x, bd.up) * (bd.down ? 1 - ramp(x, bd.down) : 1);
  const bendMark = (it, p) => ({ p, toFret: it.f + it.bend, txt: it.bend === 2 ? '1 tono' : it.bend === 1 ? '½ tono' : '¼ de tono', to: it.bend >= 1 ? NAMES[(OPEN_MIDI[it.s] + it.f + it.bend) % 12] : '', full: it.bend >= 1 });

  const steps = [];
  const pendState = () => { const st = new Map(N.map(n => [key(n), 'ghost'])); if (P.proximas) return st; items.filter(it => !it.r).forEach(it => [it, ...(it.also || [])].forEach(o => st.set(key(o), 'pend'))); return st; };
  const first = items.find(it => !it.r);
  // Silencios pulso a pulso (el metrónomo visual sigue marcando); lead = avisa de la primera nota de la vuelta.
  const rest = (beats, b, from, bpm, lap, next, cur) => { if (beats < EPS) return; const n = Math.max(1, Math.round(beats / 0.5)); for (let k = 0; k < n; k++) steps.push({ beat: cur >= 0 ? from + k * beats / n : undefined, state: pendState(), dur: b * beats / n, caption: P.capVueltas ? P.capVueltas[vActual] : P.cambioMitad && lap >= MID ? P.capCambio || '' : '', metro: { bpm, beat: Math.floor(from + k * beats / n + EPS) % 4, next }, lap, cur, bend: first.bend ? { [key(first)]: bendMark(first, 0) } : {} }); };
  // P.proximas = K (Alberto 11-05, cromática a octavas): solo se destacan las K notas que vienen; las ya tocadas vuelven
  // a fantasma. Si no, en un ejercicio que recorre todo el mástil acaban todas marcadas y "es un poco lioso".
  const keysOf = it => [it, ...(it.also || [])].map(key);
  // P.anticipaPar (11-05, cromática a octavas: "las notas van a pares, solo hay que anticipar la segunda del par de forma
  // sutil… el brillo solo cuando suena"): mientras suena la 1ª del par, la 2ª deja de ser fantasma (sólida, sin brillo
  // ni anillo); todo lo demás, fantasma.
  const notaIdx = []; items.forEach((it, i) => { if (!it.r) notaIdx.push(i); });
  const parState = i => { const st = new Map(N.map(n => [key(n), 'ghost'])), q = notaIdx.indexOf(i);
    if (q >= 0 && q % 2 === 0 && notaIdx[q + 1] !== undefined) keysOf(items[notaIdx[q + 1]]).forEach(x => st.set(x, 'active'));
    return st; };
  const proxState = i => { if (P.anticipaPar) return parState(i); const st = new Map(N.map(n => [key(n), 'ghost'])); let k = 0;
    // la siguiente con anillo dorado fuerte ('next') y la de después más tenue ('soon'): se ve ANTES qué toca.
    for (let j = i + 1; j < items.length && k < P.proximas; j++) if (!items[j].r) { keysOf(items[j]).forEach(x => st.set(x, k === 0 ? 'next' : 'soon')); k++; }
    return st; };
  const pushLap = (b, bpm, lap, mute) => {
    const st = pendState();
    // Recorrido: en el último compás de la vuelta se ven ya (anillo tenue) las notas de la posición siguiente.
    const sig = RECORRIDO && VARS[lap + 1] ? new Set(VARS[lap + 1].items.filter(it => !it.r).map(key).filter(k2 => st.get(k2) !== 'pend')) : null;
    items.forEach((it, i) => {
      if (P.proximas) { const p0 = proxState(i); st.clear(); p0.forEach((v, k2) => st.set(k2, v)); }
      // P.avisoTempo (12-03, Spider progresivo, sin parada): último compás del tempo → sube/en (cuenta atrás del cambio);
      // primer compás del tempo nuevo → nuevo (bpm resaltados). Sin P.avisoTempo, el metrónomo de siempre.
      const metroAt = x => { const at = it.at + x, m = { bpm, beat: Math.floor(at + EPS) % 4 };
        if (P.avisoTempo && tempos[lap + 1] && at >= seqBeats - 4 - EPS) { m.sube = tempos[lap + 1]; m.en = Math.max(1, Math.ceil(seqBeats - at - EPS));  if (m.sube && P.capVueltas && P.capVueltas[lap + 1] !== P.capVueltas[lap]) m.subeFig = P.capVueltas[lap + 1]; }   // 12-07: si cambia la figura (tresillos → seisillos), el aviso lo dice
        if (P.avisoTempo && lap > 0 && at < 4 - EPS) m.nuevo = true;
        return m; }, caption = it.cap || (P.seguido ? (P.capVueltas ? P.capVueltas[vActual] : P.cambioMitad && lap >= MID ? P.capCambio || '' : '') : mute ? 'TU TURNO' : 'ESCUCHA');   // it.cap (11-09): aviso propio de la nota ("DÍA 7" en las 24 digitaciones del Spider)
      if (it.r) { const n = Math.max(1, Math.round(it.d / 0.5)); for (let k = 0; k < n; k++) steps.push({ beat: it.at + k * it.d / n, state: new Map(st), dur: b * it.d / n, caption, metro: metroAt(k * it.d / n), lap, cur: i, bend: {} }); return; }
      const keys = [it, ...(it.also || [])].map(key), n = Math.max(1, Math.round(it.bend ? it.d * 24 : it.d / 0.5)), slice = it.d / n, bd = it.bend ? bendOf(it, b) : null;
      const f = fq(OPEN_MIDI[it.s] + it.f), fT = f * Math.pow(2, (it.bend || 0) / 12);
      for (let k = 0; k < n; k++) {
        const snap = new Map(st); if (sig && it.at >= seqBeats - 4 - EPS) sig.forEach(k2 => snap.set(k2, 'soon')); keys.forEach(k2 => snap.set(k2, it.x ? 'active' : 'flash'));
        // Rasgueo: las cuerdas entran escalonadas (abajo = de graves a agudas) y el acorde se corta en el golpe siguiente.
        const strumSounds = () => { const ns = [it, ...(it.also || [])].sort((p, q) => (it.strum === 'u' ? q.s - p.s : p.s - q.s));
          return it.x ? [{ mute: true }] : ns.map((o, oi) => ({ freq: fq(OPEN_MIDI[o.s] + o.f), off: oi * 0.008, cut: it.pm ? 0.09 : it.d * b * 0.9 })); };
        const sounds = k || mute ? undefined : it.strum ? strumSounds() : [{ main: true, freq: f, soft: !!it.lig, slide: !!it.slide, ...(P.accSonoro ? { acc: !!it.acc } : {}),
          bend: bd ? [[bd.up[0] * b, f], [bd.up[1] * b, fT], ...(bd.down ? [[bd.down[0] * b, fT], [bd.down[1] * b, f]] : [])] : undefined,
          vib: it.vib ? { from: bd ? bd.up[1] * b + 0.08 : Math.min(0.35, 0.4 * b), rate: 5.5, cents: 22 } : undefined },
          ...(it.also || []).map(o => ({ freq: fq(OPEN_MIDI[o.s] + o.f) }))];
        // Marcas de la cromática a octavas (11-05): it.crom = nota grave anterior (flecha de medio tono) e it.octDe =
        // nota grave del par (línea de octava). Solo las llevan los datos que las definen.
        const marks = it.crom || it.octDe ? { crom: it.crom ? { a: it.crom, b: { s: it.s, f: it.f } } : undefined, oct: it.octDe ? { a: it.octDe, b: { s: it.s, f: it.f } } : undefined } : undefined;
        steps.push({ beat: it.at + k * slice, pc: it.x ? undefined : (OPEN_MIDI[it.s] + it.f) % 12, marks, state: snap, dur: b * slice, caption, metro: metroAt(k * slice), lap, cur: i, sounds, mx: it.x ? keys : undefined, bend: bd ? { [key(it)]: bendMark(it, prog(bd, (k + 1) * slice)) } : {},
          vibKey: it.vib ? key(it) : undefined, lig: it.lig ? { key: key(it), t: it.lig, from: items[it.prev].f } : undefined, slide: it.slide ? { key: key(it), from: items[it.prev].f } : undefined });
      }
      if (!P.proximas) keys.forEach(k2 => st.set(k2, 'active'));
    });
  };
  const b0 = 60 / tempos[0];
  // Entrada (11-05): si el primer tempo es 60 o menos, UN compás de cuenta (a 40 bpm dos compases eran 12 s de espera)
  // y se avisa con una cuenta atrás discreta bajo el metrónomo ("entra en 4… 1"). Si no, los dos compases de siempre.
  const ENTRADA = tempos[0] <= 60 && P.entradaCorta ? 4 : 8;
  if (ENTRADA === 4) { for (let k = 0; k < 4; k++) steps.push({ state: pendState(), dur: b0, caption: '', metro: { bpm: tempos[0], beat: k, cuenta: 4 - k }, lap: 0, cur: -1, bend: {} }); }
  else rest(8, b0, 0, tempos[0], 0, undefined, -1);                                    // la base trae 2 compases de cuenta
  // P.rotulo (11-09, Spider): una indicación que se lee durante la cuenta de entrada ("corre un traste y repite…").
  // Sin él, la entrada queda sin rótulo como siempre.
  // 11-11 (Alberto: "el mensaje del principio solo tiene que durar el primer compás; en el segundo, desaparecer para
  // dejar ver las notas"): con P.rotuloUnCompas, solo en el primer compás de la cuenta.
  if (P.rotulo) { let t0 = 0; steps.forEach(s => { if (!P.rotuloUnCompas || t0 < 4 * b0 - EPS) s.rotulo = P.rotulo; t0 += s.dur; }); }
  steps.forEach(s => { s.v = 0; });
  let iFinal = -1;
  tempos.forEach((bpm, li) => {
    usaVuelta(P.cambioMitad ? (li < MID ? 0 : 1) : li % VARS.length);
    const desde = steps.length;
    const b = 60 / bpm, gap = lapBeats - seqBeats;
    // P.seguido: una sola vuelta por tempo y sonando (ejercicio técnico, sin "escucha / tu turno").
    // P.compasEntreVueltas (11-05): antes de cada subida, un compás sin notas ya al tempo nuevo, con la cuenta atrás.
    // P.avisoTempo (12-03, Spider progresivo): ese compás lleva el rótulo "▲ SUBE A N BPM" (y la figura si cambia).
    const capV = P.capVueltas ? P.capVueltas[vActual] : '', capAnt = P.capVueltas && li ? P.capVueltas[(li - 1) % VARS.length] : capV;
    if (li && P.compasEntreVueltas) for (let k = 0; k < 4; k++) steps.push({ state: pendState(), dur: b, caption: P.avisoTempo ? capV : '', rotulo: P.avisoTempo ? `▲ SUBE A ${bpm} BPM${capV !== capAnt ? ' · AHORA EN ' + capV : ''}` : undefined, metro: { bpm, beat: k, cuenta: 4 - k }, lap: li, cur: -1, bend: {} });
    // P.cambioMitad (11-11, Alberto: "a mitad del ejercicio se podría invertir el ciclo para hacerlo en dirección
    // contraria… pero habría que avisarlo de forma clara"): la segunda mitad de los tempos usa P.vueltas[1] (el mismo
    // recorrido en sentido contrario). Antes, un compás sin notas con cuenta atrás y el rótulo P.avisoCambio; durante
    // toda la segunda mitad, la etiqueta P.capCambio arriba a la izquierda.
    else if (P.cambioMitad && li === MID) for (let k = 0; k < 4; k++) steps.push({ state: pendState(), dur: b, caption: P.capCambio || '', rotulo: P.avisoCambio, metro: { bpm, beat: k, cuenta: 4 - k }, lap: li, cur: -1, bend: {} });
    // P.avisoVuelta (11-11 v2, ligados/púa por formas): el sentido cambia en CADA tempo; antes, un compás sin notas
    // con cuenta atrás y el aviso de la versión que entra (P.avisos[k]); la etiqueta de arriba dice desde dónde se empieza.
    else if (P.avisoVuelta && li > 0) for (let k = 0; k < 4; k++) steps.push({ state: pendState(), dur: b, caption: P.capVueltas ? P.capVueltas[vActual] : '', rotulo: P.avisos[vActual], metro: { bpm, beat: k, cuenta: 4 - k }, lap: li, cur: -1, bend: {} });
    pushLap(b, bpm, li, false); if (li === tempos.length - 1) iFinal = steps.length; rest(gap, b, seqBeats, bpm, li, P.seguido ? tempos[li + 1] : undefined, items.length);
    if (!P.seguido) { pushLap(b, bpm, li, true); rest(gap, b, seqBeats, bpm, li, tempos[li + 1], items.length); }
    for (let k = desde; k < steps.length; k++) steps[k].v = vActual;
  });
  const ROT_FIN = RECORRIDO ? P.rotuloFinalFijo : P.rotuloFinal, COLA = ROT_FIN ? 8 : 4;   // con rótulo de cierre, dos compases para que dé tiempo a leerlo
  steps.push({ state: pendState(), dur: COLA * 60 / tempos[tempos.length - 1], caption: '', cur: -1, bend: {}, v: vActual });   // un compás más, en fundido
  // P.rotuloFinal (11-11, Alberto: "una vez que se conoce el ejercicio, buscar el tempo más adecuado en TodoRitmos y
  // mantener la rutina"): rótulo en el respiro de la última vuelta y el compás de cierre, cuando ya no se toca.
  if (ROT_FIN && iFinal >= 0) steps.slice(iFinal).forEach(s => { s.rotulo = ROT_FIN; });
  console.log(`${P.name}: ${seqBeats} pulsos de frase + ${lapBeats - seqBeats} de respiro = ${lapBeats / 4} compases por vuelta`);
  // Fin exacto de lo tocado (12-04, Alberto: al poner los finales "atento a que el ejercicio haya terminado y no se deje
  // una nota colgando"): todo menos la cola; _proto-spider-finales.js lo usa con --fin. --solo-tiempos: lo dice y sale.
  const finTocado = steps.slice(0, -1).reduce((a, s) => a + s.dur, 0);
  console.log(`fin de lo tocado (calculado): ${finTocado.toFixed(3)} s`);
  // --capitulos (12-07, catálogo de colaboraciones): momento en que el metrónomo cambia de tempo, para los capítulos.
  if (args['capitulos']) { let t = 0, ult; steps.forEach(s => { const bpm = s.metro && s.metro.bpm; if (bpm && bpm !== ult) { console.log(`CAP ${t.toFixed(2)} ${bpm}`); ult = bpm; } t += s.dur; }); }
  if (args['solo-tiempos']) return;

  // Fotogramas: una sola página; los estados repetidos se renderizan una vez.
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await page.goto('file://' + path.join(__dirname, 'lib', '_proto-tecnica-frame.html'));
  // P.pagina (pulsos): la tablatura va por páginas y pasa a la de la nota en curso; los silencios del final se
  // quedan en la última página y la cuenta inicial en la primera.
  // pos (11-05, Alberto: "en la notación se tiene que ver cómo corre el tiempo siempre", también en los silencios): pulso
  // en curso, para la línea de tiempo de la tablatura. Solo con P.cabezal, para no cambiar los vídeos ya hechos.
  const tabOf = (cur, beat) => { const tab = { beats: lapBeats, items: TAB, cur, rowLabel: P.rowLabel, pos: P.cabezal ? beat : undefined }, PAG = P.paginas ? P.paginas[vActual] : P.pagina; if (!PAG) return tab;
    const at = beat !== undefined ? Math.min(beat, lapBeats - EPS) : cur < 0 ? 0 : cur < items.length ? items[cur].at : seqBeats - EPS;
    const from = Math.floor(at / PAG + EPS) * PAG;
    return { ...tab, beats: PAG, from, pos: tab.pos === undefined ? undefined : tab.pos - from }; };
  const cache = new Map(); let nPng = 0;
  // Dedo de cada nota en la posición p de la vuelta en curso (P.plan).
  const GRUPOS = new Map(), gruposDe = its => { if (GRUPOS.has(its)) return GRUPOS.get(its); const m = new Map();
    its.forEach((it, i) => { if (it.r) return; const g = Math.floor(it.at + EPS); if (!m.has(g)) m.set(g, { first: i, last: i, keys: [], pos: it.pos });
      const x = m.get(g); x.last = i; [it, ...(it.also || [])].forEach(o => { const k = key(o); if (!x.keys.includes(k)) x.keys.push(k); }); });
    const r = [...m.values()]; GRUPOS.set(its, r); return r; };   // P.triadas: grupos de notas por pulso
  const dedosPos = (p, b) => { const m = {}; items.forEach(it => { if (!it.r && it.pos === p && (b === undefined || it.bloque === b)) [it, ...(it.also || [])].forEach(o => { if (m[key(o)] === undefined) m[key(o)] = o.fg; }); }); return m; };   // also (12-03, sweep): las dobles cuerdas también se ven
  for (const s of steps) {
    usaVuelta(s.v || 0);   // la tablatura y la nota en curso son las de la versión de esa vuelta
    // sinSubtitulo (11-05): sin subtítulo, para dar aire arriba.
    // Tira cromática: el enarmónico de cada sostenido debajo (solo en la tira, no en el mástil; Alberto 11-05).
    // La tira empieza en la primera nota del ejercicio (E en la abierta, A en la cerrada).
    const pc0 = (OPEN_MIDI[first.s] + first.f) % 12, CROM_PC = [...Array(12)].map((_, k) => (pc0 + k) % 12), CROM = CROM_PC.map(pc => ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][pc]);
    const tira = P.tiraCromatica ? { top: 132, chico: true, items: CROM.map(l => ({ label: l, sub: { 'C#': 'Db', 'D#': 'Eb', 'F#': 'Gb', 'G#': 'Ab', 'A#': 'Bb' }[l] || '', nat: !l.includes('#') })), on: s.pc === undefined ? [] : [CROM_PC.indexOf(s.pc)] } : undefined;
    // Los silencios añadidos (el respiro del final de vuelta) no llevan pos: se mantiene la de la última nota anterior
    // (11-10: sin esto, items[cur].pos era undefined y el render del recorrido petaba).
    // P.porTramo (11-11, pentatónica por formas y enlaces): cada nota lleva it.tramo (la forma que se toca); los dedos
    // son los de la forma en curso y las notas de las otras formas quedan de fantasma y sin número (una misma nota
    // puede ser dedo 4 en la forma E y dedo 2 en la D).
    let tramoAct;
    if (P.porTramo) { for (let i = Math.min(s.cur >= 0 ? s.cur : 0, items.length - 1); i >= 0 && tramoAct === undefined; i--) tramoAct = items[i] && items[i].tramo; if (tramoAct === undefined) tramoAct = (items.find(it => it.tramo !== undefined) || {}).tramo; }
    const dedoTramo = tramoAct === undefined ? null : DEDOS_TRAMO[tramoAct] || {};
    let posAct, bloqAct;
    if (P.porPosicion) { for (let i = Math.min(s.cur >= 0 ? s.cur : 0, items.length - 1); i >= 0 && posAct === undefined; i--) { posAct = items[i] && items[i].pos; if (posAct !== undefined) bloqAct = items[i].bloque; } if (posAct === undefined) { const it0 = items.find(it => it.pos !== undefined) || {}; posAct = it0.pos; bloqAct = it0.bloque; } }
    // it.bloque (12-06, calentamiento: diagonal cruzada y cambios de posición): la misma posición vuelve en la vuelta con
    // otras cuerdas; con bloque, solo las notas de la visita en curso (sin bloque, undefined → como siempre).
    const data = { strip: tira, neckTop: P.tiraCromatica ? 258 : undefined, tabY: P.tiraCromatica ? 648 : undefined, crece: !!P.crece, maxFretW: P.maxFretW, marks: s.marks, title: P.title || 'Vocabulario pentatónico · La menor', subtitle: P.sinSubtitulo ? '' : (args.num ? `${P.etiquetaNum || 'Frase'} ${args.num} · ` : '') + P.name, caption: s.caption, rotulo: s.rotulo, metro: s.metro,
      ladder: s.lap === undefined || RECORRIDO ? undefined : { tempos, cur: s.lap, ...(P.plan && P.capVueltas ? { grupos: P.capVueltas, sub: P.planSel.map(t => String(+(t.bpm / 60 * t.npb).toFixed(1)).replace('.', ',').replace(/,0$/, '')) } : {}) }, fretMin, fretMax, badges: true, tab: tabOf(s.cur, s.beat),
      // P.porPosicion (11-09, recorrido del Spider): solo se ven las notas de la posición que se toca (it.pos … it.pos+3)
      // y el dedo sale de esa posición; sin ello, todas las notas con su primer dedo, como siempre.
      // P.plan (12-03): las notas y los dedos de la posición en curso salen de la propia vuelta (en la diagonal o con los
      // dedos abiertos la posición ocupa más de 4 trastes y el dedo no es traste − posición + 1).
      notes: (posAct === undefined ? N : P.plan ? N.filter(n => dedosPos(posAct, bloqAct)[key(n)] !== undefined) : N.filter(n => n.f >= posAct && n.f <= posAct + 3)).map(n => ({ string: n.s, fret: n.f, label: n.label, isRoot: P.raizPorPos && posAct !== undefined ? n.midi % 12 === P.raizPorPos[posAct] : n.isRoot, nat: !!P.naturales && [0, 2, 4, 5, 7, 9, 11].includes(n.midi % 12), iv: dedoTramo ? dedoTramo[key(n)] : posAct === undefined ? (VARS.length > 1 ? VARS[vActual].finger[key(n)] : fingerOf[key(n)]) : P.plan ? dedosPos(posAct, bloqAct)[key(n)] : n.f - posAct + 1, state: dedoTramo && dedoTramo[key(n)] === undefined && ['pend', 'active'].includes(s.state.get(key(n))) ? 'ghost' : s.state.get(key(n)), bend: s.bend[key(n)], mx: !!(s.mx && s.mx.includes(key(n))), vib: s.vibKey === key(n),
        lig: s.lig && s.lig.key === key(n) ? s.lig : undefined, slide: s.slide && s.slide.key === key(n) ? s.slide : undefined })) };
    // P.soloDedo (12-03, Spider): dentro del círculo, el número del dedo en vez del nombre de la nota (lo que importa en
    // el Spider es el dedo), sin la plaquita aparte. P.captionChico: letrero de arriba más pequeño ("SEMICORCHEAS").
    // P.flechaDesplaza (12-03, Alberto): flecha encima del mástil hacia donde se corre la posición; discreta siempre (quien
    // entra por un capítulo ve el sentido) y grande, naranja y con texto en la posición donde cambia el sentido.
    if (P.flechaDesplaza && posAct !== undefined) { let itF; for (let i = Math.min(s.cur >= 0 ? s.cur : 0, items.length - 1); i >= 0 && !itF; i--) if (items[i] && items[i].mueve) itF = items[i]; itF = itF || items.find(it => it.mueve);
      const fr = data.notes.map(n => n.fret);
      if (itF) data.flecha = { f: posAct, f0: Math.min(...fr), f1: Math.max(...fr), dir: itF.mueve, giro: !!itF.giro }; }
    if (P.soloDedo) { data.notes.forEach(n => { n.label = n.iv ? String(n.iv) : ''; n.iv = undefined; }); data.badges = false; }
    if (P.captionChico) data.captionChico = true;
    // P.pautas (12-03, Spider): una pauta de cuerpo por tempo, en rueda, en una línea bajo los números de los trastes.
    if (P.pautas) data.pauta = P.pautas[Math.max(0, s.lap || 0) % P.pautas.length]; if (P.pautaY) data.pautaY = P.pautaY;
    // P.tiraAcordes (12-03, sweep, Alberto: "destacar el arpegio que se está usando"): tira arriba con los arpegios del
    // ejercicio ({ label, sub, pos }); se enciende el de la posición en curso (it.pos). Baja el mástil y la tablatura,
    // como la tira cromática.
    // P.raizPorPos (12-03, sweep, Alberto: "no se está mostrando la tónica en rojo de forma adecuada"): la tónica roja es
    // la de cada arpegio (A en Am, G en G, F en F, E en E), no la de la tonalidad.
    // P.triadas (12-03, sweep; 2ª versión, Alberto: "que se vea lo que está sonando y lo siguiente únicamente"): cada
    // pulso es un grupo (un tresillo = una triada; una negra, una nota). En el mástil solo están el grupo que suena,
    // coloreado entero desde su primera nota, y el siguiente en fantasma; al entrar el siguiente, el anterior
    // desaparece. Su forma: dorada la que suena, discontinua la que viene. Fuera de las notas (cuenta, respiro), el
    // primer grupo en fantasma.
    if (P.triadas) { const G = gruposDe(items), ic = s.cur >= 0 && s.cur < items.length && !items[s.cur].r ? s.cur : -1;
      const gi = ic < 0 ? -1 : G.findIndex(g => ic >= g.first && ic <= g.last), cur = G[gi], nxt = ic < 0 ? (s.cur < items.length ? G[0] : undefined) : G[gi + 1];
      const prev = new Map(data.notes.map(nt => [nt.string + ':' + nt.fret, nt])), raiz = g => (P.raizPorPos ? P.raizPorPos[g.pos] : ROOT_PC), out = new Map();
      const nota = (k, g, st) => { const nn = notes.get(k), b = prev.get(k) || { string: nn.s, fret: nn.f, label: nn.label };
        return { ...b, isRoot: nn.midi % 12 === raiz(g), state: st, ...(P.intervalos ? { iv: { 0: '1', 3: 'b3', 4: '3', 7: '5' }[(nn.midi - raiz(g) + 120) % 12] } : {}), ...(st === 'ghost' ? { bend: undefined, vib: false, lig: undefined, slide: undefined } : {}) }; };
      if (nxt) nxt.keys.forEach(k => out.set(k, nota(k, nxt, 'ghost')));
      if (cur) cur.keys.forEach(k => out.set(k, nota(k, cur, s.state.get(k) === 'flash' ? 'flash' : 'active')));
      data.notes = [...out.values()];
      const forma = (g, st) => (g && new Set(g.keys).size > 1 ? [{ pts: g.keys.map(k => k.split(':').map(Number)), st, txt: [...new Set(g.keys.map(k => notes.get(k).label))].join(' · ') }] : []);
      data.triadas = P.sinFormas ? undefined : P.triadasSobrias ? forma(cur, 'cur') : [...forma(nxt, 'pend'), ...forma(cur, 'cur')]; data.triadasSobrias = !!P.triadasSobrias; }
    // P.intervalos (12-03, sweep, Alberto: "los triángulos y elipses sobran… el circulito con el intervalo en las triadas (en
    // las notas de paso no)"): plaquita con 1 / b3 / 3 / 5 respecto al acorde de su grupo; las notas de paso, sin plaquita.   // sobrias (Alberto: "demasiado exagerado"): solo un trazo fino de la que suena
    // P.tiraAcordes como función (12-07, colaboración ii-V-I, Alberto: "habría que mostrar el nombre del acorde que suena"):
    // la tira cambia con la posición (36 acordes no caben: se ve el ii-V-I en curso).
    if (P.tiraAcordes) { const TA = typeof P.tiraAcordes === 'function' ? P.tiraAcordes(posAct) : P.tiraAcordes; data.strip = { top: 146, items: TA, on: [TA.findIndex(a => a.pos === posAct)] }; data.neckTop = 256; data.tabY = 648; data.strGap = 53; }
    // P.tiraFina (12-07, ii-V-I; Alberto: "el mástil se ha estrechado y las notas se superponen"): tira fina entre el
    // crédito y el mástil, que se queda con su tamaño y su sitio de siempre.
    if (P.tiraAcordes && P.tiraFina) { data.strip = { ...data.strip, top: 136, fino: true }; data.neckTop = undefined; data.tabY = undefined; data.strGap = undefined; }
    // P.intervalos con P.soloDedo (12-07, ii-V-I; Alberto: "poner el intervalo con el circulito"): el dedo dentro de la
    // nota y el intervalo respecto a la tónica del acorde en curso (P.raizPorPos) en la plaquita.
    // 12-07 (Alberto: "en las notas quiero que vaya la nota, no el dedo… lo tenemos ya debajo del tab"): la plaquita del
    // intervalo ya no depende de P.soloDedo (sin él, el nombre de la nota dentro). Solo la usa el ii-V-I.
    if (P.intervaloPlaca && posAct !== undefined) { const r = P.raizPorPos[posAct]; data.badges = true;
      data.notes.forEach(nt => { const nn = N.find(q => q.s === nt.string && q.f === nt.fret); nt.iv = nn ? { 0: '1', 3: 'b3', 4: '3', 7: '5', 10: 'b7', 11: '7' }[(nn.midi - r + 120) % 12] : undefined; }); }   // cuerdas algo más juntas: cabe la pauta entre los trastes y la tablatura
    // P.pistaSiguiente (pulsos; 12-07, ii-V-I, Alberto: "una pista de la tónica de la siguiente posición… quizás nota
    // fantasma que aparezca medio compás antes"): ese tiempo antes de cambiar de posición, la primera nota de la
    // siguiente (la tónica del acorde que viene) sale de fantasma, roja discontinua con su "1"; si ya está en el mástil,
    // un anillo discontinuo. Al acabar la vuelta, la primera de la vuelta siguiente.
    if (P.pistaSiguiente && posAct !== undefined && s.cur >= 0 && s.cur < items.length && !items[s.cur].r) {
      const at = items[s.cur].at; let j = items.findIndex((it, i) => i > s.cur && !it.r && it.pos !== undefined && it.pos !== posAct), falta;
      if (j >= 0) falta = items[j].at - at; else { j = items.findIndex(it => !it.r && it.pos !== undefined); falta = j >= 0 && items[j].pos !== posAct ? lapBeats - at + items[j].at : Infinity; }
      // P.pistaTodas (12-07, ligados de Arrazola, Alberto: "una pista de lo que se va a tocar en el siguiente compás"):
      // todas las notas de la posición siguiente de fantasma (sin plaquita), no solo la primera.
      const sig = P.pistaTodas ? items.filter(q => !q.r && q.pos === items[j].pos) : [items[j]];
      if (falta <= P.pistaSiguiente + EPS) sig.forEach(it => { const nn = N.find(q => q.s === it.s && q.f === it.f), ya = data.notes.find(nt => nt.string === it.s && nt.fret === it.f);
        if (ya) ya.ring = true; else if (nn) data.notes.push({ string: it.s, fret: it.f, label: nn.label, isRoot: P.raizPorPos ? nn.midi % 12 === P.raizPorPos[it.pos] : nn.isRoot, iv: P.pistaTodas ? undefined : '1', state: 'ghost' }); }); }
    // P.deletrear (12-07, ii-V-I; Alberto vio Db y Ab en Amaj7): el nombre de cada nota sale de la raíz escrita del acorde
    // en curso (it.pos = "Amaj7" → A C# E G#), por terceras, como en el resto del canal; la pista del acorde siguiente,
    // con el nombre de su raíz.
    if (P.deletrear && posAct !== undefined) { const L = 'CDEFGAB', PCL = [0, 2, 4, 5, 7, 9, 11], raizDe = p => /^[A-G][b#]?/.exec(String(p))[0];
      const nombre = (midi, p) => { const r = raizDe(p), rl = L.indexOf(r[0]), rpc = (PCL[rl] + (r[1] === '#' ? 1 : r[1] === 'b' ? -1 : 0) + 12) % 12, iv = (midi - rpc + 120) % 12,
          grado = { 0: 0, 1: 1, 2: 1, 3: 2, 4: 2, 5: 3, 6: 4, 7: 4, 8: 5, 9: 5, 10: 6, 11: 6 }[iv], l = (rl + grado) % 7, d = ((midi - PCL[l]) % 12 + 18) % 12 - 6;
        return L[l] + (d > 0 ? '#'.repeat(d) : 'b'.repeat(-d)); };
      data.notes.forEach(nt => { const nn = N.find(q => q.s === nt.string && q.f === nt.fret); if (!nn) return;
        let p = posAct; if (nt.state === 'ghost' && nt.iv === '1') { const it = items.find(q => q.s === nt.string && q.f === nt.fret && q.pos !== posAct && P.raizPorPos[q.pos] === nn.midi % 12); if (it) p = it.pos; }
        nt.label = nombre(nn.midi, p); }); }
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
  for (let a = 0; a < total; a += CHUNK) {
    const ev = evs.filter(e => e.t >= a && e.t < a + CHUNK).map(e => ({ t: e.t - a, freq: e.freq, bend: e.bend, vib: e.vib, ligs: e.ligs, mute: e.mute, cut: e.cut, acc: e.acc }));
    if (!ev.length) continue;
    const w = path.join(tmp, `notas-${parts.length}.wav`);
    fs.writeFileSync(w, Buffer.from(await page.evaluate(renderToneTrackInPage, { events: ev, total: Math.min(CHUNK, total - a) + 4 }), 'base64'));
    parts.push({ w, a });
  }
  await execFileP('ffmpeg', ['-loglevel', 'error', '-y', ...parts.flatMap(p => ['-i', p.w]), '-filter_complex',
    parts.map((p, k) => `[${k}:a]adelay=${Math.round(p.a * 44100)}S|${Math.round(p.a * 44100)}S[p${k}]`).join(';') + ';' + parts.map((_, k) => `[p${k}]`).join('') + `amix=inputs=${parts.length}:normalize=0[a]`,
    '-map', '[a]', '-ar', '44100', '-ac', '2', wav]);
  await browser.close();

  const list = path.join(tmp, 'list.txt');
  fs.writeFileSync(list, steps.map(s => `file '${s.png}'\nduration ${s.dur.toFixed(4)}`).join('\n') + `\nfile '${steps[steps.length - 1].png}'\n`);
  const bw = path.join(tmp, 'base.wav'); await buildBacking(backingDir, tempos, P.seguido ? lapBeats : lapBeats * 2, COLA, bw, ENTRADA, (i) => (P.compasEntreVueltas || (P.cambioMitad && i === MID) || P.avisoVuelta ? 4 : 0));   // seguido: una vuelta por tempo
  const out = path.join(outDir, args.nombre && RECORRIDO ? `${args.nombre}_${RECORRIDO}bpm.mp4` : args.nombre ? `${args.nombre}_${tempos[0]}-${tempos[tempos.length - 1]}bpm.mp4` : `${args.num ? 'Frase' + String(args.num).padStart(2, '0') + '_' : 'Frase_'}${args.frase}_Am_${tempos[0]}-${tempos[tempos.length - 1]}bpm.mp4`);
  await execFileP('nice', ['-n', '19', 'ffmpeg', '-loglevel', 'error', '-y', '-threads', '2', '-f', 'concat', '-safe', '0', '-i', list, '-i', wav, '-i', bw,
    '-filter_complex', `[1:a]volume=${parseFloat(args['notes-vol'] || P.notesVol || 0.65)}[n];[2:a]volume=${parseFloat(args['backing-vol'] || P.backingVol || 1.3)}[b];[n][b]amix=inputs=2:normalize=0,alimiter=limit=0.95[a]`, '-map', '0:v', '-map', '[a]',
    '-vf', 'fps=25,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { maxBuffer: 1 << 24 });
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`✓ ${out} (${total.toFixed(1)} s, ${steps.length} pasos, ${nPng} fotogramas distintos)`);
})().catch(e => { console.error(e.stderr || e); process.exitCode = 1; });
