// 10.12 V6: ONE object. Every click = the next clone bUild key happens to it. When it's epic: a new plain object.
// Reddit said "that's an Array modifier" -> the outliner fills with REAL objects, Modifiers 0, Geometry Nodes 0.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const $ = (s) => document.querySelector(s);
const R = THREE.MathUtils.degToRad, MAX = 400;

/* ---------- scene: Blender grey, solid look ---------- */
const cv = $('#c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); } catch (e) { location.replace('stills.html'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x232325); scene.fog = new THREE.Fog(0x232325, 50, 160);
const cam = new THREE.PerspectiveCamera(34, 1, .1, 500); cam.position.set(9, 8, 15);
const ctl = new OrbitControls(cam, cv);
ctl.enableZoom = false; ctl.enablePan = false; ctl.enableDamping = true; ctl.dampingFactor = .08; ctl.minPolarAngle = R(8); ctl.maxPolarAngle = R(86);
ctl.autoRotate = true; ctl.autoRotateSpeed = .35;
scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3a40, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 2.4);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight(0xdfe6ff, .7); fill.position.set(-8, 4, -6); scene.add(fill);
const floor = new THREE.Group(); scene.add(floor);
floor.add(new THREE.GridHelper(240, 240, 0x38383b, 0x2c2c2f));
const line = (c, a, b) => new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: .5 }));
floor.add(line(0xff3352, new THREE.Vector3(-120, .002, 0), new THREE.Vector3(120, .002, 0)), line(0x8bdc00, new THREE.Vector3(0, .002, -120), new THREE.Vector3(0, .002, 120)));
const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.ShadowMaterial({ opacity: .32 }));
shadowFloor.rotation.x = -Math.PI / 2; shadowFloor.receiveShadow = true; shadowFloor.position.y = .003; floor.add(shadowFloor);

/* ---------- shapes ---------- */
const GEO = {
  box: new RoundedBoxGeometry(1, 1, 1, 4, .1),
  spike: new THREE.ConeGeometry(.42, 1.4, 48, 1),
  link: new THREE.TorusGeometry(.42, .12, 18, 64).scale(1.45, 1, 1),
  plank: new RoundedBoxGeometry(2.6, .16, .8, 2, .05).translate(1.55, 0, 0),
};
const NAME = { box: 'Cube', spike: 'Cone', link: 'Ring', plank: 'Plank' };
const WIDTH = { box: 1, spike: .84, link: 1.46, plank: .8 }, HALF = { box: .5, spike: .7, link: .54, plank: .08 }, EXT = { box: .9, spike: .9, link: 1.1, plank: 2.9 };
const mat = new THREE.MeshStandardMaterial({ color: 0xc9c9ce, roughness: .55 });
const MESH = {};
for (const k in GEO) {
  const m = new THREE.InstancedMesh(GEO[k], mat, MAX); m.castShadow = m.receiveShadow = true; m.visible = false; m.count = 0;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; scene.add(m); MESH[k] = m;
}
const outline = new THREE.Mesh(GEO.box, new THREE.MeshBasicMaterial({ color: 0xffa133, side: THREE.BackSide })); scene.add(outline);

/* ---------- the recipes: one plain object -> something epic, one key per click ---------- */
const BASE = { n: 1, mx: 1.3, my: 0, mz: 0, axis: 'y', turn: 0, size: 1, arch: 0, alt: 0, rand: 0, circle: 0, tilt: 0, mirror: 0, shape: 'box' };
const NUM = Object.keys(BASE).filter((k) => typeof BASE[k] === 'number');
const RECIPES = [
  { shape: 'spike', set: { mx: .78 }, steps: [
    ['', 'One cone.'], ['Shift D', 'Shift D. Like always.', { n: 2 }], ['⇳', 'Scroll. 30 copies.', { n: 30 }],
    ['R', 'R. Every copy turns a bit.', { axis: 'z', turn: 7.5 }], ['S', 'S. Every copy a bit smaller.', { size: .958 }], ['M', 'M. Mirrored. Horns.', { mirror: 1 }]] },
  { shape: 'box', set: { mx: 1.2 }, steps: [
    ['', 'One cube.'], ['Shift D', 'Shift D.', { n: 2 }], ['⇳', 'Scroll. A row.', { n: 24 }], ['R', 'R. Past 360°. A spiral.', { turn: 14 }],
    ['S', 'S. It closes in.', { size: .975 }], ['⇳', 'Scroll on. It keeps going.', { n: 90 }], ['G', 'G up. A tower.', { my: .14 }]] },
  { shape: 'link', set: { mx: 1.0 }, steps: [
    ['', 'One ring.'], ['Shift D', 'Shift D.', { n: 2 }], ['Q', 'Q. Every 2nd one turned.', { alt: 1 }], ['⇳', 'Scroll. A chain.', { n: 18 }], ['V', 'V. Let it hang.', { arch: -4 }]] },
  { shape: 'plank', set: { mx: 0, my: .34 }, steps: [
    ['', 'One plank.'], ['Shift D', 'Shift D, G up.', { n: 2 }], ['⇳', 'Scroll. 30 steps.', { n: 30 }], ['R', 'R. Spiral stairs.', { turn: 20 }], ['⇳', 'Scroll. Higher.', { n: 60 }]] },
  { shape: 'spike', set: { mx: .9 }, steps: [
    ['', 'One cone.'], ['Shift D', 'Shift D.', { n: 2 }], ['⇳', 'Scroll.', { n: 16 }], ['C', 'C. Around the 3D cursor.', { circle: 1, tilt: 55 }],
    ['⇳', 'Scroll. More.', { n: 30 }], ['K', 'K. A bit random. A flower.', { rand: .45 }]] },
];
let ri = 0, si = 0, tgt = { ...BASE }, cur = { ...BASE }, clicked = false;
const keysOf = (k) => k === 'Shift D' ? ['Shift', 'D'] : k.split(' ');
const kbd = (k) => keysOf(k).map((x) => x === '⇳' ? '<kbd class="wheel"><i></i></kbd>' : `<kbd>${x}</kbd>`).join('');

