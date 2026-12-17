// Motor de partitura: dibuja pentagramas en SVG con la fuente musical Bravura (SMuFL, OFL)
// y los reproduce con un cursor que muestra qué nota suena en cada momento.
//
// Coordenadas: 1 espacio de pentagrama = SP unidades; la fuente se dibuja a 4 espacios
// (convención SMuFL), así que los bounding boxes del metadata de Bravura se usan tal cual.
import { svg, h, icon } from './ui.js';
import { noteColor } from './theory.js';
import { piano, audio, now, at } from './audio.js';
import { naming } from './store.js';
import { parsePitch } from './notation.js';

const SP = 10, FS = SP * 4;
const GL = {
  gClef: '', fClef: '', whole: '', half: '', black: '',
  sharp: '', flat: '', natural: '', dsharp: '', dflat: '', dot: '',
  rest: { w: '', h: '', q: '', 8: '', 16: '' },
  flagUp: { 8: '', 16: '' }, flagDown: { 8: '', 16: '' },
  common: '', fermata: '', repeatL: '', repeatR: '',
  stacAbove: '', stacBelow: '', accAbove: '', accBelow: '',
  dyn: { p: '', m: '', f: '', s: '', z: '' },
};
const BEATS = { w: 4, h: 2, q: 1, 8: 0.5, 16: 0.25 };
const LATIN = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
// Posición diatónica (octava*7 + letra) de cada alteración de la armadura en clave de Sol.
const SHARP_POS = [38, 35, 39, 36, 33, 37, 34], FLAT_POS = [34, 37, 33, 36, 32, 35, 31];
const SHARP_ORDER = 'FCGDAEB', FLAT_ORDER = 'BEADGCF';

export { parsePitch };

/** Nombre legible respetando la preferencia Do/C: "Fa♯", "Si♭". */
export function pitchName(p, withOct = false) {
  const q = typeof p === 'string' ? parsePitch(p) : p;
  const base = naming() === 'english' ? q.letter : LATIN[q.li];
  const acc = q.alter > 0 ? '♯'.repeat(q.alter) : '♭'.repeat(-q.alter);
  return base + acc + (withOct ? q.oct : '');
}

/** Alteraciones de la armadura: key > 0 = sostenidos, < 0 = bemoles. */
function keyMap(key) {
  const map = {};
  if (key > 0) for (const L of SHARP_ORDER.slice(0, key)) map[L] = 1;
  if (key < 0) for (const L of FLAT_ORDER.slice(0, -key)) map[L] = -1;
  return map;
}

const glyph = (ch, x, y, extra = {}) => svg('text', { x, y, 'font-size': FS, class: 'smufl', ...extra }, ch);
const line = (x1, y1, x2, y2, w = 1.3, cls = 'ink') => svg('line', { x1, y1, x2, y2, 'stroke-width': w, class: cls });

/**
 * Dibuja una partitura.
 * @param {object} o
 * @param {'treble'|'bass'|'grand'} [o.clef]
 * @param {number} [o.key] armadura (+n sostenidos, -n bemoles)
 * @param {[number,number]|'C'|null} [o.time] compás
 * @param {Array} o.notes eventos { p: 'C4' | ['C4','E4'], d: 'w'|'h'|'q'|'8'|'16', dot, rest, tie, text, dyn, art: '.'|'>', staff: 0|1, label }
 * @param {boolean} [o.names] escribe el nombre bajo cada nota
 * @param {number} [o.bpm] tempo de reproducción
 * @returns {{ el: HTMLElement, play: Function, stop: Function, mark: Function }}
 */
