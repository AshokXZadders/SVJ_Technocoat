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
  draw: [0, .06], tilt: [.07, .26], walls: [.1, .2], rug: [.18, .27], table: [.27, .37], chairs: [.34, .46],
  ware: [.45, .55], light: [.55, .66], jali: [.65, .76], patti: [.75, .86], warm: [.85, .95]
};
const words = [
  { t: 0, w: 'PLAN', s: 'Every room starts as lines.' },
  { t: .1, w: 'ENTER', s: 'Walls up. Now take your seat.' },
  { t: .26, w: 'TABLE', s: 'A marble top on a gold PVD base.' },
  { t: .35, w: 'SEAT', s: 'Six chairs on steel frames.' },
  { t: .45, w: 'SET', s: 'Plates, cutlery and goblets in gold PVD.' },
  { t: .55, w: 'LIGHT', s: 'Ring pendant, sconces, a mirror in brass.' },
  { t: .65, w: 'JALI', s: 'Laser-cut screens with light behind.' },
  { t: .75, w: 'PATTI', s: 'Gold inlay strips trace the walls.' },
  { t: .86, w: 'ELEGANT', s: 'Simply elegant. All in steel, all by SVJ.' }
];

/* ---------------- palette ---------------- */
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const MAT = {
  gold: hex('#d8a84f'), marble: hex('#f4f0ea'), leather: hex('#b46a3a'), plate: hex('#fbf9f5'), dark: hex('#2b2a2e'),
  candle: hex('#f6f0e3'), emerald: hex('#2d5045'), blush: hex('#dba78c'), walnut: hex('#6e4429'), slab: hex('#5b3a27'), ceramic: hex('#efe5d6')
};
const LIGHT = (() => { const v = [.35, -.55, .76], l = Math.hypot(...v); return v.map(x => x / l); })();
const shade = (c, n, mat) => {
  const d = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
  let k = .6 + .45 * d;
  if (mat === 'gold') { k = .5 + .66 * d; if (n[2] > .9) k = 1.14; }
  return `rgb(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0})`;
};
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const rng = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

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
  const rnd = rng(seed), out = [];
  for (let k = 0; k < n; k++) {
    let x = lerp(x0, x1, rnd()), y = lerp(y0, y1, rnd()); const pts = [[x, y, z]]; let a = rnd() * 6.28;
    for (let i = 0; i < 9; i++) { a += (rnd() - .5) * 1.1; x += Math.cos(a) * (x1 - x0) * .06; y += Math.sin(a) * (y1 - y0) * .06; if (x < x0 || x > x1 || y < y0 || y > y1) break; pts.push([x, y, z]); }
    out.push({ pts, w: .4 + rnd() * 1.2, a: .1 + rnd() * .22 });
  }
  return out;
};
const topVeins = veins(-1.08, 1.08, -.48, .48, .7705, 10, 3);
const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
const PX = 200; // texture pixels per metre

