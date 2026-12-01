#!/usr/bin/env node
/*
 * Plan de catalogación de las 48 "Practica las triadas <calidad> por cuartas | Cuerdas N-N-N | <inversión>"
 * (triadas-cuartas-v2, aprobadas por Alberto el 11-06; subidas el 11-18 en _SUBIR_BanetMasa_1118_69).
 * Completan la lista "Triadas por cuartas y quintas" (decisión 11-04: igual que las 48 por quintas).
 *
 * Textos: los de la serie por QUINTAS (descripciones de 2025, leídas del inventario del canal) pasados a cuartas y
 * corregidos donde la serie vieja fallaba: allí los menores decían "inversiones de la tríada mayor" y todos decían
 * "posición fundamental" aunque el vídeo fuera de una inversión. Texto nuevo → "triada" sin tilde.
 * Idiomas: es + en/pt/fr/it/de (feedback 11-03/11-04: todo vídeo nuevo los lleva).
 *
 * NO llama a la API: deja el plan para catalog-plan-api.js (título, descripción, idiomas, etiquetas, lista, fecha,
 * miniatura y casilla del feed). Calendario: una calidad al día (12 vídeos), mayores → menores → disminuidas →
 * aumentadas, a --hora; feed solo en el primero de cada día (cuerdas 3-2-1, posición fundamental).
 *
 * Uso: node scripts/catalog-triadas-cuartas.js --inicio 2026-12-01 [--hora 17:00] [--out plan.json] [--print <fichero>]
 */
const fs = require('fs');
const path = require('path');
const os = require('os');

const a = {};
for (let i = 2; i < process.argv.length; i++) { const k = process.argv[i]; if (k.startsWith('--')) { const n = process.argv[i + 1]; if (n === undefined || n.startsWith('--')) a[k.slice(2)] = true; else { a[k.slice(2)] = n; i++; } } }
if (!a.inicio && !a.print) { console.error('Falta --inicio AAAA-MM-DD'); process.exit(1); }
const HORA = a.hora || '17:00';
const BASE = path.join(os.homedir(), 'guitar-visualizer-assets/triadas-cuartas-v2');
const LISTA = 'Triadas por cuartas y quintas';   // PLtLRU6jwtF92lJDc7X2WmqB945KyhGbY9

const CAL = {
  Mayores: { es: 'mayor', esPl: 'mayores', en: 'major', pt: 'maior', ptPl: 'maiores', fr: 'majeure', frPl: 'majeures', it: 'maggiore', itPl: 'maggiori', de: 'Dur' },
  Menores: { es: 'menor', esPl: 'menores', en: 'minor', pt: 'menor', ptPl: 'menores', fr: 'mineure', frPl: 'mineures', it: 'minore', itPl: 'minori', de: 'Moll' },
  Disminuidas: { es: 'disminuida', esPl: 'disminuidas', en: 'diminished', pt: 'diminuta', ptPl: 'diminutas', fr: 'diminuée', frPl: 'diminuées', it: 'diminuita', itPl: 'diminuite', de: 'verminderte' },
  Aumentadas: { es: 'aumentada', esPl: 'aumentadas', en: 'augmented', pt: 'aumentada', ptPl: 'aumentadas', fr: 'augmentée', frPl: 'augmentées', it: 'aumentata', itPl: 'aumentate', de: 'übermäßige' },
};
const INV = {
  Fundamental: { es: 'Posición fundamental', esFrase: 'en posición fundamental (la fundamental en el bajo)', en: 'Root position', enFrase: 'in root position (root in the bass)',
    pt: 'Posição fundamental', ptFrase: 'em posição fundamental (a fundamental no baixo)', fr: 'État fondamental', frFrase: 'à l’état fondamental (la fondamentale à la basse)',
    it: 'Posizione fondamentale', itFrase: 'in posizione fondamentale (la fondamentale al basso)', frArt: 'L’état fondamental', itArt: 'La posizione fondamentale', deArt: 'Die Grundstellung', de: 'Grundstellung', deFrase: 'in Grundstellung (Grundton im Bass)' },
  Inversion1: { es: 'Primera inversión', esFrase: 'en primera inversión (la tercera en el bajo)', en: 'First inversion', enFrase: 'in first inversion (3rd in the bass)',
    pt: 'Primeira inversão', ptFrase: 'na primeira inversão (a terça no baixo)', fr: 'Premier renversement', frFrase: 'au premier renversement (la tierce à la basse)',
    it: 'Primo rivolto', itFrase: 'in primo rivolto (la terza al basso)', frArt: 'Le premier renversement', itArt: 'Il primo rivolto', deArt: 'Die erste Umkehrung', de: 'Erste Umkehrung', deFrase: 'in der ersten Umkehrung (Terz im Bass)' },
  Inversion2: { es: 'Segunda inversión', esFrase: 'en segunda inversión (la quinta en el bajo)', en: 'Second inversion', enFrase: 'in second inversion (5th in the bass)',
    pt: 'Segunda inversão', ptFrase: 'na segunda inversão (a quinta no baixo)', fr: 'Deuxième renversement', frFrase: 'au deuxième renversement (la quinte à la basse)',
    it: 'Secondo rivolto', itFrase: 'in secondo rivolto (la quinta al basso)', frArt: 'Le deuxième renversement', itArt: 'Il secondo rivolto', deArt: 'Die zweite Umkehrung', de: 'Zweite Umkehrung', deFrase: 'in der zweiten Umkehrung (Quinte im Bass)' },
};
const ORDEN_C = ['Mayores', 'Menores', 'Disminuidas', 'Aumentadas'];
const CUERDAS = ['321', '432', '543', '654'];
const INVS = ['Fundamental', 'Inversion1', 'Inversion2'];
const cuerdasTxt = (c) => c.split('').join('-');

