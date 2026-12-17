// Componentes reutilizables entre vistas.
import { h, nn, icon } from '../core/ui.js';
import { piano, onNote, audio, at } from '../core/audio.js';
import { noteColor, mod } from '../core/theory.js';

const BLACK = new Set([1, 3, 6, 8, 10]);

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
      style: { '--c': noteColor(pc) },
    }, labels && !black ? nn(pc, { flats }) : '');
    if (black) {
      const wi = whites.indexOf(m - 1);
      Object.assign(k.style, { left: `calc(${(wi + 1) * ww}% - ${ww * 0.3}%)`, width: ww * 0.6 + '%' });
    }
    const play = (e) => { e.preventDefault(); audio(); piano(m, { dur: 1.2 }); onPlay?.(m); };
    k.addEventListener('pointerdown', play);
    k.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') play(e); });
    keys.set(m, k); el.append(k);
  }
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
