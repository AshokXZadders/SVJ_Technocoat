/* SVJ Technocoat — the opening's finish gallery (replaces the old photo slider).
   A dark room drawn in gold lines. One ribbon of installed-work photos runs across the ceiling, down the
   back wall and out along the floor; every few seconds the next photo comes to rest on the back wall in
   full colour (the rest are toned gold). Drag or swipe to move it yourself; a click moves on one photo. */
import * as THREE from 'three';
const sec = document.getElementById('lead');
const box = sec && sec.querySelector('.lead-room');
if (box) start();
async function start() {
const cv = box.querySelector('canvas'), grid = sec.querySelector('.lead-grid'), copy = sec.querySelector('.lead-copy'), at = sec.querySelector('.lead-at');
const N = 10;
const H = 3, D = 7.5, CH = 2.25, CW = CH * .75, STEP = CH + .6, zB = -D, WALL_MID = D + H / 2, LOOP = N * STEP;

/* no 3D on this device: keep the still photo from the page, larger */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { sec.classList.add('nogl'); return; }
cv.addEventListener('webglcontextlost', () => { sec.classList.remove('gl'); sec.classList.add('nogl'); });
const still = box.querySelector('.lead-still'); let photoReady = false, shown = false;
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0xefe9df, 1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(50, 1, .05, 60);

function roomLines(W) {
  const g = new THREE.Group(), m = new THREE.LineBasicMaterial({ color: 0x9a7530, transparent: true, opacity: .7 });
  const mf = new THREE.LineBasicMaterial({ color: 0x9a7530, transparent: true, opacity: .2 });
  const zf = 6, hw = W / 2, hh = H / 2, P = (...a) => new THREE.Vector3(...a);
  const seg = (pts, mat) => g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
  seg([P(-hw, hh, zB), P(hw, hh, zB), P(hw, -hh, zB), P(-hw, -hh, zB), P(-hw, hh, zB)], m);
  for (const [x, y] of [[-hw, hh], [hw, hh], [hw, -hh], [-hw, -hh]]) seg([P(x, y, zB), P(x, y, zf)], m);
  for (let z = zB + 1.5; z < zf; z += 1.5) seg([P(-hw, hh, z), P(hw, hh, z), P(hw, -hh, z), P(-hw, -hh, z), P(-hw, hh, z)], mf);
  const lx = CW / 2 + .12;
  for (const x of [-lx, lx]) seg([P(x, hh, zf), P(x, hh, zB), P(x, -hh, zB), P(x, -hh, zf)], mf);
  return g;
}
function jaliTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d');
  x.strokeStyle = '#9a7530'; x.lineWidth = 3; x.strokeRect(6, 6, 244, 500); x.lineWidth = 2;
  const s = 40;
  for (let j = 0; j < 12; j++) for (let i = 0; i < 6; i++) {
    const cx = 28 + i * s, cy = 36 + j * s; x.beginPath();
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; x.moveTo(cx, cy); x.quadraticCurveTo(cx + Math.cos(a + .8) * s * .42, cy + Math.sin(a + .8) * s * .42, cx + Math.cos(a) * s * .5, cy + Math.sin(a) * s * .5); x.quadraticCurveTo(cx + Math.cos(a - .8) * s * .42, cy + Math.sin(a - .8) * s * .42, cx, cy); }
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const jt = jaliTex();
function jaliPanels(W) {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ map: jt, transparent: true, opacity: .7, depthWrite: false });
  for (const sx of [-1, 1]) for (const z of [zB + 1.6]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(.62, 1.24), mat);
    p.position.set(sx * W / 2, -.1, z); p.rotation.y = -sx * Math.PI / 2; g.add(p);
  }
  return g;
}

