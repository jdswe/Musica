// Piano 3D de 88 teclas: teclado del computador, ratón/táctil, pedal, MIDI, resaltado de escalas/acordes y detector de acordes.
import * as THREE from '../../vendor/three/three.module.js';
import { RoomEnvironment } from '../../vendor/three/addons/RoomEnvironment.js';
import { h, nn, chordLabel, toast, tabs } from '../core/ui.js';
import { piano, audio, onNote, at, now } from '../core/audio.js';
import * as T from '../core/theory.js';
import { naming } from '../core/store.js';
import { miniPiano, keyboardMap } from './components.js';

const BLACK = new Set([1, 3, 6, 8, 10]);
const LOW = 21, HIGH = 108;
// Distribución tipo "piano virtual": fila inferior = octava base, fila superior = octava siguiente.
const LOWER = ['KeyZ', 'KeyS', 'KeyX', 'KeyD', 'KeyC', 'KeyV', 'KeyG', 'KeyB', 'KeyH', 'KeyN', 'KeyJ', 'KeyM', 'Comma', 'KeyL', 'Period', 'Semicolon', 'Slash'];
const UPPER = ['KeyQ', 'Digit2', 'KeyW', 'Digit3', 'KeyE', 'KeyR', 'Digit5', 'KeyT', 'Digit6', 'KeyY', 'Digit7', 'KeyU', 'KeyI', 'Digit9', 'KeyO', 'Digit0', 'KeyP', 'BracketLeft', 'Equal', 'BracketRight'];
const CODE_LABEL = (c) => ({ Comma: ',', Period: '.', Semicolon: 'Ñ', Slash: '-', BracketLeft: '´', BracketRight: '+', Equal: '¡' }[c] ?? c.replace(/^Key|^Digit/, ''));

