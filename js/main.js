import { audio, setVolume } from './core/audio.js';
import * as store from './core/store.js';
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
const titles = { ruta: 'Ruta', teoria: 'Teoría', rueda: 'Rueda de tonalidades', piano: 'Piano 3D', guitarra: 'Guitarra', ritmo: 'Ritmo', oido: 'Oído', canto: 'Canto' };

const app = document.getElementById('app');
let current = null, token = 0;

async function render() {
  const [, name = 'ruta', ...rest] = location.hash.replace(/^#\/?/, '#').split(/[#/]/);
  const route = routes[name] ? name : 'ruta';
  const my = ++token;
  if (current?.unmount) { try { current.unmount(); } catch (e) { console.error(e); } }
  current = null;
  document.querySelectorAll('.nav a').forEach((a) => a.classList.toggle('active', a.dataset.route === route));
  document.querySelectorAll('.nav a').forEach((a) => a.toggleAttribute('aria-current', a.dataset.route === route));
  app.replaceChildren();
  try {
    const mod = await routes[route]();
    if (my !== token) return;
    const view = document.createElement('div');
    view.className = 'view';
    app.append(view);
    current = (await mod.mount(view, rest)) || null;
    document.title = `${titles[route]} · Escuela de Música 3D`;
    window.scrollTo({ top: 0 });
  } catch (e) {
    console.error(e);
    app.textContent = 'No se pudo cargar esta sección. Recarga la página.';
  }
}
window.addEventListener('hashchange', render);

// Preferencia Do/C
const namingBtn = document.getElementById('naming');
function paintNaming() { namingBtn.textContent = store.naming() === 'latin' ? 'Do Re Mi' : 'C D E'; }
namingBtn.addEventListener('click', () => {
  store.update((s) => { s.prefs.naming = s.prefs.naming === 'latin' ? 'english' : 'latin'; });
  paintNaming(); render();
});
paintNaming();

// Volumen
const vol = document.getElementById('volume');
vol.addEventListener('input', () => setVolume(Number(vol.value)));

// Activar audio en el primer gesto (política de reproducción automática de los navegadores)
const unlock = () => { audio(); setVolume(Number(vol.value)); window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
window.addEventListener('pointerdown', unlock);
window.addEventListener('keydown', unlock);

startStage(document.getElementById('stage'));
render();
