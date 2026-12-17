/* SVJ Technocoat — an armillary sphere written in words.
   Thousands of tiny gold text strings stream across the screen, then fly into place ring by ring
   (meridian, horizon, cage, the graduated ruler band, axis, globe). The rings turn on their own axes,
   the camera dives in close enough to read the band, then pulls back to the finished sphere.
   three.js, one instanced draw call + bloom. */
import * as THREE from 'three';
import { EffectComposer } from './../vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from './../vendor/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './../vendor/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './../vendor/jsm/postprocessing/OutputPass.js';

const sec = document.getElementById('room');
const cv = sec && sec.querySelector('canvas');
if (cv) start();

async function start() {
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const seg = (p, a, b) => clamp((p - a) / (b - a)), ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const narrow = () => innerWidth < 760;
const SNAP = location.hash === '#snap';   // test hook: no scroll smoothing

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: 'high-performance' }); }
catch (e) { sec.classList.add('nogl'); return; }
renderer.setClearColor(new THREE.Color(.00028, .00023, .00019), 1);   // the composer encodes the clear colour twice; this lands at ≈ #0c0a08 on screen

/* ---------------- words → texture atlas ---------------- */
if (document.fonts) { try { await document.fonts.load('400 28px "JetBrains Mono"'); } catch (e) {} }
const FIN = ['gold', 'rose gold', 'champagne', 'black chrome', 'antique bronze', 'copper', 'gunmetal', 'rainbow'];
const ITEM = ['console', 'dining table', 'bar stool', 'jali screen', 'railing', 'cutlery', 'lift lobby', 'side table', 'mirror frame', 'chair', 'patti', 'signage'];
const LINES = [];
FIN.forEach((f, i) => ITEM.forEach((it, j) => { if ((i + j) % 2 === 0) LINES.push(`['${f}', '${it}'],`); }));
const SHORT = ['SVJ TECHNOCOAT', 'pvd gold', 'surat', 'since 2018', 'iso 9001:2015', 'stainless steel', 'laser cut', '0.1 mm', 'vacuum chamber',
  'anti-fingerprint', 'made in surat', 'colour that stays', 'rose gold', 'champagne', 'black chrome', 'antique bronze', 'gunmetal', 'rainbow', 'copper', 'gold'];
const STR = [...SHORT, ...LINES];                    // word cells
const BIG = ['PVD COATING', 'FABRICATION', 'LASER CUTTING', 'GOLD', 'TUBE BENDING', 'ROSE GOLD', 'WELDING', 'BLACK CHROME', 'POLISHING', 'CHAMPAGNE',
  'STEEL FURNITURE', 'COPPER', 'JALI SCREENS', 'ANTIQUE BRONZE', 'RAILINGS', 'GUNMETAL', 'SS FABRICATION', 'RAINBOW', 'ANTI-FINGERPRINT', 'CUTLERY', 'INTERIORS'];
// every word glows in the finish it names; everything else in gold. [r, g, b, rainbow]
const COL = { 'rose gold': [1, .62, .56, 0], 'antique bronze': [.78, .52, .3, 0], 'black chrome': [.4, .43, .5, 0], 'champagne': [1, .9, .74, 0],
  'gunmetal': [.62, .65, .7, 0], 'copper': [1, .52, .36, 0], 'rainbow': [1, 1, 1, 1], 'gold': [1, .78, .4, 0] };
