/* SVJ Technocoat — "From tube to chair": scroll-driven canvas story
   1 CNC bend (tube feeds through a bending machine)  2 TIG weld (welder in full gear at a welding table)
   3 grind & polish  4 PVD coat  5 upholster.   Drawn as an illustrated technical drawing on paper. */
(function () {
  const sec = document.getElementById('making');
  const cv = document.getElementById('makeCanvas');
  if (!sec || !cv) return;
  const ctx = cv.getContext('2d');
  const stepsEl = [...document.querySelectorAll('#makeSteps li')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STAGES = [[0, .34], [.34, .6], [.6, .76], [.76, .88], [.88, 1]];

  /* ---------- math ---------- */
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], add = (a, b) => [a[0] + b[0], a[1] + b[1]], mul = (a, s) => [a[0] * s, a[1] * s];
  const norm = a => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; };
  const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  const lerpP = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

  /* ---------- chair profile (side view; units ≈ chair height; y down), traced from the floor-rear end ---------- */
  const corners = [[0.0, 0.985], [0.66, 0.985], [0.6, 0.5], [0.07, 0.5], [0.035, 0.02]];
  const RAD = 0.075, SEG = 18, NB = corners.length - 2;
  const P = [corners[0]], tag = [];
  for (let i = 1; i < corners.length - 1; i++) {
    const a = corners[i - 1], b = corners[i], c = corners[i + 1];
    const p1 = add(b, mul(norm(sub(a, b)), RAD)), p2 = add(b, mul(norm(sub(c, b)), RAD));
    P.push(p1); tag.push(-1);
    for (let k = 1; k <= SEG; k++) { const t = k / SEG; P.push([(1 - t) ** 2 * p1[0] + 2 * (1 - t) * t * b[0] + t * t * p2[0], (1 - t) ** 2 * p1[1] + 2 * (1 - t) * t * b[1] + t * t * p2[1]]); tag.push(i - 1); }
  }
  P.push(corners[corners.length - 1]); tag.push(-1);
  const segL = [], segA = [];
  for (let i = 1; i < P.length; i++) { const d = sub(P[i], P[i - 1]); segL.push(Math.hypot(d[0], d[1])); segA.push(Math.atan2(d[1], d[0])); }
  const dA = segA.map((a, i) => i ? wrap(a - segA[i - 1]) : 0);
  const cumS = [0]; segL.forEach(l => cumS.push(cumS[cumS.length - 1] + l));
  const totalL = cumS[cumS.length - 1];
  const bendS = [], bendAng = [];
  for (let k = 0; k < NB; k++) {
    const idx = tag.map((v, i) => v === k ? i : -1).filter(i => i >= 0);
    bendS.push((cumS[idx[0]] + cumS[idx[idx.length - 1] + 1]) / 2);
    bendAng.push(idx.reduce((s, i) => s + dA[i + 1 < dA.length ? i + 1 : i], 0));
  }
  const DEPTH = [0.17, -0.1];

  function shape(g) {     // tube shape with bend k formed g[k] (0..1)
    const pts = [[0, 0]], ang = []; let th = segA[0];
    for (let i = 0; i < segL.length; i++) {
      if (i) { const k = tag[i - 1]; th += dA[i] * (k >= 0 ? g[k] : 1); }
      ang.push(th); const p = pts[pts.length - 1]; pts.push([p[0] + Math.cos(th) * segL[i], p[1] + Math.sin(th) * segL[i]]);
    }
    return { pts, ang };
  }
  const finalShape = shape(Array(NB).fill(1)).pts;
  function atS(sh, s) {    // point + tangent angle at arc length s
    let i = 1; while (i < cumS.length - 1 && cumS[i] < s) i++;
    const f = (s - cumS[i - 1]) / (segL[i - 1] || 1);
    return { p: lerpP(sh.pts[i - 1], sh.pts[i], clamp(f)), a: sh.ang[i - 1] };
  }

  /* ---------- layout ---------- */
  let W, H, dpr, area, narrow;
  function layout() {
    dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
    narrow = W < 760;
    area = narrow ? { x: W * .1, y: H * .34, w: W * .82, h: H * .5 } : { x: W * .43, y: H * .12, w: W * .52, h: H * .76 };
  }
  function fitT(pts, withDepth, box = area, k = .86) {
    let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
    for (const p of pts) { minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]); miny = Math.min(miny, p[1]); maxy = Math.max(maxy, p[1]); }
    if (withDepth) { maxx += DEPTH[0]; miny += DEPTH[1]; }
    const s = Math.min(box.w / (maxx - minx) * k, box.h / (maxy - miny) * k);
    return { s, ox: box.x + box.w / 2 - (minx + maxx) / 2 * s, oy: box.y + box.h * .93 - maxy * s };
  }
  const apply = (pts, T) => pts.map(p => [p[0] * T.s + T.ox, p[1] * T.s + T.oy]);
  const mPerU = 0.832;                                      // 1 chair unit ≈ 0.83 m
  function weldFrame() {                                    // chair standing on a welding table, welder beside it
    const floorY = area.y + area.h * .97, s = area.h * .93 / 2.25, px = s / mPerU;
    const tableTop = floorY - 0.86 * px;
    const chairW = (0.66 + DEPTH[0]) * s;
    const left = area.x + area.w * (narrow ? .06 : .1);
    return { s, ox: left - 0 * s, oy: tableTop - 6, floorY, tableTop, px, tx0: left - 0.12 * px, tx1: left + chairW + 0.18 * px };
  }

  /* ---------- drawing primitives ---------- */
  function polyPath(pts) { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); return p; }
  const LOOK = { raw: ['#55595e', '#8e9297', 'rgba(255,255,255,.2)'], polished: ['#4c5156', '#b9bec3', 'rgba(255,255,255,.95)'], gold: ['#7a5a22', '#cfa652', 'rgba(255,240,200,.95)'] };
  function tube(pth, w, look) {
    const c = ctx, L = LOOK[look]; c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = L[0]; c.lineWidth = w + 2; c.stroke(pth);
    c.strokeStyle = L[1]; c.lineWidth = w; c.stroke(pth);
    c.save(); c.translate(-w * .16, -w * .2); c.strokeStyle = L[2]; c.lineWidth = w * .24; c.stroke(pth); c.restore();
  }
  function rrect(x, y, w, h, r) { const c = ctx; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function note(x, y, text, col = 'rgba(30,45,70,.8)', size = 11) { const c = ctx; c.save(); c.font = `${size}px "JetBrains Mono", monospace`; c.fillStyle = col; c.fillText(text, x, y); c.restore(); }
  function blueprint() {
    const c = ctx; c.fillStyle = '#e9e3d8'; c.fillRect(0, 0, W, H);
    c.lineWidth = 1;
    for (const [step, a] of [[24, .07], [120, .12]]) {
      c.strokeStyle = `rgba(40,60,90,${a})`;
      for (let x = 0; x < W; x += step) { c.beginPath(); c.moveTo(x + .5, 0); c.lineTo(x + .5, H); c.stroke(); }
      for (let y = 0; y < H; y += step) { c.beginPath(); c.moveTo(0, y + .5); c.lineTo(W, y + .5); c.stroke(); }
    }
  }
  function dimLine(x1, y1, x2, y2, label, off, alpha = 1) {
    const c = ctx; c.save(); c.globalAlpha = alpha; c.strokeStyle = 'rgba(30,45,70,.55)'; c.fillStyle = 'rgba(30,45,70,.75)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    const a = Math.atan2(y2 - y1, x2 - x1);
    for (const [x, y, s] of [[x1, y1, 1], [x2, y2, -1]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a + .3) * 8 * s, y + Math.sin(a + .3) * 8 * s); c.moveTo(x, y); c.lineTo(x + Math.cos(a - .3) * 8 * s, y + Math.sin(a - .3) * 8 * s); c.stroke(); }
    c.font = '11px "JetBrains Mono", monospace'; c.textAlign = 'center'; c.fillText(label, (x1 + x2) / 2 + off[0], (y1 + y2) / 2 + off[1]); c.restore();
  }

  /* ---------- CNC tube bender ---------- */
  function drawBender(D, s, bendRot, dieR, insideSign, tailEnd, info, alpha) {
    const c = ctx; c.save(); c.globalAlpha = alpha;
    const bedY = D[1] + dieR * .2 + 46;
    // bed + rails
    c.fillStyle = '#2d2f33'; rrect(D[0] + dieR * .6, bedY, W - D[0] + 40, 54, 6); c.fill();
    c.fillStyle = '#3c3f44'; c.fillRect(D[0] + dieR * .6, bedY, W - D[0] + 40, 6);
    c.fillStyle = '#e0b23a'; c.fillRect(D[0] + dieR * .6, bedY + 44, W - D[0] + 40, 4);
    for (let x = D[0] + dieR + 30; x < W + 40; x += 18) { c.fillStyle = '#1e1f22'; c.fillRect(x, bedY + 20, 9, 9); }
    // legs
    c.fillStyle = '#26282b'; for (const x of [D[0] + dieR * .9 + 30, D[0] + dieR + (W - D[0]) * .55]) c.fillRect(x, bedY + 54, 26, H);
    // carriage gripping the tube tail
    if (tailEnd[0] < W + 80) {
      c.fillStyle = '#3a3d42'; rrect(tailEnd[0] - 6, D[1] - 30, 70, 60 + (bedY - D[1]), 8); c.fill();
      c.fillStyle = '#e0b23a'; c.fillRect(tailEnd[0] - 6, D[1] - 30, 70, 5);
      note(tailEnd[0] + 4, D[1] - 38, 'carriage', 'rgba(30,45,70,.6)', 10);
    }
    // bending head housing
    c.fillStyle = '#26282b'; rrect(D[0] + dieR * .35, D[1] - dieR - 70, dieR * 1.6 + 90, dieR * 2 + 70 + (bedY - D[1]) + 30, 12); c.fill();
    c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(D[0] + dieR * .35 + 8, D[1] - dieR - 62, 3, dieR * 2 + 60);
    // safety stripes
    c.save(); rrect(D[0] + dieR * .35, D[1] - dieR - 70, dieR * 1.6 + 90, 14, 6); c.clip();
    for (let x = D[0]; x < D[0] + dieR * 2 + 200; x += 16) { c.fillStyle = '#e0b23a'; c.beginPath(); c.moveTo(x, D[1] - dieR - 70); c.lineTo(x + 8, D[1] - dieR - 70); c.lineTo(x, D[1] - dieR - 56); c.lineTo(x - 8, D[1] - dieR - 56); c.fill(); }
    c.restore();
    note(D[0] + dieR * .35 + 14, D[1] - dieR - 34, 'SVJ · CNC TUBE BENDER', 'rgba(239,233,223,.55)', 10);
    // pressure die (on the tail side) — slides as the bend progresses
    c.fillStyle = '#4a4d52'; rrect(D[0] + dieR * .2 + bendRot * 6, D[1] - dieR * .55 * insideSign - 9 - (insideSign > 0 ? 0 : 0), dieR * 1.8, 18, 4); c.fill();
    // bend die (rotating disc with groove)
    const dc = [D[0], D[1] + dieR * insideSign];
    c.fillStyle = '#5b5f65'; c.beginPath(); c.arc(dc[0], dc[1], dieR, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#2a2c30'; c.lineWidth = 3; c.beginPath(); c.arc(dc[0], dc[1], dieR - 4, 0, Math.PI * 2); c.stroke();
    c.save(); c.translate(dc[0], dc[1]); c.rotate(bendRot * insideSign);
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; for (let k = 0; k < 6; k++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(dieR * .25, 0); c.lineTo(dieR * .8, 0); c.stroke(); }
    // swing arm + clamp die rotating with the bend
    c.fillStyle = '#e0b23a'; rrect(-dieR - 70, -insideSign * dieR - 12, 70, 24, 5); c.fill();
    c.fillStyle = '#1f2023'; rrect(-dieR - 64, -insideSign * dieR - 8, 58, 16, 3); c.fill();
    c.restore();
    c.fillStyle = '#e9e3d8'; c.beginPath(); c.arc(dc[0], dc[1], 5, 0, Math.PI * 2); c.fill();
    // control screen on a pedestal
    const sx = narrow ? W - 200 : Math.min(W - 230, D[0] + dieR * 2 + 130), sy = narrow ? D[1] - dieR - 215 : D[1] - dieR - 175;
    c.fillStyle = '#26282b'; c.fillRect(sx + 80, sy + 100, 10, bedY - sy - 100);
    c.fillStyle = '#1c1d20'; rrect(sx, sy, 190, 104, 10); c.fill();
    c.fillStyle = '#0d1a14'; rrect(sx + 8, sy + 8, 174, 88, 6); c.fill();
    const g = c.createLinearGradient(0, sy, 0, sy + 96); g.addColorStop(0, 'rgba(110,240,160,.12)'); g.addColorStop(1, 'rgba(110,240,160,0)'); c.fillStyle = g; c.fillRect(sx + 8, sy + 8, 174, 88);
    info.forEach((line, i) => note(sx + 18, sy + 30 + i * 18, line, i === 0 ? '#9df5c1' : 'rgba(157,245,193,.75)', 11));
    c.restore();
    return bedY;
  }

  /* ---------- welder in full gear (side view, facing left) ---------- */
  function drawWelderBody(fx, floorY, px, target, arc, t) {
    const c = ctx, m = v => v * px;
    const lean = clamp(((target[1]) - (floorY - m(1.25))) / m(.6), 0, 1);
    const hip = [fx + m(.02), floorY - m(.92)];
    const sh = [fx - m(.06) - lean * m(.22), floorY - m(1.43) + lean * m(.16)];
    // legs + boots
    c.lineCap = 'round';
    for (const [dx, col] of [[m(.14), '#232a36'], [m(-.1), '#2c3442']]) {
      c.strokeStyle = col; c.lineWidth = m(.15); c.beginPath(); c.moveTo(hip[0], hip[1]); c.lineTo(fx + dx, floorY - m(.47)); c.lineTo(fx + dx + m(.02), floorY - m(.08)); c.stroke();
      c.fillStyle = '#3b2b1f'; rrect(fx + dx - m(.17), floorY - m(.12), m(.27), m(.12), m(.04)); c.fill();
    }
    // far arm holding filler rod (behind torso)
    const rodHand = [lerp(sh[0], target[0], .55) - m(.02), lerp(sh[1], target[1], .55) + m(.12)];
    c.strokeStyle = '#6d4523'; c.lineWidth = m(.11); c.beginPath(); c.moveTo(sh[0] + m(.04), sh[1] + m(.03)); c.quadraticCurveTo(sh[0] - m(.05), rodHand[1], rodHand[0], rodHand[1]); c.stroke();
    c.fillStyle = '#c9b48b'; c.beginPath(); c.arc(rodHand[0], rodHand[1], m(.06), 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#c3c6ca'; c.lineWidth = Math.max(1.5, m(.012)); c.beginPath(); c.moveTo(rodHand[0], rodHand[1]); c.lineTo(target[0] - m(.02), target[1] + m(.02)); c.stroke();
    // torso: leather welding jacket
    const tw = m(.36);
    c.save(); c.translate(hip[0], hip[1]); c.rotate(Math.atan2(sh[0] - hip[0], -(sh[1] - hip[1])) * -1);
    const len = Math.hypot(sh[0] - hip[0], sh[1] - hip[1]);
    c.fillStyle = '#8b5a2b'; rrect(-tw / 2, -len - m(.06), tw, len + m(.2), m(.1)); c.fill();
    c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(-tw * .05, -len, m(.015), len + m(.12));
    c.fillStyle = '#6f4520'; c.fillRect(-tw / 2, m(.05), tw, m(.07));                 // belt line
    c.restore();
    // helmet (tilted toward the work)
    const head = [sh[0] - m(.07), sh[1] - m(.2)];
    const look = Math.atan2(target[1] - head[1], target[0] - head[0]);
    c.save(); c.translate(head[0], head[1]); c.rotate(look + Math.PI);   // face points to target
    c.fillStyle = '#1d1f22'; rrect(-m(.13), -m(.16), m(.3), m(.31), m(.1)); c.fill();      // shell
    c.fillStyle = '#2a2c30'; c.fillRect(m(.02), -m(.17), m(.04), m(.33));                     // headgear band
    const vg = c.createLinearGradient(m(.13), -m(.08), m(.17), m(.08));
    vg.addColorStop(0, arc ? '#ffd27a' : '#3b3a22'); vg.addColorStop(1, arc ? '#b8862e' : '#23220f');
    c.restore();
    c.save(); c.translate(head[0], head[1]); c.rotate(look);
    c.fillStyle = '#1d1f22'; rrect(m(.08), -m(.12), m(.08), m(.24), m(.03)); c.fill();       // front plate
    c.fillStyle = vg; c.fillRect(m(.1), -m(.06), m(.045), m(.11));                           // visor lens
    c.restore();
    return { sh, head };
  }
  function drawWelderArm(sh, target, px, arc, t) {
    const c = ctx, m = v => v * px;
    const dir = norm(sub(sh, target)), hand = add(target, mul(dir, m(.2)));
    const L1 = m(.31), L2 = m(.31), d = Math.min(Math.hypot(hand[0] - sh[0], hand[1] - sh[1]), L1 + L2 - 1);
    const a0 = Math.atan2(hand[1] - sh[1], hand[0] - sh[0]), cosA = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), A = Math.acos(clamp(cosA, -1, 1));
    const elbow = [sh[0] + Math.cos(a0 - A) * L1, sh[1] + Math.sin(a0 - A) * L1];
    const hd = [elbow[0] + Math.cos(Math.atan2(hand[1] - elbow[1], hand[0] - elbow[0])) * L2, elbow[1] + Math.sin(Math.atan2(hand[1] - elbow[1], hand[0] - elbow[0])) * L2];
    // torch cable
    c.strokeStyle = '#1b1c1e'; c.lineWidth = Math.max(2, m(.022)); c.beginPath(); c.moveTo(hd[0], hd[1]); c.bezierCurveTo(hd[0] + m(.3), hd[1] + m(.1), sh[0] + m(.4), sh[1] + m(.9), sh[0] + m(.55), sh[1] + m(1.4)); c.stroke();
    // arm (jacket sleeve) + gauntlet
    c.lineCap = 'round'; c.strokeStyle = '#7d4f25'; c.lineWidth = m(.12);
    c.beginPath(); c.moveTo(sh[0], sh[1]); c.lineTo(elbow[0], elbow[1]); c.lineTo(hd[0], hd[1]); c.stroke();
    c.fillStyle = '#cdb88e'; c.beginPath(); c.arc(hd[0], hd[1], m(.07), 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#b39f75'; c.lineWidth = m(.09); c.beginPath(); c.moveTo(lerp(elbow[0], hd[0], .55), lerp(elbow[1], hd[1], .55)); c.lineTo(hd[0], hd[1]); c.stroke();
    // TIG torch: body + ceramic cup
    const td = norm(sub(target, hd));
    c.strokeStyle = '#26272a'; c.lineWidth = m(.045); c.beginPath(); c.moveTo(hd[0] - td[0] * m(.05), hd[1] - td[1] * m(.05)); c.lineTo(target[0] - td[0] * m(.06), target[1] - td[1] * m(.06)); c.stroke();
    c.strokeStyle = '#d8cfbd'; c.lineWidth = m(.05); c.beginPath(); c.moveTo(target[0] - td[0] * m(.06), target[1] - td[1] * m(.06)); c.lineTo(target[0] - td[0] * m(.015), target[1] - td[1] * m(.015)); c.stroke();
  }
  function drawWeldTable(F, alpha) {
    const c = ctx; c.save(); c.globalAlpha = alpha;
    const th = Math.max(8, F.px * .05);
    c.fillStyle = '#4b4f55'; c.fillRect(F.tx0, F.tableTop, F.tx1 - F.tx0, th);
    c.fillStyle = '#7c8188'; c.fillRect(F.tx0, F.tableTop, F.tx1 - F.tx0, 2);
    for (let x = F.tx0 + 10; x < F.tx1 - 6; x += 16) { c.fillStyle = '#2f3236'; c.beginPath(); c.arc(x, F.tableTop + th / 2 + 1, 2.2, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#3a3d42'; for (const x of [F.tx0 + 6, F.tx1 - 6 - th]) c.fillRect(x, F.tableTop + th, th, F.floorY - F.tableTop - th);
    c.fillRect(F.tx0 + 6, F.floorY - th * 1.6, F.tx1 - F.tx0 - 12, th * .6);
    c.restore();
  }

  /* ---------- particles ---------- */
  const parts = [];
  function emit(x, y, n, kind, dir = 0) {
    for (let i = 0; i < n; i++) {
      const a = kind === 'grind' ? dir + (Math.random() - .5) * .9 : Math.random() * Math.PI * 2, v = kind === 'grind' ? 200 + Math.random() * 420 : 50 + Math.random() * 200;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: .2 + Math.random() * (kind === 'grind' ? .5 : .3), kind });
    }
  }
  function drawParts(dt) {
    const c = ctx; c.save(); c.lineCap = 'round';
    for (let i = parts.length - 1; i >= 0; i--) {
      const s = parts[i]; s.life += dt; if (s.life > s.max) { parts.splice(i, 1); continue; }
      s.vy += 700 * dt; s.x += s.vx * dt; s.y += s.vy * dt; const k = 1 - s.life / s.max;
      c.strokeStyle = s.kind === 'weld' ? `rgba(150,190,255,${k})` : `rgba(255,${Math.round(120 + 110 * k)},40,${k})`;
      c.lineWidth = 1.2 + k; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * .02, s.y - s.vy * .02); c.stroke();
    }
    c.restore();
  }

  /* ---------- scroll state ---------- */
  let prog = 0, shown = 0, lastMove = 0, lastT = performance.now();
  const read = () => { const r = sec.getBoundingClientRect(); prog = clamp(-r.top / (r.height - innerHeight)); };
  addEventListener('scroll', read, { passive: true });
  function frame(t) {
    requestAnimationFrame(frame);
    const r = sec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    const dt = Math.min(.05, (t - lastT) / 1000); lastT = t;
    const prev = shown; shown += (prog - shown) * (reduce ? 1 : .12);
    if (Math.abs(shown - prev) > .0003) lastMove = t;
    draw(shown, t, dt, t - lastMove < 180);
  }

  /* ---------- main draw ---------- */
  function draw(p, t, dt, moving) {
    const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0); blueprint();
    const st = STAGES.map(([a, b]) => clamp((p - a) / (b - a)));
    const cur = st.findIndex(v => v < 1); const ci = cur === -1 ? 4 : cur;
    stepsEl.forEach((li, i) => { li.classList.toggle('on', i === ci); li.classList.toggle('done', i < ci || (i === 4 && st[4] >= 1)); });

    const TW = Math.max(7, Math.min(13, W / 110));
    const FT = fitT(finalShape, true);
    const WF = weldFrame();
    const WT = { s: WF.s, ox: WF.ox, oy: WF.oy };

    /* ===== 1. CNC BEND ===== */
    if (st[0] < 1) {
      const bendPart = clamp(st[0] / .86), release = clamp((st[0] - .86) / .14);
      const fb = bendPart * NB, k = Math.min(NB - 1, Math.floor(fb)), local = fb - k;
      const feedT = ease(clamp(local / .4)), bendT = ease(clamp((local - .4) / .6));
      const g = Array.from({ length: NB }, (_, j) => j < k ? 1 : j === k ? bendT : 0);
      const sDie = lerp(k ? bendS[k - 1] : 0, bendS[k], feedT);
      const sh = shape(g), at = atS(sh, sDie);
      const s = Math.min(FT.s, H * (narrow ? .3 : .42));
      const D = narrow ? [W * .42, H * .62] : [area.x + area.w * .3, area.y + area.h * .5];
      const rot = -at.a;                                     // tail runs into the machine along +x
      const cr = Math.cos(rot), sr = Math.sin(rot);
      const mpts = sh.pts.map(q => { const d = sub(q, at.p); return [D[0] + (d[0] * cr - d[1] * sr) * s, D[1] + (d[0] * sr + d[1] * cr) * s]; });
      const insideSign = Math.sign(bendAng[k]) || 1, dieR = RAD * s * 1.05;
      const bendDeg = Math.abs(bendAng[k] * bendT * 180 / Math.PI);
      const tailEnd = mpts[mpts.length - 1];
      const info = [`BEND ${String(k + 1).padStart(2, '0')}/${String(NB).padStart(2, '0')}  ${bendT > 0 ? 'BENDING' : 'FEEDING'}`, `ANGLE   ${bendDeg.toFixed(1)}°`, `FEED    ${Math.round(sDie * mPerU * 1000)} mm`, `RADIUS  R${Math.round(RAD * mPerU * 1000)}`];
      if (release < 1) {
        drawBender(D, s, bendAng[k] * bendT, dieR, insideSign, tailEnd, info, 1 - release);
      }
      // tube: machine pose → welding-table pose during release
      const wpts = apply(finalShape, WT);
      const pts = release > 0 ? mpts.map((q, i) => lerpP(q, wpts[i], ease(release))) : mpts;
      if (release > 0) drawWeldTable(WF, ease(release));
      tube(polyPath(pts), TW, 'raw');
      if (release === 0) {
        // clamp die block over the tube on the leading side of the die
        c.save(); c.translate(D[0], D[1]); c.rotate(bendAng[k] * bendT);
        c.fillStyle = '#e0b23a'; rrect(-48, -TW * .9, 40, TW * 1.8, 3); c.fill(); c.restore();
        if (bendT > 0 && bendT < 1 && moving) note(D[0] - 70, D[1] - dieR * 1.5 - 12, `${bendDeg.toFixed(0)}°`, 'rgba(30,45,70,.9)', 13);
      }
      return drawParts(dt);
    }

    /* frame used from here on: weld table → (polish) final fit */
    const toFinal = ease(clamp(st[2] / .18));
    const T = { s: lerp(WT.s, FT.s, toFinal), ox: lerp(WT.ox, FT.ox, toFinal), oy: lerp(WT.oy, FT.oy, toFinal) };
    const A = apply(finalShape, T), off = [DEPTH[0] * T.s, DEPTH[1] * T.s];
    const B = A.map(q => [q[0] + off[0], q[1] + off[1]]);
    const jIdx = [0, Math.round(A.length * .43), A.length - 1];
    const bars = jIdx.map(i => [A[i], B[i]]);
    const pathA = polyPath(A), pathB = polyPath(B), barPaths = bars.map(([a, b]) => polyPath([a, b]));
    const polished = st[2] >= 1, gold = st[3], look = polished ? 'polished' : 'raw';
    const welding = st[1] < 1 && st[1] > 0;

    // floor line (final pose)
    if (toFinal > 0) {
      c.save(); c.globalAlpha = toFinal; c.strokeStyle = 'rgba(30,45,70,.35)'; c.setLineDash([6, 6]); c.lineWidth = 1;
      c.beginPath(); c.moveTo(area.x - 20, FT.oy + TW / 2 + 2); c.lineTo(area.x + area.w + 20, FT.oy + TW / 2 + 2); c.stroke(); c.restore();
      const minx = Math.min(...A.map(q => q[0])), maxx = Math.max(...A.map(q => q[0])), miny = Math.min(...A.map(q => q[1])), maxy = Math.max(...A.map(q => q[1]));
      dimLine(minx - 34, miny, minx - 34, maxy, '820', [-18, 0], toFinal);
      dimLine(minx, maxy + 30, maxx, maxy + 30, '600', [0, 16], toFinal);
    }
    if (toFinal < 1) drawWeldTable(WF, 1 - toFinal);

    // joints & welder
    const joints = []; bars.forEach(([a, b]) => joints.push(a, b));
    const wk = st[1] * joints.length * 1.05;
    const ji = Math.min(joints.length - 1, Math.floor(wk)), jf = wk - Math.floor(wk);
    // welder walks between joints (eases over the first 25% of each joint)
    const tgt = ji > 0 && jf < .25 ? lerpP(joints[ji - 1], joints[ji], ease(jf / .25)) : joints[ji];
    const welderAlpha = st[1] > 0 ? clamp(st[1] * 8) * (1 - toFinal) : 0;
    const arcOn = welding && jf > .25 && wk < joints.length && moving;
    let body = null;
    if (welderAlpha > 0) {
      c.save(); c.globalAlpha = welderAlpha;
      const fx = Math.min(Math.max(tgt[0] + WF.px * .58, WF.tx0 + WF.px * .45), W - WF.px * .25);
      body = drawWelderBody(fx, WF.floorY, WF.px, tgt, arcOn, t);
      c.restore();
    }
    // the frame
    const appear = clamp(st[1] * 6);
    c.save(); c.globalAlpha = appear; tube(pathB, TW, gold >= 1 ? 'gold' : look); barPaths.forEach(bp => tube(bp, TW * .9, gold >= 1 ? 'gold' : look)); c.restore();
    const polT = clamp((st[2] - .18) / .82);
    if (polT > 0 && polT < 1) { tube(pathA, TW, 'raw'); tube(polyPath(A.slice(0, Math.max(2, Math.floor(polT * A.length)))), TW, 'polished'); }
    else tube(pathA, TW, gold >= 1 ? 'gold' : (polT >= 1 ? 'polished' : 'raw'));
    // weld beads + heat tint
    joints.forEach((q, i) => {
      const done = clamp((wk - i - .25) / .75); if (done <= 0 || st[2] >= .18) return;
      const cool = clamp(wk - i - 1.3);
      if (cool < 1) { const g = c.createRadialGradient(q[0], q[1], 0, q[0], q[1], TW * 2.4); g.addColorStop(0, `rgba(80,60,160,${.35 * (1 - cool)})`); g.addColorStop(.5, `rgba(200,150,60,${.4 * (1 - cool)})`); g.addColorStop(1, 'rgba(200,150,60,0)'); c.fillStyle = g; c.beginPath(); c.arc(q[0], q[1], TW * 2.4, 0, Math.PI * 2); c.fill(); }
      c.strokeStyle = 'rgba(70,70,74,.9)'; c.lineWidth = 2;
      for (let r = 0; r < 7 * done; r++) { const a = r / 7 * Math.PI * 2; c.beginPath(); c.arc(q[0] + Math.cos(a) * TW * .55, q[1] + Math.sin(a) * TW * .55, TW * .3, 0, Math.PI * 2); c.stroke(); }
    });
    if (body && welderAlpha > 0) {
      c.save(); c.globalAlpha = welderAlpha; drawWelderArm(body.sh, tgt, WF.px, arcOn, t); c.restore();
      if (arcOn) {
        c.save(); c.globalCompositeOperation = 'lighter';
        const fl = .75 + Math.random() * .25, R = 90 * fl;
        const g = c.createRadialGradient(tgt[0], tgt[1], 0, tgt[0], tgt[1], R);
        g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.1, 'rgba(200,225,255,.95)'); g.addColorStop(.35, 'rgba(120,165,255,.35)'); g.addColorStop(1, 'rgba(80,120,255,0)');
        c.fillStyle = g; c.beginPath(); c.arc(tgt[0], tgt[1], R, 0, Math.PI * 2); c.fill();
        const g2 = c.createRadialGradient(tgt[0], tgt[1], 0, tgt[0], tgt[1], W * .35); g2.addColorStop(0, 'rgba(120,160,255,.10)'); g2.addColorStop(1, 'rgba(120,160,255,0)');
        c.fillStyle = g2; c.fillRect(0, 0, W, H); c.restore();
        if (!reduce) emit(tgt[0], tgt[1], 3, 'weld');
        note(narrow ? Math.max(8, tgt[0] - 60) : tgt[0] - 120, tgt[1] - 34, `TIG weld · joint ${ji + 1}/${joints.length}`, 'rgba(30,45,70,.9)');
      }
    }

    /* ===== 3. POLISH ===== */
    if (polT > 0 && polT < 1) {
      const i = Math.min(A.length - 2, Math.floor(polT * (A.length - 1))), q = A[i], q2 = A[i + 1];
      const dir = Math.atan2(q2[1] - q[1], q2[0] - q[0]), nx = -Math.sin(dir), ny = Math.cos(dir), R = TW * 2.6;
      const wx = q[0] - nx * (R + TW * .4), wy = q[1] - ny * (R + TW * .4);
      c.fillStyle = '#d9d2c4'; c.beginPath(); c.arc(wx, wy, R, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(60,55,50,.35)'; c.lineWidth = 1;
      for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + t * .02; c.beginPath(); c.moveTo(wx + Math.cos(a) * R * .3, wy + Math.sin(a) * R * .3); c.lineTo(wx + Math.cos(a) * R * .95, wy + Math.sin(a) * R * .95); c.stroke(); }
      c.beginPath(); c.arc(wx, wy, R * .22, 0, Math.PI * 2); c.fillStyle = '#2a2826'; c.fill();
      if (moving && !reduce) emit(q[0], q[1], 4, 'grind', dir + Math.PI);
      note(narrow ? wx - R : wx + R + 12, narrow ? wy + R + 16 : wy, narrow ? 'buffing' : 'grind → buff → mirror');
    }

    /* ===== 4. PVD COAT ===== */
    if (gold > 0 && gold < 1) {
      const top = Math.min(...B.map(q => q[1])) - TW * 2, bot = Math.max(...A.map(q => q[1])) + TW * 2, y = bot - (bot - top) * gold;
      c.save(); c.beginPath(); c.rect(0, y, W, H); c.clip();
      tube(pathB, TW, 'gold'); barPaths.forEach(bp => tube(bp, TW * .9, 'gold')); tube(pathA, TW, 'gold'); c.restore();
      const g = c.createLinearGradient(0, y - 22, 0, y + 22); g.addColorStop(0, 'rgba(167,123,255,0)'); g.addColorStop(.5, 'rgba(167,123,255,.55)'); g.addColorStop(1, 'rgba(167,123,255,0)');
      c.fillStyle = g; c.fillRect(area.x - 40, y - 22, area.w + 80, 44);
      note(area.x + area.w - 110, y - 10, 'PVD · gold', 'rgba(90,60,160,.9)');
    }

    /* ===== 5. UPHOLSTER ===== */
    if (st[4] > 0) {
      const e = ease(st[4]), U = (x, y) => [(x - corners[0][0]) * FT.s + FT.ox, (y - corners[0][1]) * FT.s + FT.oy];
      const sy = U(0, .5)[1], x1 = U(.1, 0)[0], x2 = U(.6, 0)[0], drop = (1 - e) * -60, thick = TW * 2.4;
      c.save(); c.globalAlpha = e; c.fillStyle = '#7a4526'; c.strokeStyle = '#4e2a16'; c.lineWidth = 1.5;
      rrect(x1, sy - thick - TW * .4 + drop, (x2 - x1) + off[0] * .6, thick, thick / 2.2); c.fill(); c.stroke();
      const bx = U(.045, 0)[0], by1 = U(0, .1)[1], by2 = U(0, .4)[1];
      rrect(bx + TW * .3, by1 + drop, thick * .8 + off[0] * .4, by2 - by1, thick / 2.6); c.fill(); c.stroke(); c.restore();
      if (st[4] >= 1) note(area.x + area.w * (narrow ? .02 : .55), area.y + area.h * .06, 'finished — gold PVD · cognac leather', 'rgba(30,45,70,.85)');
    }
    drawParts(dt);
  }

  layout(); read(); shown = prog;
  addEventListener('resize', layout);
  requestAnimationFrame(frame);
})();
