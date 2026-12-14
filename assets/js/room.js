/* SVJ Technocoat — "Plan to room": a live, scroll-driven isometric illustration.
   A tiny orthographic renderer on <canvas>: the camera tilts from a top-down blueprint into a cutaway
   dollhouse view while the room is furnished piece by piece. Everything is vector, drawn every frame. */
(() => {
const sec = document.getElementById('room');
if (!sec) return;
const cv = sec.querySelector('canvas'), ctx = cv.getContext('2d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const seg = (p, a, b) => clamp((p - a) / (b - a));
const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const back = (t, s = 1.7) => { t = clamp(t); const c = s + 1; return 1 + c * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); };

/* ---------------- stages (scroll fractions) ---------------- */
const ST = {
  draw: [0, .10], tilt: [.10, .26], walls: [.14, .28], table: [.28, .38], chairs: [.36, .48],
  ware: [.48, .60], light: [.60, .70], jali: [.70, .81], patti: [.80, .90], warm: [.88, .97]
};
const words = [
  { t: 0, w: 'PLAN', s: 'Every room starts as lines.' },
  { t: .12, w: 'RAISE', s: 'Walls up. Space defined.' },
  { t: .28, w: 'TABLE', s: 'A marble top on a gold PVD base.' },
  { t: .38, w: 'SEAT', s: 'Six chairs on steel frames.' },
  { t: .49, w: 'SET', s: 'Plates, cutlery and goblets in gold PVD.' },
  { t: .60, w: 'LIGHT', s: 'A ring pendant and wall sconces.' },
  { t: .70, w: 'JALI', s: 'Laser-cut screens with light behind.' },
  { t: .80, w: 'PATTI', s: 'Gold inlay strips trace the walls.' },
  { t: .90, w: 'ELEGANT', s: 'Simply elegant. All in steel, all by SVJ.' }
];

/* ---------------- palette ---------------- */
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const MAT = {
  floor: hex('#ece6dc'), wall: hex('#d9cdbc'), wallL: hex('#cdbfab'), gold: hex('#d6a64e'), marble: hex('#f3efe9'),
  leather: hex('#9a5f38'), plate: hex('#fbf9f5'), dark: hex('#2a2622'), candle: hex('#f6f0e3'), green: hex('#5f7457'), skirt: hex('#bfae97')
};
const LIGHT = (() => { const v = [.35, -.55, .76], l = Math.hypot(...v); return v.map(x => x / l); })();
const shade = (c, n, mat) => {
  let k = .58 + .42 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
  if (mat === 'gold') { k = .48 + .62 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]); if (n[2] > .9) k = 1.12; }
  return `rgb(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0})`;
};

/* ---------------- geometry builders ---------------- */
function box(x0, x1, y0, y1, z0, z1, mat, rot = 0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const R = ([x, y, z]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c, z];
  const v = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]].map(R);
  const rn = ([x, y, z]) => [x * c - y * s, x * s + y * c, z];
  return [
    { p: [v[4], v[5], v[6], v[7]], n: [0, 0, 1] }, { p: [v[0], v[3], v[2], v[1]], n: [0, 0, -1] },
    { p: [v[0], v[1], v[5], v[4]], n: rn([0, -1, 0]) }, { p: [v[2], v[3], v[7], v[6]], n: rn([0, 1, 0]) },
    { p: [v[1], v[2], v[6], v[5]], n: rn([1, 0, 0]) }, { p: [v[3], v[0], v[4], v[7]], n: rn([-1, 0, 0]) }
  ].map(f => (f.mat = mat, f));
}
function cyl(cx, cy, z0, z1, r, mat, n = 28, ry = r) {
  const faces = [], top = [], bot = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; top.push([cx + Math.cos(a) * r, cy + Math.sin(a) * ry, z1]); bot.push([cx + Math.cos(a) * r, cy + Math.sin(a) * ry, z0]); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = (i + .5) / n * Math.PI * 2; faces.push({ p: [bot[i], bot[j], top[j], top[i]], n: [Math.cos(a), Math.sin(a), 0], mat, soft: 1 }); }
  faces.push({ p: top, n: [0, 0, 1], mat });
  return faces;
}
const moved = (faces, dx, dy, dz, sc = 1, ox = 0, oy = 0, oz = 0) => faces.map(f => ({ ...f, p: f.p.map(([x, y, z]) => [ox + (x - ox) * sc + dx, oy + (y - oy) * sc + dy, oz + (z - oz) * sc + dz]) }));

