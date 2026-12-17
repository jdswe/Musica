// Notación pura (sin DOM): leer notas escritas, deletrear acordes y elegir posiciones en la guitarra.
// Se prueba con node --test (tests/notation.test.mjs).
const LETTERS = 'CDEFGAB', STEP = [0, 2, 4, 5, 7, 9, 11];
export const GUITAR_TUNING = [40, 45, 50, 55, 59, 64]; // Mi2 La2 Re3 Sol3 Si3 Mi4 (6ª → 1ª)

/** "F#4" → { letter, li, alter, oct, midi, d }. Lanza si la cadena no es una nota válida. */
export function parsePitch(s) {
  const m = /^([A-G])(##|bb|#|b)?(-?\d)$/.exec(s);
  if (!m) throw new Error(`Nota no válida: ${s}`);
  const li = LETTERS.indexOf(m[1]);
  const alter = { '#': 1, '##': 2, b: -1, bb: -2 }[m[2]] ?? 0;
  const oct = +m[3];
  return { letter: m[1], li, alter, oct, midi: 12 * (oct + 1) + STEP[li] + alter, d: oct * 7 + li };
}

/**
 * Deletrea la nota a `st` semitonos de la raíz con la letra que le toca por función
 * (3ª = dos letras arriba, 5ª = cuatro…), de modo que Do menor sea Do–Mi♭–Sol y no Do–Re♯–Sol.
 * Pasa { dim7: true } para el acorde disminuido de séptima.
 */
export function spellInterval(rootName, baseMidi, st, { dim7 = false } = {}) {
  const STEPS = { 0: 0, 1: 1, 2: 1, 3: 2, 4: 2, 5: 3, 6: 4, 7: 4, 8: 4, 9: 5, 10: 6, 11: 6, 14: 1 };
  // En el acorde disminuido de séptima los 9 semitonos son una 7ª disminuida (Si–La♭), no una 6ª.
  if (dim7 && st === 9) STEPS[9] = 6;
  const li = LETTERS.indexOf(rootName[0]);
  const target = baseMidi + st;
  const nl = (li + (STEPS[st] ?? 0)) % 7;
  let oct = Math.floor(target / 12) - 1;
  let alter = target - (12 * (oct + 1) + STEP[nl]);
  if (alter > 6) { oct--; alter -= 12; } else if (alter < -6) { oct++; alter += 12; }
  return LETTERS[nl] + (alter > 0 ? '#'.repeat(alter) : 'b'.repeat(-alter)) + oct;
}

/**
 * Elige posiciones cómodas en el mástil: busca la "caja" de 5 trastes donde caben más notas y,
 * dentro de ella, la cuerda más cercana al centro. En primera posición prefiere cuerdas al aire.
 * @returns {Array<{s:number,f:number,midi:number}>}
 */
export function guitarPositions(midis, frets = 12) {
  const cands = (m) => GUITAR_TUNING.map((o, s) => ({ s, f: m - o, midi: m })).filter((c) => c.f >= 0 && c.f <= frets);
  let best = 0, bestScore = -1;
  for (let a = 0; a <= frets - 4; a++) {
    const fit = midis.filter((m) => cands(m).some((c) => (c.f >= a && c.f <= a + 4) || (c.f === 0 && a <= 1))).length;
    if (fit > bestScore) { bestScore = fit; best = a; }
  }
  const dist = (c) => (best <= 1 && c.f === 0 ? 1 : Math.abs(c.f - (best + 2)));
  return midis.map((m) => {
    const cs = cands(m);
    return cs.length ? cs.reduce((p, c) => (dist(c) < dist(p) ? c : p)) : null;
  }).filter(Boolean);
}

/** Todas las posiciones (hasta `frets`) de un conjunto de clases de nota. */
export function positionsOfPcs(pcs, frets = 12) {
  const out = [];
  GUITAR_TUNING.forEach((o, s) => { for (let f = 0; f <= frets; f++) if (pcs.includes((o + f) % 12)) out.push({ s, f, midi: o + f }); });
  return out;
}
