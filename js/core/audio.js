// Motor de audio: todo sintetizado en tiempo real (sin muestras descargadas).
import { midiToFreq } from './theory.js';

let ctx = null, master = null, dry = null, wet = null, comp = null;
const listeners = new Set();

/** Crea o reanuda el AudioContext. Debe llamarse desde un gesto del usuario. */
export function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    master = ctx.createGain(); master.gain.value = 0.8;
    dry = ctx.createGain(); dry.gain.value = 1;
    wet = ctx.createGain(); wet.gain.value = 0.22;
    const rev = ctx.createConvolver(); rev.buffer = impulse(2.4, 2.6);
    dry.connect(comp); wet.connect(rev); rev.connect(comp);
    comp.connect(master); master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export const now = () => audio().currentTime;
export function setVolume(v) { audio(); master.gain.value = v; }
export function onNote(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit(e) { listeners.forEach((f) => f(e)); }

function impulse(seconds, decay) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

function out(node, reverb = 1) {
  node.connect(dry);
  if (reverb) { const s = ctx.createGain(); s.gain.value = reverb; node.connect(s); s.connect(wet); }
}

// ---------------- Piano (síntesis aditiva por parciales) ----------------
// Cada nota = suma de armónicos; los agudos se apagan antes que la fundamental (como un piano real),
// y la fundamental usa 3 "cuerdas" casi al unísono (±0,4 cents) para dar calidez sin desafinar.
let noiseBuf = null;
function noise() {
  if (noiseBuf) return noiseBuf;
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

/**
 * Toca una nota de piano. Devuelve { stop(when) }.
 * Si `dur` se da, la nota se suelta sola.
 */
export function piano(midi, { vel = 0.8, when, dur, silent = false } = {}) {
  audio();
  const t = when ?? ctx.currentTime;
  const f = midiToFreq(midi);
  const reg = Math.min(1, Math.max(0, (midi - 21) / 87)); // 0 grave → 1 agudo
  const sustainT = 1.2 + 9 * Math.pow(1 - reg, 1.6); // segundos hasta apagarse
  const amp = 0.16 * vel * (1.1 - reg * 0.45);
  const nyq = Math.min(ctx.sampleRate / 2 * 0.9, 11000);
  const B = 0.00012; // inarmonicidad muy leve (cuerdas reales)

  const g = ctx.createGain();
  g.gain.value = 1;
  const oscs = [];
  const maxN = midi < 48 ? 12 : midi < 72 ? 9 : 6;
  let norm = 0;
  const parts = [];
  for (let n = 1; n <= maxN; n++) {
    const fn = n * f * Math.sqrt(1 + B * n * n);
    if (fn > nyq) break;
    // brillo depende de la fuerza; los parciales 1–3 dominan
    const a = Math.pow(n, -1.25) * Math.exp(-(n - 1) * (0.55 - 0.35 * vel)) * (n === 1 && midi < 40 ? 0.7 : 1);
    norm += a; parts.push([n, fn, a]);
  }
  for (const [n, fn, a0] of parts) {
    const a = (a0 / norm) * amp * 1.6;
    const pg = ctx.createGain();
    const tau = sustainT / (1 + 0.55 * (n - 1));
    pg.gain.setValueAtTime(0, t);
    pg.gain.linearRampToValueAtTime(a, t + 0.003 + 0.002 * n * 0);
    pg.gain.setTargetAtTime(a * 0.32, t + 0.004, Math.max(0.05, tau * 0.12)); // caída rápida inicial
    pg.gain.setTargetAtTime(0, t + 0.25, tau * 0.45); // resonancia larga
    const detunes = n <= 2 ? [0, 0.4, -0.4] : [0];
    for (const d of detunes) {
      const o = ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = fn; o.detune.value = d;
      const og = detunes.length > 1 ? ctx.createGain() : null;
      if (og) { og.gain.value = 1 / detunes.length; o.connect(og); og.connect(pg); } else o.connect(pg);
      o.start(t); oscs.push(o);
    }
    pg.connect(g);
  }

  // golpe del martillo (muy corto, filtrado)
  const hn = ctx.createBufferSource(); hn.buffer = noise();
  const hb = ctx.createBiquadFilter(); hb.type = 'bandpass'; hb.frequency.value = Math.min(6000, f * 3); hb.Q.value = 0.9;
  const hg = ctx.createGain(); hg.gain.setValueAtTime(0.025 * vel, t); hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
  hn.connect(hb); hb.connect(hg); hg.connect(g); hn.start(t); hn.stop(t + 0.04);

  out(g, 0.9);
  const end = t + sustainT + 0.5;
  oscs.forEach((o) => o.stop(end));
  if (!silent) emit({ type: 'on', midi, when: t, instrument: 'piano' });

  let stopped = false;
  const voice = {
    stop(w) {
      if (stopped) return; stopped = true;
      const s = Math.max(w ?? ctx.currentTime, t + 0.02);
      // apagador: cae en ~0,15 s (más lento en graves)
      g.gain.setValueAtTime(1, s);
      g.gain.setTargetAtTime(0, s, 0.05 + 0.08 * (1 - reg));
      oscs.forEach((o) => { try { o.stop(Math.min(end, s + 1)); } catch { /* ya detenido */ } });
      if (!silent) emit({ type: 'off', midi, when: s, instrument: 'piano' });
    },
  };
  if (dur != null) voice.stop(t + dur);
  return voice;
}

/** Analizador conectado a la salida general (para medir afinación o visualizar). */
export function outputTap() {
  audio();
  const an = ctx.createAnalyser(); an.fftSize = 4096;
  master.connect(an);
  return an;
}

/** Toca varias notas juntas (acorde) o en arpegio. */
export function chord(midis, { when, dur = 1.4, arp = 0, vel = 0.7, instrument = 'piano' } = {}) {
  audio();
  const t = when ?? ctx.currentTime;
  if (instrument === 'guitar') return strum(midis, { when: t, vel });
  return midis.map((m, i) => piano(m, { when: t + i * arp, dur: dur - i * arp * 0.5, vel }));
}

export function melody(midis, { when, step = 0.45, dur = 0.42, vel = 0.75 } = {}) {
  audio();
  const t = when ?? ctx.currentTime;
  midis.forEach((m, i) => { if (m != null) piano(m, { when: t + i * step, dur, vel }); });
  return t + midis.length * step;
}

// ---------------- Guitarra acústica (Karplus-Strong prerenderizado) ----------------
const ksCache = new Map();
function ksBuffer(midi, seconds = 3.2) {
  const f = midiToFreq(midi);
  const key = midi + ':' + f;
  if (ksCache.has(key)) return ksCache.get(key);
  const sr = ctx.sampleRate;
  // Con este bucle (lee, promedia con la siguiente y reescribe) el periodo real es N − 0,5 muestras
  // (medido). El resto fraccional se corrige con playbackRate para afinar exacto.
  const N = Math.max(3, Math.floor(sr / f + 0.5));
  const len = Math.floor(sr * seconds);
  const buf = ctx.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  const ring = new Float32Array(N);
  // excitación: ruido suavizado (púa) para un ataque menos áspero
  let last = 0;
  for (let i = 0; i < N; i++) { const r = Math.random() * 2 - 1; last = last * 0.55 + r * 0.45; ring[i] = last; }
  const damp = 0.996 - (midi - 40) * 0.00006;
  let idx = 0;
  for (let i = 0; i < len; i++) {
    const nxt = (idx + 1) % N;
    const v = ring[idx];
    ring[idx] = damp * 0.5 * (v + ring[nxt]);
    d[i] = v;
    idx = nxt;
  }
  const entry = { buf, rate: (f * (N - 0.5)) / sr };
  ksCache.set(key, entry);
  return entry;
}

let body = null;
function guitarBus() {
  if (body) return body;
  const peak = ctx.createBiquadFilter(); peak.type = 'peaking'; peak.frequency.value = 110; peak.gain.value = 5; peak.Q.value = 1.2;
  const peak2 = ctx.createBiquadFilter(); peak2.type = 'peaking'; peak2.frequency.value = 220; peak2.gain.value = 3; peak2.Q.value = 1.5;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6500;
  const g = ctx.createGain(); g.gain.value = 0.55;
  peak.connect(peak2); peak2.connect(lp); lp.connect(g); out(g, 0.6);
  body = peak; return body;
}

export function pluck(midi, { when, vel = 0.8, dur = 2.8, silent = false } = {}) {
  audio();
  const t = when ?? ctx.currentTime;
  const ks = ksBuffer(midi);
  const src = ctx.createBufferSource(); src.buffer = ks.buf; src.playbackRate.value = ks.rate;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vel, t);
  g.gain.setTargetAtTime(0.0001, t + dur, 0.08);
  src.connect(g); g.connect(guitarBus());
  src.start(t); src.stop(t + dur + 0.6);
  if (!silent) emit({ type: 'on', midi, when: t, instrument: 'guitar' });
  return { stop(w) { g.gain.cancelScheduledValues(w ?? ctx.currentTime); g.gain.setTargetAtTime(0.0001, w ?? ctx.currentTime, 0.04); } };
}

/** Rasgueo: midis de grave a agudo. dir 'down' (grave→agudo) o 'up'. */
export function strum(midis, { when, dir = 'down', vel = 0.75, spread = 0.014, dur = 1.6, accent = 1 } = {}) {
  audio();
  const t = when ?? ctx.currentTime;
  const order = dir === 'up' ? [...midis].reverse().slice(0, 4) : midis;
  return order.map((m, i) => pluck(m, { when: t + i * spread * (1 + Math.random() * 0.3), vel: vel * accent * (dir === 'up' ? 0.7 : 1), dur }));
}

/** Golpe apagado (chasquido / "chuck") típico de rasgueos latinos y de pop. */
export function chuck({ when, vel = 0.6 } = {}) {
  audio();
  const t = when ?? ctx.currentTime;
  const n = ctx.createBufferSource(); n.buffer = noise();
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 * vel, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  const lo = ctx.createOscillator(); lo.frequency.value = 95; const lg = ctx.createGain();
  lg.gain.setValueAtTime(0.25 * vel, t); lg.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  n.connect(bp); bp.connect(g); lo.connect(lg); lg.connect(g); out(g, 0.2);
  n.start(t); n.stop(t + 0.1); lo.start(t); lo.stop(t + 0.1);
}

// ---------------- Metrónomo y percusión simple ----------------
export function click({ when, accent = false, vel = 1, sound = 'click' } = {}) {
  audio();
  const t = when ?? ctx.currentTime;
  const o = ctx.createOscillator(); const g = ctx.createGain();
  if (sound === 'clap') {
    const n = ctx.createBufferSource(); n.buffer = noise();
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1200;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.6 * vel, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    n.connect(bp); bp.connect(g); out(g, 0.3); n.start(t); n.stop(t + 0.15); return;
  }
  o.frequency.value = accent ? 1760 : 1100;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime((accent ? 0.5 : 0.3) * vel, t + 0.001); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  o.connect(g); out(g, 0.05); o.start(t); o.stop(t + 0.06);
}

/** Tic mecánico (trinquete) para el astrolabio. */
let lastTick = 0;
export function tick(vel = 0.12) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime; if (t - lastTick < 0.025) return; lastTick = t;
  const n = ctx.createBufferSource(); n.buffer = noise();
  const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 3200 + Math.random() * 600; hp.Q.value = 3;
  const g = ctx.createGain(); g.gain.setValueAtTime(vel, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.018);
  n.connect(hp); hp.connect(g); out(g, 0.15); n.start(t, Math.random() * 0.5); n.stop(t + 0.03);
}

