#!/usr/bin/env node
/*
 * Plan de catálogo del SPIDER 2027 (12-09, Alberto: "ok" a la organización propuesta): 24 vídeos, uno por digitación,
 * día N del mes = combinación N del PDF (del 25 al final, repaso). Lista propia 'Spider 2027 · reto diario' (en la
 * sección Técnica del canal, orden Día 1 → 24: se sigue en secuencia), los 24 públicos el 1-ene a la vez (el PDF ya dice
 * qué toca cada día) y feed solo en el Día 1 (junto al vídeo de presentación de Alberto).
 * Vídeos: ~/guitar-visualizer-assets/spider/videos/digitaciones/con-final/final (con final distinto y logo).
 * Capítulos: los da el motor (_proto-tecnica.js --solo-tiempos 1 --capitulos 1); son iguales en los 24.
 * Miniaturas: scripts/generate-spider-thumbnails.py → spider/miniaturas/<stem>.jpg.
 *
 * Uso: node scripts/catalog-spider.js [--fecha 2027-01-01] [--hora 10:00]   → scripts/.catalog-spider-plan.json
 * Catalogar: NODE_PATH=node_modules node scripts/catalog-plan-api.js --plan scripts/.catalog-spider-plan.json
 */
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const a = {}; process.argv.slice(2).forEach((x, i, v) => { if (x.startsWith('--')) a[x.slice(2)] = v[i + 1]; });
const FECHA = a.fecha || '2027-01-01', HORA = a.hora || '10:00';
const SP = path.join(os.homedir(), 'guitar-visualizer-assets/spider');
const VIDEOS = path.join(SP, 'videos/digitaciones/con-final/final'), MIN = path.join(SP, 'miniaturas');
const LISTA = 'Spider 2027 · reto diario';
const KOFI = 'https://ko-fi.com/s/b93bdcb836', TODORITMOS = 'https://www.youtube.com/@TodoRitmos';

const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// Capítulos del motor (cambio de tempo del metrónomo) y fin de lo tocado; el final animado entra justo después.
const motor = frase => execFileSync('node', [path.join(__dirname, '_proto-tecnica.js'), '--datos', path.join(__dirname, '_proto-spider-data.js'),
  '--frase', frase, '--solo-tiempos', '1', '--capitulos', '1'], { encoding: 'utf8' });
const tiempos = frase => { const o = motor(frase); const caps = [...o.matchAll(/CAP ([\d.]+) (\d+)/g)].map(m => [+m[1], +m[2]]);
  return { caps, fin: +o.match(/calculado\): ([\d.]+)/)[1] }; };

