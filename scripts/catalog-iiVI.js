#!/usr/bin/env node
/*
 * Plan de catalogación de "Arpegios sobre el ii-V-I" — progresivo 50 → 100 bpm (Cambio_ii-V-I_progresivo-<K>_Forma<X>.mp4,
 * 12 tonalidades × 5 formas CAGED; base BiaB Smooth Jazz Poppy que sube 5 bpm cada 8 compases, hecha el 2026-11-12).
 * Mismo formato que catalog-patrones-nuevos.js: español en snippet + localizations en/pt/fr/it/de (regla de Alberto:
 * todo vídeo lleva los 6 idiomas), para scripts/catalog-plan-api.js. NO llama a la API.
 *
 * Decisiones de Alberto (11-12): un solo progresivo que lo abarque todo, con CAPÍTULOS por tempo en la descripción
 * ("los de nivel avanzado pueden empezar donde quieran"); lista propia "Arpegios sobre el ii-V-I"; los vídeos NO
 * destacan la 3ª y la 7ª, así que el texto no lo dice (las notas guía van como consejo, no como algo que se ve).
 *
 * Uso: node scripts/catalog-iiVI.js [--desde 2026-11-12] [--hora 16:00 (UTC)] [--cada 7 (días entre tonalidades)] [--print C_FormaE] [--lang en] [--out plan.json]
 */
const fs = require('fs');
const path = require('path');
const os = require('os');

const a = {};
for (let i = 2; i < process.argv.length; i++) { const k = process.argv[i]; if (k.startsWith('--')) { const n = process.argv[i + 1]; if (n === undefined || n.startsWith('--')) a[k.slice(2)] = true; else { a[k.slice(2)] = n; i++; } } }

const HOME = os.homedir();
// Dos series (11-12): el progresivo 50→100 y, a petición de Alberto ("además del progresivo quiero la versión fija que
// teníamos"), la base fija a 80 bpm del 11-05 (~/Downloads/Cambio_ii-V-I_C; vídeos sin escalera de tempo).
const SERIES = {
  progresivo: { stem: (k, f) => `Cambio_ii-V-I_progresivo-${k}_Forma${f}`, dir: 'Cambio_ii-V-I_C_progresivo', thumbs: 'progresivo', tempo: '50-100 bpm', caps: true,
    intro: {"es": "La base empieza a 50 bpm y sube 5 bpm cada 8 compases hasta 100: empieza despacio o salta directamente al tempo que te toque con los capítulos.", "en": "The backing track starts at 50 bpm and goes up 5 bpm every 8 bars until 100: start slowly or jump straight to your tempo with the chapters.", "pt": "A base começa a 50 bpm e sobe 5 bpm a cada 8 compassos até 100: comece devagar ou pule direto para o seu tempo com os capítulos.", "fr": "La base commence à 50 bpm et monte de 5 bpm toutes les 8 mesures jusqu'à 100 : commence lentement ou va directement à ton tempo grâce aux chapitres.", "it": "La base parte da 50 bpm e sale di 5 bpm ogni 8 battute fino a 100: comincia piano o salta direttamente al tuo tempo con i capitoli.", "de": "Der Backing Track beginnt bei 50 bpm und wird alle 8 Takte um 5 bpm schneller, bis 100: fang langsam an oder spring mit den Kapiteln direkt zu deinem Tempo."} },
  fijo: { stem: (k, f) => `Cambio_ii-V-I-${k}_Forma${f}`, dir: 'Cambio_ii-V-I_C', thumbs: 'fijo', tempo: '80 bpm', caps: null,
    intro: {"es": "Una base de 80 bpm de principio a fin, para asentar los cambios sin prisa.", "en": "An 80 bpm backing track from start to finish, to settle the changes without rushing.", "pt": "Uma base de 80 bpm do começo ao fim, para assentar as mudanças sem pressa.", "fr": "Une base à 80 bpm du début à la fin, pour installer les changements sans te presser.", "it": "Una base a 80 bpm dall'inizio alla fine, per assestare i cambi senza fretta.", "de": "Ein Backing Track mit 80 bpm von Anfang bis Ende, um die Wechsel ohne Eile zu festigen."} },
};
const LISTA = 'Arpegios sobre el ii-V-I';
const LISTA_URL = 'https://www.youtube.com/playlist?list=PLTaxoWxA4Lzc';
const ORDEN = ['C', 'G', 'D', 'A', 'E', 'B', 'Fs', 'Db', 'Ab', 'Eb', 'Bb', 'F'];   // círculo de quintas
const FORMAS = ['C', 'A', 'G', 'E', 'D'];
const IDIOMAS = ['en', 'pt', 'fr', 'it', 'de'];
// Escalas mayores con su deletreo (de ahí salen las notas de los tres acordes).
const ESCALA = {
  C: 'C D E F G A B', G: 'G A B C D E F#', D: 'D E F# G A B C#', A: 'A B C# D E F# G#', E: 'E F# G# A B C# D#',
  B: 'B C# D# E F# G# A#', 'F#': 'F# G# A# B C# D# E#', Db: 'Db Eb F Gb Ab Bb C', Ab: 'Ab Bb C Db Eb F G',
  Eb: 'Eb F G Ab Bb C D', Bb: 'Bb C D Eb F G A', F: 'F G A Bb C D E',
};
// Capítulos: 2 compases de cuenta a 50 y la base sube 5 bpm cada 8 compases (el 100 dura 16).
const CAPS = (() => { const t = [50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100]; let s = 0; return t.map((b, i) => {
  const r = `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')} ${b} bpm`; s += (i === 0 ? 8 + 32 : 32) * 60 / b; return r; }); })();

