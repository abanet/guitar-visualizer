// Prototipo 11-14: "Todas las formas de un acorde" (idea de Alberto, 11-13): suena el backing del acorde y en pantalla
// hay un mástil con todas las notas del acorde como notas fantasma; de izquierda a derecha se va iluminando una forma
// del acorde cada N compases, indicando qué forma es. Sirve para aprender y explorar posiciones nuevas. Y un PDF
// vertical, en folio y con fondo claro para imprimir, con todas las formas a modo de diccionario.
// Se llama desde _proto-ficha-acorde.js con su contexto: las formas NO se escriben a mano, son las mismas que calcula
// digitaciones() para las fichas, con la misma selección que su PDF (una por inversión y grupo de cuerdas).
module.exports = function formas(cx) {
  const { ACORDE, RAIZ, TIPO, TIPO_ID, C, SEMI, deletrear, digitaciones, diagrama, AL_AIRE, pcR, LOGO, args } = cx;
  const N = (iv) => deletrear(RAIZ, iv), TRI = TIPO.formula.length === 3;
  const INV = { '1': 'Fundamental', b3: '1ª inversión', '3': '1ª inversión', '5': '2ª inversión', b5: '2ª inversión', b7: '3ª inversión', '7': '3ª inversión' };
  const cuerdasTxt = (c) => [...c].join('-');

  // ── selección (la del PDF de la ficha): sin variantes repetidas ──
  const todas = digitaciones();
  const unaPor = (lista, clave) => {
    const m = new Map();
    lista.forEach((d) => { const k = clave(d), suma = d.trastes.reduce((s, t) => s + (t || 0), 0), prev = m.get(k);
      if (!prev || d.min < prev.min || (d.min === prev.min && suma < prev.suma)) m.set(k, { ...d, suma }); });
    return [...m.values()];
  };
  const ordenBajo = (iv) => TIPO.formula.indexOf(iv);
  const porCuerdas = (fam, cuerdas) => unaPor(todas.filter((d) => d.familia === fam && d.cuerdas === cuerdas), (d) => d.bajo).sort((a, b) => ordenBajo(a.bajo) - ordenBajo(b.bajo));
  const completas = TIPO_ID === 'm7b5' ? [] : unaPor(todas.filter((d) => d.familia === 'Cejilla' || d.familia === 'Abierto'), (d) => d.cuerdas + '|' + d.min).sort((a, b) => a.min - b.min).slice(0, 4);
  const shells = unaPor(todas.filter((d) => d.familia.startsWith('Shell')), (d) => d.cuerdas + d.familia).sort((a, b) => a.min - b.min).slice(0, 4);
  const G = (titulo, sub, ds, rot, corto) => ({ titulo, sub, items: ds.map((d) => ({ d, rot: rot(d), corto: corto || titulo, grupo: titulo })) });
  const inv = (d) => INV[d.bajo] || d.bajo;
  const GRUPOS = (TRI ? [
    G('Acordes completos', 'Abiertos y con cejilla: las tres notas repetidas en cinco o seis cuerdas.', completas, (d) => d.familia),
    G('Triadas · cuerdas 3-2-1', 'Las más agudas: cortan bien en una banda.', porCuerdas('Triada', '321'), inv),
    G('Triadas · cuerdas 4-3-2', 'El registro medio: el más usado para acompañar.', porCuerdas('Triada', '432'), inv),
    G('Triadas · cuerdas 5-4-3', 'Más cuerpo: van bien con poco volumen.', porCuerdas('Triada', '543'), inv),
    G('Triadas · cuerdas 6-5-4', 'Las más graves: mejor sueltas que rasgueadas.', porCuerdas('Triada', '654'), inv),
  ] : [
    G('Acordes completos', 'Abiertos y con cejilla (formas CAGED): el sonido lleno de toda la vida.', completas, (d) => d.familia),
    G('Drop 2 · cuerdas 4-3-2-1', 'Cuatro notas en cuerdas seguidas: claras y fáciles de enlazar.', porCuerdas('Drop 2', '4321'), inv),
    G('Drop 2 · cuerdas 5-4-3-2', 'Una cuerda más abajo: sonido más redondo.', porCuerdas('Drop 2', '5432'), inv),
    G('Drop 2 · cuerdas 6-5-4-3', 'En las cuerdas graves: cuerpo, para acompañar con poco volumen.', porCuerdas('Drop 2', '6543'), inv),
    G('Drop 3 · cuerdas 6-4-3-2', 'Saltan una cuerda: el sonido de la guitarra rítmica de jazz.', porCuerdas('Drop 3', '6432'), inv),
    G('Drop 3 · cuerdas 5-3-2-1', 'El mismo voicing una cuerda más arriba.', porCuerdas('Drop 3', '5321'), inv),
    G('Shell · 3 notas', 'Solo tónica, 3ª y 7ª: lo imprescindible.', shells, (d) => d.familia.replace('Shell ', '')),
  ]).filter((g) => g.items.length);
  // Orden del vídeo: de izquierda a derecha por el mástil. Las shell quedan fuera ("lo menos para todos los públicos",
  // Alberto 11-13, igual que en el vídeo de la ficha) salvo con --shells; en el diccionario sí están.
  // Alberto (11-14): "el acorde 2 y 3 son el mismo" (Am7 abierto x-0-2-0-1-0 y su drop 2 x-0-2-0-1-x). En el vídeo se
  // quita la forma parcial que es un acorde completo de la lista menos UNA cuerda y con el mismo bajo: a la vista es la
  // misma digitación. En el diccionario siguen todas, cada una en su familia (ahí sí se entiende por qué se repite).
  const esCompleta = (x) => x.grupo === 'Acordes completos', bajoDe = (d) => d.trastes.findIndex((t) => t !== null);
  // Alberto (11-14, segunda vez): "en el vídeo del E7 se repite la primera". El filtro solo quitaba la forma parcial
  // que era un acorde completo menos UNA cuerda con el mismo bajo; x-x-0-1-0-0 y 0-x-0-1-0-x (dos cuerdas menos) seguían
  // saliendo y en pantalla son el mismo dibujo que 0-2-0-1-0-0. Ahora se quita del VÍDEO toda forma parcial cuyas notas
  // estén todas, en los mismos trastes, dentro de un acorde completo de la lista. El diccionario en PDF las conserva.
  const repetida = (x, todasL) => !esCompleta(x) && todasL.some((c) => esCompleta(c)
    && x.d.trastes.every((t, s) => t === null || t === c.d.trastes[s]));
  const LISTA = GRUPOS.flatMap((g) => g.items).filter((x) => args.shells || !x.grupo.startsWith('Shell'))
    .filter((x, i, v) => !repetida(x, v))
    .sort((a, b) => (a.d.min + a.d.max) - (b.d.min + b.d.max) || a.d.min - b.d.min).slice(0, 30);
  LISTA.forEach((x, i) => (x.n = i + 1));
  const txtTrastes = (d) => d.trastes.map((t) => (t === null ? 'x' : t)).join(' ');
  const famCorta = (x) => x.grupo.split(' · ')[0].replace(/^Triadas$/, 'Triada'), cuerdasDe = (x) => (x.grupo.includes('cuerdas') ? 'cuerdas ' + x.grupo.split('cuerdas ')[1] : 'cuerdas ' + cuerdasTxt(x.d.cuerdas));

  // ── mástil: todas las notas del acorde como fantasma + una capa por forma ──
  const FLECHAS = !!process.env.FLECHAS;
  function mastil(conFormas) {
    const X0 = 150, X1 = 1830, Y0 = 46, H = 250, NF = 15, fw = (X1 - X0) / NF, sh = H / 5;
    const fx = (f) => (f === 0 ? X0 - 46 : X0 + (f - 0.5) * fw), sy = (s) => Y0 + (5 - s) * sh;
    let g = '';
    for (let f = 0; f <= NF; f++) g += `<line x1="${X0 + f * fw}" y1="${Y0}" x2="${X0 + f * fw}" y2="${Y0 + H}" stroke="${f === 0 ? '#ddd' : '#555'}" stroke-width="${f === 0 ? 7 : 2}"/>`;
    [3, 5, 7, 9, 15].forEach((f) => (g += `<circle cx="${X0 + (f - 0.5) * fw}" cy="${Y0 + H / 2}" r="7" fill="#333"/>`));
    g += `<circle cx="${X0 + 11.5 * fw}" cy="${Y0 + H * 0.3}" r="7" fill="#333"/><circle cx="${X0 + 11.5 * fw}" cy="${Y0 + H * 0.7}" r="7" fill="#333"/>`;
    for (let s = 0; s < 6; s++) g += `<line x1="${X0}" y1="${sy(s)}" x2="${X1}" y2="${sy(s)}" stroke="#bbb" stroke-width="${1 + (5 - s) * 0.45}"/>`;
    for (let f = 1; f <= NF; f++) g += `<text x="${fx(f)}" y="${Y0 + H + 66}" text-anchor="middle" font-size="16" fill="${C.suave}">${[3, 5, 7, 9, 12, 15].includes(f) ? f : ''}</text>`;
    for (let s = 0; s < 6; s++) for (let f = 0; f <= NF; f++) {
      const d = ((AL_AIRE[s] + f - pcR) % 12 + 12) % 12, iv = TIPO.formula.find((x) => SEMI[x] === d); if (!iv) continue;
      const x = fx(f), y = sy(s), r = iv === '1';
      g += conFormas ? `<circle cx="${x}" cy="${y}" r="21" fill="#141414" stroke="${r ? '#a8483f' : '#6f6f6f'}" stroke-width="2.5" stroke-dasharray="5 4"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" font-weight="700" fill="${r ? '#c9766e' : '#8a8a8a'}">${N(iv)}</text>`
        : `<circle cx="${x}" cy="${y}" r="19" fill="${r ? C.raiz : C.nota}"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">${N(iv)}</text><circle cx="${x + 17}" cy="${y - 15}" r="10" fill="#141414" stroke="#555" ${r ? 'opacity="0"' : ''}/><text x="${x + 17}" y="${y - 11}" text-anchor="middle" font-size="11" font-weight="700" fill="${C.iv}">${r ? '' : iv}</text>`;
    }
    if (conFormas) LISTA.forEach((it, i) => {
      const d = it.d, fr = d.trastes.filter((t) => t !== null && t > 0), a = fr.length ? Math.min(...fr) : 1, b = fr.length ? Math.max(...fr) : 1, zx = d.trastes.includes(0) ? X0 - 80 : X0 + (a - 1) * fw + 5;
      let c = `<rect x="${zx}" y="${Y0 - 42}" width="${X0 + b * fw - 5 - zx}" height="${H + 84}" rx="14" fill="${C.iv}" opacity=".07"/><rect x="${zx}" y="${Y0 - 42}" width="${X0 + b * fw - 5 - zx}" height="${H + 84}" rx="14" fill="none" stroke="${C.iv}" stroke-width="2" opacity=".55"/>`;
      d.trastes.forEach((t, s) => {
        if (t === null) return (c += `<text x="${X0 - 100}" y="${sy(s) + 8}" text-anchor="middle" font-size="24" font-weight="700" fill="#888">×</text>`);
        const iv = d.ivs[s], x = fx(t), y = sy(s), r = iv === '1';
        // Alberto (11-14): "todas las notas salen con el círculo blanco pero no son notas que se queden todas". El borde
        // blanco es SOLO para la nota que sigue en el mismo sitio en la forma siguiente; las demás, borde oscuro fino.
        const sg = LISTA[i + 1], seQueda = !!sg && sg.d.trastes[s] === t;
        c += `<circle cx="${x}" cy="${y}" r="23" fill="${r ? C.raiz : C.nota}" stroke="${seQueda ? '#fff' : '#0c0c0c'}" stroke-width="${seQueda ? 4 : 2}"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="19" font-weight="800" fill="#fff">${N(iv)}</text>`;
        if (!r) c += `<circle cx="${x + 21}" cy="${y - 19}" r="11.5" fill="#141414" stroke="#777"/><text x="${x + 21}" y="${y - 14.5}" text-anchor="middle" font-size="${iv.length > 1 ? 11.5 : 13}" font-weight="700" fill="${C.iv}">${iv}</text>`;
      });
      // Alberto (11-14): "ayudaría poner en fantasma con borde blanco las notas nuevas que van a aparecer en la siguiente
      // posición"; si es tónica, "como la letra está en rojo no hace falta nada más". Sin flechas: entre dos formas del
      // catálogo no hay conducción de voces. (FLECHAS=1 las pinta, solo para probar.)
      const sgF = LISTA[i + 1];
      if (sgF) sgF.d.trastes.forEach((t2, s) => {
        if (t2 === null || d.trastes[s] === t2) return;
        const iv = sgF.d.ivs[s], x = fx(t2), y = sy(s), r = iv === '1', t0 = d.trastes[s];
        c += `<circle cx="${x}" cy="${y}" r="21" fill="${r ? '#2a1513' : '#141414'}" stroke="#fff" stroke-width="2.5" stroke-dasharray="6 4"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" font-weight="700" fill="${r ? '#f08478' : '#f2f2f2'}">${N(iv)}</text>`;
        if (FLECHAS && t0 !== null && Math.abs(t2 - t0) <= 4) { const dd = t2 > t0 ? 1 : -1, xa = fx(t0) + dd * 28, xb = x - dd * 26;
          if ((xb - xa) * dd > 14) c += `<line x1="${xa}" y1="${y}" x2="${xb - dd * 9}" y2="${y}" stroke="${C.iv}" stroke-width="2.2"/><path d="M${xb} ${y} l${-dd * 12} -6 l0 12 z" fill="${C.iv}"/>`; }
      });
      g += `<g class="fm" data-i="${i}" opacity="0">${c}</g>`;
    });
    return `<svg width="1880" height="${Y0 + H + 80}" viewBox="0 0 1880 ${Y0 + H + 80}">${g}</svg>`;
  }

  // ── vídeo ──
  function htmlVideo() {
    const BPM = Number(args.bpm || 90), compas = (60 / BPM) * 4, TOT = Number(args.compases), n = LISTA.length;
    // Compases por forma: los que hagan que el vídeo llene la base (Alberto: "los que vengan bien"). Frases de 4 u 8;
    // lo que sobre es un repaso rápido de todas las formas, y si aún queda, la vista general.
    const B = n * 8 <= TOT ? 8 : 4, R = TOT - n * B, REP = R >= n ? Math.max(1, Math.floor(R / n)) : 0;
    const mini = LISTA.map((it, i) => `<div class="mi" data-i="${i}"><div class="mn">${i + 1}</div>${diagrama(it.d, ' ', C.texto)}</div>`).join('');
    const fichas = LISTA.map((it, i) => `<div class="fi" data-i="${i}" style="opacity:0"><div class="fdg">${diagrama(it.d, ' ', C.texto, true, true)}</div>
      <div class="ft"><div class="fnum">Forma <b>${i + 1}</b> de ${n}</div><div class="ffam">${it.grupo === 'Acordes completos' ? it.rot : famCorta(it)}</div><div class="fsub">${cuerdasDe(it)}${it.grupo === 'Acordes completos' ? ' · acorde completo' : ' · ' + it.rot}</div>
      <div class="fdat"><span>bajo</span> <b>${N(it.d.bajo)}</b> (${it.d.bajo}) &nbsp; <span>trastes</span> <b>${txtTrastes(it.d)}</b></div></div></div>`).join('');
    return `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0} body{width:1920px;height:1080px;background:${C.fondo};color:${C.texto};font-family:Helvetica,Arial,sans-serif;overflow:hidden;position:relative}
svg text{font-family:Helvetica,Arial,sans-serif}
.h{position:absolute;left:60px;top:34px} .nom{font-size:120px;font-weight:800;letter-spacing:-2px;line-height:1}
.sub{position:absolute;left:${ACORDE.length > 4 ? 520 : ACORDE.length > 3 ? 440 : 360}px;top:52px} .sub .k{font-size:17px;letter-spacing:5px;text-transform:uppercase;color:${C.iv}} .sub .t{font-size:44px;font-weight:800;margin-top:4px} .sub .d{font-size:21px;color:${C.suave};margin-top:6px}
.pills{position:absolute;right:150px;top:44px;display:flex;gap:10px} .pill{width:84px;height:96px;border-radius:14px;background:${C.nota};display:flex;flex-direction:column;align-items:center;justify-content:center}
.pill.r{background:${C.raiz}} .pill i{font-style:normal;font-size:18px;color:${C.iv};font-weight:700} .pill b{font-size:36px}
.mastil{position:absolute;left:20px;top:210px}
.ley{position:absolute;left:60px;top:186px;display:flex;gap:28px;font-size:17px;color:#bbb;align-items:center} .ley span{display:flex;align-items:center;gap:8px} .ley i{width:20px;height:20px;border-radius:10px;display:inline-block;flex:none} .ley em{font-style:normal;color:${C.iv};margin-left:-4px}
.fi{position:absolute;left:60px;top:590px;display:flex;gap:34px;align-items:center} .fdg svg{height:400px;width:auto}
.fnum{font-size:22px;color:${C.suave}} .fnum b{color:${C.iv};font-size:30px} .ffam{font-size:76px;font-weight:800;line-height:1.05;margin-top:6px}
.fsub{font-size:32px;color:#ddd;margin-top:4px} .fdat{font-size:24px;color:#ccc;margin-top:22px} .fdat span{font-size:15px;letter-spacing:2px;text-transform:uppercase;color:${C.suave}} .fdat b{color:#fff}
.bar{position:absolute;left:400px;top:960px;display:flex;gap:10px;align-items:center} .bq{width:46px;height:14px;border-radius:7px;background:#333} .bl{font-size:17px;color:${C.suave};margin-right:8px;letter-spacing:1px}
.tira{position:absolute;left:1040px;top:600px;width:840px} .tk{font-size:15px;text-transform:uppercase;letter-spacing:2px;color:${C.suave};margin-bottom:10px}
.mis{display:grid;grid-template-columns:repeat(${n > 24 ? 10 : n > 10 ? 8 : 5},1fr);gap:6px 6px} .mi{min-width:0;border-radius:10px;border:2px solid transparent;padding:2px 0 0;text-align:center;position:relative;opacity:.38}
.mi svg{width:${n > 24 ? 100 : n > 10 ? 92 : 80}%;height:auto;display:block;margin:-12px auto 0} .mn{font-size:15px;font-weight:700;color:#ddd}
.marca{position:absolute;right:30px;top:16px;width:61px;height:61px;filter:drop-shadow(0 0 1.5px rgba(255,255,255,.85)) drop-shadow(0 0 1px rgba(255,255,255,.85))}
.fase{position:absolute;left:400px;top:1010px;font-size:20px;color:${C.iv};font-weight:700;letter-spacing:1px}
</style></head><body>
<div class="h"><div class="nom">${ACORDE}</div></div>
<div class="sub"><div class="k">Todas las formas</div><div class="t">${RAIZ} ${TIPO.nombre.split(' · ')[0]}</div><div class="d">${n} formas de izquierda a derecha por el mástil · ${B} compases cada una</div></div>
<div class="pills">${TIPO.formula.map((iv) => `<div class="pill ${iv === '1' ? 'r' : ''}"><i>${iv}</i><b>${N(iv)}</b></div>`).join('')}</div>
<div class="ley"><span><i style="background:${C.nota};border:3px solid #fff"></i>se queda en la forma siguiente</span><span><i style="border:2.5px dashed #fff"></i>aparece en la forma siguiente</span><span><i style="border:2px dashed #6f6f6f"></i>resto del acorde en el mástil</span></div>
<div class="mastil">${mastil(true)}</div>
${fichas}
<div class="bar"><span class="bl">COMPÁS</span>${Array.from({ length: B }, () => '<span class="bq"></span>').join('')}</div>
<div class="tira"><div class="tk">Las ${n} formas</div><div class="mis">${mini}</div></div>
<div class="fase" id="fase"></div>
<img class="marca" src="${LOGO}">
<div style="position:absolute;right:30px;top:92px;width:61px;text-align:center"><div style="display:flex;gap:7px">${[0, 1, 2, 3].map(() => '<span class="bt" style="width:10px;height:10px;border-radius:5px;background:#ddd;display:inline-block"></span>').join('')}</div><div id="cc" style="font-size:14px;color:#888;margin-top:4px"></div></div>
<script>
const COMPAS=${compas}, N=${n}, B=${B}, REP=${REP}, TOT=${TOT}, FADE=0.4;
const $$=(q)=>[...document.querySelectorAll(q)];
// estado en el compás c: forma activa, compás dentro de la forma, cuántos dura y fase
function est(c){ c=Math.max(0,c);
  if(c<N*B) return {i:Math.floor(c/B), k:c%B, dur:B, fase:0};
  const j=c-N*B; if(REP&&j<N*REP) return {i:Math.floor(j/REP), k:j%REP, dur:REP, fase:1};
  return {i:-1, k:0, dur:1, fase:2}; }
window.setT=function(t){
  const c=Math.floor(Math.max(0,t)/COMPAS), e=est(c), t0=c*COMPAS, p=est(c-1), cambia=c>0&&p.i!==e.i, a=cambia?Math.max(0,Math.min(1,(t-t0)/FADE)):1;
  const op=(i)=> i===e.i ? a : (cambia&&i===p.i ? 1-a : 0);
  $$('.fm').forEach((n,i)=>n.setAttribute('opacity',(e.i<0?0:op(i)).toFixed(3)));
  $$('.fi').forEach((n,i)=>n.style.opacity=(e.i<0?(i===N-1?0:0):op(i)).toFixed(3));
  $$('.mi').forEach((n,i)=>{ const act=e.i<0?1:op(i), hecho=e.fase===0?i<e.i:true;
    n.style.opacity=(e.i<0?1:Math.max(act, hecho?0.72:0.38)).toFixed(3); n.style.borderColor=act>0.5&&e.i>=0?'${C.iv}':'transparent'; n.style.background=act>0.5&&e.i>=0?'#1c1c1c':'transparent'; });
  $$('.bq').forEach((n,i)=>{ n.style.display=i<e.dur?'block':'none'; n.style.background=e.i>=0&&i<=e.k?'${C.iv}':'#333'; });
  document.querySelector('.bar').style.opacity=e.i<0?0:1;
  document.getElementById('fase').textContent=e.fase===1?'REPASO · '+(REP===1?'una forma por compás':'todas otra vez, '+REP+' compases cada una'):e.fase===2?'TODAS LAS FORMAS · elige la tuya':'';
  const tm=((t%COMPAS)+COMPAS)%COMPAS, beat=Math.floor(tm/(COMPAS/4)); $$('.bt').forEach((n,i)=>n.style.opacity=i===beat?1:0.25);
  document.getElementById('cc').textContent=t<0?'':c+1;
};
</script></body></html>`;
  }

  // ── diccionario en PDF: folio vertical. Se dibuja oscuro, como todo, y _proto-ficha-acorde.js le pasa temaClaro() ──
  const A4W = 1240, A4H = 1754;   // proporción A4; al imprimir se escala a 210 × 297 mm
  function htmlDiccionario() {
    const numDe = (d) => { const it = LISTA.find((x) => x.d.trastes.join() === d.trastes.join()); return it ? it.n : null; };
    const bloque = (g) => `<div class="gr"><div class="gt"><b>${g.titulo}</b><span>${g.sub}</span></div><div class="gd">${g.items.map((it) => { const n = numDe(it.d);
      return `<div class="dg">${diagrama(it.d, it.rot, C.texto, true)}<div class="db">bajo: ${N(it.d.bajo)} (${it.d.bajo})${n ? ` · <i>nº ${n}</i>` : ''}</div><div class="dtr">${txtTrastes(it.d)}</div></div>`; }).join('')}</div></div>`;
    // reparto en páginas: cabecera + mástil y 2 grupos en la primera; 3 grupos en las demás
    const pags = [], POR = [2, 3, 3, 3]; let k = 0;
    for (let p = 0; k < GRUPOS.length; p++) { pags.push(GRUPOS.slice(k, k + POR[Math.min(p, 3)])); k += POR[Math.min(p, 3)]; }
    const total = pags.length;
    const pie = (i) => `<div class="pie"><img src="${LOGO}"><span>BanetMasa · Acordes a fondo · ${ACORDE} · diccionario de formas</span><b>${i + 1} / ${total}</b></div>`;
    const cuerpo = pags.map((gs, i) => `<div class="pag">${i === 0 ? `
      <div class="cab"><div class="nom">${ACORDE}</div><div class="ct"><div class="k">Diccionario de formas</div><div class="t">${RAIZ} ${TIPO.nombre.split(' · ')[0]} · ${TIPO.formula.join(' – ')}</div>
      <div class="pills">${TIPO.formula.map((iv) => `<div class="pill ${iv === '1' ? 'r' : ''}"><i>${iv}</i><b>${N(iv)}</b></div>`).join('')}</div></div></div>
      <div class="lead">Todas las formas de tocar el ${ACORDE}: ${GRUPOS.reduce((s, g) => s + g.items.length, 0)} digitaciones en ${GRUPOS.length} familias. Dentro de cada punto, la nota; en el circulito, su intervalo. La tónica va en rojo. El número de la derecha del diagrama marca el traste; «nº» es el orden en que la forma aparece en el vídeo.</div>
      <div class="mk">Las notas del acorde en todo el mástil</div><div class="mast">${mastil(false)}</div>` : `<div class="cab2"><b>${ACORDE}</b> · Diccionario de formas</div>`}
      ${gs.map(bloque).join('')}
      ${i === total - 1 ? `<div class="nota"><b>Cómo usarlo.</b> No hace falta aprenderlas todas: elige una forma nueva a la semana y úsala en una canción que ya toques. ${TRI ? 'Las tres inversiones de un mismo grupo de cuerdas recorren el mástil entero: apréndelas juntas.' : 'Las cuatro inversiones de una misma familia recorren el mástil entero: apréndelas juntas, de grave a agudo.'}</div>` : ''}
      ${pie(i)}</div>`).join('');
    const css = `
      @page{margin:0} *{box-sizing:border-box;margin:0;padding:0} body{background:${C.fondo};color:${C.texto};font-family:Helvetica,Arial,sans-serif} svg text{font-family:Helvetica,Arial,sans-serif}
      .pag{width:${A4W}px;height:${A4H - 4}px;position:relative;padding:70px 76px 0;page-break-after:always;overflow:hidden}
      .cab{display:flex;gap:40px;align-items:center;border-bottom:3px solid #333;padding-bottom:22px} .nom{font-size:150px;font-weight:800;letter-spacing:-3px;line-height:1}
      .k{font-size:20px;letter-spacing:6px;text-transform:uppercase;color:${C.iv}} .t{font-size:30px;color:#ddd;margin:6px 0 14px}
      .pills{display:flex;gap:10px} .pill{width:74px;height:78px;border-radius:12px;background:${C.nota};display:flex;flex-direction:column;align-items:center;justify-content:center}
      .pill.r{background:${C.raiz}} .pill i{font-style:normal;font-size:16px;color:${C.iv};font-weight:700} .pill b{font-size:30px}
      .lead{font-size:21px;line-height:1.45;color:#ccc;margin:20px 0 14px} .mk{font-size:16px;letter-spacing:2px;text-transform:uppercase;color:${C.suave}}
      .mast{margin:6px 0 10px -14px} .mast svg{width:${A4W - 124}px;height:auto}
      .cab2{font-size:26px;color:#bbb;border-bottom:2px solid #333;padding-bottom:12px;margin-bottom:6px} .cab2 b{font-size:38px;color:#fff}
      .gr{border-top:1px solid #2a2a2a;padding:16px 0 8px} .gr:first-of-type{border-top:none}
      .gt b{font-size:28px;display:block} .gt span{font-size:18px;color:#aaa;display:block;margin:3px 0 4px}
      .gd{display:flex;gap:26px} .dg{text-align:center;width:250px} .dg svg{height:320px;width:auto} .db{font-size:17px;color:#aaa;margin-top:-6px} .db i{font-style:normal;color:${C.iv};font-weight:700}
      .dtr{font-size:17px;color:#888;letter-spacing:3px;margin-top:2px}
      .nota{margin-top:18px;padding:16px 20px;border-left:5px solid ${C.iv};background:#161616;font-size:21px;line-height:1.45;color:#ccc} .nota b{color:#fff}
      .pie{position:absolute;left:76px;right:76px;bottom:38px;display:flex;align-items:center;gap:14px;font-size:16px;color:#888;border-top:1px solid #2a2a2a;padding-top:12px}
      .pie img{width:34px;filter:drop-shadow(0 0 1.5px rgba(255,255,255,.85))} .pie b{margin-left:auto;color:#aaa}`;
    return { html: `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${cuerpo}</body></html>`, ancho: A4W, alto: A4H, paginas: total };
  }

  return { LISTA, GRUPOS, htmlVideo, htmlDiccionario };
};
