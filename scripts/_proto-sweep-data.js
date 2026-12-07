// PROTOTIPO (12-03, Alberto: "de este pdf puedes generarme un ejercicio progresivo?", ~/Downloads/1 Sweep.pdf):
// estudio de sweep picking con tapping sobre Am – G – F – E (cadencia andaluza), en tresillos de corchea (♩ = 60 en el
// PDF). Cada arpegio sube barriendo de la 6ª a la 1ª, hace tapping en la 1ª y vuelve con dos pull-offs; el compás
// siguiente baja tres notas y cierra con negras con vibrato (en G y F, bajando cromático por la 5ª). Final en E con
// bends de un tono en la 2ª (doble cuerda con la 1ª en el 17).
// Para _proto-tecnica.js (--datos scripts/_proto-sweep-data.js --frase sweepAndaluz): una vuelta entera por tempo, sin
// parar, con el aviso de cambio de tempo junto al metrónomo (como el Spider progresivo). En el mástil solo se ven las
// notas del acorde que suena (it.pos = acorde, con P.plan y P.porPosicion) y arriba a la izquierda, el acorde.
const T = 1 / 3;
const n = (str, f, d, o = {}) => ({ s: 6 - str, f, d, fg: '', ...o });   // str: 1 = mi aguda … 6 = mi grave; fg '' = sin dedo (se ve la nota sin plaquita)
const acorde = (cap, its) => its.map(it => ({ ...it, pos: cap, cap }));
// Barrido de ida y vuelta: notas [cuerda, traste] subiendo; las tres últimas de la 1ª son tapping + 2 pull-offs.
const barrido = (notas, tap) => { const [ult2, ult1] = notas.slice(-2); return [...notas.map(([s, f]) => n(s, f, T)), n(1, tap, T, { lig: 'T', fg: 'T' }), n(1, ult1[1], T, { lig: 'P' }), n(1, ult2[1], T, { lig: 'P' })]; };
const tres = (notas) => notas.map(([s, f]) => n(s, f, T));

const ESTUDIO = [
  ...acorde('Am', [...barrido([[6, 5], [5, 3], [5, 7], [4, 7], [3, 5], [3, 9], [2, 10], [1, 8], [1, 12]], 17),
    ...tres([[2, 10], [3, 9], [4, 10]]), n(5, 12, 1), n(2, 10, 1, { vib: true }), n(1, 17, 1, { vib: true })]),
  ...acorde('G', [...barrido([[6, 3], [5, 2], [5, 5], [4, 5], [3, 4], [3, 7], [2, 8], [1, 7], [1, 10]], 15),
    ...tres([[2, 8], [3, 7], [4, 9]]), n(5, 10, 1, { vib: true }), n(5, 9, 1, { vib: true }), n(5, 8, 1, { vib: true })]),
  ...acorde('F', [...barrido([[6, 1], [6, 5], [5, 3], [5, 8], [4, 7], [3, 5], [2, 6], [1, 5], [1, 8]], 13),
    ...tres([[2, 6], [3, 5], [4, 7]]), n(5, 8, 1, { vib: true }), n(5, 7, 1, { vib: true }), n(5, 6, 1, { vib: true })]),
  ...acorde('E', [...barrido([[6, 0], [6, 4], [5, 2], [5, 7], [4, 6], [3, 4], [2, 5], [1, 4], [1, 7]], 12),
    ...tres([[2, 5], [3, 4], [4, 6]]), n(5, 7, 1, { vib: true }), n(6, 0, 1), n(4, 2, 1),
    // Final: mi al aire y bends de un tono en la 2ª (re → mi), los dos últimos con el la del 17 en la 1ª.
    n(6, 0, 1), n(2, 15, 1, { bend: 2, vib: true }), n(2, 15, 1, { bend: 2, vib: true, also: [n(1, 17, 0)] }), n(2, 15, 1, { bend: 2, vib: true, also: [n(1, 17, 0)] }),
    n(2, 15, 4, { bend: 2, vib: true, also: [n(1, 17, 0)] })]),
  // Dos compases de respiro (el PDF acaba con un compás vacío): en el último, el aviso del tempo que viene.
  { r: true, d: 4, pos: 'E', cap: '' }, { r: true, d: 4, pos: 'E', cap: '' },
];

// Tempos (12-03, Alberto: "el primero creo que mejor en 60", el del PDF y el de su grabación): de 60 a 100 de 5 en 5.
// Luego (12-03): "mejor empezar a 50" → de 50 a 100.
const TEMPOS = [50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100];
const npb = ESTUDIO.filter(it => !it.r).length / ESTUDIO.reduce((a, it) => a + it.d, 0);
const PAUTAS = ['Púa en un solo gesto: deja que caiga de cuerda en cuerda, sin pulsar cada nota',
  'Que no suenen juntas: levanta cada dedo en cuanto pasas a la cuerda siguiente', 'Muñeca suelta: el barrido sale del antebrazo, sin apretar',
  'Tapping firme y pull-off tirando un poco hacia abajo, para que suene igual de fuerte', 'Mismo volumen en todas las notas: ni acentos ni huecos',
  'Quédate en el tempo en que te salga limpio: no es una prueba de velocidad'];

