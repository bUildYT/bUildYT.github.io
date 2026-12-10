// 10.12 V4: a tiny clone bUild in the browser. One InstancedMesh, every copy = original * step^i (move, turn, size),
// then the add-on's modes on top (C circle, M mirror, V arch, F fill, T surface, A area, K random, W twist, Q alternate).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const R = THREE.MathUtils.degToRad, MAX = 700;

/* ---------- renderer / scene: Blender grey, solid look ---------- */
const cv = $('#c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); } catch (e) { location.replace('stills.html'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x232325);
scene.fog = new THREE.Fog(0x232325, 40, 140);
const cam = new THREE.PerspectiveCamera(35, 1, .1, 500);
cam.position.set(9, 11, 17);
const ctl = new OrbitControls(cam, cv);
ctl.enableZoom = false; ctl.enablePan = false; ctl.enableDamping = true; ctl.dampingFactor = .08;
ctl.minPolarAngle = R(8); ctl.maxPolarAngle = R(86);
ctl.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.ROTATE, RIGHT: null };

scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3a40, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 2.4);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight(0xdfe6ff, .7); fill.position.set(-8, 4, -6); scene.add(fill);

const floor = new THREE.Group(); scene.add(floor);
const grid = new THREE.GridHelper(240, 240, 0x38383b, 0x2c2c2f); floor.add(grid);
const axis = (c, a, b) => { const g = new THREE.BufferGeometry().setFromPoints([a, b]); return new THREE.Line(g, new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: .55 })); };
floor.add(axis(0xff3352, new THREE.Vector3(-120, .002, 0), new THREE.Vector3(120, .002, 0)), axis(0x8bdc00, new THREE.Vector3(0, .002, -120), new THREE.Vector3(0, .002, 120)));
const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.ShadowMaterial({ opacity: .3 }));
shadowFloor.rotation.x = -Math.PI / 2; shadowFloor.receiveShadow = true; shadowFloor.position.y = .003; floor.add(shadowFloor);

/* ---------- shapes ---------- */
const GEO = {
  box: new RoundedBoxGeometry(1, 1, 1, 4, .1),
  spike: new THREE.ConeGeometry(.42, 1.4, 48, 1),
  link: new THREE.TorusGeometry(.42, .12, 18, 64).scale(1.45, 1, 1),
  plank: new RoundedBoxGeometry(2.6, .16, .8, 2, .05).translate(1.55, 0, 0),
  slat: new RoundedBoxGeometry(2.4, .12, .5, 2, .04),
};
const WIDTH = { box: 1, spike: .84, link: 1.46, plank: .8, slat: .5 }, HALF = { box: .5, spike: .7, link: .54, plank: .08, slat: .06 };
const ORDER = ['box', 'spike', 'link', 'slat'];
const mat = new THREE.MeshStandardMaterial({ color: 0xc9c9ce, roughness: .55, metalness: 0 });
const MESH = {};
for (const k in GEO) {
  const m = new THREE.InstancedMesh(GEO[k], mat, MAX); m.castShadow = m.receiveShadow = true; m.visible = false; m.count = 0;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; scene.add(m); MESH[k] = m;
}
const outline = new THREE.Mesh(GEO.box, new THREE.MeshBasicMaterial({ color: 0xffa133, side: THREE.BackSide })); scene.add(outline);

/* wave ground for T */
const wave = (x, z) => .75 * Math.sin(x * .45) + .55 * Math.cos(z * .55 + x * .22);
const waveGeo = new THREE.PlaneGeometry(36, 20, 120, 70); waveGeo.rotateX(-Math.PI / 2);
{ const p = waveGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, wave(p.getX(i) + 6, p.getZ(i))); waveGeo.computeVertexNormals(); }
const waveMat = new THREE.MeshStandardMaterial({ color: 0x8e8e93, roughness: .8, transparent: true, opacity: 0 });
const ground = new THREE.Mesh(waveGeo, waveMat); ground.position.x = 6; ground.receiveShadow = true; scene.add(ground);
const waveN = (x, z) => { const e = .05; return new THREE.Vector3(-(wave(x + e, z) - wave(x - e, z)) / (2 * e), 1, -(wave(x, z + e) - wave(x, z - e)) / (2 * e)).normalize(); };

