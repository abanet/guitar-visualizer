#!/usr/bin/env node
// Prototipo 11-13/14: PDF "bonus" de la colección de fichas de acorde. Después de tres fichas de acordes sueltos
// (Am7, D7, Gmaj7), el bonus los junta en su progresión: el ii–V–I en G. Decisiones de Alberto (11-13): de momento
// solo PDF, y para el vídeo se manda a la lista "Arpegios sobre el ii-V-I", que ya existe; "hazlo lo mejor que puedas".
//
// Qué aporta respecto a las fichas: lo que pasa ENTRE los acordes. Las notas guía enlazadas, una sola escala para los
// tres, las formas más cercanas para acompañar sin saltos y frases que cruzan la progresión.
// Todo lo que es dato se calcula (notas, intervalos, digitaciones drop 2, enlaces de voces) y las frases en tablatura
// se comprueban por código: si una nota se sale de la escala o un compás no cuadra, no se genera el PDF.
//
// Las utilidades de teoría están copiadas de _proto-ficha-acorde.js, que hoy es un script y no un módulo; cuando el
// formato deje de ser prototipo conviene sacarlas a scripts/lib/ y compartirlas.
// Uso: node scripts/_proto-ficha-bonus.js [--out bonus.pdf] [--png carpeta]
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const args = {}; process.argv.slice(2).forEach((a, i, v) => { if (a.startsWith('--')) args[a.slice(2)] = v[i + 1]; });

