/* SVJ Technocoat — the opening: a hotel lobby modelled in Blender and rendered as a 190° panorama.
   It wraps round the visitor on the inside of a sphere. The view follows the cursor, can be dragged,
   drifts gently when idle, and steps closer as the page scrolls. */
import * as THREE from 'three';
const sec = document.getElementById('lead'), box = sec && sec.querySelector('.lobby-view');
if (box) start();
function start() {
const cv = box.querySelector('canvas'), copy = sec.querySelector('.lead-copy'), track = sec.querySelector('.lobby-track'), card = sec.querySelector('.lobby-card');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, deg = Math.PI / 180, LON = 95, LAT = 42;
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); }
catch (e) { sec.classList.add('nogl'); return; }   // no 3D on this device: the still picture stays
cv.addEventListener('webglcontextlost', () => { sec.classList.remove('gl'); sec.classList.add('nogl'); });
renderer.setClearColor(0x17120d, 1); renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .1, 50); cam.rotation.order = 'YXZ';
const NX = 96, NY = 48, pos = [], uv = [], idx = [];
for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
  const u = i / NX, v = j / NY, l = (u * 2 - 1) * LON * deg, p = (v * 2 - 1) * LAT * deg;
  pos.push(Math.sin(l) * Math.cos(p) * 10, Math.sin(p) * 10, -Math.cos(l) * Math.cos(p) * 10); uv.push(u, v);
}
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
let ready = false, shown = false;
const small = Math.min(innerWidth, innerHeight) < 700 || renderer.capabilities.maxTextureSize < 5120;
const tex = new THREE.TextureLoader().load(`assets/lobby/${small ? 'lobby-m' : 'lobby'}.webp`, () => { ready = true; });
tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
scene.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })));

let H = 0, vf = 60, hf = 100, home = 0, sweep = 5;
function layout() {
  const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; H = h;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); cam.aspect = w / h;
  vf = Math.min(73, 2 * Math.atan(Math.tan(50 * deg) / cam.aspect) / deg);     // about 100° across on wide screens
  hf = 2 * Math.atan(Math.tan(vf / 2 * deg) * cam.aspect) / deg;
  home = hf < 60 ? 27 : 0; sweep = hf < 60 ? 13 : 4;                           // on phones, look towards the staircase
}
layout(); new ResizeObserver(layout).observe(box);

let px = 0, py = 0, cx = 0, cy = 0, turn = 0, tturn = 0, drag = null, running = false, t0 = 0, clock = 0;
box.addEventListener('pointerdown', e => { drag = e.clientX; box.classList.add('drag'); });
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; }
  if (drag !== null) { tturn += (drag - e.clientX) / box.clientWidth * hf * .9; drag = e.clientX; }
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { drag = null; box.classList.remove('drag'); });
function draw() {
  const span = track.offsetHeight - H, r = span > 40 ? Math.min(1, Math.max(0, -track.getBoundingClientRect().top / span)) : 0, k = r * r * (3 - 2 * r);
  const f = vf * (1 - .3 * k), half = Math.atan(Math.tan(f / 2 * deg) * cam.aspect) / deg, lim = Math.max(0, LON - half - 1);
  tturn = Math.max(-lim - home, Math.min(lim - home, tturn));
  const yaw = Math.max(-lim, Math.min(lim, home + turn + cx * 12 + sweep * Math.sin(clock * .16)));
  cam.fov = f; cam.rotation.y = -yaw * deg; cam.rotation.x = (2 - cy * 3) * deg; cam.updateProjectionMatrix();
  sec.style.setProperty('--veil', (1 - Math.min(1, r * 1.8)).toFixed(3));
  copy.style.opacity = Math.max(0, 1 - r * 2.2); copy.style.visibility = r > .5 ? 'hidden' : '';
  copy.style.transform = `translate(-50%,calc(-50% - ${(r * 60).toFixed(1)}px))`;
  renderer.render(scene, cam);
}
function frame(now) {
  if (!running) return;
  const dt = Math.min(.05, (now - t0) / 1000 || .016); t0 = now;
  if (!reduce) { if (drag === null) clock += dt; const e = Math.min(1, dt * 2.4); cx += (px - cx) * e; cy += (py - cy) * e; }
  turn += (tturn - turn) * Math.min(1, dt * 7);
  draw();
  if (ready && !shown) { shown = true; requestAnimationFrame(() => requestAnimationFrame(() => sec.classList.add('gl'))); }
  requestAnimationFrame(frame);
}
new IntersectionObserver(es => { const on = es[es.length - 1].isIntersecting; if (on && !running) { running = true; requestAnimationFrame(t => { t0 = t; frame(t); }); } else if (!on) running = false; }).observe(track);
}
/* over the lobby the menu bar gets a dark tint, so its text stays readable */
if (sec) { const pin = sec.querySelector('.lobby-track'), tint = () => document.documentElement.classList.toggle('on-lobby', pin.getBoundingClientRect().bottom > 40); tint(); addEventListener('scroll', tint, { passive: true }); }
