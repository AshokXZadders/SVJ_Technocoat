/* SVJ Technocoat — the opening's photo wall.
   A paper wall ruled with a grid bends towards the viewer at the floor and, more gently, at the top.
   Project photos sit on the grid in a mirrored layout, and the whole grid glides up and down along the bend.
   The headline sits in a clear space; scrolling fades it and lets the photos fill the wall. */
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
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, .05, 80);

/* layout, in grid cells: x = left edge from the centre line, w × h, y inside a 12-cell repeat. Side columns are mirrored. */
const PERIOD = 12, RANGE = 36, TILES = [];
const put = (img, x, w, y, h) => TILES.push({ img, x: x + w / 2, w, y: y + h / 2, h });
put('c0', -2, 4, 0, 5); put('c1', -2, 4, 6, 5);
const COLS = [[2, [['a0', 1, 4], ['a1', 5, 3], ['a2', 9, 3]]], [5, [['b0', 0, 3], ['b1', 3, 4], ['b2', 8, 3]]], [8, [['d0', 1, 4], ['d1', 6, 3], ['d2', 9, 3]]], [11, [['b0', 1, 3], ['a0', 4, 4], ['a1', 9, 3]]], [14, [['a2', 0, 3], ['b1', 4, 4], ['d2', 9, 3]]]];
for (const [x, col] of COLS) for (const [n, y, h] of col) {
  const swap = x > 8;                                       // the outer columns reuse photos from the other side
  put(n + (swap ? 'r' : 'l'), -x - 3, 3, y, h); put(n + (swap ? 'l' : 'r'), x, 3, y, h);
}

const bend = `
uniform float uFloor; uniform float uTop; uniform float uRf; uniform float uRt;
vec3 bend(float x, float s, out float turn){
  float y=s, z=0.; turn=0.;
  if(s<-uFloor){ float d=-uFloor-s, t=min(d/uRf,1.35), e=max(0.,d-1.35*uRf); y=-uFloor-uRf*sin(t)-e*cos(t); z=uRf*(1.-cos(t))+e*sin(t); turn=t; }
  else if(s>uTop){ float d=s-uTop, t=min(d/uRt,.95), e=max(0.,d-.95*uRt); y=uTop+uRt*sin(t)+e*cos(t); z=uRt*(1.-cos(t))+e*sin(t); turn=-t; }
  return vec3(x,y,z);
}`;
const clear = `
uniform vec4 uBox; uniform float uShow; uniform float uSoft;
float open(){ vec2 q=abs(gl_FragCoord.xy-uBox.xy)-uBox.zw; float d=length(max(q,0.))+min(max(q.x,q.y),0.); return mix(smoothstep(0.,uSoft,d),1.,uShow); }`;
const shared = { uFloor: { value: .6 }, uTop: { value: 2.4 }, uRf: { value: 4.6 }, uRt: { value: 7 }, uBox: { value: new THREE.Vector4() }, uShow: { value: 0 }, uSoft: { value: 100 }, uMove: { value: 0 } };

/* the paper and its grid */
const paper = new THREE.Mesh(new THREE.PlaneGeometry(70, 40, 1, 260), new THREE.ShaderMaterial({
  uniforms: shared, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: `${bend} varying vec2 vP; varying float vT; void main(){ vP=position.xy; vec3 p=bend(position.x,position.y,vT); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
  fragmentShader: `${clear} uniform float uMove; varying vec2 vP; varying float vT;
  float rule(float v){ float w=fwidth(v), d=abs(fract(v-.5)-.5); return (1.-smoothstep(w*.5,w*1.5,d))*(1.-smoothstep(.12,.4,w)); }
  void main(){
    vec3 c=vec3(.937,.914,.875)*(1.-.05*sin(min(abs(vT)*1.6,3.1416)));
    float g=max(rule(vP.x),rule(vP.y-uMove));
    c=mix(c,vec3(.45,.36,.2),g*.42*mix(.25,1.,open()));
    gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
    #include <colorspace_fragment>
  }` }));
paper.frustumCulled = false; paper.renderOrder = 0; scene.add(paper);

/* the photos */
const loader = new THREE.TextureLoader(), texs = {}, geo = new THREE.PlaneGeometry(1, 1, 1, 28), cards = [];
let loaded = 0, shown = false; const names = [...new Set(TILES.map(t => t.img))], aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
for (const n of names) { const t = texs[n] = loader.load(`assets/wall/${n}.webp`, () => loaded++, undefined, () => loaded++); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; }
for (const t of TILES) for (let k = 0; k < RANGE / PERIOD; k++) {
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { ...shared, uMap: { value: texs[t.img] }, uR: { value: new THREE.Vector4(t.x, 0, t.w - .16, t.h - .16) } },
    vertexShader: `${bend} uniform vec4 uR; varying vec2 vUv; varying float vT; void main(){ vUv=uv; vec3 p=bend(uR.x+position.x*uR.z,uR.y+position.y*uR.w,vT); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `${clear} uniform sampler2D uMap; varying vec2 vUv; varying float vT; void main(){ vec3 c=texture2D(uMap,vUv).rgb*(1.-.1*sin(min(abs(vT)*1.6,3.1416))); gl_FragColor=vec4(c,open());
    #include <colorspace_fragment>
    }` }));
  m.frustumCulled = false; m.renderOrder = 1; m.userData = { y: t.y + k * PERIOD, h: t.h }; scene.add(m); cards.push(m);
}

