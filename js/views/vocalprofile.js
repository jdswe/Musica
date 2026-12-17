// Perfil vocal guiado: rango, tesitura, zona de quiebre (passaggio) y timbre → tipo y subtipo de voz.
import { h, svg, nn, toast } from '../core/ui.js';
import * as T from '../core/theory.js';
import { audio, melody } from '../core/audio.js';
import { get, update } from '../core/store.js';
import { tunerWidget } from './tuner.js';

const name = (m) => (m == null ? '—' : nn(T.mod(Math.round(m))) + (Math.floor(Math.round(m) / 12) - 1));

const STEPS = [
  { id: 'low', title: 'Tu nota más grave', secs: 12, how: 'Canta "uuu" y baja poco a poco hasta la nota más grave que te salga con sonido (sin carraspear ni forzar). Mantenla 1–2 segundos.' },
  { id: 'high', title: 'Tu nota más aguda', secs: 12, how: 'Canta "iii" y sube hasta tu nota más aguda cómoda. Vale el falsete. Para si duele o raspa.' },
  { id: 'tess', title: 'Tu zona cómoda (tesitura)', secs: 18, how: 'Canta una canción que te guste, o "Cumpleaños feliz", a tu volumen normal. Aquí la voz suena mejor y no se cansa.' },
  { id: 'break', title: 'Tu zona de quiebre', secs: 12, how: 'Haz una sirena lenta con "uuu" de grave a agudo. Donde la voz "salta" o cambia de color está tu passaggio. Si lo sientes, pulsa "Aquí se quebró".' },
];

