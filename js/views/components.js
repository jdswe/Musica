// Componentes reutilizables entre vistas.
import { h, nn, icon } from '../core/ui.js';
import { piano, onNote, audio, at } from '../core/audio.js';
import { noteColor, mod } from '../core/theory.js';

const BLACK = new Set([1, 3, 6, 8, 10]);

/**
 * Glissando: al arrastrar el dedo o el ratón sobre `container`, llama a onEnter(el) cada vez que
 * el puntero entra en un elemento con `data-glide`. Usa elementFromPoint (la captura del puntero
 * hace que e.target sea siempre el contenedor). Devuelve una función para quitar los escuchas.
 */
export function glide(container, onEnter) {
  const cur = new Map(); // pointerId → elemento actual
  const hit = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-glide]');
  const down = (e) => {
    const el = e.target.closest?.('[data-glide]'); if (!el || !container.contains(el)) return;
    e.preventDefault();
    try { container.setPointerCapture(e.pointerId); } catch { /* puntero ya liberado */ }
    cur.set(e.pointerId, el); onEnter(el, e);
  };
  const move = (e) => {
    if (!cur.has(e.pointerId)) return;
    const el = hit(e);
    if (el && el !== cur.get(e.pointerId) && container.contains(el)) { cur.set(e.pointerId, el); onEnter(el, e); }
  };
  const end = (e) => cur.delete(e.pointerId);
  container.addEventListener('pointerdown', down);
  container.addEventListener('pointermove', move);
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => container.addEventListener(t, end));
  return () => { container.removeEventListener('pointerdown', down); container.removeEventListener('pointermove', move); };
}

/** Teclado 2D compacto y clicable. Devuelve { el, highlight(pcs|midis), destroy() } */
export function miniPiano({ from = 48, to = 72, labels = true, onPlay, flats = false, listen = true } = {}) {
  const el = h('div.mini-piano', { role: 'group', 'aria-label': 'Teclado de piano' });
  const keys = new Map();
  const whites = [];
  for (let m = from; m <= to; m++) if (!BLACK.has(m % 12)) whites.push(m);
  const ww = 100 / whites.length;
  for (let m = from; m <= to; m++) {
    const pc = m % 12, black = BLACK.has(pc);
    const k = h(black ? 'div.b' : 'div.w', {
      role: 'button', tabindex: black ? -1 : 0, 'aria-label': nn(pc, { flats }) + (Math.floor(m / 12) - 1),
    }, labels && !black ? nn(pc, { flats }) : '');
    k.style.setProperty('--c', noteColor(pc));
    if (black) {
      const wi = whites.indexOf(m - 1);
      Object.assign(k.style, { left: `calc(${(wi + 1) * ww}% - ${ww * 0.3}%)`, width: ww * 0.6 + '%' });
    }
    k.dataset.glide = m;
    k.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); audio(); piano(m, { dur: 1.2 }); onPlay?.(m); } });
    keys.set(m, k); el.append(k);
  }
  glide(el, (k) => { const m = +k.dataset.glide; audio(); piano(m, { dur: 1.2 }); onPlay?.(m); });
  const off = listen ? onNote((e) => {
    const k = keys.get(e.midi); if (!k) return;
    at(e.when, () => k.classList.toggle('on', e.type === 'on'));
  }) : null;
  return {
    el,
    highlight(pcsOrMidis = [], asMidi = false) {
      keys.forEach((k, m) => k.classList.toggle('hl', asMidi ? pcsOrMidis.includes(m) : pcsOrMidis.includes(mod(m))));
    },
    destroy() { off?.(); },
  };
}

/** Botón "▶ texto" que ejecuta fn con audio desbloqueado. */
export function playBtn(label, fn, cls = 'btn') {
  return h('button.' + cls.split(' ').join('.'), { on: { click: () => { audio(); fn(); } }, 'aria-label': label ? null : 'Reproducir' }, icon('play'), label);
}

export function noteDots(pcs, flats) {
  return h('div.row', pcs.map((pc) => h('span.note-dot', { style: { background: noteColor(pc) } }, nn(pc, { flats }))));
}

/** Mapa visual: qué tecla del computador toca qué nota. */
export function keyboardMap() {
  const rows = [
    { keys: ['2', '3', '', '5', '6', '7', '', '9', '0'], black: true, notes: ['Do♯', 'Re♯', '', 'Fa♯', 'Sol♯', 'La♯', '', 'Do♯', 'Re♯'], offset: 0.5 },
    { keys: ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'], notes: ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do', 'Re', 'Mi'], offset: 0 },
    { keys: ['S', 'D', '', 'G', 'H', 'J', '', 'L', 'Ñ'], black: true, notes: ['Do♯', 'Re♯', '', 'Fa♯', 'Sol♯', 'La♯', '', 'Do♯', 'Re♯'], offset: 0.8 },
    { keys: ['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '-'], notes: ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do', 'Re', 'Mi'], offset: 0.3 },
  ];
  return h('div.kmap', { role: 'img', 'aria-label': 'Mapa del teclado del computador al piano' }, rows.map((r) => h('div.kmap-row', { style: { '--off': r.offset } },
    r.keys.map((k, i) => (k ? h('div.kmap-key' + (r.black ? '.blk' : ''), h('b', k), h('span', r.notes[i])) : h('div.kmap-gap'))))));
}