function acordes(K) {
  const e = ESCALA[K].split(' '), g = (...ix) => ix.map((i) => e[i - 1]);
  return { ii: { n: `${e[1]}m7`, notas: g(2, 4, 6, 1) }, V: { n: `${e[4]}7`, notas: g(5, 7, 2, 4) }, I: { n: `${e[0]}maj7`, notas: g(1, 3, 5, 7) } };
}

// Textos por idioma. c = acordes, K = tonalidad, f = forma.
const T = {
  es: (c, K, f, S) => ({
    title: `Arpegios sobre el ii-V-I en ${K}: ${c.ii.n} → ${c.V.n} → ${c.I.n} | Forma ${f} (CAGED) | ${S.tempo}`,
    description: `Arpegios de ${c.ii.n}, ${c.V.n} y ${c.I.n} encadenados en la misma zona del mástil, con el ${c.I.n} en la Forma ${f} del sistema CAGED. ${S.intro.es}

El ii-V-I es la progresión más importante del jazz. Aquí la practicas sin saltar de posición: cada arpegio se toca en la forma más cercana a la anterior.

👀 Qué ves en pantalla
• Las notas del arpegio que suena, con su intervalo en pequeño y la tónica en rojo.
• En gris, las notas del arpegio que viene, para que veas el cambio antes de que llegue.
• Arriba a la derecha, la forma completa del siguiente arpegio${S.caps ? "; debajo, la escalera de tempo con los compases que faltan para el siguiente salto." : '.'}

🎸 Las notas
${c.ii.n} = ${c.ii.notas.join(' ')} · ${c.V.n} = ${c.V.notas.join(' ')} · ${c.I.n} = ${c.I.notas.join(' ')}
Consejo: la 7ª del ${c.ii.n} (${c.ii.notas[3]}) baja medio tono a la 3ª del ${c.V.n} (${c.V.notas[1]}), y la 7ª del ${c.V.n} (${c.V.notas[3]}) baja medio tono a la 3ª del ${c.I.n} (${c.I.notas[1]}). Si llegas a cada cambio por esas notas, la progresión suena sola.

${S.caps ? `⏱️ Tempos\n${S.caps.join('\n')}\n\n` : ''}🎯 Cómo practicarlo
1. ${S.caps ? "Empieza en el tempo en el que no te equivoques y quédate ahí hasta que salga limpio." : "Primero toca solo las tónicas de cada acorde; luego el arpegio entero."}
2. Busca el cambio por la nota más cercana del arpegio siguiente.
3. Cuando lo tengas en esta forma, pasa a la siguiente: las 5 formas juntas cubren todo el mástil.

📋 Todas las tonalidades y formas: ${LISTA_URL}

#guitarra #arpegios #jazz #iiVI #CAGED #ejerciciosdeguitarra` }),
  en: (c, K, f, S) => ({
    title: `ii-V-I Arpeggios in ${K}: ${c.ii.n} → ${c.V.n} → ${c.I.n} | ${f} Shape (CAGED) | ${S.tempo}`,
    description: `${c.ii.n}, ${c.V.n} and ${c.I.n} arpeggios linked in the same area of the neck, with ${c.I.n} in the ${f} Shape of the CAGED system. ${S.intro.en}

The ii-V-I is the most important progression in jazz. Here you practise it without jumping positions: each arpeggio is played in the shape closest to the previous one.

👀 What you see on screen
• The notes of the arpeggio being played, with their interval in small print and the root in red.
• In grey, the notes of the next arpeggio, so you see the change before it arrives.
• Top right, the full shape of the next arpeggio${S.caps ? "; below it, the tempo ladder with the bars left before the next jump." : '.'}

🎸 The notes
${c.ii.n} = ${c.ii.notas.join(' ')} · ${c.V.n} = ${c.V.notas.join(' ')} · ${c.I.n} = ${c.I.notas.join(' ')}
Tip: the 7th of ${c.ii.n} (${c.ii.notas[3]}) goes down a half step to the 3rd of ${c.V.n} (${c.V.notas[1]}), and the 7th of ${c.V.n} (${c.V.notas[3]}) goes down a half step to the 3rd of ${c.I.n} (${c.I.notas[1]}). Land on each change through those notes and the progression plays itself.

${S.caps ? `⏱️ Tempos\n${S.caps.join('\n')}\n\n` : ''}🎯 How to practise it
1. ${S.caps ? "Start at the tempo where you make no mistakes and stay there until it's clean." : "First play only the root of each chord; then the whole arpeggio."}
2. Look for the change through the nearest note of the next arpeggio.
3. Once you have it in this shape, move on to the next: the 5 shapes together cover the whole neck.

📋 Every key and shape: ${LISTA_URL}

#guitar #arpeggios #jazz #iiVI #CAGED #guitarexercises` }),
  pt: (c, K, f, S) => ({
    title: `Arpejos sobre o ii-V-I em ${K}: ${c.ii.n} → ${c.V.n} → ${c.I.n} | Forma ${f} (CAGED) | ${S.tempo}`,
    description: `Arpejos de ${c.ii.n}, ${c.V.n} e ${c.I.n} encadeados na mesma região do braço, com o ${c.I.n} na Forma ${f} do sistema CAGED. ${S.intro.pt}

O ii-V-I é a progressão mais importante do jazz. Aqui você a pratica sem mudar de posição: cada arpejo é tocado na forma mais próxima da anterior.

👀 O que você vê na tela
• As notas do arpejo que está soando, com o intervalo em pequeno e a tônica em vermelho.
• Em cinza, as notas do próximo arpejo, para você ver a mudança antes que ela chegue.
• No canto superior direito, a forma completa do próximo arpejo${S.caps ? "; embaixo, a escada de tempo com os compassos que faltam para o próximo salto." : '.'}

🎸 As notas
${c.ii.n} = ${c.ii.notas.join(' ')} · ${c.V.n} = ${c.V.notas.join(' ')} · ${c.I.n} = ${c.I.notas.join(' ')}
Dica: a 7ª do ${c.ii.n} (${c.ii.notas[3]}) desce meio tom para a 3ª do ${c.V.n} (${c.V.notas[1]}), e a 7ª do ${c.V.n} (${c.V.notas[3]}) desce meio tom para a 3ª do ${c.I.n} (${c.I.notas[1]}). Se você chegar a cada mudança por essas notas, a progressão soa sozinha.

${S.caps ? `⏱️ Tempos\n${S.caps.join('\n')}\n\n` : ''}🎯 Como praticar
1. ${S.caps ? "Comece no tempo em que você não erra e fique nele até sair limpo." : "Primeiro toque só as tônicas de cada acorde; depois o arpejo inteiro."}
2. Procure a mudança pela nota mais próxima do próximo arpejo.
3. Quando dominar esta forma, passe para a seguinte: as 5 formas juntas cobrem todo o braço.

📋 Todas as tonalidades e formas: ${LISTA_URL}

#guitarra #arpejos #jazz #iiVI #CAGED #exerciciosdeguitarra` }),
  fr: (c, K, f, S) => ({
    title: `Arpèges sur le ii-V-I en ${K} : ${c.ii.n} → ${c.V.n} → ${c.I.n} | Forme ${f} (CAGED) | ${S.tempo}`,
    description: `Arpèges de ${c.ii.n}, ${c.V.n} et ${c.I.n} enchaînés dans la même zone du manche, avec ${c.I.n} dans la Forme ${f} du système CAGED. ${S.intro.fr}

Le ii-V-I est la progression la plus importante du jazz. Ici, tu la travailles sans changer de position : chaque arpège se joue dans la forme la plus proche de la précédente.

👀 Ce que tu vois à l'écran
• Les notes de l'arpège joué, avec leur intervalle en petit et la fondamentale en rouge.
• En gris, les notes de l'arpège suivant, pour voir le changement avant qu'il arrive.
• En haut à droite, la forme complète de l'arpège suivant${S.caps ? " ; en dessous, l'escalier de tempo avec les mesures restantes avant le prochain palier." : '.'}

🎸 Les notes
${c.ii.n} = ${c.ii.notas.join(' ')} · ${c.V.n} = ${c.V.notas.join(' ')} · ${c.I.n} = ${c.I.notas.join(' ')}
Astuce : la 7e de ${c.ii.n} (${c.ii.notas[3]}) descend d'un demi-ton vers la 3ce de ${c.V.n} (${c.V.notas[1]}), et la 7e de ${c.V.n} (${c.V.notas[3]}) descend d'un demi-ton vers la 3ce de ${c.I.n} (${c.I.notas[1]}). Si tu arrives à chaque changement par ces notes, la progression sonne toute seule.

${S.caps ? `⏱️ Tempos\n${S.caps.join('\n')}\n\n` : ''}🎯 Comment le travailler
1. ${S.caps ? "Commence au tempo où tu ne fais pas d'erreur et restes-y jusqu'à ce que ce soit propre." : "Joue d'abord seulement la fondamentale de chaque accord ; puis l'arpège entier."}
2. Cherche le changement par la note la plus proche de l'arpège suivant.
3. Quand tu maîtrises cette forme, passe à la suivante : les 5 formes ensemble couvrent tout le manche.

📋 Toutes les tonalités et formes : ${LISTA_URL}

#guitare #arpeges #jazz #iiVI #CAGED #exercicesdeguitare` }),
  it: (c, K, f, S) => ({
    title: `Arpeggi sul ii-V-I in ${K}: ${c.ii.n} → ${c.V.n} → ${c.I.n} | Forma ${f} (CAGED) | ${S.tempo}`,
    description: `Arpeggi di ${c.ii.n}, ${c.V.n} e ${c.I.n} concatenati nella stessa zona della tastiera, con ${c.I.n} nella Forma ${f} del sistema CAGED. ${S.intro.it}

Il ii-V-I è la progressione più importante del jazz. Qui la eserciti senza cambiare posizione: ogni arpeggio si suona nella forma più vicina a quella precedente.

👀 Cosa vedi sullo schermo
• Le note dell'arpeggio che suona, con l'intervallo in piccolo e la tonica in rosso.
• In grigio, le note dell'arpeggio successivo, per vedere il cambio prima che arrivi.
• In alto a destra, la forma completa dell'arpeggio successivo${S.caps ? "; sotto, la scala del tempo con le battute che mancano al prossimo salto." : '.'}

🎸 Le note
${c.ii.n} = ${c.ii.notas.join(' ')} · ${c.V.n} = ${c.V.notas.join(' ')} · ${c.I.n} = ${c.I.notas.join(' ')}
Consiglio: la 7ª di ${c.ii.n} (${c.ii.notas[3]}) scende di un semitono alla 3ª di ${c.V.n} (${c.V.notas[1]}), e la 7ª di ${c.V.n} (${c.V.notas[3]}) scende di un semitono alla 3ª di ${c.I.n} (${c.I.notas[1]}). Se arrivi a ogni cambio con queste note, la progressione suona da sola.

${S.caps ? `⏱️ Tempi\n${S.caps.join('\n')}\n\n` : ''}🎯 Come esercitarti
1. ${S.caps ? "Comincia dal tempo in cui non sbagli e restaci finché non viene pulito." : "Prima suona solo la tonica di ogni accordo; poi l'arpeggio intero."}
2. Cerca il cambio attraverso la nota più vicina dell'arpeggio successivo.
3. Quando hai questa forma, passa alla successiva: le 5 forme insieme coprono tutta la tastiera.

📋 Tutte le tonalità e forme: ${LISTA_URL}

#chitarra #arpeggi #jazz #iiVI #CAGED #eserciziperchitarra` }),
  de: (c, K, f, S) => ({
    title: `Arpeggien über das ii-V-I in ${K}: ${c.ii.n} → ${c.V.n} → ${c.I.n} | ${f}-Form (CAGED) | ${S.tempo}`,
    description: `Arpeggien von ${c.ii.n}, ${c.V.n} und ${c.I.n}, verbunden im selben Bereich des Griffbretts, mit ${c.I.n} in der ${f}-Form des CAGED-Systems. ${S.intro.de}

Das ii-V-I ist die wichtigste Akkordfolge im Jazz. Hier übst du sie ohne Lagenwechsel: Jedes Arpeggio wird in der Form gespielt, die der vorherigen am nächsten liegt.

👀 Was du auf dem Bildschirm siehst
• Die Töne des klingenden Arpeggios, mit ihrem Intervall klein daneben und dem Grundton in Rot.
• In Grau die Töne des nächsten Arpeggios, damit du den Wechsel siehst, bevor er kommt.
• Oben rechts die vollständige Form des nächsten Arpeggios${S.caps ? "; darunter die Tempotreppe mit den Takten bis zum nächsten Sprung." : '.'}

🎸 Die Töne
${c.ii.n} = ${c.ii.notas.join(' ')} · ${c.V.n} = ${c.V.notas.join(' ')} · ${c.I.n} = ${c.I.notas.join(' ')}
Tipp: Die 7 von ${c.ii.n} (${c.ii.notas[3]}) geht einen Halbton abwärts zur Terz von ${c.V.n} (${c.V.notas[1]}), und die 7 von ${c.V.n} (${c.V.notas[3]}) geht einen Halbton abwärts zur Terz von ${c.I.n} (${c.I.notas[1]}). Wenn du jeden Wechsel über diese Töne erreichst, spielt sich die Akkordfolge fast von selbst.

${S.caps ? `⏱️ Tempi\n${S.caps.join('\n')}\n\n` : ''}🎯 So übst du es
1. ${S.caps ? "Fang bei dem Tempo an, in dem du keine Fehler machst, und bleib dort, bis es sauber klingt." : "Spiel zuerst nur den Grundton jedes Akkords, dann das ganze Arpeggio."}
2. Such den Wechsel über den nächstgelegenen Ton des folgenden Arpeggios.
3. Wenn du diese Form kannst, geh zur nächsten: Die 5 Formen zusammen decken das ganze Griffbrett ab.

📋 Alle Tonarten und Formen: ${LISTA_URL}

#gitarre #arpeggien #jazz #iiVI #CAGED #gitarrenübungen` }),
};

