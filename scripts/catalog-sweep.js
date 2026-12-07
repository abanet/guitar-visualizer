#!/usr/bin/env node
/*
 * Plan de catálogo de los estudios de SWEEP PICKING (12-05, Alberto: "necesitan catalogarse lo antes posible… En la
 * descripción hay que hablar sobre la técnica a utilizar (en general)… una lista de ejercicios sobre sweep picking").
 * Dos vídeos progresivos (scripts/_proto-sweep-data.js, ~/guitar-visualizer-assets/tecnica/sweep/final):
 *   Sweep01_arpegio_AmGFE_50-100bpm      arpegio completo de 6ª a 1ª con tapping (PDF "1 Sweep")
 *   Sweep02_medio_arpegio_AmGFE_60-120bpm medio arpegio en 3 cuerdas con pull-off (PDF "1 Sweep medio arpegio")
 * Capítulos por tempo calculados como el motor: 8 pulsos de entrada + 48 por vuelta (12 compases).
 * 6 idiomas (es + en/pt/fr/it/de), lista 'Sweep picking', miniaturas en tecnica/miniaturas.
 *
 * Uso: node scripts/catalog-sweep.js [--desde 2026-12-06] [--hora 17:30]   → ~/guitar-visualizer-assets/listas/plan-sweep.json
 * Catalogar: node scripts/catalog-plan-api.js --plan ~/guitar-visualizer-assets/listas/plan-sweep.json
 */
const fs = require('fs'), path = require('path'), os = require('os');
const a = {}; process.argv.slice(2).forEach((x, i, v) => { if (x.startsWith('--')) a[x.slice(2)] = v[i + 1]; });
const DESDE = a.desde || '2026-12-06', HORA = a.hora || '17:30';
const MIN = path.join(os.homedir(), 'guitar-visualizer-assets/tecnica/miniaturas');
const LISTA = 'Sweep picking';

const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const capitulos = (tempos, finTocado, respiro) => { let t = 8 * 60 / tempos[0]; const out = tempos.map((b, i) => { const r = [i ? t : 0, b]; t += 48 * 60 / b; return r; });
  return { tempos: out, final: finTocado - respiro * 60 / tempos[tempos.length - 1] }; };
const rango = (x, y) => [...Array((y - x) / 5 + 1)].map((_, i) => x + 5 * i);

// Autor del ejercicio (12-05, Alberto: "estos ejercicios me los ha recomendado Justo Figueroa, quiero empezar a colaborar
// con guitarristas que me envíen ejercicios… nombrarle en la descripción y referenciarle… con estilo"): su nombre en el
// título (en lugar de "Técnica") y un bloque de agradecimiento con su canal ARRIBA de la descripción (lo que se ve sin
// desplegar; la @mención le notifica). Los ejercicios van en la lista de su técnica, no en una lista de invitados.
const JUSTO = { nombre: 'Justo Figueroa', canal: 'https://www.youtube.com/@jfyuress', arroba: '@jfyuress' };
const VIDEOS = [
  { stem: 'Sweep01_arpegio_AmGFE_50-100bpm', tempos: rango(50, 100), fin: 452.412, tapping: true, autor: JUSTO },
  { stem: 'Sweep02_medio_arpegio_AmGFE_60-120bpm', tempos: rango(60, 120), fin: 443.503, tapping: false, autor: JUSTO },
];

