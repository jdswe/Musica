// Entrenamiento auditivo con puntaje guardado.
import { h, nn, chordLabel, toast } from '../core/ui.js';
import * as T from '../core/theory.js';
import { audio, piano, chord as playChord, melody, now } from '../core/audio.js';
import { get, update } from '../core/store.js';

const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const rint = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));

const INTERVAL_SONGS = {
  1: 'Tema de "Tiburón" (2 notas que se acercan)', 2: 'Inicio de "Cumpleaños feliz" (Fe-liz)', 3: 'Canción de cuna de Brahms (inicio)',
  4: '"Oh When the Saints" (Oh when)', 5: '"Aquí viene la novia" / marcha nupcial', 6: 'Inicio de "María" (West Side Story)',
  7: 'Tema de "Star Wars" (primer salto)', 8: '"The Entertainer" (3ª a 4ª nota)', 9: '"My Bonnie Lies Over the Ocean" (My Bon-)',
  10: 'Inicio de "Star Trek" (serie original)', 11: '"Take On Me" (estribillo, salto hacia arriba)', 12: '"Somewhere Over the Rainbow" (Some-where)',
};

const EXERCISES = [
  {
    id: 'mm', title: 'Mayor o menor', level: 1,
    intro: 'Escucha el acorde. ¿Suena alegre/luminoso (mayor) o triste/oscuro (menor)?',
    options: () => [{ v: '', label: '☀ Mayor' }, { v: 'm', label: '☾ Menor' }],
    make: () => { const r = rint(48, 60), v = rnd(['', 'm']); return { answer: v, play: () => playChord(T.voiceChord(r % 12, v, r - (r % 12)).concat([r + 12]), { dur: 1.8, arp: 0.0 }), explain: v === '' ? 'Mayor: tercera de 4 semitonos.' : 'Menor: tercera de 3 semitonos (la nota del medio más baja).' }; },
  },
  {
    id: 'int', title: 'Intervalos', level: 2,
    intro: 'Suenan dos notas seguidas. ¿Qué distancia hay entre ellas? Usa las canciones de referencia para recordarlas.',
    options: () => [2, 3, 4, 5, 7, 12].map((st) => ({ v: st, label: T.INTERVALS[st].name })),
    allOptions: () => T.INTERVALS.slice(1).map((i) => ({ v: i.st, label: i.name })),
    make: (opts) => { const st = rnd(opts.map((o) => o.v)); const a = rint(55, 67); return { answer: st, play: () => melody([a, a + st], { step: 0.7, dur: 0.65 }), replayHarm: () => playChord([a, a + st], { dur: 1.5 }), explain: `${T.INTERVALS[st].name} (${st} semitonos). Referencia: ${INTERVAL_SONGS[st] ?? '—'}` }; },
  },
  {
    id: 'chord', title: 'Tipos de acorde', level: 3,
    intro: 'Identifica el tipo de acorde. Escucha también el arpegio (las notas una por una).',
    options: () => ['', 'm', 'dim', 'aug', '7', 'maj7', 'm7', 'sus4'].map((s) => ({ v: s, label: T.CHORDS[s].name })),
    make: (opts) => { const s = rnd(opts.map((o) => o.v)); const r = rint(52, 62); const ms = T.CHORDS[s].st.map((x) => r + x); return { answer: s, play: () => { playChord(ms, { arp: 0.28, dur: 2.4 }); }, explain: `${T.CHORDS[s].name}: suena ${T.CHORDS[s].feel}.` }; },
  },
  {
    id: 'degree', title: '¿Qué nota de la escala es?', level: 3,
    intro: 'Primero suena la tonalidad (I–IV–V–I) para que tu oído sepa dónde está "casa". Luego una nota: ¿qué grado es? Este es el método que usan los músicos para sacar canciones de oído.',
    options: () => [1, 2, 3, 4, 5, 6, 7].map((d) => ({ v: d, label: ['1 · casa (Do)', '2 (Re)', '3 (Mi)', '4 (Fa)', '5 (Sol)', '6 (La)', '7 (Si)'][d - 1] })),
    make: (opts) => {
      const d = rnd(opts.map((o) => o.v)); const tonic = rint(55, 62);
      const st = T.SCALES.major.steps;
      return {
        answer: d,
        play: () => {
          const t0 = now() + 0.05;
          [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]].forEach((c, i) => playChord(c.map((x) => tonic - 12 + x), { when: t0 + i * 0.55, dur: 0.5, vel: 0.5 }));
          piano(tonic + st[d - 1], { when: t0 + 2.6, dur: 1.2 });
        },
        explain: `Era el grado ${d}. Sensación: ${['reposo total', 'quiere bajar a 1', 'estable y dulce', 'quiere bajar al 3', 'estable, pero firme', 'nostálgico', 'muy tenso: quiere subir a 1'][d - 1]}.`,
        labelFix: true, tonic,
      };
    },
  },
  {
    id: 'prog', title: 'Progresiones', level: 4,
    intro: 'Escucha 4 acordes. ¿Cuál progresión es? (Todas en la misma tonalidad.)',
    options: () => [
      { v: 'I-V-vi-IV', label: 'I – V – vi – IV (pop)' }, { v: 'I-IV-V-I', label: 'I – IV – V – I' },
      { v: 'vi-IV-I-V', label: 'vi – IV – I – V' }, { v: 'I-vi-IV-V', label: 'I – vi – IV – V' }],
    make: (opts) => {
      const v = rnd(opts.map((o) => o.v)); const tonic = rnd([0, 2, 5, 7]);
      const map = { I: 0, ii: 1, iii: 2, IV: 3, V: 4, vi: 5 };
      const dia = T.diatonicChords(tonic);
      return { answer: v, play: () => { const t0 = now() + 0.05; v.split('-').forEach((g, i) => { const c = dia[map[g]]; const ms = T.voiceChord(c.root, c.quality, 52); playChord([ms[0] - 12, ...ms], { when: t0 + i * 0.95, dur: 0.9, vel: 0.55 }); }); }, explain: `Era ${v.replaceAll('-', ' – ')} en ${T.keyName(tonic, 'major', 'latin')}: ${v.split('-').map((g) => chordLabel(dia[map[g]].name)).join(' – ')}.` };
    },
  },
  {
    id: 'note', title: 'Nombra la nota (oído absoluto/relativo)', level: 5,
    intro: 'Suena primero el Do de referencia y luego otra nota de la octava. ¿Cuál es? (Con práctica, entrenas el oído relativo.)',
    options: () => [0, 2, 4, 5, 7, 9, 11].map((pc) => ({ v: pc, label: nn(pc) })),
    allOptions: () => [...Array(12).keys()].map((pc) => ({ v: pc, label: nn(pc) })),
    make: (opts) => { const pc = rnd(opts.map((o) => o.v)); return { answer: pc, play: () => { const t0 = now() + 0.05; piano(60, { when: t0, dur: 0.8 }); piano(60 + pc, { when: t0 + 1.1, dur: 1.2 }); }, explain: `Era ${nn(pc, { both: true })}, a ${pc} semitonos del Do.` }; },
  },
];

