// PROTOTIPO (12-07): ejercicios de profesores para vídeos-colaboración (Alberto: "de la lista de ejercicios de profesores
// de guitarra en YouTube, ¿puedes hacer algún ejercicio?… la idea es hacer ejercicios que pueda proponer en
// colaboración"). Solo el EJERCICIO, en nuestro formato: nada de su audio ni de su imagen. Crédito en el vídeo y en la
// descripción (ver memoria project_colaboraciones_profesores).
// Para _proto-tecnica.js (--datos scripts/_proto-colab-data.js --frase iiVIlombardi).
//
// 1. 6CuerdasOnline (Adrián Lombardi), "II V I ARPEGIOS EN TODOS LOS TONOS EJERCICIOS" (youtu.be/N2gma6vrEow, 2017,
//    gratis): sobre una base de bossa a 140, tocar la cuatriada (arpegio de 7ª) de cada acorde de una cadena de ii-V-I
//    que baja por tonos enteros: Dm7 G7 Cmaj7 · Cm7 F7 Bbmaj7 · Bbm7 Eb7 Abmaj7 · Abm7 Db7 Gbmaj7 · Gbm7 B7 Emaj7 ·
//    Em7 A7 Dmaj7, y la otra mitad: Ebm7 Ab7 Dbmaj7 · Dbm7 Gb7 Bmaj7 · Bm7 E7 Amaj7 · Am7 D7 Gmaj7 · Gm7 C7 Fmaj7 ·
//    Fm7 Bb7 Ebmaj7 (un compás por acorde, dos el I). Su consejo: "primero sin la base y poco a poco con ella".
//    Él no fija digitación: aquí cada arpegio va en una posición de un dedo por traste con la tónica en la 6ª o la 5ª,
//    la más cercana a la anterior (sin saltos por el mástil), en corcheas 1-3-5-7-8-7-5-3 (el I, dos veces).
const n = (str, f, d, o = {}) => ({ s: 6 - str, f, d, ...o });
const OPEN = [40, 45, 50, 55, 59, 64];   // índice s: 0 = 6ª … 5 = 1ª
const PC = { C: 0, Db: 1, D: 2, Eb: 3, E: 4, F: 5, Gb: 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
const FORM = { m7: [0, 3, 7, 10], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11] };
const CADENA = ['C', 'Bb', 'Ab', 'Gb', 'E', 'D', 'Db', 'B', 'A', 'G', 'F', 'Eb'];   // tónicas del I (orden del vídeo)
const II = { C: 'D', Bb: 'C', Ab: 'Bb', Gb: 'Ab', E: 'Gb', D: 'E', Db: 'Eb', B: 'Db', A: 'B', G: 'A', F: 'G', Eb: 'F' };
const V = { C: 'G', Bb: 'F', Ab: 'Eb', Gb: 'Db', E: 'B', D: 'A', Db: 'Ab', B: 'Gb', A: 'E', G: 'D', F: 'C', Eb: 'Bb' };