/* ---------------- scene ---------------- */
const RX = 3, RY = 2.5, RH = 3;
const chairSpots = [[-.55, -.86, 0], [.55, -.86, 0], [-.55, .86, Math.PI], [.55, .86, Math.PI], [-1.5, 0, -Math.PI / 2], [1.5, 0, Math.PI / 2]];
function chair(cx, cy, rot) {
  const f = [], c = Math.cos(rot), s = Math.sin(rot);
  const P = (x, y) => [cx + x * c - y * s, cy + x * s + y * c];
  const B = (x0, x1, y0, y1, z0, z1, m) => { const [ax, ay] = P((x0 + x1) / 2, (y0 + y1) / 2); f.push(...box(ax - (x1 - x0) / 2, ax + (x1 - x0) / 2, ay - (y1 - y0) / 2, ay + (y1 - y0) / 2, z0, z1, m, rot, ax, ay)); };
  for (const x of [-.2, .2]) { B(x - .013, x + .013, .17, .2, 0, .42, 'gold'); B(x - .013, x + .013, -.21, -.18, 0, .93, 'gold'); }
  B(-.215, .215, -.2, .2, .40, .42, 'gold');
  B(-.23, .23, -.21, .21, .42, .49, 'leather');
  B(-.2, .2, -.2, -.15, .55, .9, 'leather');
  B(-.215, .215, -.215, -.18, .905, .93, 'gold');
  return f;
}
const veins = (x0, x1, y0, y1, z, n, seed) => {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const out = [];
  for (let k = 0; k < n; k++) {
    let x = lerp(x0, x1, rnd()), y = lerp(y0, y1, rnd()); const pts = [[x, y, z]]; let a = rnd() * 6.28;
    for (let i = 0; i < 9; i++) { a += (rnd() - .5) * 1.1; x += Math.cos(a) * (x1 - x0) * .06; y += Math.sin(a) * (y1 - y0) * .06; if (x < x0 || x > x1 || y < y0 || y > y1) break; pts.push([x, y, z]); }
    out.push({ pts, w: .4 + rnd() * 1.2, a: .1 + rnd() * .22 });
  }
  return out;
};
const floorVeins = veins(-RX, RX, -RY, RY, .001, 26, 7);
const topVeins = veins(-1.08, 1.08, -.48, .48, .7705, 10, 3);

/* jali texture (gold, holes transparent) */
const jaliTex = (() => {
  const c = document.createElement('canvas'), C = 64; c.width = C * 4; c.height = C * 8; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, c.width, c.height); g.addColorStop(0, '#e9c37a'); g.addColorStop(.5, '#c9953f'); g.addColorStop(1, '#a87a32');
  x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'destination-out';
  for (let r = 0; r < 8; r++) for (let q = 0; q < 4; q++) {
    const cx = q * C + C / 2, cy = r * C + C / 2;
    x.beginPath();
    for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2, rr = C * .36 * (.78 + .22 * Math.cos(8 * a)); i ? x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : x.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    x.fill();
    x.globalCompositeOperation = 'source-over'; x.fillStyle = '#c9953f'; x.beginPath(); x.arc(cx, cy, C * .08, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out';
    x.beginPath(); x.moveTo(q * C, r * C - C * .1); x.lineTo(q * C + C * .1, r * C); x.lineTo(q * C, r * C + C * .1); x.lineTo(q * C - C * .1, r * C); x.fill();
  }
  return c;
})();

