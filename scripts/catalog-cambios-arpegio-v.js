#!/usr/bin/env node
/*
 * Plan de catalogación de "Cambios entre arpegios de 7ª: I7 → V7" (Cambio_I7-V7-<K>_Forma<X>.mp4 de
 * make-arpeggio-change-sessions.js --destino V, con el final animado de add-final-cambio-arpegio.js en <serie>/final/).
 * Hermano de catalog-cambios-arpegio.js (I7 → IV7): mismas tres series (fijo 80, progresivo 65-100, avanzado 100-140),
 * mismos capítulos (las bases de BiaB tienen el mismo mapa de tempo, comprobado en el XML 12-09), pero ya con los
 * 6 idiomas desde el principio (regla de Alberto 11-04) y la lista nueva por enlace "(enlace de la lista)", que
 * rellena catalog-plan-api.js.
 * NO llama a la API.
 *
 * La explicación musical cambia respecto al IV7: en el I7 → V7 las dos notas guía SUBEN medio tono (b7 → 3ª y
 * 3ª → b7) y la 5ª del I7 es la raíz del V7 (la nota común, anillo blanco en el vídeo).
 *
 * Uso: node scripts/catalog-cambios-arpegio-v.js [--desde AAAA-MM-DD] [--hora 20:00] [--print C_FormaC] [--serie fijo] [--lang en] [--out plan.json]
 */
const fs = require('fs');
const path = require('path');
const os = require('os');

const a = {};
for (let i = 2; i < process.argv.length; i++) { const k = process.argv[i]; if (k.startsWith('--')) { const n = process.argv[i + 1]; if (n === undefined || n.startsWith('--')) a[k.slice(2)] = true; else { a[k.slice(2)] = n; i++; } } }

