// Dominio musical puro: sin DOM ni audio. Todo es testeable en Node.

export const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const LATIN = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };

/** Color de cada clase de altura, ordenado como el arcoíris de la rueda de quintas. */
export const NOTE_COLORS = [
  '#ffd23f', '#7b4fd6', '#ff8c2b', '#3b6fe0', '#ff3fa4', '#2fae6e',
  '#5a3fd6', '#ffa62b', '#26a8c9', '#ff4a3d', '#1fb58f', '#a14fe0',
];
// Asignación por posición en el círculo de quintas (C amarillo, G naranja, D rojo-naranja…)
const FIFTHS_COLORS = ['#ffd23f', '#ffa62b', '#ff6b3d', '#ff3d4a', '#ff3fa4', '#c23fe0',
  '#7b4fd6', '#3b6fe0', '#26a8c9', '#1fb58f', '#2fae6e', '#8bc34a'];
export function noteColor(pc) { return FIFTHS_COLORS[(pc * 7) % 12]; }

export const mod = (n, m = 12) => ((n % m) + m) % m;
/** Afinación de referencia. Estándar internacional (ISO 16): La4 = 440 Hz. */
let A4 = 440;
export const getA4 = () => A4;
export function setA4(hz) { if (hz >= 415 && hz <= 466) A4 = hz; }
export const midiToFreq = (m) => A4 * Math.pow(2, (m - 69) / 12);
export const freqToMidi = (f) => 69 + 12 * Math.log2(f / A4);

/** Nombre de una clase de altura. naming: 'latin' | 'english'. */
export function pcName(pc, { flats = false, naming = 'english' } = {}) {
  const n = (flats ? FLAT : SHARP)[mod(pc)];
  if (naming !== 'latin') return n;
  return LATIN[n[0]] + n.slice(1).replace('#', '♯').replace('b', '♭');
}
export function pretty(n) { return n.replace('#', '♯').replace(/(?<=[A-G])b/, '♭'); }
export function midiName(m, opts) { return pcName(m, opts) + (Math.floor(m / 12) - 1); }

