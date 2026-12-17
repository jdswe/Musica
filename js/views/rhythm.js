// Ritmo: figuras, compases, metrónomo y juego de pulso.
import { h, tabs, setLabel } from '../core/ui.js';
import { audio, click, Scheduler, at, now, piano } from '../core/audio.js';
import { update, get } from '../core/store.js';

const FIGURES = [
  { sym: '𝅝', name: 'Redonda', beats: 4, rest: '𝄻', say: '"Taaaa-a-a-a" (4 tiempos)' },
  { sym: '𝅗𝅥', name: 'Blanca', beats: 2, rest: '𝄼', say: '"Taa-a" (2 tiempos)' },
  { sym: '♩', name: 'Negra', beats: 1, rest: '𝄽', say: '"Ta" (1 tiempo)' },
  { sym: '♪', name: 'Corchea', beats: 0.5, rest: '𝄾', say: '"Ti" (½ tiempo: dos por tiempo)' },
  { sym: '𝅘𝅥𝅯', name: 'Semicorchea', beats: 0.25, rest: '𝄿', say: '"Ti-ki" (¼: cuatro por tiempo)' },
  { sym: '♩.', name: 'Negra con puntillo', beats: 1.5, rest: '', say: 'El puntillo suma la mitad: 1 + ½ = 1½' },
];
const SIGS = [
  { id: '2/4', beats: 2, per: 1, accent: [0], desc: 'Marchas, cumbia, polka: UN-dos.' },
  { id: '3/4', beats: 3, per: 1, accent: [0], desc: 'Vals, pasillo, ranchera: UN-dos-tres.' },
  { id: '4/4', beats: 4, per: 1, accent: [0], desc: 'Pop, rock, balada, reggaetón: el más común.' },
  { id: '6/8', beats: 6, per: 1, accent: [0, 3], desc: 'Baladas, bambuco (con cambios de acento), folk: UN-dos-tres-CUA-tro-cin.' },
];

export function mount(root) {
  root.append(h('h1', 'Ritmo y tiempo'), h('p.lead', 'El ritmo es lo que hace que la música "camine". Si tu ritmo es firme, hasta 3 acordes suenan profesionales. Aquí aprendes a contar, leer figuras y a llevar el pulso.'));
  const body = h('div');
  let un = null;
  const sections = [
    { label: '🥁 Metrónomo', render: metronome },
    { label: '♩ Figuras y compases', render: figures },
    { label: '🎯 Juego de pulso', render: tapGame },
  ];
  const tb = tabs(sections, (it) => { un?.(); un = null; body.replaceChildren(it.render((f) => { un = f; })); });
  root.append(tb.el, body);
  body.append(sections[0].render((f) => { un = f; }));
  return { unmount() { un?.(); } };
}