// Párrafo propio de dim/aug (como en la serie de quintas).
const ESPECIAL = {
  Disminuidas: {
    es: '💡 La triada disminuida\n\nLa triada disminuida tiene una sonoridad muy característica: fundamental, tercera menor y quinta disminuida. Su estructura interválica es especialmente útil para estudiar el mástil, porque te obliga a trabajar la relación entre las notas y no solo a memorizar un dibujo.',
    en: '💡 The diminished triad\n\nThe diminished triad has a very distinctive sound: root, minor 3rd and diminished 5th. Its interval structure is especially useful for learning the neck, because it makes you work on the relationship between the notes, not just memorise a shape.',
    pt: '💡 A tríade diminuta\n\nA tríade diminuta tem uma sonoridade muito característica: fundamental, terça menor e quinta diminuta. A sua estrutura intervalar é especialmente útil para estudar o braço, porque te obriga a trabalhar a relação entre as notas e não apenas a memorizar um desenho.',
    fr: '💡 La triade diminuée\n\nLa triade diminuée a une sonorité très caractéristique : fondamentale, tierce mineure et quinte diminuée. Sa structure d’intervalles est particulièrement utile pour étudier le manche, car elle t’oblige à travailler la relation entre les notes et pas seulement à mémoriser un dessin.',
    it: '💡 La triade diminuita\n\nLa triade diminuita ha un suono molto caratteristico: fondamentale, terza minore e quinta diminuita. La sua struttura di intervalli è particolarmente utile per studiare la tastiera, perché ti obbliga a lavorare sul rapporto tra le note e non solo a memorizzare una forma.',
    de: '💡 Der verminderte Dreiklang\n\nDer verminderte Dreiklang hat einen sehr eigenen Klang: Grundton, kleine Terz und verminderte Quinte. Seine Intervallstruktur ist besonders nützlich, um das Griffbrett zu lernen, weil sie dich zwingt, mit den Beziehungen zwischen den Tönen zu arbeiten und nicht nur eine Form auswendig zu lernen.',
  },
  Aumentadas: {
    es: '💡 La triada aumentada\n\nLa triada aumentada tiene una sonoridad muy característica: fundamental, tercera mayor y quinta aumentada. Su estructura simétrica (dos terceras mayores seguidas) te obliga a pensar en las relaciones entre las notas y no únicamente en una posición concreta.',
    en: '💡 The augmented triad\n\nThe augmented triad has a very distinctive sound: root, major 3rd and augmented 5th. Its symmetrical structure (two major 3rds in a row) makes you think about the relationships between the notes, not just about one particular position.',
    pt: '💡 A tríade aumentada\n\nA tríade aumentada tem uma sonoridade muito característica: fundamental, terça maior e quinta aumentada. A sua estrutura simétrica (duas terças maiores seguidas) obriga-te a pensar nas relações entre as notas e não apenas numa posição concreta.',
    fr: '💡 La triade augmentée\n\nLa triade augmentée a une sonorité très caractéristique : fondamentale, tierce majeure et quinte augmentée. Sa structure symétrique (deux tierces majeures à la suite) t’oblige à penser aux relations entre les notes et pas seulement à une position précise.',
    it: '💡 La triade aumentata\n\nLa triade aumentata ha un suono molto caratteristico: fondamentale, terza maggiore e quinta aumentata. La sua struttura simmetrica (due terze maggiori di seguito) ti obbliga a pensare ai rapporti tra le note e non solo a una posizione precisa.',
    de: '💡 Der übermäßige Dreiklang\n\nDer übermäßige Dreiklang hat einen sehr eigenen Klang: Grundton, große Terz und übermäßige Quinte. Seine symmetrische Struktur (zwei große Terzen hintereinander) zwingt dich, an die Beziehungen zwischen den Tönen zu denken und nicht nur an eine bestimmte Lage.',
  },
};