export function parseNote(s) {
  const m = /^([A-Ga-g])([#b♯♭]?)/.exec(s.trim());
  if (!m) return null;
  let pc = SHARP.indexOf(m[1].toUpperCase());
  if (m[2] === '#' || m[2] === '♯') pc++;
  if (m[2] === 'b' || m[2] === '♭') pc--;
  return { pc: mod(pc), len: m[0].length };
}

export const INTERVALS = [
  { st: 0, short: 'U', name: 'Unísono' },
  { st: 1, short: '2m', name: 'Segunda menor (semitono)' },
  { st: 2, short: '2M', name: 'Segunda mayor (tono)' },
  { st: 3, short: '3m', name: 'Tercera menor' },
  { st: 4, short: '3M', name: 'Tercera mayor' },
  { st: 5, short: '4J', name: 'Cuarta justa' },
  { st: 6, short: 'TT', name: 'Tritono' },
  { st: 7, short: '5J', name: 'Quinta justa' },
  { st: 8, short: '6m', name: 'Sexta menor' },
  { st: 9, short: '6M', name: 'Sexta mayor' },
  { st: 10, short: '7m', name: 'Séptima menor' },
  { st: 11, short: '7M', name: 'Séptima mayor' },
  { st: 12, short: '8J', name: 'Octava' },
];

export const SCALES = {
  major: { name: 'Mayor (jónica)', steps: [0, 2, 4, 5, 7, 9, 11], formula: 'T T S T T T S', mood: 'Alegre, luminosa, estable' },
  minor: { name: 'Menor natural (eólica)', steps: [0, 2, 3, 5, 7, 8, 10], formula: 'T S T T S T T', mood: 'Triste, nostálgica, seria' },
  harmonicMinor: { name: 'Menor armónica', steps: [0, 2, 3, 5, 7, 8, 11], formula: 'T S T T S T½ S', mood: 'Exótica, dramática' },
  melodicMinor: { name: 'Menor melódica', steps: [0, 2, 3, 5, 7, 9, 11], formula: 'T S T T T T S', mood: 'Jazz, elegante' },
  pentaMajor: { name: 'Pentatónica mayor', steps: [0, 2, 4, 7, 9], formula: 'T T T½ T T½', mood: 'Country, pop, folclor' },
  pentaMinor: { name: 'Pentatónica menor', steps: [0, 3, 5, 7, 10], formula: 'T½ T T T½ T', mood: 'Rock, blues: la primera para improvisar' },
  blues: { name: 'Blues', steps: [0, 3, 5, 6, 7, 10], formula: 'T½ T S S T½ T', mood: 'Blues: la "nota triste" (♭5)' },
  dorian: { name: 'Dórica', steps: [0, 2, 3, 5, 7, 9, 10], formula: 'T S T T T S T', mood: 'Menor con luz (funk, Santana)' },
  phrygian: { name: 'Frigia', steps: [0, 1, 3, 5, 7, 8, 10], formula: 'S T T T S T T', mood: 'Flamenca, española' },
  lydian: { name: 'Lidia', steps: [0, 2, 4, 6, 7, 9, 11], formula: 'T T T S T T S', mood: 'Soñadora, cine' },
  mixolydian: { name: 'Mixolidia', steps: [0, 2, 4, 5, 7, 9, 10], formula: 'T T S T T S T', mood: 'Rock, vallenato, blues mayor' },
  locrian: { name: 'Locria', steps: [0, 1, 3, 5, 6, 8, 10], formula: 'S T T S T T T', mood: 'Inestable, tensa' },
  chromatic: { name: 'Cromática', steps: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], formula: 'S × 12', mood: 'Todas las notas' },
};

export const CHORDS = {
  '': { name: 'Mayor', st: [0, 4, 7], feel: 'alegre, estable' },
  'm': { name: 'Menor', st: [0, 3, 7], feel: 'triste, oscuro' },
  'dim': { name: 'Disminuido', st: [0, 3, 6], feel: 'tenso, inestable' },
  'aug': { name: 'Aumentado', st: [0, 4, 8], feel: 'suspenso, misterio' },
  'sus2': { name: 'Suspendido 2', st: [0, 2, 7], feel: 'abierto, flotante' },
  'sus4': { name: 'Suspendido 4', st: [0, 5, 7], feel: 'espera resolver' },
  '5': { name: 'Quinta (power chord)', st: [0, 7], feel: 'neutral, rock' },
  '6': { name: 'Sexta', st: [0, 4, 7, 9], feel: 'retro, dulce' },
  'm6': { name: 'Menor sexta', st: [0, 3, 7, 9], feel: 'misterioso' },
  '7': { name: 'Séptima (dominante)', st: [0, 4, 7, 10], feel: 'pide resolver, blues' },
  'maj7': { name: 'Séptima mayor', st: [0, 4, 7, 11], feel: 'suave, romántico' },
  'm7': { name: 'Menor séptima', st: [0, 3, 7, 10], feel: 'relajado, soul' },
  'm7b5': { name: 'Semidisminuido', st: [0, 3, 6, 10], feel: 'jazz, tensión suave' },
  'dim7': { name: 'Disminuido séptima', st: [0, 3, 6, 9], feel: 'dramático' },
  'add9': { name: 'Añadida novena', st: [0, 4, 7, 14], feel: 'brillante, moderno' },
  '9': { name: 'Novena', st: [0, 4, 7, 10, 14], feel: 'funk, jazz' },
};

export const MINOR_FUNCTIONS = ['Tónica menor (casa)', 'Subdominante (tensa)', 'Relativa mayor (luz)', 'Subdominante menor', 'Dominante (más fuerte si la haces mayor: V)', 'Subdominante (épica)', 'Subtónica (rock, latino)'];
export const MAJOR_DEGREES = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
export const MINOR_DEGREES = ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'];
export const FUNCTIONS = ['Tónica (casa)', 'Subdominante (preparación)', 'Tónica (sustituta)', 'Subdominante (se aleja)', 'Dominante (tensión → vuelve a casa)', 'Tónica relativa (el lado triste)', 'Dominante (sensible)'];

/** Orden del círculo de quintas (12 tonalidades mayores) y sus relativas menores. */
export const CIRCLE = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5];
const FLAT_MAJOR = new Set([5, 10, 3, 8, 1, 6]); // F Bb Eb Ab Db Gb