let W = 0, H = 0;
function layout() {
  const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
  W = w; H = h; const pr = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false); cam.aspect = w / h;
  const across = Math.max(6.4, Math.min(20, w / 70));      // cells seen across the flat part of the wall
  const dist = across / cam.aspect / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
  cam.userData.d = Math.max(7.4, Math.min(11.5, dist));
  cam.updateProjectionMatrix();
  const b = box.getBoundingClientRect(), c = copy.getBoundingClientRect(), pad = Math.min(30, w * .03);
  shared.uBox.value.set((c.left + c.width / 2 - b.left) * pr, (h - (c.top + c.height / 2 - b.top)) * pr, (c.width / 2 + pad - 20) * pr, (c.height / 2 + pad - 20) * pr);
  shared.uSoft.value = Math.min(110, w * .12) * pr;
}
layout(); new ResizeObserver(layout).observe(box); document.fonts?.ready.then(layout); addEventListener('load', layout);

/* movement: a slow glide up, then down; scrolling and dragging push it too */
let move = 0, target = 0, lastS = scrollY, px = 0, cx = 0, drag = null;
box.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; drag = e.clientY; box.classList.add('drag'); });
addEventListener('pointermove', e => { px = e.clientX / innerWidth - .5; if (drag !== null) { target += (drag - e.clientY) * .016; drag = e.clientY; } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { drag = null; box.classList.remove('drag'); });
let running = false, t0 = 0, clock = 0;
function draw() {
  const span = track.offsetHeight - H, r = span > 40 ? Math.min(1, Math.max(0, -track.getBoundingClientRect().top / (span * .7))) : 0;
  const show = r * r * (3 - 2 * r); shared.uShow.value = show;
  copy.style.opacity = Math.max(0, 1 - r * 1.9); copy.style.visibility = r > .55 ? 'hidden' : ''; copy.style.transform = `translate(-50%,calc(-50% - ${(r * 40).toFixed(1)}px))`;
  shared.uMove.value = ((move % PERIOD) + PERIOD) % PERIOD;
  for (const m of cards) {
    const y = (((m.userData.y + move + RANGE / 2) % RANGE) + RANGE) % RANGE - RANGE / 2;
    m.visible = y < 14 && y > -14; m.material.uniforms.uR.value.y = y;
  }
  cam.position.set(cx * .9, .9, cam.userData.d); cam.lookAt(cx * .25, -.35, 0);
  renderer.render(scene, cam);
}
function frame(now) {
  if (!running) return;
  const dt = Math.min(.05, (now - t0) / 1000 || .016); t0 = now; clock += dt;
  if (!reduce) { if (drag === null) target += dt * .5 * Math.tanh(3 * Math.sin(clock * Math.PI * 2 / 40)); target += (scrollY - lastS) / innerHeight * 4; cx += (px - cx) * Math.min(1, dt * 2.5); }
  lastS = scrollY;
  move += (target - move) * Math.min(1, dt * 6);
  draw();
  if (!shown && loaded >= names.length) { shown = true; requestAnimationFrame(() => sec.classList.add('gl')); }
  requestAnimationFrame(frame);
}
new IntersectionObserver(es => { const on = es[es.length - 1].isIntersecting; if (on && !running) { running = true; requestAnimationFrame(t => { t0 = t; lastS = scrollY; frame(t); }); } else if (!on) running = false; }).observe(track);
}
/* over the photos the menu bar gets a solid paper tint, so its text stays readable */
if (sec) { const pin = sec.querySelector('.wall-track'), tint = () => document.documentElement.classList.toggle('on-wall', pin.getBoundingClientRect().bottom > 60); tint(); addEventListener('scroll', tint, { passive: true }); }
