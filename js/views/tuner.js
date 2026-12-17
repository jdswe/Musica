// Afinador reutilizable (voz y guitarra). El audio del micrófono se analiza en memoria y no se guarda.
import { h, svg, nn, toast, setLabel } from '../core/ui.js';
import { microphone } from '../core/audio.js';
import { detectPitch } from '../core/pitch.js';
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
import * as T from '../core/theory.js';

/**
 * @param {{targets?: number[], onPitch?: (p:{midi:number, freq:number, cents:number, exact:number}|null)=>void, trail?: boolean}} opts
 */
export function tunerWidget({ targets = null, onPitch, trail = true } = {}) {
  let mic = null, raf = 0, buf = null;
  let smooth = null;
  let floor = 0.002; // nivel de ruido de fondo estimado
  const level = h('div.progress', { title: 'Nivel del micrófono', style: { marginTop: '10px' } }, h('i', { style: { width: '0%' } }));
  const history = [];
  const noteEl = h('div.tuner-note', '—');
  const centsEl = h('div.tuner-cents', 'Activa el micrófono y canta o toca una nota');
  const needle = svg('line', { x1: 150, y1: 150, x2: 150, y2: 30, stroke: 'var(--accent)', 'stroke-width': 5, 'stroke-linecap': 'round', style: 'transition: transform .08s; transform-origin: 150px 150px' });
  const gauge = svg('svg', { viewBox: '0 0 300 170', role: 'img', 'aria-label': 'Aguja de afinación' },
    svg('path', { d: 'M30 150 A120 120 0 0 1 270 150', fill: 'none', stroke: 'var(--line)', 'stroke-width': 18, 'stroke-linecap': 'round' }),
    svg('path', { d: 'M138 31 A120 120 0 0 1 162 31', fill: 'none', stroke: 'var(--ok)', 'stroke-width': 18 }),
    ...[-50, -25, 0, 25, 50].map((c) => {
      const a = ((c / 50) * 60 - 90) * Math.PI / 180;
      return svg('text', { x: 150 + 140 * Math.cos(a), y: 150 + 140 * Math.sin(a) + 4, 'text-anchor': 'middle', 'font-size': 11, fill: 'var(--ink-2)' }, (c > 0 ? '+' : '') + c);
    }),
    needle, svg('circle', { cx: 150, cy: 150, r: 9, fill: 'var(--accent)' }));
  const canvas = h('canvas.trail', { width: 900, height: 280, 'aria-label': 'Trazo de tu afinación en el tiempo', role: 'img' });
  const btn = h('button.btn.primary', { on: { click: toggle } }, '🎤 Activar micrófono');
  const privacy = h('p.small.muted', '🔒 El sonido se analiza solo en tu navegador: no se graba ni se envía a ningún sitio.');

  async function toggle() {
    if (mic) { stop(); return; }
    try {
      mic = await microphone();
      buf = new Float32Array(mic.analyser.fftSize);
      setLabel(btn, '⏹ Detener micrófono');
      loop();
    } catch (e) {
      toast('No pude usar el micrófono. Revisa el permiso del navegador.', 'bad');
      centsEl.textContent = 'Permiso de micrófono denegado o no disponible. Puedes darlo desde el candado de la barra de direcciones.';
    }
  }
  function stop() {
    cancelAnimationFrame(raf); mic?.stop(); mic = null;
    setLabel(btn, '🎤 Activar micrófono');
    onPitch?.(null);
  }
  function loop() {
    mic.analyser.getFloatTimeDomainData(buf);
    let rms = 0; for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i]; rms = Math.sqrt(rms / buf.length);
    floor = rms < floor ? floor * 0.9 + rms * 0.1 : floor * 0.999 + rms * 0.001;
    level.firstChild.style.width = Math.min(100, Math.sqrt(rms / 0.08) * 100) + '%';
    const p = detectPitch(buf, mic.sampleRate, { threshold: Math.max(0.0015, floor * 2.2) });
    let info = null;
    if (p) {
      const exact = T.freqToMidi(p.freq);
      smooth = smooth == null || Math.abs(exact - smooth) > 0.8 ? exact : smooth * 0.75 + exact * 0.25;
      let midi = Math.round(smooth);
      if (targets) midi = targets.reduce((a, b) => (Math.abs(b - smooth) < Math.abs(a - smooth) ? b : a));
      const cents = Math.round((smooth - midi) * 100);
      info = { midi, freq: p.freq, cents, exact: smooth };
      noteEl.textContent = nn(midi % 12) + (Math.floor(midi / 12) - 1);
      noteEl.style.color = Math.abs(cents) <= 10 ? 'var(--ok)' : T.noteColor(midi % 12);
      centsEl.textContent = `${p.freq.toFixed(1)} Hz · ${cents > 0 ? '+' : ''}${cents} cents ${Math.abs(cents) <= 10 ? '✓ afinado' : cents > 0 ? '↓ estás alto' : '↑ estás bajo'}`;
      needle.style.transform = `rotate(${Math.max(-60, Math.min(60, cents * 1.2))}deg)`;
    } else {
      smooth = null;
      centsEl.textContent = rms < 0.002 ? 'Escuchando… (no te oigo: acércate al micrófono o sube su volumen)' : 'Escuchando…';
    }
    history.push(info ? info.exact : null);
    if (history.length > 300) history.shift();
    if (trail) drawTrail();
    onPitch?.(info);
    raf = requestAnimationFrame(loop);
  }
  let guide = null; // nota objetivo para dibujar
  function drawTrail() {
    const x = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    x.clearRect(0, 0, W, H);
    const vals = history.filter((v) => v != null);
    const center = guide ?? (vals.length ? vals[vals.length - 1] : 60);
    const lo = Math.round(center) - 7, hi = lo + 14;
    const y = (m) => H - ((m - lo) / (hi - lo)) * H;
    for (let m = lo; m <= hi; m++) {
      x.fillStyle = [1, 3, 6, 8, 10].includes(T.mod(m)) ? css('--trail-b') : css('--trail-w');
      x.fillRect(0, y(m + 0.5), W, H / 14);
      x.fillStyle = css('--ink-2'); x.font = '500 13px "Bricolage Grotesque", system-ui';
      x.fillText(nn(T.mod(m)) + (Math.floor(m / 12) - 1), 6, y(m) + 4);
    }
    if (guide != null) { x.strokeStyle = css('--ok'); x.lineWidth = 3; x.setLineDash([8, 6]); x.beginPath(); x.moveTo(0, y(guide)); x.lineTo(W, y(guide)); x.stroke(); x.setLineDash([]); }
    x.lineWidth = 4; x.lineCap = 'round';
    let prev = null;
    history.forEach((v, i) => {
      const px = 50 + (i / 300) * (W - 60);
      if (v == null) { prev = null; return; }
      if (prev) { x.strokeStyle = T.noteColor(T.mod(Math.round(v))); x.beginPath(); x.moveTo(prev[0], prev[1]); x.lineTo(px, y(v)); x.stroke(); }
      prev = [px, y(v)];
    });
  }

  const el = h('div',
    h('div.tuner', h('div.card', noteEl, centsEl, h('div.row', { style: { justifyContent: 'center', marginTop: '10px' } }, btn), level), h('div.card.needle-wrap', gauge)),
    trail ? h('div', { style: { marginTop: '14px' } }, canvas) : null, privacy);
  return { el, stop, start: () => (mic ? null : toggle()), setGuide(m) { guide = m; }, get active() { return !!mic; }, get analyser() { return mic?.analyser; }, get sampleRate() { return mic?.sampleRate; } };
}
