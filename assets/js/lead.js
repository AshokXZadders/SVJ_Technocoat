/* SVJ Technocoat — the opening. Soft entrance for the copy, a gold-edged menu bar while it is over the picture,
   and the crafts: tapping one zooms the lobby picture in to a close-up of that finish. Nothing leaves the page. */
(() => {
  const sec = document.getElementById('lead'); if (!sec) return;
  const root = document.documentElement, bg = sec.querySelector('.atr-bg'), stage = sec.querySelector('.atr-stage'), panel = sec.querySelector('.atr-panel');
  requestAnimationFrame(() => sec.classList.add('in'));
  const tint = () => root.classList.toggle('on-atrium', sec.getBoundingClientRect().bottom > 60);
  tint(); addEventListener('scroll', tint, { passive: true });

  const tags = [...stage.querySelectorAll('.tag')], keys = tags.map(t => t.dataset.zoom), phone = matchMedia('(max-width:900px)');
  const still = matchMedia('(prefers-reduced-motion:reduce)'), pics = {};
  let cur = null, from = null;
  const box = k => tags[keys.indexOf(k)].dataset[phone.matches ? 'm' : 'w'].split(',').map(v => v / 100);

  // the sharp close-up sits exactly over its place in the lobby picture
  function pic(k) {
    const id = (phone.matches ? 'm-' : '') + k; if (pics[id]) return pics[id];
    const [x0, x1, y0, y1] = box(k), d = document.createElement('div'), im = new Image();
    d.className = 'atr-zoom'; d.style.cssText = `left:${x0 * 100}%;top:${y0 * 100}%;width:${(x1 - x0) * 100}%;height:${(y1 - y0) * 100}%`;
    im.alt = ''; im.src = `${root.dataset.root || ''}assets/lobby/zoom-${id}.webp`; d.append(im); stage.append(d);
    d.ready = im.decode().catch(() => {}); return pics[id] = d;
  }
  function place() {
    if (!cur) { stage.style.transform = ''; return; }
    const [x0, x1, y0, y1] = box(cur), W = bg.clientWidth, H = bg.clientHeight, w = stage.offsetWidth, h = stage.offsetHeight;
    const s = Math.max(W / ((x1 - x0) * w), H / ((y1 - y0) * h));
    const lift = Math.min(Math.max(H - innerHeight, 0), 88) / 2;   // part of the picture sits below the fold on wide screens: centre on what is visible
    stage.style.transform = `translate(${W / 2 - stage.offsetLeft - s * w * (x0 + x1) / 2}px,${H / 2 - lift - stage.offsetTop - s * h * (y0 + y1) / 2}px) scale(${s})`;
  }
  function show(k, focus) {
    const d = pic(k); cur = k;
    stage.classList.add('moving'); sec.classList.add('zoomed'); panel.inert = false; panel.setAttribute('aria-hidden', 'false');
    panel.querySelectorAll('.ap').forEach(e => e.classList.toggle('on', e.dataset.k === k));
    place();
    Object.values(pics).forEach(e => e !== d && e.classList.remove('on'));
    d.ready.then(() => { if (cur === k) d.classList.add('on'); });
    if (still.matches) stage.classList.remove('moving');
    const r = bg.getBoundingClientRect(); if (r.top < -40 || (phone.matches && r.bottom > innerHeight + 40)) scrollTo({ top: 0, behavior: still.matches ? 'instant' : 'smooth' });
    if (focus) panel.querySelector('.ap.on h2').focus({ preventScroll: true });
    const n = keys[(keys.indexOf(k) + 1) % keys.length]; setTimeout(() => cur && pic(n), 1300);
  }
  function close() {
    if (!cur) return; cur = null; stage.classList.add('moving'); sec.classList.remove('zoomed'); panel.inert = true; panel.setAttribute('aria-hidden', 'true');
    Object.values(pics).forEach(e => e.classList.remove('on')); place(); if (still.matches) stage.classList.remove('moving');
    if (from) from.focus({ preventScroll: true });
  }
  stage.addEventListener('transitionend', e => { if (e.target === stage) stage.classList.remove('moving'); });   // redraw sharp once it has settled
  sec.querySelectorAll('[data-zoom]').forEach(b => {
    b.addEventListener('pointerenter', () => pic(b.dataset.zoom), { once: true });
    b.addEventListener('click', () => { from = b; show(b.dataset.zoom, true); });
  });
  panel.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.step) show(keys[(keys.indexOf(cur) + +b.dataset.step + keys.length) % keys.length]); else close();
  });
  bg.addEventListener('click', e => { if (cur && !panel.contains(e.target) && !e.target.closest('[data-zoom]')) close(); });
  addEventListener('keydown', e => {
    if (!cur || document.querySelector('.menu.open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') show(keys[(keys.indexOf(cur) + (e.key === 'ArrowRight' ? 1 : -1) + keys.length) % keys.length]);
  });
  addEventListener('resize', place);
  phone.addEventListener('change', () => { if (cur) { Object.values(pics).forEach(e => e.classList.remove('on')); show(cur); } });
})();
