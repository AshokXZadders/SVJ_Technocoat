/* SVJ Technocoat — photo panels standing on the gold globe.
   Grids of project photos, each a different size, stand on the outer ring of the globe and drift slowly
   along its arch, left to right. On the right-hand side each grid turns, corner to corner, into its sketch.
   The globe (gglobe.js) reports where its ring is on screen every frame; this file only places the panels. */
(() => {
  const sec = document.getElementById('gg'); if (!sec) return;
  const PANELS = [{"c":"furniture","cols":3,"rows":3,"f":["gal-139","gal-158","gal-127","gal-153","gal-151","gal-117","gal-104","gal-96","gal-120"],"n":["Nesting coffee tables","Sculpted console","Dining table","Round side table","Marble-top console","Sculptural centre table","Side table","Ring-base console","Cross-frame console"]},{"c":"seating","cols":2,"rows":2,"f":["gal-159","gal-116","gal-110","gal-103"],"n":["Bar stools","Dining chair","Velvet bar stool","Bar stools"]},{"c":"screens","cols":2,"rows":3,"f":["gal-106","gal-147","gal-130","gal-128","gal-126","gal-112"],"n":["Jali partition","Leaf-pattern screen","Geometric jali panel","Partition screen","Screen wall","Arched screen"]},{"c":"spaces","cols":3,"rows":2,"f":["gal-157","gal-111","gal-77","gal-26","gal-23","gal-144"],"n":["Staircase railing","Interior detailing","Lift lobby","Interior","Interior cladding","Reception"]},{"c":"retail","cols":2,"rows":2,"f":["gal-155","gal-154","gal-143","gal-140"],"n":["SVJ display","Display shelving","Shelving unit","Garment rack"]},{"c":"objects","cols":2,"rows":3,"f":["gal-150","gal-149","gal-145","gal-141","gal-66","gal-63"],"n":["Rainbow PVD cutlery","Rainbow PVD sheet","Copper PVD cutlery","Rainbow cutlery","Gold serving trays","Gold tableware"]},{"c":"furniture","cols":2,"rows":2,"f":["gal-109","gal-93","gal-61","gal-122"],"n":["Dining table","Nesting tables","Dining room","Round dining table"]},{"c":"spaces","cols":2,"rows":3,"f":["gal-148","gal-146","gal-134","gal-133","gal-132","gal-108"],"n":["Wall cladding","Reception counter","Hotel lounge","Lobby screens","Lift doors","Glass & metal frame"]},{"c":"screens","cols":3,"rows":2,"f":["gal-107","gal-102","gal-82","gal-42","gal-40","gal-37"],"n":["Art-deco fan panel","Lattice panel","Hexagon screen","Organic screen","Partition","Room divider"]}];
  const CATS = window.SVJ_CATS || {};
  const SCALE = [1.18, .86, 1.02, 1.3, .8, 1.08, .92, 1.22, .88];       // uneven on purpose
  const layer = document.createElement('div'); layer.className = 'gg-fan'; layer.setAttribute('aria-hidden', 'true');
  sec.querySelector('canvas').after(layer);
  const els = PANELS.map((p, i) => {
    const a = document.createElement('a'); a.className = 'fp'; a.href = 'projects.html#all-work'; a.tabIndex = -1;
    a.style.setProperty('--cols', p.cols); a.style.setProperty('--rows', p.rows); a.style.setProperty('--k', SCALE[i % SCALE.length]);
    const grid = (sk) => `<div class="fp-g${sk ? ' fp-sk' : ''}">${p.f.map((f, j) => `<img src="assets/fan/${f}${sk ? '-s' : ''}.webp" alt="" loading="eager" decoding="async" draggable="false">`).join('')}</div>`;
    a.innerHTML = `<span class="fp-l">${(CATS[p.c] || p.c).toLowerCase()} · ${p.f.length}</span>${grid(false)}${grid(true)}`;
    layer.append(a); return a;
  });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let off = 0, sizes = [], hover = false;
  sec.addEventListener('pointerenter', () => hover = true); sec.addEventListener('pointerleave', () => hover = false);
  const measure = () => { sizes = els.map(e => [e.offsetWidth, e.offsetHeight]); };
  addEventListener('resize', measure); (document.fonts ? document.fonts.ready : Promise.resolve()).then(measure);
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // the arch from left (t = 3.05) to right (t = .25), sampled each frame and measured by length on screen
  const N = 72;
  window.SVJ_FAN = (arc, dt) => {
    const narrow = layer.clientWidth < 760, T0 = narrow ? 2.25 : 2.15, T1 = narrow ? .62 : .5;   // desktop starts right of the heading
    if (!sizes.length || !sizes[0][0]) measure();
    const pts = [], len = [0];
    for (let i = 0; i <= N; i++) { const q = arc(T0 + (T1 - T0) * i / N); pts.push(q); if (i) len.push(len[i - 1] + Math.hypot(q.x - pts[i - 1].x, q.y - pts[i - 1].y)); }
    const L = len[N], W = layer.clientWidth, gap = Math.max(14, W * .012);
    const track = sizes.reduce((s, [w]) => s + w + gap, 0) + W * .25;
    if (!reduce) off += dt * (hover ? 9 : 26);                                            // px per second along the arch
    let cum = 0;
    els.forEach((e, i) => {
      const [w, h] = sizes[i]; let s = ((cum + off) % track + track) % track - (track - L) / 2;       // distance along the arch to the panel's left edge
      cum += w + gap;
      const c = Math.max(0, Math.min(L, s + w / 2));
      let k = 1; while (k < N && len[k] < c) k++;
      const f = (c - len[k - 1]) / Math.max(1, len[k] - len[k - 1]), a = pts[k - 1], b = pts[k];
      const x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f, nx = a.nx + (b.nx - a.nx) * f, ny = a.ny + (b.ny - a.ny) * f;
      const ang = Math.atan2(nx, -ny) * 57.2958, u = c / L;
      const on = s + w > 0 && s < L;
      e.style.opacity = on ? (1 - sm(.42, .5, Math.abs(u - .5))).toFixed(3) : 0;
      e.style.transform = `translate3d(${(x - w / 2).toFixed(1)}px,${(y - h).toFixed(1)}px,0) rotate(${ang.toFixed(2)}deg) translateY(${-gap * .6}px)`;
      e.style.setProperty('--s', sm(.6, .9, u).toFixed(3));                                // right-hand side: the grid turns into its sketch
    });
  };
})();
