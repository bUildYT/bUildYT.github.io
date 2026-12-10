// 10.12 V5: every tile = one clone bUild feature, live. ONE renderer + ONE scene, each tile drawn into its own scissor rect.
// copy i = original * step^i (move, turn, size), then the feature on top. Wheel / drag / swipe per tile.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const $$ = (s) => [...document.querySelectorAll(s)];
const R = THREE.MathUtils.degToRad, MAX = 400, clamp = THREE.MathUtils.clamp;

const cv = document.getElementById('c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { location.replace('stills.html'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.setClearColor(0x000000, 0); renderer.setScissorTest(true);

const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3a40, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 2.4);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0005; sun.shadow.normalBias = .02;
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight(0xdfe6ff, .7); fill.position.set(-8, 4, -6); scene.add(fill);
const floor = new THREE.Group(); scene.add(floor);
const grid = new THREE.GridHelper(120, 120, 0x343437, 0x29292c); grid.material.transparent = true; grid.material.opacity = .8; floor.add(grid);
const line = (c, a, b) => new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: .45 }));
floor.add(line(0xff3352, new THREE.Vector3(-60, .002, 0), new THREE.Vector3(60, .002, 0)), line(0x8bdc00, new THREE.Vector3(0, .002, -60), new THREE.Vector3(0, .002, 60)));
const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: .32 }));
shadowFloor.rotation.x = -Math.PI / 2; shadowFloor.receiveShadow = true; shadowFloor.position.y = .003; floor.add(shadowFloor);

const wave = (x, z) => .75 * Math.sin(x * .45) + .55 * Math.cos(z * .55 + x * .22);
const waveN = (x, z) => { const e = .05; return new THREE.Vector3(-(wave(x + e, z) - wave(x - e, z)) / (2 * e), 1, -(wave(x, z + e) - wave(x, z - e)) / (2 * e)).normalize(); };
const waveGeo = new THREE.PlaneGeometry(30, 16, 110, 60); waveGeo.rotateX(-Math.PI / 2);
{ const p = waveGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, wave(p.getX(i) + 7, p.getZ(i))); waveGeo.computeVertexNormals(); }
const ground = new THREE.Mesh(waveGeo, new THREE.MeshStandardMaterial({ color: 0x8e8e93, roughness: .85 }));
ground.position.x = 7; ground.receiveShadow = true; ground.visible = false; scene.add(ground);

const GEO = {
  box: new RoundedBoxGeometry(1, 1, 1, 4, .1),
  spike: new THREE.ConeGeometry(.42, 1.4, 40, 1),
  link: new THREE.TorusGeometry(.42, .12, 16, 56).scale(1.45, 1, 1),
  plank: new RoundedBoxGeometry(2.6, .16, .8, 2, .05).translate(1.55, 0, 0),
  slat: new RoundedBoxGeometry(2.4, .12, .5, 2, .04),
};
const EXT = { box: .9, spike: .9, link: 1.1, plank: 2.9, slat: 1.3 };
const WIDTH = { box: 1, spike: .84, link: 1.46, plank: .8, slat: .5 }, HALF = { box: .5, spike: .7, link: .54, plank: .08, slat: .06 };
const mat = new THREE.MeshStandardMaterial({ color: 0xc9c9ce, roughness: .55 });
const selMat = new THREE.MeshBasicMaterial({ color: 0xffa133, side: THREE.BackSide });