export function profileSection(setUn) {
  const saved = get().vocalProfile || null;
  const data = { low: saved?.low ?? null, high: saved?.high ?? null, tessLow: saved?.tessLow ?? null, tessHigh: saved?.tessHigh ?? null, passaggio: saved?.passaggio ?? null, brightness: saved?.brightness ?? null };
  let step = null, endAt = 0, samples = [], frames = [], brightAcc = [], timer = null, recent = [];
  const live = h('div.big-num', '—');
  const countdown = h('p.muted', { style: { textAlign: 'center' } });
  const result = h('div');
  const bars = h('div');

  const tuner = tunerWidget({
    trail: true,
    onPitch(p) {
      if (!step || !p) return;
      const t = performance.now() / 1000;
      recent.push(p.exact); if (recent.length > 12) recent.shift();
      const stable = recent.length >= 8 && Math.max(...recent) - Math.min(...recent) < 0.8;
      live.textContent = name(p.exact);
      if (step.id === 'low' && stable) data.low = data.low == null || step.fresh ? (step.fresh = false, median(recent)) : Math.min(data.low, median(recent));
      if (step.id === 'high' && stable) data.high = data.high == null || step.fresh ? (step.fresh = false, median(recent)) : Math.max(data.high, median(recent));
      if (step.id === 'tess') { samples.push(p.exact); measureBrightness(p.freq); }
      if (step.id === 'break') frames.push({ t, m: p.exact });
      paint();
    },
  });

  function measureBrightness(f0) {
    const an = tuner.analyser; if (!an) return;
    const bins = new Float32Array(an.frequencyBinCount); an.getFloatFrequencyData(bins);
    const hz = tuner.sampleRate / an.fftSize;
    let lo = 0, hi = 0;
    for (let i = 1; i < bins.length; i++) {
      const f = i * hz, pw = Math.pow(10, bins[i] / 10);
      if (f >= Math.max(80, f0 * 0.8) && f < 1000) lo += pw; else if (f >= 2000 && f < 4000) hi += pw;
    }
    if (lo > 0) brightAcc.push(10 * Math.log10((hi + 1e-12) / lo));
  }

  function start(s) {
    if (!tuner.active) { tuner.start(); }
    audio();
    step = { ...s, fresh: true }; samples = []; frames = []; brightAcc = []; recent = [];
    endAt = performance.now() + s.secs * 1000;
    clearInterval(timer);
    timer = setInterval(() => {
      const left = Math.ceil((endAt - performance.now()) / 1000);
      countdown.textContent = left > 0 ? `${s.title}: ${left} s` : '';
      if (left <= 0) finish();
    }, 250);
    paint();
  }
  function finish() {
    clearInterval(timer);
    if (!step) return;
    if (step.id === 'tess' && samples.length > 20) {
      const sorted = samples.slice().sort((a, b) => a - b);
      data.tessLow = sorted[Math.floor(sorted.length * 0.2)]; data.tessHigh = sorted[Math.floor(sorted.length * 0.8)];
      if (brightAcc.length > 10) {
        const b = brightAcc.slice().sort((a, b2) => a - b2)[Math.floor(brightAcc.length / 2)];
        data.brightness = Math.max(0, Math.min(1, (b + 30) / 22)); // −30 dB oscuro … −8 dB brillante
      }
    } else if (step.id === 'tess') toast('No escuché suficiente voz. Repite el paso cantando un poco más fuerte.', 'bad');
    if (step.id === 'break') {
      const b = T.findBreak(frames, (data.low ?? 45) + 5);
      if (b != null) data.passaggio = b;
      else if (data.passaggio == null) toast('No detecté un salto: tu voz pasó conectada. Si sentiste el cambio, usa "Aquí se quebró".');
    }
    step = null; countdown.textContent = ''; paint();
  }
  const markBreak = () => {
    const last = recent.length ? median(recent) : null;
    if (last == null) { toast('Canta la sirena y pulsa cuando sientas el cambio.'); return; }
    data.passaggio = last; toast(`Quiebre marcado en ${name(last)}`, 'ok'); paint();
  };

  const stepEls = STEPS.map((s, i) => {
    const val = h('div.small');
    const btn = h('button.btn.primary', { on: { click: () => start(s) } }, step?.id === s.id ? 'Escuchando…' : 'Empezar');
    const el = h('li.card.vp-step', h('h3', `${i + 1}. ${s.title}`), h('p.small', s.how), h('div.row', btn,
      s.id === 'break' ? h('button.btn', { on: { click: markBreak } }, 'Aquí se quebró') : null, val));
    el._val = val; el._btn = btn; el._id = s.id;
    return el;
  });

  function paint() {
    stepEls.forEach((el) => {
      const id = el._id;
      el.classList.toggle('vp-active', step?.id === id);
      el._btn.textContent = step?.id === id ? 'Escuchando…' : 'Empezar';
      el._val.textContent = id === 'low' ? name(data.low) : id === 'high' ? name(data.high)
        : id === 'tess' ? (data.tessLow != null ? `${name(data.tessLow)} – ${name(data.tessHigh)}` : '—') : name(data.passaggio);
    });
    bars.replaceChildren(rangeChart(data));
    if (data.low != null && data.high != null && data.high - data.low >= 5) {
      const r = T.classifyVoiceProfile(data);
      result.replaceChildren(h('div.vp-result',
        h('p.muted', `Confianza ${r.confidence}. Es una estimación: un profesor de canto confirma el tipo escuchando tu timbre en vivo.`),
        h('h3.vp-type', r.subtype.name),
        h('p', r.subtype.desc),
        h('ul', r.reasons.map((x) => h('li', x))),
        h('p.small.muted', 'Otras posibilidades: ', r.ranking.slice(1, 3).map((x) => x.name).join(' o '), '.'),
        h('div.row', h('button.btn.primary', { on: { click: save } }, 'Guardar mi perfil'),
          h('button.btn', { on: { click: () => { audio(); melody([Math.round(data.tessLow ?? data.low + 4), Math.round(((data.tessLow ?? data.low) + (data.tessHigh ?? data.high)) / 2), Math.round(data.tessHigh ?? data.high - 4)], { step: 0.8, dur: 0.7 }); } } }, 'Escuchar mi zona cómoda'))));
    } else result.replaceChildren(h('p.muted', 'Completa al menos los pasos 1 y 2 para ver tu tipo de voz.'));
  }
  function save() {
    const r = T.classifyVoiceProfile(data);
    update((s) => {
      s.vocalProfile = { ...data, type: r.type.id, subtype: r.subtype.id, date: new Date().toISOString().slice(0, 10) };
      s.vocalRange = { low: Math.round(data.low), high: Math.round(data.high) };
      s.vocalHistory = s.vocalHistory || [];
      s.vocalHistory.push({ date: new Date().toISOString().slice(0, 10), low: Math.round(data.low), high: Math.round(data.high), subtype: r.subtype.name });
      if (s.vocalHistory.length > 50) s.vocalHistory.shift();
    });
    toast('Perfil guardado. Los ejercicios de canto se ajustan a tu voz.', 'ok');
    historyEl.replaceChildren(history());
  }
  const historyEl = h('div', history());
  setUn(() => { clearInterval(timer); tuner.stop(); });
  paint();

  return h('div',
    h('section.panel',
      h('h2', 'Descubre tu tipo de voz'),
      h('p.lead', 'Cuatro pasos de menos de 20 segundos. Mide tu rango, la zona donde cantas cómodo, dónde se quiebra tu voz y el color de tu timbre. Con eso estimamos si eres tenor, barítono, soprano… y si tu voz es ligera, lírica o dramática.'),
      h('ol.vp-steps', stepEls),
      live, countdown, bars, result),
    h('section.panel', h('h2', 'Así suena tu voz ahora'), tuner.el),
    h('section.panel', h('h2', 'Tu evolución'), historyEl),
    h('section.panel', h('h2', 'Tipos y subtipos de voz'), typesTable()));
}

