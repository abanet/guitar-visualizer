// Licks MAYORES en La (pedido de Alberto 12-13: "lo principal son licks mayores", organizados por posición de la
// pentatónica mayor, reales, útiles y representativos). Vocabulario clásico de blues mayor (B.B. King, T-Bone Walker,
// Freddie King, Allman/Betts, Chuck Berry, country-blues) escrito por nosotros, no copiado de ningún método.
// Mismo formato que _proto-frases-data.js. Formas de la pentatónica mayor de A (como en los vídeos del canal):
//   G trastes 2-5 (y 14-17) · E 4-7 · D 6/7-10 · C 9-12 · A 11/12-14
// Suenan sobre la base de blues en La (compases 1-4 = A7, swing): form.fromBar 1, frases de 3 compases como mucho.
// La b3 (C) es la blue note de la escala de blues mayor: va en violeta (blue: 3).
const n = (str, f, d, o = {}) => ({ s: 6 - str, f, d, ...o });
const r = d => ({ r: true, d });
const on = (str, f) => ({ s: 6 - str, f });          // nota que suena a la vez (also)
const T = 1 / 3;                                     // tresillo de corchea (los pulsos con tresillos no llevan swing)
const rep = (k, arr) => Array.from({ length: k }, () => arr).flat();
const MAY = { title: 'Vocabulario de blues y rock · La mayor', scale: [9, 11, 1, 4, 6], blue: 3, chords: ['A7'], form: { fromBar: 1 }, swing: true, keyTag: 'A',
  // 12-13 (Alberto): siempre sonando (sin escucha / tu turno), sin código en el vídeo (va en el título) y la base de blues
  // 3 dB más baja que la de los menores (medido: −19,4 LUFS frente a −22,5 de la roadhouse a 1,3).
  seguido: true, sinCodigo: true, backingVol: 0.92 };