const colOf = t => { t = t.toLowerCase(); for (const k of Object.keys(COL)) if (t.includes(k)) return COL[k]; return COL.gold; };
const AW = 2048, AH = 2048, CH = 40, FS = 26;
const atlas = document.createElement('canvas'); atlas.width = AW; atlas.height = AH;
const ax = atlas.getContext('2d'); ax.fillStyle = '#000'; ax.fillRect(0, 0, AW, AH);
ax.font = `400 ${FS}px "JetBrains Mono", ui-monospace, monospace`; ax.textBaseline = 'middle'; ax.fillStyle = '#fff';
const CELLS = [];   // {u0,v0,u1,v1,asp}
let row = 0, col = 0;
const cell = (txt, cw, big) => {
  if (col + cw > AW) { col = 0; row++; }
  const x = col, y = row * CH;
  ax.font = `${big ? 500 : 400} ${big ? FS + 4 : FS}px "JetBrains Mono", ui-monospace, monospace`;
  ax.fillText(txt, x + 4, y + CH / 2 + 1);
  const w = Math.min(cw - 8, ax.measureText(txt).width + 2);
  CELLS.push({ u0: (x + 3) / AW, v0: 1 - (y + CH) / AH, u1: (x + 4 + w) / AW, v1: 1 - y / AH, asp: (w + 1) / CH, col: colOf(txt) });
  col += cw; return CELLS.length - 1;
};
const wordIdx = STR.map(s => cell(s, 1024));
col = 0; row++;
const bigIdx = BIG.map(w => cell(w, 340, true));
col = 0; row++;
const tickIdx = cell("|''''|''''|''''|''''|''''|''''|", 512);
const atlasTex = new THREE.CanvasTexture(atlas); atlasTex.anisotropy = renderer.capabilities.getMaxAnisotropy(); atlasTex.generateMipmaps = true; atlasTex.minFilter = THREE.LinearMipmapLinearFilter;

/* ---------------- geometry: where every word goes ---------------- */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TILT = 23.4 * Math.PI / 180;
const AXIS = V(Math.sin(TILT), Math.cos(TILT), 0).normalize();   // polar axis of the cage
const inst = [];   // {p, ax, ay, c, g, d, b}
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const basis = A => { const a = A.clone().normalize(); const t = Math.abs(a.y) < .9 ? V(0, 1, 0) : V(1, 0, 0); const u = new THREE.Vector3().crossVectors(t, a).normalize(); const v = new THREE.Vector3().crossVectors(a, u).normalize(); return [a, u, v]; };
const pickWord = () => wordIdx[(rnd() * wordIdx.length) | 0];
let dens = 1;
/* words running round a circle. mode 'cyl' = text stands up along the axis (band), 'flat' = text lies in the ring's plane */
function circle({ C, A, R, h, off = 0, mode = 'cyl', g, d0, d1, b = 1, words, gap = .14, startAt = 0 }) {
  const [a, u, v] = basis(A); let t = startAt; const end = startAt + Math.PI * 2 - 1e-3; let k = 0;
  while (t < end) {
    const ci = words ? words(k++) : pickWord(), c = CELLS[ci], L = h * c.asp;
    const dt = L / R; if (t + dt > end) break;
    const ct = Math.cos(t), st = Math.sin(t);
    const radial = u.clone().multiplyScalar(ct).addScaledVector(v, st);
    const tang = u.clone().multiplyScalar(-st).addScaledVector(v, ct);
    const p = C.clone().addScaledVector(radial, R).addScaledVector(a, off);
    const up = mode === 'cyl' ? a.clone() : radial.clone();
    const prog = (t - startAt) / (Math.PI * 2);
    inst.push({ p, ax: tang.multiplyScalar(L), ay: up.multiplyScalar(h), c: ci, g, d: lerp(d0, d1, prog * .7 + rnd() * .3), b });
    t += dt + h * gap / R * (1 + rnd() * 2);
  }
}
function band({ C, A, R, hw, rows, h, g, d0, d1, b, mode = 'cyl', th = .022 }) {
  rows = Math.max(rows || 0, Math.floor(2 * hw / (h * 1.18)));
  const a = A.clone().normalize();
  for (const face of [0, 1]) {            // front and back face of the metal strip, so each ring has thickness
    for (let i = 0; i < rows; i++) {
      const s = rows === 1 ? 0 : lerp(-hw + h / 2, hw - h / 2, i / (rows - 1));
      if (mode === 'cyl') circle({ C, A, R: R - face * th, h, off: s, g, d0, d1, b: b * (face ? .7 : 1), startAt: rnd() * 6.28 });
      else circle({ C: C.clone().addScaledVector(a, face ? th : 0), A, R: R + s, h, mode: 'flat', g, d0, d1, b: b * (face ? .7 : 1), startAt: rnd() * 6.28 });
    }
    // the strip's edges: a thin line of words along each rim
  }
}
function rod({ P0, P1, r, rows, h, g, d0, d1, b = 1 }) {
  const dir = P1.clone().sub(P0), len = dir.length(); dir.normalize(); const [a, u, v] = basis(dir);
  for (let i = 0; i < rows; i++) {
    const th = i / rows * Math.PI * 2, rad = u.clone().multiplyScalar(Math.cos(th)).addScaledVector(v, Math.sin(th));
    const tang = u.clone().multiplyScalar(-Math.sin(th)).addScaledVector(v, Math.cos(th));
    let s = rnd() * .05;
    while (s < len) { const ci = pickWord(), L = h * CELLS[ci].asp; if (s + L > len) break;
      inst.push({ p: P0.clone().addScaledVector(dir, s).addScaledVector(rad, r), ax: dir.clone().multiplyScalar(L), ay: tang.clone().multiplyScalar(h), c: ci, g, d: lerp(d0, d1, s / len), b });
      s += L + h * .4; }
  }
}
function globe({ C, A, r, h, g, d0, d1, b }) {
  const [a] = basis(A);
  for (let lat = -80; lat <= 80; lat += 4.2) {
    const la = lat * Math.PI / 180, R = r * Math.cos(la);
    if (R < h * 3) continue;
    const before = inst.length;
    circle({ C: C.clone().addScaledVector(a, r * Math.sin(la)), A, R, h, g, d0: lerp(d0, d1, (lat + 78) / 156), d1: lerp(d0, d1, (lat + 78) / 156) + .02, b, startAt: rnd() * 6.28 });
    for (let i = before; i < inst.length; i++) {   // tilt each word to follow the sphere's curve
      const q = inst[i], radial = q.p.clone().sub(C).sub(a.clone().multiplyScalar(r * Math.sin(la))).normalize();
      q.ay = a.clone().multiplyScalar(Math.cos(la)).addScaledVector(radial, -Math.sin(la)).multiplyScalar(h);
    }
  }
}

