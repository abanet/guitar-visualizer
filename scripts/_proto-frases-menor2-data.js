// Licks MENORES por formas (Alberto 12-14: "ir a la par sacando mayor y menor por formas y por nivel de dificultad…
// es importante trabajar todas las cajas"). Los 54 menores de noviembre se quedaron casi todos en la caja 1: aquí van los
// 33 que faltan para tener 10 por forma en D, C, A y G (lista en ~/guitar-visualizer-assets/vocabulario-menor-lista.md;
// los que ya existían se reutilizan tal cual). Vocabulario de blues/rock de dominio común escrito por nosotros, no
// copiado de ningún método. Mismo formato que _proto-frases-data.js; sin dedos (decisión 11-02: no los escribo sin guitarra).
// Pentatónica menor de A en cada forma (como en los vídeos del canal):
//   D 7-10 · C 9/10-13 · A 12-15 · G 14-17 (y 0-5). Blue note Eb: 3ª cuerda 8, 4ª 13, 2ª 16.
const n = (str, f, d, o = {}) => ({ s: 6 - str, f, d, ...o });
const r = d => ({ r: true, d });
const on = (str, f) => ({ s: 6 - str, f });
const T = 1 / 3, X = 1 / 6;
const seq = (notas, d, o = {}) => notas.map(([s, f, lig]) => n(s, f, d, lig ? { lig, ...o } : { ...o }));   // objetos nuevos en cada nota
const MEN = { seguido: true, sinCodigo: true };