function metronome(setUn) {
  let sig = SIGS[2], sub = 1;
  const dots = h('div.beats');
  const bpm = h('input', { type: 'range', min: 30, max: 220, value: 80, style: { width: '100%' }, 'aria-label': 'Tempo en pulsos por minuto' });
  const bpmOut = h('div.big-num', '80');
  const tempoName = h('div.muted', { style: { textAlign: 'center' } });
  const btn = h('button.btn.primary.big', { on: { click: toggle } }, '▶ Iniciar');
  const sched = new Scheduler({ bpm: 80, stepsPerBeat: 1, onStep });
  function names(b) { return b < 60 ? 'Largo / Lento' : b < 76 ? 'Adagio (tranquilo)' : b < 108 ? 'Andante / Moderato (caminando)' : b < 132 ? 'Allegro (rápido)' : 'Presto (muy rápido)'; }
  function paint() {
    dots.replaceChildren(...Array.from({ length: sig.beats }, (_, i) => h('div.beat-dot' + (sig.accent.includes(i) ? '.acc' : ''))));
    bpmOut.textContent = bpm.value; tempoName.textContent = names(Number(bpm.value)) + ' · ' + sig.desc;
  }
  function onStep(step, time) {
    const beat = Math.floor(step / sub) % sig.beats, s = step % sub;
    if (s === 0) click({ when: time, accent: sig.accent.includes(beat) });
    else click({ when: time, vel: 0.35 });
    if (s === 0) at(time, () => [...dots.children].forEach((d, i) => d.classList.toggle('on', i === beat)));
  }
  function toggle() {
    if (sched.running) { sched.stop(); setLabel(btn, '▶ Iniciar'); [...dots.children].forEach((d) => d.classList.remove('on')); return; }
    audio(); sched.bpm = Number(bpm.value); sched.stepsPerBeat = sub; sched.start(); setLabel(btn, '⏸ Parar');
  }
  bpm.addEventListener('input', () => { sched.bpm = Number(bpm.value); paint(); });
  let taps = [];
  const tap = () => {
    const t = performance.now(); taps = taps.filter((x) => t - x < 3000); taps.push(t);
    if (taps.length >= 3) { const avg = (taps[taps.length - 1] - taps[0]) / (taps.length - 1); bpm.value = Math.round(60000 / avg); sched.bpm = Number(bpm.value); paint(); }
  };
  setUn(() => sched.stop());
  paint();
  return h('section.panel', { style: { maxWidth: '760px', margin: '0 auto' } },
    h('div.row', { style: { justifyContent: 'center' } }, SIGS.map((s) => h('button.btn', { 'aria-pressed': String(s === sig), on: { click: (e) => { sig = s; e.currentTarget.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); paint(); } } }, s.id))),
    dots, bpmOut, h('div.muted', { style: { textAlign: 'center' } }, 'pulsos por minuto (bpm)'), tempoName,
    h('div', { style: { margin: '16px 0' } }, bpm),
    h('div.row', { style: { justifyContent: 'center' } }, btn,
      h('label.field', 'Subdivisión', h('select', { on: { change: (e) => { sub = Number(e.target.value); sched.stepsPerBeat = sub; if (sched.running) { sched.stop(); sched.start(); } } } },
        h('option', { value: 1 }, 'Negras (1)'), h('option', { value: 2 }, 'Corcheas (1 y)'), h('option', { value: 3 }, 'Tresillos (1 y a)'), h('option', { value: 4 }, 'Semicorcheas (1 e y a)'))),
      h('button.btn', { on: { click: tap } }, '👆 Marcar tempo (toca 4 veces)')),
    h('div.tip', 'Practica todo LENTO con metrónomo, y sube 5 bpm solo cuando te salga 3 veces seguidas sin errores. La velocidad llega sola; la precisión no.'));
}

function figures() {
  const playFig = (f) => {
    audio();
    const beat = 0.6, t0 = now() + 0.05;
    for (let i = 0; i < 4; i++) click({ when: t0 + i * beat, accent: i === 0, vel: 0.5 });
    let t = 0;
    while (t < 4 - 1e-6) { piano(72, { when: t0 + t * beat, dur: Math.max(0.1, f.beats * beat - 0.05), vel: 0.7 }); t += f.beats; }
  };
  return h('div',
    h('section.panel', h('h2', 'Figuras musicales (cuánto dura cada nota)'),
      h('p.muted', 'Pulsa una figura para oír cómo llena un compás de 4 tiempos (los clics son el pulso).'),
      h('div.grid.g3', FIGURES.map((f) => h('button.card.figure', { style: { cursor: 'pointer', color: 'inherit', font: 'inherit' }, on: { click: () => playFig(f) } },
        h('div.sym', f.sym), h('h3', f.name), h('div', `${f.beats} tiempo${f.beats === 1 ? '' : 's'}`), h('div.small.muted', f.say), f.rest ? h('div.small', 'Silencio: ', h('span', { style: { fontSize: '1.6rem' } }, f.rest)) : null)))),
    h('section.panel', h('h2', 'Compases'),
      h('p', 'El compás agrupa los pulsos. El número de ARRIBA dice cuántos pulsos hay; el de ABAJO, qué figura vale un pulso (4 = negra, 8 = corchea).'),
      h('table.t', h('thead', h('tr', h('th', 'Compás'), h('th', 'Se cuenta'), h('th', 'Estilos'))),
        h('tbody', [['2/4', 'UN-dos', 'Marcha, cumbia, polka, merengue'], ['3/4', 'UN-dos-tres', 'Vals, pasillo, ranchera, bolero-ranchero'], ['4/4', 'UN-dos-TRES-cuatro', 'Pop, rock, balada, bolero, reggaetón, salsa (en 2 claves)'], ['6/8', 'UN-dos-tres-CUA-tro-cin-co', 'Baladas, bambuco, joropo (con 3/4), folk irlandés']].map((r) => h('tr', r.map((c) => h('td', c)))))),
      h('div.tip', h('b', 'Síncopa: '), 'cuando el acento cae en el "y" (entre pulsos) en vez de en el número. Es el ingrediente de la música latina, el funk y el pop moderno.'),
      h('div.tip', h('b', 'Cómo encontrar el pulso de una canción: '), 'pon la canción y aplaude o mueve el pie. El golpe que se repite parejo es el pulso. Luego cuenta hasta dónde se repite el acento fuerte: si es cada 3, es 3/4; si es cada 4, 4/4.')));
}