/* chevron oak parquet (canvas y = world y, x = world x) */
const floorTex = mk(RX * 2 * PX, RY * 2 * PX, (x, w, h) => {
  const r = rng(11), oak = ['#c99c6b', '#be8f5f', '#d2a877', '#b8895a', '#c69660', '#cba06f'], cw = 64, ph = 22, sl = cw * .7;
  for (let c = 0; c * cw < w; c++) {
    const dir = c % 2 ? 1 : -1;
    for (let y = -sl - ph; y < h + sl; y += ph) {
      const yl = y + (dir > 0 ? 0 : sl), yr = y + (dir > 0 ? sl : 0);
      x.beginPath(); x.moveTo(c * cw, yl); x.lineTo(c * cw + cw, yr); x.lineTo(c * cw + cw, yr + ph); x.lineTo(c * cw, yl + ph); x.closePath();
      x.fillStyle = oak[(r() * oak.length) | 0]; x.fill();
      x.strokeStyle = 'rgba(70,40,18,.32)'; x.lineWidth = 1; x.stroke();
      x.strokeStyle = 'rgba(255,240,210,.10)'; x.beginPath(); x.moveTo(c * cw + 3, yl + 3 + (dir > 0 ? 2 : -2)); x.lineTo(c * cw + cw - 3, yr + 3); x.stroke();
    }
  }
  let g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,235,200,.10)'); g.addColorStop(1, 'rgba(60,30,10,.10)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  g = x.createLinearGradient(0, h, 0, h - 160); g.addColorStop(0, 'rgba(40,20,5,.38)'); g.addColorStop(1, 'rgba(40,20,5,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);   // AO at back wall
  g = x.createLinearGradient(0, 0, 160, 0); g.addColorStop(0, 'rgba(40,20,5,.34)'); g.addColorStop(1, 'rgba(40,20,5,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);    // AO at left wall
});

/* rug: rust field, cream borders, gold lozenge medallion (3.8 x 2.6 m) */
const RUG = [1.9, 1.3];
const rugTex = mk(RUG[0] * 2 * PX, RUG[1] * 2 * PX, (x, w, h) => {
  const r = rng(5);
  x.fillStyle = '#8f3d2b'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { x.fillStyle = r() > .5 ? 'rgba(255,220,190,.05)' : 'rgba(40,10,5,.07)'; x.fillRect(r() * w, r() * h, 2, 2); }
  const band = (m, col, lw) => { x.strokeStyle = col; x.lineWidth = lw; x.strokeRect(m, m, w - m * 2, h - m * 2); };
  band(18, '#ead9bd', 18); band(40, '#c99a4a', 4); band(56, '#5e2419', 14);
  for (let i = 0; 72 + i * 26 < w - 72; i++) { for (const yy of [56, h - 56]) { x.fillStyle = '#d8b46a'; x.beginPath(); const cx = 72 + i * 26; x.moveTo(cx, yy - 6); x.lineTo(cx + 6, yy); x.lineTo(cx, yy + 6); x.lineTo(cx - 6, yy); x.fill(); } }
  band(78, '#ead9bd', 3);
  const cx = w / 2, cy = h / 2;
  for (let k = 5; k >= 1; k--) {
    x.beginPath(); x.moveTo(cx - k * 58, cy); x.lineTo(cx, cy - k * 34); x.lineTo(cx + k * 58, cy); x.lineTo(cx, cy + k * 34); x.closePath();
    x.fillStyle = k % 2 ? '#a8492f' : '#7c3122'; x.fill(); x.strokeStyle = k % 2 ? '#e6cf9f' : '#c99a4a'; x.lineWidth = 3; x.stroke();
  }
  x.fillStyle = '#ead9bd'; x.beginPath(); x.arc(cx, cy, 16, 0, 7); x.fill();
  for (const [qx, qy] of [[130, 120], [w - 130, 120], [130, h - 120], [w - 130, h - 120]]) { x.strokeStyle = '#d6b066'; x.lineWidth = 3; x.beginPath(); x.moveTo(qx - 30, qy); x.lineTo(qx, qy - 22); x.lineTo(qx + 30, qy); x.lineTo(qx, qy + 22); x.closePath(); x.stroke(); }
  x.strokeStyle = 'rgba(234,217,189,.9)'; x.lineWidth = 2;
  for (let y = 8; y < h - 8; y += 7) { x.beginPath(); x.moveTo(0, y); x.lineTo(-0, y); x.moveTo(0, y); x.lineTo(9, y); x.moveTo(w, y); x.lineTo(w - 9, y); x.stroke(); }
});

/* walls (canvas y = 0 at the floor) */
const wallTex = (wm, a, b, aoRight, seed) => mk(wm * PX, RH * PX, (x, w, h) => {
  const r = rng(seed);
  let g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 1800; i++) { x.fillStyle = r() > .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.04)'; x.fillRect(r() * w, r() * h, 3, 3); }
  g = x.createLinearGradient(0, 0, 0, 90); g.addColorStop(0, 'rgba(10,5,0,.42)'); g.addColorStop(1, 'rgba(10,5,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, 90);
  g = aoRight ? x.createLinearGradient(w, 0, w - 150, 0) : x.createLinearGradient(0, 0, 150, 0); g.addColorStop(0, 'rgba(10,5,0,.32)'); g.addColorStop(1, 'rgba(10,5,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 0, w, 16);  // skirting
  x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(0, 16, w, 2);
});
const backTex = wallTex(RX * 2, '#24433a', '#346052', false, 21);
const leftTex = wallTex(RY * 2, '#cf967a', '#e7bfa5', true, 22);

/* jali texture (gold, holes transparent) */
const jaliTex = mk(256, 512, (x, w, h) => {
  const C = 64, g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#ecc77c'); g.addColorStop(.5, '#c9953f'); g.addColorStop(1, '#a87a32');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'destination-out';
  for (let r = 0; r < 8; r++) for (let q = 0; q < 4; q++) {
    const cx = q * C + C / 2, cy = r * C + C / 2;
    x.beginPath();
    for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2, rr = C * .36 * (.78 + .22 * Math.cos(8 * a)); i ? x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : x.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    x.fill();
    x.globalCompositeOperation = 'source-over'; x.fillStyle = '#c9953f'; x.beginPath(); x.arc(cx, cy, C * .08, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out';
    x.beginPath(); x.moveTo(q * C, r * C - C * .1); x.lineTo(q * C + C * .1, r * C); x.lineTo(q * C, r * C + C * .1); x.lineTo(q * C - C * .1, r * C); x.fill();
  }
});

/* film grain + drifting motes */
const grain = mk(180, 180, (x, w, h) => { const d = x.createImageData(w, h), r = rng(9); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 22; } x.putImageData(d, 0, 0); });
const motes = (() => { const r = rng(31); return Array.from({ length: 54 }, () => ({ x: r(), y: r(), s: .6 + r() * 1.8, v: .3 + r(), ph: r() * 6.28 })); })();

/* ---------------- camera: true perspective, so you can sit at the table ---------------- */
let W = 0, H = 0, dpr = 1, narrow = false;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
let E = [0, 0, 10], R = [1, 0, 0], U = [0, 1, 0], Fw = [0, 0, -1], foc = 800, ccx = 0, ccy = 0;
const cam = { S: 80 };
const NEAR = .06;
function look(eye, tgt, up) { E = eye; Fw = nrm(sub(tgt, eye)); R = nrm(cross(Fw, up)); U = cross(R, Fw); }
const camSp = p => { const v = sub(p, E); return [dot(v, R), dot(v, U), dot(v, Fw)]; };
const scr = c => [ccx + foc * c[0] / c[2], ccy - foc * c[1] / c[2], c[2]];
const proj = p => { const c = camSp(p); if (c[2] < NEAR) c[2] = NEAR; return scr(c); };
const front = p => camSp(p)[2] > NEAR;
const sAt = p => foc / Math.max(NEAR, camSp(p)[2]);       // pixels per metre at a point
function clipPoly(pts) {
  const c = pts.map(camSp), o = [];
  for (let i = 0; i < c.length; i++) {
    const a = c[i], b = c[(i + 1) % c.length], ia = a[2] >= NEAR, ib = b[2] >= NEAR;
    if (ia) o.push(a);
    if (ia !== ib) { const t = (NEAR - a[2]) / (b[2] - a[2]); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]); }
  }
  return o.map(scr);
}