// 11-15 (Alberto): "ok, una tonalidad al día" → generar con --desde 2026-11-16 --cada 1 (C ya publicado; G 11-17 … F 11-27);
// lo que sustituye a lo antiguo se saca rápido. El valor por defecto sigue siendo el semanal de abajo.
// Calendario (Alberto 11-12): una tonalidad por semana (--cada 7), las 5 formas el mismo día a las 17:00 de España
// (16:00 UTC en invierno), feed solo en la Forma C; empieza en C el 11-12.
const desde = a.desde || null, hora = a.hora || '16:00', cada = Number(a.cada || 7);
function entrada(serie, k, f, dia) {
  const S = { ...SERIES[serie], caps: serie === 'progresivo' ? CAPS : null };
  const K = k.replace(/s$/, '#'), c = acordes(K), es = T.es(c, K, f, S);
  const localizations = {}; for (const l of IDIOMAS) localizations[l] = T[l](c, K, f, S);
  const stem = S.stem(k, f);
  let publishAtUTC = null;
  if (desde) { const d = new Date(`${desde}T${hora}:00Z`); d.setUTCDate(d.getUTCDate() + dia * cada); publishAtUTC = d.toISOString(); }
  const tags = ['guitarra', 'arpegios', 'ii-V-I', 'ii V I', 'jazz', 'arpegios de 7ª', `${c.ii.n} ${c.V.n} ${c.I.n}`, `arpegio de ${c.ii.n}`, `arpegio de ${c.V.n}`,
    `arpegio de ${c.I.n}`, 'cambio de acordes', 'CAGED', `forma ${f}`, 'notas guía', 'improvisación', 'guitarra jazz', 'ejercicios de guitarra',
    'backing track', serie === 'progresivo' ? 'tempo progresivo' : '80 bpm', 'jazz guitar', 'ii V I arpeggios'];
  // Feed: uno por semana (Alberto 11-12) → solo el progresivo Forma C de cada tonalidad.
  return { serie, stem, file: path.join(HOME, 'Downloads', S.dir, 'videos', stem + '.mp4'), thumb: path.join(HOME, 'guitar-visualizer-assets', 'miniaturas-ii-V-I', S.thumbs, stem + '.jpg'),
    title: es.title, description: es.description, tags, localizations, listas: [LISTA, `Ejercicios en ${K} mayor`], publishAtUTC, feed: serie === 'progresivo' && f === 'C' };
}