/* ---------------- camera ---------------- */
let W = 0, H = 0, dpr = 1, narrow = false;
let cam = { th: 0, ph: Math.PI / 2, S: 80, cx: 0, cy: 0 };
let toCam = [0, 0, 1];
function setCam(th, ph) {
  cam.th = th; cam.ph = ph;
  toCam = [-Math.sin(th) * Math.cos(ph), -Math.cos(th) * Math.cos(ph), Math.sin(ph)];
}
const proj = ([x, y, z]) => {
  const c = Math.cos(cam.th), s = Math.sin(cam.th);
  const xr = x * c - y * s, yr = x * s + y * c;
  return [cam.cx + xr * cam.S, cam.cy - (z * Math.cos(cam.ph) + yr * Math.sin(cam.ph)) * cam.S, -yr * Math.cos(cam.ph) + z * Math.sin(cam.ph)];
};
function fit(h) {
  const pts = [];
  for (const x of [-RX, RX]) for (const y of [-RY, RY]) for (const z of [0, h]) pts.push(proj([x, y, z]));
  const minx = Math.min(...pts.map(p => p[0])), maxx = Math.max(...pts.map(p => p[0])), miny = Math.min(...pts.map(p => p[1])), maxy = Math.max(...pts.map(p => p[1]));
  return { w: (maxx - minx) / cam.S, h: (maxy - miny) / cam.S, mx: (minx + maxx) / 2, my: (miny + maxy) / 2 };
}

