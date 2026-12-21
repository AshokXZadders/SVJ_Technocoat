/* SVJ Technocoat — the gold globe.
   The armillary sphere, still and large, built from thousands of tiles of the photographs on this site.
   From afar the tiles are toned gold; the left third is a pencil sketch of the same rings.
   Tap a spot to fly in and see the real photos; step back to return. */
import * as THREE from 'three';
const sec = document.getElementById('gg');
if (sec) start();
async function start() {
await new Promise(res => { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); res(); } }, { rootMargin: '120% 0px' }); io.observe(sec); });
const cv = sec.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, 1, .01, 50);
const narrow = () => sec.clientWidth < 760;

/* image sheets: every site photo, and the same photo as a line drawing */
const COLS = 16, ROWS = 7, NIMG = 111;
const loader = new THREE.TextureLoader();
const load = u => new Promise(r => loader.load(u, t => { t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; r(t); }));
const [texP, texS] = await Promise.all([load('assets/globe/photos.jpg'), load('assets/globe/sketch.jpg')]);
texP.colorSpace = THREE.SRGBColorSpace;

/* ---------- geometry: the same armillary sphere as the site, built from square photo tiles ---------- */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TILT = 23.4 * Math.PI / 180, AXIS = V(Math.sin(TILT), Math.cos(TILT), 0).normalize();
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const basis = A => { const a = A.clone().normalize(); const t = Math.abs(a.y) < .9 ? V(0, 1, 0) : V(1, 0, 0); const u = new THREE.Vector3().crossVectors(t, a).normalize(); const v = new THREE.Vector3().crossVectors(a, u).normalize(); return [a, u, v]; };
const inst = [];
const rims = [];   // pencil outlines for the sketch side: {C, A, R, off, mode} circles and [P0,P1] lines
const H = .027;                                   // tile size
const tile = () => (rnd() * NIMG) | 0;
function circle({ C, A, R, h = H, off = 0, mode = 'cyl', b = 1 }) {
  const [a, u, v] = basis(A); const n = Math.max(6, Math.floor(2 * Math.PI * R / (h * 1.06))); const dt = 2 * Math.PI / n; const t0 = rnd() * 6.28;
  for (let k = 0; k < n; k++) {
    const t = t0 + k * dt, ct = Math.cos(t), st = Math.sin(t);
    const radial = u.clone().multiplyScalar(ct).addScaledVector(v, st), tang = u.clone().multiplyScalar(-st).addScaledVector(v, ct);
    const p = C.clone().addScaledVector(radial, R).addScaledVector(a, off);
    const up = mode === 'cyl' ? a.clone() : radial.clone();
    inst.push({ p, ax: tang.multiplyScalar(h), ay: up.multiplyScalar(h), c: tile(), b });
  }
}
function band({ C, A, R, hw, mode = 'cyl', b = 1, th = .02 }) {
  const rows = Math.max(1, Math.round(2 * hw / (H * 1.06))), a = A.clone().normalize();
  for (const e of [-hw, hw]) rims.push(mode === 'cyl' ? { C, A, R, off: e, mode } : { C, A, R: R + e, off: 0, mode });
  for (const face of [0, 1]) for (let i = 0; i < rows; i++) {
    const s = rows === 1 ? 0 : -hw + H / 2 + i * (2 * hw - H) / (rows - 1);
    if (mode === 'cyl') circle({ C, A, R: R - face * th, off: s, b: b * (face ? .62 : 1) });
    else circle({ C: C.clone().addScaledVector(a, face ? th : 0), A, R: R + s, mode: 'flat', b: b * (face ? .62 : 1) });
  }
}
function rod({ P0, P1, r, b = 1 }) {        // a pipe: tiles wrapped round it
  const dir = P1.clone().sub(P0), len = dir.length(); dir.normalize(); const [, u, v] = basis(dir);
  for (const k of [0, 1, 2, 3]) { const th = k * Math.PI / 2, o = u.clone().multiplyScalar(Math.cos(th) * r).addScaledVector(v, Math.sin(th) * r); rims.push({ line: [P0.clone().add(o), P1.clone().add(o)] }); }
  const around = Math.max(4, Math.round(2 * Math.PI * r / (H * 1.06)));
  for (let i = 0; i < around; i++) {
    const th = i / around * Math.PI * 2, rad = u.clone().multiplyScalar(Math.cos(th)).addScaledVector(v, Math.sin(th));
    const tang = u.clone().multiplyScalar(-Math.sin(th)).addScaledVector(v, Math.cos(th));
    const hh = 2 * Math.PI * r / around;
    for (let s = 0; s + H <= len; s += H * 1.06) inst.push({ p: P0.clone().addScaledVector(dir, s + H / 2).addScaledVector(rad, r), ax: tang.clone().multiplyScalar(hh), ay: dir.clone().multiplyScalar(H), c: tile(), b });
  }
}
function ball({ C, A, r, b = 1 }) {
  const [a] = basis(A);
  for (let lat = -60; lat <= 60; lat += 30) { const la = lat * Math.PI / 180; rims.push({ C: C.clone().addScaledVector(a, r * Math.sin(la)), A, R: r * Math.cos(la), off: 0, mode: 'cyl' }); }
  for (let m = 0; m < 3; m++) { const [, uu, vv] = basis(A); const th = m / 3 * Math.PI; rims.push({ C, A: uu.clone().multiplyScalar(Math.cos(th)).addScaledVector(vv, Math.sin(th)), R: r, off: 0, mode: 'cyl' }); }
  for (let lat = -84; lat <= 84; lat += H / r * 57.3 * 1.06) {
    const la = lat * Math.PI / 180, R = r * Math.cos(la); if (R < H) continue;
    const before = inst.length;
    circle({ C: C.clone().addScaledVector(a, r * Math.sin(la)), A, R, b });
    for (let i = before; i < inst.length; i++) { const q = inst[i], radial = q.p.clone().sub(C).sub(a.clone().multiplyScalar(r * Math.sin(la))).normalize(); q.ay = a.clone().multiplyScalar(Math.cos(la)).addScaledVector(radial, -Math.sin(la)).multiplyScalar(H); }
  }
}
const O = V(0, 0, 0);
band({ C: O, A: V(0, 0, 1), R: 1.30, hw: .05, mode: 'flat' });                       // outer meridian
band({ C: V(0, -.12, 0), A: V(0, 1, 0), R: 1.18, hw: .065, mode: 'flat', b: .95 });   // horizon
rod({ P0: V(0, -1.75, 0), P1: V(0, -1.30, 0), r: .034 });                               // stand
band({ C: V(0, -1.76, 0), A: V(0, 1, 0), R: .28, hw: .17, mode: 'flat', b: .85 });     // base
band({ C: O, A: AXIS, R: .92, hw: .03 });                                               // equator
for (const s of [-1, 1]) {
  const la = 23.4 * Math.PI / 180 * s, l2 = 66.5 * Math.PI / 180 * s;
  band({ C: AXIS.clone().multiplyScalar(.92 * Math.sin(la)), A: AXIS, R: .92 * Math.cos(la), hw: .02, b: .92 });
  band({ C: AXIS.clone().multiplyScalar(.92 * Math.sin(l2)), A: AXIS, R: .92 * Math.cos(l2), hw: .012, b: .92 });
}
const [, u0, v0] = basis(AXIS);
for (let i = 0; i < 3; i++) { const th = i / 3 * Math.PI; band({ C: O, A: u0.clone().multiplyScalar(Math.cos(th)).addScaledVector(v0, Math.sin(th)), R: .935, hw: .022, b: .95 }); }
const ecl = AXIS.clone().applyAxisAngle(V(0, 0, 1), -TILT * 1.1).applyAxisAngle(V(0, 1, 0), .4).normalize();
band({ C: O, A: ecl, R: .99, hw: .085, b: 1.1 });                                       // the wide ruler band
rod({ P0: AXIS.clone().multiplyScalar(-1.30), P1: AXIS.clone().multiplyScalar(1.30), r: .03 });   // axis
ball({ C: O, A: AXIS, r: .3, b: 1.05 });                                                // the globe

