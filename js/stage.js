// Fondo 3D ambiental: notas musicales flotando con los colores de la rueda y anillos de luz.
import * as THREE from '../vendor/three/three.module.js';
import { noteColor } from './core/theory.js';
import { onNote } from './core/audio.js';

export function startStage(canvas) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { return; }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b0f1e, 0.035);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  const glyphs = ['♪', '♫', '♩', '♬', '𝄞', '♭', '♯'];
  const textures = glyphs.map((g) => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.font = '96px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.shadowColor = '#fff'; x.shadowBlur = 12; x.fillText(g, 64, 70);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
  const notes = [];
  for (let i = 0; i < 46; i++) {
    const mat = new THREE.SpriteMaterial({ map: textures[i % textures.length], color: new THREE.Color(noteColor(i % 12)), transparent: true, opacity: 0.55, depthWrite: false });
    const s = new THREE.Sprite(mat);
    const sc = 0.5 + Math.random() * 0.9; s.scale.set(sc, sc, 1);
    s.position.set((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 18, -Math.random() * 18);
    s.userData = { v: 0.15 + Math.random() * 0.35, ph: Math.random() * 6.28, base: 0.4 + Math.random() * 0.3 };
    scene.add(s); notes.push(s);
  }
  // Anillos del círculo de quintas
  const rings = new THREE.Group();
  for (let r = 0; r < 3; r++) {
    for (let k = 0; k < 12; k++) {
      const geo = new THREE.RingGeometry(5 + r * 1.6, 5.9 + r * 1.6, 24, 1, (k / 12) * Math.PI * 2 + 0.02, Math.PI * 2 / 12 - 0.04);
      const m = new THREE.MeshBasicMaterial({ color: noteColor((k * 7) % 12), transparent: true, opacity: 0.06 - r * 0.015, side: THREE.DoubleSide, depthWrite: false });
      rings.add(new THREE.Mesh(geo, m));
    }
  }
  rings.position.set(7, -2, -8); rings.rotation.x = -0.9;
  scene.add(rings);

  // Destello cuando suena una nota en cualquier parte de la app
  onNote((e) => {
    if (e.type !== 'on') return;
    const s = notes[(Math.random() * notes.length) | 0];
    s.material.color.set(noteColor(e.midi % 12));
    s.userData.flash = 1;
  });

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();
  let mx = 0, my = 0;
  addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });

  const clock = new THREE.Clock();
  function frame() {
    const t = clock.getElapsedTime();
    const dt = Math.min(clock.getDelta(), 0.05);
    for (const s of notes) {
      const u = s.userData;
      s.position.y += u.v * 0.016;
      s.position.x += Math.sin(t * 0.3 + u.ph) * 0.004;
      if (s.position.y > 10) s.position.y = -10;
      u.flash = Math.max(0, (u.flash || 0) - 0.02);
      s.material.opacity = u.base + u.flash * 0.6;
      const k = 1 + u.flash * 0.8; s.scale.setScalar((0.5 + (u.ph % 0.9)) * k);
    }
    rings.rotation.z = t * 0.03;
    camera.position.x += (mx * 2 - camera.position.x) * 0.03;
    camera.position.y += (-my * 1.2 - camera.position.y) * 0.03;
    camera.lookAt(0, 0, -6);
    renderer.render(scene, camera);
    void dt;
  }
  if (reduce) { frame(); return; }
  renderer.setAnimationLoop(() => { if (!document.hidden) frame(); });
}
