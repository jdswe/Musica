// Inicio: presentación, plan diario y ruta de aprendizaje con progreso.
import { h } from '../core/ui.js';
import { get, update, reset } from '../core/store.js';
import { audio, chord as playChord, now } from '../core/audio.js';
import { keyboardMap } from './components.js';

const TRACKS = [
  { id: 'base', icon: '🧠', name: 'Teoría y oído (base de todo)', color: '#ffc46b', levels: [
    ['Nivel 1 · Fundamentos', [['Leer las 7 notas en Do Re Mi y en letras', '#/teoria'], ['Entender tono y semitono', '#/teoria'], ['Escala mayor: T T S T T T S', '#/teoria'], ['Oído: 80 % en "Mayor o menor"', '#/oido']]],
    ['Nivel 2 · Armonía básica', [['Acordes mayores y menores', '#/teoria'], ['Saber los 7 acordes de Do, Sol y Re mayor', '#/rueda'], ['Escala menor y relativas', '#/teoria'], ['Oído: intervalos 2ª, 3ª, 5ª y 8ª', '#/oido']]],
    ['Nivel 3 · Tonalidades', [['Las 12 tonalidades en la rueda', '#/rueda'], ['Transportar una canción y elegir cejilla', '#/rueda'], ['Reconocer I–V–vi–IV de oído', '#/oido'], ['Grados de oído (1–7) con 70 %', '#/oido']]],
    ['Nivel 4 · Músico completo', [['Modos y pentatónicas', '#/teoria'], ['Leer pentagrama básico', '#/teoria'], ['Sacar una canción de oído completa', '#/oido']]],
  ] },
  { id: 'piano', icon: '🎹', name: 'Piano', color: '#6bc5ff', levels: [
    ['Nivel 1 · Orientación', [['Encontrar todos los Do del teclado', '#/piano'], ['Posición de 5 dedos (Do-Sol) con cada mano', '#/piano'], ['Tocar Do mayor con digitación correcta', '#/piano']]],
    ['Nivel 2 · Acordes', [['Acordes I–IV–V en Do, Sol y Fa', '#/piano'], ['Inversiones de Do, Fa y Sol', '#/piano'], ['Progresión pop con mano izquierda en bajo', '#/rueda']]],
    ['Nivel 3 · Independencia', [['Escalas de Sol, Re, La y Fa (manos separadas)', '#/piano'], ['Melodía con derecha + acordes con izquierda', '#/piano'], ['Pentatónica e improvisación sencilla', '#/piano']]],
    ['Nivel 4 · Repertorio', [['Las 12 escalas mayores', '#/piano'], ['Acordes de séptima (maj7, m7, 7)', '#/piano'], ['Acompañar una canción con pedal y ritmo', '#/piano']]],
  ] },
  { id: 'guitar', icon: '🎸', name: 'Guitarra acústica', color: '#ff7a59', levels: [
    ['Nivel 1 · Primeros acordes', [['Afinar la guitarra', '#/guitarra'], ['Mim, Lam, Do, Sol, Re limpios', '#/guitarra'], ['Rasgueo "cuatro abajos" cambiando acordes', '#/guitarra']]],
    ['Nivel 2 · Ritmo', [['Rasgueo pop D-DU-UDU a 80 bpm', '#/guitarra'], ['Arpegio p-i-m-a', '#/guitarra'], ['Vals 3/4 y balada 6/8', '#/guitarra'], ['Primera canción completa con capo', '#/rueda']]],
    ['Nivel 3 · Cejilla', [['Fa con cejilla y Sim', '#/guitarra'], ['Formas móviles de Mi y La', '#/guitarra'], ['Notas de la 6ª y 5ª cuerda', '#/guitarra']]],
    ['Nivel 4 · Solista', [['Pentatónica menor caja 1 y 2', '#/guitarra'], ['Ritmos latinos (cumbia, vallenato, reggae)', '#/guitarra'], ['Travis picking', '#/guitarra']]],
  ] },
  { id: 'voice', icon: '🎤', name: 'Canto', color: '#ff5c8a', levels: [
    ['Nivel 1 · Conciencia', [['Respiración 4-4-8 durante una semana', '#/canto'], ['Medir y guardar mi rango', '#/canto'], ['Nota larga estable en el afinador (5 s)', '#/canto']]],
    ['Nivel 2 · Afinación', [['10 aciertos en "Repite la nota"', '#/canto'], ['Calentamiento completo 5 días seguidos', '#/canto'], ['Escala de 5 notas afinada', '#/canto']]],
    ['Nivel 3 · Registros', [['Sirenas sin cortes', '#/canto'], ['Voz mixta suave en mi zona aguda', '#/canto'], ['Cantar una canción en mi tono (transportada)', '#/rueda']]],
    ['Nivel 4 · Interpretación', [['Cantar y tocar acordes a la vez', '#/guitarra'], ['Dinámicas: suave/fuerte con control', '#/canto'], ['Grabarme y corregir afinación', '#/canto']]],
  ] },
];

