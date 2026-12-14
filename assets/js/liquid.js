/* SVJ Technocoat — liquid PVD type.
   Big headlines are rasterised into soft height fields and shaded on the GPU as molten metal:
   studio reflections, a light that follows the cursor, ripples, a droplet that merges into the letters,
   pour-in / melt-out transitions and live finish changes (gold, rose gold, black chrome, rainbow…).
   One WebGL context renders every visible headline; each result is copied into a 2D canvas over the text. */
(() => {
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const glc = document.createElement('canvas');
const gl = glc.getContext('webgl', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
if (!gl || reduce) return;

/* ---------- finishes (approximate F0 reflectance, sRGB) ---------- */
const FIN = {
  gold: [1.0, .77, .34], rose: [.97, .66, .58], champagne: [.95, .85, .66], black: [.13, .13, .15],
  bronze: [.74, .5, .3], copper: [.97, .58, .43], gunmetal: [.38, .39, .42], rainbow: [.8, .8, .8]
};
const CYCLE = ['gold', 'rose', 'champagne', 'black', 'bronze', 'copper', 'gunmetal', 'rainbow'];

/* ---------- shaders ---------- */
const VS = 'attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
varying vec2 uv;
uniform sampler2D tA,tB;
uniform vec2 res;           // pixels
uniform float fs;           // font size in pixels
uniform float m,time,stretch,mIn,front,rbA,rbB,shadow;
uniform vec3 fA,fB;
uniform vec2 mouse;         // uv
uniform vec4 drops[6];      // uv.xy, start time, strength
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float drip(float x,float s){float n=noise(vec2(x*res.x/fs*1.6,s));return n*n*n;}
float smax(float a,float b,float k){float h=clamp(.5+.5*(a-b)/k,0.,1.);return mix(b,a,h)+k*h*(1.-h);}
vec2 toPx(vec2 d){return d*res/fs;}   // uv delta -> font-size units
float field(vec2 p){
  vec2 q=p;
  for(int i=0;i<6;i++){
    vec2 d=toPx(p-drops[i].xy);float r=length(d)+1e-4,t=time-drops[i].z;
    float a=drops[i].w*exp(-t*1.4)*exp(-r*1.3)*step(0.,t);
    q+=(d/r)*sin(r*9.-t*10.)*a*.018*fs/res;
  }
  q+=(vec2(noise(toPx(p)*vec2(1.6,.9)+time*.35),noise(toPx(p)*vec2(1.2,1.4)-time*.3))-.5)*.05*fs/res;
  q.y+=stretch*drip(p.x,7.)*.5*fs/res.y;
  float dA=drip(q.x,1.),dB=drip(q.x,2.);
  float mm=m*m;
  float ha=texture2D(tA,q+vec2(0.,mm*(.35+dA*2.2)*fs/res.y)).r*(1.-smoothstep(.55,1.,m+dA*.35));
  float mb=(1.-m)*(1.-m);
  float hb=texture2D(tB,q-vec2(0.,mb*(.6+dB*1.6)*fs/res.y)).r*smoothstep(0.,.45,m-dB*.3);
  float h=smax(ha,hb,.18);
  vec2 dm=toPx(p-mouse);
  h=smax(h,mIn*.95*exp(-dot(dm,dm)/.018),.28);
  return h;
}
float surf(float h){return sqrt(clamp((h-.43)/.5,0.,1.));}
vec3 env(vec3 r){
  float y=r.y;
  vec3 c=mix(vec3(.035,.03,.028),vec3(.78,.76,.72),smoothstep(-.35,.55,y));
  c+=vec3(2.2)*smoothstep(.22,.0,abs(r.x+.42+.05*sin(time*.3)))*smoothstep(.15,.55,y);
  c+=vec3(1.5)*smoothstep(.09,.0,abs(y-.08-.04*sin(time*.4)))*smoothstep(1.,.1,abs(r.x));
  c+=vec3(.9)*smoothstep(.18,.0,abs(r.x-.55))*smoothstep(-.1,.4,y);
  c*=.85+.3*noise(r.xy*3.+time*.05);
  return c;
}
void main(){
  vec2 e=vec2(1.5)/res;
  float h=field(uv);
  float a=smoothstep(.40,.47,h);
  float sh=smoothstep(.25,.6,field(uv+vec2(.06,.16)*fs/res))*shadow*(1.-a);
  if(a<.002){gl_FragColor=vec4(0.,0.,0.,sh);return;}
  float sx=surf(field(uv+vec2(e.x,0.)))-surf(field(uv-vec2(e.x,0.)));
  float sy=surf(field(uv+vec2(0.,e.y)))-surf(field(uv-vec2(0.,e.y)));
  float bump=fs*.035/1.5;
  vec3 n=normalize(vec3(-sx*bump,-sy*bump,1.));
  vec3 v=vec3(0.,0.,1.),r=reflect(-v,n);
  float ndv=max(n.z,0.);
  float sweep=smoothstep(front-.06,front+.06,uv.x+.08*(noise(toPx(uv)*.7)-.5)+.25*(uv.y-.5));
  vec3 F0=mix(fB,fA,sweep);
  float rb=mix(rbB,rbA,sweep);
  vec3 film=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+ndv*1.3+noise(toPx(uv)*.5+time*.1)*.8+time*.04));
  F0=mix(F0,film*.95+.05,rb);
  vec3 F=F0+(1.-F0)*pow(1.-ndv,5.);
  vec3 col=env(r)*F;
  vec2 lp=toPx(mouse-uv);
  vec3 L=normalize(vec3(lp*.35,.9));vec3 hv=normalize(L+v);
  col+=F*pow(max(dot(n,hv),0.),70.)*(.5+1.6*mIn);
  col*=.55+.45*smoothstep(.43,.75,h);
  col=col/(1.+col*.12);
  float edge=1.-smoothstep(.43,.6,h);
  col+=F0*edge*.15;
  gl_FragColor=vec4(col*a,a+sh*(1.-a));
}`;
function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; } return s; }
const vs = sh(gl.VERTEX_SHADER, VS), fsh = sh(gl.FRAGMENT_SHADER, FS);
if (!vs || !fsh) return;
const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fsh); gl.linkProgram(prog);
if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
gl.useProgram(prog);
const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
const U = {}; ['tA', 'tB', 'res', 'fs', 'm', 'time', 'stretch', 'mIn', 'front', 'rbA', 'rbB', 'shadow', 'fA', 'fB', 'mouse', 'drops'].forEach(k => U[k] = gl.getUniformLocation(prog, k));
gl.uniform1i(U.tA, 0); gl.uniform1i(U.tB, 1);
gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ZERO);

/* ---------- text -> height field ---------- */
const S = Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.25 : 1.5);
const STRETCH = s => { const v = parseFloat(s) || 100; const k = [[62.5, 'extra-condensed'], [75, 'condensed'], [87.5, 'semi-condensed'], [100, 'normal'], [112.5, 'semi-expanded'], [125, 'expanded']]; return k.reduce((a, b) => Math.abs(b[0] - v) < Math.abs(a[0] - v) ? b : a)[1]; };
function words(el) {   // positions of each word of the element's own text (not .serif), relative to the element
  const out = [], er = el.getBoundingClientRect(), rg = document.createRange();
  const walk = n => n.childNodes.forEach(c => {
    if (c.nodeType === 3) {
      const t = c.textContent; let i = 0;
      for (const w of t.split(/(\s+)/)) { if (w && !/^\s+$/.test(w)) { rg.setStart(c, i); rg.setEnd(c, i + w.length); const r = rg.getClientRects()[0]; if (r) out.push({ w, x: r.left - er.left, y: r.top - er.top, h: r.height, wd: r.width }); } i += w.length; }
    } else if (c.nodeType === 1 && !c.classList.contains('serif') && !c.classList.contains('lq-c')) walk(c);
  });
  walk(el); return out;
}
function blur(a, w, h, r) {   // 3x separable box blur ≈ gaussian, in place
  const t = new Uint8ClampedArray(a.length);
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) { let s = 0; const o = y * w; for (let x = -r; x <= r; x++) s += a[o + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { t[o + x] = s / (2 * r + 1); s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { a[y * w + x] = s / (2 * r + 1); s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
  }
  return a;
}
function raster(T, list) {    // -> blurred luminance array at T's pixel size
  const c = document.createElement('canvas'); c.width = T.pw; c.height = T.ph; const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
  const cs = getComputedStyle(T.el);
  x.font = `${cs.fontStyle} ${cs.fontWeight} ${parseFloat(cs.fontSize) * S}px ${cs.fontFamily}`;
  try { x.fontStretch = STRETCH(cs.fontStretch); } catch (e) {}
  const ls = parseFloat(cs.letterSpacing); if ('letterSpacing' in x && ls) x.letterSpacing = ls * S + 'px';
  x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
  const asc = x.measureText('Hg').fontBoundingBoxAscent || parseFloat(cs.fontSize) * S * .8;
  for (const w of list) {   // squeeze/stretch each word to the exact width the page laid out
    const mw = x.measureText(w.w).width || 1, k = Math.max(.6, Math.min(1.6, w.wd * S / mw));
    x.save(); x.translate((w.x + T.pad) * S, (w.y + T.pad) * S + asc); x.scale(k, 1); x.fillText(w.w, 0, 0); x.restore();
  }
  const d = x.getImageData(0, 0, c.width, c.height).data, a = new Uint8Array(c.width * c.height);
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4];
  return blur(a, c.width, c.height, Math.max(2, Math.round(T.fs * .036)));
}
function upload(tex, a, T) { gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, T.pw, T.ph, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, a); }
function mkTex() { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(p => gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR)); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(p => gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE)); return t; }

/* ---------- targets ---------- */
const T = [];
function add(el, o = {}) {
  if (!el || el.dataset.lq) return; el.dataset.lq = 1;
  const t = { el, fin: o.fin || 'gold', fin2: o.fin || 'gold', cycle: o.cycle, shadow: o.shadow ?? .3, m: o.pour ? 0 : 1, target: 1, mStart: 0, poured: !o.pour, pourOnView: o.pour,
    front: 1, fStart: 0, drops: Array.from({ length: 6 }, () => [0, 0, -99, 0]), mouse: [-9, -9], mIn: 0, vis: false, texA: mkTex(), texB: mkTex(), text: '' };
  const cs = getComputedStyle(el); if (cs.position === 'static') el.style.position = 'relative';
  t.c = document.createElement('canvas'); t.c.className = 'lq-c'; t.c.setAttribute('aria-hidden', 'true'); el.append(t.c); t.x = t.c.getContext('2d');
  layout(t, true);
  el.classList.add('lq-on');
  new IntersectionObserver(([e]) => { t.vis = e.isIntersecting; if (t.vis && t.pourOnView && !t.poured) { t.poured = true; t.m = 0; t.target = 1; t.mStart = now; } }, { rootMargin: '60px', threshold: o.pour ? .25 : 0 }).observe(el);
  new ResizeObserver(() => { clearTimeout(t.rt); t.rt = setTimeout(() => layout(t, true), 120); }).observe(el);
  if (o.watch) new MutationObserver(() => morph(t)).observe(el, { characterData: true, childList: true, subtree: true });
  T.push(t);
}
const ownText = el => words(el).map(w => w.w).join(' ');
function size(t) {
  const r = t.el.getBoundingClientRect(), fs = parseFloat(getComputedStyle(t.el).fontSize);
  let rw = r.width, rh = r.height; for (const w of words(t.el)) { rw = Math.max(rw, w.x + w.wd); rh = Math.max(rh, w.y + w.h); }
  t.fs = fs * S; t.pad = Math.round(fs * .35); t.padB = Math.round(fs * .9);
  t.w = rw + t.pad * 2; t.h = rh + t.pad + t.padB;
  t.pw = Math.max(2, Math.round(t.w * S)); t.ph = Math.max(2, Math.round(t.h * S));
  Object.assign(t.c.style, { left: -t.pad + 'px', top: -t.pad + 'px', width: t.w + 'px', height: t.h + 'px' });
  t.c.width = t.pw; t.c.height = t.ph;
}
function layout(t) {
  size(t); t.text = ownText(t.el);
  const a = raster(t, words(t.el)); t.curA = a; upload(t.texA, t.poured ? a : new Uint8Array(t.pw * t.ph), t); upload(t.texB, a, t);
}
function morph(t) {
  const txt = ownText(t.el); if (txt === t.text) return;
  const prev = t.curA, pw = t.pw, ph = t.ph;
  size(t);
  let old = prev;
  if (pw !== t.pw || ph !== t.ph) { old = new Uint8Array(t.pw * t.ph); for (let y = 0; y < Math.min(ph, t.ph); y++) { const sy = ph - 1 - y, dy = t.ph - 1 - y; old.set(prev.subarray(sy * pw, sy * pw + Math.min(pw, t.pw)), dy * t.pw); } }
  const nu = raster(t, words(t.el));
  upload(t.texA, old, t); upload(t.texB, nu, t); t.curA = nu; t.text = txt;
  t.m = 0; t.target = 1; t.mStart = now;
}

/* ---------- input ---------- */
let mx = -1e4, my = -1e4, lastDrop = 0, sv = 0, lastY = scrollY, now = 0;
addEventListener('pointermove', e => {
  const sp = Math.hypot(e.movementX || 0, e.movementY || 0); mx = e.clientX; my = e.clientY;
  if (now - lastDrop < 45 || sp < 2) return; lastDrop = now;
  for (const t of T) {
    if (!t.vis) continue; const r = t.c.getBoundingClientRect();
    if (mx < r.left || mx > r.right || my < r.top || my > r.bottom) continue;
    const d = t.drops.shift(); d[0] = (mx - r.left) / r.width; d[1] = 1 - (my - r.top) / r.height; d[2] = now / 1000; d[3] = Math.min(1.4, .3 + sp / 40); t.drops.push(d);
  }
}, { passive: true });
addEventListener('pointerleave', () => { mx = my = -1e4; });

/* ---------- render ---------- */
const F = new Float32Array(24);
function frame(ms) {
  requestAnimationFrame(frame); now = ms;
  const dy = scrollY - lastY; lastY = scrollY; sv += (Math.max(-1, Math.min(1, dy / 60)) - sv) * .12;
  let mw = 0, mh = 0; for (const t of T) if (t.vis) { mw = Math.max(mw, t.pw); mh = Math.max(mh, t.ph); }
  if (!mw) return;
  if (glc.width < mw || glc.height < mh) { glc.width = Math.max(glc.width, mw); glc.height = Math.max(glc.height, mh); }
  for (const t of T) {
    if (!t.vis) continue;
    // morph progress
    if (t.m < t.target) t.m = Math.min(1, (now - t.mStart) / 1500);
    // finish cycling with a sweeping coat front
    if (t.cycle) { const k = Math.floor(now / 2600) % CYCLE.length; if (CYCLE[k] !== t.fin) { t.fin2 = t.fin; t.fin = CYCLE[k]; t.fStart = now; } t.front = Math.min(1.2, (now - t.fStart) / 1400 * 1.3 - .1); }
    const r = t.c.getBoundingClientRect(), inside = mx > r.left - 30 && mx < r.right + 30 && my > r.top - 30 && my < r.bottom + 30;
    t.mIn += ((inside ? 1 : 0) - t.mIn) * .08;
    if (inside) { t.mouse[0] += ((mx - r.left) / r.width - t.mouse[0]) * .25; t.mouse[1] += ((1 - (my - r.top) / r.height) - t.mouse[1]) * .25; }
    gl.viewport(0, 0, t.pw, t.ph);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.texA);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t.texB);
    gl.uniform2f(U.res, t.pw, t.ph); gl.uniform1f(U.fs, t.fs); gl.uniform1f(U.m, easeM(t.m)); gl.uniform1f(U.time, now / 1000);
    gl.uniform1f(U.stretch, sv); gl.uniform1f(U.mIn, t.mIn); gl.uniform2f(U.mouse, t.mouse[0], t.mouse[1]);
    gl.uniform1f(U.front, t.cycle ? t.front : 2); gl.uniform3fv(U.fA, FIN[t.fin]); gl.uniform3fv(U.fB, FIN[t.fin2]);
    gl.uniform1f(U.rbA, t.fin === 'rainbow' ? 1 : 0); gl.uniform1f(U.rbB, t.fin2 === 'rainbow' ? 1 : 0); gl.uniform1f(U.shadow, t.shadow);
    t.drops.forEach((d, i) => F.set(d, i * 4)); gl.uniform4fv(U.drops, F);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    t.x.clearRect(0, 0, t.pw, t.ph); t.x.drawImage(glc, 0, glc.height - t.ph, t.pw, t.ph, 0, 0, t.pw, t.ph);
  }
}
const easeM = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;

/* ---------- wire up ---------- */
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
  add(document.getElementById('ringTitle'), { fin: 'gold', watch: true, shadow: .45 });
  document.querySelectorAll('.scard .big').forEach((el, i) => add(el, { fin: ['gold', 'black', 'rose', 'champagne'][i % 4], pour: true, shadow: .14 }));
  document.querySelectorAll('.phero h1').forEach(el => add(el, { fin: 'gold', pour: true, shadow: .45 }));
  document.querySelectorAll('.mega').forEach(el => add(el, { cycle: true, pour: true, shadow: .16 }));
  document.querySelectorAll('.f-word').forEach(el => add(el, { fin: 'black', pour: true, shadow: 0 }));
  requestAnimationFrame(frame);
});
})();