function textos(cal, cuerdas, inv) {
  const C = CAL[cal], I = INV[inv], ct = cuerdasTxt(cuerdas), esp = ESPECIAL[cal] || {};
  const T = {};
  T.es = {
    title: `Practica las triadas ${C.esPl} por cuartas | Cuerdas ${ct} | ${I.es}`,
    description: `Las triadas son una de las herramientas más útiles para conocer el mástil, comprender los acordes y desarrollar una visión más clara de la armonía.

En este ejercicio trabajarás la triada ${C.es} en las cuerdas ${ct}, ${I.esFrase}, siguiendo el círculo de cuartas: C F Bb Eb Ab Db Gb B E A D G.

Mientras los acordes van cambiando, en pantalla verás la triada sobre el mástil. El objetivo es reconocer rápidamente la misma estructura en todas las tonalidades y moverte por el diapasón sin depender de una única posición.

🎯 ¿Qué vas a trabajar?

🎸 Visualización de las triadas ${C.esPl} a lo largo del mástil.
🎸 Las notas que forman cada acorde.
🎸 La ${I.es.toLowerCase()} de la triada ${C.es} en las cuerdas ${ct}.
🎸 Orientación y fluidez por el diapasón.
🎼 La relación entre los acordes a través del círculo de cuartas, el movimiento más habitual de la música (V → I).
🧠 Memoria visual, auditiva y muscular.
${esp.es ? '\n' + esp.es + '\n' : ''}
💡 Cómo practicar

Empieza a un tempo cómodo y concéntrate en localizar la triada de cada acorde. Lo importante es identificar sus notas y reconocer su estructura antes de tocarla.

Cuando el ejercicio te resulte sencillo, intenta:

✅ Decir mentalmente las tres notas de cada triada.
✅ Identificar la fundamental aunque estés tocando una inversión.
✅ Pensar en los intervalos, no solo en el dibujo.
✅ Anticipar el siguiente acorde antes de que llegue.
✅ Repetir el ejercicio sin mirar el diagrama.

El objetivo final no es memorizar posiciones, sino que las triadas formen parte de tu mapa mental del mástil.

📋 Todas las triadas por cuartas y por quintas: (enlace de la lista)

💬 ¿Qué te resulta más difícil: encontrar rápidamente la triada, reconocer sus notas o visualizarla en diferentes zonas del mástil? ¡Cuéntamelo en los comentarios!

#guitarra #triadas #circulodecuartas #ejerciciosdeguitarra`,
  };
  T.en = {
    title: `Practise ${C.en} triads in fourths | Strings ${ct} | ${I.en}`,
    description: `Triads are one of the most useful tools to learn the neck, understand chords and get a clearer view of harmony.

In this exercise you work on the ${C.en} triad on strings ${ct}, ${I.enFrase}, following the cycle of fourths: C F Bb Eb Ab Db Gb B E A D G.

As the chords change, you see the triad on the neck. The goal is to recognise the same structure quickly in every key and move around the fretboard without relying on a single position.

🎯 What you will work on

🎸 Seeing ${C.en} triads all over the neck.
🎸 The notes that make up each chord.
🎸 The ${I.en.toLowerCase()} of the ${C.en} triad on strings ${ct}.
🎸 Orientation and fluency on the fretboard.
🎼 How chords relate through the cycle of fourths, the most common movement in music (V → I).
🧠 Visual, aural and muscle memory.
${esp.en ? '\n' + esp.en + '\n' : ''}
💡 How to practise

Start at a comfortable tempo and focus on finding the triad of each chord. What matters is naming its notes and recognising its structure before you play it.

When it feels easy, try to:

✅ Say the three notes of each triad in your head.
✅ Find the root even when you play an inversion.
✅ Think of the intervals, not just the shape.
✅ Anticipate the next chord before it arrives.
✅ Play it again without looking at the diagram.

The final goal is not to memorise positions but to make triads part of your mental map of the neck.

📋 All the triads in fourths and fifths: (enlace de la lista)

💬 What is hardest for you: finding the triad quickly, knowing its notes or seeing it in different areas of the neck? Tell me in the comments!

#guitar #triads #cycleoffourths #guitarexercises`,
  };
  T.pt = {
    title: `Pratica as tríades ${C.ptPl} por quartas | Cordas ${ct} | ${I.pt}`,
    description: `As tríades são uma das ferramentas mais úteis para conhecer o braço da guitarra, compreender os acordes e ter uma visão mais clara da harmonia.

Neste exercício trabalhas a tríade ${C.pt} nas cordas ${ct}, ${I.ptFrase}, seguindo o ciclo de quartas: C F Bb Eb Ab Db Gb B E A D G.

Enquanto os acordes mudam, vês a tríade no braço. O objetivo é reconhecer rapidamente a mesma estrutura em todas as tonalidades e mover-te pelo braço sem depender de uma única posição.

🎯 O que vais trabalhar

🎸 Visualizar as tríades ${C.ptPl} ao longo do braço.
🎸 As notas que formam cada acorde.
🎸 A ${I.pt.toLowerCase()} da tríade ${C.pt} nas cordas ${ct}.
🎸 Orientação e fluidez no braço.
🎼 A relação entre os acordes através do ciclo de quartas, o movimento mais habitual da música (V → I).
🧠 Memória visual, auditiva e muscular.
${esp.pt ? '\n' + esp.pt + '\n' : ''}
💡 Como praticar

Começa num andamento confortável e concentra-te em encontrar a tríade de cada acorde. O importante é identificar as suas notas e reconhecer a sua estrutura antes de a tocar.

Quando for fácil, tenta:

✅ Dizer mentalmente as três notas de cada tríade.
✅ Identificar a fundamental mesmo numa inversão.
✅ Pensar nos intervalos, não só no desenho.
✅ Antecipar o acorde seguinte antes de ele chegar.
✅ Repetir o exercício sem olhar para o diagrama.

O objetivo final não é memorizar posições, mas que as tríades façam parte do teu mapa mental do braço.

📋 Todas as tríades por quartas e por quintas: (enlace de la lista)

💬 O que te custa mais: encontrar a tríade depressa, reconhecer as suas notas ou vê-la em diferentes zonas do braço? Conta-me nos comentários!

#guitarra #triades #ciclodequartas #exerciciosdeguitarra`,
  };
  T.fr = {
    title: `Travaille les triades ${C.frPl} par quartes | Cordes ${ct} | ${I.fr}`,
    description: `Les triades sont l’un des outils les plus utiles pour connaître le manche, comprendre les accords et avoir une vision plus claire de l’harmonie.

Dans cet exercice, tu travailles la triade ${C.fr} sur les cordes ${ct}, ${I.frFrase}, en suivant le cycle des quartes : C F Bb Eb Ab Db Gb B E A D G.

Pendant que les accords changent, tu vois la triade sur le manche. Le but est de reconnaître vite la même structure dans toutes les tonalités et de te déplacer sur le manche sans dépendre d’une seule position.

🎯 Ce que tu vas travailler

🎸 Visualiser les triades ${C.frPl} sur tout le manche.
🎸 Les notes qui forment chaque accord.
🎸 ${I.frArt} de la triade ${C.fr} sur les cordes ${ct}.
🎸 Repères et aisance sur le manche.
🎼 La relation entre les accords à travers le cycle des quartes, le mouvement le plus courant en musique (V → I).
🧠 Mémoire visuelle, auditive et musculaire.
${esp.fr ? '\n' + esp.fr + '\n' : ''}
💡 Comment travailler

Commence à un tempo confortable et concentre-toi pour trouver la triade de chaque accord. L’important est d’identifier ses notes et de reconnaître sa structure avant de la jouer.

Quand c’est facile, essaie de :

✅ Dire mentalement les trois notes de chaque triade.
✅ Repérer la fondamentale même sur un renversement.
✅ Penser aux intervalles, pas seulement au dessin.
✅ Anticiper l’accord suivant avant qu’il arrive.
✅ Rejouer l’exercice sans regarder le diagramme.

Le but final n’est pas de mémoriser des positions, mais que les triades fassent partie de ta carte mentale du manche.

📋 Toutes les triades par quartes et par quintes : (enlace de la lista)

💬 Qu’est-ce qui est le plus difficile pour toi : trouver vite la triade, reconnaître ses notes ou la voir dans différentes zones du manche ? Dis-le-moi en commentaire !

#guitare #triades #cycledesquartes #exercicesdeguitare`,
  };
  T.it = {
    title: `Esercitati con le triadi ${C.itPl} per quarte | Corde ${ct} | ${I.it}`,
    description: `Le triadi sono uno degli strumenti più utili per conoscere la tastiera, capire gli accordi e avere una visione più chiara dell’armonia.

In questo esercizio lavori sulla triade ${C.it} sulle corde ${ct}, ${I.itFrase}, seguendo il ciclo delle quarte: C F Bb Eb Ab Db Gb B E A D G.

Mentre gli accordi cambiano, vedi la triade sulla tastiera. L’obiettivo è riconoscere in fretta la stessa struttura in tutte le tonalità e muoverti sulla tastiera senza dipendere da un’unica posizione.

🎯 Su cosa lavorerai

🎸 Visualizzare le triadi ${C.itPl} su tutta la tastiera.
🎸 Le note che formano ogni accordo.
🎸 ${I.itArt} della triade ${C.it} sulle corde ${ct}.
🎸 Orientamento e scioltezza sulla tastiera.
🎼 Il rapporto tra gli accordi attraverso il ciclo delle quarte, il movimento più comune della musica (V → I).
🧠 Memoria visiva, uditiva e muscolare.
${esp.it ? '\n' + esp.it + '\n' : ''}
💡 Come esercitarti

Inizia a un tempo comodo e concentrati sul trovare la triade di ogni accordo. L’importante è riconoscere le sue note e la sua struttura prima di suonarla.

Quando ti riesce facile, prova a:

✅ Dire mentalmente le tre note di ogni triade.
✅ Individuare la fondamentale anche in un rivolto.
✅ Pensare agli intervalli, non solo alla forma.
✅ Anticipare l’accordo successivo prima che arrivi.
✅ Ripetere l’esercizio senza guardare il diagramma.

L’obiettivo finale non è memorizzare posizioni, ma fare delle triadi parte della tua mappa mentale della tastiera.

📋 Tutte le triadi per quarte e per quinte: (enlace de la lista)

💬 Cosa ti riesce più difficile: trovare in fretta la triade, riconoscere le sue note o vederla in diverse zone della tastiera? Raccontamelo nei commenti!

#chitarra #triadi #ciclodellequarte #eserciziperchitarra`,
  };
  const deCal = cal === 'Mayores' || cal === 'Menores' ? `${C.de}-Dreiklänge` : `${C.de} Dreiklänge`;
  const deCalMay = deCal[0].toUpperCase() + deCal.slice(1);
  const deSing = cal === 'Mayores' || cal === 'Menores' ? `dem ${C.de}-Dreiklang` : `dem ${C.de.replace(/e$/, 'en')} Dreiklang`;
  T.de = {
    title: `Übe ${deCal} in Quarten | Saiten ${ct} | ${I.de}`,
    description: `Dreiklänge gehören zu den nützlichsten Werkzeugen, um das Griffbrett kennenzulernen, Akkorde zu verstehen und einen klareren Blick auf die Harmonik zu bekommen.

In dieser Übung arbeitest du an ${deSing} auf den Saiten ${ct}, ${I.deFrase}, im Quartenzirkel: C F Bb Eb Ab Db Gb B E A D G.

Während die Akkorde wechseln, siehst du den Dreiklang auf dem Griffbrett. Ziel ist es, dieselbe Struktur in allen Tonarten schnell zu erkennen und dich auf dem Griffbrett zu bewegen, ohne von einer einzigen Lage abzuhängen.

🎯 Woran du arbeitest

🎸 ${deCalMay} auf dem ganzen Griffbrett sehen.
🎸 Die Töne jedes Akkords.
🎸 ${I.deArt} auf den Saiten ${ct}.
🎸 Orientierung und Sicherheit auf dem Griffbrett.
🎼 Die Beziehung der Akkorde im Quartenzirkel, der häufigsten Bewegung der Musik (V → I).
🧠 Visuelles, auditives und motorisches Gedächtnis.
${esp.de ? '\n' + esp.de + '\n' : ''}
💡 So übst du

Beginne in einem bequemen Tempo und konzentriere dich darauf, den Dreiklang jedes Akkords zu finden. Wichtig ist, seine Töne und seine Struktur zu erkennen, bevor du ihn spielst.

Wenn es leicht geht, versuche:

✅ Die drei Töne jedes Dreiklangs im Kopf zu sagen.
✅ Den Grundton auch in einer Umkehrung zu finden.
✅ In Intervallen zu denken, nicht nur in Formen.
✅ Den nächsten Akkord vorwegzunehmen.
✅ Die Übung ohne Blick auf das Diagramm zu wiederholen.

Das Ziel ist nicht, Lagen auswendig zu lernen, sondern dass Dreiklänge Teil deiner inneren Landkarte des Griffbretts werden.

📋 Alle Dreiklänge in Quarten und Quinten: (enlace de la lista)

💬 Was fällt dir am schwersten: den Dreiklang schnell finden, seine Töne erkennen oder ihn in verschiedenen Bereichen des Griffbretts sehen? Schreib es mir in die Kommentare!

#gitarre #dreiklaenge #quartenzirkel #gitarrenuebungen`,
  };
  return T;
}