const HOME = os.homedir();
// Dominantes deletreados como en los vídeos (F#7 → C#7, Db7 → Ab7; ver el anillo del final).
const DOM = {
  C: 'C E G Bb', G: 'G B D F', D: 'D F# A C', A: 'A C# E G', E: 'E G# B D', B: 'B D# F# A', 'F#': 'F# A# C# E',
  'C#': 'C# E# G# B', Db: 'Db F Ab Cb', Ab: 'Ab C Eb Gb', Eb: 'Eb G Bb Db', Bb: 'Bb D F Ab', F: 'F A C Eb',
};
const V = { C: 'G', G: 'D', D: 'A', A: 'E', E: 'B', B: 'F#', 'F#': 'C#', Db: 'Ab', Ab: 'Eb', Eb: 'Bb', Bb: 'F', F: 'C' };
const ORDEN = ['C', 'G', 'D', 'A', 'E', 'B', 'Fs', 'Db', 'Ab', 'Eb', 'Bb', 'F'];
const FORMAS = ['C', 'A', 'G', 'E', 'D'];
const IDIOMAS = ['en', 'pt', 'fr', 'it', 'de'];
const SERIES = {
  fijo: { dir: 'Cambio_I7-V7_C', tempo: '80 bpm', caps: null, intro: {
    es: 'Una base de 80 bpm de principio a fin, para asentar el cambio sin prisa.',
    en: 'An 80 bpm backing track from start to finish, to settle the change without rushing.',
    pt: 'Uma base de 80 bpm do começo ao fim, para assentar a mudança sem pressa.',
    fr: 'Une base à 80 bpm du début à la fin, pour installer le changement sans te presser.',
    it: "Una base a 80 bpm dall'inizio alla fine, per assestare il cambio senza fretta.",
    de: 'Ein Backing Track mit 80 bpm von Anfang bis Ende, um den Wechsel ohne Eile zu festigen.' } },
  progresivo: { dir: 'Cambio_I7-V7_C_progresivo', tempo: '65–100 bpm',
    caps: ['0:00 65 bpm', '0:52 70 bpm', '1:33 75 bpm', '2:11 80 bpm', '2:47 85 bpm', '3:21 90 bpm', '3:53 95 bpm', '4:23 100 bpm'], intro: {
    es: 'La base empieza a 65 bpm y sube 5 bpm cada 12 compases hasta 100. A la derecha tienes la escalera de tempo y el aviso de cuántos compases faltan para el siguiente salto.',
    en: 'The backing track starts at 65 bpm and goes up 5 bpm every 12 bars until 100. On the right you have the tempo ladder and a countdown of the bars left before the next jump.',
    pt: 'A base começa a 65 bpm e sobe 5 bpm a cada 12 compassos até 100. À direita você tem a escada de tempo e o aviso de quantos compassos faltam para o próximo salto.',
    fr: "La base commence à 65 bpm et monte de 5 bpm toutes les 12 mesures jusqu'à 100. À droite, tu as l'échelle de tempo et le compte des mesures avant le prochain palier.",
    it: 'La base parte da 65 bpm e sale di 5 bpm ogni 12 battute fino a 100. A destra hai la scala del tempo e il conto delle battute che mancano al prossimo salto.',
    de: 'Der Backing Track beginnt bei 65 bpm und wird alle 12 Takte um 5 bpm schneller, bis 100. Rechts siehst du die Tempotreppe und wie viele Takte bis zum nächsten Sprung fehlen.' } },
  avanzado: { dir: 'Cambio_I7-V7_C_progresivo_avanzado', tempo: '100–140 bpm',
    caps: ['0:00 100 bpm', '0:34 105 bpm', '1:01 110 bpm', '1:27 115 bpm', '1:52 120 bpm', '2:16 125 bpm', '2:39 130 bpm', '3:01 135 bpm', '3:23 140 bpm'], intro: {
    es: 'La base empieza a 100 bpm y sube 5 bpm cada 12 compases hasta 140: para cuando el cambio ya sale solo. A la derecha tienes la escalera de tempo y el aviso de cuántos compases faltan para el siguiente salto.',
    en: 'The backing track starts at 100 bpm and goes up 5 bpm every 12 bars until 140: for when the change already comes naturally. On the right you have the tempo ladder and a countdown of the bars left before the next jump.',
    pt: 'A base começa a 100 bpm e sobe 5 bpm a cada 12 compassos até 140: para quando a mudança já sai sozinha. À direita você tem a escada de tempo e o aviso de quantos compassos faltam para o próximo salto.',
    fr: "La base commence à 100 bpm et monte de 5 bpm toutes les 12 mesures jusqu'à 140 : pour quand le changement sort tout seul. À droite, tu as l'échelle de tempo et le compte des mesures avant le prochain palier.",
    it: 'La base parte da 100 bpm e sale di 5 bpm ogni 12 battute fino a 140: per quando il cambio ti viene già da solo. A destra hai la scala del tempo e il conto delle battute che mancano al prossimo salto.',
    de: 'Der Backing Track beginnt bei 100 bpm und wird alle 12 Takte um 5 bpm schneller, bis 140: für wenn der Wechsel schon von selbst läuft. Rechts siehst du die Tempotreppe und wie viele Takte bis zum nächsten Sprung fehlen.' } },
};
const LISTA = 'Conectando arpegios: I7 → V7';
const LISTA_URL = '(enlace de la lista)';
const LISTA_IV = 'https://www.youtube.com/playlist?list=PLDkL0vUfWkRI';

