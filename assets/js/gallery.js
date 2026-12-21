/* SVJ Technocoat — the finish gallery.
   A dark room drawn in gold lines. One ribbon of installed-work photos runs across the ceiling,
   down the back wall and out along the floor; scrolling the page moves the ribbon, and each photo
   rests on the back wall for a moment in full colour (the rest are toned gold). */
import * as THREE from 'three';
const sec = document.getElementById('gallery');
if (sec) start();
async function start() {
await new Promise(res => { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); res(); } }, { rootMargin: '100% 0px' }); io.observe(sec); });
const stick = sec.querySelector('.gal-stick'), cv = sec.querySelector('canvas');
const N = 10;
const H = 3, D = 7.5, CH = 2.25, CW = CH * .75, STEP = CH + .6, zB = -D, WALL_MID = D + H / 2, LOOP = N * STEP;

const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x0d0b09, 1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(50, 1, .05, 60);

function roomLines(W) {
  const g = new THREE.Group(), m = new THREE.LineBasicMaterial({ color: 0xb8913f, transparent: true, opacity: .55 });
  const mf = new THREE.LineBasicMaterial({ color: 0xb8913f, transparent: true, opacity: .14 });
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
  x.strokeStyle = '#d6b46a'; x.lineWidth = 3; x.strokeRect(6, 6, 244, 500); x.lineWidth = 2;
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
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ map: jt, transparent: true, opacity: .55, depthWrite: false });
  for (const sx of [-1, 1]) for (const z of [zB + 1.6, zB + 4.4]) {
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
  c=mix(c,vec3(.89,.76,.49),edge*.8);
  gl_FragColor=vec4(c*mix(.55,1.,uFocus),smoothstep(4.5,1.5,vDepth));
  #include <colorspace_fragment>
}`;
const loader = new THREE.TextureLoader(), geo = new THREE.PlaneGeometry(CW, CH, 8, 120), cards = [];
for (let i = 0; i < N; i++) {
  const tex = loader.load(`assets/gallery/${String(i).padStart(2, '0')}.webp`); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, transparent: true, side: THREE.DoubleSide,
    uniforms: { uMap: { value: tex }, uS: { value: 0 }, uH: { value: H }, uD: { value: D }, uZB: { value: zB }, uR: { value: .18 }, uFocus: { value: 0 } } });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; scene.add(m); cards.push(m);
}

let room, jali;
function layout() {
  const w = stick.clientWidth, h = stick.clientHeight, asp = w / h;
  renderer.setSize(w, h, false); cam.aspect = asp;
  const W = asp < .8 ? 2.7 : Math.min(6.2, Math.max(4.2, H * asp * .92));
  const frac = asp < .8 ? .36 : .6;
  const dist = (H / frac) / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
  cam.position.set(0, 0, zB + dist); cam.lookAt(0, 0, zB); cam.updateProjectionMatrix();
  if (room) scene.remove(room); if (jali) scene.remove(jali);
  room = roomLines(W); jali = jaliPanels(W); scene.add(room, jali);
}
layout(); new ResizeObserver(layout).observe(stick);

/* page scroll → ribbon; each photo dwells on the wall (eased steps) */
const span = () => Math.max(1, sec.offsetHeight - stick.offsetHeight);
const progress = () => Math.min(1, Math.max(0, -sec.getBoundingClientRect().top / span()));
const dwell = r => { const k = Math.floor(r), f = Math.min(1, Math.max(0, (r - k - .25) / .5)); return k + f * f * (3 - 2 * f); };   // half of each step rests on the wall
const goTo = i => { const top = sec.getBoundingClientRect().top + scrollY; scrollTo({ top: top + span() * Math.min(N - 1, Math.max(0, i)) / (N - 1), behavior: 'smooth' }); };
sec.querySelector('.gal-next')?.addEventListener('click', () => goTo(Math.round(progress() * (N - 1)) + 1));
sec.querySelector('.gal-prev')?.addEventListener('click', () => goTo(Math.round(progress() * (N - 1)) - 1));

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let pos = dwell(progress() * (N - 1)) * STEP, running = false, t0 = 0;
function frame(now) {
  if (!running) return;
  const dt = Math.min(.05, (now - t0) / 1000 || .016); t0 = now;
  const target = dwell(progress() * (N - 1)) * STEP;
  pos += (target - pos) * Math.min(1, dt * (reduce ? 30 : 7));
  for (let i = 0; i < N; i++) {
    let s = WALL_MID + (i * STEP - pos);
    s = ((s - WALL_MID + LOOP / 2) % LOOP + LOOP) % LOOP - LOOP / 2 + WALL_MID;
    const u = cards[i].material.uniforms; u.uS.value = s;
    u.uFocus.value = 1 - Math.min(1, Math.max(0, (Math.abs(s - WALL_MID) - .25) / 1.1));
  }
  if (!reduce) { cam.position.x = Math.sin(now / 4200) * .06; cam.lookAt(0, 0, zB); }
  renderer.render(scene, cam);
  requestAnimationFrame(frame);
}
new IntersectionObserver(es => { const on = es.some(e => e.isIntersecting); if (on && !running) { running = true; requestAnimationFrame(t => { t0 = t; frame(t); }); } else if (!on) running = false; }).observe(sec);
}
