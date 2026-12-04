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

  window.FINAL = {
    lista: Object.keys(F), dur: n => F[n].dur, banner: n => F[n].banner, notas: n => F[n].notas.call(F[n]),
    async prepara(g) { G = g; cv = document.getElementById('final') || document.body.appendChild(Object.assign(document.createElement('canvas'), { id: 'final', width: W, height: H }));
      cv.style.cssText = 'position:absolute;left:0;top:0;z-index:50'; c = cv.getContext('2d');
      if (g.img) { img = new Image(); await new Promise(r => { img.onload = r; img.src = g.img; }); } },
    dibuja(n, t) { c.clearRect(0, 0, W, H); c.save(); F[n].draw.call(F[n], t); c.restore(); },
  };
})();