const T = {
  es: {
    titulo: v => `Spider día ${v.dia}: ${v.dd} | Calentamiento de 4 dedos para guitarra | 60–130 bpm`,
    regalo: `🎁 Descarga GRATIS el PDF del reto Spider 2027 (una digitación para cada día del año): ${KOFI}`,
    intro: v => `Día ${v.dia} del reto Spider 2027: la araña con la digitación ${v.dd}. Cada cuerda se toca con los cuatro dedos en ese orden, un dedo por traste.`,
    como: `Cómo es el ejercicio
• Dedo 1 en el traste 5: ${'$'}DD de la 6ª a la 1ª cuerda; corre un traste y vuelve de la 1ª a la 6ª.
• Sube un traste en cada pasada hasta que el meñique llega al 12; luego baja hasta el traste 1 y vuelve a subir.
• El tempo sube cada pocas posiciones sin parar: corcheas de 60 a 120 bpm y después semicorcheas de 70 a 130. Un aviso junto al metrónomo te dice cuándo cambia.
• En cada nota ves el dedo que la toca.`,
    capT: '⏱️ Elige tu tempo', corch: 'corcheas', semi: 'semicorcheas', fin: 'Final', bpm: 'bpm',
    pautasT: '🧘 Calentar sin hacerse daño',
    pautas: ['Presión mínima: aprieta lo justo para que la nota suene limpia.', 'Hombros y muñeca sueltos, y respira.',
      'Dedos cerca de las cuerdas: no los levantes de más.', 'Pulgar relajado detrás del mástil, sin apretar.',
      'Si notas tensión o molestia, para y baja el tempo.', 'No es una prueba de velocidad: quédate en el tempo en que te salga limpio.'],
    uso: `🔁 Cómo seguir el reto
1. El día N de cada mes toca la digitación N (este vídeo es la del día ${'$'}N); del 25 a fin de mes, repaso.
2. Empieza en el capítulo de tu nivel y apunta en el PDF tu TEMPO LIMPIO: el último en que todo sonó claro y sin tensión.
3. ¿Quieres practicarla a tu tempo exacto con otras bases? En TodoRitmos tienes ritmos fijos y progresivos: ${TODORITMOS}`,
    lista: '📚 Las 24 digitaciones del reto, en orden: (enlace de la lista)',
    hash: '#guitarra #spider #calentamiento #técnica #ejerciciosdeguitarra',
    tags: ['spider', 'ejercicio spider guitarra', 'araña guitarra', 'calentamiento guitarra', 'ejercicios de dedos', 'técnica de guitarra',
      'cromático', '1-2-3-4', 'independencia de dedos', 'guitarra eléctrica', 'ejercicios de guitarra', 'progresivo', 'BanetMasa'],
  },
  en: {
    titulo: v => `Spider Day ${v.dia}: ${v.dd} | 4-Finger Guitar Warm-Up | 60–130 bpm`,
    regalo: `🎁 Download the Spider 2027 challenge PDF for FREE (one fingering for every day of the year): ${KOFI}`,
    intro: v => `Day ${v.dia} of the Spider 2027 challenge: the spider exercise with fingering ${v.dd}. Each string is played with the four fingers in that order, one finger per fret.`,
    como: `How the exercise works
• 1st finger on the 5th fret: ${'$'}DD from the 6th to the 1st string; move up one fret and come back from the 1st to the 6th.
• Move up one fret on every pass until your pinky reaches the 12th; then go down to the 1st fret and back up.
• The tempo goes up every few positions without stopping: eighth notes from 60 to 120 bpm, then sixteenths from 70 to 130. A sign next to the metronome tells you when it changes.
• Every note shows the finger that plays it.`,
    capT: '⏱️ Choose your tempo', corch: 'eighth notes', semi: 'sixteenth notes', fin: 'Ending', bpm: 'bpm',
    pautasT: '🧘 Warm up without hurting yourself',
    pautas: ['Minimum pressure: press just enough for a clean note.', 'Loose shoulders and wrist, and breathe.',
      'Keep your fingers close to the strings: don\'t lift them too high.', 'Relaxed thumb behind the neck, no squeezing.',
      'If you feel tension or discomfort, stop and lower the tempo.', 'It isn\'t a speed test: stay at the tempo where it\'s clean.'],
    uso: `🔁 How to follow the challenge
1. On day N of each month play fingering N (this video is day ${'$'}N); from the 25th to the end of the month, review.
2. Start at the chapter for your level and write your CLEAN TEMPO in the PDF: the last one where everything was clear and relaxed.
3. Want to practise it at your exact tempo with other backings? TodoRitmos has fixed and progressive rhythms: ${TODORITMOS}`,
    lista: '📚 All 24 fingerings of the challenge, in order: (enlace de la lista)',
    hash: '#guitar #spider #warmup #technique #guitarexercises',
  },
  pt: {
    titulo: v => `Spider dia ${v.dia}: ${v.dd} | Aquecimento de 4 dedos para guitarra | 60–130 bpm`,
    regalo: `🎁 Baixe GRÁTIS o PDF do desafio Spider 2027 (uma digitação para cada dia do ano): ${KOFI}`,
    intro: v => `Dia ${v.dia} do desafio Spider 2027: a aranha com a digitação ${v.dd}. Cada corda é tocada com os quatro dedos nessa ordem, um dedo por casa.`,
    como: `Como é o exercício
• Dedo 1 na casa 5: ${'$'}DD da 6ª à 1ª corda; avance uma casa e volte da 1ª à 6ª.
• Suba uma casa a cada passagem até o mindinho chegar à 12; depois desça até a casa 1 e volte a subir.
• O andamento sobe a cada poucas posições sem parar: colcheias de 60 a 120 bpm e depois semicolcheias de 70 a 130. Um aviso ao lado do metrônomo indica quando muda.
• Em cada nota você vê o dedo que a toca.`,
    capT: '⏱️ Escolha o seu andamento', corch: 'colcheias', semi: 'semicolcheias', fin: 'Final', bpm: 'bpm',
    pautasT: '🧘 Aquecer sem se machucar',
    pautas: ['Pressão mínima: aperte só o necessário para a nota soar limpa.', 'Ombros e pulso soltos, e respire.',
      'Dedos perto das cordas: não os levante demais.', 'Polegar relaxado atrás do braço, sem apertar.',
      'Se sentir tensão ou desconforto, pare e baixe o andamento.', 'Não é um teste de velocidade: fique no andamento em que sai limpo.'],
    uso: `🔁 Como seguir o desafio
1. No dia N de cada mês toque a digitação N (este vídeo é a do dia ${'$'}N); do dia 25 ao fim do mês, revisão.
2. Comece no capítulo do seu nível e anote no PDF o seu ANDAMENTO LIMPO: o último em que tudo soou claro e sem tensão.
3. Quer praticar no seu andamento exato com outras bases? No TodoRitmos há ritmos fixos e progressivos: ${TODORITMOS}`,
    lista: '📚 As 24 digitações do desafio, em ordem: (enlace de la lista)',
    hash: '#guitarra #spider #aquecimento #técnica #exercíciosdeguitarra',
  },
  fr: {
    titulo: v => `Spider jour ${v.dia} : ${v.dd} | Échauffement des 4 doigts à la guitare | 60–130 bpm`,
    regalo: `🎁 Téléchargez GRATUITEMENT le PDF du défi Spider 2027 (un doigté pour chaque jour de l'année) : ${KOFI}`,
    intro: v => `Jour ${v.dia} du défi Spider 2027 : l'araignée avec le doigté ${v.dd}. Chaque corde se joue avec les quatre doigts dans cet ordre, un doigt par case.`,
    como: `Comment se joue l'exercice
• Doigt 1 sur la case 5 : ${'$'}DD de la 6e à la 1re corde ; avancez d'une case et revenez de la 1re à la 6e.
• Montez d'une case à chaque passage jusqu'à ce que l'auriculaire atteigne la 12e ; puis descendez jusqu'à la case 1 et remontez.
• Le tempo monte toutes les quelques positions sans s'arrêter : croches de 60 à 120 bpm, puis doubles croches de 70 à 130. Un signal à côté du métronome indique le changement.
• Chaque note montre le doigt qui la joue.`,
    capT: '⏱️ Choisissez votre tempo', corch: 'croches', semi: 'doubles croches', fin: 'Fin', bpm: 'bpm',
    pautasT: '🧘 S\'échauffer sans se faire mal',
    pautas: ['Pression minimale : appuyez juste assez pour que la note sonne propre.', 'Épaules et poignet détendus, et respirez.',
      'Doigts près des cordes : ne les levez pas trop.', 'Pouce détendu derrière le manche, sans serrer.',
      'Si vous sentez une tension ou une gêne, arrêtez et baissez le tempo.', 'Ce n\'est pas un test de vitesse : restez au tempo où c\'est propre.'],
    uso: `🔁 Comment suivre le défi
1. Le jour N de chaque mois, jouez le doigté N (cette vidéo est celle du jour ${'$'}N) ; du 25 à la fin du mois, révision.
2. Commencez au chapitre de votre niveau et notez dans le PDF votre TEMPO PROPRE : le dernier où tout était clair et détendu.
3. Envie de le travailler à votre tempo exact sur d'autres bases ? TodoRitmos propose des rythmes fixes et progressifs : ${TODORITMOS}`,
    lista: '📚 Les 24 doigtés du défi, dans l\'ordre : (enlace de la lista)',
    hash: '#guitare #spider #échauffement #technique #exercicesdeguitare',
  },
  it: {
    titulo: v => `Spider giorno ${v.dia}: ${v.dd} | Riscaldamento a 4 dita per chitarra | 60–130 bpm`,
    regalo: `🎁 Scarica GRATIS il PDF della sfida Spider 2027 (una diteggiatura per ogni giorno dell'anno): ${KOFI}`,
    intro: v => `Giorno ${v.dia} della sfida Spider 2027: il ragno con la diteggiatura ${v.dd}. Ogni corda si suona con le quattro dita in quest'ordine, un dito per tasto.`,
    como: `Com'è l'esercizio
• Dito 1 al tasto 5: ${'$'}DD dalla 6ª alla 1ª corda; avanza di un tasto e torna dalla 1ª alla 6ª.
• Sali di un tasto a ogni passaggio finché il mignolo arriva al 12; poi scendi fino al tasto 1 e risali.
• Il tempo sale ogni poche posizioni senza fermarsi: crome da 60 a 120 bpm e poi semicrome da 70 a 130. Un avviso accanto al metronomo ti dice quando cambia.
• Su ogni nota vedi il dito che la suona.`,
    capT: '⏱️ Scegli il tuo tempo', corch: 'crome', semi: 'semicrome', fin: 'Finale', bpm: 'bpm',
    pautasT: '🧘 Scaldarsi senza farsi male',
    pautas: ['Pressione minima: premi quanto basta perché la nota suoni pulita.', 'Spalle e polso sciolti, e respira.',
      'Dita vicine alle corde: non sollevarle troppo.', 'Pollice rilassato dietro il manico, senza stringere.',
      'Se senti tensione o fastidio, fermati e abbassa il tempo.', 'Non è una prova di velocità: resta al tempo in cui ti viene pulito.'],
    uso: `🔁 Come seguire la sfida
1. Il giorno N di ogni mese suona la diteggiatura N (questo video è quella del giorno ${'$'}N); dal 25 a fine mese, ripasso.
2. Parti dal capitolo del tuo livello e annota nel PDF il tuo TEMPO PULITO: l'ultimo in cui tutto è stato chiaro e senza tensione.
3. Vuoi esercitarti al tuo tempo esatto con altre basi? Su TodoRitmos trovi ritmi fissi e progressivi: ${TODORITMOS}`,
    lista: '📚 Le 24 diteggiature della sfida, in ordine: (enlace de la lista)',
    hash: '#chitarra #spider #riscaldamento #tecnica #eserciziperchitarra',
  },
  de: {
    titulo: v => `Spider Tag ${v.dia}: ${v.dd} | 4-Finger-Aufwärmübung Gitarre | 60–130 bpm`,
    regalo: `🎁 Lade das PDF der Spider-2027-Challenge KOSTENLOS herunter (ein Fingersatz für jeden Tag des Jahres): ${KOFI}`,
    intro: v => `Tag ${v.dia} der Spider-2027-Challenge: die Spinne mit dem Fingersatz ${v.dd}. Jede Saite wird mit den vier Fingern in dieser Reihenfolge gespielt, ein Finger pro Bund.`,
    como: `So funktioniert die Übung
• Finger 1 im 5. Bund: ${'$'}DD von der 6. zur 1. Saite; einen Bund weiter und zurück von der 1. zur 6.
• Bei jedem Durchgang einen Bund höher, bis der kleine Finger den 12. erreicht; dann hinunter bis zum 1. Bund und wieder hinauf.
• Das Tempo steigt alle paar Lagen ohne Pause: Achtel von 60 bis 120 bpm, danach Sechzehntel von 70 bis 130. Ein Hinweis neben dem Metronom zeigt den Wechsel an.
• Bei jedem Ton siehst du den Finger, der ihn spielt.`,
    capT: '⏱️ Wähle dein Tempo', corch: 'Achtel', semi: 'Sechzehntel', fin: 'Schluss', bpm: 'bpm',
    pautasT: '🧘 Aufwärmen, ohne sich wehzutun',
    pautas: ['Minimaler Druck: nur so fest, dass der Ton sauber klingt.', 'Schultern und Handgelenk locker, und atme.',
      'Finger nah an den Saiten: nicht zu hoch abheben.', 'Daumen entspannt hinter dem Hals, ohne zu drücken.',
      'Bei Spannung oder Beschwerden: aufhören und Tempo senken.', 'Kein Geschwindigkeitstest: bleib beim Tempo, in dem es sauber klingt.'],
    uso: `🔁 So folgst du der Challenge
1. Am Tag N jedes Monats spielst du Fingersatz N (dieses Video ist Tag ${'$'}N); vom 25. bis Monatsende: Wiederholung.
2. Starte beim Kapitel deines Niveaus und trag dein SAUBERES TEMPO ins PDF ein: das letzte, in dem alles klar und locker klang.
3. Du willst in genau deinem Tempo mit anderen Begleitungen üben? Auf TodoRitmos gibt es feste und progressive Rhythmen: ${TODORITMOS}`,
    lista: '📚 Alle 24 Fingersätze der Challenge, der Reihe nach: (enlace de la lista)',
    hash: '#gitarre #spider #aufwärmen #technik #gitarrenübungen',
  },
};

