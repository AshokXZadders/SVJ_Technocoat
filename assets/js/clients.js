/* SVJ Technocoat — client name slider.
   Two rows drift in opposite directions; scrolling the page speeds them up and sets their direction,
   you can grab a row and throw it, hovering a name lights it gold. Reduced motion: static wrapped list. */
(() => {
  const rows = [...document.querySelectorAll('.cl-row')];
  if (!rows.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('cl-js');
  const S = rows.map((row, i) => ({ row, x: 0, w: 0, dir: i % 2 ? 1 : -1, base: i % 2 ? 34 : 42, v: 0, drag: null, hover: false }));
  const measure = () => S.forEach(s => { s.w = s.row.firstElementChild.getBoundingClientRect().width; });
  measure(); addEventListener('resize', measure); (document.fonts ? document.fonts.ready : Promise.resolve()).then(measure);

  let lastY = scrollY, scrollV = 0, sign = 1;
  addEventListener('scroll', () => { const d = scrollY - lastY; lastY = scrollY; scrollV += d; if (Math.abs(d) > 1) sign = Math.sign(d); }, { passive: true });

  S.forEach(s => {
    const r = s.row;
    r.addEventListener('pointerenter', () => s.hover = true);
    r.addEventListener('pointerleave', () => s.hover = false);
    r.addEventListener('pointerdown', e => { if (e.button) return; s.drag = { x: e.clientX, t: performance.now() }; s.v = 0; r.setPointerCapture(e.pointerId); r.classList.add('grab'); });
    r.addEventListener('pointermove', e => {
      if (!s.drag) return; const now = performance.now(), dx = e.clientX - s.drag.x;
      s.x += dx; s.v = dx / Math.max(1, now - s.drag.t) * 1000; s.drag = { x: e.clientX, t: now };
    });
    const end = () => { if (!s.drag) return; s.drag = null; r.classList.remove('grab'); };
    r.addEventListener('pointerup', end); r.addEventListener('pointercancel', end);
    r.addEventListener('click', e => { if (Math.abs(s.v) > 60) e.preventDefault(); }, true);
  });

  let t0 = performance.now(), boost = 0;
  const vis = new Set(); const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target)));
  S.forEach(s => io.observe(s.row));
  (function frame(t) {
    const dt = Math.min(.05, (t - t0) / 1000); t0 = t;
    boost += (Math.min(Math.abs(scrollV) * 9, 900) - boost) * Math.min(1, dt * 6); scrollV *= Math.pow(.02, dt);
    S.forEach(s => {
      if (!vis.has(s.row) || !s.w) return;
      if (!s.drag) {
        const cruise = s.hover ? 0 : (s.base + boost) * s.dir * sign;
        s.v += (cruise - s.v) * Math.min(1, dt * (s.hover ? 6 : 2.2));      // eases from a throw back to cruising
        s.x += s.v * dt;
      }
      s.x = ((s.x % s.w) - s.w) % s.w;                                          // keep in [-w, 0)
      s.row.style.transform = `translate3d(${s.x.toFixed(2)}px,0,0)`;
    });
    requestAnimationFrame(frame);
  })(t0);
})();