/* ---------------- drawing ---------------- */
function poly(pts, fill, stroke, lw = 1) {
  if (!pts || pts.length < 2) return;
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
const poly3 = (pts, fill, stroke, lw) => { const q = clipPoly(pts); if (q.length >= 3) poly(q, fill, stroke, lw); return q; };
function segClip(a, b) {
  let A = camSp(a), B = camSp(b);
  if (A[2] < NEAR && B[2] < NEAR) return null;
  if (A[2] < NEAR) { const t = (NEAR - A[2]) / (B[2] - A[2]); A = A.map((v, i) => v + (B[i] - v) * t); }
  else if (B[2] < NEAR) { const t = (NEAR - B[2]) / (A[2] - B[2]); B = B.map((v, i) => v + (A[i] - v) * t); }
  return [scr(A), scr(B)];
}
function path3(pts, col, w, dash, close) {
  const P = close ? [...pts, pts[0]] : pts;
  ctx.beginPath(); let last = null;
  for (let i = 0; i < P.length - 1; i++) {
    const s = segClip(P[i], P[i + 1]); if (!s) { last = null; continue; }
    if (!last || Math.abs(last[0] - s[0][0]) + Math.abs(last[1] - s[0][1]) > .5) ctx.moveTo(s[0][0], s[0][1]);
    ctx.lineTo(s[1][0], s[1][1]); last = s[1];
  }
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
}
const line3 = (a, b, col, w, dash) => path3([a, b], col, w, dash);

/* perspective texture mapping: the plane o, o+u, o+v is cut into small cells, each drawn as two affine triangles */
function tri(img, s0, s1, s2, d0, d1, d2) {
  const den = (s1[0] - s0[0]) * (s2[1] - s0[1]) - (s2[0] - s0[0]) * (s1[1] - s0[1]); if (!den) return;
  const A = ((d1[0] - d0[0]) * (s2[1] - s0[1]) - (d2[0] - d0[0]) * (s1[1] - s0[1])) / den;
  const C = ((d2[0] - d0[0]) * (s1[0] - s0[0]) - (d1[0] - d0[0]) * (s2[0] - s0[0])) / den;
  const B = ((d1[1] - d0[1]) * (s2[1] - s0[1]) - (d2[1] - d0[1]) * (s1[1] - s0[1])) / den;
  const D = ((d2[1] - d0[1]) * (s1[0] - s0[0]) - (d1[1] - d0[1]) * (s2[0] - s0[0])) / den;
  const Ex = d0[0] - A * s0[0] - C * s0[1], Fy = d0[1] - B * s0[0] - D * s0[1];
  const mx = (d0[0] + d1[0] + d2[0]) / 3, my = (d0[1] + d1[1] + d2[1]) / 3, g = p => { const dx = p[0] - mx, dy = p[1] - my, l = Math.hypot(dx, dy) || 1; return [p[0] + dx / l * .7, p[1] + dy / l * .7]; };
  const e0 = g(d0), e1 = g(d1), e2 = g(d2);
  ctx.save(); ctx.beginPath(); ctx.moveTo(e0[0], e0[1]); ctx.lineTo(e1[0], e1[1]); ctx.lineTo(e2[0], e2[1]); ctx.closePath(); ctx.clip();
  ctx.setTransform(dpr * A, dpr * B, dpr * C, dpr * D, dpr * Ex, dpr * Fy);
  const bx = Math.max(0, Math.floor(Math.min(s0[0], s1[0], s2[0]) - 2)), by = Math.max(0, Math.floor(Math.min(s0[1], s1[1], s2[1]) - 2));
  const bw = Math.min(img.width - bx, Math.ceil(Math.max(s0[0], s1[0], s2[0]) + 2) - bx), bh = Math.min(img.height - by, Math.ceil(Math.max(s0[1], s1[1], s2[1]) + 2) - by);
  if (bw > 0 && bh > 0) ctx.drawImage(img, bx, by, bw, bh, bx, by, bw, bh);
  ctx.restore();
}
function tex3(img, o, u, v, sx = 0, sy = 0, sw = img.width, sh = img.height, alpha = 1, nx = 8, ny = 6) {
  const far = E[2] > RH * 1.6; if (far) { nx = Math.min(nx, 3); ny = Math.min(ny, 3); }
  const g = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const a = i / nx, b = j / ny, w = [o[0] + (u[0] - o[0]) * a + (v[0] - o[0]) * b, o[1] + (u[1] - o[1]) * a + (v[1] - o[1]) * b, o[2] + (u[2] - o[2]) * a + (v[2] - o[2]) * b];
    const c = camSp(w); g.push({ ok: c[2] > NEAR, p: c[2] > NEAR ? scr(c) : null, s: [sx + sw * a, sy + sh * b] });
  }
  ctx.save(); ctx.globalAlpha = alpha;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const q00 = g[j * (nx + 1) + i], q10 = g[j * (nx + 1) + i + 1], q01 = g[(j + 1) * (nx + 1) + i], q11 = g[(j + 1) * (nx + 1) + i + 1];
    if (!(q00.ok && q10.ok && q01.ok && q11.ok)) continue;
    tri(img, q00.s, q10.s, q11.s, q00.p, q10.p, q11.p); tri(img, q00.s, q11.s, q01.s, q00.p, q11.p, q01.p);
  }
  ctx.restore();
}
function text3(str, o, u, v, hm, col, alpha) {   // text lying in a plane; hm = letter height in metres
  if (!front(o) || !front(u) || !front(v)) return;
  const P = proj(o), Uu = proj(u), V = proj(v), k = hm / 40;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.setTransform(dpr * (Uu[0] - P[0]) * k, dpr * (Uu[1] - P[1]) * k, dpr * (P[0] - V[0]) * k, dpr * (P[1] - V[1]) * k, dpr * P[0], dpr * P[1]);
  ctx.font = '500 40px "JetBrains Mono", monospace'; ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(str, 0, 0); ctx.restore();
}
function renderFaces(faces, alpha = 1, outline = 'rgba(35,22,12,.2)') {
  const list = [];
  for (const f of faces) {
    let cx = 0, cy = 0, cz = 0; f.p.forEach(q => { cx += q[0]; cy += q[1]; cz += q[2]; }); const n = f.p.length;
    if (f.n[0] * (E[0] - cx / n) + f.n[1] * (E[1] - cy / n) + f.n[2] * (E[2] - cz / n) <= 1e-5) continue;
    const pp = clipPoly(f.p); if (pp.length < 3) continue;
    let d = 0; pp.forEach(p => d += p[2]); list.push({ pp, d: d / pp.length - (f.bias || 0), f });
  }
  list.sort((a, b) => b.d - a.d);
  ctx.globalAlpha = alpha; ctx.lineJoin = 'round';
  for (const { pp, f } of list) poly(pp, shade(MAT[f.mat], f.n, f.mat), f.soft ? null : outline, .6);
  ctx.globalAlpha = 1;
}

/* ---------------- frame ---------------- */
let prog = 0, sp = 0, mx = 0, my = 0, smx = 0, smy = 0;
const read = () => { const r = sec.getBoundingClientRect(); prog = clamp(-r.top / (r.height - innerHeight)); };
addEventListener('scroll', read, { passive: true });
addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
function size() { dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; narrow = W < 760; }
addEventListener('resize', size); new ResizeObserver(size).observe(cv);

/* soft blob in a horizontal plane (contact shadows, light pools) */
function blob(cx, cy, z, rx, ry, col, a) {
  if (!front([cx, cy, z]) || !front([cx + rx, cy, z]) || !front([cx, cy + ry, z]) || !front([cx - rx, cy - ry, z])) return;
  const P = proj([cx, cy, z]), Uu = proj([cx + rx, cy, z]), V = proj([cx, cy + ry, z]);
  ctx.save(); ctx.setTransform(dpr * (Uu[0] - P[0]), dpr * (Uu[1] - P[1]), dpr * (V[0] - P[0]), dpr * (V[1] - P[1]), dpr * P[0], dpr * P[1]);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.55, `rgba(${col},${a * .5})`); g.addColorStop(1, `rgba(${col},0)`);
  ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
}
const glowAt = (q, r, col, a) => { if (!(r > 0)) return; const g = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fillRect(q[0] - r, q[1] - r, r * 2, r * 2); };
const gl3 = (p, rm, col, a) => { if (front(p)) glowAt(proj(p), rm * sAt(p), col, a); };
const ring3 = (cx, cy, cz, r, plane, n = 48) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n * 6.283; o.push(plane === 'xy' ? [cx + Math.cos(t) * r, cy + Math.sin(t) * r, cz] : plane === 'xz' ? [cx + Math.cos(t) * r, cy, cz + Math.sin(t) * r] : [cx, cy + Math.cos(t) * r, cz + Math.sin(t) * r]); } return o; };

/* layout, arranged so it all reads from the seat */
const WIN = { y0: .95, y1: 1.85, z0: .6, zc: 1.85, r: .45 };
const WY = (WIN.y0 + WIN.y1) / 2;
const winShape = (x = -RX + .006) => { const o = [[x, WIN.y0, WIN.z0], [x, WIN.y1, WIN.z0], [x, WIN.y1, WIN.zc]]; for (let i = 0; i <= 24; i++) { const t = i / 24 * Math.PI; o.push([x, WY + Math.cos(t) * WIN.r, WIN.zc + Math.sin(t) * WIN.r]); } return o; };
const skyline = (() => { const r = rng(17), o = []; let y = WIN.y0 - .05; while (y < WIN.y1 + .05) { const w = .05 + r() * .12, hh = .12 + r() * .38; o.push([y, w, hh, r() > .75]); y += w; } return o; })();
const JX = [-1.85, .35];                  // back-wall jali
const SB = [.75, 1.85], MIR = [1.3, 1.42, .36], SCON = [-2.35, 1.3], PLANT = [-2.5, 2.12];
const ME = 1;                             // index of the chair you sit in (not drawn)
const SEAT = [.45, -1.85, 1.3], AIM = [-.6, 2.5, .85];
let visT = -1;