/* ---------- state: tgt = what you set, cur = what you see (eased) ---------- */
const BASE = { n: 1, mx: 1.3, my: 0, mz: 0, axis: 'y', turn: 0, size: 1, arch: 0, twist: 0, alt: 0, rand: 0, circle: 0, tilt: 0, mirror: 0, fill: 0, gap: .15, fillL: 0, surface: 0, area: 0, shape: 'box' };
const NUM = Object.keys(BASE).filter((k) => typeof BASE[k] === 'number');
let tgt = { ...BASE }, cur = { ...BASE };
const P = {
  shiftd: { n: 2, mx: 1.6, cap: ['Shift D', 'Blender: one copy.'] },
  smart: { shape: 'spike', n: 60, mx: 1.05, turn: 16, size: .972, cap: ['Shift D', 'clone bUild: a whole shape.'] },
  row: { n: 12, mx: 1.3, cap: ['⇳', 'Scroll. A row.'] },
  horns: { shape: 'spike', n: 34, mx: .78, axis: 'z', turn: 7.5, size: .958, cap: ['G R S', 'Horns. Spines.'] },
  spiral: { shape: 'box', n: 90, mx: 1.18, turn: 14, size: .978, cap: ['R', 'Past 360°. Spirals.'] },
  circle: { shape: 'spike', n: 18, circle: 1, tilt: 55, cap: ['C', 'Around the 3D cursor.'] },
  mirror: { shape: 'spike', n: 26, mx: .8, axis: 'z', turn: 6, size: .955, mirror: 1, cap: ['M', 'Mirrored.'] },
  arch: { n: 15, mx: 1.25, arch: 5, cap: ['V', 'Bend the middle.'] },
  fill: { n: 14, mx: 1.3, fill: 1, gap: .1, cap: ['F', 'Edge to edge. Scroll the gap.'] },
  surface: { shape: 'spike', n: 22, mx: .95, surface: 1, cap: ['T', 'On any surface.'] },
  area: { shape: 'spike', n: 90, area: 1, rand: .5, cap: ['A', 'Fill an area.'] },
  random: { n: 16, mx: 1.25, rand: 1, cap: ['K', 'A bit random.'] },
  twist: { shape: 'slat', n: 46, mx: 0, my: .2, twist: 7, cap: ['W', 'Twist.'] },
  chain: { shape: 'link', n: 12, mx: 1.0, alt: 1, cap: ['Q', 'Every 2nd turned. Chains.'] },
  stairs: { shape: 'plank', n: 30, mx: 0, my: .34, turn: 20, cap: ['R G', 'Turn and rise. Stairs.'] },
};
function preset(name) {
  const p = P[name]; tgt = { ...BASE, ...p }; delete tgt.cap;
  if (tgt.fill) { tgt.fillL = (tgt.n - 1) * tgt.mx; refill(); }
  if (tgt.shape !== cur.shape || name === 'shiftd') { cur = { ...tgt, n: name === 'shiftd' ? 1 : Math.min(cur.n, 2), mirror: 0, circle: 0, area: 0, surface: 0 }; cur.shape = tgt.shape; }
  caption(p.cap[0], p.cap[1]);
  $$('.keys button').forEach((b) => b.classList.toggle('on', b.dataset.p === name));
}
const moveLen = (s) => Math.hypot(s.mx, s.my, s.mz);
function refill() {          // F: the row's length stays, the gap decides how many fit
  const w = WIDTH[tgt.shape], nf = Math.max(2, Math.floor(tgt.fillL / (w * (1 + tgt.gap))) + 1), L = moveLen(tgt) || 1;
  const step = tgt.fillL / (nf - 1); tgt.n = nf; tgt.mx *= step / L; tgt.my *= step / L; tgt.mz *= step / L;
}

