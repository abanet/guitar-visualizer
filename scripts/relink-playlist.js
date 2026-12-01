#!/usr/bin/env node
// Cambia en la descripción (y en todas sus traducciones) de unos vídeos el enlace a una lista por el de otra.
//
// Por qué (Alberto, 11-16): "Arpegios de triadas" mezclaba los arpegios sueltos con los de recorrer la escala; los de
// la escala pasaron a "Arpegios de triadas en la escala", pero sus descripciones siguen diciendo "Todas las
// tonalidades…" con el enlace a la lista vieja. Por Studio serían 66 vídeos × 6 idiomas a mano.
//
// Uso: node scripts/relink-playlist.js --de <idListaVieja> --a <idListaNueva> --ids <json con [videoId…]> [--dry-run]
// Coste: 1 unidad por cada 50 vídeos leídos + 50 por vídeo actualizado. Reanudable: anota los hechos en <ids>.hechos.json.
const fs = require('fs');
const path = require('path');
const { google } = require('googleapis');
const { loadOAuthClient } = require('./upload-youtube');

const a = {}; process.argv.slice(2).forEach((x, i, v) => { if (x.startsWith('--')) a[x.slice(2)] = v[i + 1] && !v[i + 1].startsWith('--') ? v[i + 1] : true; });
if (!a.de || !a.a || !a.ids) { console.error('Faltan --de, --a o --ids'); process.exit(1); }
const ids = JSON.parse(fs.readFileSync(path.resolve(a.ids), 'utf8'));
const fHechos = path.resolve(a.ids).replace(/\.json$/, '') + '.hechos.json';
const hechos = fs.existsSync(fHechos) ? JSON.parse(fs.readFileSync(fHechos, 'utf8')) : {};

(async () => {
  const auth = await loadOAuthClient(path.join(__dirname, 'lib/youtube-oauth-client.json'), path.join(__dirname, '.youtube-token.json'));
  const yt = google.youtube({ version: 'v3', auth });
  const faltan = ids.filter((id) => !hechos[id]);
  let n = 0, sin = 0;
  for (let i = 0; i < faltan.length; i += 50) {
    const r = await yt.videos.list({ part: ['snippet', 'localizations'], id: faltan.slice(i, i + 50) });
    for (const v of r.data.items) {
      const cambia = (s) => (s || '').split(a.de).join(a.a);
      const sn = v.snippet, loc = v.localizations || {};
      const tocadas = [sn.description, ...Object.values(loc).map((l) => l.description)].filter((d) => (d || '').includes(a.de)).length;
      if (!tocadas) { sin++; hechos[v.id] = 'sin enlace'; continue; }
      const snippet = { title: sn.title, description: cambia(sn.description), categoryId: sn.categoryId, tags: sn.tags, defaultLanguage: sn.defaultLanguage, defaultAudioLanguage: sn.defaultAudioLanguage };   // lo que no se manda, la API lo borra
      const localizations = Object.fromEntries(Object.entries(loc).map(([k, l]) => [k, { title: l.title, description: cambia(l.description) }]));
      if (a['dry-run']) { console.log('  (prueba)', v.id, sn.title.slice(0, 60), '·', tocadas, 'textos'); continue; }
      await yt.videos.update({ part: ['snippet', 'localizations'], requestBody: { id: v.id, snippet, localizations } });
      hechos[v.id] = new Date().toISOString(); n++;
      fs.writeFileSync(fHechos, JSON.stringify(hechos, null, 1));
      console.log('✓', v.id, sn.title.slice(0, 60), '·', tocadas, 'textos');
    }
  }
  fs.writeFileSync(fHechos, JSON.stringify(hechos, null, 1));
  console.log(`Actualizados ahora: ${n} · sin el enlace: ${sin} · hechos en total: ${Object.keys(hechos).length}/${ids.length}`);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
