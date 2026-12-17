// Guitarra acústica: mástil interactivo, acordes, escalas, rasgueos con sonido y trucos.
import { h, svg, nn, chordLabel, tabs, toast, setLabel } from '../core/ui.js';
import * as T from '../core/theory.js';
import { audio, pluck, strum, chuck, click, Scheduler, at, now } from '../core/audio.js';
import { tunerWidget } from './tuner.js';
import { glide } from './components.js';

export const TUNING = [40, 45, 50, 55, 59, 64]; // Mi2 La2 Re3 Sol3 Si3 Mi4 (6ª → 1ª)
const STRING_NAMES = ['6ª Mi', '5ª La', '4ª Re', '3ª Sol', '2ª Si', '1ª Mi'];

// frets: de 6ª a 1ª (-1 = no tocar). fingers: 0 = al aire. barre: traste de cejilla.
export const CHORD_SHAPES = {
  C: { frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0], level: 1 },
  G: { frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3], level: 1 },
  D: { frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2], level: 1 },
  A: { frets: [-1, 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0], level: 1 },
  E: { frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0], level: 1 },
  Am: { frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0], level: 1 },
  Em: { frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0], level: 1 },
  Dm: { frets: [-1, -1, 0, 2, 3, 1], fingers: [0, 0, 0, 2, 3, 1], level: 1 },
  E7: { frets: [0, 2, 0, 1, 0, 0], fingers: [0, 2, 0, 1, 0, 0], level: 2 },
  A7: { frets: [-1, 0, 2, 0, 2, 0], fingers: [0, 0, 2, 0, 3, 0], level: 2 },
  D7: { frets: [-1, -1, 0, 2, 1, 2], fingers: [0, 0, 0, 2, 1, 3], level: 2 },
  G7: { frets: [3, 2, 0, 0, 0, 1], fingers: [3, 2, 0, 0, 0, 1], level: 2 },
  C7: { frets: [-1, 3, 2, 3, 1, 0], fingers: [0, 3, 2, 4, 1, 0], level: 2 },
  B7: { frets: [-1, 2, 1, 2, 0, 2], fingers: [0, 2, 1, 3, 0, 4], level: 2 },
  Cmaj7: { frets: [-1, 3, 2, 0, 0, 0], fingers: [0, 3, 2, 0, 0, 0], level: 2 },
  Fmaj7: { frets: [-1, -1, 3, 2, 1, 0], fingers: [0, 0, 3, 2, 1, 0], level: 2 },
  Am7: { frets: [-1, 0, 2, 0, 1, 0], fingers: [0, 0, 2, 0, 1, 0], level: 2 },
  Em7: { frets: [0, 2, 0, 0, 0, 0], fingers: [0, 2, 0, 0, 0, 0], level: 2 },
  Dm7: { frets: [-1, -1, 0, 2, 1, 1], fingers: [0, 0, 0, 2, 1, 1], level: 2 },
  Asus2: { frets: [-1, 0, 2, 2, 0, 0], fingers: [0, 0, 1, 2, 0, 0], level: 2 },
  Asus4: { frets: [-1, 0, 2, 2, 3, 0], fingers: [0, 0, 1, 2, 3, 0], level: 2 },
  Dsus2: { frets: [-1, -1, 0, 2, 3, 0], fingers: [0, 0, 0, 1, 3, 0], level: 2 },
  Dsus4: { frets: [-1, -1, 0, 2, 3, 3], fingers: [0, 0, 0, 1, 2, 3], level: 2 },
  Esus4: { frets: [0, 2, 2, 2, 0, 0], fingers: [0, 2, 3, 4, 0, 0], level: 2 },
  Fmini: { frets: [-1, -1, 3, 2, 1, 1], fingers: [0, 0, 3, 2, 1, 1], level: 2, label: 'F (fácil)' },
  F: { frets: [1, 3, 3, 2, 1, 1], fingers: [1, 3, 4, 2, 1, 1], barre: 1, level: 3 },
  Bm: { frets: [-1, 2, 4, 4, 3, 2], fingers: [0, 1, 3, 4, 2, 1], barre: 2, level: 3 },
  'F#m': { frets: [2, 4, 4, 2, 2, 2], fingers: [1, 3, 4, 1, 1, 1], barre: 2, level: 3 },
  Bb: { frets: [-1, 1, 3, 3, 3, 1], fingers: [0, 1, 2, 3, 4, 1], barre: 1, level: 3 },
  B: { frets: [-1, 2, 4, 4, 4, 2], fingers: [0, 1, 2, 3, 4, 1], barre: 2, level: 3 },
  Cm: { frets: [-1, 3, 5, 5, 4, 3], fingers: [0, 1, 3, 4, 2, 1], barre: 3, level: 3 },
  Gm: { frets: [3, 5, 5, 3, 3, 3], fingers: [1, 3, 4, 1, 1, 1], barre: 3, level: 3 },
  'C#m': { frets: [-1, 4, 6, 6, 5, 4], fingers: [0, 1, 3, 4, 2, 1], barre: 4, level: 3 },
};

