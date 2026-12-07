#!/usr/bin/env node
/*
 * Cambia "Mezcla…" por "Combina…" en los títulos de los 42 vídeos de la serie "Mezcla de pentatónicas sobre un
 * blues" (catalog-mezcla-pentatonicas.js), en español y en los 5 idiomas de 'localizations'.
 * Alberto (12-01): "No me gusta la palabra mezcla, sería más bien Combina. Ya he visto alguna lista que usa mezcla
 * y no me convence" → la serie nueva de escalas de blues se llama "Combina…" y los 42 ya publicados se igualan.
 *
 * Cambia el TÍTULO de cada idioma (solo si empieza exactamente por el texto viejo) y el verbo de la descripción (DESC) (lo que no encaje, p. ej.
 * un título retocado a mano en Studio, se salta y se avisa). Reenvía el snippet completo (descripción, etiquetas,
 * categoría, idiomas) tal como lo devuelve la API, para no borrar nada (gotcha de catalog-youtube-video.js); la
 * parte 'status' no se toca, así que la fecha de publicación y la privacidad quedan igual.
 * Cuota: 1 unidad por lectura de 50 + 50 por vídeo actualizado (~2.150 los 42). Reanudable (fichero de hechos).
 *
 * Uso:
 *   node scripts/retitular-combina-pentatonicas.js --sin-api      # muestra los títulos nuevos (desde el plan local)
 *   node scripts/retitular-combina-pentatonicas.js --dry-run      # lee los vídeos de YouTube (1 unidad) sin escribir
 *   node scripts/retitular-combina-pentatonicas.js                # aplica
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const a = {};
for (let i = 2; i < process.argv.length; i++) { const k = process.argv[i]; if (k.startsWith('--')) a[k.slice(2)] = (process.argv[i + 1] && !process.argv[i + 1].startsWith('--')) ? process.argv[++i] : true; }
// 12-03: la carpeta se mudó de Descargas al disco externo (vídeos ya subidos); se busca primero en el disco.
const DIR = [path.join('/Volumes/BanetMasa/CanalGuitarra/Generador vídeos Claude/Blues', 'BluesMayorG90bpm_ParaMezclaPentatonicas/MezclaPentatonicas'),
  path.join(os.homedir(), 'Downloads/BluesMayorG90bpm_ParaMezclaPentatonicas/MezclaPentatonicas')].find((d) => fs.existsSync(d)) || '(disco BanetMasa sin montar)';
const IDS = path.join(DIR, 'ids-mezcla.json');
const HECHOS = path.join(DIR, 'retitular-combina.hechos.json');

// idioma → [inicio viejo, inicio nuevo]. Lo que va detrás ("… sobre un blues en G | Forma E (CAGED)") no cambia,
// salvo en alemán, donde el verbo va detrás del complemento y se cambia "mischen" por "kombinieren".
const CAMBIOS = {
  es: ['Mezcla la pentatónica mayor y menor', 'Combina la pentatónica mayor y menor'],
  en: ['Mix the Major and Minor Pentatonic', 'Combine the Major and Minor Pentatonic'],
  pt: ['Misture a pentatônica maior e menor', 'Combine a pentatônica maior e menor'],
  fr: ['Mélange les pentatoniques majeure et mineure', 'Combine les pentatoniques majeure et mineure'],
  it: ['Mescola la pentatonica maggiore e minore', 'Combina la pentatonica maggiore e minore'],
  de: ['Dur- und Moll-Pentatonik mischen', 'Dur- und Moll-Pentatonik kombinieren'],
};
// Descripción (Alberto 12-03: "sí, cambia descripción"): solo el verbo de la primera frase; en francés también "du
// mélange des deux" del segundo párrafo. Lo demás de la descripción (enlaces, capítulos, etiquetas) no se toca.
const DESC = {
  es: [['Aprende a mezclar', 'Aprende a combinar']],
  en: [['Learn to mix', 'Learn to combine']],
  pt: [['Aprenda a misturar', 'Aprenda a combinar']],
  fr: [['Apprends à mélanger', 'Apprends à combiner'], ['vient du mélange des deux', 'vient de la combinaison des deux']],
  it: [['Impara a mescolare', 'Impara a combinare']],
  de: [[' zu mischen,', ' zu kombinieren,']],
};
function nuevaDesc(l, d) {
  if (!d || !DESC[l]) return null;
  let n = d;
  for (const [x, y] of DESC[l]) n = n.split(x).join(y);
  return n === d ? null : n;
}
function nuevoTitulo(l, t) {
  const c = CAMBIOS[l];
  if (!c || !t || !t.startsWith(c[0])) return null;
  const n = c[1] + t.slice(c[0].length);
  if (n.length > 100) throw new Error(`título de más de 100 (${l}): ${n}`);
  return n;
}

async function main() {
  if (a['sin-api']) {
    const plan = require(path.join(DIR, 'plan-mezcla-pentatonicas.json'));
    let ok = 0, max = 0;
    for (const e of plan) {
      const t = { es: e.title, ...Object.fromEntries(Object.entries(e.localizations).map(([l, x]) => [l, x.title])) };
      for (const [l, v] of Object.entries(t)) { const n = nuevoTitulo(l, v); if (!n) console.log(`  NO ENCAJA ${e.stem} ${l}: ${v}`); else { ok++; max = Math.max(max, n.length); } }
    }
    const e = plan[0];
    console.log(`${plan.length} vídeos · ${ok} títulos cambiarían · más largo ${max} car.\nEjemplo (${e.stem}):`);
    console.log(`  es: ${nuevoTitulo('es', e.title)}`);
    for (const [l, x] of Object.entries(e.localizations)) console.log(`  ${l}: ${nuevoTitulo(l, x.title)}`);
    let nd = 0; for (const x of plan) { if (nuevaDesc('es', x.description)) nd++; for (const [l, y] of Object.entries(x.localizations)) if (nuevaDesc(l, y.description)) nd++; }
    console.log(`Descripciones que cambiarían: ${nd} de ${plan.length * 6}. Ejemplo:`);
    console.log('  es: ' + nuevaDesc('es', e.description).split('\n')[0]);
    for (const [l, x] of Object.entries(e.localizations)) console.log(`  ${l}: ` + (nuevaDesc(l, x.description) || '(igual)').split('\n')[0]);
    return;
  }

  const { google } = require('googleapis');
  const { loadOAuthClient } = require('./upload-youtube');
  const root = path.resolve(__dirname, '..');
  const auth = await loadOAuthClient(path.join(root, 'scripts/lib/youtube-oauth-client.json'), path.join(root, 'scripts/.youtube-token.json'));
  const yt = google.youtube({ version: 'v3', auth });
  const ids = Object.values(JSON.parse(fs.readFileSync(IDS, 'utf8')));
  const hechos = fs.existsSync(HECHOS) ? JSON.parse(fs.readFileSync(HECHOS, 'utf8')) : {};
  const vids = [];
  for (let i = 0; i < ids.length; i += 50) vids.push(...(await yt.videos.list({ part: ['snippet', 'localizations'], id: ids.slice(i, i + 50) })).data.items);
  if (vids.length !== ids.length) console.log(`AVISO: ${ids.length} ids y YouTube devuelve ${vids.length}`);
  let n = 0;
  for (const v of vids) {
    if (hechos[v.id]) continue;
    const sn = v.snippet, loc = JSON.parse(JSON.stringify(v.localizations || {}));
    const tEs = nuevoTitulo('es', sn.title), dEs = nuevaDesc('es', sn.description);
    const cambios = [];
    if (tEs || dEs) cambios.push('es');
    for (const l of Object.keys(loc)) {
      const t = nuevoTitulo(l, loc[l].title), d = nuevaDesc(l, loc[l].description);
      if (d) loc[l].description = d;
      if (t) loc[l].title = t;
      if (t || d) cambios.push(l);
      else if (l !== 'es' && !loc[l].title.startsWith(CAMBIOS[l] ? CAMBIOS[l][1] : '\u0000')) console.log(`  ${v.id} ${l} no encaja, se deja: ${loc[l].title}`);
    }
    // La localización 'es' (si existe) repite el título por defecto: se iguala para que no quede el viejo.
    if (loc.es && tEs) loc.es.title = tEs;
    if (loc.es && dEs) loc.es.description = dEs;
    if (!cambios.length) { console.log(`  ${v.id} sin nada que cambiar: ${sn.title}`); hechos[v.id] = 'ya'; continue; }
    if (a['dry-run']) { console.log(`[dry] ${v.id} [${cambios.join(' ')}] ${tEs || sn.title}`); n++; continue; }
    try {
      await yt.videos.update({ part: ['snippet', 'localizations'], requestBody: { id: v.id,
        snippet: { title: tEs || sn.title, description: dEs || sn.description, tags: sn.tags || [], categoryId: sn.categoryId, defaultLanguage: sn.defaultLanguage || 'es', ...(sn.defaultAudioLanguage ? { defaultAudioLanguage: sn.defaultAudioLanguage } : {}) },
        localizations: loc } });
    } catch (e) {
      if (/quota/i.test(String(e.message))) { console.log('Cuota agotada: se sigue mañana (reanudable).'); break; }
      console.log(`  ERROR ${v.id}: ${e.message}`); continue;
    }
    hechos[v.id] = cambios; n++;
    fs.writeFileSync(HECHOS, JSON.stringify(hechos, null, 1));
    console.log(`✓ ${n} ${v.id} [${cambios.join(' ')}] ${tEs || sn.title}`);
  }
  console.log(`Hechos en esta pasada: ${n}. Total: ${Object.keys(hechos).length}/${ids.length}.`);
}
main().catch((e) => { console.error(e.message || e); process.exit(1); });
