// TURNAROUNDS de blues, 2ª tanda (Alberto 12-14: "buscar más turnarounds tanto de blues mayor como menor… de los
// clásicos, sin inventar nada"). Son las familias de siempre (las que recoge cualquier método de turnarounds: bajo que
// sube o baja a la V, I-IV-I-V, bVI-V, movimiento contrario, línea cromática sobre pedal, cliché de la menor…), escritas
// por nosotros en La, no copiadas de ningún libro. Mismo formato que t01-t06 de _proto-frases-data.js: la vuelta son los
// compases 9-12 del blues; la frase suena en el 11 (I) y el 12 (V). Sin dedos (decisión 11-02).
// acorde: nombre que se escribe sobre la tablatura cuando la frase toca un acorde distinto del de la base (D7 sobre A7…).
//   Mayores: base blues12-A (la de t01-t06 y los licks mayores), compases 9-12 = E7 D7 A7 E7.
//   Menores: base blues12-Am (blues menor: compases 9-12 = F7 E7 Am7 E7), por exportar de BiaB.
const n = (str, f, d, o = {}) => ({ s: 6 - str, f, d, ...o });
const r = d => ({ r: true, d });
const on = (str, f) => ({ s: 6 - str, f });
const T = 1 / 3;
const ac = (notas, d, o = {}) => n(notas[0][0], notas[0][1], d, { also: notas.slice(1).map(([s, f]) => on(s, f)), ...o });   // acorde: [[cuerda, traste]…]
const BASE = { secuencia: true, form: { fromBar: 9 }, noRest: true, swing: true, seguido: true, sinCodigo: true };
const MAY = { ...BASE, title: 'Turnarounds de blues · La', keyTag: 'A', chords: ['E7', 'D7', 'A7', 'E7'], backingVol: 0.92 };
const MEN = { ...BASE, title: 'Turnarounds de blues · La menor', chords: ['F7', 'E7', 'Am7', 'E7'], backing: '~/guitar-visualizer-assets/FrasesAm/blues12-Am' };

// Acordes de llegada (compás 12)
const E7 = [[5, 7], [4, 6], [3, 7]];                         // E G# D (el de t01-t06)
const E7_AIRE = [[6, 0], [5, 2], [4, 0], [3, 1], [2, 0]];    // E7 abierto: E B D G# B
const E7S9 = [[5, 7], [4, 6], [3, 7], [2, 8]];               // E7#9: E G# D G
const F7S9 = [[5, 8], [4, 7], [3, 8], [2, 9]];               // F7#9, medio tono por encima
const E9 = [[5, 7], [4, 6], [3, 7], [2, 7]];                 // E9: E G# D F#
const F9 = [[5, 8], [4, 7], [3, 8], [2, 8]];                 // F9: F A Eb G
const A7_6 = [[6, 5], [4, 5], [3, 6]];                       // A7 sin quinta: A G C#
const D7_5 = [[5, 5], [4, 4], [3, 5]];                       // D7 sin quinta: D F# C
const E7_6 = [[6, 0], [4, 0], [3, 1]];                       // E7 grave: E D G#

