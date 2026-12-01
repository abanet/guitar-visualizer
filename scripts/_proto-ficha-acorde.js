#!/usr/bin/env node
// Prototipo 11-13: "ficha" de un acorde para sustituir los vídeos de la lista "Workout de Acordes" (backing de un
// solo acorde). Antes la pantalla solo traía el nombre y "1 - b3 - 5 - b7 / A - C - E - G"; Alberto quiere la vista
// más completa posible: arpegio en todo el mástil con las 5 zonas CAGED (formas de SU librería de arpegios),
// formas del acorde, escalas que lo contienen y su función, tensiones, triadas de dentro… De momento imagen fija.
// Uso: node scripts/_proto-ficha-acorde.js --acorde Am7 [--out ficha.png] [--html ficha.html]
const fs = require('fs'), os = require('os'), path = require('path');
const args = {}; process.argv.slice(2).forEach((a, i, v) => { if (a.startsWith('--')) args[a.slice(2)] = v[i + 1]; });
const ACORDE = args.acorde || 'Am7';
// --compases N: vídeo de N compases sobre el backing (--audio, --bpm, --inicio = segundo del compás 1).
const VIDEO = !!args.compases;
const LIB = (args.libreria || '~/guitar-visualizer-assets/libreria-arpegios/libreria_neck_todas.json').replace(/^~/, os.homedir());

