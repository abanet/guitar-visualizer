// Prototipo 11-13: páginas extra del PDF descargable de la ficha de acorde (Alberto: "tiene que ser algo más extenso:
// todas las formas de poner el acorde, las escalas más explicadas y algo de teoría"). Se llama desde
// _proto-ficha-acorde.js con su contexto (teoría, librería de digitaciones, dibujo de diagramas).
// Todo lo que es dato sale calculado; los textos son teoría estándar escrita para el tipo m7 (revisarlos por tipo).
// Las 17 formas del Mel Bay "Deluxe Encyclopedia of Guitar Chords" para Am7 salen todas en digitaciones() (11-13).
module.exports = function paginasDoc(cx) {
  const DOM = cx.TIPO_ID === '7';   // dominante (ficha 02, D7): textos propios; los del m7 se quedan como estaban
  const MENOR = !!cx.CTX_MENOR;     // dominante como V de un tono menor (ficha 05, E7)
  const { ACORDE, RAIZ, TIPO, C, SEMI, deletrear, grado, digitaciones, diagrama, AL_AIRE, pcR, TONOS_MAYORES, LOGO } = cx;
  const N = (iv) => deletrear(RAIZ, iv);
  const ROTULO_BAJO = { '1': 'Fundamental', b3: '1ª inversión', '3': '1ª inversión', '5': '2ª inversión', b5: '2ª inversión', b7: '3ª inversión', '7': '3ª inversión' };
  const ordenBajo = (iv) => TIPO.formula.indexOf(iv);

  // ── selección de digitaciones por familia (sin variantes repetidas) ──
  const todas = digitaciones();
  const unaPor = (lista, clave) => {
    const m = new Map();
    lista.forEach((d) => { const k = clave(d), suma = d.trastes.reduce((s, t) => s + (t || 0), 0), prev = m.get(k);
      if (!prev || d.min < prev.min || (d.min === prev.min && suma < prev.suma)) m.set(k, { ...d, suma }); });
    return [...m.values()];
  };
  const completas = unaPor(todas.filter((d) => d.familia === 'Cejilla' || d.familia === 'Abierto'), (d) => d.cuerdas + '|' + d.min)
    .sort((a, b) => a.min - b.min).slice(0, cx.TIPO_ID === 'm7b5' ? 0 : 4);   // m7b5: las de 5-6 cuerdas que salen son digitaciones raras; fuera
  const porCuerdas = (fam, cuerdas) => unaPor(todas.filter((d) => d.familia === fam && d.cuerdas === cuerdas), (d) => d.bajo)
    .sort((a, b) => ordenBajo(a.bajo) - ordenBajo(b.bajo));
  const shells = unaPor(todas.filter((d) => d.familia.startsWith('Shell')), (d) => d.cuerdas + d.familia).sort((a, b) => a.min - b.min).slice(0, 4);

  const fila = (titulo, sub, ds, rotulo) => !ds.length ? '' : `<div class="fila"><div class="fl"><b>${titulo}</b><span>${sub}</span></div><div class="fd">${
    ds.map((d) => `<div class="dg">${diagrama(d, rotulo(d), C.texto, true)}<div class="db">bajo: ${N(d.bajo)} (${d.bajo})</div></div>`).join('')}</div></div>`;
  const inv = (d) => ROTULO_BAJO[d.bajo] || d.bajo;

  const cab = (t, n) => `<div class="cab"><div class="ct"><b>${ACORDE}</b> · ${t}</div><div class="cn">${n}</div></div>`;
  const pie = `<img class="logo" src="${LOGO}">`;

  // ── Página: teoría ──
  const madreII = TONOS_MAYORES[(pcR - 2 + 12) % 12], V = deletrear(madreII, '5');
  const madreVI = TONOS_MAYORES[(pcR - 9 + 12) % 12], madreIII = TONOS_MAYORES[(pcR - 4 + 12) % 12];
  const escMay = ['1', '2', '3', '4', '5', '6', '7'];
  const caja = (iv, cls) => `<span class="nb ${cls}">${N(iv)}<i>${iv}</i></span>`;
  const teoriaM7 = () => `<div class="pag">${cab('Teoría', 3)}
  <div class="col2">
   <div>
    <h2>Cómo se construye</h2>
    <p>Se apilan terceras desde ${RAIZ} con las notas de la escala <b>menor natural de ${RAIZ}</b>: se toman sus grados 1, 3, 5 y 7.</p>
    <div class="fila-n">${['1', '2', 'b3', '4', '5', 'b6', 'b7'].map((iv) => caja(iv, iv === '1' ? 'rz' : TIPO.formula.includes(iv) ? 'ac' : '')).join('')}<span class="lbn">${RAIZ} menor natural</span></div>
    <p>Torre de terceras: ${N('1')} → ${N('b3')} (3ª menor, 3 semitonos) · ${N('b3')} → ${N('5')} (3ª mayor, 4) · ${N('5')} → ${N('b7')} (3ª menor, 3).</p>
    <p><b>¿Por qué se escribe 1 – b3 – 5 – b7?</b> Los números de cualquier acorde se miden contra la escala <b>mayor</b> de su tónica, que es la referencia común. Comparadas con ${RAIZ} mayor, la 3ª (${deletrear(RAIZ, '3')} → ${N('b3')}) y la 7ª (${deletrear(RAIZ, '7')} → ${N('b7')}) del ${ACORDE} están medio tono más bajas.</p>
    <div class="fila-n">${escMay.map((iv) => caja(iv, ['3', '7'].includes(iv) ? 'baja' : ['1', '5'].includes(iv) ? 'ref' : '')).join('')}<span class="lbn">${RAIZ} mayor (referencia)</span></div>
    <h2>Qué lleva dentro</h2>
    <p><b>${RAIZ}m</b> (${['1', 'b3', '5'].map(N).join(' ')}) + la <b>b7</b> (${N('b7')}). Las tres notas de arriba forman <b>${N('b3')} mayor</b> (${['b3', '5', 'b7'].map(N).join(' ')}): por eso ${ACORDE} suena suave, con un mayor escondido.</p>
    <p><b>${N('b3')}6</b> tiene exactamente las mismas cuatro notas. Lo que decide cuál es cuál es el bajo y el contexto.</p>
    <h2>Notas guía</h2>
    <p>La <b>b3</b> (${N('b3')}) dice que es menor y la <b>b7</b> (${N('b7')}) que es de séptima. Con esas dos ya suena el acorde; la 5ª se puede quitar.</p>
   </div>
   <div>
    <h2>Dónde aparece</h2>
    <table class="tb"><tr><th>Función</th><th>Tonalidad</th><th>Progresión típica</th></tr>
     <tr><td><b>ii</b></td><td>${madreII} mayor</td><td>${ACORDE} → ${V}7 → ${madreII}maj7 (ii–V–I)</td></tr>
     <tr><td><b>vi</b></td><td>${madreVI} mayor</td><td>${madreVI}maj7 → ${ACORDE} → ${deletrear(madreVI, '2')}m7 → ${deletrear(madreVI, '5')}7 (I–vi–ii–V)</td></tr>
     <tr><td><b>iii</b></td><td>${madreIII} mayor</td><td>${ACORDE} → ${deletrear(madreIII, '6')}m7 → ${deletrear(madreIII, '2')}m7 → ${deletrear(madreIII, '5')}7 (iii–vi–ii–V)</td></tr>
    </table>
    <h2>Cómo se mueven las notas guía en el ii–V–I</h2>
    <p>De ${ACORDE} a ${V}7: la b7 (${N('b7')}) baja medio tono a ${deletrear(V, '3')}, la 3ª de ${V}7; la b3 (${N('b3')}) se queda quieta y pasa a ser la b7 de ${V}7.
    De ${V}7 a ${madreII}maj7: ${deletrear(V, 'b7')} baja a ${deletrear(madreII, '3')} y ${deletrear(V, '3')} se queda como 7ª de ${madreII}maj7. Tocar solo esas dos voces ya dibuja la progresión.</p>
    <h2>Tensiones</h2>
    <table class="tb"><tr><th>Tensión</th><th>Nota</th><th>Uso</th></tr>
     <tr><td>9</td><td>${N('9')}</td><td>Dórica y eólica. Suena bien siempre.</td></tr>
     <tr><td>11</td><td>${N('11')}</td><td>La más segura sobre un acorde menor.</td></tr>
     <tr><td>13</td><td>${N('13')}</td><td>Color dórico (6ª mayor).</td></tr>
     <tr><td>b13</td><td>${N('b13')}</td><td>Color eólico; mejor de paso que de apoyo.</td></tr>
     <tr><td>b9</td><td>${N('b9')}</td><td>Frigia; choca con la tónica: solo de paso.</td></tr>
    </table>
   </div>
  </div>${pie}</div>`;
  // Dominante: T = el acorde al que resuelve (una 4ª arriba), II = el ii que lo precede, TT = su sustituto tritonal.
  const T = N('4'), II = N('5'), TT = N('b5');
  const teoria7 = () => `<div class="pag">${cab('Teoría', 3)}
  <div class="col2">
   <div>
    <h2>Cómo se construye</h2>
    <p>Se apilan terceras desde ${RAIZ} con las notas de la escala <b>mixolidia de ${RAIZ}</b> (las de ${T} mayor empezando en ${RAIZ}, su 5º grado): se toman sus grados 1, 3, 5 y 7.</p>
    <div class="fila-n">${['1', '2', '3', '4', '5', '6', 'b7'].map((iv) => caja(iv, iv === '1' ? 'rz' : TIPO.formula.includes(iv) ? 'ac' : '')).join('')}<span class="lbn">${RAIZ} mixolidia</span></div>
    <p>Torre de terceras: ${N('1')} → ${N('3')} (3ª mayor, 4 semitonos) · ${N('3')} → ${N('5')} (3ª menor, 3) · ${N('5')} → ${N('b7')} (3ª menor, 3).</p>
    <p><b>¿Por qué se escribe 1 – 3 – 5 – b7?</b> Los números de cualquier acorde se miden contra la escala <b>mayor</b> de su tónica, que es la referencia común. Comparado con ${RAIZ} mayor, solo cambia la 7ª (${N('7')} → ${N('b7')}), que está medio tono más baja.</p>
    <div class="fila-n">${escMay.map((iv) => caja(iv, iv === '7' ? 'baja' : ['1', '3', '5'].includes(iv) ? 'ref' : '')).join('')}<span class="lbn">${RAIZ} mayor (referencia)</span></div>
    <h2>Qué lleva dentro</h2>
    <p><b>${RAIZ} mayor</b> (${['1', '3', '5'].map(N).join(' ')}) + la <b>b7</b> (${N('b7')}). Las tres notas de arriba forman <b>${N('3')} disminuido</b> (${['3', '5', 'b7'].map(N).join(' ')}).</p>
    <p>Entre la 3ª (${N('3')}) y la b7 (${N('b7')}) hay un <b>tritono</b> (6 semitonos), el intervalo más inestable: por eso el ${ACORDE} pide resolver. <b>${TT}7</b> tiene ese mismo tritono (${deletrear(TT, '3')} y ${deletrear(TT, 'b7')}) y puede ocupar su lugar: es su sustituto tritonal.</p>
    <h2>Notas guía</h2>
    <p>La <b>3</b> (${N('3')}) dice que es mayor y la <b>b7</b> (${N('b7')}) que es dominante. Con esas dos ya suena el acorde; la 5ª se puede quitar.</p>
   </div>
   <div>
    <h2>Dónde aparece</h2>
    <table class="tb"><tr><th>Función</th><th>Tonalidad</th><th>Progresión típica</th></tr>
     <tr><td><b>V</b></td><td>${T} mayor</td><td>${II}m7 → ${ACORDE} → ${T}maj7 (ii–V–I)</td></tr>
     <tr><td><b>V</b></td><td>${T} menor</td><td>${II}m7b5 → ${ACORDE} → ${T}m (ii–V–i)</td></tr>
     <tr><td><b>I7</b></td><td>Blues en ${RAIZ}</td><td>${RAIZ}7 · ${T}7 · ${II}7 (I7–IV7–V7)</td></tr>
     <tr><td><b>V del V</b></td><td>${N('b7')} mayor</td><td>${N('b7')} → ${ACORDE} → ${T}7 → ${N('b7')}</td></tr>
    </table>
    <h2>Cómo se mueven las notas guía en el ${MENOR ? 'ii–V–i' : 'ii–V–I'}</h2>
    ${MENOR ? `<p>De ${II}m7b5 a ${ACORDE}: la b7 de ${II}m7b5 (${deletrear(II, 'b7')}) baja medio tono a ${N('3')}, la 3ª de ${ACORDE}; su b3 (${deletrear(II, 'b3')}) se queda quieta y pasa a ser la b7.
    De ${ACORDE} a ${T}m: la 3ª (${N('3')}) sube medio tono a ${T}, la tónica, y la b7 (${N('b7')}) baja a ${deletrear(T, 'b3')}, su b3. Tocar solo esas dos voces ya dibuja la progresión.</p>` : `<p>De ${II}m7 a ${ACORDE}: la b7 de ${II}m7 (${deletrear(II, 'b7')}) baja medio tono a ${N('3')}, la 3ª de ${ACORDE}; su b3 (${deletrear(II, 'b3')}) se queda quieta y pasa a ser la b7.
    De ${ACORDE} a ${T}maj7: la b7 (${N('b7')}) baja a ${deletrear(T, '3')}, la 3ª de ${T}maj7, y la 3ª (${N('3')}) se queda como su 7ª. Tocar solo esas dos voces ya dibuja la progresión.</p>`}
    <h2>Tensiones</h2>
    <table class="tb"><tr><th>Tensión</th><th>Nota</th><th>Uso</th></tr>
     <tr><td>9</td><td>${N('9')}</td><td>Mixolidia. Suena bien siempre.</td></tr>
     <tr><td>13</td><td>${N('13')}</td><td>Mixolidia: el color del dominante de jazz.</td></tr>
     <tr><td>#11</td><td>${N('#11')}</td><td>Lidia dominante: brillante.</td></tr>
     <tr><td>b9</td><td>${N('b9')}</td><td>Frigia dominante: tira hacia un acorde menor.</td></tr>
     <tr><td>#9</td><td>${N('b3')}</td><td>La b3 del blues encima de la 3ª: el acorde «Hendrix» (${ACORDE}#9).</td></tr>
     <tr><td>11</td><td>${N('11')}</td><td>Choca con la 3ª: de paso, o en lugar de la 3ª (${ACORDE}sus4).</td></tr>
    </table>
   </div>
  </div>${pie}</div>`;
  // ── Tipos añadidos después del m7 y el dominante (11-13): maj7 (ficha 03), m7b5 (04) y menor (06). Cada uno trae
  // sus textos en EX; donde EX no existe, siguen valiendo los del m7 y el dominante, sin tocar.
  const K = cx.TIPO_ID;
  const tabla = (cabs, filas) => `<table class="tb"><tr>${cabs.map((c) => `<th>${c}</th>`).join('')}</tr>${filas.map((f) => `<tr>${f.map((c, i) => `<td>${i === 0 && cabs[0] === 'Función' ? `<b>${c}</b>` : c}</td>`).join('')}</tr>`).join('')}</table>`;
  const filaN = (ivs, rot, cls) => `<div class="fila-n">${ivs.map((iv) => caja(iv, cls(iv))).join('')}<span class="lbn">${rot}</span></div>`;
  const delAcorde = (iv) => (iv === '1' ? 'rz' : TIPO.formula.includes(iv) ? 'ac' : '');
  const pagTeoria = (izq, der) => `<div class="pag">${cab('Teoría', 3)}<div class="col2"><div>${izq}</div><div>${der}</div></div>${pie}</div>`;
  const pagErrores = (errs, titulo, intro, canciones, cierre) => `<div class="pag">${cab('Errores típicos · Para escuchar', 11)}<div class="col2"><div>
    <h2>Errores típicos</h2><ul class="lst">${errs.map(([t, d]) => `<li><b>${t}</b> ${d}</li>`).join('')}</ul></div>
    <div><h2>${titulo}</h2><p class="intro">${intro}</p><ul class="lst">${canciones.map(([t, d]) => `<li><b>${t}</b> ${d}</li>`).join('')}</ul>
    <p class="intro">${cierre}</p></div></div>${pie}</div>`;
  const E_RECORRER = ['Recorrer la escala de arriba abajo.', 'Eso es un ejercicio, no una frase: haz frases cortas y deja silencios.'];
  const E_ZONA = ['Quedarse en una sola zona del mástil.', 'El arpegio está en todo el mástil: usa al menos dos zonas.'];
  const D_ARP = ['Arpegio en una zona', `Toca ${TIPO.formula.map(N).join(' – ')} subiendo y bajando en una sola zona del mástil, a tempo con el vídeo.`];
  const D_ARP2 = ['Arpegio en dos zonas', 'Ahora en dos zonas seguidas: cambia de una a otra sin parar el ritmo.'];
  const D_GRABA = ['Grábate', 'Improvisa dos minutos con el vídeo completo y escúchate: ¿terminas las frases en notas del acorde?'];
  const D_DROP2 = ['Acompañar', 'Dos minutos de acompañamiento con drop 2 en cuerdas 4-3-2-1: cambia de inversión cada 4 compases.'];
  const objetivo = (esc) => [`${esc} + nota objetivo`, `Improvisa con la ${esc.toLowerCase()} eligiendo una nota objetivo del acorde (${TIPO.formula.map(N).join(', ')}) y termina cada frase en ella. Cámbiala cada dos minutos.`];
  const EXTRA = {
    maj7: () => { const ii = N('2'), v = N('5'), iv4 = N('5'); return {
      teoria: () => pagTeoria(`
        <h2>Cómo se construye</h2>
        <p>Se apilan terceras desde ${RAIZ} con las notas de la escala <b>mayor de ${RAIZ}</b>: se toman sus grados 1, 3, 5 y 7.</p>
        ${filaN(escMay, RAIZ + ' mayor', delAcorde)}
        <p>Torre de terceras: ${N('1')} → ${N('3')} (3ª mayor, 4 semitonos) · ${N('3')} → ${N('5')} (3ª menor, 3) · ${N('5')} → ${N('7')} (3ª mayor, 4).</p>
        <p><b>¿Por qué se escribe 1 – 3 – 5 – 7?</b> Los números de cualquier acorde se miden contra la escala mayor de su tónica, y este sale de ella tal cual: ninguno lleva alteración. Ojo con el nombre: «maj7» se refiere a la 7ª mayor (${N('7')}); ${RAIZ}7 a secas lleva la b7 (${N('b7')}) y es otro acorde, un dominante.</p>
        <h2>Qué lleva dentro</h2>
        <p><b>${RAIZ} mayor</b> (${['1', '3', '5'].map(N).join(' ')}) + la <b>7ª mayor</b> (${N('7')}). Las tres notas de arriba forman <b>${N('3')} menor</b> (${['3', '5', '7'].map(N).join(' ')}): un menor escondido dentro de un mayor, de ahí su aire soñador.</p>
        <p>La 7ª (${N('7')}) está a medio tono de la tónica (${RAIZ}). Si la melodía descansa en la tónica aguda, las dos rozan: en ese caso se suele tocar <b>${RAIZ}6</b> en su lugar.</p>
        <h2>Notas guía</h2>
        <p>La <b>3</b> (${N('3')}) dice que es mayor y la <b>7</b> (${N('7')}) que es maj7 y no dominante. Con esas dos ya suena el acorde; la 5ª se puede quitar.</p>`, `
        <h2>Dónde aparece</h2>
        ${tabla(['Función', 'Tonalidad', 'Progresión típica'], [['I', RAIZ + ' mayor', `${ii}m7 → ${v}7 → ${ACORDE} (ii–V–I)`], ['I', RAIZ + ' mayor', `${ACORDE} → ${N('6')}m7 → ${ii}m7 → ${v}7 (I–vi–ii–V)`], ['IV', iv4 + ' mayor', `${iv4}maj7 → ${ACORDE} (I–IV)`]])}
        <h2>Cómo se mueven las notas guía en el ii–V–I</h2>
        <p>De ${v}7 a ${ACORDE}: la b7 de ${v}7 (${deletrear(v, 'b7')}) baja medio tono a ${N('3')}, la 3ª de ${ACORDE}; la 3ª de ${v}7 (${deletrear(v, '3')}) se queda quieta y pasa a ser la 7ª. El tritono del dominante se deshace y todo descansa: por eso el ${ACORDE} suena a llegada.</p>
        <h2>Tensiones</h2>
        ${tabla(['Tensión', 'Nota', 'Uso'], [['9', N('9'), 'Suena bien siempre.'], ['13', N('13'), `La 6ª: dulce. Con la 9 forma el ${RAIZ}6/9 de la bossa.`], ['#11', N('#11'), 'Color lidio: brillante, flotante.'], ['11', N('11'), 'Roza con la 3ª: solo de paso.']])}`),
      TXT: {
        'Jónica (escala mayor)': `La escala mayor de ${RAIZ}: la del ${ACORDE} cuando es el <b>I</b>, el acorde de reposo. Ojo con la <b>4ª</b> (${N('4')}): está a medio tono de la 3ª del acorde, así que úsala de paso.`,
        'Lidia': `La escala mayor con la 4ª subida (<b>${N('#4')}</b>). Es la del ${ACORDE} cuando hace de <b>IV</b> (en ${iv4} mayor), y muchos la usan también sobre el I porque no tiene nota a evitar: suena flotante, de banda sonora.`,
        'Mayor sin la 4ª': `La escala mayor quitándole la única nota que roza (${N('4')}): seis notas que suenan bien todas. Es la pentatónica mayor más la 7ª (${N('7')}).`,
        'Pentatónica mayor': `Cinco notas sin semitonos: tónica, 2ª, 3ª, 5ª y 6ª. No lleva la 7ª, así que suena más neutra, a pop y country. Añade la <b>7ª</b> (${N('7')}) cuando quieras el color maj7.`,
      },
      ref: 'Jónica', refCorto: 'jónica', refTxt: 'Referencia: la escala mayor de toda la vida.',
      introCq: 'Todas comparadas con la jónica (la escala mayor). En turquesa, las notas del acorde. En naranja, la nota que cambia; con guion, la que se quita. Interválica: T = tono, S = semitono, T½ = tono y medio.',
      notasCq: `<div class="nota"><b>¿Qué quiere decir «lidia, IV de ${iv4} mayor»?</b> Que la lidia de ${RAIZ} tiene las mismas notas que la escala de ${iv4} mayor, empezando en ${RAIZ}, su 4º grado; y que en esa tonalidad el ${ACORDE} es el acorde IV. En una canción, la tonalidad decide: toca sus notas y el modo sale solo.</div>
        <div class="nota"><b>De un vistazo:</b> solo la lidia cambia una nota: sube la 4ª (${N('4')} → ${N('#4')}). Las otras dos quitan notas: primero la 4ª, y la pentatónica también la 7ª.</div>`,
      cual: `Si el ${ACORDE} va solo (como en el vídeo), vale cualquiera: elige el color. En una canción, mira qué función tiene: de <b>I</b>, jónica (o la mayor sin la 4ª, que no falla); de <b>IV</b>, lidia. La lidia también vale sobre el I si buscas un color más moderno.`,
      frases: [
        { esc: 'Jónica (escala mayor)', txt: `Sube la escala con la ${N('4')} (4ª) de paso, llega arriba a la <b>${N('7')}</b> (7ª) junto a la tónica y termina en la <b>${N('3')}</b> (3ª).`,
          n: [[4, 2, 1], [4, 4, 1], [3, 1, 1], [3, 2, 1], [2, 0, 1], [2, 2, 1], [2, 4, 1], [1, 0, 1], [2, 4, 2], [2, 0, 2], [3, 1, 4]] },
        { esc: 'Lidia', txt: `La <b>${N('#4')}</b> (#4) en lugar de la 4ª: ya no hay nota que roce. Termina en la <b>${N('3')}</b> (3ª).`,
          n: [[4, 2, 1], [4, 4, 1], [3, 1, 1], [3, 3, 1], [2, 0, 1], [2, 2, 1], [2, 4, 1], [2, 2, 1], [2, 0, 2], [3, 3, 2], [3, 1, 4]] },
        { esc: 'Pentatónica mayor', txt: `Cinco notas, ninguna choca. Sube hasta la tónica aguda y vuelve a la <b>${N('1')}</b>.`,
          n: [[4, 2, 1], [4, 4, 1], [3, 1, 1], [2, 0, 1], [2, 2, 1], [1, 0, 1], [2, 2, 1], [2, 0, 1], [3, 1, 2], [4, 4, 2], [4, 2, 4]] },
      ],
      dias: [D_ARP, D_ARP2, objetivo('Pentatónica mayor'),
        ['Jónica', `Añade la ${N('4')} (de paso) y la ${N('7')}. Toca la frase 1 y varíala: cambia el ritmo, cambia la última nota.`],
        ['Lidia', `La misma idea cambiando ${N('4')} por ${N('#4')}. Toca la frase 2 y escucha la diferencia: reposo contra flotar.`], D_DROP2, D_GRABA],
      errores: () => pagErrores([E_RECORRER,
        ['Apoyarse en la 4ª.', `${N('4')} está a medio tono de la 3ª del acorde (${N('3')}): suena bien de camino, pero no para terminar. Termina en ${TIPO.formula.map(N).join(', ')}.`],
        ['Confundir maj7 con 7.', `${ACORDE} lleva ${N('7')}; ${RAIZ}7 lleva ${N('b7')}. Una sola nota y es otro acorde, con otra función.`],
        ['Terminar siempre en la tónica.', `Arriba roza con la 7ª del acorde (${N('7')}). Prueba a terminar en la 3ª (${N('3')}), la 5ª (${N('5')}) o la propia 7ª.`], E_ZONA],
        'Para escuchar el sonido maj7', 'Canciones donde un acorde mayor séptima marca el color. Escúchalas buscando ese brillo suave.',
        [['Dreams', '(Fleetwood Mac). Casi toda la canción son dos acordes: F (Fmaj7 en muchas transcripciones) y G.'], ['Garota de Ipanema', '(Tom Jobim). En F: la melodía empieza descansando sobre Fmaj7.'], ['Imagine', '(John Lennon). En C: en la estrofa, C pasa por Cmaj7 antes de ir a F.']],
        `Ninguna está en ${RAIZ}: fíjate en el color del acorde, no en la tonalidad.`),
    }; },
    m7b5: () => { const v = N('4'), i = N('b7'), may = N('b2'); return {
      teoria: () => pagTeoria(`
        <h2>Cómo se construye</h2>
        <p>Se apilan terceras desde ${RAIZ} con las notas de la escala <b>locria de ${RAIZ}</b> (las de ${may} mayor empezando en ${RAIZ}, su 7º grado): se toman sus grados 1, 3, 5 y 7.</p>
        ${filaN(['1', 'b2', 'b3', '4', 'b5', 'b6', 'b7'], RAIZ + ' locria', delAcorde)}
        <p>Torre de terceras: ${N('1')} → ${N('b3')} (3ª menor, 3 semitonos) · ${N('b3')} → ${N('b5')} (3ª menor, 3) · ${N('b5')} → ${N('b7')} (3ª mayor, 4).</p>
        <p><b>¿Por qué se escribe 1 – b3 – b5 – b7?</b> Los números de cualquier acorde se miden contra la escala <b>mayor</b> de su tónica. Comparadas con ${RAIZ} mayor, la 3ª (${N('3')} → ${N('b3')}), la 5ª (${N('5')} → ${N('b5')}) y la 7ª (${N('7')} → ${N('b7')}) están medio tono más bajas.</p>
        ${filaN(escMay, RAIZ + ' mayor (referencia)', (iv) => (['3', '5', '7'].includes(iv) ? 'baja' : iv === '1' ? 'ref' : ''))}
        <h2>Qué lleva dentro</h2>
        <p><b>${RAIZ} disminuido</b> (${['1', 'b3', 'b5'].map(N).join(' ')}) + la <b>b7</b> (${N('b7')}). Las tres notas de arriba forman <b>${N('b3')} menor</b> (${['b3', 'b5', 'b7'].map(N).join(' ')}), y <b>${N('b3')}m6</b> tiene exactamente las mismas cuatro notas.</p>
        <p>Se llama <b>semi</b>disminuido porque el disminuido completo baja además la 7ª otro medio tono. Es un ${RAIZ}m7 con la 5ª rebajada: esa nota (${N('b5')}) es la que lo cambia todo.</p>
        <h2>Notas guía</h2>
        <p>La <b>b3</b> (${N('b3')}) y la <b>b7</b> (${N('b7')}), como en cualquier m7, más la <b>b5</b> (${N('b5')}): aquí la 5ª no se puede quitar, porque es lo que lo distingue del ${RAIZ}m7.</p>`, `
        <h2>Dónde aparece</h2>
        ${tabla(['Función', 'Tonalidad', 'Progresión típica'], [['ii', i + ' menor', `${ACORDE} → ${v}7 → ${i}m (ii–V–i)`], ['vii', may + ' mayor', `${ACORDE} → ${v}7 → ${i}m (camino al relativo menor)`], ['ii prestado', i + ' mayor', `${ACORDE} → ${v}7 → ${i}maj7 (color menor antes del mayor)`]])}
        <h2>Cómo se mueven las notas guía en el ii–V–i</h2>
        <p>De ${ACORDE} a ${v}7: la b7 (${N('b7')}) baja medio tono a ${deletrear(v, '3')}, la 3ª de ${v}7; la b3 (${N('b3')}) se queda quieta y pasa a ser su b7; y la b5 (${N('b5')}) también se puede quedar: es la b9 de ${v}7.
        De ${v}7 a ${i}m: ${deletrear(v, '3')} sube a ${i} y ${deletrear(v, 'b7')} baja a ${deletrear(i, 'b3')}.</p>
        <h2>Tensiones</h2>
        ${tabla(['Tensión', 'Nota', 'Uso'], [['11', N('11'), 'La más segura.'], ['b13', N('b13'), 'Sonido locrio.'], ['9', N('9'), 'Locria ♮2: color moderno.'], ['b9', N('b9'), 'Locria: a medio tono de la tónica, solo de paso.']])}`),
      TXT: {
        'Locria': `Las notas de ${may} mayor empezando en ${RAIZ}, su 7º grado. Es la escala «de casa» del ${ACORDE}, pero su <b>b2</b> (${N('b2')}) está a medio tono de la tónica: úsala de paso.`,
        'Pentatónica menor b5': `La pentatónica menor de ${RAIZ} con la 5ª rebajada (${N('b5')} en vez de ${N('5')}): las cuatro notas del acorde más la 4ª (${N('4')}). No choca nada: es el mejor punto de partida.`,
        'Locria ♮6': `Las notas de ${i} menor armónica empezando en ${RAIZ}. Es la que suena cuando el ${ACORDE} va hacia ${v}7 y ${i}m: su <b>6ª</b> (${N('6')}) es la 3ª del ${v}7 que viene.`,
        'Locria ♮2': `La locria con la 2ª natural (<b>${N('2')}</b>): desaparece el roce con la tónica y suena más moderna. Es el 6º modo de ${N('b3')} menor melódica.`,
      },
      ref: 'Locria', refCorto: 'locria', refTxt: 'Referencia: la escala del acorde.',
      introCq: 'Todas comparadas con la locria. En turquesa, las notas del acorde: están en todas. En naranja, la nota que cambia; con guion, la que se quita. Interválica: T = tono, S = semitono, T½ = tono y medio.',
      notasCq: `<div class="nota"><b>¿Qué quiere decir «locria, vii de ${may} mayor»?</b> Que la locria de ${RAIZ} tiene las mismas notas que la escala de ${may} mayor, empezando en ${RAIZ}, su 7º grado. Y como ${i} menor es el relativo de ${may} mayor, el ${ACORDE} es también el ii de ${i} menor, que es donde más se usa.</div>
        <div class="nota"><b>De un vistazo:</b> las cuatro notas del acorde (${TIPO.formula.map(N).join(' ')}) no cambian nunca. La locria ♮6 sube la 6ª (${N('b6')} → ${N('6')}) y la locria ♮2 sube la 2ª (${N('b2')} → ${N('2')}). La pentatónica quita la 2ª y la 6ª.</div>`,
      cual: `Si el ${ACORDE} va solo (como en el vídeo), empieza por la pentatónica menor b5 o la locria. En un <b>ii–V–i menor</b>, la locria ♮6: son las notas de ${i} menor armónica y enlaza sola con el ${v}7. La locria ♮2, cuando quieras un color más moderno.`,
      frases: [
        { esc: 'Pentatónica menor b5', txt: `Las cuatro notas del acorde y la ${N('4')} (4ª). Pasa dos veces por la <b>${N('b5')}</b> (b5) y termina en la <b>${N('b3')}</b> (b3).`,
          n: [[4, 2, 1], [3, 0, 1], [3, 2, 1], [3, 3, 1], [2, 3, 1], [3, 3, 1], [3, 2, 1], [3, 0, 1], [4, 2, 2], [4, 0, 2], [3, 0, 4]] },
        { esc: 'Locria', txt: `La <b>${N('b2')}</b> (b2) va de paso, justo después de la tónica. Termina en la <b>${N('b3')}</b> (b3).`,
          n: [[4, 2, 1], [4, 3, 1], [3, 0, 1], [3, 2, 1], [3, 3, 1], [2, 1, 1], [2, 3, 1], [2, 1, 1], [3, 3, 2], [3, 2, 2], [3, 0, 4]] },
        { esc: 'Locria ♮6', txt: `La <b>${N('6')}</b> (6ª) anuncia el ${v}7 que viene después. Termina en la tónica.`,
          n: [[4, 2, 1], [3, 0, 1], [3, 2, 1], [3, 3, 1], [2, 2, 1], [2, 3, 1], [2, 2, 1], [3, 3, 1], [3, 2, 2], [3, 0, 2], [4, 2, 4]] },
      ],
      dias: [D_ARP, D_ARP2, objetivo('Pentatónica menor b5'),
        ['Locria', `Añade ${N('b2')} y ${N('b6')}, siempre de paso. Toca la frase 2 y varíala: cambia el ritmo, cambia la última nota.`],
        ['Locria ♮6', `Cambia ${N('b6')} por ${N('6')} y toca la frase 3. Imagina el ${v}7 que viene después: esa nota es su 3ª.`], D_DROP2, D_GRABA],
      errores: () => pagErrores([E_RECORRER,
        ['Tocar la 5ª justa por costumbre.', `La mano se va sola a ${N('5')}, la 5ª de la pentatónica menor de siempre. Aquí es ${N('b5')}: es la nota que hace el acorde.`],
        ['Terminar en la b2.', `${N('b2')} está a medio tono de la tónica: suena bien de camino, pero no para terminar. Termina en ${TIPO.formula.map(N).join(', ')}.`],
        ['Tratarlo como un acorde de reposo.', `El ${ACORDE} casi siempre va hacia ${v}7: haz frases que pidan continuar.`], E_ZONA],
        'Para escuchar el sonido m7b5', 'Canciones donde el semidisminuido abre el camino hacia un acorde menor. Escúchalas buscando ese momento.',
        [['Manhã de Carnaval', '(Luiz Bonfá). En Am: se mueve entre Am, Bm7b5 y E7 (con b9).'], ['I Will Survive', '(Gloria Gaynor). En Am: Am – Dm – G – Cmaj7 – Fmaj7 – Bm7b5 – E. El Bm7b5 llega justo antes del E que cierra la rueda.'], ['Autumn Leaves', '(Joseph Kosma). Alterna un ii–V–I mayor y un ii–V–i menor: en G menor, Am7b5 → D7 → Gm.']],
        `Las dos primeras están en Am: su Bm7b5 es exactamente el de esta ficha.`),
    }; },
    m: () => { const ii = N('2'), v = N('5'), rel = N('b3'); return {
      teoria: () => pagTeoria(`
        <h2>Cómo se construye</h2>
        <p>Se apilan terceras desde ${RAIZ} con las notas de la escala <b>menor natural de ${RAIZ}</b>: se toman sus grados 1, 3 y 5. Tres notas: es una triada.</p>
        ${filaN(['1', '2', 'b3', '4', '5', 'b6', 'b7'], RAIZ + ' menor natural', delAcorde)}
        <p>Torre de terceras: ${N('1')} → ${N('b3')} (3ª menor, 3 semitonos) · ${N('b3')} → ${N('5')} (3ª mayor, 4).</p>
        <p><b>¿Por qué se escribe 1 – b3 – 5?</b> Los números de cualquier acorde se miden contra la escala <b>mayor</b> de su tónica. Comparado con ${RAIZ} mayor, solo cambia la 3ª (${N('3')} → ${N('b3')}), que está medio tono más baja: esa única nota separa el mayor del menor.</p>
        ${filaN(escMay, RAIZ + ' mayor (referencia)', (iv) => (iv === '3' ? 'baja' : ['1', '5'].includes(iv) ? 'ref' : ''))}
        <h2>Qué se le puede añadir</h2>
        <p>Con la b7 (${N('b7')}) es <b>${RAIZ}m7</b>, más suave (ficha 01). Con la 6ª (${N('6')}) es <b>${RAIZ}m6</b>, y con la 7ª mayor (${N('7')}), <b>${RAIZ}m(maj7)</b>: el final de película de misterio.</p>
        <div class="nota"><b>¿Por qué el i del ii–V–i va sin 7ª?</b> Porque en menor la 7ª hay que elegirla y ninguna descansa del todo. La 7ª mayor (${N('7')}) es la que deja el ${v}7, pero suena tensa; la b7 (${N('b7')}) relaja, pero contradice esa ${N('7')}; la 6ª (${N('6')}) es el reposo del jazz. La triada no elige: por eso resuelve siempre. Cuando la tengas, prueba las tres.</div>
        <p>Su relativo mayor es <b>${rel}</b> (${['1', '3', '5'].map((x) => deletrear(rel, x)).join(' ')}): comparten dos de sus tres notas.</p>
        <h2>Nota guía</h2>
        <p>La <b>b3</b> (${N('b3')}): es la única que lo distingue de ${RAIZ} mayor. Hazla sonar y el acorde queda dicho.</p>`, `
        <h2>Dónde aparece</h2>
        ${tabla(['Función', 'Tonalidad', 'Progresión típica'], [['i', RAIZ + ' menor', `${ii}m7b5 → ${v}7 → ${ACORDE} (ii–V–i)`], ['i', RAIZ + ' menor', `${ACORDE} → ${N('4')}m → ${v}7 → ${ACORDE} (i–iv–V–i)`], ['vi', rel + ' mayor', `${rel} → ${ACORDE} → ${N('b6')} → ${N('b7')} (I–vi–IV–V)`], ['ii', N('b7') + ' mayor', `${ACORDE} → ${N('4')}7 → ${N('b7')} (ii–V–I)`]])}
        <h2>Cómo llegan las voces desde el V</h2>
        <p>De ${v}7 a ${ACORDE}: la 3ª de ${v}7 (${deletrear(v, '3')}) sube medio tono a la tónica (${RAIZ}) y su b7 (${deletrear(v, 'b7')}) baja a ${N('b3')}, la b3. Esa ${deletrear(v, '3')} es la «sensible»: no está en la escala menor natural, y es la razón de que exista la menor armónica.</p>
        <h2>Tensiones</h2>
        ${tabla(['Tensión', 'Nota', 'Uso'], [['9', N('9'), 'Suena bien siempre.'], ['11', N('11'), 'Segura.'], ['6', N('6'), `${RAIZ}m6: color dórico o melódico.`], ['b6', N('b6'), 'Eólica: mejor de paso.'], ['7', N('7'), `${RAIZ}m(maj7): armónica o melódica.`]])}`),
      TXT: {
        'Eólica (menor natural)': `La menor natural: las notas de ${rel} mayor empezando en ${RAIZ}. El sonido menor del pop y el rock. Su <b>b6</b> (${N('b6')}) la vuelve melancólica; sobre el acorde, mejor de paso (está a medio tono de la 5ª).`,
        'Menor armónica': `La menor natural con la 7ª subida (<b>${N('7')}</b>), que es la 3ª del ${v}7, el dominante del tono: es la escala que suena en el V–i. Entre ${N('b6')} y ${N('7')} hay tono y medio: de ahí su sabor clásico y flamenco.`,
        'Menor melódica': `La escala mayor de ${RAIZ} con la 3ª menor: 6ª y 7ª mayores (${N('6')} y ${N('7')}). Es el sonido menor del jazz cuando el acorde es de reposo.`,
        'Dórica': `La menor natural con la 6ª mayor (<b>${N('6')}</b>): un menor más luminoso, de funk y soul. Es la escala del ${ACORDE} cuando hace de ii (en ${N('b7')} mayor).`,
        'Pentatónica menor': `Cinco notas sin semitonos: las tres del acorde más la 4ª (${N('4')}) y la b7 (${N('b7')}). No tiene ninguna nota que choque: el punto de partida de siempre.`,
      },
      ref: 'Eólica', refCorto: 'eólica', refTxt: 'Referencia: la escala menor de toda la vida.',
      introCq: null,
      notasCq: `<div class="nota"><b>¿Qué quiere decir «eólica, vi de ${rel} mayor»?</b> Que la eólica de ${RAIZ} tiene las mismas notas que la escala de ${rel} mayor, empezando en ${RAIZ}, su 6º grado; y que en esa tonalidad el ${ACORDE} es el acorde vi. En una canción, la tonalidad decide: toca sus notas y el modo sale solo.</div>
        <div class="nota"><b>De un vistazo:</b> las tres notas del acorde (${TIPO.formula.map(N).join(' ')}) no cambian nunca. La armónica sube la 7ª (${N('b7')} → ${N('7')}); la melódica sube la 6ª y la 7ª; la dórica, solo la 6ª (${N('b6')} → ${N('6')}). La pentatónica quita la 2ª y la 6ª.</div>`,
      cual: `Si el ${ACORDE} va solo (como en el vídeo), vale cualquiera: elige el color. En una canción: si viene de un <b>${v}7</b>, menor armónica; como reposo en jazz, melódica; de <b>vi</b> en un tono mayor, eólica; de <b>ii</b>, dórica. La pentatónica funciona en todos los casos.`,
      frases: [
        { esc: 'Eólica (menor natural)', txt: `La <b>${N('b6')}</b> (b6) va de paso y resuelve en la <b>${N('5')}</b>: suena melancólica sin chocar. Termina en la tónica.`,
          n: [[3, 0, 1], [3, 2, 1], [2, 0, 1], [2, 1, 1], [2, 0, 1], [3, 2, 1], [3, 0, 1], [3, -1, 1], [4, 2, 8]] },
        { esc: 'Menor armónica', txt: `Empieza y termina con la <b>${N('7')}</b> (7ª), la sensible, empujando hacia la tónica: ${N('7')} → ${RAIZ}.`,
          n: [[4, 1, 1], [4, 2, 1], [3, -1, 1], [3, 0, 1], [3, 2, 1], [2, 0, 1], [2, 1, 1], [2, 0, 1], [3, 0, 2], [4, 1, 2], [4, 2, 4]] },
        { esc: 'Dórica', txt: `Sube por la escala pasando por la <b>${N('6')}</b> (6ª), su nota de color, y termina en la <b>${N('b3')}</b> (b3).`,
          n: [[4, 2, 1], [3, -1, 1], [3, 0, 1], [3, 2, 1], [2, 0, 1], [2, 2, 1], [2, 3, 1], [2, 2, 1], [2, 0, 2], [3, 2, 2], [3, 0, 4]] },
      ],
      dias: [D_ARP, D_ARP2, objetivo('Pentatónica menor'),
        ['Eólica', `Añade ${N('2')} y ${N('b6')}. Toca la frase 1 y varíala: cambia el ritmo, cambia la última nota.`],
        ['Menor armónica', `Cambia ${N('b7')} por ${N('7')} y toca la frase 2. Escucha cómo la ${N('7')} empuja hacia la tónica.`],
        ['Acompañar', 'Dos minutos de acompañamiento con triadas en cuerdas 3-2-1: cambia de inversión cada 4 compases.'], D_GRABA],
      errores: () => pagErrores([E_RECORRER,
        ['Terminar en una nota de paso.', `${N('b6')} en la eólica o ${N('7')} en la armónica suenan bien de camino, pero piden resolver. Termina en ${TIPO.formula.map(N).join(', ')}.`],
        ['Empezar siempre en la tónica.', `Prueba a empezar en la b3 (${N('b3')}) o en la 5ª (${N('5')}).`],
        [`Mezclar ${N('b7')} y ${N('7')} sin criterio.`, `${N('b7')} para el sonido natural, de pop y rock; ${N('7')} cuando acaba de sonar o va a sonar el ${v}7.`], E_ZONA],
        'Para escuchar el sonido menor', 'Canciones construidas alrededor de un acorde menor. Escúchalas buscando ese color.',
        [['The House of the Rising Sun', '(The Animals). Am – C – D – F: el Am es la casa a la que siempre se vuelve.'], ['Losing My Religion', '(R.E.M.). La estrofa va de un menor a otro: Am y Em.'], ['Stairway to Heaven', '(Led Zeppelin). Arranca en Am, con el bajo que desciende A – G# – G – F# – F.']],
        `En las tres suena este mismo Am: puedes tocar encima con lo que has aprendido.`),
    }; },
  };
  const EX = EXTRA[K] ? EXTRA[K]() : null;
  const teoria = EX ? EX.teoria() : DOM ? teoria7() : teoriaM7();

  // ── Páginas: todas las formas ──
  const TRI = TIPO.formula.length === 3;
  const formas1 = TRI ? `<div class="pag">${cab('Todas las formas del acorde (1/2)', 4)}
   <p class="intro">Una triada tiene tres posiciones: fundamental (tónica en el bajo), 1ª inversión (la 3ª) y 2ª inversión (la 5ª). Los números de la derecha marcan el traste.</p>
   <div class="fams">${fila('Acordes completos', 'Abiertos y con cejilla (formas CAGED): las tres notas repetidas en cinco o seis cuerdas.', completas, (d) => d.familia)}
   ${fila('Triadas · cuerdas 3-2-1', 'Las más agudas: cortan bien en una banda y son la base de muchos riffs y rellenos.', porCuerdas('Triada', '321'), inv)}
   ${fila('Triadas · cuerdas 4-3-2', 'El registro medio: el más usado para acompañar con poco.', porCuerdas('Triada', '432'), inv)}
   ${fila('Triadas · cuerdas 5-4-3', 'Más cuerpo: van bien con poco volumen o sin bajo.', porCuerdas('Triada', '543'), inv)}</div>
   ${pie}</div>` : `<div class="pag">${cab('Todas las formas del acorde (1/2)', 4)}
   <p class="intro">Cada familia se puede tocar en sus cuatro inversiones: lo que cambia es la nota del bajo. Los números de la derecha marcan el traste.</p>
   <div class="fams">${fila('Acordes completos', 'Abiertos y con cejilla (formas CAGED): el sonido lleno de toda la vida.', completas, (d) => d.familia)}
   ${fila('Drop 2 · cuerdas 4-3-2-1', 'Cuatro notas en cuerdas seguidas. Las más usadas en jazz y pop: claras y fáciles de enlazar.', porCuerdas('Drop 2', '4321'), inv)}
   ${fila('Drop 2 · cuerdas 5-4-3-2', 'Las mismas cuatro inversiones una cuerda más abajo: sonido más redondo.', porCuerdas('Drop 2', '5432'), inv)}
   ${fila('Drop 2 · cuerdas 6-5-4-3', 'En las cuerdas graves: cuerpo, ideales para acompañar con poco volumen.', porCuerdas('Drop 2', '6543'), inv)}</div>
   ${pie}</div>`;
  const formas2 = TRI ? `<div class="pag">${cab('Todas las formas del acorde (2/2)', 5)}
   <div class="fams">${fila('Triadas · cuerdas 6-5-4', 'Las más graves: densas; mejor sueltas que rasgueadas.', porCuerdas('Triada', '654'), inv)}
   <div class="nota"><b>Cómo usarlas.</b> Las tres inversiones de un mismo grupo de cuerdas recorren el mástil entero: con ellas puedes acompañar sin moverte de tres cuerdas. Y al cambiar de acorde, busca siempre la inversión más cercana del siguiente: las voces se mueven lo mínimo y el cambio suena ligado.</div></div>
   ${pie}</div>` : `<div class="pag">${cab('Todas las formas del acorde (2/2)', 5)}
   <div class="fams">${fila('Drop 3 · cuerdas 6-4-3-2', 'Saltan una cuerda (la 5ª no suena): sonido abierto, el de la guitarra rítmica de jazz.', porCuerdas('Drop 3', '6432'), inv)}
   ${fila('Drop 3 · cuerdas 5-3-2-1', 'El mismo voicing una cuerda más arriba (la 4ª no suena).', porCuerdas('Drop 3', '5321'), inv)}
   ${fila('Shell (3 notas, jazz)', TIPO.guia.length < 2 ? '' : 'Solo tónica, 3ª y 7ª: lo imprescindible. Con la tónica en la 6ª cuerda va 1-' + TIPO.guia[1] + '-' + TIPO.guia[0] + '; en la 5ª, 1-' + TIPO.guia[0] + '-' + TIPO.guia[1] + '.', shells, (d) => d.familia.replace('Shell ', ''))}
   <div class="nota"><b>Cómo se forman.</b> Drop 2: se coge el acorde en posición cerrada (las cuatro notas lo más juntas posible) y la segunda voz más aguda se baja una octava. Drop 3: se baja la tercera voz más aguda. Así las notas se reparten bien por las cuerdas y se pueden tocar.</div></div>
   ${pie}</div>`;

  // ── Páginas: escalas explicadas ──
  const TXT = EX ? EX.TXT : DOM ? {
    'Mixolidia': `La escala del ${ACORDE} cuando hace de <b>V</b> (en ${T} mayor): la escala mayor de ${RAIZ} con la 7ª bajada (${N('b7')} en vez de ${N('7')}). Es el punto de partida sobre cualquier dominante. Ojo con la <b>4ª</b> (${N('4')}): está a medio tono de la 3ª del acorde, así que úsala de paso.`,
    'Pentatónica mayor': `Cinco notas sin semitonos: tónica, 2ª, 3ª, 5ª y 6ª. No lleva la b7, así que suena más dulce, a country y a rock clásico. Añádele la <b>b7</b> (${N('b7')}) cuando quieras recordar que el acorde es dominante.`,
    'Blues': `La pentatónica menor de ${RAIZ} más la b5 (${N('b5')}), tocada sobre un acorde mayor. Su <b>b3</b> (${N('b3')}) roza con la 3ª del acorde (${N('3')}): ese roce es el sonido del blues. Prueba a estirar o ligar la b3 hacia la 3ª.`,
    'Lidia dominante': `La mixolidia con la 4ª subida (<b>${N('#4')}</b>): desaparece la nota que chocaba y queda un dominante brillante y moderno. Es el 4º modo de ${II} menor melódica. Va especialmente bien cuando el ${ACORDE} no resuelve en ${T}.`,
    'Frigia dominante': `El 5º modo de ${T} menor armónica: la escala del ${ACORDE} cuando resuelve en un acorde <b>menor</b> (${T}m). La <b>b2</b> (${N('b2')}) y la b6 (${N('b6')}) le dan el sabor flamenco.`,
  } : {
    'Dórica': `Es la escala del ${ACORDE} cuando hace de <b>ii</b> (en ${madreII} mayor) y la más usada sobre un m7 en jazz, funk y soul. Es la pentatónica menor más la 2ª (${N('2')}) y la 6ª mayor (${N('6')}). La <b>6ª mayor</b> es su color: le da al menor un punto luminoso.`,
    'Eólica (menor natural)': `La escala del ${ACORDE} cuando hace de <b>vi</b> (en ${madreVI} mayor): el sonido menor del pop y el rock. Pentatónica menor más la 2ª (${N('2')}) y la b6 (${N('b6')}). La <b>b6</b> la vuelve melancólica; sobre el acorde, mejor de paso que de apoyo (está a medio tono de la 5ª).`,
    'Frigia': `La escala del ${ACORDE} cuando hace de <b>iii</b> (en ${madreIII} mayor). Su <b>b2</b> (${N('b2')}) da el sabor español y del metal, pero está a medio tono de la tónica: úsala de paso, nunca para terminar una frase.`,
    'Pentatónica menor': `Cinco notas sin semitonos: las cuatro del acorde más la 4ª (${N('4')}). No tiene ninguna nota que choque, por eso es el punto de partida. Las otras escalas son esta más dos notas.`,
    'Blues': `La pentatónica menor más la <b>b5</b> (${N('b5')}), la blue note. Va siempre de paso: hacia la 4ª o hacia la 5ª.`,
  };
  const neckEsc = (e) => {
    const X0 = 70, X1 = 1760, Y0 = 18, H = 120, NF = 15, fw = (X1 - X0) / NF, sh = H / 5;
    const fx = (f) => (f === 0 ? X0 - 26 : X0 + (f - 0.5) * fw), sy = (s) => Y0 + (5 - s) * sh;
    let g = '';
    for (let f = 0; f <= NF; f++) g += `<line x1="${X0 + f * fw}" y1="${Y0}" x2="${X0 + f * fw}" y2="${Y0 + H}" stroke="${f ? '#555' : '#ddd'}" stroke-width="${f ? 1.5 : 5}"/>`;
    for (let s = 0; s < 6; s++) g += `<line x1="${X0}" y1="${sy(s)}" x2="${X1}" y2="${sy(s)}" stroke="#aaa" stroke-width="1"/>`;
    [3, 5, 7, 9, 12, 15].forEach((f) => (g += `<text x="${fx(f)}" y="${Y0 + H + 20}" text-anchor="middle" font-size="13" fill="#888">${f}</text>`));
    for (let s = 0; s < 6; s++) for (let f = 0; f <= NF; f++) {
      const d = ((AL_AIRE[s] + f - pcR) % 12 + 12) % 12, iv = e.ivs.find((x) => SEMI[x] === d); if (!iv) continue;
      const enAc = TIPO.formula.includes(iv), car = iv === e.car, x = fx(f), y = sy(s);
      g += enAc ? `<circle cx="${x}" cy="${y}" r="11" fill="${iv === '1' ? C.raiz : C.nota}"/>`
        : `<circle cx="${x}" cy="${y}" r="10" fill="#151515" stroke="${car ? C.guia : '#888'}" stroke-width="${car ? 2.5 : 1.5}" stroke-dasharray="${car ? '' : '3 2'}"/>`;
      g += `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="10" font-weight="700" fill="${car && !enAc ? C.guia : '#fff'}">${deletrear(RAIZ, iv)}</text>`;
    }
    return `<svg width="1780" height="${Y0 + H + 28}">${g}</svg>`;
  };
  const bloqueEsc = (e) => `<div class="be"><div class="bet"><b>${RAIZ} ${e.nombre}</b><span>${e.ivs.map(N).join(' ')} ${RAIZ}</span><em>${e.ivs.join(' ')} 1</em></div>
    <p>${TXT[e.nombre] || ''}</p>${neckEsc(e)}</div>`;

  // ── Las escalas de un vistazo (Alberto 11-13): comparadas con la eólica, la más conocida.
  // 11-16 (Alberto: "si la escala empieza en A tiene que terminar en A, así se ve el intervalo de 7 a tónica; en los
  // vídeos sí sale así, pero en los PDF no"): columna final con la tónica en el cuadro y tónica al final en la
  // cabecera de cada escala explicada, igual que la fila de escalas de la ficha.
  const REF = TIPO.escalas.find((e) => e.nombre.startsWith(EX ? EX.ref : DOM ? 'Mixolidia' : 'Eólica'));
  const COLS = ['1', '2', '3', '4', 'b5*', '5', '6', '7'];   // grados; b5* = casilla de la blue note
  const enCol = (e, k) => e.ivs.filter((iv) => (COLS[k] === 'b5*' ? iv === 'b5' && e.ivs.includes('5') : !(iv === 'b5' && e.ivs.includes('5')) && grado(iv) === (k < 4 ? k : k - 1)));
  const celda = (e, k) => {
    const iv = enCol(e, k)[0], ref = enCol(REF, k)[0];
    if (!iv) return `<td class="${ref ? 'qt' : 'vac'}">${ref ? '—' : ''}</td>`;
    const ac = TIPO.formula.includes(iv), cls = e === REF ? (ac ? 'ac' : 'ig') : iv === ref ? (ac ? 'ac' : 'ig') : ref ? 'cb' : 'an';
    return `<td class="${cls}"><b>${N(iv)}</b><i>${iv}</i></td>`;
  };
  const resumen = (e) => {
    if (e === REF) return EX ? EX.refTxt : DOM ? 'Referencia: la escala mayor con la 7ª bajada.' : 'Referencia: la escala menor de toda la vida.';
    const cambia = [], quita = [], anade = [];
    COLS.forEach((_, k) => { const iv = enCol(e, k)[0], ref = enCol(REF, k)[0];
      if (iv && ref && iv !== ref) cambia.push(`<b>${iv}</b> (${N(iv)}) en vez de ${ref} (${N(ref)})`);
      else if (!iv && ref) quita.push(`${ref} (${N(ref)})`); else if (iv && !ref) anade.push(`<b>${iv}</b> (${N(iv)})`); });
    return [cambia.length ? 'Cambia: ' + cambia.join(', ') : '', quita.length ? 'Quita: ' + quita.join(', ') : '', anade.length ? 'Añade: ' + anade.join(', ') : ''].filter(Boolean).join('<br>');
  };
  const PASO = { 1: 'S', 2: 'T', 3: 'T½', 4: '2T' };   // 2T: el salto b5 → b7 de la pentatónica menor b5
  const intervalica = (e) => { const st = e.ivs.map((iv) => SEMI[iv]).concat(12); return st.slice(1).map((x, i) => PASO[x - st[i]] || '?').join(' – '); };
  const INTRO_CQ = EX ? EX.introCq : DOM ? 'Todas comparadas con la mixolidia. En turquesa, las notas del acorde. En naranja, la nota que cambia o se añade; con guion, la que se quita. Interválica: T = tono, S = semitono, T½ = tono y medio.' : null;
  const NOTAS_CQ = EX ? EX.notasCq : DOM ? `<div class="nota"><b>¿Qué quiere decir «mixolidia, V de ${T} mayor»?</b> Que la mixolidia de ${RAIZ} tiene las mismas notas que la escala de ${T} mayor, empezando en ${RAIZ}, su 5º grado; y que en esa tonalidad el ${ACORDE} es el acorde V. En una canción, la tonalidad decide: toca sus notas y el modo sale solo.</div>
    <div class="nota"><b>De un vistazo:</b> la tónica y la 5ª (${N('1')}, ${N('5')}) están en todas. La lidia dominante sube la 4ª (${N('4')} → ${N('#4')}); la frigia dominante baja la 2ª y la 6ª (${N('2')} → ${N('b2')}, ${N('6')} → ${N('b6')}); la pentatónica mayor quita la 4ª y la b7; el blues cambia la 3ª por la b3 y añade la b5.</div>` : null;
  const cuadro = `<div class="pag">${cab('Las escalas de un vistazo', 6)}
    <p class="intro">${INTRO_CQ || `Todas comparadas con la eólica (la menor natural). En turquesa, las notas del acorde: están en todas. En naranja, la nota que cambia; con guion, la que se quita. Interválica: T = tono, S = semitono, T½ = tono y medio.`}</p>
    <table class="cq"><tr><th></th>${COLS.map((c) => `<th>${c === 'b5*' ? 'b5' : c}</th>`).join('')}<th>1</th><th>Interválica</th><th>Respecto a la ${EX ? EX.refCorto : DOM ? 'mixolidia' : 'eólica'}</th></tr>
    ${TIPO.escalas.map((e) => `<tr><th class="en">${RAIZ} ${e.nombre}</th>${COLS.map((_, k) => celda(e, k)).join('')}<td class="ac"><b>${RAIZ}</b><i>1</i></td><td class="iv">${intervalica(e)}</td><td class="rs">${resumen(e)}</td></tr>`).join('')}</table>
    ${NOTAS_CQ || `<div class="nota"><b>¿Qué quiere decir «dórica, ii de ${TONOS_MAYORES[(pcR - 2 + 12) % 12]} mayor»?</b> Que la dórica de ${RAIZ} tiene las mismas notas que la escala de ${TONOS_MAYORES[(pcR - 2 + 12) % 12]} mayor, empezando en ${RAIZ}, su 2º grado; y que en esa tonalidad el ${ACORDE} es el acorde ii. Igual con la eólica (vi de ${TONOS_MAYORES[(pcR - 9 + 12) % 12]} mayor) y la frigia (iii de ${TONOS_MAYORES[(pcR - 4 + 12) % 12]} mayor). En una canción, la tonalidad decide: toca sus notas y el modo sale solo.</div>
    <div class="nota"><b>De un vistazo:</b> las cuatro notas del acorde (${TIPO.formula.map(N).join(' ')}) no cambian nunca. Entre las escalas de siete notas solo se mueve <b>una</b>: la dórica sube la 6ª (${N('b6')} → ${N('6')}) y la frigia baja la 2ª (${N('2')} → ${N('b2')}). La pentatónica se queda con cinco notas y el blues le añade la b5.</div>`}${pie}</div>`;
  const esc = TIPO.escalas;
  const escalas1 = `<div class="pag">${cab('Escalas para improvisar (1/2)', 7)}<p class="intro">En el mástil: notas del acorde en color (tónica en rojo), resto de la escala en gris y la nota característica en naranja.</p>${esc.slice(0, 3).map(bloqueEsc).join('')}${pie}</div>`;
  const escalas2 = `<div class="pag">${cab('Escalas para improvisar (2/2)', 8)}${esc.slice(3).map(bloqueEsc).join('')}
   <div class="nota"><b>Cuál elegir.</b> ${EX ? EX.cual : DOM ? `Si el ${ACORDE} va solo (como en el vídeo), vale cualquiera: elige el color. En una canción, mira adónde va: si resuelve en un acorde <b>mayor</b>, mixolidia; si resuelve en uno <b>menor</b>, frigia dominante; en un <b>blues</b>, mezcla la de blues con la mixolidia; si <b>no resuelve</b>, lidia dominante.` : `Si el ${ACORDE} va solo (como en el vídeo), vale cualquiera: elige el color. En una canción, mira qué función tiene: de <b>ii</b>, dórica; de <b>vi</b>, eólica; de <b>iii</b>, frigia. La pentatónica funciona en los tres casos.`}</div>${pie}</div>`;

  // ── Colección (11-13, Alberto: "que la gente quiera descargarlo y espere la siguiente entrega", siempre con
  // información contrastada). Número de ficha y serie: provisionales hasta que Alberto elija nombre.
  const NUM = cx.NUM || '01', SERIE = cx.SERIE || 'Acordes a fondo';
  const portada = `<div class="pag portada"><div class="pserie">${SERIE}</div><div class="pnum">Ficha ${NUM}</div>
    <div class="pac">${ACORDE}</div><div class="psub">${RAIZ} ${TIPO.nombre}</div>
    <ul class="plist"><li>El acorde de un vistazo</li><li>Teoría: de dónde sale y dónde aparece</li><li>${TRI ? 'Todas las formas: acordes completos y triadas' : K === 'm7b5' ? 'Todas las formas: drop 2 y drop 3' : 'Todas las formas: drop 2, drop 3, shells'}</li>
    <li>${TIPO.escalas.length} escalas para improvisar, explicadas</li><li>3 frases en tablatura</li><li>Plan de práctica de 7 días</li></ul>
    <img class="plogo" src="${LOGO}"><div class="pweb">BanetMasa</div></div>`;

  // ── Frases en tablatura. Trastes relativos a la tónica en la 6ª cuerda (A = traste 5) para valer en cualquier
  // tónica. Duraciones en corcheas (1 corchea, 2 negra, 4 blanca, 8 redonda), 2 compases de 4/4.
  // Cada nota se comprueba contra su escala y la última tiene que ser nota del acorde: si no, no se genera el PDF.
  const AIRE_TAB = { 1: 4, 2: 11, 3: 7, 4: 2, 5: 9, 6: 4 };   // cuerda 1 = mi aguda
  const r6 = ((pcR - 4) % 12 + 12) % 12 || 12;
  const FRASES = EX ? EX.frases : DOM ? [
    { esc: 'Mixolidia', txt: `Sube por la escala hasta la <b>${N('b7')}</b> (b7) y baja para resolver la ${N('4')} (4ª) en la <b>${N('3')}</b> (3ª): la 4ª, siempre de paso.`,
      n: [[4, 2, 1], [3, -1, 1], [3, 1, 1], [3, 2, 1], [2, 0, 1], [2, 2, 1], [2, 3, 1], [2, 2, 1], [2, 0, 2], [3, 2, 2], [3, 1, 4]] },
    { esc: 'Blues', txt: `La <b>${N('b3')}</b> (b3) sobre un acorde que lleva ${N('3')}: el roce del blues. La ${N('b5')} (b5), de paso. Termina en la <b>${N('b7')}</b> (b7).`,
      n: [[4, 2, 1], [3, 0, 1], [3, 2, 1], [3, 3, 1], [2, 0, 1], [2, 3, 1], [2, 0, 1], [3, 2, 1], [3, 0, 2], [4, 2, 2], [4, 0, 4]] },
    { esc: 'Lidia dominante', txt: `La <b>${N('#4')}</b> (#4) en lugar de la 4ª: ya no hay nota que choque. Resuelve en la <b>${N('5')}</b> (5ª).`,
      n: [[4, 2, 1], [3, -1, 1], [3, 1, 1], [3, 3, 1], [2, 0, 1], [2, 2, 1], [2, 3, 1], [2, 2, 1], [2, 0, 2], [3, 3, 2], [2, 0, 4]] },
    // V de un tono menor (ficha 05): su escala es la frigia dominante; va la primera y sale la de lidia dominante.
    { esc: 'Frigia dominante', txt: `La <b>${N('b2')}</b> (b2) justo después de la tónica y la ${N('b6')} (b6) arriba: el sabor del V que va a un acorde menor. Termina en la <b>${N('3')}</b> (3ª).`,
      n: [[4, 2, 1], [4, 3, 1], [3, 1, 1], [3, 2, 1], [2, 0, 1], [2, 1, 1], [2, 3, 1], [2, 1, 1], [2, 0, 2], [3, 2, 2], [3, 1, 4]] },
  ].filter((f) => f.esc !== (MENOR ? 'Lidia dominante' : 'Frigia dominante')).sort((a, b) => (MENOR ? (b.esc === 'Frigia dominante') - (a.esc === 'Frigia dominante') : 0)) : [
    { esc: 'Dórica', txt: `Sube por la escala pasando por la <b>${N('6')}</b> (6ª), su nota de color, y termina en la <b>${N('b3')}</b> (b3).`,
      n: [[4, 2, 1], [3, -1, 1], [3, 0, 1], [3, 2, 1], [2, 0, 1], [2, 2, 1], [2, 3, 1], [2, 2, 1], [2, 0, 2], [3, 2, 2], [3, 0, 4]] },
    { esc: 'Eólica (menor natural)', txt: `La <b>${N('b6')}</b> (b6) va de paso y resuelve en la <b>${N('5')}</b>: suena melancólica sin chocar. Termina en la tónica.`,
      n: [[3, 0, 1], [3, 2, 1], [2, 0, 1], [2, 1, 1], [2, 0, 1], [3, 2, 1], [3, 0, 1], [3, -1, 1], [4, 2, 8]] },
    { esc: 'Blues', txt: `La <b>${N('b5')}</b> (b5) entre ${N('4')} y ${N('5')}, siempre de paso. Termina en la tónica.`,
      n: [[4, 2, 1], [3, 0, 1], [3, 2, 1], [3, 3, 1], [2, 0, 1], [2, 3, 1], [2, 0, 1], [3, 2, 1], [2, 0, 2], [3, 0, 2], [4, 2, 4]] },
  ];
  const tab = (fr) => {
    const e = TIPO.escalas.find((x) => x.nombre === fr.esc);
    const notas = fr.n.map(([c, rel, d]) => {
      const t = r6 + rel, pc = (AIRE_TAB[c] + t) % 12, iv = e.ivs.find((x) => SEMI[x] === ((pc - pcR) % 12 + 12) % 12);
      if (!iv) throw new Error(`Frase ${fr.esc}: nota fuera de la escala (cuerda ${c}, traste ${t})`);
      return { c, t, d, iv };
    });
    if (notas.reduce((a, x) => a + x.d, 0) !== 16) throw new Error('Frase ' + fr.esc + ': no suma 2 compases');
    if (!TIPO.formula.includes(notas[notas.length - 1].iv)) throw new Error('Frase ' + fr.esc + ': no termina en nota del acorde');
    const X0 = 80, W = 1500, u = W / 16, Y0 = 44, sh = 20;
    let g = '', pos = 0;
    for (let c = 1; c <= 6; c++) g += `<line x1="${X0}" y1="${Y0 + (c - 1) * sh}" x2="${X0 + W}" y2="${Y0 + (c - 1) * sh}" stroke="#888" stroke-width="1"/>`;
    [0, 8, 16].forEach((k) => (g += `<line x1="${X0 + k * u}" y1="${Y0}" x2="${X0 + k * u}" y2="${Y0 + 5 * sh}" stroke="#bbb" stroke-width="${k ? 2 : 3}"/>`));
    g += `<text x="${X0 - 70}" y="${Y0 + 2.5 * sh + 8}" font-size="22" font-weight="700" fill="#888">TAB</text>`;
    const yr = Y0 + 5 * sh + 10;
    notas.forEach((nt, i) => {
      const x = X0 + (pos + 0.5) * u, y = Y0 + (nt.c - 1) * sh, car = nt.iv === e.car, ac = TIPO.formula.includes(nt.iv);
      g += `<rect x="${x - 14}" y="${y - 12}" width="28" height="24" fill="${C.fondo}"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="20" font-weight="700" fill="${car ? C.guia : '#fff'}">${nt.t}</text>`;
      g += `<text x="${x}" y="${Y0 - 22}" text-anchor="middle" font-size="16" font-weight="700" fill="${nt.iv === '1' ? '#ff7b6b' : ac ? '#5fd3d8' : car ? C.guia : '#999'}">${deletrear(RAIZ, nt.iv)}</text><text x="${x}" y="${Y0 - 6}" text-anchor="middle" font-size="12" fill="${C.iv}">${nt.iv}</text>`;
      // ritmo bajo el pentagrama: corchea (plica + barra con su pareja), negra (plica), blanca (plica + cabeza hueca), redonda (cabeza hueca)
      if (nt.d < 8) g += `<line x1="${x}" y1="${yr}" x2="${x}" y2="${yr + 26}" stroke="#ccc" stroke-width="2"/>`;
      if (nt.d === 4 || nt.d === 8) g += `<circle cx="${x}" cy="${nt.d === 8 ? yr + 10 : yr + 32}" r="6" fill="none" stroke="#ccc" stroke-width="2"/>`;
      if (nt.d === 1 && pos % 2 === 0 && notas[i + 1] && notas[i + 1].d === 1) g += `<line x1="${x}" y1="${yr + 26}" x2="${x + u}" y2="${yr + 26}" stroke="#ccc" stroke-width="4"/>`;
      pos += nt.d;
    });
    return `<svg width="1600" height="${yr + 42}">${g}</svg>`;
  };
  const frases = `<div class="pag">${cab('3 frases para empezar', 9)}
    <p class="intro">Las tres en la zona del traste ${r6} (tónica en la 6ª cuerda). Encima de cada número, la nota y su intervalo; en naranja, la nota característica.
    Tócalas con el vídeo, despacio, y luego cámbialas: otro ritmo, otra nota final del acorde.</p>
    ${FRASES.map((fr, i) => `<div class="fr"><div class="frt"><b>${i + 1} · ${RAIZ} ${fr.esc}</b><span>${fr.txt}</span></div>${tab(fr)}</div>`).join('')}${pie}</div>`;

  // ── Plan de 7 días (15 min al día, con el vídeo del acorde)
  const DIAS = EX ? EX.dias : DOM ? [
    ['Arpegio en una zona', `Toca ${TIPO.formula.map(N).join(' – ')} subiendo y bajando en una sola zona del mástil, a tempo con el vídeo.`],
    ['Arpegio en dos zonas', 'Ahora en dos zonas seguidas: cambia de una a otra sin parar el ritmo.'],
    ['Mixolidia + nota objetivo', `Improvisa con la mixolidia eligiendo una nota objetivo del acorde (${TIPO.formula.map(N).join(', ')}) y termina cada frase en ella. Cámbiala cada dos minutos.`],
    ...(MENOR ? [['Frigia dominante', `La mixolidia cambiando ${N('2')} por ${N('b2')} y ${N('6')} por ${N('b6')}. Toca la frase 1 y escucha cómo pide un acorde menor.`],
      ['Blues', `Cambia a la escala de blues: busca el roce de ${N('b3')} y resuélvelo subiendo a ${N('3')}. Toca la frase 3 y varíala.`]]
    : [['Blues', `Cambia a la escala de blues: busca el roce de ${N('b3')} y resuélvelo subiendo a ${N('3')}. Toca la frase 2 y varíala.`],
      ['Lidia dominante', `La mixolidia cambiando ${N('4')} por ${N('#4')}. Toca la frase 3 y escucha la diferencia: más brillante, sin nota que evitar.`]]),
    ['Acompañar', 'Dos minutos de acompañamiento con drop 2 en cuerdas 4-3-2-1: cambia de inversión cada 4 compases.'],
    ['Grábate', 'Improvisa dos minutos con el vídeo completo y escúchate: ¿terminas las frases en notas del acorde?'],
  ] : [
    ['Arpegio en una zona', `Toca ${['1', 'b3', '5', 'b7'].map(N).join(' – ')} subiendo y bajando en una sola zona del mástil, a tempo con el vídeo.`],
    ['Arpegio en dos zonas', 'Ahora en dos zonas seguidas: cambia de una a otra sin parar el ritmo.'],
    ['Pentatónica + nota objetivo', `Improvisa con la pentatónica menor eligiendo una nota objetivo del acorde (${TIPO.formula.map(N).join(', ')}) y termina cada frase en ella. Cámbiala cada dos minutos.`],
    ['Dórica', `Añade ${N('2')} y ${N('6')}. Toca la frase 1 y varíala: cambia el ritmo, cambia la última nota.`],
    ['Eólica', `La misma idea cambiando ${N('6')} por ${N('b6')}. Escucha la diferencia: luminoso contra melancólico.`],
    ['Acompañar', 'Dos minutos de acompañamiento con drop 2 en cuerdas 4-3-2-1: cambia de inversión cada 4 compases.'],
    ['Grábate', 'Improvisa dos minutos con el vídeo completo y escúchate: ¿terminas las frases en notas del acorde?'],
  ];
  const plan = `<div class="pag">${cab('Plan de práctica · 7 días', 10)}
    <p class="intro">15 minutos al día con el vídeo del ${ACORDE}. Marca cada día cuando lo hagas.</p>
    <div class="dias">${DIAS.map(([t, d], i) => `<div class="dia"><div class="dch"></div><div class="dn">Día ${i + 1}</div><div class="dt"><b>${t}</b><span>${d}</span></div></div>`).join('')}</div>${pie}</div>`;

  // ── Errores típicos y canciones (contrastadas en varias fuentes, 11-13: Hooktheory, Ethan Hein, Guitarnoise, J. MacLennan)
  const errores7 = () => `<div class="pag">${cab('Errores típicos · Para escuchar', 11)}<div class="col2"><div>
    <h2>Errores típicos</h2><ul class="lst">
     <li><b>Recorrer la escala de arriba abajo.</b> Eso es un ejercicio, no una frase: haz frases cortas y deja silencios.</li>
     <li><b>Apoyarse en la 4ª.</b> ${N('4')} está a medio tono de la 3ª del acorde (${N('3')}): suena bien de camino, pero no para terminar. Termina en ${TIPO.formula.map(N).join(', ')}.</li>
     <li><b>Olvidarse de la b7.</b> Sin ${N('b7')} suena a ${RAIZ} mayor, no a ${ACORDE}: haz que se oiga.</li>
     <li><b>Dejar la b3 del blues sin resolver siempre.</b> Prueba a subirla a la 3ª (${N('b3')} → ${N('3')}): es el gesto más típico del blues.</li>
     <li><b>Quedarse en una sola zona del mástil.</b> El arpegio está en todo el mástil: usa al menos dos zonas.</li></ul></div>
    <div><h2>Para escuchar el sonido de dominante</h2>
    <p class="intro">Canciones donde un acorde de séptima de dominante es la base. Escúchalas buscando ese color.</p><ul class="lst">
     <li><b>Taxman</b> (The Beatles). La estrofa va sobre D7, con el D7#9 de remate.</li>
     <li><b>I Got You (I Feel Good)</b> (James Brown). Un blues de 12 compases en D, todo con acordes de dominante: D7 (o D9), G7 y A7.</li>
     <li><b>Purple Haze</b> (Jimi Hendrix). El E7#9, el acorde «Hendrix»: un dominante con la b3 del blues encima.</li></ul>
    <p class="intro">${RAIZ === 'D' ? 'Las dos primeras están en D: puedes tocar encima con lo que has aprendido.' : RAIZ === 'E' ? 'Purple Haze está en E: puedes tocar encima con lo que has aprendido. Las otras dos, en D.' : 'Las dos primeras están en D y la tercera, en E.'}</p></div></div>${pie}</div>`;
  const erroresM7 = () => `<div class="pag">${cab('Errores típicos · Para escuchar', 11)}<div class="col2"><div>
    <h2>Errores típicos</h2><ul class="lst">
     <li><b>Recorrer la escala de arriba abajo.</b> Eso es un ejercicio, no una frase: haz frases cortas y deja silencios.</li>
     <li><b>Terminar en una nota de paso.</b> ${N('b2')} en la frigia, ${N('b5')} en el blues o ${N('b6')} en la eólica suenan bien de camino, pero no para terminar. Termina en ${TIPO.formula.map(N).join(', ')}.</li>
     <li><b>Empezar siempre en la tónica.</b> Prueba a empezar en la b3 (${N('b3')}) o en la b7 (${N('b7')}).</li>
     <li><b>Quedarse en una sola zona del mástil.</b> El arpegio está en todo el mástil: usa al menos dos zonas.</li>
     <li><b>Confundir dórica y eólica.</b> Solo cambia una nota: ${N('6')} (dórica) o ${N('b6')} (eólica).</li></ul></div>
    <div><h2>Para escuchar el sonido m7</h2>
    <p class="intro">Canciones donde un acorde menor séptima es la base. Escúchalas buscando ese color.</p><ul class="lst">
     <li><b>Oye como va</b> (Santana). Vamp de Am7 y D9: el sonido dórico por excelencia.</li>
     <li><b>Light My Fire</b> (The Doors). La estrofa alterna Am7 y F#m7, con color dórico.</li>
     <li><b>Moondance</b> (Van Morrison). Intro y estrofa sobre Am7 y Bm7.</li></ul>
    <p class="intro">Las tres están en ${RAIZ === 'A' ? 'A' : 'A (transpórtalas si hace falta)'}: puedes tocar encima con lo que has aprendido.</p></div></div>${pie}</div>`;
  const errores = EX ? EX.errores() : DOM ? errores7() : erroresM7();

  // ── Colección y próxima entrega
  const ARCOS = [['Progresión 1 · El ii–V–I mayor', ['01 Am7', '02 D7', '03 Gmaj7', 'Bonus: ii–V–I en G']], ['Progresión 2 · El ii–V–i menor', ['04 Bm7b5', '05 E7', '06 Am', 'Bonus: ii–V–i en Am']]];
  const PROX = {
    '03': ['Ficha 04 · Bm7b5', 'Empieza la progresión 2: el ii–V–i menor. El Bm7b5 es su primer acorde, el ii de A menor: un menor con la 5ª rebajada, oscuro y con ganas de moverse.'],
    '04': ['Ficha 05 · E7', `La b7 de tu ${ACORDE} (${N('b7')}) baja medio tono a G#, la 3ª del E7: el dominante del tono menor, con su escala frigia dominante.`],
    '05': ['Ficha 06 · Am', `Tu ${ACORDE} resuelve: la 3ª (${N('3')}) sube a A y la b7 (${N('b7')}) baja a C. Con el Am cerramos el ii–V–i menor.`],
    '06': ['Bonus · ii–V–i en Am', 'Los tres acordes de la progresión 2, seguidos: Bm7b5 → E7 → Am, con sus escalas enlazadas y las notas guía moviéndose de uno a otro.'],
  };
  const coleccion = `<div class="pag">${cab('La colección', 12)}
    <div class="arcos">${ARCOS.map(([t, l]) => `<div class="arco"><h2>${t}</h2>${l.map((x) => { const hoy = x.startsWith(NUM + ' '), antes = /^\d\d /.test(x) && x.slice(0, 2) < NUM;   // las fichas anteriores ya han salido (Alberto 11-13: en la del D7, el Am7 no puede decir "próximamente")
      return `<div class="it ${hoy ? 'hoy' : antes ? 'ya' : 'lock'}">${x}${hoy ? ' <i>· la tienes</i>' : antes ? ' <i>· ya disponible</i>' : ' <i>· próximamente</i>'}</div>`; }).join('')}</div>`).join('')}</div>
    <div class="prox"><div class="pxk">Próxima entrega</div>${PROX[NUM] ? `<div class="pxt">${PROX[NUM][0]}</div>
    <p>${PROX[NUM][1]}</p>` : NUM === '02' ? `<div class="pxt">Ficha 03 · Gmaj7</div>
    <p>Con el Gmaj7 el tritono de tu ${ACORDE} descansa: la b7 (${N('b7')}) baja medio tono a ${deletrear(T, '3')}, la 3ª del Gmaj7, y la 3ª (${N('3')}) se queda como su 7ª mayor. Con esa ficha cerramos el ii–V–I en G.</p>` : `<div class="pxt">Ficha 02 · D7</div>
    <p>Con el D7, la b7 de tu ${ACORDE} (${N('b7')}) encuentra adónde ir: baja medio tono a ${deletrear(V, '3')}, la 3ª del D7. Y con la ficha 03 (Gmaj7) cerramos el ii–V–I en G.</p>`}</div>${pie}</div>`;

  const css = `
  @page{size:1920px 1080px;margin:0} *{box-sizing:border-box;margin:0;padding:0}
  body{background:${C.fondo};color:${C.texto};font-family:Helvetica,Arial,sans-serif} svg text{font-family:Helvetica,Arial,sans-serif}
  .pag{width:1920px;height:1080px;position:relative;padding:40px 70px;page-break-after:always;overflow:hidden}
  .cab{display:flex;justify-content:space-between;align-items:baseline;border-bottom:2px solid #333;padding-bottom:12px;margin-bottom:22px}
  .ct{font-size:34px;color:#ddd} .ct b{color:#fff;font-size:44px} .cn{color:#666;font-size:20px}
  .logo{position:absolute;right:40px;bottom:28px;width:54px;filter:drop-shadow(0 0 1.5px rgba(255,255,255,.85))}
  h2{font-size:24px;color:${C.iv};margin:22px 0 10px;letter-spacing:.5px}
  p{font-size:21px;line-height:1.45;color:#ddd;margin-bottom:8px} p b{color:#fff}
  .col2{display:grid;grid-template-columns:1fr 1fr;gap:70px}
  .fila-n{display:flex;gap:8px;margin:10px 0}
  .nb{width:66px;height:56px;border-radius:9px;background:#222;color:#777;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:22px;font-weight:700}
  .nb i{font-style:normal;font-size:13px;color:#777} .nb.ac{background:${C.nota};color:#fff} .nb.ac i{color:${C.iv}} .nb.rz{background:${C.raiz};color:#fff}
  .nb.baja{outline:2px dashed ${C.guia};color:${C.guia}}
  .nb.ref{background:#2b2b2b;color:#ddd} .lbn{align-self:center;margin-left:12px;font-size:16px;color:#999}
  .tb{border-collapse:collapse;width:100%;font-size:19px;margin-bottom:6px} .tb th{text-align:left;color:#888;font-weight:400;border-bottom:1px solid #333;padding:6px 8px}
  .tb td{padding:7px 8px;border-bottom:1px solid #222;color:#ddd} .tb td b{color:${C.iv}}
  .intro{color:#aaa;font-size:19px;margin-bottom:6px}
  /* Familias en dos columnas y dos filas por página, con los diagramas un 45 % más grandes: en una fila por familia
     (texto a la izquierda y 4 diagramas pequeños) media página quedaba vacía (Alberto 11-13). */
  .fams{display:grid;grid-template-columns:1fr 1fr;gap:26px 60px;margin-top:10px} .fams .nota{margin-top:0;align-self:center}
  .fila{border-top:1px solid #2a2a2a;padding-top:12px}
  .fl b{display:block;font-size:26px;margin-bottom:4px} .fl span{font-size:17px;color:#aaa;line-height:1.35;display:block;min-height:46px}
  .fd{display:flex;gap:16px;margin-top:6px} .dg{text-align:center} .dg svg{height:255px;width:auto} .db{font-size:16px;color:#999;margin-top:-4px}
  .nota{margin-top:18px;padding:14px 18px;border-left:4px solid ${C.iv};background:#161616;font-size:19px;line-height:1.45;color:#ccc;max-width:1500px} .nota b{color:#fff}
  .be{margin-bottom:14px} .bet{display:flex;gap:18px;align-items:baseline} .bet b{font-size:26px} .bet span{font-size:21px;color:#ddd;letter-spacing:2px} .bet em{font-size:15px;color:${C.iv};font-style:normal}
  .be p{font-size:18px;margin:4px 0 2px;max-width:1700px}
  .cq{border-collapse:separate;border-spacing:8px;margin-top:10px} .cq th{color:#999;font-weight:400;font-size:20px;text-align:center}
  .cq th.en{text-align:left;color:#fff;font-weight:700;font-size:24px;padding-right:16px;white-space:nowrap}
  .cq td{width:84px;height:74px;border-radius:10px;text-align:center;background:#1e1e1e;color:#bbb}
  .cq td b{display:block;font-size:26px} .cq td i{font-style:normal;font-size:15px;color:#888}
  .cq td.ac{background:${C.nota};color:#fff} .cq td.ac i{color:${C.iv}} .cq td.ig{background:#262626;color:#ddd}
  .cq td.cb{background:#1e1e1e;outline:3px solid ${C.guia};color:${C.guia}} .cq td.cb i{color:${C.guia}}
  .cq td.an{outline:3px solid ${C.guia};color:${C.guia}} .cq td.an i{color:${C.guia}}
  .cq td.qt{background:transparent;border:2px dashed #3a3a3a;color:#555;font-size:24px} .cq td.vac{background:transparent;width:60px}
  .cq td.iv{width:auto;height:auto;background:transparent;font-size:19px;color:#ddd;white-space:nowrap;padding:0 10px;letter-spacing:.5px}
  .cq td.rs{width:auto;height:auto;background:transparent;text-align:left;font-size:18px;color:#ccc;line-height:1.5;padding-left:14px;min-width:330px} .cq td.rs b{display:inline;font-size:18px;color:${C.guia}}
  .portada{display:flex;flex-direction:column;justify-content:center;padding-left:160px;background:radial-gradient(circle at 75% 40%,#1d2a2b 0,${C.fondo} 60%)}
  .pserie{font-size:30px;letter-spacing:6px;text-transform:uppercase;color:${C.iv}} .pnum{font-size:26px;color:#aaa;margin-top:8px}
  .pac{font-size:300px;font-weight:800;line-height:1;letter-spacing:-8px;margin-top:10px} .psub{font-size:38px;color:#bbb}
  .plist{margin-top:40px;list-style:none;font-size:24px;color:#ddd;line-height:1.7} .plist li:before{content:'— ';color:${C.iv}}
  .plogo{position:absolute;right:120px;top:50%;transform:translateY(-50%);width:420px;filter:drop-shadow(0 0 3px rgba(255,255,255,.9))}
  .pweb{position:absolute;right:120px;bottom:60px;font-size:24px;color:#888;letter-spacing:3px}
  .fr{margin:6px 0 0} .frt > b{font-size:24px;display:block} .frt span{font-size:18px;color:#ccc} .frt span b{color:#fff}
  .dias{display:grid;grid-template-columns:1fr 1fr;gap:18px 60px;margin-top:20px}
  .dia{display:flex;gap:18px;align-items:flex-start;padding:14px 0;border-bottom:1px solid #222}
  .dch{width:34px;height:34px;border:3px solid ${C.iv};border-radius:6px;flex:none;margin-top:4px}
  .dn{font-size:20px;color:${C.iv};width:70px;flex:none;margin-top:6px} .dt b{display:block;font-size:24px;margin-bottom:4px} .dt span{font-size:19px;color:#ccc;line-height:1.4}
  .lst{list-style:none} .lst li{font-size:20px;line-height:1.45;color:#ccc;margin-bottom:14px;padding-left:18px;border-left:3px solid #333} .lst b{color:#fff}
  .arcos{display:grid;grid-template-columns:1fr 1fr;gap:60px} .it{font-size:26px;padding:10px 16px;margin:8px 0;border-radius:8px;background:#161616}
  .it i{font-size:17px;color:#777;font-style:normal} .it.hoy{background:${C.nota};color:#fff} .it.hoy i{color:#e8ffff} .it.lock{color:#888} .it.ya{color:#ddd;border-left:4px solid ${C.nota}} .it.ya i{color:#5fd3d8}
  .prox{margin-top:50px;padding:26px 30px;border:2px solid ${C.iv};border-radius:14px;max-width:1200px}
  .pxk{font-size:18px;letter-spacing:4px;text-transform:uppercase;color:${C.iv}} .pxt{font-size:52px;font-weight:800;margin:6px 0 10px}`;
  return { css, portada, cuerpo: teoria + formas1 + formas2 + cuadro + escalas1 + escalas2 + frases + plan + errores + coleccion };
};