const texto = (L, v, t) => {
  const fase2 = t.caps.findIndex(([, b], i) => i && b < t.caps[i - 1][1]);   // primer tempo en semicorcheas (baja de 120 a 70)
  const caps = t.caps.map(([s, b], i) => `${mmss(s)} ${b} ${L.bpm} · ${i < fase2 ? L.corch : L.semi}`);
  return [L.regalo, L.intro(v), L.como.replace('$DD', v.dd), `${L.capT}\n${caps.join('\n')}\n${mmss(t.fin)} ${L.fin}`,
    `${L.pautasT}\n${L.pautas.map(x => '• ' + x).join('\n')}`, L.uso.replace('$N', v.dia), L.lista, L.hash].join('\n\n');
};

const plan = fs.readdirSync(VIDEOS).filter(f => /^Spider_dia\d+_\d{4}_60-130bpm\.mp4$/.test(f)).sort().map(f => {
  const m = f.match(/^Spider_dia(\d+)_(\d{4})/), stem = f.replace('.mp4', '');
  const v = { dia: +m[1], dd: m[2].split('').join('-') };
  const t = tiempos(`spiderD${m[1]}Prog`);
  const localizations = Object.fromEntries(['en', 'pt', 'fr', 'it', 'de'].map(l => [l, { title: T[l].titulo(v), description: texto(T[l], v, t) }]));
  for (const [l, x] of Object.entries({ es: { title: T.es.titulo(v) }, ...localizations })) if (x.title.length > 100) throw new Error(`Título largo (${l}, ${x.title.length}): ${x.title}`);
  return { stem, file: path.join(VIDEOS, f), thumb: path.join(MIN, stem + '.jpg'), title: T.es.titulo(v), description: texto(T.es, v, t),
    tags: [...T.es.tags, `spider ${v.dd}`], localizations, listas: [LISTA], categoryId: '27',
    // 12-13 (Alberto): cada vídeo sale el primer día que lo usa el PDF (el día N del mes es la digitación N → N de enero),
    // y TODOS con feed: uno al día durante 24 días.
    publishAtUTC: new Date(new Date(`${FECHA}T${HORA}:00Z`).getTime() + (v.dia - 1) * 864e5).toISOString(), feed: true };
});
for (const e of plan) if (!fs.existsSync(e.thumb)) throw new Error('Falta la miniatura ' + e.thumb);
const out = path.join(__dirname, '.catalog-spider-plan.json');
fs.writeFileSync(out, JSON.stringify(plan, null, 1));
plan.forEach(e => console.log(e.publishAtUTC, e.feed ? 'FEED' : '    ', e.title, `(${e.description.length} car.)`));
console.log('→', out);