export function mount(root) {
  let ex = EXERCISES[0], q = null, answered = false, hard = false;
  const scoreEl = h('div.score');
  const qEl = h('div.ear-q');
  const optsEl = h('div.ear-opts');
  const fb = h('div', { 'aria-live': 'polite', style: { minHeight: '3em', textAlign: 'center' } });
  const exBtns = EXERCISES.map((e) => h('button.btn', { 'aria-pressed': String(e === ex), on: { click: () => { ex = e; exBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(EXERCISES[i] === ex))); start(); } } }, `${e.title}`));
  const hardBtn = h('button.btn', { 'aria-pressed': 'false', on: { click: () => { hard = !hard; hardBtn.setAttribute('aria-pressed', String(hard)); start(); } } }, '🔥 Más opciones');

  function stats() { return get().ear[ex.id] || { ok: 0, total: 0, streak: 0, best: 0 }; }
  function paintScore() {
    const s = stats();
    scoreEl.replaceChildren(h('span', `✔ ${s.ok}/${s.total}`), h('span', `🔥 Racha: ${s.streak}`), h('span', `🏆 Mejor racha: ${s.best}`),
      h('span', s.total ? `${Math.round((s.ok / s.total) * 100)}% acierto` : ''));
  }
  function options() { return hard && ex.allOptions ? ex.allOptions() : ex.options(); }
  function next() {
    answered = false; fb.textContent = '';
    const opts = options();
    q = ex.make(opts);
    optsEl.replaceChildren(...opts.map((o) => h('button.btn', { on: { click: (e) => answer(o, e.currentTarget) } }, o.label)));
    audio(); q.play();
  }
  function answer(o, btn) {
    if (!q || answered) return;
    answered = true;
    const ok = o.v === q.answer;
    btn.classList.add(ok ? 'ok' : 'bad');
    if (!ok) [...optsEl.children].forEach((b, i) => { if (options()[i].v === q.answer) b.classList.add('ok'); });
    update((s) => {
      const st = s.ear[ex.id] || { ok: 0, total: 0, streak: 0, best: 0 };
      st.total++; if (ok) { st.ok++; st.streak++; st.best = Math.max(st.best, st.streak); } else st.streak = 0;
      s.ear[ex.id] = st;
    });
    fb.replaceChildren(h('p', h('b', ok ? '¡Correcto! ' : 'Casi. '), q.explain), h('button.btn.primary', { on: { click: next } }, 'Siguiente ▶'));
    paintScore();
  }
  function start() {
    qEl.replaceChildren(h('h2', ex.title), h('p.muted', ex.intro),
      h('div.row', { style: { justifyContent: 'center' } },
        h('button.btn.primary.big', { on: { click: () => (q ? (audio(), q.play()) : next()) } }, '🔊 Escuchar'),
        h('button.btn', { on: { click: next } }, '⟳ Nueva pregunta'),
        ex.id === 'int' ? h('button.btn', { on: { click: () => q?.replayHarm?.() } }, '🎵 Juntas') : null,
        ex.allOptions ? hardBtn : null));
    q = null; optsEl.replaceChildren(...options().map((o) => h('button.btn', { disabled: true }, o.label)));
    fb.replaceChildren(h('p.muted', 'Pulsa "Nueva pregunta" para comenzar.'));
    paintScore();
  }

  root.append(
    h('h1', 'Entrena tu oído'),
    h('p.lead', 'El oído se entrena como un músculo: 10 minutos diarios hacen magia. Empieza por "Mayor o menor" y avanza cuando aciertes más del 80 %.'),
    h('section.panel', h('div.row', exBtns), h('div', { style: { marginTop: '10px' } }, scoreEl)),
    h('section.panel', qEl, optsEl, h('div', { style: { marginTop: '18px' } }, fb)),
    referenceCard());
  start();
}

function referenceCard() {
  return h('section.panel',
    h('h2', 'Canciones para recordar intervalos'),
    h('p.muted', 'Asocia cada distancia con el inicio de una melodía conocida (subiendo). Pulsa para oír el intervalo desde Do.'),
    h('table.t', h('tbody', Object.entries(INTERVAL_SONGS).map(([st, song]) => h('tr',
      h('td', h('button.btn', { on: { click: () => { audio(); melody([60, 60 + Number(st)], { step: 0.6 }); } } }, '▶')),
      h('td', h('b', T.INTERVALS[st].name)), h('td.muted', `${st} semitonos`), h('td', song))))),
    h('div.tip', h('b', 'Cómo saber en qué tono está una canción de oído: '), '1) Escucha y busca la nota donde la melodía "descansa" (casi siempre al final del coro). 2) Encuéntrala en el piano o la guitarra tarareándola hasta que coincida. 3) Esa es la tónica. 4) Toca el acorde mayor y el menor de esa nota: el que encaje es el modo de la canción. 5) Abre la Rueda en esa tonalidad: ahí están los acordes probables.'));
}