/** Tono puro (para comparar con la voz). */
export function tone(midi, { when, dur = 1.5, vel = 0.25 } = {}) {
  audio();
  const t = when ?? ctx.currentTime;
  const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = midiToFreq(midi);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vel, t + 0.05);
  g.gain.setValueAtTime(vel, t + dur - 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); out(g, 0.3); o.start(t); o.stop(t + dur + 0.05);
}

/**
 * Programador preciso (lookahead). onStep(step, time) se llama un poco antes de que suene.
 * Usa `visual(step, time)` para sincronizar la interfaz.
 */
export class Scheduler {
  constructor({ bpm = 90, stepsPerBeat = 2, onStep }) {
    this.bpm = bpm; this.stepsPerBeat = stepsPerBeat; this.onStep = onStep;
    this.timer = null; this.step = 0; this.next = 0;
  }
  get stepDur() { return 60 / this.bpm / this.stepsPerBeat; }
  start() {
    audio(); this.stop();
    this.step = 0; this.next = ctx.currentTime + 0.08;
    this.timer = setInterval(() => this.tick(), 25);
    this.tick();
  }
  tick() {
    while (this.next < ctx.currentTime + 0.12) {
      this.onStep(this.step, this.next);
      this.next += this.stepDur; this.step++;
    }
  }
  stop() { if (this.timer) clearInterval(this.timer); this.timer = null; }
  get running() { return !!this.timer; }
}

/** Ejecuta fn cuando el reloj de audio llegue a `time` (para animaciones sincronizadas). */
export function at(time, fn) {
  const ms = Math.max(0, (time - ctx.currentTime) * 1000);
  return setTimeout(fn, ms);
}

/** Micrófono → AnalyserNode. El audio nunca se graba ni se envía. */
export async function microphone() {
  audio();
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
  const src = ctx.createMediaStreamSource(stream);
  const an = ctx.createAnalyser(); an.fftSize = 2048;
  // Quita el zumbido eléctrico (60 Hz en Colombia/América, 50 Hz en Europa) y ruidos graves.
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 68; hp.Q.value = 0.9;
  src.connect(hp); hp.connect(an);
  return { analyser: an, sampleRate: ctx.sampleRate, stop() { stream.getTracks().forEach((t) => t.stop()); src.disconnect(); } };
}