// Arpegio 1-3-5-7-8 en una posición: tónica en la cuerda rs (0 = 6ª, 1 = 5ª) y traste r; caja de 4 trastes [b, b+3]
// (un dedo por traste, dedo = traste − b + 1). Cada nota en la cuerda más grave posible dentro de la caja.
function forma(root, q, rs, r) {
  const midis = [...FORM[q], 12].map(iv => OPEN[rs] + r + iv);
  for (const b of [r - 1, r, r - 2, r - 3]) {
    if (b < 1) continue; const out = []; let s = rs, ok = true;
    for (const m of midis) { while (s < 6 && !(m - OPEN[s] >= b && m - OPEN[s] <= b + 3)) s++; if (s >= 6) { ok = false; break; } out.push({ s, f: m - OPEN[s], fg: m - OPEN[s] - b + 1 }); }
    if (ok) return { b, notas: out };
  }
  return null;
}
// Todas las formas posibles de un acorde con la caja entre los trastes 1 y 12.
const formas = (root, q) => [0, 1].flatMap(rs => { const r0 = ((PC[root] - OPEN[rs]) % 12 + 12) % 12; return [r0, r0 + 12].filter(r => r >= 1 && r <= 11).map(r => forma(root, q, rs, r)).filter(x => x && x.b + 3 <= 12); });
// Elige, acorde a acorde, la forma más cercana a la anterior (por el traste de la caja); la primera, cerca del 5.
function cadena() {
  const acordes = CADENA.flatMap(I => [[II[I], 'm7', 1], [V[I], '7', 1], [I, 'maj7', 2]]);
  let prev = 5; return acordes.map(([root, q, compases]) => { const fs = formas(root, q); const f = fs.reduce((a, x) => (Math.abs(x.b - prev) < Math.abs(a.b - prev) ? x : a)); prev = f.b; return { nombre: root + q, root, q, compases, ...f }; });
}
const ACORDES = cadena();
const arpegio = (a, d) => { const up = a.notas, idx = [0, 1, 2, 3, 4, 3, 2, 1]; return [...Array(a.compases)].flatMap(() => idx.map(i => ({ ...n(6 - up[i].s, up[i].f, d, { fg: up[i].fg }), pos: a.nombre, cap: a.nombre }))); };
const LAP = d => ACORDES.flatMap(a => arpegio(a, d));
const TEMPOS = [60, 70, 80, 90, 100, 110, 120, 130, 140];   // 140 = el tempo de su base; de 10 en 10 desde 60 (Alberto 12-07: "hay que hacer más tempos")
const npb = 2;   // corcheas
const PAUTAS = ['Di el nombre del acorde antes de tocarlo: así no te pierdes en la cadena', 'Tónica (en rojo) siempre con el dedo que marca la forma',
  'Del V al I, mira dónde cae la 3ª del acorde nuevo: suele estar a un traste', 'Primero sin prisa: lo importante es no perder el acorde que suena',
  'Un dedo por traste: la mano casi no se mueve entre acordes', 'Quédate en el tempo en que te salga limpio: no es una prueba de velocidad'];

// 2. José Luis Arrazola (@joseluisarrazola), "SIETE EJERCICIOS para mejorar nuestros LIGADOS + PDF" (youtu.be/cRAHxQYzaLY,
//    2024, PDF gratis en la descripción: "Ejercicios con Ligados", ♩=120). Transcrito del PDF compás a compás:
//    1 tirón a la 3ª al aire (corcheas, G mayor) · 2 martillo y 3 tirón por la 3ª (corcheas, cada pareja 4 veces) ·
//    4 cromático 1-2-3-4 de la 6ª a la 1ª y vuelta 5-4-3-2 (semicorcheas) · 5 dedos 1-3-4 en tresillos por 6ª-3ª ·
//    6 (H P P H H) y 7 (P H H P P) en seisillos por la escala de C mayor, 3ª, 2ª y 1ª cuerda.
//    El 4 y el 5 dicen "SIGUE POR EL MÁSTIL": aquí, el 4 dos veces (desde el traste 1 y desde el 2) y el 5 cuatro (1 a 4).
//    Digitación (el PDF no la da): un dedo por traste; parejas de tono 1-3 y de semitono 1-2; tres notas por cuerda como
//    en el resto del canal (DEDO3); el 1, todo con el dedo 1. Alberto 12-07: no se muestran.
const DEDO3 = fs => (fs[1] - fs[0] === 2 && fs[2] - fs[1] === 1 ? [1, 3, 4] : [1, 2, 4]);
const LIG_EJ = [['al aire', '1 · TIRÓN A LA CUERDA AL AIRE'], ['martillo', '2 · MARTILLO'], ['tirón', '3 · TIRÓN'], ['cromático', '4 · CROMÁTICO 1-2-3-4'],
  ['1-3-4', '5 · DEDOS 1-3-4 EN TRESILLOS'], ['H P P H H', '6 · H P P H H EN SEISILLOS'], ['P H H P P', '7 · P H H P P EN SEISILLOS']];
