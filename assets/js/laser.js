/* SVJ Technocoat — scroll-driven laser cutting → PVD coating animation (plain canvas, no libraries)
   0.00–0.80 of the scroll: a laser head traces and cuts a jali pattern out of a stainless sheet (sparks, hot kerf)
   0.80–1.00: a PVD "coating" sweep turns the cut sheet gold. */
(function () {
  const sec = document.getElementById('laser');
  const cv = document.getElementById('laserCanvas');
  if (!sec || !cv) return;
  const ctx = cv.getContext('2d');
  const hudHole = document.getElementById('lzHole'), hudPhase = document.getElementById('lzPhase'), bar = document.getElementById('lzBar');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, sheet = null, holes = [], texSteel = null, texGold = null;

  /* ---------- textures ---------- */
  function brushed(w, h, stops, lineCol) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, w, h);
    stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < h * 1.4; i++) {               // hairline brushing
      x.strokeStyle = `rgba(${lineCol},${Math.random() * 0.09})`; x.lineWidth = Math.random() * 1.2 + 0.2;
      const y = Math.random() * h; x.beginPath(); x.moveTo(0, y); x.lineTo(w, y + (Math.random() - .5) * 2); x.stroke();
    }
    const sh = x.createLinearGradient(0, 0, w, 0);   // soft sheen band
    sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(.42, 'rgba(255,255,255,.16)'); sh.addColorStop(.5, 'rgba(255,255,255,.28)'); sh.addColorStop(.58, 'rgba(255,255,255,.12)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = sh; x.fillRect(0, 0, w, h);
    return c;
  }

  /* ---------- pattern: quatrefoil jali with small diamonds between ---------- */
  function shape(cx, cy, r, kind) {
    const pts = [], n = kind === 'flower' ? 180 : 36;
    for (let i = 0; i <= n; i++) {
      const a = i / n * Math.PI * 2 - Math.PI / 2;
      const rr = kind === 'flower' ? r * (0.8 + 0.2 * Math.cos(8 * a)) : r * (1 / (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)))) * 0.92;
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const path = new Path2D(); pts.forEach((p, i) => i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1])); path.closePath();
    return { pts, cum, len: cum[cum.length - 1], path, kind };
  }

  function layout() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
    const narrow = W < 700;
    const cols = narrow ? 4 : 7, rows = narrow ? 5 : 4;
    const maxW = W * (narrow ? 0.9 : 0.54), maxH = H * (narrow ? 0.56 : 0.62);
    const cs = Math.min(maxW / (cols + .5), maxH / (rows + .5));
    const sw = cs * cols + cs * 0.5, sh = cs * rows + cs * 0.5;
    sheet = { x: (narrow ? (W - sw) / 2 : W * 0.95 - sw), y: (H - sh) / 2 + (narrow ? H * 0.12 : 20), w: sw, h: sh, cs };
    holes = [];
    const ox = sheet.x + cs * 0.75, oy = sheet.y + cs * 0.75;
    for (let r = 0; r < rows; r++) {
      const order = [...Array(cols).keys()]; if (r % 2) order.reverse();       // boustrophedon, like a real CNC path
      order.forEach(c => holes.push(shape(ox + c * cs, oy + r * cs, cs * 0.4, 'flower')));
      if (r < rows - 1) {
        const ord2 = [...Array(cols - 1).keys()]; if (!(r % 2)) ord2.reverse();
        ord2.forEach(c => holes.push(shape(ox + (c + .5) * cs, oy + (r + .5) * cs, cs * 0.1, 'diamond')));
      }
    }
    const tw = Math.ceil(sw * dpr), th = Math.ceil(sh * dpr);
    texSteel = brushed(tw, th, [[0, '#8e949a'], [.35, '#c7cbcf'], [.6, '#a3a8ad'], [1, '#7d8288']], '255,255,255');
    texGold  = brushed(tw, th, [[0, '#9a7434'], [.35, '#f1d9a0'], [.6, '#c99a4c'], [1, '#8c6a2e']], '255,240,200');
  }

  /* ---------- sparks ---------- */
  const sparks = [];
  function emit(x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 380;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0, max: .25 + Math.random() * .55 });
    }
  }

  /* ---------- state ---------- */
  let prog = 0, shown = 0, lastMove = 0, lastT = performance.now();
  function readScroll() {
    const r = sec.getBoundingClientRect(), H2 = innerHeight;
    prog = Math.min(1, Math.max(0, -r.top / (r.height - H2)));
  }
  addEventListener('scroll', readScroll, { passive: true });

  function frame(t) {
    requestAnimationFrame(frame);
    const r = sec.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const dt = Math.min(.05, (t - lastT) / 1000); lastT = t;
    const prev = shown; shown += (prog - shown) * (reduce ? 1 : 0.12);
    if (Math.abs(shown - prev) > 0.0004) lastMove = t;
    draw(shown, t, dt, t - lastMove < 160);
  }

  function pointAt(h, f) {               // point at fraction f of hole outline
    const d = f * h.len; let i = 1; while (i < h.cum.length - 1 && h.cum[i] < d) i++;
    const s = (d - h.cum[i - 1]) / ((h.cum[i] - h.cum[i - 1]) || 1);
    return [h.pts[i - 1][0] + (h.pts[i][0] - h.pts[i - 1][0]) * s, h.pts[i - 1][1] + (h.pts[i][1] - h.pts[i - 1][1]) * s, i];
  }

  function draw(p, t, dt, cutting) {
    const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const cutP = Math.min(1, p / 0.8), coatP = Math.max(0, (p - 0.8) / 0.2);
    const k = cutP * holes.length, done = Math.floor(k), f = k - done;
    const S = sheet;

    // backlight seen through the cut holes
    const bl = c.createRadialGradient(S.x + S.w / 2, S.y + S.h / 2, 0, S.x + S.w / 2, S.y + S.h / 2, S.w * .7);
    bl.addColorStop(0, 'rgba(255,196,120,.95)'); bl.addColorStop(.5, 'rgba(196,110,40,.55)'); bl.addColorStop(1, 'rgba(60,24,8,0)');
    c.fillStyle = bl; c.fillRect(S.x - 40, S.y - 40, S.w + 80, S.h + 80);

    // sheet with finished holes removed
    const cut = new Path2D(); cut.rect(S.x, S.y, S.w, S.h);
    for (let i = 0; i < Math.min(done, holes.length); i++) cut.addPath(holes[i].path);
    c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 40; c.shadowOffsetY = 20;
    c.fillStyle = '#6d7277'; c.fill(cut, 'evenodd'); c.restore();
    c.save(); c.clip(cut, 'evenodd');
    c.drawImage(texSteel, S.x, S.y, S.w, S.h);
    if (coatP > 0) {                                     // PVD sweep: gold revealed top → bottom
      const y = S.y + S.h * coatP * 1.08;
      c.save(); c.beginPath(); c.rect(S.x, S.y, S.w, y - S.y); c.clip(); c.drawImage(texGold, S.x, S.y, S.w, S.h); c.restore();
      if (coatP < 1) {
        const g = c.createLinearGradient(0, y - 26, 0, y + 26);
        g.addColorStop(0, 'rgba(167,123,255,0)'); g.addColorStop(.5, 'rgba(200,170,255,.75)'); g.addColorStop(1, 'rgba(167,123,255,0)');
        c.fillStyle = g; c.fillRect(S.x, y - 26, S.w, 52);
      }
    }
    c.restore();
    // cut edges
    c.lineWidth = 1; c.strokeStyle = coatP > .5 ? 'rgba(90,60,20,.7)' : 'rgba(40,40,44,.75)';
    for (let i = 0; i < Math.min(done, holes.length); i++) c.stroke(holes[i].path);

    // hole currently being cut
    let head = null;
    if (done < holes.length && cutP < 1) {
      const h = holes[done]; const [hx, hy, idx] = pointAt(h, f);
      head = [hx, hy];
      const tailLen = Math.max(18, h.len * .18);
      for (let i = 1; i < idx; i++) {
        const dist = f * h.len - h.cum[i];
        const heat = Math.max(0, 1 - dist / tailLen);
        c.strokeStyle = heat > 0 ? `rgba(255,${Math.round(120 + 135 * heat)},${Math.round(60 * heat)},${.35 + .65 * heat})` : 'rgba(28,26,24,.9)';
        c.lineWidth = heat > 0 ? 1.4 + heat * 1.6 : 1.5;
        c.beginPath(); c.moveTo(h.pts[i - 1][0], h.pts[i - 1][1]); c.lineTo(h.pts[i][0], h.pts[i][1]); c.stroke();
      }
      c.beginPath(); c.moveTo(h.pts[idx - 1][0], h.pts[idx - 1][1]); c.lineTo(hx, hy); c.strokeStyle = '#fff6d8'; c.lineWidth = 3; c.stroke();
    }
    const gy = head ? head[1] : S.y + S.h * Math.min(1, coatP) , gx = head ? head[0] : S.x + S.w / 2;

    // gantry (bridge across the bed) + rails + carriage
    if (cutP < 1 || coatP === 0) {
      c.fillStyle = 'rgba(14,14,13,.72)'; c.fillRect(S.x - 34, gy - 14, S.w + 68, 28);
      c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(S.x - 34, gy - 14, S.w + 68, 1);
      c.fillStyle = '#1d1c1a'; c.fillRect(gx - 22, gy - 22, 44, 44);
      c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1; c.strokeRect(gx - 22.5, gy - 22.5, 45, 45);
      c.beginPath(); c.arc(gx, gy, 9, 0, Math.PI * 2); c.fillStyle = '#2c2a27'; c.fill(); c.stroke();
    }
    c.fillStyle = 'rgba(239,233,223,.16)'; c.fillRect(S.x - 34, S.y - 30, 3, S.h + 60); c.fillRect(S.x + S.w + 31, S.y - 30, 3, S.h + 60);

    // beam glow + sparks
    if (head && cutting) {
      c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(gx, gy, 0, gx, gy, 46);
      g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(.15, 'rgba(255,214,140,.9)'); g.addColorStop(.5, 'rgba(255,120,40,.25)'); g.addColorStop(1, 'rgba(255,80,20,0)');
      c.fillStyle = g; c.beginPath(); c.arc(gx, gy, 46, 0, Math.PI * 2); c.fill(); c.restore();
      if (!reduce) emit(gx, gy, 9);
    } else if (head) {
      c.save(); c.globalCompositeOperation = 'lighter';
      c.fillStyle = 'rgba(255,200,120,.35)'; c.beginPath(); c.arc(gx, gy, 5, 0, Math.PI * 2); c.fill(); c.restore();
    }
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.life += dt; if (s.life > s.max) { sparks.splice(i, 1); continue; }
      s.vy += 900 * dt; s.vx *= .985; s.x += s.vx * dt; s.y += s.vy * dt;
      const k2 = 1 - s.life / s.max;
      c.strokeStyle = `rgba(255,${Math.round(150 + 105 * k2)},${Math.round(70 * k2 * k2)},${k2})`; c.lineWidth = 1.2 + k2;
      c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * .018, s.y - s.vy * .018); c.stroke();
    }
    c.restore();

    // HUD
    hudHole.textContent = cutP < 1 ? `cutting ${String(Math.min(done + 1, holes.length)).padStart(2, '0')} / ${holes.length}` : `${holes.length} / ${holes.length} cut`;
    hudPhase.textContent = cutP < 1 ? '01 — laser cutting' : coatP < .97 ? '02 — pvd coating' : 'done — laser-cut jali, gold pvd';
    bar.style.transform = `scaleX(${p})`;
  }

  layout(); readScroll(); shown = prog;
  addEventListener('resize', () => { layout(); });
  requestAnimationFrame(frame);
})();