// ── teoría ──
const LETRAS = 'CDEFGAB', NAT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SEMI = { '1': 0, 'b2': 1, '2': 2, 'b3': 3, '3': 4, '4': 5, '#4': 6, 'b5': 6, '5': 7, 'b6': 8, '6': 9, 'b7': 10, '7': 11 };
const grado = (iv) => ((parseInt(iv.replace(/[b#]/g, ''), 10) - 1) % 7);
const pcDe = (n) => (NAT[n[0]] + [...n.slice(1)].reduce((s, c) => s + (c === '#' ? 1 : -1), 0) + 12) % 12;
const deletrear = (raiz, iv) => {
  const L = LETRAS[(LETRAS.indexOf(raiz[0]) + grado(iv)) % 7];
  let acc = ((pcDe(raiz) + SEMI[iv] - NAT[L]) % 12 + 12) % 12; if (acc > 6) acc -= 12;
  return L + (acc > 0 ? '#'.repeat(acc) : 'b'.repeat(-acc));
};
// Intervalo de una nota respecto a una tónica, con su número según la letra (C sobre A = b3, no #2).
const ivDe = (raiz, nota) => {
  const d = (LETRAS.indexOf(nota[0]) - LETRAS.indexOf(raiz[0]) + 7) % 7;
  let dif = ((pcDe(nota) - pcDe(raiz) + 12) % 12) - [0, 2, 4, 5, 7, 9, 11][d]; if (dif > 6) dif -= 12; if (dif < -6) dif += 12;
  return (dif < 0 ? 'b'.repeat(-dif) : '#'.repeat(dif)) + (d + 1);
};
const AL_AIRE = [4, 9, 2, 7, 11, 4], MIDI_AIRE = [40, 45, 50, 55, 59, 64];   // 6ª → 1ª

// ── la progresión ──
// --arco 2: el bonus del segundo arco, el ii–V–i menor en Am (Bm7b5 → E7 → Am). Mismo documento, con su escala (A menor
// armónica), su posición, sus frases y sus textos; lo del arco 1 no cambia (comprobado comparando el HTML).
const A2 = args.arco === '2';
const TONO = A2 ? 'A' : 'G';
const ESCALA = (A2 ? ['1', '2', 'b3', '4', '5', 'b6', '7'] : ['1', '2', '3', '4', '5', '6', '7']).map((iv) => deletrear(TONO, iv));   // G A B C D E F#
const nombrePc = (pc) => ESCALA.find((n) => pcDe(n) === pc);
const AC = (A2 ? [
  { r: 'B', t: 'm7b5', f: ['1', 'b3', 'b5', 'b7'], g: ['b3', 'b7'], fun: 'ii', rol: 'Prepara', rolTxt: 'Subdominante menor: oscuro, con ganas de moverse.', modo: 'locria ♮6', evita: 'b2', ficha: '04' },
  { r: 'E', t: '7', f: ['1', '3', '5', 'b7'], g: ['3', 'b7'], fun: 'V', rol: 'Tensa', rolTxt: 'Dominante: su tritono (G#–D) pide resolver.', modo: 'frigia dominante', evita: '4', ficha: '05' },
  // El Am es una triada: no tiene 7ª. Sus notas de llegada son la b3 y la tónica (adonde resuelven las guías del E7).
  { r: 'A', t: 'm', f: ['1', 'b3', '5'], g: ['b3', '1'], fun: 'i', rol: 'Reposa', rolTxt: 'Tónica menor: la llegada. Todo descansa.', modo: 'menor armónica', evita: 'b6', ficha: '06' },
] : [
  { r: 'A', t: 'm7', f: ['1', 'b3', '5', 'b7'], g: ['b3', 'b7'], fun: 'ii', rol: 'Prepara', rolTxt: 'Subdominante: saca la música de casa y la pone en movimiento.', modo: 'dórica', evita: null, ficha: '01' },
  { r: 'D', t: '7', f: ['1', '3', '5', 'b7'], g: ['3', 'b7'], fun: 'V', rol: 'Tensa', rolTxt: 'Dominante: su tritono (F#–C) pide resolver.', modo: 'mixolidia', evita: '4', ficha: '02' },
  { r: 'G', t: 'maj7', f: ['1', '3', '5', '7'], g: ['3', '7'], fun: 'I', rol: 'Reposa', rolTxt: 'Tónica: la llegada. Todo descansa.', modo: 'jónica', evita: '4', ficha: '03' },
]).map((a) => ({ ...a, nom: a.r + a.t, notas: a.f.map((iv) => deletrear(a.r, iv)), pcs: a.f.map((iv) => (pcDe(a.r) + SEMI[iv]) % 12) }));
const ivEn = (a, pc) => a.f.find((iv) => (pcDe(a.r) + SEMI[iv]) % 12 === pc);
// Arco 1: la lista "Arpegios sobre el ii-V-I". Para el ii–V–i menor aún no hay lista en el canal: se manda al canal.
const LISTA = A2 ? 'https://www.youtube.com/@banetmasa' : 'https://www.youtube.com/playlist?list=PLTaxoWxA4Lzc', LISTA_NOM = A2 ? 'El canal BanetMasa' : 'Arpegios sobre el ii-V-I';
const EVITA_TXT = { '4': '4ª', b2: 'b2', b6: 'b6' };
const QUE = "<b>¿Qué son las notas guía?</b> La 3ª y la 7ª de cada acorde. La 3ª dice si es mayor o menor y la 7ª, qué clase de séptima lleva: son las dos notas que lo distinguen de los demás (la tónica y la 5ª son las mismas en Am7, A7 y Amaj7, y la tónica ya la toca el bajo). Se llaman «guía» porque al cambiar de acorde casi no se mueven y llevan el oído por la armonía: ";
const TX = A2 ? {
  tit: 'ii–V–i en Am', arco: 'Bonus · Progresión 2', grande: 'ii–V–i', sub: 'en A menor', escala: 'A menor armónica', base: 'una base de ii–V–i en Am',
  intro1: 'Ya conoces los tres acordes por separado (fichas 04, 05 y 06). Juntos forman el ii–V–i menor: la misma historia del ii–V–I contada en tono menor, y la cadencia de media música latina, del bolero al flamenco. Cada uno tiene un papel.',
  salen: 'Los tres salen de las notas de <b>A menor armónica</b>: la menor natural con la 7ª subida (G → G#). Esa nota es la 3ª del E7: sin ella el V sería un Em7 y no tendría fuerza para volver a casa.',
  lbn: 'A menor armónica: en turquesa, las tónicas de los tres acordes',
  funciona: 'Las tónicas bajan de quinta en quinta (B → E → A), el movimiento de bajo más fuerte que hay. El E7 lleva dentro un <b>tritono</b> (G#–D) que se deshace al llegar al Am: G# sube a A y D baja a C. Y hay un hilo más: la b5 del Bm7b5 (F) se queda como b9 del E7 y luego baja a E, la 5ª del Am.',
  ley: 'de paso',
  papel: '<b>D</b> es la b3 de Bm7b5, la b7 de E7 y la 4ª de Am',
  intro2: QUE + 'en el ii–V–i menor, una voz se queda quieta y luego baja un tono (D → D → C) y la otra baja medio tono y vuelve a subir (A → G# → A). El Am, como triada, recibe esas dos voces en su b3 y en su tónica.',
  modos: '<b>Entonces, ¿qué son la locria ♮6 y la frigia dominante?</b> Son nombres para estas mismas siete notas. El nombre cambia según la nota que hace de centro: mientras suena el Bm7b5 el centro es B y se llama B locria ♮6; mientras suena el E7 el centro es E y se llama E frigia dominante. No son escalas nuevas que aprender: tocas las mismas notas y cambias las <b>notas en las que te apoyas</b>.',
  color: '<b>¿Y la 7ª del Am?</b> El i va como triada porque en menor la 7ª hay que elegirla. La que deja el E7 es G#, y sobre el Am suena tensa: sería un Am(maj7). Con G (Am7) descansa más, pero cambia la escala: al llegar, A menor natural o pentatónica menor (ficha 06). Con F# (Am6), el reposo del jazz. Empieza por la triada, que resuelve siempre, y luego prueba las tres.',
  paso3: `Lo mismo con la otra nota de llegada: A → D → A (la 7ª del Bm7b5 y del E7, y la tónica del Am).`,
  intro4: 'Para acompañar sin saltos: desde cada inversión del Bm7b5, la forma más cercana del E7 y del Am. El Bm7b5 y el E7 van en drop 2; el Am, como triada en tres de esas mismas cuerdas. Con borde dorado, las notas de llegada.',
  vid: 'Todavía no hay en el canal una lista del ii–V–i menor. Mientras llega, sirve cualquier base de ii–V–i en Am; y para cada acorde por separado, los vídeos de las fichas 04, 05 y 06.',
} : {
  tit: 'ii–V–I en G', arco: 'Bonus · Progresión 1', grande: 'ii–V–I', sub: 'en G mayor', escala: 'G mayor', base: 'un vídeo de la lista',
};

// ── estilo (el de las fichas) ──
const C = { fondo: '#0d0d0d', panel: '#161616', borde: '#2a2a2a', texto: '#f2f2f2', suave: '#9a9a9a', nota: '#1f9aa0', raiz: '#c0392b', iv: '#ffd640', guia: '#e0a020' };
const LOGO = 'file://' + os.homedir() + '/guitar-visualizer-assets/logo/logo_pua_alfa.png';
const cab = (t, n) => `<div class="cab"><div class="ct"><b>${TX.tit}</b> · ${t}</div><div class="cn">${n}</div></div>`;
const pie = `<img class="logo" src="${LOGO}">`;

// Diagrama de acorde: nota dentro del punto e intervalo en una chapita (como en los PDF de las fichas).
// d = { trastes: [6ª→1ª, null = no suena], a: acorde }. Las notas guía llevan aro dorado.
// `ancho`: cuerdas más separadas para que no se pisen dos notas vecinas en el mismo traste (vídeo de formas cercanas).
function diagrama(d, titulo, sub, ancho) {
  const fr = d.trastes.filter((x) => x !== null), base = Math.min(...fr) === 0 ? 1 : Math.min(...fr);
  const W = ancho ? 200 : 150, X0 = 22, Y0 = 56, sw = (W - 2 * X0) / 5, fh = 38, NF = 4;
  let g = `<text x="${W / 2}" y="22" text-anchor="middle" font-size="17" font-weight="700" fill="${C.texto}">${titulo}</text>`, chapas = '';
  g += `<line x1="${X0}" y1="${Y0}" x2="${X0 + 5 * sw}" y2="${Y0}" stroke="#ddd" stroke-width="${base === 1 ? 6 : 2}"/>`;
  for (let i = 1; i <= NF; i++) g += `<line x1="${X0}" y1="${Y0 + i * fh}" x2="${X0 + 5 * sw}" y2="${Y0 + i * fh}" stroke="#555" stroke-width="2"/>`;
  for (let s = 0; s < 6; s++) g += `<line x1="${X0 + s * sw}" y1="${Y0}" x2="${X0 + s * sw}" y2="${Y0 + NF * fh}" stroke="#aaa" stroke-width="1.5"/>`;
  if (base > 1) g += `<text x="${X0 + 5 * sw + 18}" y="${Y0 + fh * 0.62}" font-size="15" fill="${C.suave}">${base}</text>`;
  d.trastes.forEach((t, s) => {
    const x = X0 + s * sw;
    if (t === null) return (g += `<text x="${x}" y="${Y0 - 9}" text-anchor="middle" font-size="16" fill="${C.suave}">×</text>`);
    const pc = (AL_AIRE[s] + t) % 12, iv = ivEn(d.a, pc), col = iv === '1' ? C.raiz : C.nota, guia = d.a.g.includes(iv);
    const y = t === 0 ? Y0 - 15 : Y0 + (t - base + 0.5) * fh;
    const rr = t === 0 ? 10 : 13;
    g += `<circle cx="${x}" cy="${y}" r="${guia ? rr - 1 : rr}" fill="${col}" ${guia ? `stroke="${C.iv}" stroke-width="3"` : ''}/><text x="${x}" y="${y + (t === 0 ? 3.8 : 4.5)}" text-anchor="middle" font-size="${t === 0 ? 10 : 12}" font-weight="700" fill="#fff">${nombrePc(pc)}</text>`;
    if (iv !== '1' && t !== 0) chapas += `<circle cx="${x + 10}" cy="${y - 11}" r="7" fill="#141414" stroke="#555"/><text x="${x + 10}" y="${y - 8.2}" text-anchor="middle" font-size="${iv.length > 1 ? 7.5 : 8.5}" font-weight="700" fill="${C.iv}">${iv}</text>`;
  });
  g += chapas;
  if (sub) g += `<text x="${W / 2}" y="${Y0 + NF * fh + 22}" text-anchor="middle" font-size="13" fill="${C.suave}">${sub}</text>`;
  const H = Y0 + NF * fh + (sub ? 30 : 10);
  return `<svg width="${W + 20}" height="${H}" viewBox="0 0 ${W + 20} ${H}">${g}</svg>`;
}

// ── drop 2 en un grupo de cuatro cuerdas seguidas: las cuatro inversiones de cada acorde ──
// Acorde cerrado a < b < c < d; drop 2 = la segunda voz más aguda (c) baja una octava: c, a, b, d.
function drop2(a, cuerdas) {
  const res = [], tonos = a.f.map((iv) => SEMI[iv]);
  for (let rot = 0; rot < 4; rot++) {
    const cerr = [0, 1, 2, 3].map((k) => tonos[(rot + k) % 4] + (rot + k >= 4 ? 12 : 0));   // cerrado, desde cada nota
    const voces = [cerr[2] - 12, cerr[0], cerr[1], cerr[3]];
    for (let oct = -2; oct <= 3; oct++) {
      const midi = voces.map((v) => 48 + pcDe(a.r) + v + 12 * oct), tr = [null, null, null, null, null, null];
      cuerdas.forEach((s, k) => (tr[s] = midi[k] - MIDI_AIRE[s]));
      const f = cuerdas.map((s) => tr[s]);
      if (f.some((x) => x < 0 || x > 14)) continue;
      const pis = f.filter((x) => x > 0); if (pis.length && Math.max(...pis) - Math.min(...pis) > 3) continue;
      res.push({ trastes: tr, a, midi, bajo: ivEn(a, midi[0] % 12), min: Math.min(...f), max: Math.max(...f) });
    }
  }
  return res.sort((x, y) => x.min - y.min);
}
// Triadas cerradas en tres cuerdas seguidas de un grupo de cuatro (para el Am del arco 2): mismas claves que drop2(),
// con null en la cuerda que no suena.
function triadas(a, cuerdas) {
  const res = [], tonos = a.f.map((iv) => SEMI[iv]);
  [cuerdas.slice(0, 3), cuerdas.slice(1)].forEach((sub) => {
    for (let rot = 0; rot < 3; rot++) {
      const voces = [0, 1, 2].map((k) => tonos[(rot + k) % 3] + (rot + k >= 3 ? 12 : 0));
      for (let oct = -2; oct <= 3; oct++) {
        const tr = [null, null, null, null, null, null], m3 = voces.map((v) => 48 + pcDe(a.r) + v + 12 * oct);
        sub.forEach((s, k) => (tr[s] = m3[k] - MIDI_AIRE[s]));
        const f = sub.map((s) => tr[s]);
        if (f.some((x) => x < 0 || x > 14)) continue;
        const pis = f.filter((x) => x > 0); if (pis.length && Math.max(...pis) - Math.min(...pis) > 3) continue;
        res.push({ trastes: tr, a, midi: cuerdas.map((s) => (tr[s] === null ? null : tr[s] + MIDI_AIRE[s])), bajo: ivEn(a, m3[0] % 12), min: Math.min(...f), max: Math.max(...f) });
      }
    }
  });
  return res;
}
const formasDe = (a, cuerdas) => (a.f.length === 4 ? drop2(a, cuerdas) : triadas(a, cuerdas));
const INV = { '1': 'fundamental', b3: '1ª inversión', '3': '1ª inversión', '5': '2ª inversión', b5: '2ª inversión', b7: '3ª inversión', '7': '3ª inversión' };
// Ruta: desde cada inversión del primer acorde, la forma del siguiente que menos mueve las voces (suma de semitonos).
function rutas(cuerdas) {
  const fam = AC.map((a) => formasDe(a, cuerdas));
  return fam[0].filter((v) => v.min >= 1 && v.min <= 12).map((ini) => {
    const r = [ini];
    for (let k = 1; k < AC.length; k++) {
      const prev = r[k - 1];
      r.push(fam[k].map((v) => ({ v, coste: v.midi.reduce((s, m, i) => s + (m === null || prev.midi[i] === null ? 0 : Math.abs(m - prev.midi[i])), 0) })).sort((x, y) => x.coste - y.coste)[0].v);
    }
    return r;
  });
}
const movimiento = (x, y) => { if (y.midi.includes(null)) { const k = x.midi.filter((m, i) => y.midi[i] !== null && m === y.midi[i]).length, mv = y.midi.filter((m) => m !== null).length - k; return `${mv === 0 ? 'no se mueve nada' : mv === 1 ? 'se mueve 1 voz' : 'se mueven ' + mv + ' voces'}, ${k === 1 ? '1 se queda' : k + ' se quedan'} y 1 se suelta`; }
  const mov = x.midi.filter((m, i) => m !== y.midi[i]).length; return mov === 0 ? 'no se mueve nada' : `${mov === 1 ? 'se mueve 1 voz' : 'se mueven ' + mov + ' voces'}${4 - mov ? ', ' + (4 - mov) + (4 - mov === 1 ? ' se queda' : ' se quedan') : ''}`; };

// ── notas guía enlazadas: dos voces que van de la 3ª/7ª de un acorde a la 3ª/7ª del siguiente por el camino más corto ──
function hilo(midiIni) {   // midiIni = [voz grave, voz aguda] sobre el primer acorde
  const pasos = [midiIni];
  for (let k = 1; k < AC.length; k++) {
    const prev = pasos[k - 1], obj = AC[k].g.map((iv) => (pcDe(AC[k].r) + SEMI[iv]) % 12);
    const cerca = (m, pc) => { let d = ((pc - m) % 12 + 12) % 12; if (d > 6) d -= 12; return m + d; };
    const op = [[cerca(prev[0], obj[0]), cerca(prev[1], obj[1])], [cerca(prev[0], obj[1]), cerca(prev[1], obj[0])]];
    pasos.push(op.sort((x, y) => (Math.abs(x[0] - prev[0]) + Math.abs(x[1] - prev[1])) - (Math.abs(y[0] - prev[0]) + Math.abs(y[1] - prev[1])))[0]);
  }
  return pasos;
}
const HILO = hilo(A2 ? [57, 62] : [55, 60]);   // G3 (b7 de Am7) en la 4ª cuerda y C4 (b3) en la 3ª
const paso = (a, b) => (a === b ? 'se queda' : `${b < a ? 'baja' : 'sube'} ${Math.abs(b - a) === 1 ? 'medio tono' : 'un tono'}`);

function svgHilo() {
  const X = [250, 800, 1350], W = 300, Y = [70, 210], col = (k) => C.nota;
  let g = '';
  AC.forEach((a, k) => {
    g += `<text x="${X[k] + W / 2}" y="34" text-anchor="middle" font-size="34" font-weight="800" fill="#fff">${a.nom}</text>`;
    [1, 0].forEach((v, fila) => {   // arriba la voz aguda
      const m = HILO[k][v], pc = m % 12, iv = ivEn(a, pc), y = Y[fila];
      g += `<rect x="${X[k]}" y="${y}" width="${W}" height="96" rx="16" fill="${C.nota}"/>`;
      g += `<text x="${X[k] + 92}" y="${y + 66}" text-anchor="middle" font-size="60" font-weight="800" fill="#fff">${nombrePc(pc)}</text>`;
      g += `<text x="${X[k] + 215}" y="${y + 44}" text-anchor="middle" font-size="30" font-weight="700" fill="${C.iv}">${iv}</text><text x="${X[k] + 215}" y="${y + 74}" text-anchor="middle" font-size="17" fill="#e8ffff">de ${a.nom}</text>`;
      if (k < AC.length - 1) {
        const n = HILO[k + 1][v], x1 = X[k] + W + 14, x2 = X[k + 1] - 14, baja = n !== m;
        g += `<line x1="${x1}" y1="${y + 48}" x2="${x2 - 14}" y2="${y + 48}" stroke="${baja ? C.iv : '#777'}" stroke-width="${baja ? 5 : 3}" stroke-dasharray="${baja ? '' : '10 8'}"/><path d="M${x2 - 18} ${y + 36} L${x2} ${y + 48} L${x2 - 18} ${y + 60} Z" fill="${baja ? C.iv : '#777'}"/>`;
        g += `<text x="${(x1 + x2) / 2}" y="${y + 30}" text-anchor="middle" font-size="19" font-weight="700" fill="${baja ? C.iv : '#aaa'}">${paso(m, n)}</text>`;
      }
    });
  });
  g += `<text x="20" y="${Y[0] + 56}" font-size="20" fill="${C.suave}">Voz aguda</text><text x="20" y="${Y[1] + 56}" font-size="20" fill="${C.suave}">Voz grave</text>`;
  return `<svg width="1700" height="320">${g}</svg>`;
}
// Las dos notas guía en dos cuerdas seguidas (4ª-3ª y 3ª-2ª), como "acordes" de dos notas.
function guiasEnCuerdas(sGrave, desplaza) {
  return AC.map((a, k) => {
    const tr = [null, null, null, null, null, null];
    tr[sGrave] = HILO[k][0] + desplaza - MIDI_AIRE[sGrave]; tr[sGrave + 1] = HILO[k][1] + desplaza - MIDI_AIRE[sGrave + 1];
    return diagrama({ trastes: tr, a }, a.nom);
  }).join('');
}

// ── la escala del tono en una posición, vista desde cada acorde ──
const POS = A2 ? [4, 8] : [2, 5];   // trastes 2-5: G mayor sin mover la mano
function mastilPos(a) {
  const F0 = POS[0] - 1, F1 = POS[1] + 1, X0 = 46, W = 470, fw = W / (F1 - F0 + 1), Y0 = 32, H = 290, sh = H / 5;
  const fx = (f) => X0 + (f - F0 + 0.5) * fw, sy = (s) => Y0 + (5 - s) * sh;
  let g = '';
  for (let f = F0 - 1; f <= F1; f++) g += `<line x1="${X0 + (f - F0 + 1) * fw}" y1="${Y0}" x2="${X0 + (f - F0 + 1) * fw}" y2="${Y0 + H}" stroke="#555" stroke-width="2"/>`;
  for (let s = 0; s < 6; s++) g += `<line x1="${X0}" y1="${sy(s)}" x2="${X0 + W}" y2="${sy(s)}" stroke="#bbb" stroke-width="${1 + (5 - s) * 0.4}"/>`;
  [3, 5, 7, 9].filter((f) => f >= F0 && f <= F1).forEach((f) => (g += `<text x="${fx(f)}" y="${Y0 + H + 34}" text-anchor="middle" font-size="16" fill="${C.suave}">${f}</text>`));
  for (let s = 0; s < 6; s++) for (let f = POS[0]; f <= POS[1]; f++) {
    const pc = (AL_AIRE[s] + f) % 12, n = nombrePc(pc); if (!n) continue;
    const iv = ivEn(a, pc), x = fx(f), y = sy(s), evita = a.evita && pc === (pcDe(a.r) + SEMI[a.evita]) % 12;
    if (iv) {
      if (a.g.includes(iv)) g += `<circle cx="${x}" cy="${y}" r="26" fill="none" stroke="${C.iv}" stroke-width="3.5"/>`;
      g += `<circle cx="${x}" cy="${y}" r="21" fill="${iv === '1' ? C.raiz : C.nota}"/><text x="${x}" y="${y + 6.5}" text-anchor="middle" font-size="18" font-weight="700" fill="#fff">${n}</text>`;
      if (iv !== '1') g += `<circle cx="${x + 19}" cy="${y - 18}" r="11" fill="#141414" stroke="#555"/><text x="${x + 19}" y="${y - 13.5}" text-anchor="middle" font-size="${iv.length > 1 ? 11.5 : 13}" font-weight="700" fill="${C.iv}">${iv}</text>`;
    } else {
      g += `<circle cx="${x}" cy="${y}" r="19" fill="#151515" stroke="${evita ? C.guia : '#8a8a8a'}" stroke-width="${evita ? 3 : 1.5}" stroke-dasharray="${evita ? '' : '4 3'}"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="16" font-weight="700" fill="${evita ? C.guia : '#bbb'}">${n}</text>`;
    }
  }
  return `<svg width="${X0 + W + 30}" height="${Y0 + H + 44}">${g}</svg>`;
}

// ── frases en tablatura: 4 compases (Am7 | D7 | Gmaj7 | Gmaj7). Cada nota = [cuerda (1 = mi aguda), traste, corcheas] ──
const AIRE_TAB = { 1: 4, 2: 11, 3: 7, 4: 2, 5: 9, 6: 4 }, COMPASES = [0, 1, 2, 2];
const FRASES = A2 ? [
  { tit: 'Solo las notas de llegada', txt: 'Dos notas por compás: la 3ª y la 7ª del Bm7b5 y del E7, y la b3 y la tónica del Am. Sin adornos, y aun así se oye la progresión entera. Es el esqueleto de todo lo demás.',
    n: [[[4, 7, 4], [3, 7, 4]], [[4, 6, 4], [3, 7, 4]], [[3, 5, 8]], [[4, 7, 4], [3, 5, 4]]] },
  { tit: 'Arpegios enlazados', txt: 'El arpegio de cada acorde en corcheas. Fíjate en las costuras: la última nota de cada compás está a medio tono de la primera del siguiente (A → G#, B → C).',
    n: [[[3, 4, 1], [3, 7, 1], [2, 6, 1], [1, 5, 1], [2, 6, 1], [3, 7, 1], [3, 4, 1], [4, 7, 1]],
      [[4, 6, 1], [3, 4, 1], [3, 7, 1], [2, 5, 1], [1, 4, 1], [2, 5, 1], [3, 7, 1], [3, 4, 1]],
      [[3, 5, 1], [2, 5, 1], [1, 5, 1], [1, 8, 1], [1, 5, 1], [2, 5, 1], [3, 5, 1], [4, 7, 1]],
      [[2, 5, 2], [4, 7, 6]]] },
  { tit: 'Una melodía', txt: 'Ahora con la escala y con ritmo: notas largas en los tiempos fuertes, siempre del acorde, y notas de paso entre medias. Sobre el E7 suena la F, su b9: el sabor del V que va a un acorde menor.',
    n: [[[3, 7, 2], [2, 5, 1], [2, 6, 1], [3, 7, 2], [3, 4, 2]], [[4, 6, 2], [3, 4, 1], [3, 7, 1], [2, 6, 2], [2, 5, 2]],
      [[3, 5, 2], [3, 4, 1], [3, 5, 1], [2, 5, 2], [1, 5, 2]], [[2, 5, 8]]] },
] : [
  { tit: 'Solo las notas guía', txt: 'Dos notas por compás: la 3ª y la 7ª de cada acorde. Sin tónicas y sin adornos, y aun así se oye la progresión entera. Es el esqueleto de todo lo demás.',
    n: [[[4, 5, 4], [3, 5, 4]], [[4, 4, 4], [3, 5, 4]], [[3, 4, 8]], [[4, 4, 4], [3, 4, 4]]] },
  { tit: 'Arpegios enlazados', txt: 'El arpegio de cada acorde en corcheas. Fíjate en las costuras: la última nota de cada compás está a medio tono de la primera del siguiente (G → F#, C → B).',
    n: [[[3, 2, 1], [3, 5, 1], [2, 5, 1], [1, 3, 1], [2, 5, 1], [3, 5, 1], [3, 2, 1], [4, 5, 1]],
      [[4, 4, 1], [3, 2, 1], [3, 5, 1], [2, 3, 1], [1, 2, 1], [2, 3, 1], [3, 2, 1], [3, 5, 1]],
      [[3, 4, 1], [2, 3, 1], [1, 2, 1], [1, 3, 1], [1, 2, 1], [2, 3, 1], [3, 4, 1], [4, 5, 1]],
      [[4, 4, 2], [3, 4, 6]]] },
  { tit: 'Una melodía', txt: 'Ahora con la escala y con ritmo: notas largas en los tiempos fuertes, siempre del acorde, y notas de paso entre medias. Así suena a música y no a ejercicio.',
    n: [[[2, 5, 2], [2, 3, 1], [3, 5, 1], [3, 2, 2], [3, 5, 2]], [[4, 4, 2], [3, 2, 1], [3, 5, 1], [2, 5, 2], [2, 3, 2]],
      [[3, 4, 2], [3, 2, 1], [3, 4, 1], [2, 3, 2], [1, 2, 2]], [[2, 3, 8]]] },
];
function tab(fr) {
  const X0 = 80, W = 1640, u = W / 32, Y0 = 74, sh = 19;
  let g = '';
  for (let c = 1; c <= 6; c++) g += `<line x1="${X0}" y1="${Y0 + (c - 1) * sh}" x2="${X0 + W}" y2="${Y0 + (c - 1) * sh}" stroke="#888" stroke-width="1"/>`;
  [0, 8, 16, 24, 32].forEach((k) => (g += `<line x1="${X0 + k * u}" y1="${Y0}" x2="${X0 + k * u}" y2="${Y0 + 5 * sh}" stroke="#bbb" stroke-width="${k % 32 ? 2 : 3}"/>`));
  g += `<text x="${X0 - 66}" y="${Y0 + 2.5 * sh + 8}" font-size="22" font-weight="700" fill="#888">TAB</text>`;
  const yr = Y0 + 5 * sh + 10;
  fr.n.forEach((compas, b) => {
    const a = AC[COMPASES[b]];
    if (compas.reduce((s, x) => s + x[2], 0) !== 8) throw new Error(`Frase "${fr.tit}": el compás ${b + 1} no suma 4 tiempos`);
    g += `<text x="${X0 + b * 8 * u + 8}" y="16" font-size="20" font-weight="800" fill="#fff">${a.nom}</text>`;
    let pos = b * 8;
    compas.forEach(([c, t, d], i) => {
      const pc = (AIRE_TAB[c] + t) % 12, n = nombrePc(pc);
      if (!n) throw new Error(`Frase "${fr.tit}": nota fuera de ${TONO} mayor (compás ${b + 1}, cuerda ${c}, traste ${t})`);
      const iv = ivDe(a.r, n), ac = a.f.includes(iv), guia = a.g.includes(iv);
      if (i === 0 && !ac) throw new Error(`Frase "${fr.tit}": el compás ${b + 1} no empieza en nota del acorde`);
      if (b === fr.n.length - 1 && i === compas.length - 1 && !ac) throw new Error(`Frase "${fr.tit}": no termina en nota del acorde`);
      const x = X0 + (pos + 0.5) * u, y = Y0 + (c - 1) * sh;
      g += `<rect x="${x - 13}" y="${y - 11}" width="26" height="22" fill="${C.fondo}"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="19" font-weight="700" fill="${guia ? C.iv : '#fff'}">${t}</text>`;
      g += `<text x="${x}" y="${Y0 - 35}" text-anchor="middle" font-size="15" font-weight="700" fill="${iv === '1' ? '#ff7b6b' : ac ? '#5fd3d8' : '#999'}">${n}</text><text x="${x}" y="${Y0 - 20}" text-anchor="middle" font-size="12" fill="${guia ? C.iv : '#999'}">${iv}</text>`;
      if (d < 8) g += `<line x1="${x}" y1="${yr}" x2="${x}" y2="${yr + 24}" stroke="#ccc" stroke-width="2"/>`;
      if (d >= 4) g += `<circle cx="${x}" cy="${d === 8 ? yr + 10 : yr + 30}" r="6" fill="none" stroke="#ccc" stroke-width="2"/>`;
      if (d === 6) g += `<circle cx="${x + 12}" cy="${yr + 30}" r="2.5" fill="#ccc"/>`;
      if (d === 1 && (pos - b * 8) % 2 === 0 && compas[i + 1] && compas[i + 1][2] === 1) g += `<line x1="${x}" y1="${yr + 24}" x2="${x + u}" y2="${yr + 24}" stroke="#ccc" stroke-width="4"/>`;
      pos += d;
    });
  });
  return `<svg width="1760" height="${yr + 40}">${g}</svg>`;
}

// ── páginas ──
const caja = (n, iv, cls) => `<span class="nb ${cls}">${n}<i>${iv}</i></span>`;
const pills = (a) => a.f.map((iv, i) => `<div class="pill ${iv === '1' ? 'r' : ''} ${a.g.includes(iv) ? 'g' : ''}"><i>${iv}</i><b>${a.notas[i]}</b></div>`).join('');

const portada = `<div class="pag portada"><div class="pserie">Acordes a fondo</div><div class="pnum">${TX.arco}</div>
  <div class="pac">${TX.grande}</div><div class="psub">${TX.sub} · ${AC.map((a) => a.nom).join(' → ')}</div>
  <ul class="plist"><li>La progresión de un vistazo</li><li>Las notas guía: el hilo que une los tres acordes</li><li>Una sola escala para todo</li>
  <li>Formas cercanas: acompañar sin saltos</li><li>3 frases en tablatura que cruzan la progresión</li><li>Plan de práctica de 7 días</li></ul>
  <img class="plogo" src="${LOGO}"><div class="pweb">BanetMasa</div></div>`;

const p1 = `<div class="pag">${cab('La progresión de un vistazo', 2)}
  <div style="zoom:1.2"><p class="intro">${TX.intro1 || 'Ya conoces los tres acordes por separado (fichas 01, 02 y 03). Juntos forman la progresión más usada del jazz y de buena parte del pop: los acordes de los grados ii, V y I de una misma tonalidad. Cada uno tiene un papel.'}</p>
  <div class="tres">${AC.map((a, k) => `<div class="tar"><div class="tfun">${a.fun}</div><div class="tnom">${a.nom}</div><div class="trol">${a.rol}</div><div class="ttxt">${a.rolTxt}</div><div class="pills">${pills(a)}</div><div class="tfi">Ficha ${a.ficha}</div></div>${k < 2 ? '<div class="flecha">→</div>' : ''}`).join('')}</div>
  <div class="col2" style="margin-top:26px"><div>
   <h2>De dónde salen</h2>
   <p>${TX.salen || `Los tres se construyen con las siete notas de <b>${TONO} mayor</b>, apilando terceras desde su 2º, su 5º y su 1er grado. Por eso no hay que cambiar de escala al pasar de uno a otro.`}</p>
   <div class="fila-n">${ESCALA.map((n, i) => caja(n, i + 1, [1, 4, 0].includes(i) ? 'ac' : '')).join('')}<span class="lbn">${TX.lbn || `${TONO} mayor: en turquesa, las tónicas de los tres acordes`}</span></div>
   <h2>Por qué funciona</h2>
   <p>${TX.funciona || `Las tónicas bajan de quinta en quinta (${AC.map((a) => a.r).join(' → ')}), el movimiento de bajo más fuerte que hay. Y el ${AC[1].nom} lleva dentro un <b>tritono</b> (${AC[1].notas[1]}–${AC[1].notas[3]}) que se deshace al llegar al ${AC[2].nom}: ${AC[1].notas[1]} se queda y ${AC[1].notas[3]} baja a ${AC[2].notas[1]}. Tensión y descanso.`}</p>
  </div><div>
   <h2>Las siete notas, vistas desde cada acorde</h2>
   <table class="mx"><tr><th></th>${ESCALA.map((n) => `<th>${n}</th>`).join('')}</tr>
   ${AC.map((a) => `<tr><th class="en">${a.nom}</th>${ESCALA.map((n) => { const iv = ivDe(a.r, n), ac = a.f.includes(iv), ev = a.evita === iv; return `<td class="${iv === '1' ? 'rz' : ac ? (a.g.includes(iv) ? 'gu' : 'ac') : ev ? 'ev' : ''}">${iv}</td>`; }).join('')}</tr>`).join('')}</table>
   <p class="ley"><span class="q rz"></span> tónica <span class="q ac"></span> nota del acorde <span class="q gu"></span> nota guía (3ª o 7ª) <span class="q ev"></span> ${TX.ley || 'de paso: roza con la 3ª'}</p>
   <p>La misma nota cambia de papel según el acorde que suena debajo: ${TX.papel || `<b>${AC[0].notas[1]}</b> es la b3 de ${AC[0].nom}, la b7 de ${AC[1].nom} y la 4ª (de paso) de ${AC[2].nom}`}. Improvisar sobre la progresión es saber qué es cada nota en cada momento.</p>
  </div></div></div>${pie}</div>`;

const p2 = `<div class="pag p2">${cab('Las notas guía: el hilo conductor', 3)}
  <p class="intro">${TX.intro2 || QUE + 'en el ii–V–I, en cada cambio una se queda quieta y la otra baja medio tono. Con esas dos notas solas se oye la progresión entera.'}</p>
  ${svgHilo()}
  <div class="col2" style="margin-top:8px"><div>
   <h2>En las cuerdas 4ª y 3ª</h2>
   <div class="fd">${guiasEnCuerdas(2, 0)}</div>
  </div><div>
   <h2>${A2 ? 'En las cuerdas 2ª y 1ª (una octava más arriba)' : 'En las cuerdas 3ª y 2ª (la voz grave sube una octava)'}</h2>
   <div class="fd">${A2 ? guiasEnCuerdas(4, 12) : AC.map((a, k) => { const tr = [null, null, null, null, null, null]; tr[3] = HILO[k][1] - MIDI_AIRE[3]; tr[4] = HILO[k][0] + 12 - MIDI_AIRE[4]; return diagrama({ trastes: tr, a }, a.nom); }).join('')}</div>
  </div></div>
  <div class="nota"><b>Cómo practicarlo.</b> Pon ${TX.base} y toca solo estas dos notas, una forma por compás. Suena a poco, pero se oye la progresión entera: es lo que hace un pianista con la mano izquierda. Luego improvisa llegando a una de ellas justo en el cambio de acorde.</div>${pie}</div>`;

const p3 = `<div class="pag">${cab('Una sola escala para todo', 4)}
  <p class="intro">${TX.escala} en una posición (trastes ${POS[0]} a ${POS[1]}, sin mover la mano). Las notas son siempre las mismas; lo que cambia es cuáles son del acorde. En color, las notas del acorde; con aro dorado, sus notas guía; en naranja, la nota que roza y va de paso.</p>
  <div class="tresm">${AC.map((a) => `<div class="tm"><div class="tmn"><b>${a.nom}</b> <span>${a.fun} · ${a.r} ${a.modo}</span></div>${mastilPos(a)}
    <div class="tmt">Apunta a <b>${a.g.map((iv) => deletrear(a.r, iv) + ' (' + iv + ')').join('</b> y <b>')}</b>.${a.evita ? ` De paso: <b class="ev">${deletrear(a.r, a.evita)}</b> (${EVITA_TXT[a.evita]}).` : ' Aquí no roza ninguna nota.'}</div></div>`).join('')}</div>
  <div class="col2" style="margin-top:10px"><div class="nota" style="margin-top:0">${TX.modos || `<b>Entonces, ¿qué son la dórica, la mixolidia y la jónica?</b> Son tres nombres para estas mismas siete notas. El nombre cambia según la nota que hace de centro: mientras suena el ${AC[0].nom} el centro es ${AC[0].r} y se llama ${AC[0].r} ${AC[0].modo}; con el ${AC[1].nom}, ${AC[1].r} ${AC[1].modo}; con el ${AC[2].nom}, ${TONO} ${AC[2].modo} (otro nombre de ${TONO} mayor). No son tres escalas que aprender: tocas las mismas notas y cambias las <b>notas en las que te apoyas</b>.`}</div>
  <div class="nota" style="margin-top:0">${TX.color || `<b>Cuando quieras más color.</b> Sobre el ${AC[1].nom} es donde más se puede salir: la escala de blues o la lidia dominante (ficha 02). Sobre el ${AC[2].nom}, la lidia (ficha 03). El ${AC[0].nom} y la llegada, mejor limpios: el contraste es lo que hace que el color se note.`}</div></div>
  <div class="pasos"><div class="pxk">Ejercicio en tres pasos</div><div class="pg3">
   <div><b>1</b>Sube y baja ${TX.escala} en la posición, con la base sonando, hasta no tener que pensar las notas.</div>
   <div><b>2</b>Ahora cae en la <i>3ª</i> de cada acorde justo cuando cambia: ${AC.map((a) => deletrear(a.r, a.g[0])).join(' → ')}.</div>
   <div><b>3</b>${TX.paso3 || `Lo mismo con la <i>7ª</i>: ${AC.map((a) => deletrear(a.r, a.g[1])).join(' → ')}. Luego elige en cada vuelta: 3ª o 7ª.`}</div></div></div>${pie}</div>`;

const R4 = rutas([2, 3, 4, 5]), R5 = rutas([1, 2, 3, 4]);
const filaRuta = (r, i) => `<div class="ruta"><div class="rt">Ruta ${i + 1} <span>desde el traste ${r[0].min}</span></div><div class="fd">${r.map((v, k) => diagrama(v, v.a.nom, INV[v.bajo])).join('<div class="rfl">→</div>')}</div>
  <div class="rmv">${r.slice(1).map((v, k) => `${r[k].a.nom} → ${v.a.nom}: ${movimiento(r[k], v)}`).join(' · ')}</div></div>`;
const p4 = `<div class="pag">${cab('Formas cercanas · ' + (A2 ? '' : 'drop 2 en ') + 'cuerdas 4-3-2-1', 5)}
  <p class="intro">${TX.intro4 || `Para acompañar sin saltos: desde cada inversión del ${AC[0].nom}, la forma más cercana del ${AC[1].nom} y del ${AC[2].nom}. Son las mismas formas de las fichas, elegidas para que las voces se muevan lo mínimo. Con aro dorado, las notas guía.`}</p>
  <div class="rutas">${R4.slice(0, 4).map(filaRuta).join('')}</div>${pie}</div>`;
const p5 = `<div class="pag">${cab('Formas cercanas · ' + (A2 ? '' : 'drop 2 en ') + 'cuerdas 5-4-3-2', 6)}
  <p class="intro">Las mismas rutas una cuerda más abajo: sonido más redondo, ideal para acompañar a un cantante o a otra guitarra.</p>
  <div class="rutas">${R5.slice(0, 4).map(filaRuta).join('')}</div>
  <div class="nota"><b>Cómo practicarlo.</b> Una ruta al día, con ${TX.base}: un acorde por compás, a negras. Cuando salga sin mirar, cambia de ruta a mitad de la progresión. Fíjate en que en cada cambio se quedan quietas una o dos notas: son las que comparten los dos acordes.</div>${pie}</div>`;

const p6 = `<div class="pag">${cab('3 frases que cruzan la progresión', 7)}
  <p class="intro">Cuatro compases: ${AC[0].nom} | ${AC[1].nom} | ${AC[2].nom} | ${AC[2].nom}. Todas en la posición de los trastes ${POS[0]} a ${POS[1]}. Encima de cada número, la nota y su intervalo respecto al acorde de ese compás; en dorado, las notas guía.</p>
  ${FRASES.map((fr, i) => `<div class="fr"><div class="frt"><b>${i + 1} · ${fr.tit}</b><span>${fr.txt}</span></div>${tab(fr)}</div>`).join('')}${pie}</div>`;

const DIAS = [
  ['Las notas guía', 'Frase 1, con ' + TX.base + '. Después, las mismas dos notas como acordes de dos cuerdas (página 3).'],
  ['Los tres arpegios en la posición', `${AC.map((a) => a.nom).join(', ')}: cada uno subiendo y bajando entre los trastes ${POS[0]} y ${POS[1]}, sin mover la mano.`],
  ['Arpegios enlazados', 'Frase 2. Luego invéntate la tuya: un arpegio por compás, cambiando al siguiente por la nota más cercana.'],
  ['Acompañar', 'Rutas 1 y 2 en cuerdas 4-3-2-1, un acorde por compás. Sin mirar el papel al final.'],
  ['La escala con nota de apoyo', `Improvisa con ${TX.escala} cayendo en la 3ª de cada acorde en el primer tiempo: ${AC.map((a) => deletrear(a.r, a.g[0])).join(', ')}.`],
  ['Una melodía', 'Frase 3. Cámbiale el ritmo, luego la última nota, luego el principio: de una frase salen diez.'],
  ['Grábate', 'Dos minutos improvisando y dos acompañando. Escúchate: ¿se oye el cambio de acorde aunque no suene la base?'],
];
let qr = '';
try {   // QR de la lista (el paquete qrcode de Python ya se usa en generate-spider-pdf.py); si falta, se queda solo el enlace
  const tmp = path.join(os.tmpdir(), 'qr_bonus.png');
  execFileSync('python3', ['-c', `import qrcode,sys\nq=qrcode.QRCode(border=2,box_size=12)\nq.add_data(sys.argv[1]); q.make(fit=True)\nq.make_image(fill_color='black',back_color='white').save(sys.argv[2])`, LISTA, tmp]);
  qr = `<img class="qr" src="data:image/png;base64,${fs.readFileSync(tmp).toString('base64')}">`;
} catch (e) { console.error('  (sin QR: ' + String(e.message).split('\n')[0] + ')'); }
const p7 = `<div class="pag">${cab('Plan de práctica · 7 días', 8)}
  <div class="planw" style="zoom:1.16"><div>
   <p class="intro">15 minutos al día. Marca cada día cuando lo hagas.</p>
   <div class="dias">${DIAS.map(([t, d], i) => `<div class="dia"><div class="dch"></div><div class="dn">Día ${i + 1}</div><div class="dt"><b>${t}</b><span>${d}</span></div></div>`).join('')}</div>
  </div><div class="vid"><div class="pxk">Los vídeos para practicar</div><div class="vt">${LISTA_NOM}</div>
   <p>${TX.vid || `La lista del canal con la progresión ii–V–I: los tres arpegios cambiando en una sola posición, en todas las formas y tonalidades. Busca el de ${TONO} y ponlo de base para todo lo de este bonus.`}</p>
   ${qr}<div class="vurl">${LISTA.replace('https://www.', '')}</div></div></div>${pie}</div>`;

const p8 = A2 ? `<div class="pag">${cab('La colección', 9)}
  <div class="arcos"><div class="arco"><h2>Progresión 1 · El ii–V–I mayor</h2>${['01 Am7', '02 D7', '03 Gmaj7', 'Bonus: ii–V–I en G'].map((x) => `<div class="it ya">${x} <i>· ya disponible</i></div>`).join('')}</div>
  <div class="arco"><h2>Progresión 2 · El ii–V–i menor</h2>${['04 Bm7b5', '05 E7', '06 Am'].map((x) => `<div class="it ya">${x} <i>· ya disponible</i></div>`).join('')}<div class="it hoy">Bonus: ii–V–i en Am <i>· lo tienes</i></div></div></div>
  <div class="prox"><div class="pxk">Has completado las dos progresiones</div><div class="pxt">Seis acordes, dos cadencias</div>
  <p>Con el ii–V–I mayor y el ii–V–i menor tienes las dos cadencias sobre las que está hecha buena parte de la música. Compáralas: mismos papeles (prepara, tensa, reposa), distinto color. La colección sigue con nuevos acordes.</p></div>${pie}</div>` : `<div class="pag">${cab('La colección', 9)}
  <div class="arcos"><div class="arco"><h2>Progresión 1 · El ii–V–I mayor</h2>${['01 Am7', '02 D7', '03 Gmaj7'].map((x) => `<div class="it ya">${x} <i>· ya disponible</i></div>`).join('')}<div class="it hoy">Bonus: ii–V–I en G <i>· lo tienes</i></div></div>
  <div class="arco"><h2>Progresión 2 · El ii–V–i menor</h2>${['04 Bm7b5', '05 E7', '06 Am', 'Bonus: ii–V–i en Am'].map((x) => `<div class="it lock">${x} <i>· próximamente</i></div>`).join('')}</div></div>
  <div class="prox"><div class="pxk">Próxima entrega</div><div class="pxt">Ficha 04 · Bm7b5</div>
  <p>Empieza la progresión 2: la misma historia en menor. El Bm7b5 es el ii de A menor: un menor con la 5ª rebajada, oscuro y con ganas de moverse. Con el E7 y el Am formará el ii–V–i menor.</p></div>${pie}</div>`;

const css = `
  @page{size:1920px 1080px;margin:0} *{box-sizing:border-box;margin:0;padding:0}
  body{background:${C.fondo};color:${C.texto};font-family:Helvetica,Arial,sans-serif} svg text{font-family:Helvetica,Arial,sans-serif}
  .pag{width:1920px;height:1080px;position:relative;padding:40px 70px;page-break-after:always;overflow:hidden}
  .cab{display:flex;justify-content:space-between;align-items:baseline;border-bottom:2px solid #333;padding-bottom:12px;margin-bottom:20px}
  .ct{font-size:34px;color:#ddd} .ct b{color:#fff;font-size:44px} .cn{color:#666;font-size:20px}
  .logo{position:absolute;right:40px;bottom:28px;width:54px;filter:drop-shadow(0 0 1.5px rgba(255,255,255,.85))}
  h2{font-size:24px;color:${C.iv};margin:18px 0 10px;letter-spacing:.5px}
  p{font-size:21px;line-height:1.45;color:#ddd;margin-bottom:8px} p b{color:#fff}
  .col2{display:grid;grid-template-columns:1fr 1fr;gap:60px}
  .intro{color:#aaa;font-size:20px;margin-bottom:10px;max-width:1700px}
  .fila-n{display:flex;gap:8px;margin:10px 0;flex-wrap:wrap}
  .nb{width:66px;height:56px;border-radius:9px;background:#222;color:#999;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:22px;font-weight:700}
  .nb i{font-style:normal;font-size:13px;color:#777} .nb.ac{background:${C.nota};color:#fff} .nb.ac i{color:${C.iv}} .lbn{align-self:center;margin-left:8px;font-size:16px;color:#999}
  .tres{display:flex;align-items:stretch;gap:18px;margin-top:6px} .flecha{font-size:60px;color:${C.iv};font-weight:800;align-self:center}
  .tar{flex:1;background:${C.panel};border:1px solid ${C.borde};border-radius:18px;padding:18px 24px 16px;position:relative}
  .tfun{position:absolute;right:22px;top:14px;font-size:44px;font-weight:800;color:#3a3a3a} .tnom{font-size:64px;font-weight:800;line-height:1}
  .trol{font-size:24px;font-weight:800;color:${C.iv};margin-top:6px} .ttxt{font-size:18px;color:#bbb;margin:2px 0 12px;min-height:26px}
  .pills{display:flex;gap:8px} .pill{width:74px;height:74px;border-radius:12px;background:${C.nota};display:flex;flex-direction:column;align-items:center;justify-content:center}
  .pill.r{background:${C.raiz}} .pill i{font-style:normal;font-size:16px;color:${C.iv};font-weight:700} .pill b{font-size:28px} .pill.g{box-shadow:0 0 0 3px ${C.iv}}
  .tfi{position:absolute;right:22px;top:70px;font-size:15px;color:#777;letter-spacing:1px;text-transform:uppercase}
  .mx{border-collapse:separate;border-spacing:6px;margin:4px 0 8px} .mx th{font-size:22px;color:#ddd;font-weight:700;width:76px;text-align:center}
  .mx th.en{text-align:left;width:130px;font-size:24px;color:#fff} .mx td{width:76px;height:54px;border-radius:9px;background:#1e1e1e;color:#999;text-align:center;font-size:22px;font-weight:700}
  .mx td.ac,.q.ac{background:${C.nota};color:#fff} .mx td.gu,.q.gu{background:${C.nota};color:${C.iv};box-shadow:inset 0 0 0 3px ${C.iv}} .mx td.rz,.q.rz{background:${C.raiz};color:#fff}
  .mx td.ev,.q.ev{background:#1e1e1e;color:${C.guia};box-shadow:inset 0 0 0 2px ${C.guia}}
  .ley{font-size:16px;color:#aaa;margin-bottom:12px} .q{display:inline-block;width:18px;height:18px;border-radius:4px;vertical-align:-3px;margin:0 4px 0 14px} .ley .q:first-child{margin-left:0}
  .fd{display:flex;gap:16px;align-items:center} .fd svg{height:232px;width:auto}
  .p2 .fd{gap:40px} .p2 .fd svg{height:330px} .p2 h2{margin-top:6px}
  .nota{margin-top:16px;padding:14px 18px;border-left:4px solid ${C.iv};background:#161616;font-size:19px;line-height:1.45;color:#ccc} .nota b{color:#fff}
  .tresm{display:grid;grid-template-columns:1fr 1fr 1fr;gap:26px} .tm{background:${C.panel};border:1px solid ${C.borde};border-radius:16px;padding:14px 16px 12px}
  .tmn b{font-size:40px} .tmn span{font-size:19px;color:#aaa;margin-left:10px} .tmt{font-size:19px;color:#ccc;margin-top:2px} .tmt b{color:${C.iv}} .tmt b.ev{color:${C.guia}}
  .pasos{margin-top:16px;border:2px solid ${C.iv};border-radius:14px;padding:16px 22px} .pg3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:30px;margin-top:10px}
  .pg3 div{font-size:20px;line-height:1.4;color:#ddd;padding-left:54px;position:relative} .pg3 b{position:absolute;left:0;top:0;width:40px;height:40px;border-radius:20px;background:${C.iv};color:#111;font-size:24px;text-align:center;line-height:40px} .pg3 i{font-style:normal;color:${C.iv};font-weight:700}
  .rutas{display:grid;grid-template-columns:1fr 1fr;gap:16px 50px;margin-top:4px} .ruta{border-top:1px solid #2a2a2a;padding-top:10px}
  .rt{font-size:24px;font-weight:800} .rt span{font-size:16px;color:#888;font-weight:400;margin-left:8px} .rfl{font-size:36px;color:${C.iv};font-weight:800}
  .ruta .fd{gap:6px;margin-top:2px} .ruta .fd svg{height:262px} .rmv{font-size:16px;color:#aaa;margin-top:-2px}
  .fr{margin:4px 0 0} .frt > b{font-size:24px;display:block} .frt span{font-size:18px;color:#ccc;display:block;margin-bottom:2px;max-width:1700px}
  .planw{display:grid;grid-template-columns:1.25fr .75fr;gap:60px}
  .dias{display:grid;grid-template-columns:1fr;gap:0} .dia{display:flex;gap:18px;align-items:flex-start;padding:11px 0;border-bottom:1px solid #222}
  .dch{width:32px;height:32px;border:3px solid ${C.iv};border-radius:6px;flex:none;margin-top:4px}
  .dn{font-size:20px;color:${C.iv};width:70px;flex:none;margin-top:6px} .dt b{display:block;font-size:23px;margin-bottom:2px} .dt span{font-size:18px;color:#ccc;line-height:1.4}
  .vid{border:2px solid ${C.iv};border-radius:16px;padding:26px 30px;align-self:start;text-align:center} .vid p{font-size:19px;text-align:left;margin:10px 0 18px}
  .pxk{font-size:18px;letter-spacing:4px;text-transform:uppercase;color:${C.iv}} .vt{font-size:36px;font-weight:800;margin-top:8px;line-height:1.15}
  .qr{width:270px;height:270px;border-radius:12px} .vurl{font-size:17px;color:#aaa;margin-top:10px;word-break:break-all}
  .portada{display:flex;flex-direction:column;justify-content:center;padding-left:160px;background:radial-gradient(circle at 75% 40%,#1d2a2b 0,${C.fondo} 60%)}
  .pserie{font-size:30px;letter-spacing:6px;text-transform:uppercase;color:${C.iv}} .pnum{font-size:26px;color:#aaa;margin-top:8px}
  .pac{font-size:260px;font-weight:800;line-height:1;letter-spacing:-6px;margin-top:10px} .psub{font-size:38px;color:#bbb}
  .plist{margin-top:40px;list-style:none;font-size:24px;color:#ddd;line-height:1.7} .plist li:before{content:'— ';color:${C.iv}}
  .plogo{position:absolute;right:120px;top:50%;transform:translateY(-50%);width:420px;filter:drop-shadow(0 0 3px rgba(255,255,255,.9))}
  .pweb{position:absolute;right:120px;bottom:60px;font-size:24px;color:#888;letter-spacing:3px}
  .arcos{display:grid;grid-template-columns:1fr 1fr;gap:60px} .it{font-size:26px;padding:10px 16px;margin:8px 0;border-radius:8px;background:#161616}
  .it i{font-size:17px;color:#777;font-style:normal} .it.hoy{background:${C.nota};color:#fff} .it.hoy i{color:#e8ffff} .it.lock{color:#888} .it.ya{color:#ddd;border-left:4px solid ${C.nota}} .it.ya i{color:#5fd3d8}
  .prox{margin-top:50px;padding:26px 30px;border:2px solid ${C.iv};border-radius:14px;max-width:1200px} .pxt{font-size:52px;font-weight:800;margin:6px 0 10px}`;

const PAGS = [portada, p1, p2, p3, p4, p5, p6, p7, p8];

// ── --video rutas|guias: el ejercicio en vídeo (Alberto 11-14: lo que sale en el PDF tiene que existir en el canal) ──
// Las mismas rutas de las páginas 5 y 6 (--cuerdas 4321 | 5432) o las notas guía de la página 3, sobre la base de la
// progresión. --audio <m4a>, --tempos "80:97" (bpm:compases, …; la progresiva "50:8,55:8,…"), --entrada <s> (por
// defecto los dos compases de cuenta de BiaB al tempo inicial), --foto <t> para un fotograma de prueba.
async function video() {
  const tempos = String(args.tempos || '80:97').split(',').map((x) => x.split(':').map(Number));
  const guias = args.video === 'guias', c5 = args.cuerdas === '5432';
  let RUTAS, NOMBRES, kicker, desc, vueltasPorRuta = 2;
  if (guias) {
    // dos sitios del mástil, los del PDF: cuerdas 4ª-3ª y, más agudo, 3ª-2ª (arco 1) o 2ª-1ª (arco 2)
    const par = (sG, sA, dG, dA, nombre) => AC.map((a, k) => { const tr = [null, null, null, null, null, null];
      tr[sG] = HILO[k][0] + dG - MIDI_AIRE[sG]; tr[sA] = HILO[k][1] + dA - MIDI_AIRE[sA];
      return { trastes: tr, a, midi: [HILO[k][0] + dG, HILO[k][1] + dA], sub: a.g.map((iv) => iv).join(' y '), nombre }; });
    // arco 1, sitio agudo: la voz grave sube una octava y pasa a la 2ª cuerda (la aguda se queda en la 3ª), como en el PDF
    RUTAS = [par(2, 3, 0, 0), A2 ? par(4, 5, 12, 12) : AC.map((a, k) => { const tr = [null, null, null, null, null, null]; tr[3] = HILO[k][1] - MIDI_AIRE[3]; tr[4] = HILO[k][0] + 12 - MIDI_AIRE[4];
      return { trastes: tr, a, midi: [HILO[k][1], HILO[k][0] + 12], sub: [...a.g].reverse().join(' y ') }; })];
    NOMBRES = [{ t: 'Cuerdas 4ª y 3ª', s: 'trastes ' + rango(RUTAS[0]) }, { t: A2 ? 'Cuerdas 2ª y 1ª' : 'Cuerdas 3ª y 2ª', s: 'trastes ' + rango(RUTAS[1]) }];
    kicker = 'Las notas guía · dos notas por acorde'; desc = `Solo ${A2 ? 'las dos notas de llegada' : 'la 3ª y la 7ª'} de cada acorde · una forma por compás`; vueltasPorRuta = 4;
  } else {
    RUTAS = (c5 ? R5 : R4).slice(0, 4);
    NOMBRES = RUTAS.map((r) => ({ t: 'Ruta desde el traste ' + r[0].min, s: r.map((v) => v.trastes.filter((t) => t !== null).join('-')).join(' → ') }));
    kicker = 'Formas cercanas · ' + (A2 ? 'acompañar sin saltos' : 'drop 2'); desc = `Cuerdas ${c5 ? '5-4-3-2' : '4-3-2-1'} · un acorde por compás · cada ruta, dos vueltas`;
  }
  // --ruta N: solo esa ruta (o ese sitio, en notas guía) durante todo el vídeo
  const soloRuta = args.ruta ? Number(args.ruta) - 1 : undefined;
  if (soloRuta !== undefined) { if (!RUTAS[soloRuta]) throw new Error('no existe la ruta ' + args.ruta); desc = desc.replace(/ · cada ruta, dos vueltas$/, '').replace(/ · una forma por compás$/, '') + (guias ? ' · solo ' + NOMBRES[soloRuta].t.toLowerCase() : ' · solo la ruta ' + args.ruta + ' (desde el traste ' + RUTAS[soloRuta][0].min + ')'); }
  const mov2 = (x, y) => (guias ? x.midi.map((m, i) => (m === y.midi[i] ? null : nombrePc(m % 12) + ' → ' + nombrePc(y.midi[i] % 12))).filter(Boolean).join(', ') || 'no se mueve nada' : movimiento(x, y));
  const V = require('./lib/_proto-ficha-rutas.js')({ AC, TX, C, LOGO, A2, TONO, RUTAS, NOMBRES, kicker, desc, diagrama, movimiento: mov2, INV, nombrePc, ivEn, AL_AIRE, tempos, vueltasPorRuta, guias, soloRuta });
  const h = args.html || path.join(os.tmpdir(), `bonus_video_${A2 ? 'Am' : 'G'}_${args.video}_${args.cuerdas || ''}.html`);
  fs.writeFileSync(h, V.html());
  const { chromium } = require('playwright');
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('file://' + h);
  const out = args.out;
  if (args.foto !== undefined) { await p.evaluate((t) => window.setT(t), Number(args.foto)); await p.screenshot({ path: out }); await b.close(); return console.log('✓ foto', out); }
  const { spawn } = require('child_process');
  // Duración: la entrada + todos los compases + un compás de cola para que el acorde final respire (con fundido).
  const ENT = args.entrada !== undefined ? Number(args.entrada) : 480 / V.BPMS[0], dur = ENT + V.T0[V.NB] + 240 / V.BPMS[V.NB - 1], FPS = 30, nfr = Math.ceil(dur * FPS);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-t', String(dur), '-i', args.audio,
    '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-af', `afade=t=out:st=${(dur - 2).toFixed(2)}:d=2`, '-c:a', 'aac', '-b:a', '192k', '-shortest', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < nfr; i++) {
    await p.evaluate((t) => window.setT(t), i / FPS - ENT);
    const buf = await p.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close();
  console.log('✓ vídeo', out, '·', V.NB, 'compases ·', Math.round(dur), 's ·', RUTAS.map((r) => r.map((v) => v.a.nom + ' ' + v.trastes.map((t) => (t === null ? 'x' : t)).join('-')).join(' → ')).join(' | '));
}
const rango = (r) => { const f = r.flatMap((v) => v.trastes.filter((t) => t !== null)); return Math.min(...f) + ' a ' + Math.max(...f); };
(async () => {
  if (args.video) return video();
  const out = args.out || path.join(os.homedir(), 'Downloads', A2 ? 'Ficha_acorde_Bonus_ii-V-i_Am.pdf' : 'Ficha_acorde_Bonus_ii-V-I_G.pdf');
  const h = path.join(os.tmpdir(), A2 ? 'bonus_iiVi_menor.html' : 'bonus_iiVI.html');
  fs.writeFileSync(h, `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${PAGS.join('')}</body></html>`);
  const { chromium } = require('playwright');
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('file://' + h);
  await p.pdf({ path: out, width: '1920px', height: '1080px', printBackground: true });
  if (args.png) { fs.mkdirSync(args.png, { recursive: true }); for (let i = 0; i < PAGS.length; i++) { await p.evaluate((y) => window.scrollTo(0, y), i * 1080); await p.screenshot({ path: path.join(args.png, 'p' + i + '.png') }); } }
  await b.close();
  console.log('✓', out, '·', PAGS.length, 'páginas');
  console.log('  hilo de notas guía:', HILO.map((v, k) => AC[k].nom + ' ' + v.map((m) => nombrePc(m % 12)).join('+')).join(' → '));
  [R4, R5].forEach((R, i) => R.slice(0, 4).forEach((r, j) => console.log(`  ruta ${i ? '5432' : '4321'}-${j + 1}:`, r.map((v) => v.a.nom + ' ' + v.trastes.map((t) => (t === null ? 'x' : t)).join('-')).join(' → '))));
})();
