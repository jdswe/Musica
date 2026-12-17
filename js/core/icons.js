// Iconos SVG propios (trazo 1.75, 24×24). Heredan el color del texto (currentColor).
const NS = 'http://www.w3.org/2000/svg';

/** Cada icono: lista de [etiqueta, atributos]. 'f' en atributos = relleno sólido. */
const P = (d, f) => ['path', f ? { d, fill: 'currentColor', stroke: 'none' } : { d }];
const C = (cx, cy, r, f) => ['circle', f ? { cx, cy, r, fill: 'currentColor', stroke: 'none' } : { cx, cy, r }];
const R = (x, y, width, height, rx = 0, f) => ['rect', f ? { x, y, width, height, rx, fill: 'currentColor', stroke: 'none' } : { x, y, width, height, rx }];

const ICONS = {
  play: [P('M8 5.2v13.6a.6.6 0 0 0 .9.5l10.6-6.8a.6.6 0 0 0 0-1L8.9 4.7a.6.6 0 0 0-.9.5z', true)],
  pause: [R(6.5, 5, 3.6, 14, 1, true), R(13.9, 5, 3.6, 14, 1, true)],
  stop: [R(6, 6, 12, 12, 2, true)],
  next: [P('M5 12h13'), P('M13 6l6 6-6 6')],
  prev: [P('M19 12H6'), P('M11 6l-6 6 6 6')],
  left: [P('M15 5l-7 7 7 7')],
  right: [P('M9 5l7 7-7 7')],
  volume: [P('M4 9.5h3.5L12 5.5v13l-4.5-4H4z'), P('M15.5 9a4 4 0 0 1 0 6'), P('M18 6.5a7.5 7.5 0 0 1 0 11')],
  route: [C(6, 18, 2), C(18, 6, 2), P('M8 18h6.5a3.5 3.5 0 0 0 0-7h-5a3.5 3.5 0 0 1 0-7H16')],
  book: [P('M12 6.5C10.5 5 8 4.5 4 4.5v13c4 0 6.5.5 8 2 1.5-1.5 4-2 8-2v-13c-4 0-6.5.5-8 2z'), P('M12 6.5v13')],
  wheel: [C(12, 12, 9), C(12, 12, 3.2), P('M12 3v5.8M12 15.2V21M3 12h5.8M15.2 12H21M5.6 5.6l4.1 4.1M14.3 14.3l4.1 4.1M18.4 5.6l-4.1 4.1M9.7 14.3l-4.1 4.1')],
  piano: [R(3, 4.5, 18, 15, 2), P('M9 13v6.5M15 13v6.5'), R(7.3, 4.5, 3.2, 8.5, 0.6, true), R(13.5, 4.5, 3.2, 8.5, 0.6, true)],
  guitar: [P('M13.2 10.8l6.3-6.3M18 3l3 3'), P('M10.6 9.5c-1.2-1-3.1-.9-4.2.3-.8.8-1 1.9-.8 2.9-1.2.1-2.3.7-3 1.7-1.3 1.9-.8 4.6 1.2 6 1.7 1.2 4 .9 5.3-.6.7-.8 1-1.8.9-2.8 1 .2 2.1-.1 2.9-.9 1.1-1.1 1.3-2.9.4-4.2z'), C(9.2, 14.8, 1.4)],
  metronome: [P('M9 3.5h6l4 17H5z'), P('M12 17l5-10'), P('M7.5 14h9')],
  ear: [P('M7 9.5a5 5 0 1 1 10 0c0 2.6-1.8 3.4-2.8 4.6-.9 1-.9 2-1.2 3.2A2.6 2.6 0 0 1 8 16.8'), P('M10 10a2 2 0 1 1 4 0c0 1.3-1.4 1.6-1.4 3')],
  mic: [R(9, 3, 6, 11, 3), P('M5.5 11a6.5 6.5 0 0 0 13 0'), P('M12 17.5V21M9 21h6')],
  target: [C(12, 12, 8.5), C(12, 12, 4.5), C(12, 12, 1.2, true)],
  palette: [C(8, 9, 3.5), C(16, 9, 3.5), C(12, 15.5, 3.5)],
  type: [P('M4.5 19L9.8 5h.9l5.3 14'), P('M6.6 14h7.4'), P('M16.5 13.5c.7-1.2 3.5-1.3 3.5.8V19m0-3c-2.6-.4-4 .4-4 1.6 0 1.6 2.6 1.9 4 .2')],
  lock: [R(5, 10.5, 14, 10, 2), P('M8 10.5V8a4 4 0 0 1 8 0v2.5')],
  trash: [P('M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13'), P('M10.5 11v5.5M13.5 11v5.5')],
  chord: [R(5, 3.5, 14, 17, 1.5), P('M5 8.5h14M5 13h14M9.7 3.5v17M14.3 3.5v17'), C(9.7, 10.8, 1.6, true), C(14.3, 15.3, 1.6, true)],
  bulb: [P('M9 17.5h6M10 20.5h4'), P('M12 3.5a6 6 0 0 0-3.6 10.8c.5.4.8 1 .8 1.6v1.6h5.6v-1.6c0-.6.3-1.2.8-1.6A6 6 0 0 0 12 3.5z')],
  tap: [C(12, 12, 3, true), C(12, 12, 6.5), P('M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2')],
  camera: [R(3, 6.5, 13, 11, 2), P('M16 10.5l5-3v9l-5-3')],
  pedal: [P('M5 19.5h14'), P('M7.5 19.5l3-13.5a1.5 1.5 0 0 1 3 0l3 13.5')],
  search: [C(10.5, 10.5, 6), P('M15 15l5.5 5.5')],
  sun: [C(12, 12, 4), P('M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6')],
  moon: [P('M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z')],
  system: [R(3, 4.5, 18, 12, 2), P('M8.5 20h7M12 16.5V20')],
  flame: [P('M12 21a6 6 0 0 0 6-6c0-3.5-2.5-5.5-3.5-9-1.6 1.7-2 3.3-2 4.6C11 9.5 10 8 10 6c-2.5 2-4 5-4 9a6 6 0 0 0 6 6z')],
  trophy: [P('M7.5 4h9v5a4.5 4.5 0 0 1-9 0z'), P('M7.5 6H4.5a3 3 0 0 0 3 4M16.5 6h3a3 3 0 0 1-3 4'), P('M12 13.5V17M8.5 20.5h7M9.5 17h5v3.5h-5z')],
  check: [P('M5 12.5l4.5 4.5L19 7.5')],
  close: [P('M6 6l12 12M18 6L6 18')],
  note: [P('M9 18V5.5l10-2V16'), C(6.5, 18, 2.5, true), C(16.5, 16, 2.5, true)],
  repeat: [P('M4.5 11V9.5A3.5 3.5 0 0 1 8 6h11.5'), P('M16.5 3l3 3-3 3'), P('M19.5 13v1.5A3.5 3.5 0 0 1 16 18H4.5'), P('M7.5 21l-3-3 3-3')],
  voice: [P('M4 10v4M8 7v10M12 4v16M16 8v8M20 10.5v3')],
  health: [P('M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z'), P('M8 12h2.3l1.2-2 1.6 4 1.2-2H16')],
  pencil: [P('M15.5 4.5l4 4L9 19H5v-4z'), P('M13.5 6.5l4 4')],
  keyboard: [R(2.5, 6, 19, 12, 2), P('M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01M7 14h10')],
  midi: [C(12, 12, 8.5), C(8, 11, 1, true), C(16, 11, 1, true), C(9.5, 15, 1, true), C(14.5, 15, 1, true), C(12, 8, 1, true)],
  sparkle: [P('M12 3.5l2 6.5 6.5 2-6.5 2-2 6.5-2-6.5-6.5-2 6.5-2z')],
  wave: [P('M3 12c2-5 4-5 6 0s4 5 6 0 4-5 6 0')],
};