function tapGame(setUn) {
  const BPM = 90, BEATS = 16;
  const status = h('div.big-num', 'Listo');
  const line = h('div.hit-line', h('i.center'));
  const res = h('p');
  const best = h('p.muted');
  const showBest = () => { const b = get().rhythm?.best; best.textContent = b != null ? `Tu mejor precisión: ${b} ms de error promedio` : ''; };
  let beats = [], hits = [], running = false, timer = null;
  const pad = h('button.btn.tap-pad', { on: { pointerdown: hit } }, 'Toca aquí (o barra espaciadora) en cada clic');
  function start() {
    audio(); hits = []; beats = []; running = true; res.textContent = '';
    line.replaceChildren(h('i.center'));
    const t0 = now() + 0.5, beat = 60 / BPM;
    for (let i = 0; i < BEATS + 4; i++) {
      const when = t0 + i * beat;
      click({ when, accent: i % 4 === 0 });
      if (i >= 4) beats.push(when);
      at(when, () => { status.textContent = i < 4 ? `Escucha… ${4 - i}` : `${((i - 4) % 4) + 1}`; });
    }
    timer = setTimeout(finish, (0.5 + (BEATS + 4) * beat + 0.4) * 1000);
  }
  function hit(e) {
    e?.preventDefault?.();
    if (!running) return;
    const t = now();
    const nearest = beats.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a), Infinity);
    const err = (t - nearest) * 1000;
    if (Math.abs(err) > 300) return;
    hits.push(err);
    const pct = 50 + Math.max(-48, Math.min(48, err / 4));
    line.append(h('i', { style: { left: pct + '%', background: Math.abs(err) < 30 ? 'var(--ok)' : Math.abs(err) < 70 ? 'var(--amber)' : 'var(--bad)' } }));
  }
  function finish() {
    running = false;
    if (!hits.length) { status.textContent = '¿?'; res.textContent = 'No detecté toques. ¡Inténtalo otra vez!'; return; }
    const avg = Math.round(hits.reduce((a, b) => a + Math.abs(b), 0) / hits.length);
    const bias = Math.round(hits.reduce((a, b) => a + b, 0) / hits.length);
    status.textContent = avg < 30 ? '¡Excelente!' : avg < 60 ? 'Muy bien' : 'Sigue practicando';
    res.textContent = `Error promedio: ${avg} ms en ${hits.length}/${BEATS} toques. ${Math.abs(bias) < 15 ? 'Vas centrado.' : bias > 0 ? 'Tiendes a ir TARDE: anticipa un poquito.' : 'Tiendes a ADELANTARTE: relájate y espera el clic.'}`;
    update((s) => { s.rhythm = s.rhythm || {}; if (s.rhythm.best == null || avg < s.rhythm.best) s.rhythm.best = avg; });
    showBest();
  }
  const key = (e) => { if (e.code === 'Space' && running) hit(e); };
  addEventListener('keydown', key);
  setUn(() => { removeEventListener('keydown', key); clearTimeout(timer); running = false; });
  showBest();
  return h('section.panel', { style: { maxWidth: '760px', margin: '0 auto' } },
    h('h2', 'Juego de pulso'),
    h('p.muted', `Escucharás 4 clics de preparación y luego ${BEATS} clics a ${BPM} bpm. Toca exactamente con cada clic. Verde = menos de 30 ms de error (nivel profesional).`),
    status, h('div', { style: { margin: '14px 0' } }, line), pad,
    h('div.row', { style: { marginTop: '12px' } }, h('button.btn.primary', { on: { click: start } }, '▶ Empezar')), res, best);
}