// Formas móviles con cejilla (relativas a la raíz)
const MOVABLE = {
  E: { string: 0, shapes: { '': [0, 2, 2, 1, 0, 0], m: [0, 2, 2, 0, 0, 0], 7: [0, 2, 0, 1, 0, 0], m7: [0, 2, 0, 0, 0, 0], maj7: [0, -9, 1, 1, 0, -9], sus4: [0, 2, 2, 2, 0, 0], 5: [0, 2, 2, -9, -9, -9] } },
  A: { string: 1, shapes: { '': [-9, 0, 2, 2, 2, 0], m: [-9, 0, 2, 2, 1, 0], 7: [-9, 0, 2, 0, 2, 0], m7: [-9, 0, 2, 0, 1, 0], maj7: [-9, 0, 2, 1, 2, 0], sus4: [-9, 0, 2, 2, 3, 0], sus2: [-9, 0, 2, 2, 0, 0], 5: [-9, 0, 2, 2, -9, -9] } },
};
export function movableShape(root, sym, shapeName) {
  const m = MOVABLE[shapeName]; const rel = m.shapes[sym]; if (!rel) return null;
  let fret = T.mod(root - TUNING[m.string]);
  if (fret === 0) fret = 12;
  const frets = rel.map((r) => (r === -9 ? -1 : r + fret));
  return { frets, fingers: frets.map((f) => (f < 0 ? 0 : f === fret ? 1 : 0)), barre: fret, movable: shapeName };
}
export function shapeMidis(shape) { return shape.frets.map((f, s) => (f < 0 ? null : TUNING[s] + f)).filter((x) => x != null); }

/** Busca una forma para un nombre de acorde (abierta o con cejilla). */
export function findShape(name) {
  if (CHORD_SHAPES[name]) return CHORD_SHAPES[name];
  const c = T.parseChord(name); if (!c) return null;
  const sym = c.suffix;
  const a = movableShape(c.root, sym, 'E'), b = movableShape(c.root, sym, 'A');
  if (!a && !b) return null;
  if (!a) return b; if (!b) return a;
  return a.barre <= b.barre ? a : b;
}

