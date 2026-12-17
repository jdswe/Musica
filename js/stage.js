// Fondo 3D: un lecho de cuerdas en perspectiva (como el interior de un piano de cola).
// Quieto en reposo; cuando suena una nota en cualquier parte de la app, vibra su cuerda con el color de la nota.
// Solo se renderiza cuando algo cambia (vibración, tamaño o tema), así no consume batería ni distrae.
import * as THREE from '../vendor/three/three.module.js';
import { noteColor } from './core/theory.js';
import { onNote } from './core/audio.js';

const LOW = 28, HIGH = 103;            // rango de notas que tienen cuerda
const N = HIGH - LOW + 1;
const SEG = 140;                        // puntos por cuerda
const LEN = 70;                         // largo de cada cuerda

export function startStage(canvas) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { return; }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x000000, 14, 62);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
  camera.position.set(-9, 4.2, 13);
  camera.lookAt(8, -1, -18);

  const strings = [];
  for (let i = 0; i < N; i++) {
    const pos = new Float32Array(SEG * 3);
    const z = -i * 0.62;
    for (let j = 0; j < SEG; j++) { pos[j * 3] = -LEN / 2 + (j / (SEG - 1)) * LEN; pos[j * 3 + 1] = 0; pos[j * 3 + 2] = z; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    // Las cuerdas graves (cerca) son más visibles, como el entorchado de cobre
    const mat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, fog: true });
    const line = new THREE.Line(geo, mat);
    line.userData = { amp: 0, t: 0, base: 0.16 - (i / N) * 0.08, color: new THREE.Color(noteColor((LOW + i) % 12)), mode: 1 + (i % 3) };
    scene.add(line); strings.push(line);
  }
  // Clavijero: una barra sólida donde nacen las cuerdas
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, N * 0.62 + 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.08 }));
  bar.position.set(-LEN / 2 + 3, -0.2, -(N * 0.62) / 2 + 0.6); scene.add(bar);

  let ink = new THREE.Color(), active = 0, dirty = true;
  function applyTheme() {
    const css = getComputedStyle(document.documentElement);
    ink.set(css.getPropertyValue('--stage-ink').trim() || '#ffffff');
    scene.fog.color.set(css.getPropertyValue('--bg').trim() || '#000000');
    bar.material.color.copy(ink);
    for (const s of strings) if (!s.userData.amp) { s.material.color.copy(ink); s.material.opacity = s.userData.base; }
    dirty = true;
  }

  onNote((e) => {
    if (e.type !== 'on') return;
    const s = strings[Math.max(0, Math.min(N - 1, e.midi - LOW))];
    s.userData.amp = reduce ? 0 : 0.55; s.userData.t = 0; s.userData.glow = 1;
    if (!s.userData.wasActive) { s.userData.wasActive = true; active++; }
    dirty = true;
  });

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true;
  }
  addEventListener('resize', resize); resize();
  addEventListener('themechange', applyTheme); applyTheme();

  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (document.hidden || (!active && !dirty)) return;
    for (const s of strings) {
      const u = s.userData;
      if (!u.wasActive) continue;
      u.t += dt; u.amp *= Math.exp(-dt * 1.6); u.glow *= Math.exp(-dt * 1.1);
      const pos = s.geometry.attributes.position.array;
      for (let j = 0; j < SEG; j++) {
        const x = j / (SEG - 1);
        pos[j * 3 + 1] = u.amp * Math.sin(Math.PI * x * u.mode) * Math.cos(u.t * 26) * Math.sin(Math.PI * x);
      }
      s.geometry.attributes.position.needsUpdate = true;
      s.material.color.copy(ink).lerp(u.color, Math.min(1, u.glow * 1.4));
      s.material.opacity = u.base + u.glow * 0.75;
      if (u.amp < 0.002 && u.glow < 0.01) {
        u.amp = 0; u.glow = 0; u.wasActive = false; active--;
        pos.forEach((_, k) => { if (k % 3 === 1) pos[k] = 0; });
        s.material.color.copy(ink); s.material.opacity = u.base;
      }
    }
    renderer.render(scene, camera);
    dirty = false;
  });
}
