// Rueda de tonalidades interactiva: selector, grados, progresiones, mayor vs menor y transportador.
import { h, svg, nn, chordLabel, toast } from '../core/ui.js';
import * as T from '../core/theory.js';
import { audio, chord as playChord, now, melody, at, strum } from '../core/audio.js';
import { miniPiano, noteDots } from './components.js';
import { createAstrolabe } from './astrolabe.js';

const THREE_COLOR = (hex) => parseInt(hex.slice(1), 16);
const CX = 300, CY = 300;
const R = { out: 292, mid: 196, inn: 112, hub: 62 };
const STEP = 30;

function arc(r1, r2, a0, a1) {
  const p = (r, a) => [CX + r * Math.cos((a * Math.PI) / 180), CY + r * Math.sin((a * Math.PI) / 180)];
  const [x1, y1] = p(r2, a0), [x2, y2] = p(r2, a1), [x3, y3] = p(r1, a1), [x4, y4] = p(r1, a0);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M${x1},${y1} A${r2},${r2} 0 ${large} 1 ${x2},${y2} L${x3},${y3} A${r1},${r1} 0 ${large} 0 ${x4},${y4} Z`;
}
const polar = (r, a) => [CX + r * Math.cos((a * Math.PI) / 180), CY + r * Math.sin((a * Math.PI) / 180)];

export function mount(root) {
  let idx = 0; // posición en el círculo (0 = C)
  let mode = 'major';
  let sevenths = false;
  let instrument = 'piano';
  let rotation = 0; // grados aplicados a la rueda
  const timers = [];

  const tonic = () => (mode === 'major' ? T.CIRCLE[idx] : T.mod(T.CIRCLE[idx] + 9));

  // ---------- SVG ----------
  const rot = svg('g', { class: 'rot' });
  const s = svg('svg', { viewBox: '-24 -26 648 650', class: 'wheel-svg', role: 'listbox', 'aria-label': 'Rueda de tonalidades. Usa flechas izquierda y derecha para girar.', tabindex: 0 });
  const defs = svg('defs');
  defs.append(
    svg('radialGradient', { id: 'shine', cx: '50%', cy: '35%', r: '70%' },
      svg('stop', { offset: '0', 'stop-color': '#fff', 'stop-opacity': '.25' }),
      svg('stop', { offset: '1', 'stop-color': '#fff', 'stop-opacity': '0' })),
    svg('filter', { id: 'glow' }, svg('feGaussianBlur', { stdDeviation: '6', result: 'b' }),
      svg('feMerge', {}, svg('feMergeNode', { in: 'b' }), svg('feMergeNode', { in: 'SourceGraphic' }))));
  s.append(defs);
  s.append(svg('circle', { cx: CX, cy: CY, r: R.out + 6, fill: '#f3ecdf' }));

  const segs = [];
  T.CIRCLE.forEach((pc, k) => {
    const a0 = -90 + k * STEP - STEP / 2 + 0.6, a1 = a0 + STEP - 1.2;
    const minorPc = T.mod(pc + 9);
    const major = svg('path', { d: arc(R.mid + 2, R.out, a0, a1), fill: T.noteColor(pc), class: 'seg', 'data-k': k, 'data-ring': 'major' });
    const minor = svg('path', { d: arc(R.inn, R.mid - 2, a0, a1), fill: T.noteColor(minorPc), class: 'seg', 'data-k': k, 'data-ring': 'minor', opacity: 0.82 });
    const [tx, ty] = polar((R.mid + R.out) / 2 + 4, -90 + k * STEP);
    const [mx, my] = polar((R.inn + R.mid) / 2, -90 + k * STEP);
    const tMaj = svg('text', { x: tx, y: ty, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 46, 'font-weight': 800, fill: '#14121c' });
    const tMin = svg('text', { x: mx, y: my, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 22, 'font-weight': 800, fill: '#14121c' });
    rot.append(major, minor, tMaj, tMin);
    segs.push({ k, pc, minorPc, tMaj, tMin, tx, ty, mx, my });
  });
  rot.append(svg('circle', { cx: CX, cy: CY, r: R.out, fill: 'url(#shine)', 'pointer-events': 'none' }));
  s.append(rot);

  // Ventana fija (como la rueda física, pero animada)
  const win = svg('g', { 'pointer-events': 'none' });
  const mask = svg('path', { fill: '#0b0f1e', 'fill-opacity': 0.5, 'fill-rule': 'evenodd' });
  const frame = svg('path', { fill: 'none', stroke: '#14121c', 'stroke-width': 7, 'stroke-linejoin': 'round' });
  const tabsG = svg('g');
  win.append(mask, frame, tabsG);
  s.append(win);

  // Centro
  const hubT1 = svg('text', { x: CX, y: CY - 6, 'text-anchor': 'middle', 'font-size': 30, 'font-weight': 800, fill: '#ffc46b' });
  const hubT2 = svg('text', { x: CX, y: CY + 22, 'text-anchor': 'middle', 'font-size': 14, fill: '#a9b0cc' });
  s.append(svg('circle', { cx: CX, cy: CY, r: R.hub, fill: '#14121c', stroke: '#ffc46b', 'stroke-width': 2 }), hubT1, hubT2,
    svg('circle', { cx: CX, cy: CY - 40, r: 4, fill: '#ffc46b', filter: 'url(#glow)' }));

  function drawWindow() {
    const outer = [-1, 0, 1].map((o) => -90 + o * STEP);
    const a0o = -90 - 1.5 * STEP, a1o = -90 + 1.5 * STEP;
    const a1i = -90 + 2.5 * STEP;
    // máscara: todo el disco menos la ventana
    const full = `M${CX - R.out - 6},${CY} a${R.out + 6},${R.out + 6} 0 1 0 ${2 * (R.out + 6)},0 a${R.out + 6},${R.out + 6} 0 1 0 ${-2 * (R.out + 6)},0Z`;
    const wOuter = arc(R.mid, R.out + 6, a0o, a1o);
    const wInner = arc(R.inn - 4, R.mid, a0o, a1i);
    mask.setAttribute('d', `${full} ${wOuter} ${wInner}`);
    frame.setAttribute('d', `${wOuter} ${wInner}`);
    tabsG.replaceChildren();
    const labels = mode === 'major'
      ? { outer: ['IV', 'I', 'V'], inner: ['ii', 'vi', 'iii', 'vii°'] }
      : { outer: ['VI', 'III', 'VII'], inner: ['iv', 'i', 'v', 'ii°'] };
    outer.forEach((a, i) => {
      const [x, y] = polar(R.out + 4, a);
      tabsG.append(svg('circle', { cx: x, cy: y, r: 22, fill: '#14121c' }),
        svg('text', { x, y: y + 1, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 19, 'font-weight': 800, fill: labels.outer[i] === (mode === 'major' ? 'I' : 'III') ? '#ffc46b' : '#fff', 'font-family': 'Georgia, serif' }, labels.outer[i]));
    });
    [-1, 0, 1, 2].forEach((o, i) => {
      const [x, y] = polar(R.mid - 4, -90 + o * STEP);
      tabsG.append(svg('circle', { cx: x, cy: y, r: 16, fill: '#14121c' }),
        svg('text', { x, y: y + 1, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 14, 'font-weight': 800, fill: labels.inner[i] === 'i' ? '#ffc46b' : '#fff', 'font-family': 'Georgia, serif' }, labels.inner[i]));
    });
  }

  function paintLabels() {
    segs.forEach((sg) => {
      const flatsMaj = T.keyUsesFlats(sg.pc, 'major');
      const majName = sg.pc === 6 ? nn(6, { flats: true }) + '/' + nn(6) : nn(sg.pc, { flats: flatsMaj });
      // el segmento de vii° muestra el acorde disminuido
      const relK = T.mod(sg.k - idx);
      const minName = (sg.minorPc === 3 ? nn(3, { flats: true }) : nn(sg.minorPc, { flats: flatsMaj })) + (relK === 2 ? '°' : 'm');
      sg.tMaj.textContent = majName;
      sg.tMaj.setAttribute('font-size', majName.length > 3 ? 26 : majName.length > 2 ? 34 : 44);
      sg.tMin.textContent = minName;
      sg.tMin.setAttribute('font-size', minName.length > 4 ? 15 : 20);
      // contra-rotar el texto para que siempre se lea derecho
      const ang = rotation;
      sg.tMaj.setAttribute('transform', `rotate(${-ang} ${sg.tx} ${sg.ty})`);
      sg.tMin.setAttribute('transform', `rotate(${-ang} ${sg.mx} ${sg.my})`);
    });
    hubT1.textContent = nn(tonic(), { flats: T.keyUsesFlats(tonic(), mode) });
    hubT2.textContent = mode === 'major' ? 'mayor' : 'menor';
  }

  function setRotation(deg, animate = true) {
    rotation = deg;
    rot.style.transition = animate ? '' : 'none';
    rot.style.transform = `rotate(${deg}deg)`;
    rot.style.transformOrigin = '300px 300px';
    segs.forEach((sg) => {
      sg.tMaj.style.transition = sg.tMin.style.transition = animate ? 'transform .7s cubic-bezier(.2,.8,.2,1)' : 'none';
    });
    paintLabels();
  }
  function select(k, animate = true) {
    // ir por el camino más corto
    const cur = Math.round(-rotation / STEP);
    let delta = T.mod(k - cur, 12); if (delta > 6) delta -= 12;
    idx = T.mod(k, 12);
    setRotation(-(cur + delta) * STEP, animate);
    s.setAttribute('aria-activedescendant', '');
    s.setAttribute('aria-label', `Tonalidad seleccionada: ${T.keyName(tonic(), mode, 'latin')}. Flechas para girar.`);
    drawWindow(); renderPanel();
    astro?.setIndex(idx, animate);
    astro?.setHub(hubLabel(), mode);
    paintReadout();
  }
  const hubLabel = () => nn(tonic(), { flats: T.keyUsesFlats(tonic(), mode) });

  // Arrastrar para girar
  let drag = null;
  const angleOf = (e) => {
    const r = s.getBoundingClientRect();
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
  };
  s.addEventListener('pointerdown', (e) => {
    s.setPointerCapture(e.pointerId);
    drag = { a: angleOf(e), rot: rotation, moved: 0, target: e.target };
  });
  s.addEventListener('pointermove', (e) => {
    if (!drag) return;
    let d = angleOf(e) - drag.a; if (d > 180) d -= 360; if (d < -180) d += 360;
    drag.moved = Math.max(drag.moved, Math.abs(d));
    if (drag.moved > 4) setRotation(drag.rot + d, false);
  });
  s.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const t = drag.target;
    if (drag.moved <= 4) {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const seg = el?.closest?.('.seg') || t.closest?.('.seg');
      if (seg) {
        const k = Number(seg.dataset.k);
        if (seg.dataset.ring === 'minor' && mode === 'major') setMode('minor', k);
        else if (seg.dataset.ring === 'major' && mode === 'minor') setMode('major', k);
        else select(k);
        audio(); previewTonic();
      }
    } else {
      const k = T.mod(Math.round(-rotation / STEP), 12);
      idx = k; setRotation(-Math.round(-rotation / STEP) * STEP);
      drawWindow(); renderPanel(); audio(); previewTonic();
    }
    drag = null;
  });
  s.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); select(idx + 1); previewTonic(); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); select(idx - 1); previewTonic(); }
    if (e.key === 'm' || e.key === 'M') setMode(mode === 'major' ? 'minor' : 'major');
  });

  function previewTonic() {
    const dia = T.diatonicChords(tonic(), mode, sevenths);
    playChord(T.voiceChord(dia[0].root, dia[0].quality, 52), { dur: 1.2, instrument, vel: 0.6 });
  }

  function setMode(m, k = idx) {
    mode = m;
    modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    select(k);
    astro?.setMode(mode, hubLabel());
  }

  // ---------- Panel lateral ----------
  const panel = h('div');
  const modeBtns = [
    h('button.btn', { 'data-mode': 'major', 'aria-pressed': 'true', on: { click: () => setMode('major') } }, '☀ Mayor'),
    h('button.btn', { 'data-mode': 'minor', 'aria-pressed': 'false', on: { click: () => setMode('minor') } }, '☾ Menor'),
  ];
  const instBtn = h('button.btn', { on: { click: () => { instrument = instrument === 'piano' ? 'guitar' : 'piano'; instBtn.textContent = instrument === 'piano' ? '🎹 Sonido: piano' : '🎸 Sonido: guitarra'; } } }, '🎹 Sonido: piano');
  const sevBtn = h('button.btn', { 'aria-pressed': 'false', on: { click: () => { sevenths = !sevenths; sevBtn.setAttribute('aria-pressed', String(sevenths)); renderPanel(); } } }, '7 Con séptimas');
  const mini = miniPiano({ from: 48, to: 76, labels: true });

  function playDia(c, btn) {
    audio();
    const base = c.root < 5 ? 60 : 48;
    const midis = T.voiceChord(c.root, c.quality, base);
    if (instrument === 'guitar') strum([midis[0] - 12, ...midis], { vel: 0.8 });
    else playChord([midis[0] - 12, ...midis], { dur: 1.5, vel: 0.65 });
    mini.highlight(midis.map((m) => T.mod(m)));
    const fam = T.chordFamily(c.quality);
    astro?.pulse(T.CIRCLE.indexOf(fam === 'major' ? c.root : T.mod(c.root + 3)), fam === 'major' ? 'major' : 'minor', THREE_COLOR(T.noteColor(c.root)));
    btn?.classList.add('playing'); setTimeout(() => btn?.classList.remove('playing'), 600);
  }

  function renderPanel() {
    const t = tonic();
    const flats = T.keyUsesFlats(t, mode);
    const sig = T.keySignature(t, mode);
    const dia = T.diatonicChords(t, mode, sevenths);
    const scaleNames = T.spellScale(t, mode === 'major' ? 'major' : 'minor');
    const rel = mode === 'major' ? T.mod(t + 9) : T.mod(t + 3);
    mini.highlight(T.scalePcs(t, mode === 'major' ? 'major' : 'minor'));

    const diaBtns = dia.map((c) => {
      const b = h('button.dia', { style: { '--c': T.noteColor(c.root) }, title: c.fn },
        h('div.deg', c.degree), h('div.nm', { style: { color: T.noteColor(c.root) } }, chordLabel(c.name)), h('div.fn', c.fn));
      b.addEventListener('click', () => playDia(c, b));
      return b;
    });

    const progs = T.PROGRESSIONS.map((p) => {
      const names = p.degrees.map((d) => dia[d]);
      const spans = names.map((c) => h('span', chordLabel(c.name)));
      const run = () => {
        audio();
        const beat = 60 / tempo.valueAsNumber;
        const t0 = now() + 0.05;
        timers.forEach(clearTimeout); timers.length = 0;
        names.forEach((c, i) => {
          const when = t0 + i * beat * 2;
          const midis = T.voiceChord(c.root, c.quality, c.root < 5 ? 60 : 48);
          if (instrument === 'guitar') { strum([midis[0] - 12, ...midis], { when }); strum([midis[0] - 12, ...midis], { when: when + beat, dir: 'up', vel: 0.5 }); }
          else playChord([midis[0] - 12, ...midis], { when, dur: beat * 2 - 0.05, vel: 0.6 });
          timers.push(at(when, () => { spans.forEach((sp, j) => sp.classList.toggle('on', j === i)); mini.highlight(midis.map((m) => T.mod(m))); }));
        });
        timers.push(at(t0 + names.length * beat * 2, () => spans.forEach((sp) => sp.classList.remove('on'))));
      };
      return h('div.prog', h('button.btn', { on: { click: run }, 'aria-label': 'Escuchar ' + p.name }, '▶'),
        h('div', { style: { flex: 1, minWidth: '200px' } }, h('strong', p.name), ' ', h('span.small.muted', p.roman), h('div.chords', spans), h('div.small.muted', p.tip)));
    });

    panel.replaceChildren(
      h('div.row', ...modeBtns, sevBtn, instBtn),
      h('h2', { style: { marginTop: '16px', fontSize: '2.4rem' } }, T.keyName(t, mode, 'latin'), h('span.muted', { style: { fontSize: '1.2rem' } }, '  ·  ' + T.keyName(t, mode, 'english').replace('mayor', 'major').replace('menor', 'minor'))),
      h('p', 'Relativa ', mode === 'major' ? 'menor' : 'mayor', ': ', h('b', T.keyName(rel, mode === 'major' ? 'minor' : 'major', 'latin')),
        ' (mismas notas, otro "centro"). Armadura: ',
        h('b', sig.count === 0 ? 'sin alteraciones' : `${sig.count} ${sig.type === 'sharp' ? 'sostenido(s) ♯' : 'bemol(es) ♭'}: ${sig.notes.map(chordLabel).join(' ')}`)),
      h('h3', 'Notas de la escala'),
      h('div.row', scaleNames.map((n, i) => h('span.note-dot', { style: { background: T.noteColor(T.scalePcs(t, mode === 'major' ? 'major' : 'minor')[i]) } }, chordLabel(n)))),
      h('div', { style: { margin: '14px 0' } }, mini.el),
      h('h3', 'Los 7 acordes de esta tonalidad (clic = escuchar)'),
      h('div.dia-chords', diaBtns),
      h('p.small.muted', { style: { marginTop: '8px' } }, mode === 'major'
        ? 'Regla de oro en mayor: I, IV y V son MAYORES · ii, iii y vi son MENORES · vii° es disminuido.'
        : 'En menor: i, iv y v son menores · III, VI y VII son mayores · ii° disminuido. Truco: casi siempre se cambia v por V mayor (p. ej. Mi en vez de Mim en La menor) para que "jale" más hacia casa.'),
      h('h3', { style: { marginTop: '18px' } }, 'Progresiones famosas en esta tonalidad'),
      h('label.field', { style: { flexDirection: 'row', alignItems: 'center', gap: '8px' } }, 'Tempo', tempo, tempoOut),
      ...progs,
    );
  }
  const tempo = h('input', { type: 'range', min: 50, max: 160, value: 90, 'aria-label': 'Tempo' });
  const tempoOut = h('span', '90 bpm');
  tempo.addEventListener('input', () => { tempoOut.textContent = tempo.value + ' bpm'; });

  // ---------- Escenario del astrolabio ----------
  const readKey = h('h2.astro-key');
  const readSig = h('p.astro-sig');
  const readChords = h('p.astro-chords');
  function paintReadout() {
    const t = tonic(), sig = T.keySignature(t, mode);
    readKey.textContent = T.keyName(t, mode, nn(0) === 'Do' ? 'latin' : 'english');
    readSig.textContent = sig.count === 0 ? 'Sin sostenidos ni bemoles' : `${sig.count} ${sig.type === 'sharp' ? (sig.count === 1 ? 'sostenido' : 'sostenidos') : (sig.count === 1 ? 'bemol' : 'bemoles')}: ${sig.notes.map(chordLabel).join(' ')}`;
    readChords.textContent = T.diatonicChords(t, mode).map((c) => chordLabel(c.name).replace('dim', '°')).join('   ');
  }
  const astroHost = h('div.astro-canvas');
  const stage = h('section.astro-stage', astroHost,
    h('div.astro-readout', readKey, readSig, readChords),
    h('p.astro-hint', 'Arrastra el disco para girarlo o toca un color para escucharlo. El anillo interior son las tonalidades menores.'));
  const svgFallback = h('div.wheel-stage', h('div.wheel-3d', s));
  let astro = null;

  root.append(
    h('h1', 'Rueda de tonalidades'),
    stage,
    h('div.wheel-wrap',
      h('div', svgFallback,
        h('div.tip', h('b', 'Cómo leerla: '), 'cada paso en sentido horario sube una quinta (Do → Sol → Re…) y añade un ♯; en sentido contrario añade un ♭. Las tonalidades vecinas comparten casi todas sus notas. La ventana de cristal deja ver solo los 7 acordes que pertenecen a la tonalidad: casi todas las canciones usan solo esos.')),
      h('section.panel', panel)),
    majorMinorCard(),
    transposerCard(),
  );
  select(0, false);

  let dead = false;
  try {
    createAstrolabe(astroHost, {
      onPick(k, ring) {
        audio();
        if (ring === 'current') { previewTonic(); return; }
        if (ring === 'minor' && mode === 'major') setMode('minor', k);
        else if (ring === 'major' && mode === 'minor') setMode('major', k);
        else select(k);
        previewTonic();
      },
      onTurn(k) { idx = k; select(k); audio(); previewTonic(); },
      onToggleMode() { setMode(mode === 'major' ? 'minor' : 'major'); },
    }).then((a) => {
      if (dead) { a.destroy(); return; }
      astro = a; svgFallback.hidden = true;
      astro.setMode(mode, hubLabel()); astro.setIndex(idx, true);
    }).catch(() => { stage.hidden = true; });
  } catch { stage.hidden = true; }

  return { unmount() { dead = true; timers.forEach(clearTimeout); mini.destroy(); astro?.destroy(); } };
}

// ---------- ¿Mayor o menor? ----------
function majorMinorCard() {
  const tune = [0, 1, 2, 3, 4, 2, 1, 0, 4, 4, 2, 0]; // grados de la escala
  const play = (scale) => {
    audio();
    const st = T.SCALES[scale].steps;
    const t0 = now() + 0.05;
    const third = scale === 'major' ? 4 : 3;
    playChord([48, 48 + third, 55], { when: t0, dur: 2.4, vel: 0.35 });
    playChord([43, 47, 50], { when: t0 + 2.5, dur: 1.6, vel: 0.3 }); // dominante
    playChord([48, 48 + third, 55], { when: t0 + 4.2, dur: 1.6, vel: 0.35 });
    melody(tune.map((d) => 60 + st[d]), { when: t0, step: 0.42 });
  };
  return h('section.panel',
    h('h2', '¿Por qué dicen que una canción es "menor"?'),
    h('div.grid.g2',
      h('div',
        h('p', 'Una canción es ', h('b', 'mayor'), ' o ', h('b', 'menor'), ' según su ', h('b', 'nota "casa"'), ' (la tónica, donde la canción descansa al final) y según la ', h('b', 'tercera nota'), ' de su escala:'),
        h('ul',
          h('li', h('b', 'Mayor'), ': de la nota casa a la tercera hay 4 semitonos (Do → Mi). Suena luminosa, alegre, segura.'),
          h('li', h('b', 'Menor'), ': hay solo 3 semitonos (Do → Mi♭). Suena triste, íntima, nostálgica o épica.')),
        h('p', 'Cómo descubrirlo de oído: canta o tararea la nota donde "termina" el coro (casi siempre es la tónica). Luego fíjate en el acorde del final: si suena resuelto y alegre → mayor; si suena resuelto pero oscuro → menor.'),
        h('p', 'Con acordes escritos: mira el primer y el último acorde. "Am … Am" → La menor. "C … C" → Do mayor. Las dos usan las mismas notas (son relativas), ¡lo que cambia es la casa!'),
        h('div.row',
          h('button.btn.primary', { on: { click: () => play('major') } }, '▶ Melodía en MAYOR'),
          h('button.btn', { on: { click: () => play('minor') } }, '▶ La misma en MENOR'))),
      h('div.card',
        h('h3', 'Prueba rápida'),
        h('p', 'Escucha los dos acordes. Solo cambia UNA nota (la del medio) y el sentimiento cambia por completo.'),
        h('div.row',
          h('button.btn', { on: { click: () => { audio(); playChord([48, 60, 64, 67], { dur: 2 }); } } }, '▶ Do mayor (Do-Mi-Sol)'),
          h('button.btn', { on: { click: () => { audio(); playChord([48, 60, 63, 67], { dur: 2 }); } } }, '▶ Do menor (Do-Mi♭-Sol)')),
        noteDots([0, 4, 7]), noteDots([0, 3, 7]),
        h('p.small.muted', 'Entrena esto en la sección Oído → "Mayor o menor".'))));
}

// ---------- Transportador ----------
const EASY_SHAPES = [0, 7, 2, 9, 4]; // C G D A E (formas abiertas de guitarra)
const EASY_MINOR = [9, 4, 2]; // Am Em Dm

function transposerCard() {
  const input = h('textarea', { 'aria-label': 'Acordes de la canción', placeholder: 'Pega aquí los acordes (puede ir con la letra debajo):\n\nG       D        Em      C\nEjemplo de letra aquí...' });
  input.value = 'G  D  Em  C\nG  D  C  C\nEm  C  G  D';
  const result = h('pre.transpose-out', { 'aria-live': 'polite' });
  const info = h('div');
  const target = h('select', { 'aria-label': 'Tonalidad destino' });
  const semisOut = h('span.pill', '0');
  let detected = null, semis = 0;

  function analyze() {
    const chords = T.extractChords(input.value);
    if (!chords.length) { info.replaceChildren(h('p.muted', 'No encontré acordes. Escríbelos separados por espacios, como "C G Am F".')); result.textContent = ''; return; }
    const ranks = T.detectKey(chords);
    detected = ranks[0];
    target.replaceChildren(...Array.from({ length: 12 }, (_, i) => {
      const t = T.mod(detected.tonic + i);
      return h('option', { value: i }, (i === 0 ? '(original) ' : '') + T.keyName(t, detected.mode, 'latin') + ` · ${T.keyName(t, detected.mode).replace(' mayor', '').replace(' menor', 'm')}`);
    }));
    target.value = String(semis);
    const dia = T.diatonicChords(detected.tonic, detected.mode);
    const roman = chords.slice(0, 16).map((c) => {
      const d = dia.find((x) => x.root === c.root);
      return d ? d.degree : '?';
    });
    info.replaceChildren(
      h('p', 'Tonalidad probable: ', h('b', { style: { color: 'var(--amber)' } }, T.keyName(detected.tonic, detected.mode, 'latin')),
        h('span.muted', ` · otras posibles: ${ranks.slice(1, 3).map((r) => T.keyName(r.tonic, r.mode, 'latin')).join(', ')}`)),
      h('p.small', 'Grados: ', h('span', { style: { fontFamily: 'Georgia, serif' } }, roman.join(' – '))),
      h('p.small.muted', detected.mode === 'minor' ? 'Es MENOR porque empieza o termina en un acorde menor que funciona como "casa".' : 'Es MAYOR porque su acorde "casa" (donde empieza/termina) es mayor.'));
    render();
  }
  function render() {
    if (!detected) return;
    const newTonic = T.mod(detected.tonic + semis);
    const flats = T.keyUsesFlats(newTonic, detected.mode);
    result.textContent = T.transposeText(input.value, semis, flats);
    semisOut.textContent = (semis > 0 ? '+' : '') + semis + ' semitonos';
    // sugerencias de cejilla (capo)
    const caps = [];
    for (let capo = 0; capo <= 7; capo++) {
      const shape = T.mod(newTonic - capo);
      const ok = detected.mode === 'major' ? EASY_SHAPES.includes(shape) : EASY_MINOR.includes(shape);
      if (ok) caps.push({ capo, shape });
    }
    capoBox.replaceChildren(h('h3', '🎸 Con cejilla (capo)'),
      caps.length ? h('ul', caps.map((c) => h('li', c.capo === 0 ? 'Sin cejilla: ' : `Cejilla en el traste ${c.capo}: `,
        'toca las formas de ', h('b', T.keyName(c.shape, detected.mode, 'latin')), ` y sonará en ${T.keyName(newTonic, detected.mode, 'latin')}.`)))
        : h('p.muted', 'No hay forma abierta sencilla; usa acordes con cejilla completa.'));
  }
  const capoBox = h('div.card');
  target.addEventListener('change', () => { semis = Number(target.value); if (semis > 6) semis -= 12; render(); });
  const shift = (d) => { semis = T.mod(semis + d + 6, 12) - 6; target.value = String(T.mod(semis)); render(); };

  setTimeout(analyze, 0);
  return h('section.panel',
    h('h2', 'Transportador de canciones'),
    h('p.lead', 'Pega los acordes de una canción. Te digo en qué tonalidad está, si es mayor o menor, y la paso a cualquier tono (por ejemplo, para que quede cómoda para tu voz). También te digo dónde poner la cejilla en la guitarra.'),
    h('div.grid.g2',
      h('div', input, h('div.row', { style: { marginTop: '10px' } },
        h('button.btn.primary', { on: { click: () => { semis = 0; analyze(); } } }, '🔍 Analizar'),
        h('button.btn', { on: { click: () => shift(-1) }, 'aria-label': 'Bajar medio tono' }, '− ½ tono'),
        h('button.btn', { on: { click: () => shift(1) }, 'aria-label': 'Subir medio tono' }, '+ ½ tono'), semisOut),
      h('label.field', { style: { marginTop: '10px' } }, 'Llevar a la tonalidad', target), info),
      h('div', result, h('div', { style: { marginTop: '12px' } }, capoBox),
        h('div.tip', 'Truco para tu voz: si la canción te queda muy aguda, baja 1 o 2 semitonos hasta que el punto más alto del coro te salga sin forzar. Ve a Canto → "Mi rango" para saber tus notas.'))));
}