/* ---------- the features: start values + what the wheel changes ---------- */
const BASE = { n: 1, mx: 1.3, my: 0, mz: 0, axis: 'y', turn: 0, size: 1, arch: 0, twist: 0, alt: 0, rand: 0, circle: 0, tilt: 0, mirror: 0, gap: 0, fillL: 0, surface: 0, area: 0, shape: 'box', pitch: 32 };
const P = {
  shiftd: { n: 2, mx: 1.6, main: null },
  smart: { shape: 'spike', n: 60, mx: 1.05, turn: 16, size: .972, pitch: 55, lo: 2, hi: 140 },
  row: { n: 9, mx: 1.3, pitch: 24, lo: 2, hi: 40 },
  horns: { shape: 'spike', n: 30, mx: .78, axis: 'z', turn: 7.5, size: .958, pitch: 10, lo: 2, hi: 70 },
  spiral: { n: 80, mx: 1.18, turn: 14, size: .978, pitch: 58, lo: 2, hi: 200 },
  circle: { shape: 'spike', n: 16, circle: 1, tilt: 55, pitch: 30, lo: 3, hi: 48 },
  mirror: { shape: 'spike', n: 24, mx: .8, axis: 'z', turn: 6, size: .955, mirror: 1, pitch: 10, lo: 2, hi: 60 },
  arch: { n: 15, mx: 1.25, arch: 5, pitch: 12, main: 'arch' },
  fill: { n: 12, mx: 1.3, gap: .1, fillL: 13.2, pitch: 26, main: 'gap' },
  surface: { shape: 'spike', n: 20, mx: .95, surface: 1, pitch: 26, lo: 2, hi: 30 },
  area: { shape: 'spike', n: 80, area: 1, rand: .4, pitch: 48, lo: 3, hi: 300 },
  random: { n: 14, mx: 1.25, rand: 1, pitch: 26, main: 'rand' },
  twist: { shape: 'slat', n: 44, mx: 0, my: .2, twist: 7, pitch: 14, main: 'twist' },
  chain: { shape: 'link', n: 10, mx: 1.0, alt: 1, pitch: 30, lo: 2, hi: 40 },
  stairs: { shape: 'plank', n: 28, mx: 0, my: .34, turn: 20, pitch: 22, lo: 2, hi: 90 },
};
const MAIN = {
  n: { fmt: (v) => Math.round(v), step: 1 },
  arch: { fmt: (v) => v.toFixed(1), step: .5, lo: -6, hi: 12 },
  gap: { fmt: (v) => v.toFixed(2), step: .05, lo: 0, hi: 2.5 },
  rand: { fmt: (v) => v.toFixed(1), step: .1, lo: 0, hi: 3 },
  twist: { fmt: (v) => v.toFixed(0) + '°', step: 1, lo: -30, hi: 30 },
};
const NUM = Object.keys(BASE).filter((k) => typeof BASE[k] === 'number');

function refill(t) {        // F: the length stays, the gap decides how many fit
  const w = WIDTH[t.shape], nf = Math.max(2, Math.floor(t.fillL / (w * (1 + t.gap))) + 1);
  t.n = nf; t.mx = t.fillL / (nf - 1);
}

/* ---------- one tile ---------- */
const AX = { y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) }, UP = AX.y;
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
const M4 = new THREE.Matrix4(), S3 = new THREE.Vector3(), Qt = new THREE.Quaternion();

