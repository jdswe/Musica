import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/core/theory.js';
import { detectPitch } from '../js/core/pitch.js';

test('midi a frecuencia', () => {
  assert.equal(T.midiToFreq(69), 440);
  assert.ok(Math.abs(T.midiToFreq(60) - 261.6256) < 0.001);
});
test('escalas deletreadas', () => {
  assert.deepEqual(T.spellScale(0, 'major'), ['C', 'D', 'E', 'F', 'G', 'A', 'B']);
  assert.deepEqual(T.spellScale(5, 'major'), ['F', 'G', 'A', 'Bb', 'C', 'D', 'E']);
  assert.deepEqual(T.spellScale(9, 'minor'), ['A', 'B', 'C', 'D', 'E', 'F', 'G']);
  assert.deepEqual(T.spellScale(4, 'major'), ['E', 'F#', 'G#', 'A', 'B', 'C#', 'D#']);
});
test('acordes diatónicos de Do mayor y La menor', () => {
  assert.deepEqual(T.diatonicChords(0).map((c) => c.name), ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim']);
  assert.deepEqual(T.diatonicChords(9, 'minor').map((c) => c.name), ['Am', 'Bdim', 'C', 'Dm', 'Em', 'F', 'G']);
  assert.deepEqual(T.diatonicChords(7).map((c) => c.name), ['G', 'Am', 'Bm', 'C', 'D', 'Em', 'F#dim']);
  assert.deepEqual(T.diatonicChords(0, 'major', true).map((c) => c.name), ['Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7', 'Am7', 'Bm7b5']);
});
test('armaduras', () => {
  assert.equal(T.keySignature(7).count, 1);
  assert.equal(T.keySignature(5).type, 'flat');
  assert.equal(T.keySignature(4, 'minor').count, 1); // Mi menor = 1 sostenido
});
test('transporte', () => {
  assert.equal(T.transposeText('C G Am F', 2), 'D A Bm G');
  assert.equal(T.transposeChord('F#m7/C#', 1, true), 'Gm7/D');
  assert.equal(T.transposeText('Hola mundo bonito\nC  G', 2), 'Hola mundo bonito\nD  A');
});
test('detección de tonalidad', () => {
  const k = T.detectKey(T.extractChords('C G Am F C'))[0];
  assert.deepEqual([k.tonic, k.mode], [0, 'major']);
  const m = T.detectKey(T.extractChords('Am Dm E Am'))[0];
  assert.deepEqual([m.tonic, m.mode], [9, 'minor']);
  const e = T.detectKey(T.extractChords('Em C G D Em'))[0];
  assert.deepEqual([e.tonic, e.mode], [4, 'minor']);
});
test('detección de acordes', () => {
  assert.equal(T.detectChord([60, 64, 67]).name, 'C');
  assert.equal(T.detectChord([57, 60, 64]).name, 'Am');
  assert.equal(T.detectChord([55, 59, 62, 65]).name, 'G7');
  assert.equal(T.detectChord([64, 67, 72]).name, 'C/E');
});
test('detección de tono con seno sintético', () => {
  for (const f of [110, 220, 440, 329.63]) {
    const sr = 44100, buf = new Float32Array(2048);
    for (let i = 0; i < buf.length; i++) buf[i] = 0.5 * Math.sin(2 * Math.PI * f * i / sr) + 0.2 * Math.sin(4 * Math.PI * f * i / sr);
    const r = detectPitch(buf, sr);
    const cents = 1200 * Math.log2(r.freq / f);
    assert.ok(Math.abs(cents) < 10, `f=${f} cents=${cents}`);
  }
});
test('clasificación vocal', () => {
  assert.equal(T.classifyVoice(48, 72).id, 'tenor');
});
test('perfil vocal orientativo', () => {
  const r = T.classifyVoiceProfile({ low: 45, high: 66, tessLow: 50, tessHigh: 59, passaggio: 64, brightness: 0.45 });
  assert.equal(r.type.id, 'baritono');
  const t = T.classifyVoiceProfile({ low: 48, high: 74, tessLow: 55, tessHigh: 65, passaggio: 67, brightness: 0.7 });
  assert.equal(t.type.id, 'tenor');
  const s = T.classifyVoiceProfile({ low: 60, high: 89, tessLow: 67, tessHigh: 79, passaggio: 78, brightness: 0.8 });
  assert.equal(s.type.id, 'soprano'); assert.equal(s.subtype.id, 'ligera');
  const f = [50, 51, 52, 53, 54, 55, 56, 59, 60].map((m, i) => ({ t: i * 0.05, m }));
  assert.equal(T.findBreak(f, 52), 56);
});