// x = { K, X (V7), i (notas del I7), v (notas del V7), f, S }
const T = {
  es: ({ K, X, i, v, f, S }) => ({
    title: `Cambio de arpegios ${K}7 → ${X}7 (I7–V7) | Forma ${f} (CAGED) | ${S.tempo}`,
    description: `Arpegios de ${K}7 y ${X}7 encadenados en la misma zona del mástil, con el ${K}7 en la Forma ${f} del sistema CAGED: dos compases de cada uno, sobre una base de ${S.tempo}. ${S.intro.es}

El V7 es el acorde que más tensión crea en el blues: llega en el compás 9 del blues de 12 compases y vuelve en el turnaround para relanzar la vuelta. Aquí practicas el cambio sin saltar de posición: el ${X}7 se toca en la forma más cercana a la del ${K}7.

👀 Qué ves en pantalla
• Las notas del arpegio que suena, con su intervalo en pequeño (3, 5, b7) y la tónica en rojo.
• En gris, las notas del arpegio que viene, para que veas el cambio antes de que llegue.
• Anillo blanco: la nota que no cambia entre los dos acordes.
• Arriba a la derecha, la forma completa del siguiente arpegio.

🎸 La clave del cambio
${K}7 = ${i.join(' ')} · ${X}7 = ${v.join(' ')}
La 5ª del ${K}7 (${i[2]}) es la raíz del ${X}7: esa nota se queda. Las dos notas guía suben medio tono: la b7 del ${K}7 (${i[3]}) sube a la 3ª del ${X}7 (${v[1]}), y la 3ª del ${K}7 (${i[1]}) sube a la b7 del ${X}7 (${v[3]}). Si llegas al cambio por esas notas, el V7 se oye aunque toques sin base.${S.caps ? `

⏱️ Tempos
${S.caps.join('\n')}` : ''}

🎯 Cómo practicarlo
1. Primero toca solo las tónicas de cada acorde; luego el arpegio entero.
2. Busca el cambio por la nota más cercana: las dos que suben medio tono te lo ponen fácil.
3. Cuando lo tengas en esta forma, pasa a la siguiente: las 5 formas juntas cubren todo el mástil.

📋 Todas las tonalidades y formas del cambio I7 → V7: ${LISTA_URL}
🔗 ¿Aún no has trabajado el I7 → IV7? Empieza por aquí: ${LISTA_IV}

#guitarra #arpegios #blues #CAGED #ejerciciosdeguitarra` }),
  en: ({ K, X, i, v, f, S }) => ({
    title: `${K}7 → ${X}7 Arpeggio Change (I7–V7) | ${f} Shape (CAGED) | ${S.tempo}`,
    description: `${K}7 and ${X}7 arpeggios linked in the same area of the neck, with ${K}7 in the ${f} Shape of the CAGED system: two bars of each, over a ${S.tempo} backing track. ${S.intro.en}

The V7 is the chord that builds the most tension in the blues: it arrives in bar 9 of the 12-bar blues and comes back in the turnaround to launch the next chorus. Here you practise the change without jumping positions: ${X}7 is played in the shape closest to ${K}7.

👀 What you see on screen
• The notes of the arpeggio being played, with their interval in small print (3, 5, b7) and the root in red.
• In grey, the notes of the next arpeggio, so you see the change before it arrives.
• White ring: the note shared by both chords.
• Top right, the full shape of the next arpeggio.

🎸 The key to the change
${K}7 = ${i.join(' ')} · ${X}7 = ${v.join(' ')}
The 5th of ${K}7 (${i[2]}) is the root of ${X}7: that note stays. The two guide tones go up a half step: the b7 of ${K}7 (${i[3]}) rises to the 3rd of ${X}7 (${v[1]}), and the 3rd of ${K}7 (${i[1]}) rises to the b7 of ${X}7 (${v[3]}). Land on the change through those notes and you'll hear the V7 even without a backing track.${S.caps ? `

⏱️ Tempos
${S.caps.join('\n')}` : ''}

🎯 How to practise it
1. First play only the root of each chord; then the whole arpeggio.
2. Look for the change through the nearest note: the two that rise a half step make it easy.
3. Once you have it in this shape, move on to the next: the 5 shapes together cover the whole neck.

📋 Every key and shape of the I7 → V7 change: ${LISTA_URL}
🔗 Haven't worked on I7 → IV7 yet? Start here: ${LISTA_IV}

#guitar #arpeggios #blues #CAGED #guitarexercises` }),
  pt: ({ K, X, i, v, f, S }) => ({
    title: `Mudança de arpejos ${K}7 → ${X}7 (I7–V7) | Forma ${f} (CAGED) | ${S.tempo}`,
    description: `Arpejos de ${K}7 e ${X}7 encadeados na mesma região do braço, com o ${K}7 na Forma ${f} do sistema CAGED: dois compassos de cada um, sobre uma base de ${S.tempo}. ${S.intro.pt}

O V7 é o acorde que mais cria tensão no blues: chega no compasso 9 do blues de 12 compassos e volta no turnaround para relançar a volta. Aqui você pratica a mudança sem trocar de posição: o ${X}7 é tocado na forma mais próxima da do ${K}7.

👀 O que você vê na tela
• As notas do arpejo que está soando, com o intervalo em pequeno (3, 5, b7) e a tônica em vermelho.
• Em cinza, as notas do próximo arpejo, para você ver a mudança antes que ela chegue.
• Anel branco: a nota que não muda entre os dois acordes.
• No canto superior direito, a forma completa do próximo arpejo.

🎸 A chave da mudança
${K}7 = ${i.join(' ')} · ${X}7 = ${v.join(' ')}
A 5ª do ${K}7 (${i[2]}) é a fundamental do ${X}7: essa nota fica. As duas notas-guia sobem meio tom: a b7 do ${K}7 (${i[3]}) sobe para a 3ª do ${X}7 (${v[1]}), e a 3ª do ${K}7 (${i[1]}) sobe para a b7 do ${X}7 (${v[3]}). Se você chegar à mudança por essas notas, o V7 se ouve mesmo tocando sem base.${S.caps ? `

⏱️ Tempos
${S.caps.join('\n')}` : ''}

🎯 Como praticar
1. Primeiro toque só as tônicas de cada acorde; depois o arpejo inteiro.
2. Procure a mudança pela nota mais próxima: as duas que sobem meio tom facilitam tudo.
3. Quando dominar esta forma, passe para a seguinte: as 5 formas juntas cobrem todo o braço.

📋 Todas as tonalidades e formas da mudança I7 → V7: ${LISTA_URL}
🔗 Ainda não trabalhou o I7 → IV7? Comece por aqui: ${LISTA_IV}

#guitarra #arpejos #blues #CAGED #exerciciosdeguitarra` }),
  fr: ({ K, X, i, v, f, S }) => ({
    title: `Changement d'arpèges ${K}7 → ${X}7 (I7–V7) | Forme ${f} (CAGED) | ${S.tempo}`,
    description: `Arpèges de ${K}7 et ${X}7 enchaînés dans la même zone du manche, avec ${K}7 dans la Forme ${f} du système CAGED : deux mesures de chacun, sur une base à ${S.tempo}. ${S.intro.fr}

Le V7 est l'accord qui crée le plus de tension dans le blues : il arrive à la mesure 9 du blues de 12 mesures et revient dans le turnaround pour relancer la grille. Ici, tu travailles le changement sans changer de position : ${X}7 se joue dans la forme la plus proche de celle de ${K}7.

👀 Ce que tu vois à l'écran
• Les notes de l'arpège joué, avec leur intervalle en petit (3, 5, b7) et la fondamentale en rouge.
• En gris, les notes de l'arpège suivant, pour voir le changement avant qu'il arrive.
• Anneau blanc : la note commune aux deux accords.
• En haut à droite, la forme complète de l'arpège suivant.

🎸 La clé du changement
${K}7 = ${i.join(' ')} · ${X}7 = ${v.join(' ')}
La quinte de ${K}7 (${i[2]}) est la fondamentale de ${X}7 : cette note reste. Les deux notes guides montent d'un demi-ton : la b7 de ${K}7 (${i[3]}) monte à la tierce de ${X}7 (${v[1]}), et la tierce de ${K}7 (${i[1]}) monte à la b7 de ${X}7 (${v[3]}). Si tu arrives au changement par ces notes, on entend le V7 même sans base.${S.caps ? `

⏱️ Tempos
${S.caps.join('\n')}` : ''}

🎯 Comment le travailler
1. Joue d'abord seulement la fondamentale de chaque accord, puis l'arpège entier.
2. Cherche le changement par la note la plus proche : les deux qui montent d'un demi-ton te facilitent la tâche.
3. Quand tu maîtrises cette forme, passe à la suivante : les 5 formes ensemble couvrent tout le manche.

📋 Toutes les tonalités et formes du changement I7 → V7 : ${LISTA_URL}
🔗 Tu n'as pas encore travaillé le I7 → IV7 ? Commence ici : ${LISTA_IV}

#guitare #arpèges #blues #CAGED #exercicesdeguitare` }),
  it: ({ K, X, i, v, f, S }) => ({
    title: `Cambio di arpeggi ${K}7 → ${X}7 (I7–V7) | Forma ${f} (CAGED) | ${S.tempo}`,
    description: `Arpeggi di ${K}7 e ${X}7 concatenati nella stessa zona del manico, con ${K}7 nella Forma ${f} del sistema CAGED: due battute ciascuno, su una base a ${S.tempo}. ${S.intro.it}

Il V7 è l'accordo che crea più tensione nel blues: arriva alla battuta 9 del blues in 12 battute e torna nel turnaround per rilanciare il giro. Qui pratichi il cambio senza saltare di posizione: ${X}7 si suona nella forma più vicina a quella di ${K}7.

👀 Cosa vedi sullo schermo
• Le note dell'arpeggio che suona, con l'intervallo in piccolo (3, 5, b7) e la tonica in rosso.
• In grigio, le note dell'arpeggio successivo, per vedere il cambio prima che arrivi.
• Anello bianco: la nota comune ai due accordi.
• In alto a destra, la forma completa dell'arpeggio successivo.

🎸 La chiave del cambio
${K}7 = ${i.join(' ')} · ${X}7 = ${v.join(' ')}
La quinta di ${K}7 (${i[2]}) è la fondamentale di ${X}7: quella nota resta. Le due note guida salgono di un semitono: la b7 di ${K}7 (${i[3]}) sale alla terza di ${X}7 (${v[1]}), e la terza di ${K}7 (${i[1]}) sale alla b7 di ${X}7 (${v[3]}). Se arrivi al cambio da queste note, il V7 si sente anche senza base.${S.caps ? `

⏱️ Tempi
${S.caps.join('\n')}` : ''}

🎯 Come esercitarti
1. Prima suona solo le toniche di ogni accordo; poi l'arpeggio intero.
2. Cerca il cambio dalla nota più vicina: le due che salgono di un semitono ti semplificano tutto.
3. Quando lo hai in questa forma, passa alla successiva: le 5 forme insieme coprono tutto il manico.

📋 Tutte le tonalità e le forme del cambio I7 → V7: ${LISTA_URL}
🔗 Non hai ancora lavorato sull'I7 → IV7? Comincia da qui: ${LISTA_IV}

#chitarra #arpeggi #blues #CAGED #eserciziperchitarra` }),
  de: ({ K, X, i, v, f, S }) => ({
    title: `Arpeggio-Wechsel ${K}7 → ${X}7 (I7–V7) | ${f}-Form (CAGED) | ${S.tempo}`,
    description: `Arpeggien von ${K}7 und ${X}7, verbunden im selben Bereich des Griffbretts, mit ${K}7 in der ${f}-Form des CAGED-Systems: je zwei Takte, über einen Backing Track mit ${S.tempo}. ${S.intro.de}

Der V7 ist der Akkord mit der meisten Spannung im Blues: Er kommt in Takt 9 des 12-taktigen Blues und kehrt im Turnaround zurück, um die nächste Runde einzuleiten. Hier übst du den Wechsel ohne Lagenwechsel: ${X}7 wird in der Form gespielt, die ${K}7 am nächsten liegt.

👀 Was du auf dem Bildschirm siehst
• Die Töne des klingenden Arpeggios, mit ihrem Intervall klein daneben (3, 5, b7) und dem Grundton in Rot.
• In Grau die Töne des nächsten Arpeggios, damit du den Wechsel siehst, bevor er kommt.
• Weißer Ring: der Ton, den beide Akkorde gemeinsam haben.
• Oben rechts die vollständige Form des nächsten Arpeggios.

🎸 Der Schlüssel zum Wechsel
${K}7 = ${i.join(' ')} · ${X}7 = ${v.join(' ')}
Die Quinte von ${K}7 (${i[2]}) ist der Grundton von ${X}7: Dieser Ton bleibt liegen. Die beiden Leittöne steigen einen Halbton: die b7 von ${K}7 (${i[3]}) zur Terz von ${X}7 (${v[1]}) und die Terz von ${K}7 (${i[1]}) zur b7 von ${X}7 (${v[3]}). Wenn du den Wechsel über diese Töne erreichst, hört man den V7 auch ohne Backing Track.${S.caps ? `

⏱️ Tempi
${S.caps.join('\n')}` : ''}

🎯 So übst du es
1. Spiel zuerst nur den Grundton jedes Akkords, dann das ganze Arpeggio.
2. Such den Wechsel über den nächstgelegenen Ton: Die beiden, die einen Halbton steigen, machen es leicht.
3. Wenn du diese Form kannst, geh zur nächsten: Die 5 Formen zusammen decken das ganze Griffbrett ab.

📋 Alle Tonarten und Formen des Wechsels I7 → V7: ${LISTA_URL}
🔗 Den I7 → IV7 noch nicht geübt? Fang hier an: ${LISTA_IV}

#gitarre #arpeggien #blues #CAGED #gitarrenübungen` }),
};

