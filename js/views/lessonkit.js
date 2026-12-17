// Piezas visuales para las lecciones: mástil de guitarra didáctico y el "ejemplo conectado"
// (partitura + piano + guitarra que se iluminan juntos mientras suena).
import { h, svg, nn, icon } from '../core/ui.js';
import { audio, pluck, onNote, at } from '../core/audio.js';
import { noteColor, mod } from '../core/theory.js';
import { score, parsePitch } from '../core/score.js';
import { miniPiano, glide } from './components.js';

import { guitarPositions, positionsOfPcs, GUITAR_TUNING as TUNING } from '../core/notation.js';
export { guitarPositions, positionsOfPcs, TUNING };
const STR = ['6ª', '5ª', '4ª', '3ª', '2ª', '1ª'];
const MARKERS = [3, 5, 7, 9, 12, 15];

/**
 * Mástil didáctico. Se ilumina cuando suena una nota marcada (venga de donde venga) y se puede
 * tocar con clic o arrastrando (glissando).
 * @param {{frets?:number, marks?:Array, root?:number, label?:(m)=>string, compact?:boolean}} o
 */
export function fretMap({ frets = 12, marks = [], root = null, label = null, title = 'Mástil de la guitarra' } = {}) {
  const left = 46, fw = 54, sh = 22, top = 18;
  const W = left + frets * fw + 14, H = top + sh * 5 + 34;
  const el = h('div.fretmap', { role: 'group', 'aria-label': title });
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fretmap-svg' });
  const board = svg('g');
  board.append(svg('rect', { x: left, y: top - 9, width: frets * fw, height: sh * 5 + 18, rx: 4, class: 'fm-wood' }));
  board.append(svg('rect', { x: left - 5, y: top - 9, width: 6, height: sh * 5 + 18, class: 'fm-nut' }));
  for (let f = 1; f <= frets; f++) {
    board.append(svg('line', { x1: left + f * fw, y1: top - 9, x2: left + f * fw, y2: top + sh * 5 + 9, class: 'fm-fret' }));
    board.append(svg('text', { x: left + (f - 0.5) * fw, y: H - 4, 'text-anchor': 'middle', class: 'fm-num' }, f));
  }
  for (const m of MARKERS.filter((x) => x <= frets)) {
    const cx = left + (m - 0.5) * fw;
    if (m === 12) board.append(svg('circle', { cx, cy: top + sh * 1.5, r: 4, class: 'fm-inlay' }), svg('circle', { cx, cy: top + sh * 3.5, r: 4, class: 'fm-inlay' }));
    else board.append(svg('circle', { cx, cy: top + sh * 2.5, r: 4, class: 'fm-inlay' }));
  }
  for (let st = 0; st < 6; st++) {
    const y = top + (5 - st) * sh;
    board.append(svg('line', { x1: left - 2, y1: y, x2: W - 10, y2: y, class: 'fm-string', 'stroke-width': 0.9 + (5 - st) * 0.4 }));
    board.append(svg('text', { x: 4, y: y + 4, class: 'fm-str' }, STR[st]));
  }
  s.append(board);
  const layer = svg('g');
  s.append(layer);
  // Zonas invisibles para tocar cualquier traste (también arrastrando).
  const hits = svg('g');
  for (let st = 0; st < 6; st++) for (let f = 0; f <= frets; f++) {
    const x = f === 0 ? left - 30 : left + (f - 1) * fw;
    hits.append(svg('rect', { x, y: top + (5 - st) * sh - sh / 2, width: f === 0 ? 28 : fw, height: sh, class: 'fm-hit', 'data-glide': `${st},${f}` }));
  }
  s.append(hits);
  el.append(s);

  let dots = new Map(); // midi → [g]
  function show(list = marks) {
    layer.replaceChildren(); dots = new Map();
    for (const p of list) {
      const midi = p.midi ?? TUNING[p.s] + p.f, pc = mod(midi), key = p.key ?? midi;
      const cx = p.f === 0 ? left - 18 : left + (p.f - 0.5) * fw, cy = top + (5 - p.s) * sh;
      const g = svg('g', { class: 'fm-dot' + (root != null && pc === root ? ' root' : '') });
      g.style.setProperty('--nc', noteColor(pc));
      g.append(svg('circle', { cx, cy, r: 10 }));
      g.append(svg('text', { x: cx, y: cy + 3.6, 'text-anchor': 'middle' }, p.label ?? (label ? label(midi) : nn(pc))));
      layer.append(g);
      if (!dots.has(key)) dots.set(key, []);
      dots.get(key).push(g);
    }
  }
  show(marks);
  glide(s, (r) => { const [st, f] = r.dataset.glide.split(',').map(Number); audio(); pluck(TUNING[st] + f, { string: st }); });
  const off = onNote((e) => {
    const gs = dots.get(e.midi); if (!gs) return;
    at(e.when, () => gs.forEach((g) => g.classList.toggle('on', e.type === 'on')));
    if (e.type === 'on') at(e.when + 0.6, () => gs.forEach((g) => g.classList.remove('on')));
  });
  return { el, show, destroy: off };
}