module.exports = {
  // Forma E: la b3 que sube a la 3 con un hammer-on (el gesto más típico del blues mayor) y bajada a la tónica.
  mE1: { ...MAY, name: 'De la b3 a la 3: el hammer-on', que: 'Hammer-on de la b3 a la 3 (C → C#) y bajada a la tónica', win: [4, 7], items: [
    n(3, 5, 0.5), n(3, 6, 0.5, { lig: 'H' }), n(2, 5, 0.5), n(2, 7, 0.5), n(2, 5, 0.5), n(3, 6, 0.5), n(4, 7, 2, { vib: true })] },
  // Forma C: la caja de B.B. King en mayor: bending de la 2 a la 3 en la 2ª cuerda y respuesta en la tónica.
  mC1: { ...MAY, name: 'La caja de B.B. King en mayor', que: 'Bending de la 2 a la 3 (B → C#) y respuesta con vibrato en la tónica', win: [9, 12], items: [
    r(0.5), n(1, 9, 0.5), n(2, 12, 1, { bend: 2 }), n(2, 10, 0.5), n(1, 9, 0.5), n(2, 10, 1, { vib: true }),
    n(1, 12, 0.5), n(1, 9, 0.5, { lig: 'P' }), n(2, 10, 0.5), n(3, 11, 0.5), n(3, 9, 0.5, { lig: 'P' }), n(2, 10, 1.5, { vib: true })] },
  // Forma G: el bending de "pedal steel" del rock sureño: se estira la 3ª cuerda mientras suena la 2ª.
  mG1: { ...MAY, name: 'El bending de pedal steel', que: 'Bending oblicuo de la 2 a la 3 con la 5 sonando en la 2ª cuerda', win: [2, 5], items: [
    n(3, 4, 1, { bend: 2, also: [on(2, 5)] }), n(2, 2, 0.5), n(3, 4, 0.5), n(3, 2, 0.5, { lig: 'P' }), n(4, 4, 0.5), n(4, 2, 0.5, { lig: 'P' }), n(5, 4, 0.5),
    n(4, 2, 0.5), n(3, 2, 1.5, { vib: true })] },

  // ── Forma E (trastes 4 a 7) ──
  mE2: { ...MAY, name: 'La 6 que lo endulza', que: 'Frase que gira alrededor de la 6 (F#) y cae en la tónica', win: [4, 7], items: [
    n(2, 7, 0.5), n(2, 5, 0.5), n(3, 6, 0.5), n(2, 5, 0.5), n(2, 7, 1, { vib: true }), n(2, 5, 0.5), n(3, 6, 0.5), n(3, 4, 0.5), n(4, 7, 1.5, { vib: true })] },
  mE3: { ...MAY, name: 'Bending de la 2 a la 3', que: 'Bending de tono B → C# en la 3ª cuerda, con y sin release', win: [4, 7], items: [
    n(3, 4, 1, { bend: 2 }), n(2, 5, 0.5), n(3, 6, 0.5), n(3, 4, 1, { bend: 2, rel: true }), n(4, 7, 0.5), n(4, 4, 0.5), n(4, 7, 1.5, { vib: true })] },
  mE4: { ...MAY, name: 'Dobles cuerdas de Chuck Berry en mayor', que: 'Dobles cuerdas en la 3ª y 2ª: la b3 se desliza a la 3', win: [4, 7], items: [
    n(3, 5, 0.5, { also: [on(2, 5)] }), n(3, 6, 0.5, { slide: true, also: [on(2, 5)] }), n(3, 6, 0.5, { also: [on(2, 5)] }), n(3, 6, 0.5, { also: [on(2, 5)] }),
    n(2, 5, 0.5, { also: [on(1, 5)] }), n(2, 5, 0.5, { also: [on(1, 5)] }), n(3, 6, 0.5), n(3, 4, 0.5), n(4, 7, 1.5, { vib: true })] },
  mE5: { ...MAY, name: 'Slide a la 3', que: 'Deslizamiento de la 2 a la 3 y respuesta que acaba en la 5', win: [4, 7], items: [
    n(3, 4, 0.5), n(3, 6, 1, { slide: true }), n(2, 5, 0.5), n(2, 7, 0.5), n(2, 5, 0.5), n(3, 6, 0.5), n(4, 7, 0.5), n(4, 4, 0.5), n(5, 7, 1.5, { vib: true })] },
  mE6: { ...MAY, name: 'Pregunta y respuesta mayor', que: 'Un compás pregunta en la 5 y el otro contesta bajando a la tónica grave', win: [4, 7], items: [
    n(2, 5, 0.5), n(2, 7, 0.5), n(1, 5, 0.5), n(2, 7, 0.5), n(2, 5, 2, { vib: true }),
    n(3, 6, 0.5), n(3, 4, 0.5), n(4, 7, 0.5), n(4, 4, 0.5), n(5, 7, 0.5), n(5, 4, 0.5), n(6, 5, 1.5, { vib: true })] },
  mE7: { ...MAY, name: 'Tresillos de T-Bone', que: 'Tresillos que bajan desde la 6 y ligados en la 3ª cuerda', win: [4, 7], items: [
    n(2, 7, T), n(2, 5, T), n(3, 6, T), n(2, 7, T), n(2, 5, T), n(3, 6, T), n(3, 4, T), n(3, 6, T, { lig: 'H' }), n(3, 4, T, { lig: 'P' }), n(4, 7, 1.5, { vib: true })] },
  mE8: { ...MAY, name: 'El lick de la sexta', que: '6 – 5 – 3 – tónica en las cuerdas graves, la 2ª vez con la b3', win: [3, 7], items: [
    n(4, 7, 0.5), n(4, 4, 1, { vib: true }), n(5, 7, 0.5), n(5, 4, 0.5), n(6, 5, 1),
    n(4, 4, 0.5), n(5, 7, 0.5), n(5, 3, 0.5), n(5, 4, 0.5, { lig: 'H' }), n(6, 5, 2, { vib: true })] },
  mE9: { ...MAY, name: 'Riff de shuffle en la 5ª y 6ª', que: 'Dobles cuerdas de shuffle y respuesta grave: tónica, 3, 5 y 6', win: [4, 9], items: [
    n(6, 5, 0.5, { also: [on(5, 7)] }), n(6, 5, 0.5, { also: [on(5, 7)] }), n(6, 5, 0.5, { also: [on(5, 9)] }), n(6, 5, 0.5, { also: [on(5, 9)] }),
    n(6, 5, 0.5), n(5, 4, 0.5), n(5, 7, 0.5), n(5, 9, 0.5), n(4, 7, 0.5), n(5, 9, 0.5), n(5, 7, 0.5), n(5, 4, 0.5), n(6, 5, 1.5)] },
  mE10: { ...MAY, name: 'Frase larga en Forma E', que: 'Tres compases: bending, pull-offs con la b3 y final grave', win: [3, 7], items: [
    n(3, 4, 1, { bend: 2 }), n(2, 5, 0.5), n(2, 7, 0.5), n(1, 5, 1, { vib: true }), n(2, 7, 0.5), n(2, 5, 0.5, { lig: 'P' }), n(3, 6, 0.5), n(3, 5, 0.5, { lig: 'P' }),
    n(3, 4, 0.5, { lig: 'P' }), n(4, 7, 0.5), n(4, 4, 0.5), n(5, 7, 0.5), n(5, 3, 0.5), n(5, 4, 0.5, { lig: 'H' }), n(6, 5, 2, { vib: true })] },

  // ── Forma D (trastes 6/7 a 10) ──
  mD1: { ...MAY, name: 'Bending de la 5 a la 6', que: 'Bending de tono E → F# en la 3ª cuerda (traste 9)', win: [6, 10], items: [
    n(3, 9, 1, { bend: 2 }), n(2, 10, 0.5), n(2, 7, 0.5), n(3, 9, 1, { bend: 2, rel: true }), n(3, 6, 0.5), n(4, 7, 1.5, { vib: true })] },
  mD2: { ...MAY, name: 'Ligados por las cuerdas agudas', que: 'Hammer-on y pull-off en tresillos, cuerda a cuerda', win: [6, 10], items: [
    n(1, 7, T), n(1, 9, T, { lig: 'H' }), n(1, 7, T, { lig: 'P' }), n(2, 7, T), n(2, 10, T, { lig: 'H' }), n(2, 7, T, { lig: 'P' }),
    n(3, 6, T), n(3, 9, T, { lig: 'H' }), n(3, 6, T, { lig: 'P' }), n(4, 9, 0.5), n(4, 7, 1.5, { lig: 'P', vib: true })] },
  mD3: { ...MAY, name: 'Dobles cuerdas en sextas', que: 'Sextas en la 3ª y 1ª cuerda: el sonido soul de Memphis', win: [5, 10], items: [
    n(3, 8, 0.5, { also: [on(1, 8)] }), n(3, 9, 1, { slide: true, also: [on(1, 9)] }), n(3, 7, 0.5, { also: [on(1, 7)] }), n(3, 6, 1, { also: [on(1, 5)] }),
    n(3, 9, 0.5, { also: [on(1, 9)] }), n(3, 6, 0.5, { also: [on(1, 5)] }), n(4, 7, 1.5, { vib: true })] },
  mD4: { ...MAY, name: 'La 3 en la 1ª cuerda', que: 'Frase que acaba en la 3 (C#, traste 9 de la 1ª)', win: [6, 10], items: [
    n(2, 10, 0.5), n(1, 7, 0.5), n(1, 9, 0.5), n(1, 7, 0.5), n(2, 10, 0.5), n(2, 7, 0.5), n(2, 10, 0.5), n(1, 9, 2, { vib: true })] },
  mD5: { ...MAY, name: 'Bending de la 2 a la 3 en la 1ª cuerda', que: 'Bending B → C# en la 1ª cuerda (traste 7) y bajada a la tónica', win: [6, 10], items: [
    n(1, 7, 1, { bend: 2 }), n(2, 10, 0.5), n(1, 7, 1, { bend: 2, rel: true }), n(2, 10, 0.5), n(2, 7, 0.5), n(3, 9, 0.5), n(3, 6, 0.5), n(4, 7, 1.5, { vib: true })] },
  mD6: { ...MAY, name: 'Slide entre la Forma E y la D', que: 'Deslizar la 3ª cuerda de la 3 a la 5 (traste 6 al 9) y volver', win: [4, 10], items: [
    n(3, 4, 0.5), n(3, 6, 0.5), n(3, 9, 1, { slide: true }), n(2, 7, 0.5), n(2, 10, 0.5), n(2, 7, 0.5), n(3, 9, 0.5), n(3, 6, 0.5, { slide: true }), n(4, 7, 1.5, { vib: true })] },
  mD7: { ...MAY, name: 'Respuesta con la 6', que: 'Dos frases que dejan la 6 (F#) sonando', win: [6, 10], items: [
    n(4, 7, 0.5), n(4, 9, 0.5), n(3, 6, 0.5), n(3, 9, 0.5), n(2, 7, 2, { vib: true }),
    n(2, 10, 0.5), n(2, 7, 0.5), n(3, 9, 0.5), n(3, 6, 0.5), n(3, 9, 0.5), n(2, 7, 2, { vib: true })] },
  mD8: { ...MAY, name: 'Arpegio de A7 en la Forma D', que: 'T – 3 – 5 – b7: tocar el acorde dentro de la escala', win: [6, 10], items: [
    n(4, 7, 0.5), n(3, 6, 0.5), n(3, 9, 0.5), n(2, 8, 0.5), n(2, 10, 0.5), n(1, 9, 1, { vib: true }), n(2, 10, 0.5), n(2, 8, 0.5), n(3, 9, 0.5), n(3, 6, 0.5), n(4, 7, 1.5, { vib: true })] },
  mD9: { ...MAY, name: 'Tresillos con pull-offs', que: 'Ráfaga en tresillos de corchea que baja con pull-offs', win: [6, 10], items: [
    ...rep(2, [n(1, 9, T), n(1, 7, T, { lig: 'P' }), n(2, 10, T)]), ...rep(2, [n(2, 10, T), n(2, 7, T, { lig: 'P' }), n(3, 9, T)]),
    n(3, 9, T), n(3, 6, T, { lig: 'P' }), n(4, 9, T), n(4, 7, 1.5, { vib: true })] },
  mD10: { ...MAY, name: 'Frase larga en Forma D', que: 'Tres compases: bending, sextas y la b3 que sube a la 3 en la 4ª', win: [5, 11], items: [
    n(3, 9, 1, { bend: 2 }), n(2, 10, 0.5), n(1, 9, 1, { vib: true }), n(1, 7, 0.5), n(2, 10, 0.5), n(2, 7, 0.5),
    n(3, 8, 0.5, { also: [on(1, 8)] }), n(3, 9, 1, { slide: true, also: [on(1, 9)] }), n(3, 6, 0.5, { also: [on(1, 5)] }),
    n(4, 10, 0.5), n(4, 11, 0.5, { lig: 'H' }), n(4, 7, 0.5), n(5, 9, 0.5), n(5, 7, 0.5), n(4, 7, 2, { vib: true })] },

  // ── Forma C (trastes 9 a 12: la caja de B.B. King) ──
  mC2: { ...MAY, name: 'El vibrato de B.B.', que: 'Pocas notas bien dichas: vibrato ancho en la tónica y bending con release', win: [9, 12], items: [
    r(0.5), n(1, 9, 0.5), n(2, 10, 2, { vib: true }), n(2, 12, 1, { bend: 2, rel: true }), n(2, 10, 2, { vib: true })] },
  mC3: { ...MAY, name: 'Bending de la 5 a la 6 en la 1ª cuerda', que: 'Bending E → F# en la 1ª cuerda (traste 12)', win: [9, 12], items: [
    n(1, 12, 1, { bend: 2 }), n(1, 9, 0.5), n(2, 10, 0.5), n(1, 12, 1, { bend: 2, rel: true }), n(1, 9, 0.5), n(2, 12, 0.5), n(2, 10, 1.5, { vib: true })] },
  mC4: { ...MAY, name: 'Pocas notas: 3 y tónica', que: 'La 3 y la tónica con silencios: el espacio también es la frase', win: [9, 12], items: [
    n(1, 9, 1, { vib: true }), r(1), n(1, 9, 0.5), n(2, 10, 1.5, { vib: true }), r(1), n(3, 11, 0.5), n(2, 10, 2, { vib: true })] },
  mC5: { ...MAY, name: 'Bending y release', que: 'Subir B → C#, mantener, bajar y resolver en la tónica grave', win: [9, 12], items: [
    n(2, 12, 2, { bend: 2, rel: true }), n(2, 10, 0.5), n(3, 11, 0.5), n(3, 9, 0.5), n(4, 11, 0.5), n(5, 12, 2, { vib: true })] },
  mC6: { ...MAY, name: 'La b3 de paso en la caja', que: 'La b3 (C) sube a la 3 en la 2ª y en la 4ª cuerda', win: [9, 13], items: [
    n(2, 12, 0.5), n(2, 13, 0.5, { lig: 'H' }), n(1, 9, 1, { vib: true }), n(2, 10, 0.5), n(2, 12, 0.5), n(2, 10, 0.5), n(3, 11, 0.5), n(3, 9, 0.5),
    n(4, 10, 0.5), n(4, 11, 0.5, { lig: 'H' }), n(5, 12, 1.5, { vib: true })] },
  mC7: { ...MAY, name: 'Respuesta en la 3ª cuerda', que: 'Frase grave de la caja que acaba en la 5 (E)', win: [9, 12], items: [
    n(3, 9, 0.5), n(3, 11, 0.5), n(2, 10, 0.5), n(3, 11, 0.5), n(3, 9, 0.5), n(4, 11, 0.5), n(4, 9, 0.5), n(4, 11, 0.5, { lig: 'H' }), n(3, 9, 2, { vib: true })] },
  mC8: { ...MAY, name: 'Tresillos de Freddie King', que: 'Tresillos repetidos en la 1ª y 2ª cuerdas y bending de remate', win: [9, 12], items: [
    ...rep(3, [n(1, 12, T), n(2, 12, T), n(2, 10, T)]), n(2, 12, 1, { bend: 2 }), n(2, 10, 0.5), n(1, 9, 0.5), n(2, 10, 1.5, { vib: true })] },
  mC9: { ...MAY, name: 'Doble bending', que: 'Bending B → C# en la 2ª y E → F# en la 1ª', win: [9, 12], items: [
    n(2, 12, 1, { bend: 2 }), n(2, 10, 0.5), n(1, 12, 1, { bend: 2 }), n(1, 9, 0.5), n(2, 10, 0.5), n(2, 12, 1, { bend: 2, rel: true }), n(2, 10, 0.5), n(3, 11, 0.5), n(2, 10, 1.5, { vib: true })] },
  mC10: { ...MAY, name: 'Frase larga en la caja', que: 'Tres compases al estilo de B.B. King: bendings, la b3 y bajada a la tónica', win: [9, 13], items: [
    n(2, 12, 1, { bend: 2 }), n(2, 10, 0.5), n(1, 9, 0.5), n(1, 12, 1, { bend: 2, rel: true }), n(1, 9, 0.5), n(2, 10, 1, { vib: true }), n(2, 13, 0.5), n(1, 9, 0.5),
    n(2, 10, 0.5), n(2, 12, 0.5), n(2, 10, 0.5, { lig: 'P' }), n(3, 11, 0.5), n(3, 9, 0.5), n(4, 11, 0.5), n(4, 9, 0.5), n(5, 12, 2, { vib: true })] },

  // ── Forma A (trastes 11/12 a 14) ──
  mA1: { ...MAY, name: 'Bending de tono y medio: de la 6 a la tónica', que: 'Bending de 1½ tonos F# → A en la 3ª cuerda (traste 11)', win: [11, 14], items: [
    n(3, 11, 1, { bend: 3 }), n(2, 12, 0.5), n(2, 14, 0.5), n(2, 12, 0.5), n(3, 11, 1, { bend: 3, rel: true }), n(4, 14, 0.5), n(4, 11, 0.5), n(5, 12, 1.5, { vib: true })] },
  mA2: { ...MAY, name: 'La 6 en la 1ª cuerda', que: 'F# – E – C# – A: la 6 arriba y bajada por la caja', win: [11, 14], items: [
    n(1, 14, 0.5), n(1, 12, 0.5, { lig: 'P' }), n(2, 14, 0.5), n(2, 12, 0.5, { lig: 'P' }), n(3, 14, 1, { vib: true }), n(1, 14, 1, { vib: true }), n(1, 12, 0.5), n(2, 14, 0.5), n(3, 11, 0.5), n(3, 14, 1.5, { vib: true })] },
  mA3: { ...MAY, name: 'Dobles cuerdas en la 2ª y 1ª', que: 'Pares de notas en las dos cuerdas agudas que bajan hasta la tónica', win: [11, 15], items: [
    n(2, 15, 0.5, { also: [on(1, 14)] }), n(2, 14, 0.5, { also: [on(1, 12)] }), n(2, 15, 0.5, { also: [on(1, 14)] }), n(2, 14, 1, { also: [on(1, 12)] }),
    n(2, 12, 0.5, { also: [on(1, 12)] }), n(2, 14, 0.5, { also: [on(1, 12)] }), n(3, 14, 0.5), n(3, 11, 0.5), n(4, 14, 0.5), n(3, 14, 1.5, { vib: true })] },
  mA4: { ...MAY, name: 'Ligados de 3 notas', que: 'Hammer-on + pull-off en tresillos por las 4 cuerdas agudas', win: [11, 14], items: [
    n(1, 12, T), n(1, 14, T, { lig: 'H' }), n(1, 12, T, { lig: 'P' }), n(2, 12, T), n(2, 14, T, { lig: 'H' }), n(2, 12, T, { lig: 'P' }),
    n(3, 11, T), n(3, 14, T, { lig: 'H' }), n(3, 11, T, { lig: 'P' }), n(4, 11, T), n(4, 14, T, { lig: 'H' }), n(4, 11, T, { lig: 'P' }), n(5, 12, 1.5, { vib: true })] },
  mA5: { ...MAY, name: 'Slide desde la Forma C', que: 'Entrar en la Forma A deslizando la 2ª cuerda de la 2 a la 3', win: [9, 14], items: [
    n(2, 10, 0.5), n(2, 12, 0.5), n(2, 14, 1, { slide: true }), n(1, 12, 0.5), n(1, 14, 0.5), n(1, 12, 0.5), n(2, 14, 0.5), n(3, 14, 1.5, { vib: true })] },
  mA6: { ...MAY, name: 'Bending al unísono', que: 'La 3ª cuerda estira hasta igualar la nota de la 2ª (B)', win: [11, 14], items: [
    n(3, 14, 1, { bend: 2, also: [on(2, 12)] }), n(3, 14, 1, { bend: 2, also: [on(2, 12)] }), n(2, 14, 0.5), n(2, 12, 0.5), n(3, 14, 0.5), n(3, 11, 0.5), n(3, 14, 1.5, { vib: true })] },
  mA7: { ...MAY, name: 'La b3 de paso en la Forma A', que: 'Cromatismo B – C – C# en la 2ª cuerda, subiendo y bajando', win: [11, 14], items: [
    n(2, 12, 0.5), n(2, 13, 0.5), n(2, 14, 0.5), n(1, 12, 0.5), n(2, 14, 0.5), n(2, 13, 0.5, { lig: 'P' }), n(2, 12, 0.5, { lig: 'P' }), n(3, 14, 0.5), n(3, 11, 0.5),
    n(4, 14, 0.5), n(4, 11, 0.5), n(5, 12, 1.5, { vib: true })] },
  mA8: { ...MAY, name: 'Respuesta en las graves', que: 'Frase en la 6ª y 5ª cuerdas con la b3 y final en la tónica', win: [11, 16], items: [
    n(5, 12, 0.5), n(5, 14, 0.5), n(4, 11, 0.5), n(4, 14, 0.5), n(5, 15, 0.5), n(5, 16, 0.5, { lig: 'H' }), n(5, 14, 0.5), n(5, 12, 0.5, { lig: 'P' }),
    n(6, 14, 0.5), n(6, 12, 0.5), n(5, 12, 2, { vib: true })] },
  mA9: { ...MAY, name: 'Tresillos descendentes', que: 'Bajada por la caja en tresillos de dos notas por cuerda', win: [11, 14], items: [
    n(1, 14, T), n(1, 12, T), n(2, 14, T), n(1, 12, T), n(2, 14, T), n(2, 12, T), n(2, 14, T), n(2, 12, T), n(3, 14, T),
    n(2, 12, T), n(3, 14, T), n(3, 11, T), n(3, 14, T), n(3, 11, T), n(4, 14, T), n(5, 12, 1.5, { vib: true })] },
  mA10: { ...MAY, name: 'Frase larga en Forma A', que: 'Tres compases: bending de 1½ tonos, pull-offs con la b3 y final grave', win: [11, 14], items: [
    n(3, 11, 1, { bend: 3 }), n(2, 12, 0.5), n(2, 14, 1, { vib: true }), n(1, 12, 0.5), n(1, 14, 0.5), n(1, 12, 0.5, { lig: 'P' }), n(2, 14, 0.5), n(2, 13, 0.5, { lig: 'P' }),
    n(2, 12, 0.5, { lig: 'P' }), n(3, 14, 1, { bend: 2, rel: true }), n(3, 11, 0.5), n(4, 14, 0.5), n(4, 11, 0.5), n(5, 12, 2, { vib: true })] },

  // ── Forma G (trastes 2 a 5, y 14 a 17): sonido sureño y country ──
  mG2: { ...MAY, name: 'Dobles cuerdas con cuerda al aire', que: 'Pares en la 3ª y 2ª con la 1ª al aire sonando', win: [0, 7], items: [
    ...rep(2, [n(3, 6, 0.5, { also: [on(2, 7), on(1, 0)] }), n(3, 4, 0.5, { also: [on(2, 5), on(1, 0)] }), n(3, 2, 0.5, { also: [on(2, 2), on(1, 0)] })]),
    n(4, 2, 0.5), n(4, 4, 0.5), n(3, 2, 1.5, { vib: true })] },
  mG3: { ...MAY, name: 'La b3 a la 3 en los graves', que: 'Hammer-on C → C# en la 5ª cuerda (trastes 3 → 4) y pull-off a la A al aire', win: [0, 5], items: [
    n(5, 3, 0.5), n(5, 4, 0.5, { lig: 'H' }), n(4, 2, 0.5), n(4, 4, 0.5), n(4, 2, 0.5), n(5, 4, 0.5), n(5, 3, 0.5, { lig: 'P' }), n(5, 0, 1.5, { lig: 'P' })] },
  mG4: { ...MAY, name: 'El boogie de rock and roll', que: 'Boogie en la 5ª y 4ª: la 5, la 6 y la b7 sobre la A al aire', win: [0, 5], items: [
    ...rep(2, [n(5, 0, 0.5, { also: [on(4, 2)] }), n(5, 0, 0.5, { also: [on(4, 2)] }), n(5, 0, 0.5, { also: [on(4, 4)] }), n(5, 0, 0.5, { also: [on(4, 4)] })]),
    n(5, 0, 0.5, { also: [on(4, 5)] }), n(5, 0, 0.5, { also: [on(4, 5)] }), n(5, 0, 0.5, { also: [on(4, 4)] }), n(5, 0, 0.5, { also: [on(4, 4)] }), n(5, 0, 1, { also: [on(4, 2)] })] },
  mG5: { ...MAY, name: 'Bending de la 5 a la 6', que: 'Bending E → F# en la 2ª cuerda (traste 5)', win: [2, 5], items: [
    n(2, 5, 1, { bend: 2 }), n(2, 2, 0.5), n(3, 4, 0.5), n(2, 5, 1, { bend: 2, rel: true }), n(2, 2, 0.5), n(3, 2, 1.5, { vib: true })] },
  mG6: { ...MAY, name: 'Lick sureño en la octava alta', que: 'Semicorcheas con pull-offs en los trastes 14 a 17 y bending de remate', win: [14, 17], items: [
    n(1, 17, 0.25), n(1, 14, 0.25, { lig: 'P' }), n(2, 17, 0.25), n(1, 14, 0.25), n(2, 17, 0.25), n(2, 14, 0.25, { lig: 'P' }), n(3, 16, 0.25), n(3, 14, 0.25, { lig: 'P' }),
    n(2, 17, 1, { bend: 2 }), n(1, 17, 0.5), n(1, 14, 0.5, { lig: 'P' }), n(2, 17, 0.5), n(3, 14, 1.5, { vib: true })] },
  mG7: { ...MAY, name: 'Pull-offs a la cuerda al aire', que: 'Notas agudas que caen a la cuerda al aire con pull-offs', win: [0, 5], items: [
    ...rep(2, [n(1, 5, T), n(1, 2, T, { lig: 'P' }), n(1, 0, T, { lig: 'P' })]), ...rep(2, [n(2, 5, T), n(2, 2, T, { lig: 'P' }), n(2, 0, T, { lig: 'P' })]),
    n(3, 4, 0.5), n(3, 2, 1.5, { lig: 'P', vib: true })] },
  mG8: { ...MAY, name: 'Pregunta en mayor, contesta en menor', que: 'La pregunta en la pentatónica mayor y la respuesta en la menor', win: [2, 8], items: [
    n(3, 4, 1, { bend: 2 }), n(2, 5, 0.5), n(2, 2, 0.5), n(3, 2, 1, { vib: true }),
    n(1, 8, 0.5), n(1, 5, 0.5), n(2, 8, 0.5), n(2, 5, 0.5), n(3, 7, 1, { bend: 2 }), n(3, 5, 0.5), n(4, 7, 1.5, { vib: true })] },
  mG9: { ...MAY, name: 'Bending oblicuo a dos voces', que: 'Bending A → B bajo la C# y B → C# bajo la E y la A (estilo country)', win: [2, 5], items: [
    n(3, 2, 1, { bend: 2, rel: true, also: [on(2, 2)] }), n(3, 4, 1, { bend: 2, also: [on(2, 5), on(1, 5)] }), n(2, 5, 0.5), n(2, 2, 0.5), n(3, 4, 0.5), n(3, 2, 0.5, { lig: 'P' }),
    n(4, 4, 0.5), n(4, 2, 0.5, { lig: 'P' }), n(5, 4, 0.5), n(6, 5, 1.5, { vib: true })] },
  mG10: { ...MAY, name: 'Frase larga en Forma G', que: 'Tres compases en la octava alta: bendings y bajada con la b3', win: [14, 17], items: [
    n(1, 14, 0.5), n(1, 17, 1, { vib: true }), n(1, 14, 0.5), n(3, 16, 1, { bend: 2 }), n(2, 17, 0.5), n(2, 14, 0.5), n(3, 16, 1, { bend: 2, rel: true }), n(3, 14, 0.5),
    n(4, 16, 0.5), n(4, 14, 0.5), n(5, 16, 0.5), n(5, 15, 0.5, { lig: 'P' }), n(5, 14, 0.5, { lig: 'P' }), n(6, 17, 2, { vib: true })] },

  // ── Conectando formas ──
  mX1: { ...MAY, name: 'De la Forma E a la C', que: 'Subida por la 3ª cuerda con slides y bending en la caja', win: [2, 12], items: [
    n(3, 2, 0.5), n(3, 4, 0.5), n(3, 6, 0.5, { slide: true }), n(3, 9, 1, { slide: true }), n(3, 11, 0.5, { slide: true }), n(2, 10, 0.5), n(2, 12, 1, { bend: 2 }), n(2, 10, 0.5), n(1, 9, 0.5), n(2, 10, 1.5, { vib: true })] },
  mX2: { ...MAY, name: 'La diagonal mayor', que: 'De la tónica grave a la aguda cruzando el mástil en diagonal', win: [4, 17], items: [
    n(6, 5, 0.5), n(5, 4, 0.5), n(5, 7, 0.5), n(4, 7, 0.5), n(4, 9, 0.5), n(4, 11, 0.5, { slide: true }), n(3, 9, 0.5), n(3, 11, 0.5), n(3, 14, 0.5, { slide: true }),
    n(2, 12, 0.5), n(2, 14, 0.5), n(1, 12, 0.5), n(1, 14, 0.5), n(1, 17, 1.5, { slide: true, vib: true })] },
  mX3: { ...MAY, name: 'Bajada por la 1ª cuerda', que: '6 → 5 → 3 → tónica por todo el mástil, deslizando', win: [0, 17], items: [
    n(1, 17, 0.5), n(1, 14, 0.5), n(1, 12, 0.5, { slide: true }), n(1, 9, 1, { slide: true }), n(1, 7, 0.5), n(1, 5, 1, { slide: true }), n(1, 2, 0.5, { slide: true }), n(1, 0, 0.5, { lig: 'P' }), n(3, 2, 1.5, { vib: true })] },
  mX4: { ...MAY, name: 'El gran final mayor', que: 'Frase descendente desde la A aguda hasta la tónica grave, con la b3', win: [3, 17], items: [
    n(1, 17, 1, { vib: true }), n(1, 14, 0.5), n(2, 17, 0.5), n(2, 14, 0.5), n(3, 14, 0.5), n(3, 11, 0.5), n(4, 14, 0.5), n(4, 11, 0.5), n(5, 12, 0.5), n(5, 9, 0.5), n(5, 7, 0.5),
    n(5, 3, 0.5, { slide: true }), n(5, 4, 0.5, { lig: 'H' }), n(6, 5, 2, { vib: true })] },
};