/** Una tonalidad usa bemoles si su relativa mayor está en el lado de los bemoles. */
export function keyUsesFlats(tonic, mode = 'major') {
  const rel = mode === 'major' ? tonic : mod(tonic + 3);
  return FLAT_MAJOR.has(rel);
}

/** Armadura: número de ♯ (positivo) o ♭ (negativo). */
export function keySignature(tonic, mode = 'major') {
  const rel = mode === 'major' ? tonic : mod(tonic + 3);
  const i = CIRCLE.indexOf(rel);
  const n = i <= 6 ? i : i - 12; // Gb (i=6) se cuenta como 6♯ = F#
  const sharpsOrder = ['F#', 'C#', 'G#', 'D#', 'A#', 'E#'];
  const flatsOrder = ['Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb'];
  if (rel === 6) return { count: 6, type: 'sharp', notes: sharpsOrder, alt: { count: 6, notes: flatsOrder } };
  if (n >= 0) return { count: n, type: 'sharp', notes: sharpsOrder.slice(0, n) };
  return { count: -n, type: 'flat', notes: flatsOrder.slice(0, -n) };
}

export function scalePcs(tonic, scale = 'major') {
  return SCALES[scale].steps.map((s) => mod(tonic + s));
}

/** Nombra correctamente las notas de una escala de 7 notas (una letra por nota). */
export function spellScale(tonic, scale = 'major', flatsPref) {
  const pcs = scalePcs(tonic, scale);
  const flats = flatsPref ?? keyUsesFlats(tonic, scale === 'major' || scale === 'lydian' || scale === 'mixolydian' ? 'major' : 'minor');
  if (pcs.length !== 7) return pcs.map((pc) => (flats ? FLAT : SHARP)[pc]);
  const letters = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const natural = [0, 2, 4, 5, 7, 9, 11];
  const startName = (flats ? FLAT : SHARP)[tonic];
  let li = letters.indexOf(startName[0]);
  return pcs.map((pc) => {
    const L = letters[li % 7]; li++;
    let diff = mod(pc - natural[letters.indexOf(L)]);
    if (diff > 6) diff -= 12;
    return L + (diff > 0 ? '#'.repeat(diff) : 'b'.repeat(-diff));
  });
}

export function chordQuality(intervals) {
  const key = intervals.join(',');
  for (const [sym, c] of Object.entries(CHORDS)) if (c.st.map((x) => x % 12).join(',') === key) return sym;
  return null;
}

/** Acordes diatónicos (tríadas o cuatriadas) de una tonalidad. */
export function diatonicChords(tonic, mode = 'major', sevenths = false) {
  const steps = SCALES[mode === 'major' ? 'major' : 'minor'].steps;
  const flats = keyUsesFlats(tonic, mode);
  const names = spellScale(tonic, mode === 'major' ? 'major' : 'minor', flats);
  return steps.map((_, d) => {
    const tones = [0, 2, 4, ...(sevenths ? [6] : [])].map((k) => steps[(d + k) % 7] + (d + k >= 7 ? 12 : 0));
    const ints = tones.map((t) => mod(t - tones[0]));
    const quality = chordQuality(ints) ?? '';
    const root = mod(tonic + steps[d]);
    return {
      degree: (mode === 'major' ? MAJOR_DEGREES : MINOR_DEGREES)[d].replace('°', sevenths ? '' : '°') + (sevenths ? ({ maj7: 'maj7', m7b5: 'ø7' }[quality] ?? '7') : ''),
      root, quality, name: names[d] + quality,
      pcs: tones.map((t) => mod(tonic + t)),
      fn: (mode === 'major' ? FUNCTIONS : MINOR_FUNCTIONS)[d],
    };
  });
}

