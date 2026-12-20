/* SVJ Technocoat — seamless section changes.
   Where two neighbouring sections differ a lot in colour (black into the green photo, dark into paper…),
   the lower one gets a soft fade at its top from the colour the upper one ends on.
   Edge colours come from each section's background, or from the photo that fills it. */
(() => {
  const secs = [...document.querySelectorAll('main > section, main > div[data-theme], body > footer')].filter(e => e.offsetHeight > 80);
  if (secs.length < 2) return;
  const rgb = c => { const m = (c || '').match(/[\d.]+/g); return m && (m[3] === undefined || +m[3] > .5) ? m.slice(0, 3).map(Number) : null; };
  const body = rgb(getComputedStyle(document.body).backgroundColor) || [18, 17, 16];
  const cv = document.createElement('canvas'); cv.width = cv.height = 24; const cx = cv.getContext('2d', { willReadFrequently: true });

  // the photo that fills a section, if any
  const coverImg = sec => [...sec.querySelectorAll('img')].find(i => { const r = i.getBoundingClientRect(); return r.width >= sec.offsetWidth * .85 && r.height >= Math.min(sec.offsetHeight, innerHeight) * .5; });
  function edge(sec, side) {
    if (sec.dataset.edge) return sec.dataset.edge.split(',').map(Number);   // set by hand where the colour comes from a 3D canvas
    const img = coverImg(sec);
    if (img && img.complete && img.naturalWidth) {
      try {
        cx.drawImage(img, 0, 0, 24, 24);
        const d = cx.getImageData(0, side === 'top' ? 0 : 21, 24, 3).data; let r = 0, g = 0, b = 0;
        for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
        const n = d.length / 4; return [r / n, g / n, b / n];
      } catch (e) {}
    }
    for (let e = sec; e; e = e.firstElementChild) { const c = rgb(getComputedStyle(e).backgroundColor); if (c) return c; if (e.children.length !== 1) break; }
    return body;
  }
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 40;

  function seam(lower, from) {
    let s = lower.querySelector(':scope > .seam');
    if (!from) { s && s.remove(); return; }
    if (!s) {
      s = document.createElement('div'); s.className = 'seam'; s.setAttribute('aria-hidden', 'true');
      if (getComputedStyle(lower).position === 'static') lower.style.position = 'relative';
      lower.prepend(s);
    }
    const c = from.map(Math.round).join(',');
    // eased fade, so it melts rather than leaving a grey band
    s.style.background = `linear-gradient(rgb(${c}) 0%, rgba(${c},.82) 18%, rgba(${c},.55) 38%, rgba(${c},.28) 60%, rgba(${c},.1) 80%, rgba(${c},0) 100%)`;
  }
  function run() {
    for (let i = 1; i < secs.length; i++) {
      const a = edge(secs[i - 1], 'bottom'), b = edge(secs[i], 'top');
      seam(secs[i], far(a, b) ? a : null);
    }
  }
  run();
  addEventListener('load', run);
  // photos that load late (lazy images) update their seams
  secs.forEach(sec => { const img = coverImg(sec); if (img && !img.complete) img.addEventListener('load', run, { once: true }); });
})();