/* ---------- build every copy ---------- */
const M4 = new THREE.Matrix4(), V = new THREE.Vector3(), S3 = new THREE.Vector3(), Q = new THREE.Quaternion(), Qs = new THREE.Quaternion(), Qt = new THREE.Quaternion(), Qa = new THREE.Quaternion();
const AX = { y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1), x: new THREE.Vector3(1, 0, 0) }, UP = AX.y;
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
const box = new THREE.Box3(); let lowY = 0;
function build() {
  const c = cur, shape = c.shape, mesh = MESH[shape], w = WIDTH[shape], half = HALF[shape];
  for (const k in MESH) MESH[k].visible = k === shape;
  outline.geometry = GEO[shape];
  const full = Math.max(1, Math.floor(c.n + 1e-4)), frac = c.n - full, N = frac > .01 ? full + 1 : full;
  const mv = new THREE.Vector3(c.mx, c.my, c.mz), dir = mv.clone().normalize(); if (!isFinite(dir.x)) dir.set(1, 0, 0);
  Qs.setFromAxisAngle(AX[c.axis], R(c.turn));
  const pos = new THREE.Vector3(), rot = new THREE.Quaternion(); let s = 1;
  const r = Math.max(1.6, N * w * 1.25 / (2 * Math.PI)), aR = Math.sqrt(N) * .95;
  box.makeEmpty(); lowY = Infinity; let k = 0;
  const put = (p, q, sc) => {
    M4.compose(p, q, S3.setScalar(sc)); mesh.setMatrixAt(k++, M4);
    box.expandByPoint(p); lowY = Math.min(lowY, p.y - half * sc * (shape === 'link' ? 1 : 1));
  };
  const span = Math.max(1, N - 1);
  for (let i = 0; i < N && i < MAX / 2; i++) {
    const grow = i === N - 1 && frac > .01 ? frac : 1;
    // line: step^i
    const p = pos.clone(), q = rot.clone(); let sc = s;
    const t = i / span;
    if (c.arch) p.y += c.arch * 4 * t * (1 - t) * (i ? 1 : 0);
    if (c.twist) q.multiply(Qt.setFromAxisAngle(dir, R(c.twist * i)));
    if (c.alt && i % 2) q.multiply(Qa.setFromAxisAngle(dir, Math.PI / 2 * c.alt));
    if (c.rand && i) {
      p.x += rnd(i, 1) * .45 * c.rand; p.y += Math.abs(rnd(i, 2)) * .6 * c.rand; p.z += rnd(i, 3) * .45 * c.rand;
      q.multiply(Qt.setFromEuler(new THREE.Euler(rnd(i, 4) * .5 * c.rand, rnd(i, 5) * 1.2 * c.rand, rnd(i, 6) * .5 * c.rand))); sc *= 1 + rnd(i, 7) * .25 * c.rand;
    }
    // T: stand on the wave, along its normal
    if (c.surface > .001) {
      const y = wave(p.x, p.z) + half, n = waveN(p.x, p.z);
      p.y += (y - p.y) * c.surface; q.premultiply(Qt.setFromUnitVectors(UP, UP.clone().lerp(n, c.surface).normalize()));
    }
    // C: around the cursor, leaning out
    if (c.circle > .001) {
      const a = 2 * Math.PI * i / Math.max(N, 1), cp = new THREE.Vector3(r * Math.cos(a) - r, 0, r * Math.sin(a));
      const cq = new THREE.Quaternion().setFromAxisAngle(UP, -a).multiply(Qt.setFromAxisAngle(AX.z, -R(c.tilt)));
      p.lerp(cp, c.circle); q.slerp(cq, c.circle);
    }
    // A: scattered over an area
    if (c.area > .001) {
      const rr = aR * Math.sqrt((i + .5) / N), a = i * 2.39996, ap = new THREE.Vector3(rr * Math.cos(a), 0, rr * Math.sin(a));
      p.lerp(ap, c.area); q.slerp(Qt.setFromAxisAngle(UP, rnd(i, 9) * Math.PI), c.area); sc *= 1 + (rnd(i, 8) * .3 - .1) * c.area;
    }
    put(p, q, sc * grow);
    if (c.mirror > .02) { const mp = p.clone(); mp.x = -1.2 - mp.x; put(mp, new THREE.Quaternion(q.x, -q.y, -q.z, q.w), sc * grow * c.mirror); }
    if (i === 0) { outline.position.copy(p); outline.quaternion.copy(q); outline.scale.setScalar(sc * 1.07); }
    // next step: x(i+1) = x(i) + R(i) S(i) move
    pos.add(mv.clone().multiplyScalar(s).applyQuaternion(rot)); rot.multiply(Qs); s *= c.size;
  }
  mesh.count = k; mesh.instanceMatrix.needsUpdate = true;
  if (c.surface > .5) lowY = Math.min(lowY, -1.4);
}