// ── teoría ──
const LETRAS = 'CDEFGAB', NAT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SEMI = { '1': 0, 'b2': 1, '2': 2, '#2': 3, 'b3': 3, '3': 4, '4': 5, '#4': 6, 'b5': 6, '5': 7, '#5': 8, 'b6': 8, '6': 9, 'bb7': 9, 'b7': 10, '7': 11, 'b9': 1, '9': 2, '#9': 3, '11': 5, '#11': 6, 'b13': 8, '13': 9 };
const grado = (iv) => ((parseInt(iv.replace(/[b#]/g, ''), 10) - 1) % 7);
const deletrear = (raiz, iv) => {           // nota con su letra correcta (b3 de A = C, no B#)
  const L = LETRAS[(LETRAS.indexOf(raiz[0]) + grado(iv)) % 7];
  const pcRaiz = (NAT[raiz[0]] + (raiz.includes('#') ? 1 : raiz.includes('b') ? -1 : 0) + 12) % 12;
  let acc = ((pcRaiz + SEMI[iv] - NAT[L]) % 12 + 12) % 12; if (acc > 6) acc -= 12;
  return L + (acc > 0 ? '#'.repeat(acc) : 'b'.repeat(-acc));
};
const pcDe = (n) => (NAT[n[0]] + [...n.slice(1)].reduce((s, c) => s + (c === '#' ? 1 : -1), 0) + 12) % 12;
const TONOS_MAYORES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const ROMANOS = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii'];

// Tipos de acorde. De momento m7 completo; el resto se irá rellenando con el mismo esquema.
const TIPOS = {
  m7: {
    nombre: 'menor séptima', formula: ['1', 'b3', '5', 'b7'], guia: ['b3', 'b7'],
    caracter: 'Menor y abierto: la b7 le quita el drama al menor y lo vuelve suave, jazzístico.',
    // Escalas que contienen el acorde. grado = qué grado es el acorde en la tonalidad madre (para la función).
    escalas: [
      { nombre: 'Eólica (menor natural)', ivs: ['1', '2', 'b3', '4', '5', 'b6', 'b7'], car: 'b6', carTxt: 'b6: el menor melancólico', grado: 5, uso: 'pop, rock, baladas' },
      { nombre: 'Dórica', ivs: ['1', '2', 'b3', '4', '5', '6', 'b7'], car: '6', carTxt: '6ª mayor: el menor luminoso', grado: 1, uso: 'jazz, funk, soul' },
      { nombre: 'Frigia', ivs: ['1', 'b2', 'b3', '4', '5', 'b6', 'b7'], car: 'b2', carTxt: 'b2: tensión española', grado: 2, uso: 'flamenco, metal' },
      { nombre: 'Pentatónica menor', ivs: ['1', 'b3', '4', '5', 'b7'], car: null, carTxt: 'sin semitonos: no falla', uso: 'blues, rock' },
      { nombre: 'Blues', ivs: ['1', 'b3', '4', 'b5', '5', 'b7'], car: 'b5', carTxt: 'b5: la blue note, de paso', uso: 'blues, rock' },
    ],
    tensiones: [['9', 'dórica / eólica'], ['11', 'la más segura'], ['13', 'sonido dórico'], ['b13', 'sonido eólico']],
    triadas: [{ desde: '1', tipo: 'm', ivs: ['1', 'b3', '5'] }, { desde: 'b3', tipo: '', ivs: ['b3', '5', 'b7'] }],
    equivalente: { desde: 'b3', sufijo: '6', nota: 'mismas 4 notas' },
    // Formas del acorde (cejillas CAGED): [cuerda de la tónica (0 = 6ª), trastes relativos 6ª→1ª, null = no suena]
    formas: { A: [1, [null, 0, 2, 0, 1, 0]], G: [0, [0, -2, 0, 0, null, null]], E: [0, [0, 2, 0, 0, 0, 0]], D: [2, [null, null, 0, 2, 1, 1]], C: [1, [null, 0, -2, 0, -2, null]] },
  },
  // Dominante (ficha 02, D7; 11-13). Las escalas van de la más segura a la más de color: mixolidia (la del V), pentatónica
  // mayor, blues (la b3 contra la 3ª del acorde), lidia dominante (4º modo de la menor melódica) y frigia dominante (5º de
  // la menor armónica: la del V de un tono menor, que será la de la ficha 05, E7). La pentatónica mayor no lleva la b7 y
  // el blues no lleva la 3ª: aquí "escalas para improvisar" no quiere decir que contengan el acorde entero.
  '7': {
    nombre: 'séptima de dominante', formula: ['1', '3', '5', 'b7'], guia: ['3', 'b7'],
    caracter: 'Mayor con tensión: entre la 3ª y la b7 hay un tritono que pide resolver. Es el acorde V, y el de todo el blues.',
    escalas: [
      { nombre: 'Mixolidia', ivs: ['1', '2', '3', '4', '5', '6', 'b7'], car: 'b7', carTxt: 'b7: la mayor con la 7ª bajada', grado: 4, uso: 'blues, rock, country, jazz' },
      { nombre: 'Pentatónica mayor', ivs: ['1', '2', '3', '5', '6'], car: null, carTxt: 'sin semitonos: no falla', uso: 'country, rock, blues' },
      { nombre: 'Blues', ivs: ['1', 'b3', '4', 'b5', '5', 'b7'], car: 'b3', carTxt: 'b3: el roce del blues', uso: 'blues, rock' },
      { nombre: 'Lidia dominante', ivs: ['1', '2', '3', '#4', '5', '6', 'b7'], car: '#4', carTxt: '#4: brillante, sin nota a evitar', uso: 'jazz, fusión' },
      { nombre: 'Frigia dominante', ivs: ['1', 'b2', '3', '4', '5', 'b6', 'b7'], car: 'b2', carTxt: 'b2: sabor flamenco', uso: 'flamenco, jazz, metal' },
    ],
    tensiones: [['9', 'siempre bien'], ['13', 'color jazz'], ['#11', 'lidia dominante'], ['b9', 'hacia un menor']],
    triadas: [{ desde: '1', tipo: '', ivs: ['1', '3', '5'] }, { desde: '3', tipo: 'dim', ivs: ['3', '5', 'b7'] }],
    // No hay otro acorde con las mismas cuatro notas; lo que sí tiene un doble es su tritono (3ª y b7).
    equivalente: { desde: 'b5', sufijo: '7', nota: 'mismo tritono', titulo: 'Sustituto tritonal' },
    formas: { A: [1, [null, 0, 2, 0, 2, 0]], G: [0, [0, -1, -3, -3, -3, -2]], E: [0, [0, 2, 0, 1, 0, 0]], D: [2, [null, null, 0, 2, 1, 2]], C: [1, [null, 0, -1, 0, -2, null]] },
    // Línea "Dónde suele aparecer" de la ficha (la del m7 se queda como estaba, más abajo).
    prog: (R, d) => `<b>${d(R, '5')}m7 → ${R}7 → ${d(R, '4')}maj7</b> (V del ii–V–I de ${d(R, '4')}) · <b>${R}7 · ${d(R, '4')}7 · ${d(R, '5')}7</b> (I7 del blues en ${R})`,
  },
  // Mayor séptima (ficha 03, Gmaj7). Cuatro escalas: no hay una quinta de uso corriente que no sea rebuscada.
  maj7: {
    nombre: 'mayor séptima', formula: ['1', '3', '5', '7'], guia: ['3', '7'],
    caracter: 'Mayor y soñador: la 7ª mayor, a medio tono de la tónica, le da un brillo suave. Es el acorde de reposo del jazz y la bossa.',
    escalas: [
      { nombre: 'Jónica (escala mayor)', ivs: ['1', '2', '3', '4', '5', '6', '7'], car: '4', carTxt: '4ª: de paso, roza con la 3ª', grado: 0, uso: 'pop, jazz, bossa' },
      { nombre: 'Lidia', ivs: ['1', '2', '3', '#4', '5', '6', '7'], car: '#4', carTxt: '#4: flotante, sin nota a evitar', grado: 3, uso: 'jazz, fusión, cine' },
      { nombre: 'Mayor sin la 4ª', ivs: ['1', '2', '3', '5', '6', '7'], car: null, carTxt: 'seis notas: todas suenan bien', uso: 'jazz, pop' },
      { nombre: 'Pentatónica mayor', ivs: ['1', '2', '3', '5', '6'], car: null, carTxt: 'sin semitonos: no falla', uso: 'pop, country' },
    ],
    tensiones: [['9', 'siempre bien'], ['13', 'la 6ª: dulce'], ['#11', 'color lidio'], ['11', 'solo de paso']],
    triadas: [{ desde: '1', tipo: '', ivs: ['1', '3', '5'] }, { desde: '3', tipo: 'm', ivs: ['3', '5', '7'] }],
    equivalente: { desde: '6', sufijo: 'm9', nota: 'sin su tónica', titulo: 'Se parece a' },
    formas: { A: [1, [null, 0, 2, 1, 2, 0]], G: [0, [0, -1, -3, -3, -3, -1]], E: [0, [0, 2, 1, 1, 0, 0]], D: [2, [null, null, 0, 2, 2, 2]], C: [1, [null, 0, -1, -3, -3, -3]] },
    prog: (R, d) => `<b>${d(R, '2')}m7 → ${d(R, '5')}7 → ${R}maj7</b> (I del ii–V–I de ${R}) · <b>${d(R, '5')}maj7 → ${R}maj7</b> (IV de ${d(R, '5')})`,
  },
  // Semidisminuido (ficha 04, Bm7b5). La b5 va con las notas guía: sin ella el acorde sería un m7, así que ninguna
  // digitación puede dejarla fuera (por eso no salen shells de tres notas).
  m7b5: {
    nombre: 'semidisminuido · menor séptima con 5ª bemol', formula: ['1', 'b3', 'b5', 'b7'], guia: ['b3', 'b5', 'b7'],
    caracter: 'Oscuro e inestable: un menor con la 5ª rebajada. Es el ii del tono menor y casi siempre va camino de un dominante.',
    escalas: [
      { nombre: 'Locria', ivs: ['1', 'b2', 'b3', '4', 'b5', 'b6', 'b7'], car: 'b2', carTxt: 'b2: muy tensa, de paso', grado: 6, uso: 'jazz, metal' },
      { nombre: 'Pentatónica menor b5', ivs: ['1', 'b3', '4', 'b5', 'b7'], car: null, carTxt: 'el acorde más la 4ª: no falla', uso: 'jazz, blues' },
      { nombre: 'Locria ♮6', ivs: ['1', 'b2', 'b3', '4', 'b5', '6', 'b7'], car: '6', carTxt: '6ª: la del ii–V–i menor', uso: 'jazz, flamenco' },
      { nombre: 'Locria ♮2', ivs: ['1', '2', 'b3', '4', 'b5', 'b6', 'b7'], car: '2', carTxt: '2ª mayor: más melódica', uso: 'jazz moderno' },
    ],
    tensiones: [['11', 'la más segura'], ['b13', 'sonido locrio'], ['9', 'locria ♮2'], ['b9', 'solo de paso']],
    triadas: [{ desde: '1', tipo: 'dim', ivs: ['1', 'b3', 'b5'] }, { desde: 'b3', tipo: 'm', ivs: ['b3', 'b5', 'b7'] }],
    equivalente: { desde: 'b3', sufijo: 'm6', nota: 'mismas 4 notas' },
    formas: { A: [1, [null, 0, 1, 0, 1, null]], E: [0, [0, null, 0, 0, -1, null]], D: [2, [null, null, 0, 1, 1, 1]] },
    prog: (R, d) => `<b>${R}m7b5 → ${d(R, '4')}7 → ${d(R, 'b7')}m</b> (ii–V–i de ${d(R, 'b7')} menor) · vii de ${d(R, 'b2')} mayor`,
  },
  // Menor, la triada (ficha 06, Am). Tres notas: no hay drop 2 ni drop 3; sus "formas" son los acordes completos y
  // las triadas cerradas en cada grupo de tres cuerdas, con sus tres inversiones.
  m: {
    nombre: 'menor', formula: ['1', 'b3', '5'], guia: ['b3'],
    caracter: 'El acorde menor básico: tres notas. Es el reposo del tono menor; sin séptima suena más rotundo y definitivo que el m7.',
    escalas: [
      { nombre: 'Eólica (menor natural)', ivs: ['1', '2', 'b3', '4', '5', 'b6', 'b7'], car: 'b6', carTxt: 'b6: el menor melancólico', grado: 5, uso: 'pop, rock, baladas' },
      { nombre: 'Menor armónica', ivs: ['1', '2', 'b3', '4', '5', 'b6', '7'], car: '7', carTxt: '7ª mayor: la sensible', uso: 'clásico, flamenco' },
      { nombre: 'Menor melódica', ivs: ['1', '2', 'b3', '4', '5', '6', '7'], car: '6', carTxt: '6ª y 7ª mayores: jazz', uso: 'jazz' },
      { nombre: 'Dórica', ivs: ['1', '2', 'b3', '4', '5', '6', 'b7'], car: '6', carTxt: '6ª mayor: el menor luminoso', grado: 1, uso: 'funk, soul, rock' },
      { nombre: 'Pentatónica menor', ivs: ['1', 'b3', '4', '5', 'b7'], car: null, carTxt: 'sin semitonos: no falla', uso: 'blues, rock' },
    ],
    tensiones: [['9', 'siempre bien'], ['11', 'segura'], ['6', 'dórico / melódico'], ['7', 'menor con 7ª mayor']],
    triadas: [{ desde: '1', tipo: 'm', ivs: ['1', 'b3', '5'] }],
    equivalente: { desde: 'b3', sufijo: '', nota: 'su relativo mayor', titulo: 'Relativo' },
    formas: { A: [1, [null, 0, 2, 2, 1, 0]], G: [0, [0, -2, -3, -3, null, null]], E: [0, [0, 2, 2, 0, 0, 0]], D: [2, [null, null, 0, 2, 3, 1]], C: [1, [null, 0, -2, -3, -2, null]] },
    prog: (R, d) => `<b>${d(R, '2')}m7b5 → ${d(R, '5')}7 → ${R}m</b> (i del ii–V–i de ${R} menor) · <b>${d(R, 'b3')} → ${R}m → ${d(R, 'b6')} → ${d(R, 'b7')}</b> (vi de ${d(R, 'b3')})`,
  },
};

const m = ACORDE.match(/^([A-G][#b]?)(.*)$/); const RAIZ = m[1], TIPO_ID = m[2], TIPO = TIPOS[TIPO_ID];
if (!TIPO) { console.error('Tipo sin definir todavía:', m[2]); process.exit(1); }
// --contexto menor (ficha 05, E7): el dominante como V de un tono MENOR. Misma ficha de dominante, pero con la frigia
// dominante por delante (es su escala en el ii–V–i menor) y la progresión menor en "dónde suele aparecer".
const CTX_MENOR = args.contexto === 'menor' && TIPO_ID === '7';
if (CTX_MENOR) {
  const fd = TIPO.escalas.find((e) => e.nombre === 'Frigia dominante');
  TIPO.escalas = [fd, ...TIPO.escalas.filter((e) => e !== fd)];
  TIPO.prog = (R, d) => `<b>${d(R, '5')}m7b5 → ${R}7 → ${d(R, '4')}m</b> (V del ii–V–i de ${d(R, '4')} menor) · <b>${R}7 · ${d(R, '4')}7 · ${d(R, '5')}7</b> (I7 del blues en ${R})`;
}
const pcR = pcDe(RAIZ);
const notas = TIPO.formula.map((iv) => deletrear(RAIZ, iv));
const AL_AIRE = [4, 9, 2, 7, 11, 4];   // 6ª → 1ª

// Arpegio en 5 formas: las de la librería de Alberto (sus dibujos de Neck Diagrams).
const lib = JSON.parse(fs.readFileSync(LIB, 'utf8'));
const zonas = lib.entries.filter((e) => e.chordName === ACORDE && e.notes).map((e) => {
  const fr = e.notes.map((n) => n.fret); return { forma: e.arpPos, min: Math.min(...fr), max: Math.max(...fr), notas: e.notes };
}).sort((a, b) => a.min - b.min);

// Formas del acorde colocadas en el mástil
const formas = Object.entries(TIPO.formas).map(([f, [cr, rel]]) => {
  let r = ((pcR - AL_AIRE[cr]) % 12 + 12) % 12;
  if (Math.min(...rel.filter((x) => x !== null)) + r < 0) r += 12;
  const tr = rel.map((x) => (x === null ? null : x + r));
  const ivs = tr.map((t, s) => { if (t === null) return null; const d = ((AL_AIRE[s] + t - pcR) % 12 + 12) % 12; return TIPO.formula.find((iv) => SEMI[iv] === d) || '?'; });
  if (ivs.includes('?')) throw new Error('Forma ' + f + ' con nota fuera del acorde');
  return { forma: f, trastes: tr, ivs };
}).sort((a, b) => Math.min(...a.trastes.filter((x) => x !== null)) - Math.min(...b.trastes.filter((x) => x !== null)));

// ── Todas las formas tocables del acorde (vídeo) ──
// No se escriben a mano: se buscan todas las digitaciones con como mucho 4 trastes de apertura y ≤ 4 dedos (cejilla
// cuenta como uno), que lleven tónica y notas guía (la 5ª puede faltar), y se clasifican en familias: acorde completo
// (cejilla/abierto con la tónica en el bajo), drop 2, drop 3 y shell (1-3-7). Lo que no encaja en una familia se descarta.
const MIDI_AIRE = [40, 45, 50, 55, 59, 64];
const tonoDe = (s, f) => { const d = ((AL_AIRE[s] + f - pcR) % 12 + 12) % 12; return TIPO.formula.find((iv) => SEMI[iv] === d); };
const NOMBRE_CUERDAS = (ss) => ss.map((s) => 6 - s).join('');
function digitaciones() {
  const res = [], vistas = new Set(), necesarias = ['1', ...TIPO.guia];
  const comprobar = (tr) => {
    const son = tr.map((f, s) => (f === null ? null : s)).filter((x) => x !== null);
    if (son.length < 3) return;
    const huecos = son[son.length - 1] - son[0] + 1 - son.length; if (huecos > 1) return;
    const ivs = tr.map((f, s) => (f === null ? null : tonoDe(s, f)));
    if (!necesarias.every((n) => ivs.includes(n))) return;
    const pis = son.map((s) => tr[s]).filter((f) => f > 0);
    if (pis.length && Math.max(...pis) - Math.min(...pis) > 3) return;
    const mn = pis.length ? Math.min(...pis) : 0, enMin = pis.filter((f) => f === mn).length;
    if ((enMin >= 2 ? pis.length - enMin + 1 : pis.length) > 4) return;
    const k = tr.join(','); if (vistas.has(k)) return; vistas.add(k);
    const alturas = son.map((s) => MIDI_AIRE[s] + tr[s]);
    if (alturas.some((a, i) => i && a <= alturas[i - 1])) return;
    const n = son.length, distintas = new Set(ivs.filter(Boolean)).size;
    let familia = null;
    if (TIPO.formula.length === 3) {   // triada: completos (5-6 cuerdas) y triadas cerradas en tres cuerdas seguidas
      if (n === 3 && distintas === 3 && huecos === 0 && alturas[2] - alturas[0] < 12) familia = 'Triada';
      else if (n >= 5 && son[son.length - 1] === 5 && huecos === 0 && ivs[son[0]] === '1') familia = mn === 0 || pis.length < n ? 'Abierto' : 'Cejilla';
    } else if (n === 3 && distintas === 3 && !ivs.includes('5') && ivs[son[0]] === '1' && son[0] <= 1 && son[2] <= 3) familia = 'Shell ' + son.map((x) => ivs[x]).join('-');
    else if (n === 4 && distintas === 4) {
      const [p1, p2, p3, p4] = alturas;
      if (huecos === 0 && p4 - p2 < 12 && p1 + 12 > p3 && p1 + 12 < p4) familia = 'Drop 2';
      else if (p4 - p2 < 12 && p1 + 12 > p2 && p1 + 12 < p3) familia = 'Drop 3';
    } else if (n >= 5 && son[son.length - 1] === 5 && huecos === 0 && ivs[son[0]] === '1') familia = mn === 0 || pis.length < n ? 'Abierto' : 'Cejilla';
    if (!familia) return;
    if (familia === 'Abierto' && tr.some((f) => f === 0) === false) familia = 'Cejilla';
    res.push({ trastes: tr, ivs, familia, cuerdas: NOMBRE_CUERDAS(son), bajo: ivs[son[0]], min: Math.min(...son.map((s) => tr[s])), max: Math.max(...son.map((s) => tr[s])) });
  };
  for (let b = 0; b <= 13; b++) {
    const op = []; for (let s = 0; s < 6; s++) { const o = [null]; if (b <= 1 && tonoDe(s, 0)) o.push(0); for (let f = Math.max(1, b); f <= b + 3; f++) if (tonoDe(s, f)) o.push(f); op.push(o); }
    const rec = (s, acc) => { if (s === 6) return comprobar(acc); for (const f of op[s]) rec(s + 1, [...acc, f]); };
    rec(0, []);
  }
  return res;
}
// Reparto por zonas CAGED: cada digitación va a la zona que la contiene (con un traste de margen) y está más centrada.
function porZona() {
  const todas = digitaciones(), out = {};
  zonas.forEach((z) => (out[z.forma] = []));
  todas.forEach((d) => {
    const cand = zonas.filter((z) => d.min >= z.min - 1 && d.max <= z.max + 1);
    if (!cand.length) return;
    const c = (d.min + d.max) / 2, z = cand.sort((a, b) => Math.abs((a.min + a.max) / 2 - c) - Math.abs((b.min + b.max) / 2 - c))[0];
    out[z.forma].push(d);
  });
  const ORDEN = ['Cejilla', 'Abierto', 'Drop 2', 'Drop 3', 'Triada', 'Shell'];
  const fam = (d) => (d.familia.startsWith('Shell') ? 'Shell' : d.familia);
  Object.keys(out).forEach((z) => {
    const l = out[z].sort((a, b) => ORDEN.indexOf(fam(a)) - ORDEN.indexOf(fam(b)) || b.cuerdas.localeCompare(a.cuerdas));
    const primeros = [], vistos = new Set(); l.forEach((d) => { if (!vistos.has(fam(d))) { vistos.add(fam(d)); primeros.push(d); } });
    out[z] = [...primeros, ...l.filter((d) => !primeros.includes(d))];
  });
  return { todas, out };
}

// ── dibujo ──
const C = { fondo: '#0d0d0d', panel: '#161616', borde: '#2a2a2a', texto: '#f2f2f2', suave: '#9a9a9a', nota: '#1f9aa0', raiz: '#c0392b', iv: '#ffd640', guia: '#e0a020' };
const ZC = { C: '#5b8def', A: '#3fb68b', G: '#c678dd', E: '#e5a445', D: '#e06c75' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const pill = (iv, n, guia) => `<div class="pill ${iv === '1' ? 'r' : ''}" data-iv="${iv}"><div class="piv">${iv}</div><div class="pn">${n}</div>${guia ? '<div class="pg">guía</div>' : ''}</div>`;

function mastil() {
  const X0 = 150, X1 = 1830, Y0 = 40, H = 210, NF = 15, fw = (X1 - X0) / NF, sh = H / 5;
  const fx = (f) => (f === 0 ? X0 - 42 : X0 + (f - 0.5) * fw), sy = (s) => Y0 + (5 - s) * sh;
  let g = '';
  // zonas CAGED
  // Zonas CAGED: solo el sombreado. Las barras "Forma C/A/G…" sobraban (Alberto 11-13: obvio para cualquiera que no
  // sea nivel 0). En vídeo el foco recorre las zonas: la activa se ilumina y el resto del mástil se apaga.
  zonas.forEach((z) => {
    const a = z.min === 0 ? X0 - 70 : X0 + (z.min - 1) * fw + 4, b = X0 + z.max * fw - 4;
    g += `<rect class="zona" data-z="${z.forma}" x="${a}" y="${Y0 - 22}" width="${b - a}" height="${H + 44}" rx="10" fill="${ZC[z.forma]}" opacity="0"/>`;
  });
  for (let f = 0; f <= NF; f++) g += `<line x1="${X0 + f * fw}" y1="${Y0}" x2="${X0 + f * fw}" y2="${Y0 + H}" stroke="${f === 0 ? '#ddd' : '#555'}" stroke-width="${f === 0 ? 7 : 2}"/>`;
  [3, 5, 7, 9, 15].forEach((f) => (g += `<circle cx="${X0 + (f - 0.5) * fw}" cy="${Y0 + H / 2}" r="7" fill="#333"/>`));
  g += `<circle cx="${X0 + 11.5 * fw}" cy="${Y0 + H * 0.3}" r="7" fill="#333"/><circle cx="${X0 + 11.5 * fw}" cy="${Y0 + H * 0.7}" r="7" fill="#333"/>`;
  for (let s = 0; s < 6; s++) g += `<line x1="${X0}" y1="${sy(s)}" x2="${X1}" y2="${sy(s)}" stroke="#bbb" stroke-width="${1 + (5 - s) * 0.45}"/>`;
  for (let f = 1; f <= NF; f++) g += `<text x="${fx(f)}" y="${Y0 + H + 42}" text-anchor="middle" font-size="15" fill="${C.suave}">${[3, 5, 7, 9, 12, 15].includes(f) ? f : ''}</text>`;
  // Notas de las escalas (solo vídeo): fantasma alrededor del arpegio; la característica con borde naranja.
  if (VIDEO) TIPO.escalas.forEach((e, ei) => {
    for (let s = 0; s < 6; s++) for (let f = 0; f <= NF; f++) {
      const d = ((AL_AIRE[s] + f - pcR) % 12 + 12) % 12, iv = e.ivs.find((x) => SEMI[x] === d);
      if (!iv || TIPO.formula.includes(iv)) continue;
      const car = iv === e.car;
      g += `<g class="gh" data-e="${ei}" data-f="${f}" opacity="0"><circle cx="${fx(f)}" cy="${sy(s)}" r="16" fill="#151515" stroke="${car ? C.guia : '#8a8a8a'}" stroke-width="${car ? 3 : 2}" stroke-dasharray="${car ? '' : '4 3'}"/><text x="${fx(f)}" y="${sy(s) + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="${car ? C.guia : '#bbb'}">${deletrear(RAIZ, iv)}</text></g>`;
    }
  });
  for (let s = 0; s < 6; s++) for (let f = 0; f <= NF; f++) {
    const d = ((AL_AIRE[s] + f - pcR) % 12 + 12) % 12, iv = TIPO.formula.find((x) => SEMI[x] === d); if (!iv) continue;
    const x = fx(f), y = sy(s), r = iv === '1';
    g += `<g class="nt" data-s="${s}" data-f="${f}" data-iv="${iv}">`;
    if (VIDEO) g += `<circle class="ring" cx="${x}" cy="${y}" r="27" fill="none" stroke="${C.iv}" stroke-width="4" opacity="0"/>`;
    g += `<circle class="${r ? 'raizc' : ''}" cx="${x}" cy="${y}" r="19" fill="${r ? C.raiz : C.nota}" stroke="#fff" stroke-width="${r ? 2.5 : 0}"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">${deletrear(RAIZ, iv)}</text>`;
    if (!r) g += `<circle cx="${x + 17}" cy="${y - 15}" r="10" fill="#141414" stroke="#555"/><text x="${x + 17}" y="${y - 11}" text-anchor="middle" font-size="11" font-weight="700" fill="${C.iv}">${iv}</text>`;
    g += '</g>';
  }
  return `<svg width="1880" height="${Y0 + H + 60}">${g}</svg>`;
}

// conNotas (Alberto 11-13, para el PDF): "lo suyo es que vengan las notas y el intervalo en un circulito", como en el
// mástil: la nota dentro del punto y el intervalo en una chapita arriba a la derecha (la tónica, en rojo, no la lleva).
// Las chapitas se pintan al final para que no las tape el punto de la cuerda de al lado. El vídeo sigue con intervalos.
// `ancho` (Alberto 11-14: "en el acorde grande del vídeo se superponen las notas"): separa más las cuerdas para que dos
// notas en el mismo traste de cuerdas vecinas no se pisen. Solo lo pide el diagrama grande del vídeo de formas.
function diagrama(fm, titulo, color, conNotas, ancho) {
  const fr = fm.trastes.filter((x) => x !== null), lo = Math.max(1, Math.min(...fr.filter((x) => x > 0), 99)), base = Math.min(...fr) === 0 ? 1 : lo;
  const W = ancho ? 200 : 150, X0 = 22, Y0 = 56, sw = (W - 2 * X0) / 5, fh = ancho ? 42 : 38, NF = 4;
  const aireCh = conNotas && fm.trastes.some((t, s) => t === 0 && fm.ivs[s] !== '1');   // con chapitas al aire, el título sube
  let g = `<text x="${W / 2}" y="${aireCh ? 17 : 22}" text-anchor="middle" font-size="${titulo ? 16 : 19}" font-weight="700" fill="${color || ZC[fm.forma]}">${titulo || 'Forma ' + fm.forma}</text>`;
  g += `<line x1="${X0}" y1="${Y0}" x2="${X0 + 5 * sw}" y2="${Y0}" stroke="#ddd" stroke-width="${base === 1 ? 6 : 2}"/>`;
  for (let i = 1; i <= NF; i++) g += `<line x1="${X0}" y1="${Y0 + i * fh}" x2="${X0 + 5 * sw}" y2="${Y0 + i * fh}" stroke="#555" stroke-width="2"/>`;
  for (let s = 0; s < 6; s++) g += `<line x1="${X0 + s * sw}" y1="${Y0}" x2="${X0 + s * sw}" y2="${Y0 + NF * fh}" stroke="#aaa" stroke-width="1.5"/>`;
  if (base > 1) g += `<text x="${X0 + 5 * sw + 18}" y="${Y0 + fh * 0.62}" font-size="15" fill="${C.suave}">${base}</text>`;
  let chapas = '';
  fm.trastes.forEach((t, s) => {
    const x = X0 + s * sw;
    if (t === null) return (g += `<text x="${x}" y="${Y0 - 9}" text-anchor="middle" font-size="16" fill="${C.suave}">×</text>`);
    const iv = fm.ivs[s], col = iv === '1' ? C.raiz : C.nota;
    if (t === 0) {
      // Alberto (11-14): "en el acorde grande no salen los intervalos en las cuerdas al aire" → misma chapita que las
      // notas pisadas, algo más pequeña para no pisar el título.
      if (conNotas && iv !== '1') chapas += `<circle cx="${x + 9}" cy="${Y0 - 25}" r="6.2" fill="#141414" stroke="#555"/><text x="${x + 9}" y="${Y0 - 22.4}" text-anchor="middle" font-size="${iv.length > 1 ? 6.8 : 7.8}" font-weight="700" fill="${C.iv}">${iv}</text>`;
      return (g += conNotas ? `<circle cx="${x}" cy="${Y0 - 15}" r="10" fill="none" stroke="${col}" stroke-width="2.5"/><text x="${x}" y="${Y0 - 11}" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">${deletrear(RAIZ, iv)}</text>`
        : `<circle cx="${x}" cy="${Y0 - 14}" r="9" fill="none" stroke="${col}" stroke-width="2.5"/>`);
    }
    const y = Y0 + (t - base + 0.5) * fh;
    g += `<circle cx="${x}" cy="${y}" r="13" fill="${col}"/><text x="${x}" y="${y + (conNotas ? 4.5 : 5)}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">${conNotas ? deletrear(RAIZ, iv) : iv}</text>`;
    if (conNotas && iv !== '1') chapas += `<circle cx="${x + 10}" cy="${y - 11}" r="7" fill="#141414" stroke="#555"/><text x="${x + 10}" y="${y - 8.2}" text-anchor="middle" font-size="${iv.length > 1 ? 7.5 : 8.5}" font-weight="700" fill="${C.iv}">${iv}</text>`;
  });
  g += chapas;
  return `<svg width="${W + 20}" height="${Y0 + NF * fh + 10}" viewBox="0 0 ${W + 20} ${Y0 + NF * fh + 10}">${g}</svg>`;
}

function reloj() {
  const R = 105, cx = 130, cy = 130; let g = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#333" stroke-width="2"/>`;
  const etq = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];
  const pts = [];
  etq.forEach((iv, i) => {
    const a = (i / 12) * 2 * Math.PI - Math.PI / 2, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a), on = TIPO.formula.includes(iv);
    if (on) pts.push([x, y]);
    g += on ? '' : `<circle cx="${x}" cy="${y}" r="5" fill="#444"/>`;
    g += `<text x="${cx + (R + 24) * Math.cos(a)}" y="${cy + (R + 24) * Math.sin(a) + 5}" text-anchor="middle" font-size="14" fill="${on ? C.iv : '#555'}" font-weight="${on ? 700 : 400}">${iv}</text>`;
  });
  g = `<polygon points="${pts.map((p) => p.join(',')).join(' ')}" fill="${C.nota}" opacity=".25" stroke="${C.nota}" stroke-width="2"/>` + g;
  TIPO.formula.forEach((iv) => {
    const i = SEMI[iv], a = (i / 12) * 2 * Math.PI - Math.PI / 2, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
    g += `<circle cx="${x}" cy="${y}" r="17" fill="${iv === '1' ? C.raiz : C.nota}"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">${deletrear(RAIZ, iv)}</text>`;
  });
  g += `<text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="13" fill="${C.suave}">semitonos</text><text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="15" fill="${C.texto}" font-weight="700">${TIPO.formula.map((iv) => SEMI[iv]).join(' · ')}</text>`;
  return `<svg width="260" height="260" style="overflow:visible">${g}</svg>`;
}

const filaEscala = (e) => {
  const casillas = [[], [], [], [], [], [], [], []];   // 1 2 3 4 (b5 blues) 5 6 7
  e.ivs.forEach((iv) => {
    const g = grado(iv); casillas[iv === 'b5' && e.ivs.includes('5') ? 4 : g < 4 ? g : g + 1].push(iv);
  });
  // Alberto (11-14): "hay un hueco raro en la escala" → ya no se reserva columna para la b5 de blues (dejaba un hueco
  // en todas las filas): la blue note va en una chapita montada entre la 4ª y la 5ª, solo en la fila que la tiene. Y
  // "que la tónica aparezca también al final, para que se vea la distancia de la 7ª a la tónica" → casilla 8.
  const blue = casillas[4].length ? `<em class="blue ${casillas[4][0] === e.car ? 'ec' : ''}">${deletrear(RAIZ, casillas[4][0])}<i>${casillas[4][0]}</i></em>` : '';
  const ns = casillas.map((c, k) => {
    if (k === 4) return '';
    if (!c.length) return `<span class="en hueco ${k === 4 ? 'estr' : ''}"></span>`;
    const iv = c[0], enAc = TIPO.formula.includes(iv), car = iv === e.car;
    return `<span class="en ${k === 4 ? 'estr' : ''} ${enAc ? (iv === '1' ? 'er' : 'ea') : ''} ${car ? 'ec' : ''}">${deletrear(RAIZ, iv)}<i>${iv}</i>${k === 3 ? blue : ''}</span>`;
  }).join('') + `<span class="en er">${RAIZ}<i>1</i></span>`;
  const madre = e.grado !== undefined ? TONOS_MAYORES[(pcR - [0, 2, 4, 5, 7, 9, 11][e.grado] + 12) % 12] : null;
  const fun = madre ? `<b>${ROMANOS[e.grado]}</b> de ${madre} mayor` : '';
  return `<div class="esc" data-e="${TIPO.escalas.indexOf(e)}"><div><div class="enom">${RAIZ} ${e.nombre}</div><div class="efun">${fun || '&nbsp;'}</div></div><div class="ens">${ns}</div><div class="ecar"><b>${e.carTxt || ''}</b><span>${e.uso}</span></div></div>`;
};

const triadas = TIPO.triadas.map((t) => { const r = deletrear(RAIZ, t.desde); return `<div class="tri"><b>${r}${t.tipo}</b> ${t.ivs.map((iv) => deletrear(RAIZ, iv)).join(' ')}<span>${t.ivs.join(' ')}</span></div>`; }).join('');
const eq = TIPO.equivalente ? `${deletrear(RAIZ, TIPO.equivalente.desde)}${TIPO.equivalente.sufijo}` : '';
const madreII = TONOS_MAYORES[(pcR - 2 + 12) % 12];
const V = deletrear(madreII, '5'), I = madreII;

// --listar: vuelca todas las digitaciones encontradas (para comprobarlas contra un diccionario) y sale.
if (args.listar) {
  digitaciones().forEach((d) => console.log(d.familia.padEnd(14), d.trastes.map((t) => (t === null ? 'x' : t)).join('-').padEnd(18), 'cuerdas', d.cuerdas, 'bajo', d.bajo));
  process.exit(0);
}
// Panel de formas en vídeo: un grupo por zona con sus digitaciones (hasta 4 a la vista), la activa resaltada.
let REPARTO = null, NPAG = 1;
function panelVideo() {
  REPARTO = porZona();
  // Páginas de 4 formas recorriendo el mástil de grave a agudo (zona a zona); cambian cada 4 compases.
  // Las shell (3 notas, jazz) solo con --shells: "lo menos para todos los públicos" (Alberto 11-13).
  const lista = [];
  zonas.forEach((z) => { let completa = false; REPARTO.out[z.forma].forEach((d) => {
    if (!args.shells && d.familia.startsWith('Shell')) return;
    if (d.familia === 'Cejilla' || d.familia === 'Abierto') { if (completa) return; completa = true; }
    lista.push([z.forma, d]); }); });
  const pags = []; for (let i = 0; i < lista.length; i += 4) pags.push(lista.slice(i, i + 4));
  NPAG = pags.length;
  return pags.map((pg, pi) => `<div class="vzg" data-z="${pi}" style="position:absolute;left:60px;top:672px;display:flex;gap:6px;opacity:0">${
    pg.map(([zf, d], i) => `<div class="vd" data-i="${i}">${diagrama(d, d.familia, d.familia.startsWith('Shell') ? '#e8e8e8' : d.familia.startsWith('Drop') ? C.iv : ZC[zf])}</div>`).join('')}</div>`).join('');
}
function scriptVideo() {
  const BPM = Number(args.bpm || 95), compas = (60 / BPM) * 4, N = Number(args.compases);
  // Guion: cada escala dura --bloque compases (por defecto 24 ≈ 1 min a 95: "cada modo al menos un minuto", Alberto
  // 11-13); las formas van por páginas de 4, una página cada 4 compases.
  const BLOQUE = Number(args.bloque || 24);
  return `<script>
const COMPAS=${compas}, BLOQUE=${BLOQUE}, NPAG=${NPAG}, NESC=${TIPO.escalas.length}, ESC=${JSON.stringify(TIPO.escalas.map((e) => RAIZ + ' ' + e.nombre))};
const $$=(q)=>[...document.querySelectorAll(q)], FADE=0.45;
const FRASES=Math.ceil(${N}/4);   // cambios siempre en el 1 de una frase de 4 compases, repartidos por igual
const OBJ=${JSON.stringify(TIPO.formula)}, OBJN=${JSON.stringify(TIPO.formula.map((iv) => deletrear(RAIZ, iv)))};
function estado(t){ const c=Math.max(0,Math.floor(t/COMPAS)); return {o:OBJ[Math.floor(c/8)%OBJ.length], z:String(Math.min(NPAG-1,Math.floor(Math.floor(c/4)*NPAG/FRASES))), e:Math.floor(c/BLOQUE)%NESC, v:0, c}; }
function vals(st){
  const v=new Map();
  $$('.nt').forEach((n,i)=>v.set('nt'+i, 1));
  $$('.zona').forEach((n,i)=>v.set('zo'+i, 0));
  $$('.gh').forEach((n,i)=>v.set('gh'+i, +n.dataset.e===st.e?1:0));
  $$('.vzg').forEach((n,i)=>v.set('vz'+i, n.dataset.z===st.z?1:0));
  const act=$$('.vzg').find(n=>n.dataset.z===st.z), d=act&&act.querySelector('.vd[data-i="'+st.v+'"]'), notas=new Set();
  $$('.vd').forEach((n,i)=>v.set('vd'+i, n.parentNode===act ? 1 : 0));
  $$('.nt').forEach((n,i)=>v.set('ri'+i, 0));
  $$('.pill').forEach((n,i)=>v.set('pi'+i, 0));
  $$('.esc').forEach((n,i)=>v.set('es'+i, st.e<0?0.55:(+n.dataset.e===st.e?1:0.3)));
  return v; }
let cache={};
window.setT=function(t){
  const st=estado(t), k=st.z+'|'+st.e+'|'+st.v;
  // instante del último cambio de estado (para el fundido)
  let t0=Math.floor(t/COMPAS)*COMPAS; if(t<COMPAS) t0=0;
  const prev=estado(t0-0.001), cur=vals(st), old=t0>0?vals(prev):cur, a=Math.max(0,Math.min(1,(t-t0)/FADE)), m=(x,y)=>x+(y-x)*a;
  const set=(sel,pre,fn)=>$$(sel).forEach((n,i)=>fn(n,m(old.get(pre+i),cur.get(pre+i))));
  set('.nt','nt',(n,o)=>n.setAttribute('opacity',o.toFixed(3)));
  set('.zona','zo',(n,o)=>n.setAttribute('opacity',o.toFixed(3)));
  set('.gh','gh',(n,o)=>n.setAttribute('opacity',o.toFixed(3)));
  set('.vzg','vz',(n,o)=>n.style.opacity=o.toFixed(3));
  set('.vd','vd',(n,o)=>n.style.opacity=o.toFixed(3));
  set('.nt','ri',(n,o)=>n.querySelector('.ring').setAttribute('opacity',o.toFixed(3)));
  set('.esc','es',(n,o)=>n.style.opacity=o.toFixed(3));
  set('.pill','pi',(n,o)=>n.style.boxShadow='0 0 0 '+(4*o).toFixed(1)+'px ${C.iv}');
  // pulso suave de la tónica en el 1 de cada compás
  const tm=((t%COMPAS)+COMPAS)%COMPAS, ph=tm/COMPAS, p=0;   // sin pulso de la tónica: mástil fijo
  $$('.raizc').forEach(n=>n.setAttribute('r',(19+4*p).toFixed(2)));
  document.getElementById('zn').textContent=st.e>=0?'improvisa con: '+ESC[st.e]:'';
  const beat=Math.floor(tm/(COMPAS/4)); $$('.bt').forEach((n,i)=>n.style.opacity=i===beat?1:0.25);
  document.getElementById('cc').textContent=t<0?'':st.c+1;
};
</script><div style="position:absolute;right:30px;top:92px;width:61px;text-align:center"><div style="display:flex;gap:7px">${[0, 1, 2, 3].map(() => '<span class="bt" style="width:10px;height:10px;border-radius:5px;background:#ddd;display:inline-block"></span>').join('')}</div><div id="cc" style="font-size:14px;color:#888;margin-top:4px"></div></div>`;
}

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0} body{width:1920px;height:1080px;background:${C.fondo};color:${C.texto};font-family:Helvetica,Arial,sans-serif;overflow:hidden;position:relative}
svg text{font-family:Helvetica,Arial,sans-serif}
.h{position:absolute;left:60px;top:40px}
.nom{font-size:128px;font-weight:800;letter-spacing:-2px;line-height:1}
.sub{font-size:26px;color:${C.suave};margin-top:8px}
.car{font-size:19px;color:#cfcfcf;margin-top:14px;max-width:640px;line-height:1.35}
.pills{position:absolute;left:740px;top:58px;display:flex;gap:14px}
.pill{width:104px;height:120px;border-radius:16px;background:${C.nota};display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative}
.pill.r{background:${C.raiz}} .piv{font-size:22px;color:${C.iv};font-weight:700} .pn{font-size:46px;font-weight:800}
.pg{position:absolute;bottom:-26px;font-size:14px;color:${C.guia};font-weight:700;text-transform:uppercase;letter-spacing:1px}
.reloj{position:absolute;left:1240px;top:22px}
.lado{position:absolute;left:1560px;top:46px;width:320px}
.k{font-size:13px;text-transform:uppercase;letter-spacing:1.5px;color:${C.suave};margin-bottom:8px;margin-top:14px}
.tri{font-size:21px;margin-bottom:6px} .tri b{display:inline-block;min-width:58px} .tri span{color:${C.iv};font-size:15px;margin-left:10px}
.eq{font-size:21px} .eq b{color:${C.iv}}
.mastil{position:absolute;left:20px;top:300px}
.tit{position:absolute;font-size:15px;text-transform:uppercase;letter-spacing:2px;color:${C.suave}}
.formas{position:absolute;left:60px;top:700px;display:flex;gap:6px}
.escs{position:absolute;left:960px;top:712px;width:930px}
.esc{display:grid;grid-template-columns:240px 450px 1fr;align-items:center;gap:10px;padding:5px 0;border-bottom:1px solid ${C.borde}}
.enom{font-size:20px;font-weight:700} .ens{display:flex;gap:6px}
.en.hueco{background:transparent;border:1px dashed #333} .en.hueco.estr{border:none} .en.estr{width:30px;font-size:14px}
.en .blue{position:absolute;right:-21px;top:-7px;width:36px;height:30px;border-radius:7px;background:#2b2b2b;border:1px solid #666;color:#bbb;font-style:normal;font-size:13px;line-height:1;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:2} .en .blue i{font-size:9px} .en .blue.ec{border:2px solid ${C.guia};color:${C.guia}}
.en{width:50px;height:42px;border-radius:8px;background:#222;color:#888;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:17px;font-weight:700;position:relative}
.en i{font-style:normal;font-size:11px;color:#777;font-weight:400}
.ea{background:${C.nota};color:#fff} .ea i{color:${C.iv}} .er{background:${C.raiz};color:#fff} .er i{color:#ffd9d4}
.ec{outline:2px solid ${C.guia};outline-offset:2px;color:${C.guia}}
.efun{font-size:15px;color:${C.suave};margin-top:3px} .efun b{color:${C.texto}}
.ecar{font-size:14px;line-height:1.3} .ecar b{color:${C.guia};display:block} .ecar span{color:${C.suave};font-style:italic}
.ten{position:absolute;left:60px;top:948px;width:900px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-size:16px}
.ten .t{padding:5px 11px;border-radius:20px;background:#1e1e1e;border:1px solid #333} .ten .t b{color:${C.iv};margin-right:6px}
.prog{position:absolute;left:60px;top:1015px;font-size:18px;color:${C.suave}} .prog b{color:${C.texto}}
.vdl{font-size:13px;color:#999;text-align:center;margin-top:-4px}
.marca{position:absolute;${VIDEO ? 'right:30px;top:16px;width:61px;height:61px' : 'right:34px;bottom:22px;width:62px;height:62px'};filter:drop-shadow(0 0 1.5px rgba(255,255,255,.85)) drop-shadow(0 0 1px rgba(255,255,255,.85))}
</style></head><body>
<div class="h"><div class="nom">${esc(ACORDE)}</div><div class="sub">${RAIZ} ${TIPO.nombre} · ${TIPO.formula.join(' – ')}</div><div class="car">${TIPO.caracter}</div></div>
<div class="pills">${TIPO.formula.map((iv, i) => pill(iv, notas[i], TIPO.guia.includes(iv))).join('')}</div>
<div class="reloj">${reloj()}</div>
<div class="lado"><div class="k" style="margin-top:0">Triadas dentro</div>${triadas}<div class="k">${(TIPO.equivalente && TIPO.equivalente.titulo) || 'Mismo sonido que'}</div><div class="eq"><b>${eq}</b> · ${TIPO.equivalente ? TIPO.equivalente.nota : ''}</div>
<div class="k">Notas guía</div><div class="eq">${TIPO.guia.map((iv) => `<b>${deletrear(RAIZ, iv)}</b> (${iv})`).join('  ')}</div></div>
<div class="tit" style="left:60px;top:282px">El arpegio en todo el mástil · 5 formas CAGED</div>
<div class="mastil">${mastil()}</div>
<div class="tit" style="left:60px;top:${VIDEO ? 646 : 676}px">Formas del acorde</div>
${VIDEO ? panelVideo() : `<div class="formas">${formas.map((f) => diagrama(f, undefined, undefined, true)).join('')}</div>`}
<div class="tit" style="left:960px;top:688px">Escalas para improvisar · <span style="color:${C.guia}">□ nota característica</span>${VIDEO ? ' · <span id="zn" style="color:#fff"></span>' : ''}</div>
<div class="escs">${TIPO.escalas.map(filaEscala).join('')}</div>
<div class="ten"><span class="tit" style="position:static">Tensiones</span>${TIPO.tensiones.map(([iv, t]) => `<span class="t"><b>${iv}</b>${deletrear(RAIZ, iv)} · ${t}</span>`).join('')}</div>
<div class="prog">Dónde suele aparecer: ${TIPO.prog ? TIPO.prog(RAIZ, deletrear) : `<b>${ACORDE} → ${V}7 → ${I}maj7</b> (ii–V–I de ${I}) · <b>${deletrear(RAIZ, 'b3')}maj7 → ${ACORDE}</b> (I–vi de ${deletrear(RAIZ, 'b3')})`}</div>
<img class="marca" src="file://${os.homedir()}/guitar-visualizer-assets/logo/logo_pua_alfa.png">
${VIDEO ? scriptVideo() : ''}
</body></html>`;

// ── PDF en A4 apaisado y fondo claro (Alberto 11-13: "tamaño folio… la idea es que se pueda imprimir para estudiar").
// La ficha está dibujada para pantalla (1920 × 1080, fondo negro). Para el papel no se redibuja nada: se invierte la
// luminosidad de cada color del HTML (negro ↔ blanco, grises al revés; el tono y la saturación se conservan, así el
// turquesa sigue siendo turquesa y la tónica roja) y cada página pasa a 1920 × 1354 px, que a escala 0,5846 es un A4.
// Sigue siendo vectorial (un filtro CSS de inversión lo habría convertido en imagen). Solo con --a4 1: Alberto quiere las
// dos versiones (oscura para pantalla, clara para imprimir) pero el formato aún se va a ajustar; sin la opción, el PDF de siempre.
const A4_ESCALA = (297 / 25.4 * 96) / 1920, A4_ALTO = 1354;
function temaClaro(h) {
  const inv = (r, g, b) => {
    r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let hh = 0, l = (mx + mn) / 2;
    const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    if (d) hh = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    l = 1 - l; if (l > 0.93) l = 1;                       // el fondo casi negro pasa a blanco puro: no gasta tinta
    if (sat > 0.3 && l > 0.6) l = 0.6;                    // los colores no se lavan (el amarillo sobre blanco no se leería)
    const c = (1 - Math.abs(2 * l - 1)) * sat, x = c * (1 - Math.abs(hh % 2 - 1)), m0 = l - c / 2;
    const [R, G, B] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(hh) % 6];
    return '#' + [R, G, B].map((v) => Math.round((v + m0) * 255).toString(16).padStart(2, '0')).join('');
  };
  // Solo colores: un # pegado a una letra es un sostenido (F#, G#…), y "#11", "#4", "#9" no tienen 3 ni 6 cifras.
  return h.replace(/(?<![A-Za-z0-9])#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z])/g, (_, x) => {
    if (x.length === 3) x = [...x].map((ch) => ch + ch).join('');
    return inv(parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16));
  }).replace(/rgba\(255,255,255,/g, 'rgba(0,0,0,');
}

(async () => {
  const outHtml = args.html || path.join(os.tmpdir(), `ficha_${ACORDE}.html`);
  // --formas 1 (con --compases…): vídeo "todas las formas del acorde"; --diccionario <pdf>: su PDF vertical en folio.
  const FL = (args.formas || args.diccionario) ? require('./lib/_proto-ficha-formas.js')({ ACORDE, RAIZ, TIPO, TIPO_ID, C, SEMI, deletrear, digitaciones, diagrama, AL_AIRE, pcR, args,
    LOGO: 'file://' + os.homedir() + '/guitar-visualizer-assets/logo/logo_pua_alfa.png' }) : null;
  fs.writeFileSync(outHtml, args.formas ? FL.htmlVideo() : html);
  const { chromium } = require('playwright');
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('file://' + path.resolve(outHtml));
  const out = args.out || `ficha_${ACORDE}.${VIDEO ? 'mp4' : 'png'}`;
  if (args.diccionario) {   // folio vertical y fondo claro, para imprimir (Alberto 11-13); --oscuro 1 lo deja como en pantalla
    const d = FL.htmlDiccionario(), hd = path.join(path.dirname(outHtml), 'dicc_' + ACORDE + '.html');
    fs.writeFileSync(hd, args.oscuro ? d.html : temaClaro(d.html));
    await p.setViewportSize({ width: d.ancho, height: d.alto }); await p.goto('file://' + path.resolve(hd));
    await p.pdf({ path: args.diccionario, width: '210mm', height: '297mm', scale: (210 / 25.4 * 96) / d.ancho, printBackground: true });
    if (args['doc-png']) for (let i = 0; i < d.paginas; i++) { await p.evaluate((y) => window.scrollTo(0, y), i * (d.alto - 4)); await p.screenshot({ path: args['doc-png'] + '_' + (i + 1) + '.png' }); }
    await b.close(); return console.log('✓ diccionario', args.diccionario, '·', d.paginas, 'páginas ·', FL.GRUPOS.reduce((s, g) => s + g.items.length, 0), 'formas');
  }
  if (args.formas) console.log('  formas del vídeo:', FL.LISTA.length, '·', FL.LISTA.map((x) => x.d.trastes.map((t) => (t === null ? 'x' : t)).join('-')).join(' | '));
  if (args.foto !== undefined) { await p.evaluate((t) => window.setT(t), Number(args.foto)); await p.screenshot({ path: out }); await b.close(); return console.log('✓ foto', out); }
  if (!VIDEO) {
    await p.screenshot({ path: out });
    if (args.pdf) {
      // PDF descargable: página 1 = la ficha; luego teoría, todas las formas y escalas explicadas (lib/_proto-ficha-doc.js).
      const tmp1 = args.pdf + '.p1.pdf', tmp2 = args.pdf + '.resto.pdf';
      const A4 = !!args.a4, PAPEL = A4 ? { width: '297mm', height: '210mm', scale: A4_ESCALA, printBackground: true } : { width: '1920px', height: '1080px', printBackground: true };
      if (A4) {   // la ficha, centrada en la altura del A4
        const h1 = path.join(path.dirname(outHtml), 'ficha_A4_' + ACORDE + '.html');
        fs.writeFileSync(h1, temaClaro(html).replace('</style>', `html{background:#fff} body{margin-top:${Math.round((A4_ALTO - 1080) / 2)}px}</style>`));
        await p.goto('file://' + path.resolve(h1));
      }
      await p.pdf({ path: tmp1, ...PAPEL, pageRanges: '1' });
      const doc = require('./lib/_proto-ficha-doc.js')({ ACORDE, RAIZ, TIPO, TIPO_ID, NUM: args.num, CTX_MENOR, C, SEMI, deletrear, grado, digitaciones, diagrama, AL_AIRE, pcR, TONOS_MAYORES,
        LOGO: 'file://' + os.homedir() + '/guitar-visualizer-assets/logo/logo_pua_alfa.png' });
      const hd = path.join(path.dirname(outHtml), 'doc_' + ACORDE + '.html');
      const hdoc = `<!doctype html><html><head><meta charset="utf-8"><style>${doc.css}</style></head><body>${doc.portada}${doc.cuerpo}</body></html>`;
      // A4: páginas más altas (el contenido se queda arriba y sobra sitio abajo para apuntar) y más margen para la impresora.
      fs.writeFileSync(hd, A4 ? temaClaro(hdoc).replace('@page{size:1920px 1080px;margin:0}', '@page{margin:0}').replace('</style>', `.pag{height:${A4_ALTO}px;padding:76px 80px 60px} .logo{bottom:44px;right:60px}</style>`) : hdoc);
      await p.goto('file://' + path.resolve(hd));
      const tmp0 = args.pdf + '.p0.pdf';
      await p.pdf({ path: tmp0, ...PAPEL, pageRanges: '1' });
      await p.pdf({ path: tmp2, ...PAPEL, pageRanges: '2-' });
      if (args['doc-png']) for (let i = 0; i < 10; i++) { await p.evaluate((y) => window.scrollTo(0, y), i * (A4 ? A4_ALTO : 1080)); await p.screenshot({ path: args['doc-png'] + '_' + (i + 2) + '.png' }); }
      const { execFileSync } = require('child_process');
      execFileSync('swift', [path.join(__dirname, 'lib', 'unir-pdf.swift'), args.pdf, tmp0, tmp1, tmp2]);
      [tmp0, tmp1, tmp2].forEach((f) => fs.unlinkSync(f));
      console.log('✓ PDF', args.pdf);
    }
    await b.close();
  }
  else {
    const { spawn } = require('child_process');
    const BPM = Number(args.bpm || 95), ENT = Number(args.entrada || 0), dur = (60 / BPM) * 4 * Number(args.compases) + ENT, FPS = 30, nfr = Math.ceil(dur * FPS);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-ss', String(args.inicio || 0), '-t', String(dur), '-i', args.audio,
      '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = 0; i < nfr; i++) {
      await p.evaluate((t) => window.setT(t), i / FPS - ENT);
      const buf = await p.screenshot({ type: 'jpeg', quality: 92 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close();
  }
  if (REPARTO) console.log('  páginas de formas:', NPAG, '· ~compases por página:', (Number(args.compases) / NPAG).toFixed(1));
  if (REPARTO) Object.entries(REPARTO.out).forEach(([z, l]) => console.log('  zona', z, l.length, 'formas:', l.slice(0, 4).map((d) => d.familia + ' ' + d.trastes.map((t) => (t === null ? 'x' : t)).join('-')).join(' | ')));
  console.log('✓', out, '· formas del acorde:', formas.map((f) => f.forma + ' ' + f.trastes.map((t) => (t === null ? 'x' : t)).join('-')).join(' | '));
})();