export function mount(root) {
  let octave = 3; // C3 = 48 en la fila inferior
  let sustain = false, vel = 0.8, showNames = true;
  let highlight = { root: 0, kind: 'none', type: 'major' };
  const held = new Map(); // midi → voz
  const sustained = new Map();
  const cleanups = [];

  // ---------- Interfaz ----------
  const chordNow = h('div.chord-now', { 'aria-live': 'polite' });
  const chordSub = h('div.chord-sub');
  const stageEl = h('div.piano-stage', h('div.piano-hud', h('div', chordNow, chordSub)));
  const octLabel = h('span.pill');
  const sustainBtn = h('button.btn', { 'aria-pressed': 'false', on: { click: () => setSustain(!sustain) } }, '🦶 Pedal (Espacio)');

  const rootSel = h('select', { 'aria-label': 'Tónica a resaltar' }, Array.from({ length: 12 }, (_, i) => h('option', { value: i }, nn(i, { both: true }))));
  const kindSel = h('select', { 'aria-label': 'Qué resaltar' },
    h('option', { value: 'none' }, 'Nada'),
    h('optgroup', { label: 'Escalas' }, Object.entries(T.SCALES).map(([k, s]) => h('option', { value: 'scale:' + k }, s.name))),
    h('optgroup', { label: 'Acordes' }, Object.entries(T.CHORDS).map(([k, c]) => h('option', { value: 'chord:' + k }, `${c.name} (${k || 'M'})`))));
  const hlInfo = h('div.small.muted');
  const applyHl = () => {
    const [kind, type] = kindSel.value.split(':');
    highlight = { root: Number(rootSel.value), kind, type };
    paintHighlight();
  };
  rootSel.addEventListener('change', applyHl); kindSel.addEventListener('change', applyHl);

  const controls = h('div.panel.piano-controls',
    h('div.row',
      h('button.btn', { on: { click: () => setOctave(octave - 1) }, 'aria-label': 'Bajar octava' }, '◀ Octava'),
      octLabel,
      h('button.btn', { on: { click: () => setOctave(octave + 1) }, 'aria-label': 'Subir octava' }, 'Octava ▶'),
      sustainBtn,
      h('label.field', { style: { flexDirection: 'row', alignItems: 'center', gap: '8px' } }, 'Fuerza',
        h('input', { type: 'range', min: 0.2, max: 1, step: 0.05, value: vel, on: { input: (e) => { vel = Number(e.target.value); } } })),
      h('button.btn', { 'aria-pressed': 'true', on: { click: (e) => { showNames = !showNames; e.currentTarget.setAttribute('aria-pressed', String(showNames)); drawLabels(); } } }, 'Aa Nombres'),
      h('button.btn', { on: { click: () => setView(view === 'stage' ? 'top' : 'stage') } }, '🎥 Cambiar vista'),
      h('button.btn', { on: { click: connectMidi } }, '🎹 Teclado MIDI')),
    h('div.row', { style: { marginTop: '12px' } },
      h('strong', 'Resaltar:'), rootSel, kindSel,
      h('button.btn.primary', { on: { click: playHighlighted } }, '▶ Escuchar lo resaltado'), hlInfo),
    h('p.small.muted', { style: { marginTop: '10px' } },
      'Teclado: fila ', h('span.kbd', 'Z'), '…', h('span.kbd', '-'), ' = octava base (blancas) y ', h('span.kbd', 'S D G H J'), ' = negras · fila ',
      h('span.kbd', 'Q'), '…', h('span.kbd', 'P'), ' = octava siguiente y ', h('span.kbd', '2 3 5 6 7'), ' negras · ',
      h('span.kbd', '←'), h('span.kbd', '→'), ' cambian octava · ', h('span.kbd', 'Espacio'), ' = pedal de sustain.'),
    h('div.row', { style: { alignItems: 'flex-start', gap: '24px', marginTop: '6px' } }, keyboardMap(),
      h('div.small', { style: { maxWidth: '420px' } },
        h('p', h('b', '¿Cómo tocar como en un piano real? '), 'Pon la mano izquierda sobre Z-X-C-V-B (Do Re Mi Fa Sol) y la derecha sobre Q-W-E-R-T (Do Re Mi Fa Sol de la octava de arriba). Las teclas de la fila de en medio y de los números son las negras. Puedes mantener varias teclas a la vez para hacer acordes.'),
        h('p.muted', 'Funciona con el teclado del portátil o con uno externo (USB/Bluetooth), sin configurar nada. Si consigues un teclado musical MIDI, pulsa "Teclado MIDI" y tocarás con sensibilidad real.'),
        h('p', 'Afinación: ', h('b', `La4 = ${T.getA4()} Hz`), ' (estándar internacional). ',
          h('button.chip', { on: { click: () => { audio(); piano(69, { dur: 2.5 }); } } }, '▶ Diapasón La 440'),
          ' ', h('button.chip', { on: { click: () => { audio(); piano(60, { dur: 2.5 }); } } }, '▶ Do central (Do4)')))));

  root.append(
    h('div.row', h('h1', { style: { margin: 0 } }, 'Piano'), h('span.spacer'),
      h('span.muted', 'Un piano real de 88 teclas (La0 a Do8, La4 = 440 Hz)')),
    stageEl, controls, guide());

  function paintOct() { octLabel.textContent = `Base: ${nn(0)}${octave} – ${nn(4)}${octave + 2}`; }

  // ---------- Escena 3D ----------
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  } catch {
    stageEl.replaceChildren(h('p.panel', 'Tu navegador no tiene WebGL: usa este piano 2D.'), miniPiano({ from: 48, to: 84 }).el);
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  stageEl.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', 'Piano 3D interactivo');
  renderer.domElement.setAttribute('role', 'img');

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d1024);
  scene.fog = new THREE.Fog(0x0d1024, 25, 70);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0xbfc8ff, 0x1a1030, 0.6));
  const spot = new THREE.SpotLight(0xffd7a0, 260, 60, 0.7, 0.6, 1.6);
  spot.position.set(0, 18, 8); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024);
  scene.add(spot, spot.target);
  const rim = new THREE.PointLight(0x8a6bff, 40, 40); rim.position.set(-10, 6, -8); scene.add(rim);

  const WW = 1, WL = 6, WH = 0.8, GAP = 0.04, BW = 0.56, BL = 3.9, BH = 0.7;
  const whiteGeo = new THREE.BoxGeometry(WW - GAP, WH, WL);
  const blackGeo = new THREE.BoxGeometry(BW, BH, BL);
  // Biselado sencillo: redondear visualmente con un pequeño "cap" en las negras
  const keys = new Map();
  let wi = 0;
  const keyX = new Map();
  for (let m = LOW; m <= HIGH; m++) {
    if (!BLACK.has(m % 12)) { keyX.set(m, wi * WW); wi++; }
  }
  for (let m = LOW; m <= HIGH; m++) if (BLACK.has(m % 12)) keyX.set(m, keyX.get(m - 1) + WW / 2 + (m % 12 === 1 || m % 12 === 6 ? -0.08 : m % 12 === 3 || m % 12 === 10 ? 0.08 : 0));
  const totalW = wi * WW;
  const keyboard = new THREE.Group(); keyboard.position.x = -totalW / 2; scene.add(keyboard);

  for (let m = LOW; m <= HIGH; m++) {
    const black = BLACK.has(m % 12);
    const mat = new THREE.MeshPhysicalMaterial(black
      ? { color: 0x0c0c10, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15, emissive: 0x000000 }
      : { color: 0xf6f2ea, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25, emissive: 0x000000 });
    const mesh = new THREE.Mesh(black ? blackGeo : whiteGeo, mat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    const pivot = new THREE.Group();
    const L = black ? BL : WL;
    pivot.position.set(keyX.get(m), black ? WH / 2 - 0.05 : 0, -WL / 2);
    mesh.position.set(0, black ? BH / 2 - 0.3 : 0, L / 2);
    pivot.add(mesh);
    mesh.userData.midi = m;
    // etiqueta
    const canvas = document.createElement('canvas'); canvas.width = 128; canvas.height = 192;
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(black ? 0.5 : 0.84, black ? 0.75 : 1.26), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    lab.rotation.x = -Math.PI / 2;
    lab.position.set(0, black ? BH - 0.3 + 0.003 : WH / 2 + 0.002, L - (black ? 0.5 : 0.8));
    pivot.add(lab);
    keyboard.add(pivot);
    keys.set(m, { pivot, mesh, mat, black, canvas, tex, down: 0, target: 0, glow: 0, hl: false });
  }

  // Mueble del piano
  const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x07070b, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, metalness: 0.1 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(totalW + 3, 3.2, 2.2), lacquer);
  back.position.set(0, 1.1, -WL / 2 - 1.1); back.castShadow = true; scene.add(back);
  const fall = new THREE.Mesh(new THREE.BoxGeometry(totalW + 3, 0.2, 0.9), lacquer);
  fall.position.set(0, 0.9, -WL / 2 - 0.2); scene.add(fall);
  const felt = new THREE.Mesh(new THREE.BoxGeometry(totalW, 0.08, 0.14), new THREE.MeshStandardMaterial({ color: 0x8a1020, roughness: 1 }));
  felt.position.set(0, 0.45, -WL / 2 + 0.06); scene.add(felt);
  for (const sx of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.8, WL + 2.4), lacquer);
    cheek.position.set(sx * (totalW / 2 + 0.75), 0.3, -1.2); cheek.castShadow = true; scene.add(cheek);
  }
  const bed = new THREE.Mesh(new THREE.BoxGeometry(totalW + 3, 0.6, WL + 2.4), lacquer);
  bed.position.set(0, -0.75, -1.2); bed.receiveShadow = true; scene.add(bed);
  const brand = (() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
    const x = c.getContext('2d'); x.fillStyle = '#d2ad62'; x.font = '700 72px "Bricolage Grotesque", system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('Music', 512, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(8, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
    p.position.set(0, 2.0, -WL / 2 - 0.0); return p;
  })();
  brand.position.z = -WL / 2 - 1.1 + 1.11; scene.add(brand);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x14102a, roughness: 0.6, metalness: 0.2 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.05; floor.receiveShadow = true; scene.add(floor);

  // Partículas de nota que suben desde la tecla
  const sparks = [];
  const sparkGeo = new THREE.SphereGeometry(0.09, 8, 8);
  function spark(m) {
    const k = keys.get(m); if (!k) return;
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: T.noteColor(m % 12), transparent: true, opacity: 1 }));
      const p = new THREE.Vector3(); k.mesh.getWorldPosition(p);
      s.position.set(p.x + (Math.random() - 0.5) * 0.4, p.y + 0.6, p.z - 1 + Math.random());
      s.userData = { vy: 0.05 + Math.random() * 0.05, life: 1 };
      scene.add(s); sparks.push(s);
    }
  }

  // ---------- Cámara ----------
  let view = 'stage';
  const camTarget = new THREE.Vector3(), camPos = new THREE.Vector3();
  let parX = 0, parY = 0;
  function centerX() {
    const a = keyX.get(12 * (octave + 1)) ?? 0; // Do de la octava base
    return a - totalW / 2 + 7 * WW; // centro de dos octavas
  }
  function setView(v) { view = v; }
  function updateCamera(snap = false) {
    const cx = centerX();
    const aspect = camera.aspect;
    const span = aspect < 1 ? 9 : 16; // ancho visible deseado
    const dist = (span / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.max(aspect, 0.5);
    if (view === 'stage') { camPos.set(cx + parX * 1.5, dist * 0.62 + parY, dist * 0.78 + 3); camTarget.set(cx, 0, 0.6); }
    else { camPos.set(cx, dist * 1.05, 2.2); camTarget.set(cx, 0, 0.2); }
    if (snap) camera.position.copy(camPos); else camera.position.lerp(camPos, 0.08);
    camera.lookAt(camTarget);
    spot.position.set(cx, 18, 8); spot.target.position.set(cx, 0, 0);
  }

  function resize() {
    const r = stageEl.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
    updateCamera(true);
  }
  const ro = new ResizeObserver(resize); ro.observe(stageEl);
  cleanups.push(() => ro.disconnect());

  // ---------- Etiquetas ----------
  function codeFor(m) {
    const base = 12 * (octave + 1);
    const i = m - base;
    if (i >= 0 && i < LOWER.length) return CODE_LABEL(LOWER[i]);
    const j = m - (base + 12);
    if (j >= 0 && j < UPPER.length && !(i >= 12 && i < LOWER.length && j < LOWER.length - 12)) return CODE_LABEL(UPPER[j]);
    return '';
  }
  function drawLabels() {
    const flats = highlight.kind !== 'none' && T.keyUsesFlats(highlight.root, highlight.type === 'minor' ? 'minor' : 'major');
    keys.forEach((k, m) => {
      const x = k.canvas.getContext('2d');
      x.clearRect(0, 0, 128, 192);
      const pc = m % 12;
      const isC = pc === 0;
      const code = codeFor(m);
      if (showNames && (!k.black || code)) {
        x.textAlign = 'center';
        if (!k.black) {
          x.fillStyle = k.hl ? T.noteColor(pc) : isC ? '#c0392b' : '#6b6b78';
          x.font = `bold ${naming() === 'latin' ? 40 : 52}px system-ui, sans-serif`;
          x.fillText(nn(pc, { flats }) + (isC ? Math.floor(m / 12) - 1 : ''), 64, 150);
        }
        if (code) {
          x.fillStyle = k.black ? '#ffc46b' : '#9aa0b8';
          x.font = 'bold 34px ui-monospace, monospace';
          x.fillText(code, 64, k.black ? 150 : 60);
        }
      }
      k.tex.needsUpdate = true;
    });
  }

  function paintHighlight() {
    let pcs = [];
    if (highlight.kind === 'scale') pcs = T.scalePcs(highlight.root, highlight.type);
    if (highlight.kind === 'chord') pcs = T.CHORDS[highlight.type].st.map((s) => T.mod(highlight.root + s));
    keys.forEach((k, m) => { k.hl = pcs.includes(m % 12); });
    const flats = T.keyUsesFlats(highlight.root, highlight.type === 'minor' ? 'minor' : 'major');
    if (highlight.kind === 'scale') {
      const s = T.SCALES[highlight.type];
      const names = s.steps.length === 7 ? T.spellScale(highlight.root, highlight.type).map((n) => chordLabel(n)) : pcs.map((p) => nn(p, { flats }));
      hlInfo.textContent = `${names.join(' · ')}  —  fórmula ${s.formula} · ${s.mood}`;
    } else if (highlight.kind === 'chord') {
      const c = T.CHORDS[highlight.type];
      hlInfo.textContent = `${pcs.map((p) => nn(p, { flats })).join(' · ')}  —  ${c.name}: ${c.feel}`;
    } else hlInfo.textContent = '';
    drawLabels();
  }

  function playHighlighted() {
    audio();
    const base = 12 * (octave + 1) + highlight.root;
    if (highlight.kind === 'scale') {
      const st = T.SCALES[highlight.type].steps;
      const up = [...st.map((s) => base + s), base + 12];
      up.concat([...up].reverse().slice(1)).forEach((m, i) => piano(m, { when: now() + i * 0.32, dur: 0.3, vel }));
    } else if (highlight.kind === 'chord') {
      const st = T.CHORDS[highlight.type].st;
      st.forEach((s, i) => piano(base + s, { when: now() + i * 0.25, dur: 0.24, vel }));
      st.forEach((s) => piano(base + s, { when: now() + st.length * 0.25 + 0.15, dur: 1.6, vel }));
    } else toast('Elige una escala o un acorde para resaltar');
  }

  // ---------- Tocar ----------
  function noteOn(m, v = vel) {
    if (m < LOW || m > HIGH) return;
    audio();
    if (held.has(m)) held.get(m).stop();
    if (sustained.has(m)) { sustained.get(m).stop(); sustained.delete(m); }
    held.set(m, piano(m, { vel: v }));
    updateChord();
  }
  function noteOff(m) {
    const voice = held.get(m); if (!voice) return;
    held.delete(m);
    if (sustain) sustained.set(m, voice); else voice.stop();
    updateChord();
  }
  function setSustain(on) {
    sustain = on; sustainBtn.setAttribute('aria-pressed', String(on));
    if (!on) { sustained.forEach((v) => v.stop()); sustained.clear(); }
  }
  function updateChord() {
    const ms = [...held.keys(), ...(sustain ? sustained.keys() : [])];
    const uniq = [...new Set(ms)];
    if (uniq.length === 0) return;
    if (uniq.length === 1) { chordNow.textContent = nn(uniq[0] % 12) + (Math.floor(uniq[0] / 12) - 1); chordSub.textContent = `${T.midiToFreq(uniq[0]).toFixed(1)} Hz · tecla ${uniq[0] - 20} de 88`; return; }
    const c = T.detectChord(uniq);
    if (!c) { chordNow.textContent = uniq.sort((a, b) => a - b).map((m) => nn(m % 12)).join(' '); chordSub.textContent = 'Combinación sin nombre común'; return; }
    if (c.interval) { chordNow.textContent = c.name; chordSub.textContent = 'Intervalo entre dos notas'; return; }
    chordNow.textContent = chordLabel(c.name);
    chordSub.textContent = `${c.quality} · suena ${c.feel}`;
  }
  function setOctave(o) { octave = Math.max(0, Math.min(6, o)); paintOct(); drawLabels(); }

  // Animación de teclas para TODO lo que suene (incluido "escuchar lo resaltado" y MIDI)
  cleanups.push(onNote((e) => {
    if (e.instrument !== 'piano') return;
    const k = keys.get(e.midi); if (!k) return;
    at(e.when, () => {
      if (e.type === 'on') { k.target = 1; k.glow = 1; spark(e.midi); }
      else k.target = 0;
    });
  }));

  // Teclado del computador
  const codeToMidi = (code) => {
    const base = 12 * (octave + 1);
    let i = LOWER.indexOf(code); if (i >= 0) return base + i;
    i = UPPER.indexOf(code); if (i >= 0) return base + 12 + i;
    return null;
  };
  const down = new Map();
  function onKeyDown(e) {
    // Solo ignorar si se está escribiendo texto (los deslizadores y botones no bloquean el piano)
    if (e.target?.closest?.('textarea, select, input:not([type="range"]):not([type="checkbox"])')) return;
    if (e.target?.closest?.('input[type="range"]') && e.code.startsWith('Arrow')) return;
    if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) setSustain(true); return; }
    if (document.activeElement?.tagName === 'BUTTON' && (e.code === 'Enter')) return;
    if (e.code === 'ArrowLeft') { e.preventDefault(); setOctave(octave - 1); return; }
    if (e.code === 'ArrowRight') { e.preventDefault(); setOctave(octave + 1); return; }
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const m = codeToMidi(e.code); if (m == null) return;
    e.preventDefault();
    down.set(e.code, m); noteOn(m);
  }
  function onKeyUp(e) {
    if (e.code === 'Space') { setSustain(false); return; }
    const m = down.get(e.code); if (m == null) return;
    down.delete(e.code); noteOff(m);
  }
  addEventListener('keydown', onKeyDown); addEventListener('keyup', onKeyUp);
  cleanups.push(() => { removeEventListener('keydown', onKeyDown); removeEventListener('keyup', onKeyUp); });

  // Ratón / táctil con glissando
  const ray = new THREE.Raycaster(); const ptr = new THREE.Vector2();
  const meshes = [...keys.values()].map((k) => k.mesh);
  const pointers = new Map();
  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(meshes, false)[0];
    if (!hit) return null;
    // velocidad según qué tan adelante se toca la tecla
    return hit.object.userData.midi;
  }
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', (e) => {
    cv.setPointerCapture(e.pointerId);
    const m = pick(e); pointers.set(e.pointerId, m);
    if (m != null) noteOn(m);
  });
  cv.addEventListener('pointermove', (e) => {
    const r = cv.getBoundingClientRect();
    parX = ((e.clientX - r.left) / r.width - 0.5); parY = -((e.clientY - r.top) / r.height - 0.5);
    if (!pointers.has(e.pointerId)) return;
    const m = pick(e), prev = pointers.get(e.pointerId);
    if (m !== prev) { if (prev != null) noteOff(prev); if (m != null) noteOn(m); pointers.set(e.pointerId, m); }
  });
  const up = (e) => { const m = pointers.get(e.pointerId); pointers.delete(e.pointerId); if (m != null) noteOff(m); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  // MIDI
  let midiAccess = null;
  async function connectMidi() {
    if (!navigator.requestMIDIAccess) { toast('Tu navegador no soporta MIDI (usa Chrome o Edge)', 'bad'); return; }
    try {
      midiAccess = await navigator.requestMIDIAccess();
      let n = 0;
      midiAccess.inputs.forEach((inp) => {
        n++;
        inp.onmidimessage = (msg) => {
          const [st, d1, d2] = msg.data; const cmd = st & 0xf0;
          if (cmd === 0x90 && d2 > 0) noteOn(d1, 0.25 + (d2 / 127) * 0.85);
          else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) noteOff(d1);
          else if (cmd === 0xb0 && d1 === 64) setSustain(d2 >= 64);
        };
      });
      toast(n ? `Conectado: ${n} dispositivo(s) MIDI` : 'No se encontró ningún teclado MIDI conectado', n ? 'ok' : 'bad');
    } catch { toast('Permiso MIDI denegado', 'bad'); }
  }
  cleanups.push(() => midiAccess?.inputs.forEach((i) => { i.onmidimessage = null; }));

  // ---------- Bucle ----------
  const glowColor = new THREE.Color();
  renderer.setAnimationLoop(() => {
    if (document.hidden) return;
    keys.forEach((k, m) => {
      k.down += (k.target - k.down) * 0.45;
      k.pivot.rotation.x = k.down * (k.black ? 0.06 : 0.07);
      k.glow *= 0.93;
      const g = Math.max(k.hl ? 0.28 : 0, k.glow * 0.9, k.target * 0.55);
      if (g > 0.01) { glowColor.set(T.noteColor(m % 12)); k.mat.emissive.copy(glowColor); k.mat.emissiveIntensity = g; }
      else k.mat.emissiveIntensity = 0;
    });
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.position.y += s.userData.vy; s.userData.life -= 0.02;
      s.material.opacity = s.userData.life; s.scale.setScalar(s.userData.life);
      if (s.userData.life <= 0) { scene.remove(s); s.material.dispose(); sparks.splice(i, 1); }
    }
    updateCamera();
    renderer.render(scene, camera);
  });
  cleanups.push(() => {
    renderer.setAnimationLoop(null);
    held.forEach((v) => v.stop()); sustained.forEach((v) => v.stop());
    renderer.dispose(); pmrem.dispose(); renderer.forceContextLoss();
    scene.traverse((o) => { o.geometry?.dispose?.(); if (o.material) { o.material.map?.dispose?.(); o.material.dispose?.(); } });
  });

  paintOct(); drawLabels(); resize();
  chordNow.textContent = '¡Toca!';
  chordSub.textContent = 'Haz clic en las teclas o usa tu teclado del computador';

  return { unmount() { cleanups.forEach((f) => f()); } };
}