module.exports = {
  // ── MAYORES (siguen a t01-t06) ──
  t07: { ...MAY, name: 'Bajo que sube a la V', que: 'El bajo sube A, C#, D, D# hasta el E7: el turnaround de boogie', win: [4, 7], items: [
    r(4), r(4),
    n(6, 5, 1), n(5, 4, 1), n(5, 5, 1), n(5, 6, 1),
    ac(E7, 1), r(1), r(2)] },
  t08: { ...MAY, name: 'Bajo que baja a la V', que: 'El bajo baja A, G, F#, F por la 6ª cuerda hasta el E7 abierto', win: [0, 5], items: [
    r(4), r(4),
    n(6, 5, 1), n(6, 3, 1), n(6, 2, 1), n(6, 1, 1),
    ac(E7_AIRE, 1), r(1), r(2)] },
  t09: { ...MAY, name: 'I – IV – I – V con acordes', que: 'Acordes de A7, D7, A7 y E7 de dos en dos pulsos', win: [4, 7], items: [
    r(4), r(4),
    ac(A7_6, 0.5, { acorde: 'A7' }), ac(A7_6, 1.5, { acorde: 'A7' }), ac(D7_5, 0.5, { acorde: 'D7' }), ac(D7_5, 1.5, { acorde: 'D7' }),
    ac(A7_6, 0.5, { acorde: 'A7' }), ac(A7_6, 1.5, { acorde: 'A7' }), ac(E7, 0.5), ac(E7, 1.5)] },
  t10: { ...MAY, name: 'De F9 a E9 deslizando', que: 'El acorde de novena medio tono por encima (bVI) que se desliza a la V', win: [5, 9], items: [
    r(4), r(4),
    n(1, 5, 1, { also: [on(2, 5), on(3, 6)] }), r(1), n(2, 8, 0.5), n(2, 7, 0.5), n(2, 5, 1),
    ac(F9, 1, { acorde: 'F9' }), ac(E9, 1, { slide: true, acorde: 'E9' }), r(2)] },
  t11: { ...MAY, name: 'Movimiento contrario', que: 'El bajo baja (G, F#, F, E) mientras la voz de arriba sube (C#, D, D#, E)', win: [2, 7], items: [
    r(4), r(4),
    n(4, 5, 0.5, { also: [on(2, 2)] }), n(4, 5, 0.5, { also: [on(2, 2)] }),
    n(4, 4, 0.5, { also: [on(2, 3)] }), n(4, 4, 0.5, { also: [on(2, 3)] }),
    n(4, 3, 0.5, { also: [on(2, 4)] }), n(4, 3, 0.5, { also: [on(2, 4)] }),
    n(4, 2, 0.5, { also: [on(2, 5)] }), n(4, 2, 0.5, { also: [on(2, 5)] }),
    ac(E7, 1), r(1), r(2)] },
  t12: { ...MAY, name: 'Con la 5ª al aire de pedal', que: 'La al aire en el bajo y una voz que baja G, F#, F, E', win: [0, 5], items: [
    r(4), r(4),
    n(5, 0, 0.5, { also: [on(4, 5), on(2, 2)] }), n(4, 5, 0.5, { also: [on(2, 2)] }),
    n(5, 0, 0.5, { also: [on(4, 4), on(2, 2)] }), n(4, 4, 0.5, { also: [on(2, 2)] }),
    n(5, 0, 0.5, { also: [on(4, 3), on(2, 2)] }), n(4, 3, 0.5, { also: [on(2, 2)] }),
    n(5, 0, 0.5, { also: [on(4, 2), on(2, 2)] }), n(4, 2, 0.5, { also: [on(2, 2)] }),
    ac(E7_AIRE, 1), r(1), r(2)] },

  // ── MENORES (blues menor en La) ──
  tm01: { ...MEN, name: 'Línea cromática de la menor', que: 'Sobre Am la voz baja A, G#, G, F# (Am, Am(maj7), Am7, Am6) y llega al E7', win: [4, 7], items: [
    r(4), r(4),
    n(4, 7, 0.5, { acorde: 'Am', also: [on(3, 5), on(2, 5)] }), n(4, 7, 0.5, { acorde: 'Am', also: [on(3, 5), on(2, 5)] }),
    n(4, 6, 0.5, { acorde: 'Am(maj7)', also: [on(3, 5), on(2, 5)] }), n(4, 6, 0.5, { acorde: 'Am(maj7)', also: [on(3, 5), on(2, 5)] }),
    n(4, 5, 0.5, { acorde: 'Am7', also: [on(3, 5), on(2, 5)] }), n(4, 5, 0.5, { acorde: 'Am7', also: [on(3, 5), on(2, 5)] }),
    n(4, 4, 0.5, { acorde: 'Am6', also: [on(3, 5), on(2, 5)] }), n(4, 4, 0.5, { acorde: 'Am6', also: [on(3, 5), on(2, 5)] }),
    ac(E7, 1), r(1), r(2)] },
  tm02: { ...MEN, name: 'Bajo que baja: Am, G, F, E7', que: 'El bajo baja por la escala (i, bVII, bVI, V) con acordes de dos en dos pulsos', win: [0, 7], items: [
    r(4), r(4),
    ac([[6, 5], [4, 7], [3, 5]], 0.5, { acorde: 'Am' }), ac([[6, 5], [4, 7], [3, 5]], 1.5, { acorde: 'Am' }), ac([[6, 3], [4, 5], [3, 4]], 0.5, { acorde: 'G' }), ac([[6, 3], [4, 5], [3, 4]], 1.5, { acorde: 'G' }),
    ac([[6, 1], [4, 3], [3, 2]], 0.5, { acorde: 'F' }), ac([[6, 1], [4, 3], [3, 2]], 1.5, { acorde: 'F' }), ac(E7_6, 0.5), ac(E7_6, 1.5)] },
  tm03: { ...MEN, name: 'De F7#9 a E7#9', que: 'El acorde medio tono por encima (bVI) que baja a la V con la #9', win: [5, 9], items: [
    r(4), r(4),
    n(1, 5, 0.5), n(1, 8, 0.5), n(2, 8, 0.5), n(2, 5, 0.5, { lig: 'P' }), n(3, 7, 1), n(4, 7, 1),
    ac(F7S9, 0.5, { acorde: 'F7#9' }), ac(F7S9, 1, { acorde: 'F7#9' }), ac(E7S9, 0.5, { slide: true, acorde: 'E7#9' }), ac(E7S9, 2, { acorde: 'E7#9' })] },
  tm04: { ...MEN, name: 'Bajada por la pentatónica hasta la V', que: 'Tresillos que bajan por la pentatónica menor y caen en la E del E7', win: [5, 8], items: [
    r(4), r(4),
    n(1, 8, T), n(1, 5, T, { lig: 'P' }), n(2, 8, T), n(2, 5, T, { lig: 'P' }), n(3, 7, T), n(3, 5, T, { lig: 'P' }),
    n(4, 7, T), n(4, 5, T, { lig: 'P' }), n(5, 7, T), n(5, 5, T, { lig: 'P' }), n(6, 8, T), n(6, 5, T, { lig: 'P' }),
    ac(E7, 1), r(1), r(2)] },
  tm05: { ...MEN, name: 'Bajo que sube a la V en menor', que: 'El bajo sube A, C, D, D# hasta el E7', win: [5, 8], items: [
    r(4), r(4),
    n(6, 5, 1), n(6, 8, 1), n(5, 5, 1), n(5, 6, 1),
    ac(E7, 1), r(1), r(2)] },
  tm06: { ...MEN, name: 'Pedal arriba y línea del blues', que: 'La aguda de pedal y debajo una voz que baja E, Eb, D, C', win: [3, 8], items: [
    r(4), r(4),
    n(2, 5, 0.5, { also: [on(1, 5)] }), n(2, 5, 0.5, { also: [on(1, 5)] }),
    n(2, 4, 0.5, { also: [on(1, 5)] }), n(2, 4, 0.5, { also: [on(1, 5)] }),
    n(2, 3, 0.5, { also: [on(1, 5)] }), n(2, 3, 0.5, { also: [on(1, 5)] }),
    n(3, 5, 0.5, { also: [on(1, 5)] }), n(3, 5, 0.5, { also: [on(1, 5)] }),
    ac(E7, 1), r(1), r(2)] },
};