// ---- Sweep de medio arpegio (12-05, Alberto: ~/Downloads/1 Sweep medio arpegio.pdf, ♩ = 120 en el PDF) ----
// La misma cadencia Am – G – F – E, pero en las tres cuerdas agudas: cada tresillo arranca arriba con un pull-off en la 1ª
// (12→8 en Am), baja barriendo 2ª-3ª y vuelve a subir 2ª-1ª; dos veces por compás, dos compases por acorde. Cierra con
// negras B A G# A en la 1ª (sobre E) y E – A con vibrato (resuelve en Am).
const medio = (alta, baja, s2, s3) => [n(1, alta, T), n(1, baja, T, { lig: 'P' }), n(2, s2, T), n(3, s3, T), n(2, s2, T), n(1, baja, T)];
const compasMedio = (...a) => [...medio(...a), ...medio(...a)];
const MEDIO = [
  ...acorde('Am', [...compasMedio(12, 8, 10, 9), ...compasMedio(12, 8, 10, 9)]),
  ...acorde('G', [...compasMedio(10, 7, 8, 7), ...compasMedio(10, 7, 8, 7)]),
  ...acorde('F', [...compasMedio(8, 5, 6, 5), ...compasMedio(8, 5, 6, 5)]),
  ...acorde('E', [...compasMedio(7, 4, 5, 4), ...compasMedio(7, 4, 5, 4), n(1, 7, 1), n(1, 5, 1), n(1, 4, 1), n(1, 5, 1)]),
  ...acorde('Am', [n(1, 12, 1, { vib: true }), n(1, 17, 3, { vib: true })]),
  { r: true, d: 4, pos: 'Am', cap: '' }, { r: true, d: 4, pos: 'Am', cap: '' },
];
// Tempos: la mitad del PDF hasta el del PDF, de 5 en 5 (60 → 120).
const TEMPOS_MEDIO = [60, 65, 70, 75, 80, 85, 90, 95, 100, 105, 110, 115, 120];
const npbMedio = MEDIO.filter(it => !it.r).length / MEDIO.reduce((a, it) => a + it.d, 0);
const PAUTAS_MEDIO = ['Pull-off arriba y la púa baja de un solo gesto por la 2ª y la 3ª', 'Al volver, la púa sube 2ª-1ª también de un gesto: dos barridos por tresillo doble',
  'Que no suenen juntas: apaga cada cuerda al dejarla', 'El pull-off, tirando un poco hacia abajo, que suene igual que las notas con púa',
  'Mismo volumen y mismo reparto en los tres golpes del tresillo', 'Quédate en el tempo en que te salga limpio: no es una prueba de velocidad'];

module.exports = {
  sweepMedio: { title: 'Sweep picking de medio arpegio · Am – G – F – E', name: 'Barrido en tres cuerdas con pull-off (tresillos)', rootPc: 9, triadas: true, sinFormas: true, intervalos: true, raizPorPos: { Am: 9, G: 7, F: 5, E: 4 }, sostenidos: true,
    fretMin: 3, fretMax: 18,
    seguido: true, porPosicion: true, noRest: true, avisoTempo: true, captionChico: true,
    plan: TEMPOS_MEDIO.map(bpm => ({ bpm, d: T, npb: npbMedio })), vueltas: TEMPOS_MEDIO.map(() => MEDIO), capVueltas: TEMPOS_MEDIO.map(() => 'TRESILLOS'), paginas: TEMPOS_MEDIO.map(() => 8),
    rotulo: 'Empieza en el tempo que te salga limpio: el tempo sube en cada vuelta', rotuloUnCompas: true, pautas: PAUTAS_MEDIO,
    tiraAcordes: [['Am', 'A · C · E'], ['G', 'G · B · D'], ['F', 'F · A · C'], ['E', 'E · G# · B']].map(([label, sub]) => ({ label, sub, pos: label })) },
  sweepAndaluz: { title: 'Sweep picking con tapping · Am – G – F – E', name: 'Estudio de arpegios en barrido (tresillos)', rootPc: 9, triadas: true, sinFormas: true, intervalos: true, raizPorPos: { Am: 9, G: 7, F: 5, E: 4 }, sostenidos: true, pautaY: 600,   // sostenidos: G#, F#, D# como en el PDF; pauta arriba: los bends de la tablatura llegan a su sitio de siempre
   
    fretMin: 1, fretMax: 18,   // mástil fijo todo el vídeo (Alberto 12-03: "que permanezca siempre igual")
    seguido: true, porPosicion: true, noRest: true, avisoTempo: true, captionChico: true,
    plan: TEMPOS.map(bpm => ({ bpm, d: T, npb })), vueltas: TEMPOS.map(() => ESTUDIO), capVueltas: TEMPOS.map(() => 'TRESILLOS'), paginas: TEMPOS.map(() => 8),
    rotulo: 'Empieza en el tempo que te salga limpio: el tempo sube en cada vuelta', rotuloUnCompas: true, pautas: PAUTAS,
    tiraAcordes: [['Am', 'A · C · E'], ['G', 'G · B · D'], ['F', 'F · A · C'], ['E', 'E · G# · B']].map(([label, sub]) => ({ label, sub, pos: label })) },
};
