#!/usr/bin/env node
// Crea una sección de varias listas en la página de inicio del canal (12-05, Alberto aprueba agrupar la técnica:
// "una lista de listas sobre técnica" → como YouTube no anida listas, una sección "Técnica" con sus listas: Sweep
// picking, Púa alterna, Ligados y trinos, Bending y vibrato, Calentamiento, Spider…). Para añadir listas después:
// add-playlist-to-section.js. Si la sección ya existe (mismo título), solo añade las que falten.
// Uso: node scripts/create-channel-section.js --titulo Técnica --listas "Sweep picking,Otra lista" [--dry-run]   (~50 u)
const path = require('path');
const { google } = require('googleapis');
const { loadOAuthClient } = require('./upload-youtube');
const a = {}; process.argv.slice(2).forEach((x, i, v) => { if (x.startsWith('--')) a[x.slice(2)] = v[i + 1] && !v[i + 1].startsWith('--') ? v[i + 1] : true; });
(async () => {
  const auth = await loadOAuthClient(path.join(__dirname, 'lib/youtube-oauth-client.json'), path.join(__dirname, '.youtube-token.json'));
  const yt = google.youtube({ version: 'v3', auth });
  const listas = new Map(); let t;
  do { const r = await yt.playlists.list({ part: ['snippet'], mine: true, maxResults: 50, pageToken: t }); r.data.items.forEach(p => listas.set(p.snippet.title, p.id)); t = r.data.nextPageToken; } while (t);
  const ids = String(a.listas).split(',').map(x => x.trim()).map(n => { if (!listas.has(n)) throw new Error('No existe la lista: ' + n); return listas.get(n); });
  const secs = (await yt.channelSections.list({ part: ['snippet', 'contentDetails'], mine: true })).data.items;
  const ya = secs.find(s => s.snippet.title === a.titulo);
  if (ya) { const pl = ya.contentDetails.playlists || [], nuevas = ids.filter(i => !pl.includes(i)); if (!nuevas.length) return console.log('Ya estaba todo.');
    if (a['dry-run']) return console.log('(prueba) añadiría', nuevas);
    await yt.channelSections.update({ part: ['snippet', 'contentDetails'], requestBody: { id: ya.id, snippet: ya.snippet, contentDetails: { playlists: [...pl, ...nuevas] } } });
    return console.log('✓ añadidas a', a.titulo, nuevas.join(' ')); }
  console.log(`Secciones ahora: ${secs.length}`);
  if (a['dry-run']) return console.log('(prueba) crearía', a.titulo, ids);
  const r = await yt.channelSections.insert({ part: ['snippet', 'contentDetails'], requestBody: { snippet: { type: 'multiplePlaylists', title: a.titulo, position: secs.length }, contentDetails: { playlists: ids } } });
  console.log('✓ sección creada', r.data.id, a.titulo, ids.join(' '));
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