/* ---------- camera follows the whole shape ---------- */
const ctr = new THREE.Vector3(), sz = new THREE.Vector3(); let dist = 20, floorY = -.5;
function frame(snap) {
  box.getCenter(ctr); box.getSize(sz);
  const rad = Math.max(2.2, sz.length() / 2 + 1), asp = cam.aspect;
  const half = Math.atan(Math.tan(R(cam.fov / 2)) * Math.min(asp, 1)), want = rad / Math.sin(half) * (asp < 1 ? .98 : 1.08);
  const e = snap ? 1 : .06;
  ctl.target.lerp(ctr, e); dist += (want - dist) * e;
  const d = cam.position.clone().sub(ctl.target).normalize(); cam.position.copy(ctl.target).addScaledVector(d, dist);
  floorY += (lowY - floorY) * (snap ? 1 : .15); floor.position.y = floorY; ground.position.y = 0;
  sun.position.copy(ctr).add(new THREE.Vector3(8, 16, 10)); sun.target.position.copy(ctr);
  const sc = sun.shadow.camera, ex = rad * 1.4; sc.left = -ex; sc.right = ex; sc.top = ex; sc.bottom = -ex; sc.near = .5; sc.far = 80; sc.updateProjectionMatrix();
}

/* ---------- UI: caption + Blender redo panel ---------- */
const capk = $('#capk'), capt = $('#capt'), capEl = $('.cap');
function caption(k, t) {
  capEl.classList.add('fade');
  setTimeout(() => {
    capk.innerHTML = k ? k.split(' ').map((x) => x === '⇳' ? '<kbd class="wheel"><i></i></kbd>' : `<kbd>${x}</kbd>`).join('') : '';
    capt.textContent = t; capEl.classList.remove('fade');
  }, 160);
}
const FIELDS = {
  n: { get: () => Math.round(tgt.n), fmt: (v) => v, step: 1, set: (v) => { tgt.n = THREE.MathUtils.clamp(Math.round(v), 1, MAX / 2); if (tgt.fill) { tgt.fillL = (tgt.n - 1) * moveLen(tgt); } } },
  len: { get: () => moveLen(tgt), fmt: (v) => v.toFixed(2) + ' m', step: .05, set: (v) => { const L = moveLen(tgt) || 1, n = Math.max(.1, v); tgt.mx *= n / L; tgt.my *= n / L; tgt.mz *= n / L; } },
  turn: { get: () => tgt.turn, fmt: (v) => v.toFixed(1) + '°', step: 1, set: (v) => { tgt.turn = THREE.MathUtils.clamp(v, -90, 90); } },
  size: { get: () => tgt.size, fmt: (v) => v.toFixed(3), step: .005, set: (v) => { tgt.size = THREE.MathUtils.clamp(v, .85, 1.08); } },
  gap: { get: () => tgt.gap, fmt: (v) => v.toFixed(2), step: .05, set: (v) => { tgt.gap = THREE.MathUtils.clamp(v, -.5, 3); refill(); } },
};
function panel() {
  $$('.fld').forEach((f) => { const F = FIELDS[f.dataset.k]; f.querySelector('b').textContent = F.fmt(F.get()); });
  $('.fld[data-k=gap]').hidden = !tgt.fill;
}
$$('.fld').forEach((f) => {
  const F = FIELDS[f.dataset.k];
  f.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); touched(); F.set(F.get() + (e.deltaY < 0 ? 1 : -1) * F.step * (f.dataset.k === 'gap' ? -1 : 1)); panel(); }, { passive: false });
  f.addEventListener('pointerdown', (e) => {
    touched(); f.setPointerCapture(e.pointerId); f.classList.add('on'); const x0 = e.clientX, v0 = F.get();
    const mv = (ev) => { F.set(v0 + Math.round((ev.clientX - x0) / 6) * F.step); panel(); };
    const up = () => { f.classList.remove('on'); f.removeEventListener('pointermove', mv); f.removeEventListener('pointerup', up); };
    f.addEventListener('pointermove', mv); f.addEventListener('pointerup', up);
  });
});