const ligArrazola = (() => {
  // 12-07 (Alberto: "no pongas los dedos"): sin dedos en el mástil ni en la tablatura (fg vacío: el cálculo de arriba se
  // queda por si algún día se quieren).
  const o = []; const nt = (e, k, str, f, d, fg, lig) => o.push(n(str, f, d, { fg: '', pos: `${e}.${k}`, cap: LIG_EJ[e - 1][1], ...(lig ? { lig } : {}) }));
  // 1: 12-0 11-0 9-0 7-0 | 9-0 7-0 5-0 4-0 | 5-0 4-0 2-0 4-0, en la 3ª
  [[12, 11, 9, 7], [9, 7, 5, 4], [5, 4, 2, 4]].forEach((cp, k) => cp.forEach(f => { nt(1, k, 3, f, .5, 1); nt(1, k, 3, 0, .5, 0, 'P'); }));
  const par = (a, b) => (Math.abs(b - a) === 1 ? 2 : 3);
  // 2: martillo, cada pareja 4 veces (un compás); 3: tirón
  [[2, 4], [4, 5], [5, 7], [7, 9], [9, 10], [10, 12]].forEach(([a, b], k) => { for (let r = 0; r < 4; r++) { nt(2, k, 3, a, .5, 1); nt(2, k, 3, b, .5, par(a, b), 'H'); } });
  [[4, 2], [5, 4], [7, 5], [9, 7], [10, 9], [12, 10]].forEach(([a, b], k) => { for (let r = 0; r < 4; r++) { nt(3, k, 3, a, .5, par(a, b)); nt(3, k, 3, b, .5, 1, 'P'); } });
  // 4: subiendo 1-2-3-4 por 6ª..1ª, en la 1ª sigue con 5-4-3-2 y baja 5-4-3-2 por 2ª..6ª (dedos 4-3-2-1)
  [0, 1].forEach(t => { const sube = s => [1, 2, 3, 4].forEach((f, i) => nt(4, `${t}s`, s, f + t, .25, f, i ? 'H' : 0)), baja = s => [5, 4, 3, 2].forEach((f, i) => nt(4, `${t}b`, s, f + t, .25, f - 1, i ? 'P' : 0));
    [6, 5, 4, 3, 2, 1].forEach(sube); [1, 2, 3, 4, 5, 6].forEach(baja); });
  // 5: 1-3-4 en tresillos, 6ª a 3ª, y un traste más arriba cada compás
  [0, 1, 2, 3].forEach(t => [6, 5, 4, 3].forEach(s => [1, 3, 4].forEach((f, i) => nt(5, t, s, f + t, 1 / 3, f, i ? 'H' : 0))));
  // 6 y 7: tres notas de C mayor en una cuerda, cada grupo dos veces; 6 = a c b a b c (H P P H H), 7 = c a b c b a (P H H P P)
  const TRIOS = [[3, [2, 4, 5]], [3, [4, 5, 7]], [3, [5, 7, 9]], [2, [3, 5, 6]], [2, [5, 6, 8]], [2, [6, 8, 10]], [1, [3, 5, 7]], [1, [5, 7, 8]]];
  [[6, [0, 2, 1, 0, 1, 2], ['H', 'P', 'P', 'H', 'H']], [7, [2, 0, 1, 2, 1, 0], ['P', 'H', 'H', 'P', 'P']]].forEach(([e, idx, ligs]) =>
    TRIOS.forEach(([s, fs], k) => { const dd = DEDO3(fs); for (let r = 0; r < 2; r++) idx.forEach((i, j) => nt(e, k, s, fs[i], 1 / 6, dd[i], j ? ligs[j - 1] : 0)); }));
  return o;
})();
const RAIZ_LIG = { 1: 7, 2: 0, 3: 0, 4: -1, 5: -1, 6: 0, 7: 0 };   // 1 en G mayor (F#), 2-3 con F natural (C), 6-7 en C (el PDF lo marca), 4-5 cromáticos
const TEMPOS_LIG = [60, 70, 80, 90, 100, 110, 120];   // 120 = el tempo del PDF
const PAUTAS_LIG = ['Ataca solo la primera nota de cada ligado: el resto, con la mano izquierda', 'Las dos notas del ligado tienen que sonar igual de fuerte',
  'En el tirón, tira de la cuerda un poco hacia abajo: no levantes el dedo sin más', 'El martillo cae con la punta del dedo, justo detrás del traste',
  'Deja los dedos cerca de la cuerda: cuanto menos se levantan, más rápido llegan', 'Quédate en el tempo en que te salga limpio: no es una prueba de velocidad'];

