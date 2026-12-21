/* SVJ Technocoat — "Light, through metal."
   An arch-shaped window onto site footage of a backlit jali partition. The film is tied to scroll:
   scrolling down climbs the jali to its glowing arch, then pulls back to reveal the whole panel. */
(() => {
  const sec = document.getElementById('lux'); if (!sec) return;
  const v = sec.querySelector('video'), tc = sec.querySelector('.lx-t'), bar = sec.querySelector('.lx-tc i');
  const words = [...sec.querySelectorAll('.lx-h .w')], right = sec.querySelector('.lx-r');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { v.poster = 'assets/film/jali-end.jpg'; sec.classList.add('still'); words.forEach(w => w.classList.add('on')); right.classList.add('on'); return; }

  // load the film only as the section comes near, and wake it once for mobile browsers that won't seek a cold video
  let loaded = false;
  const load = () => { if (loaded) return; loaded = true; v.src = v.dataset.src; v.preload = 'auto'; v.load(); };
  new IntersectionObserver(es => es.forEach(e => e.isIntersecting && load()), { rootMargin: '150% 0px' }).observe(sec);
  const wake = () => { if (!loaded) load(); const p = v.play(); if (p) p.then(() => v.pause()).catch(() => {}); removeEventListener('touchstart', wake); removeEventListener('pointerdown', wake); };
  addEventListener('touchstart', wake, { passive: true }); addEventListener('pointerdown', wake);

  const clamp = x => Math.max(0, Math.min(1, x)), mm = s => '00:' + String(Math.floor(s)).padStart(2, '0');
  let t = 0, raf = 0, on = false;
  new IntersectionObserver(es => es.forEach(e => { on = e.isIntersecting; if (on && !raf) raf = requestAnimationFrame(tick); }), { rootMargin: '10% 0px' }).observe(sec);

  function tick() {
    raf = 0;
    const r = sec.getBoundingClientRect(), pad = parseFloat(getComputedStyle(sec).paddingBottom) || 0;
    const p = clamp(-r.top / Math.max(1, r.height - pad - innerHeight));   // finish before the pinned stage starts to leave
    const k = clamp((p - .05) / .86);                                  // share of the film shown
    sec.style.setProperty('--in', clamp(p / .08).toFixed(3));
    sec.style.setProperty('--end', clamp((k - .82) / .18).toFixed(3));
    words.forEach((w, i) => w.classList.toggle('on', p > .04 + i * .14));
    right.classList.toggle('on', p > .52);
    const d = v.duration || 0;
    if (d) {
      const target = k * (d - .05);
      t += (target - t) * .2;
      if (Math.abs(v.currentTime - t) > .035 && !v.seeking) v.currentTime = t;
      tc.textContent = mm(t);
    }
    bar.style.transform = `scaleX(${k.toFixed(3)})`;
    if (on) raf = requestAnimationFrame(tick);
  }
})();