// Calendario: una tonalidad al día con sus 15 vídeos (como el I7 → IV7), a --hora UTC desde --desde.
// Feed: solo el fijo Forma C de cada tonalidad (regla de ≤3 con feed al día, memoria feed-un-video-diario).
const desde = a.desde || null, hora = a.hora || '20:00';
function entrada(serie, k, f, dia) {
  const S = SERIES[serie], K = k.replace(/s$/, '#'), X = V[K];
  const x = { K, X, i: DOM[K].split(' '), v: DOM[X].split(' '), f, S };
  const es = T.es(x), localizations = {};
  for (const l of IDIOMAS) localizations[l] = T[l](x);
  let publishAtUTC = null;
  if (desde) { const d = new Date(`${desde}T${hora}:00Z`); d.setUTCDate(d.getUTCDate() + dia); publishAtUTC = d.toISOString(); }
  const stem = `Cambio_I7-V7-${k}_Forma${f}`;
  const tags = ['guitarra', 'arpegios', 'arpegios de 7ª', 'arpegios dominantes', `arpegio de ${K}7`, `arpegio de ${X}7`, `${K}7 ${X}7`, 'I7 V7',
    'cambio de acordes', 'blues', 'CAGED', 'sistema CAGED', `forma ${f}`, 'notas guía', 'improvisación', 'ejercicios de guitarra', 'backing track',
    S.tempo.replace('–', '-'), 'guitar arpeggios', 'dominant 7 arpeggios', 'blues guitar'];
  return { serie, stem, file: path.join(HOME, 'Downloads', S.dir, 'final', stem + '.mp4'),
    thumb: path.join(HOME, 'guitar-visualizer-assets', 'miniaturas-cambios-arpegio-v', `${serie}_${stem}.jpg`),
    title: es.title, description: es.description, tags, localizations,
    listas: [LISTA, `Ejercicios en ${K} mayor`], publishAtUTC, feed: serie === 'fijo' && f === 'C' };
}