export const PROGRESSIONS = [
  { id: 'pop', name: 'Pop universal', degrees: [0, 4, 5, 3], roman: 'I – V – vi – IV', tip: 'Miles de canciones pop usan exactamente esto.' },
  { id: 'doo', name: 'Años 50 / balada', degrees: [0, 5, 3, 4], roman: 'I – vi – IV – V', tip: 'Balada clásica y doo-wop.' },
  { id: 'sad', name: 'Pop melancólico', degrees: [5, 3, 0, 4], roman: 'vi – IV – I – V', tip: 'La misma del pop, empezando por el acorde menor: suena más triste.' },
  { id: 'three', name: 'Tres acordes', degrees: [0, 3, 4, 0], roman: 'I – IV – V – I', tip: 'Base del rock, folclor, rancheras y vallenato.' },
  { id: 'jazz', name: 'Cadencia de jazz', degrees: [1, 4, 0, 0], roman: 'ii – V – I', tip: 'El movimiento más importante del jazz.' },
  { id: 'canon', name: 'Canon', degrees: [0, 4, 5, 2, 3, 0, 3, 4], roman: 'I – V – vi – iii – IV – I – IV – V', tip: 'Inspirada en el famoso Canon barroco.' },
  { id: 'blues', name: 'Blues de 12 compases', degrees: [0, 0, 0, 0, 3, 3, 0, 0, 4, 3, 0, 4], roman: 'I I I I · IV IV I I · V IV I V', tip: 'Usa acordes de séptima (7) para el sonido blues.' },
  { id: 'andaluza', name: 'Cadencia andaluza (menor)', degrees: [5, 4, 3, 2], roman: 'vi – V – IV – III (en menor: i – VII – VI – V)', tip: 'Flamenco, rumba y mucha música latina.', minorOnly: false },
];

