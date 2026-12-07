// Librería de FINALES del Spider (12-03, Alberto: "los ejercicios podrían terminar con alguna animación bonita en la que
// las bolas hagan algún espectáculo o animación tipo premio… en cada vídeo puede ser diferente para que haya curiosidad
// por llegar al final… una librería de finales para en cada ejercicio elegir uno").
//
// Se carga en la página del fotograma (_proto-tecnica-frame.html, ya pintada con el mástil limpio) y dibuja en un
// <canvas> encima. Todo es función del tiempo t (s) y de un azar con semilla: el mismo t da siempre el mismo dibujo,
// así cada fotograma se calcula suelto. window.FINAL.prepara(G) y window.FINAL.dibuja(nombre, t).
//   G = { balls: [{ s, f, label }] (la última posición tocada), seq (nº de secuencia), fretMin, fretMax,
//         img (dataURL del último fotograma tocado: se funde al empezar), banner: [línea 1, línea 2] }
// Cada final: { dur, banner (s en que sale el letrero), notas(G) → [{ t, midi }] (sonido), draw(c, t, G) }.
(function () {
  const W = 1600, H = 900, TOP = 212, GAP = 58, LEFT = 150, RIGHT = 1450, R = 26;
  let G, cv, c, img;
  const xOf = f => LEFT + (f - G.fretMin + 0.5) * (RIGHT - LEFT) / (G.fretMax - G.fretMin + 1);
  const yOf = s => TOP + (5 - s) * GAP;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, x) => a + (b - a) * x;
  const eIO = x => (x = clamp(x), x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const eOut = x => 1 - Math.pow(1 - clamp(x), 3);
  const eBack = x => { x = clamp(x); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hsl = (h, s = 90, l = 60, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
  const TEAL = 'rgba(38,198,218,.5)', GOLD = '#e2b34f';

  // Bola como las del vídeo (relleno, borde blanco fino, número del dedo); glow opcional.
  function ball(x, y, r, fill, label, a = 1, glow = 0, glowCol) {
    if (a <= 0 || r <= 0.5) return;
    c.save(); c.globalAlpha = clamp(a);
    if (glow) { c.shadowBlur = glow; c.shadowColor = glowCol || fill; }
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = '#0d0d0d'; c.fill();
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill();
    c.shadowBlur = 0; c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.55)'; c.stroke();
    if (label && r > 12) { c.fillStyle = '#fff'; c.font = `700 ${Math.round(r * .92)}px Helvetica, Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, x, y + 1); }
    c.restore();
  }
  function dot(x, y, r, col, a = 1, glow = 0) { if (a <= 0 || r <= 0) return; c.save(); c.globalAlpha = clamp(a); if (glow) { c.shadowBlur = glow; c.shadowColor = col; } c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill(); c.restore(); }
  function star(x, y, r, col, a = 1, rot = 0, puntas = 5) {
    c.save(); c.globalAlpha = clamp(a); c.translate(x, y); c.rotate(rot); c.beginPath();
    for (let i = 0; i < puntas * 2; i++) { const rr = i % 2 ? r * .45 : r, an = i * Math.PI / puntas - Math.PI / 2; c.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
    c.closePath(); c.fillStyle = col; c.shadowBlur = r; c.shadowColor = col; c.fill(); c.restore();
  }
  // Destellos en cruz (brillo de premio).
  function sparkle(x, y, r, a, col = '#fff') { if (a <= 0) return; c.save(); c.globalAlpha = clamp(a); c.strokeStyle = col; c.lineWidth = 2.5; c.shadowBlur = 12; c.shadowColor = col;
    c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.lineTo(x, y + r); c.stroke(); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - r * .5, y - r * .5); c.lineTo(x + r * .5, y + r * .5); c.moveTo(x + r * .5, y - r * .5); c.lineTo(x - r * .5, y + r * .5); c.stroke(); c.restore(); }
  function rrect(x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  // Letrero final común: aparece con rebote, con brillo que lo recorre y destellos alrededor.
  function banner(tt, y = 655) {
    if (tt < 0) return;
    const k = eBack(tt / .55), [l1, l2] = G.banner;
    c.save(); c.translate(800, y); c.scale(k, k);
    c.font = '900 58px Arial'; const w = Math.max(c.measureText(l1).width + 90, 760);
    c.shadowBlur = 40; c.shadowColor = 'rgba(226,179,79,.8)'; rrect(-w / 2, -62, w, 124, 22);
    const gr = c.createLinearGradient(0, -62, 0, 62); gr.addColorStop(0, '#ffe08a'); gr.addColorStop(1, '#d99a2b'); c.fillStyle = gr; c.fill();
    c.shadowBlur = 0; c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke();
    c.save(); rrect(-w / 2, -62, w, 124, 22); c.clip(); const sx = -w / 2 - 200 + ((tt * 700) % (w + 600)); const sg = c.createLinearGradient(sx, 0, sx + 160, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.55)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = sg; c.fillRect(-w / 2, -62, w, 124); c.restore();
    c.fillStyle = '#1a1206'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(l1, 0, -14);
    c.font = '700 26px Arial'; c.fillStyle = 'rgba(30,20,5,.85)'; c.fillText(l2, 0, 34);
    c.restore();
    const r = rng(77); for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = 420 + r() * 120, ph = r() * 6; sparkle(800 + Math.cos(a) * d, y + Math.sin(a) * d * .28, 10 + r() * 10, Math.max(0, Math.sin(tt * 4 + ph)) * clamp(tt * 2)); }
  }
  // Fundido del último fotograma tocado (la tablatura y la escalera se van; las bolas siguen en su sitio).
  function base(t, d = .6) { if (img && t < d) { c.globalAlpha = 1 - t / d; c.drawImage(img, 0, 0, W, H); c.globalAlpha = 1; } }
  // Bolas de la última posición en su sitio (antes de que empiece el número).
  const sitio = b => ({ x: xOf(b.f), y: yOf(b.s) });
  const todasPos = () => { const out = []; for (let f = Math.max(1, G.fretMin); f <= Math.min(12, G.fretMax); f++) for (let s = 0; s < 6; s++) out.push({ f, s, x: xOf(f), y: yOf(s) }); return out; };
  // Arpegio ascendente y rasgueo final (Mi mayor) para los finales que no traen el suyo.
  const ARP = [52, 56, 59, 64, 68, 71, 76, 80, 83, 88], ACORDE = [40, 47, 52, 56, 59, 64];
  const notasStd = (t0, t1, tb, n = 10) => [...ARP.slice(0, n).map((m, i) => ({ t: t0 + (t1 - t0) * i / Math.max(1, n - 1), midi: m })), ...ACORDE.map((m, i) => ({ t: tb + i * .018, midi: m, fin: true }))];
  // Texto grande (número de secuencia, etc.) en matriz de puntos 5×7.
  const FONT = { 0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'], 1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'], 2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
    3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'], 4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], 5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'], 7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'], 8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'], 9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'] };
  function puntosTexto(txt, cx, cy, paso) { const pts = [], cols = txt.length * 6 - 1; [...txt].forEach((ch, k) => FONT[ch].forEach((row, j) => [...row].forEach((v, i) => { if (v === '1') pts.push({ x: cx + (k * 6 + i - (cols - 1) / 2) * paso, y: cy + (j - 3) * paso }); }))); return pts; }
  // Reparte n puntos a lo largo de un contorno cerrado (lista de vértices).
  function porContorno(V, n) { const L = []; let tot = 0; V.forEach((p, i) => { const q = V[(i + 1) % V.length], d = Math.hypot(q.x - p.x, q.y - p.y); L.push(d); tot += d; });
    const out = []; for (let k = 0; k < n; k++) { let d = tot * k / n, i = 0; while (d > L[i]) d -= L[i++]; const p = V[i], q = V[(i + 1) % V.length]; out.push({ x: lerp(p.x, q.x, d / L[i]), y: lerp(p.y, q.y, d / L[i]) }); } return out; }

  const F = {};

  // 1. OLA DE LUZ: las bolas se encienden en dorado y una ola arcoíris recorre el mástil del 1 al 12 y vuelve; ovación final.
  F.ola = { dur: 7, banner: 4.4, notas: () => [...todasPos().filter(p => p.s === 5).map((p, i) => ({ t: .9 + i * .14, midi: 52 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26][i % 12] })), ...ACORDE.map((m, i) => ({ t: 4.4 + i * .018, midi: m, fin: true }))],
    draw(t) { base(t); const P = todasPos();
      G.balls.forEach(b => { const p = sitio(b), on = clamp((t - .1) / .4), off = clamp((t - 1.1) / .5); ball(p.x, p.y, R * (1 + .15 * Math.sin(Math.min(t, 1.1) * 9) * on), on > 0 ? `rgba(226,179,79,${.5 + .4 * on})` : TEAL, b.label, 1 - off, 30 * on); });
      P.forEach(p => { const t1 = .9 + (p.f - 1) * .14 + Math.abs(p.s - 2.5) * .05, x = (t - t1) / .5; if (x > 0 && x < 2.2) { const k = x < 1 ? eBack(x) : 1, a = x < 1 ? 1 : 1 - (x - 1) / 1.2; ball(p.x, p.y, R * k, hsl((p.f * 28 + p.s * 8) % 360, 85, 58, .9), '', a, 25); }
        const t2 = 3.0 + (12 - p.f) * .06, y2 = (t - t2) / .35; if (y2 > 0) { const a = y2 < 1 ? y2 : 1 - clamp((t - 4.2) / .6) * .75; ball(p.x, p.y, R * (.6 + .4 * eBack(Math.min(y2, 1))), 'rgba(226,179,79,.85)', '', a, 22); if (y2 < 1.4) sparkle(p.x, p.y, 34 * (1 - y2 / 1.4), 1 - y2 / 1.4); } });
      banner(t - this.banner); } };

  // 2. FUEGOS ARTIFICIALES: cada bola sale disparada hacia arriba con estela y estalla en chispas de colores.
  F.fuegos = { dur: 7, banner: 3.9, notas() { return [...G.balls.filter((_, i) => i % 3 === 0).map((b, i) => ({ t: .55 + i * 0.24 + .75, midi: 64 + [0, 4, 7, 12, 16, 19, 24, 28][i % 8] })), ...ACORDE.map((m, i) => ({ t: 3.9 + i * .018, midi: m, fin: true }))]; },
    draw(t) { base(t); const r = rng(11);
      const cohetes = G.balls.map((b, i) => ({ b, t0: .4 + (i % 8) * .24 + Math.floor(i / 8) * .07, x1: 160 + r() * 1280, y1: 90 + r() * 230, hue: r() * 360, n: 34 + Math.floor(r() * 16), seed: Math.floor(r() * 1e6) }));
      for (let k = 0; k < 6; k++) cohetes.push({ b: null, t0: 3.6 + k * .45, x0: 200 + r() * 1200, x1: 150 + r() * 1300, y1: 80 + r() * 200, hue: r() * 360, n: 40, seed: Math.floor(r() * 1e6) });
      cohetes.forEach(k => { const p0 = k.b ? sitio(k.b) : { x: k.x0, y: 900 }, fl = .75, x = (t - k.t0) / fl;
        if (x < 0) { if (k.b) ball(p0.x, p0.y, R, TEAL, k.b.label); return; }
        if (x < 1) { const e = eOut(x), px = lerp(p0.x, k.x1, e), py = lerp(p0.y, k.y1, e); for (let j = 1; j < 10; j++) { const e2 = eOut(x - j * .025); dot(lerp(p0.x, k.x1, e2), lerp(p0.y, k.y1, e2), (k.b ? 7 : 4) * (1 - j / 10), hsl(k.hue, 90, 70), (1 - j / 10) * .8, 10); }
          if (k.b) ball(px, py, R * (1 - .5 * e), hsl(k.hue, 80, 55, .9), '', 1, 25); else dot(px, py, 5, '#fff', 1, 14); return; }
        const te = t - k.t0 - fl, rr = rng(k.seed); if (te < .12) dot(k.x1, k.y1, 70 * (1 - te / .12), '#fff', .9, 60);
        for (let j = 0; j < k.n; j++) { const an = j / k.n * 6.28 + rr() * .2, v = 180 + rr() * 170, hue = (k.hue + rr() * 50) % 360, life = 1.4 + rr() * .6;
          if (te > life) continue; const dx = Math.cos(an) * v * te * (1 - te / 4), dy = Math.sin(an) * v * te * (1 - te / 4) + 110 * te * te, a = 1 - te / life;
          dot(k.x1 + dx, k.y1 + dy, 3.4, hsl(hue, 95, 65), a, 12); if (rr() < .3) sparkle(k.x1 + dx, k.y1 + dy, 6, a * (Math.sin(te * 30 + j) > 0 ? 1 : .2), hsl(hue, 95, 80)); } });
      banner(t - this.banner); } };

  // 3. CONSTELACIÓN: las bolas vuelan a dibujar una estrella de cinco puntas, se unen con líneas y brillan.
  F.constelacion = { dur: 7, banner: 4.2, notas() { return notasStd(.4, 2.6, 4.2, 10); },
    draw(t) { base(t); const V = []; for (let i = 0; i < 10; i++) { const rr = i % 2 ? 95 : 235, an = i * Math.PI / 5 - Math.PI / 2; V.push({ x: 800 + Math.cos(an) * rr, y: 345 + Math.sin(an) * rr }); }
      const n = G.balls.length, Pt = porContorno(V, n), rot = Math.max(0, t - 2) * .12;
      const pos = G.balls.map((b, i) => { const p = sitio(b), x = (t - .3 - i * .04) / 1.5, e = eIO(x), q = Pt[i], qx = 800 + (q.x - 800) * Math.cos(rot) - (q.y - 345) * Math.sin(rot), qy = 345 + (q.x - 800) * Math.sin(rot) + (q.y - 345) * Math.cos(rot);
        return { x: lerp(p.x, qx, e) + Math.sin(e * 3.14) * 60 * Math.sin(i), y: lerp(p.y, qy, e) - Math.sin(e * 3.14) * 80, e }; });
      const rs = rng(5); for (let i = 0; i < 90; i++) { const x = rs() * W, y = rs() * 600, tw = Math.sin(t * 3 + i) * .5 + .5; dot(x, y, 1.5 + rs() * 1.5, '#fff', clamp((t - 1) / 1.5) * tw * .7, 6); }
      const lt = clamp((t - 2.0) / 1.2); c.save(); c.strokeStyle = 'rgba(255,224,138,.85)'; c.lineWidth = 3; c.shadowBlur = 18; c.shadowColor = GOLD; c.beginPath();
      const m = Math.floor(lt * n); for (let i = 0; i <= m && i < n; i++) { const p = pos[i]; i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); } if (lt >= 1) c.closePath(); if (lt > 0) c.stroke(); c.restore();
      if (t > 3.2) { const k = clamp((t - 3.2) / .8); c.save(); c.globalAlpha = .35 * k; c.beginPath(); pos.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); const g = c.createRadialGradient(800, 345, 10, 800, 345, 240); g.addColorStop(0, '#fff3c4'); g.addColorStop(1, 'rgba(226,179,79,.2)'); c.fillStyle = g; c.fill(); c.restore(); }
      pos.forEach((p, i) => { const gold = clamp((t - 2 - i * .05) / .3); ball(p.x, p.y, R * (1 - .35 * p.e), gold > 0 ? `rgba(255,214,90,${.5 + .45 * gold})` : TEAL, p.e < .4 ? G.balls[i].label : '', 1, 30 * gold); if (gold > 0 && gold < 1) sparkle(p.x, p.y, 30, 1 - gold); });
      if (t > 3.4) sparkle(800, 345, 60 + 20 * Math.sin(t * 5), clamp((t - 3.4) / .4) * .9, '#fff8d0');
      banner(t - this.banner); } };

  // 4. MEDALLA: las bolas entran en remolino hacia el centro, destello, y aparece una medalla de oro con el número.
  F.medalla = { dur: 7, banner: 3.6, notas() { return [...[...Array(12)].map((_, i) => ({ t: .3 + 1.9 * (1 - Math.pow(1 - i / 11, 1.6)), midi: 64 + (i * 5) % 24 })), { t: 2.25, midi: 40 }, { t: 2.25, midi: 52 }, ...ACORDE.map((m, i) => ({ t: 3.6 + i * .018, midi: m + 12, fin: true }))]; },
    draw(t) { base(t); const C = { x: 800, y: 360 };
      if (t < 2.3) G.balls.forEach((b, i) => { const p = sitio(b), a0 = Math.atan2(p.y - C.y, p.x - C.x), d0 = Math.hypot(p.x - C.x, p.y - C.y), x = clamp((t - .2) / 2.0), e = x * x;
        const an = a0 + e * 9, d = d0 * (1 - e); for (let j = 1; j < 7; j++) { const e2 = Math.max(0, x - j * .02) ** 2; dot(C.x + Math.cos(a0 + e2 * 9) * d0 * (1 - e2), C.y + Math.sin(a0 + e2 * 9) * d0 * (1 - e2), 8 * (1 - j / 7), hsl(180 + i * 8, 80, 65), .5 * (1 - j / 7) * clamp(x * 4)); }
        ball(C.x + Math.cos(an) * d, C.y + Math.sin(an) * d, R * (1 - .6 * e), e > .3 ? hsl(40 + i * 4, 90, 60, .9) : TEAL, e < .2 ? b.label : '', 1, 20 * e); });
      const tf = t - 2.25; if (tf > 0) {
        if (tf < .5) { dot(C.x, C.y, 40 + tf * 900, '#fff', (1 - tf / .5) * .9, 80); c.save(); c.globalAlpha = 1 - tf / .5; c.strokeStyle = '#ffe08a'; c.lineWidth = 8; c.beginPath(); c.arc(C.x, C.y, tf * 1400, 0, 7); c.stroke(); c.restore(); }
        const k = eBack(tf / .7), rr = 125 * k, wob = Math.sin(tf * 2.2) * .12 * Math.exp(-tf * .5);
        c.save(); c.translate(C.x, C.y - 10); c.rotate(wob);
        for (let i = 0; i < 16; i++) { c.save(); c.rotate(i * Math.PI / 8 + tf * .3); c.globalAlpha = .18 * clamp(tf * 2); c.fillStyle = '#ffe08a'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-30, -420); c.lineTo(30, -420); c.fill(); c.restore(); }
        c.fillStyle = '#c62828'; c.beginPath(); c.moveTo(-60 * k, -rr * .6); c.lineTo(-95 * k, -rr * 1.75); c.lineTo(-25 * k, -rr * 1.75); c.lineTo(0, -rr * .8); c.fill(); c.fillStyle = '#1565c0'; c.beginPath(); c.moveTo(60 * k, -rr * .6); c.lineTo(95 * k, -rr * 1.75); c.lineTo(25 * k, -rr * 1.75); c.lineTo(0, -rr * .8); c.fill();
        c.shadowBlur = 50; c.shadowColor = 'rgba(255,210,90,.9)'; const g = c.createRadialGradient(-rr * .3, -rr * .3, rr * .1, 0, 0, rr); g.addColorStop(0, '#fff2b0'); g.addColorStop(.6, '#f0b630'); g.addColorStop(1, '#a8701a');
        c.beginPath(); c.arc(0, 0, rr, 0, 7); c.fillStyle = g; c.fill(); c.shadowBlur = 0; c.lineWidth = 6; c.strokeStyle = '#fff3c4'; c.stroke(); c.beginPath(); c.arc(0, 0, rr * .8, 0, 7); c.lineWidth = 3; c.strokeStyle = 'rgba(120,70,10,.6)'; c.stroke();
        c.fillStyle = '#5a3a08'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${Math.round(rr * .9)}px Arial`; c.fillText(String(G.seq), 0, rr * .06);
        c.font = `700 ${Math.round(rr * .16)}px Arial`; c.fillText('SPIDER', 0, -rr * .55); c.restore();
        const sx = clamp((tf - .9) / .8); if (sx > 0 && sx < 1) sparkle(C.x - rr * .6 + sx * rr * 1.2, C.y - rr * .5 + sx * rr * .3, 30, Math.sin(sx * 3.14));
        const r2 = rng(3); for (let i = 0; i < 10; i++) sparkle(C.x + (r2() - .5) * 380, C.y + (r2() - .5) * 300, 8 + r2() * 10, Math.max(0, Math.sin(tf * 5 + i * 2)) * clamp(tf - .6)); }
      banner(t - this.banner); } };

  // 5. CUERDAS VIVAS: las seis cuerdas vibran iluminadas en arcoíris y las bolas botan encima como un ecualizador.
  F.cuerdas = { dur: 7, banner: 4.3, notas() { return [...[40, 45, 50, 55, 59, 64].map((m, i) => ({ t: .5 + i * .25, midi: m })), ...[...Array(8)].map((_, i) => ({ t: 2.2 + i * .25, midi: [64, 67, 69, 71, 74, 76, 79, 81][i] })), ...ACORDE.map((m, i) => ({ t: 4.3 + i * .018, midi: m, fin: true }))]; },
    draw(t) { base(t); c.save(); c.fillStyle = 'rgba(13,13,13,.92)'; c.fillRect(LEFT - 30, TOP - 40, RIGHT - LEFT + 80, GAP * 5 + 80); c.restore();
      for (let s = 0; s < 6; s++) { const t0 = .5 + (5 - s) * .25, y0 = yOf(s), x = t - t0; c.save(); c.lineWidth = 3.6 - s * .45 + (x > 0 ? 2 : 0); c.strokeStyle = x > 0 ? hsl((s * 55 + t * 80) % 360, 90, 62) : 'rgba(255,255,255,.35)'; c.shadowBlur = x > 0 ? 18 : 0; c.shadowColor = c.strokeStyle; c.beginPath();
        for (let px = LEFT; px <= RIGHT + 20; px += 6) { const u = (px - LEFT) / (RIGHT - LEFT), amp = x > 0 ? 18 * Math.exp(-x * .9) * (1 + .5 * Math.sin(t * 2)) : 0; c.lineTo(px, y0 + amp * Math.sin(Math.PI * u) * Math.sin(x * 40 + s) + (x > 0 ? 6 * Math.sin(u * 18 - t * 6) * clamp(x) : 0)); } c.stroke(); c.restore(); }
      const nf = G.fretMax - G.fretMin + 1;
      for (let f = G.fretMin; f <= G.fretMax; f++) { const lvl = t < 2 ? 0 : clamp((t - 2) / .4) * (2.5 + 2.5 * Math.abs(Math.sin(t * 6.3 + f * .9) * Math.cos(t * 2.1 + f * .4))) * (t > 4.1 ? 1 - clamp((t - 4.1) / .8) * .7 : 1);
        for (let k = 0; k < 6; k++) { if (k > lvl) break; const a = clamp(lvl - k); ball(xOf(f), yOf(k), R * .78, hsl((f * 360 / nf + t * 60) % 360, 85, 55, .9), '', a, 18); } }
      if (t < 2.2) G.balls.forEach((b, i) => { const p = sitio(b), x = clamp((t - .3 - (5 - b.s) * .25) / 1.2), hop = Math.abs(Math.sin(x * Math.PI * 3)) * 70 * (1 - x); ball(p.x, p.y - hop, R, TEAL, b.label, 1 - clamp((t - 1.8) / .4)); });
      const r = rng(9); if (t > 4.2) for (let i = 0; i < 80; i++) { const x0 = r() * W, sp = 120 + r() * 160, tt = t - 4.2 - r() * .5; if (tt < 0) continue; const y = -20 + tt * sp, x = x0 + Math.sin(tt * 3 + i) * 30; c.save(); c.translate(x, y); c.rotate(tt * 5 + i); c.fillStyle = hsl(r() * 360, 90, 60); c.fillRect(-6, -3, 12, 6); c.restore(); }
      banner(t - this.banner); } };

  // 6. CONFETI: las bolas revientan en confeti y dos cañones lanzan más desde las esquinas.
  F.confeti = { dur: 6.5, banner: 1.6, notas() { return [{ t: .5, midi: 76 }, { t: .55, midi: 83 }, { t: .6, midi: 88 }, ...ACORDE.map((m, i) => ({ t: 1.6 + i * .018, midi: m, fin: true })), ...notasStd(2.4, 3.6, 99, 8).filter(n => !n.fin).map(n => ({ ...n, midi: n.midi + 12 }))]; },
    draw(t) { base(t); const r = rng(21);
      G.balls.forEach((b, i) => { const p = sitio(b), tb = .35 + (i % 6) * .03, x = (t - .1) / .25; if (t < tb) { ball(p.x, p.y, R * (1 + .25 * clamp(x)), TEAL, b.label, 1, 20 * clamp(x)); return; }
        const te = t - tb; if (te < .15) dot(p.x, p.y, R + te * 300, '#fff', 1 - te / .15, 30);
        for (let j = 0; j < 14; j++) { const an = r() * 6.28, v = 250 + r() * 450, hue = r() * 360, sp = r() * 10; const x2 = p.x + Math.cos(an) * v * (1 - Math.exp(-te * 2.5)) / 2.5 + Math.sin(te * 4 + j) * 20, y2 = p.y + Math.sin(an) * v * (1 - Math.exp(-te * 2.5)) / 2.5 + 60 * te * te;
          c.save(); c.globalAlpha = 1 - clamp((te - 4) / 1); c.translate(x2, y2); c.rotate(te * sp); c.scale(1, Math.cos(te * 8 + j)); c.fillStyle = hsl(hue, 90, 60); c.fillRect(-7, -4, 14, 8); c.restore(); } });
      [[0, 900, -1], [1600, 900, 1]].forEach(([x0, y0, sg], k) => { for (let j = 0; j < 90; j++) { const t0 = 1.4 + r() * .5, te = t - t0; const an = -Math.PI / 2 - sg * (.25 + r() * .5), v = 700 + r() * 500, hue = r() * 360, sp = r() * 12; if (te < 0) continue;
        const x = x0 + Math.cos(an) * v * te * Math.exp(-te * .8) + Math.sin(te * 3 + j) * 25, y = y0 + Math.sin(an) * v * te * Math.exp(-te * .8) + 160 * te * te;
        c.save(); c.translate(x, y); c.rotate(te * sp); c.scale(1, Math.cos(te * 7 + j)); c.fillStyle = hsl(hue, 90, 62); j % 3 ? c.fillRect(-7, -4, 14, 8) : (c.beginPath(), c.arc(0, 0, 5, 0, 7), c.fill()); c.restore(); } });
      banner(t - this.banner, 400); } };

  // 7. LLUVIA DE BOLAS: las bolas caen, rebotan en las cuerdas como en un pinball y llueven más de todos los colores.
  F.lluvia = { dur: 7, banner: 4.4, notas() { const r = rng(4), o = []; for (let i = 0; i < 22; i++) o.push({ t: .5 + i * .16 + r() * .05, midi: 60 + [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24][Math.floor(r() * 11)] }); return [...o, ...ACORDE.map((m, i) => ({ t: 4.4 + i * .018, midi: m, fin: true }))]; },
    draw(t) { base(t); const r = rng(31), ST = [0, 1, 2, 3, 4, 5].map(yOf);
      // Trayectoria simulada a pasos fijos (determinista): gravedad, rebote en el suelo de cada cuerda con ruido lateral.
      const simula = (x0, y0, vx0, t0, seed) => { const rr = rng(seed); let x = x0, y = y0, vx = vx0, vy = -150, tt = t0; const dt = 1 / 100, sts = ST.filter(s => s > y0 + 10);
        while (tt + dt <= t) { vy += 1400 * dt; const ny = y + vy * dt; const hit = sts.find(s => y < s - R * .7 && ny >= s - R * .7 && rr() < .55); if (hit) { vy = -Math.abs(vy) * .55; vx += (rr() - .5) * 260; } else y = ny; x += vx * dt; if (x < 60 || x > 1540) vx = -vx; if (y > 860) { y = 860; vy = -Math.abs(vy) * .45; vx *= .9; } tt += dt; } return { x, y }; };
      G.balls.forEach((b, i) => { const p = sitio(b), t0 = .3 + (5 - b.s) * .08 + (b.f % 4) * .05; if (t < t0) { ball(p.x, p.y, R, TEAL, b.label); return; } const q = simula(p.x, p.y, (r() - .5) * 200, t0, 100 + i); ball(q.x, q.y, R, TEAL, b.label); });
      for (let i = 0; i < 70; i++) { const t0 = .8 + i * .045, x0 = 80 + r() * 1440, hue = r() * 360, seed = 500 + i; if (t < t0) continue; const q = simula(x0, -40, (r() - .5) * 120, t0, seed); ball(q.x, q.y, R * .8, hsl(hue, 85, 58, .9), '', 1, 14); }
      if (t > 4.2) { c.save(); c.fillStyle = `rgba(13,13,13,${.45 * clamp((t - 4.2) / .4)})`; c.fillRect(0, 0, W, H); c.restore(); }
      banner(t - this.banner, 420); } };

  // 8. EL NÚMERO: las bolas (y otras que llegan volando) forman el número de la secuencia en grande y laten.
  F.numero = { dur: 7, banner: 4.0, notas() { return notasStd(.5, 2.6, 4.0, 10); },
    draw(t) { base(t); const txt = String(G.seq), paso = txt.length > 1 ? 40 : 46, P = puntosTexto(txt, 800, 330, paso), r = rng(8), beat = t > 2.8 ? 1 + .06 * Math.max(0, Math.sin((t - 2.8) * 7)) : 1;
      const src = P.map((_, i) => i < G.balls.length ? { ...sitio(G.balls[i]), label: G.balls[i].label } : { x: r() < .5 ? -60 : 1660, y: r() * 900, label: '' });
      P.forEach((q, i) => { const s = src[i], x = clamp((t - .4 - i * .035) / 1.2), e = eIO(x), qx = 800 + (q.x - 800) * beat, qy = 330 + (q.y - 330) * beat, arc = Math.sin(e * 3.14) * (i % 2 ? 90 : -90);
        const px = lerp(s.x, qx, e), py = lerp(s.y, qy, e) + arc, lit = clamp((t - 2.4) / .4), hue = (i * 9 + t * 90) % 360;
        if (x > 0 && x < 1) for (let j = 1; j < 6; j++) { const e2 = eIO(x - j * .03); dot(lerp(s.x, qx, e2), lerp(s.y, qy, e2) + Math.sin(e2 * 3.14) * (i % 2 ? 90 : -90), 7 * (1 - j / 6), hsl(hue), .5 * (1 - j / 6)); }
        ball(px, py, R * (1 - .25 * e) * (x > 0 ? 1 : (s.label ? 1 : 0)), lit > 0 ? hsl(hue, 85, 58, .9) : TEAL, e < .3 ? s.label : '', 1, 10 + 25 * lit); });
      if (t > 2.6) { c.save(); c.globalAlpha = clamp((t - 2.6) / .5); c.font = '700 30px Arial'; c.fillStyle = '#ffe08a'; c.textAlign = 'center'; c.fillText('SECUENCIA', 800, 160); c.restore(); }
      G.balls.slice(P.length).forEach(b => { const p = sitio(b); ball(p.x, p.y, R, TEAL, b.label, 1 - clamp((t - .4) / .4)); });
      banner(t - this.banner); } };

  // 9. TROFEO: las bolas se convierten en una copa de oro (dibujo de puntos) que recorre un brillo.
  F.trofeo = { dur: 7, banner: 4.0, notas() { return notasStd(.5, 2.8, 4.0, 10); },
    draw(t) { base(t); const M = ['1111111111111', '1111111111111', '1011111111101', '1011111111101', '1101111111011', '0111111111110', '0011111111100', '0001111111000', '0000011100000', '0000001000000', '0000001000000', '0000111110000', '0001111111000'];
      const paso = 25, P = []; M.forEach((row, j) => [...row].forEach((v, i) => { if (v === '1') P.push({ x: 800 + (i - 6) * paso, y: 205 + j * paso, j }); }));
      const r = rng(13), sh = ((t - 2.6) * 1.2) % 2.4;
      P.forEach((q, i) => { const s = i < G.balls.length ? { ...sitio(G.balls[i]), label: G.balls[i].label } : { x: 800 + (r() - .5) * 1800, y: 950 + r() * 200, label: '' }, x = clamp((t - .3 - (12 - q.j) * .1 - r() * .3) / 1.1), e = eIO(x);
        const px = lerp(s.x, q.x, e), py = lerp(s.y, q.y, e), gold = clamp((t - 2.2) / .5), shine = t > 2.6 ? Math.max(0, 1 - Math.abs((q.x - 650) / 300 + (q.y - 200) / 300 - sh) * 3) : 0;
        ball(px, py, lerp(R, 12.5, e) * (x > 0 || s.label ? 1 : 0), gold > 0 ? `rgba(${Math.round(240 + 15 * shine)},${Math.round(182 + 60 * shine)},${Math.round(48 + 180 * shine)},${.85 + .15 * gold})` : TEAL, e < .3 ? s.label : '', 1, 8 + 16 * gold); });
      if (t > 2.8) { c.save(); c.globalAlpha = clamp((t - 2.8) / .5); c.fillStyle = '#5a3a08'; c.font = '900 64px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowBlur = 0; c.fillText(String(G.seq), 800, 255); c.restore();
        for (let i = 0; i < 8; i++) sparkle(800 + Math.cos(i * .8 + t) * (190 + 20 * Math.sin(t * 3 + i)), 330 + Math.sin(i * .8 + t) * 170, 14, Math.max(0, Math.sin(t * 4 + i))); }
      banner(t - this.banner); } };

  // 10. SUPERNOVA: las bolas caen hacia el centro, se comprimen en una estrella blanca y estalla en anillos y rayos.
  F.supernova = { dur: 6.5, banner: 2.9, notas() { return [{ t: .3, midi: 40 }, { t: .8, midi: 47 }, { t: 1.2, midi: 52 }, { t: 1.45, midi: 59 }, { t: 1.6, midi: 64 }, ...ACORDE.map((m, i) => ({ t: 1.75 + i * .012, midi: m, fin: true })), ...[76, 83, 88].map((m, i) => ({ t: 2.9 + i * .1, midi: m }))]; },
    draw(t) { base(t); const C = { x: 800, y: 360 }, tb = 1.75;
      if (t < tb) { G.balls.forEach((b, i) => { const p = sitio(b), x = clamp((t - .2) / 1.5), e = x * x * x, sh = (t > 1.3 ? (Math.sin(t * 90 + i) * 6) : 0); ball(lerp(p.x, C.x, e) + sh, lerp(p.y, C.y, e) + sh, R * (1 - .7 * e), e > .5 ? 'rgba(255,255,255,.9)' : TEAL, e < .2 ? b.label : '', 1, 40 * e); });
        dot(C.x, C.y, 10 + 40 * clamp((t - 1) / .75), '#fff', clamp((t - .9) / .5), 60); return banner(-1); }
      const te = t - tb; c.save(); c.fillStyle = `rgba(255,255,255,${.85 * (1 - clamp(te / .25))})`; c.fillRect(0, 0, W, H); c.restore();
      for (let k = 0; k < 4; k++) { const tk = te - k * .18; if (tk < 0) continue; c.save(); c.globalAlpha = clamp(1 - tk / 1.6); c.lineWidth = 10 - k * 2; c.strokeStyle = hsl(30 + k * 70, 95, 65); c.shadowBlur = 30; c.shadowColor = c.strokeStyle; c.beginPath(); c.ellipse(C.x, C.y, tk * 900, tk * 600, 0, 0, 7); c.stroke(); c.restore(); }
      c.save(); c.translate(C.x, C.y); c.rotate(te * .25); for (let i = 0; i < 24; i++) { c.rotate(Math.PI / 12); c.globalAlpha = .22 * clamp(te * 3) * (i % 2 ? .6 : 1); const g = c.createLinearGradient(0, 0, 0, -700); g.addColorStop(0, '#fff6d0'); g.addColorStop(1, 'rgba(255,200,80,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-8, 0); c.lineTo(-40, -700); c.lineTo(40, -700); c.lineTo(8, 0); c.fill(); } c.restore();
      const r = rng(17); for (let i = 0; i < 140; i++) { const an = r() * 6.28, v = 200 + r() * 700, life = 1.5 + r() * 1.5, hue = r() * 60 + 20; if (te > life) continue; const d = v * te * Math.exp(-te * .9); dot(C.x + Math.cos(an) * d, C.y + Math.sin(an) * d * .7, 2 + r() * 3, hsl(hue, 100, 70), 1 - te / life, 10); }
      star(C.x, C.y, 70 + 10 * Math.sin(te * 6), '#fff8d8', clamp(te * 2) * .95, te * .5);
      banner(t - this.banner); } };

  // 11. DISCO: focos que barren el escenario, bola de espejos y todo el mástil parpadeando en colores al ritmo.
  F.disco = { dur: 7, banner: 4.2, notas() { const o = []; for (let i = 0; i < 16; i++) o.push({ t: .6 + i * .25, midi: [52, 59, 64, 59, 55, 62, 67, 62, 57, 64, 69, 64, 59, 66, 71, 66][i] }); return [...o, ...ACORDE.map((m, i) => ({ t: 4.6 + i * .018, midi: m, fin: true }))]; },
    draw(t) { base(t); const on = clamp((t - .4) / .5);
      c.save(); c.fillStyle = `rgba(0,0,0,${.45 * on})`; c.fillRect(0, 0, W, H); c.restore();
      [[200, 0, 0], [1400, 0, 1], [800, 0, 2]].forEach(([x0, y0, k]) => { const an = Math.PI / 2 + Math.sin(t * 1.4 + k * 2) * .6; c.save(); c.globalAlpha = .22 * on; c.translate(x0, y0); c.rotate(an - Math.PI / 2); const g = c.createLinearGradient(0, 0, 0, 1000); g.addColorStop(0, hsl(k * 120 + t * 40, 90, 70, .9)); g.addColorStop(1, hsl(k * 120 + t * 40, 90, 60, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(-170, 1000); c.lineTo(170, 1000); c.fill(); c.restore(); });
      const bx = 1420, by = -40 + 150 * eOut(clamp((t - .3) / .8)); /* arriba a la derecha: en el centro tapaba el título */ if (t > .3) { c.save(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(bx, 0); c.lineTo(bx, by - 40); c.stroke(); c.beginPath(); c.arc(bx, by, 40, 0, 7); c.clip(); for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const v = Math.sin(i * 1.7 + j * 2.3 + t * 8); c.fillStyle = `hsla(${(i * 30 + j * 20 + t * 100) % 360},40%,${55 + 35 * v}%,1)`; c.fillRect(bx + i * 7 - 3 + ((t * 30) % 7), by + j * 7 - 3, 6, 6); } c.restore();
        const r = rng(2); for (let i = 0; i < 40; i++) { const an = r() * 6.28 + t * .8, d = 120 + r() * 700; dot(bx + Math.cos(an) * d, by + 200 + Math.sin(an) * d * .5, 2.5, '#fff', on * Math.max(0, Math.sin(t * 9 + i)), 8); } }
      const beat = Math.floor((t - .6) / .25), ph = ((t - .6) / .25) % 1;
      todasPos().forEach(p => { if (t < .6) return; const r2 = rng(p.f * 7 + p.s * 131 + beat * 977)(); if (r2 < .45 - .25 * clamp((t - 4.2) / .5)) return; ball(p.x, p.y, R * (.85 + .25 * (1 - ph)), hsl((r2 * 720 + beat * 40) % 360, 90, 58, .95), '', 1 - ph * .5, 22); });
      G.balls.forEach(b => { const p = sitio(b); ball(p.x, p.y, R, TEAL, b.label, 1 - clamp((t - .4) / .4)); });
      banner(t - this.banner); } };

  // 12. TELARAÑA (el del Spider): las bolas vuelan a los nudos de una telaraña, el hilo se teje (radios y espiral),
  // brillan las gotas de rocío y una araña baja por su hilo hasta el centro y saluda.
  F.telarana = { dur: 7.5, banner: 4.6, notas() { return [...[...Array(8)].map((_, i) => ({ t: .5 + i * .15, midi: [64, 67, 71, 74, 76, 79, 83, 86][i] })), ...[...Array(6)].map((_, i) => ({ t: 3.0 + i * .12, midi: 88 - i * 3 })), ...ACORDE.map((m, i) => ({ t: 4.6 + i * .018, midi: m, fin: true }))]; },
    draw(t) { base(t); const C = { x: 800, y: 360 }, NR = 10, RAD = [70, 135, 200, 255], ang = k => -Math.PI / 2 + k * 2 * Math.PI / NR, wob = (k, j) => 1 + .06 * Math.sin(k * 2.3 + j * 1.7);
      const nodo = (k, j) => ({ x: C.x + Math.cos(ang(k)) * RAD[j] * wob(k, j), y: C.y + Math.sin(ang(k)) * RAD[j] * wob(k, j) * .82 });
      const nodos = []; for (let j = RAD.length - 1; j >= 0; j--) for (let k = 0; k < NR; k++) nodos.push(nodo(k, j));
      const brisa = Math.sin(t * 1.3) * 3;
      // Radios: del centro hacia fuera.
      const tr = clamp((t - 1.0) / .7); c.save(); c.strokeStyle = 'rgba(220,235,255,.75)'; c.lineWidth = 2; c.shadowBlur = 10; c.shadowColor = '#bfe6ff';
      for (let k = 0; k < NR; k++) { const e = nodo(k, RAD.length - 1), ex = C.x + (e.x - C.x) * 1.18, ey = C.y + (e.y - C.y) * 1.18; c.beginPath(); c.moveTo(C.x, C.y); c.lineTo(lerp(C.x, ex, tr), lerp(C.y, ey, tr) + brisa); if (tr > 0) c.stroke(); } c.restore();
      // Espiral: se teje de dentro afuera, nudo a nudo.
      const sp = []; for (let j = 0; j < RAD.length; j++) for (let k = 0; k < NR; k++) { const a = nodo(k, j), b = j + 1 < RAD.length ? nodo(k, j + 1) : a, u = k / NR; sp.push({ x: lerp(a.x, b.x, u * .0), y: lerp(a.y, b.y, u * .0) + brisa }); }
      const ts = clamp((t - 1.6) / 1.4), m = ts * sp.length; if (ts > 0) { c.save(); const hue = t > 4.2 ? (t * 120) % 360 : 0; c.strokeStyle = t > 4.2 ? hsl(hue, 70, 80, .9) : 'rgba(235,245,255,.85)'; c.lineWidth = 2.2; c.shadowBlur = 12; c.shadowColor = c.strokeStyle; c.beginPath();
        for (let i = 0; i < Math.min(sp.length, Math.ceil(m)); i++) { const q = sp[i], nx = sp[(i + 1) % sp.length], f = i + 1 > m ? m - i : 1; i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); if (f < 1 && i + 1 < sp.length) c.lineTo(lerp(q.x, nx.x, f), lerp(q.y, nx.y, f)); else if ((i + 1) % NR === 0 && i + 1 < sp.length) { const r0 = sp[i + 1 - NR]; c.lineTo(r0.x, r0.y); } }
        c.stroke(); c.restore(); }
      // Bolas → gotas de rocío en los nudos.
      const r = rng(41); nodos.forEach((q, i) => { const b = G.balls[i], s = b ? { ...sitio(b), label: b.label } : { x: q.x + (r() - .5) * 900, y: -60, label: '' }, x = clamp((t - .3 - i * .03) / 1.1), e = eIO(x), gl = clamp((t - 2.6) / .4);
        if (!b && x <= 0) return; const px = lerp(s.x, q.x, e), py = lerp(s.y, q.y + brisa, e) - Math.sin(e * 3.14) * 50;
        ball(px, py, lerp(b ? R : 10, 9, e), gl > 0 ? `rgba(210,240,255,${.6 + .35 * gl})` : TEAL, e < .3 ? s.label : '', 1, 8 + 18 * gl, '#cfefff');
        if (gl > 0 && Math.sin(t * 5 + i * 1.3) > .85) sparkle(px, py, 14, gl); });
      // La araña baja por su hilo, rebota y mueve las patas.
      const ta = t - 2.9; if (ta > 0) { const yb = lerp(-90, C.y + 10, eOut(ta / 1.1)) + (ta > 1.1 ? Math.sin((ta - 1.1) * 6) * 10 * Math.exp(-(ta - 1.1) * 1.5) : 0), x = C.x;
        c.save(); c.strokeStyle = 'rgba(235,245,255,.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, yb - 30); c.stroke();
        c.translate(x, yb); c.scale(1.7, 1.7); const wig = Math.sin(t * 9) * .12;
        c.strokeStyle = '#2b2b2b'; c.lineWidth = 5; c.lineCap = 'round'; c.shadowBlur = 14; c.shadowColor = 'rgba(226,179,79,.8)';
        for (const sg of [-1, 1]) for (let l = 0; l < 4; l++) { const a0 = (-.9 + l * .55) + wig * (l % 2 ? 1 : -1); c.beginPath(); c.moveTo(0, 0); const kx = sg * Math.cos(a0) * 34, ky = Math.sin(a0) * 30 - 10; c.lineTo(kx, ky); c.lineTo(kx + sg * 22, ky + 26); c.stroke(); }
        c.fillStyle = '#1e1e1e'; c.beginPath(); c.ellipse(0, -26, 24, 28, 0, 0, 7); c.fill(); c.strokeStyle = GOLD; c.lineWidth = 2; c.stroke();
        c.beginPath(); c.ellipse(0, 4, 17, 15, 0, 0, 7); c.fill(); c.stroke(); c.shadowBlur = 0;
        c.fillStyle = '#e53935'; c.beginPath(); c.moveTo(0, -38); c.lineTo(7, -26); c.lineTo(0, -14); c.lineTo(-7, -26); c.fill();
        const blink = Math.sin(t * 2.3) > .95 ? .15 : 1; for (const sg of [-1, 1]) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(sg * 7, 4, 6, 7 * blink, 0, 0, 7); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(sg * 7 + 1, 5, 3 * blink, 0, 7); c.fill(); }
        c.restore();
        if (ta > 1.2) { const hy = yb + 40; c.save(); c.globalAlpha = clamp((ta - 1.2) / .3); const bx = x + 410, by = C.y - 150 + Math.sin(t * 4) * 4; c.fillStyle = '#ffe08a'; c.shadowBlur = 20; c.shadowColor = 'rgba(226,179,79,.7)'; rrect(bx - 110, by - 34, 220, 64, 18); c.fill();
          c.beginPath(); c.moveTo(bx - 80, by + 28); c.lineTo(bx - 150, by + 70); c.lineTo(bx - 40, by + 28); c.fill(); c.shadowBlur = 0; c.font = '900 32px Arial'; c.fillStyle = '#1a1206'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('¡Bien hecho!', bx, by); c.restore(); } }
      banner(t - this.banner, 690); } };


  // ── 12 finales más (12-04, Alberto: las 24 digitaciones del Spider, un vídeo cada una "y cada uno con un final fiesta
  // diferente!"). Con los 12 de arriba son 24: uno por vídeo de la lista del Spider. ──
  Object.assign(FONT, { B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'], R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
    O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'] });
  const RAINBOW = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#3949ab', '#8e24aa'];
  // Bola que vuela desde su sitio a un destino (arco hacia arriba); devuelve {x, y, e}.
  const vuela = (p, q, t, t0, d = 1.2, alto = 70) => { const e = eIO((t - t0) / d); return { x: lerp(p.x, q.x, e), y: lerp(p.y, q.y, e) - Math.sin(e * Math.PI) * alto, e }; };
  // Destinos de más que los dedos: las bolas que faltan llegan desde fuera de la pantalla.
  const origen = (i, r) => (G.balls[i] ? { ...sitio(G.balls[i]), label: G.balls[i].label } : { x: r() < .5 ? -60 : W + 60, y: 100 + r() * 600, label: '' });
  function corazon(x, y, s, col, a = 1, glow = 0) { if (a <= 0) return; c.save(); c.globalAlpha = clamp(a); c.translate(x, y); c.scale(s, s); if (glow) { c.shadowBlur = glow; c.shadowColor = col; }
    c.beginPath(); c.moveTo(0, 6); c.bezierCurveTo(-14, -4, -10, -16, 0, -9); c.bezierCurveTo(10, -16, 14, -4, 0, 6); c.fillStyle = col; c.fill(); c.restore(); }
  function rasgueo(tb, sube = 0) { return ACORDE.map((m, i) => ({ t: tb + i * .018, midi: m + sube, fin: true })); }

  // 13. GLOBOS: cada bola se infla en un globo de color que sube balanceándose; algunos revientan en confeti.
  F.globos = { dur: 7, banner: 4.3, notas() { return [...[60, 64, 67, 72, 76, 79, 84, 88].map((m, i) => ({ t: .5 + i * .2, midi: m })), ...[2.6, 2.95, 3.3, 3.65].map((t, i) => ({ t, midi: [91, 88, 93, 96][i] })), ...rasgueo(4.3)]; },
    draw(t) { base(t); const r = rng(21);
      const gl = G.balls.map(b => ({ b, hue: r() * 360, dx: (r() - .5) * 500, sw: r() * 6.28, v: 110 + r() * 80, t0: .3 + r() * .7, pop: r() < .4 ? 2.6 + r() * 1.2 : 99 }));
      for (let k = 0; k < 14; k++) gl.push({ b: null, hue: r() * 360, x0: 80 + r() * 1440, dx: 0, sw: r() * 6.28, v: 140 + r() * 90, t0: 1.2 + r() * 2.6, pop: 99 });
      const pos = (g, tt) => { const p0 = g.b ? sitio(g.b) : { x: g.x0, y: 980 }, up = Math.max(0, tt - g.t0 - .45); return { x: p0.x + g.dx * eIO(up / 3) + Math.sin(tt * 2.2 + g.sw) * 16 * clamp(up), y: p0.y - g.v * up - 22 * up * up, inf: clamp((tt - g.t0) / .45) }; };
      gl.forEach(g => { if (t < g.t0) { if (g.b) ball(sitio(g.b).x, sitio(g.b).y, R, TEAL, g.b.label); return; }
        if (t >= g.pop) { const q = pos(g, g.pop), te = t - g.pop, rr = rng(g.hue * 100 | 0); if (te < .1) dot(q.x, q.y, 50 * (1 - te / .1), '#fff', .8, 40);
          for (let j = 0; j < 16; j++) { const an = j / 16 * 6.28 + rr(), v = 160 + rr() * 120, a = 1 - te / 1.2; if (a > 0) { c.save(); c.globalAlpha = a; c.translate(q.x + Math.cos(an) * v * te, q.y + Math.sin(an) * v * te + 160 * te * te); c.rotate(te * 8 + j); c.fillStyle = hsl((g.hue + j * 22) % 360, 90, 60); c.fillRect(-5, -3, 10, 6); c.restore(); } } return; }
        const q = pos(g, t), s = .35 + .65 * eBack(q.inf), col = hsl(g.hue, 80, 58);
        c.save(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(q.x, q.y + 40 * s); c.quadraticCurveTo(q.x + Math.sin(t * 3 + g.sw) * 14, q.y + 80 * s, q.x - 4, q.y + 120 * s); c.stroke(); c.restore();
        c.save(); c.translate(q.x, q.y); c.rotate(Math.sin(t * 2 + g.sw) * .08); const gr = c.createRadialGradient(-10 * s, -14 * s, 3, 0, 0, 44 * s); gr.addColorStop(0, hsl(g.hue, 90, 85)); gr.addColorStop(.35, col); gr.addColorStop(1, hsl(g.hue, 75, 35));
        c.fillStyle = gr; c.beginPath(); c.ellipse(0, 0, 30 * s, 38 * s, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-6 * s, 36 * s); c.lineTo(6 * s, 36 * s); c.lineTo(0, 44 * s); c.fill(); c.restore(); });
      banner(t - this.banner); } };

  // 14. SERPENTINAS: dos cañones lanzan serpentinas rizadas desde las esquinas y las bolas saltan de alegría.
  F.serpentinas = { dur: 7, banner: 4.1, notas() { return [...[0, .35, .7, 1.05, 1.4, 1.75].map((t, i) => ({ t: .5 + t, midi: [64, 69, 73, 76, 81, 85][i] })), ...[...Array(8)].map((_, i) => ({ t: 2.4 + i * .17, midi: [76, 78, 80, 81, 83, 85, 87, 88][i] })), ...rasgueo(4.1)]; },
    draw(t) { base(t); const r = rng(33);
      G.balls.forEach((b, i) => { const p = sitio(b), on = clamp((t - .3) / .3), fin = clamp((t - 3.6) / .6), salto = Math.abs(Math.sin(t * 6 - i * .35)) * 60 * on * (1 - fin);
        ball(p.x, p.y - salto, R * (1 + .1 * Math.sin(t * 12 - i)), on > 0 ? hsl((i * 15 + t * 120) % 360, 80, 58, .95) : TEAL, t < .5 ? b.label : '', 1 - fin, 18 * on); });
      for (let k = 0; k < 16; k++) { const lado = k % 2 ? 1 : -1, t0 = .45 + Math.floor(k / 2) * .38 + r() * .1, col = RAINBOW[k % 7], vx = 420 + r() * 380, vy = 620 + r() * 260, x0 = lado < 0 ? 40 : W - 40, x = t - t0;
        if (x < 0) continue; const u1 = Math.min(1, x / 1.1), a = 1 - clamp((t - 5.4) / .8); c.save(); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = 5; c.lineCap = 'round'; c.shadowBlur = 8; c.shadowColor = col; c.beginPath();
        for (let j = 0; j <= 60; j++) { const u = u1 * j / 60, T = u * 1.6, px = x0 - lado * vx * T, py = 880 - vy * T + 300 * T * T + Math.max(0, x - 1.1) * 40 * u, cx = Math.sin(u * 34 + k) * 16, cy = Math.cos(u * 34 + k) * 10; j ? c.lineTo(px + cx, py + cy) : c.moveTo(px + cx, py + cy); }
        c.stroke(); c.restore(); if (x < .15) dot(x0, 880, 46 * (1 - x / .15), '#fff', .8, 40); }
      banner(t - this.banner); } };

  // 15. PARTITURA: aparece un pentagrama; las bolas vuelan a él y se convierten en notas que suenan y luego echan a volar.
  F.notas = { dur: 7.2, banner: 4.5, notas() { const M = [64, 67, 71, 72, 74, 76, 79, 77, 76, 74, 72, 71, 72, 74, 76, 79]; return [...M.map((m, i) => ({ t: 1.4 + i * .12, midi: m })), ...rasgueo(4.5)]; },
    draw(t) { base(t); const Y0 = 230, D = 26, n = G.balls.length, la = clamp((t - .2) / .8);
      c.save(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2; for (let l = 0; l < 5; l++) { c.beginPath(); c.moveTo(140, Y0 + l * D); c.lineTo(140 + 1320 * la, Y0 + l * D); c.stroke(); }
      c.globalAlpha = la; c.fillStyle = '#fff'; c.font = '150px serif'; c.textBaseline = 'alphabetic'; c.fillText('𝄞', 120, Y0 + 4 * D + 32); c.restore();
      const paso = [8, 7, 6, 5, 4, 3, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 2, 3, 4, 5, 6, 7];
      G.balls.forEach((b, i) => { const q = { x: 290 + i * 1120 / Math.max(1, n - 1), y: Y0 + paso[i % paso.length] * D / 2 }, v = vuela(sitio(b), q, t, .5 + i * .03, .9, 80), ar = clamp((t - 1.4 - i * .12) / .15), sube = Math.max(0, t - 3.2 - i * .03);
        const x = v.x + Math.sin(sube * 3 + i) * 20 * clamp(sube), y = v.y - 70 * sube * sube, a = 1 - clamp((t - 4.4) / .8), hue = (i * 15) % 360;
        if (v.e < 1) { ball(x, y, R * (1 - .3 * v.e), TEAL, v.e < .3 ? b.label : '', 1); return; }
        c.save(); c.globalAlpha = a; c.translate(x, y); const col = ar > 0 ? hsl(hue, 85, 62) : '#fff'; c.fillStyle = col; c.strokeStyle = col; c.shadowBlur = 14 * ar; c.shadowColor = col;
        c.rotate(-.35); c.beginPath(); c.ellipse(0, 0, 13, 9, 0, 0, 7); c.fill(); c.rotate(.35); c.lineWidth = 3; c.beginPath(); c.moveTo(11, -3); c.lineTo(11, -58); c.stroke();
        if (i % 2) { c.beginPath(); c.moveTo(11, -58); c.quadraticCurveTo(30, -40, 22, -22); c.stroke(); } c.restore(); if (ar > 0 && ar < 1) sparkle(x, y, 26, 1 - ar); });
      const rs = rng(15); for (let k = 0; k < 18; k++) { const t0 = 3.4 + rs() * 2, x = t - t0; if (x < 0) continue; c.save(); c.globalAlpha = clamp(x * 2) * (1 - clamp((x - 1.6) / .6)); c.fillStyle = hsl(rs() * 360, 85, 70); c.font = `${30 + rs() * 30}px serif`; c.fillText(rs() < .5 ? '♪' : '♫', 100 + rs() * 1400 + Math.sin(x * 3) * 20, 900 - x * 260); c.restore(); }
      banner(t - this.banner); } };

  // 16. CORAZÓN: las bolas dibujan un gran corazón que se rellena y late; llueven corazones pequeños.
  F.corazon = { dur: 7, banner: 4.0, notas() { return [...notasStd(.5, 2.0, 99, 8).filter(x => !x.fin), { t: 2.3, midi: 40 }, { t: 2.3, midi: 52 }, { t: 2.75, midi: 40 }, { t: 2.75, midi: 52 }, ...rasgueo(4.0)]; },
    draw(t) { base(t); const C = { x: 800, y: 330 }, V = []; for (let k = 0; k < 90; k++) { const th = k / 90 * 6.28; V.push({ x: C.x + 15.5 * Math.pow(Math.sin(th), 3) * 15, y: C.y - (13 * Math.cos(th) - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th)) * 15 }); }
      const n = G.balls.length, Pt = porContorno(V, n), lat = t > 2.2 ? 1 + .07 * Math.max(0, Math.sin((t - 2.2) * 2 * Math.PI / .9)) ** 6 : 1, sc = p => ({ x: C.x + (p.x - C.x) * lat, y: C.y + (p.y - C.y) * lat });
      const fill = clamp((t - 1.9) / .5); if (fill > 0) { c.save(); c.globalAlpha = .85 * fill; c.beginPath(); V.map(sc).forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); const g = c.createRadialGradient(C.x - 60, C.y - 80, 20, C.x, C.y, 300); g.addColorStop(0, '#ff8a80'); g.addColorStop(1, '#c62828'); c.fillStyle = g; c.shadowBlur = 60; c.shadowColor = '#ff5252'; c.fill(); c.restore(); }
      G.balls.forEach((b, i) => { const v = vuela(sitio(b), Pt[i], t, .4 + i * .04, 1.3, 60), q = v.e >= 1 ? sc(Pt[i]) : v; ball(q.x, q.y, R * (1 - .35 * v.e), v.e > .5 ? 'rgba(255,205,210,.95)' : TEAL, v.e < .3 ? b.label : '', 1, 20 * v.e, '#ff8a80'); });
      const rs = rng(16); for (let k = 0; k < 40; k++) { const t0 = 2.4 + rs() * 3.5, x = t - t0, h = rs(); if (x < 0) continue; corazon(80 + rs() * 1440 + Math.sin(x * 2 + k) * 30, -30 + x * (140 + rs() * 120), 1.2 + rs() * 1.6, hsl(340 + h * 30, 85, 60 + h * 15), 1 - clamp((x - 2.5) / .8), 10); }
      banner(t - this.banner); } };

  // 17. POMPAS: las bolas se convierten en pompas de jabón irisadas que suben y van explotando.
  F.pompas = { dur: 7, banner: 4.4, notas() { const r = rng(17), o = []; for (let i = 0; i < 16; i++) o.push({ t: 1.6 + i * .17 + r() * .05, midi: 76 + [0, 4, 7, 12, 16, 11, 7, 4][i % 8] }); return [...o, ...rasgueo(4.4)]; },
    draw(t) { base(t); const r = rng(27);
      const P = G.balls.map(b => ({ b, rad: 22 + r() * 30, v: 70 + r() * 70, sw: r() * 6.28, pop: 1.6 + r() * 2.8, t0: .3 + r() * .5 }));
      for (let k = 0; k < 22; k++) P.push({ b: null, x0: 60 + r() * 1480, rad: 14 + r() * 40, v: 90 + r() * 90, sw: r() * 6.28, pop: 2.5 + r() * 3.6, t0: 1 + r() * 3 });
      P.forEach((q, i) => { const p0 = q.b ? sitio(q.b) : { x: q.x0, y: 960 }, up = Math.max(0, t - q.t0), crece = clamp(up / .4);
        if (t < q.t0) { if (q.b) ball(p0.x, p0.y, R, TEAL, q.b.label); return; }
        const x = p0.x + Math.sin(up * 1.8 + q.sw) * 26 * clamp(up), y = p0.y - q.v * Math.max(0, up - .3), rad = lerp(R, q.rad, crece);
        if (t >= q.pop) { const te = t - q.pop; if (te > .5) return; c.save(); c.globalAlpha = 1 - te / .5; c.strokeStyle = '#e0f7fa'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, rad * (1 + te * 2), 0, 7); c.stroke(); c.restore();
          for (let j = 0; j < 8; j++) { const an = j * .785; dot(x + Math.cos(an) * rad * (1 + te * 3), y + Math.sin(an) * rad * (1 + te * 3), 3, '#e0f7fa', 1 - te / .5); } return; }
        c.save(); const hue = (t * 90 + i * 40) % 360, g = c.createRadialGradient(x, y, rad * .6, x, y, rad); g.addColorStop(0, 'rgba(255,255,255,0.02)'); g.addColorStop(.8, hsl(hue, 90, 75, .25)); g.addColorStop(1, hsl((hue + 120) % 360, 90, 80, .7));
        c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill(); c.strokeStyle = hsl((hue + 200) % 360, 80, 85, .7); c.lineWidth = 1.5; c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = rad * .12; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, rad * .68, 3.6, 4.3); c.stroke(); c.restore();
        if (q.b && crece < 1) ball(x, y, R * (1 - crece), TEAL, '', 1 - crece); });
      banner(t - this.banner); } };

  // 18. ESTRELLAS FUGACES: se hace de noche; cada bola sale disparada como una estrella fugaz y cruza el cielo.
  F.fugaces = { dur: 7, banner: 4.3, notas() { const o = []; for (let i = 0; i < 12; i++) o.push({ t: .9 + i * .18, midi: 88 - [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27][i] }); return [...o, { t: 3.4, midi: 95 }, { t: 3.55, midi: 100 }, ...rasgueo(4.3)]; },
    draw(t) { base(t); const noche = clamp((t - .2) / .9); c.save(); c.globalAlpha = noche * .85; const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1a3a'); g.addColorStop(1, '#1a0d2e'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
      const rs = rng(18); for (let i = 0; i < 140; i++) { const x = rs() * W, y = rs() * H * .85, tw = Math.sin(t * 3 + i * 1.7) * .5 + .5; dot(x, y, .8 + rs() * 1.6, '#fff', noche * (.3 + .7 * tw), 6); }
      G.balls.forEach((b, i) => { const p = sitio(b), t0 = .8 + i * .09, x = t - t0;
        if (x < 0) { ball(p.x, p.y, R, TEAL, b.label, 1); return; } if (x > 1.6) return;
        const an = -2.5 + (i % 5) * .12, v = 900, hx = p.x + Math.cos(an) * v * x, hy = p.y + Math.sin(an) * v * x * .7, L = 150, col = hsl(40 + (i * 9) % 60, 100, 75);
        const g2 = c.createLinearGradient(hx, hy, hx - Math.cos(an) * L, hy - Math.sin(an) * L * .7); g2.addColorStop(0, col); g2.addColorStop(1, 'rgba(255,255,255,0)'); c.save(); c.strokeStyle = g2; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx - Math.cos(an) * L, hy - Math.sin(an) * L * .7); c.stroke(); c.restore();
        star(hx, hy, 12, col, 1 - clamp((x - 1.2) / .4), x * 5); });
      const tg = t - 3.3; if (tg > 0 && tg < 1.4) { const hx = lerp(-100, W + 200, tg / 1.4), hy = lerp(120, 380, tg / 1.4); c.save(); const g3 = c.createLinearGradient(hx, hy, hx - 420, hy - 75); g3.addColorStop(0, '#fff8d0'); g3.addColorStop(1, 'rgba(255,248,208,0)'); c.strokeStyle = g3; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx - 420, hy - 75); c.stroke(); c.restore(); star(hx, hy, 30, '#fff8d0', 1, tg * 6); sparkle(hx, hy, 50, 1); }
      banner(t - this.banner); } };

  // 19. ARCOÍRIS: las bolas trazan un arcoíris de siete bandas que nace entre dos nubes.
  F.arcoiris = { dur: 7, banner: 4.2, notas() { return [...[60, 62, 64, 65, 67, 69, 71, 72].map((m, i) => ({ t: .9 + i * .22, midi: m + 12 })), ...rasgueo(4.2, 12)]; },
    draw(t) { base(t); const C = { x: 800, y: 560 }, R0 = 420, BW = 22, tr = clamp((t - .9) / 1.6);
      RAINBOW.forEach((col, k) => { if (tr <= 0) return; c.save(); c.strokeStyle = col; c.lineWidth = BW; c.shadowBlur = 16; c.shadowColor = col; c.globalAlpha = .9; c.beginPath(); c.arc(C.x, C.y, R0 - k * BW, Math.PI, Math.PI + Math.PI * eIO(tr)); c.stroke(); c.restore(); });
      const n = G.balls.length; G.balls.forEach((b, i) => { const an = Math.PI + Math.PI * (i + .5) / n, q = { x: C.x + Math.cos(an) * (R0 + 34), y: C.y + Math.sin(an) * (R0 + 34) }, v = vuela(sitio(b), q, t, .3 + i * .025, 1.0, 40), on = clamp((tr - i / n) * 4);
        ball(v.x, v.y, R * (1 - .45 * v.e), on > 0 ? RAINBOW[Math.floor(i / n * 7)] : TEAL, v.e < .3 ? b.label : '', 1, 20 * on); if (on > 0 && on < 1) sparkle(v.x, v.y, 22, 1 - on); });
      [[C.x - R0 + 3 * BW, C.y], [C.x + R0 - 3 * BW, C.y]].forEach(([x, y], k) => { const a = clamp((t - .6) / .5); [[0, 0, 60], [-55, 18, 42], [55, 16, 46], [-25, -30, 44], [30, -26, 40]].forEach(([dx, dy, rr]) => dot(x + dx + Math.sin(t + k) * 6, y + dy, rr * eBack(a), 'rgba(250,250,255,.95)', a, 20)); });
      if (t > 2.6) { const rs = rng(19); for (let k = 0; k < 20; k++) { const an = Math.PI + rs() * Math.PI, d = R0 - rs() * 7 * BW; sparkle(C.x + Math.cos(an) * d, C.y + Math.sin(an) * d, 10 + rs() * 10, Math.max(0, Math.sin(t * 4 + k)) * clamp(t - 2.6)); } }
      banner(t - this.banner, 700); } };

  // 20. COHETE: las bolas montan un cohete que enciende motores, despega entre humo y estalla en estrellas arriba.
  F.cohete = { dur: 7.2, banner: 4.6, notas() { return [...notasStd(.4, 1.8, 99, 8).filter(x => !x.fin), { t: 2.3, midi: 40 }, { t: 2.5, midi: 45 }, { t: 2.7, midi: 52 }, { t: 2.9, midi: 57 }, { t: 3.1, midi: 64 }, ...[...Array(6)].map((_, i) => ({ t: 3.9 + i * .08, midi: 84 + i * 2 })), ...rasgueo(4.6)]; },
    draw(t) { base(t); const C = { x: 800, y: 400 }, V = [{ x: 0, y: -190 }, { x: 55, y: -90 }, { x: 55, y: 80 }, { x: 110, y: 150 }, { x: 55, y: 140 }, { x: -55, y: 140 }, { x: -110, y: 150 }, { x: -55, y: 80 }, { x: -55, y: -90 }];
      const sube = t > 2.6 ? 60 * (t - 2.6) * (t - 2.6) * 7 : 0, tiembla = t > 2.1 && t < 2.6 ? Math.sin(t * 90) * 3 : 0, P = porContorno(V.map(p => ({ x: C.x + p.x, y: C.y + p.y })), G.balls.length);
      const rs = rng(20); if (t > 2.1) for (let k = 0; k < 40; k++) { const t0 = 2.1 + rs() * 1.6, x = t - t0; if (x < 0 || x > 2.2) continue; const sx = C.x + (rs() - .5) * 120 + (rs() - .5) * 300 * x, sy = Math.min(C.y + 170 - (t0 > 2.6 ? 60 * (t0 - 2.6) ** 2 * 7 : 0) + 40 * x, 860); dot(sx, sy, 20 + 70 * x, `rgba(200,200,210,${.35 * (1 - x / 2.2)})`, 1); }
      if (t > 1.9 && sube < 1200) { c.save(); c.translate(C.x + tiembla, C.y - sube); const fl = 1 + .25 * Math.sin(t * 40); const g = c.createLinearGradient(0, 140, 0, 140 + 170 * fl); g.addColorStop(0, '#fff3c4'); g.addColorStop(.4, '#ff9800'); g.addColorStop(1, 'rgba(229,57,53,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-40, 140); c.quadraticCurveTo(0, 140 + 200 * fl, 40, 140); c.fill();
        const body = clamp((t - 1.8) / .4); c.globalAlpha = body; c.beginPath(); V.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); const gb = c.createLinearGradient(-55, 0, 55, 0); gb.addColorStop(0, '#cfd8dc'); gb.addColorStop(.5, '#ffffff'); gb.addColorStop(1, '#90a4ae'); c.fillStyle = gb; c.fill();
        c.fillStyle = '#e53935'; c.beginPath(); c.moveTo(0, -190); c.lineTo(55, -90); c.lineTo(-55, -90); c.fill(); c.beginPath(); c.arc(0, -10, 26, 0, 7); c.fillStyle = '#1e88e5'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#eceff1'; c.stroke(); c.restore(); }
      G.balls.forEach((b, i) => { const v = vuela(sitio(b), P[i], t, .3 + i * .03, 1.2, 50), a = 1 - clamp((t - 1.9) / .3); if (a > 0) ball(v.x, v.y, R * (1 - .5 * v.e), v.e > .5 ? GOLD : TEAL, v.e < .3 ? b.label : '', a, 16 * v.e); });
      const tb = t - 3.85; if (tb > 0) { const rr = rng(201); for (let j = 0; j < 60; j++) { const an = rr() * 6.28, v = 200 + rr() * 300, a = 1 - tb / 2.2; if (a > 0) star(C.x + Math.cos(an) * v * tb, 120 + Math.sin(an) * v * tb * .6 + 60 * tb * tb, 7 + rr() * 6, hsl(rr() * 360, 95, 70), a, tb * 4 + j); } if (tb < .15) dot(C.x, 120, 80 * (1 - tb / .15), '#fff', .9, 60); }
      banner(t - this.banner); } };

  // 21. AURORA: se apaga la luz, aparece una aurora boreal sobre unas montañas y las bolas suben a ser estrellas.
  F.aurora = { dur: 7.5, banner: 4.6, notas() { return [{ t: .6, midi: 52 }, { t: 1.2, midi: 59 }, { t: 1.8, midi: 64 }, { t: 2.4, midi: 68 }, { t: 3.0, midi: 71 }, { t: 3.6, midi: 76 }, ...rasgueo(4.6)]; },
    draw(t) { base(t); const os = clamp((t - .2) / 1); c.save(); c.globalAlpha = os * .9; c.fillStyle = '#050b18'; c.fillRect(0, 0, W, H); c.restore();
      for (let k = 0; k < 4; k++) { const a = clamp((t - .6 - k * .3) / 1.2) * .5; if (a <= 0) continue; const hue = 130 + k * 35;
        for (let x = 0; x < W; x += 6) { const y = 150 + k * 40 + 60 * Math.sin(x * .004 + t * .9 + k * 1.3) + 25 * Math.sin(x * .011 - t * 1.4 + k), h = 140 + 60 * Math.sin(x * .007 + k + t); const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, hsl(hue, 90, 60, 0)); g.addColorStop(.3, hsl(hue, 90, 60, a)); g.addColorStop(1, hsl(hue + 30, 90, 50, 0)); c.fillStyle = g; c.fillRect(x, y, 7, h); } }
      c.save(); c.globalAlpha = os; c.fillStyle = '#03060d'; c.beginPath(); c.moveTo(0, H); [[0, 790], [180, 700], [330, 760], [520, 640], [700, 740], [880, 660], [1050, 760], [1240, 680], [1420, 750], [1600, 700], [1600, H]].forEach(([x, y]) => c.lineTo(x, y)); c.fill(); c.restore();
      const rs = rng(21); G.balls.forEach((b, i) => { const q = { x: 120 + rs() * 1360, y: 60 + rs() * 300 }, v = vuela(sitio(b), q, t, .8 + i * .07, 1.8, 0), tw = .6 + .4 * Math.sin(t * 4 + i * 2);
        if (v.e < 1) ball(v.x, v.y, R * (1 - .8 * v.e), TEAL, v.e < .2 ? b.label : '', 1, 20 * v.e, '#bff'); else { dot(v.x, v.y, 4 + 2 * tw, '#fff', 1, 20); sparkle(v.x, v.y, 12 * tw, tw * .8, '#dff'); } });
      banner(t - this.banner); } };

  // 22. CONGA: las bolas se ponen en fila y bailan una ola de saltos de colores bajo los focos.
  F.conga = { dur: 7, banner: 4.3, notas() { const o = []; for (let i = 0; i < 14; i++) o.push({ t: 1.2 + i * .2, midi: [64, 64, 67, 64, 69, 67, 64, 62, 64, 64, 67, 64, 71, 72][i] }); return [...o, ...rasgueo(4.3)]; },
    draw(t) { base(t); const n = G.balls.length, Y = 470;
      for (let k = 0; k < 3; k++) { const a = clamp((t - .8) / .5) * .16, x = 800 + Math.sin(t * 1.3 + k * 2.1) * 520; c.save(); c.globalAlpha = a; const g = c.createLinearGradient(x, 0, x, Y + 60); g.addColorStop(0, hsl(k * 120 + 40, 90, 70, 1)); g.addColorStop(1, hsl(k * 120 + 40, 90, 70, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(x - 30, 0); c.lineTo(x + 30, 0); c.lineTo(x + 230, Y + 60); c.lineTo(x - 230, Y + 60); c.fill(); c.restore(); }
      G.balls.forEach((b, i) => { const q = { x: 180 + i * 1240 / Math.max(1, n - 1), y: Y }, v = vuela(sitio(b), q, t, .3 + i * .03, .9, 50), baila = clamp((t - 1.2) / .3), fase = t * 6.3 - i * .5, s = Math.sin(fase), salto = Math.max(0, s) * 90 * baila, aplas = s < -.7 ? 1 + .25 * (-s - .7) / .3 : 1;
        if (v.e >= 1) { c.save(); c.globalAlpha = .35; c.fillStyle = '#000'; c.beginPath(); c.ellipse(v.x, Y + R + 4, R * (1 - salto / 200), 6, 0, 0, 7); c.fill(); c.restore(); }
        c.save(); c.translate(v.x, v.y - salto); c.scale(aplas, 1 / aplas); ball(0, 0, R * (1 - .1 * v.e), baila > 0 ? hsl((i * 15 + t * 160) % 360, 85, 60) : TEAL, v.e < .3 ? b.label : '', 1, 18 * baila); c.restore(); });
      banner(t - this.banner, 690); } };

  // 23. CORONA: las bolas dibujan una corona que se dora, se llena de joyas y la recorre un brillo.
  F.corona = { dur: 7, banner: 4.0, notas() { return [...notasStd(.5, 2.0, 99, 8).filter(x => !x.fin), ...[2.3, 2.45, 2.6, 2.75, 2.9].map((t, i) => ({ t, midi: [83, 88, 91, 95, 100][i] })), ...rasgueo(4.0, 12)]; },
    draw(t) { base(t); const C = { x: 800, y: 360 }, V = [[-200, 110], [200, 110], [200, -10], [230, -130], [120, -40], [70, -150], [0, -50], [-70, -150], [-120, -40], [-230, -130], [-200, -10]].map(([x, y]) => ({ x: C.x + x, y: C.y + y }));
      const P = porContorno(V, G.balls.length), dora = clamp((t - 1.8) / .5), bob = t > 2.3 ? Math.sin((t - 2.3) * 2) * 6 : 0;
      if (dora > 0) { c.save(); c.translate(0, bob); c.globalAlpha = dora; c.beginPath(); V.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); const g = c.createLinearGradient(0, C.y - 150, 0, C.y + 110); g.addColorStop(0, '#fff2b0'); g.addColorStop(.5, '#e2b34f'); g.addColorStop(1, '#a8741a'); c.fillStyle = g; c.shadowBlur = 50; c.shadowColor = 'rgba(226,179,79,.8)'; c.fill();
        c.shadowBlur = 0; c.strokeStyle = '#7a5210'; c.lineWidth = 4; c.stroke(); c.fillStyle = 'rgba(122,82,16,.5)'; c.fillRect(C.x - 200, C.y + 60, 400, 14);
        c.save(); c.clip(); const sx = C.x - 400 + ((t - 2.2) * 500) % 1100; const sg = c.createLinearGradient(sx, 0, sx + 140, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.6)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = sg; c.fillRect(C.x - 300, C.y - 200, 600, 400); c.restore();
        [[230, -130, '#e53935'], [70, -150, '#1e88e5'], [-70, -150, '#43a047'], [-230, -130, '#8e24aa'], [0, 20, '#e53935'], [-120, 40, '#1e88e5'], [120, 40, '#43a047']].forEach(([x, y, col], k) => { const ap = eBack(clamp((t - 2.2 - k * .12) / .3)); dot(C.x + x, C.y + y, 16 * ap, col, 1, 18); dot(C.x + x - 5, C.y + y - 5, 5 * ap, 'rgba(255,255,255,.8)'); });
        c.restore(); }
      G.balls.forEach((b, i) => { const v = vuela(sitio(b), P[i], t, .3 + i * .035, 1.2, 60), a = 1 - dora; if (a > 0) ball(v.x, v.y, R * (1 - .5 * v.e), v.e > .5 ? GOLD : TEAL, v.e < .3 ? b.label : '', a, 16 * v.e); });
      if (t > 2.6) { const rs = rng(23); for (let k = 0; k < 12; k++) { const an = rs() * 6.28, d = 230 + rs() * 90; sparkle(C.x + Math.cos(an) * d, C.y + bob + Math.sin(an) * d * .6, 12 + rs() * 12, Math.max(0, Math.sin(t * 4 + k * 1.3)) * clamp(t - 2.6)); } }
      banner(t - this.banner); } };

  // 24. ¡BRAVO!: las bolas (y otras que llegan volando) escriben ¡BRAVO! en grande y la palabra se ilumina en ola.
  F.bravo = { dur: 7, banner: 4.0, notas() { return [...notasStd(.5, 2.2, 99, 10).filter(x => !x.fin), ...[2.6, 2.8, 3.0, 3.2, 3.4].map((t, i) => ({ t, midi: [76, 79, 83, 88, 91][i] })), ...rasgueo(4.0)]; },
    draw(t) { base(t); const pts = puntosTexto('BRAVO!', 800, 330, 26), r = rng(24);
      pts.forEach((q, i) => { const o = origen(i, r), v = vuela(o, q, t, .3 + i * .018, 1.2, 60), ola = t > 2.6 ? Math.max(0, Math.sin((t - 2.6) * 5 - q.x * .01)) : 0, hue = (q.x * .25 + t * 60) % 360;
        if (!G.balls[i] && t < .3 + i * .018) return; ball(v.x, v.y - ola * 14, lerp(G.balls[i] ? R : 8, 13, v.e) * (1 + .3 * ola), v.e > .6 ? hsl(hue, 85, 60) : TEAL, v.e < .3 ? o.label : '', 1, 14 + 25 * ola); });
      banner(t - this.banner); } };

  // ---- Finales de los estudios de SWEEP (12-05, Alberto: "los finales me gustan originales como los estamos haciendo") ----
  // Cuerda vibrando: desplazamiento por golpes { x, t, amp, hue } (cada golpe, una onda local que se apaga).
  function cuerdaViva(s, golpes, t, ancho = 90) {
    const y0 = yOf(s), act = golpes.filter(g => t > g.t && t - g.t < 1.6); if (!act.length) return;
    const a = Math.max(...act.map(g => Math.exp(-(t - g.t) * 2.2))), hue = act[act.length - 1].hue;
    c.save(); c.strokeStyle = hsl(hue, 90, 65, .25 + .7 * a); c.lineWidth = 2 + 3 * a; c.shadowBlur = 22 * a; c.shadowColor = hsl(hue, 90, 60); c.beginPath();
    for (let k = 0; k <= 160; k++) { const x = LEFT + (RIGHT - LEFT) * k / 160; let d = 0;
      act.forEach(g => { const dt = t - g.t; d += g.amp * Math.exp(-dt * 3) * Math.exp(-Math.pow((x - g.x) / (ancho + dt * 500), 2)) * Math.sin(dt * 38 - Math.abs(x - g.x) * .045); });
      k ? c.lineTo(x, y0 + d) : c.moveTo(x, y0 + d); }
    c.stroke(); c.restore();
  }
  function pua(x, y, s, rot, a = 1, glow = 0) { if (a <= 0) return; c.save(); c.globalAlpha = clamp(a); c.translate(x, y); c.rotate(rot); c.scale(s, s);
    c.beginPath(); c.moveTo(0, 34); c.bezierCurveTo(-14, 20, -34, -4, -30, -20); c.bezierCurveTo(-26, -36, 26, -36, 30, -20); c.bezierCurveTo(34, -4, 14, 20, 0, 34); c.closePath();
    if (glow) { c.shadowBlur = glow; c.shadowColor = GOLD; } const g = c.createLinearGradient(-30, -34, 30, 34); g.addColorStop(0, '#fff1b8'); g.addColorStop(.5, '#e2b34f'); g.addColorStop(1, '#a8701c');
    c.fillStyle = g; c.fill(); c.shadowBlur = 0; c.lineWidth = 2.5 / s; c.strokeStyle = 'rgba(255,255,255,.8)'; c.stroke(); c.restore(); }

  // 25. BARRIDO: una púa gigante barre las seis cuerdas tres veces (sube, baja, sube más rápido); cada cuerda vibra al paso
  // y las bolas se enganchan detrás de la púa como una estela. Al final la púa estalla en estrellas sobre las cuerdas doradas.
  const PASADAS = [[.5, 1.3, 1], [1.5, 2.1, -1], [2.3, 2.7, 1]], YB = yOf(0) + 45, YT = yOf(5) - 45;
  const puaX = t => 330 + 940 * clamp((t - .5) / 2.2);
  const puaY = t => { let y = YB; for (const [t0, t1, d] of PASADAS) { if (t < t0) break; const u = clamp((t - t0) / (t1 - t0)); y = d > 0 ? lerp(YB, YT, u) : lerp(YT, YB, u); } return y; };
  const cruces = () => { const out = []; PASADAS.forEach(([t0, t1, d], k) => { for (let s = 0; s < 6; s++) { const u = (YB - yOf(s)) / (YB - YT); out.push({ s, t: t0 + (t1 - t0) * (d > 0 ? u : 1 - u), pasada: k }); } }); return out; };
  F.barrido = { dur: 7, banner: 4.0, notas() { const E = [40, 47, 52, 56, 59, 64]; return [...cruces().map(x => ({ t: x.t, midi: E[x.s] + (x.pasada === 2 ? 12 : 0) })),
      ...[3.2, 3.32, 3.44, 3.56].map((t, i) => ({ t, midi: [76, 80, 83, 88][i] })), ...rasgueo(4.0)]; },
    draw(t) { base(t); const X = cruces(), hueS = s => (200 + s * 28) % 360;
      for (let s = 0; s < 6; s++) cuerdaViva(s, X.filter(x => x.s === s).map(x => ({ x: puaX(x.t), t: x.t, amp: 16, hue: hueS(s) })), t);
      // Cuerdas doradas tras el estallido.
      if (t > 3.2) for (let s = 0; s < 6; s++) { const k = clamp((t - 3.2 - (5 - s) * .06) / .4); c.save(); c.globalAlpha = k * (1 - clamp((t - 5.6) / .8) * .6); c.strokeStyle = GOLD; c.lineWidth = 3; c.shadowBlur = 20; c.shadowColor = GOLD; c.beginPath(); c.moveTo(LEFT, yOf(s)); c.lineTo(RIGHT, yOf(s)); c.stroke(); c.restore(); }
      // Bolas: se enganchan a la púa en su primer cruce y la siguen en fila.
      const capt = G.balls.map(b => ({ b, tc: X.find(x => x.s === b.s && x.pasada === 0).t })).sort((p, q) => p.tc - q.tc || p.b.f - q.b.f);
      const ptP = tt => (tt < 2.7 ? { x: puaX(tt), y: puaY(tt) } : { x: lerp(puaX(2.7), 800, eIO((tt - 2.7) / .5)), y: lerp(puaY(2.7), 360, eIO((tt - 2.7) / .5)) });
      capt.forEach((p, i) => { const o = sitio(p.b), lag = .07 * (i + 1), q = ptP(Math.max(0, t - lag)), e = eOut((t - p.tc) / .25);
        if (t > 3.2) { const te = t - 3.2, r = rng(300 + i); for (let j = 0; j < 5; j++) { const an = r() * 6.28, v = 250 + r() * 260, a = 1 - te / 1.6; if (a > 0) star(q.x + Math.cos(an) * v * te, q.y + Math.sin(an) * v * te + 120 * te * te, 9 + r() * 6, hsl((i * 30 + j * 40) % 360, 95, 65), a, te * 6); } return; }
        ball(lerp(o.x, q.x, e), lerp(o.y, q.y, e), R * (1 - .45 * e), e > 0 ? hsl((i * 30 + t * 90) % 360, 85, 60, .95) : TEAL, e < .3 ? p.b.label : '', 1, 20 * e); });
      // La púa: entra, barre, sube al centro girando y estalla.
      if (t < 3.25) { const inA = clamp((t - .1) / .35), q = ptP(t), giro = t > 2.7 ? (t - 2.7) * 9 : -.5 + .25 * Math.sin(t * 6), s = 1.6 + (t > 2.7 ? 1.4 * eIO((t - 2.7) / .5) : 0);
        pua(q.x, q.y, s * eBack(inA), giro, inA, 30); }
      if (t > 3.2 && t < 3.6) { const k = (t - 3.2) / .4; dot(800, 360, 220 * eOut(k), '#fff8d0', (1 - k) * .9, 80); for (let j = 0; j < 3; j++) { c.save(); c.globalAlpha = 1 - k; c.strokeStyle = hsl(j * 120 + 40, 95, 65); c.lineWidth = 6; c.beginPath(); c.arc(800, 360, 80 + 420 * eOut(k) * (1 - j * .2), 0, 7); c.stroke(); c.restore(); } }
      banner(t - this.banner); } };

  // 26. CASCADA DE NOTAS: las bolas suben y se juntan arriba en una fuente de luz; de ella cae una cascada de gotas de
  // colores que hace vibrar las cuerdas donde golpea (con su nota, en arpegio de Am) y llena de luz el fondo; final en Am.
  const GOTAS = (() => { const r = rng(26), out = []; for (let j = 0; j < 46; j++) out.push({ te: 1.0 + j * .047, x: 800 + (r() - .5) * 360, vx: (r() - .5) * 160, hue: [190, 170, 45, 210, 280][j % 5] }); return out; })();
  const Y0C = 172, GRAV = 900, cruceGota = (g, s) => g.te + Math.sqrt(2 * (yOf(s) - Y0C) / GRAV);
  F.cascada = { dur: 7.2, banner: 4.3, notas() { const AM = [81, 76, 72, 69, 64, 60, 57, 52]; return [...GOTAS.filter((_, j) => j % 2 === 0).map((g, k) => ({ t: cruceGota(g, 5), midi: AM[k % 8] + (k >= 16 ? 12 : 0) })),
      ...[3.7, 3.85, 4.0].map((t, i) => ({ t, midi: [69, 72, 76][i] })), ...ACORDE_AM.map((m, i) => ({ t: 4.3 + i * .018, midi: m, fin: true }))]; },
    draw(t) { base(t);
      // Fondo que se llena de luz desde abajo (el "lago" de la cascada).
      const lv = clamp((t - 1.6) / 2.2); if (lv > 0) { const yl = 900 - 260 * eOut(lv), g = c.createLinearGradient(0, yl, 0, 900); g.addColorStop(0, 'rgba(38,198,218,0)'); g.addColorStop(.4, `rgba(38,198,218,${.22 * lv})`); g.addColorStop(1, `rgba(226,179,79,${.35 * lv})`); c.fillStyle = g; c.fillRect(0, yl, W, 900 - yl);
        c.save(); c.globalAlpha = .5 * lv; c.strokeStyle = '#bff6ff'; c.lineWidth = 2; c.beginPath(); for (let x = 0; x <= W; x += 20) { const y = yl + 6 * Math.sin(x * .02 + t * 3); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.restore(); }
      // Las cuerdas vibran donde caen las gotas.
      for (let s = 0; s < 6; s++) cuerdaViva(s, GOTAS.map(g => { const tc = cruceGota(g, s); return { x: g.x + g.vx * (tc - g.te), t: tc, amp: 9, hue: g.hue }; }), t, 60);
      // Fuente arriba: las bolas suben a juntarse y se vuelven luz.
      const fu = clamp((t - .5) / .6) * (1 - clamp((t - 3.4) / .6)); if (fu > 0) { dot(800, Y0C, 36 + 6 * Math.sin(t * 8), 'rgba(191,246,255,.5)', fu, 60); dot(800, Y0C, 16, "#fff", fu, 30); }
      G.balls.forEach((b, i) => { const o = sitio(b), x = (t - .15 - i * .03) / .8, e = eIO(x), a = 1 - clamp((x - .85) / .2);
        if (a > 0) ball(lerp(o.x, 800, e) + Math.sin(e * 3.14) * (i % 2 ? 80 : -80), lerp(o.y, Y0C, e), R * (1 - .6 * e), e > .2 ? hsl((i * 40) % 360, 85, 62) : TEAL, e < .3 ? b.label : '', a, 20 * e); });
      // Gotas cayendo, con salpicadura en cada cuerda.
      GOTAS.forEach((g, j) => { const dt = t - g.te; if (dt < 0) return; const x = g.x + g.vx * dt, y = Y0C + .5 * GRAV * dt * dt, yl = 900 - 260 * eOut(clamp((t - 1.6) / 2.2)), gold = clamp((t - 3.3) / .5);
        if (y < yl + 20) { for (let k = 1; k < 6; k++) { const d2 = Math.max(0, dt - k * .018); dot(g.x + g.vx * d2, Y0C + .5 * GRAV * d2 * d2, 7 * (1 - k / 6), hsl(g.hue, 90, 70), .5 * (1 - k / 6), 8); }
          dot(x, y, 8, gold > 0 ? GOLD : hsl(g.hue, 90, 65), 1, 16); }
        for (let s = 0; s < 6; s++) { const ts = t - cruceGota(g, s); if (ts > 0 && ts < .45) { const xs = g.x + g.vx * (cruceGota(g, s) - g.te), r = rng(j * 7 + s); for (let k = 0; k < 4; k++) { const an = -Math.PI / 2 + (r() - .5) * 2.4, v = 90 + r() * 90; dot(xs + Math.cos(an) * v * ts, yOf(s) + Math.sin(an) * v * ts + 400 * ts * ts, 3, hsl(g.hue, 95, 75), 1 - ts / .45, 8); } } } });
      // Arco iris de gotas al llenarse.
      if (t > 3.6) { const k = clamp((t - 3.6) / .9); for (let j = 0; j < 7; j++) { c.save(); c.globalAlpha = .55 * k * (1 - clamp((t - 6.2) / .8)); c.strokeStyle = RAINBOW[j]; c.lineWidth = 9; c.shadowBlur = 14; c.shadowColor = RAINBOW[j]; c.beginPath(); c.arc(800, 760, 520 - j * 11, Math.PI, Math.PI + Math.PI * eOut(k)); c.stroke(); c.restore(); } }
      banner(t - this.banner); } };
  const ACORDE_AM = [45, 52, 57, 60, 64, 69];

  // ── Finales nuevos para el Calentamiento (12-06, Alberto: "¡cuantos más finales tengamos mejor!"). ──
  // 27. GALAXIA: se hace de noche; las bolas giran hacia el centro y forman los brazos de una galaxia en espiral que rota,
  // con un núcleo dorado que late; al final la galaxia se enciende en colores.
  const BRAZO = (i, n, t) => { const brazo = i % 3, u = (Math.floor(i / 3) + 1) / (Math.ceil(n / 3) + 1), an = brazo * 2.094 + u * 4.2 + t * .5, r = 40 + u * 300; return { x: 800 + Math.cos(an) * r, y: 380 + Math.sin(an) * r * .55 }; };
  F.galaxia = { dur: 7.2, banner: 4.4, notas() { return [{ t: .5, midi: 40 }, ...[...Array(10)].map((_, i) => ({ t: 1.0 + i * .2, midi: [64, 71, 76, 79, 83, 76, 79, 83, 88, 91][i] })), { t: 3.3, midi: 52 }, { t: 3.3, midi: 59 }, ...rasgueo(4.4, 12)]; },
    draw(t) { base(t); const noche = clamp((t - .2) / .8); c.save(); c.globalAlpha = noche * .9; c.fillStyle = '#060414'; c.fillRect(0, 0, W, H); c.restore();
      const rs = rng(27); for (let i = 0; i < 120; i++) dot(rs() * W, rs() * H, .7 + rs() * 1.4, '#fff', noche * (.3 + .6 * (Math.sin(t * 2.5 + i) * .5 + .5)), 4);
      const gx = clamp((t - .9) / 1.6); if (gx > 0) { // polvo de los brazos
        const rp = rng(270); for (let k = 0; k < 420; k++) { const brazo = k % 3, u = rp(), an = brazo * 2.094 + u * 4.2 + t * .5 + (rp() - .5) * .5, r = 40 + u * 330 + (rp() - .5) * 30;
          if (u > gx) continue; dot(800 + Math.cos(an) * r, 380 + Math.sin(an) * r * .55, 1 + rp() * 2, hsl(t > 3.3 ? (200 + u * 160 + t * 40) % 360 : 220 + u * 60, 80, 75), .55 * gx, 6); } }
      const nuc = clamp((t - 1.4) / .8); if (nuc > 0) { const lat = 1 + .12 * Math.sin(t * 6); dot(800, 380, 110 * nuc * lat, 'rgba(255,214,120,.18)', 1, 80); dot(800, 380, 46 * nuc * lat, 'rgba(255,236,180,.8)', 1, 50); dot(800, 380, 18 * nuc, '#fff', 1, 30); }
      if (t > 3.3 && t < 3.8) { const k = (t - 3.3) / .5; c.save(); c.globalAlpha = 1 - k; c.strokeStyle = '#ffe08a'; c.lineWidth = 5; c.beginPath(); c.ellipse(800, 380, 60 + 520 * eOut(k), (60 + 520 * eOut(k)) * .55, 0, 0, 7); c.stroke(); c.restore(); }
      const n = G.balls.length; G.balls.forEach((b, i) => { const q = BRAZO(i, n, Math.max(0, t - 1.9)), v = vuela(sitio(b), q, t, .5 + i * .05, 1.4, 0), on = clamp((t - 3.3) / .4);
        // en el vuelo, giro alrededor del centro (remolino) además del trayecto
        const tw = Math.sin(v.e * Math.PI) * 120, an = Math.atan2(v.y - 380, v.x - 800) + Math.PI / 2;
        ball(v.x + Math.cos(an) * tw, v.y + Math.sin(an) * tw * .55, R * (1 - .5 * v.e), on > 0 ? hsl((i * 47 + t * 60) % 360, 85, 65) : v.e > .5 ? GOLD : TEAL, v.e < .3 ? b.label : '', 1, 10 + 20 * v.e); });
      banner(t - this.banner, 700); } };

  // 28. TREN: un tren de vapor entra por las cuerdas; cada bola salta a un vagón (con su color), el tren silba, arranca
  // y cruza la pantalla dejando humo; vuelve de frente por la otra cuerda y frena en el centro.
  F.tren = { dur: 7.4, banner: 4.8, notas() { return [{ t: .4, midi: 45 }, { t: .7, midi: 45 }, { t: 1.0, midi: 45 }, { t: 1.3, midi: 45 }, ...[...Array(8)].map((_, i) => ({ t: 1.5 + i * .11, midi: [64, 67, 71, 72, 74, 76, 79, 84][i] })),
      { t: 2.55, midi: 83 }, { t: 2.56, midi: 88 }, { t: 3.4, midi: 40 }, { t: 3.7, midi: 40 }, { t: 3.95, midi: 40 }, { t: 4.15, midi: 40 }, ...rasgueo(4.8)]; },
    draw(t) { base(t); const n = G.balls.length, Y = 560, VAG = 92;
      // vía
      const via = clamp((t - .1) / .5); c.save(); c.globalAlpha = via; c.strokeStyle = '#8d6e63'; c.lineWidth = 6; for (let x = 0; x < W; x += 44) { c.beginPath(); c.moveTo(x, Y + 52); c.lineTo(x + 26, Y + 52); c.stroke(); } c.strokeStyle = '#cfd8dc'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, Y + 46); c.lineTo(W, Y + 46); c.stroke(); c.restore();
      // posición de la locomotora: entra (0.3-1.4), espera, arranca (2.6) y sale por la derecha (hasta 3.4); vuelve de la izquierda y frena en el centro (3.6-4.6)
      const largo = (n + 1) * VAG; let lx;
      if (t < 1.4) lx = lerp(-200, 800 + largo / 2, eOut((t - .3) / 1.1)); else if (t < 2.6) lx = 800 + largo / 2; else if (t < 3.5) lx = 800 + largo / 2 + 1900 * Math.pow(clamp((t - 2.6) / .9), 2); else lx = lerp(-150, 800 + largo / 2, eOut((t - 3.5) / 1.1));
      const bote = t > 2.6 || t < 1.4 ? Math.abs(Math.sin(t * 22)) * 3 : 0;
      // humo
      const rs = rng(28); for (let k = 0; k < 36; k++) { const t0 = .3 + k * .13, x = t - t0; if (x < 0 || x > 1.6) continue; const lx0 = t0 < 1.4 ? lerp(-200, 800 + largo / 2, eOut((t0 - .3) / 1.1)) : t0 < 2.6 ? 800 + largo / 2 : t0 < 3.5 ? 800 + largo / 2 + 1900 * Math.pow(clamp((t0 - 2.6) / .9), 2) : lerp(-150, 800 + largo / 2, eOut((t0 - 3.5) / 1.1));
        dot(lx0 - 30 + (rs() - .5) * 40 - 60 * x, Y - 110 - 160 * x, 18 + 50 * x, `rgba(220,220,230,${.4 * (1 - x / 1.6)})`, 1); }
      c.save(); c.translate(lx, Y - bote); // locomotora (mira a la derecha)
      c.fillStyle = '#c62828'; rrect(-110, -60, 110, 90, 10); c.fill(); c.fillStyle = '#263238'; rrect(-110, -110, 55, 55, 8); c.fill(); c.fillStyle = '#ffe082'; c.fillRect(-100, -100, 35, 28);
      c.fillStyle = '#37474f'; c.fillRect(-40, -100, 24, 42); c.fillStyle = GOLD; c.beginPath(); c.moveTo(0, 30); c.lineTo(34, 30); c.lineTo(0, -10); c.fill(); dot(-6, -30, 12, '#fff59d', 1, 30);
      [-90, -30].forEach(x => { c.beginPath(); c.arc(x, 34, 18, 0, 7); c.fillStyle = '#212121'; c.fill(); c.strokeStyle = GOLD; c.lineWidth = 3; c.stroke(); c.save(); c.translate(x, 34); c.rotate(lx / 18); c.beginPath(); c.moveTo(-16, 0); c.lineTo(16, 0); c.stroke(); c.restore(); });
      c.restore();
      // vagones y bolas
      G.balls.forEach((b, i) => { const vx = lx - 110 - (i + 1) * VAG + 6, col = RAINBOW[i % 7], dentro = vx > -VAG && vx < W + VAG;
        if (dentro) { c.save(); c.translate(vx, Y - bote); c.fillStyle = col; c.globalAlpha = .9; rrect(0, -20, VAG - 12, 50, 8); c.fill(); c.globalAlpha = 1; c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#555'; c.fillRect(VAG - 12, 4, 12, 6);
          [18, VAG - 30].forEach(x => { c.beginPath(); c.arc(x, 34, 11, 0, 7); c.fillStyle = '#212121'; c.fill(); }); c.restore(); }
        const salta = 1.4 + i * .07, q = { x: vx + (VAG - 12) / 2, y: Y - bote - 44 }, v = vuela(sitio(b), q, t, salta, .5, 90);
        if (t < salta) ball(v.x, v.y, R, TEAL, b.label, 1); else if (dentro || v.e < 1) ball(v.e < 1 ? v.x : q.x, v.e < 1 ? v.y : q.y, R * .85, hsl((i * 37) % 360, 85, 62), b.label, 1, 14); });
      if (t > 2.5 && t < 2.9) { const k = (t - 2.5) / .4; for (let j = 0; j < 3; j++) { c.save(); c.globalAlpha = 1 - k; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(lx - 30, Y - 120, 20 + j * 18 + 30 * k, -2.2, -1); c.stroke(); c.restore(); } }
      banner(t - this.banner, 240); } };

  // 29. FLOR: las bolas se colocan en círculo y brotan como pétalos de una flor que se abre, gira despacio y suelta
  // semillas de luz que flotan hacia arriba.
  F.flor = { dur: 7, banner: 4.3, notas() { return [...[60, 64, 67, 72, 76, 79, 84].map((m, i) => ({ t: 1.6 + i * .16, midi: m })), ...[3.1, 3.4, 3.7].map((t, i) => ({ t, midi: [88, 91, 96][i] })), ...rasgueo(4.3, 12)]; },
    draw(t) { base(t); const C = { x: 800, y: 370 }, n = Math.max(6, G.balls.length), abre = eOut(clamp((t - 1.5) / 1.4)), gira = t > 1.5 ? (t - 1.5) * .25 : 0;
      // tallo y hojas
      const ta = clamp((t - .4) / .9); if (ta > 0) { c.save(); c.strokeStyle = '#43a047'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(C.x, 880); c.quadraticCurveTo(C.x - 50, 650, C.x, lerp(880, C.y + 40, ta)); c.stroke();
        if (ta > .6) { const h = (ta - .6) / .4; c.fillStyle = '#66bb6a'; [[-1, 720], [1, 640]].forEach(([d, y]) => { c.save(); c.translate(C.x - 22, y); c.rotate(d * .7); c.scale(h, h); c.beginPath(); c.ellipse(d * 50, 0, 55, 20, 0, 0, 7); c.fill(); c.restore(); }); } c.restore(); }
      // pétalos
      for (let k = 0; k < n; k++) { const an = gira + k * 6.283 / n, L = 170 * abre; if (L < 2) continue; c.save(); c.translate(C.x, C.y); c.rotate(an); const g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, hsl((330 + k * 9) % 360, 85, 75)); g.addColorStop(1, hsl((300 + k * 14) % 360, 80, 55)); c.fillStyle = g; c.shadowBlur = 20; c.shadowColor = hsl(320, 90, 60);
        c.beginPath(); c.ellipse(L / 2 + 20, 0, L / 2 + 10, 34 + 16 * abre, 0, 0, 7); c.fill(); c.restore(); }
      // bolas: van al borde de la flor y quedan como gotas de color en la punta de cada pétalo; el centro, dorado
      G.balls.forEach((b, i) => { const an = gira + (i % n) * 6.283 / n, rr = 40 + 170 * abre, q = { x: C.x + Math.cos(an) * rr, y: C.y + Math.sin(an) * rr }, v = vuela(sitio(b), q, t, .3 + i * .05, 1.2, 60);
        ball(v.x, v.y, R * (1 - .45 * v.e), v.e > .5 ? hsl((i * 50) % 360, 85, 65) : TEAL, v.e < .3 ? b.label : '', 1, 16 * v.e); });
      const cen = clamp((t - 1.5) / .5); if (cen > 0) { dot(C.x, C.y, 48 * eBack(cen), '#f9a825', 1, 40); const rp = rng(29); for (let k = 0; k < 24; k++) { const an = rp() * 6.28, d = rp() * 38; dot(C.x + Math.cos(an) * d * cen, C.y + Math.sin(an) * d * cen, 3, '#6d4c41', cen); } }
      // semillas de luz
      if (t > 3) { const rs = rng(290); for (let k = 0; k < 30; k++) { const t0 = 3 + rs() * 2.5, x = t - t0; if (x < 0) continue; dot(C.x + (rs() - .5) * 300 + Math.sin(x * 3 + k) * 30, C.y - 60 * x - 40 * x * x, 4, '#fff9c4', clamp(1 - x / 2.5), 14); } }
      banner(t - this.banner, 700); } };

  // 30. PIANO: aparece un teclado de piano; cada bola cae sobre una tecla, que se hunde, se ilumina y suena (escala de
  // C mayor subiendo y bajando); al final las teclas se encienden en arcoíris de una punta a otra.
  const TECLAS = 15, TX0 = 260, TW = (1340 - 260) / TECLAS, TY = 575, TH = 190;   // debajo del mástil (la 6ª está en y≈502)
  const golpeTecla = i => .9 + i * .14;
  F.piano = { dur: 7.2, banner: 4.5, notas() { const C = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84]; return [...G.balls.map((_, i) => ({ t: golpeTecla(i), midi: C[i % TECLAS] })).filter(x => x.t < 3.6), ...[3.7, 3.82, 3.94].map((t, i) => ({ t, midi: [84, 88, 91][i] })), ...rasgueo(4.5, 12)]; },
    draw(t) { base(t); const ap = eOut(clamp((t - .3) / .5));
      if (ap > 0) { c.save(); c.globalAlpha = ap; c.translate(0, (1 - ap) * 120);
        c.fillStyle = '#111'; rrect(TX0 - 20, TY - 30, TECLAS * TW + 40, TH + 50, 14); c.fill();
        for (let k = 0; k < TECLAS; k++) { const x = TX0 + k * TW, gol = G.balls.map((_, i) => i).filter(i => i % TECLAS === k).map(golpeTecla), hund = gol.some(g => t > g && t < g + .25) ? 8 : 0, luz = Math.max(0, ...gol.map(g => t > g ? 1 - (t - g) / .8 : 0)), arco = t > 3.7 ? clamp((t - 3.7 - k * .04) / .3) : 0;
          c.fillStyle = arco > 0 ? RAINBOW[k % 7] : luz > 0 ? `rgba(255,${230 - 60 * luz},${150 - 100 * luz},1)` : '#f5f5f5'; c.shadowBlur = 25 * Math.max(luz, arco); c.shadowColor = arco ? RAINBOW[k % 7] : GOLD; rrect(x + 2, TY + hund, TW - 4, TH, 6); c.fill(); c.shadowBlur = 0; }
        for (let k = 0; k < TECLAS - 1; k++) if (![2, 6, 9, 13].includes(k)) { c.fillStyle = '#1b1b1b'; rrect(TX0 + (k + 1) * TW - TW * .3, TY, TW * .6, TH * .6, 4); c.fill(); }
        c.restore(); }
      G.balls.forEach((b, i) => { const k = i % TECLAS, q = { x: TX0 + k * TW + TW / 2, y: TY + TH - 40 }, tg = golpeTecla(i), v = vuela(sitio(b), q, t, tg - .7, .7, 140);
        if (t < tg + .05) ball(v.x, v.y, R * (1 - .3 * v.e), v.e > .3 ? hsl((k * 24) % 360, 85, 62) : TEAL, v.e < .3 ? b.label : '', 1, 14 * v.e);
        else { const te = t - tg; if (te < .6) for (let j = 0; j < 5; j++) { const an = -Math.PI / 2 + (j - 2) * .45; star(q.x + Math.cos(an) * 160 * te, q.y - 120 + Math.sin(an) * 160 * te, 7, hsl((k * 24) % 360, 95, 70), 1 - te / .6, te * 6); } } });
      if (t > 3.7) { const rs = rng(30); for (let j = 0; j < 14; j++) { const tt = t - 3.7 - rs() * 1.5; if (tt > 0 && tt < 2) { const x = TX0 + rs() * TECLAS * TW; c.save(); c.globalAlpha = 1 - tt / 2; c.fillStyle = hsl(rs() * 360, 90, 70); c.font = '700 44px Arial'; c.textAlign = 'center'; c.fillText(rs() < .5 ? '♪' : '♫', x, TY - 40 - 160 * tt); c.restore(); } } }
      banner(t - this.banner, 250); } };

  // 31. TOBOGÁN: las bolas suben por una escalera a lo alto de un tobogán arcoíris en espiral y bajan deslizando una
  // tras otra; abajo caen a una piscina de luz que salpica.
  const TOBO = u => { const an = -Math.PI / 2 + u * Math.PI * 3.2, r = 90 + 150 * u; return { x: 800 + Math.cos(an) * r * 1.4, y: 170 + u * 470 + Math.sin(an) * r * .25 }; };
  F.tobogan = { dur: 7.4, banner: 4.8, notas() { const o = []; for (let i = 0; i < 12; i++) o.push({ t: 1.5 + i * .17, midi: 88 - [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19][i] }); return [...o, ...[3.9, 4.0, 4.1].map((t, i) => ({ t, midi: [52, 59, 64][i] })), ...rasgueo(4.8)]; },
    draw(t) { base(t); const ap = clamp((t - .2) / .6);
      if (ap > 0) { c.save(); c.globalAlpha = ap; for (let k = 0; k < 7; k++) { c.strokeStyle = RAINBOW[k]; c.lineWidth = 7; c.beginPath(); for (let u = 0; u <= 1.001; u += .01) { const q = TOBO(u); const y = q.y - 18 + k * 6; u ? c.lineTo(q.x, y) : c.moveTo(q.x, y); } c.stroke(); } c.restore();
        // piscina
        const g = c.createRadialGradient(800 + 340, 720, 10, 800 + 340, 720, 220); g.addColorStop(0, `rgba(38,198,218,${.55 * ap})`); g.addColorStop(1, 'rgba(38,198,218,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(1140, 720, 230, 60, 0, 0, 7); c.fill(); }
      const fin = TOBO(1);
      G.balls.forEach((b, i) => { const ts = 1.4 + i * .17, cima = TOBO(0), v = vuela(sitio(b), cima, t, .3 + i * .05, Math.max(.4, ts - .35 - i * .05), 60);
        if (t < ts) { ball(v.x, v.y, R * (1 - .3 * v.e), v.e > .5 ? hsl((i * 31) % 360, 85, 62) : TEAL, v.e < .3 ? b.label : '', 1, 12 * v.e); return; }
        const u = eIO(clamp((t - ts) / 1.1)), q = TOBO(u);
        if (u < 1) { ball(q.x, q.y - 26, R * .7, hsl((i * 31) % 360, 85, 62), '', 1, 16); return; }
        const te = t - ts - 1.1, x = fin.x + 250 * te, y = fin.y - 26 - 260 * te + 600 * te * te;
        if (y < 720) ball(x, y, R * .7, hsl((i * 31) % 360, 85, 62), '', 1, 16);
        else { const ts2 = te - (Math.sqrt(1) * 0), rr = rng(310 + i); for (let j = 0; j < 6; j++) { const an = -Math.PI / 2 + (rr() - .5) * 2.2, vv = 120 + rr() * 120, k = clamp(te - .55) * 1.6; if (k < 1) dot(1140 + (x - 1140) * .3 + Math.cos(an) * vv * k, 720 + Math.sin(an) * vv * k + 300 * k * k, 5, '#bff6ff', 1 - k, 10); } } });
      banner(t - this.banner, 700); } };

  // 32. MARIPOSAS: cada bola se abre en una mariposa de colores que aleta, revolotea por el mástil y se posa formando un
  // corazón de alas; al final echan a volar todas hacia arriba.
  function mariposa(x, y, s, hue, aleta, a = 1) { if (a <= 0) return; c.save(); c.globalAlpha = clamp(a); c.translate(x, y); c.scale(s, s); const w = .25 + .75 * Math.abs(Math.cos(aleta));
    c.shadowBlur = 14; c.shadowColor = hsl(hue, 90, 60); c.fillStyle = hsl(hue, 85, 62);
    [-1, 1].forEach(d => { c.save(); c.scale(d * w, 1); c.beginPath(); c.ellipse(16, -12, 18, 14, -.5, 0, 7); c.fill(); c.fillStyle = hsl(hue + 40, 85, 70); c.beginPath(); c.ellipse(12, 12, 11, 9, .5, 0, 7); c.fill(); c.fillStyle = hsl(hue, 85, 62); c.restore(); });
    c.shadowBlur = 0; c.fillStyle = '#222'; c.beginPath(); c.ellipse(0, 0, 3.5, 16, 0, 0, 7); c.fill(); c.restore(); }
  F.mariposas = { dur: 7.2, banner: 4.4, notas() { return [...[...Array(10)].map((_, i) => ({ t: .9 + i * .2, midi: [76, 79, 83, 84, 86, 88, 91, 88, 86, 84][i] })), { t: 3.1, midi: 64 }, { t: 3.3, midi: 68 }, { t: 3.5, midi: 71 }, ...rasgueo(4.4, 12)]; },
    draw(t) { base(t); const n = G.balls.length, H0 = { x: 800, y: 380 };
      G.balls.forEach((b, i) => { const o = sitio(b), th = (i / n) * Math.PI * 2, hx = 16 * Math.pow(Math.sin(th), 3), hy = -(13 * Math.cos(th) - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th)), q = { x: H0.x + hx * 13, y: H0.y + hy * 13 }, hue = (i * 360 / n + 300) % 360;
        const abre = clamp((t - .5 - i * .03) / .4); if (abre <= 0) { ball(o.x, o.y, R, TEAL, b.label, 1); return; }
        if (abre < 1) ball(o.x, o.y, R * (1 - abre), TEAL, '', 1 - abre);
        let x, y; const e = eIO(clamp((t - .9 - i * .02) / 1.8));
        const vuelo = Math.sin(t * 2.3 + i) * 70 * (1 - e) * clamp(t - .9), vy = Math.cos(t * 1.7 + i * 1.3) * 50 * (1 - e) * clamp(t - .9);
        x = lerp(o.x, q.x, e) + vuelo; y = lerp(o.y, q.y, e) + vy - Math.sin(e * Math.PI) * 120;
        const sube = t > 5.0 ? Math.pow(t - 5.0, 2) * 260 : 0, dx = t > 5.0 ? Math.sin(i * 2.1) * 120 * (t - 5.0) : 0;
        mariposa(x + dx, y - sube, .85 + .4 * abre * .4, hue, t * (e < 1 ? 14 : 5) + i, abre); });
      if (t > 2.9 && t < 4.6) { const k = clamp((t - 2.9) / .4) * (1 - clamp((t - 4.0) / .6)); const rs = rng(32); for (let j = 0; j < 16; j++) sparkle(H0.x + (rs() - .5) * 500, H0.y + (rs() - .5) * 400, 10 + rs() * 10, k * Math.max(0, Math.sin(t * 5 + j))); }
      banner(t - this.banner, 700); } };

  // 33. RELOJ DE TONOS (para el ii-V-I por los 12 tonos de 6CuerdasOnline): las bolas vuelan a una esfera con las 12
  // tonalidades; una aguja da la vuelta y cada tono se enciende al pasar (suena su tónica); al final la esfera entera brilla.
  const TONOS = ['C', 'Bb', 'Ab', 'Gb', 'E', 'D', 'Db', 'B', 'A', 'G', 'F', 'Eb'];
  F.tonos = { dur: 7.4, banner: 4.7, notas() { const M = [60, 58, 56, 54, 52, 50, 61, 59, 57, 55, 53, 51]; return [...M.map((m, k) => ({ t: 1.6 + k * .2, midi: m + 12 })), ...[4.1, 4.2, 4.3].map((t, i) => ({ t, midi: [60, 64, 67][i] + 12 })), ...rasgueo(4.7)]; },
    draw(t) { base(t); const C = { x: 800, y: 380 }, RR = 230, ap = eOut(clamp((t - .3) / .6)), giro = clamp((t - 1.5) / 2.4);
      if (ap > 0) { c.save(); c.globalAlpha = ap; const g = c.createRadialGradient(C.x, C.y, 20, C.x, C.y, RR + 50); g.addColorStop(0, 'rgba(40,40,60,.95)'); g.addColorStop(1, 'rgba(10,10,20,.95)'); c.fillStyle = g; c.beginPath(); c.arc(C.x, C.y, (RR + 50) * ap, 0, 7); c.fill();
        c.lineWidth = 6; c.strokeStyle = GOLD; c.shadowBlur = 20 * giro; c.shadowColor = GOLD; c.stroke(); c.restore(); }
      TONOS.forEach((k, i) => { const an = -Math.PI / 2 + i * Math.PI / 6, x = C.x + Math.cos(an) * RR, y = C.y + Math.sin(an) * RR, on = giro * 12 > i, flash = on ? clamp(1 - (giro * 12 - i) / 2) : 0, todo = clamp((t - 4.0) / .4);
        const b = G.balls[i], o = b ? sitio(b) : { x: i % 2 ? -60 : W + 60, y: 200 + i * 30 }, v = vuela(o, { x, y }, t, .3 + i * .06, 1.0, 50);
        ball(v.x, v.y, R * (1 + .3 * v.e + .3 * flash), todo > 0 ? hsl((i * 30 + t * 80) % 360, 85, 60) : on ? GOLD : TEAL, v.e > .6 ? '' : (b ? b.label : ''), 1, 10 + 30 * Math.max(flash, todo));
        if (v.e >= 1) { c.save(); c.fillStyle = on ? '#1a1206' : '#fff'; c.font = '700 22px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k, v.x, v.y + 1); c.restore(); } });
      // las bolas que sobran giran por dentro
      G.balls.slice(12).forEach((b, j) => { const an = t * 1.5 + j, rr = 90 + (j % 3) * 30, v = vuela(sitio(b), { x: C.x + Math.cos(an) * rr, y: C.y + Math.sin(an) * rr }, t, .4 + j * .05, 1.0, 40); ball(v.x, v.y, R * .6, hsl((j * 45) % 360, 80, 62), '', ap, 12); });
      if (giro > 0) { const an = -Math.PI / 2 + giro * Math.PI * 2; c.save(); c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineCap = 'round'; c.shadowBlur = 16; c.shadowColor = '#fff'; c.beginPath(); c.moveTo(C.x, C.y); c.lineTo(C.x + Math.cos(an) * (RR - 45), C.y + Math.sin(an) * (RR - 45)); c.stroke(); c.restore(); dot(C.x, C.y, 12, GOLD, 1, 20); }
      if (t > 4.0) { const k = clamp((t - 4.0) / .6); c.save(); c.globalAlpha = (1 - k) * .9; c.strokeStyle = '#ffe08a'; c.lineWidth = 8; c.beginPath(); c.arc(C.x, C.y, RR + 50 + 200 * k, 0, 7); c.stroke(); c.restore(); }
      banner(t - this.banner, 720); } };

  // 34. CADENA DE LIGADOS (para los 7 ejercicios de ligados de José Luis Arrazola): las bolas bajan a siete piedras en
  // fila (una por ejercicio); una chispa salta de piedra en piedra por arcos de ligado, alternando H y P, y cada piedra
  // se enciende con su número al recibirla; al final las siete botan a la vez en arcoíris.
  F.ligados = { dur: 7.4, banner: 4.8, notas() { const M = [67, 69, 71, 72, 74, 76, 78, 79]; return [...M.map((m, k) => ({ t: 1.7 + k * .3, midi: m + 12 })), ...rasgueo(4.8)]; },
    draw(t) { base(t); const N7 = 7, Y = 430, X = k => 260 + k * 180, chispa = (t - 1.7) / .3;   // chispa: piedra en la que está (0..7)
      for (let k = 0; k < N7; k++) { const b = G.balls[k], dest = { x: X(k), y: Y }, v = b ? vuela(sitio(b), dest, t, .3 + k * .07, 1.0, 60) : { x: dest.x, y: dest.y, e: clamp((t - .6 - k * .07) / .5) },
          on = chispa >= k, flash = on ? clamp(1 - (chispa - k) / 1.5) : 0, fin = clamp((t - 4.3) / .3), bote = fin > 0 ? Math.abs(Math.sin((t - 4.3) * 5 + k * .5)) * 40 * fin : 0;
        ball(v.x, v.y - bote, R * (1.15 + .35 * flash), fin > 0 ? RAINBOW[k] : on ? GOLD : TEAL, v.e >= 1 ? (on ? String(k + 1) : '') : (b && v.e < .5 ? b.label : ''), b ? 1 : v.e, 10 + 30 * Math.max(flash, fin));
        // arco de ligado hacia la siguiente, que se dibuja al pasar la chispa, con su H o su P encima
        if (k < N7 - 1) { const u = clamp(chispa - k); if (u > 0) { const x0 = X(k) + 30, x1 = X(k + 1) - 30, cy = Y - 110;
          c.save(); c.strokeStyle = fin > 0 ? RAINBOW[k] : GOLD; c.lineWidth = 6; c.lineCap = 'round'; c.shadowBlur = 14; c.shadowColor = GOLD; c.beginPath();
          for (let q = 0; q <= u + 1e-6; q += .04) { const x = lerp(x0, x1, q), y = (1 - q) * (1 - q) * (Y - 30) + 2 * q * (1 - q) * cy + q * q * (Y - 30); q ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
          c.fillStyle = '#fff'; c.font = '700 26px Arial'; c.textAlign = 'center'; c.globalAlpha = clamp(u * 2); c.fillText(k % 2 ? 'P' : 'H', (x0 + x1) / 2, cy + 22); c.restore();
          if (u < 1) { const x = lerp(x0, x1, u), y = (1 - u) * (1 - u) * (Y - 30) + 2 * u * (1 - u) * cy + u * u * (Y - 30); dot(x, y, 9, '#fff', 1, 24); sparkle(x, y, 18, .8); } } } }
      // las bolas que sobran caen como chispas detrás de la fila
      G.balls.slice(N7).forEach((b, j) => { const v = vuela(sitio(b), { x: 260 + ((j * 137) % 1080), y: Y + 140 }, t, .4 + j * .04, 1.0, 40); ball(v.x, v.y, R * .55, hsl((j * 50) % 360, 80, 62), '', 1 - clamp((t - 3) / 1), 10); });
      banner(t - this.banner, 700); } };

  // 35-41. FINALES DE LOS LIGADOS DE ARRAZOLA (12-07, un vídeo por ejercicio, Alberto: "fin impresionante y original"):
  // cada uno juega con la idea de su ejercicio. orig(i): de dónde sale la bola i (si hay menos bolas que piezas, las que
  // faltan nacen en su sitio).
  const orig = (i, q) => (G.balls[i] ? sitio(G.balls[i]) : q);
  const lbl = i => (G.balls[i] ? G.balls[i].label : '');
  const SCALE = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79];

  // 35. CUERDA AL AIRE (ej. 1): las bolas se posan en una cuerda enorme que vibra en armónicos (1, 2, 3, 4 vientres);
  // al final la cuerda se vuelve arcoíris y las bolas salen disparadas hacia arriba como chispas.
  F.cuerdaAire = { dur: 7.4, banner: 4.8, notas() { return [{ t: 1.5, midi: 55 }, { t: 2.2, midi: 67 }, { t: 2.9, midi: 74 }, { t: 3.6, midi: 79 }, ...rasgueo(4.8)]; },
    draw(t) { base(t); const Y = 400, X0 = 120, X1 = 1480, ap = clamp((t - .3) / .5), arm = 1 + Math.min(3, Math.floor(clamp((t - 1.5) / 2.8) * 4)), amp = 70 * clamp((t - 1.5) / .3) * (1 - .25 * (arm - 1) / 3);
      const yAt = x => Y + Math.sin(Math.PI * arm * (x - X0) / (X1 - X0)) * amp * Math.sin(t * 22);
      if (ap > 0) { c.save(); c.globalAlpha = ap; c.lineWidth = 7; c.shadowBlur = 18; const arco = t > 4.2;
        if (arco) for (let k = 0; k < 7; k++) { c.strokeStyle = RAINBOW[k]; c.beginPath(); for (let x = X0 + k * (X1 - X0) / 7; x <= X0 + (k + 1) * (X1 - X0) / 7 + 1; x += 8) { x === X0 + k * (X1 - X0) / 7 ? c.moveTo(x, yAt(x)) : c.lineTo(x, yAt(x)); } c.shadowColor = RAINBOW[k]; c.stroke(); }
        else { c.strokeStyle = GOLD; c.shadowColor = GOLD; c.beginPath(); for (let x = X0; x <= X1; x += 8) x === X0 ? c.moveTo(x, yAt(x)) : c.lineTo(x, yAt(x)); c.stroke(); }
        c.restore(); dot(X0, Y, 12, '#fff', ap, 16); dot(X1, Y, 12, '#fff', ap, 16);
        c.save(); c.globalAlpha = ap * clamp((t - 1.5) / .3); c.fillStyle = '#fff'; c.font = '700 30px Arial'; c.textAlign = 'center'; c.fillText(['', '1', '2', '3', '4'][arm] + ' ' + (arm === 1 ? 'vientre' : 'vientres'), 800, 220); c.restore(); }
      const nB = Math.max(12, G.balls.length);
      for (let i = 0; i < nB; i++) { const x = X0 + (i + .5) * (X1 - X0) / nB, q = { x, y: Y }, v = vuela(orig(i, { x, y: -40 }), q, t, .3 + i * .04, 1.0, 60), hue = (i * 360 / nB) % 360;
        if (t < 4.4) ball(v.x, v.e >= 1 ? yAt(x) : v.y, R * .8, v.e >= 1 ? hsl(hue, 85, 62) : TEAL, v.e < .4 ? lbl(i) : '', 1, 8 + 12 * v.e);
        else { const u = t - 4.4 - i * .03; if (u < 0) { ball(x, yAt(x), R * .8, hsl(hue, 85, 62), '', 1, 20); continue; } const y = yAt(x) - 900 * u + 500 * u * u; if (y > -40) { ball(x, y, R * .6, hsl(hue, 85, 62), '', 1, 22); sparkle(x, y + 30, 12, 1 - u); } } }
      banner(t - this.banner, 700); } };

  // 36. MARTILLO (ej. 2): las bolas forman una escalera que sube; un martillo dorado baja escalón a escalón y cada golpe
  // hace saltar la bola con chispas; arriba del todo, golpe final y lluvia de estrellas.
  F.martillo = { dur: 7.4, banner: 4.9, notas() { return [...[...Array(8)].map((_, k) => ({ t: 1.6 + k * .32, midi: SCALE[k] + 12 })), { t: 4.3, midi: 84 }, ...rasgueo(4.9)]; },
    draw(t) { base(t); const N8 = 8, P = k => ({ x: 230 + k * 163, y: 560 - k * 52 }), golpe = (t - 1.6) / .32;
      for (let k = 0; k < N8; k++) { const q = P(k); c.save(); c.globalAlpha = clamp((t - .4) / .5); c.fillStyle = 'rgba(255,255,255,.08)'; c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.fillRect(q.x - 70, q.y + 30, 140, 900); c.strokeRect(q.x - 70, q.y + 30, 140, 900); c.restore(); }
      for (let k = 0; k < N8; k++) { const q = P(k), v = vuela(orig(k, { x: q.x, y: -40 }), q, t, .3 + k * .06, .9, 70), dado = golpe >= k, d = golpe - k, salto = d >= 0 && d < 1 ? Math.sin(d * Math.PI) * 60 : 0;
        ball(v.x, v.y - salto, R * (dado ? 1.1 : 1), t > 4.3 ? RAINBOW[k % 7] : dado ? GOLD : TEAL, v.e < .4 ? lbl(k) : dado ? String(k + 1) : '', 1, dado ? 24 : 8);
        if (d >= 0 && d < .6) { const rr = rng(360 + k); for (let j = 0; j < 8; j++) { const an = -Math.PI * rr(), vv = 60 + rr() * 90; sparkle(q.x + Math.cos(an) * vv * d * 2, q.y - 20 + Math.sin(an) * vv * d * 2, 10, 1 - d / .6, '#ffe08a'); } } }
      // martillo: va del escalón actual al siguiente, sube y cae
      if (t > 1.2 && t < 4.6) { const g = Math.max(-.5, Math.min(N8 - .01, golpe)), k = Math.max(0, Math.ceil(g)), fr = g - Math.floor(g), q = P(Math.min(N8 - 1, k)), alto = g < 0 ? 120 : Math.sin(fr * Math.PI) * 120 + (fr > .5 ? 0 : 0);
        c.save(); c.translate(q.x, q.y - R - 30 - alto); c.rotate(-.35 * Math.sin(fr * Math.PI)); c.fillStyle = '#8d6e63'; c.fillRect(-6, -150, 12, 150); c.fillStyle = GOLD; c.shadowBlur = 20; c.shadowColor = GOLD; c.fillRect(-48, -32, 96, 40); c.restore(); }
      if (t > 4.3) { const rs = rng(36); for (let j = 0; j < 40; j++) { const x = rs() * W, y = ((t - 4.3) * (180 + rs() * 200) + rs() * 300) - 100; star(x, y, 8 + rs() * 8, RAINBOW[j % 7], clamp(1.2 - (t - 4.3) / 3), t * 2 + j); } }
      banner(t - this.banner, 720); } };

  // 37. TIRACHINAS (ej. 3, tirón): cada bola cuelga de dos gomas; la goma se estira hacia abajo, se suelta y la bola sale
  // disparada hasta estallar en un fuego artificial de su color.
  F.tirachinas = { dur: 7.6, banner: 5.0, notas() { const o = []; for (let k = 0; k < 7; k++) o.push({ t: 2.0 + k * .3, midi: 84 - [0, 2, 4, 5, 7, 9, 11][k] }); return [...o, ...rasgueo(5.0)]; },
    draw(t) { base(t); const N7 = 7, X = k => 260 + k * 180, Y = 520;
      for (let k = 0; k < N7; k++) { const q = { x: X(k), y: Y }, v = vuela(orig(k, { x: q.x, y: H + 40 }), q, t, .3 + k * .06, .9, 50), t0 = 1.2 + k * .3, est = clamp((t - t0) / .8), suelta = t - t0 - .8, col = RAINBOW[k];
        let bx = v.x, by = v.y; if (v.e >= 1 && suelta < 0) by = Y + 110 * eOut(est); if (suelta >= 0) by = Y + 110 - suelta * 1500 + suelta * suelta * 900;
        if (v.e >= 1 && suelta < .12) { c.save(); c.strokeStyle = 'rgba(255,214,120,.8)'; c.lineWidth = 4; c.beginPath(); c.moveTo(q.x - 70, Y - 60); c.lineTo(bx, by); c.lineTo(q.x + 70, Y - 60); c.stroke(); c.restore(); }
        c.save(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 6; c.globalAlpha = clamp((t - .3) / .5); c.beginPath(); c.moveTo(q.x - 70, Y - 60); c.lineTo(q.x - 70, Y + 200); c.moveTo(q.x + 70, Y - 60); c.lineTo(q.x + 70, Y + 200); c.stroke(); c.restore();
        const pico = .8; if (suelta < pico) ball(bx, by, R, v.e >= 1 ? col : TEAL, v.e < .4 ? lbl(k) : '', 1, 10 + 20 * est);
        else { const u = suelta - pico, cx = q.x, cy = Y + 110 - pico * 1500 + pico * pico * 900, rr = rng(370 + k); for (let j = 0; j < 22; j++) { const an = j / 22 * Math.PI * 2, vv = 220 * eOut(u / 1.2); dot(cx + Math.cos(an) * vv, cy + Math.sin(an) * vv + 80 * u * u, 6, col, 1 - u / 2, 16); if (j % 3 === 0) sparkle(cx + Math.cos(an) * vv * .6, cy + Math.sin(an) * vv * .6, 10, 1 - u / 1.5); } } }
      banner(t - this.banner, 720); } };

  // 38. ESCALERA CROMÁTICA (ej. 4): doce bolas, una por semitono con los doce colores del círculo, forman una escalera de
  // caracol; una luz sube por ella de cuatro en cuatro (1-2-3-4) y, arriba, la escalera entera gira y brilla.
  F.escaleraCromatica = { dur: 7.4, banner: 4.8, notas() { return [...[...Array(12)].map((_, k) => ({ t: 1.6 + k * .2 + Math.floor(k / 4) * .12, midi: 64 + k })), ...rasgueo(4.8)]; },
    draw(t) { base(t); const C = { x: 800, y: 380 }, gira = t > 4.2 ? (t - 4.2) * 2.2 : 0, luz = (t - 1.6) / .2;
      const pos = k => { const an = k / 12 * Math.PI * 2.4 + gira, r = 330; return { x: C.x + Math.cos(an) * r, y: C.y + 200 - k * 34 + Math.sin(an) * 70, z: Math.sin(an) }; };
      const orden = [...Array(12).keys()].sort((a, b) => pos(a).z - pos(b).z);
      c.save(); c.globalAlpha = clamp((t - .6) / .6) * .5; c.strokeStyle = GOLD; c.lineWidth = 3; c.beginPath(); for (let u = 0; u <= 11.01; u += .1) { const an = u / 12 * Math.PI * 2.4 + gira, x = C.x + Math.cos(an) * 330, y = C.y + 200 - u * 34 + Math.sin(an) * 70; u ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.restore();
      orden.forEach(k => { const q = pos(k), v = vuela(orig(k, { x: q.x, y: H + 40 }), q, t, .3 + k * .05, 1.0, 60), on = luz >= k, fl = on ? clamp(1 - (luz - k) / 1.5) : 0, nm = ['E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B', 'C', 'C#', 'D', 'D#'][k];
        ball(v.e >= 1 ? q.x : v.x, v.e >= 1 ? q.y : v.y, R * (.85 + .2 * (q.z + 1) / 2 + .3 * fl), on ? hsl(k * 30, 85, 60) : TEAL, v.e < .4 ? lbl(k) : on ? nm : '', .55 + .45 * (q.z + 1) / 2 + .3 * on, 8 + 30 * fl); });
      if (t > 4.2) { const k = clamp((t - 4.2) / .7); c.save(); c.globalAlpha = (1 - k) * .8; c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.ellipse(C.x, C.y, 360 + 300 * k, 120 + 120 * k, 0, 0, 7); c.stroke(); c.restore(); }
      banner(t - this.banner, 720); } };

  // 39. TRIÁNGULOS (ej. 5, dedos 1-3-4 en tresillos): las bolas se juntan de tres en tres en triángulos que giran; los
  // triángulos se van encajando en uno enorme que acaba en estrella de colores.
  F.triangulos = { dur: 7.4, banner: 4.8, notas() { const o = []; [0, 1, 2, 3].forEach(g => [0, 4, 5].forEach((iv, j) => o.push({ t: 1.6 + g * .5 + j * .14, midi: 60 + g * 5 + iv + 12 }))); return [...o, ...rasgueo(4.8)]; },
    draw(t) { base(t); const C = { x: 800, y: 390 }, NG = 4, junta = eIO(clamp((t - 2.6) / 1.4)), giro = t * 1.6;
      const centros = [{ x: 380, y: 300 }, { x: 1220, y: 300 }, { x: 380, y: 560 }, { x: 1220, y: 560 }], grande = g => ({ x: C.x + Math.cos(-Math.PI / 2 + g * Math.PI * 2 / 3) * 190, y: C.y + Math.sin(-Math.PI / 2 + g * Math.PI * 2 / 3) * 190 });
      for (let g = 0; g < NG; g++) { const c0 = g < 3 ? { x: lerp(centros[g].x, grande(g).x, junta), y: lerp(centros[g].y, grande(g).y, junta) } : { x: lerp(centros[g].x, C.x, junta), y: lerp(centros[g].y, C.y, junta) }, rad = 95 * (1 - .3 * junta), gg = giro * (g % 2 ? -1 : 1) * (1 - junta * .7);
        const pts = [0, 1, 2].map(j => ({ x: c0.x + Math.cos(gg + j * Math.PI * 2 / 3) * rad, y: c0.y + Math.sin(gg + j * Math.PI * 2 / 3) * rad })), ap = clamp((t - 1.6 - g * .5) / .3), col = hsl(g * 90 + 20, 85, 62);
        if (ap > 0) { c.save(); c.globalAlpha = ap; c.strokeStyle = col; c.lineWidth = 5; c.shadowBlur = 18; c.shadowColor = col; c.beginPath(); pts.forEach((p, j) => (j ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); c.stroke(); c.fillStyle = hsl(g * 90 + 20, 85, 62, .12); c.fill(); c.restore(); }
        pts.forEach((p, j) => { const i = g * 3 + j, v = vuela(orig(i, { x: p.x, y: -40 }), p, t, .3 + i * .05, 1.1, 60); ball(v.e >= 1 ? p.x : v.x, v.e >= 1 ? p.y : v.y, R * .85, ap > 0 ? col : TEAL, v.e < .4 ? lbl(i) : ap > 0 ? ['1', '3', '4'][j] : '', 1, 8 + 16 * ap); }); }
      if (t > 4.1) { const k = clamp((t - 4.1) / .5); star(C.x, C.y, 260 * eBack(k), `hsla(45,90%,62%,${.35 * (1 - clamp((t - 5) / 1.5))})`, 1, t * .5, 6); const rs = rng(39); for (let j = 0; j < 18; j++) sparkle(C.x + (rs() - .5) * 700, C.y + (rs() - .5) * 420, 10 + rs() * 8, k * Math.max(0, Math.sin(t * 6 + j))); }
      banner(t - this.banner, 720); } };

  // 40. OLA (ej. 6, H P P H H): las bolas surfean una ola que recorre la pantalla con el dibujo del ejercicio (sube, baja,
  // baja, sube, sube); cada vez más alta, hasta que rompe en espuma de colores.
  F.ola = { dur: 7.4, banner: 4.8, notas() { const pat = [0, 4, 2, 0, 2, 4]; const o = []; for (let r = 0; r < 3; r++) pat.forEach((iv, j) => o.push({ t: 1.5 + r * .8 + j * .13, midi: 72 + iv + r * 2 })); return [...o, ...rasgueo(4.8)]; },
    draw(t) { base(t); const nB = Math.max(18, G.balls.length), amp = 40 + 110 * clamp((t - 1.5) / 2.6), rompe = clamp((t - 4.2) / .8);
      const PAT = [0, 1, .5, 0, .5, 1], yAt = x => { const u = ((x / 1600) * 6 - t * 2.4) % 6, k = ((u % 6) + 6) % 6, i = Math.floor(k), f = k - i, a = PAT[i], b = PAT[(i + 1) % 6], e = f * f * (3 - 2 * f); return 600 - lerp(a, b, e) * amp * 2; };
      c.save(); c.globalAlpha = clamp((t - .4) / .6); const g = c.createLinearGradient(0, 300, 0, 900); g.addColorStop(0, 'rgba(38,198,218,.45)'); g.addColorStop(1, 'rgba(10,40,60,.1)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 900); for (let x = 0; x <= 1600; x += 10) c.lineTo(x, yAt(x)); c.lineTo(1600, 900); c.fill();
      c.strokeStyle = '#bff6ff'; c.lineWidth = 4; c.beginPath(); for (let x = 0; x <= 1600; x += 10) x ? c.lineTo(x, yAt(x)) : c.moveTo(x, yAt(x)); c.stroke(); c.restore();
      for (let i = 0; i < nB; i++) { const x = 80 + i * 1440 / (nB - 1), q = { x, y: yAt(x) - R }, v = vuela(orig(i, { x, y: -40 }), q, t, .3 + i * .03, 1.0, 50), hue = (i * 20 + t * 60) % 360;
        if (rompe <= 0) ball(v.e >= 1 ? x : v.x, v.e >= 1 ? q.y : v.y, R * .7, v.e >= 1 ? hsl(hue, 85, 62) : TEAL, v.e < .4 ? lbl(i) : '', 1, 14);
        else { const rr = rng(400 + i), an = -Math.PI / 2 + (rr() - .5) * 1.6, vv = 300 + rr() * 300, u = rompe * 1.3; ball(x + Math.cos(an) * vv * u, q.y + Math.sin(an) * vv * u + 500 * u * u, R * .55 * (1 - rompe * .5), hsl(hue, 85, 62), '', 1 - clamp(rompe - .6) * 2, 18); sparkle(x + Math.cos(an) * vv * u * .7, q.y + Math.sin(an) * vv * u * .7, 12, 1 - rompe, '#e0fbff'); } }
      banner(t - this.banner, 700); } };

  // 41. INFINITO (ej. 7, P H H P P): las bolas recorren un ocho tumbado (∞) en dos colores que se cruzan en el centro
  // (tirón un lado, martillo el otro); al final el ∞ entero se enciende en arcoíris y late.
  F.infinito = { dur: 7.4, banner: 4.8, notas() { const pat = [4, 0, 2, 4, 2, 0]; const o = []; for (let r = 0; r < 3; r++) pat.forEach((iv, j) => o.push({ t: 1.5 + r * .8 + j * .13, midi: 74 + iv - r })); return [...o, ...rasgueo(4.8)]; },
    draw(t) { base(t); const C = { x: 800, y: 380 }, A = 480, nB = Math.max(16, G.balls.length), lem = u => { const s = Math.sin(u), cc = Math.cos(u), d = 1 + s * s; return { x: C.x + A * cc / d, y: C.y + A * s * cc / d }; }, fin = clamp((t - 4.2) / .4), lat = 1 + .06 * fin * Math.sin(t * 10);
      c.save(); c.globalAlpha = clamp((t - .5) / .6); c.lineWidth = 8; c.lineCap = 'round'; for (let k = 0; k < 120; k++) { const u0 = k / 120 * Math.PI * 2, u1 = (k + 1) / 120 * Math.PI * 2, p0 = lem(u0), p1 = lem(u1); c.strokeStyle = fin > 0 ? hsl((k * 3 + t * 120) % 360, 85, 60) : Math.cos(u0) > 0 ? 'rgba(226,179,79,.6)' : 'rgba(38,198,218,.6)'; c.beginPath(); c.moveTo(C.x + (p0.x - C.x) * lat, C.y + (p0.y - C.y) * lat); c.lineTo(C.x + (p1.x - C.x) * lat, C.y + (p1.y - C.y) * lat); c.stroke(); } c.restore();
      c.save(); c.globalAlpha = clamp((t - 1) / .5) * (1 - fin); c.fillStyle = GOLD; c.font = '700 44px Arial'; c.textAlign = 'center'; c.fillText('P', C.x + 300, C.y + 14); c.fillStyle = '#26c6da'; c.fillText('H', C.x - 300, C.y + 14); c.restore();
      for (let i = 0; i < nB; i++) { const u = i / nB * Math.PI * 2 + Math.pow(Math.max(0, t - 1.6), 2) * .8, p = lem(u), q = { x: C.x + (p.x - C.x) * lat, y: C.y + (p.y - C.y) * lat }, v = vuela(orig(i, { x: q.x, y: -40 }), lem(i / nB * Math.PI * 2), t, .3 + i * .04, 1.0, 60);
        const col = fin > 0 ? hsl((i * 360 / nB + t * 90) % 360, 85, 62) : Math.cos(u) > 0 ? GOLD : '#26c6da';
        ball(t < 1.6 ? v.x : q.x, t < 1.6 ? v.y : q.y, R * .75, v.e >= 1 ? col : TEAL, v.e < .4 ? lbl(i) : '', 1, 12 + 18 * fin); }
      if (fin > 0) dot(C.x, C.y, 18 * (1 + Math.sin(t * 10) * .3), '#fff', fin, 40);
      banner(t - this.banner, 720); } };

  window.FINAL = {
    lista: Object.keys(F), dur: n => F[n].dur, banner: n => F[n].banner, notas: n => F[n].notas.call(F[n]),
    async prepara(g) { G = g; cv = document.getElementById('final') || document.body.appendChild(Object.assign(document.createElement('canvas'), { id: 'final', width: W, height: H }));
      cv.style.cssText = 'position:absolute;left:0;top:0;z-index:50'; c = cv.getContext('2d');
      if (g.img) { img = new Image(); await new Promise(r => { img.onload = r; img.src = g.img; }); } },
    dibuja(n, t) { c.clearRect(0, 0, W, H); c.save(); F[n].draw.call(F[n], t); c.restore(); },
  };
})();
