// Análisis armónico de los acordes de un tema (vídeos "toca e improvisa", 12-14).
// Alberto: "¿se podría hacer un estudio de armonía profesional sobre los acordes que suenan?". Reglas clásicas de
// armonía funcional (las de cualquier tratado de armonía moderna), aplicadas en orden y con el contexto del acorde
// siguiente: dominante principal, dominantes secundarias (y encadenadas), sustituto tritonal, acordes diatónicos,
// préstamos del modo paralelo, ii–V y cadencias. Para cada acorde devuelve:
//   grado   'V7/ii', 'iv', 'I'…           func  'reposo' | 'intermedia' | 'tension' | 'prestamo'
//   rol     texto corto para el vídeo ("dominante secundaria → Dm")
//   escala  escala recomendada SOBRE ESE ACORDE ("A frigio dominante (5.º modo de D menor armónica)")
// Lo ambiguo se resuelve por la lectura más habitual; el análisis escrito lo revisa Claude tema a tema.
const NOM = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const NOMB = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function parse(c) {
  const m = c.match(/^([A-G])([b#]?)(.*)$/), raiz = (PC[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0) + 12) % 12, q = m[3];
  const tipo = /m7b5|ø/.test(q) ? 'semidis' : /dim|°/.test(q) ? 'dis' : /^m(?!aj)/.test(q) ? 'menor' : /maj7|maj9/i.test(q) ? 'maj7' : /^(7|9|11|13)/.test(q) || /^7/.test(q) ? 'dom' : 'mayor';
  return { raiz, q, tipo, nombre: (m[2] === 'b' ? NOMB : NOM)[raiz] + q.replace(/b/g, '♭').replace(/#/g, '♯') };
}
const ROMM = ['I', '♭II', 'II', '♭III', 'III', 'IV', '♭V', 'V', '♭VI', 'VI', '♭VII', 'VII'];
const ROMm = ['I', '♭II', 'II', 'III', '♯III', 'IV', '♭V', 'V', 'VI', '♯VI', 'VII', '♯VII'];
const sufijo = a => a.tipo === 'dom' ? a.q.match(/^\d+/)?.[0] || '7' : a.tipo === 'maj7' ? 'maj7' : a.tipo === 'semidis' ? 'ø' : a.tipo === 'dis' ? '°' : /7/.test(a.q) ? '7' : /6/.test(a.q) ? '6' : '';
const romano = (rel, a, menor) => { const r = (menor ? ROMm : ROMM)[rel]; return (['menor', 'semidis', 'dis'].includes(a.tipo) ? r.toLowerCase() : r) + sufijo(a); };
// Diatónicos: rel → tipos que encajan (las 7 de cada modo; en menor, también V/V7 y vii° de la armónica)
const DIA_M = { 0: ['mayor', 'maj7'], 2: ['menor'], 4: ['menor'], 5: ['mayor', 'maj7'], 7: ['mayor', 'dom'], 9: ['menor'], 11: ['semidis', 'dis'] };
const DIA_m = { 0: ['menor'], 2: ['semidis', 'dis'], 3: ['mayor', 'maj7'], 5: ['menor'], 7: ['menor', 'mayor', 'dom'], 8: ['mayor', 'maj7'], 10: ['mayor', 'dom'], 11: ['dis'] };
const FUNC_M = { 0: 'reposo', 4: 'reposo', 9: 'reposo', 2: 'intermedia', 5: 'intermedia', 7: 'tension', 11: 'tension' };
const FUNC_m = { 0: 'reposo', 3: 'reposo', 8: 'intermedia', 2: 'intermedia', 5: 'intermedia', 7: 'tension', 10: 'intermedia', 11: 'tension' };
const MODO_M = { 0: 'jónico (escala mayor)', 2: 'dórico', 4: 'frigio', 5: 'lidio', 7: 'mixolidio', 9: 'eólico', 11: 'locrio' };
const MODO_m = { 0: 'eólico (menor natural)', 2: 'locrio', 3: 'jónico', 5: 'dórico', 8: 'lidio', 10: 'mixolidio', 11: 'disminuida' };
const nRaiz = pc => NOM[pc];

function analizar(eventos, tonica, menor) {
  const DIA = menor ? DIA_m : DIA_M, FUNC = menor ? FUNC_m : FUNC_M, MODO = menor ? MODO_m : MODO_M;
  const rel = pc => (pc - tonica + 12) % 12;
  // acorde diatónico en ese grado (para nombrar el destino de una dominante secundaria)
  const destino = pc => { const r = rel(pc); if (!DIA[r]) return null; const t = DIA[r][0]; return { pc, r, menor: ['menor', 'semidis', 'dis'].includes(t), rom: romano(r, { tipo: t, q: '' }, menor) }; };
  return eventos.map((e, i) => {
    const a = parse(e.c), r = rel(a.raiz), sig = eventos[i + 1] ? parse(eventos[i + 1].c) : null, ant = i ? parse(eventos[i - 1].c) : null;
    const quintaAbajo = sig && sig.raiz === (a.raiz + 5) % 12, semitonoAbajo = sig && sig.raiz === (a.raiz + 11) % 12;
    let o = null;
    // 1. Dominante principal (V7 → I / i)
    if (r === 7 && (a.tipo === 'dom' || (a.tipo === 'mayor' && (menor || quintaAbajo)))) {
      o = { grado: romano(7, a, menor), func: 'tension', rol: sig && rel(sig.raiz) === 0 ? 'dominante → resuelve a la tónica (cadencia auténtica)' : 'dominante',
        escala: menor ? `${nRaiz(a.raiz)} frigio dominante (5.º modo de ${nRaiz(tonica)} menor armónica)` : `${nRaiz(a.raiz)} mixolidio` };
    }
    // 2. Dominante secundaria (acorde mayor/7 que no es de la tonalidad y cae una quinta: V7/x), encadenadas y tritonales
    // (un acorde mayor de fuera solo cuenta como dominante si cae una quinta; si no, puede ser préstamo, más abajo)
    else if ((a.tipo === 'dom' && (quintaAbajo || semitonoAbajo || !DIA[r])) || (a.tipo === 'mayor' && !(DIA[r] || []).includes('mayor') && quintaAbajo)) {
      const t = destino((a.raiz + 5) % 12);
      if (semitonoAbajo && a.tipo === 'dom') {
        o = { grado: `subV7/${destino(sig.raiz)?.rom || '?'}`, func: 'tension', rol: `sustituto tritonal → ${sig.nombre}`, escala: `${nRaiz(a.raiz)} lidio dominante` };
      } else if (t && (t.r !== 0 || quintaAbajo)) {
        const enc = sig && quintaAbajo && sig.tipo === 'dom' && sig.raiz !== (tonica + 7) % 12;
        o = { grado: `V${sufijo(a) || ''}/${t.rom.replace(/7|maj7|ø|°/g, '')}`, func: 'tension',
          rol: quintaAbajo ? (enc ? `dominante secundaria encadenada → ${sig.nombre}` : `dominante secundaria → ${sig.nombre}`) : `dominante secundaria de ${NOM[t.pc]}${t.menor ? 'm' : ''} (no resuelve)`,
          escala: t.menor ? `${nRaiz(a.raiz)} frigio dominante (5.º modo de ${NOM[t.pc]} menor armónica)` : `${nRaiz(a.raiz)} mixolidio` };
      }
    }
    // 2b. Séptima de dominante sobre un grado de la escala que no resuelve como dominante: color (blues, ♭VI7…)
    if (!o && a.tipo === 'dom' && DIA[r]) o = { grado: romano(r, a, menor), func: FUNC[r] || 'intermedia', rol: 'séptima de color (no resuelve como dominante)', escala: `${nRaiz(a.raiz)} ${[0, 5].includes(r) ? 'mixolidio' : 'lidio dominante'}` };
    // 3. Diatónico
    if (!o && (DIA[r] || []).includes(a.tipo === 'maj7' ? (DIA[r].includes('maj7') ? 'maj7' : 'mayor') : a.tipo === 'dom' && r === 10 && menor ? 'dom' : a.tipo)) {
      o = { grado: romano(r, a, menor), func: FUNC[r] || 'intermedia', rol: { reposo: 'reposo', intermedia: 'zona intermedia (subdominante)', tension: 'tensión' }[FUNC[r] || 'intermedia'],
        escala: `${nRaiz(a.raiz)} ${MODO[r] || ''}` };
      if (r === 0) o.rol = 'tónica: reposo';
    }
    // 4. Préstamos del modo paralelo
    if (!o) {
      const PM = menor ? { 0: ['mayor', 'I (tercera de picardía)'], 5: ['mayor', 'IV (préstamo dórico)'], 2: ['menor', 'ii (préstamo de la mayor)'] }
        : { 5: ['menor', 'iv (préstamo del modo menor)'], 10: ['mayor', '♭VII (préstamo del modo menor)'], 8: ['mayor', '♭VI (préstamo del modo menor)'], 3: ['mayor', '♭III (préstamo del modo menor)'], 2: ['semidis', 'iiø (préstamo del modo menor)'], 0: ['menor', 'i (préstamo del modo menor)'] };
      const p = PM[r];
      if (p && (p[0] === a.tipo || (p[0] === 'mayor' && ['maj7', 'dom'].includes(a.tipo)))) {
        o = { grado: romano(r, a, menor).replace(/^(I|II|III|IV|V|VI|VII)/i, x => x), func: 'prestamo', rol: p[1].replace(/^[^(]*\(/, '').replace(/\)$/, ''),
          escala: a.tipo === 'menor' ? `${nRaiz(a.raiz)} menor melódica` : `${nRaiz(a.raiz)} ${menor && r === 5 ? 'mixolidio' : 'lidio'}` };
        if (!menor && r !== 0) o.grado = (r === 5 ? 'iv' : r === 10 ? '♭VII' : r === 8 ? '♭VI' : r === 3 ? '♭III' : r === 2 ? 'iiø' : o.grado) + (/7/.test(a.q) && r !== 2 ? '7' : '');
      }
    }
    if (!o) o = { grado: romano(r, a, menor), func: 'intermedia', rol: 'acorde fuera de la tonalidad', escala: `${nRaiz(a.raiz)} ${({ menor: 'dórico', semidis: 'locrio', dis: 'disminuida', dom: 'mixolidio', maj7: 'lidio' })[a.tipo] || 'jónico'}` };
    // 5. ii–V (menor o semidisminuido seguido de dominante una cuarta arriba) y cadencias
    if (sig && ['menor', 'semidis'].includes(a.tipo) && (sig.tipo === 'dom' || (sig.tipo === 'mayor' && rel(sig.raiz) === 7)) && quintaAbajo) o.rol += ` · ii–V hacia ${NOM[(sig.raiz + 5) % 12]}`;
    if (sig && rel(sig.raiz) === 0 && r === 5) o.rol += a.tipo === 'menor' ? ' → cadencia plagal menor' : ' → cadencia plagal';
    if (sig && r === 7 && rel(sig.raiz) === (menor ? 8 : 9)) o.rol = 'dominante → cadencia rota';
    return o;
  });
}
module.exports = { analizar };
