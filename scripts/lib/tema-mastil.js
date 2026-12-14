// Mástil 0-12 de los vídeos "toca e improvisa" (carretera-frame.html y tema-frame.html), 12-14.
// Alberto: "muchos colores en las notas del mástil, y no hay esa transparencia acristalada que tenemos en otras
// ocasiones. Y quizás hay que usar lo del aro blanco en las notas que se van a quedar y usar notas fantasmas para las
// que van a venir". Por eso:
//  · Estilo acristalado de la app (forceOwnNoteStyle): relleno translúcido SIN base opaca, el mástil se ve a través;
//    solo rojo (raíz del acorde) y azul (resto del acorde).
//  · En la anticipación (último tramo antes del cambio): aro blanco en las notas que se quedan en el acorde siguiente y
//    fantasmas (borde discontinuo; rojo si es su raíz) en las que van a entrar.
//  · El resto de la escala, puntos pequeños sin letra; la tónica del tema siempre roja (aro rojo).
//  · Nombre de la nota dentro; intervalo en un circulito pequeño (amarillo, como en los licks).
const IV_NOM = { 0: 'R', 3: 'b3', 4: '3', 6: 'b5', 7: '5', 9: '6', 10: 'b7', 11: '7' };
function mastilSVG(o) {
  // o: { W, H, xa, xb, ya, yb, R, esc, tonica, ac (parse del acorde), sig (parse del siguiente o null), nom (nombres), num }
  const { W, H, xa, xb, ya, yb, R, esc, tonica, ac, sig, nom } = o, fw = (xb - xa) / 12.5, sh = (yb - ya) / 5, OPEN = [40, 45, 50, 55, 59, 64];
  const xf = f => xa + (f + .5) * fw, papel = (a, pc) => { const i = a.tonos.indexOf(pc); return i < 0 ? '' : IV_NOM[a.iv[i]] || ''; };
  let s = '';
  for (const f of [3, 5, 7, 9]) s += `<circle cx="${xf(f) - fw / 2}" cy="${(ya + yb) / 2}" r="8" fill="rgba(255,255,255,.12)"/>`;
  for (const y of [ya + sh * 1.5, ya + sh * 3.5]) s += `<circle cx="${xf(12) - fw / 2}" cy="${y}" r="8" fill="rgba(255,255,255,.12)"/>`;
  for (let f = 0; f <= 12; f++) { s += `<line x1="${xf(f)}" x2="${xf(f)}" y1="${ya}" y2="${yb}" stroke="rgba(255,255,255,${f === 0 ? .85 : .25})" stroke-width="${f === 0 ? 6 : 2}"/>`;
    if (f && o.num !== false) s += `<text x="${xf(f) - fw / 2}" y="${H - 6}" text-anchor="middle" font-size="15" font-weight="700" fill="rgba(255,255,255,${[3, 5, 7, 9, 12].includes(f) ? .55 : .2})">${f}</text>`; }
  for (let i = 0; i < 6; i++) s += `<line x1="${xa}" x2="${xb}" y1="${ya + i * sh}" y2="${ya + i * sh}" stroke="rgba(255,255,255,${(.62 - (5 - i) * .05).toFixed(2)})" stroke-width="${(1.3 + i * .55).toFixed(2)}"/>`;
  const badge = (x, y, t, dim) => t ? `<circle cx="${x + R * .82}" cy="${y - R * .82}" r="${R * .46}" fill="rgba(20,20,20,.78)" stroke="rgba(255,255,255,.4)" stroke-width="1" opacity="${dim ? .6 : 1}"/><text x="${x + R * .82}" y="${y - R * .82 + 4}" text-anchor="middle" font-size="${t.length > 1 ? 10 : 12}" font-weight="700" fill="#ffd640" opacity="${dim ? .6 : 1}">${t}</text>` : '';
  // v2 (12-14, Alberto: "no sé si el baile de notas aporta algo… habría que mantener la escala con la que se puede
  // improvisar y destacar sobre ella las notas del acorde que suena, y si aparece una nota que no es de la escala
  // pintarla de alguna forma destacada… no hay quien lo siga"): la ESCALA DEL TEMA queda fija (mismas notas, mismo sitio,
  // con nombre); el acorde solo ENCIENDE las suyas (relleno pleno, aro blanco, intervalo); la tónica siempre roja; una
  // nota del acorde FUERA de la escala, dorada con brillo. Sin fantasmas ni aros de anticipación (o.sig se ignora).
  let fondo = '', fant = '', frente = '';
  for (let i = 0; i < 6; i++) for (let f = 0; f <= 12; f++) {
    const pc = (OPEN[5 - i] + f) % 12, x = f === 0 ? xa + .05 * fw : xf(f) - fw / 2, y = ya + i * sh;
    const on = ac.tonos.includes(pc), enEsc = esc.includes(pc), ton = pc === tonica, fs = nom[pc].length > 1 ? 18 : 21;
    if (!on && !enEsc) continue;
    if (on && !enEsc) {   // nota del acorde fuera de la escala
      frente += `<circle cx="${x}" cy="${y}" r="${R + 7}" fill="rgba(255,196,40,.22)"/><circle cx="${x}" cy="${y}" r="${R}" fill="rgba(255,190,40,.62)" stroke="#fff" stroke-width="3"/>`;
      frente += `<text x="${x}" y="${y + 7}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="#fff">${nom[pc]}</text>` + badge(x, y, papel(ac, pc), false); continue; }
    if (on) { frente += `<circle cx="${x}" cy="${y}" r="${R}" fill="${ton ? 'rgba(229,57,53,.62)' : 'rgba(38,198,218,.62)'}" stroke="#fff" stroke-width="3"/>`;
      frente += `<text x="${x}" y="${y + 7}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="#fff">${nom[pc]}</text>` + badge(x, y, papel(ac, pc), false); }
    else fondo += `<circle cx="${x}" cy="${y}" r="${R * .82}" fill="${ton ? 'rgba(229,57,53,.32)' : 'rgba(38,198,218,.16)'}" stroke="${ton ? 'rgba(255,90,100,.8)' : 'rgba(255,255,255,.22)'}" stroke-width="${ton ? 2.5 : 1}"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="${fs - 3}" font-weight="700" fill="rgba(255,255,255,${ton ? .85 : .55})">${nom[pc]}</text>`;
  }
  return s + fondo + fant + frente;
}
