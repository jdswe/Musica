import { audio, setVolume } from './core/audio.js';
import * as store from './core/store.js';
import { icon } from './core/icons.js';
import { startStage } from './stage.js';

const routes = {
  ruta: () => import('./views/home.js'),
  teoria: () => import('./views/theory.js'),
  rueda: () => import('./views/wheel.js'),
  piano: () => import('./views/piano.js'),
  guitarra: () => import('./views/guitar.js'),
  ritmo: () => import('./views/rhythm.js'),
  oido: () => import('./views/ear.js'),
  canto: () => import('./views/voice.js'),
};

const app = document.getElementById('app');
let current = null, token = 0, lastRoute = null;

/**
 * Monta la vista del hash actual. keepScroll conserva la posición (al cambiar Do/C no se salta arriba).
 * Si el usuario navega mientras una vista carga, la vista vieja se desmonta igual (antes quedaba viva).
 */
async function render({ keepScroll = false } = {}) {
  const [, name = 'ruta', ...rest] = location.hash.replace(/^#\/?/, '#').split(/[#/]/);
  const route = routes[name] ? name : 'ruta';
  const my = ++token;
  const y = scrollY;
  if (current?.unmount) { try { current.unmount(); } catch (e) { console.error(e); } }
  current = null;
  document.querySelectorAll('.nav a').forEach((a) => {
    const on = a.dataset.route === route;
    a.classList.toggle('active', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  try {
    const mod = await routes[route]();
    if (my !== token) return;
    const view = document.createElement('div');
    view.className = 'view';
    app.replaceChildren(view);
    const mounted = (await mod.mount(view, rest)) || null;
    if (my !== token) { mounted?.unmount?.(); return; }
    current = mounted;
    // Cabecera común: el título y la introducción de cada vista forman el mismo bloque.
    const h1 = view.querySelector(':scope > h1:first-child');
    if (h1) {
      const head = document.createElement('header'); head.className = 'page-head';
      const col = document.createElement('div');
      const lead = h1.nextElementSibling?.matches('.lead, p') ? h1.nextElementSibling : null;
      col.append(h1); if (lead) { lead.classList.add('lead'); col.append(lead); }
      head.append(col); view.prepend(head);
    }
    document.title = 'Music';
    if (keepScroll && route === lastRoute) window.scrollTo({ top: y }); else window.scrollTo({ top: 0 });
    lastRoute = route;
  } catch (e) {
    console.error(e);
    app.textContent = 'No se pudo cargar esta sección. Recarga la página.';
  }
}
window.addEventListener('hashchange', () => render());

// Iconos de la navegación (SVG propios, sin emojis)
document.querySelectorAll('.nav a').forEach((a) => a.prepend(icon(a.dataset.icon, { size: 20 })));
document.querySelector('.vol-ico').append(icon('volume', { size: 20 }));

// Nombres de notas: Do Re Mi / C D E
const latinBtn = document.getElementById('naming-latin'), engBtn = document.getElementById('naming-english');
function paintNaming() {
  const latin = store.naming() === 'latin';
  latinBtn.setAttribute('aria-pressed', String(latin)); engBtn.setAttribute('aria-pressed', String(!latin));
}
function setNaming(n) {
  if (store.naming() === n) return;
  store.update((s) => { s.prefs.naming = n; });
  paintNaming(); render({ keepScroll: true });
}
latinBtn.addEventListener('click', () => setNaming('latin'));
engBtn.addEventListener('click', () => setNaming('english'));
latinBtn.title = 'Do Re Mi'; engBtn.title = 'C D E';
paintNaming();

// Apariencia: Sistema / Claro / Oscuro (preferencia de este dispositivo)
const appearance = document.getElementById('appearance');
const themeIcons = { system: 'system', light: 'sun', dark: 'moon' };
appearance.querySelectorAll('button').forEach((b) => b.append(icon(themeIcons[b.dataset.theme], { size: 18 })));
function paintTheme() {
  const t = document.documentElement.dataset.theme;
  appearance.querySelectorAll('button').forEach((b) => { const on = b.dataset.theme === t; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
}
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('music:appearance', t); } catch { /* sin almacenamiento: vale para esta sesión */ }
  paintTheme(); window.dispatchEvent(new Event('themechange'));
}
appearance.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setTheme(b.dataset.theme); });
appearance.addEventListener('keydown', (e) => {
  const order = ['system', 'light', 'dark'];
  const i = order.indexOf(document.documentElement.dataset.theme);
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); setTheme(order[(i + 1) % 3]); appearance.querySelector(`[data-theme="${order[(i + 1) % 3]}"]`).focus(); }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); setTheme(order[(i + 2) % 3]); appearance.querySelector(`[data-theme="${order[(i + 2) % 3]}"]`).focus(); }
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => window.dispatchEvent(new Event('themechange')));
paintTheme();

// Volumen
const vol = document.getElementById('volume');
vol.addEventListener('input', () => setVolume(Number(vol.value)));

// Activar audio en el primer gesto (política de reproducción automática de los navegadores)
const unlock = () => { audio(); setVolume(Number(vol.value)); window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
window.addEventListener('pointerdown', unlock);
window.addEventListener('keydown', unlock);

startStage(document.getElementById('stage'));
render();
