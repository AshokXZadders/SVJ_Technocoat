/* SVJ Technocoat — liquid glass.
   Each glass surface gets a refraction map shaped to its own rounded outline: near the rim the page behind
   is bent sideways, like light through the edge of a lens. Chromium renders SVG filters in backdrop-filter;
   other browsers keep the frosted fallback from the CSS. A soft highlight follows the pointer everywhere. */
(() => {
  const els = [...document.querySelectorAll('.glass')];
  if (!els.length) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(prefers-reduced-transparency: reduce)').matches;

  // highlight that follows the pointer
  addEventListener('pointermove', e => {
    for (const el of els) {
      const r = el.getBoundingClientRect(); if (!r.width) continue;
      const near = e.clientX > r.left - 120 && e.clientX < r.right + 120 && e.clientY > r.top - 120 && e.clientY < r.bottom + 120;
      el.style.setProperty('--gl', near ? 1 : 0);
      if (near) { el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
    }
  }, { passive: true });

  // refraction (Chromium only)
  const isChromium = !!(navigator.userAgentData && navigator.userAgentData.brands.some(b => /Chrom|Edge|Opera/i.test(b.brand))) || (/Chrome\//.test(navigator.userAgent) && !/Firefox|CriOS/.test(navigator.userAgent));
  if (reduce || !isChromium) return;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; document.body.append(svg);

  // lens map for a rounded rectangle: red = sideways push, green = vertical push, 128 = none.
  // Two parts: the whole pane magnifies (pulls the page in toward the centre) and the rim bends hard.
  function lensMap(w, h, rad, bezel) {
    const k = Math.min(1, 640 / Math.max(w, h)), W = Math.max(8, Math.round(w * k)), H = Math.max(8, Math.round(h * k));
    const R = Math.min(rad, w / 2, h / 2) * k, B = bezel * k;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); const d = x.createImageData(W, H);
    const sdf = (px, py) => { const qx = Math.abs(px - W / 2) - (W / 2 - R), qy = Math.abs(py - H / 2) - (H / 2 - R); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - R; };
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
      const s = sdf(px + .5, py + .5), i = (py * W + px) * 4;
      let dx = 0, dy = 0;
      if (s < 0) {
        dx = -(px - W / 2) / (W / 2) * .05; dy = -(py - H / 2) / (H / 2) * .06;      // barely magnify, so things crossing the edge line up      // magnify through the middle
        if (-s < B) {
          const t = 1 - (-s / B), bend = t * t;                                    // hard bend toward the rim
          const gx = sdf(px + 1.5, py + .5) - sdf(px - .5, py + .5), gy = sdf(px + .5, py + 1.5) - sdf(px + .5, py - .5), gl = Math.hypot(gx, gy) || 1;
          dx += -gx / gl * bend * .9; dy += -gy / gl * bend * .9;             // the rim samples from just inside it (never from outside, which would show twice)
        }
      }
      d.data[i] = 128 + Math.max(-1, Math.min(1, dx)) * 127; d.data[i + 1] = 128 + Math.max(-1, Math.min(1, dy)) * 127; d.data[i + 2] = 128; d.data[i + 3] = 255;
    }
    x.putImageData(d, 0, 0); return c.toDataURL();
  }
  let n = 0;
  function build(el) {
    const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return;
    const rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    const big = r.width * r.height > 400000, bezel = big ? 60 : Math.min(r.height * .45, 30), scale = big ? 34 : Math.min(22, r.height * .36);   // small enough that nothing repeats across the rim
    const key = `${Math.round(r.width)}x${Math.round(r.height)}x${rad}`; if (el._lgKey === key) return; el._lgKey = key;
    const id = el._lgId || (el._lgId = 'lg' + (n++));
    let f = document.getElementById(id);
    if (!f) { f = document.createElementNS(NS, 'filter'); f.id = id; svg.append(f); }
    f.setAttribute('x', 0); f.setAttribute('y', 0); f.setAttribute('width', r.width); f.setAttribute('height', r.height);
    f.setAttribute('filterUnits', 'userSpaceOnUse'); f.setAttribute('color-interpolation-filters', 'sRGB');
    // lens map mixed with a soft liquid wave, so whatever passes behind ripples as well as bends
    f.innerHTML = `<feImage href="${lensMap(r.width, r.height, rad, bezel)}" x="0" y="0" width="${r.width}" height="${r.height}" preserveAspectRatio="none" result="lens"/>
      <feTurbulence type="fractalNoise" baseFrequency="${(big ? .004 : .009).toFixed(4)} ${(big ? .006 : .02).toFixed(4)}" numOctaves="2" seed="7" result="wave0"/>
      <feGaussianBlur in="wave0" stdDeviation="${big ? 6 : 3}" result="wave"/>
      <feComposite in="lens" in2="wave" operator="arithmetic" k1="0" k2=".8" k3=".2" k4="0" result="m"/>
      <feDisplacementMap in="SourceGraphic" in2="m" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/>`;
    const blur = big ? 4 : 1.2;
    el.style.backdropFilter = el.style.webkitBackdropFilter = `url(#${id}) blur(${blur}px) saturate(1.4) brightness(1.04)`;
  }
  const ro = new ResizeObserver(es => es.forEach(e => build(e.target)));
  els.forEach(el => ro.observe(el));
  // the menu opens later: build it when it becomes visible
  const menu = document.getElementById('menu');
  if (menu) new MutationObserver(() => menu.classList.contains('open') && (menu._lgKey = null, build(menu))).observe(menu, { attributes: true, attributeFilter: ['class'] });
})();