// 12-07 (Alberto: "no quiero un vídeo para todos, quiero un vídeo para cada tipo de ejercicio (son 7); los tempos de 5 en
// 5 y terminando rápido pero no imposible"): un vídeo por ejercicio. Todos acaban en 120, el tempo del PDF (además, la
// base solo va de 5 en 5 hasta 120); empiezan más abajo cuantas más notas por pulso. Los que duran menos de 6 compases
// se tocan dos veces por tempo (el 1, el 5, el 6 y el 7), para que cada tempo dé tiempo a asentarse.
const LIG_FIG = { 1: ['CORCHEAS', 2, 60], 2: ['CORCHEAS', 2, 60], 3: ['CORCHEAS', 2, 60], 4: ['SEMICORCHEAS', 4, 50], 5: ['TRESILLOS', 3, 50], 6: ['SEISILLOS', 6, 40], 7: ['SEISILLOS', 6, 40] };   // seisillos desde 40, antes tresillos a 50-70 (ver TRES)
const LIG_TIT = { 1: 'Ligados 1: tirón a la cuerda al aire', 2: 'Ligados 2: martillo por la cuerda', 3: 'Ligados 3: tirón por la cuerda', 4: 'Ligados 4: cromático 1-2-3-4',
  5: 'Ligados 5: dedos 1-3-4 en tresillos', 6: 'Ligados 6: H P P H H en seisillos', 7: 'Ligados 7: P H H P P en seisillos' };
const LIG_VIDEOS = Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(e => {
  const solo = ligArrazola.filter(it => it.pos.split('.')[0] === String(e)).map(({ cap, ...it }) => it), beats = solo.reduce((a, it) => a + it.d, 0);
  const vuelta = beats < 24 - 1e-6 ? [...solo, ...solo] : solo, [fig, npb, desde] = LIG_FIG[e], T = []; for (let b = desde; b <= 120; b += 5) T.push(b);
  // 12-07 (Alberto: "hay que indicar que no son seisillos al principio… empezar poniendo tresillos explicando que es para
  // hacerlo lento e indicar cuando cambia a seisillos"): el 6 y el 7 empiezan en TRESILLOS a 50, 60 y 70 (las mismas notas
  // a tres por pulso, una sola pasada: dura lo mismo que dos en seisillos) y a 40 pasan a seisillos. Bases reales.
  const TRES = npb === 6 ? [50, 60, 70] : [], lenta = solo.map(it => ({ ...it, d: 1 / 3 }));
  const PL = [...TRES.map(bpm => ({ bpm, d: 1 / 3, npb: 3, v: lenta, fig: 'TRESILLOS', pag: 8 })), ...T.map(bpm => ({ bpm, d: 1 / npb, npb, v: vuelta, fig, pag: npb >= 4 ? 4 : 8 }))];
  return [`ligados${e}Arrazola`, { title: LIG_TIT[e], name: 'Ejercicio de José Luis Arrazola', sostenidos: true,
    raizPorPos: Object.fromEntries(solo.map(it => [it.pos, RAIZ_LIG[e]])), fretMin: 1, fretMax: 12,
    seguido: true, porPosicion: true, noRest: true, avisoTempo: true, captionChico: true, rowLabel: ' ',
    // 12-07 (Alberto): pista de lo que viene: las notas del grupo siguiente de fantasma, 2 pulsos antes (1 en los
    // seisillos, donde cada grupo dura 2 pulsos).
    pistaSiguiente: npb === 6 ? 1 : 2, pistaTodas: true, ...(npb === 6 ? { entradaCorta: true } : {}),   // a 25 bpm, 8 pulsos de cuenta serían 19 s
    plan: PL.map(({ bpm, d, npb: k }) => ({ bpm, d, npb: k })), vueltas: PL.map(t => t.v), capVueltas: PL.map(t => t.fig), paginas: PL.map(t => t.pag),
    rotulo: TRES.length ? 'Para ir despacio, empieza en tresillos; a 40 bpm pasa a seisillos' : 'Empieza en el tempo que te salga limpio: sube 5 bpm en cada vuelta', rotuloUnCompas: true, pautas: PAUTAS_LIG }];
}));