export function mount(root) {
  const st = get();
  const allIds = TRACKS.flatMap((t) => t.levels.flatMap((l, li) => l[1].map((_, i) => `${t.id}-${li}-${i}`)));
  const doneCount = () => allIds.filter((id) => get().roadmap[id]).length;
  const bar = h('i', { style: { width: `${(doneCount() / allIds.length) * 100}%` } });
  const pct = h('span');
  const paintPct = () => { const d = doneCount(); bar.style.width = `${(d / allIds.length) * 100}%`; pct.textContent = `${d} de ${allIds.length} hitos (${Math.round((d / allIds.length) * 100)} %)`; };

  const hello = () => {
    audio(); const t0 = now();
    [[48, 60, 64, 67], [43, 59, 62, 67], [45, 57, 60, 64], [41, 57, 60, 65], [48, 60, 64, 67, 72]].forEach((c, i) => playChord(c, { when: t0 + i * 0.55, dur: i === 4 ? 2.2 : 0.6, arp: 0.03, vel: 0.55 }));
  };

  root.append(
    h('section.hero',
      h('div',
        h('h1', 'Aprende música ', h('span', 'desde cero'), ', tocando.'),
        h('p.lead', 'Piano 3D real, guitarra acústica, canto y oído en un solo lugar. Todo suena, todo se toca, y cada nota tiene su color en todos los instrumentos. Sigue la ruta y practica un poco cada día.'),
        h('div.hero-actions',
          h('button.btn.primary.big', { on: { click: hello } }, '🔊 Escuchar'),
          h('a.btn.big', { href: '#/piano' }, '🎹 Tocar el piano'),
          h('a.btn.big', { href: '#/rueda' }, '🎡 Rueda de tonalidades'))),
      h('div.panel',
        h('h3', '🎹 Cómo tocar con el teclado de tu PC'),
        h('p.small', 'Funciona igual con el teclado del portátil o con uno externo. Tus teclas son las del piano:'),
        keyboardMap(),
        h('p.small.muted', 'Fila Z-X-C-V-B-N-M = teclas blancas (Do Re Mi Fa Sol La Si). S, D, G, H, J = negras. Fila Q-W-E-R-T-Y-U = la siguiente octava. Flechas ←/→ cambian de octava y la barra espaciadora es el pedal.'))),
    h('section.panel',
      h('div.row', h('h2', { style: { margin: 0 } }, 'Tu progreso'), h('span.spacer'), pct),
      h('div.progress', { style: { margin: '12px 0' } }, bar),
      h('h3', 'Plan diario sugerido (30 min)'),
      h('ol.day-plan',
        h('li', h('b', '5 min · Oído'), ' — un ejercicio de la sección Oído.'),
        h('li', h('b', '5 min · Voz'), ' — respiración + un calentamiento.'),
        h('li', h('b', '15 min · Instrumento'), ' — guitarra (tu instrumento principal) o piano: el siguiente hito de tu ruta.'),
        h('li', h('b', '5 min · Teoría'), ' — una lección o repasar la rueda en una tonalidad nueva.')),
      h('p.small.muted', 'Mejor 20 minutos todos los días que 3 horas el domingo: el cerebro aprende música con repetición espaciada.')),
    h('div.grid.g2', TRACKS.map((t) => h('section.panel.track', { style: { '--c': t.color } },
      h('h3', h('span', t.icon), t.name),
      ...t.levels.map((lv, li) => h('details.level', { open: li === 0 || null },
        h('summary', lv[0]),
        ...lv[1].map(([txt, href], i) => {
          const id = `${t.id}-${li}-${i}`;
          const cb = h('input', { type: 'checkbox', checked: st.roadmap[id] || null });
          cb.addEventListener('change', () => { update((s) => { s.roadmap[id] = cb.checked; }); paintPct(); });
          return h('label.check', cb, h('span', txt, h('a', { href }, 'ir →')));
        })))))),
    h('section.panel', h('h2', 'Cómo usar esta escuela'),
      h('div.grid.g3',
        h('div.card', h('h3', '🎨 Colores = notas'), h('p.small', 'Cada nota tiene un color fijo (Do amarillo, Sol naranja, Re rojo…) en la rueda, el piano, la guitarra y el afinador. Tu memoria visual te ayuda a relacionarlo todo.')),
        h('div.card', h('h3', '🔤 Do o C'), h('p.small', 'Arriba a la derecha cambias entre nombres latinos (Do Re Mi) y anglosajones (C D E). Aprende ambos: los cancioneros de internet usan letras.')),
        h('div.card', h('h3', '🔒 Privado'), h('p.small', 'Tu progreso se guarda solo en este navegador. El micrófono se analiza en tu equipo y nunca se graba ni se envía.')),
        h('div.card', h('h3', '🎯 Afinación estándar'), h('p.small', 'Todo está afinado a La4 = 440 Hz (estándar internacional ISO 16), igual que un piano y una guitarra bien afinados.'))),
      h('div.row', { style: { marginTop: '14px' } }, h('button.btn.ghost', { on: { click: () => { if (confirm('¿Borrar todo tu progreso guardado en este navegador?')) { reset(); location.reload(); } } } }, '🗑 Reiniciar progreso'))),
  );
  paintPct();
}