// ---------- Diagrama de acorde ----------
export function chordDiagram(shape, name) {
  const played = shape.frets.filter((f) => f > 0);
  const minF = played.length ? Math.min(...played) : 1;
  const maxF = played.length ? Math.max(...played) : 1;
  const start = maxF <= 4 ? 1 : minF;
  const W = 120, H = 150, x0 = 18, y0 = 30, sw = 17, fh = 22;
  const g = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Diagrama de ${name}` });
  g.append(svg('rect', { x: x0, y: y0, width: sw * 5, height: fh * 5, fill: '#2a1d12', rx: 3 }));
  for (let i = 0; i < 6; i++) g.append(svg('line', { x1: x0 + i * sw, y1: y0, x2: x0 + i * sw, y2: y0 + fh * 5, stroke: '#d8c9a8', 'stroke-width': 1 + (5 - i) * 0.25 }));
  for (let f = 0; f <= 5; f++) g.append(svg('line', { x1: x0, y1: y0 + f * fh, x2: x0 + sw * 5, y2: y0 + f * fh, stroke: f === 0 && start === 1 ? '#f5ecd9' : '#8b8b8b', 'stroke-width': f === 0 && start === 1 ? 5 : 1.5 }));
  if (start > 1) g.append(svg('text', { x: x0 + sw * 5 + 5, y: y0 + fh * 0.7, 'font-size': 12, fill: 'var(--accent)', 'font-weight': 700 }, start + 'ª'));
  if (shape.barre) {
    const strs = shape.frets.map((f, i) => (f === shape.barre ? i : null)).filter((x) => x != null);
    if (strs.length > 1) g.append(svg('rect', { x: x0 + strs[0] * sw - 7, y: y0 + (shape.barre - start + 0.5) * fh - 7, width: (strs[strs.length - 1] - strs[0]) * sw + 14, height: 14, rx: 7, fill: 'var(--accent)' }));
  }
  shape.frets.forEach((f, i) => {
    const x = x0 + i * sw;
    if (f < 0) g.append(svg('text', { x, y: y0 - 9, 'text-anchor': 'middle', 'font-size': 13, fill: 'var(--bad)', 'font-weight': 700 }, '×'));
    else if (f === 0) g.append(svg('circle', { cx: x, cy: y0 - 13, r: 5, fill: 'none', stroke: 'var(--ok)', 'stroke-width': 2 }));
    else {
      const y = y0 + (f - start + 0.5) * fh;
      const pc = T.mod(TUNING[i] + f);
      g.append(svg('circle', { cx: x, cy: y, r: 8, fill: T.noteColor(pc), stroke: '#111', 'stroke-width': 1 }));
      if (shape.fingers?.[i]) g.append(svg('text', { x, y: y + 4, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 800, fill: '#111' }, shape.fingers[i]));
    }
  });
  return g;
}

// ---------- Rasgueos ----------
// D=abajo U=arriba d=abajo suave X=chasquido/apagado C=acorde corto B=bajo b=bajo alterno 3/2/1=cuerda aguda (arpegio) -=silencio
export const PATTERNS = [
  { id: 'basic', name: '1. Cuatro abajos', sig: '4/4', per: 2, steps: 'D-D-D-D-', lvl: 1, desc: 'Un rasgueo hacia abajo en cada tiempo. Tu primer objetivo: cambiar de acorde sin detener la mano.' },
  { id: 'eighths', name: '2. Abajo-arriba (corcheas)', sig: '4/4', per: 2, steps: 'DUDUDUDU', lvl: 1, desc: 'La mano se mueve como un péndulo SIEMPRE: abajo en el número, arriba en el "y".' },
  { id: 'pop', name: '3. El rasgueo pop/balada', sig: '4/4', per: 2, steps: 'D-DU-UDU', lvl: 1, desc: '"Abajo, abajo-arriba, arriba-abajo-arriba". El más usado del pop, rock acústico y baladas. La mano sigue moviéndose en los huecos, pero sin tocar.' },
  { id: 'percussive', name: '4. Pop con chasquido', sig: '4/4', per: 2, steps: 'D-XU-UXU', lvl: 2, desc: 'Igual al anterior pero en los tiempos 2 y 4 apagas las cuerdas con la palma (chasquido). Suena como si tuvieras batería.' },
  { id: 'rock', name: '5. Rock con bajo', sig: '4/4', per: 2, steps: 'B-DUb-DU', lvl: 2, desc: 'Tocas la nota grave del acorde y luego rasgueas. Da un sonido más "producido".' },
  { id: 'reggae', name: '6. Reggae / ska', sig: '4/4', per: 2, steps: '--C---C-', lvl: 2, desc: 'Acordes cortos y secos en los tiempos 2 y 4 (contratiempo). Suelta la presión de la mano izquierda justo después para cortar el sonido.' },
  { id: 'cumbia', name: '7. Cumbia (guitarra acompañante)', sig: '4/4', per: 2, steps: 'B-XUb-XU', lvl: 2, desc: 'Bajo en 1 y 3, chasquido en 2 y 4 con arriba en los "y". Base simplificada para acompañar cumbia.' },
  { id: 'vals', name: '8. Vals / ranchera (3/4)', sig: '3/4', per: 2, steps: 'B-D-D-', lvl: 2, desc: '"Bajo – rasgueo – rasgueo" (UN-dos-tres). Base de valses, rancheras y muchos pasillos.' },
  { id: 'ranchera', name: '9. Ranchera / pasillo con adorno', sig: '3/4', per: 2, steps: 'B-DUDU', lvl: 3, desc: 'Bajo y luego abajo-arriba-abajo-arriba. Versión más movida del 3/4.' },
  { id: 'six8', name: '10. Balada en 6/8', sig: '6/8', per: 3, steps: 'D-DUDU', lvl: 2, desc: 'Se cuenta 1-2-3-4-5-6 con acento en 1 y 4. Muy común en baladas románticas y folk.' },
  { id: 'arp', name: '11. Arpegio p-i-m-a (bolero/balada)', sig: '4/4', per: 2, steps: 'B321b321', lvl: 2, desc: 'Pulgar (p) toca el bajo, luego índice (3ª cuerda), medio (2ª) y anular (1ª). Bonito para canciones lentas y boleros.' },
  { id: 'arp68', name: '12. Arpegio en 6/8', sig: '6/8', per: 3, steps: 'B32123', lvl: 2, desc: 'Pulgar y luego sube y baja por las cuerdas agudas. Clásico de baladas.' },
  { id: 'country', name: '13. Bajo alterno (boom-chick)', sig: '4/4', per: 2, steps: 'B-D-b-D-', lvl: 2, desc: 'Bajo de la raíz, rasgueo, bajo de la quinta, rasgueo. Country, folk y música llanera simplificada.' },
  { id: 'travis', name: '14. Travis picking', sig: '4/4', per: 2, steps: 'B2b1B2b1', lvl: 3, desc: 'El pulgar alterna bajos sin parar mientras los dedos pican cuerdas agudas. Folk, fingerstyle.' },
  { id: 'vallenato', name: '15. Paseo vallenato (simplificado)', sig: '4/4', per: 2, steps: 'B-DUb-DU', lvl: 3, desc: 'Bajo marcado y rasgueos en contratiempo. Aproximación básica para acompañar; el estilo real tiene variaciones.' },
  { id: 'funk', name: '16. Funk en semicorcheas', sig: '4/4', per: 4, steps: 'D-XU-UXUD-XU-UXU', lvl: 3, desc: 'La mano se mueve en semicorcheas (1 e y a). Muy rítmico; empieza muy lento.' },
];

const PROGS = [
  { name: 'Sol – Re – Mim – Do (pop)', chords: ['G', 'D', 'Em', 'C'] },
  { name: 'Do – Sol – Lam – Fa', chords: ['C', 'G', 'Am', 'Fmini'] },
  { name: 'Lam – Rem – Mi – Lam (menor)', chords: ['Am', 'Dm', 'E', 'Am'] },
  { name: 'Re – La – Sim – Sol', chords: ['D', 'A', 'Bm', 'G'] },
  { name: 'Mim – Do – Sol – Re', chords: ['Em', 'C', 'G', 'D'] },
  { name: 'Mi – La – Si7 – Mi (blues/rock)', chords: ['E', 'A', 'B7', 'E'] },
  { name: 'Solo Sol mayor (práctica)', chords: ['G', 'G', 'G', 'G'] },
];

export function mount(root) {
  const cleanups = [];
  root.append(h('h1', 'Guitarra acústica'), h('p.lead', 'Todo lo que necesitas para tu guitarra: el mástil con el nombre de cada nota, acordes con diagrama y sonido, escalas, los rasgueos más usados (con metrónomo) y los trucos que usan los guitarristas.'));
  const body = h('div');
  const sections = [
    { label: '🎸 Mástil y escalas', render: fretboardSection },
    { label: '✋ Acordes', render: chordsSection },
    { label: '↕ Rasgueos y ritmos', render: strumSection },
    { label: '🎯 Afinar', render: tuneSection },
    { label: '💡 Trucos y ruta', render: tipsSection },
  ];
  let unmountSection = null;
  const tb = tabs(sections, (it) => { unmountSection?.(); unmountSection = null; body.replaceChildren(it.render((f) => { unmountSection = f; })); });
  root.append(tb.el, body);
  body.append(sections[0].render((f) => { unmountSection = f; }));
  cleanups.push(() => unmountSection?.());
  return { unmount() { cleanups.forEach((f) => f()); } };
}

// ---------- Mástil ----------
function fretboardSection() {
  const FRETS = 15;
  let mode = 'scale', rootPc = 9, scale = 'pentaMinor', chordSym = '', zone = null;
  const wrap = h('div.fretboard');
  glide(wrap, (spot) => spot.__play?.());
  const info = h('p.small.muted');
  const rootSel = h('select', { 'aria-label': 'Tónica' }, Array.from({ length: 12 }, (_, i) => h('option', { value: i, selected: i === rootPc }, nn(i, { both: true }))));
  const modeSel = h('select', { 'aria-label': 'Qué mostrar' },
    h('option', { value: 'all' }, 'Todas las notas'), h('option', { value: 'scale', selected: true }, 'Una escala'), h('option', { value: 'chord' }, 'Notas de un acorde'), h('option', { value: 'naturals' }, 'Solo notas naturales (sin ♯/♭)'));
  const scaleSel = h('select', { 'aria-label': 'Escala' }, Object.entries(T.SCALES).map(([k, s]) => h('option', { value: k, selected: k === scale }, s.name)));
  const chordSel = h('select', { 'aria-label': 'Acorde' }, Object.entries(T.CHORDS).map(([k, c]) => h('option', { value: k }, c.name)));
  const zoneOut = h('span.pill', 'Todo el mástil');
  [rootSel, modeSel, scaleSel, chordSel].forEach((s) => s.addEventListener('change', () => {
    rootPc = Number(rootSel.value); mode = modeSel.value; scale = scaleSel.value; chordSym = chordSel.value; draw();
  }));
  const moveZone = (d) => {
    if (zone == null) zone = 0; else zone = Math.max(0, Math.min(FRETS - 4, zone + d));
    zoneOut.textContent = `Trastes ${zone}–${zone + 4}`; draw();
  };

  function draw() {
    scaleSel.style.display = mode === 'scale' ? '' : 'none';
    chordSel.style.display = mode === 'chord' ? '' : 'none';
    const pcs = mode === 'scale' ? T.scalePcs(rootPc, scale) : mode === 'chord' ? T.CHORDS[chordSym].st.map((s) => T.mod(rootPc + s)) : mode === 'naturals' ? [0, 2, 4, 5, 7, 9, 11] : [...Array(12).keys()];
    const flats = T.keyUsesFlats(rootPc, scale.includes('inor') || scale === 'blues' ? 'minor' : 'major');
    const W = 1000, H = 230, left = 46, top = 22, fw = (W - left - 10) / (FRETS + 0.3), sh = 36;
    const g = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Mástil de guitarra interactivo' });
    g.append(svg('defs', {}, svg('linearGradient', { id: 'wood', x1: 0, y1: 0, x2: 0, y2: 1 },
      svg('stop', { offset: 0, 'stop-color': '#4a2f1b' }), svg('stop', { offset: 1, 'stop-color': '#2b1a0e' }))));
    g.append(svg('rect', { x: left, y: top - 8, width: W - left - 10, height: sh * 5 + 16, fill: 'url(#wood)', rx: 4 }));
    if (zone != null) g.append(svg('rect', { x: left + Math.max(0, zone - 0.5) * fw, y: top - 12, width: fw * (zone === 0 ? 4.5 : 5), height: sh * 5 + 24, fill: 'rgba(255,196,107,.12)', stroke: 'var(--accent)', rx: 8 }));
    [3, 5, 7, 9, 15].forEach((f) => g.append(svg('circle', { cx: left + (f - 0.5) * fw, cy: top + sh * 2.5, r: 7, fill: '#d8c9a8', opacity: 0.5 })));
    [12].forEach((f) => { g.append(svg('circle', { cx: left + (f - 0.5) * fw, cy: top + sh * 1.5, r: 7, fill: '#d8c9a8', opacity: 0.5 }), svg('circle', { cx: left + (f - 0.5) * fw, cy: top + sh * 3.5, r: 7, fill: '#d8c9a8', opacity: 0.5 })); });
    g.append(svg('rect', { x: left - 6, y: top - 8, width: 7, height: sh * 5 + 16, fill: '#f5ecd9' }));
    for (let f = 1; f <= FRETS; f++) {
      g.append(svg('line', { x1: left + f * fw, y1: top - 8, x2: left + f * fw, y2: top + sh * 5 + 8, stroke: '#b8b8c0', 'stroke-width': 2.5 }));
      g.append(svg('text', { x: left + (f - 0.5) * fw, y: H - 6, 'text-anchor': 'middle', 'font-size': 13, fill: 'var(--ink-2)' }, f));
    }
    // cuerdas: 1ª arriba (vista del guitarrista mirando hacia abajo)
    for (let s = 0; s < 6; s++) {
      const y = top + (5 - s) * sh;
      g.append(svg('line', { x1: left, y1: y, x2: W - 10, y2: y, stroke: '#e7d9b8', 'stroke-width': 1 + (5 - s) * 0.45 }));
      g.append(svg('text', { x: 6, y: y + 4, 'font-size': 12, fill: 'var(--ink-2)' }, STRING_NAMES[s].split(' ')[0]));
    }
    for (let s = 0; s < 6; s++) {
      for (let f = 0; f <= FRETS; f++) {
        const midi = TUNING[s] + f, pc = T.mod(midi);
        const show = pcs.includes(pc) && (zone == null || (f >= zone && f <= zone + 4) || f === 0 && zone === 0);
        const cx = f === 0 ? left - 22 : left + (f - 0.5) * fw, cy = top + (5 - s) * sh;
        const spot = svg('g', { class: 'spot', tabindex: show ? 0 : -1, role: 'button', 'aria-label': `${STRING_NAMES[s]}, traste ${f}: ${nn(pc, { flats })}` });
        spot.append(svg('circle', { cx, cy, r: 15, fill: show ? T.noteColor(pc) : 'transparent', stroke: show && pc === rootPc ? '#fff' : 'none', 'stroke-width': 3, opacity: show ? 1 : 0.001 }));
        if (show) spot.append(svg('text', { x: cx, y: cy + 4.5, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 800, fill: '#111' }, mode === 'scale' && T.SCALES[scale].steps.length <= 7 ? degreeLabel(pc) : nn(pc, { flats })));
        spot.dataset.glide = `${s},${f}`;
        const play = () => { audio(); pluck(midi, { string: s }); info.textContent = `${STRING_NAMES[s]} cuerda, traste ${f}: ${nn(pc, { flats, both: true })}${Math.floor(midi / 12) - 1}`; };
        spot.__play = play;
        spot.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(); } });
        g.append(spot);
      }
    }
    function degreeLabel(pc) {
      const i = T.SCALES[scale].steps.indexOf(T.mod(pc - rootPc));
      return showDeg ? (i === 0 ? 'R' : String(i + 1)) : nn(pc, { flats });
    }
    wrap.replaceChildren(g);
  }
  let showDeg = false;
  const degBtn = h('button.btn', { 'aria-pressed': 'false', on: { click: () => { showDeg = !showDeg; degBtn.setAttribute('aria-pressed', String(showDeg)); draw(); } } }, '# Ver grados (1-7)');
  const playScale = () => {
    audio();
    const st = T.SCALES[scale].steps;
    const base = TUNING[1] + T.mod(rootPc - TUNING[1]) + (T.mod(rootPc - TUNING[1]) < 3 ? 12 : 0) - 12;
    const notes = [...st.map((s) => base + s), base + 12];
    const t0 = now();
    notes.concat([...notes].reverse().slice(1)).forEach((m, i) => pluck(m + 12 * (m < 45 ? 1 : 0), { when: t0 + i * 0.28, dur: 0.5 }));
  };
  draw();
  return h('section.panel',
    h('div.row', h('label.field', 'Tónica', rootSel), h('label.field', 'Mostrar', modeSel), h('label.field', 'Escala/acorde', h('div.row', scaleSel, chordSel)), h('span.spacer'),
      h('button.btn.primary', { on: { click: playScale } }, '▶ Escuchar escala')),
    h('div.row', { style: { margin: '10px 0' } }, h('button.btn', { on: { click: () => moveZone(-1) } }, '◀'), zoneOut, h('button.btn', { on: { click: () => moveZone(1) } }, '▶'),
      h('button.btn.ghost', { on: { click: () => { zone = null; zoneOut.textContent = 'Todo el mástil'; draw(); } } }, 'Ver todo'), degBtn),
    wrap, info,
    h('div.grid.g3', { style: { marginTop: '12px' } },
      h('div.tip', h('b', 'Pentatónica menor = la llave del solo. '), 'Elige "La" + "Pentatónica menor" y usa las flechas para ver la "caja 1" en los trastes 5–8. Con esa caja puedes improvisar sobre casi cualquier canción en La menor o Do mayor.'),
      h('div.tip', h('b', 'Memoriza el mástil: '), 'aprende primero las notas de la 6ª y la 5ª cuerda (modo "Solo notas naturales"). Son las raíces de todos los acordes con cejilla.'),
      h('div.tip', h('b', 'Octavas: '), 'una nota en la 6ª cuerda se repite 2 trastes más arriba en la 4ª cuerda. Busca este patrón de "forma" en el mástil.')));
}

// ---------- Acordes ----------
function chordsSection() {
  const out = h('div');
  const card = (name, shape, label) => {
    const b = h('button.chord-card', { 'aria-label': `Acorde ${label ?? name}. Clic para escuchar` },
      h('div.cn', chordLabel(label ?? name)), chordDiagram(shape, label ?? name), shape.movable ? h('div.small.muted', `Forma de ${shape.movable === 'E' ? 'Mi' : 'La'}, cejilla ${shape.barre}`) : null);
    b.addEventListener('click', () => { audio(); const m = shapeMidis(shape); strum(m, { vel: 0.85 }); strum(m, { when: now() + 0.55, dir: 'up', vel: 0.6 }); });
    return b;
  };
  const levels = [
    { lvl: 1, title: 'Nivel 1 · Los 8 acordes abiertos esenciales', note: 'Con estos 8 puedes tocar miles de canciones. Aprende primero Mim, Lam, Do, Sol y Re.' },
    { lvl: 2, title: 'Nivel 2 · Séptimas, suspendidos y Fa fácil', note: 'Dan color. Los "7" se usan para volver a casa (V7 → I) y en el blues.' },
    { lvl: 3, title: 'Nivel 3 · Acordes con cejilla (barra)', note: 'La cejilla con el dedo 1 aplasta todas las cuerdas. Al principio cuesta: practica 5 minutos diarios y ajusta el pulgar detrás del mástil.' },
  ];
  // Generador de cualquier acorde
  const gRoot = h('select', { 'aria-label': 'Raíz' }, Array.from({ length: 12 }, (_, i) => h('option', { value: i }, nn(i, { both: true }))));
  const gType = h('select', { 'aria-label': 'Tipo' }, ['', 'm', '7', 'm7', 'maj7', 'sus4', 'sus2', '5'].map((k) => h('option', { value: k }, T.CHORDS[k].name)));
  const gOut = h('div.chord-grid');
  const gen = () => {
    const r = Number(gRoot.value), sym = gType.value;
    const names = T.SHARP;
    const name = names[r] + sym;
    const items = [];
    if (CHORD_SHAPES[name]) items.push(card(name, CHORD_SHAPES[name]));
    ['E', 'A'].forEach((s) => { const sh = movableShape(r, sym, s); if (sh) items.push(card(name, sh)); });
    gOut.replaceChildren(...items);
  };
  gRoot.addEventListener('change', gen); gType.addEventListener('change', gen); gen();

  out.append(...levels.map((L) => h('section.panel', h('h2', L.title), h('p.muted', L.note),
    h('div.chord-grid', Object.entries(CHORD_SHAPES).filter(([, s]) => s.level === L.lvl).map(([n, s]) => card(n, s, s.label))))),
  h('section.panel', h('h2', 'Generador: cualquier acorde en cualquier traste'),
    h('p.muted', 'Las formas de Mi (raíz en la 6ª cuerda) y de La (raíz en la 5ª) se pueden mover por todo el mástil con cejilla. Así tocas los 12 acordes mayores, menores y de séptima sabiendo solo 2 formas.'),
    h('div.row', gRoot, gType), h('div', { style: { marginTop: '12px' } }, gOut)),
  h('section.panel', h('h2', 'Cómo leer un diagrama'),
    h('ul', h('li', 'Líneas verticales = cuerdas (izquierda la 6ª, la más gruesa). Horizontales = trastes.'),
      h('li', 'Números en los círculos = dedos: 1 índice, 2 medio, 3 anular, 4 meñique.'),
      h('li', h('span', { style: { color: 'var(--ok)' } }, '○'), ' = cuerda al aire (se toca sin pisar). ', h('span', { style: { color: 'var(--bad)' } }, '×'), ' = no se toca.'),
      h('li', 'Barra amarilla = cejilla. "3ª" al lado = el diagrama empieza en el traste 3.'))));
  return out;
}

// ---------- Rasgueos ----------
function strumSection(setUnmount) {
  let pat = PATTERNS[2], prog = PROGS[0], bars = 0;
  let metro = true;
  const grid = h('div.strum-grid');
  const desc = h('p');
  const chordNow = h('div.big-num', '—');
  const bpm = h('input', { type: 'range', min: 40, max: 160, value: 70, 'aria-label': 'Tempo' });
  const bpmOut = h('span.pill', '70 bpm');
  const patSel = h('select', { 'aria-label': 'Patrón de rasgueo' }, PATTERNS.map((p, i) => h('option', { value: i, selected: p === pat }, `${p.name} (${p.sig})`)));
  const progSel = h('select', { 'aria-label': 'Progresión' }, PROGS.map((p, i) => h('option', { value: i }, p.name)));
  const playBtn = h('button.btn.primary.big', { on: { click: toggle } }, '▶ Tocar');
  const diag = h('div', { style: { maxWidth: '140px' } });

  const sched = new Scheduler({ bpm: 70, stepsPerBeat: 2, onStep });
  function cells() {
    grid.replaceChildren(...[...pat.steps].map((c, i) => {
      const beatNum = Math.floor(i / pat.per) + 1;
      const sub = i % pat.per;
      const lbl = sub === 0 ? String(beatNum) : pat.per === 4 ? ['', 'e', 'y', 'a'][sub] : pat.per === 3 ? String(beatNum) : 'y';
      const sym = { D: '↓', d: '↓', U: '↑', X: '✕', C: '•', B: 'B', b: 'b', 1: '1', 2: '2', 3: '3', '-': '' }[c];
      return h('div.strum-cell' + (sub === 0 ? '.beat' : '') + (c !== '-' ? '.' + c : ''), h('div', sym, h('small', pat.sig === '6/8' ? String(i + 1) : lbl)));
    }));
    desc.replaceChildren(h('b', pat.name + ' · '), pat.desc,
      h('br'), h('span.small.muted', 'Leyenda: ↓ abajo · ↑ arriba · ✕ chasquido (apagar con la palma) · • acorde corto · B bajo (raíz) · b bajo alterno (quinta) · 1 2 3 cuerdas agudas (arpegio)'));
  }
  function onStep(step, time) {
    const n = pat.steps.length;
    const i = step % n;
    if (i === 0 && step > 0) bars++;
    if (step === 0) bars = 0;
    const name = prog.chords[bars % prog.chords.length];
    const shape = findShape(name) || CHORD_SHAPES.G;
    const midis = shapeMidis(shape);
    const strings = shape.frets.map((f, s) => (f < 0 ? null : TUNING[s] + f));
    const bassIdx = strings.findIndex((x) => x != null);
    const bass = strings[bassIdx];
    const alt = strings.slice(bassIdx + 1).find((x) => x != null) ?? bass;
    const c = pat.steps[i];
    const accent = i % pat.per === 0 ? 1 : 0.8;
    if (c === 'D') strum(midis, { when: time, vel: 0.8 * accent });
    else if (c === 'd') strum(midis.slice(-4), { when: time, vel: 0.5 });
    else if (c === 'U') strum(midis, { when: time, dir: 'up', vel: 0.65 });
    else if (c === 'X') { chuck({ when: time }); }
    else if (c === 'C') strum(midis.slice(-4), { when: time, vel: 0.7, dur: 0.14, spread: 0.006 });
    else if (c === 'B') pluck(bass, { when: time, vel: 0.9 });
    else if (c === 'b') pluck(alt, { when: time, vel: 0.8 });
    else if ('123'.includes(c)) pluck(strings[6 - Number(c)] ?? midis[midis.length - 1], { when: time, vel: 0.7 });
    if (metro && i % pat.per === 0) click({ when: time, accent: i === 0, vel: 0.35 });
    at(time, () => {
      [...grid.children].forEach((el, j) => el.classList.toggle('now', j === i));
      if (i === 0) { chordNow.textContent = chordLabel(shape.label ? 'F' : name); diag.replaceChildren(chordDiagram(shape, name)); }
    });
  }
  function toggle() {
    if (sched.running) { sched.stop(); setLabel(playBtn, '▶ Tocar'); [...grid.children].forEach((el) => el.classList.remove('now')); return; }
    audio(); sched.bpm = Number(bpm.value); sched.stepsPerBeat = pat.per; sched.start(); setLabel(playBtn, '⏸ Parar');
  }
  bpm.addEventListener('input', () => { sched.bpm = Number(bpm.value); bpmOut.textContent = bpm.value + ' bpm'; });
  patSel.addEventListener('change', () => { pat = PATTERNS[Number(patSel.value)]; sched.stepsPerBeat = pat.per; cells(); if (sched.running) { sched.stop(); sched.start(); } });
  progSel.addEventListener('change', () => { prog = PROGS[Number(progSel.value)]; });
  setUnmount(() => sched.stop());
  cells();
  const first = findShape(prog.chords[0]); diag.append(chordDiagram(first, prog.chords[0])); chordNow.textContent = chordLabel(prog.chords[0]);

  return h('div',
    h('section.panel',
      h('div.row', h('label.field', 'Ritmo', patSel), h('label.field', 'Acordes', progSel), h('label.field', 'Tempo', h('div.row', bpm, bpmOut)),
        h('button.btn', { 'aria-pressed': 'true', on: { click: (e) => { metro = !metro; e.currentTarget.setAttribute('aria-pressed', String(metro)); } } }, '🥁 Metrónomo')),
      h('div.row', { style: { marginTop: '14px', alignItems: 'center' } }, playBtn, h('div', { style: { textAlign: 'center', minWidth: '140px' } }, chordNow), diag),
      grid, desc),
    h('section.panel', h('h2', 'Cómo practicar un rasgueo (método que funciona)'),
      h('ol',
        h('li', 'Primero SIN guitarra: di en voz alta "1 y 2 y 3 y 4 y" mientras mueves la mano como péndulo.'),
        h('li', 'Apaga las cuerdas con la mano izquierda y rasguea solo el ritmo (sonido de "chucu-chucu"). Así te concentras en la mano derecha.'),
        h('li', 'Ahora con UN solo acorde (Sol o Mim) y el tempo en 60.'),
        h('li', 'Cuando salga 4 veces seguidas sin error, añade el cambio de acorde. Cambia en el último "y" del compás: es normal que ese golpe suene "al aire".'),
        h('li', 'Sube el tempo de 5 en 5. La mano derecha NUNCA se detiene: si falla la izquierda, la derecha sigue.')),
      h('div.tip', 'La regla del péndulo: abajo siempre en los números (1, 2, 3, 4) y arriba siempre en los "y". Si respetas esto, cualquier rasgueo es solo decidir cuándo tocas y cuándo pasas en el aire.')));
}

// ---------- Afinar ----------
function tuneSection(setUnmount) {
  const tuner = tunerWidget({ targets: TUNING, trail: false });
  setUnmount(() => tuner.stop());
  return h('div',
    h('section.panel', h('h2', 'Afinación estándar: Mi La Re Sol Si Mi'),
      h('p.muted', 'De la 6ª cuerda (la más gruesa) a la 1ª. Frase para recordarla: "Mi Abuela Dice Gracias Bonita Enana" (E A D G B E).'),
      h('div.row', TUNING.map((m, i) => h('button.btn', { on: { click: () => { audio(); pluck(m, { dur: 3 }); } } }, `▶ ${STRING_NAMES[i]} (${nn(m % 12)}${Math.floor(m / 12) - 1})`))),
      h('div', { style: { marginTop: '16px' } }, tuner.el)),
    h('section.panel', h('h2', 'Afinar de oído (sin afinador)'),
      h('ol', h('li', 'Afina la 6ª cuerda con el botón de arriba.'),
        h('li', 'Pisa la 6ª en el traste 5: debe sonar igual que la 5ª al aire.'),
        h('li', '5ª en traste 5 = 4ª al aire. 4ª en traste 5 = 3ª al aire.'),
        h('li', h('b', '¡Ojo!'), ' 3ª en traste 4 (no 5) = 2ª al aire.'),
        h('li', '2ª en traste 5 = 1ª al aire.')),
      h('div.tip', 'Si dos notas casi iguales suenan con "ondulación" (uaa-uaa-uaa), están ligeramente desafinadas. Gira la clavija despacio hasta que la ondulación desaparezca. ¡Esto entrena tu oído!')));
}

// ---------- Trucos y ruta ----------
function tipsSection() {
  const tips = [
    ['Cejilla (capo)', 'Pinza que pones en un traste para subir el tono de todo sin cambiar las formas. Con capo en traste 2, la forma de Sol suena La. Úsala con el Transportador de la sección Rueda.'],
    ['Dedo ancla', 'Al cambiar entre acordes, busca un dedo que se quede en el mismo lugar (ej. Do→Lam: los dedos 1 y 2 no se mueven). Cambias el doble de rápido.'],
    ['Cambios de 1 minuto', 'Cronometra 60 s cambiando solo entre 2 acordes (ej. Sol–Re) y cuenta cuántos cambios limpios haces. Anótalo cada día: verás el progreso.'],
    ['Pulgar detrás', 'El pulgar va detrás del mástil, a la altura del dedo medio. Si te duele la mano, estás apretando de más: presiona solo lo justo para que suene.'],
    ['Callos', 'Los primeros 2–3 semanas duelen las yemas. Practica 15–20 min, 2 veces al día, mejor que 1 hora seguida. Si hay dolor fuerte o entumecimiento, descansa.'],
    ['Pisa cerca del traste', 'Presiona justo detrás del metal (no en medio). Suena más limpio con menos fuerza.'],
    ['Acordes "power" (5)', 'Raíz + quinta, solo 2 o 3 cuerdas. Se mueven por todo el mástil: la base del rock.'],
    ['Palm mute', 'Apoya el borde de la palma derecha sobre las cuerdas junto al puente: sonido apagado y rítmico (rock, pop).'],
    ['Hammer-on y pull-off', 'Toca una nota y "martilla" otro dedo en un traste más arriba sin volver a pulsar. Hace los solos fluidos.'],
    ['Slide (deslizar)', 'Toca una nota y desliza el dedo a otro traste sin levantarlo.'],
    ['Cuenta en voz alta', 'Contar "1 y 2 y" mientras tocas es la forma más rápida de tener buen ritmo.'],
    ['Graba tu práctica', 'Grábate con el celular una vez por semana. Escucharte desde afuera revela errores que no notas tocando.'],
  ];
  const path = [
    ['Semana 1–2', 'Afinar, partes de la guitarra, postura. Mim, Lam, Do, Sol, Re. Rasgueo "cuatro abajos".'],
    ['Semana 3–4', 'Cambios de 1 minuto. Rasgueo pop (D-DU-UDU). Primera canción con 3–4 acordes.'],
    ['Mes 2', 'Mi, La, Rem, séptimas. Arpegio p-i-m-a. Ritmos 3/4 y 6/8. Usar cejilla (capo).'],
    ['Mes 3', 'Fa fácil y luego Fa con cejilla. Pentatónica menor caja 1. Notas de la 6ª y 5ª cuerda.'],
    ['Mes 4–6', 'Cejilla con formas de Mi y La en todo el mástil. Pentatónica cajas 1–2. Escala mayor. Tocar con metrónomo a 90+.'],
    ['Mes 6+', 'Travis picking, funk, improvisar sobre progresiones (sección Rueda), sacar canciones de oído, CAGED.'],
  ];
  return h('div',
    h('section.panel', h('h2', 'Trucos que usan los guitarristas'), h('div.grid.g3', tips.map(([t, d]) => h('div.card', h('h3', t), h('p.small', d))))),
    h('section.panel', h('h2', 'Tu ruta en la guitarra'), h('table.t', h('tbody', path.map(([a, b]) => h('tr', h('th', a), h('td', b)))))),
    h('section.panel', h('h2', 'Partes de la guitarra acústica'),
      h('p', h('b', 'Clavijero'), ' (clavijas para afinar) → ', h('b', 'cejuela'), ' → ', h('b', 'mástil/diapasón'), ' con ', h('b', 'trastes'), ' (metales) → ', h('b', 'caja'), ' con ', h('b', 'boca'), ' (agujero) → ', h('b', 'puente'), ' y ', h('b', 'selleta'), '. Las cuerdas se numeran de la más fina (1ª) a la más gruesa (6ª).')));
}
