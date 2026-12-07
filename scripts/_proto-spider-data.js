// PROTOTIPO: las 12 secuencias del reto anual del Spider (PDF de generate-spider-pdf.py, un mes cada una), escritas
// como "frases" para _proto-frases.js (--datos scripts/_proto-spider-data.js). Idea de Alberto (2026-10-25): un vídeo
// explicativo por secuencia, no por combinación, así que todas usan la combinación 1-2-3-4 de ejemplo; el dedo N
// pisa el traste pos + N - 1 (un dedo por traste). Sin escala de fondo ni tónica (rootPc -1): solo cuentan los dedos.
// Las vueltas que suben y bajan tienen 48 notas y van paginadas (pagina: 16 pulsos = 4 compases por página; 8 en
// tresillos y semicorcheas, que meten el doble de notas por pulso).
const n = (str, f, d, o = {}) => ({ s: 6 - str, f, d, ...o });
const T = 1 / 3;
const COMBO = [1, 2, 3, 4];

// Un grupo de cuatro notas en una cuerda; o(k) da las opciones de la nota k (0-3) del grupo.
const grupo = (str, pos, d, o = () => ({}), dedos = COMBO) => dedos.map((fg, k) => n(str, pos + fg - 1, d, { fg, ...o(k) }));
const sube = [6, 5, 4, 3, 2, 1], baja = [1, 2, 3, 4, 5, 6];
const ida = (pos, d, o, dedos = COMBO) => [...sube.flatMap(s => grupo(s, pos, d, o, dedos)), ...baja.flatMap(s => grupo(s, pos, d, o, [...dedos].reverse()))];
// Orden del calendario del PDF (generate-spider-pdf.py, COMBINACIONES): día N = combinación N.
const DIGITACIONES = ['1234', '4321', '1243', '2134', '3421', '4312', '1342', '1432', '2143', '2341', '2431', '3412', '1324',
  '3124', '3214', '4123', '4213', '4231', '1423', '2314', '3241', '4132', '2413', '3142'].map(x => [...x].map(Number));
const POS = 5;   // trastes 5 a 8: un dedo por traste sin estirar y con todos los números de una cifra en la tablatura

// Semicorcheas (Alberto, 11-09): con SPIDER_SEMI=1 las secuencias en corcheas pasan a semicorcheas (los tresillos se
// quedan en tresillos, que es de lo que va la 8) y se pagina cada 8 pulsos. Para tocarlas de 60 a 130 de 5 en 5: a 60
// son 4 notas/s, nivel bajo; los de nivel alto que suban el tempo con las bases de TodoRitmos. Sin la variable, todo
// queda en corcheas como en el primer lote (60-120).
const SEMI = process.env.SPIDER_SEMI === '1';
const C = SEMI ? 0.25 : 0.5;
// Rótulo durante la cuenta de entrada (11-09, Alberto): lo habitual es subir y bajar en una posición y correr un traste,
// hasta el 12, y volver. Todas menos la 7, que ya va de desplazarse (y el vídeo del recorrido, que lo enseña tocado).
const ROTULO = 'Cuando te salga limpio: corre un traste en cada vuelta, hasta el 12 y vuelta';
const base = (nombre, o) => ({ title: 'Spider · reto anual de calentamiento', name: nombre, rootPc: -1, pagina: SEMI ? 8 : 16, ...(SEMI ? { rotulo: ROTULO } : {}), ...o });