/* ---------- input: wheel = copies (F: gap), G R S modal like Blender, letters toggle ---------- */
let tour = true, tourI = 0, tourT = 0;
const TOUR = ['shiftd', 'smart', 'row', 'horns', 'spiral', 'circle', 'mirror', 'arch', 'fill', 'surface', 'area', 'random', 'twist', 'chain', 'stairs'];
function touched() { if (tour) { tour = false; } }
cv.addEventListener('wheel', (e) => {
  e.preventDefault(); touched(); const up = e.deltaY < 0;
  if (tgt.fill) FIELDS.gap.set(tgt.gap + (up ? -.05 : .05)); else FIELDS.n.set(tgt.n + (up ? 1 : -1));
  if (tgt.n > 2 && capt.textContent.startsWith('Blender')) caption('⇳', 'Scroll. More copies.');
  panel();
}, { passive: false });

let modal = null; const mouse = { x: 0, y: 0 };
const MODAL = { G: 'Move the end. Click = done, Esc = back.', R: 'Turn every step. Past 360° = spiral.', S: 'Every copy a bit smaller.' };
function startModal(key, x, y) {
  modal = { key, x0: x ?? mouse.x, y0: y ?? mouse.y, save: { ...tgt } }; ctl.enabled = false; caption(key, MODAL[key]); touched();
}
function modalMove(x, y) {
  if (!modal) return; const dx = x - modal.x0, dy = y - modal.y0, s0 = modal.save;
  if (modal.key === 'G') {
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    const k = dist * .0012 / Math.max(1, Math.sqrt(tgt.n)); const m = new THREE.Vector3(s0.mx, s0.my, s0.mz).addScaledVector(right, dx * k).addScaledVector(up, -dy * k);
    tgt.mx = m.x; tgt.my = m.y; tgt.mz = m.z;
  } else if (modal.key === 'R') tgt.turn = THREE.MathUtils.clamp(s0.turn + dx * .08, -90, 90);
  else if (modal.key === 'S') tgt.size = THREE.MathUtils.clamp(s0.size * (1 + dx * .00025), .85, 1.08);
  panel();
}
function endModal(ok) { if (!modal) return; if (!ok) tgt = { ...modal.save }; modal = null; ctl.enabled = true; panel(); }
cv.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; if (modal && (e.pointerType === 'mouse' || modal.drag)) modalMove(e.clientX, e.clientY); });
cv.addEventListener('pointerdown', (e) => {
  touched();
  if (modal) {
    if (e.pointerType !== 'mouse') { modal.x0 = e.clientX; modal.y0 = e.clientY; modal.drag = true; modal.save = { ...tgt }; return; }
    endModal(e.button === 0); e.stopImmediatePropagation();
  }
}, true);
cv.addEventListener('pointerup', () => { if (modal && modal.drag) endModal(true); });
cv.addEventListener('contextmenu', (e) => e.preventDefault());