function build() {
  inst.length = 0;
  const m = narrow() ? .7 : 1, H = (narrow() ? .015 : .0115);   // fewer, slightly larger words on phones
  const O = V(0, 0, 0);
  // 0 · outer meridian ring (flat, vertical) + horizon ring (flat, horizontal) + stand
  band({ C: O, A: V(0, 0, 1), R: 1.30, hw: .05, rows: 1, h: H, g: 0, d0: .10, d1: .20, b: 1, mode: 'flat' });
  band({ C: V(0, -.12, 0), A: V(0, 1, 0), R: 1.18, hw: .065, rows: 1, h: H, g: 0, d0: .14, d1: .24, b: .95, mode: 'flat' });
  rod({ P0: V(0, -1.75, 0), P1: V(0, -1.30, 0), r: .03, rows: 5, h: H * .9, g: 0, d0: .40, d1: .44 });
  band({ C: V(0, -1.76, 0), A: V(0, 1, 0), R: .28, hw: .17, rows: 1, h: H, g: 0, d0: .40, d1: .46, b: .8, mode: 'flat' });
  // 1 · the cage that turns on the tilted axis
  band({ C: O, A: AXIS, R: .92, hw: .024, rows: 2, h: H, g: 1, d0: .20, d1: .28, b: 1 });                       // equator
  for (const s of [-1, 1]) {
    const la = 23.4 * Math.PI / 180 * s, l2 = 66.5 * Math.PI / 180 * s;
    band({ C: AXIS.clone().multiplyScalar(.92 * Math.sin(la)), A: AXIS, R: .92 * Math.cos(la), hw: .02, rows: 2, h: H, g: 1, d0: .22, d1: .30, b: .9 });   // tropics
    band({ C: AXIS.clone().multiplyScalar(.92 * Math.sin(l2)), A: AXIS, R: .92 * Math.cos(l2), hw: .012, rows: 1, h: H, g: 1, d0: .24, d1: .31, b: .9 }); // polar circles
  }
  const [, u0, v0] = basis(AXIS);
  for (let i = 0; i < 3; i++) { const th = i / 3 * Math.PI; const n = u0.clone().multiplyScalar(Math.cos(th)).addScaledVector(v0, Math.sin(th)); band({ C: O, A: n, R: .935, hw: .022, rows: 2, h: H, g: 1, d0: .24, d1: .34, b: .95 }); }   // meridians
  band({ C: AXIS.clone().multiplyScalar(1.02), A: V(.3, .2, 1).normalize(), R: .22, hw: .012, rows: 1, h: H, g: 1, d0: .34, d1: .37, b: .9 });            // small polar ring
  // the graduated band (ecliptic), like the ruler band on the real piece
  const ecl = AXIS.clone().applyAxisAngle(V(0, 0, 1), -TILT * 1.1).applyAxisAngle(V(0, 1, 0), .4).normalize();
  const RB = .99, HB = .085;
  circle({ C: O, A: ecl, R: RB, h: H * 1.9, off: .018, g: 1, d0: .28, d1: .38, b: 1.25, gap: 1.1, words: k => bigIdx[k % BIG.length], startAt: 0 });
  circle({ C: O, A: ecl, R: RB, h: H * .85, off: .05, g: 1, d0: .28, d1: .38, b: .9, gap: 0, words: () => tickIdx });
  circle({ C: O, A: ecl, R: RB, h: H * .85, off: -.014, g: 1, d0: .28, d1: .38, b: .9, gap: 0, words: () => tickIdx });
  for (const off of [-.033, -.047, -.061, -.075, .072, .084]) circle({ C: O, A: ecl, R: RB, h: H * .9, off, g: 1, d0: .28, d1: .38, b: .8, startAt: rnd() * 6.28 });
  rod({ P0: AXIS.clone().multiplyScalar(-1.30), P1: AXIS.clone().multiplyScalar(1.30), r: .026, rows: 5, h: H * .9, g: 1, d0: .36, d1: .42 });   // axis
  // 2 · the globe at the centre
  globe({ C: O, A: AXIS, r: .3, h: H * .9, g: 2, d0: .38, d1: .46, b: 1.1 });
  return { ecl, RB, HB };
}
let ECL = build();