function draw(p, time) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const fly = easeIO(seg(p, ...ST.tilt)), wallsK = easeOut(seg(p, ...ST.walls)), k = easeIO(seg(p, .07, .2));
  const nk = easeIO(seg(p, ...ST.warm));
  const lk = seg(p, ...ST.light), jk = seg(p, ...ST.jali), pk = seg(p, ...ST.patti);
  const day = clamp(p / .8);

  /* ---------- camera: overhead plan → swoop in → seated at the table ---------- */
  foc = narrow ? (H / 2) / Math.tan(44 * Math.PI / 180) : (W / 2) / Math.tan(38 * Math.PI / 180);
  const boxW = narrow ? W * .92 : W * .6, boxH = narrow ? H * .5 : H * .8;
  const Hh = Math.max(4.1 * foc / (boxW / 2), 3.6 * foc / (boxH / 2));
  const sw = Math.sin(Math.PI * fly), br = reduce ? 0 : Math.sin(time * .0009) * .008 * fly;
  const eye = lerp3([0, -.25, Hh], SEAT, fly).map((v, i) => v + [0, -3.4, .6][i] * sw + (i === 2 ? br : 0));
  const tf = easeIO(seg(p, .07, ST.tilt[1] - .02));
  const aim = lerp3([0, -.25, 0], AIM, tf).map((v, i) => v + [smx * .9, 0, -smy * .5][i] * fly + (i === 0 ? (reduce ? 0 : Math.sin(time * .00022) * .12 * fly) : 0));
  look(eye, aim, nrm(lerp3([0, 1, 0], [0, 0, 1], clamp(fly * 1.5))));
  ccx = narrow ? W * .5 : lerp(W * .63, W * .56, fly); ccy = narrow ? lerp(H * .64, H * .6, fly) : lerp(H * .54, H * .5, fly);
  cam.S = foc / Math.max(1, Math.hypot(...sub(E, [0, .3, .9])));
  const inside = E[2] < RH - .1;

  /* ---------- background: blueprint → warm charcoal → night ---------- */
  const bg = mix(mix([16, 30, 52], [30, 25, 21], k), [20, 17, 26], nk);
  ctx.fillStyle = rgb(bg); ctx.fillRect(0, 0, W, H);
  if (k < 1) {
    ctx.strokeStyle = `rgba(120,170,230,${.12 * (1 - k)})`; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 28) { ctx.beginPath(); ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 28) { ctx.beginPath(); ctx.moveTo(0, y + .5); ctx.lineTo(W, y + .5); ctx.stroke(); }
    ctx.strokeStyle = `rgba(120,170,230,${.22 * (1 - k)})`;
    for (let x = 0; x < W; x += 140) { ctx.beginPath(); ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 140) { ctx.beginPath(); ctx.moveTo(0, y + .5); ctx.lineTo(W, y + .5); ctx.stroke(); }
  }
  if (k > 0 && fly < 1) {   // warm halo behind the model while it is seen from outside
    const c = proj([0, 0, 1]), R2 = Math.min(W, H) * .55;
    glowAt(c, R2, '201,149,63', .35 * k * (1 - fly));
    for (const m of motes) { const yy = ((m.y - time * .00002 * m.v) % 1 + 1) % 1; ctx.fillStyle = `rgba(214,170,90,${(.2 + .3 * Math.sin(time * .002 * m.v + m.ph)) * k * (1 - fly)})`; ctx.beginPath(); ctx.arc(m.x * W, yy * H, m.s, 0, 7); ctx.fill(); }
  }

  /* ---------- base + floor ---------- */
  const floorK = seg(p, .1, .2);
  if (floorK > 0) {
    if (!inside) { blob(0, 0, -.35, RX * 1.45, RY * 1.5, '0,0,0', .4 * floorK * (1 - fly)); renderFaces(box(-RX - .14, RX, -RY, RY + .14, -.32, 0, 'slab'), floorK); line3([-RX - .14, -RY, -.001], [RX, -RY, -.001], '#e0b665', Math.max(1.5, cam.S * .022)); line3([RX, -RY, -.001], [RX, RY + .14, -.001], '#e0b665', Math.max(1.5, cam.S * .022)); }
    tex3(floorTex, [-RX, -RY, 0], [RX, -RY, 0], [-RX, RY, 0], 0, 0, floorTex.width, floorTex.height, floorK, 14, 12);
  }
  const rk = easeOut(seg(p, ...ST.rug));
  if (rk > 0) {
    const xe = lerp(-RUG[0], RUG[0], rk);
    tex3(rugTex, [-RUG[0], -RUG[1], .004], [xe, -RUG[1], .004], [-RUG[0], RUG[1], .004], 0, 0, Math.max(1, rugTex.width * rk), rugTex.height, 1, 8, 6);
    if (rk < 1) { line3([xe, -RUG[1], .06], [xe, RUG[1], .06], '#6e2a1c', Math.max(4, cam.S * .12)); line3([xe, -RUG[1], .06], [xe, RUG[1], .06], '#a8492f', Math.max(2, cam.S * .06)); }
  }
  /* sunlight through the window across the floor */
  const sunA = wallsK >= 1 ? (1 - nk) * (.6 - .2 * day) : 0;
  if (sunA > 0) {
    const d = [1, -.38, -.8], toF = ([x, y, z]) => [x - z / d[2] * d[0], y - z / d[2] * d[1], .006];
    ctx.save(); poly3([[-RX, -RY, 0], [RX, -RY, 0], [RX, RY, 0], [-RX, RY, 0]]); ctx.clip();
    const patch = winShape(-RX).map(toF);
    ctx.globalCompositeOperation = 'soft-light'; poly3(patch, `rgba(255,236,190,${sunA})`); ctx.globalCompositeOperation = 'source-over';
    poly3(patch, `rgba(255,214,150,${sunA * .35})`);
    line3(toF([-RX, WY, WIN.z0]), toF([-RX, WY, WIN.zc + WIN.r]), `rgba(120,70,30,${sunA * .35})`, Math.max(1.5, cam.S * .03));
    line3(toF([-RX, WIN.y0, WIN.zc]), toF([-RX, WIN.y1, WIN.zc]), `rgba(120,70,30,${sunA * .35})`, Math.max(1.5, cam.S * .03));
    ctx.restore();
  }

  /* ---------- walls + ceiling ---------- */
  const h = RH * wallsK + .02;
  if (wallsK > 0) {
    renderFaces(box(-RX - .14, RX, RY, RY + .14, 0, h, 'emerald'));
    tex3(backTex, [-RX, RY, 0], [RX, RY, 0], [-RX, RY, h], 0, 0, backTex.width, Math.max(1, backTex.height * h / RH), 1, 12, 5);
    renderFaces(box(-RX - .14, -RX, -RY, RY + .14, 0, h, 'blush'));
    tex3(leftTex, [-RX, -RY, 0], [-RX, RY, 0], [-RX, -RY, h], 0, 0, leftTex.width, Math.max(1, leftTex.height * h / RH), 1, 10, 5);
  } else {
    ctx.lineCap = 'square';
    path3([[-RX - .07, -RY, 0], [-RX - .07, RY + .07, 0], [RX, RY + .07, 0]], 'rgba(190,220,255,.95)', Math.max(3, foc / Hh * .14));
  }
  if (inside) {
    const ck2 = seg(E[2], RH - .1, RH - .9);
    poly3([[-RX, -RY, RH], [RX, -RY, RH], [RX, RY, RH], [-RX, RY, RH]], `rgba(214,200,182,${ck2})`);
    line3([-RX, RY, RH - .01], [RX, RY, RH - .01], `rgba(184,136,58,${ck2})`, 2); line3([-RX, -RY, RH - .01], [-RX, RY, RH - .01], `rgba(184,136,58,${ck2})`, 2);
  }

  /* window: arched opening, sky runs day → sunset → night */
  if (wallsK >= .98) {
    const ph = day < .6 ? day / .6 : 1, skyT = mix(mix([150, 196, 226], [240, 160, 118], ph), [26, 30, 62], nk), skyB = mix(mix([248, 228, 196], [250, 206, 140], ph), [70, 48, 78], nk);
    ctx.save(); const sh = poly3(winShape()); ctx.clip();
    const top = proj([-RX, WY, WIN.zc + WIN.r]), bot = proj([-RX, WY, WIN.z0]);
    const g = ctx.createLinearGradient(top[0], top[1], bot[0], bot[1]); g.addColorStop(0, rgb(skyT)); g.addColorStop(1, rgb(skyB)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const sunP = [-RX, WY + .15, lerp(2.05, .95, ph)];
    if (nk < 1) { gl3(sunP, .5, '255,236,190', .7 * (1 - nk)); const q = proj(sunP); ctx.fillStyle = `rgba(255,246,222,${1 - nk})`; ctx.beginPath(); ctx.arc(q[0], q[1], .12 * sAt(sunP), 0, 7); ctx.fill(); }
    if (nk > 0) { const mp = [-RX, WY - .18, 2.05], q = proj(mp); ctx.fillStyle = `rgba(250,240,215,${nk})`; ctx.beginPath(); ctx.arc(q[0], q[1], .07 * sAt(mp), 0, 7); ctx.fill(); }
    for (const [y, w, hh, dome] of skyline) {
      const c = mix([150, 104, 108], [28, 22, 40], nk);
      poly3([[-RX, y, WIN.z0], [-RX, y + w, WIN.z0], [-RX, y + w, WIN.z0 + hh], [-RX, y, WIN.z0 + hh]], rgb(c, .85));
      if (dome) { const q = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; q.push([-RX, y + w / 2 + Math.cos(a) * w / 2, WIN.z0 + hh + Math.sin(a) * w * .7]); } poly3(q, rgb(c, .85)); }
      if (nk > .3) { const lw = proj([-RX, y + w * .5, WIN.z0 + hh * .6]); ctx.fillStyle = `rgba(255,210,130,${nk})`; ctx.fillRect(lw[0] - 1, lw[1] - 1, 2, 2); }
    }
    ctx.restore();
    path3(winShape(), '#a87a32', Math.max(3, cam.S * .06), null, true); path3(winShape(), '#f0d08e', Math.max(1, cam.S * .015), null, true);
    line3([-RX + .006, WY, WIN.z0], [-RX + .006, WY, WIN.zc + WIN.r], '#b8883a', Math.max(1.5, cam.S * .025)); line3([-RX + .006, WIN.y0, WIN.zc], [-RX + .006, WIN.y1, WIN.zc], '#b8883a', Math.max(1.5, cam.S * .025));
    renderFaces(box(-RX, -RX + .14, WIN.y0 - .06, WIN.y1 + .06, WIN.z0 - .06, WIN.z0, 'marble'));
  }

  /* jali on the back wall, light behind */
  const J = { o: [JX[0], RY - .02, .14], u: [JX[1], RY - .02, .14], v: [JX[0], RY - .02, 2.62] };
  { const e = easeOut(jk);
    if (e > 0 && wallsK >= 1) {
      const top = lerp(J.o[2], J.v[2], e), qd = [J.o, J.u, [J.u[0], J.u[1], top], [J.o[0], J.o[1], top]];
      const c1 = [(J.o[0] + J.u[0]) / 2, RY - .02, (J.o[2] + top) / 2];
      poly3(qd, `rgba(255,214,150,${.95 * e})`); ctx.save(); poly3(qd); ctx.clip(); gl3(c1, 1.4, '255,180,100', .5 * e); ctx.restore();
      const sh = jaliTex.height * e;
      tex3(jaliTex, J.o, J.u, [J.o[0], J.o[1], top], 0, jaliTex.height - sh, jaliTex.width, Math.max(1, sh), 1, 4, 6);
      path3(qd, '#a87a32', Math.max(2, cam.S * .04), null, true);
    } }
  /* patti strips */
  if (pk > 0 && wallsK >= 1) {
    const strips = [
      [[-RX, RY - .01, 2.78], [RX, RY - .01, 2.78]], [[-RX, RY - .01, .24], [RX, RY - .01, .24]],
      [[-2.05, RY - .01, .24], [-2.05, RY - .01, 2.78]], [[.55, RY - .01, .24], [.55, RY - .01, 2.78]], [[2.2, RY - .01, .24], [2.2, RY - .01, 2.78]],
      [[-RX + .01, -RY, 2.78], [-RX + .01, RY, 2.78]], [[-RX + .01, -RY, .24], [-RX + .01, RY, .24]],
      [[-RX + .01, .7, .24], [-RX + .01, .7, 2.78]], [[-RX + .01, 2.1, .24], [-RX + .01, 2.1, 2.78]], [[-RX + .01, -.6, .24], [-RX + .01, -.6, 2.78]],
      [[-2.15, -1.6, .005], [2.15, -1.6, .005]], [[-2.15, 1.6, .005], [2.15, 1.6, .005]], [[-2.15, -1.6, .005], [-2.15, 1.6, .005]], [[2.15, -1.6, .005], [2.15, 1.6, .005]]
    ];
    strips.forEach((st, i) => {
      const e = easeOut(clamp((pk - i * .035) / .45)); if (e <= 0) return;
      const b = st[0].map((v, j) => lerp(v, st[1][j], e)), wpx = Math.max(1.6, .035 * sAt(b));
      line3(st[0], b, '#b8883a', Math.min(wpx, 9)); line3(st[0], b, 'rgba(255,236,190,.75)', Math.min(wpx * .25, 3));
      if (e < 1 && front(b)) glowAt(proj(b), 14, '255,225,160', .9);
    });
  }

  /* round brass mirror + sconces */
  const glows = [];
  if (lk > 0 && wallsK >= 1) {
    const me = back(clamp(lk * 1.5), 1.2), mr = MIR[2] * me;
    if (mr > 0) {
      const disc = ring3(MIR[0], RY - .012, MIR[1], mr, 'xz');
      const a = proj([MIR[0] - mr, RY, MIR[1] + mr]), b = proj([MIR[0] + mr, RY, MIR[1] - mr]);
      const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, '#f3ead9'); g.addColorStop(.45, '#bfc6c2'); g.addColorStop(.5, '#e9efe9'); g.addColorStop(1, '#8e9894');
      poly3(disc, g); path3(disc, '#a87a32', Math.max(3, .07 * sAt([MIR[0], RY, MIR[1]]))); path3(ring3(MIR[0], RY - .014, MIR[1], mr, 'xz'), '#f0d08e', Math.max(1, .015 * sAt([MIR[0], RY, MIR[1]])));
    }
    for (const x of SCON) {
      const e = back(clamp(lk * 1.6)); if (e <= 0) continue;
      renderFaces(moved(cyl(x, RY - .12, 2.12, 2.46, .09, 'gold', 20), 0, 0, 0, e, x, RY - .12, 2.3));
      renderFaces(moved(box(x - .02, x + .02, RY - .1, RY, 2.26, 2.34, 'gold'), 0, 0, 0, e, x, RY - .05, 2.3));
      glows.push([[x, RY - .1, 2.3], .9, .32 * clamp(lk * 1.4)]);
    }
  }

  /* ---------- contact shadows ---------- */
  const tk = seg(p, ...ST.table), ck = seg(p, ...ST.chairs), wk = seg(p, ...ST.ware);
  if (tk > 0) blob(0, 0, .008, 1.4 * clamp(tk * 2), .78 * clamp(tk * 2), '45,22,10', .38 * easeOut(tk));
  chairSpots.forEach(([x, y], i) => { if (i === ME) return; const e = clamp((ck - i * .08) / .5); if (e > 0) blob(x * (1 + (1 - e) * 1.2), y * (1 + (1 - e) * 1.4), .008, .34, .34, '45,22,10', .34 * e); });
  if (lk > 0) { blob((SB[0] + SB[1]) / 2, RY - .25, .008, .75, .35, '30,15,5', .35 * clamp(lk * 2)); blob(PLANT[0], PLANT[1], .008, .4, .4, '30,15,5', .35 * clamp(lk * 2)); }

  /* ---------- blueprint plan overlay ---------- */
  const planA = 1 - seg(p, .16, .26);
  if (planA > 0) {
    const dc = Math.max(seg(p, ...ST.draw), visT < 0 ? 0 : clamp((time - visT) / 1800));
    const col = `rgba(175,210,255,${planA})`, faint = `rgba(175,210,255,${planA * .35})`;
    const Rr = (x0, y0, x1, y1, c, w, dash) => path3([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], c, w, dash, true);
    const grow = (a, b) => clamp((dc - a) / (b - a));
    ctx.lineDashOffset = -time * .02;
    { const e = grow(0, .25); path3([[RX, -RY, 0], [RX, lerp(-RY, RY, e), 0]], col, 1.4); path3([[-RX, -RY, 0], [lerp(-RX, RX, e), -RY, 0]], col, 1.4); }
    if (dc > .1) {
      ctx.save(); poly3([[-RX - .14, -RY, 0], [-RX, -RY, 0], [-RX, RY, 0], [RX, RY, 0], [RX, RY + .14, 0], [-RX - .14, RY + .14, 0]]); ctx.clip();
      for (let i = -40; i < 40; i++) line3([-RX - .3 + i * .12, -RY - .3, 0], [-RX - .3 + i * .12 + 6, -RY - .3 + 6, 0], faint, 1);
      ctx.restore();
    }
    if (dc > .2) Rr(-RUG[0], -RUG[1], RUG[0], RUG[1], faint, 1, [8, 6]);
    if (dc > .28) { Rr(-1.1, -.5, 1.1, .5, col, 1.4); line3([-1.1, -.5, 0], [1.1, .5, 0], faint, 1); line3([-1.1, .5, 0], [1.1, -.5, 0], faint, 1); }
    if (dc > .36) chairSpots.forEach(([x, y, r], i) => { if (dc < .36 + i * .04) return; const c = Math.cos(r), s = Math.sin(r), P = (u, v) => [x + u * c - v * s, y + u * s + v * c, 0];
      path3([P(-.22, -.2), P(.22, -.2), P(.22, .22), P(-.22, .22)], i === ME ? 'rgba(232,194,122,' + planA + ')' : col, i === ME ? 2 : 1.1, null, true); line3(P(-.22, -.16), P(.22, -.16), i === ME ? 'rgba(232,194,122,' + planA + ')' : col, 2.2); });
    if (dc > .55) path3(ring3(0, 0, 0, .6, 'xy'), col, 1, [3, 5]);
    if (dc > .6) { line3([JX[0], RY - .2, 0], [JX[1], RY - .2, 0], col, 2);
      for (let x = JX[0]; x < JX[1] - .1; x += .22) path3([[x, RY - .2, 0], [x + .11, RY - .32, 0], [x + .22, RY - .2, 0]], faint, 1); }
    if (dc > .66) { for (const dx of [-.05, 0, .05]) line3([-RX - .07 + dx, WIN.y0, 0], [-RX - .07 + dx, WIN.y1, 0], col, 1); }
    if (dc > .72) { Rr(SB[0], RY - .46, SB[1], RY - .04, col, 1.2); line3([SB[0], RY - .46, 0], [SB[1], RY - .04, 0], faint, 1);
      path3(ring3(PLANT[0], PLANT[1], 0, .22, 'xy', 24), col, 1.1); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; line3([PLANT[0], PLANT[1], 0], [PLANT[0] + Math.cos(a) * .42, PLANT[1] + Math.sin(a) * .42, 0], faint, 1); } }
    if (dc > .8) {
      line3([-RX, -RY - .5, 0], [RX, -RY - .5, 0], col, 1); line3([-RX - .5, -RY, 0], [-RX - .5, RY, 0], col, 1);
      for (const x of [-RX, RX]) line3([x, -RY - .6, 0], [x, -RY - .4, 0], col, 1.2);
      for (const y of [-RY, RY]) line3([-RX - .6, y, 0], [-RX - .4, y, 0], col, 1.2);
      text3('6000', [0, -RY - .74, 0], [1, -RY - .74, 0], [0, -RY - .74 + 1, 0], .2, col, 1);
      text3('5000', [-RX - .76, 0, 0], [-RX - .76, 1, 0], [-RX - .76 - 1, 0, 0], .2, col, 1);
    }
    if (dc > .9) {
      text3('DINING TABLE', [0, 0, .001], [1, 0, .001], [0, 1, .001], .12, col, 1);
      text3('JALI SCREEN', [(JX[0] + JX[1]) / 2, RY - .55, .001], [(JX[0] + JX[1]) / 2 + 1, RY - .55, .001], [(JX[0] + JX[1]) / 2, RY + .45, .001], .11, col, 1);
      text3('YOUR SEAT', [.55, -1.42, .001], [1.55, -1.42, .001], [.55, -.42, .001], .1, `rgba(232,194,122,${planA})`, 1);
      text3('SIDEBOARD', [1.3, RY - .7, .001], [2.3, RY - .7, .001], [1.3, RY + .3, .001], .1, col, 1);
      text3('SVJ · DINING ROOM · 1:50', [RX - 1.15, -RY - .74, 0], [RX - .15, -RY - .74, 0], [RX - 1.15, -RY + .26, 0], .11, col, 1);
    }
    ctx.lineDashOffset = 0;
  }

  /* ---------- furniture, depth-sorted ---------- */
  const groups = [];
  if (tk > 0) {
    const e = back(tk, 1.3), drop = (1 - e) * 3.2, rot = (1 - easeOut(tk)) * .5;
    let f = [];
    for (const x of [-.62, .62]) { f.push(...cyl(x, 0, 0, .02, .26, 'gold', 28, .2)); f.push(...cyl(x, 0, .02, .7, .045, 'gold', 16)); }
    f.push(...box(-.7, .7, -.04, .04, .66, .7, 'gold'));
    const top = box(-1.1, 1.1, -.5, .5, .7, .77, 'marble'); top.forEach(t => t.bias = .6); f.push(...top);
    f = f.map(F => ({ ...F, p: F.p.map(([x, y, z]) => { const c = Math.cos(rot), s = Math.sin(rot); return [x * c - y * s, x * s + y * c, z + drop]; }) }));
    const ware = [];
    if (wk > 0) {
      [[.55, -.32], [-.55, -.32], [-.55, .32], [.55, .32], [-.85, 0], [.85, 0]].forEach(([x, y], i) => {
        const e2 = back(clamp((wk - i * .07) / .45), 1.4); if (e2 <= 0) return; const dz = (1 - e2) * 1.2;
        ware.push(...moved(cyl(x, y, .771, .782, .13, 'plate', 32), 0, 0, dz), ...moved(cyl(x, y, .782, .786, .085, 'gold', 28), 0, 0, dz));
        const sideX = Math.abs(y) > .1;
        for (const o of [-.19, .19, .23]) { const [bx, by] = sideX ? [x + o, y] : [x, y + o]; ware.push(...moved(box(bx - (sideX ? .008 : .085), bx + (sideX ? .008 : .085), by - (sideX ? .085 : .008), by + (sideX ? .085 : .008), .771, .776, 'gold'), 0, 0, dz)); }
        const gx = sideX ? x + .17 : x + (x > 0 ? -.16 : .16), gy = sideX ? y + (y > 0 ? .17 : -.17) * -1 : y + .17;
        ware.push(...moved(cyl(gx, gy, .771, .79, .03, 'gold', 16), 0, 0, dz), ...moved(cyl(gx, gy, .79, .87, .008, 'gold', 8), 0, 0, dz), ...moved(cyl(gx, gy, .87, .93, .035, 'gold', 16), 0, 0, dz));
      });
      const ec = back(clamp((wk - .45) / .5)); if (ec > 0) {
        const dz = (1 - ec) * 1.5;
        ware.push(...moved(cyl(0, 0, .771, .95, .07, 'gold', 22), 0, 0, dz), ...moved(cyl(0, 0, .95, 1.0, .035, 'gold', 14), 0, 0, dz));
        for (const x of [-.3, .3]) ware.push(...moved(cyl(x, 0, .771, .8, .03, 'gold', 12), 0, 0, dz), ...moved(cyl(x, 0, .8, 1.0, .014, 'candle', 10), 0, 0, dz));
      }
    }
    ware.forEach(w => w.bias = 1.2);
    groups.push({ a: [0, 0, .4], f: [...f, ...ware], veins: tk >= 1, flame: wk > .9 ? [[-.3, 0, 1.03], [.3, 0, 1.03]] : null });
  }
  chairSpots.forEach(([x, y, r], i) => {
    if (i === ME) return;
    const e = back(clamp((ck - i * .08) / .5), 1.2); if (e <= 0) return;
    const sx = x * (1 + (1 - e) * 1.2), sy = y * (1 + (1 - e) * 1.4);
    groups.push({ a: [sx, sy, .4], f: chair(sx, sy, r + (1 - e) * .8) });
  });
  if (lk > 0) {
    const e = easeOut(clamp(lk * 1.4)), dx = (1 - e) * 2.4, f = [], m = (SB[0] + SB[1]) / 2;
    for (const x of [SB[0] + .06, SB[1] - .06]) for (const y of [RY - .42, RY - .08]) f.push(...box(x - .02, x + .02, y - .02, y + .02, 0, .14, 'gold'));
    f.push(...box(SB[0], SB[1], RY - .46, RY - .04, .14, .8, 'walnut'));
    const tp = box(SB[0] - .02, SB[1] + .02, RY - .48, RY - .02, .8, .83, 'gold'); tp.forEach(t => t.bias = .02); f.push(...tp);
    const v = back(clamp((lk - .35) / .5), 1.5); if (v > 0) { const dz = (1 - v) * .8; f.push(...moved(cyl(SB[0] + .3, RY - .25, .83, 1.25, .1, 'ceramic', 22), 0, 0, dz), ...moved(cyl(SB[0] + .3, RY - .25, 1.25, 1.32, .05, 'ceramic', 16), 0, 0, dz), ...moved(cyl(SB[1] - .3, RY - .25, .83, .92, .17, 'gold', 24), 0, 0, dz)); }
    groups.push({ a: [m, RY - .25, .4], f: moved(f, dx, 0, 0), board: { dx, v } });
    const pe = back(clamp(lk * 1.3));
    groups.push({ a: [PLANT[0], PLANT[1], .3], f: [...moved(cyl(PLANT[0], PLANT[1], 0, .55, .21, 'dark', 24), 0, 0, 0, pe, PLANT[0], PLANT[1], 0), ...moved(cyl(PLANT[0], PLANT[1], .55, .58, .22, 'gold', 24), 0, 0, 0, pe, PLANT[0], PLANT[1], 0)], plant: pe });
  }
  groups.sort((a, b) => camSp(b.a)[2] - camSp(a.a)[2]);
  for (const g of groups) {
    renderFaces(g.f);
    if (g.veins) { ctx.save(); const tp = poly3([[-1.1, -.5, .7705], [1.1, -.5, .7705], [1.1, .5, .7705], [-1.1, .5, .7705]]); if (tp.length > 2) { ctx.clip(); topVeins.forEach(v => path3(v.pts, `rgba(120,110,98,${v.a})`, v.w * .8)); } ctx.restore(); }
    if (g.board) {
      for (const x of [SB[0] + .3, (SB[0] + SB[1]) / 2, SB[1] - .3]) line3([x + g.board.dx, RY - .461, .18], [x + g.board.dx, RY - .461, .76], 'rgba(30,15,5,.5)', 1);
      for (const x of [SB[0] + .45, SB[1] - .45]) line3([x + g.board.dx, RY - .465, .42], [x + g.board.dx, RY - .465, .54], '#e0b665', 2);
      const fp = [SB[0] + .3 + g.board.dx, RY - .25, 1.3];
      if (g.board.v > .9 && front(fp)) { const s0 = proj(fp), S = sAt(fp); ctx.strokeStyle = '#6b5a3a'; ctx.lineWidth = 1.2;
        for (let i = 0; i < 5; i++) { const a = -1.9 + i * .45, q = [s0[0] + Math.cos(a) * S * .55, s0[1] + Math.sin(a) * S * .55]; ctx.beginPath(); ctx.moveTo(s0[0], s0[1]); ctx.quadraticCurveTo(s0[0] + Math.cos(a) * S * .2, s0[1] - S * .35, q[0], q[1]); ctx.stroke();
          ctx.fillStyle = i % 2 ? '#e9d7b4' : '#f3e6cc'; ctx.beginPath(); ctx.arc(q[0], q[1], S * .035, 0, 7); ctx.fill(); } }
    }
    if (g.plant) {
      const bp = [PLANT[0], PLANT[1], .58], r = rng(4);
      if (front(bp)) { const base = proj(bp), S = sAt(bp);
        for (let i = 0; i < 15; i++) {
          const a = i / 15 * 6.28 + r(), L = (.75 + r() * .9) * g.plant, tp = [PLANT[0] + Math.cos(a) * .45 * g.plant, PLANT[1] + Math.sin(a) * .45 * g.plant, .58 + L];
          const tip = proj(tp);
          ctx.strokeStyle = '#3f5a3a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.quadraticCurveTo(base[0], (base[1] + tip[1]) / 2, tip[0], tip[1]); ctx.stroke();
          const ang = Math.atan2(tip[1] - base[1], tip[0] - base[0]), ls = S * (.16 + r() * .08) * g.plant;
          ctx.save(); ctx.translate(tip[0], tip[1]); ctx.rotate(ang);
          ctx.fillStyle = ['#2f5a3d', '#3f7049', '#4d8155', '#356345'][i % 4]; ctx.beginPath(); ctx.moveTo(-ls * .3, 0); ctx.bezierCurveTo(ls * .2, -ls * .9, ls * 1.4, -ls * .6, ls * 1.6, 0); ctx.bezierCurveTo(ls * 1.4, ls * .6, ls * .2, ls * .9, -ls * .3, 0); ctx.fill();
          ctx.strokeStyle = 'rgba(220,240,200,.35)'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(-ls * .2, 0); ctx.lineTo(ls * 1.45, 0); ctx.stroke(); ctx.restore();
        } }
    }
    if (g.flame) g.flame.forEach(fp => glows.push([fp, .28, .8 + Math.sin(time * .01 + fp[0]) * .2, 1]));
  }

  /* pendant: two brass rings lower over the table */
  if (lk > 0) {
    const e = back(clamp(lk * 1.25), 1.1), z = lerp(RH + .8, 1.62, e);
    line3([0, 0, RH], [0, 0, z + .4], 'rgba(150,120,70,.8)', 1);
    for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + .5; line3([0, 0, z + .4], [Math.cos(a) * .6, Math.sin(a) * .6, z], 'rgba(150,120,70,.8)', 1); }
    for (const [r, dz] of [[.6, 0], [.4, -.14]]) { const rg = ring3(0, 0, z + dz, r, 'xy', 72); const w = .05 * sAt([0, 0, z]); path3(rg, '#9e7430', Math.max(3, w)); path3(rg, '#ecc77c', Math.max(1.5, w * .45)); }
    const pend = clamp((lk - .5) * 2);
    if (pend > 0) { glows.push([[0, 0, z], 1.6, .26 * pend], [[0, 0, .8], 1.0, .22 * pend]); ctx.shadowColor = 'rgba(255,220,150,.9)'; ctx.shadowBlur = 16 * pend; for (const [r, dz] of [[.6, 0], [.4, -.14]]) path3(ring3(0, 0, z + dz - .03, r, 'xy', 72), `rgba(255,246,220,${pend})`, Math.max(1.4, .018 * sAt([0, 0, z]))); ctx.shadowBlur = 0; }
  }

  /* ---------- night: everything dims, the lights take over ---------- */
  if (nk > 0) { ctx.fillStyle = `rgba(16,12,30,${.42 * nk})`; ctx.fillRect(0, 0, W, H); }
  ctx.globalCompositeOperation = 'lighter';
  for (const [q, r, a, small] of glows) gl3(q, r, small ? '255,190,110' : '255,196,120', a * (small ? 1 : .45 + .55 * nk));
  if (nk > 0) gl3([(JX[0] + JX[1]) / 2, RY - .05, 1.4], 1.3, '255,170,80', .12 * nk);
  ctx.globalCompositeOperation = 'source-over';

  /* scrim so the type stays readable over the room */
  if (fly > 0) {
    const g = narrow ? ctx.createLinearGradient(0, 0, 0, H * .5) : ctx.createLinearGradient(0, 0, W * .5, 0);
    g.addColorStop(0, `rgba(14,11,9,${.7 * fly})`); g.addColorStop(1, 'rgba(14,11,9,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const v = ctx.createRadialGradient(W * .55, H * .5, Math.min(W, H) * .35, W * .55, H * .5, Math.max(W, H) * .75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(10,6,2,${.35 * fly})`); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }
  /* grain */
  ctx.globalAlpha = .55; ctx.fillStyle = ctx.createPattern(grain, 'repeat'); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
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
  if (visT < 0 && sec.getBoundingClientRect().top < innerHeight * .4) visT = t || 0;
  sp += (prog - sp) * (reduce ? 1 : .1); smx += (mx - smx) * .05; smy += (my - smy) * .05;
  draw(sp, t || 0);
  let i = 0; for (let k = 0; k < words.length; k++) if (sp >= words[k].t) i = k;
  if (i !== cur) { cur = i; setWord(i); wordEl.classList.toggle('serif', words[i].w === 'ELEGANT'); }
  const t0 = words[i].t, t1 = i + 1 < words.length ? words[i + 1].t : 1, lp = clamp((sp - t0) / (t1 - t0));
  wordEl.style.setProperty('--lp', lp.toFixed(3));
  const dk = 1; sec.style.setProperty('--dk', dk.toFixed(3));
  const lt = dk < .5; if (lt !== sec.classList.contains('lightbg')) { sec.classList.toggle('lightbg', lt); sec.dataset.theme = lt ? 'light' : 'dark'; dispatchEvent(new Event('scroll')); }
  bar.style.transform = `scaleX(${sp})`;
  sec.classList.toggle('end', sp > .93);
})();
})();