function caption(k, t) {
  const el = $('.cap'); el.classList.add('fade');
  setTimeout(() => { $('#capk').innerHTML = k ? kbd(k) : ''; $('#capt').textContent = t; el.classList.remove('fade'); }, 150);
}
const count = () => Math.round(tgt.n) * (tgt.mirror ? 2 : 1);
function startRecipe(i) {
  ri = i % RECIPES.length; si = 0; const r = RECIPES[ri];
  tgt = { ...BASE, shape: r.shape, ...r.set }; cur = { ...tgt, n: .01 };
  caption('', r.steps[0][1]); ui();
}
function step() {
  const r = RECIPES[ri];
  if (si >= r.steps.length - 1) { startRecipe(ri + 1); return; }
  si++; const [k, t, patch] = r.steps[si]; Object.assign(tgt, patch);
  caption(k, t);
  if (si === r.steps.length - 1) { const me = ri, at = si; setTimeout(() => { if (ri === me && si === at) caption('', `${count()} real objects. ${at} keys. 0 modifiers.`); }, 2600); }
  ui();
}
function ui() {
  const r = RECIPES[ri], last = si >= r.steps.length - 1, nx = r.steps[si + 1];
  $('#dots').innerHTML = r.steps.map((_, i) => `<i class="${i <= si ? 'on' : ''}"></i>`).join('');
  $('#nextk').innerHTML = last ? '' : kbd(nx[0]);
  $('#nextt').textContent = last ? 'New object' : nx[0] === '⇳' ? 'Scroll' : nx[0] === 'Shift D' ? 'Duplicate' : { R: 'Rotate', S: 'Scale', G: 'Move', M: 'Mirror', Q: 'Alternate', V: 'Middle', C: 'Circle', K: 'Random' }[nx[0]] || '';
  $('#next').classList.toggle('pulse', !clicked);
  outliner();
}
let shown = -1;
function outliner() {
  const n = count(); if (n === shown) return; shown = n;
  const nm = NAME[tgt.shape], max = innerWidth < 760 ? 5 : 10, L = [];
  for (let i = 0; i < Math.min(n, max); i++) L.push(`<li class="${i ? '' : 'sel'}">${nm}${i ? '.' + String(i).padStart(3, '0') : ''}</li>`);
  if (n > max) L.push(`<li class="more">… ${n - max} more ${nm}s</li>`);
  $('#obs').innerHTML = L.join('');
  $('.outl__h').innerHTML = `Outliner <span class="count">${n} object${n > 1 ? 's' : ''}</span>`;
}

/* ---------- input: click Next / press the key / wheel ---------- */
const go = () => { clicked = true; step(); };
$('#next').addEventListener('click', go);
addEventListener('keydown', (e) => {
  const r = RECIPES[ri], nx = r.steps[si + 1]; if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.length === 1 ? e.key.toUpperCase() : e.key;
  if (k === ' ' || k === 'Enter') { e.preventDefault(); go(); return; }
  if (!nx) return;
  if ((nx[0] === 'Shift D' && e.shiftKey && k === 'D') || (nx[0].length === 1 && !e.shiftKey && k === nx[0])) go();
});
cv.addEventListener('wheel', (e) => {
  e.preventDefault(); const r = RECIPES[ri], nx = r.steps[si + 1];
  if (nx && nx[0] === '⇳') { go(); return; }
  if (tgt.n >= 2) { tgt.n = THREE.MathUtils.clamp(Math.round(tgt.n) + (e.deltaY < 0 ? 1 : -1), 2, MAX / 2 - 2); outliner(); }
}, { passive: false });
cv.addEventListener('pointerdown', () => { ctl.autoRotate = false; clearTimeout(cv._t); cv._t = setTimeout(() => { ctl.autoRotate = true; }, 6000); });

