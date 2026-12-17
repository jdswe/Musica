// Teoría musical de cero a avanzado: curso por niveles, práctica de lectura y diccionario de acordes.
// Cada lección muestra la idea en partitura, piano y guitarra a la vez; al reproducir se ve qué suena.
import { h, nn, chordLabel, icon, tabs } from '../core/ui.js';
import * as T from '../core/theory.js';
import { audio, piano, chord as playChord, melody, now, click, strum, at } from '../core/audio.js';
import { get, update, naming } from '../core/store.js';
import { miniPiano, playBtn } from './components.js';
import { score, parsePitch, pitchName } from '../core/score.js';
import { example, fretMap, positionsOfPcs, chordBox, TUNING } from './lessonkit.js';
import { findShape } from './guitar.js';
import { spellInterval } from '../core/notation.js';

const P = (...c) => h('p', ...c);
const B = (t) => h('b', t);
const idea = (...c) => h('div.keyidea', icon('bulb', { size: 20 }), h('p', ...c));
const tip = (...c) => h('div.tip', ...c);
/** "C4 D4 E4" → eventos de partitura con la misma figura. */
const seq = (ps, d = 'q', extra = {}) => ps.split(' ').map((p) => (p === 'r' ? { rest: true, d } : { p, d, ...extra }));
const formula = (steps) => h('div.formula', { role: 'img', 'aria-label': 'Fórmula: ' + steps.join(' ') }, steps.map((x) => h('span' + (x === 'S' ? '.s' : ''), x)));
const cl = (name) => chordLabel(name);
/** Fila de diagramas de acordes de guitarra con botón para rasguearlos. */
function guitarChords(names) {
  return h('div.dict-shapes', names.map((n) => {
    const sh = findShape(n); if (!sh) return null;
    const midis = sh.frets.map((f, s) => (f < 0 ? null : TUNING[s] + f)).filter((x) => x != null);
    return h('figure', { style: { cursor: 'pointer' }, title: 'Rasguear ' + cl(n), on: { click: () => { audio(); strum(midis); } } },
      chordBox(sh.frets, { name: cl(n), fingers: sh.fingers }), h('figcaption', 'toca para oír'));
  }));
}
/** Pulso visible: luces que se encienden con cada tiempo del compás. */
function meterDemo() {
  const lights = h('div.beat-lights', { 'aria-hidden': 'true' });
  const out = h('p.small.muted', { 'aria-live': 'polite' }, 'Elige un compás y mira cómo cae el acento.');
  const METERS = [
    { id: '2/4', n: 2, acc: [0], say: 'UN-dos · marcha, cumbia' },
    { id: '3/4', n: 3, acc: [0], say: 'UN-dos-tres · vals, pasillo' },
    { id: '4/4', n: 4, acc: [0], say: 'UN-dos-TRES-cuatro · pop, rock, balada' },
    { id: '6/8', n: 6, acc: [0, 3], say: 'UN-dos-tres-CUA-tro-cin · baladas, folk' },
  ];
  let timers = [];
  const run = (m) => {
    audio(); timers.forEach(clearTimeout); timers = [];
    lights.replaceChildren(...Array.from({ length: m.n }, () => h('i')));
    out.textContent = m.id + ': ' + m.say;
    const step = m.id === '6/8' ? 0.27 : 0.55, t0 = now() + 0.1;
    for (let i = 0; i < m.n * 3; i++) {
      const b = i % m.n, accent = m.acc.includes(b), when = t0 + i * step;
      click({ when, accent: b === 0 || (accent && b !== 0) });
      timers.push(at(when, () => [...lights.children].forEach((x, k) => { x.classList.toggle('on', k === b); x.classList.toggle('acc', k === b && accent); })));
    }
    timers.push(at(t0 + m.n * 3 * step, () => [...lights.children].forEach((x) => x.classList.remove('on'))));
  };
  return h('div.card', { style: { display: 'grid', gap: '14px', margin: '14px 0' } },
    h('div.row', METERS.map((m) => h('button.btn', { on: { click: () => run(m) } }, icon('metronome'), m.id))), lights, out);
}
/** Carta de una figura rítmica dibujada con la fuente musical. */
const FIG = [
  ['', '', 'Redonda', '4 tiempos', 'Taaa-a-a-a'], ['', '', 'Blanca', '2 tiempos', 'Taa-a'],
  ['', '', 'Negra', '1 tiempo', 'Ta'], ['', '', 'Corchea', '½ tiempo', 'Ti (dos por tiempo)'],
  ['', '', 'Semicorchea', '¼ de tiempo', 'Ti-ki (cuatro por tiempo)'],
];
const figureCards = () => h('div.cards-row', FIG.map(([n, r, name, val, say]) => h('div.card',
  h('div.smufl-big', { 'aria-hidden': 'true' }, n, ' ', r), h('b', name), h('span.small', val), h('span.small.muted', say))));
/** Armaduras como tarjetas pequeñas: tónica en redonda + su armadura. */
function keyCards(keys) {
  return h('div.cards-row', keys.map(([k, tonic, mode]) => h('div.card',
    score({ key: k, time: null, notes: [{ p: tonic, d: 'w' }], controls: false, color: false }).el,
    h('b', T.keyName(parsePitch(tonic).midi % 12, mode, naming())),
    h('span.small.muted', k === 0 ? 'sin alteraciones' : `${Math.abs(k)} ${k > 0 ? '♯' : '♭'}`))));
}