class Tile {
  constructor(el) {
    this.el = el; this.name = el.dataset.p; const p = P[this.name];
    this.tgt = { ...BASE, ...p }; delete this.tgt.lo; delete this.tgt.hi; delete this.tgt.main;
    this.key = p.main === undefined ? 'n' : p.main; this.lo = p.lo ?? MAIN[this.key]?.lo; this.hi = p.hi ?? MAIN[this.key]?.hi;
    if (this.name === 'fill') refill(this.tgt);
    this.cur = { ...this.tgt };
    this.mesh = new THREE.InstancedMesh(GEO[this.tgt.shape], mat, MAX); this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh);
    this.sel = new THREE.Mesh(GEO[this.tgt.shape], selMat); this.sel.visible = false; scene.add(this.sel);
    this.cam = new THREE.PerspectiveCamera(32, 1, .1, 400);
    this.yaw = R(-25 + Math.random() * 10); this.pitch = R(this.tgt.pitch); this.dist = 0; this.ctr = new THREE.Vector3(); this.box = new THREE.Box3();
    this.idle = 0; this.fld = el.querySelector('.fld b'); this.show();
    this.input();
  }
  show() { if (this.fld) this.fld.textContent = this.key ? MAIN[this.key].fmt(this.tgt[this.key]) : '1'; }
  bump(d) {
    if (!this.key) { this.el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], 180); return; }
    const t = this.tgt, m = MAIN[this.key]; t[this.key] = clamp(t[this.key] + d * m.step, this.lo, this.hi);
    if (this.key === 'gap') refill(t);
    this.idle = 0; this.show();
  }
  input() {
    const el = this.el;
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.bump(e.deltaY < 0 ? 1 : -1); }, { passive: false });
    el.addEventListener('pointerenter', () => el.classList.add('hot')); el.addEventListener('pointerleave', () => el.classList.remove('hot'));
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') e.preventDefault();
      const x0 = e.clientX, y0 = e.clientY, yaw0 = this.yaw, pit0 = this.pitch, touch = e.pointerType !== 'mouse'; let acc = 0, lastX = x0, mode = touch ? null : 'turn';
      if (!touch) el.setPointerCapture(e.pointerId);
      const mv = (ev) => {
        const dx = ev.clientX - x0, dy = ev.clientY - y0;
        if (!mode) { if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { mode = 'value'; el.setPointerCapture(ev.pointerId); } else if (Math.abs(dy) > 8) { end(); return; } else return; }
        if (mode === 'turn') { this.yaw = yaw0 - dx * .01; this.pitch = clamp(pit0 + dy * .006, R(4), R(85)); this.idle = 0; }
        else { acc += ev.clientX - lastX; lastX = ev.clientX; while (Math.abs(acc) > 14) { this.bump(Math.sign(acc)); acc -= Math.sign(acc) * 14; } }
      };
      const end = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end); };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    });
  }
  build() {
    const c = this.cur, shape = c.shape, mesh = this.mesh, w = WIDTH[shape], half = HALF[shape];
    const full = Math.max(1, Math.floor(c.n + 1e-4)), frac = c.n - full, N = frac > .01 ? full + 1 : full;
    const mv = new THREE.Vector3(c.mx, c.my, c.mz), dir = mv.clone().normalize(); if (!isFinite(dir.x)) dir.set(1, 0, 0);
    const Qs = new THREE.Quaternion().setFromAxisAngle(AX[c.axis], R(c.turn));
    const pos = new THREE.Vector3(), rot = new THREE.Quaternion(); let s = 1;
    const r = Math.max(1.6, N * w * 1.25 / (2 * Math.PI)), aR = Math.sqrt(N) * .95, span = Math.max(1, N - 1);
    const box = this.box.makeEmpty(); let low = Infinity, k = 0;
    const put = (p, q, sc) => { M4.compose(p, q, S3.setScalar(sc)); mesh.setMatrixAt(k++, M4); box.expandByPoint(p); low = Math.min(low, p.y - half * sc); };
    for (let i = 0; i < N && k < MAX - 1; i++) {
      const grow = i === N - 1 && frac > .01 ? frac : 1, p = pos.clone(), q = rot.clone(), t = i / span; let sc = s;
      if (c.arch) p.y += c.arch * 4 * t * (1 - t);
      if (c.twist) q.multiply(Qt.setFromAxisAngle(dir, R(c.twist * i)));
      if (c.alt && i % 2) q.multiply(Qt.setFromAxisAngle(dir, Math.PI / 2));
      if (c.rand && i) {
        p.x += rnd(i, 1) * .45 * c.rand; p.y += Math.abs(rnd(i, 2)) * .6 * c.rand; p.z += rnd(i, 3) * .45 * c.rand;
        q.multiply(Qt.setFromEuler(new THREE.Euler(rnd(i, 4) * .5 * c.rand, rnd(i, 5) * 1.2 * c.rand, rnd(i, 6) * .5 * c.rand))); sc *= Math.max(.3, 1 + rnd(i, 7) * .25 * c.rand);
      }
      if (c.surface) { p.y = wave(p.x, p.z) + half; q.premultiply(Qt.setFromUnitVectors(UP, waveN(p.x, p.z))); }
      if (c.circle) { const a = 2 * Math.PI * i / N; p.set(r * Math.cos(a) - r, 0, r * Math.sin(a)); q.setFromAxisAngle(UP, -a).multiply(Qt.setFromAxisAngle(AX.z, -R(c.tilt))); }
      if (c.area) { const rr = aR * Math.sqrt((i + .5) / N), a = i * 2.39996; p.set(rr * Math.cos(a), 0, rr * Math.sin(a)); q.setFromAxisAngle(UP, rnd(i, 9) * Math.PI); sc *= 1 + rnd(i, 8) * .25; }
      put(p, q, sc * grow);
      if (c.mirror) { const mp = p.clone(); mp.x = -1.2 - mp.x; put(mp, new THREE.Quaternion(q.x, -q.y, -q.z, q.w), sc * grow); }
      if (i === 0) { this.sel.position.copy(p); this.sel.quaternion.copy(q); this.sel.scale.setScalar(sc * 1.07); }
      pos.add(mv.clone().multiplyScalar(s).applyQuaternion(rot)); rot.multiply(Qs); s *= c.size;
    }
    mesh.count = k; mesh.instanceMatrix.needsUpdate = true;
    this.low = c.surface ? -1.4 : low;
  }
  draw(dt, rect) {
    const e = 1 - Math.pow(.001, dt * 1.6);
    for (const k of NUM) this.cur[k] += (this.tgt[k] - this.cur[k]) * e;
    this.build();
    this.idle += dt; if (this.idle > 2.5) this.yaw += dt * .12;
    const asp = rect.width / rect.height; this.cam.aspect = asp; this.cam.updateProjectionMatrix();
    const ctr = this.box.getCenter(new THREE.Vector3()), size = this.box.getSize(new THREE.Vector3());
    const rad = Math.max(1.8, size.length() / 2 + EXT[this.cur.shape]), half = Math.atan(Math.tan(R(16)) * Math.min(asp, 1)), want = rad / Math.sin(half);
    const first = !this.dist; this.ctr.lerp(ctr, first ? 1 : .08); this.dist += (want - this.dist) * (first ? 1 : .08);
    this.cam.position.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)).multiplyScalar(this.dist).add(this.ctr);
    this.cam.lookAt(this.ctr.x, this.ctr.y - rad * .12, this.ctr.z);       // shape sits a bit high, the caption stays free
    // this tile alone in the scene
    this.mesh.visible = this.sel.visible = true; ground.visible = !!this.tgt.surface; floor.visible = !this.tgt.surface;
    floor.position.y = this.low;
    sun.position.copy(this.ctr).add(new THREE.Vector3(8, 16, 10)); sun.target.position.copy(this.ctr);
    const sc = sun.shadow.camera, ex = rad * 1.3; sc.left = -ex; sc.right = ex; sc.top = ex; sc.bottom = -ex; sc.near = .5; sc.far = 80; sc.updateProjectionMatrix();
    const H = innerHeight, x = rect.left, y = H - rect.bottom;
    renderer.setViewport(x, y, rect.width, rect.height); renderer.setScissor(x, y, rect.width, rect.height);
    renderer.render(scene, this.cam);
    this.mesh.visible = this.sel.visible = false;
  }
}

const tiles = $$('.t[data-p]').map((el) => new Tile(el));
function resize() { renderer.setSize(innerWidth, innerHeight, false); }
addEventListener('resize', resize); resize();
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (cv.width !== Math.round(innerWidth * renderer.getPixelRatio())) resize();
  renderer.setScissor(0, 0, innerWidth, innerHeight); renderer.clear();
  for (const t of tiles) {
    const r = t.el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight || r.width < 2) continue;
    t.draw(dt, r);
  }
});
