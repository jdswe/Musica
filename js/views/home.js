// Inicio: presentación, plan diario y ruta de aprendizaje con progreso.
import { h, icon } from '../core/ui.js';
import { get, update, reset } from '../core/store.js';
import { audio, chord as playChord, now } from '../core/audio.js';
import { keyboardMap } from './components.js';

const TRACKS = [
  { id: 'base', icon: 'book', name: 'Teoría y oído (base de todo)', levels: [
    ['Nivel 1 · Fundamentos', [['Leer las 7 notas en Do Re Mi y en letras', '#/teoria'], ['Leer notas en clave de Sol (racha de 20)', '#/teoria'], ['Entender tono y semitono', '#/teoria'], ['Escala mayor: T T S T T T S', '#/teoria'], ['Oído: 80 % en "Mayor o menor"', '#/oido']]],
    ['Nivel 2 · Armonía básica', [['Acordes mayores y menores', '#/teoria'], ['Saber los 7 acordes de Do, Sol y Re mayor', '#/rueda'], ['Escala menor y relativas', '#/teoria'], ['Oído: intervalos 2ª, 3ª, 5ª y 8ª', '#/oido']]],
    ['Nivel 3 · Tonalidades', [['Las 12 tonalidades en la rueda', '#/rueda'], ['Transportar una canción y elegir cejilla', '#/rueda'], ['Reconocer I–V–vi–IV de oído', '#/oido'], ['Grados de oído (1–7) con 70 %', '#/oido']]],
    ['Nivel 4 · Músico completo', [['Modos y pentatónicas', '#/teoria'], ['Leer una partitura completa con el cursor', '#/teoria'], ['Sacar una canción de oído completa', '#/oido']]],
  ] },
  { id: 'piano', icon: 'piano', name: 'Piano', levels: [
    ['Nivel 1 · Orientación', [['Encontrar todos los Do del teclado', '#/piano'], ['Posición de 5 dedos (Do-Sol) con cada mano', '#/piano'], ['Tocar Do mayor con digitación correcta', '#/piano']]],
    ['Nivel 2 · Acordes', [['Acordes I–IV–V en Do, Sol y Fa', '#/piano'], ['Inversiones de Do, Fa y Sol', '#/piano'], ['Progresión pop con mano izquierda en bajo', '#/rueda']]],
    ['Nivel 3 · Independencia', [['Escalas de Sol, Re, La y Fa (manos separadas)', '#/piano'], ['Melodía con derecha + acordes con izquierda', '#/piano'], ['Pentatónica e improvisación sencilla', '#/piano']]],
    ['Nivel 4 · Repertorio', [['Las 12 escalas mayores', '#/piano'], ['Acordes de séptima (maj7, m7, 7)', '#/piano'], ['Acompañar una canción con pedal y ritmo', '#/piano']]],
  ] },
  { id: 'guitar', icon: 'guitar', name: 'Guitarra acústica', levels: [
    ['Nivel 1 · Primeros acordes', [['Afinar la guitarra', '#/guitarra'], ['Mim, Lam, Do, Sol, Re limpios', '#/guitarra'], ['Rasgueo "cuatro abajos" cambiando acordes', '#/guitarra']]],
    ['Nivel 2 · Ritmo', [['Rasgueo pop D-DU-UDU a 80 bpm', '#/guitarra'], ['Arpegio p-i-m-a', '#/guitarra'], ['Vals 3/4 y balada 6/8', '#/guitarra'], ['Primera canción completa con capo', '#/rueda']]],
    ['Nivel 3 · Cejilla', [['Fa con cejilla y Sim', '#/guitarra'], ['Formas móviles de Mi y La', '#/guitarra'], ['Notas de la 6ª y 5ª cuerda', '#/guitarra']]],
    ['Nivel 4 · Solista', [['Pentatónica menor caja 1 y 2', '#/guitarra'], ['Ritmos latinos (cumbia, vallenato, reggae)', '#/guitarra'], ['Travis picking', '#/guitarra']]],
  ] },
  { id: 'voice', icon: 'mic', name: 'Canto', levels: [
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

  const kb = (...keys) => keys.map((k) => h('kbd.kbd', k));
  const START = [
    { icon: 'book', name: 'Teoría', href: '#/teoria', text: 'Curso de 23 lecciones con partitura, piano y guitarra sincronizados.' },
    { icon: 'piano', name: 'Piano', href: '#/piano', text: 'Piano de 88 teclas. Tócalo con el ratón, el teclado del PC o uno MIDI.' },
    { icon: 'guitar', name: 'Guitarra', href: '#/guitarra', text: 'Mástil, acordes con diagrama, rasgueos con metrónomo y afinador.' },
    { icon: 'metronome', name: 'Ritmo', href: '#/ritmo', text: 'Mira cada golpe mientras suena: pop, cumbia, reggaetón, vals y más.' },
    { icon: 'ear', name: 'Oído', href: '#/oido', text: 'Ejercicios con puntuación: mayor o menor, intervalos y acordes.' },
    { icon: 'mic', name: 'Canto', href: '#/canto', text: 'Afinador de voz, tu tipo de voz, calentamientos y técnica.' },
  ];

  root.append(
    h('div.modules',
      h('section.hero.span-7',
        h('h1', 'Aprende música tocándola.'),
        h('p.lead', 'Piano, guitarra, canto, ritmo y oído en un solo lugar. Todo suena, todo se toca y cada nota tiene el mismo color en todos los instrumentos.'),
        h('div.hero-actions',
          h('button.btn.primary.big', { on: { click: hello } }, '🔊 Escuchar un ejemplo'),
          h('a.btn.big', { href: '#/teoria' }, '📚 Empezar el curso'))),
      h('section.panel.span-5',
        h('div.module-head', h('span.ico-badge', icon('keyboard')), h('div', h('h2', 'Toca con tu teclado'), h('p', 'Sirve el del portátil o uno externo.'))),
        keyboardMap(),
        h('dl.keys-legend',
          h('dt', kb('Z', 'X', 'C', 'V', 'B', 'N', 'M')), h('dd', 'Teclas blancas: Do Re Mi Fa Sol La Si'),
          h('dt', kb('S', 'D', 'G', 'H', 'J')), h('dd', 'Teclas negras'),
          h('dt', kb('Q', 'W', 'E', 'R', 'T', 'Y', 'U')), h('dd', 'La octava siguiente, más aguda'),
          h('dt', kb('←', '→')), h('dd', 'Cambiar de octava'),
          h('dt', kb('Espacio')), h('dd', 'Pedal')))),
    h('section.home-start', h('h2', 'Elige por dónde empezar'),
      h('div.start-grid', START.map((x) => h('a.start-card', { href: x.href }, h('span.ico-badge', icon(x.icon, { size: 22 })), h('h3', x.name), h('p', x.text), h('span.start-go', 'Abrir', icon('right', { size: 16 })))))),
    h('div.modules',
      h('section.panel.span-5',
        h('div.module-head', h('span.ico-badge', icon('target')), h('div', h('h2', 'Tu progreso'), h('p', pct))),
        h('div.progress', { style: { margin: '0 0 24px' } }, bar),
        h('h3', 'Plan diario de 30 minutos'),
        h('ol.day-plan',
          h('li', h('b', '5 min · Oído.'), ' Un ejercicio de la sección Oído.'),
          h('li', h('b', '5 min · Voz.'), ' Respiración y un calentamiento.'),
          h('li', h('b', '15 min · Instrumento.'), ' El siguiente hito de tu ruta en guitarra o piano.'),
          h('li', h('b', '5 min · Teoría.'), ' Una lección o cinco minutos de lectura de notas.')),
        h('p.small.muted', '20 minutos cada día enseñan más que 3 horas el domingo: la música se aprende repitiendo con pausas.')),
      h('section.span-7.route',
        h('div.module-head', h('span.ico-badge', icon('route')), h('div', h('h2', 'Tu ruta'), h('p', 'Marca cada hito cuando te salga sin errores. Se guarda en este navegador.'))),
        h('div.grid.g2', TRACKS.map((t) => h('section.panel.track',
          h('h3', icon(t.icon, { size: 22 }), t.name),
          ...t.levels.map((lv, li) => h('details.level', { open: li === 0 || null },
            h('summary', lv[0]),
            ...lv[1].map(([txt, href], i) => {
              const id = `${t.id}-${li}-${i}`;
              const cb = h('input', { type: 'checkbox', checked: st.roadmap[id] || null });
              cb.addEventListener('change', () => { update((s) => { s.roadmap[id] = cb.checked; }); paintPct(); });
              return h('label.check', cb, h('span', txt, h('a', { href, 'aria-label': 'Ir a ' + txt }, 'Abrir')));
            })))))))),
    h('section.panel', h('h2', 'Cómo funciona'),
      h('div.grid.g4',
        h('div.card', h('h3', '🎨 Un color por nota'), h('p.small', 'Do es amarillo, Sol naranja, Re rojo… en la rueda, el piano, la guitarra, la partitura y el afinador.')),
        h('div.card', h('h3', '🔤 Do o C'), h('p.small', 'Arriba a la derecha eliges nombres latinos (Do Re Mi) o letras (C D E). Los cancioneros de internet usan letras.')),
        h('div.card', h('h3', '🔒 Privado'), h('p.small', 'Tu progreso se queda en este navegador. El micrófono se analiza en tu equipo y nunca se graba ni se envía.')),
        h('div.card', h('h3', '🎯 Afinado a 440 Hz'), h('p.small', 'Todo suena afinado a La = 440 Hz, el estándar internacional, igual que un piano o una guitarra bien afinados.'))),
      h('div.row', { style: { marginTop: '18px' } }, h('button.btn.ghost', { on: { click: () => { if (confirm('¿Borrar todo tu progreso guardado en este navegador? No se puede deshacer.')) { reset(); location.reload(); } } } }, '🗑 Borrar mi progreso'))),
  );
  paintPct();
}