// RECORRIDO PROGRESIVO (12-03, Alberto, vídeos del regalo de año nuevo): un vídeo por secuencia que ENSEÑA el ejercicio
// y sirve a cualquier nivel: "desde un ritmo lento para iniciación hasta uno superrápido de estrella", recorriendo el
// mástil de izquierda a derecha y vuelta, y el tempo sube también en la ida y en la vuelta. Los de noviembre no le
// convencieron "por no ser incremental" (de 5 en 5 en posición fija apenas se notaba); la base, mejor que metrónomo.
// Reglas (todas aprobadas por Alberto el 12-03):
// - "Se trabaja sólo un patrón": la misma digitación a la ida y a la vuelta (1-2-3-4; 4-3-2-1 en los ligados
//   descendentes); al acabar una pasada se corre un traste y se vuelve en sentido contrario.
// - Corcheas 60→120 de 10 en 10 (4 posiciones por tempo) y semicorcheas 70→180 (8 posiciones por tempo: a 180 son 12
//   notas/s), así cada tempo dura lo mismo en pulsos y el mástil se recorre sin cortes. Tresillos: tresillos 60→120 y
//   seisillos 70→120. Repaso combinado: una sola fase 60→140.
// - Cambio de tempo sin parada (aviso junto al metrónomo), flecha de sentido, dedo dentro del círculo.
// _proto-tecnica.js --tramos 0,6,16 saca solo esos tempos (clips de prueba).
const rango = (a, b) => [...Array((b - a) / 10 + 1)].map((_, i) => a + 10 * i);
const fase = (bpms, d, np, cap) => bpms.map(bpm => ({ bpm, d, np, cap }));
// Topes (12-03, Alberto: "no son ejercicios de rapidez sino de calentamiento… no hay que quedarse cortos, pero no hace
// falta una supervelocidad"): semicorcheas hasta 130 (8,7 notas/s); los ligados, que cuestan menos, hasta 140; los
// saltos de cuerda hasta 120; seisillos hasta 90; el repaso, 60→130.
const PLAN_HASTA = (tope, np = 4) => [...fase(rango(60, 120), 0.5, np, 'CORCHEAS'), ...fase(rango(70, tope), 0.25, 2 * np, 'SEMICORCHEAS')];   // np: posiciones por tempo en corcheas
const PLAN = PLAN_HASTA(130);
// Camino de posiciones (traste del dedo 1): 1, 2… hasta max y vuelta; max = 9 si la pasada ocupa 4 trastes (meñique al 12).
const camino = (max) => k => { const per = 2 * (max - 1), m = k % per; return m <= max - 1 ? m + 1 : per - m + 1; };
// unidad(p, d, vuelta): lo que se toca en una posición (vuelta = pasada de regreso, 0/1).
// inicio (12-03, Alberto: ¿lo aprobaría un profesional como calentamiento diario?): NO se empieza en el traste 1 en frío
// (trastes más anchos, la mano más abierta), sino en la zona media: dedo 1 en el 5, sube hasta el 12, baja al 1 y vuelve.
// En la diagonal (dedo 1 del 1 al 4) se empieza en el 3.
// o.porBloque (12-06, Alberto sobre los 3 nuevos: "salen muchas notas marcadas que no sé por qué", "la que sale no es la
// siguiente que se va a hacer"): cuando la misma posición se toca varias veces en la vuelta con cuerdas distintas
// (diagonal cruzada, cambios de posición), cada visita lleva it.bloque y el mástil enseña solo las notas de ESA visita;
// sin él se veían juntas todas las de la posición. Los 24 Spider y las 12 secuencias no lo usan: salen igual.
const recorridoProgresivo = (nombre, unidad, o = {}) => { const plan = o.plan || PLAN, max = o.max || 9, C = camino(max), k0 = (o.inicio || (max >= 9 ? 5 : 3)) - 1; let k = k0;
  // mueve: hacia dónde se corre el traste después (+1 hacia el 12, -1 hacia el 1); giro: la posición donde cambia el
  // sentido (al llegar al 12 y al volver al 1). Para la flecha de arriba (Alberto 12-03, P.flechaDesplaza).
  const dirOf = j => Math.sign(C(j + 1) - C(j));
  const vueltas = plan.map(t => [...Array(t.np)].flatMap(() => { const p = C(k), u = unidad(p, t.d, k % 2, k), mueve = dirOf(k), giro = k > k0 && dirOf(k - 1) !== mueve; k++; return u.map(it => ({ ...it, pos: p, mueve, giro, ...(o.porBloque ? { bloque: k - 1 } : {}) })); }));
  // notas por pulso de cada tempo (fila de tempos de abajo: notas/s)
  const npb = vueltas.map(v => v.filter(it => !it.r).length / v.reduce((a, it) => a + it.d, 0));
  return base(nombre, { seguido: true, porPosicion: true, plan: plan.map((t, i) => ({ ...t, npb: npb[i] })), vueltas, capVueltas: plan.map(t => t.cap),
    paginas: plan.map(t => o.pagina ? o.pagina(t) : (t.d < 0.5 ? 8 : 16)),
    rotulo: 'Empieza en el tempo que te salga limpio: el tempo sube cada pocos trastes', rotuloUnCompas: true,
    // Aviso del cambio de tempo (Alberto 12-03: "una señal visual que avise en el cambio de ritmo… sin que haya parada,
    // para que el ejercicio fluya"): sin compás de respiro; en el último compás de cada tempo, junto a los bpm,
    // "▲ 70 bpm en 3…", y en el primero del tempo nuevo los bpm en rojo. Se toca sin parar.
    noRest: true, avisoTempo: true, soloDedo: true, captionChico: true, flechaDesplaza: true,
    // Pautas de cuerpo (12-03: lo que un profesional pediría en un calentamiento diario): una por tempo, en rueda.
    pautas: PAUTAS, ...(o.extra || {}) }); };