const plan = [];
ORDEN.forEach((k, dia) => ['progresivo', 'fijo'].forEach((serie) => FORMAS.forEach((f) => plan.push(entrada(serie, k, f, dia)))));
let mal = 0;
for (const p of plan) {
  for (const t of [p.title, ...Object.values(p.localizations).map((x) => x.title)]) if (t.length > 100) { console.error('título largo', t.length, t); mal++; }
  for (const [l, x] of Object.entries({ es: p, ...p.localizations })) if (x.description.length > 5000) { console.error('descripción larga', l, p.stem); mal++; }
  if (p.tags.join(',').length > 500) { console.error('etiquetas largas', p.stem); mal++; }
}
if (a.print) { const p = plan.find((x) => x.stem.includes(a.print)); if (!p) { console.log('no está'); process.exit(0); }
  const x = a.lang ? p.localizations[a.lang] : p; console.log(`${x.title} (${x.title.length})\n${p.publishAtUTC} feed:${p.feed} listas:${p.listas.join(' + ')}\n\n${x.description}\n\n${p.tags.join(', ')}`); process.exit(0); }
fs.writeFileSync(a.out || path.join(__dirname, '.catalog-iiVI-plan.json'), JSON.stringify(plan, null, 1));
console.log(`${plan.length} vídeos en el plan${mal ? `, ${mal} avisos` : ''}${desde ? '' : ' (sin fechas: falta --desde)'}`);