module.exports = {
  ...LIG_VIDEOS,
  ACORDES,
  iiVIlombardi: { title: 'ii-V-I: arpegios en todos los tonos', name: 'Ejercicio de Adrián Lombardi (6CuerdasOnline)',
    flats: true, raizPorPos: Object.fromEntries(ACORDES.map(a => [a.nombre, PC[a.root]])),
    fretMin: 1, fretMax: 13,
    // Tira arriba con el ii-V-I en curso y el acorde que suena encendido (Alberto 12-07: "mostrar el nombre del acorde
    // que suena en cada momento").
    tiraFina: true, intervaloPlaca: true,
    tiraAcordes: pos => { const i = Math.max(0, ACORDES.findIndex(a => a.nombre === pos)), g = Math.floor(i / 3) * 3;
      return ACORDES.slice(g, g + 3).map((a, k) => ({ label: a.nombre, sub: ['ii', 'V', 'I · 2 compases'][k], pos: a.nombre, ...(k === 2 ? { w: 250 } : {}) })); },
    // 12-07 (Alberto: "el acorde I que tiene dos compases se dibuje más largo… para que se sepa que va a sonar dos
    // veces"): la caja del I, el doble de ancha y con "2 compases".
    // 12-07 (Alberto): el nombre de la nota dentro (el dedo ya está bajo la tablatura) y pista de la tónica del acorde
    // siguiente medio compás antes.
    seguido: true, porPosicion: true, noRest: true, avisoTempo: true, captionChico: true, pistaSiguiente: 2, deletrear: true,
    plan: TEMPOS.map(bpm => ({ bpm, d: 0.5, npb })), vueltas: TEMPOS.map(() => LAP(0.5)), capVueltas: TEMPOS.map(() => 'CORCHEAS'), paginas: TEMPOS.map(() => 16),
    rotulo: 'Empieza en el tempo que te salga limpio: el tempo sube en cada vuelta a los 12 tonos', rotuloUnCompas: true, pautas: PAUTAS },
  ligadosArrazola: { title: 'Siete ejercicios de ligados', name: 'Ejercicios de José Luis Arrazola', sostenidos: true,   // como en el PDF (F#, C#…)
    raizPorPos: Object.fromEntries(ligArrazola.map(it => [it.pos, RAIZ_LIG[it.pos.split('.')[0]]])),
    fretMin: 1, fretMax: 12, tiraFina: true,
    tiraAcordes: pos => LIG_EJ.map(([sub], k) => ({ label: `Ej. ${k + 1}`, sub, pos: String(pos).split('.')[0] === String(k + 1) ? pos : `${k + 1}` })),
    seguido: true, porPosicion: true, noRest: true, avisoTempo: true, captionChico: true, rowLabel: ' ',
    plan: TEMPOS_LIG.map(bpm => ({ bpm, d: 0.5, npb: 2 })), vueltas: TEMPOS_LIG.map(() => ligArrazola), paginas: TEMPOS_LIG.map(() => 4),
    rotulo: 'Empieza en el tempo que te salga limpio: el tempo sube en cada vuelta a los 7 ejercicios', rotuloUnCompas: true, pautas: PAUTAS_LIG },
};
