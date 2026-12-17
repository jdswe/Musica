// Detección de frecuencia fundamental por autocorrelación normalizada (método McLeod simplificado).

/**
 * @param {Float32Array} buf muestras en [-1, 1]
 * @param {number} sr frecuencia de muestreo
 * @returns {{freq:number, clarity:number, rms:number}|null}
 */
export function detectPitch(buf, sr, { minFreq = 72, maxFreq = 1100, threshold = 0.0025, minClarity = 0.8 } = {}) {
  const n = buf.length;
  let rms = 0;
  for (let i = 0; i < n; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / n);
  if (rms < threshold) return null;

  const minLag = Math.floor(sr / maxFreq), maxLag = Math.min(Math.floor(sr / minFreq), n - 1);
  const nsdf = new Float32Array(maxLag + 2);
  for (let lag = minLag; lag <= maxLag + 1; lag++) {
    let ac = 0, m = 0;
    for (let i = 0; i < n - lag; i++) { ac += buf[i] * buf[i + lag]; m += buf[i] * buf[i] + buf[i + lag] * buf[i + lag]; }
    nsdf[lag] = m > 0 ? (2 * ac) / m : 0;
  }
  // Encontrar picos positivos tras cruces por cero, tomar el primero que supere k·máximo
  const peaks = [];
  let pos = false, best = -1, bestLag = -1;
  for (let lag = minLag + 1; lag <= maxLag; lag++) {
    if (nsdf[lag] > 0 && nsdf[lag - 1] <= 0) { pos = true; best = -1; }
    if (pos && nsdf[lag] > best) { best = nsdf[lag]; bestLag = lag; }
    if (pos && nsdf[lag] <= 0 && nsdf[lag - 1] > 0) { peaks.push([bestLag, best]); pos = false; }
  }
  if (pos && bestLag > 0) peaks.push([bestLag, best]);
  if (!peaks.length) return null;
  const max = Math.max(...peaks.map((p) => p[1]));
  const chosen = peaks.find((p) => p[1] >= 0.9 * max);
  const [lag, clarity] = chosen;
  if (clarity < minClarity) return null;
  // interpolación parabólica
  const a = nsdf[lag - 1], b = nsdf[lag], c = nsdf[lag + 1];
  const den = a - 2 * b + c;
  const shift = den !== 0 ? (0.5 * (a - c)) / den : 0;
  return { freq: sr / (lag + shift), clarity, rms };
}