const TOG = {
  C: () => { tgt.circle = tgt.circle ? 0 : 1; tgt.tilt = tgt.shape === 'spike' ? 55 : 0; return ['C', tgt.circle ? 'Around the 3D cursor.' : 'Circle off.']; },
  M: () => { tgt.mirror = tgt.mirror ? 0 : 1; return ['M', tgt.mirror ? 'Mirrored.' : 'Mirror off.']; },
  V: () => { tgt.arch = tgt.arch ? 0 : Math.max(2, moveLen(tgt) * tgt.n * .3); return ['V', tgt.arch ? 'Bend the middle.' : 'Straight again.']; },
  F: () => { tgt.fill = tgt.fill ? 0 : 1; if (tgt.fill) { tgt.fillL = (tgt.n - 1) * moveLen(tgt); refill(); } return ['F', tgt.fill ? 'Edge to edge. Scroll the gap.' : 'Fill off.']; },
  T: () => { tgt.surface = tgt.surface ? 0 : 1; return ['T', tgt.surface ? 'On the surface.' : 'Off the surface.']; },
  A: () => { tgt.area = tgt.area ? 0 : 1; if (tgt.area && tgt.n < 30) tgt.n = 60; return ['A', tgt.area ? 'Fill an area.' : 'Area off.']; },
  K: () => { tgt.rand = tgt.rand ? 0 : 1; return ['K', tgt.rand ? 'A bit random.' : 'Clean again.']; },
  W: () => { tgt.twist = tgt.twist ? 0 : 10; return ['W', tgt.twist ? 'Twist.' : 'No twist.']; },
  Q: () => { tgt.alt = tgt.alt ? 0 : 1; return ['Q', tgt.alt ? 'Every 2nd turned.' : 'All the same.']; },
};
addEventListener('keydown', (e) => {
  const k = e.key.length === 1 ? e.key.toUpperCase() : e.key;
  if (modal) { if (k === 'Escape') endModal(false); else if (k === 'Enter') endModal(true); else if ('GRS'.includes(k) && k !== modal.key) { endModal(true); startModal(k); } return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.shiftKey && k === 'D') { touched(); preset('shiftd'); panel(); return; }
  if ('GRS'.includes(k) && k.length === 1) { startModal(k); return; }
  if (k === 'Tab') { e.preventDefault(); touched(); tgt.shape = cur.shape = ORDER[(ORDER.indexOf(cur.shape) + 1) % ORDER.length]; if (tgt.fill) refill(); return; }
  if (TOG[k]) { touched(); const [a, b] = TOG[k](); caption(a, b); panel(); }
});
$$('.keys button').forEach((b) => b.addEventListener('click', () => {
  touched(); preset(b.dataset.p); panel();
  if (matchMedia('(pointer: coarse)').matches && ['horns', 'spiral'].includes(b.dataset.p)) caption(P[b.dataset.p].cap[0], 'Drag sideways to turn.') , startModal('R', 0, 0);
}));

/* ---------- loop ---------- */
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
preset('shiftd'); build(); frame(true); panel();
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (tour) {
    tourT += dt; const hold = TOUR[tourI] === 'shiftd' ? 2.2 : 3.4;
    if (tourT > hold) { tourT = 0; tourI = (tourI + 1) % TOUR.length; preset(TOUR[tourI]); panel(); }
  } else $('#hint').classList.toggle('gone', false);
  const e = 1 - Math.pow(.001, dt * 1.6);
  for (const k of NUM) cur[k] += (tgt[k] - cur[k]) * (k === 'n' ? Math.min(1, e * 1.3) : e);
  cur.axis = tgt.axis; cur.shape = tgt.shape;
  waveMat.opacity = cur.surface; ground.visible = cur.surface > .01; grid.visible = cur.surface < .6;
  build(); frame(false); ctl.update(); renderer.render(scene, cam);
});