const PAUTAS = ['Presión mínima: aprieta lo justo para que la nota suene limpia', 'Hombros y muñeca sueltos, y respira',
  'Dedos cerca de las cuerdas: no los levantes de más', 'Pulgar relajado detrás del mástil, sin apretar',
  'Si notas tensión o molestia, para y baja el tempo', 'Quédate en el tempo en que te salga limpio: no es una prueba de velocidad'];
const cuerdas = (orden, p, d, o, dedos) => orden.flatMap(s => grupo(s, p, d, o, dedos));
const acentuaPulso = (its) => { let at = 0; return its.map(it => { const r = Math.abs(at - Math.round(at)) < 1e-6 ? { ...it, acc: true } : it; at += it.d; return r; }); };

module.exports = {
  // ── Recorrido progresivo (12-03): las 12 secuencias del reto, un vídeo cada una ──
  // 1. Cuerda a cuerda: 1-2-3-4 de la 6ª a la 1ª, se corre un traste y 1-2-3-4 de la 1ª a la 6ª.
  cuerdaProg: recorridoProgresivo('Secuencia 1 · Cuerda a cuerda (1-2-3-4)', (p, d, v) => cuerdas(v ? baja : sube, p, d)),
  // Las 24 digitaciones (12-04, Alberto: "uno completo progresivo para cada digitación… una lista de Spider dentro de
  // calentamiento… tener un vínculo para cada uno y en un futuro referenciarlos" desde métodos o una web de ejercicios).
  // Como la secuencia 1 (cuerda a cuerda, recorrido desde el traste 5, 60→130) pero con la digitación del día N del
  // PDF (DIGITACIONES[N-1]); se descartó un solo vídeo con las 24 seguidas. spiderD01Prog … spiderD24Prog.
  ...Object.fromEntries(DIGITACIONES.map((d, i) => [`spiderD${String(i + 1).padStart(2, '0')}Prog`,
    recorridoProgresivo(`Spider ${d.join('-')} · día ${i + 1} del reto`, (p, dd, v) => cuerdas(v ? baja : sube, p, dd, undefined, d))])),
  // 2. Diagonal: cada cuerda un traste más arriba (6ª en p…p+3, 1ª en p+5…p+8); de vuelta, la diagonal al revés desde la
  // posición siguiente. Ocupa 9 trastes: el dedo 1 va del 1 al 4 y vuelve (la 1ª cuerda llega al 12).
  diagonalProg: recorridoProgresivo('Secuencia 2 · Diagonal ascendente (1-2-3-4)', (p, d, v) => (v ? baja : sube).flatMap(s => grupo(s, p + 6 - s, d)), { max: 4 }),
  // 3. Salto de una cuerda: 6-4, 5-3, 4-2, 3-1 y de vuelta 1-3, 2-4, 3-5, 4-6.
  salto1Prog: recorridoProgresivo('Secuencia 3 · Salto de una cuerda (1-2-3-4)', (p, d, v) => cuerdas(v ? [1, 3, 2, 4, 3, 5, 4, 6] : [6, 4, 5, 3, 4, 2, 3, 1], p, d), { plan: PLAN_HASTA(120, 3) }),   // 32 notas por pasada: 3 posiciones por tempo, para que dure como los demás
  // 4. Araña en dos cuerdas: dedos 1 y 3 en una, 2 y 4 en la otra, y cruzados; pares 6-5, 4-3, 2-1 (de vuelta 1-2, 3-4, 5-6).
  dosCuerdasProg: recorridoProgresivo('Secuencia 4 · Araña en dos cuerdas (1-2-3-4)', (p, d, v) => (v ? [[1, 2], [3, 4], [5, 6]] : [[6, 5], [4, 3], [2, 1]]).flatMap(([a, b]) =>
    [[a, b, a, b], [b, a, b, a]].flatMap(cs => cs.map((s, k) => n(s, p + k, d, { fg: k + 1 }))))),
  // 5. Ligados ascendentes: se pulsa el 1 y 2-3-4 de martillo, en todas las cuerdas.
  ligAscProg: recorridoProgresivo('Secuencia 5 · Ligados ascendentes (1-2-3-4)', (p, d, v) => cuerdas(v ? baja : sube, p, d, k => (k ? { lig: 'H' } : {})), { plan: PLAN_HASTA(140) }),
  // 6. Ligados descendentes: se pulsa el 4 y 3-2-1 tirando (pull-off), en todas las cuerdas; empieza por la 1ª.
  ligDescProg: recorridoProgresivo('Secuencia 6 · Ligados descendentes (4-3-2-1)', (p, d, v) => cuerdas(v ? sube : baja, p, d, k => (k ? { lig: 'P' } : {}), [4, 3, 2, 1]), { plan: PLAN_HASTA(140) }),
  // 7. Pares de dedos (12-03, Alberto elige B: abrir la mano en frío y en los trastes graves no es de calentamiento):
  // en cada cuerda se alternan dos dedos y los otros se quedan quietos; los seis pares, siempre en el mismo orden
  // (1-2, 1-3, 1-4, 2-3, 2-4, 3-4), uno por cuerda, también de vuelta. Independencia de dedos sin estirar.
  paresProg: recorridoProgresivo('Secuencia 7 · Pares de dedos (1-2, 1-3, 1-4, 2-3, 2-4, 3-4)', (p, d, v) => (v ? baja : sube).flatMap((s, i) => {
    const [a, b] = [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]][i]; return [a, b, a, b].map(fg => n(s, p + fg - 1, d, { fg })); })),
  // 8. Tresillos: tres notas por pulso (el acento del pulso cae cada vez en un dedo distinto) y luego seisillos.
  tresillosProg: recorridoProgresivo('Secuencia 8 · Tresillos (1-2-3-4)', (p, d, v) => acentuaPulso(cuerdas(v ? baja : sube, p, d)),
    { plan: [...fase(rango(60, 120), 1 / 3, 4, 'TRESILLOS'), ...fase(rango(70, 90), 1 / 6, 8, 'SEISILLOS')], pagina: t => (t.d < 0.3 ? 4 : 8),
      // 12-04 (Alberto: de agudo a grave el 1-2-3-4 de cada cuerda agrupa de 4 en 4 y tapa el tresillo): el acento del pulso suena.
      extra: { accSonoro: true } }),
  // 9. Acentos: acento en la primera nota de cada cuerda (en semicorcheas, la del pulso).
  acentosProg: recorridoProgresivo('Secuencia 9 · Acentos (1-2-3-4)', (p, d, v) => cuerdas(v ? baja : sube, p, d, k => (k ? {} : { acc: true }))),
  // 10. Salto de dos cuerdas: 6-3, 5-2, 4-1 y de vuelta 1-4, 2-5, 3-6.
  salto2Prog: recorridoProgresivo('Secuencia 10 · Salto de dos cuerdas (1-2-3-4)', (p, d, v) => cuerdas(v ? [1, 4, 2, 5, 3, 6] : [6, 3, 5, 2, 4, 1], p, d), { plan: PLAN_HASTA(120) }),
  // 11. Púa alterna y apagado: una pasada con púa alterna y la siguiente igual con palm mute.
  puaProg: recorridoProgresivo('Secuencia 11 · Púa alterna y apagado (1-2-3-4)', (p, d, v) => cuerdas(v ? baja : sube, p, d).map((it, i) => ({ ...it, strum: i % 2 ? 'u' : 'd', pm: !!v })), { extra: { rowLabel: 'púa' } }),
  // 12. Repaso combinado: ligado ascendente en corcheas en 6ª-5ª, tresillos en 4ª-3ª y semicorcheas acentuadas en 2ª-1ª
  // (10 pulsos por pasada; de vuelta, el mismo reparto por cuerdas en orden contrario). Una sola fase, 60→130.
  combinadoProg: recorridoProgresivo('Secuencia 12 · Repaso combinado (1-2-3-4)', (p, d, v) => {
    const lig = ss => cuerdas(ss, p, 0.5, k => (k ? { lig: 'H' } : {})), tres = (ss, extra) => [...cuerdas(ss, p, T), n(extra, p, T, { fg: 1 })], semi = (ss, fin) => [...cuerdas(ss, p, 0.25, k => (k ? {} : { acc: true })), n(fin, p + 3, 1, { fg: 4 })];
    return v ? [...semi([1, 2], 2), ...tres([3, 4], 4), ...lig([5, 6])] : [...lig([6, 5]), ...tres([4, 3], 3), ...semi([2, 1], 1)]; },
    { plan: fase(rango(60, 130), 0.5, 4, 'REPASO'), pagina: () => 10 }),

  // Título (12-06, Alberto: "estos de calentamiento no se pueden llamar Spider: esos son los de los 4 dedos en un orden
  // determinado en la misma cuerda y moviéndose por las cuerdas"): 'Calentamiento completo', no el del Spider.
  // Luego (12-06): "yo pondría simplemente Calentamiento" → 'Calentamiento', también en las 9 secuencias aprobadas (al final).
  // ── Tres más para el Calentamiento completo (12-05, Alberto: "crear 3 más de calentamiento para tener uno por mes…
  // te había contado uno y pedido que como experto añadieras dos más"). Con los 9 aprobados (02-08, 10, 11) son 12. ──
  // A. Diagonal cruzada (la de Alberto, 12-04/05): dedo 1 en la 6ª, 2 en la 5ª, 3 en la 4ª y 4 en la 3ª (un traste más
  // cada uno); el dedo 1 salta de la 6ª a la 3ª y se vuelve en diagonal (1 en la 3ª … 4 en la 6ª); se corre un traste y
  // otra vez. "Al llegar al traste 12 se baja una cuerda y se sigue": cada pasada por el mástil va en un juego de cuatro
  // cuerdas, 6ª-3ª → 5ª-2ª → 4ª-1ª → 5ª-2ª → … (al cambiar el sentido, en el 12 y en el 1). 8 notas por posición:
  // 12 posiciones por tempo en corcheas (96 notas, como la secuencia 1: 24 × 4).
  cruzadaProg: recorridoProgresivo('Diagonal cruzada (un dedo por cuerda)', (p, d, v, k) => {
    const a = [6, 5, 4, 5][Math.floor((k - 1) / 8) % 4];   // pasada (camino de 9 posiciones: cambia de sentido cada 8)
    return [...[a, a - 1, a - 2, a - 3].map((s, i) => n(s, p + i, d, { fg: i + 1 })), ...[a - 3, a - 2, a - 1, a].map((s, i) => n(s, p + i, d, { fg: i + 1 }))]; },
    { plan: PLAN_HASTA(130, 12), porBloque: true, extra: { title: 'Calentamiento' } }),
  // B. Cambios de posición (propuesta de experto: el desplazamiento del brazo, que el resto no trabaja): en una cuerda,
  // 1-2-3-4, el dedo 1 se lleva la mano a la posición siguiente (4 trastes más arriba) y 1-2-3-4; de vuelta 4-3-2-1 y
  // bajada a la posición de partida. Cada posición, una cuerda nueva (6ª→1ª y vuelta). Ocupa 8 trastes: dedo 1 del 1 al 5.
  // Cuerdas (12-06, Alberto: "en la 1 y 6 cuerda se desplaza dentro de la misma cuerda y se repite dos veces la secuencia"):
  // con [...sube, ...baja] (12) la 1ª y la 6ª salían dos veces seguidas; ahora rueda de 10, 6→1→6 sin repetir los extremos.
  cambiosProg: recorridoProgresivo('Cambios de posición (1-2-3-4 y salto)', (p, d, v, k) => { const s = [6, 5, 4, 3, 2, 1, 2, 3, 4, 5][k % 10];
    const g = (q, dedos) => dedos.map(fg => n(s, q + fg - 1, d, { fg }));
    return [...g(p, COMBO), ...g(p + 4, COMBO), ...g(p + 4, [4, 3, 2, 1]), ...g(p, [4, 3, 2, 1])]; }, { max: 5, inicio: 3, plan: PLAN_HASTA(130, 6), porBloque: true, extra: { title: 'Calentamiento' } }),
  // C. Bending y vibrato suaves (propuesta de experto: preparar los tendones antes de tocar solos): nota de referencia y
  // bend hasta ella con el dedo 3 (apoyado en el 1 y el 2): un tono en la 3ª, medio tono en la 2ª, y la nota de llegada
  // con vibrato. Zona de los trastes 7 a 10 (las cuerdas ceden mejor y la mano no se abre). Lento: negras 60→100.
  bendingProg: recorridoProgresivo('Bending y vibrato suaves (dedo 3)', (p, d) => { const q = p + 6;   // posiciones 1-3 → traste 7-9
    return [n(3, q + 2, d, { fg: 3 }), n(3, q, d, { fg: 3, bend: 2 }), n(2, q + 1, d, { fg: 3 }), n(2, q, d, { fg: 3, bend: 1 }), n(2, q + 2, 2 * d, { fg: 3, vib: true })]; },
    { max: 3, inicio: 1, plan: fase(rango(60, 100), 1, 8, 'NEGRAS'), pagina: () => 12,
      extra: { title: 'Calentamiento', rotulo: 'Escucha la nota de referencia y llega a ella con el bend: afinado antes que rápido',
        pautas: ['Empuja la cuerda con la muñeca girando, no solo con el dedo', 'Dedos 1 y 2 detrás del 3, ayudando a empujar',
          'Llega a la nota de referencia: ni corto ni pasado', 'Vibrato ancho y lento, siempre volviendo a la nota', 'Si notas tensión o molestia, para y baja el tempo'] } }),

  // D. Cromático con estiramiento (12-06, Alberto: "el 12 hacemos el cromático estiramiento", en lugar del bending, que
  // "sería de técnica más que de calentamiento"): 1-2-3-4 con un traste libre entre dedo y dedo (trastes q, q+2, q+4, q+6),
  // subiendo de la 6ª a la 1ª y bajando con 4-3-2-1. Empieza arriba (dedo 1 en el 9: trastes estrechos) y baja hasta el 5,
  // así la apertura crece poco a poco; no baja más (en frío, abrir 7 trastes abajo del mástil es demasiado). Tope 120.
  estiramientoProg: recorridoProgresivo('Cromático con estiramiento (un traste entre dedos)', (p, d, v) => {
    const q = p + 4, g = (s, dedos) => dedos.map(fg => n(s, q + 2 * (fg - 1), d, { fg }));
    return v ? baja.flatMap(s => g(s, [4, 3, 2, 1])) : sube.flatMap(s => g(s, COMBO)); },
    { max: 5, inicio: 5, plan: PLAN_HASTA(120), extra: { title: 'Calentamiento' } }),

  // ── Tres candidatos para el hueco 12 (12-07, Alberto: "solo hacer ejercicios de calentamiento que sean recomendados,
  // probados y de uso habitual… haz las tres ideas para el 12"). Sacados de lo que repiten los artículos de profesores
  // (Guitar Player, Acoustic Guitar, Guitar World, Dummies) y que aún no estaba en los 11. El estiramiento queda descartado.
  // E. Escala mayor en posición (un dedo por traste, tónica en la 6ª con el dedo 2): sube 16 notas de la tónica a la 9ª
  // y en la posición siguiente baja; cada posición, un traste más (tonalidad nueva). Tónica en rojo (P.raizPorPos).
  escalaProg: recorridoProgresivo('Escala mayor en posición (un dedo por traste)', (p, d, v) => {
    const x = p + 1, sube16 = [[6, 1, 2], [6, 3, 4], [5, 0, 1], [5, 1, 2], [5, 3, 4], [4, 0, 1], [4, 2, 3], [4, 3, 4], [3, 0, 1], [3, 2, 3], [3, 3, 4], [2, 1, 2], [2, 3, 4], [1, 0, 1], [1, 1, 2], [1, 3, 4]];
    return (v ? [...sube16].reverse() : sube16).map(([st, o, fg]) => n(st, x + o, d, { fg })); },
    { max: 8, inicio: 5, plan: PLAN_HASTA(130, 6), extra: { title: 'Calentamiento', raizPorPos: Object.fromEntries([...Array(9)].map((_, p) => [p, (42 + p) % 12])) } }),
  // F. Deslizamientos (Acoustic Guitar: llegar a cada nota deslizando desde medio tono abajo, sin levantar el dedo): en
  // cada cuerda, cada dedo toca medio tono por debajo de su traste y desliza a él (1: x-1→x, 2: x→x+1…); de vuelta, 4-3-2-1
  // deslizando desde medio tono arriba. Tope 100: a más velocidad el deslizamiento deja de oírse.
  deslizProg: recorridoProgresivo('Deslizamientos (llega a cada nota desde medio tono)', (p, d, v) => {
    const x = p + 1, g = (st, dedos, dir) => dedos.flatMap(fg => [n(st, x + fg - 1 - dir, d, { fg }), n(st, x + fg - 1, d, { fg, slide: true })]);
    return v ? baja.flatMap(st => g(st, [4, 3, 2, 1], -1)) : sube.flatMap(st => g(st, COMBO, 1)); },
    { max: 8, inicio: 5, plan: PLAN_HASTA(100, 2), extra: { title: 'Calentamiento' } }),
  // G. Nota pedal (Guitar Player: volver a una nota fija entre las demás): en cada cuerda el dedo 1 hace de pedal
  // (1-2-1-3-1-4-1-3) subiendo de la 6ª a la 1ª; de vuelta el pedal es el meñique (4-3-4-2-4-1-4-2), bajando a la 6ª.
  pedalProg: recorridoProgresivo('Nota pedal (vuelve siempre al mismo dedo)', (p, d, v) => {
    const P1 = [1, 2, 1, 3, 1, 4, 1, 3], P4 = [4, 3, 4, 2, 4, 1, 4, 2], g = (st, dd) => dd.map(fg => n(st, p + fg - 1, d, { fg }));
    return v ? baja.flatMap(st => g(st, P4)) : sube.flatMap(st => g(st, P1)); },
    { plan: PLAN_HASTA(130, 2), extra: { title: 'Calentamiento' } }),

  // 1. Cuerda a cuerda: sube de la 6ª a la 1ª con 1-2-3-4 y baja con 4-3-2-1.
  cuerda: base('Secuencia 1 · Cuerda a cuerda (1-2-3-4)', { items: ida(POS, C) }),
  // 2. Diagonal: cada cuerda empieza un traste más arriba; se baja deshaciendo la diagonal.
  diagonal: base('Secuencia 2 · Diagonal ascendente (1-2-3-4)', { items: [
    ...sube.flatMap((s, i) => grupo(s, 1 + i, C)),
    ...baja.flatMap((s, i) => grupo(s, 6 - i, C, undefined, [4, 3, 2, 1])) ] }),
  // 3. Salto de una cuerda: 6-4, 5-3, 4-2, 3-1 (subiendo).
  salto1: base('Secuencia 3 · Salto de una cuerda (1-2-3-4)', { items: [6, 4, 5, 3, 4, 2, 3, 1].flatMap(s => grupo(s, POS, C)) }),
  // 4. Araña en dos cuerdas: los dedos alternan entre dos cuerdas vecinas (1 y 3 en una, 2 y 4 en la otra) y luego
  // se cruzan; pares 6-5, 4-3 y 2-1.
  dosCuerdas: base('Secuencia 4 · Araña en dos cuerdas (1-2-3-4)', { items: [[6, 5], [4, 3], [2, 1]].flatMap(([a, b]) =>
    [[a, b, a, b], [b, a, b, a]].flatMap(cs => cs.map((s, k) => n(s, POS + k, C, { fg: k + 1 })))) }),
  // 5. Ligados ascendentes: se pulsa el dedo 1 y 2-3-4 entran de martillo (hammer-on).
  ligAsc: base('Secuencia 5 · Ligados ascendentes (1-2-3-4)', { items: sube.flatMap(s => grupo(s, POS, C, k => (k ? { lig: 'H' } : {}))) }),
  // 6. Ligados descendentes: se pulsa el 4 y 3-2-1 salen tirando (pull-off); de la 1ª a la 6ª.
  ligDesc: base('Secuencia 6 · Ligados descendentes (4-3-2-1)', { items: baja.flatMap(s => grupo(s, POS, C, k => (k ? { lig: 'P' } : {}), [4, 3, 2, 1])) }),
  // 7. Desplazamiento: sube en el traste 1, baja en el 2; la siguiente pasada seguiría en el 3, el 4...
  desplaza: base('Secuencia 7 · Desplazamiento por el mástil (1-2-3-4)', { rotulo: undefined, items: [
    ...sube.flatMap(s => grupo(s, 1, C)), ...baja.flatMap(s => grupo(s, 2, C, undefined, [4, 3, 2, 1])) ] }),
  // 8. Tresillos: tres notas por pulso, así que el acento del pulso cae cada vez en un dedo distinto.
  tresillos: base('Secuencia 8 · Tresillos (1-2-3-4)', { pagina: 8, items: ida(POS, T).map((it, i) => (i % 3 ? it : { ...it, acc: true })) }),
  // 9. Semicorcheas acentuadas: cuatro por pulso, acento en la primera de cada grupo.
  acentos: base('Secuencia 9 · Semicorcheas acentuadas (1-2-3-4)', { pagina: 8, items: ida(POS, 0.25, k => (k ? {} : { acc: true })) }),
  // 10. Salto de dos cuerdas: 6-3, 5-2, 4-1.
  salto2: base('Secuencia 10 · Salto de dos cuerdas (1-2-3-4)', { items: [6, 3, 5, 2, 4, 1].flatMap(s => grupo(s, POS, C)) }),
  // 11. Púa alterna (abajo-arriba) en la subida y, en la bajada, la misma púa con palm mute.
  pua: base('Secuencia 11 · Púa alterna y apagado (1-2-3-4)', { rowLabel: 'púa', items: ida(POS, C).map((it, i) => ({ ...it, strum: i % 2 ? 'u' : 'd', pm: i >= 24 })) }),
  // 12. Repaso combinado: ligado ascendente en la 6ª y 5ª, tresillos en 4ª y 3ª, acentos en semicorcheas en 2ª y 1ª.
  combinado: base('Secuencia 12 · Repaso combinado (1-2-3-4)', { pagina: SEMI ? 8 : 12, items: [
    ...[6, 5].flatMap(s => grupo(s, POS, C, k => (k ? { lig: 'H' } : {}))),
    ...[4, 3].flatMap(s => grupo(s, POS, T)), n(3, POS, T, { fg: 1 }),
    ...[2, 1].flatMap(s => grupo(s, POS, 0.25, k => (k ? {} : { acc: true }))), n(1, POS + 3, 1, { fg: 4 }) ] }),
  // Recorrido del Spider básico (11-09, Alberto): sube y baja en una posición y corre un traste. Se empieza en el 5 (en
  // frío, abajo la mano se abre demasiado), se sube al 12 y se baja hasta el 1. Un solo tempo y sin "escucha / tu
  // turno" (seguido): 19 posiciones.
  recorrido: base('Spider básico · del traste 5 al 12 y bajando hasta el 1 (1-2-3-4)', { seguido: true, porPosicion: true, rotulo: 'Sube y baja, corre un traste: del 5 al 12 y bajando hasta el 1',
    items: [5, 6, 7, 8, 9, 10, 11, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1].flatMap(p => ida(p, C).map(it => ({ ...it, pos: p }))) }),
  // Las 24 digitaciones (11-09, Alberto): el básico en una posición, una vuelta (sube con la combinación y baja con
  // ella al revés) por combinación, en el MISMO orden que el calendario del PDF (COMBINACIONES de
  // generate-spider-pdf.py): el día N es la combinación N, y el aviso de arriba dice qué día es.
  digitaciones: base('Spider básico · las 24 digitaciones del reto', { seguido: true, rotulo: 'Una vuelta por digitación, en el orden de los días del reto',
    items: DIGITACIONES.flatMap((d, i) => ida(POS, C, () => ({ cap: `DÍA ${i + 1}` }), d)) }),
};

// 12-06 (Alberto: "estos de calentamiento no se pueden llamar Spider… yo pondría simplemente Calentamiento"): las 9
// secuencias del Calentamiento completo ya aprobadas salen con el título 'Calentamiento'; los 24 del Spider (spiderDxxProg)
// y las versiones estáticas conservan el del reto del Spider.
for (const k of ['diagonalProg', 'salto1Prog', 'dosCuerdasProg', 'ligAscProg', 'ligDescProg', 'paresProg', 'tresillosProg', 'salto2Prog', 'puaProg']) module.exports[k].title = 'Calentamiento';