function median(a) { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; }

/** Barra de rango sobre 4 octavas con tesitura y quiebre. */
function rangeChart(d) {
  const LO = 36, HI = 96, W = 900, H = 120, x = (m) => 20 + ((m - LO) / (HI - LO)) * (W - 40);
  const g = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'vp-chart', role: 'img', 'aria-label': 'Tu rango vocal sobre el teclado' });
  for (let m = LO; m <= HI; m++) {
    const black = [1, 3, 6, 8, 10].includes(m % 12);
    g.append(svg('rect', { x: x(m) - 6, y: black ? 60 : 64, width: 12, height: black ? 22 : 40, fill: black ? 'var(--key-black)' : 'var(--key-white)', rx: 2, opacity: 0.9 }));
    if (m % 12 === 0) g.append(svg('text', { x: x(m), y: 118, 'text-anchor': 'middle', 'font-size': 12, fill: 'var(--ink-2)' }, name(m)));
  }
  T.VOICE_PROFILES.forEach((v, i) => {
    g.append(svg('rect', { x: x(v.low), y: 4 + i * 0, width: x(v.high) - x(v.low), height: 4, fill: 'var(--line)' }));
  });
  if (d.low != null && d.high != null) {
    g.append(svg('rect', { x: x(d.low), y: 14, width: Math.max(4, x(d.high) - x(d.low)), height: 16, rx: 8, fill: 'var(--accent)', opacity: 0.55 }));
    g.append(svg('text', { x: x(d.low), y: 46, 'font-size': 13, fill: 'var(--accent)' }, `rango ${name(d.low)}–${name(d.high)}`));
  }
  if (d.tessLow != null) g.append(svg('rect', { x: x(d.tessLow), y: 14, width: Math.max(4, x(d.tessHigh) - x(d.tessLow)), height: 16, rx: 8, fill: 'var(--ok)' }));
  if (d.passaggio != null) g.append(svg('line', { x1: x(d.passaggio), x2: x(d.passaggio), y1: 8, y2: 104, stroke: 'var(--accent-2)', 'stroke-width': 3, 'stroke-dasharray': '5 4' }),
    svg('text', { x: x(d.passaggio) + 6, y: 58, 'font-size': 13, fill: 'var(--accent-2)' }, `quiebre ${name(d.passaggio)}`));
  return h('div', { style: { overflowX: 'auto', margin: '14px 0' } }, g,
    h('p.small.muted', 'Azul: todo tu rango. Verde: tu zona cómoda. Rosa: donde cambia tu registro.'));
}

function history() {
  const hs = get().vocalHistory || [];
  if (!hs.length) return h('p.muted', 'Guarda tu perfil hoy y vuelve a medirlo cada 2–4 semanas: verás cómo crece tu rango con la práctica.');
  const first = hs[0], last = hs[hs.length - 1];
  const grow = (last.high - last.low) - (first.high - first.low);
  return h('div', h('table.t', h('thead', h('tr', h('th', 'Fecha'), h('th', 'Rango'), h('th', 'Semitonos'), h('th', 'Tipo estimado'))),
    h('tbody', hs.slice(-8).reverse().map((r) => h('tr', h('td', r.date), h('td', `${name(r.low)} – ${name(r.high)}`), h('td', r.high - r.low), h('td', r.subtype || '—'))))),
  hs.length > 1 ? h('p', grow > 0 ? `Tu rango creció ${grow} semitonos desde ${first.date}.` : 'Sigue practicando: el rango crece con calentamientos regulares.') : null);
}

function typesTable() {
  return h('div.grid.g2', T.VOICE_PROFILES.map((v) => h('div.card',
    h('h3', v.name), h('p.small.muted', `Rango típico ${name(v.low)} – ${name(v.high)}. Quiebre cerca de ${name(v.pass)}.`),
    h('ul.small', v.subtypes.map((s) => h('li', h('b', s.name), ': ', s.desc))))));
}