const seccion = (v, tecnica, pref) => v.autor ? `${pref} ${v.autor.nombre}` : tecnica;
// ---- Textos por idioma ----
const T = {
  es: {
    credito: a => `🎸 Ejercicio de ${a.nombre}\nEste estudio me lo ha enviado ${a.nombre} (${a.arroba}), guitarrista y profesor. Si te gusta, pásate por su canal y suscríbete: ${a.canal}\n¡Gracias, Justo!`,
    titulo: v => v.tapping ? `Sweep picking con tapping: arpegios de Am, G, F y E | ${seccion(v, 'Técnica', 'Ejercicio de')} | ${v.r} bpm` : `Sweep picking de medio arpegio en 3 cuerdas: Am, G, F y E | ${seccion(v, 'Técnica', 'Ejercicio de')} | ${v.r} bpm`,
    intro: v => v.tapping
      ? `Estudio de sweep picking (barrido) sobre la cadencia andaluza Am – G – F – E, en tresillos. Cada arpegio sube barriendo de la 6ª a la 1ª cuerda, hace tapping en la 1ª y vuelve con dos pull-offs; el compás siguiente baja tres notas y cierra con notas largas con vibrato. Acaba en E con bends de un tono.`
      : `Estudio de sweep picking (barrido) de medio arpegio, en las tres cuerdas agudas, sobre la cadencia andaluza Am – G – F – E, en tresillos. Cada grupo empieza arriba con un pull-off en la 1ª cuerda, baja barriendo por la 2ª y la 3ª y vuelve a subir. Es la mejor puerta de entrada al sweep: tres cuerdas, dos barridos por tresillo doble.`,
    tempo: v => `La base empieza a ${v.tempos[0]} bpm y sube 5 en cada vuelta hasta ${v.tempos[v.tempos.length - 1]}, sin parar: un aviso junto al metrónomo te dice cuándo cambia. Quédate en el último tempo en que todo suena limpio.`,
    tecnica: `🎸 La técnica: qué es el sweep picking
El sweep picking (barrido) consiste en tocar notas en cuerdas consecutivas con un único movimiento de púa, que "cae" de una cuerda a la siguiente, en vez de alternar abajo-arriba. Así, un arpegio que sube por las cuerdas se toca todo hacia abajo, y uno que baja, todo hacia arriba.
La dificultad no está en la púa, sino en que las notas suenen separadas: la mano izquierda tiene que pisar cada nota justo antes de que llegue la púa y levantarla en cuanto pasa a la cuerda siguiente. Si no, el arpegio suena como un acorde rasgueado.`,
    consejosT: '🎯 Consejos',
    consejos: v => [
      'Un solo gesto: la púa se apoya en la cuerda siguiente al atravesar cada una, como si bajaras una escalera. No son golpes separados.',
      'Empieza lento y separado: a poca velocidad el sweep es casi "a cámara lenta", pero cada nota tiene que oírse sola.',
      'Mano izquierda: levanta (sin despegar del todo) el dedo de la nota anterior en cuanto suena la siguiente. Cuando dos notas seguidas caen en el mismo traste, haz rodar la yema en vez de cejilla.',
      'Sincroniza las manos: el dedo pisa un instante antes de que llegue la púa, nunca a la vez.',
      'Apaga lo que no suena: la palma derecha sobre las cuerdas graves y los dedos que sobran de la izquierda sobre las agudas.',
      'Muñeca y antebrazo sueltos: el barrido sale del brazo, sin apretar la púa.',
      'El mismo volumen en todas las notas, también en las ligadas: ni acentos ni huecos.',
      ...(v.tapping ? ['Tapping: golpe firme con un dedo de la mano derecha (medio o índice) y tirón hacia abajo al soltar, para que suene como la nota con púa.']
        : ['El pull-off de arriba, tirando un poco hacia abajo: tiene que sonar tan fuerte como la nota con púa.']),
      'Si notas tensión, para y baja el tempo: no es una prueba de velocidad.'],
    capT: '⏱️ Elige tu tempo', capBpm: 'bpm', capFin: 'Final',
    uso: `🔁 Cómo usarlo
1. Con el vídeo entero descubres tu tempo: el último en el que todo suena limpio y sin tensión.
2. Practica cada día desde ese capítulo y, cuando te salga limpio, empieza en el siguiente.
3. ¿Quieres trabajarlo con otras bases a tu tempo exacto? En TodoRitmos tienes ritmos fijos y progresivos: https://www.youtube.com/@TodoRitmos`,
    lista: '📚 Todos los ejercicios de sweep picking: (enlace de la lista)',
    tags: ['sweep picking', 'barrido', 'técnica de guitarra', 'arpegios', 'ejercicios de guitarra', 'guitarra eléctrica', 'cadencia andaluza', 'tresillos', 'metrónomo', 'progresivo'],
    hash: '#guitarra #sweeppicking #técnica #arpegios #ejerciciosdeguitarra',
  },
  en: {
    credito: a => `🎸 Exercise by ${a.nombre}\nThis study was sent to me by ${a.nombre} (${a.arroba}), guitarist and teacher. If you like it, visit his channel and subscribe: ${a.canal}\nThank you, Justo!`,
    titulo: v => v.tapping ? `Sweep Picking with Tapping: Am, G, F and E Arpeggios | ${seccion(v, 'Technique', 'Exercise by')} | ${v.r} bpm` : `Half-Arpeggio Sweep Picking on 3 Strings: Am, G, F and E | ${seccion(v, 'Technique', 'Exercise by')} | ${v.r} bpm`,
    intro: v => v.tapping
      ? `Sweep picking study over the Andalusian cadence Am – G – F – E, in triplets. Each arpeggio sweeps up from the 6th to the 1st string, taps on the 1st and comes back with two pull-offs; the next bar goes down three notes and ends with long notes with vibrato. It finishes on E with whole-step bends.`
      : `Half-arpeggio sweep picking study on the three high strings, over the Andalusian cadence Am – G – F – E, in triplets. Each group starts on top with a pull-off on the 1st string, sweeps down through the 2nd and 3rd and comes back up. The best way into sweep picking: three strings, two sweeps per double triplet.`,
    tempo: v => `The backing starts at ${v.tempos[0]} bpm and goes up 5 on every pass up to ${v.tempos[v.tempos.length - 1]}, without stopping: a sign next to the metronome tells you when it changes. Stay on the last tempo where everything sounds clean.`,
    tecnica: `🎸 The technique: what sweep picking is
Sweep picking means playing notes on consecutive strings with a single pick motion that "falls" from one string to the next, instead of alternating down-up. An arpeggio going up across the strings is played all downstrokes, and one coming back, all upstrokes.
The hard part isn't the pick but keeping the notes separate: the fretting hand has to press each note just before the pick arrives and release it as soon as it moves on. Otherwise the arpeggio sounds like a strummed chord.`,
    consejosT: '🎯 Tips',
    consejos: v => [
      'One single motion: the pick rests on the next string as it goes through each one, like walking down stairs. Not separate strokes.',
      'Start slow and separated: at low speed sweeping is almost "slow motion", but every note has to ring on its own.',
      'Fretting hand: lift (without fully leaving the string) the previous finger as soon as the next note sounds. When two notes in a row fall on the same fret, roll the fingertip instead of barring.',
      'Sync your hands: the finger frets an instant before the pick arrives, never at the same time.',
      'Mute what isn\'t ringing: right palm on the low strings, spare left-hand fingers on the high ones.',
      'Loose wrist and forearm: the sweep comes from the arm, without squeezing the pick.',
      'Same volume on every note, slurred ones too: no accents, no gaps.',
      ...(v.tapping ? ['Tapping: a firm strike with a picking-hand finger (middle or index) and a downward pull when releasing, so it sounds like a picked note.']
        : ['The pull-off on top, pulling slightly downwards: it has to sound as loud as the picked note.']),
      'If you feel tension, stop and lower the tempo: this isn\'t a speed test.'],
    capT: '⏱️ Choose your tempo', capBpm: 'bpm', capFin: 'Ending',
    uso: `🔁 How to use it
1. With the whole video you find your tempo: the last one where everything is clean and relaxed.
2. Practise every day from that chapter and, once it's clean, start on the next one.
3. Want to work on it with other backings at your exact tempo? TodoRitmos has fixed and progressive rhythms: https://www.youtube.com/@TodoRitmos`,
    lista: '📚 All the sweep picking exercises: (enlace de la lista)',
    hash: '#guitar #sweeppicking #technique #arpeggios #guitarexercises',
  },
  pt: {
    credito: a => `🎸 Exercício de ${a.nombre}\nEste estudo foi-me enviado por ${a.nombre} (${a.arroba}), guitarrista e professor. Se gostar, passe pelo canal dele e inscreva-se: ${a.canal}\nObrigado, Justo!`,
    titulo: v => v.tapping ? `Sweep picking com tapping: arpejos de Am, G, F e E | ${seccion(v, 'Técnica', 'Exercício de')} | ${v.r} bpm` : `Sweep picking de meio arpejo em 3 cordas: Am, G, F e E | ${seccion(v, 'Técnica', 'Exercício de')} | ${v.r} bpm`,
    intro: v => v.tapping
      ? `Estudo de sweep picking sobre a cadência andaluza Am – G – F – E, em tercinas. Cada arpejo sobe varrendo da 6ª à 1ª corda, faz tapping na 1ª e volta com dois pull-offs; o compasso seguinte desce três notas e fecha com notas longas com vibrato. Termina em E com bends de um tom.`
      : `Estudo de sweep picking de meio arpejo nas três cordas agudas, sobre a cadência andaluza Am – G – F – E, em tercinas. Cada grupo começa em cima com um pull-off na 1ª corda, desce varrendo pela 2ª e 3ª e volta a subir. A melhor porta de entrada ao sweep: três cordas, dois varridos por tercina dupla.`,
    tempo: v => `A base começa em ${v.tempos[0]} bpm e sobe 5 a cada volta até ${v.tempos[v.tempos.length - 1]}, sem parar: um aviso ao lado do metrônomo indica quando muda. Fique no último andamento em que tudo soa limpo.`,
    tecnica: `🎸 A técnica: o que é sweep picking
Sweep picking (varrido) é tocar notas em cordas consecutivas com um único movimento de palheta, que "cai" de uma corda para a seguinte, em vez de alternar para baixo e para cima. Um arpejo que sobe pelas cordas é tocado todo para baixo, e um que desce, todo para cima.
A dificuldade não está na palheta, mas em fazer as notas soarem separadas: a mão esquerda tem de pressionar cada nota logo antes de a palheta chegar e soltá-la assim que passa à corda seguinte. Senão, o arpejo soa como um acorde rasgueado.`,
    consejosT: '🎯 Dicas',
    consejos: v => [
      'Um só gesto: a palheta apoia-se na corda seguinte ao atravessar cada uma, como descer uma escada. Não são golpes separados.',
      'Comece devagar e separado: em baixa velocidade o sweep é quase em câmera lenta, mas cada nota tem de soar sozinha.',
      'Mão esquerda: levante (sem soltar de todo) o dedo da nota anterior assim que soa a seguinte. Quando duas notas seguidas caem na mesma casa, role a ponta do dedo em vez de fazer pestana.',
      'Sincronize as mãos: o dedo pressiona um instante antes de a palheta chegar, nunca ao mesmo tempo.',
      'Abafe o que não soa: a palma direita nas cordas graves e os dedos livres da esquerda nas agudas.',
      'Pulso e antebraço soltos: o varrido sai do braço, sem apertar a palheta.',
      'O mesmo volume em todas as notas, também nas ligadas: sem acentos nem buracos.',
      ...(v.tapping ? ['Tapping: golpe firme com um dedo da mão direita (médio ou indicador) e puxão para baixo ao soltar, para soar como a nota palhetada.']
        : ['O pull-off de cima, puxando um pouco para baixo: tem de soar tão forte como a nota palhetada.']),
      'Se sentir tensão, pare e baixe o andamento: não é um teste de velocidade.'],
    capT: '⏱️ Escolha o seu andamento', capBpm: 'bpm', capFin: 'Final',
    uso: `🔁 Como usar
1. Com o vídeo inteiro você descobre o seu andamento: o último em que tudo soa limpo e sem tensão.
2. Pratique todos os dias a partir desse capítulo e, quando sair limpo, comece no seguinte.
3. Quer trabalhar com outras bases no seu andamento exato? No TodoRitmos há ritmos fixos e progressivos: https://www.youtube.com/@TodoRitmos`,
    lista: '📚 Todos os exercícios de sweep picking: (enlace de la lista)',
    hash: '#guitarra #sweeppicking #técnica #arpejos #exercíciosdeguitarra',
  },
  fr: {
    credito: a => `🎸 Exercice de ${a.nombre}\nCette étude m'a été envoyée par ${a.nombre} (${a.arroba}), guitariste et professeur. Si elle vous plaît, passez sur sa chaîne et abonnez-vous : ${a.canal}\nMerci, Justo !`,
    titulo: v => v.tapping ? `Sweep picking avec tapping : arpèges de Am, G, F et E | ${seccion(v, 'Technique', 'Exercice de')} | ${v.r} bpm` : `Sweep picking en demi-arpège sur 3 cordes : Am, G, F et E | ${seccion(v, 'Technique', 'Exercice de')} | ${v.r} bpm`,
    intro: v => v.tapping
      ? `Étude de sweep picking sur la cadence andalouse Am – G – F – E, en triolets. Chaque arpège monte en balayant de la 6e à la 1re corde, fait un tapping sur la 1re et revient avec deux pull-offs ; la mesure suivante descend trois notes et finit sur des notes longues avec vibrato. Fin sur E avec des bends d'un ton.`
      : `Étude de sweep picking en demi-arpège sur les trois cordes aiguës, sur la cadence andalouse Am – G – F – E, en triolets. Chaque groupe commence en haut par un pull-off sur la 1re corde, descend en balayant la 2e et la 3e puis remonte. La meilleure porte d'entrée vers le sweep : trois cordes, deux balayages par double triolet.`,
    tempo: v => `La base commence à ${v.tempos[0]} bpm et monte de 5 à chaque tour jusqu'à ${v.tempos[v.tempos.length - 1]}, sans s'arrêter : un signal à côté du métronome indique le changement. Restez sur le dernier tempo où tout sonne propre.`,
    tecnica: `🎸 La technique : qu'est-ce que le sweep picking
Le sweep picking (balayage) consiste à jouer des notes sur des cordes voisines avec un seul mouvement de médiator, qui « tombe » d'une corde à l'autre, au lieu d'alterner bas-haut. Un arpège qui monte sur les cordes se joue entièrement vers le bas, et un arpège qui redescend, entièrement vers le haut.
La difficulté n'est pas le médiator, mais de garder les notes séparées : la main gauche appuie chaque note juste avant l'arrivée du médiator et la relâche dès qu'il passe à la corde suivante. Sinon, l'arpège sonne comme un accord gratté.`,
    consejosT: '🎯 Conseils',
    consejos: v => [
      'Un seul geste : le médiator s\'appuie sur la corde suivante en traversant chacune, comme on descend un escalier. Pas de coups séparés.',
      'Commencez lentement et bien séparé : à faible vitesse, le sweep est presque au ralenti, mais chaque note doit sonner seule.',
      'Main gauche : relâchez (sans quitter complètement la corde) le doigt de la note précédente dès que la suivante sonne. Quand deux notes de suite tombent sur la même case, faites rouler la pulpe du doigt au lieu d\'un barré.',
      'Synchronisez les mains : le doigt appuie un instant avant le médiator, jamais en même temps.',
      'Étouffez ce qui ne joue pas : la paume droite sur les cordes graves, les doigts libres de la main gauche sur les aiguës.',
      'Poignet et avant-bras détendus : le balayage vient du bras, sans serrer le médiator.',
      'Le même volume sur toutes les notes, liées comprises : ni accents ni trous.',
      ...(v.tapping ? ['Tapping : frappe ferme avec un doigt de la main droite (majeur ou index) et tirez vers le bas en relâchant, pour sonner comme une note jouée au médiator.']
        : ['Le pull-off du haut, en tirant un peu vers le bas : il doit sonner aussi fort que la note au médiator.']),
      'Si vous sentez une tension, arrêtez et baissez le tempo : ce n\'est pas un test de vitesse.'],
    capT: '⏱️ Choisissez votre tempo', capBpm: 'bpm', capFin: 'Fin',
    uso: `🔁 Comment l'utiliser
1. Avec la vidéo entière, vous trouvez votre tempo : le dernier où tout est propre et détendu.
2. Travaillez chaque jour à partir de ce chapitre et, quand c'est propre, commencez au suivant.
3. Envie de le travailler sur d'autres bases à votre tempo exact ? TodoRitmos propose des rythmes fixes et progressifs : https://www.youtube.com/@TodoRitmos`,
    lista: '📚 Tous les exercices de sweep picking : (enlace de la lista)',
    hash: '#guitare #sweeppicking #technique #arpèges #exercicesdeguitare',
  },
  it: {
    credito: a => `🎸 Esercizio di ${a.nombre}\nQuesto studio me l'ha inviato ${a.nombre} (${a.arroba}), chitarrista e insegnante. Se ti piace, passa dal suo canale e iscriviti: ${a.canal}\nGrazie, Justo!`,
    titulo: v => v.tapping ? `Sweep picking con tapping: arpeggi di Am, G, F ed E | ${seccion(v, 'Tecnica', 'Esercizio di')} | ${v.r} bpm` : `Sweep picking a mezzo arpeggio su 3 corde: Am, G, F ed E | ${seccion(v, 'Tecnica', 'Esercizio di')} | ${v.r} bpm`,
    intro: v => v.tapping
      ? `Studio di sweep picking sulla cadenza andalusa Am – G – F – E, in terzine. Ogni arpeggio sale "spazzando" dalla 6ª alla 1ª corda, fa tapping sulla 1ª e torna con due pull-off; la battuta successiva scende di tre note e chiude con note lunghe con vibrato. Finisce su E con bending di un tono.`
      : `Studio di sweep picking a mezzo arpeggio sulle tre corde acute, sulla cadenza andalusa Am – G – F – E, in terzine. Ogni gruppo parte in alto con un pull-off sulla 1ª corda, scende spazzando sulla 2ª e la 3ª e risale. La porta d'ingresso migliore allo sweep: tre corde, due sweep per doppia terzina.`,
    tempo: v => `La base parte da ${v.tempos[0]} bpm e sale di 5 a ogni giro fino a ${v.tempos[v.tempos.length - 1]}, senza fermarsi: un avviso accanto al metronomo ti dice quando cambia. Resta sull'ultimo tempo in cui tutto suona pulito.`,
    tecnica: `🎸 La tecnica: cos'è lo sweep picking
Lo sweep picking consiste nel suonare note su corde vicine con un unico movimento del plettro, che "cade" da una corda alla successiva, invece di alternare giù-su. Un arpeggio che sale sulle corde si suona tutto in pennata in giù, e uno che scende, tutto in su.
La difficoltà non è il plettro, ma tenere le note separate: la mano sinistra preme ogni nota appena prima che arrivi il plettro e la rilascia appena passa alla corda successiva. Altrimenti l'arpeggio suona come un accordo strappato.`,
    consejosT: '🎯 Consigli',
    consejos: v => [
      'Un solo gesto: il plettro si appoggia sulla corda successiva attraversando ciascuna, come scendere una scala. Non sono colpi separati.',
      'Parti lento e separato: a bassa velocità lo sweep è quasi al rallentatore, ma ogni nota deve suonare da sola.',
      'Mano sinistra: alza (senza staccarlo del tutto) il dito della nota precedente appena suona la successiva. Quando due note di fila cadono sullo stesso tasto, fai rotolare il polpastrello invece del barré.',
      'Sincronizza le mani: il dito preme un attimo prima che arrivi il plettro, mai insieme.',
      'Smorza ciò che non suona: il palmo destro sulle corde gravi e le dita libere della sinistra su quelle acute.',
      'Polso e avambraccio sciolti: lo sweep nasce dal braccio, senza stringere il plettro.',
      'Lo stesso volume su tutte le note, anche quelle legate: niente accenti né buchi.',
      ...(v.tapping ? ['Tapping: colpo deciso con un dito della mano destra (medio o indice) e strappo verso il basso al rilascio, perché suoni come la nota col plettro.']
        : ['Il pull-off in alto, tirando un po\' verso il basso: deve suonare forte come la nota col plettro.']),
      'Se senti tensione, fermati e abbassa il tempo: non è una prova di velocità.'],
    capT: '⏱️ Scegli il tuo tempo', capBpm: 'bpm', capFin: 'Finale',
    uso: `🔁 Come usarlo
1. Con il video intero scopri il tuo tempo: l'ultimo in cui tutto è pulito e senza tensione.
2. Esercitati ogni giorno da quel capitolo e, quando è pulito, parti dal successivo.
3. Vuoi lavorarci con altre basi al tuo tempo esatto? Su TodoRitmos trovi ritmi fissi e progressivi: https://www.youtube.com/@TodoRitmos`,
    lista: '📚 Tutti gli esercizi di sweep picking: (enlace de la lista)',
    hash: '#chitarra #sweeppicking #tecnica #arpeggi #eserciziperchitarra',
  },
  de: {
    credito: a => `🎸 Übung von ${a.nombre}\nDiese Etüde hat mir ${a.nombre} (${a.arroba}) geschickt, Gitarrist und Lehrer. Wenn sie dir gefällt, schau auf seinem Kanal vorbei und abonniere: ${a.canal}\nDanke, Justo!`,
    titulo: v => v.tapping ? `Sweep Picking mit Tapping: Arpeggien in Am, G, F und E | ${seccion(v, 'Technik', 'Übung von')} | ${v.r} bpm` : `Sweep Picking, halbe Arpeggien auf 3 Saiten: Am, G, F, E | ${seccion(v, 'Technik', 'Übung von')} | ${v.r} bpm`,
    intro: v => v.tapping
      ? `Sweep-Picking-Etüde über die andalusische Kadenz Am – G – F – E, in Triolen. Jedes Arpeggio sweept von der 6. zur 1. Saite hinauf, tappt auf der 1. und kommt mit zwei Pull-offs zurück; der nächste Takt geht drei Töne hinunter und endet mit langen Tönen mit Vibrato. Schluss auf E mit Ganzton-Bendings.`
      : `Sweep-Picking-Etüde mit halben Arpeggien auf den drei hohen Saiten, über die andalusische Kadenz Am – G – F – E, in Triolen. Jede Gruppe beginnt oben mit einem Pull-off auf der 1. Saite, sweept über die 2. und 3. hinunter und wieder hinauf. Der beste Einstieg ins Sweeping: drei Saiten, zwei Sweeps pro Doppeltriole.`,
    tempo: v => `Die Begleitung beginnt bei ${v.tempos[0]} bpm und steigt in jeder Runde um 5 bis ${v.tempos[v.tempos.length - 1]}, ohne Pause: ein Hinweis neben dem Metronom zeigt den Wechsel an. Bleib beim letzten Tempo, in dem alles sauber klingt.`,
    tecnica: `🎸 Die Technik: was Sweep Picking ist
Beim Sweep Picking spielst du Töne auf benachbarten Saiten mit einer einzigen Plektrumbewegung, die von Saite zu Saite „fällt“, statt Ab- und Aufschlag zu wechseln. Ein Arpeggio, das über die Saiten aufsteigt, wird ganz mit Abschlägen gespielt, eines, das zurückgeht, ganz mit Aufschlägen.
Schwierig ist nicht das Plektrum, sondern die Töne getrennt zu halten: Die Greifhand drückt jeden Ton kurz bevor das Plektrum kommt und lässt ihn los, sobald es zur nächsten Saite geht. Sonst klingt das Arpeggio wie ein geschlagener Akkord.`,
    consejosT: '🎯 Tipps',
    consejos: v => [
      'Eine einzige Bewegung: Das Plektrum legt sich beim Durchqueren jeder Saite auf die nächste, wie beim Treppensteigen. Keine einzelnen Anschläge.',
      'Langsam und getrennt anfangen: Bei geringem Tempo ist Sweeping fast Zeitlupe, aber jeder Ton muss allein klingen.',
      'Greifhand: Heb den Finger des vorigen Tons an (ohne die Saite ganz zu verlassen), sobald der nächste klingt. Liegen zwei Töne hintereinander im selben Bund, roll die Fingerkuppe statt zu barrieren.',
      'Synchronisiere die Hände: Der Finger greift einen Moment bevor das Plektrum kommt, nie gleichzeitig.',
      'Dämpfe, was nicht klingen soll: rechte Handfläche auf den tiefen Saiten, freie Finger der linken Hand auf den hohen.',
      'Lockeres Handgelenk und lockerer Unterarm: Der Sweep kommt aus dem Arm, ohne das Plektrum zu pressen.',
      'Gleiche Lautstärke bei allen Tönen, auch bei den gebundenen: keine Akzente, keine Lücken.',
      ...(v.tapping ? ['Tapping: kräftig mit einem Finger der Anschlagshand (Mittel- oder Zeigefinger) aufschlagen und beim Loslassen nach unten ziehen, damit es wie ein angeschlagener Ton klingt.']
        : ['Der Pull-off oben, leicht nach unten gezogen: Er muss so laut klingen wie der angeschlagene Ton.']),
      'Wenn du Spannung spürst, hör auf und senk das Tempo: Das ist kein Geschwindigkeitstest.'],
    capT: '⏱️ Wähle dein Tempo', capBpm: 'bpm', capFin: 'Schluss',
    uso: `🔁 So nutzt du es
1. Mit dem ganzen Video findest du dein Tempo: das letzte, in dem alles sauber und locker klingt.
2. Übe jeden Tag ab diesem Kapitel und starte, sobald es sauber ist, beim nächsten.
3. Du willst mit anderen Begleitungen in genau deinem Tempo üben? Auf TodoRitmos gibt es feste und progressive Rhythmen: https://www.youtube.com/@TodoRitmos`,
    lista: '📚 Alle Sweep-Picking-Übungen: (enlace de la lista)',
    hash: '#gitarre #sweeppicking #technik #arpeggien #gitarrenübungen',
  },
};