/* the ribbon: each card bends along ceiling → wall → floor in the vertex shader */
const vs = `
uniform float uS; uniform float uH; uniform float uD; uniform float uZB; uniform float uR;
varying vec2 vUv; varying float vDepth;
vec3 path(float s, float x){
  float a1=uD-uR, a2=a1+1.5707963*uR, b1=a2+(uH-2.*uR), b2=b1+1.5707963*uR, hh=uH*.5;
  if(s<a1) return vec3(x, hh, -s);
  if(s<a2){ float t=(s-a1)/uR; return vec3(x, hh-uR+cos(t)*uR, uZB+uR-sin(t)*uR); }
  if(s<b1) return vec3(x, hh-uR-(s-a2), uZB);
  if(s<b2){ float t=(s-b1)/uR; return vec3(x, -hh+uR-sin(t)*uR, uZB+uR-cos(t)*uR); }
  return vec3(x, -hh, uZB+uR+(s-b2));
}
void main(){ vUv=uv; vec3 p=path(uS-position.y, position.x); vDepth=p.z; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
const fs = `
uniform sampler2D uMap; uniform float uFocus; varying vec2 vUv; varying float vDepth;
void main(){
  vec3 c=texture2D(uMap,vUv).rgb;
  float l=dot(c,vec3(.299,.587,.114));
  c=mix(mix(vec3(.10,.07,.03),vec3(.95,.78,.45),l),c,uFocus);
  vec2 e=min(vUv,1.-vUv); float edge=1.-smoothstep(0.,.006,min(e.x,e.y*.75));
  c=mix(c,vec3(.6,.46,.19),edge*.8);
  gl_FragColor=vec4(c*mix(.8,1.,uFocus),smoothstep(4.5,1.5,vDepth));
  #include <colorspace_fragment>
}`;
const loader = new THREE.TextureLoader(), geo = new THREE.PlaneGeometry(CW, CH, 8, 120), cards = [];
for (let i = 0; i < N; i++) {
  const tex = loader.load(`assets/gallery/${String(i).padStart(2, '0')}.webp`, () => { if (!i) photoReady = true; }); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, transparent: true, side: THREE.DoubleSide,
    uniforms: { uMap: { value: tex }, uS: { value: 0 }, uH: { value: H }, uD: { value: D }, uZB: { value: zB }, uR: { value: .18 }, uFocus: { value: 0 } } });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; scene.add(m); cards.push(m);
}

let room, jali;
const narrow = () => innerWidth <= 760;
function layout() {
  if (!narrow()) box.style.height = Math.max(420, at.offsetTop - 10) + 'px'; else box.style.height = '';
  const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); cam.aspect = w / h;
  let cx = w / 2, cy = h / 2, colW = w * .8;
  if (!narrow()) {
    const g = grid.getBoundingClientRect(), b = box.getBoundingClientRect(), c = copy.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(grid).columnGap) || 60;
    colW = (g.width - gap) * .75 / 2;
    cx = g.right - colW / 2 - b.left;
    cy = (c.top + c.bottom) / 2 - b.top;
  }
  if (still) { still.style.left = cx + 'px'; still.style.top = cy + 'px'; }   // the still sits exactly where the first photo hangs
  const frac = narrow() ? .5 : .5;   // back wall height as a share of the canvas
  const dist = (H / frac) / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
  const unit = H / (frac * h);                                          // world units per pixel at the back wall
  const W = Math.max(CW + .7, Math.min(6.2, (narrow() ? w * .78 : colW * .88) * unit));
  cam.position.set(0, 0, zB + dist); cam.lookAt(0, 0, zB);
  cam.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h);
  cam.updateProjectionMatrix();
  if (room) scene.remove(room); if (jali) scene.remove(jali);
  room = roomLines(W); jali = jaliPanels(W); scene.add(room, jali);
}
layout(); new ResizeObserver(layout).observe(sec); addEventListener('load', layout);

/* auto-advance, drag / swipe, click for next */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, HOLD = 4200;
let pos = 0, target = 0, dragging = false, moved = 0, lastX = 0, lastY = 0, lastMove = performance.now();
box.addEventListener('pointerdown', e => { dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY; box.classList.add('drag'); });
addEventListener('pointermove', e => { if (!dragging) return; const d = (lastY - e.clientY) + (lastX - e.clientX) * .6; moved += Math.abs(d); target += d * .012; lastX = e.clientX; lastY = e.clientY; lastMove = performance.now(); });
addEventListener('pointerup', () => { if (!dragging) return; dragging = false; box.classList.remove('drag'); target = (Math.round(target / STEP) + (moved < 6 ? 1 : 0)) * STEP; lastMove = performance.now(); });
addEventListener('pointercancel', () => { dragging = false; box.classList.remove('drag'); target = Math.round(target / STEP) * STEP; });
let running = false, t0 = 0;
function frame(now) {
  if (!running) return;
  const dt = Math.min(.05, (now - t0) / 1000 || .016); t0 = now;
  if (!reduce && !dragging && now - lastMove > HOLD && !document.hidden) { target = (Math.round(target / STEP) + 1) * STEP; lastMove = now; }
  pos += (target - pos) * Math.min(1, dt * (dragging ? 14 : reduce ? 30 : 3.2));
  for (let i = 0; i < N; i++) {
    let s = WALL_MID + (i * STEP - pos);
    s = ((s - WALL_MID + LOOP / 2) % LOOP + LOOP) % LOOP - LOOP / 2 + WALL_MID;
    const u = cards[i].material.uniforms; u.uS.value = s;
    u.uFocus.value = 1 - Math.min(1, Math.max(0, (Math.abs(s - WALL_MID) - .25) / 1.1));
  }
  if (!reduce) { cam.position.x = Math.sin(now / 4200) * .06; cam.lookAt(0, 0, zB); }
  renderer.render(scene, cam);
  if (photoReady && !shown) { shown = true; requestAnimationFrame(() => sec.classList.add('gl')); }
  requestAnimationFrame(frame);
}
new IntersectionObserver(es => { const on = es.some(e => e.isIntersecting); if (on && !running) { running = true; requestAnimationFrame(t => { t0 = t; frame(t); }); } else if (!on) running = false; }).observe(sec);
}
