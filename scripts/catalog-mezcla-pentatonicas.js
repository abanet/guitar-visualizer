#!/usr/bin/env node
/**
 * Plan de catalogación (para catalog-plan-api.js) de la serie "Mezcla de pentatónicas sobre un blues"
 * (generate-pentatonic-mix.js, modo mezcla): 42 vídeos = 7 tonalidades (G D A E C F Bb) × 5 formas + 1 cerrada,
 * subidos como borradores el 10-25 con el nombre del fichero ("MezclaPentatonicas G FormaD").
 *
 * Decisiones de Alberto (11-15): no tenían salida planificada → "me sirve la que dices… a partir de mañana":
 * van a la lista antigua "Combina pentatónicas" (los nuevos arriba, los 31 antiguos detrás, como en la pentatónica
 * sola), una tonalidad al día con sus 6 vídeos durante 7 días desde el 11-16, y en el feed solo el primero de cada
 * tonalidad (Forma E, igual que en la pentatónica sola; casilla de Studio, no API).
 * Hora: 18:00 UTC (la franja que usó la pentatónica menor sola; I7–IV7 sale a las 20:00 y los patrones a las 16:30).
 *
 * Capítulos: todas las bases son 90 bpm, 2 compases de cuenta + 10 vueltas de 12 compases (32 s por vuelta), así
 * que valen para los 42. Fases del vídeo: 1 mayor · 2 menor · 3 comunes · 4-7 "un mapa para empezar" · 8-10 libres.
 *
 * Uso: node scripts/catalog-mezcla-pentatonicas.js [--desde 2026-11-16] [--hora 18:00] [--por-dia 2]
 *   → ~/Downloads/BluesMayorG90bpm_ParaMezclaPentatonicas/MezclaPentatonicas/plan-mezcla-pentatonicas.json
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const a = {};
for (let i = 2; i < process.argv.length; i++) { const k = process.argv[i]; if (k.startsWith('--')) a[k.slice(2)] = process.argv[++i]; }
const DIR = path.join(os.homedir(), 'Downloads/BluesMayorG90bpm_ParaMezclaPentatonicas/MezclaPentatonicas');
const MIN = path.join(os.homedir(), 'guitar-visualizer-assets/miniaturas-blues');
const LISTA = 'Combina pentatónicas';
const DESDE = a.desde || '2026-11-16';
const HORA = a.hora || '18:00';
const POR_DIA = Number(a['por-dia'] || 2);
// tonalidad → I7, IV7, V7 (orden de salida: el del lote)
const KEYS = { G: ['G7', 'C7', 'D7'], D: ['D7', 'G7', 'A7'], A: ['A7', 'D7', 'E7'], E: ['E7', 'A7', 'B7'], C: ['C7', 'F7', 'G7'], F: ['F7', 'Bb7', 'C7'], Bb: ['Bb7', 'Eb7', 'F7'] };
const FORMAS = ['E', 'D', 'C', 'A', 'G'];   // la E primero: es la del feed y la caja más conocida de la pentatónica

const CAPS = [[0, 0], [5, 1], [37, 2], [69, 3], [101, 4], [229, 5]];
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

const T = {
  es: {
    forma: (f, c) => `Forma ${f}${c ? ' cerrada' : ''} (CAGED)`,
    title: (k, fm) => `Mezcla la pentatónica mayor y menor sobre un blues en ${k} | ${fm}`,
    caps: ['Cuenta de entrada', 'Vuelta 1: pentatónica mayor', 'Vuelta 2: pentatónica menor', 'Vuelta 3: las notas comunes', 'Vueltas 4–7: un mapa para empezar', 'Vueltas 8–10: te toca a ti'],
    desc: (k, ch, fm, caps) => `Aprende a mezclar la pentatónica mayor y la menor de ${k} sobre un blues de 12 compases (${ch.join(', ')}), en la ${fm}. Base de blues a 90 bpm, 10 vueltas.

El sonido del blues sale de combinar las dos pentatónicas sobre la misma tónica. Aquí las ves a la vez en el mástil, en la misma posición, y el vídeo te va diciendo cuál usar en cada compás.

👀 Qué ves en pantalla
• Arriba, la rueda entera de 12 compases con el acorde que suena iluminado y la escala que le va.
• En el mástil: tónica en rojo, pentatónica mayor en azul, pentatónica menor en naranja. Las dos notas que comparten (1 y 5) llevan un aro blanco.
• Cada nota con su nombre y su intervalo respecto a la tónica.

⏱️ Las 10 vueltas
${caps}

🗺️ El mapa para empezar
Sobre ${ch[0]} (estás en casa), pentatónica mayor. Sobre ${ch[1]} y ${ch[2]} (sales de casa), pentatónica menor. No es una regla: es un punto de partida que funciona. En las tres últimas vueltas decides tú.

🎯 Cómo practicarlo
1. Las tres primeras vueltas, solo mira y toca cada escala por separado.
2. En las vueltas del mapa, cambia de escala justo cuando cambia el acorde; el vídeo te avisa del compás siguiente.
3. Usa la tónica y la 5ª como puente: están en las dos escalas.
4. Cuando te salga en esta forma, pasa a la siguiente: las 5 formas cubren todo el mástil.

📚 Toda la serie: (enlace de la lista)

#guitarra #blues #pentatónica #improvisación #CAGED #backingtrack`,
  },
  en: {
    forma: (f, c) => `${c ? 'Closed ' : ''}${f} Shape (CAGED)`,
    title: (k, fm) => `Mix the Major and Minor Pentatonic over a Blues in ${k} | ${fm}`,
    caps: ['Count-in', 'Chorus 1: major pentatonic', 'Chorus 2: minor pentatonic', 'Chorus 3: the shared notes', 'Choruses 4–7: a map to get started', 'Choruses 8–10: your turn'],
    desc: (k, ch, fm, caps) => `Learn to mix the ${k} major and minor pentatonic scales over a 12-bar blues (${ch.join(', ')}), in the ${fm}. Blues backing track at 90 bpm, 10 choruses.

The sound of the blues comes from combining both pentatonics over the same root. Here you see them at once on the neck, in the same position, and the video tells you which one to use in each bar.

👀 What you see on screen
• At the top, the whole 12-bar form with the current chord lit up and the scale that fits it.
• On the neck: root in red, major pentatonic in blue, minor pentatonic in orange. The two notes they share (1 and 5) have a white ring.
• Every note with its name and its interval from the root.

⏱️ The 10 choruses
${caps}

🗺️ The map to get started
Over ${ch[0]} (you're home), major pentatonic. Over ${ch[1]} and ${ch[2]} (you leave home), minor pentatonic. It's not a rule: it's a starting point that works. In the last three choruses you decide.

🎯 How to practise it
1. For the first three choruses, just watch and play each scale on its own.
2. In the map choruses, switch scales right when the chord changes; the video warns you about the next bar.
3. Use the root and the 5th as a bridge: they are in both scales.
4. Once you have it in this shape, move on to the next: the 5 shapes cover the whole neck.

📚 The whole series: (enlace de la lista)

#guitar #blues #pentatonic #improvisation #CAGED #backingtrack`,
  },
  pt: {
    forma: (f, c) => `Forma ${f}${c ? ' fechada' : ''} (CAGED)`,
    title: (k, fm) => `Misture a pentatônica maior e menor sobre um blues em ${k} | ${fm}`,
    caps: ['Contagem de entrada', 'Volta 1: pentatônica maior', 'Volta 2: pentatônica menor', 'Volta 3: as notas em comum', 'Voltas 4–7: um mapa para começar', 'Voltas 8–10: sua vez'],
    desc: (k, ch, fm, caps) => `Aprenda a misturar a pentatônica maior e a menor de ${k} sobre um blues de 12 compassos (${ch.join(', ')}), na ${fm}. Base de blues a 90 bpm, 10 voltas.

O som do blues vem de combinar as duas pentatônicas sobre a mesma tônica. Aqui você vê as duas ao mesmo tempo no braço, na mesma posição, e o vídeo vai dizendo qual usar em cada compasso.

👀 O que você vê na tela
• Em cima, a forma inteira de 12 compassos com o acorde que soa iluminado e a escala que combina com ele.
• No braço: tônica em vermelho, pentatônica maior em azul, pentatônica menor em laranja. As duas notas em comum (1 e 5) têm um aro branco.
• Cada nota com seu nome e seu intervalo em relação à tônica.

⏱️ As 10 voltas
${caps}

🗺️ O mapa para começar
Sobre ${ch[0]} (você está em casa), pentatônica maior. Sobre ${ch[1]} e ${ch[2]} (você sai de casa), pentatônica menor. Não é uma regra: é um ponto de partida que funciona. Nas três últimas voltas quem decide é você.

🎯 Como praticar
1. Nas três primeiras voltas, só observe e toque cada escala separadamente.
2. Nas voltas do mapa, troque de escala bem na troca de acorde; o vídeo avisa o compasso seguinte.
3. Use a tônica e a 5ª como ponte: estão nas duas escalas.
4. Quando sair nesta forma, passe para a próxima: as 5 formas cobrem o braço inteiro.

📚 Toda a série: (enlace de la lista)

#guitarra #blues #pentatônica #improvisação #CAGED #backingtrack`,
  },
  fr: {
    forma: (f, c) => `Forme ${f}${c ? ' fermée' : ''} (CAGED)`,
    title: (k, fm) => `Mélange les pentatoniques majeure et mineure sur un blues en ${k} | ${fm}`,
    caps: ['Décompte', 'Grille 1 : pentatonique majeure', 'Grille 2 : pentatonique mineure', 'Grille 3 : les notes communes', 'Grilles 4–7 : une carte pour commencer', 'Grilles 8–10 : à toi de jouer'],
    desc: (k, ch, fm, caps) => `Apprends à mélanger la pentatonique majeure et la mineure de ${k} sur un blues de 12 mesures (${ch.join(', ')}), dans la ${fm}. Backing track blues à 90 bpm, 10 grilles.

Le son du blues vient du mélange des deux pentatoniques sur la même tonique. Ici tu les vois en même temps sur le manche, dans la même position, et la vidéo t’indique laquelle utiliser à chaque mesure.

👀 Ce que tu vois à l’écran
• En haut, la grille entière de 12 mesures avec l’accord joué allumé et la gamme qui lui va.
• Sur le manche : tonique en rouge, pentatonique majeure en bleu, pentatonique mineure en orange. Les deux notes communes (1 et 5) ont un anneau blanc.
• Chaque note avec son nom et son intervalle par rapport à la tonique.

⏱️ Les 10 grilles
${caps}

🗺️ La carte pour commencer
Sur ${ch[0]} (tu es à la maison), pentatonique majeure. Sur ${ch[1]} et ${ch[2]} (tu sors de la maison), pentatonique mineure. Ce n’est pas une règle : c’est un point de départ qui fonctionne. Dans les trois dernières grilles, c’est toi qui décides.

🎯 Comment s’entraîner
1. Pendant les trois premières grilles, regarde et joue chaque gamme séparément.
2. Dans les grilles de la carte, change de gamme pile au changement d’accord ; la vidéo annonce la mesure suivante.
3. Sers-toi de la tonique et de la quinte comme pont : elles sont dans les deux gammes.
4. Quand ça passe dans cette forme, enchaîne avec la suivante : les 5 formes couvrent tout le manche.

📚 Toute la série : (enlace de la lista)

#guitare #blues #pentatonique #improvisation #CAGED #backingtrack`,
  },
  it: {
    forma: (f, c) => `Forma ${f}${c ? ' chiusa' : ''} (CAGED)`,
    title: (k, fm) => `Mescola la pentatonica maggiore e minore su un blues in ${k} | ${fm}`,
    caps: ['Conteggio iniziale', 'Giro 1: pentatonica maggiore', 'Giro 2: pentatonica minore', 'Giro 3: le note in comune', 'Giri 4–7: una mappa per iniziare', 'Giri 8–10: tocca a te'],
    desc: (k, ch, fm, caps) => `Impara a mescolare la pentatonica maggiore e quella minore di ${k} su un blues di 12 battute (${ch.join(', ')}), nella ${fm}. Base blues a 90 bpm, 10 giri.

Il suono del blues nasce dalla combinazione delle due pentatoniche sulla stessa tonica. Qui le vedi insieme sul manico, nella stessa posizione, e il video ti dice quale usare in ogni battuta.

👀 Cosa vedi sullo schermo
• In alto, l’intero giro di 12 battute con l’accordo che suona illuminato e la scala adatta.
• Sul manico: tonica in rosso, pentatonica maggiore in blu, pentatonica minore in arancione. Le due note in comune (1 e 5) hanno un anello bianco.
• Ogni nota con il suo nome e il suo intervallo rispetto alla tonica.

⏱️ I 10 giri
${caps}

🗺️ La mappa per iniziare
Su ${ch[0]} (sei a casa), pentatonica maggiore. Su ${ch[1]} e ${ch[2]} (esci di casa), pentatonica minore. Non è una regola: è un punto di partenza che funziona. Negli ultimi tre giri decidi tu.

🎯 Come esercitarti
1. Nei primi tre giri guarda e suona ogni scala separatamente.
2. Nei giri della mappa cambia scala proprio al cambio di accordo; il video ti avvisa della battuta successiva.
3. Usa la tonica e la quinta come ponte: sono in tutte e due le scale.
4. Quando ti riesce in questa forma, passa alla successiva: le 5 forme coprono tutto il manico.

📚 Tutta la serie: (enlace de la lista)

#chitarra #blues #pentatonica #improvvisazione #CAGED #backingtrack`,
  },
  de: {
    forma: (f, c) => `${f}-Form${c ? ' geschlossen' : ''} (CAGED)`,
    title: (k, fm) => `Dur- und Moll-Pentatonik mischen über einen Blues in ${k} | ${fm}`,
    caps: ['Einzähler', 'Durchgang 1: Dur-Pentatonik', 'Durchgang 2: Moll-Pentatonik', 'Durchgang 3: die gemeinsamen Töne', 'Durchgänge 4–7: eine Karte für den Einstieg', 'Durchgänge 8–10: du bist dran'],
    desc: (k, ch, fm, caps) => `Lerne, die Dur- und die Moll-Pentatonik von ${k} über einen 12-taktigen Blues (${ch.join(', ')}) zu mischen, in der ${fm}. Blues-Backing-Track mit 90 bpm, 10 Durchgänge.

Der Blues-Sound entsteht, wenn man beide Pentatoniken über demselben Grundton kombiniert. Hier siehst du sie gleichzeitig auf dem Griffbrett, in derselben Lage, und das Video sagt dir, welche du in jedem Takt nimmst.

👀 Was du im Video siehst
• Oben die ganze 12-Takt-Form mit dem aktuellen Akkord hervorgehoben und der passenden Tonleiter.
• Auf dem Griffbrett: Grundton rot, Dur-Pentatonik blau, Moll-Pentatonik orange. Die zwei gemeinsamen Töne (1 und 5) haben einen weißen Ring.
• Jeder Ton mit Namen und Intervall zum Grundton.

⏱️ Die 10 Durchgänge
${caps}

🗺️ Die Karte für den Einstieg
Über ${ch[0]} (du bist zu Hause) Dur-Pentatonik. Über ${ch[1]} und ${ch[2]} (du gehst aus dem Haus) Moll-Pentatonik. Das ist keine Regel, sondern ein Ausgangspunkt, der funktioniert. In den letzten drei Durchgängen entscheidest du.

🎯 So übst du
1. In den ersten drei Durchgängen nur zuschauen und jede Tonleiter einzeln spielen.
2. In den Karten-Durchgängen genau beim Akkordwechsel die Tonleiter wechseln; das Video kündigt den nächsten Takt an.
3. Nutze Grundton und Quinte als Brücke: Sie sind in beiden Tonleitern.
4. Wenn es in dieser Form sitzt, weiter zur nächsten: Die 5 Formen decken das ganze Griffbrett ab.

📚 Die ganze Serie: (enlace de la lista)

#gitarre #blues #pentatonik #improvisation #CAGED #backingtrack`,
  },
};

const plan = [];
Object.entries(KEYS).forEach(([k, ch], dia) => {
  // 11-15 (Alberto, al ver el plan de una al día): "lo que sustituye a lo antiguo lo quiero ir sacando rápido" →
  // POR_DIA tonalidades al día, la segunda una hora después de la primera.
  const d = new Date(`${DESDE}T${HORA}:00Z`); d.setUTCDate(d.getUTCDate() + Math.floor(dia / POR_DIA)); d.setUTCHours(d.getUTCHours() + (dia % POR_DIA));
  const publishAtUTC = d.toISOString().replace('.000Z', 'Z');
  const stems = [];
  for (const f of FORMAS) for (const c of [false, true]) {
    const stem = `MezclaPentatonicas_${k}_Forma${f}${c ? '_Cerrada' : ''}`;
    if (fs.existsSync(path.join(DIR, stem + '.mp4'))) stems.push({ stem, f, c });
  }
  if (stems.length !== 6) throw new Error(`${k}: esperaba 6 vídeos y hay ${stems.length}`);
  stems.forEach(({ stem, f, c }, i) => {
    const txt = (l) => { const fm = T[l].forma(f, c); return { title: T[l].title(k, fm), description: T[l].desc(k, ch, fm, CAPS.map(([s, n]) => `${mmss(s)} ${T[l].caps[n]}`).join('\n')) }; };
    const es = txt('es'); const localizations = {};
    for (const l of ['en', 'pt', 'fr', 'it', 'de']) localizations[l] = txt(l);
    for (const t of [es, ...Object.values(localizations)]) if (t.title.length > 100) throw new Error('título de más de 100: ' + t.title);
    const thumb = path.join(MIN, stem + '.jpg');
    if (!fs.existsSync(thumb)) throw new Error('falta la miniatura ' + thumb);
    plan.push({ stem, file: path.join(DIR, stem + '.mp4'), thumb, title: es.title, description: es.description, localizations,
      tags: ['guitarra', 'blues', 'pentatónica mayor', 'pentatónica menor', 'mezcla de pentatónicas', 'combinar pentatónicas', 'improvisación', `blues en ${k}`, 'blues de 12 compases', 'CAGED', `forma ${f}`, 'backing track', '90 bpm', 'guitar', 'major and minor pentatonic', 'blues guitar lesson'],
      listas: [LISTA], publishAtUTC, feed: i === 0 });
  });
});
const out = path.join(DIR, 'plan-mezcla-pentatonicas.json');
fs.writeFileSync(out, JSON.stringify(plan, null, 1));
console.log(out, plan.length, 'vídeos');
for (const e of plan.filter((e) => e.feed)) console.log(`  ${e.publishAtUTC}  ${e.title}  (${e.title.length} car.)`);
console.log('  título más largo:', Math.max(...plan.flatMap((e) => [e.title, ...Object.values(e.localizations).map((x) => x.title)]).map((t) => t.length)));
