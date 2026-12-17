// Curso de teoría musical desde cero: 15 lecciones cortas, cada una con sonido y una pregunta.
import { h, svg, nn, chordLabel } from '../core/ui.js';
import * as T from '../core/theory.js';
import { audio, piano, chord as playChord, melody, now, click, pluck } from '../core/audio.js';
import { get, update } from '../core/store.js';
import { miniPiano, playBtn, noteDots } from './components.js';

const P = (...c) => h('p', ...c);
const B = (t) => h('b', t);

function staff(notes) {
  // pentagrama en clave de sol; notes = [{midi, label}]
  const W = 80 + notes.length * 60, H = 150;
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Pentagrama' });
  for (let i = 0; i < 5; i++) s.append(svg('line', { x1: 10, y1: 40 + i * 14, x2: W - 10, y2: 40 + i * 14, stroke: '#222', 'stroke-width': 1.5 }));
  s.append(svg('text', { x: 14, y: 106, 'font-size': 84, fill: '#222', 'font-family': 'serif' }, '𝄞'));
  const stepOf = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6 };
  notes.forEach((n, i) => {
    const pc = n.midi % 12, oct = Math.floor(n.midi / 12) - 1;
    const diat = stepOf[pc] + 7 * (oct - 4); // 0 = Do4
    const y = 40 + 14 * 5 - (diat - 0) * 7 + 0; // Do4 = 1 línea adicional abajo
    const yy = 40 + 4 * 14 + 14 - diat * 7 + 7 - 7;
    const x = 80 + i * 60;
    if (diat <= 0) for (let d = 0; d >= diat; d -= 2) s.append(svg('line', { x1: x - 14, x2: x + 14, y1: 40 + 4 * 14 + 14 - d * 7, y2: 40 + 4 * 14 + 14 - d * 7, stroke: '#222', 'stroke-width': 1.5 }));
    if (diat >= 12) for (let d = 12; d <= diat; d += 2) s.append(svg('line', { x1: x - 14, x2: x + 14, y1: 40 + 4 * 14 + 14 - d * 7, y2: 40 + 4 * 14 + 14 - d * 7, stroke: '#222', 'stroke-width': 1.5 }));
    void y;
    s.append(svg('ellipse', { cx: x, cy: yy, rx: 9, ry: 6.5, fill: T.noteColor(pc), stroke: '#222', 'stroke-width': 1.5, transform: `rotate(-20 ${x} ${yy})` }));
    s.append(svg('line', { x1: x + 8, y1: yy, x2: x + 8, y2: yy - 42, stroke: '#222', 'stroke-width': 1.5 }));
    s.append(svg('text', { x, y: H - 6, 'text-anchor': 'middle', 'font-size': 13, fill: '#222', 'font-weight': 700 }, n.label ?? nn(pc)));
  });
  return h('div.staff', s);
}

