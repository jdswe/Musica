// Astrolabio de la armonía: rueda de quintas como instrumento físico 3D (latón + esmalte + cristal ahumado).
import * as THREE from '../../vendor/three/three.module.js';
import { RoomEnvironment } from '../../vendor/three/addons/RoomEnvironment.js';
import * as T from '../core/theory.js';
import { nn } from '../core/ui.js';
import { tick } from '../core/audio.js';

const R_OUT = 5.3, R_MID = 3.3, R_IN = 1.62, R_HUB = 1.5;
const STEP = Math.PI / 6;
const TEX = 2048;
const INK = '#2a1e10';
const BRASS = '#c9a24b';

let fontReady = null;
function loadFont() {
  if (!fontReady) {
    const f = new FontFace('Cinzel', 'url(vendor/fonts/cinzel-latin-700-normal.woff2)', { weight: '700' });
    fontReady = f.load().then((ff) => { document.fonts.add(ff); }).catch(() => {});
  }
  return fontReady;
}

/** Punto polar en el plano de la forma (θ = 0 arriba, sentido horario). */
const P = (r, a) => new THREE.Vector2(r * Math.sin(a), r * Math.cos(a));

function shade(hex, k) {
  const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString();
}

/** Dibuja la cara del dial (esmaltes, divisores de latón y nombres grabados). */
function paintDial() {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = TEX; return c; };
  const col = mk(), met = mk(), rough = mk();
  const x = col.getContext('2d'), m = met.getContext('2d'), r = rough.getContext('2d');
  const S = TEX / 2 / R_OUT, C = TEX / 2;
  // fondo latón
  x.fillStyle = BRASS; x.fillRect(0, 0, TEX, TEX);
  m.fillStyle = '#fff'; m.fillRect(0, 0, TEX, TEX);
  r.fillStyle = '#5a5a5a'; r.fillRect(0, 0, TEX, TEX);
  // grano cepillado del latón
  x.globalAlpha = 0.07;
  for (let i = 0; i < 900; i++) { const rr = Math.random() * R_OUT * S; x.strokeStyle = Math.random() > 0.5 ? '#fff' : '#5a3d10'; x.beginPath(); x.arc(C, C, rr, 0, Math.PI * 2); x.stroke(); }
  x.globalAlpha = 1;

  const seg = (r1, r2, k, fill, ctx) => {
    // ángulo de canvas: 0 = derecha; nuestro θ = 0 arriba, horario → canvas = θ - 90°
    const a0 = k * STEP - STEP / 2 - Math.PI / 2 + 0.012, a1 = a0 + STEP - 0.024;
    ctx.beginPath(); ctx.arc(C, C, r2 * S, a0, a1); ctx.arc(C, C, r1 * S, a1, a0, true); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
  };
  T.CIRCLE.forEach((pc, k) => {
    const minor = T.mod(pc + 9);
    // esmalte con leve degradado radial
    const gMaj = x.createRadialGradient(C, C, (R_MID + 0.1) * S, C, C, (R_OUT - 0.12) * S);
    gMaj.addColorStop(0, shade(T.noteColor(pc), 0.78)); gMaj.addColorStop(1, T.noteColor(pc));
    seg(R_MID + 0.1, R_OUT - 0.14, k, gMaj, x);
    const gMin = x.createRadialGradient(C, C, (R_IN + 0.06) * S, C, C, (R_MID - 0.1) * S);
    gMin.addColorStop(0, shade(T.noteColor(minor), 0.55)); gMin.addColorStop(1, shade(T.noteColor(minor), 0.82));
    seg(R_IN + 0.06, R_MID - 0.08, k, gMin, x);
    // mapas: esmalte no metálico y brillante
    seg(R_MID + 0.1, R_OUT - 0.14, k, '#000', m); seg(R_IN + 0.06, R_MID - 0.08, k, '#000', m);
    seg(R_MID + 0.1, R_OUT - 0.14, k, '#262626', r); seg(R_IN + 0.06, R_MID - 0.08, k, '#262626', r);
  });
  // texto grabado
  const engrave = (txt, rad, k, size) => {
    const a = k * STEP;
    const p = P(rad * S, a);
    x.save(); x.translate(C + p.x, C - p.y); x.rotate(a);
    x.font = `700 ${size}px Cinzel, Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = 'rgba(255,255,255,.35)'; x.fillText(txt, 0, 2.5); // luz en el borde inferior del surco
    x.fillStyle = INK; x.fillText(txt, 0, 0);
    x.restore();
  };
  const latin = nn(0) === 'Do';
  T.CIRCLE.forEach((pc, k) => {
    const flats = T.keyUsesFlats(pc, 'major');
    const maj = pc === 6 ? nn(6, { flats: true }) + '/' + nn(6) : nn(pc, { flats });
    const minor = T.mod(pc + 9);
    const minName = (minor === 3 ? nn(3, { flats: true }) : nn(minor, { flats })) + 'm';
    const bigSize = maj.length > 5 ? 78 : maj.length > 3 ? (latin ? 104 : 96) : 150;
    engrave(maj, (R_MID + R_OUT) / 2 + 0.06, k, bigSize);
    engrave(minName, (R_IN + R_MID) / 2 + 0.02, k, minName.length > 4 ? 54 : 66);
    // número de alteraciones, pequeño, junto al borde
    const sig = T.keySignature(pc, 'major');
    const acc = pc === 6 ? '6♯ / 6♭' : sig.count ? `${sig.count}${sig.type === 'sharp' ? '♯' : '♭'}` : '';
    if (acc) engrave(acc, R_OUT - 0.42, k, 40);
  });
  // marcas de minuto en el borde
  x.strokeStyle = INK; x.lineWidth = 3;
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2, len = i % 10 === 5 ? 0.16 : 0.07;
    const p1 = P((R_OUT - 0.02) * S, a), p2 = P((R_OUT - 0.02 - len) * S, a);
    x.beginPath(); x.moveTo(C + p1.x, C - p1.y); x.lineTo(C + p2.x, C - p2.y); x.stroke();
  }
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return { map: tex(col, true), metalnessMap: tex(met), roughnessMap: tex(rough) };
}

function ringWithPlanarUV(r1, r2, segs = 256) {
  const g = new THREE.RingGeometry(r1, r2, segs, 1);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) / R_OUT + 1) / 2, (pos.getY(i) / R_OUT + 1) / 2);
  g.rotateX(-Math.PI / 2);
  return g;
}

function coinTexture(label, gold) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(110, 100, 10, 128, 128, 128);
  g.addColorStop(0, gold ? '#ffe7a8' : '#e9d4a0'); g.addColorStop(0.7, gold ? '#d6a943' : '#b8934a'); g.addColorStop(1, '#6f5020');
  x.fillStyle = g; x.beginPath(); x.arc(128, 128, 128, 0, Math.PI * 2); x.fill();
  x.strokeStyle = 'rgba(42,30,16,.6)'; x.lineWidth = 6; x.beginPath(); x.arc(128, 128, 112, 0, Math.PI * 2); x.stroke();
  x.font = `700 ${label.length > 3 ? 92 : label.length > 2 ? 104 : 128}px Cinzel, Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(255,255,255,.45)'; x.fillText(label, 128, 140);
  x.fillStyle = INK; x.fillText(label, 128, 136);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/**
 * @param {HTMLElement} host
 * @param {{onPick:(k:number, ring:'major'|'minor')=>void, onTurn:(k:number)=>void}} cb
 */
export async function createAstrolabe(host, cb) {
  await loadFont();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const cv = renderer.domElement;
  cv.tabIndex = 0; cv.setAttribute('role', 'slider'); cv.setAttribute('aria-label', 'Astrolabio de tonalidades. Flechas para girar, Enter para escuchar, M para mayor o menor.');
  host.append(cv);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.9;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);

  const key = new THREE.SpotLight(0xffe2b0, 320, 40, 0.55, 0.55, 1.5);
  key.position.set(-4, 14, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004;
  scene.add(key, key.target);
  const rim = new THREE.PointLight(0x7f8cff, 50, 30); rim.position.set(7, 3, -7); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0x9aa4ff, 0x20140a, 0.35));

  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a24b, metalness: 1, roughness: 0.32 });
  const darkBrass = new THREE.MeshStandardMaterial({ color: 0x7a5a22, metalness: 1, roughness: 0.45 });

  // Base (fija)
  const base = new THREE.Mesh(new THREE.CylinderGeometry(6.35, 6.5, 0.36, 160), darkBrass);
  base.position.y = -0.18; base.receiveShadow = true; base.castShadow = true; scene.add(base);
  const baseTop = new THREE.Mesh(ringWithPlanarUV(R_OUT + 0.05, 6.35, 160), brass);
  baseTop.position.y = 0.001; baseTop.receiveShadow = true; scene.add(baseTop);
  // anillo de grados (fijo) con marcas cada 30°
  const ticks = new THREE.Group();
  for (let k = 0; k < 12; k++) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.42), darkBrass);
    const p = P(5.95, k * STEP); t.position.set(p.x, 0.03, -p.y); t.rotation.y = -k * STEP; ticks.add(t);
  }
  scene.add(ticks);

  // Dial (gira)
  const dial = new THREE.Group(); scene.add(dial);
  const maps = paintDial();
  const enamel = new THREE.MeshPhysicalMaterial({ ...maps, color: 0xffffff, metalness: 1, roughness: 1, clearcoat: 0.9, clearcoatRoughness: 0.12 });
  const outerTop = new THREE.Mesh(ringWithPlanarUV(R_MID, R_OUT), enamel); outerTop.position.y = 0.34;
  const innerTop = new THREE.Mesh(ringWithPlanarUV(R_IN, R_MID), enamel); innerTop.position.y = 0.22;
  outerTop.receiveShadow = innerTop.receiveShadow = true;
  outerTop.userData.ring = 'major'; innerTop.userData.ring = 'minor';
  const wallOut = new THREE.Mesh(new THREE.CylinderGeometry(R_OUT, R_OUT, 0.34, 200, 1, true), brass); wallOut.position.y = 0.17; wallOut.castShadow = true;
  const wallMid = new THREE.Mesh(new THREE.CylinderGeometry(R_MID, R_MID, 0.12, 160, 1, true), brass); wallMid.position.y = 0.28;
  // costillas de latón entre segmentos (relieve real)
  for (let k = 0; k < 12; k++) {
    const a = k * STEP + STEP / 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, R_OUT - R_MID - 0.12), brass);
    const p = P((R_OUT + R_MID) / 2, a); rib.position.set(p.x, 0.36, -p.y); rib.rotation.y = -a; rib.castShadow = true;
    const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, R_MID - R_IN - 0.06), brass);
    const p2 = P((R_MID + R_IN) / 2, a); rib2.position.set(p2.x, 0.24, -p2.y); rib2.rotation.y = -a;
    dial.add(rib, rib2);
  }
  dial.add(outerTop, innerTop, wallOut, wallMid);

  // Resaltado del segmento bajo el cursor (gira con el dial)
  const hoverMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const hover = new THREE.Mesh(new THREE.RingGeometry(R_MID, R_OUT, 32, 1, 0, STEP), hoverMat);
  hover.rotation.x = -Math.PI / 2; hover.position.y = 0.37; dial.add(hover);
  const pulses = [];

  // Ventana de cristal ahumado (fija) con el hueco de los 7 acordes
  const W = { o0: -1.5 * STEP, o1: 1.5 * STEP, i1: 2.5 * STEP };
  const outline = [];
  const arcPts = (r, a0, a1, n = 24) => { for (let i = 0; i <= n; i++) outline.push(P(r, a0 + ((a1 - a0) * i) / n)); };
  arcPts(R_OUT + 0.02, W.o0, W.o1);
  arcPts(R_MID, W.o1, W.i1, 12);
  arcPts(R_IN - 0.02, W.i1, W.o0, 30);
  const glassShape = new THREE.Shape(); glassShape.absarc(0, 0, R_OUT + 0.02, 0, Math.PI * 2, false);
  const hole = new THREE.Path(outline.slice().reverse()); glassShape.holes.push(hole);
  const hubHole = new THREE.Path(); hubHole.absarc(0, 0, R_HUB, 0, Math.PI * 2, true);
  glassShape.holes.push(hubHole);
  const glassGeo = new THREE.ShapeGeometry(glassShape, 64); glassGeo.rotateX(-Math.PI / 2);
  const glass = new THREE.Mesh(glassGeo, new THREE.MeshPhysicalMaterial({ color: 0x0d1030, transparent: true, opacity: 0.55, roughness: 0.15, metalness: 0, clearcoat: 1, depthWrite: false }));
  glass.position.y = 0.44; scene.add(glass);
  // marco de latón de la ventana
  const curve = new THREE.CatmullRomCurve3(outline.map((v) => new THREE.Vector3(v.x, 0.46, -v.y)), true, 'catmullrom', 0.02);
  const frame = new THREE.Mesh(new THREE.TubeGeometry(curve, 400, 0.065, 10, true), brass);
  frame.castShadow = true; scene.add(frame);

  // Monedas con grados (fijas)
  const coins = [];
  const coinGeo = new THREE.CylinderGeometry(1, 1, 0.08, 48);
  function placeCoin(r, a, size) {
    const mat = [darkBrass, new THREE.MeshStandardMaterial({ metalness: 0.9, roughness: 0.35 }), darkBrass];
    const c = new THREE.Mesh(coinGeo, mat);
    c.scale.set(size, 1, size);
    const p = P(r, a); c.position.set(p.x, 0.52, -p.y); c.rotation.y = 0; c.castShadow = true;
    scene.add(c); coins.push(c); return c;
  }
  const outerCoins = [-1, 0, 1].map((o) => placeCoin(R_OUT + 0.62, o * STEP, o === 0 ? 0.68 : 0.56));
  const innerCoins = [-1, 0, 1, 2].map((o) => placeCoin(R_MID + 0.05, o * STEP, 0.4));
  function labelCoins(mode) {
    const L = mode === 'major' ? { o: ['IV', 'I', 'V'], i: ['ii', 'vi', 'iii', 'vii°'] } : { o: ['VI', 'III', 'VII'], i: ['iv', 'i', 'v', 'ii°'] };
    outerCoins.forEach((c, j) => { c.material[1].map?.dispose(); c.material[1].map = coinTexture(L.o[j], L.o[j] === 'I'); c.material[1].needsUpdate = true; });
    innerCoins.forEach((c, j) => { c.material[1].map?.dispose(); c.material[1].map = coinTexture(L.i[j], L.i[j] === 'i'); c.material[1].needsUpdate = true; });
  }
  // gira la textura de la moneda para que se lea derecha desde la cámara
  coins.forEach((c) => { c.rotation.y = 0; });

  // Buje central con la tónica
  const hubCanvas = document.createElement('canvas'); hubCanvas.width = hubCanvas.height = 512;
  const hubTex = new THREE.CanvasTexture(hubCanvas); hubTex.colorSpace = THREE.SRGBColorSpace;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(R_HUB, R_HUB + 0.08, 0.5, 96),
    [brass, new THREE.MeshStandardMaterial({ map: hubTex, metalness: 0.85, roughness: 0.35 }), brass]);
  hub.position.y = 0.42; hub.castShadow = true; hub.rotation.y = Math.PI / 2; scene.add(hub);
  function paintHub(text, sub) {
    const x = hubCanvas.getContext('2d');
    const g = x.createRadialGradient(220, 200, 20, 256, 256, 256);
    g.addColorStop(0, '#3a2c66'); g.addColorStop(1, '#151838');
    x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    x.strokeStyle = BRASS; x.lineWidth = 10; x.beginPath(); x.arc(256, 256, 236, 0, Math.PI * 2); x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `700 ${text.length > 4 ? 110 : 150}px Cinzel, Georgia, serif`; x.fillStyle = '#ffd98a'; x.fillText(text, 256, 236);
    x.font = '700 52px Cinzel, Georgia, serif'; x.fillStyle = '#c9b6ff'; x.fillText(sub, 256, 360);
    hubTex.needsUpdate = true;
  }

  // ---------- Cámara ----------
  let parX = 0, parY = 0;
  function resize() {
    const r = host.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(host); resize();
  function placeCamera() {
    const wide = camera.aspect > 1.25;
    const fit = 8.3 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.min(1, camera.aspect);
    // en pantallas anchas el instrumento se corre a la derecha y deja sitio a la lectura
    const ox = wide ? -Math.min(4.2, (camera.aspect - 1.25) * 5) : 0;
    camera.position.set(ox + parX * 1.6, fit * 0.84 + parY * 0.8, fit * 0.52);
    camera.lookAt(ox, 0, 0.6);
    coins.forEach((c) => { c.rotation.x = 0; c.rotation.z = 0; c.rotation.y = Math.atan2(camera.position.x - c.position.x, camera.position.z - c.position.z) + Math.PI / 2; });
  }

  // ---------- Rotación ----------
  let rot = reduce ? 0 : -Math.PI * 1.25; // giro de entrada
  let target = 0;
  let lastSeg = Math.round(rot / STEP);
  const segAt = (r) => T.mod(Math.round(r / STEP), 12);
  function setIndex(k, animate = true) {
    // camino más corto
    const cur = target;
    let d = k * STEP - T.mod(cur, Math.PI * 2);
    d = ((d + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    target = cur + d;
    if (!animate) rot = target;
  }

  // ---------- Interacción ----------
  const ray = new THREE.Raycaster(); const ptr = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.34);
  function toPtr(e) { const r = cv.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, camera); }
  function pickSeg(e) {
    toPtr(e);
    const hit = ray.intersectObjects([outerTop, innerTop], false)[0];
    if (!hit) return null;
    const local = dial.worldToLocal(hit.point.clone());
    const a = Math.atan2(local.x, -local.z);
    return { k: T.mod(Math.round(a / STEP), 12), ring: hit.object.userData.ring };
  }
  function planeAngle(e) { toPtr(e); const p = new THREE.Vector3(); if (!ray.ray.intersectPlane(plane, p)) return null; return Math.atan2(p.x, -p.z); }
  let drag = null, hoverSeg = null;
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault(); cv.focus({ preventScroll: true });
    cv.setPointerCapture(e.pointerId);
    drag = { a: planeAngle(e), start: target, moved: 0, x: e.clientX, y: e.clientY, seg: pickSeg(e) };
  });
  cv.addEventListener('pointermove', (e) => {
    const r = cv.getBoundingClientRect();
    parX = (e.clientX - r.left) / r.width - 0.5; parY = -((e.clientY - r.top) / r.height - 0.5);
    if (drag && drag.a != null) {
      const a = planeAngle(e); if (a == null) return;
      let d = a - drag.a; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
      if (drag.moved > 6) { target = drag.start - d; rot = target; }
      return;
    }
    hoverSeg = pickSeg(e);
    cv.style.cursor = hoverSeg ? 'pointer' : 'grab';
  });
  cv.addEventListener('pointerleave', () => { hoverSeg = null; });
  cv.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const wasDrag = drag.moved > 6; const drag0 = drag; drag = null;
    if (wasDrag) {
      const k = segAt(target); target = Math.round(target / STEP) * STEP; cb.onTurn?.(k);
    } else {
      const s = drag0.seg; if (s) cb.onPick?.(s.k, s.ring);
    }
  });
  cv.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); target += STEP; cb.onTurn?.(segAt(target)); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); target -= STEP; cb.onTurn?.(segAt(target)); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cb.onPick?.(segAt(target), 'current'); }
    if (e.key === 'm' || e.key === 'M') cb.onToggleMode?.();
  });

  function pulse(k, ring = 'major', color = 0xffffff) {
    const g = ring === 'major' ? new THREE.RingGeometry(R_MID, R_OUT, 24, 1, 0, STEP) : new THREE.RingGeometry(R_IN, R_MID, 24, 1, 0, STEP);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = -(k * STEP) + Math.PI / 2 - STEP / 2; m.position.y = ring === 'major' ? 0.38 : 0.26;
    // RingGeometry empieza en el eje +x y gira antihorario; con rotateX(-90°) el ángulo se refleja.
    m.rotation.z = Math.PI / 2 - k * STEP - STEP / 2;
    dial.add(m); pulses.push(m);
  }

  // ---------- Bucle ----------
  let raf = true;
  renderer.setAnimationLoop(() => {
    if (document.hidden) return;
    rot += (target - rot) * (reduce ? 1 : 0.14);
    dial.rotation.y = rot;
    const sNow = Math.round(rot / STEP);
    if (sNow !== lastSeg) { tick(); lastSeg = sNow; }
    if (hoverSeg && !drag) {
      const g = hoverSeg.ring === 'major' ? [R_MID, R_OUT] : [R_IN, R_MID];
      if (hover.userData.key !== hoverSeg.k + hoverSeg.ring) {
        hover.geometry.dispose(); hover.geometry = new THREE.RingGeometry(g[0], g[1], 24, 1, 0, STEP);
        hover.rotation.z = Math.PI / 2 - hoverSeg.k * STEP - STEP / 2;
        hover.position.y = hoverSeg.ring === 'major' ? 0.37 : 0.25;
        hover.userData.key = hoverSeg.k + hoverSeg.ring;
      }
      hoverMat.opacity += (0.13 - hoverMat.opacity) * 0.2;
    } else hoverMat.opacity *= 0.85;
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i]; p.material.opacity *= 0.93;
      if (p.material.opacity < 0.01) { dial.remove(p); p.geometry.dispose(); p.material.dispose(); pulses.splice(i, 1); }
    }
    placeCamera();
    renderer.render(scene, camera);
  });

  return {
    setIndex,
    setMode(mode, tonicLabel) { labelCoins(mode); paintHub(tonicLabel, mode === 'major' ? 'mayor' : 'menor'); },
    setHub(tonicLabel, mode) { paintHub(tonicLabel, mode === 'major' ? 'mayor' : 'menor'); },
    pulse,
    focus() { cv.focus(); },
    destroy() {
      raf = false; renderer.setAnimationLoop(null); ro.disconnect();
      scene.traverse((o) => { o.geometry?.dispose?.(); const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; ms.forEach((m) => { m.map?.dispose?.(); m.dispose?.(); }); });
      renderer.dispose(); pmrem.dispose();
    },
  };
}
