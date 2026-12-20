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

  // dock: active page, shrink while scrolling down, light/dark like the top bar
  const dock = document.getElementById('dock'), top = document.getElementById('top');
  if (dock) {
    const page = (location.pathname.split('/').pop() || 'index.html').replace('.html', '') || 'index';
    dock.querySelectorAll('a[data-page]').forEach(a => a.dataset.page === page && a.setAttribute('aria-current', 'page'));
    let y0 = scrollY;
    const shade = () => {   // light or dark glass, from whatever section is behind the dock itself
      const r = dock.getBoundingClientRect(), under = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).find(e => !dock.contains(e));
      const sec = under && under.closest('[data-theme]'); dock.classList.toggle('on-light', !!sec && sec.dataset.theme === 'light');
    };
    addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - y0) > 6) { dock.classList.toggle('mini', y > y0 && y > 200); y0 = y; } shade(); }, { passive: true });
    shade(); setTimeout(shade, 600);
  }

  // refraction (Chromium only)
  const isChromium = !!(navigator.userAgentData && navigator.userAgentData.brands.some(b => /Chrom|Edge|Opera/i.test(b.brand))) || (/Chrome\//.test(navigator.userAgent) && !/Firefox|CriOS/.test(navigator.userAgent));
  if (reduce || !isChromium) return;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; document.body.append(svg);

  // displacement map for a rounded rectangle: red = sideways push, green = vertical push, 128 = none
  function lensMap(w, h, rad, bezel) {
    const k = Math.min(1, 640 / Math.max(w, h)), W = Math.max(8, Math.round(w * k)), H = Math.max(8, Math.round(h * k));
    const R = Math.min(rad, w / 2, h / 2) * k, B = bezel * k;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); const d = x.createImageData(W, H);
    const sdf = (px, py) => { const qx = Math.abs(px - W / 2) - (W / 2 - R), qy = Math.abs(py - H / 2) - (H / 2 - R); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - R; };
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
      const s = sdf(px + .5, py + .5), i = (py * W + px) * 4;
      let dx = 0, dy = 0;
      if (s < 0 && -s < B) {
        const t = 1 - (-s / B), bend = t * t * (3 - 2 * t);                      // strongest right at the rim
        const gx = sdf(px + 1.5, py + .5) - sdf(px - .5, py + .5), gy = sdf(px + .5, py + 1.5) - sdf(px + .5, py - .5), gl = Math.hypot(gx, gy) || 1;
        dx = -gx / gl * bend; dy = -gy / gl * bend;                             // pull the page in from beyond the edge
      }
      d.data[i] = 128 + dx * 127; d.data[i + 1] = 128 + dy * 127; d.data[i + 2] = 128; d.data[i + 3] = 255;
    }
    x.putImageData(d, 0, 0); return c.toDataURL();
  }
  let n = 0;
  function build(el) {
    const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return;
    const rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    const big = r.width * r.height > 400000, bezel = big ? 40 : Math.min(r.height * .5, 26), scale = big ? 60 : Math.min(48, r.height * .7);
    const key = `${Math.round(r.width)}x${Math.round(r.height)}x${rad}`; if (el._lgKey === key) return; el._lgKey = key;
    const id = el._lgId || (el._lgId = 'lg' + (n++));
    let f = document.getElementById(id);
    if (!f) { f = document.createElementNS(NS, 'filter'); f.id = id; svg.append(f); }
    f.setAttribute('x', 0); f.setAttribute('y', 0); f.setAttribute('width', r.width); f.setAttribute('height', r.height);
    f.setAttribute('filterUnits', 'userSpaceOnUse'); f.setAttribute('color-interpolation-filters', 'sRGB');
    f.innerHTML = `<feImage href="${lensMap(r.width, r.height, rad, bezel)}" x="0" y="0" width="${r.width}" height="${r.height}" preserveAspectRatio="none" result="m"/>
      <feDisplacementMap in="SourceGraphic" in2="m" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/>`;
    const blur = big ? 22 : el.classList.contains('dock') ? 6 : 8;
    el.style.backdropFilter = el.style.webkitBackdropFilter = `url(#${id}) blur(${blur}px) saturate(1.8) brightness(1.06)`;
  }
  const ro = new ResizeObserver(es => es.forEach(e => build(e.target)));
  els.forEach(el => ro.observe(el));
  // the menu opens later: build it when it becomes visible
  const menu = document.getElementById('menu');
  if (menu) new MutationObserver(() => menu.classList.contains('open') && (menu._lgKey = null, build(menu))).observe(menu, { attributes: true, attributeFilter: ['class'] });
})();
