// Prototipo 11-14: vídeo de las "formas cercanas" del bonus (ii–V–I en G, ii–V–i en Am).
// Alberto (11-14): "los ejercicios que propones de posiciones cercanas en el PDF sería bueno hacerlos como ejercicio en
// vídeo" y "todo lo que salga en los PDF tiene que existir ya en el canal". Así que el vídeo NO inventa nada: toca las
// mismas rutas que calcula _proto-ficha-bonus.js para las páginas 5 y 6 (y las notas guía de la página 3), sobre la
// base de la progresión (un acorde por compás: ii | V | I | I), y el PDF puede apuntar a él.
//
// En pantalla: el mástil con la forma que suena (y, en fantasma, la que viene), la ruta entera en tres diagramas como
// en el PDF y la lista de rutas. Cada ruta dura 2 vueltas de la progresión (8 compases); en la base progresiva eso es
// justo un tramo de tempo.
// Se llama desde _proto-ficha-bonus.js (--video rutas|guias) con su contexto.
module.exports = function rutasVideo(cx) {
  const { AC, TX, C, LOGO, A2, TONO, RUTAS, NOMBRES, kicker, desc, diagrama, movimiento, INV, nombrePc, ivEn, AL_AIRE, tempos, vueltasPorRuta, guias, soloRuta } = cx;
  // ── tiempos: un compás tras otro, cada uno con su tempo (la base progresiva sube de 5 en 5) ──
  const BPMS = tempos.flatMap(([bpm, n]) => Array(n).fill(bpm)), NB = BPMS.length;
  const T0 = [0]; BPMS.forEach((b) => T0.push(T0[T0.length - 1] + 240 / b));
  // ── qué suena en cada compás: ciclo de 4 compases (ii | V | I | I); la ruta cambia cada `vueltasPorRuta` ciclos ──
  const NR = RUTAS.length, K = [0, 1, 2, 2];
  // soloRuta (Alberto 11-14: "vídeos individuales para estudiar una posición concreta"): todo el vídeo en una ruta.
  const paso = (c) => { const ciclo = Math.floor(c / 4); if (soloRuta !== undefined) return { r: soloRuta, k: K[c % 4], v: ciclo }; return { r: Math.floor(ciclo / vueltasPorRuta) % NR, k: K[c % 4], v: ciclo % vueltasPorRuta }; };
  const PASOS = BPMS.map((_, c) => (c % 4 === 0 && c === NB - 1 ? { ...paso(c - 1) } : paso(c)));   // el compás final repite el último acorde
  const id = (p) => p.r * 3 + p.k;
  // Alberto (11-14): "no sé si está muy claro qué notas se mueven y adónde, y cuáles se quedan fijas. Las que se quedan
  // siempre las hemos puesto con círculo blanco, pero ahora algunas salen con círculo blanco y al cambiar de acorde
  // cambian de sitio… igual ayuda una pequeña y fina flecha". Así que el aro blanco vuelve a significar SOLO "esta nota
  // se queda en el acorde siguiente", y cada nota que se mueve lleva una flecha fina hasta su destino (fantasma de
  // línea discontinua amarilla). Como eso depende de adónde se va, cada forma se dibuja una vez por pareja
  // (forma que suena, siguiente forma distinta): KEY[c] es la pareja del compás c y KT0[c] cuándo empezó a sonar.
  const IDS = PASOS.map(id), ND = IDS.map((x, c) => { for (let j = c + 1; j < NB; j++) if (IDS[j] !== x) return IDS[j]; return -1; });
  const KEY = IDS.map((x, c) => x + '_' + ND[c]), KT0 = KEY.map((k, c) => { let j = c; while (j > 0 && KEY[j - 1] === k) j--; return T0[j]; });
  const forma = (i) => RUTAS[Math.floor(i / 3)][i % 3];

  // Notas guía (Alberto 11-14): "estaría bien que salgan las notas que completan el acorde aunque sea en modo fantasma".
  // Para cada pareja de notas guía se busca, en las cuerdas libres y sin abrir la mano más de 4 trastes, una nota por
  // cada grado del acorde que falta (la tónica, mejor en una cuerda más grave: hace de bajo).
  function resto(v) {
    const puestas = v.trastes.map((t, st) => (t === null ? null : ivEn(v.a, (AL_AIRE[st] + t) % 12)));
    const faltan = v.a.f.filter((iv) => !puestas.includes(iv)).sort((x, y) => (x === '1' ? -1 : y === '1' ? 1 : 0));
    const fr = v.trastes.filter((t) => t !== null); let lo = Math.min(...fr), hi = Math.max(...fr);
    const gs = v.trastes.map((t, st) => (t === null ? -1 : st)).filter((x) => x >= 0), gLo = Math.min(...gs), gHi = Math.max(...gs);
    const libres = new Set([0, 1, 2, 3, 4, 5].filter((st) => v.trastes[st] === null)), out = [];
    faltan.forEach((iv) => {
      let mejor = null;
      libres.forEach((st) => { for (let t = Math.max(1, hi - 3); t <= lo + 3; t++) {
        if (ivEn(v.a, (AL_AIRE[st] + t) % 12) !== iv) continue;
        const dist = st < gLo ? gLo - st : st - gHi, centro = Math.abs(t - (lo + hi) / 2);
        const coste = dist * 2 + centro + (iv === '1' ? (st < gLo ? -6 : 0) : 0);
        if (!mejor || coste < mejor.coste) mejor = { st, t, coste };
      } });
      if (mejor) { out.push([mejor.st, mejor.t, iv]); libres.delete(mejor.st); lo = Math.min(lo, mejor.t); hi = Math.max(hi, mejor.t); }
    });
    return out;
  }

  function mastil() {
    const X0 = 150, X1 = 1830, Y0 = 46, H = 250, NF = 15, fw = (X1 - X0) / NF, sh = H / 5;
    const fx = (f) => (f === 0 ? X0 - 46 : X0 + (f - 0.5) * fw), sy = (s) => Y0 + (5 - s) * sh;
    let g = '';
    for (let f = 0; f <= NF; f++) g += `<line x1="${X0 + f * fw}" y1="${Y0}" x2="${X0 + f * fw}" y2="${Y0 + H}" stroke="${f === 0 ? '#ddd' : '#555'}" stroke-width="${f === 0 ? 7 : 2}"/>`;
    [3, 5, 7, 9, 15].forEach((f) => (g += `<circle cx="${X0 + (f - 0.5) * fw}" cy="${Y0 + H / 2}" r="7" fill="#333"/>`));
    g += `<circle cx="${X0 + 11.5 * fw}" cy="${Y0 + H * 0.3}" r="7" fill="#333"/><circle cx="${X0 + 11.5 * fw}" cy="${Y0 + H * 0.7}" r="7" fill="#333"/>`;
    for (let s = 0; s < 6; s++) g += `<line x1="${X0}" y1="${sy(s)}" x2="${X1}" y2="${sy(s)}" stroke="#bbb" stroke-width="${1 + (5 - s) * 0.45}"/>`;
    for (let f = 1; f <= NF; f++) g += `<text x="${fx(f)}" y="${Y0 + H + 66}" text-anchor="middle" font-size="16" fill="${C.suave}">${[3, 5, 7, 9, 12, 15].includes(f) ? f : ''}</text>`;
    // zona de cada ruta (trastes que ocupa entre sus tres formas)
    RUTAS.forEach((r, i) => {
      const fr = r.flatMap((v) => v.trastes.filter((t) => t !== null && t > 0)), a = Math.min(...fr), b = Math.max(...fr), zx = r.some((v) => v.trastes.includes(0)) ? X0 - 80 : X0 + (a - 1) * fw + 5;
      g += `<g class="zr" data-r="${i}" opacity="0"><rect x="${zx}" y="${Y0 - 42}" width="${X0 + b * fw - 5 - zx}" height="${H + 84}" rx="14" fill="${C.iv}" opacity=".06"/><rect x="${zx}" y="${Y0 - 42}" width="${X0 + b * fw - 5 - zx}" height="${H + 84}" rx="14" fill="none" stroke="${C.iv}" stroke-width="2" opacity=".45"/></g>`;
    });
    let fant = '', sol = '';
    [...new Set(KEY)].forEach((key) => {
      const [ci, ni] = key.split('_').map(Number), v = forma(ci), sgte = ni >= 0 ? forma(ni) : null, mismaRuta = sgte && Math.floor(ci / 3) === Math.floor(ni / 3);
      let fa = '', s2 = '';
      // resto del acorde (solo notas guía): fantasma gris con su intervalo
      if (guias) s2 += resto(v).map(([st, t, iv]) => { const x = fx(t), y = sy(st), rz = iv === '1', pc = (AL_AIRE[st] + t) % 12;
        return `<circle cx="${x}" cy="${y}" r="19" fill="#141414" stroke="${rz ? '#d0584d' : '#8a8a8a'}" stroke-width="2" stroke-dasharray="4 4"/><text x="${x}" y="${y + 5.5}" text-anchor="middle" font-size="15" font-weight="700" fill="${rz ? '#e08a80' : '#a5a5a5'}">${nombrePc(pc)}</text><text x="${x + 22}" y="${y - 14}" text-anchor="middle" font-size="12" font-weight="700" fill="#8a8a8a">${iv}</text>`; }).join('');
      v.trastes.forEach((t, st) => {
        if (t === null) return;
        const pc = (AL_AIRE[st] + t) % 12, iv = ivEn(v.a, pc), x = fx(t), y = sy(st), rz = iv === '1', guia = v.a.g.includes(iv);
        const seQueda = sgte && sgte.trastes[st] === t;
        // aro blanco = se queda; la que se mueve va sin aro. Las notas guía ya NO llevan aro dorado (Alberto 11-14: sabiendo
        // que son la 3ª y la 7ª no hace falta; el intervalo ya está en la chapa): el amarillo queda solo para el movimiento.
        // El blanco es el BORDE de la nota, no un aro aparte (Alberto 11-14: separado se monta sobre las notas vecinas).
        s2 += `<circle cx="${x}" cy="${y}" r="22" fill="${rz ? C.raiz : C.nota}" stroke="${seQueda ? '#fff' : '#0c0c0c'}" stroke-width="${seQueda ? 4 : 2}"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="19" font-weight="800" fill="#fff">${nombrePc(pc)}</text>`;
        if (!rz) s2 += `<circle cx="${x + 21}" cy="${y - 19}" r="11.5" fill="#141414" stroke="#777"/><text x="${x + 21}" y="${y - 14.5}" text-anchor="middle" font-size="${iv.length > 1 ? 11.5 : 13}" font-weight="700" fill="${C.iv}">${iv}</text>`;
      });
      if (sgte) sgte.trastes.forEach((t, st) => {
        if (t === null || v.trastes[st] === t) return;   // la que se queda no necesita fantasma: ya lleva el aro blanco
        const pc = (AL_AIRE[st] + t) % 12, iv = ivEn(sgte.a, pc), x = fx(t), y = sy(st), rz = iv === '1', rg = rz ? 25 : 21;
        fa += `<circle cx="${x}" cy="${y}" r="${rg}" fill="#141414" stroke="${C.iv}" stroke-width="2.5" stroke-dasharray="6 4"/>${rz ? `<circle cx="${x}" cy="${y}" r="19" fill="none" stroke="#d0584d" stroke-width="2" stroke-dasharray="5 4"/>` : ''}<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="16" font-weight="700" fill="${rz ? '#e08a80' : C.iv}">${nombrePc(pc)}</text>`;
        // flecha fina desde la nota que suena en esa cuerda hasta su destino (no al cambiar de ruta: sería un salto)
        const t0 = v.trastes[st];
        if (t0 !== null && mismaRuta) { const d = t > t0 ? 1 : -1, xa = fx(t0) + d * 28, xb = x - d * (rg + 5);
          if ((xb - xa) * d > 14) fa += `<line x1="${xa}" y1="${y}" x2="${xb - d * 9}" y2="${y}" stroke="${C.iv}" stroke-width="2.2"/><path d="M${xb} ${y} l${-d * 12} -6 l0 12 z" fill="${C.iv}"/>`; }
      });
      fant += `<g class="vg" data-k="${key}" opacity="0">${fa}</g>`; sol += `<g class="vs" data-k="${key}" opacity="0">${s2}</g>`;
    });
    return `<svg width="1880" height="${Y0 + H + 80}" viewBox="0 0 1880 ${Y0 + H + 80}">${g}${fant}${sol}</svg>`;
  }

  const ANCHO = !process.env.DG_ESTRECHO;   // diagramas de la ruta con las cuerdas separadas (prueba 11-14)
  function html() {
    const FUN = [AC[0].fun, AC[1].fun, AC[2].fun, AC[2].fun];
    const tira = [0, 1, 2, 2].map((k, j) => `<div class="pb" data-j="${j}"><i>${FUN[j]}</i><b>${AC[k].nom}</b></div>`).join('');
    const rutasHtml = RUTAS.map((r, i) => `<div class="rt" data-r="${i}" style="opacity:0"><div class="rdg">${r.map((v, k) => `<div class="dg" data-id="${i * 3 + k}">${diagrama({ ...v, a: { ...v.a, g: [] } }, v.a.nom, v.sub || INV[v.bajo] || '', ANCHO)}</div>`).join('<div class="fl">→</div>')}</div>
      <div class="mv">${r.slice(1).map((v, k) => `<span><b>${r[k].a.nom} → ${v.a.nom}</b> ${movimiento(r[k], v)}</span>`).join('')}</div></div>`).join('');
    // Vídeo de una sola ruta / un solo sitio (Alberto 11-15: "pone dos sitios del mástil, pero en todo el vídeo sale
    // la opción 1, nunca cambia a la 2"): el rótulo dice que el vídeo es solo de esa, y las demás, que van en su vídeo.
    const lista = RUTAS.map((r, i) => `<div class="rr" data-r="${i}"><div class="rn">${i + 1}</div><div class="rx"><b>${NOMBRES[i].t}</b><span>${NOMBRES[i].s}${soloRuta !== undefined && i !== soloRuta ? ' · otro vídeo' : ''}</span></div></div>`).join('');
    const hayTempos = new Set(BPMS).size > 1, TPS = [...new Set(BPMS)];
    return `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0} body{width:1920px;height:1080px;background:${C.fondo};color:${C.texto};font-family:Helvetica,Arial,sans-serif;overflow:hidden;position:relative}
svg text{font-family:Helvetica,Arial,sans-serif}
.h{position:absolute;left:60px;top:30px} .k{font-size:17px;letter-spacing:5px;text-transform:uppercase;color:${C.iv}} .nom{font-size:84px;font-weight:800;letter-spacing:-2px;line-height:1.05}
.d{font-size:21px;color:${C.suave};margin-top:2px}
.tira{position:absolute;left:800px;top:44px;display:flex;gap:12px} .pb{width:214px;height:118px;border-radius:16px;background:${C.panel};border:3px solid ${C.borde};display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:.5}
.pb i{font-style:normal;font-size:18px;color:${C.suave};letter-spacing:2px} .pb b{font-size:50px;line-height:1.05}
.pb.on{opacity:1;border-color:${C.iv};background:#1f1c10} .pb.on i{color:${C.iv}}
.mastil{position:absolute;left:20px;top:200px}
.izq{position:absolute;left:60px;top:590px;width:400px} .fnum{font-size:22px;color:${C.suave}} .fnum b{color:${C.iv};font-size:30px}
.act{font-size:104px;font-weight:800;line-height:1.02;margin-top:8px} .inv{font-size:30px;color:#ddd} .vu{font-size:20px;color:${C.suave};margin-top:18px;letter-spacing:1px}
.sig{font-size:22px;color:#bbb;margin-top:10px} .sig b{color:#fff}
.rt{position:absolute;left:450px;top:574px;width:920px} .rdg{display:flex;align-items:center;gap:4px} .dg{border:3px solid transparent;border-radius:16px;padding:6px 2px 0;opacity:.42}
.dg svg{height:${ANCHO ? 286 : 346}px;width:auto;display:block} .dg.on{opacity:1;border-color:${C.iv};background:#181818} .dg.sg{opacity:.75}
.fl{font-size:44px;color:${C.iv};font-weight:800}
.mv{margin-top:10px;display:flex;gap:26px;font-size:19px;color:#aaa} .mv b{color:#ddd;font-weight:700;margin-right:6px}
.lista{position:absolute;left:1400px;top:590px;width:470px} .lk{font-size:15px;text-transform:uppercase;letter-spacing:2px;color:${C.suave};margin-bottom:10px}
.rr{display:flex;gap:16px;align-items:center;padding:12px 16px;border-radius:14px;border:2px solid transparent;margin-bottom:8px;opacity:.45}
.rn{width:46px;height:46px;border-radius:23px;background:#2a2a2a;color:#ddd;font-size:24px;font-weight:800;text-align:center;line-height:46px;flex:none}
.rx b{display:block;font-size:24px} .rx span{font-size:17px;color:#aaa}
.rr.on{opacity:1;border-color:${C.iv};background:#1c1c1c} .rr.on .rn{background:${C.iv};color:#111} .rr.he{opacity:.75}
.marca{position:absolute;right:30px;top:16px;width:61px;height:61px;filter:drop-shadow(0 0 1.5px rgba(255,255,255,.85)) drop-shadow(0 0 1px rgba(255,255,255,.85))}
.ley{position:absolute;left:800px;top:170px;display:flex;gap:26px;font-size:17px;color:#bbb;align-items:center} .ley span{display:flex;align-items:center;gap:8px} .ley em{font-style:normal;color:${C.iv};margin-left:-4px} .ley i{width:20px;height:20px;border-radius:10px;display:inline-block;flex:none}
.guia{position:absolute;left:60px;right:60px;top:1004px;padding:13px 22px;border-radius:12px;background:#151515;border-left:5px solid ${C.iv};font-size:21px;color:#ccc} .guia b{color:#fff}
.tp{position:absolute;right:26px;top:140px;width:70px;text-align:center;font-size:17px;color:${C.iv};font-weight:700}
/* Escalera del tempo (Alberto 11-16: "estaría bien que se viera la escalera del tempo, pero no sé si hay mucho espacio"):
   va en el hueco bajo el nombre del acorde, en horizontal; solo en los vídeos progresivos. */
.esc{position:absolute;left:60px;top:872px;width:372px} .esc .et{font-size:17px;color:#aaa;margin-bottom:8px} .esc .et b{color:${C.iv};font-size:20px}
.esc .eb{display:flex;align-items:flex-end;gap:5px;height:66px} .esc .ep{flex:1;border-radius:4px 4px 0 0;background:#2c2c2c} .esc .ep.he{background:#6b5a1c} .esc .ep.on{background:${C.iv}}
.esc .en{display:flex;gap:5px;margin-top:4px} .esc .en span{flex:1;text-align:center;font-size:${TPS.length > 7 ? 12 : 15}px;color:#777} .esc .en span.on{color:#fff;font-weight:700}
</style></head><body>
<div class="h"><div class="k">${kicker}</div><div class="nom">${TX.grande} <span style="font-size:52px;color:#ddd;letter-spacing:0">${TX.sub}</span></div><div class="d">${desc}</div></div>
<div class="tira">${tira}</div>
<div class="ley">${guias ? `<span><i style="background:${C.nota}"></i>nota guía: la que tocas</span>` : ''}<span><i style="background:${C.nota};border:3px solid #fff"></i>se queda</span><span><i style="border:2.5px dashed ${C.iv}"></i><em>→</em>se mueve aquí</span>${guias ? '<span><i style="border:2px dashed #8a8a8a"></i>resto del acorde</span>' : ''}</div>
<div class="mastil">${mastil()}</div>
<div class="izq"><div class="fnum" id="fnum"></div><div class="act" id="act"></div><div class="inv" id="inv"></div><div class="sig" id="sig"></div><div class="vu" id="vu"></div></div>
${rutasHtml}
<div class="lista"><div class="lk">${soloRuta !== undefined ? 'Este vídeo: solo ' + (NR > 2 ? 'la ruta ' : 'el sitio ') + (soloRuta + 1) : NR > 2 ? 'Las ' + NR + ' rutas' : 'Dos sitios del mástil'}</div>${lista}</div>
<div class="guia"><b>Notas guía = la 3ª y la 7ª.</b> La 3ª dice si el acorde es mayor o menor y la 7ª, qué clase de séptima lleva: son las que lo distinguen. ${A2 ? `En el ${AC[2].nom} (triada) llegan a la b3 y a la tónica.` : 'Al cambiar de acorde casi no se mueven.'}</div>
<img class="marca" src="${LOGO}">
<div style="position:absolute;right:30px;top:92px;width:61px;text-align:center"><div style="display:flex;gap:7px">${[0, 1, 2, 3].map(() => '<span class="bt" style="width:10px;height:10px;border-radius:5px;background:#ddd;display:inline-block"></span>').join('')}</div><div id="cc" style="font-size:14px;color:#888;margin-top:4px"></div></div>
<div class="tp" id="tp"></div>
${hayTempos ? `<div class="esc"><div class="et" id="et"></div><div class="eb">${TPS.map((_, i) => `<div class="ep" style="height:${Math.round(30 + 70 * i / (TPS.length - 1))}%"></div>`).join('')}</div><div class="en">${TPS.map((b) => `<span>${b}</span>`).join('')}</div></div>` : ''}
<script>
const T0=${JSON.stringify(T0.map((x) => +x.toFixed(4)))}, BPMS=${JSON.stringify(BPMS)}, NB=${NB}, NR=${NR}, VPR=${soloRuta !== undefined ? Math.floor((NB - 1) / 4) : vueltasPorRuta}, HAYT=${hayTempos}, TPS=${JSON.stringify(TPS)};
const PASOS=${JSON.stringify(PASOS)}, KEY=${JSON.stringify(KEY)}, KT0=${JSON.stringify(KT0.map((x) => +x.toFixed(4)))};
const NOM=${JSON.stringify(RUTAS.map((r) => r.map((v) => ({ n: v.a.nom, s: v.sub || INV[v.bajo] || '' }))))};
const $$=(q)=>[...document.querySelectorAll(q)], id=(p)=>p.r*3+p.k;
window.setT=function(t){
  // compás: antes de 0 (la entrada) se enseña ya la primera forma, para colocar la mano
  // La forma nueva se adelanta 0,15 s al compás (el fundido termina justo en el tiempo 1): para tocar encima hay que
  // verla un instante antes de que suene. El metrónomo y el número de compás van con el tiempo real.
  const tr=t; t=t+0.15;
  let c=0; while(c<NB-1 && t>=T0[c+1]) c++;
  let cr=0; while(cr<NB-1 && tr>=T0[cr+1]) cr++;
  const p=PASOS[c], ant=c>0?PASOS[c-1]:p, sg=c<NB-1?PASOS[c+1]:p, t0=T0[c], cur=id(p), pre=id(ant), nxt=id(sg);
  const a=(t>=0&&cur!==pre)?Math.max(0,Math.min(1,(t-t0)/0.15)):1, ag=Math.max(0,Math.min(1,(t-t0)/0.5));
  const kc=KEY[c], kp=c>0?KEY[c-1]:kc, agk=Math.max(0,Math.min(1,(t-KT0[c])/0.5));
  $$('.vs').forEach((n)=>{ const k=n.dataset.k; n.setAttribute('opacity',(k===kc?a:(k===kp&&kc!==kp?1-a:0)).toFixed(3)); });
  // destino y flechas: aparecen medio segundo después de cambiar de forma y se quedan hasta el cambio siguiente
  $$('.vg').forEach((n)=>{ n.setAttribute('opacity',(n.dataset.k===kc?(t<0?1:agk)*0.95:0).toFixed(3)); });
  $$('.zr').forEach((n)=>n.setAttribute('opacity',+n.dataset.r===p.r?1:0));
  $$('.rt').forEach((n)=>n.style.opacity=+n.dataset.r===p.r?1:0);
  $$('.dg').forEach((n)=>{ const i=+n.dataset.id; n.className='dg'+(i===cur?' on':(i===nxt?' sg':'')); });
  $$('.rr').forEach((n)=>{ const r=+n.dataset.r; n.className='rr'+(r===p.r?' on':''); });
  $$('.pb').forEach((n)=>{ n.className='pb'+((t>=0||true)&&+n.dataset.j===c%4&&c<NB-1?' on':(c===NB-1&&+n.dataset.j===3?' on':'')); });
  document.getElementById('fnum').innerHTML='${soloRuta !== undefined ? 'Solo ' + (NR > 2 ? 'la ruta' : 'el sitio') : NR > 2 ? 'Ruta' : 'Sitio'} <b>'+(p.r+1)+'</b>${soloRuta !== undefined ? '' : " de '+NR+'"}';
  document.getElementById('act').textContent=NOM[p.r][p.k].n;
  document.getElementById('inv').textContent=NOM[p.r][p.k].s;
  document.getElementById('sig').innerHTML=nxt!==cur?'Después: <b>'+NOM[sg.r][sg.k].n+'</b>'+(sg.r!==p.r?' · cambio de ${NR > 2 ? 'ruta' : 'sitio'}':''):'';
  document.getElementById('vu').textContent=tr<0?'ENTRADA · coloca la mano':'VUELTA '+(p.v+1)+' DE '+VPR;
  // metrónomo: en la entrada, dos compases al tempo inicial
  const dur=240/BPMS[cr], tm=tr>=0?tr-T0[cr]:((tr%dur)+dur)%dur, beat=Math.min(3,Math.floor(tm/(dur/4)));
  $$('.bt').forEach((n,i)=>n.style.opacity=i===beat?1:0.25);
  document.getElementById('cc').textContent=tr<0?'':cr+1;
  document.getElementById('tp').textContent=HAYT?BPMS[cr]+' bpm':'';
  if(HAYT){ const ti=TPS.indexOf(BPMS[cr]); let q=cr; while(q<NB&&BPMS[q]===BPMS[cr]) q++; const f=q-cr;
    $$('.ep').forEach((n,i)=>n.className='ep'+(i===ti?' on':(i<ti?' he':''))); $$('.en span').forEach((n,i)=>n.className=i===ti?'on':'');
    document.getElementById('et').innerHTML='Tempo <b>'+BPMS[cr]+' bpm</b>'+(ti<TPS.length-1?' · sube a '+TPS[ti+1]+' en '+f+(f===1?' compás':' compases'):' · tempo final'); }
};
</script></body></html>`;
  }
  return { html, T0, NB, BPMS, PASOS };
};