const LESSONS = [
  { id: 'l1', title: 'El sonido y las 7 notas', body: () => [
    P('La música se hace con ', B('sonidos de altura definida'), ' llamados notas. Una nota es una vibración: más rápida = más aguda. El La que se usa para afinar vibra ', B('440 veces por segundo (440 Hz)'), ': es el estándar internacional (ISO 16).'),
    P('Hay ', B('7 notas naturales'), ' que se repiten en ciclo: ', B('Do Re Mi Fa Sol La Si'), '. En inglés (y en los cancioneros de internet) se usan letras:'),
    h('table.t', h('tbody', h('tr', ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'].map((x) => h('td', B(x)))), h('tr', ['C', 'D', 'E', 'F', 'G', 'A', 'B'].map((x) => h('td', x))))),
    h('div.tip', 'Truco: la A (La) es la primera letra, por eso el abecedario empieza en La: A B C D E F G = La Si Do Re Mi Fa Sol.'),
    playBtn('Do Re Mi Fa Sol La Si Do', () => melody([60, 62, 64, 65, 67, 69, 71, 72])),
    P('Después del Si vuelve el Do, pero más agudo: es la ', B('octava'), ' (la misma nota al doble de frecuencia). Por eso se escribe Do4, Do5… el número es la octava.'),
    playBtn('La 220 Hz → La 440 Hz → La 880 Hz', () => melody([57, 69, 81], { step: 0.7 })),
  ], quiz: { q: '¿Cómo se llama "Sol" en el sistema de letras?', opts: ['E', 'G', 'A', 'S'], a: 1 } },
  { id: 'l2', title: 'Tono y semitono', body: () => {
    const mp = miniPiano({ from: 60, to: 72 });
    return [
      P('La distancia más pequeña en nuestra música es el ', B('semitono'), ' (½ tono): de una tecla a la de al lado en el piano, o de un traste al siguiente en la guitarra.'),
      P('Dos semitonos = un ', B('tono'), '. Entre las 7 notas naturales casi siempre hay un tono, EXCEPTO entre ', B('Mi–Fa'), ' y ', B('Si–Do'), ', que están a un semitono (por eso ahí no hay tecla negra).'),
      mp.el,
      h('div.row', playBtn('Semitono: Mi → Fa', () => melody([64, 65], { step: 0.6 })), playBtn('Tono: Do → Re', () => melody([60, 62], { step: 0.6 }))),
      h('div.tip', 'En la guitarra: 1 traste = 1 semitono; 2 trastes = 1 tono. ¡Así de simple!'),
    ];
  }, quiz: { q: '¿Entre qué notas naturales hay solo medio tono?', opts: ['Do–Re y Fa–Sol', 'Mi–Fa y Si–Do', 'La–Si y Re–Mi', 'Sol–La y Do–Re'], a: 1 } },
  { id: 'l3', title: 'Sostenidos (♯) y bemoles (♭)', body: () => [
    P(B('♯ sostenido'), ' sube una nota medio tono. ', B('♭ bemol'), ' la baja medio tono. Las teclas negras tienen dos nombres: Do♯ = Re♭ (se llaman "enarmónicas").'),
    noteDots([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]),
    P('En total hay ', B('12 notas distintas'), ' antes de que se repitan. Todo en la música occidental sale de estas 12.'),
    playBtn('Las 12 notas (escala cromática)', () => melody([60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72], { step: 0.25 })),
    h('div.tip', '¿Cuándo se dice ♯ y cuándo ♭? Depende de la tonalidad: en Sol mayor se escribe Fa♯; en Fa mayor, Si♭. La Rueda te lo muestra automáticamente.'),
  ], quiz: { q: 'Do♯ es la misma tecla que…', opts: ['Re♭', 'Si♯', 'Re♯', 'Do♭'], a: 0 } },
  { id: 'l4', title: 'La escala mayor (la fórmula mágica)', body: () => {
    const mp = miniPiano({ from: 60, to: 84 }); mp.highlight(T.scalePcs(0));
    return [
      P('Una ', B('escala'), ' es una selección ordenada de notas. La ', B('escala mayor'), ' sigue siempre esta fórmula de saltos:'),
      h('div.big-num', { style: { fontSize: '2rem', margin: '10px 0' } }, 'T – T – S – T – T – T – S'),
      P('(T = tono, S = semitono). Empezando en Do sale Do Re Mi Fa Sol La Si Do: solo teclas blancas. Si empiezas en otra nota y respetas la fórmula, obtienes la escala mayor de esa nota.'),
      mp.el,
      h('div.row', playBtn('Do mayor', () => melody([60, 62, 64, 65, 67, 69, 71, 72], { step: 0.3 })), playBtn('Sol mayor (con Fa♯)', () => melody([67, 69, 71, 72, 74, 76, 78, 79], { step: 0.3 }))),
      h('div.tip', 'Cada nota tiene un número = ', B('grado'), ': Do=1, Re=2, Mi=3… Los músicos hablan en grados porque así una canción funciona en cualquier tono.'),
    ];
  }, quiz: { q: '¿Cuál es la fórmula de la escala mayor?', opts: ['T S T T S T T', 'T T S T T T S', 'S T T T S T T', 'T T T S T T S'], a: 1 } },
  { id: 'l5', title: 'La escala menor y las relativas', body: () => [
    P('La ', B('escala menor natural'), ' tiene la fórmula ', B('T – S – T – T – S – T – T'), '. Su tercera nota está medio tono más baja que en la mayor: por eso suena triste.'),
    h('div.row', playBtn('La menor', () => melody([57, 59, 60, 62, 64, 65, 67, 69], { step: 0.3 })), playBtn('Do mayor', () => melody([60, 62, 64, 65, 67, 69, 71, 72], { step: 0.3 }))),
    P('¡Do mayor y La menor tienen exactamente las mismas notas! Son ', B('relativas'), '. Toda escala mayor tiene su relativa menor empezando en su 6º grado (3 semitonos abajo).'),
    h('table.t', h('tbody', [['Do', 'La m'], ['Sol', 'Mi m'], ['Re', 'Si m'], ['La', 'Fa♯ m'], ['Fa', 'Re m']].map(([a, b]) => h('tr', h('td', a + ' mayor'), h('td', '↔'), h('td', b + 'enor'))))),
    P('Variantes: ', B('menor armónica'), ' (sube el 7º grado, sonido "árabe/español") y ', B('menor melódica'), '.'),
    playBtn('Menor armónica de La', () => melody([57, 59, 60, 62, 64, 65, 68, 69], { step: 0.3 })),
  ], quiz: { q: '¿Cuál es la relativa menor de Sol mayor?', opts: ['La menor', 'Mi menor', 'Re menor', 'Si menor'], a: 1 } },
  { id: 'l6', title: 'Intervalos', body: () => [
    P('Un ', B('intervalo'), ' es la distancia entre dos notas, medida en semitonos. Los nombres vienen de contar las notas de la escala:'),
    h('table.t', h('tbody', T.INTERVALS.map((i) => h('tr', h('td', h('button.btn', { on: { click: () => { audio(); melody([60, 60 + i.st], { step: 0.55 }); } } }, '▶')), h('td', B(i.short)), h('td', i.name), h('td.muted', `${i.st} semitonos`))))),
    h('div.tip', 'Las terceras son las más importantes: 3ª mayor (4 semitonos) = alegre; 3ª menor (3) = triste. La 5ª justa (7) es el intervalo más estable: los "power chords" del rock.'),
  ], quiz: { q: '¿Cuántos semitonos tiene una quinta justa?', opts: ['5', '6', '7', '8'], a: 2 } },
  { id: 'l7', title: 'Acordes: mayor, menor y más', body: () => [
    P('Un ', B('acorde'), ' son 3 o más notas a la vez. La ', B('tríada'), ' básica se forma con las notas 1, 3 y 5 de una escala (saltando una nota).'),
    h('table.t', h('tbody',
      h('tr', h('td', B('Mayor')), h('td', 'Raíz + 4 + 3 semitonos'), h('td', 'Do–Mi–Sol'), h('td', playBtn('', () => playChord([60, 64, 67])))),
      h('tr', h('td', B('Menor')), h('td', 'Raíz + 3 + 4'), h('td', 'Do–Mi♭–Sol'), h('td', playBtn('', () => playChord([60, 63, 67])))),
      h('tr', h('td', B('Disminuido')), h('td', 'Raíz + 3 + 3'), h('td', 'Do–Mi♭–Sol♭'), h('td', playBtn('', () => playChord([60, 63, 66])))),
      h('tr', h('td', B('Aumentado')), h('td', 'Raíz + 4 + 4'), h('td', 'Do–Mi–Sol♯'), h('td', playBtn('', () => playChord([60, 64, 68])))),
      h('tr', h('td', B('Séptima (7)')), h('td', 'Mayor + 7ª menor'), h('td', 'Do–Mi–Sol–Si♭'), h('td', playBtn('', () => playChord([60, 64, 67, 70])))),
      h('tr', h('td', B('Maj7')), h('td', 'Mayor + 7ª mayor'), h('td', 'Do–Mi–Sol–Si'), h('td', playBtn('', () => playChord([60, 64, 67, 71])))))),
    P('Cómo se escriben: ', B('C'), ' = Do mayor · ', B('Cm'), ' = Do menor · ', B('C7'), ' = Do séptima · ', B('Cmaj7'), ' · ', B('Cdim'), ' o C° · ', B('Csus4'), ' · ', B('C/E'), ' = Do con Mi en el bajo.'),
    h('div.tip', '¿Por qué una canción es "menor"? Porque su acorde principal (el de "casa") es un acorde menor. Ve a la Rueda → "¿Por qué dicen que una canción es menor?" para oírlo.'),
  ], quiz: { q: '"Am" significa…', opts: ['La mayor', 'La menor', 'La séptima', 'La aumentado'], a: 1 } },
  { id: 'l8', title: 'Tonalidad y armadura', body: () => [
    P('La ', B('tonalidad'), ' es la "casa" de una canción: su nota principal (tónica) + si es mayor o menor. "Esta canción está en Sol mayor" = gira alrededor de Sol y usa la escala de Sol mayor.'),
    P('La ', B('armadura'), ' son los ♯ o ♭ que tiene esa escala, escritos al inicio del pentagrama. Orden de los sostenidos: ', B('Fa Do Sol Re La Mi Si'), '. Los bemoles al revés: ', B('Si Mi La Re Sol Do Fa'), '.'),
    h('table.t', h('tbody', [[0, 'major'], [7, 'major'], [2, 'major'], [9, 'major'], [4, 'major'], [5, 'major'], [10, 'major'], [3, 'major']].map(([t, m]) => {
      const s = T.keySignature(t, m);
      return h('tr', h('td', B(T.keyName(t, m, 'latin'))), h('td', s.count ? `${s.count} ${s.type === 'sharp' ? '♯' : '♭'}: ${s.notes.map(chordLabel).join(' ')}` : 'ninguna'));
    }))),
    h('div.tip', 'Regla rápida: en tonalidades con ♯, el último sostenido es la nota justo debajo de la tónica (Fa♯ → Sol mayor). Con ♭, el penúltimo bemol es la tónica (Si♭ Mi♭ → Si♭ mayor).'),
  ], quiz: { q: '¿Cuántos sostenidos tiene Re mayor?', opts: ['1', '2', '3', '0'], a: 1 } },
  { id: 'l9', title: 'Grados y números romanos', body: () => [
    P('A cada acorde de una tonalidad se le da un número romano según su grado. ', B('MAYÚSCULA = acorde mayor'), ', minúscula = menor, ° = disminuido.'),
    h('table.t', h('thead', h('tr', ...['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'].map((x) => h('th', x)))),
      h('tbody', h('tr', ...T.diatonicChords(0).map((c) => h('td', h('button.btn', { on: { click: () => { audio(); playChord(T.voiceChord(c.root, c.quality, 48)); } } }, chordLabel(c.name))))),
        h('tr', ...T.diatonicChords(7).map((c) => h('td', h('button.btn', { on: { click: () => { audio(); playChord(T.voiceChord(c.root, c.quality, 48)); } } }, chordLabel(c.name))))))),
    P(B('Funciones: '), 'I = tónica (reposo, casa). IV = subdominante (se aleja). V = dominante (tensión que pide volver a I). vi = el "lado triste" de la tonalidad.'),
    h('div.row', playBtn('V → I (resolución)', () => { const t0 = now(); playChord([43, 59, 62, 65], { when: t0, dur: 1 }); playChord([48, 60, 64, 67], { when: t0 + 1.1, dur: 1.6 }); }),
      playBtn('I – IV – V – I', () => { const t0 = now(); [[48, 60, 64, 67], [41, 60, 65, 69], [43, 59, 62, 67], [48, 60, 64, 67]].forEach((c, i) => playChord(c, { when: t0 + i * 0.9, dur: 0.85 })); })),
  ], quiz: { q: 'En Do mayor, ¿cuál es el acorde V?', opts: ['Fa', 'Sol', 'La menor', 'Mi menor'], a: 1 } },
  { id: 'l10', title: 'El círculo de quintas', body: () => [
    P('Si ordenas las 12 tonalidades saltando de quinta en quinta (Do → Sol → Re → La…) obtienes un círculo. Cada paso a la derecha añade un ♯; a la izquierda, un ♭.'),
    P('Para qué sirve: 1) saber la armadura de cualquier tonalidad, 2) ver los acordes de una canción (I, IV y V son vecinos), 3) ver las relativas menores (anillo interior), 4) transportar y modular a tonalidades cercanas.'),
    h('a.btn.primary', { href: '#/rueda' }, '🎡 Abrir la Rueda interactiva'),
  ], quiz: { q: 'A la derecha de Do en el círculo está…', opts: ['Fa', 'Sol', 'Re', 'La'], a: 1 } },
  { id: 'l11', title: 'Progresiones de acordes', body: () => [
    P('Una progresión es una secuencia de acordes que se repite. Si aprendes estas 4, reconocerás la mayoría de canciones populares:'),
    h('ul', T.PROGRESSIONS.slice(0, 5).map((p) => h('li', B(p.roman), ' — ', p.name, '. ', h('span.muted', p.tip)))),
    h('div.tip', 'Ejercicio: en la Rueda, elige Sol mayor y toca la progresión pop. Luego cambia a Re mayor: ¡suena igual pero más agudo! Eso es transportar.'),
  ], quiz: { q: 'La progresión "pop universal" es…', opts: ['I–IV–V', 'I–V–vi–IV', 'ii–V–I', 'vi–IV–I–V'], a: 1 } },
  { id: 'l12', title: 'Transportar y usar cejilla', body: () => [
    P(B('Transportar'), ' = mover una canción completa a otro tono, subiendo o bajando todos los acordes la misma cantidad de semitonos. Se hace para que la canción quede cómoda para la voz.'),
    P('Ejemplo +2 semitonos: Do → Re, Sol → La, Lam → Sim, Fa → Sol.'),
    P('Con la ', B('cejilla (capo)'), ' en la guitarra transportas sin pensar: capo en traste 2 + formas de Do = suena en Re.'),
    h('a.btn.primary', { href: '#/rueda' }, '🔁 Usar el transportador'),
  ], quiz: { q: 'Si subo "Am" 3 semitonos, queda…', opts: ['Bm', 'Cm', 'Dm', 'C#m'], a: 1 } },
  { id: 'l13', title: 'Ritmo, pulso y compás', body: () => [
    P(B('Pulso'), ': el latido constante de la música (lo que marcas con el pie). ', B('Tempo'), ': velocidad del pulso en bpm. ', B('Compás'), ': grupos de pulsos (2/4, 3/4, 4/4, 6/8).'),
    P(B('Figuras'), ': redonda (4 tiempos), blanca (2), negra (1), corchea (½), semicorchea (¼).'),
    playBtn('Pulso de 4/4 a 90 bpm', () => { const t0 = now() + 0.05; for (let i = 0; i < 8; i++) click({ when: t0 + i * (60 / 90), accent: i % 4 === 0 }); }),
    h('a.btn', { href: '#/ritmo' }, '🥁 Ir a la sección Ritmo'),
  ], quiz: { q: '¿Cuántos tiempos dura una blanca?', opts: ['1', '2', '4', '½'], a: 1 } },
  { id: 'l14', title: 'Leer partitura (lo básico)', body: () => [
    P('El ', B('pentagrama'), ' tiene 5 líneas. Con la ', B('clave de Sol'), ' (la del violín y la mano derecha del piano), la 2ª línea es Sol. Cuanto más arriba, más aguda.'),
    staff([60, 62, 64, 65, 67, 69, 71, 72].map((m) => ({ midi: m }))),
    P('Truco: notas en las LÍNEAS (de abajo arriba): ', B('Mi Sol Si Re Fa'), '. Notas en los ESPACIOS: ', B('Fa La Do Mi'), '.'),
    playBtn('Escuchar lo escrito', () => melody([60, 62, 64, 65, 67, 69, 71, 72], { step: 0.35 })),
    h('div.tip', 'Para guitarra se usa mucho la tablatura (TAB): 6 líneas = 6 cuerdas, y números = trastes. No necesitas leer partitura para empezar, pero te abre muchas puertas en el piano.'),
  ], quiz: { q: 'En clave de Sol, la segunda línea (de abajo hacia arriba) es…', opts: ['Mi', 'Sol', 'Si', 'Fa'], a: 1 } },
  { id: 'l15', title: 'Modos y escalas para improvisar', body: () => [
    P('Los ', B('modos'), ' son escalas que salen de tocar la escala mayor empezando en otra nota. Cada uno tiene un color:'),
    h('table.t', h('tbody', ['major', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'minor', 'locrian'].map((k) => h('tr',
      h('td', h('button.btn', { on: { click: () => { audio(); melody([...T.SCALES[k].steps, 12].map((s) => 60 + s), { step: 0.26 }); } } }, '▶')),
      h('td', B(T.SCALES[k].name)), h('td.muted', T.SCALES[k].formula), h('td', T.SCALES[k].mood))))),
    P('Para improvisar, empieza con la ', B('pentatónica menor'), ' (5 notas, imposible que suene mal sobre la tonalidad correcta) y luego la ', B('escala de blues'), '.'),
    h('div.row', playBtn('Pentatónica menor de La', () => melody([57, 60, 62, 64, 67, 69], { step: 0.3 })), playBtn('Blues de La', () => melody([57, 60, 62, 63, 64, 67, 69], { step: 0.3 }))),
  ], quiz: { q: '¿Cuántas notas tiene una escala pentatónica?', opts: ['4', '5', '6', '7'], a: 1 } },
];

const GLOSSARY = [
  ['Afinación', 'Que las notas estén en su frecuencia correcta (La4 = 440 Hz).'], ['Arpegio', 'Tocar las notas de un acorde una tras otra.'],
  ['Armadura', 'Sostenidos o bemoles fijos de una tonalidad.'], ['Bpm', 'Pulsos por minuto: la velocidad.'], ['Cejilla / capo', 'Pisar todas las cuerdas con un dedo o una pinza.'],
  ['Cadencia', 'Final de frase con acordes (V–I es la más fuerte).'], ['Dinámica', 'Volumen: piano (p) suave, forte (f) fuerte.'], ['Dominante', 'Grado V; crea tensión.'],
  ['Escala', 'Serie ordenada de notas.'], ['Falsete', 'Registro agudo y aireado de la voz.'], ['Grado', 'Número de una nota dentro de la escala.'],
  ['Legato / staccato', 'Ligado / cortado.'], ['Modulación', 'Cambiar de tonalidad dentro de una canción.'], ['Octava', 'Misma nota, el doble de frecuencia.'],
  ['Rasgueo', 'Tocar varias cuerdas a la vez con la mano derecha.'], ['Relativa', 'Tonalidad mayor y menor con las mismas notas.'],
  ['Síncopa', 'Acento fuera del pulso.'], ['Subdominante', 'Grado IV.'], ['Tesitura', 'Zona donde tu voz suena cómoda.'], ['Tónica', 'Nota "casa" (grado I).'],
  ['Transportar', 'Mover una canción a otro tono.'], ['Tríada', 'Acorde de 3 notas.'],
];

export function mount(root) {
  let cur = 0;
  const nav = h('nav.lesson-nav', { 'aria-label': 'Lecciones' });
  const content = h('article.lesson.panel');
  function paintNav() {
    const done = get().lessons;
    nav.replaceChildren(...LESSONS.map((l, i) => h('button' + (i === cur ? '.active' : '') + (done[l.id] ? '.done' : ''), { on: { click: () => show(i) }, 'aria-current': i === cur ? 'true' : null },
      h('span.n', done[l.id] ? '✓' : i + 1), l.title)),
    h('button' + (cur === -1 ? '.active' : ''), { on: { click: () => show(-1) } }, h('span.n', 'Aa'), 'Glosario'));
  }
  function show(i) {
    cur = i; paintNav();
    if (i === -1) {
      content.replaceChildren(h('h2', 'Glosario'), h('table.t', h('tbody', GLOSSARY.map(([a, b]) => h('tr', h('th', a), h('td', b))))));
      return;
    }
    const l = LESSONS[i];
    const fb = h('p');
    const quiz = h('div.quiz.card', h('h3', '✏ Comprueba'), h('p', l.quiz.q),
      h('div.row', l.quiz.opts.map((o, j) => h('button.btn', { on: { click: (e) => {
        const ok = j === l.quiz.a; e.currentTarget.classList.add(ok ? 'ok' : 'bad');
        fb.textContent = ok ? '¡Correcto! Lección completada ✓' : 'No exactamente; repasa la lección e inténtalo otra vez.';
        if (ok) { update((s) => { s.lessons[l.id] = true; }); paintNav(); }
      } } }, o))), fb);
    content.replaceChildren(h('div.muted.small', `Lección ${i + 1} de ${LESSONS.length}`), h('h2', l.title), ...l.body(), quiz,
      h('div.row', { style: { marginTop: '16px' } },
        i > 0 ? h('button.btn', { on: { click: () => show(i - 1) } }, '◀ Anterior') : null, h('span.spacer'),
        i < LESSONS.length - 1 ? h('button.btn.primary', { on: { click: () => show(i + 1) } }, 'Siguiente ▶') : null));
    content.scrollIntoView({ block: 'nearest' });
  }
  root.append(h('h1', 'Teoría musical, fácil'), h('p.lead', '15 lecciones cortas. Cada una tiene sonido: no la leas en silencio, ¡escúchala! Al final, una pregunta para marcarla como completada.'),
    h('div.lesson-layout', nav, content));
  show(0);
  void pluck;
}