const subida = JSON.parse(fs.readFileSync(path.join(BASE, 'plan-subida.json'), 'utf8'));
const plan = [];
ORDEN_C.forEach((cal, dia) => {
  for (const cu of CUERDAS) for (const inv of INVS) {
    const fichero = `Triadas${cal}PorCuartas_Cuerdas${cu}_${inv}.mp4`;
    const s = subida.find((x) => x.fichero === fichero);
    if (!s) throw new Error('no está en plan-subida: ' + fichero);
    const T = textos(cal, cu, inv);
    if (T.es.title !== s.titulo) throw new Error(`título distinto del aprobado:\n${T.es.title}\n${s.titulo}`);
    const fecha = a.inicio ? new Date(`${a.inicio}T${HORA}:00Z`) : new Date(0);
    fecha.setUTCDate(fecha.getUTCDate() + dia);
    const C = CAL[cal];
    plan.push({
      stem: fichero.replace(/\.mp4$/, ''), file: fichero, thumb: s.miniatura,
      title: T.es.title, description: T.es.description,
      localizations: Object.fromEntries(['en', 'pt', 'fr', 'it', 'de'].map((l) => [l, T[l]])),
      tags: ['guitarra', 'triadas', `triadas ${C.esPl}`, `triada ${C.es}`, 'triadas por cuartas', 'círculo de cuartas', 'ciclo de cuartas',
        `cuerdas ${cuerdasTxt(cu)}`, INV[inv].es.toLowerCase(), 'inversiones', 'mástil', 'ejercicios de guitarra', 'armonía',
        'guitar triads', `${C.en} triads`, 'cycle of fourths', 'triad inversions'],
      listas: [LISTA],
      publishAtUTC: fecha.toISOString(),
      feed: cu === '321' && inv === 'Fundamental',
    });
  }
});
for (const e of plan) {
  for (const [l, x] of [['es', e], ...Object.entries(e.localizations)]) {
    if (x.title.length > 100) console.error('título largo', l, x.title);
    if (x.description.length > 5000) console.error('descripción larga', l, e.stem);
  }
  if (e.tags.join(',').length > 480) console.error('etiquetas largas', e.stem);
  if (!fs.existsSync(e.thumb)) console.error('falta miniatura', e.thumb);
}
if (a.print) { const e = plan.find((x) => x.stem.includes(a.print)); console.log(e ? JSON.stringify(e, null, 1) : 'no está'); process.exit(0); }
const out = path.resolve(a.out || path.join(__dirname, '.catalog-triadas-cuartas-plan.json'));
fs.writeFileSync(out, JSON.stringify(plan, null, 1));
console.log(`${plan.length} vídeos → ${out}\n  ${plan[0].publishAtUTC} → ${plan[plan.length - 1].publishAtUTC}; feed en ${plan.filter((e) => e.feed).length}`);