/* left third is a sketch; a ragged, scattered edge where drawing turns into gold */
const EDGE = p => -.5 + .14 * Math.sin(p.y * 4.2 + .8);
const n = inst.length;
const quad = new THREE.PlaneGeometry(.92, .92);                                           // a hairline gap between tiles
const geo = new THREE.InstancedBufferGeometry(); geo.index = quad.index; geo.attributes.position = quad.attributes.position; geo.attributes.uv = quad.attributes.uv; geo.instanceCount = n;
const aP = new Float32Array(n * 3), aX = new Float32Array(n * 3), aY = new Float32Array(n * 3), aC = new Float32Array(n), aS = new Float32Array(n), aB = new Float32Array(n);
inst.forEach((q, i) => {
  q.p.toArray(aP, i * 3); q.ax.toArray(aX, i * 3); q.ay.toArray(aY, i * 3); aC[i] = q.c; aB[i] = q.b;
  const edge = EDGE(q.p) + (rnd() - .5) * .34;                                          // wavy, scattered boundary
  aS[i] = Math.min(1, Math.max(0, (edge - q.p.x) / .12 + .5));
});
for (const [k, a, s] of [['iP', aP, 3], ['iX', aX, 3], ['iY', aY, 3], ['iC', aC, 1], ['iS', aS, 1], ['iB', aB, 1]]) geo.setAttribute(k, new THREE.InstancedBufferAttribute(a, s));