export function score(o) {
  const { clef = 'treble', key = 0, notes = [], names = false, color = true, bpm = 76, caption, controls = true, repeat = false } = o;
  const time = o.time === undefined ? [4, 4] : o.time;
  const grand = clef === 'grand';
  const staves = grand ? [{ c: 'treble', base: 30 }, { c: 'bass', base: 18 }] : [{ c: clef, base: clef === 'bass' ? 18 : 30 }];
  const hasText = notes.some((n) => n.text);
  let yy = (hasText ? 7.5 : 5.5) * SP;
  staves.forEach((s) => { s.top = yy; yy += 4 * SP + (grand ? 7 * SP : 0); });
  const lastBottom = staves.at(-1).top + 4 * SP;
  const hasDyn = notes.some((n) => n.dyn);
  const H = lastBottom + 5 * SP + (names ? 2.4 * SP : 0) + (hasDyn ? 1.5 * SP : 0);
  const yOf = (s, d) => s.top + 4 * SP - (d - s.base) * SP / 2;
  const staffFor = (p, ev) => (ev.staff != null ? staves[ev.staff] : (grand && p.midi < 60 ? staves[1] : staves[0]));

  const back = svg('g'), front = svg('g');
  const cursor = svg('rect', { class: 'score-cursor', y: staves[0].top - 3 * SP, height: lastBottom - staves[0].top + 6 * SP, width: 3 * SP, rx: 6, x: -100 });
  back.append(cursor);

  // Cabecera: clave, armadura y compás.
  let x = SP;
  if (repeat) { /* barra de repetición inicial se dibuja tras la cabecera */ }
  const km = keyMap(key);
  staves.forEach((s) => {
    front.append(s.c === 'treble' ? glyph(GL.gClef, x + 0.4 * SP, s.top + 3 * SP) : glyph(GL.fClef, x + 0.4 * SP, s.top + SP));
  });
  x += 3.6 * SP;
  const nk = Math.abs(key);
  staves.forEach((s) => {
    const shift = s.c === 'bass' ? -14 : 0;
    for (let i = 0; i < nk; i++) {
      const d = (key > 0 ? SHARP_POS : FLAT_POS)[i] + shift;
      front.append(glyph(key > 0 ? GL.sharp : GL.flat, x + i * 1.1 * SP, yOf(s, d)));
    }
  });
  x += nk ? nk * 1.1 * SP + 0.8 * SP : 0;
  if (time) {
    staves.forEach((s) => {
      if (time === 'C') front.append(glyph(GL.common, x, s.top + 2 * SP));
      else {
        const dig = (n) => [...String(n)].map((c) => String.fromCharCode(0xE080 + +c)).join('');
        front.append(glyph(dig(time[0]), x, s.top + SP), glyph(dig(time[1]), x, s.top + 3 * SP));
      }
    });
    x += 3 * SP;
  }
  if (repeat) { staves.forEach((s) => front.append(glyph(GL.repeatL, x, s.top + 4 * SP))); x += 2.2 * SP; }
  const barBeats = time === 'C' ? 4 : time ? (time[0] * 4) / time[1] : Infinity;

  const events = [];
  let beatsInBar = 0, measureAlter = {}, ties = [], t = 0, dynVel = 0.68;
  const DYN = { pp: 0.3, p: 0.42, mp: 0.55, mf: 0.68, f: 0.85, ff: 1 };
  notes.forEach((ev, i) => {
    const beats = BEATS[ev.d ?? 'q'] * (ev.dot ? 1.5 : 1);
    const pitches = ev.rest ? [] : (Array.isArray(ev.p) ? ev.p : [ev.p]).map(parsePitch);
    // ¿Qué alteraciones hay que escribir? Las que difieren de la armadura o de lo ya escrito en el compás.
    const show = pitches.map((p) => {
      const cur = measureAlter[p.letter + p.oct] ?? km[p.letter] ?? 0;
      measureAlter[p.letter + p.oct] = p.alter;
      return p.alter !== cur;
    });
    if (show.some(Boolean)) x += 1.5 * SP;
    const nx = x;
    const g = svg('g', { class: 'ev', 'data-i': i });
    const headW = ev.d === 'w' ? 1.69 * SP : 1.18 * SP;

    if (ev.rest) {
      const s = staves[ev.staff ?? 0];
      g.append(glyph(GL.rest[ev.d ?? 'q'], nx, s.top + (ev.d === 'w' ? SP : 2 * SP)));
      if (ev.dot) g.append(glyph(GL.dot, nx + 1.5 * SP, s.top + 1.5 * SP));
    }
    // Agrupa por pentagrama para dibujar una plica por grupo.
    const groups = new Map();
    pitches.forEach((p, j) => { const s = staffFor(p, ev); if (!groups.has(s)) groups.set(s, []); groups.get(s).push({ p, acc: show[j] }); });
    const newTies = [];
    groups.forEach((list, s) => {
      list.sort((a, b) => a.p.d - b.p.d);
      const lo = list[0].p.d, hi = list.at(-1).p.d, mid = s.base + 4;
      const up = (mid - lo) >= (hi - mid);
      let prevD = null, prevShift = false;
      for (const { p, acc } of list) {
        const y = yOf(s, p.d);
        // Segundas dentro de un acorde: la nota de arriba se desplaza para no pisar a la de abajo.
        const shiftHead = prevD != null && p.d - prevD === 1 && !prevShift;
        prevShift = shiftHead; prevD = p.d;
        const hx = shiftHead ? nx + 1.18 * SP - 0.6 : nx;
        for (let ld = s.base - 2; ld >= p.d; ld -= 2) back.append(line(nx - 0.45 * SP, yOf(s, ld), nx + headW + 0.45 * SP, yOf(s, ld), 1.3));
        for (let ld = s.base + 10; ld <= p.d; ld += 2) back.append(line(nx - 0.45 * SP, yOf(s, ld), nx + headW + 0.45 * SP, yOf(s, ld), 1.3));
        const head = glyph(ev.d === 'w' ? GL.whole : ev.d === 'h' ? GL.half : GL.black, hx, y, { class: 'smufl head' });
        if (color) head.style.setProperty('--nc', noteColor(((p.midi % 12) + 12) % 12));
        g.append(head);
        if (acc) {
          const a = p.alter === 1 ? GL.sharp : p.alter === -1 ? GL.flat : p.alter === 2 ? GL.dsharp : p.alter === -2 ? GL.dflat : GL.natural;
          g.append(glyph(a, nx - 1.35 * SP, y));
        }
        if (ev.dot) g.append(glyph(GL.dot, hx + headW + 0.35 * SP, (p.d - s.base) % 2 === 0 ? y - SP / 2 : y));
        const prev = ties.find((tt) => tt.midi === p.midi);
        if (prev) {
          const dir = prev.up ? 1 : -1, y0 = prev.y + dir * 0.7 * SP;
          back.append(svg('path', { class: 'tie', d: `M${prev.x + 1.4 * SP} ${y0} Q ${(prev.x + nx) / 2 + 0.6 * SP} ${y0 + dir * 1.3 * SP} ${nx - 0.15 * SP} ${y0}` }));
        }
        if (ev.tie) newTies.push({ midi: p.midi, x: nx, y, up });
      }
      if (ev.d !== 'w') {
        const yLo = yOf(s, lo), yHi = yOf(s, hi);
        const sx = up ? nx + 1.18 * SP - 0.6 : nx + 0.6;
        const y1 = up ? yLo - 0.168 * SP : yHi + 0.168 * SP;
        const y2 = up ? Math.min(yHi - 3.5 * SP, s.top + 2 * SP) : Math.max(yLo + 3.5 * SP, s.top + 2 * SP);
        g.append(line(sx, y1, sx, y2, 1.2));
        if (GL.flagUp[ev.d]) g.append(glyph((up ? GL.flagUp : GL.flagDown)[ev.d], sx - 0.6, y2));
        if (ev.art) {
          const above = !up;
          const ay = above ? yHi - 1.3 * SP : yLo + 1.3 * SP;
          const ch = ev.art === '.' ? (above ? GL.stacAbove : GL.stacBelow) : (above ? GL.accAbove : GL.accBelow);
          g.append(glyph(ch, nx + 0.2 * SP, ay));
        }
      }
    });
    ties = newTies;
    if (ev.text) g.append(svg('text', { x: nx, y: staves[0].top - 3.4 * SP, class: 'score-text' }, ev.text));
    if (ev.dyn) g.append(glyph([...ev.dyn].map((c) => GL.dyn[c] || '').join(''), nx, lastBottom + 3.2 * SP, { class: 'smufl dyn' }));
    if (names && pitches.length) {
      const lbl = ev.label ?? pitches.map((p) => pitchName(p)).join(' ');
      g.append(svg('text', { x: nx + headW / 2, y: H - 0.9 * SP, class: 'score-name', 'text-anchor': 'middle' }, lbl));
    }
    front.append(g);
    if (ev.dyn && DYN[ev.dyn]) dynVel = DYN[ev.dyn];
    events.push({ x: nx, w: headW, t, beats, midis: pitches.map((p) => p.midi), tie: !!ev.tie, g,
      vel: Math.min(1, dynVel * (ev.art === '>' ? 1.3 : 1)), stac: ev.art === '.' });
    t += beats;

    x += 1.4 * SP + 2.6 * SP * Math.sqrt(beats) + (names ? 0.6 * SP : 0);
    beatsInBar += beats;
    if (beatsInBar >= barBeats - 1e-6 && i < notes.length - 1) {
      staves.forEach((s) => back.append(line(x - 0.6 * SP, s.top, x - 0.6 * SP, s.top + 4 * SP, 1.3)));
      if (grand) back.append(line(x - 0.6 * SP, staves[0].top, x - 0.6 * SP, lastBottom, 1.3));
      beatsInBar = 0; measureAlter = {};
      x += 0.8 * SP;
    }
  });
  // Barra final (o de repetición).
  const W = x + 0.6 * SP;
  if (repeat) staves.forEach((s) => front.append(glyph(GL.repeatR, x - 1.8 * SP, s.top + 4 * SP)));
  else {
    back.append(line(x - 1.1 * SP, staves[0].top, x - 1.1 * SP, lastBottom, 1.3));
    back.append(svg('rect', { x: x - 0.6 * SP, y: staves[0].top, width: 0.5 * SP, height: lastBottom - staves[0].top, class: 'ink-fill' }));
  }
  staves.forEach((s) => { for (let i = 0; i < 5; i++) back.append(line(SP * 0.5, s.top + i * SP, W - SP * 0.1, s.top + i * SP, 1.1)); });
  if (grand) back.append(line(SP * 0.5, staves[0].top, SP * 0.5, lastBottom, 1.6));

  // Duración audible de cada evento, sumando las ligaduras.
  events.forEach((e, i) => {
    e.sound = e.midis.map((m) => {
      let k = i; while (k > 0 && events[k - 1].tie && events[k - 1].midis.includes(m)) k--;
      if (k !== i) return null; // continuación de ligadura: no se vuelve a atacar
      let len = e.beats, j = i;
      while (events[j].tie && events[j + 1]?.midis.includes(m)) { j++; len += events[j].beats; }
      return { m, len };
    }).filter(Boolean);
  });

  const label = o.label || `Partitura en ${grand ? 'sistema de piano' : clef === 'bass' ? 'clave de Fa' : 'clave de Sol'}: ` +
    notes.map((n) => (n.rest ? 'silencio' : (Array.isArray(n.p) ? n.p : [n.p]).map((p) => pitchName(p, true)).join('+'))).join(', ');
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': label, class: 'score-svg', style: `--w:${W}` }, back, front);

  let timers = [], playing = false;
  function mark(i) {
    events.forEach((e, k) => e.g.classList.toggle('on', k === i));
    if (i < 0) { cursor.setAttribute('x', -100); return; }
    const e = events[i];
    cursor.setAttribute('x', e.x - 0.9 * SP); cursor.setAttribute('width', e.w + 1.8 * SP);
    const scroller = s.parentElement;
    if (scroller && scroller.scrollWidth > scroller.clientWidth) {
      const px = (e.x / W) * s.clientWidth;
      if (px < scroller.scrollLeft || px > scroller.scrollLeft + scroller.clientWidth - 40) scroller.scrollTo({ left: px - 40, behavior: 'smooth' });
    }
  }
  function stop() { timers.forEach(clearTimeout); timers = []; playing = false; mark(-1); setBtn(); }
  function play({ tempo = bpm, onEnd } = {}) {
    audio(); stop(); playing = true; setBtn();
    const beat = 60 / tempo, t0 = now() + 0.12;
    events.forEach((e, i) => {
      const when = t0 + e.t * beat;
      e.sound.forEach(({ m, len }) => piano(m, { when, dur: e.stac ? beat * 0.3 : Math.max(0.15, len * beat * 0.92), vel: e.vel }));
      timers.push(at(when, () => mark(i)));
    });
    timers.push(at(t0 + t * beat + 0.1, () => { stop(); onEnd?.(); }));
  }
  // Clic en una nota = escucharla.
  events.forEach((e) => e.g.addEventListener('click', () => { audio(); e.midis.forEach((m) => piano(m, { dur: 1 })); }));

  const btn = h('button.btn.score-play', { type: 'button', on: { click: () => (playing ? stop() : play()) } }, 'Escuchar');
  function setBtn() { btn.replaceChildren(icon(playing ? 'stop' : 'play'), playing ? 'Detener' : 'Escuchar y seguir'); }
  setBtn();
  const el = h('figure.sheet', h('div.score-scroll', s),
    controls || caption ? h('figcaption.score-foot', controls ? btn : null, caption ? h('span.small.muted', caption) : null) : null);
  return { el, play, stop, mark, events, duration: t };
}
