#!/usr/bin/env node
// Mete una lista en la sección de la página de inicio del canal donde ya está otra lista (justo detrás de ella).
//
// Por qué (Alberto, 11-16): al separar "Arpegios de triadas" en sueltos y "… en la escala", la lista nueva tiene que
// salir en la portada del canal junto a "Arpegios de 7ª en la escala". Studio no edita secciones; solo la API
// (channelSections.update, ~50 unidades). Una sección con una lista vacía da "One or more channels are not active".
//
// Uso: node scripts/add-playlist-to-section.js --junto-a <idListaQueYaEstá> --nueva <idListaNueva> [--dry-run]
const path = require('path');
const { google } = require('googleapis');
const { loadOAuthClient } = require('./upload-youtube');

const a = {}; process.argv.slice(2).forEach((x, i, v) => { if (x.startsWith('--')) a[x.slice(2)] = v[i + 1] && !v[i + 1].startsWith('--') ? v[i + 1] : true; });
if (!a['junto-a'] || !a.nueva) { console.error('Faltan --junto-a o --nueva'); process.exit(1); }

(async () => {
  const auth = await loadOAuthClient(path.join(__dirname, 'lib/youtube-oauth-client.json'), path.join(__dirname, '.youtube-token.json'));
  const yt = google.youtube({ version: 'v3', auth });
  const r = await yt.channelSections.list({ part: ['snippet', 'contentDetails'], mine: true });
  const s = r.data.items.find((x) => (x.contentDetails?.playlists || []).includes(a['junto-a']));
  if (!s) {
    console.log('Ninguna sección tiene', a['junto-a'] + '. Secciones:');
    r.data.items.forEach((x) => console.log(' ', x.id, x.snippet.type, x.snippet.title || '', (x.contentDetails?.playlists || []).length));
    process.exit(1);
  }
  const pl = s.contentDetails.playlists;
  console.log('Sección:', s.snippet.title, '·', pl.length, 'listas');
  if (pl.includes(a.nueva)) return console.log('Ya estaba.');
  pl.splice(pl.indexOf(a['junto-a']) + 1, 0, a.nueva);
  if (a['dry-run']) return console.log('(prueba) quedaría:', pl.join(' '));
  await yt.channelSections.update({ part: ['snippet', 'contentDetails'], requestBody: { id: s.id, snippet: s.snippet, contentDetails: { playlists: pl } } });
  const v = (await yt.channelSections.list({ part: ['contentDetails'], id: [s.id] })).data.items[0];
  console.log('✓ ahora', v.contentDetails.playlists.length, 'listas; posición', v.contentDetails.playlists.indexOf(a.nueva) + 1);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