const mat = new THREE.ShaderMaterial({
  uniforms: { tP: { value: texP }, tS: { value: texS }, uGold: { value: .9 }, uNear: { value: 0 }, uCam: { value: new THREE.Vector3() }, uGrid: { value: new THREE.Vector2(COLS, ROWS) } },
  side: THREE.DoubleSide,
  vertexShader: `
    attribute vec3 iP, iX, iY; attribute float iC, iS, iB;
    uniform vec3 uCam; uniform vec2 uGrid;
    varying vec2 vUv; varying float vS, vB, vFace;
    void main(){
      vec3 p = iP + iX * position.x + iY * position.y;
      vec3 nrm = normalize(cross(iX, iY));
      vec3 V = normalize(uCam - p);
      vec3 L = normalize(vec3(.5,.7,.6));
      vFace = abs(dot(nrm, V));
      vB = iB * (.42 + .58 * abs(dot(nrm, L))) * (.55 + .45 * vFace);
      float col = mod(iC, uGrid.x), row = floor(iC / uGrid.x);
      vUv = (vec2(col, uGrid.y - 1. - row) + uv) / uGrid;
      vS = iS;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
    }`,
  fragmentShader: `
    uniform sampler2D tP, tS; uniform float uGold, uNear;
    varying vec2 vUv; varying float vS, vB, vFace;
    void main(){
      vec3 ph = texture2D(tP, vUv).rgb;
      float lum = dot(ph, vec3(.3,.59,.11));
      float l2 = smoothstep(.04,.96,lum);
      vec3 gold = l2 < .55 ? mix(vec3(.22,.13,.02), vec3(.86,.62,.16), l2 / .55) : mix(vec3(.86,.62,.16), vec3(1.,.92,.64), (l2 - .55) / .45);   // the photo, read as polished gold
      vec3 col = mix(ph, gold, uGold) * vB;
      col += vec3(1.,.86,.6) * pow(vFace, 18.) * .22 * uGold;                              // a glint where tiles face you
      float ln = texture2D(tS, vUv).r;
      vec3 sk = vec3(.94,.91,.86) * ln * (.65 + .35 * vFace) * mix(0., 1., uNear);
      if (vS > .5 && (ln < .22 || uNear < .02)) discard;                                                     // sketch side: only the drawn lines
      col = mix(col, sk, smoothstep(.0, 1., vS));
      gl_FragColor = vec4(col, 1.);
      #include <colorspace_fragment>
    }`
});
const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false;
const rig = new THREE.Group(); rig.add(mesh); scene.add(rig);