/**
 * Ejemplo conectado: la misma música en partitura, piano y guitarra. Al reproducir, el cursor
 * avanza por la partitura y la nota se enciende a la vez en el teclado y en el mástil.
 */
export function example({ title, text, notes, clef = 'treble', key = 0, time = [4, 4], names = true, bpm = 80,
  pianoRange = null, guitar = true, guitarMarks = null, caption, repeat = false } = {}) {
  const sc = score({ clef, key, time, notes, names, bpm, caption, repeat });
  const midis = [...new Set(notes.flatMap((n) => (n.rest ? [] : (Array.isArray(n.p) ? n.p : [n.p]).map((p) => parsePitch(p).midi))))];
  const lo = Math.min(...midis), hi = Math.max(...midis);
  const from = pianoRange?.[0] ?? Math.max(36, (lo - (lo % 12))), to = pianoRange?.[1] ?? Math.max(from + 12, hi + (12 - (hi % 12)) % 12);
  const mp = miniPiano({ from, to, labels: true });
  mp.highlight(midis, true);
  const parts = [h('div.ex-pane', h('div.ex-label', icon('piano', { size: 16 }), 'En el piano'), mp.el)];
  let fm = null;
  if (guitar) {
    // La guitarra se escribe una octava más aguda de lo que suena: lo escrito en Do4 se toca en Do3.
    const shift = clef === 'treble' && lo - 12 >= 40 ? -12 : 0;
    const marks = guitarMarks ?? guitarPositions(midis.map((m) => m + shift).filter((m) => m >= 40)).map((p) => ({ ...p, key: p.midi - shift }));
    const maxF = Math.max(5, ...marks.map((m) => m.f));
    fm = fretMap({ frets: Math.min(15, Math.max(7, maxF + 1)), marks });
    parts.push(h('div.ex-pane', h('div.ex-label', icon('guitar', { size: 16 }), 'En la guitarra', shift ? h('span.muted', ' · una octava más grave, como se toca') : null), fm.el));
  }
  const el = h('section.example',
    title ? h('h3.ex-title', title) : null, text ? h('p.ex-text', text) : null,
    sc.el, h('div.ex-grid', parts));
  return { el, score: sc, piano: mp, fret: fm, destroy() { sc.stop(); mp.destroy(); fm?.destroy(); } };
}

/** Diagrama vertical de acorde de guitarra (6 cuerdas × 5 trastes). frets: [6ª..1ª], -1 = no se toca. */
export function chordBox(frets, { name = '', fingers = null, baseFret = null } = {}) {
  const played = frets.filter((f) => f > 0);
  const minF = played.length ? Math.min(...played) : 1;
  const start = baseFret ?? (Math.max(...frets) > 4 ? minF : 1);
  const W = 120, H = 150, l = 20, t = 34, cw = 16, rh = 22;
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chordbox', role: 'img', 'aria-label': `Acorde ${name}: ${frets.map((f) => (f < 0 ? 'x' : f)).join(' ')}` });
  if (name) s.append(svg('text', { x: W / 2, y: 14, 'text-anchor': 'middle', class: 'cb-name' }, name));
  s.append(svg('line', { x1: l, y1: t, x2: l + cw * 5, y2: t, class: start === 1 ? 'cb-nut' : 'cb-fret' }));
  for (let r = 1; r <= 5; r++) s.append(svg('line', { x1: l, y1: t + r * rh, x2: l + cw * 5, y2: t + r * rh, class: 'cb-fret' }));
  for (let c = 0; c < 6; c++) s.append(svg('line', { x1: l + c * cw, y1: t, x2: l + c * cw, y2: t + 5 * rh, class: 'cb-string' }));
  if (start > 1) s.append(svg('text', { x: l + cw * 5 + 6, y: t + rh * 0.7, class: 'cb-base' }, start + 'ª'));
  frets.forEach((f, c) => {
    const x = l + c * cw;
    if (f < 0) s.append(svg('text', { x, y: t - 8, 'text-anchor': 'middle', class: 'cb-x' }, '×'));
    else if (f === 0) s.append(svg('circle', { cx: x, cy: t - 12, r: 4.5, class: 'cb-open' }));
    else {
      const midi = TUNING[c] + f;
      const g = svg('g'); g.style.setProperty('--nc', noteColor(mod(midi)));
      g.append(svg('circle', { cx: x, cy: t + (f - start + 0.5) * rh, r: 7, class: 'cb-dot' }));
      if (fingers?.[c]) g.append(svg('text', { x, y: t + (f - start + 0.5) * rh + 3.5, 'text-anchor': 'middle', class: 'cb-finger' }, fingers[c]));
      s.append(g);
    }
  });
  return s;
}

/** Nombre de nota con octava según la preferencia Do/C. */
export const noteLabel = (midi) => nn(mod(midi)) + (Math.floor(midi / 12) - 1);