/* ---------------- instanced quads ---------------- */
const quad = new THREE.PlaneGeometry(1, 1); quad.translate(.5, 0, 0);
let mesh, geo, mat;
function makeMesh() {
  const n = inst.length;
  geo = new THREE.InstancedBufferGeometry(); geo.index = quad.index; geo.setAttribute('position', quad.getAttribute('position')); geo.setAttribute('uv', quad.getAttribute('uv'));
  const P = new Float32Array(n * 3), AX = new Float32Array(n * 3), AY = new Float32Array(n * 3), S = new Float32Array(n * 3), UV = new Float32Array(n * 4), M = new Float32Array(n * 4), CO = new Float32Array(n * 4);
  // scattered start: horizontal "lines of code" drifting across the screen
  const lines = []; for (let y = 2.3; y > -2.3; y -= .085) lines.push({ y, z: -1.2 + rnd() * 2.2, x: -4 + rnd() * 2 });
  inst.sort((a, b) => a.d - b.d);
  inst.forEach((q, i) => {
    const c = CELLS[q.c], L = q.ax.length();
    P.set([q.p.x, q.p.y, q.p.z], i * 3); AX.set([q.ax.x, q.ax.y, q.ax.z], i * 3); AY.set([q.ay.x, q.ay.y, q.ay.z], i * 3);
    const ln = lines[(rnd() * lines.length) | 0]; S.set([ln.x, ln.y, ln.z], i * 3); ln.x += L * 3.2 + .03 + rnd() * .3; if (ln.x > 4) ln.x -= 8;
    UV.set([c.u0, c.v0, c.u1, c.v1], i * 4); M.set([q.g, q.d, q.b, rnd()], i * 4); CO.set(c.col, i * 4);
  });
  const IA = (a, k) => new THREE.InstancedBufferAttribute(a, k);
  geo.setAttribute('iPos', IA(P, 3)); geo.setAttribute('iAx', IA(AX, 3)); geo.setAttribute('iAy', IA(AY, 3)); geo.setAttribute('iStart', IA(S, 3)); geo.setAttribute('iUv', IA(UV, 4)); geo.setAttribute('iMeta', IA(M, 4)); geo.setAttribute('iCol', IA(CO, 4));
  geo.instanceCount = n;
  if (!mat) mat = new THREE.ShaderMaterial({
    uniforms: { uAtlas: { value: atlasTex }, uP: { value: 0 }, uTime: { value: 0 }, uG0: { value: new THREE.Matrix4() }, uG1: { value: new THREE.Matrix4() }, uG2: { value: new THREE.Matrix4() }, uGlow: { value: 0 }, uFocus: { value: new THREE.Vector3(0, 0, 0) }, uFocusK: { value: 0 }, uCZ: { value: -6 } },
    vertexShader: `
      attribute vec3 iPos, iAx, iAy, iStart; attribute vec4 iUv, iMeta, iCol;
      uniform float uP, uTime; uniform mat4 uG0, uG1, uG2; uniform vec3 uFocus; uniform float uFocusK, uCZ;
      varying vec2 vUv; varying float vA; varying float vE; varying float vR; varying float vB; varying vec4 vCol; varying float vU;
      void main(){
        float a = smoothstep(iMeta.y, iMeta.y + .085, uP);
        float e = a * a * (3. - 2. * a);
        mat4 G = iMeta.x < .5 ? uG0 : (iMeta.x < 1.5 ? uG1 : uG2);
        vec3 p1 = (G * vec4(iPos, 1.)).xyz, ax1 = mat3(G) * iAx, ay1 = mat3(G) * iAy;
        vec3 s = iStart; s.x = mod(s.x - uTime * (.05 + .1 * iMeta.w) + 4., 8.) - 4.;
        vec3 ax0 = vec3(length(iAx) * 3.2, 0., 0.), ay0 = vec3(0., length(iAy) * 3.2, 0.);
        float sw = sin(e * 3.14159);
        vec3 c = mix(s, p1, e) + vec3((iMeta.w - .5) * 1.2, (fract(iMeta.w * 7.) - .5) * .8, .9) * sw;
        vec3 ax = mix(ax0, ax1, e), ay = mix(ay0, ay1, e);
        vec3 pos = c + position.x * ax + position.y * ay;
        vUv = mix(iUv.xy, iUv.zw, uv);
        vec4 mv = modelViewMatrix * vec4(pos, 1.);
        float near = smoothstep(-1.2, 1.0, mv.z - uCZ);           // 0 = far side of the sphere, 1 = nearest
        vec3 n = normalize(cross(ax1, ay1)), toCam = normalize(cameraPosition - p1);
        float facing = abs(dot(n, toCam));                         // edge-on words fall dark, like light on a curved strip
        float key = .55 + .45 * abs(dot(n, normalize(vec3(-.5, .7, .6))));
        float lit = mix(.12, 1., pow(facing, .8)) * key;
        float depthK = mix(.16, 1.35, near * near);
        vA = iMeta.z * mix(.36 + .3 * iMeta.w, 2.1 * lit * depthK, e);
        vB = (1. - near) * 2.2 * e;                                // soft focus on the far side
        vA *= 1. - uFocusK * .45 * (1. - exp(-distance(p1, uFocus) * 3.));
        vE = e; vR = iMeta.w; vCol = iCol; vU = uv.x;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D uAtlas; uniform float uGlow;
      varying vec2 vUv; varying float vA; varying float vE; varying float vR; varying float vB; varying vec4 vCol; varying float vU;
      void main(){
        float raw = texture2D(uAtlas, vUv, vB).r;
        float mn = clamp(log2(max(fwidth(vUv.x) * 2048., fwidth(vUv.y) * 2048.)) * .6, 0., 1.);   // 0 = sharp close-up, 1 = tiny & far
        float t = mix(smoothstep(.12, .75, raw), min(1., raw * 2.6), mn);
        if (t < .01) discard;
        vec3 rb = .55 + .45 * cos(6.2832 * (vec3(0., .33, .67) + vU * 1.1 + vR));
        vec3 gold = mix(vCol.rgb, rb, vCol.a) * mix(1., 1.12, vR);
        vec3 stream = mix(vec3(.85, .55, .3), vec3(.55, .45, .38), vR);
        vec3 col = mix(stream, gold, vE) * (1. + uGlow * .2);
        gl_FragColor = vec4(col * col * t * vA, t * vA);   // squared: authored in linear light for the sRGB output
      }`,
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending
  });
  if (mesh) scene.remove(mesh);
  mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; scene.add(mesh);
}
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, .02, 60);
makeMesh();
const TOTAL = inst.length, DELAYS = inst.map(q => q.d);
const placed = p => { let lo = 0, hi = DELAYS.length; while (lo < hi) { const m = (lo + hi) >> 1; if (DELAYS[m] + .085 <= p) lo = m + 1; else hi = m; } return lo; };