/* ---------- build every copy: x(i+1) = x(i) + R(i) S(i) move ---------- */
const M4 = new THREE.Matrix4(), S3 = new THREE.Vector3(), Qt = new THREE.Quaternion();
const AX = { y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) }, UP = AX.y;
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
const box = new THREE.Box3(); let lowY = 0;
function build() {
  const c = cur, shape = c.shape, mesh = MESH[shape], w = WIDTH[shape], half = HALF[shape];
  for (const k in MESH) MESH[k].visible = k === shape;
  outline.geometry = GEO[shape];
  const full = Math.max(1, Math.floor(c.n + 1e-3)), frac = c.n - full, N = c.n < 1 ? 1 : frac > .01 ? full + 1 : full;
  const mv = new THREE.Vector3(c.mx, c.my, c.mz), dir = mv.clone().normalize(); if (!isFinite(dir.x)) dir.set(1, 0, 0);
  const Qs = new THREE.Quaternion().setFromAxisAngle(AX[c.axis], R(c.turn));
  const pos = new THREE.Vector3(), rot = new THREE.Quaternion(); let s = 1;
  const r = Math.max(1.6, N * w * 1.25 / (2 * Math.PI)), span = Math.max(1, N - 1);
  box.makeEmpty(); lowY = Infinity; let k = 0;
  const put = (p, q, sc) => { M4.compose(p, q, S3.setScalar(sc)); mesh.setMatrixAt(k++, M4); box.expandByPoint(p); lowY = Math.min(lowY, p.y - half * sc); };
  for (let i = 0; i < N && k < MAX - 1; i++) {
    const grow = c.n < 1 ? c.n : i === N - 1 && frac > .01 ? frac : 1, p = pos.clone(), q = rot.clone(), t = i / span; let sc = s;
    if (c.arch) p.y += c.arch * 4 * t * (1 - t);
    if (c.alt && i % 2) q.multiply(Qt.setFromAxisAngle(dir, Math.PI / 2 * Math.min(1, c.alt)));
    if (c.rand && i) {
      p.x += rnd(i, 1) * .45 * c.rand; p.y += Math.abs(rnd(i, 2)) * .6 * c.rand; p.z += rnd(i, 3) * .45 * c.rand;
      q.multiply(Qt.setFromEuler(new THREE.Euler(rnd(i, 4) * .5 * c.rand, rnd(i, 5) * 1.2 * c.rand, rnd(i, 6) * .5 * c.rand))); sc *= 1 + rnd(i, 7) * .25 * c.rand;
    }
    if (c.circle > .001) {
      const a = 2 * Math.PI * i / Math.max(N, 1), cp = new THREE.Vector3(r * Math.cos(a) - r, 0, r * Math.sin(a));
      const cq = new THREE.Quaternion().setFromAxisAngle(UP, -a).multiply(Qt.setFromAxisAngle(AX.z, -R(c.tilt)));
      p.lerp(cp, c.circle); q.slerp(cq, c.circle);
    }
    put(p, q, sc * grow);
    if (c.mirror > .02) { const mp = p.clone(); mp.x = -1.2 - mp.x; put(mp, new THREE.Quaternion(q.x, -q.y, -q.z, q.w), sc * grow * Math.min(1, c.mirror)); }
    if (i === 0) { outline.position.copy(p); outline.quaternion.copy(q); outline.scale.setScalar(sc * grow * 1.07); }
    pos.add(mv.clone().multiplyScalar(s).applyQuaternion(rot)); rot.multiply(Qs); s *= c.size;
  }
  mesh.count = k; mesh.instanceMatrix.needsUpdate = true;
}

/* ---------- camera follows the whole shape ---------- */
const ctr = new THREE.Vector3(), sz = new THREE.Vector3(); let dist = 0, floorY = 0;
function frame() {
  box.getCenter(ctr); box.getSize(sz);
  const rad = Math.max(2.4, sz.length() / 2 + EXT[cur.shape]), asp = cam.aspect;
  const half = Math.atan(Math.tan(R(cam.fov / 2)) * Math.min(asp, 1)), want = rad / Math.sin(half) * (asp < 1 ? 1.3 : 1.15);
  const e = dist ? .08 : 1;
  ctl.target.lerp(ctr, e); dist += (want - dist) * e;
  const d = cam.position.clone().sub(ctl.target).normalize(); cam.position.copy(ctl.target).addScaledVector(d, dist);
  floorY += (lowY - floorY) * (e === 1 ? 1 : .12); floor.position.y = floorY;
  sun.position.copy(ctr).add(new THREE.Vector3(8, 16, 10)); sun.target.position.copy(ctr);
  const sc = sun.shadow.camera, ex = rad * 1.3; sc.left = -ex; sc.right = ex; sc.top = ex; sc.bottom = -ex; sc.near = .5; sc.far = 90; sc.updateProjectionMatrix();
}

function resize() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); shown = -1; outliner(); }
addEventListener('resize', resize);
startRecipe(0); resize();
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  const e = 1 - Math.pow(.001, dt * 1.4);
  for (const k of NUM) cur[k] += (tgt[k] - cur[k]) * e;
  cur.axis = tgt.axis; cur.shape = tgt.shape;
  build(); frame(); ctl.update(); renderer.render(scene, cam);
});