/** Crea un <svg> de icono. Decorativo por defecto (aria-hidden). */
export function icon(name, { size = 20, label } = {}) {
  const spec = ICONS[name];
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('width', size); s.setAttribute('height', size);
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor');
  s.setAttribute('stroke-width', '1.75'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
  s.setAttribute('class', 'ico');
  if (label) { s.setAttribute('role', 'img'); s.setAttribute('aria-label', label); } else s.setAttribute('aria-hidden', 'true');
  for (const [tag, attrs] of spec || []) {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    s.append(el);
  }
  return s;
}

// Emoji o símbolo al inicio (o al final) de un texto → icono. Así toda la app usa el mismo juego de iconos.
const EMOJI = {
  '▶': 'play', '⏸': 'pause', '⏹': 'stop', '◀': 'left', '🔊': 'volume', '🎹': 'piano', '🎸': 'guitar', '🎡': 'wheel',
  '🎤': 'mic', '🎯': 'target', '🎨': 'palette', '🔤': 'type', '🔒': 'lock', '🗑': 'trash', '🧠': 'book', '✋': 'chord',
  '💡': 'bulb', '🥁': 'metronome', '👆': 'tap', '🎥': 'camera', '🦶': 'pedal', '🔍': 'search', '☀': 'sun', '☾': 'moon',
  '🔥': 'flame', '🏆': 'trophy', '✔': 'check', '✓': 'check', '🎵': 'note', '🔁': 'repeat', '🎭': 'voice', '📚': 'book',
  '🩺': 'health', '✏': 'pencil', '♩': 'note',
};
const LEAD = new RegExp(`^(${Object.keys(EMOJI).join('|')})️?\s*`, 'u');
const TRAIL = /\s+▶$/u;
const PARTY = /\s*🎉️?/gu;

/** Convierte un texto en nodos: icono inicial + texto, o texto + flecha final. null si no hay nada que convertir. */
export function iconize(text) {
  if (typeof text !== 'string') return null;
  const m = LEAD.exec(text);
  const trail = !m && TRAIL.test(text);
  const party = text.includes('🎉');
  if (!m && !trail && !party) return null;
  let rest = text.replace(PARTY, '');
  const out = [];
  if (m) { out.push(icon(EMOJI[m[1]])); rest = rest.slice(m[0].length); }
  if (trail) rest = rest.replace(TRAIL, '');
  if (rest) out.push(document.createTextNode(rest));
  if (trail) out.push(icon('next'));
  return out;
}

/** Cambia la etiqueta de un botón conservando el icono (equivale a textContent con emojis). */
export function setLabel(el, text) { el.replaceChildren(...(iconize(text) || [text])); }

export const ICON_NAMES = Object.keys(ICONS);