const texto = (L, v, cap) => [...(v.autor ? [L.credito(v.autor)] : []), L.intro(v), L.tempo(v), L.tecnica,
  `${L.capT}\n${cap.tempos.map(([t, b]) => `${mmss(t)} ${b} ${L.capBpm}`).join('\n')}\n${mmss(cap.final)} ${L.capFin}`,
  `${L.consejosT}\n${L.consejos(v).map(x => '• ' + x).join('\n')}`, L.uso, L.lista, L.hash].join('\n\n');

const plan = VIDEOS.map((v, i) => {
  v.r = `${v.tempos[0]}-${v.tempos[v.tempos.length - 1]}`;
  const cap = capitulos(v.tempos, v.fin, 8);   // el final animado entra tras la última nota (--sin-respiro 8)
  const d = new Date(`${DESDE}T${HORA}:00Z`); d.setUTCDate(d.getUTCDate() + i);
  const localizations = Object.fromEntries(['en', 'pt', 'fr', 'it', 'de'].map(l => [l, { title: T[l].titulo(v), description: texto(T[l], v, cap) }]));
  for (const [l, x] of Object.entries({ es: { title: T.es.titulo(v) }, ...localizations })) if (x.title.length > 100) throw new Error(`Título largo (${l}, ${x.title.length}): ${x.title}`);
  return { stem: v.stem, file: v.stem + '.mp4', thumb: path.join(MIN, v.stem + '.jpg'), title: T.es.titulo(v), description: texto(T.es, v, cap),
    tags: [...T.es.tags, ...(v.tapping ? ['tapping', 'pull-off', 'bending'] : ['pull-off', 'medio arpegio', 'tres cuerdas']), 'sweep picking exercise', 'BanetMasa'],
    localizations, listas: [LISTA], categoryId: '27', publishAtUTC: d.toISOString(), feed: true };
});
const out = path.join(os.homedir(), 'guitar-visualizer-assets/listas/plan-sweep.json');
fs.writeFileSync(out, JSON.stringify(plan, null, 1));
plan.forEach(e => console.log(e.publishAtUTC, e.title, `(${e.description.length} car.)`));
console.log('→', out);