module.exports = {
  // ── Forma D (trastes 7 a 10) ──
  nD2: { ...MEN, name: 'Bending de la b7 a la tónica en la 2ª', que: 'Bending de tono G → A en la 2ª cuerda (traste 8) y vibrato', win: [7, 10], items: [
    n(2, 8, 1, { bend: 2 }), n(1, 8, 0.5), n(2, 10, 0.5), n(2, 8, 1, { bend: 2, rel: true }), n(3, 9, 0.5), n(3, 7, 0.5, { lig: 'P' }), n(4, 7, 2, { vib: true })] },
  nD3: { ...MEN, name: 'La tónica arriba: traste 10 de la 2ª', que: 'Frase corta que se apoya en la tónica de la 2ª cuerda', win: [7, 10], items: [
    n(3, 9, 0.5), n(2, 8, 0.5), n(2, 10, 1, { vib: true }), n(1, 8, 0.5), n(2, 10, 0.5), n(2, 8, 0.5, { lig: 'P' }), n(3, 9, 0.5), n(2, 10, 2, { vib: true })] },
  nD4: { ...MEN, name: 'Ligados en la 3ª y 4ª cuerdas', que: 'Hammer-ons y pull-offs en las cuerdas centrales de la Forma D', win: [7, 10], items: [
    n(4, 7, 0.5), n(4, 10, 0.5, { lig: 'H' }), n(4, 7, 0.5, { lig: 'P' }), n(3, 7, 0.5), n(3, 9, 0.5, { lig: 'H' }), n(3, 7, 0.5, { lig: 'P' }),
    n(4, 10, 0.5), n(4, 7, 0.5, { lig: 'P' }), n(5, 10, 0.5), n(5, 7, 0.5, { lig: 'P' }), n(4, 7, 2, { vib: true })] },
  nD6: { ...MEN, name: 'Dobles cuerdas en 4ªs', que: 'Dobles cuerdas en la 3ª y 2ª: E-A y D-G, sonido de rock', win: [7, 10], items: [
    n(3, 9, 0.5, { also: [on(2, 10)] }), n(3, 9, 0.5, { also: [on(2, 10)] }), n(3, 7, 0.5, { also: [on(2, 8)] }), n(3, 9, 1, { vib: true, also: [on(2, 10)] }),
    n(3, 7, 0.5, { also: [on(2, 8)] }), n(3, 7, 0.5, { also: [on(2, 8)] }), n(4, 10, 0.5), n(4, 7, 0.5, { lig: 'P' }), n(5, 7, 0.5), n(4, 7, 1.5, { vib: true })] },
  nD7: { ...MEN, name: 'Pregunta en la E, respuesta en la D', que: 'El mismo gesto en dos cajas: pregunta en la Forma E, respuesta en la D', win: [5, 10], items: [
    n(3, 7, 1, { bend: 2 }), n(2, 5, 0.5), n(2, 8, 0.5), n(3, 7, 1, { vib: true }), r(1),
    n(1, 10, 1, { bend: 2 }), n(1, 8, 0.5), n(2, 10, 0.5), n(2, 8, 0.5), n(3, 9, 0.5), n(4, 7, 2, { vib: true })] },
  nD8: { ...MEN, name: 'Tresillos con la blue note', que: 'Tresillos que pasan por la b5 (Eb) en la 3ª cuerda', win: [7, 10], items: [
    ...seq([[3, 7], [3, 8, 'H'], [3, 9, 'H'], [3, 9], [3, 8, 'P'], [3, 7, 'P'], [4, 10], [4, 7, 'P'], [5, 10], [5, 7], [5, 10, 'H'], [5, 7, 'P']], T),
    n(4, 7, 2, { vib: true })] },
  nD9: { ...MEN, name: 'Semicorcheas en la Forma D', que: 'Secuencia de 4 notas bajando por la caja', win: [7, 10], items: [
    ...seq([[1, 10], [1, 8], [2, 10], [2, 8], [1, 8], [2, 10], [2, 8], [3, 9], [2, 10], [2, 8], [3, 9], [3, 7],
      [2, 8], [3, 9], [3, 7], [4, 10], [3, 9], [3, 7], [4, 10], [4, 7]], 0.25),
    n(5, 10, 0.5), n(5, 7, 0.5, { lig: 'P' }), n(4, 7, 2, { vib: true })] },
  nD10: { ...MEN, name: 'Frase larga en Forma D', que: 'Tres compases: bending, ligados, tresillos y final en la tónica', win: [7, 10], items: [
    n(2, 8, 1, { bend: 2 }), n(1, 8, 0.5), n(1, 10, 0.5, { lig: 'H' }), n(1, 8, 0.5, { lig: 'P' }), n(2, 10, 0.5), n(2, 8, 1, { vib: true }),
    ...seq([[3, 9], [3, 8, 'P'], [3, 7, 'P'], [4, 10], [4, 7, 'P'], [3, 7]], T), n(3, 9, 1, { bend: 3 }), n(2, 8, 1, { vib: true }),
    n(3, 9, 0.5), n(3, 7, 0.5, { lig: 'P' }), n(4, 10, 0.5), n(4, 7, 0.5, { lig: 'P' }), n(5, 10, 0.5), n(5, 7, 0.5, { lig: 'P' }), n(4, 7, 2, { vib: true })] },

  // ── Forma C (trastes 10 a 13) ──
  nC3: { ...MEN, name: 'Bending de la b3 a la 4 en la 2ª', que: 'Bending de tono C → D en la 2ª cuerda (traste 13)', win: [10, 13], items: [
    n(2, 13, 1, { bend: 2 }), n(2, 10, 0.5), n(1, 10, 0.5), n(2, 13, 1, { bend: 2, rel: true }), n(2, 10, 0.5, { lig: 'P' }), n(3, 12, 0.5), n(2, 10, 2, { vib: true })] },
  nC4: { ...MEN, name: 'La 9 que colorea', que: 'La 9 (B) de paso sobre Am7, en la 2ª cuerda (traste 12)', win: [10, 13], items: [
    n(2, 10, 0.5), n(2, 12, 0.5, { lig: 'H' }), n(2, 13, 0.5, { lig: 'H' }), n(2, 12, 0.5, { lig: 'P' }), n(2, 10, 1, { lig: 'P', vib: true }),
    n(1, 12, 0.5), n(1, 10, 0.5, { lig: 'P' }), n(2, 12, 1, { vib: true }), n(2, 10, 2, { vib: true })] },
  nC5: { ...MEN, name: 'Slide a la Forma C', que: 'Entrada deslizando por la 3ª cuerda desde la Forma D', win: [7, 13], items: [
    n(3, 7, 0.5), n(3, 9, 0.5, { slide: true }), n(3, 12, 1, { slide: true }), n(2, 10, 0.5), n(2, 13, 0.5), n(1, 10, 0.5), n(1, 12, 0.5),
    n(2, 13, 1, { bend: 2 }), n(2, 10, 1.5, { vib: true })] },
  nC6: { ...MEN, name: 'Dobles cuerdas en la 1ª y 2ª', que: 'Dobles cuerdas arriba del mástil, pegadas al acorde', win: [9, 13], items: [
    n(2, 10, 0.5, { also: [on(1, 10)] }), n(2, 10, 0.5, { also: [on(1, 10)] }), n(2, 13, 0.5, { also: [on(1, 12)] }), n(2, 13, 0.5, { also: [on(1, 12)] }),
    n(2, 10, 1, { vib: true, also: [on(1, 12)] }), n(2, 13, 0.5), n(2, 10, 0.5, { lig: 'P' }), n(3, 12, 0.5), n(3, 9, 0.5, { lig: 'P' }), n(5, 12, 2, { vib: true })] },
  nC7: { ...MEN, name: 'Respuesta con vibrato largo', que: 'Pocas notas y mucho aire: bending largo y vibrato en la tónica', win: [10, 13], items: [
    n(2, 13, 2, { bend: 2, vib: true }), r(0.5), n(2, 10, 0.5), n(1, 10, 1, { vib: true }), n(2, 10, 3, { vib: true })] },
  nC8: { ...MEN, name: 'Tresillos de la Forma C', que: 'Ráfaga corta en tresillos y vuelta a la tónica', win: [9, 13], items: [
    ...seq([[1, 12], [1, 10, 'P'], [2, 13], [1, 10], [2, 13], [2, 10, 'P'], [2, 13], [2, 10, 'P'], [3, 12], [3, 12], [3, 9, 'P'], [4, 12]], T),
    n(5, 12, 2, { vib: true })] },
  nC9: { ...MEN, name: 'Pull-offs a la cuerda de al lado', que: 'Cascada de pull-offs en semicorcheas por las cuerdas agudas', win: [9, 13], items: [
    ...seq([[1, 12], [1, 10, 'P'], [2, 13], [2, 10, 'P'], [2, 13], [2, 10, 'P'], [3, 12], [3, 9, 'P'], [3, 12], [3, 9, 'P'], [4, 12], [4, 10, 'P']], 0.25),
    n(5, 12, 1, { vib: true }), n(2, 13, 1, { bend: 2 }), n(2, 10, 2, { vib: true })] },
  nC10: { ...MEN, name: 'Frase larga en Forma C', que: 'Tres compases: bending, tresillos, bending en la 4ª y final', win: [9, 13], items: [
    n(2, 13, 1, { bend: 2 }), n(2, 10, 0.5), n(1, 10, 0.5), n(1, 12, 1, { vib: true }), n(1, 10, 0.5), n(2, 13, 0.5),
    ...seq([[2, 13], [2, 10, 'P'], [3, 12], [2, 10], [3, 12], [3, 9, 'P']], T), n(4, 12, 1, { bend: 2 }), n(4, 10, 1, { vib: true }),
    n(5, 10, 0.5), n(5, 12, 0.5, { lig: 'H' }), n(4, 10, 0.5), n(4, 12, 0.5, { lig: 'H' }), n(3, 12, 1, { bend: 2 }), n(2, 10, 2, { vib: true })] },

  // ── Forma A (trastes 12 a 15) ──
  nA2: { ...MEN, name: 'El bending clásico en la Forma A', que: 'El gesto del bending clásico llevado a la Forma A (2ª cuerda, traste 15)', win: [12, 15], items: [
    n(2, 15, 1, { bend: 2 }), n(1, 12, 0.5), n(1, 15, 0.5), n(1, 12, 0.5, { lig: 'P' }), n(2, 15, 0.5), n(2, 15, 1, { bend: 2, rel: true }), n(2, 13, 0.5, { lig: 'P' }), n(3, 14, 1.5, { vib: true })] },
  nA3: { ...MEN, name: 'Bending de la b7 a la tónica en la 3ª', que: 'Bending de tono G → A en la 3ª cuerda (traste 12)', win: [12, 15], items: [
    n(3, 12, 1, { bend: 2 }), n(2, 13, 0.5), n(2, 15, 0.5), n(3, 12, 1, { bend: 2, rel: true }), n(4, 14, 0.5), n(4, 12, 0.5, { lig: 'P' }), n(5, 15, 0.5), n(5, 12, 2, { vib: true })] },
  nA4: { ...MEN, name: 'Riff grave en la 5ª y 4ª', que: 'Respuesta en las cuerdas graves de la Forma A', win: [12, 15], items: [
    n(5, 12, 0.5), n(5, 15, 0.5), n(4, 12, 0.5), n(4, 14, 0.5, { lig: 'H' }), n(4, 12, 0.5, { lig: 'P' }), n(5, 15, 0.5), n(5, 12, 1, { vib: true }),
    n(6, 15, 0.5), n(6, 12, 0.5, { lig: 'P' }), n(6, 15, 0.5, { lig: 'H' }), n(5, 12, 1.5, { vib: true })] },
  nA5: { ...MEN, name: 'Bending al unísono arriba', que: 'Bending al unísono en la 2ª y 1ª cuerdas (D → E con E)', win: [12, 15], items: [
    n(2, 15, 1, { bend: 2, also: [on(1, 12)] }), n(2, 15, 1, { bend: 2, also: [on(1, 12)] }), n(1, 15, 0.5), n(1, 12, 0.5, { lig: 'P' }), n(2, 15, 0.5), n(2, 13, 0.5, { lig: 'P' }), n(3, 14, 2, { vib: true })] },
  nA6: { ...MEN, name: 'La blue note en la 4ª cuerda', que: 'La b5 (Eb) de paso en la 4ª cuerda (traste 13)', win: [12, 15], items: [
    n(5, 12, 0.5), n(5, 15, 0.5), n(4, 12, 0.5), n(4, 13, 0.5, { lig: 'H' }), n(4, 14, 0.5, { lig: 'H' }), n(4, 13, 0.5, { lig: 'P' }), n(4, 12, 0.5, { lig: 'P' }), n(5, 15, 0.5),
    n(5, 12, 1, { vib: true }), r(0.5), n(4, 12, 0.5), n(4, 13, 0.5, { lig: 'H' }), n(4, 12, 0.5, { lig: 'P' }), n(5, 15, 0.5), n(5, 12, 2, { vib: true })] },
  nA7: { ...MEN, name: 'Ligados de rock', que: 'Pull-offs rápidos en semicorcheas en la 1ª y 2ª cuerdas', win: [12, 15], items: [
    ...seq([[1, 15], [1, 12, 'P'], [2, 15], [2, 13, 'P'], [1, 15], [1, 12, 'P'], [2, 15], [2, 13, 'P'], [1, 15], [1, 12, 'P'], [2, 15], [2, 13, 'P'],
      [3, 14], [3, 12, 'P'], [4, 14], [4, 12, 'P']], 0.25),
    n(5, 12, 2, { vib: true })] },
  nA8: { ...MEN, name: 'Tresillos con bending', que: 'Repetición de tresillos con bending en la 2ª cuerda', win: [12, 15], items: [
    ...[0, 1, 2, 3].flatMap(() => [n(2, 15, T, { bend: 2 }), n(1, 12, T), n(1, 15, T)]),
    n(1, 12, 0.5), n(2, 15, 0.5), n(2, 13, 0.5, { lig: 'P' }), n(3, 14, 1.5, { vib: true })] },
  nA9: { ...MEN, name: 'Semicorcheas en la Forma A', que: 'Secuencia de 4 notas bajando por toda la caja', win: [12, 15], items: [
    ...(() => { const L = [[1, 15], [1, 12], [2, 15], [2, 13], [3, 14], [3, 12], [4, 14], [4, 12], [5, 15]]; return [0, 1, 2, 3, 4, 5].flatMap(i => seq(L.slice(i, i + 4), 0.25)); })(),
    n(5, 15, 0.5), n(5, 12, 1.5, { vib: true })] },
  nA10: { ...MEN, name: 'Frase larga en Forma A', que: 'Tres compases: bending en la 1ª, tresillos y la blue note en las graves', win: [12, 15], items: [
    n(1, 15, 1, { bend: 2 }), n(1, 12, 0.5), n(2, 15, 0.5), n(1, 15, 1, { bend: 2, rel: true }), n(1, 12, 1, { vib: true }),
    ...seq([[2, 13], [2, 15, 'H'], [2, 13, 'P'], [3, 14], [3, 12, 'P'], [4, 14]], T), n(3, 12, 1, { bend: 2 }), n(3, 14, 1, { vib: true }),
    n(4, 14, 0.5), n(4, 13, 0.5, { lig: 'P' }), n(4, 12, 0.5, { lig: 'P' }), n(5, 15, 0.5), n(5, 12, 0.5), n(6, 15, 0.5), n(5, 12, 2, { vib: true })] },

  // ── Forma G (trastes 14 a 17) ──
  nG3: { ...MEN, name: 'Bending de la b7 a la tónica en la 1ª', que: 'Bending de tono G → A arriba del todo (1ª cuerda, traste 15)', win: [14, 17], items: [
    n(1, 15, 1, { bend: 2 }), n(1, 17, 0.5), n(1, 15, 0.5, { lig: 'P' }), n(2, 17, 0.5), n(1, 15, 1, { bend: 2, rel: true }), n(2, 17, 0.5), n(2, 15, 0.5, { lig: 'P' }), n(3, 14, 2, { vib: true })] },
  nG4: { ...MEN, name: 'Subir de la Forma G a la caja 1 de arriba', que: 'De la Forma G a la Forma E de la octava alta (trastes 17 a 20)', win: [14, 20], items: [
    n(3, 14, 0.5), n(3, 17, 0.5), n(2, 15, 0.5), n(2, 17, 0.5), n(1, 17, 0.5), n(1, 20, 1, { bend: 2 }), n(1, 17, 0.5), n(2, 20, 0.5), n(2, 17, 0.5, { lig: 'P' }),
    n(3, 19, 1, { bend: 2 }), n(3, 17, 0.5), n(4, 19, 2, { vib: true })] },
  nG5: { ...MEN, name: 'Dobles cuerdas en la 3ª y 2ª', que: 'Dobles cuerdas de rock en la zona alta y bajada a la tónica grave', win: [14, 17], items: [
    n(3, 17, 0.5, { also: [on(2, 17)] }), n(3, 17, 0.5, { also: [on(2, 17)] }), n(3, 14, 0.5, { also: [on(2, 15)] }), n(3, 14, 0.5, { also: [on(2, 15)] }),
    n(3, 17, 0.5, { also: [on(2, 17)] }), n(3, 14, 1, { vib: true, also: [on(2, 15)] }), n(4, 17, 0.5), n(4, 14, 0.5, { lig: 'P' }), n(5, 17, 0.5), n(5, 15, 0.5, { lig: 'P' }), n(6, 17, 2, { vib: true })] },
  nG6: { ...MEN, name: 'Bending de la b3 a la 4 en la 3ª', que: 'Bending de tono C → D en la 3ª cuerda (traste 17)', win: [14, 17], items: [
    n(3, 17, 1, { bend: 2 }), n(2, 15, 0.5), n(2, 17, 0.5), n(3, 17, 1, { bend: 2, rel: true }), n(3, 14, 0.5, { lig: 'P' }), n(4, 17, 0.5), n(4, 14, 0.5, { lig: 'P' }), n(3, 14, 2, { vib: true })] },
  nG7: { ...MEN, name: 'Pregunta y respuesta en la Forma G', que: 'Cuatro compases: dos preguntas arriba y dos respuestas que bajan', win: [14, 17], items: [
    n(1, 15, 1, { bend: 2 }), n(1, 17, 0.5), n(1, 15, 0.5), n(2, 17, 1, { vib: true }), r(1),
    n(2, 17, 0.5), n(2, 15, 0.5, { lig: 'P' }), n(3, 17, 1, { bend: 2, rel: true }), n(3, 14, 1, { vib: true }), r(1),
    n(1, 15, 0.5), n(1, 17, 0.5, { lig: 'H' }), n(1, 15, 0.5, { lig: 'P' }), n(2, 17, 0.5), n(2, 16, 0.5, { lig: 'P' }), n(2, 15, 0.5, { lig: 'P' }), n(3, 17, 1),
    n(3, 14, 0.5), n(4, 17, 0.5), n(4, 14, 0.5, { lig: 'P' }), n(5, 17, 0.5), n(6, 17, 2, { vib: true })] },
  nG8: { ...MEN, name: 'Tresillos descendentes en la Forma G', que: 'Bajada en tresillos desde la 1ª hasta la 6ª cuerda', win: [14, 17], items: [
    ...seq([[1, 17], [1, 15, 'P'], [2, 17], [1, 15], [2, 17], [2, 15, 'P'], [2, 17], [2, 15], [3, 17], [2, 15], [3, 17], [3, 14, 'P'],
      [3, 17], [3, 14], [4, 17], [3, 14], [4, 17], [4, 14, 'P'], [4, 17], [4, 14], [5, 17], [4, 14], [5, 17], [5, 15, 'P']], T),
    n(6, 17, 2, { vib: true })] },
  nG9: { ...MEN, name: 'Grupos de seis en la Forma G', que: 'Seisillos que bajan por la caja de 6 en 6', win: [14, 17], items: [
    ...(() => { const L = [[1, 17], [1, 15], [2, 17], [2, 15], [3, 17], [3, 14], [4, 17], [4, 14], [5, 17], [5, 15], [6, 17], [6, 15]]; return [0, 2, 4, 6].flatMap(i => seq(L.slice(i, i + 6), X)); })(),
    n(6, 17, 2, { vib: true })] },
  nG10: { ...MEN, name: 'Frase larga en Forma G', que: 'Tres compases: bending en la 1ª, la blue note en la 2ª y final grave', win: [14, 17], items: [
    n(2, 15, 0.5), n(2, 17, 0.5, { lig: 'H' }), n(1, 15, 1, { bend: 2 }), n(1, 17, 0.5), n(1, 15, 0.5, { lig: 'P' }), n(2, 17, 1, { vib: true }),
    ...seq([[2, 17], [2, 16, 'P'], [2, 15, 'P'], [3, 17], [3, 14, 'P'], [4, 17]], T), n(3, 17, 1, { bend: 2 }), n(3, 14, 1, { vib: true }),
    n(4, 17, 0.5), n(4, 14, 0.5, { lig: 'P' }), n(5, 17, 0.5), n(5, 15, 0.5, { lig: 'P' }), n(6, 17, 0.5), n(6, 15, 0.5, { lig: 'P' }), n(6, 17, 2, { lig: 'H', vib: true })] },
};
