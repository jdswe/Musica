import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePitch, spellInterval, guitarPositions, positionsOfPcs, GUITAR_TUNING } from '../js/core/notation.js';

test('parsePitch lee letra, alteración y octava (Do4 = MIDI 60)', () => {
  assert.equal(parsePitch('C4').midi, 60);
  assert.equal(parsePitch('A4').midi, 69);
  assert.equal(parsePitch('F#4').midi, 66);
  assert.equal(parsePitch('Bb3').midi, 58);
  assert.equal(parsePitch('B#3').midi, 60, 'Si# suena como Do pero se escribe en la línea de Si');
  assert.equal(parsePitch('Cb4').midi, 59);
  assert.equal(parsePitch('C4').d - parsePitch('B3').d, 1, 'posición en el pentagrama sube de a una letra');
});
test('parsePitch rechaza cadenas que no son notas', () => {
  for (const bad of ['H4', 'C', 'c4', 'C#', '4C', 'C###4', '']) assert.throws(() => parsePitch(bad), /no válida/);
});
test('spellInterval deletrea por función, no por sonido', () => {
  const chord = (root, base, st, o) => st.map((s) => spellInterval(root, base, s, o));
  assert.deepEqual(chord('C', 60, [0, 3, 7]), ['C4', 'Eb4', 'G4'], 'Do menor lleva Mi bemol, no Re sostenido');
  assert.deepEqual(chord('E', 64, [0, 4, 7]), ['E4', 'G#4', 'B4']);
  assert.deepEqual(chord('F', 65, [0, 4, 7, 10]), ['F4', 'A4', 'C5', 'Eb5']);
  assert.deepEqual(chord('B', 59, [0, 3, 6, 9], { dim7: true }), ['B3', 'D4', 'F4', 'Ab4'], 'Si disminuido 7 lleva La bemol');
  assert.deepEqual(chord('C', 60, [0, 4, 7, 9]), ['C4', 'E4', 'G4', 'A4'], 'en Do6 los 9 semitonos sí son una 6ª');
  assert.deepEqual(chord('F#', 66, [0, 4, 7]), ['F#4', 'A#4', 'C#5']);
  assert.deepEqual(chord('Bb', 58, [0, 4, 7]), ['Bb3', 'D4', 'F4']);
});
test('guitarPositions: escala de Do en primera posición usa cuerdas al aire', () => {
  const pos = guitarPositions([48, 50, 52, 53, 55, 57, 59, 60]);
  assert.equal(pos.length, 8);
  for (const p of pos) assert.equal(GUITAR_TUNING[p.s] + p.f, p.midi, 'cada posición suena la nota pedida');
  assert.ok(pos.every((p) => p.f <= 4), 'todo cabe en los primeros trastes');
  const si = pos.find((p) => p.midi === 59);
  assert.deepEqual([si.s, si.f], [4, 0], 'Si3 es la 2ª cuerda al aire');
});
test('guitarPositions descarta notas fuera del mástil', () => {
  assert.deepEqual(guitarPositions([30]), []);
  assert.equal(guitarPositions([90], 12).length, 0);
});
test('positionsOfPcs encuentra todos los Mi hasta el traste 12', () => {
  const es = positionsOfPcs([4], 12);
  assert.ok(es.every((p) => p.midi % 12 === 4));
  assert.equal(es.filter((p) => p.f === 0).length, 2, 'las dos cuerdas Mi al aire');
});
