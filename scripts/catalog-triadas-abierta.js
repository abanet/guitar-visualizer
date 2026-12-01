#!/usr/bin/env node
/**
 * Plan de catalogación (para catalog-plan-api.js) de los DOS vídeos sueltos de triadas diatónicas de C en posición
 * abierta + 1ª cuerda hasta el traste 12 (generate-scale-sequences.js --caja abierta-1a --ruta subida): el de negras
 * (50→100) y el de tresillos (60→120). Salen de un PDF de un solo ejercicio que pasó Alberto el 11-12.
 *
 * Título y miniatura (11-15, Alberto): "había que distinguirlo de aquellos ejercicios de esa escala que bajan y suben,
 * como algo que se vea que es especial" → "en subida: del aire al traste 12" en el título, y en la miniatura
 * "TRIADAS EN SUBIDA" en la pincelada y el recorrido abajo en azul (plantilla sin lema).
 *
 * Decisiones de Alberto (11-15): van en la lista de la serie por triadas ("Recorre la escala mayor por triadas"),
 * colocados los primeros porque son la versión más fácil (posición abierta, solo subida), y NO se hacen en más
 * tonalidades: por eso los textos no prometen "las 12 tonalidades" y mandan a las 5 formas CAGED como paso siguiente.
 *
 * Los capítulos están MEDIDOS en los vídeos (11-15: fotogramas a 4 fps, casilla amarilla de la escalera de tempos),
 * no calculados: el primer tramo incluye la entrada.
 *
 * Uso: node scripts/catalog-triadas-abierta.js   → ~/Downloads/_SUBIR_BanetMasa_TriadasAbierta/plan-triadas-abierta.json
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const DIR = path.join(os.homedir(), 'Downloads/_SUBIR_BanetMasa_TriadasAbierta');
const MIN = path.join(os.homedir(), 'guitar-visualizer-assets/miniaturas-patrones');
const LISTA = 'Recorre la escala mayor por triadas';

const VIDEOS = [
  { stem: 'EscalasPorTriadas_C_Abierta1aCuerda_Negras_50-100bpm', fig: 'negras', lo: 50, hi: 100, paso: 10,
    caps: [[0, 50], [82, 60], [142, 70], [193, 80], [238, 90], [278, 100]] },
  { stem: 'EscalasPorTriadas_C_Abierta1aCuerda_Tresillos_60-120bpm', fig: 'tresillos', lo: 60, hi: 120, paso: 5,
    caps: [[0, 60], [32, 65], [54, 70], [75, 75], [94, 80], [112, 85], [129, 90], [145, 95], [160, 100], [175, 105], [188, 110], [201, 115], [214, 120]] },
];

const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const capitulos = (v) => v.caps.map(([s, b]) => `${mmss(s)} ${b} bpm`).join('\n');

// Textos por idioma. f = figura ('negras' | 'tresillos'); otro = la otra versión.
const T = {
  es: {
    fig: { negras: 'en negras', tresillos: 'en tresillos' },
    title: (v) => `Triadas de C mayor en subida: del aire al traste 12 | ${v.fig === 'negras' ? 'Negras' : 'Tresillos'} | ${v.lo}–${v.hi} bpm`,
    desc: (v, f, caps) => `Las triadas de la escala de C mayor en posición abierta, ${f}, sobre una base rítmica que empieza a ${v.lo} bpm y sube de ${v.paso} en ${v.paso} hasta ${v.hi}.

Es la forma más sencilla de empezar a recorrer la escala por triadas: sales del E grave al aire y subes triada a triada (Em, F, G, Am, Bdim, C, Dm…) por los primeros trastes; al llegar a la 1ª cuerda sigues por ella hasta el E del traste 12. Solo subida: en cada tempo se repite el mismo recorrido.

👀 Qué ves en pantalla
• En la fila de arriba se ilumina la triada que suena, con su grado.
• En el mástil, las notas de la escala en fantasma y la tónica (C) en rojo; se enciende la nota que toca.
• Arriba a la derecha, el metrónomo; abajo, la escalera de tempos para saber por dónde vas.

⏱️ Elige tu tempo
${caps}

🎯 Cómo practicarlo
1. Empieza desde el principio y toca encima. ${v.fig === 'negras' ? 'Va en negras, una nota por pulso: hay tiempo para pensar cada nota.' : 'Va en tresillos, una triada por pulso: si se te hace rápido, empieza por la versión en negras.'}
2. Di el nombre de cada triada mientras la tocas: así aprendes los acordes de la tonalidad a la vez que el recorrido.
3. Cuando un tempo se te resista, vuelve a su capítulo y repítelo antes de seguir.
4. ${v.fig === 'negras' ? '¿Ya te sale? Pasa a la versión en tresillos' : '¿Ya te sale? Pasa a las 5 formas CAGED'}: está en la misma lista.

💡 Lo importante aquí es aprender el patrón. Cuando llegues a tu velocidad máxima y quieras seguir subiendo poco a poco, pásate a TodoRitmos: sus ritmos progresivos van aumentando el tempo poco a poco para que ganes velocidad y precisión con bases de verdad.
🥁 Canal TodoRitmos: https://www.youtube.com/@TodoRitmos

📚 Toda la serie por triadas: (enlace de la lista)

#guitarra #triadas #escalamayor #técnica #ejerciciosdeguitarra`,
  },
  en: {
    fig: { negras: 'in quarter notes', tresillos: 'in triplets' },
    title: (v) => `C Major Triads Ascending: Open Strings to the 12th Fret | ${v.fig === 'negras' ? 'Quarter Notes' : 'Triplets'} | ${v.lo}–${v.hi} bpm`,
    desc: (v, f, caps) => `The triads of the C major scale in open position, ${f}, over a backing track that starts at ${v.lo} bpm and goes up in steps of ${v.paso} to ${v.hi}.

It's the easiest way to start running the scale in triads: you leave from the open low E and climb triad by triad (Em, F, G, Am, Bdim, C, Dm…) through the first frets; once you reach the 1st string you keep going along it up to the E at the 12th fret. Ascending only: the same route is repeated at every tempo.

👀 What you see on screen
• In the top row, the triad being played lights up, with its degree.
• On the neck, the scale notes as ghosts and the root (C) in red; the note being played lights up.
• Top right, the metronome; at the bottom, the tempo ladder so you always know where you are.

⏱️ Pick your tempo
${caps}

🎯 How to practise it
1. Start from the beginning and play along. ${v.fig === 'negras' ? "It's in quarter notes, one note per beat: there's time to think about each note." : "It's in triplets, one triad per beat: if it feels fast, start with the quarter-note version."}
2. Say the name of each triad as you play it: you learn the chords of the key along with the route.
3. When a tempo gets away from you, go back to its chapter and repeat it before moving on.
4. ${v.fig === 'negras' ? 'Got it? Move on to the triplet version' : 'Got it? Move on to the 5 CAGED shapes'}: it's in the same playlist.

💡 What matters here is learning the pattern. When you hit your top speed and want to keep pushing it little by little, switch to TodoRitmos: its progressive rhythms raise the tempo gradually so you build speed and precision over real grooves.
🥁 TodoRitmos channel: https://www.youtube.com/@TodoRitmos

📚 The whole triads series: (enlace de la lista)

#guitar #triads #majorscale #technique #guitarexercises`,
  },
  pt: {
    fig: { negras: 'em semínimas', tresillos: 'em tercinas' },
    title: (v) => `Tríades de C maior em subida: das cordas soltas à casa 12 | ${v.fig === 'negras' ? 'Semínimas' : 'Tercinas'} | ${v.lo}–${v.hi} bpm`,
    desc: (v, f, caps) => `As tríades da escala de C maior em posição aberta, ${f}, sobre uma base rítmica que começa a ${v.lo} bpm e sobe de ${v.paso} em ${v.paso} até ${v.hi}.

É a forma mais simples de começar a percorrer a escala por tríades: você sai do E grave solto e sobe tríade a tríade (Em, F, G, Am, Bdim, C, Dm…) pelas primeiras casas; ao chegar à 1ª corda, continua por ela até o E da casa 12. Só subida: em cada andamento o percurso se repete.

👀 O que você vê na tela
• Na fila de cima acende a tríade que soa, com o seu grau.
• No braço, as notas da escala em fantasma e a tônica (C) em vermelho; acende a nota que toca.
• Em cima à direita, o metrônomo; embaixo, a escada de andamentos para saber onde você está.

⏱️ Escolha o seu andamento
${caps}

🎯 Como praticar
1. Comece do início e toque junto. ${v.fig === 'negras' ? 'Vai em semínimas, uma nota por tempo: dá tempo de pensar cada nota.' : 'Vai em tercinas, uma tríade por tempo: se ficar rápido, comece pela versão em semínimas.'}
2. Diga o nome de cada tríade enquanto toca: assim você aprende os acordes da tonalidade junto com o percurso.
3. Quando um andamento escapar, volte ao capítulo dele e repita antes de seguir.
4. ${v.fig === 'negras' ? 'Já saiu? Passe para a versão em tercinas' : 'Já saiu? Passe para as 5 formas CAGED'}: está na mesma playlist.

💡 O importante aqui é aprender o padrão. Quando chegar à sua velocidade máxima e quiser continuar subindo aos poucos, passe para o TodoRitmos: os ritmos progressivos do canal aumentam o andamento pouco a pouco para você ganhar velocidade e precisão com bases de verdade.
🥁 Canal TodoRitmos: https://www.youtube.com/@TodoRitmos

📚 Toda a série por tríades: (enlace de la lista)

#guitarra #tríades #escalamaior #técnica #exercíciosdeguitarra`,
  },
  fr: {
    fig: { negras: 'en noires', tresillos: 'en triolets' },
    title: (v) => `Triades de C majeur en montée : des cordes à vide à la case 12 | ${v.fig === 'negras' ? 'Noires' : 'Triolets'} | ${v.lo}–${v.hi} bpm`,
    desc: (v, f, caps) => `Les triades de la gamme de C majeur en position ouverte, ${f}, sur une base rythmique qui démarre à ${v.lo} bpm et monte de ${v.paso} en ${v.paso} jusqu’à ${v.hi}.

C’est la façon la plus simple de commencer à parcourir la gamme en triades : tu pars du E grave à vide et tu montes triade par triade (Em, F, G, Am, Bdim, C, Dm…) sur les premières cases ; arrivé à la 1re corde, tu continues dessus jusqu’au E de la case 12. Montée seule : le même parcours se répète à chaque tempo.

👀 Ce que tu vois à l’écran
• Dans la rangée du haut, la triade jouée s’allume, avec son degré.
• Sur le manche, les notes de la gamme en fantôme et la tonique (C) en rouge ; la note jouée s’allume.
• En haut à droite, le métronome ; en bas, l’échelle des tempos pour savoir où tu en es.

⏱️ Choisis ton tempo
${caps}

🎯 Comment s’entraîner
1. Commence au début et joue par-dessus. ${v.fig === 'negras' ? 'C’est en noires, une note par temps : tu as le temps de penser chaque note.' : 'C’est en triolets, une triade par temps : si ça va trop vite, commence par la version en noires.'}
2. Dis le nom de chaque triade en la jouant : tu apprends les accords de la tonalité en même temps que le parcours.
3. Quand un tempo t’échappe, reviens à son chapitre et répète-le avant de continuer.
4. ${v.fig === 'negras' ? 'Ça passe ? Enchaîne avec la version en triolets' : 'Ça passe ? Enchaîne avec les 5 formes CAGED'} : c’est dans la même playlist.

💡 L’important ici, c’est d’apprendre le motif. Quand tu atteins ta vitesse maximale et que tu veux continuer à monter petit à petit, passe sur TodoRitmos : ses rythmes progressifs augmentent le tempo peu à peu pour gagner en vitesse et en précision sur de vrais grooves.
🥁 Chaîne TodoRitmos : https://www.youtube.com/@TodoRitmos

📚 Toute la série en triades : (enlace de la lista)

#guitare #triades #gammemajeure #technique #exercicesdeguitare`,
  },
  it: {
    fig: { negras: 'in semiminime', tresillos: 'in terzine' },
    title: (v) => `Triadi di C maggiore in salita: dalle corde a vuoto al 12º tasto | ${v.fig === 'negras' ? 'Semiminime' : 'Terzine'} | ${v.lo}–${v.hi} bpm`,
    desc: (v, f, caps) => `Le triadi della scala di C maggiore in posizione aperta, ${f}, su una base ritmica che parte da ${v.lo} bpm e sale di ${v.paso} in ${v.paso} fino a ${v.hi}.

È il modo più semplice per iniziare a percorrere la scala per triadi: parti dal E basso a vuoto e sali triade dopo triade (Em, F, G, Am, Bdim, C, Dm…) sui primi tasti; arrivato alla 1ª corda prosegui su di essa fino al E del 12º tasto. Solo salita: a ogni tempo si ripete lo stesso percorso.

👀 Cosa vedi sullo schermo
• Nella fila in alto si illumina la triade che suona, con il suo grado.
• Sul manico, le note della scala in trasparenza e la tonica (C) in rosso; si accende la nota suonata.
• In alto a destra, il metronomo; in basso, la scala dei tempi per sapere sempre dove sei.

⏱️ Scegli il tuo tempo
${caps}

🎯 Come esercitarti
1. Parti dall’inizio e suonaci sopra. ${v.fig === 'negras' ? 'È in semiminime, una nota per battito: c’è tempo per pensare ogni nota.' : 'È in terzine, una triade per battito: se ti sembra veloce, comincia dalla versione in semiminime.'}
2. Di’ il nome di ogni triade mentre la suoni: così impari gli accordi della tonalità insieme al percorso.
3. Quando un tempo ti sfugge, torna al suo capitolo e ripetilo prima di andare avanti.
4. ${v.fig === 'negras' ? 'Ti riesce? Passa alla versione in terzine' : 'Ti riesce? Passa alle 5 forme CAGED'}: è nella stessa playlist.

💡 Qui l’importante è imparare il pattern. Quando arrivi alla tua velocità massima e vuoi continuare a salire poco a poco, passa a TodoRitmos: i suoi ritmi progressivi aumentano il tempo gradualmente per guadagnare velocità e precisione su basi vere.
🥁 Canale TodoRitmos: https://www.youtube.com/@TodoRitmos

📚 Tutta la serie per triadi: (enlace de la lista)

#chitarra #triadi #scalamaggiore #tecnica #eserciziperchitarra`,
  },
  de: {
    fig: { negras: 'in Vierteln', tresillos: 'in Triolen' },
    title: (v) => `C-Dur-Dreiklänge aufwärts: von den Leersaiten bis zum 12. Bund | ${v.fig === 'negras' ? 'Viertel' : 'Triolen'} | ${v.lo}–${v.hi} bpm`,
    desc: (v, f, caps) => `Die Dreiklänge der C-Dur-Tonleiter in der offenen Lage, ${f}, über einem Backing-Track, der bei ${v.lo} bpm beginnt und in ${v.paso}er-Schritten bis ${v.hi} steigt.

Das ist der einfachste Einstieg, um die Tonleiter in Dreiklängen zu spielen: Du startest auf der leeren tiefen E-Saite und gehst Dreiklang für Dreiklang (Em, F, G, Am, Bdim, C, Dm…) durch die ersten Bünde nach oben; auf der 1. Saite angekommen, spielst du auf ihr weiter bis zum E im 12. Bund. Nur aufwärts: In jedem Tempo wiederholt sich derselbe Weg.

👀 Was du im Video siehst
• In der oberen Reihe leuchtet der Dreiklang auf, der gerade klingt, mit seiner Stufe.
• Auf dem Griffbrett die Töne der Tonleiter als Geistertöne und der Grundton (C) in Rot; der gespielte Ton leuchtet auf.
• Oben rechts das Metronom; unten die Tempoleiter, damit du immer weißt, wo du bist.

⏱️ Wähle dein Tempo
${caps}

🎯 So übst du
1. Fang von vorne an und spiel mit. ${v.fig === 'negras' ? 'Es läuft in Vierteln, ein Ton pro Schlag: Du hast Zeit, über jeden Ton nachzudenken.' : 'Es läuft in Triolen, ein Dreiklang pro Schlag: Wenn es dir zu schnell ist, beginne mit der Viertel-Version.'}
2. Sag den Namen jedes Dreiklangs, während du ihn spielst: So lernst du die Akkorde der Tonart gleich mit.
3. Wenn dir ein Tempo entgleitet, geh zurück zu seinem Kapitel und wiederhole es, bevor du weitermachst.
4. ${v.fig === 'negras' ? 'Klappt es? Dann weiter zur Triolen-Version' : 'Klappt es? Dann weiter zu den 5 CAGED-Formen'}: in derselben Playlist.

💡 Worum es hier geht: das Muster lernen. Wenn du dein Höchsttempo erreicht hast und es Schritt für Schritt steigern willst, wechsle zu TodoRitmos: Die progressiven Rhythmen werden nach und nach schneller, damit du Tempo und Präzision mit echten Grooves aufbaust.
🥁 Kanal TodoRitmos: https://www.youtube.com/@TodoRitmos

📚 Die ganze Dreiklang-Serie: (enlace de la lista)

#gitarre #dreiklänge #durtonleiter #technik #gitarrenübungen`,
  },
};

const plan = VIDEOS.map((v) => {
  const caps = capitulos(v);
  const txt = (l) => ({ title: T[l].title(v, T[l].fig[v.fig]), description: T[l].desc(v, T[l].fig[v.fig], caps) });
  const es = txt('es');
  const localizations = {};
  for (const l of ['en', 'pt', 'fr', 'it', 'de']) localizations[l] = txt(l);
  for (const t of [es, ...Object.values(localizations)]) if (t.title.length > 100) throw new Error('título de más de 100: ' + t.title);
  return {
    stem: v.stem, file: path.join(DIR, v.stem + '.mp4'), thumb: path.join(MIN, v.stem + '.jpg'),
    title: es.title, description: es.description, localizations,
    tags: ['guitarra', 'triadas', 'triadas diatónicas', 'escala mayor', 'C mayor', 'posición abierta', 'cuerdas al aire', 'patrones melódicos',
      'técnica de guitarra', 'ejercicios de guitarra', 'backing track', `${v.lo}-${v.hi} bpm`, v.fig, 'guitar', 'triads', 'major scale', 'guitar exercise'],
    listas: [LISTA], publishAtUTC: null, feed: v.fig === 'negras',
  };
});
fs.mkdirSync(DIR, { recursive: true });
const out = path.join(DIR, 'plan-triadas-abierta.json');
fs.writeFileSync(out, JSON.stringify(plan, null, 1));
console.log(out);
for (const e of plan) console.log(`  ${e.title}  (${e.title.length} car.)`);