// ---------------------------------------------------------------------------------------------
// Curso. Los id antiguos (l1…l15) se conservan para no perder el progreso guardado.
// ---------------------------------------------------------------------------------------------
const L = {};
L.l1 = { title: 'El sonido y las 7 notas', body: (ex) => [
  P('Una nota es una vibración: cuanto más rápida, más aguda. El La que usan todos los músicos para afinar vibra ', B('440 veces por segundo'), ' (440 Hz).'),
  P('Solo hay ', B('7 nombres'), ' que se repiten en ciclo. En los cancioneros de internet verás letras en vez de sílabas:'),
  h('table.t', h('tbody', h('tr', ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'].map((x) => h('td', B(x)))), h('tr', ['C', 'D', 'E', 'F', 'G', 'A', 'B'].map((x) => h('td', x))))),
  idea('Las letras empiezan en La: A B C D E F G = La Si Do Re Mi Fa Sol.'),
  ex({ title: 'Las 7 notas y la octava', text: 'Pulsa «Escuchar y seguir»: la nota que suena se ilumina en la partitura, el piano y la guitarra a la vez.', notes: [...seq('C4 D4 E4 F4 G4 A4 B4'), { p: 'C5', d: 'q' }] }),
  P('Después del Si vuelve el Do, igual pero más agudo: es la ', B('octava'), '. Suena al doble de frecuencia. Por eso se escribe Do3, Do4, Do5: el número es la octava.'),
  playBtn('La 220 Hz → La 440 Hz → La 880 Hz', () => melody([57, 69, 81], { step: 0.7 })),
], quiz: { q: '¿Cómo se escribe "Sol" con letras?', opts: ['E', 'G', 'A', 'S'], a: 1 } };

L.l2 = { title: 'Tono y semitono', body: (ex) => [
  P('La distancia más pequeña de nuestra música es el ', B('semitono'), ': en el piano, de una tecla a la de al lado; en la guitarra, ', B('un traste'), '. Dos semitonos forman un ', B('tono'), '.'),
  idea('Entre las notas naturales casi siempre hay un tono, excepto entre ', B('Mi–Fa'), ' y ', B('Si–Do'), ': ahí hay medio tono y por eso no hay tecla negra en medio.'),
  ex({ title: 'Semitono y tono', text: 'Mi → Fa está pegado (1 traste). Do → Re salta una tecla negra (2 trastes).', notes: [{ p: 'E4', d: 'h' }, { p: 'F4', d: 'h' }, { p: 'C4', d: 'h' }, { p: 'D4', d: 'h' }] }),
], quiz: { q: '¿Entre qué notas naturales hay solo medio tono?', opts: ['Do–Re y Fa–Sol', 'Mi–Fa y Si–Do', 'La–Si y Re–Mi', 'Sol–La y Do–Re'], a: 1 } };

L.l3 = { title: 'Sostenidos (♯) y bemoles (♭)', body: (ex) => [
  P(B('♯ sostenido'), ' sube la nota medio tono (una tecla, un traste). ', B('♭ bemol'), ' la baja medio tono. ', B('♮ becuadro'), ' anula la alteración.'),
  P('Cada tecla negra tiene dos nombres: Do♯ es la misma tecla que Re♭. Se llaman ', B('enarmónicas'), '.'),
  ex({ title: 'Do♯ y Re♭: dos nombres, un mismo sonido', notes: [{ p: 'C#4', d: 'h' }, { p: 'Db4', d: 'h' }], time: [4, 4] }),
  ex({ title: 'Las 12 notas (escala cromática)', text: 'Sube traste a traste en la misma cuerda, o tecla a tecla en el piano.', notes: [...seq('C4 C#4 D4 D#4 E4 F4 F#4 G4 G#4 A4 A#4 B4', '8'), { p: 'C5', d: 'h' }], bpm: 90 }),
  idea('Hay 12 notas distintas antes de que se repitan. Toda la música occidental sale de esas 12.'),
], quiz: { q: 'Do♯ es la misma tecla que…', opts: ['Re♭', 'Si♯', 'Re♯', 'Do♭'], a: 0 } };

L.l14 = { title: 'El pentagrama y la clave de Sol', body: (ex) => [
  P('La música se escribe en el ', B('pentagrama'), ': 5 líneas y 4 espacios. Cuanto más arriba está una nota, más aguda suena.'),
  P('La ', B('clave de Sol'), ' se enrosca en la segunda línea y dice "aquí está Sol". Se usa para la voz, la guitarra y la mano derecha del piano.'),
  ex({ title: 'Notas en las líneas: Mi Sol Si Re Fa', notes: seq('E4 G4 B4 D5 F5', 'h'), time: null, bpm: 70 }),
  ex({ title: 'Notas en los espacios: Fa La Do Mi', notes: seq('F4 A4 C5 E5', 'h'), time: null, bpm: 70 }),
  idea('Truco: los espacios, de abajo arriba, forman "FA-LA-DO-MI".'),
  P('Las notas que se salen se escriben con ', B('líneas adicionales'), '. El ', B('Do central'), ' (Do4) va en una línea adicional por debajo.'),
  ex({ title: 'Líneas adicionales', notes: seq('A3 B3 C4 A5 B5 C6', 'q'), time: null }),
  tip('La guitarra se escribe en clave de Sol, pero suena una octava más grave de lo escrito. Los ejemplos te muestran dónde se toca de verdad.'),
], quiz: { q: 'En clave de Sol, la segunda línea (contando desde abajo) es…', opts: ['Mi', 'Sol', 'Si', 'Fa'], a: 1 } };

L.r1 = { title: 'Figuras y silencios', body: (ex) => [
  P('La forma de la nota dice ', B('cuánto dura'), ', medida en tiempos (pulsos). Cada figura tiene un ', B('silencio'), ' que dura lo mismo, pero sin sonar.'),
  figureCards(),
  idea('Cada figura dura la mitad que la anterior: 1 redonda = 2 blancas = 4 negras = 8 corcheas = 16 semicorcheas.'),
  ex({ title: 'Las figuras, compás por compás', text: 'Cuenta "1, 2, 3, 4" con el pie mientras suena: cada compás dura lo mismo.', notes: [{ p: 'G4', d: 'w' }, ...seq('G4 G4', 'h'), ...seq('G4 G4 G4 G4'), ...seq('G4 G4 G4 G4 G4 G4 G4 G4', '8')], names: false, guitar: false, bpm: 84 }),
  ex({ title: 'Con silencios', text: 'Los huecos también son música: el silencio dura lo mismo que su figura.', notes: [{ p: 'C5', d: 'q' }, { rest: true, d: 'q' }, { p: 'C5', d: 'q' }, { rest: true, d: 'q' }, { p: 'E5', d: 'h' }, { rest: true, d: 'h' }], names: false, guitar: false }),
], quiz: { q: '¿Cuántas corcheas caben en una blanca?', opts: ['2', '4', '8', '1'], a: 1 } };

L.l13 = { title: 'Pulso, tempo y compás', body: (ex) => [
  P(B('Pulso'), ': el latido constante que marcas con el pie. ', B('Tempo'), ': su velocidad en pulsos por minuto (bpm). ', B('Compás'), ': cómo se agrupan los pulsos; el primero de cada grupo es el más fuerte.'),
  meterDemo(),
  P('El compás se escribe al principio con dos números: arriba ', B('cuántos tiempos'), ', abajo ', B('qué figura vale un tiempo'), ' (4 = negra, 8 = corchea). Las ', B('barras'), ' separan los compases.'),
  ex({ title: '3/4: vals', notes: [{ p: 'D4', d: 'h' }, { p: 'F#4' }, { p: 'A4', d: 'h' }, { p: 'F#4' }, { p: 'D4', d: 'h', dot: true }], time: [3, 4], key: 2, bpm: 110 }),
  h('table.t', h('thead', h('tr', h('th', 'Indicación'), h('th', 'Tempo'), h('th', 'Sensación'))), h('tbody',
    [['Largo / Adagio', '40–76 bpm', 'lento, solemne'], ['Andante', '76–108 bpm', 'al paso'], ['Moderato', '108–120 bpm', 'moderado'], ['Allegro', '120–156 bpm', 'rápido, alegre'], ['Presto', '168–200 bpm', 'muy rápido']]
      .map((r) => h('tr', r.map((c) => h('td', c)))))),
], quiz: { q: 'En un compás 3/4, ¿cuántos tiempos hay?', opts: ['4', '3', '6', '2'], a: 1 } };

L.r2 = { title: 'La clave de Fa y el sistema de piano', body: (ex) => [
  P('La ', B('clave de Fa'), ' marca el Fa con sus dos puntos (cuarta línea). Se usa para la mano izquierda del piano, el bajo y las voces graves.'),
  ex({ title: 'Líneas en clave de Fa: Sol Si Re Fa La', notes: seq('G2 B2 D3 F3 A3', 'h'), clef: 'bass', time: null, bpm: 70 }),
  ex({ title: 'Espacios: La Do Mi Sol', notes: seq('A2 C3 E3 G3', 'h'), clef: 'bass', time: null, bpm: 70 }),
  P('El piano usa las dos claves unidas por una llave: es el ', B('sistema de piano'), '. El Do central está justo entre las dos.'),
  ex({ title: 'Do central visto desde las dos claves', text: 'Es la misma tecla. Arriba la toca la mano derecha y abajo la izquierda.', clef: 'grand', time: null,
    notes: [{ p: 'C4', d: 'h', staff: 0 }, { p: 'C4', d: 'h', staff: 1 }, { p: ['C3', 'E3', 'G3'], d: 'w' }, { p: ['C4', 'E4', 'G4'], d: 'w' }] }),
], quiz: { q: 'En clave de Fa, la cuarta línea (desde abajo) es…', opts: ['Re', 'Fa', 'La', 'Sol'], a: 1 } };

L.l4 = { title: 'La escala mayor', body: (ex) => [
  P('Una ', B('escala'), ' es una escalera de notas. La ', B('escala mayor'), ' sigue siempre la misma fórmula de distancias:'),
  formula(['T', 'T', 'S', 'T', 'T', 'T', 'S']),
  P('T = tono (2 trastes), S = semitono (1 traste). Desde Do salen solo teclas blancas. Desde otra nota, respetando la fórmula, aparecen ♯ o ♭.'),
  ex({ title: 'Do mayor', notes: [...seq('C4 D4 E4 F4 G4 A4 B4'), { p: 'C5' }] }),
  ex({ title: 'Sol mayor: aparece el Fa♯', text: 'El ♯ que va junto a la clave (la armadura) dice que todos los Fa se tocan sostenidos.', key: 1, notes: [...seq('G4 A4 B4 C5 D5 E5 F#5'), { p: 'G5' }] }),
  idea('Cada nota de la escala tiene un número o ', B('grado'), ': Do = 1, Re = 2, Mi = 3… Hablar en grados permite tocar la misma canción en cualquier tono.'),
], quiz: { q: '¿Cuál es la fórmula de la escala mayor?', opts: ['T S T T S T T', 'T T S T T T S', 'S T T T S T T', 'T T T S T T S'], a: 1 } };

L.l5 = { title: 'La escala menor y las relativas', body: (ex) => [
  P('La ', B('escala menor natural'), ' tiene otra fórmula. Su 3ª nota está medio tono más baja que en la mayor, y eso la hace sonar triste.'),
  formula(['T', 'S', 'T', 'T', 'S', 'T', 'T']),
  ex({ title: 'La menor natural', notes: [...seq('A3 B3 C4 D4 E4 F4 G4'), { p: 'A4' }] }),
  idea('Do mayor y La menor tienen exactamente las mismas notas: son ', B('relativas'), '. La relativa menor empieza 3 semitonos por debajo de la mayor.'),
  h('table.t', h('tbody', [['C', 'Am'], ['G', 'Em'], ['D', 'Bm'], ['A', 'F#m'], ['F', 'Dm']].map(([a, b]) => h('tr', h('td', B(cl(a)), ' mayor'), h('td', '↔'), h('td', B(cl(b)), ' menor'))))),
  ex({ title: 'La menor armónica', text: 'Sube la 7ª nota (Sol♯): suena "árabe" o flamenca y da fuerza al regreso a La.', notes: [...seq('A3 B3 C4 D4 E4 F4 G#4'), { p: 'A4' }] }),
], quiz: { q: '¿Cuál es la relativa menor de Sol mayor?', opts: ['La menor', 'Mi menor', 'Re menor', 'Si menor'], a: 1 } };

L.l6 = { title: 'Intervalos', body: (ex) => [
  P('Un ', B('intervalo'), ' es la distancia entre dos notas, medida en semitonos. Cada uno tiene su color.'),
  ex({ title: 'Los intervalos desde Do', text: 'Escúchalos uno a uno: la nota de abajo es siempre Do.', time: null, names: false, guitar: false, bpm: 50,
    notes: T.INTERVALS.filter((i) => i.st > 0 && i.st <= 12).map((i) => ({ p: ['C4', pitchOf(60 + i.st)], d: 'h', text: i.short })) }),
  idea('Las terceras son las más importantes: la ', B('3ª mayor'), ' (4 semitonos) suena alegre y la ', B('3ª menor'), ' (3) triste. La ', B('5ª justa'), ' (7) es la más estable.'),
  P('En la guitarra la 5ª justa tiene forma fija: la cuerda de al lado, dos trastes más arriba. Con la octava encima es el ', B('power chord'), ' del rock:'),
  ex.keep(fretMap({ frets: 7, marks: [{ s: 1, f: 3, label: 'R' }, { s: 2, f: 5, label: '5' }, { s: 3, f: 5, label: '8' }], root: 0 })),
], quiz: { q: '¿Cuántos semitonos tiene una quinta justa?', opts: ['5', '6', '7', '8'], a: 2 } };

L.l7 = { title: 'Acordes: mayor, menor y más', body: (ex) => [
  P('Un ', B('acorde'), ' son 3 o más notas a la vez. La ', B('tríada'), ' se forma con las notas 1, 3 y 5 de la escala, saltando una cada vez (apiladas en terceras).'),
  ex({ title: 'Seis acordes sobre Do', text: 'Cambia una sola nota y cambia todo el carácter.', time: null, names: false, guitar: false, bpm: 46,
    notes: [['C', 'C4 E4 G4'], ['Cm', 'C4 Eb4 G4'], ['Cdim', 'C4 Eb4 Gb4'], ['Caug', 'C4 E4 G#4'], ['C7', 'C4 E4 G4 Bb4'], ['Cmaj7', 'C4 E4 G4 B4']].map(([n, ps]) => ({ p: ps.split(' '), d: 'h', text: cl(n) })) }),
  h('table.t', h('tbody',
    h('tr', h('td', B('Mayor')), h('td', 'raíz + 4 + 3 semitonos'), h('td.muted', 'alegre, estable')),
    h('tr', h('td', B('Menor')), h('td', 'raíz + 3 + 4'), h('td.muted', 'triste, íntimo')),
    h('tr', h('td', B('Disminuido')), h('td', 'raíz + 3 + 3'), h('td.muted', 'tenso')),
    h('tr', h('td', B('Aumentado')), h('td', 'raíz + 4 + 4'), h('td.muted', 'misterioso')))),
  P('En la guitarra, los mismos acordes tienen formas que se aprenden de memoria. Toca cada diagrama para oírlo:'),
  guitarChords(['C', 'Am', 'G', 'Em', 'D', 'E7']),
  idea('Una canción "es menor" cuando su acorde principal, el de "casa", es menor.'),
], quiz: { q: '"Am" significa…', opts: ['La mayor', 'La menor', 'La séptima', 'La aumentado'], a: 1 } };

L.l8 = { title: 'Tonalidad y armadura', body: () => [
  P('La ', B('tonalidad'), ' es la "casa" de una canción: su nota principal (tónica) y si es mayor o menor.'),
  P('La ', B('armadura'), ' son los ♯ o ♭ que van junto a la clave: valen para toda la pieza. Así no hay que escribirlos en cada nota.'),
  keyCards([[0, 'C5', 'major'], [1, 'G4', 'major'], [2, 'D5', 'major'], [3, 'A4', 'major'], [-1, 'F4', 'major'], [-2, 'Bb4', 'major'], [-3, 'Eb5', 'major']]),
  idea('Orden de los sostenidos: ', B('Fa Do Sol Re La Mi Si'), '. Los bemoles, al revés: ', B('Si Mi La Re Sol Do Fa'), '.'),
  tip('Regla rápida: con ♯, la tónica está medio tono por encima del último sostenido (Fa♯ → Sol mayor). Con ♭, el penúltimo bemol es la tónica (Si♭ Mi♭ → Si♭ mayor).'),
], quiz: { q: '¿Cuántos sostenidos tiene Re mayor?', opts: ['1', '2', '3', '0'], a: 1 } };

L.r3 = { title: 'Puntillo, ligadura y síncopa', body: (ex) => [
  P('El ', B('puntillo'), ' alarga la nota la mitad de su valor: negra con puntillo = 1 + ½ = 1½ tiempos.'),
  ex({ title: 'Negra con puntillo + corchea', text: 'El ritmo "laaar-go cor-to" de muchísimas canciones.', notes: [{ p: 'E4', dot: true }, { p: 'F4', d: '8' }, { p: 'G4', d: 'h' }, { p: 'G4', dot: true }, { p: 'A4', d: '8' }, { p: 'B4', d: 'h' }], guitar: false }),
  P('La ', B('ligadura'), ' une dos notas iguales: se toca la primera y se mantiene sin volver a atacar. Sirve para cruzar la barra de compás.'),
  ex({ title: 'Ligadura sobre la barra', notes: [...seq('C5 B4 A4'), { p: 'G4', tie: true }, { p: 'G4', d: 'h' }, { p: 'E4', d: 'h' }], guitar: false }),
  P('La ', B('síncopa'), ' pone el acento donde no hay pulso, entre dos tiempos. Es el motor de la cumbia, el reggae o el funk.'),
  ex({ title: 'Síncopa: corchea – negra – corchea', notes: [{ p: 'A4', d: '8' }, { p: 'A4' }, { p: 'A4', d: '8' }, { p: 'A4', d: '8' }, { p: 'A4' }, { p: 'A4', d: '8' }, ...seq('A4 A4 A4 A4', '8'), { p: 'A4', d: 'h' }], names: false, guitar: false, bpm: 90 }),
  tip('Practica estos ritmos con el secuenciador de la sección Ritmo: ahí ves cada golpe mientras suena.'),
], quiz: { q: 'Una blanca con puntillo dura…', opts: ['2 tiempos', '2½ tiempos', '3 tiempos', '4 tiempos'], a: 2 } };

L.r4 = { title: 'Dinámica, articulación y repeticiones', body: (ex) => [
  P('La ', B('dinámica'), ' indica el volumen: ', B('p'), ' (piano, suave), ', B('mf'), ' (mezzoforte), ', B('f'), ' (forte, fuerte). La ', B('articulación'), ' cómo atacar cada nota: ', B('·'), ' staccato (corta), ', B('>'), ' acento (con más fuerza).'),
  ex({ title: 'Escucha la diferencia', text: 'Mismas notas, tres volúmenes y dos ataques distintos.', notes: [{ p: 'C5', dyn: 'p' }, ...seq('C5 C5 C5'), { p: 'C5', dyn: 'f' }, ...seq('C5 C5 C5'), { p: 'G4', art: '.', dyn: 'mf' }, { p: 'G4', art: '.' }, { p: 'G4', art: '>' }, { p: 'G4', art: '>' }], names: false, guitar: false }),
  P('Las ', B('barras de repetición'), ' (dos puntos junto a una doble barra) mandan volver al principio del fragmento y tocarlo otra vez.'),
  ex({ title: 'Fragmento con repetición', notes: seq('E4 G4 C5 G4 F4 A4 D5 A4'), repeat: true }),
], quiz: { q: '¿Qué significa "f" bajo una nota?', opts: ['Fa', 'Fuerte', 'Final', 'Frase'], a: 1 } };

L.l9 = { title: 'Grados y números romanos', body: (ex) => [
  P('Si construyes una tríada sobre cada nota de la escala salen 7 acordes. Se numeran con romanos: ', B('MAYÚSCULA = mayor'), ', minúscula = menor, ° = disminuido.'),
  ex({ title: 'Los 7 acordes de Do mayor', time: null, names: false, guitar: false, bpm: 60,
    notes: T.diatonicChords(0).map((c, i) => ({ p: T.voiceChord(c.root, c.quality, 60).map(pitchOf), d: 'h', text: T.MAJOR_DEGREES[i] + ' ' + cl(c.name) })) }),
  guitarChords(['C', 'Dm', 'Em', 'F', 'G', 'Am']),
  h('table.t', h('tbody',
    h('tr', h('td', B('I')), h('td', 'tónica: reposo, "casa"')),
    h('tr', h('td', B('IV')), h('td', 'subdominante: se aleja de casa')),
    h('tr', h('td', B('V')), h('td', 'dominante: tensión que pide volver al I')),
    h('tr', h('td', B('vi')), h('td', 'el lado triste de la tonalidad (la relativa menor)')))),
  h('div.row', playBtn('V → I (resolución)', () => { const t0 = now(); playChord([43, 59, 62, 65], { when: t0, dur: 1 }); playChord([48, 60, 64, 67], { when: t0 + 1.1, dur: 1.6 }); })),
], quiz: { q: 'En Do mayor, ¿cuál es el acorde V?', opts: ['Fa', 'Sol', 'La menor', 'Mi menor'], a: 1 } };

L.l10 = { title: 'El círculo de quintas', body: () => [
  P('Si ordenas las 12 tonalidades saltando de quinta en quinta (Do → Sol → Re → La…) se forma un círculo. Cada paso a la derecha añade un ♯; a la izquierda, un ♭.'),
  keyCards([[-2, 'Bb4', 'major'], [-1, 'F4', 'major'], [0, 'C5', 'major'], [1, 'G4', 'major'], [2, 'D5', 'major']]),
  idea('Las tonalidades vecinas comparten casi todas sus notas. Por eso I, IV y V quedan juntos en el círculo, y por eso es fácil modular a una vecina.'),
  h('a.btn.primary', { href: '#/rueda' }, icon('wheel'), 'Abrir la rueda de tonalidades'),
], quiz: { q: 'A la derecha de Do en el círculo está…', opts: ['Fa', 'Sol', 'Re', 'La'], a: 1 } };

L.l11 = { title: 'Progresiones de acordes', body: (ex) => [
  P('Una progresión es una serie de acordes que se repite. Con estas cuatro reconocerás la mayoría de las canciones populares:'),
  h('ul', T.PROGRESSIONS.slice(0, 4).map((p) => h('li', B(p.roman), ' — ', p.name, '. ', h('span.muted', p.tip)))),
  ex({ title: 'I – V – vi – IV en Do', text: 'La progresión "pop universal": Do, Sol, La menor, Fa.', clef: 'grand', guitar: false, bpm: 72,
    notes: [['C', 'C3', 'C4 E4 G4'], ['G', 'G2', 'B3 D4 G4'], ['Am', 'A2', 'C4 E4 A4'], ['F', 'F2', 'C4 F4 A4']].map(([n, b, ps]) => ({ p: [b, ...ps.split(' ')], d: 'w', text: cl(n) })) }),
  P('La misma progresión en la guitarra (toca los diagramas en orden):'),
  guitarChords(['C', 'G', 'Am', 'F']),
], quiz: { q: 'La progresión "pop universal" es…', opts: ['I–IV–V', 'I–V–vi–IV', 'ii–V–I', 'vi–IV–I–V'], a: 1 } };

L.l12 = { title: 'Transportar y usar cejilla', body: () => [
  P(B('Transportar'), ' es mover toda una canción a otro tono: subes o bajas todos los acordes la misma cantidad de semitonos. Se hace para que quede cómoda para tu voz.'),
  h('table.t', h('thead', h('tr', h('th', 'Original'), ...['C', 'G', 'Am', 'F'].map((c) => h('th', cl(c))))), h('tbody',
    h('tr', h('td', '+2 semitonos'), ...['D', 'A', 'Bm', 'G'].map((c) => h('td', B(cl(c))))),
    h('tr', h('td', '−3 semitonos'), ...['A', 'E', 'F#m', 'D'].map((c) => h('td', B(cl(c))))))),
  P('Con la ', B('cejilla'), ' (capo) transportas sin cambiar las formas: capo en el traste 2 + formas de Do = suena en Re.'),
  guitarChords(['C', 'D']),
  h('a.btn.primary', { href: '#/rueda' }, icon('repeat'), 'Usar el transportador'),
], quiz: { q: 'Si subo "Am" 3 semitonos, queda…', opts: ['Bm', 'Cm', 'Dm', 'C#m'], a: 1 } };

L.a1 = { title: 'Acordes de séptima e inversiones', body: (ex) => [
  P('Añade una tercera más encima de la tríada y tienes un ', B('acorde de séptima'), '. Son el color del jazz, el bolero y el soul.'),
  ex({ title: 'Cinco séptimas sobre Do', time: null, names: false, guitar: false, bpm: 44,
    notes: [['Cmaj7', 'C4 E4 G4 B4'], ['C7', 'C4 E4 G4 Bb4'], ['Cm7', 'C4 Eb4 G4 Bb4'], ['Cm7b5', 'C4 Eb4 Gb4 Bb4'], ['Cdim7', 'C4 Eb4 Gb4 Bbb4']].map(([n, ps]) => ({ p: ps.split(' '), d: 'h', text: cl(n) })) }),
  idea('El ', B('V7'), ' (dominante con séptima) es el acorde con más ganas de resolver: en Do mayor es Sol7 → Do.'),
  P('Una ', B('inversión'), ' pone otra nota del acorde en el bajo. Se escribe con barra: ', B('C/E'), ' es Do con Mi abajo. Suaviza el paso entre acordes.'),
  ex({ title: 'Do en estado fundamental, 1ª y 2ª inversión', time: null, names: false, guitar: false, bpm: 50,
    notes: [{ p: ['C4', 'E4', 'G4'], d: 'h', text: cl('C') }, { p: ['E4', 'G4', 'C5'], d: 'h', text: cl('C') + '/' + nn(4) }, { p: ['G4', 'C5', 'E5'], d: 'h', text: cl('C') + '/' + nn(7) }] }),
  guitarChords(['Cmaj7', 'G7', 'Am7', 'Dm7']),
], quiz: { q: '¿Qué acorde es Do–Mi–Sol–Si♭?', opts: ['Cmaj7', 'C7', 'Cm7', 'Cdim7'], a: 1 } };

L.a2 = { title: 'Cadencias: cómo terminan las frases', body: (ex) => [
  P('Una ', B('cadencia'), ' es el final de una frase musical. Igual que la puntuación en un texto, hay finales con punto, con coma o con sorpresa.'),
  ex({ title: 'Perfecta (V – I): punto final', clef: 'grand', guitar: false, time: null, notes: [{ p: ['G2', 'B3', 'D4', 'F4'], d: 'w', text: cl('G7') }, { p: ['C3', 'C4', 'E4', 'G4'], d: 'w', text: cl('C') }] }),
  ex({ title: 'Plagal (IV – I): el "amén"', clef: 'grand', guitar: false, time: null, notes: [{ p: ['F2', 'C4', 'F4', 'A4'], d: 'w', text: cl('F') }, { p: ['C3', 'C4', 'E4', 'G4'], d: 'w', text: cl('C') }] }),
  ex({ title: 'Rota (V – vi): sorpresa', clef: 'grand', guitar: false, time: null, notes: [{ p: ['G2', 'B3', 'D4', 'G4'], d: 'w', text: cl('G') }, { p: ['A2', 'C4', 'E4', 'A4'], d: 'w', text: cl('Am') }] }),
  ex({ title: 'Semicadencia (I – V): coma, queda abierta', clef: 'grand', guitar: false, time: null, notes: [{ p: ['C3', 'C4', 'E4', 'G4'], d: 'w', text: cl('C') }, { p: ['G2', 'B3', 'D4', 'G4'], d: 'w', text: cl('G') }] }),
], quiz: { q: 'La cadencia que suena a "final definitivo" es…', opts: ['Plagal', 'Perfecta (V–I)', 'Rota', 'Semicadencia'], a: 1 } };

L.l15 = { title: 'Modos y escalas para improvisar', body: (ex) => [
  P('Los ', B('modos'), ' salen de tocar la escala mayor empezando en otra nota. Cada uno tiene su color:'),
  h('table.t', h('tbody', ['major', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'minor', 'locrian'].map((k) => h('tr',
    h('td', playBtn('', () => melody([...T.SCALES[k].steps, 12].map((s) => 60 + s), { step: 0.26 }))),
    h('td', B(T.SCALES[k].name)), h('td.muted', T.SCALES[k].formula), h('td', T.SCALES[k].mood))))),
  ex({ title: 'Re dórico: las notas de Do mayor desde Re', notes: [...seq('D4 E4 F4 G4 A4 B4 C5'), { p: 'D5' }] }),
  P('Para improvisar empieza por la ', B('pentatónica menor'), ': 5 notas que casi nunca suenan mal. Esta es la "caja 1" de La menor en el traste 5, la más usada del rock y el blues:'),
  ex.keep(fretMap({ frets: 9, marks: positionsOfPcs([9, 0, 2, 4, 7], 9).filter((p) => p.f >= 5 && p.f <= 8), root: 9 })),
  h('div.row', playBtn('Pentatónica menor de La', () => melody([57, 60, 62, 64, 67, 69], { step: 0.3 })), playBtn('Escala de blues de La', () => melody([57, 60, 62, 63, 64, 67, 69], { step: 0.3 }))),
], quiz: { q: '¿Cuántas notas tiene una escala pentatónica?', opts: ['4', '5', '6', '7'], a: 1 } };

L.a3 = { title: 'Dominantes secundarias y modulación', body: (ex) => [
  P('Una ', B('dominante secundaria'), ' es el V7 de un acorde que no es la tónica. Le da a ese acorde un instante de "casa" propia. Se escribe V7/V ("cinco del cinco").'),
  ex({ title: 'En Do mayor: Re7 lleva a Sol (V7/V → V → I)', clef: 'grand', guitar: false, time: null,
    notes: [{ p: ['D3', 'C4', 'F#4', 'A4'], d: 'w', text: cl('D7') }, { p: ['G2', 'B3', 'D4', 'G4'], d: 'w', text: cl('G') }, { p: ['C3', 'C4', 'E4', 'G4'], d: 'w', text: cl('C') }] }),
  ex({ title: 'Mi7 lleva a La menor (V7/vi)', clef: 'grand', guitar: false, time: null,
    notes: [{ p: ['E3', 'B3', 'D4', 'G#4'], d: 'w', text: cl('E7') }, { p: ['A2', 'C4', 'E4', 'A4'], d: 'w', text: cl('Am') }] }),
  P(B('Modular'), ' es cambiar de tonalidad dentro de una canción. La forma más común es pasar por el V7 de la nueva tonalidad y quedarse allí.'),
  idea('Pista para reconocerlas: si en una canción en Do aparece una nota con ♯ (Fa♯, Sol♯, Do♯…), casi siempre es una dominante secundaria.'),
  guitarChords(['D7', 'E7', 'A7']),
], quiz: { q: 'En Do mayor, el V7/V es…', opts: ['G7', 'D7', 'A7', 'E7'], a: 1 } };

L.a4 = { title: 'Leer una partitura completa', body: (ex) => [
  P('Ya tienes todas las piezas. Vamos a leer un tema real: la ', B('Oda a la alegría'), ' de Beethoven (dominio público). Sigue estos pasos antes de tocar:'),
  h('ol', h('li', B('Clave y armadura:'), ' clave de Sol, sin alteraciones → Do mayor.'), h('li', B('Compás:'), ' 4/4, cuenta 1-2-3-4.'),
    h('li', B('Primera nota:'), ' Mi, primera línea.'), h('li', B('Ritmo:'), ' casi todo negras; fíjate en la negra con puntillo al final de las frases.'),
    h('li', B('Acordes:'), ' encima de la partitura, para acompañar con la guitarra.')),
  ex({ title: 'Oda a la alegría', text: 'Pulsa «Escuchar y seguir» y lee con el cursor. Luego tócala tú en el piano o la guitarra.', names: false, bpm: 100,
    notes: [
      { p: 'E4', text: cl('C') }, ...seq('E4 F4 G4'), { p: 'G4', text: cl('G') }, ...seq('F4 E4 D4'),
      { p: 'C4', text: cl('C') }, ...seq('C4 D4 E4'), { p: 'E4', dot: true, text: cl('G') }, { p: 'D4', d: '8' }, { p: 'D4', d: 'h' },
      { p: 'E4', text: cl('C') }, ...seq('E4 F4 G4'), { p: 'G4', text: cl('G') }, ...seq('F4 E4 D4'),
      { p: 'C4', text: cl('C') }, ...seq('C4 D4 E4'), { p: 'D4', dot: true, text: cl('G') }, { p: 'C4', d: '8' }, { p: 'C4', d: 'h', text: cl('C') },
    ] }),
  guitarChords(['C', 'G']),
  tip('Practica la lectura de notas sueltas en la pestaña «Leer notas»: cinco minutos al día bastan para leer con soltura.'),
], quiz: { q: 'En la Oda a la alegría, ¿qué nota abre la melodía?', opts: ['Do', 'Mi', 'Sol', 'Fa'], a: 1 } };

const LEVELS = [
  { name: 'Nivel 1 · Fundamentos', ids: ['l1', 'l2', 'l3', 'l14', 'r1', 'l13', 'r2'] },
  { name: 'Nivel 2 · Escalas, acordes y lectura', ids: ['l4', 'l5', 'l6', 'l7', 'l8', 'r3', 'r4'] },
  { name: 'Nivel 3 · Armonía', ids: ['l9', 'l10', 'l11', 'l12', 'a1', 'a2', 'l15', 'a3', 'a4'] },
];
const ORDER = LEVELS.flatMap((l) => l.ids);
export const LESSON_COUNT = ORDER.length;

/** MIDI → nombre de partitura con sostenidos ("C#4"). */
function pitchOf(m) { return T.SHARP[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); }

function course() {
  let cur = Math.max(0, ORDER.findIndex((id) => !get().lessons[id]));
  let live = [];
  const nav = h('nav.course-nav', { 'aria-label': 'Lecciones' });
  const page = h('article.lesson-page', { 'aria-live': 'polite' });
  const ex = (o) => { const e = example(o); live.push(e); return e.el; };
  ex.keep = (e) => { live.push(e); return e.el; };
  function paintNav() {
    const done = get().lessons;
    nav.replaceChildren(...LEVELS.map((lv) => h('section.course-level',
      h('h2', lv.name, h('span', `${lv.ids.filter((id) => done[id]).length}/${lv.ids.length}`)),
      h('ol', lv.ids.map((id) => {
        const i = ORDER.indexOf(id);
        return h('li' + (done[id] ? '.done' : ''), h('button', { type: 'button', 'aria-current': i === cur ? 'true' : null, on: { click: () => show(i) } },
          h('span.n', done[id] ? icon('check', { size: 14 }) : i + 1), L[id].title));
      })))));
  }
  function show(i, scroll = true) {
    live.forEach((e) => e.destroy()); live = [];
    cur = i; paintNav();
    const id = ORDER[i], l = L[id];
    const lv = LEVELS.find((x) => x.ids.includes(id));
    const fb = h('p.reader-fb', { 'aria-live': 'polite' });
    const quiz = h('section.quiz.card', h('h3', icon('pencil'), 'Comprueba lo aprendido'), h('p', l.quiz.q),
      h('div.opts', l.quiz.opts.map((o, j) => h('button.btn', { type: 'button', on: { click: (e) => {
        const ok = j === l.quiz.a;
        e.currentTarget.classList.add(ok ? 'ok' : 'bad');
        fb.className = 'reader-fb ' + (ok ? 'ok' : 'bad');
        fb.textContent = ok ? 'Correcto. Lección completada.' : 'Todavía no. Repasa el ejemplo y vuelve a intentarlo.';
        if (ok) { update((s) => { s.lessons[id] = true; }); paintNav(); }
      } } }, o))), fb);
    page.replaceChildren(
      h('div.lesson-kicker', h('span.pill', lv.name), `Lección ${i + 1} de ${ORDER.length}`),
      h('h2', l.title), ...l.body(ex), quiz,
      h('div.lesson-pager',
        i > 0 ? h('button.btn', { type: 'button', on: { click: () => show(i - 1) } }, icon('left'), 'Anterior') : null, h('span.spacer'),
        i < ORDER.length - 1 ? h('button.btn.primary', { type: 'button', on: { click: () => show(i + 1) } }, 'Siguiente lección', icon('right')) : null));
    if (scroll && page.getBoundingClientRect().top < 0) page.scrollIntoView({ block: 'start' });
  }
  show(cur, false);
  return { el: h('div.course', nav, page), destroy: () => live.forEach((e) => e.destroy()) };
}

// ---------------------------------------------------------------------------------------------
// Práctica de lectura: aparece una nota, eliges su nombre, suena y la ves en el piano.
// ---------------------------------------------------------------------------------------------
const POOLS = {
  treble: { easy: 'E4 F4 G4 A4 B4 C5 D5 E5 F5', full: 'A3 B3 C4 D4 E4 F4 G4 A4 B4 C5 D5 E5 F5 G5 A5 B5 C6' },
  bass: { easy: 'G2 A2 B2 C3 D3 E3 F3 G3 A3', full: 'C2 D2 E2 F2 G2 A2 B2 C3 D3 E3 F3 G3 A3 B3 C4 D4 E4' },
};
function reading() {
  let clef = 'treble', level = 'easy', target = null, streak = 0, hits = 0, total = 0, locked = false;
  const box = h('div.reader-staff');
  const fb = h('p.reader-fb', { 'aria-live': 'polite' }, 'Toca el nombre de la nota.');
  const mp = miniPiano({ from: 36, to: 84, labels: false, listen: true });
  const stats = h('div.stat-row');
  const paintStats = () => stats.replaceChildren(
    h('div.stat', h('b', streak), h('span', 'racha')), h('div.stat', h('b', get().reading?.best ?? 0), h('span', 'mejor racha')),
    h('div.stat', h('b', total ? Math.round((hits / total) * 100) + '%' : '—'), h('span', 'aciertos')));
  function next() {
    const pool = POOLS[clef][level].split(' ').filter((p) => p !== target);
    target = pool[Math.floor(Math.random() * pool.length)];
    box.replaceChildren(score({ clef, time: null, notes: [{ p: target, d: 'w' }], controls: false, color: false, label: 'Nota para leer' }).el);
    mp.highlight([]); locked = false;
  }
  const answer = (li) => {
    if (locked) return; locked = true;
    const p = parsePitch(target), ok = p.li === li;
    total++; audio(); piano(p.midi, { dur: 1 }); mp.highlight([p.midi], true);
    if (ok) { hits++; streak++; update((s) => { s.reading = { best: Math.max(s.reading?.best ?? 0, streak) }; }); }
    else streak = 0;
    fb.className = 'reader-fb ' + (ok ? 'ok' : 'bad');
    fb.textContent = ok ? `Correcto: ${pitchName(p, true)}.` : `Era ${pitchName(p, true)}. Mira dónde está en el teclado.`;
    paintStats();
    setTimeout(next, ok ? 700 : 1600);
  };
  const names = () => ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'].map((n, i) => (naming() === 'english' ? 'CDEFGAB'[i] : n));
  const opts = h('div.reader-opts', [0, 1, 2, 3, 4, 5, 6].map((i) => h('button.btn', { type: 'button', on: { click: () => answer(i) } }, names()[i])));
  const onKey = (e) => { const k = '1234567'.indexOf(e.key); if (k >= 0 && !e.target.closest('input,select,textarea')) answer(k); };
  addEventListener('keydown', onKey);
  const sel = (label, items, onPick) => h('div.seg', { role: 'group', 'aria-label': label }, items.map(([v, t], i) => h('button', { type: 'button', 'aria-pressed': String(i === 0),
    on: { click: (e) => { [...e.currentTarget.parentNode.children].forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); onPick(v); next(); } } }, t)));
  paintStats(); next();
  const el = h('div.modules',
    h('section.panel.span-8', h('div.module-head', h('span.ico-badge', icon('note')), h('div', h('h2', 'Leer notas'), h('p', 'Aparece una nota: elige su nombre. Al responder suena y se ilumina en el teclado. Atajo: teclas 1 a 7.'))),
      h('div.row', { style: { marginBottom: '18px' } }, sel('Clave', [['treble', 'Clave de Sol'], ['bass', 'Clave de Fa']], (v) => { clef = v; }),
        sel('Nivel', [['easy', 'Dentro del pentagrama'], ['full', 'Con líneas adicionales']], (v) => { level = v; })),
      h('div.reader', box, opts, fb)),
    h('section.panel.span-4', h('div.module-head', h('span.ico-badge', icon('trophy')), h('div', h('h2', 'Tu progreso'), h('p', 'Una racha de 20 seguidas significa que ya lees esa clave con soltura.'))), stats),
    h('section.panel', h('h3', 'Dónde está en el piano'), mp.el));
  return { el, destroy() { removeEventListener('keydown', onKey); mp.destroy(); } };
}

// ---------------------------------------------------------------------------------------------
// Diccionario de acordes: cualquier raíz y tipo, en partitura, piano y guitarra.
// ---------------------------------------------------------------------------------------------
const intName = (s, sym) => (sym === 'dim7' && s === 9 ? '7ª disminuida' : INTERVAL_NAMES[s] ?? '');
const INTERVAL_NAMES = { 0: 'raíz', 2: '2ª', 3: '3ª menor', 4: '3ª mayor', 5: '4ª', 6: '5ª disminuida', 7: '5ª justa', 8: '5ª aumentada', 9: '6ª', 10: '7ª menor', 11: '7ª mayor', 14: '9ª' };
function dictionary() {
  let root = 0, sym = '';
  let live = [];
  const out = h('div');
  const rootsEl = h('div.dict-roots', { role: 'group', 'aria-label': 'Nota raíz' });
  const typesEl = h('div.dict-types', { role: 'group', 'aria-label': 'Tipo de acorde' });
  function paint() {
    live.forEach((e) => e.destroy?.()); live = [];
    const flats = T.keyUsesFlats(root, sym.startsWith('m') && !sym.startsWith('maj') ? 'minor' : 'major');
    rootsEl.replaceChildren(...Array.from({ length: 12 }, (_, pc) => h('button.btn', { type: 'button', 'aria-pressed': String(pc === root), on: { click: () => { root = pc; paint(); } } }, nn(pc, { flats: T.keyUsesFlats(pc) }))));
    typesEl.replaceChildren(...Object.entries(T.CHORDS).map(([k, c]) => h('button.chip', { type: 'button', 'aria-pressed': String(k === sym), on: { click: () => { sym = k; paint(); } } }, c.name)));
    const c = T.CHORDS[sym];
    const name = (flats ? T.FLAT : T.SHARP)[root] + sym;
    const base = 60 + root - (root > 7 ? 12 : 0);
    const midis = c.st.map((s) => base + s);
    // Ortografía correcta por terceras: cada intervalo usa la letra que le corresponde.
    const rootName = (flats ? T.FLAT : T.SHARP)[root];
    const spelled = c.st.map((s) => spellInterval(rootName, base, s, { dim7: sym === 'dim7' }));
    const sc = score({ time: null, notes: [{ p: spelled, d: 'w', text: cl(name) }, ...spelled.map((p) => ({ p, d: 'q' }))], names: true, controls: true });
    live.push(sc);
    const mp = miniPiano({ from: 48, to: 84 }); mp.highlight(midis, true); live.push(mp);
    const sh = findShape(name);
    const shMidis = sh ? sh.frets.map((f, s) => (f < 0 ? null : TUNING[s] + f)).filter((x) => x != null) : [];
    out.replaceChildren(h('div.dict-out',
      h('div', { style: { display: 'grid', gap: '14px', alignContent: 'start' } },
        h('div.dict-name', cl(name)), h('p.muted', `${c.name} · suena ${c.feel}`),
        h('div.formula', c.st.map((s, i) => h('span', { title: intName(s, sym) }, pitchName(spelled[i])))),
        h('p.small.muted', c.st.map((s) => intName(s, sym)).join(' + ')),
        h('div.row', playBtn('Plaqué', () => playChord(midis)), playBtn('Arpegio', () => melody(midis, { step: 0.22 })),
          sh ? playBtn('En guitarra', () => strum(shMidis)) : null)),
      h('div', { style: { display: 'grid', gap: '14px' } }, sc.el, mp.el,
        sh ? h('div.dict-shapes', h('figure', chordBox(sh.frets, { name: cl(name), fingers: sh.fingers }), h('figcaption', sh.barre ? `con cejilla en el traste ${sh.barre}` : 'forma abierta')))
          : h('p.small.muted', 'Este acorde no tiene una forma básica de guitarra en el diccionario.'))));
  }
  paint();
  const el = h('section.panel', h('div.module-head', h('span.ico-badge', icon('chord')), h('div', h('h2', 'Diccionario de acordes'), h('p', 'Elige una raíz y un tipo. Verás cómo se escribe, qué notas tiene y cómo se toca en el piano y la guitarra.'))),
    h('div', { style: { display: 'grid', gap: '12px', marginBottom: '24px' } }, rootsEl, typesEl), out);
  return { el, destroy: () => live.forEach((e) => e.destroy?.()) };
}
const GLOSSARY = [
  ['Afinación', 'Que las notas estén en su frecuencia correcta (La4 = 440 Hz).'], ['Arpegio', 'Tocar las notas de un acorde una tras otra.'],
  ['Armadura', 'Sostenidos o bemoles fijos de una tonalidad, junto a la clave.'], ['Barra de compás', 'Línea vertical que separa los compases.'],
  ['Bpm', 'Pulsos por minuto: la velocidad.'], ['Cadencia', 'Final de frase con acordes (V–I es la más fuerte).'],
  ['Cejilla / capo', 'Pisar todas las cuerdas con un dedo o una pinza.'], ['Clave', 'Signo al inicio del pentagrama que fija el nombre de las líneas.'],
  ['Dinámica', 'Volumen: p (suave), mf (medio), f (fuerte).'], ['Dominante', 'Grado V; crea tensión.'], ['Enarmonía', 'Dos nombres para el mismo sonido (Do♯ = Re♭).'],
  ['Escala', 'Serie ordenada de notas.'], ['Falsete', 'Registro agudo y aireado de la voz.'], ['Grado', 'Número de una nota dentro de la escala.'],
  ['Inversión', 'Acorde con una nota distinta de la raíz en el bajo.'], ['Legato / staccato', 'Ligado / cortado.'], ['Ligadura', 'Une dos notas iguales en un solo sonido.'],
  ['Modulación', 'Cambiar de tonalidad dentro de una canción.'], ['Octava', 'Misma nota, el doble de frecuencia.'], ['Pentagrama', '5 líneas donde se escriben las notas.'],
  ['Puntillo', 'Alarga la nota la mitad de su valor.'], ['Rasgueo', 'Tocar varias cuerdas a la vez con la mano derecha.'], ['Relativa', 'Tonalidad mayor y menor con las mismas notas.'],
  ['Síncopa', 'Acento fuera del pulso.'], ['Subdominante', 'Grado IV.'], ['Tesitura', 'Zona donde tu voz suena cómoda.'], ['Tónica', 'Nota "casa" (grado I).'],
  ['Transportar', 'Mover una canción a otro tono.'], ['Tríada', 'Acorde de 3 notas apiladas en terceras.'],
];
function glossary() {
  return { el: h('section.panel', h('div.module-head', h('span.ico-badge', icon('book')), h('div', h('h2', 'Glosario'), h('p', 'Las palabras que vas a leer en partituras, cancioneros y tutoriales.'))),
    h('table.t', h('tbody', GLOSSARY.map(([a, b]) => h('tr', h('th', a), h('td', b)))))) };
}

export function mount(root) {
  const done = ORDER.filter((id) => get().lessons[id]).length;
  root.append(h('header.page-head', h('div', h('h1', 'Teoría musical'), h('p.lead', `De cero a armonía en ${ORDER.length} lecciones cortas. Cada idea se ve en la partitura, se oye y se ilumina en el piano y en la guitarra.`)),
    h('div.head-aside', h('div.stat', h('b', `${done}/${ORDER.length}`), h('span', 'lecciones completadas')))));
  const body = h('div');
  let cur = null;
  const items = [
    { label: '📚 Curso', make: course },
    { label: '🎵 Leer notas', make: reading },
    { label: '♩ Acordes', make: dictionary },
    { label: '🔤 Glosario', make: glossary },
  ];
  const tb = tabs(items, (it) => { cur?.destroy?.(); cur = it.make(); body.replaceChildren(cur.el); });
  cur = items[0].make(); body.append(cur.el);
  root.append(tb.el, body);
  return { unmount() { cur?.destroy?.(); } };
}