/* pencil outlines on the sketch side: every rim drawn twice, slightly off, like a hand sketch */
const LP = [], LA = [];
const wob = () => (rnd() - .5) * .006;
function seg(a, b) { const ea = Math.min(1, Math.max(0, (EDGE(a) - a.x) / .22 + .5)), eb = Math.min(1, Math.max(0, (EDGE(b) - b.x) / .22 + .5)); if (ea < .02 && eb < .02) return; LP.push(a.x, a.y, a.z, b.x, b.y, b.z); LA.push(ea, eb); }
for (const r of rims) for (let pass = 0; pass < 2; pass++) {
  const j = V(wob(), wob(), wob());
  if (r.line) { seg(r.line[0].clone().add(j), r.line[1].clone().add(j)); continue; }
  const [a, u, v] = basis(r.A), N = 180, t0 = rnd() * 6.28, span = 6.28 * (pass ? .96 : 1.0), RR = r.R * (1 + (rnd() - .5) * .006);
  let prev = null;
  for (let k = 0; k <= N; k++) {
    const t = t0 + span * k / N, p = r.C.clone().addScaledVector(u, Math.cos(t) * RR).addScaledVector(v, Math.sin(t) * RR).addScaledVector(a, r.off).add(j);
    if (prev) seg(prev, p); prev = p;
  }
}
const lgeo = new THREE.BufferGeometry();
lgeo.setAttribute('position', new THREE.Float32BufferAttribute(LP, 3)); lgeo.setAttribute('aA', new THREE.Float32BufferAttribute(LA, 1));
const lmat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
  uniforms: { uO: { value: .85 } },
  vertexShader: `attribute float aA; varying float vA; void main(){ vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `uniform float uO; varying float vA; void main(){ gl_FragColor = vec4(.94,.91,.86, vA * uO); }` });
rig.add(new THREE.LineSegments(lgeo, lmat));

/* ---------- camera: still from afar; tap to fly in close, tap again to step back ---------- */
const FAR = () => narrow() ? 4.9 : 2.7;
const home = { target: V(.42, .12, 0), dist: FAR() };
let cur = { target: home.target.clone(), dist: home.dist }, goal = { target: home.target.clone(), dist: home.dist }, near = false;
let ptr = { x: 0, y: 0 }, drag = null, yaw = -.5, pitch = -.2, yawG = -.5, pitchG = -.2;
function size() {
  const w = sec.clientWidth, h = sec.clientHeight, X = cv.clientHeight - h;      // X: how far the canvas rises above the card
  renderer.setSize(w, h + X, false); camera.aspect = w / h;
  const drop = h * (+(narrow() ? sec.dataset.dropM : sec.dataset.drop) || 0);   // hero: same globe, moved down so its arch shows
  camera.clearViewOffset(); if (!narrow()) camera.setViewOffset(w, h, -w * .2, -X - drop, w, h + X); else camera.setViewOffset(w, h, -w * .2, -h * .24 - X - drop, w, h + X);
  camera.updateProjectionMatrix(); if (!near) goal.dist = cur.dist = FAR();
}
size(); new ResizeObserver(size).observe(sec);
const ray = new THREE.Raycaster(), sph = new THREE.Sphere(O, 1.0);
function pick(cx, cy) {
  const r = cv.getBoundingClientRect(); const ndc = new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const inv = new THREE.Matrix4().copy(rig.matrixWorld).invert(); const o = ray.ray.origin.clone().applyMatrix4(inv), d = ray.ray.direction.clone().transformDirection(inv);
  // nearest tile along the ray (the shapes are thin, so test every tile's distance to the ray)
  let best = null, bd = 1e9; const tmp = new THREE.Vector3();
  for (let i = 0; i < n; i++) { tmp.set(aP[i * 3], aP[i * 3 + 1], aP[i * 3 + 2]).sub(o); const t = tmp.dot(d); if (t < 0) continue; const dist2 = tmp.lengthSq() - t * t; if (dist2 < .0016 && t < bd) { bd = t; best = i; } }
  return best === null ? null : V(aP[best * 3], aP[best * 3 + 1], aP[best * 3 + 2]).applyMatrix4(rig.matrixWorld);
}
sec.addEventListener('pointerdown', e => { if (e.target.closest('.gg-back')) return; drag = { x: e.clientX, y: e.clientY, yaw, pitch, moved: false }; });
sec.addEventListener('pointermove', e => {
  const rr = cv.getBoundingClientRect(); ptr.x = (e.clientX - rr.left) / rr.width - .5; ptr.y = (e.clientY - rr.top) / rr.height - .5;
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 6) drag.moved = true;

});
sec.addEventListener('pointerup', e => {
  if (e.target.closest('.gg-back')) return;
  const moved = drag && drag.moved; drag = null; if (moved) return;
  if (near) return stepBack();
  const hit = pick(e.clientX, e.clientY); if (!hit) return;
  goal.target = hit; goal.dist = narrow() ? .11 : .09; near = true; sec.classList.add('near-on'); sec.classList.add('near');
});
function stepBack() { goal.target = home.target.clone(); goal.dist = FAR(); near = false; sec.classList.remove('near-on'); sec.classList.remove('near'); }
sec.querySelector('.gg-back').addEventListener('click', stepBack);
addEventListener('keydown', e => { if (e.key === 'Escape' && near) stepBack(); });
let visible = true; new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) requestAnimationFrame(frame); }).observe(cv);

const clock = new THREE.Clock();
const RING = 1.35, _p = new THREE.Vector3(), _q = new THREE.Vector3();
function arc(t) {                 // a point on the outer ring's outer edge, in canvas pixels, with its outward direction
  _p.set(Math.cos(t) * RING, Math.sin(t) * RING, 0); _q.copy(_p).multiplyScalar(1.08);
  _p.project(camera); _q.project(camera);
  const W = cv.clientWidth, Hh = cv.clientHeight;
  const x = (_p.x * .5 + .5) * W, y = (-_p.y * .5 + .5) * Hh, x2 = (_q.x * .5 + .5) * W, y2 = (-_q.y * .5 + .5) * Hh;
  const L = Math.hypot(x2 - x, y2 - y) || 1;
  return { x, y, nx: (x2 - x) / L, ny: (y2 - y) / L, front: _p.z < 1 };
}
window.SVJ_GLOBE_ARC = arc;
function frame() {
  const dt = Math.min(.05, clock.getDelta()), k = 1 - Math.pow(.02, dt * 1.6);
  cur.target.lerp(goal.target, k); cur.dist += (goal.dist - cur.dist) * k;
  yaw += (yawG - yaw) * k; pitch += (pitchG - pitch) * k;
  rig.rotation.set(0, 0, 0);
  const py = near ? 0 : ptr.x * .035, pp = near ? 0 : ptr.y * .02;      // the faintest parallax; the globe itself stays still
  const dir = V(Math.sin(yaw + py) * Math.cos(pitch + pp), Math.sin(pitch + pp), Math.cos(yaw + py) * Math.cos(pitch + pp));
  camera.position.copy(cur.target).addScaledVector(dir, cur.dist); camera.lookAt(cur.target);
  mat.uniforms.uCam.value.copy(camera.position);
  mat.uniforms.uGold.value = .8 * THREE.MathUtils.smoothstep(cur.dist, .3, 3.2);           // gold from afar, true colours up close
  mat.uniforms.uNear.value = 1 - THREE.MathUtils.smoothstep(cur.dist, .3, 1.6);
  lmat.uniforms.uO.value = .9 * THREE.MathUtils.smoothstep(cur.dist, .2, 1.0);
  renderer.render(scene, camera);
  if (window.SVJ_FAN) window.SVJ_FAN(arc, dt);
  if (visible) requestAnimationFrame(frame);
}
}