/* soft gold halo behind the sphere */
const halo = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShaderMaterial({
  uniforms: { uK: { value: 0 } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform float uK;varying vec2 vUv;void main(){float d=length(vUv-.5)*2.;float g=exp(-d*d*3.5)*.03*uK;gl_FragColor=vec4(vec3(1.,.72,.38)*g,1.);}'
}));
halo.renderOrder = -1;   // (kept off: bloom gives the glow)

/* ---------------- post: bloom ---------------- */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .6, .45, .42);
composer.addPass(bloom); composer.addPass(new OutputPass());

let W = 0, H = 0;
function size() {
  const r = cv.getBoundingClientRect(); W = r.width; H = r.height;
  const dpr = Math.min(devicePixelRatio || 1, narrow() ? 1.75 : 1.5);
  renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); composer.setPixelRatio(dpr); composer.setSize(W, H);
  camera.aspect = W / H;
  // push the sphere to the right of the type on wide screens, below it on phones
  if (narrow()) camera.setViewOffset(W, H, 0, -H * .12, W, H); else camera.setViewOffset(W, H, -W * .14, 0, W, H);
  camera.updateProjectionMatrix();
}
size(); addEventListener('resize', size);

/* ---------------- scroll, pointer ---------------- */
let prog = 0, sp = 0, mx = 0, my = 0, smx = 0, smy = 0;
const read = () => { const r = sec.getBoundingClientRect(); prog = clamp(-r.top / (r.height - innerHeight)); };
addEventListener('scroll', read, { passive: true });
addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });

/* ---------------- story ---------------- */
const words = [
  { t: 0, w: 'WRITE', s: 'Every SVJ piece starts as an idea.' },
  { t: .13, w: 'RING', s: 'Stainless strip, rolled true.' },
  { t: .25, w: 'BAND', s: 'Graduated, laser-etched, to 0.1 mm.' },
  { t: .36, w: 'AXIS', s: 'Welded, centred, balanced.' },
  { t: .47, w: 'TURN', s: 'Every ring moves on its own.' },
  { t: .62, w: 'CLOSER', s: 'Look closer. It is all written in gold.' },
  { t: .8, w: 'GOLD', s: 'Finished in gold PVD, in Surat.' }
];
const wordEl = sec.querySelector('.rk-word'), subEl = sec.querySelector('.rk-sub'), cntEl = sec.querySelector('.rk-count'), dots = [...sec.querySelectorAll('.rk-steps li')], bar = sec.querySelector('.rk-bar i'), numEl = sec.querySelector('.rk-num b');
let cur = -1;
function setWord(i) {
  const w = words[i].w;
  wordEl.innerHTML = [...w].map((c, k) => `<span style="--k:${k}">${c}</span>`).join('');
  wordEl.setAttribute('aria-label', w); wordEl.classList.remove('go'); void wordEl.offsetWidth; wordEl.classList.add('go');
  wordEl.classList.toggle('serif', w === 'GOLD');
  subEl.textContent = words[i].s; subEl.classList.remove('go'); void subEl.offsetWidth; subEl.classList.add('go');
  dots.forEach((d, k) => { d.classList.toggle('on', k === i); d.classList.toggle('done', k < i); });
}

const G1 = new THREE.Matrix4(), G2 = new THREE.Matrix4(), tmp = new THREE.Vector3(), look = new THREE.Vector3(), camPos = new THREE.Vector3();
let spin1 = 0, spin2 = 0, lastT = 0, vis = false;
new IntersectionObserver(([e]) => vis = e.isIntersecting, { rootMargin: '120px' }).observe(sec);
read(); sp = prog;

