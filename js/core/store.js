// Progreso y preferencias en el navegador. Sin datos personales.
const KEY = 'musica3d:v1';
const DEFAULT = { prefs: { naming: 'latin' }, roadmap: {}, lessons: {}, ear: {}, vocalRange: null, rhythm: { best: null } };
let state = load();
const subs = new Set();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULT);
    const data = JSON.parse(raw);
    return { ...structuredClone(DEFAULT), ...data, prefs: { ...DEFAULT.prefs, ...(data.prefs || {}) } };
  } catch {
    return structuredClone(DEFAULT);
  }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* almacenamiento bloqueado o lleno: seguir en memoria */ }
  subs.forEach((f) => f(state));
}
export const get = () => state;
export function update(fn) { fn(state); save(); }
export function subscribe(fn) { subs.add(fn); return () => subs.delete(fn); }
export function reset() { state = structuredClone(DEFAULT); save(); }
export const naming = () => state.prefs.naming;
