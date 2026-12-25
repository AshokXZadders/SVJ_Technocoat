/* SVJ Technocoat — the opening's photo wall.
   Equal-sized project photos hang in mirrored columns on one smooth concave curve, and the wall glides
   slowly up and down along it. The middle columns start below the headline; scrolling lifts the headline
   away and brings them up along the bend until the photos fill the screen. */
import * as THREE from 'three';
const sec = document.getElementById('lead'), box = sec && sec.querySelector('.wall-view');
if (box) start();
function start() {
const cv = box.querySelector('canvas'), copy = sec.querySelector('.lead-copy'), track = sec.querySelector('.wall-track');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { sec.classList.add('nogl'); return; }   // no 3D on this device: the still picture stays
cv.addEventListener('webglcontextlost', () => { sec.classList.remove('gl'); sec.classList.add('nogl'); });
renderer.setClearColor(0xefe9df, 1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .05, 80);

/* one unit = one photo width; photos are 3:4 with an even gap */
const TW = 1, TH = 4 / 3, GAP = .045, PX = TW + GAP, PY = TH + GAP, ROWS = 9, RISE = 5.2, GLIDE = 2.4, SPAN = ROWS * PY;
const COLS = [['c', 0, 0], ['l1', -1, .5], ['r1', 1, .5], ['l2', -2, 0], ['r2', 2, 0], ['l3', -3, .5], ['r3', 3, .5], ['r1', -4, 0], ['l1', 4, 0], ['r2', -5, .5], ['l2', 5, .5]];
const shared = { uRd: { value: 3.1 }, uRu: { value: 4.4 }, uLight: { value: 1 } };
const vs = `
uniform float uRd; uniform float uRu; uniform vec3 uP; varying vec2 vUv; varying float vA;
void main(){ vUv=uv; float s=uP.y+position.y*${TH.toFixed(5)}, r=s<0.?uRd:uRu, a=clamp(s/r,-1.5,1.5); vA=a;
  vec3 p=vec3(uP.x+position.x, r*sin(a), r*(1.-cos(a))); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
const fs = `
uniform sampler2D uMap; uniform float uLight; varying vec2 vUv; varying float vA;
void main(){
  vec2 q=abs(vUv-.5)*vec2(1.,${TH.toFixed(5)}), b=vec2(.5,${(TH / 2).toFixed(5)})-.018; vec2 e=q-b; float d=length(max(e,0.))-.018;
  float w=fwidth(d); float al=1.-smoothstep(-w,w,d);
  gl_FragColor=vec4(texture2D(uMap,vUv).rgb*uLight*mix(1.,.82,smoothstep(.2,1.3,abs(vA))),al);
  #include <colorspace_fragment>
}`;
const loader = new THREE.TextureLoader(), geo = new THREE.PlaneGeometry(1, 1, 1, 24), texs = {}, cards = [], aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
let loaded = 0, shown = false;
for (const c of ['c', 'l1', 'r1', 'l2', 'r2', 'l3', 'r3']) for (let i = 0; i < 3; i++) { const t = texs[c + i] = loader.load(`assets/wall/${c}-${i}.webp`, () => loaded++, undefined, () => loaded++); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; }
for (const [c, x, off] of COLS) for (let r = 0; r < ROWS; r++) {
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...shared, uMap: { value: texs[c + (r + (Math.abs(x) > 3 ? 1 : 0)) % 3] }, uP: { value: new THREE.Vector3(x * PX, 0, 0) } } }));
  m.frustumCulled = false; m.userData = { y: (r + off) * PY, col: Math.abs(x), r }; scene.add(m); cards.push(m);
}

let W = 0, H = 0, clearCols = 0, s0 = 0, edge = 0;
const v = new THREE.Vector3();
const screenY = s => { const r = s < 0 ? shared.uRd.value : shared.uRu.value, a = s / r; v.set(0, r * Math.sin(a), r * (1 - Math.cos(a))).project(cam); return (1 - v.y) / 2 * H; };
function layout() {
  const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; W = w; H = h;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); cam.aspect = w / h;
  const across = w < 760 ? 2.5 : Math.min(9, Math.max(5.4, w / 172));      // photos seen across the middle of the wall
  cam.userData.d = Math.min(6.6, Math.max(3.2, across * PX / cam.aspect / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2))));
  cam.updateProjectionMatrix(); aim(0); cam.updateMatrixWorld();
  {
    const half = copy.offsetWidth / 2 + 10, pxPer = h / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * cam.userData.d);
    clearCols = Math.ceil((half / pxPer - PX / 2) / PX);
    const y = copy.offsetTop + copy.offsetHeight / 2 + 34; let lo = -4.4, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (screenY(m) > y) lo = m; else hi = m; } s0 = lo; edge = y;
  }
}
const aim = x => { cam.position.set(x * .5, .12, cam.userData.d); cam.lookAt(x * .12, -.02, 0); };
layout(); new ResizeObserver(layout).observe(box); document.fonts?.ready.then(layout); addEventListener('load', layout);

/* movement: a slow glide up, then down; scrolling and dragging push it too */
let move = 0, target = 0, lastS = scrollY, px = 0, cx = 0, drag = null, running = false, t0 = 0, clock = 0;
box.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; drag = e.clientY; box.classList.add('drag'); });
addEventListener('pointermove', e => { px = e.clientX / innerWidth - .5; if (drag !== null) { target += (drag - e.clientY) * .005; drag = e.clientY; } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { drag = null; box.classList.remove('drag'); });
function draw() {
  const span = track.offsetHeight - H, r = span > 40 ? Math.min(1, Math.max(0, -track.getBoundingClientRect().top / (span * .75))) : 0;
  const g = (1 - Math.cos(clock * Math.PI * 2 / 44)) / 2, middle = -.22 * g * (1 - r) + (g * GLIDE - GLIDE / 2) * r;   // 0 → 1 → 0 every 44 s
  /* the headline rides on the top edge of the photos, so the two never overlap */
  aim(0); cam.updateMatrixWorld(); const up = r ? Math.min(0, screenY(Math.min(3.6, s0 + r * RISE * PY)) - edge) : 0;
  copy.style.transform = `translate(-50%,calc(-50% + ${up.toFixed(1)}px))`; copy.style.opacity = Math.max(0, 1 - r * 1.3);
  copy.style.visibility = r > .7 ? 'hidden' : '';
  for (const m of cards) {
    const u = m.userData; let y;
    if (u.col <= clearCols) y = s0 - TH / 2 - u.r * PY + r * RISE * PY + middle;
    else y = (((u.y + g * GLIDE + move + SPAN / 2) % SPAN) + SPAN) % SPAN - SPAN / 2;
    m.visible = y < 6 && y > -5.6; m.material.uniforms.uP.value.y = y;
  }
  aim(cx); renderer.render(scene, cam);
}
function frame(now) {
  if (!running) return;
  const dt = Math.min(.05, (now - t0) / 1000 || .016); t0 = now; if (!reduce && drag === null) clock += dt;
  if (!reduce) { target += (scrollY - lastS) / innerHeight * 1.2; cx += (px - cx) * Math.min(1, dt * 2.5); }
  lastS = scrollY; move += (target - move) * Math.min(1, dt * 6);
  draw();
  if (!shown && loaded >= 21) { shown = true; requestAnimationFrame(() => sec.classList.add('gl')); }
  requestAnimationFrame(frame);
}
new IntersectionObserver(es => { const on = es[es.length - 1].isIntersecting; if (on && !running) { running = true; requestAnimationFrame(t => { t0 = t; lastS = scrollY; frame(t); }); } else if (!on) running = false; }).observe(track);
}
/* over the photos the menu bar gets a solid paper tint, so its text stays readable */
if (sec) { const pin = sec.querySelector('.wall-track'), tint = () => document.documentElement.classList.toggle('on-wall', pin.getBoundingClientRect().bottom > 60); tint(); addEventListener('scroll', tint, { passive: true }); }
