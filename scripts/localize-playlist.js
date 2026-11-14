#!/usr/bin/env node
/*
 * Pone título y descripción de una o varias LISTAS en todos los idiomas del canal (en/pt/fr/it/de, decisión
 * de Alberto 11-04: todo lleva los 5 idiomas, también las listas). Studio no deja traducir listas, solo la API.
 * Entrada: JSON [{ id, es: {title, description}, en: {...}, pt: {...}, fr: {...}, it: {...}, de: {...} }].
 * playlists.update REEMPLAZA el snippet entero: se manda el español como snippet (defaultLanguage 'es') y el
 * resto en localizations. ~50 unidades de cuota por lista.
 *
 * Uso: node scripts/localize-playlist.js <listas.json> [--dry-run]
 */
const path = require('path');
const fs = require('fs');
const { google } = require('googleapis');
const { loadOAuthClient } = require('./upload-youtube');

const DRY = process.argv.includes('--dry-run');
const file = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (!file) { console.error('Uso: node scripts/localize-playlist.js <listas.json> [--dry-run]'); process.exit(1); }
const LANGS = ['en', 'pt', 'fr', 'it', 'de'];

(async () => {
  const listas = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const l of listas) {
    const falta = ['es', ...LANGS].filter((k) => !l[k] || !l[k].title);
    if (falta.length) throw new Error(`${l.id}: faltan idiomas ${falta.join(', ')}`);
    for (const k of ['es', ...LANGS]) {
      if (l[k].title.length > 150) throw new Error(`${l.id} ${k}: título de ${l[k].title.length} caracteres (máx. 150)`);
      if ((l[k].description || '').length > 5000) throw new Error(`${l.id} ${k}: descripción demasiado larga`);
    }
  }
  if (DRY) { for (const l of listas) console.log(`[dry] ${l.id}: ${['es', ...LANGS].map((k) => `${k} "${l[k].title}"`).join(' · ')}`); return; }
  const ROOT = path.resolve(__dirname, '..');
  const auth = await loadOAuthClient(path.join(ROOT, 'scripts/lib/youtube-oauth-client.json'), path.join(ROOT, 'scripts/.youtube-token.json'));
  const yt = google.youtube({ version: 'v3', auth });
  for (const l of listas) {
    const localizations = Object.fromEntries(LANGS.map((k) => [k, { title: l[k].title, description: l[k].description || '' }]));
    await yt.playlists.update({ part: ['snippet', 'localizations'], requestBody: { id: l.id,
      snippet: { title: l.es.title, description: l.es.description || '', defaultLanguage: 'es' }, localizations } });
    const r = await yt.playlists.list({ part: ['snippet', 'localizations'], id: [l.id] });
    const p = r.data.items[0];
    console.log(`✓ ${l.id} "${p.snippet.title}" — idiomas: ${Object.keys(p.localizations || {}).sort().join(', ')}`);
  }
})().catch((e) => { console.error('ERROR', e.message); process.exitCode = 1; });