// ---------- Acordes: parseo y transporte ----------
const CHORD_RE = /^([A-G](?:#|b|♯|♭)?)((?:maj7|maj|m7b5|m7|m6|mmaj7|min|m|dim7|dim|°|aug|\+|sus2|sus4|sus|add9|add|7|9|11|13|6|5)*[0-9#b()]*)(?:\/([A-G](?:#|b|♯|♭)?))?$/;

export function parseChord(sym) {
  const m = CHORD_RE.exec(sym.trim());
  if (!m) return null;
  const root = parseNote(m[1]).pc;
  const bass = m[3] ? parseNote(m[3]).pc : null;
  let suffix = m[2] || '';
  return { root, suffix, bass, rootTxt: m[1], bassTxt: m[3] || null };
}

/** Calidad general de un acorde parseado: 'major' | 'minor' | 'dim' | 'other'. */
export function chordFamily(suffix) {
  if (/^(dim|°|m7b5)/.test(suffix)) return 'dim';
  if (/^(m(?!aj)|min)/.test(suffix)) return 'minor';
  if (/^(aug|\+|sus|5$)/.test(suffix)) return 'other';
  return 'major';
}

export function transposeChord(sym, semis, flats) {
  const c = parseChord(sym);
  if (!c) return null;
  const names = flats ? FLAT : SHARP;
  const r = names[mod(c.root + semis)];
  const b = c.bass != null ? '/' + names[mod(c.bass + semis)] : '';
  return r + c.suffix + b;
}

const TOKEN_RE = /\S+/g;
/** Transporta texto con acordes. Devuelve el texto y la lista de tokens no reconocidos en líneas de acordes. */
export function transposeText(text, semis, flats) {
  return text.split('\n').map((line) => {
    const tokens = line.match(TOKEN_RE) || [];
    const chordish = tokens.filter((t) => parseChord(t.replace(/[|,]/g, ''))).length;
    if (!tokens.length || chordish / tokens.length < 0.6) return line; // línea de letra: no tocar
    return line.replace(TOKEN_RE, (t) => {
      const clean = t.replace(/[|,]/g, '');
      const tr = transposeChord(clean, semis, flats);
      return tr ? t.replace(clean, tr) : t;
    });
  }).join('\n');
}

export function extractChords(text) {
  const out = [];
  for (const line of text.split('\n')) {
    const tokens = line.match(TOKEN_RE) || [];
    const parsed = tokens.map((t) => parseChord(t.replace(/[|,]/g, '')));
    if (!tokens.length || parsed.filter(Boolean).length / tokens.length < 0.6) continue;
    parsed.forEach((p) => p && out.push(p));
  }
  return out;
}

/** Detecta la tonalidad más probable de una lista de acordes. */
export function detectKey(chords) {
  if (!chords.length) return [];
  const results = [];
  for (const mode of ['major', 'minor']) {
    for (let t = 0; t < 12; t++) {
      const dia = diatonicChords(t, mode);
      let score = 0;
      for (const c of chords) {
        const fam = chordFamily(c.suffix);
        const d = dia.find((x) => x.root === c.root);
        if (!d) { continue; }
        const dFam = chordFamily(d.quality);
        score += dFam === fam || fam === 'other' ? 2 : 0.5;
        // V mayor en menor (armónica) es muy común
        if (mode === 'minor' && c.root === mod(t + 7) && fam === 'major') score += 1.5;
      }
      const first = chords[0], last = chords[chords.length - 1];
      const tonicFam = mode === 'major' ? 'major' : 'minor';
      if (first.root === t && chordFamily(first.suffix) === tonicFam) score += 2.5;
      if (last.root === t && chordFamily(last.suffix) === tonicFam) score += 2;
      results.push({ tonic: t, mode, score: score / chords.length });
    }
  }
  return results.sort((a, b) => b.score - a.score);
}

export function keyName(tonic, mode, naming = 'english') {
  const flats = keyUsesFlats(tonic, mode);
  return pcName(tonic, { flats, naming }) + (mode === 'major' ? ' mayor' : ' menor');
}

// ---------- Detección de acorde a partir de notas MIDI ----------
const DETECT_ORDER = ['', 'm', '7', 'maj7', 'm7', 'dim', 'aug', 'sus4', 'sus2', 'm7b5', 'dim7', '6', 'm6', '5', 'add9', '9'];
export function detectChord(midis, flats = false) {
  if (midis.length < 2) return null;
  const sorted = [...midis].sort((a, b) => a - b);
  const pcs = [...new Set(sorted.map((m) => mod(m)))];
  const bass = mod(sorted[0]);
  const candidates = [];
  for (const root of pcs) {
    const set = new Set(pcs.map((p) => mod(p - root)));
    for (const sym of DETECT_ORDER) {
      const tpl = new Set(CHORDS[sym].st.map((x) => x % 12));
      if (tpl.size === set.size && [...tpl].every((x) => set.has(x))) {
        candidates.push({ root, sym, rank: (root === bass ? 0 : 10) + DETECT_ORDER.indexOf(sym) });
      }
    }
  }
  if (!candidates.length) {
    if (pcs.length === 2) {
      const iv = mod(pcs[1] - pcs[0]);
      return { name: INTERVALS[iv].name, interval: true };
    }
    return null;
  }
  candidates.sort((a, b) => a.rank - b.rank);
  const c = candidates[0];
  const names = flats ? FLAT : SHARP;
  const slash = c.root !== bass ? '/' + names[bass] : '';
  return { name: names[c.root] + c.sym + slash, root: c.root, sym: c.sym, quality: CHORDS[c.sym].name, feel: CHORDS[c.sym].feel };
}

/** Voicing cómodo para un acorde (notas MIDI) alrededor de una octava base. */
export function voiceChord(root, sym, base = 48) {
  const r = base + mod(root - mod(base));
  return CHORDS[sym].st.map((s) => r + s);
}

// ---------- Rango vocal ----------
export const VOICE_TYPES = [
  { id: 'bajo', name: 'Bajo', low: 40, high: 64 },
  { id: 'baritono', name: 'Barítono', low: 43, high: 67 },
  { id: 'tenor', name: 'Tenor', low: 48, high: 72 },
  { id: 'contralto', name: 'Contralto', low: 53, high: 77 },
  { id: 'mezzo', name: 'Mezzosoprano', low: 57, high: 81 },
  { id: 'soprano', name: 'Soprano', low: 60, high: 84 },
];
export function classifyVoice(low, high) {
  let best = null, bestScore = -Infinity;
  for (const v of VOICE_TYPES) {
    const overlap = Math.min(high, v.high) - Math.max(low, v.low);
    const centerDist = Math.abs((low + high) / 2 - (v.low + v.high) / 2);
    const s = overlap - centerDist * 0.8;
    if (s > bestScore) { bestScore = s; best = v; }
  }
  return best;
}

// ---------- Perfil vocal (orientativo) ----------
// Valores aproximados de la pedagogía vocal clásica: rango típico, centro de tesitura y segundo passaggio (nota MIDI).
export const VOICE_PROFILES = [
  { id: 'bajo', name: 'Bajo', low: 40, high: 64, center: 50, pass: 60,
    subtypes: [{ id: 'cantante', name: 'Bajo cantante', desc: 'Voz grave pero ágil y cantabile; frecuente en ópera italiana.' }, { id: 'profundo', name: 'Bajo profundo', desc: 'La voz más grave y oscura; llega cómoda a Re2 o más abajo.' }] },
  { id: 'baritono', name: 'Barítono', low: 43, high: 67, center: 53, pass: 64,
    subtypes: [{ id: 'lirico', name: 'Barítono lírico', desc: 'Timbre claro y flexible, agudos fáciles hacia Fa4–Sol4.' }, { id: 'dramatico', name: 'Barítono dramático', desc: 'Timbre oscuro y potente, con cuerpo en la zona media-grave.' }, { id: 'bajobaritono', name: 'Bajo-barítono', desc: 'Entre barítono y bajo: graves sólidos hasta Fa2 y agudos de barítono.' }] },
  { id: 'tenor', name: 'Tenor', low: 48, high: 72, center: 58, pass: 67,
    subtypes: [{ id: 'ligero', name: 'Tenor ligero', desc: 'Voz brillante, ágil y aguda; agudos muy fáciles (Do5 y más).' }, { id: 'lirico', name: 'Tenor lírico', desc: 'Timbre cálido y redondo; el más común en baladas y ópera romántica.' }, { id: 'spinto', name: 'Tenor spinto', desc: 'Lírico con más peso y potencia en los momentos dramáticos.' }, { id: 'dramatico', name: 'Tenor dramático', desc: 'Voz grande y oscura, con mucho cuerpo; agudos potentes pero menos ligeros.' }] },
  { id: 'contralto', name: 'Contralto', low: 53, high: 77, center: 63, pass: 74,
    subtypes: [{ id: 'contralto', name: 'Contralto', desc: 'La voz femenina más grave, oscura y profunda.' }] },
  { id: 'mezzo', name: 'Mezzosoprano', low: 57, high: 81, center: 66, pass: 76,
    subtypes: [{ id: 'lirica', name: 'Mezzosoprano lírica', desc: 'Timbre cálido y flexible, con agudos cómodos hasta La5.' }, { id: 'dramatica', name: 'Mezzosoprano dramática', desc: 'Voz rica y potente, con graves de pecho fuertes.' }] },
  { id: 'soprano', name: 'Soprano', low: 60, high: 84, center: 70, pass: 78,
    subtypes: [{ id: 'ligera', name: 'Soprano ligera (de coloratura)', desc: 'Muy aguda, brillante y ágil; sobreagudos por encima de Do6.' }, { id: 'lirica', name: 'Soprano lírica', desc: 'Timbre redondo y cálido; la soprano más común.' }, { id: 'spinto', name: 'Soprano spinto', desc: 'Lírica con más potencia y dramatismo.' }, { id: 'dramatica', name: 'Soprano dramática', desc: 'Voz grande y oscura que se impone sobre la orquesta.' }] },
];

const clamp01 = (x) => Math.max(0, Math.min(1, x));

/**
 * Clasificación orientativa. Entradas en MIDI; brightness 0 (oscuro) … 1 (brillante) o null.
 * @returns {{type, subtype, ranking, weight, confidence:'baja'|'media'|'alta', reasons:string[]}}
 */
export function classifyVoiceProfile({ low, high, tessLow = null, tessHigh = null, passaggio = null, brightness = null }) {
  const center = tessLow != null && tessHigh != null ? (tessLow + tessHigh) / 2 : (low + high) / 2 - 1;
  const ranking = VOICE_PROFILES.map((v) => {
    const overlap = Math.max(0, Math.min(high, v.high) - Math.max(low, v.low)) / Math.max(1, high - low);
    let s = overlap * 2 - Math.abs(center - v.center) / 5;
    if (passaggio != null) s -= Math.abs(passaggio - v.pass) / 4;
    s -= Math.max(0, v.low - low - 3) / 6; // si bajas mucho más que el tipo, penaliza
    return { v, s };
  }).sort((a, b) => b.s - a.s);
  const type = ranking[0].v;
  const gap = ranking[0].s - ranking[1].s;
  // peso vocal: timbre oscuro + tesitura baja dentro de tu rango = voz más "pesada"
  const rel = clamp01((center - low) / Math.max(1, high - low) / 0.6);
  const bright = brightness ?? 0.5;
  const weight = 0.6 * (1 - bright) + 0.4 * (1 - rel);
  let sub;
  const S = type.subtypes;
  if (type.id === 'bajo') sub = low <= 38 ? S[1] : S[0];
  else if (type.id === 'baritono') sub = low <= 41 ? S[2] : weight < 0.55 ? S[0] : S[1];
  else if (S.length === 1) sub = S[0];
  else if (S.length === 2) sub = weight < 0.55 ? S[0] : S[1];
  else {
    const veryHigh = high >= type.high + 4;
    sub = veryHigh || weight < 0.35 ? S[0] : weight < 0.55 ? S[1] : weight < 0.72 ? S[2] : S[3];
  }
  const reasons = [`Tu rango (${high - low} semitonos) encaja mejor con ${type.name.toLowerCase()}.`];
  if (passaggio != null) reasons.push(`Tu zona de quiebre está cerca de la típica de ${type.name.toLowerCase()}.`);
  if (brightness != null) reasons.push(bright > 0.6 ? 'Tu timbre suena brillante (más armónicos agudos).' : bright < 0.4 ? 'Tu timbre suena oscuro y con cuerpo.' : 'Tu timbre es equilibrado.');
  const measured = [tessLow != null, passaggio != null, brightness != null].filter(Boolean).length;
  const confidence = gap > 0.6 && measured >= 2 ? 'alta' : gap > 0.25 || measured >= 2 ? 'media' : 'baja';
  return { type, subtype: sub, ranking: ranking.map((r) => ({ id: r.v.id, name: r.v.name, score: r.s })), weight, confidence, reasons };
}

/** Busca el quiebre (salto brusco hacia arriba) en una sirena ascendente. frames: [{t, m}] */
export function findBreak(frames, minAbove) {
  for (let i = 2; i < frames.length; i++) {
    const a = frames[i - 2].m, b = frames[i - 1].m, c = frames[i].m;
    const dt = frames[i].t - frames[i - 1].t;
    if (b >= minAbove && c - b >= 1.6 && dt < 0.12 && b >= a - 0.3) return b;
  }
  return null;
}