// ---------- Guía de piano ----------
function guide() {
  const body = h('div');
  const sections = [
    { label: 'Cómo empezar', render: () => [
      h('div.grid.g2',
        h('div.card', h('h3', '1. Encuentra el Do'), h('p', 'Las teclas negras vienen en grupos de 2 y de 3. El Do (C) es siempre la tecla blanca justo a la IZQUIERDA del grupo de 2 negras. El Do del centro del piano real es Do4 (C4).')),
        h('div.card', h('h3', '2. Postura'), h('p', 'Siéntate a la altura en que los antebrazos queden paralelos al suelo. Muñecas sueltas, dedos curvos como si sostuvieras una naranja. Pulgar = dedo 1, meñique = dedo 5 (en ambas manos).')),
        h('div.card', h('h3', '3. Tono y semitono'), h('p', 'De una tecla a la siguiente (blanca o negra) hay un SEMITONO. Dos semitonos = un TONO. Mi–Fa y Si–Do son semitonos sin tecla negra en medio.')),
        h('div.card', h('h3', '4. Sin piano en casa'), h('p', 'Practica aquí con el teclado del PC para memorizar escalas y acordes. Si consigues un teclado MIDI económico (61 teclas sensibles), conéctalo por USB y pulsa "Teclado MIDI": Music lo reconoce.'))),
    ] },
    { label: 'Escalas y digitación', render: () => [
      h('p.lead', 'Digitación estándar de escalas mayores (mano derecha subiendo / mano izquierda subiendo). El truco: el pulgar "pasa por debajo" para continuar.'),
      h('table.t', h('thead', h('tr', h('th', 'Escalas'), h('th', 'Mano derecha'), h('th', 'Mano izquierda'))),
        h('tbody',
          [['Do, Sol, Re, La, Mi', '1 2 3 1 2 3 4 5', '5 4 3 2 1 3 2 1'],
            ['Si', '1 2 3 1 2 3 4 5', '4 3 2 1 4 3 2 1'],
            ['Fa', '1 2 3 4 1 2 3 4', '5 4 3 2 1 3 2 1'],
            ['La menor, Mi menor, Re menor (natural)', '1 2 3 1 2 3 4 5', '5 4 3 2 1 3 2 1'],
            ['Pentatónica menor (La)', '1 3 1 2 3 1', '5 3 2 1 3 1']].map((r) => h('tr', r.map((c) => h('td', c)))))),
      h('div.tip', 'Usa "Resaltar → Escala" arriba para ver dónde caen las teclas en cualquier tonalidad y pulsa "Escuchar". Orden recomendado para aprender las 12 mayores: Do, Sol, Re, La, Mi, Fa, Si♭, Mi♭… (sigue la rueda de quintas).'),
    ] },
    { label: 'Acordes e inversiones', render: () => [
      h('p', 'Un acorde básico (tríada) = nota 1, 3 y 5 de su escala. En el piano es "tecla sí, tecla no" sobre las blancas: Do-Mi-Sol, Re-Fa-La, Mi-Sol-Si…'),
      h('ul',
        h('li', h('b', 'Mayor'), ' = raíz + 4 semitonos + 3 semitonos (Do–Mi–Sol).'),
        h('li', h('b', 'Menor'), ' = raíz + 3 semitonos + 4 semitonos (La–Do–Mi). Solo cambia la nota del medio y ya suena triste.'),
        h('li', h('b', 'Inversiones'), ': la misma nota pero en otro orden. Do–Mi–Sol (estado fundamental), Mi–Sol–Do (1ª inversión), Sol–Do–Mi (2ª). Sirven para cambiar de acorde moviendo la mano lo mínimo.'),
        h('li', h('b', 'Mano izquierda'), ': toca la raíz (o raíz + quinta) en la octava grave; la derecha hace el acorde. Así suena "lleno".')),
      h('div.tip', 'Prueba: pulsa a la vez Z, C, B (Do–Mi–Sol). El rótulo arriba del piano te dirá el nombre del acorde. Luego cambia C por D (Mi♭): ¡acorde menor!'),
    ] },
    { label: 'Rutina de 20 min', render: () => [
      h('ol.day-plan',
        h('li', '3 min — Calentamiento: 5 dedos (Do-Re-Mi-Fa-Sol) subiendo y bajando, cada mano.'),
        h('li', '5 min — Una escala mayor del día (sigue la rueda), manos separadas, lento con metrónomo a 60.'),
        h('li', '5 min — Acordes de la tonalidad del día: I–IV–V–I y I–V–vi–IV con inversiones cercanas.'),
        h('li', '5 min — Canción o melodía sencilla de oído (usa la sección Oído para encontrar las notas).'),
        h('li', '2 min — Improvisa libremente solo con teclas resaltadas de la pentatónica.')),
    ] },
  ];
  const tb = tabs(sections, (it) => body.replaceChildren(...it.render()));
  body.replaceChildren(...sections[0].render());
  return h('section.panel', h('h2', 'Guía de piano'), tb.el, body);
}