function frame(tms) {
  requestAnimationFrame(frame);
  if (!vis) { lastT = tms; return; }
  const t = tms / 1000, dt = Math.min(.05, (tms - lastT) / 1000 || 0); lastT = tms;
  const before = sp; sp += (prog - sp) * (reduce || SNAP ? 1 : .085); const dsp = sp - before;
  smx += (mx - smx) * .05; smy += (my - smy) * .05;

  // rings turn: slowly always, faster while you scroll through TURN, and with the scroll itself
  const turnK = seg(sp, .44, .6) * (1 - seg(sp, .64, .7)) + seg(sp, .8, .95) * .4;
  spin1 += dt * (.06 + .5 * turnK) + dsp * 4; spin2 += dt * (.18 + .9 * turnK) + dsp * 7;
  G1.makeRotationAxis(AXIS, spin1); G2.makeRotationAxis(AXIS, spin2);
  mat.uniforms.uG1.value.copy(G1); mat.uniforms.uG2.value.copy(G2);
  mat.uniforms.uP.value = sp; mat.uniforms.uTime.value = reduce ? 0 : t;

  // camera: wide on the stream → orbit while it builds → dive onto the graduated band → pull back
  const build = ease(seg(sp, .06, .46)), dive = ease(seg(sp, .6, .72)) * (1 - ease(seg(sp, .8, .93)));
  const az = lerp(-.35, .55, build) + seg(sp, .46, .62) * .9 + seg(sp, .8, 1) * .35 + smx * .25 + (reduce ? 0 : Math.sin(t * .15) * .05);
  const el = .12 + smy * -.12 + seg(sp, .46, .62) * .1;
  const dist = lerp(6.8, narrow() ? 6.2 : 5.1, ease(seg(sp, 0, .3)));
  camPos.set(Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist - .15, Math.cos(az) * Math.cos(el) * dist);
  look.set(0, -.15, 0);
  if (dive > 0) {
    // a point on the graduated band, turned with the cage, facing roughly toward the viewer
    const [a, u, v] = basis(ECL.ecl); const ang = Math.atan2(camPos.dot(v), camPos.dot(u)) + .25;
    const rad = u.clone().multiplyScalar(Math.cos(ang)).addScaledVector(v, Math.sin(ang));
    const pt = rad.clone().multiplyScalar(ECL.RB).addScaledVector(a, .01).applyMatrix4(G1);
    const nrm = rad.clone().applyMatrix4(new THREE.Matrix4().extractRotation(G1)).normalize();
    const close = pt.clone().addScaledVector(nrm, narrow() ? .34 : .26).addScaledVector(a.clone().applyMatrix4(new THREE.Matrix4().extractRotation(G1)), .05);
    camPos.lerp(close, dive); look.lerp(pt, dive);
    mat.uniforms.uFocus.value.copy(pt);
  }
  mat.uniforms.uFocusK.value = dive;
  camera.position.copy(camPos); camera.lookAt(look); camera.updateMatrixWorld();
  mat.uniforms.uCZ.value = tmp.set(0, -.1, 0).applyMatrix4(camera.matrixWorldInverse).z;
  halo.position.set(0, -.1, 0); halo.quaternion.copy(camera.quaternion);
  const glow = seg(sp, .85, .98);
  halo.material.uniforms.uK.value = seg(sp, .2, .5) * (1 - dive) + glow;
  mat.uniforms.uGlow.value = glow;
  bloom.strength = (.6 + glow * .3) * (1 - dive * .6);
  composer.render();

  // type, counter, progress
  let i = 0; for (let k = 0; k < words.length; k++) if (sp >= words[k].t) i = k;
  if (i !== cur) { cur = i; setWord(i); }
  const t0 = words[i].t, t1 = i + 1 < words.length ? words[i + 1].t : 1;
  wordEl.style.setProperty('--lp', clamp((sp - t0) / (t1 - t0)).toFixed(3));
  bar.style.transform = `scaleX(${sp})`;
  sec.classList.toggle('end', sp > .9);
}
requestAnimationFrame(frame);
}