/* ---------------- drawing ---------------- */
function poly(pts, fill, stroke, lw = 1) {
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function line3(a, b, col, w, dash) {
  const p = proj(a), q = proj(b); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
}
function path3(pts, col, w, dash, close) {
  ctx.beginPath(); pts.forEach((pt, i) => { const p = proj(pt); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); if (close) ctx.closePath();
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
}
/* affine map: draw image onto the parallelogram o, o+u, o+v (3D) */
function img3(img, o, u, v, sx = 0, sy = 0, sw = img.width, sh = img.height, alpha = 1) {
  const P = proj(o), U = proj(u), V = proj(v);
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.setTransform(dpr * (U[0] - P[0]) / sw, dpr * (U[1] - P[1]) / sw, dpr * (V[0] - P[0]) / sh, dpr * (V[1] - P[1]) / sh, dpr * P[0], dpr * P[1]);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh); ctx.restore();
}
function text3(str, o, u, v, hm, col, alpha) {   // text lying in a plane; hm = letter height in metres
  const P = proj(o), U = proj(u), V = proj(v), k = hm / 40;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.setTransform(dpr * (U[0] - P[0]) * k, dpr * (U[1] - P[1]) * k, dpr * (P[0] - V[0]) * k, dpr * (P[1] - V[1]) * k, dpr * P[0], dpr * P[1]);
  ctx.font = '500 40px "JetBrains Mono", monospace'; ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(str, 0, 0); ctx.restore();
}
function renderFaces(faces, alpha = 1, outline = 'rgba(40,30,20,.28)') {
  const list = [];
  for (const f of faces) {
    if (f.n[0] * toCam[0] + f.n[1] * toCam[1] + f.n[2] * toCam[2] <= 1e-4) continue;
    const pp = f.p.map(proj); let d = 0; pp.forEach(p => d += p[2]); list.push({ pp, d: d / pp.length + (f.bias || 0), f });
  }
  list.sort((a, b) => a.d - b.d);
  ctx.globalAlpha = alpha;
  for (const { pp, f } of list) poly(pp, shade(MAT[f.mat], f.n, f.mat), f.soft ? null : outline, .7);
  ctx.globalAlpha = 1;
}

/* ---------------- frame ---------------- */
let prog = 0, sp = 0, mx = 0, my = 0, smx = 0, smy = 0;
const read = () => { const r = sec.getBoundingClientRect(); prog = clamp(-r.top / (r.height - innerHeight)); };
addEventListener('scroll', read, { passive: true });
addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
function size() { dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; narrow = W < 760; }
addEventListener('resize', size); new ResizeObserver(size).observe(cv);

function draw(p, time) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const tilt = easeIO(seg(p, ...ST.tilt)), wallsK = easeOut(seg(p, ...ST.walls));
  // background: blueprint navy → warm paper
  const bgA = [13, 27, 46], bgB = [233, 227, 216], k = easeIO(seg(p, .1, .3));
  ctx.fillStyle = `rgb(${lerp(bgA[0], bgB[0], k) | 0},${lerp(bgA[1], bgB[1], k) | 0},${lerp(bgA[2], bgB[2], k) | 0})`; ctx.fillRect(0, 0, W, H);
  if (k < 1) { // blueprint grid
    ctx.strokeStyle = `rgba(120,170,230,${.13 * (1 - k)})`; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 28) { ctx.beginPath(); ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 28) { ctx.beginPath(); ctx.moveTo(0, y + .5); ctx.lineTo(W, y + .5); ctx.stroke(); }
  }
  // camera
  const drift = reduce ? 0 : Math.sin(time * .00025) * .025;
  setCam(lerp(0, -.62, tilt) + smx * .12 * tilt + drift * tilt, lerp(Math.PI / 2, .56, tilt) - smy * .06 * tilt);
  const h = RH * wallsK + .02, F = fit(Math.max(h, .02));
  const boxW = narrow ? W * .92 : W * .62, boxH = narrow ? H * .56 : H * .82;
  cam.S = Math.min(boxW / F.w, boxH / F.h) * lerp(narrow ? .78 : .6, 1, tilt) * (1 + easeOut(seg(p, .9, 1)) * .05);
  const ox = narrow ? W * .5 : lerp(W * .66, W * .6, tilt), oy = narrow ? H * .64 : lerp(H * .56, H * .53, tilt);
  cam.cx = 0; cam.cy = 0; { const c0 = fit(Math.max(h, .02)); cam.cx = ox - c0.mx; cam.cy = oy - c0.my; }

  const ink = k < .5 ? 'rgba(170,205,255,.9)' : 'rgba(40,34,28,.55)';
  /* floor */
  const fl = [[-RX, -RY, 0], [RX, -RY, 0], [RX, RY, 0], [-RX, RY, 0]].map(proj);
  const floorK = seg(p, .14, .26);
  if (floorK > 0) {
    poly(fl, `rgba(236,230,220,${floorK})`);
    ctx.globalAlpha = floorK; floorVeins.forEach(v => path3(v.pts, `rgba(120,110,98,${v.a})`, v.w)); ctx.globalAlpha = 1;
  }
  /* floor inlay patti (part of the patti stage) */
  const pk = seg(p, ...ST.patti);
  /* walls (cutaway: back + left) */
  if (wallsK > 0) {
    const t = .12;
    renderFaces([...box(-RX - t, RX, RY, RY + t, 0, h, 'wall'), ...box(-RX - t, -RX, -RY, RY, 0, h, 'wallL')], 1, 'rgba(60,45,30,.18)');
    // skirting
    if (wallsK > .9) {
      line3([-RX, RY - .005, .08], [RX, RY - .005, .08], 'rgba(150,130,105,.5)', 1.2);
      line3([-RX + .005, -RY, .08], [-RX + .005, RY, .08], 'rgba(150,130,105,.5)', 1.2);
    }
  } else {
    // thick plan walls
    ctx.lineCap = 'square';
    path3([[-RX - .06, -RY, 0], [-RX - .06, RY + .06, 0], [RX, RY + .06, 0]], 'rgba(190,220,255,.95)', Math.max(3, cam.S * .12));
  }
  /* jali glow + jali panels */
  const jk = seg(p, ...ST.jali), warmK = seg(p, ...ST.warm);
  const jPanels = [
    { o: [-1.3, RY - .02, .12], u: [1.3, RY - .02, .12], v: [-1.3, RY - .02, 2.62], d: 0 },
    { o: [-RX + .02, -.65, .12], u: [-RX + .02, 1.05, .12], v: [-RX + .02, -.65, 2.62], d: .25 }
  ];
  for (const J of jPanels) {
    const e = easeOut(clamp((jk - J.d) / (1 - J.d)));
    if (e <= 0 || wallsK < 1) continue;
    const top = lerp(J.o[2], J.v[2], e);
    // backlight
    const c1 = proj([(J.o[0] + J.u[0]) / 2, (J.o[1] + J.u[1]) / 2, (J.o[2] + top) / 2]);
    const g = ctx.createRadialGradient(c1[0], c1[1], 0, c1[0], c1[1], cam.S * 1.6);
    g.addColorStop(0, `rgba(255,190,110,${.9 * e})`); g.addColorStop(1, 'rgba(255,170,90,0)');
    const qd = [J.o, J.u, [J.u[0], J.u[1], top], [J.o[0], J.o[1], top]].map(proj);
    poly(qd, `rgba(255,214,150,${.95 * e})`); ctx.save(); poly(qd); ctx.clip(); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
    // pattern
    const sh = jaliTex.height * e;
    img3(jaliTex, J.o, J.u, [J.o[0], J.o[1], top], 0, jaliTex.height - sh, jaliTex.width, Math.max(1, sh));
    // frame
    path3([J.o, J.u, [J.u[0], J.u[1], top], [J.o[0], J.o[1], top]], '#b07f34', Math.max(1.5, cam.S * .03), null, true);
  }
  /* patti strips on walls */
  if (pk > 0 && wallsK >= 1) {
    const strips = [
      [[-RX, RY - .01, 2.75], [RX, RY - .01, 2.75]], [[-RX, RY - .01, .22], [RX, RY - .01, .22]],
      [[-2.2, RY - .01, 0], [-2.2, RY - .01, RH]], [[2.2, RY - .01, 0], [2.2, RY - .01, RH]], [[-1.42, RY - .01, 0], [-1.42, RY - .01, RH]], [[1.42, RY - .01, 0], [1.42, RY - .01, RH]],
      [[-RX + .01, -RY, 2.75], [-RX + .01, RY, 2.75]], [[-RX + .01, -RY, .22], [-RX + .01, RY, .22]],
      [[-RX + .01, -1.7, 0], [-RX + .01, -1.7, RH]], [[-RX + .01, -.8, 0], [-RX + .01, -.8, RH]], [[-RX + .01, 1.2, 0], [-RX + .01, 1.2, RH]], [[-RX + .01, 1.95, 0], [-RX + .01, 1.95, RH]],
      // floor inlay
      [[-1.75, -1.4, .002], [1.75, -1.4, .002]], [[-1.75, 1.4, .002], [1.75, 1.4, .002]], [[-1.75, -1.4, .002], [-1.75, 1.4, .002]], [[1.75, -1.4, .002], [1.75, 1.4, .002]]
    ];
    strips.forEach((s, i) => {
      const e = easeOut(clamp((pk - i * .035) / .45)); if (e <= 0) return;
      const b = s[0].map((v, j) => lerp(v, s[1][j], e));
      line3(s[0], b, '#b8883a', Math.max(2, cam.S * .035)); line3(s[0], b, 'rgba(255,236,190,.7)', Math.max(.6, cam.S * .008));
      if (e < 1) { const q = proj(b); ctx.fillStyle = 'rgba(255,230,170,.9)'; ctx.beginPath(); ctx.arc(q[0], q[1], 3, 0, 7); ctx.fill(); }
    });
  }
  /* sconces */
  const lk = seg(p, ...ST.light);
  if (lk > 0 && wallsK >= 1) {
    for (const x of [-2.2, 2.2]) {
      const e = back(clamp(lk * 1.6)); if (e <= 0) continue;
      const g0 = proj([x, RY - .1, 2.0]);
      const gl = ctx.createRadialGradient(g0[0], g0[1], 0, g0[0], g0[1], cam.S * 1.1);
      gl.addColorStop(0, `rgba(255,205,130,${.55 * clamp(lk * 1.4)})`); gl.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
      renderFaces(moved(cyl(x, RY - .12, 1.75, 2.1, .09, 'gold', 20), 0, 0, 0, e, x, RY - .12, 1.92));
    }
  }
  /* ---- objects that sit on the floor: shadows first ---- */
  const tk = seg(p, ...ST.table), ck = seg(p, ...ST.chairs), wk = seg(p, ...ST.ware);
  const shadow = (cx, cy, rx, ry, a) => { const pts = []; for (let i = 0; i < 24; i++) { const t = i / 24 * 6.283; pts.push(proj([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry, .003])); } poly(pts, `rgba(60,40,20,${a})`); };
  if (tk > 0) shadow(0, 0, 1.25 * clamp(tk * 2), .62 * clamp(tk * 2), .12 * easeOut(tk));
  chairSpots.forEach(([x, y], i) => { const e = clamp((ck - i * .08) / .5); if (e > 0) shadow(x * (1 + (1 - e) * 1.2), y * (1 + (1 - e) * 1.4), .27, .27, .1 * e); });

  /* ---- plan overlay: dashed footprints & labels, fades as things land ---- */
  const planA = (1 - seg(p, .3, .5)) * easeOut(seg(p, 0, .08));
  if (planA > 0) {
    const dc = seg(p, ...ST.draw), col = k < .5 ? `rgba(170,205,255,${planA})` : `rgba(60,70,90,${planA * .7})`;
    ctx.lineDashOffset = -time * .02;
    path3([[-RX, -RY, 0], [RX, -RY, 0], [RX, RY, 0], [-RX, RY, 0]], col, 1.6, null, true);
    if (dc > .15) path3([[-1.1, -.5, 0], [1.1, -.5, 0], [1.1, .5, 0], [-1.1, .5, 0]], col, 1.2, [6, 5], true);
    if (dc > .3) chairSpots.forEach(([x, y]) => path3([[x - .22, y - .22, 0], [x + .22, y - .22, 0], [x + .22, y + .22, 0], [x - .22, y + .22, 0]], col, 1, [4, 4], true));
    if (dc > .45) { const c = []; for (let i = 0; i <= 48; i++) { const t = i / 48 * 6.283; c.push([Math.cos(t) * .8, Math.sin(t) * .8, 0]); } path3(c, col, 1, [3, 5]); }
    if (dc > .6) { line3([-1.3, RY - .25, 0], [1.3, RY - .25, 0], col, 2); line3([-RX + .25, -.65, 0], [-RX + .25, 1.05, 0], col, 2); }
    if (dc > .7) {
      line3([-RX, -RY - .45, 0], [RX, -RY - .45, 0], col, 1); line3([-RX - .45, -RY, 0], [-RX - .45, RY, 0], col, 1);
      text3('6000', [0, -RY - .72, 0], [1, -RY - .72, 0], [0, -RY - .72 + 1, 0], .2, col, 1);
      text3('5000', [-RX - .72, 0, 0], [-RX - .72, 1, 0], [-RX - .72 - 1, 0, 0], .2, col, 1);
    }
    if (dc > .85) {
      text3('DINING TABLE', [0, 0, .001], [1, 0, .001], [0, 1, .001], .13, col, 1);
      text3('JALI SCREEN', [0, RY - .5, .001], [1, RY - .5, .001], [0, RY - .5 + 1, .001], .13, col, 1);
      text3('PENDANT ø1600', [0, -1.25, .001], [1, -1.25, .001], [0, -1.25 + 1, .001], .13, col, 1);
    }
    ctx.lineDashOffset = 0;
  }

  /* ---- furniture, depth-sorted by group anchor ---- */
  const groups = [];
  if (tk > 0) {
    const e = back(tk, 1.3), drop = (1 - e) * 3.2, rot = (1 - easeOut(tk)) * .5;
    let f = [];
    for (const x of [-.62, .62]) { f.push(...cyl(x, 0, 0, .02, .26, 'gold', 28, .2)); f.push(...cyl(x, 0, .02, .7, .045, 'gold', 16)); }
    f.push(...box(-.7, .7, -.04, .04, .66, .7, 'gold'));
    const top = box(-1.1, 1.1, -.5, .5, .7, .77, 'marble'); top.forEach(t => t.bias = .02);
    f.push(...top);
    f = f.map(F => ({ ...F, p: F.p.map(([x, y, z]) => { const c = Math.cos(rot), s = Math.sin(rot); return [x * c - y * s, x * s + y * c, z + drop]; }) }));
    // tableware
    const ware = [];
    if (wk > 0) {
      const sets = [[-.55, -.32], [.55, -.32], [-.55, .32], [.55, .32], [-.85, 0], [.85, 0]];
      sets.forEach(([x, y], i) => {
        const e2 = back(clamp((wk - i * .07) / .45), 1.4); if (e2 <= 0) return; const dz = (1 - e2) * 1.2;
        ware.push(...moved(cyl(x, y, .771, .782, .13, 'plate', 26), 0, 0, dz));
        ware.push(...moved(cyl(x, y, .782, .786, .085, 'gold', 22), 0, 0, dz));
        const sideX = Math.abs(y) > .1, sx = sideX ? 1 : 0;
        for (const o of [-.19, .19, .23]) {
          const [bx, by] = sideX ? [x + o, y] : [x, y + o];
          ware.push(...moved(box(bx - (sideX ? .008 : .085), bx + (sideX ? .008 : .085), by - (sideX ? .085 : .008), by + (sideX ? .085 : .008), .771, .776, 'gold'), 0, 0, dz));
        }
        const gx = sideX ? x + .17 : x + (x > 0 ? -.16 : .16), gy = sideX ? y + (y > 0 ? -.17 : .17) * -1 : y + .17;
        ware.push(...moved(cyl(gx, gy, .771, .79, .03, 'gold', 14), 0, 0, dz), ...moved(cyl(gx, gy, .79, .87, .008, 'gold', 8), 0, 0, dz), ...moved(cyl(gx, gy, .87, .93, .035, 'gold', 14), 0, 0, dz));
      });
      const ec = back(clamp((wk - .45) / .5)); if (ec > 0) {
        const dz = (1 - ec) * 1.5;
        ware.push(...moved(cyl(0, 0, .771, .95, .07, 'gold', 22), 0, 0, dz), ...moved(cyl(0, 0, .95, 1.0, .035, 'gold', 14), 0, 0, dz));
        for (const x of [-.3, .3]) ware.push(...moved(cyl(x, 0, .771, .8, .03, 'gold', 12), 0, 0, dz), ...moved(cyl(x, 0, .8, 1.0, .014, 'candle', 10), 0, 0, dz));
      }
    }
    ware.forEach(w => w.bias = .5);
    groups.push({ a: [0, 0, .4], f: [...f, ...ware], flame: wk > .9 ? [[-.3, 0, 1.03], [.3, 0, 1.03]] : null });
  }
  chairSpots.forEach(([x, y, r], i) => {
    const e = back(clamp((ck - i * .08) / .5), 1.2); if (e <= 0) return;
    const sx = x * (1 + (1 - e) * 1.2), sy = y * (1 + (1 - e) * 1.4);
    groups.push({ a: [sx, sy + (y > 0 ? .25 : -.25) * 0, .4], f: chair(sx, sy, r + (1 - e) * .8) });
  });
  // plant in the corner (arrives with the light)
  if (lk > 0) {
    const e = back(clamp(lk * 1.3));
    groups.push({ a: [-2.45, 2.0, .3], f: [...moved(cyl(-2.45, 2.0, 0, .55, .2, 'dark', 22), 0, 0, 0, e, -2.45, 2.0, 0), ...moved(cyl(-2.45, 2.0, .55, .58, .21, 'gold', 22), 0, 0, 0, e, -2.45, 2.0, 0)], plant: e });
  }
  groups.sort((a, b) => proj(a.a)[2] - proj(b.a)[2]);
  for (const g of groups) {
    renderFaces(g.f);
    if (g.plant) {
      ctx.strokeStyle = '#4f6346'; ctx.lineWidth = 1.4;
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * 6.28, L = (1.1 + (i % 3) * .25) * g.plant;
        const s = proj([-2.45, 2.0, .58]), t = proj([-2.45 + Math.cos(a) * .35 * g.plant, 2.0 + Math.sin(a) * .35 * g.plant, .58 + L]);
        ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.quadraticCurveTo(s[0], (s[1] + t[1]) / 2, t[0], t[1]); ctx.stroke();
        ctx.fillStyle = i % 2 ? '#6d845f' : '#5f7457'; ctx.beginPath(); ctx.ellipse(t[0], t[1], cam.S * .09, cam.S * .04, a, 0, 7); ctx.fill();
      }
    }
    if (g.flame) g.flame.forEach(fp => { const q = proj(fp); const gl = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], cam.S * .25); gl.addColorStop(0, `rgba(255,200,110,${.9 * (.8 + Math.sin(time * .01 + fp[0]) * .2)})`); gl.addColorStop(1, 'rgba(255,190,100,0)'); ctx.fillStyle = gl; ctx.fillRect(q[0] - 60, q[1] - 60, 120, 120); });
  }
  // marble veins on the table top
  if (tk >= 1) { ctx.save(); const tp = [[-1.1, -.5, .7705], [1.1, -.5, .7705], [1.1, .5, .7705], [-1.1, .5, .7705]].map(proj); poly(tp); ctx.clip(); topVeins.forEach(v => path3(v.pts, `rgba(120,110,98,${v.a})`, v.w * .8)); ctx.restore(); }

  /* pendant ring (lowers from the ceiling, then lights up) */
  if (lk > 0) {
    const e = back(clamp(lk * 1.25), 1.1), z = lerp(3.6, 2.2, e);
    for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + .5; line3([Math.cos(a) * .4, Math.sin(a) * .4, RH], [Math.cos(a) * .8, Math.sin(a) * .8, z], 'rgba(150,120,70,.8)', 1); }
    const ring = []; for (let i = 0; i <= 64; i++) { const t = i / 64 * 6.283; ring.push([Math.cos(t) * .8, Math.sin(t) * .8, z]); }
    const on = clamp((lk - .5) * 2) * (.85 + .15 * warmK);
    if (on > 0) {
      const c = proj([0, 0, z]); const gl = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], cam.S * 2.2);
      gl.addColorStop(0, `rgba(255,214,150,${.42 * on})`); gl.addColorStop(1, 'rgba(255,200,130,0)'); ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
      const c2 = proj([0, 0, .78]); const gl2 = ctx.createRadialGradient(c2[0], c2[1], 0, c2[0], c2[1], cam.S * 1.3);
      gl2.addColorStop(0, `rgba(255,220,160,${.35 * on})`); gl2.addColorStop(1, 'rgba(255,210,150,0)'); ctx.fillStyle = gl2; ctx.fillRect(0, 0, W, H);
    }
    path3(ring, '#9e7430', Math.max(3, cam.S * .06)); path3(ring, '#e8c27a', Math.max(1.5, cam.S * .03));
    if (on > 0) { ctx.shadowColor = 'rgba(255,220,150,.9)'; ctx.shadowBlur = 18 * on; path3(ring.map(([x, y]) => [x, y, z - .03]), `rgba(255,246,220,${on})`, Math.max(1.4, cam.S * .02)); ctx.shadowBlur = 0; }
  }
  /* final warm grade + vignette */
  if (warmK > 0) {
    ctx.fillStyle = `rgba(255,190,110,${.07 * warmK})`; ctx.fillRect(0, 0, W, H);
    const v = ctx.createRadialGradient(W * .6, H * .5, Math.min(W, H) * .3, W * .6, H * .5, Math.max(W, H) * .8);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(40,25,10,${.28 * warmK})`); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }
}

/* ---------------- kinetic type ---------------- */
const wordEl = sec.querySelector('.rk-word'), subEl = sec.querySelector('.rk-sub'), cntEl = sec.querySelector('.rk-count'), dots = [...sec.querySelectorAll('.rk-steps li')], bar = sec.querySelector('.rk-bar i');
let cur = -1;
function setWord(i) {
  const w = words[i].w;
  wordEl.innerHTML = [...w].map((c, k) => `<span style="--k:${k}">${c}</span>`).join('');
  wordEl.setAttribute('aria-label', w); wordEl.classList.remove('go'); void wordEl.offsetWidth; wordEl.classList.add('go');
  subEl.textContent = words[i].s; subEl.classList.remove('go'); void subEl.offsetWidth; subEl.classList.add('go');
  cntEl.textContent = `${String(i + 1).padStart(2, '0')} / ${String(words.length).padStart(2, '0')}`;
  dots.forEach((d, k) => { d.classList.toggle('on', k === i); d.classList.toggle('done', k < i); });
}
sec.classList.toggle('dark', true);

/* ---------------- loop ---------------- */
let vis = false; new IntersectionObserver(([e]) => vis = e.isIntersecting, { rootMargin: '100px' }).observe(sec);
size(); read(); sp = prog;
(function tick(t) {
  requestAnimationFrame(tick);
  if (!vis) return;
  sp += (prog - sp) * (reduce ? 1 : .1); smx += (mx - smx) * .05; smy += (my - smy) * .05;
  draw(sp, t || 0);
  let i = 0; for (let k = 0; k < words.length; k++) if (sp >= words[k].t) i = k;
  if (i !== cur) { cur = i; setWord(i); wordEl.classList.toggle('serif', words[i].w === 'ELEGANT'); }
  const t0 = words[i].t, t1 = i + 1 < words.length ? words[i + 1].t : 1, lp = clamp((sp - t0) / (t1 - t0));
  wordEl.style.setProperty('--lp', lp.toFixed(3));
  const dk = 1 - easeIO(seg(sp, .1, .3)); sec.style.setProperty('--dk', dk.toFixed(3));
  const lt = dk < .5; if (lt !== sec.classList.contains('lightbg')) { sec.classList.toggle('lightbg', lt); sec.dataset.theme = lt ? 'light' : 'dark'; dispatchEvent(new Event('scroll')); }
  bar.style.transform = `scaleX(${sp})`;
  sec.classList.toggle('end', sp > .93);
})();
})();