const plan = [];
ORDEN.forEach((k, dia) => Object.keys(SERIES).forEach((serie) => FORMAS.forEach((f) => plan.push(entrada(serie, k, f, dia)))));
let mal = 0;
for (const p of plan) {
  for (const t of [p.title, ...Object.values(p.localizations).map((x) => x.title)]) if (t.length > 100) { console.error('título largo', t.length, t); mal++; }
  for (const [l, x] of Object.entries({ es: p, ...p.localizations })) if (x.description.length > 5000) { console.error('descripción larga', l, p.stem); mal++; }
  if (p.tags.join(',').length > 500) { console.error('etiquetas largas', p.stem); mal++; }
}
if (a.print) { const p = plan.find((x) => x.stem.includes(a.print) && (!a.serie || x.serie === a.serie)); if (!p) { console.log('no está'); process.exit(0); }
  const x = a.lang ? p.localizations[a.lang] : p; console.log(`${x.title} (${x.title.length})\n${p.serie} · ${p.publishAtUTC} feed:${p.feed} listas:${p.listas.join(' + ')}\n\n${x.description}\n\n${p.tags.join(', ')}`); process.exit(0); }
fs.writeFileSync(a.out || path.join(__dirname, '.catalog-cambios-arpegio-v-plan.json'), JSON.stringify(plan, null, 1));
console.log(`${plan.length} vídeos en el plan${mal ? `, ${mal} avisos` : ''}${desde ? '' : ' (sin fechas: falta --desde)'}`);
