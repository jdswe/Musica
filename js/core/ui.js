// Utilidades DOM seguras: el texto siempre va por textContent.
import { pcName, keyUsesFlats } from './theory.js';
import { naming } from './store.js';
import { iconize } from './icons.js';
export { icon, setLabel } from './icons.js';

let fieldSeq = 0;
/** h('div.clase#id', {attrs, on:{click}}, ...hijos) */
export function h(tag, props = {}, ...children) {
  if (props == null || typeof props !== 'object' || props instanceof Node || Array.isArray(props)) { children.unshift(props); props = {}; }
  const [, name = 'div', rest = ''] = /^([a-z0-9-]*)(.*)$/i.exec(tag);
  const el = name === 'svg' || props.svg ? document.createElementNS('http://www.w3.org/2000/svg', name) : document.createElement(name);
  for (const m of rest.matchAll(/([.#])([\w-]+)/g)) m[1] === '.' ? el.classList.add(m[2]) : (el.id = m[2]);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false || k === 'svg') continue;
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
    // Object.assign ignora las variables CSS (--c, --off…): esas van con setProperty.
    else if (k === 'style' && typeof v === 'object') for (const [sk, sv] of Object.entries(v)) { if (sk.startsWith('--')) el.style.setProperty(sk, sv); else el.style[sk] = sv; }
    else if (k === 'class') String(v).split(' ').filter(Boolean).forEach((c) => el.classList.add(c));
    else if (k === 'text') el.textContent = v;
    else if (typeof v === 'string' && v.startsWith('var(')) el.style.setProperty(k === 'stop-color' ? 'stop-color' : k, v); // tokens de tema en SVG
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    if (c instanceof Node) { el.append(c); continue; }
    const nodes = iconize(String(c));
    if (nodes) el.append(...nodes); else el.append(document.createTextNode(String(c)));
  }
  // Botón que solo tiene un icono: necesita nombre accesible
  if ((name === 'button' || el.getAttribute('role') === 'button') && !el.textContent.trim() && !el.hasAttribute('aria-label')) el.setAttribute('aria-label', 'Reproducir');
  // Campos de formulario: el navegador pide id o name (autocompletado y avisos de DevTools)
  if ((name === 'input' || name === 'select' || name === 'textarea') && !el.id && !el.name) el.name = 'f' + (++fieldSeq);
  return el;
}

export function svg(tag, attrs = {}, ...children) { return h(tag, { ...attrs, svg: true }, ...children); }

export function toast(msg, kind = 'info') {
  const t = h('div.toast.' + kind, { role: 'status' }, msg);
  document.body.append(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, 2600);
}

/** Nombre de nota según la preferencia global (Do/C) y la tonalidad. */
export function nn(pc, { flats = false, both = false } = {}) {
  const latin = pcName(pc, { flats, naming: 'latin' });
  const eng = pcName(pc, { flats, naming: 'english' }).replace('#', '♯').replace(/(?<=[A-G])b/, '♭');
  if (both) return naming() === 'latin' ? `${latin} (${eng})` : `${eng} (${latin})`;
  return naming() === 'latin' ? latin : eng;
}
/** Convierte un nombre de acorde en inglés ("F#m7") al sistema elegido. */
export function chordLabel(name) {
  const m = /^([A-G])([#b]?)(.*)$/.exec(name);
  if (!m) return name;
  let rest = m[3].replace(/\/([A-G])([#b]?)/, (_, l, a) => '/' + label(l, a));
  function label(l, a) { const x = a === '#' ? '♯' : a === 'b' ? '♭' : ''; return naming() === 'latin' ? { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' }[l] + x : l + x; }
  return label(m[1], m[2]) + rest;
}
export const flatsFor = keyUsesFlats;

export function section(title, intro, ...children) {
  return h('section.panel', h('h2', title), intro ? h('p.lead', intro) : null, ...children);
}

export function tabs(items, onChange) {
  const bar = h('div.tabs', { role: 'tablist' });
  items.forEach((it, i) => {
    const b = h('button.tab', { role: 'tab', 'aria-selected': i === 0 ? 'true' : 'false', on: { click: () => select(i) } }, it.label);
    bar.append(b);
  });
  function select(i) {
    [...bar.children].forEach((b, j) => b.setAttribute('aria-selected', String(i === j)));
    onChange(items[i], i);
  }
  return { el: bar, select };
}
