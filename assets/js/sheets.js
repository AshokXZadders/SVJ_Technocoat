/* SVJ Technocoat — sections as a stack of sheets.
   Every section after the first is a sheet laid over the one before it: rounded top corners, a soft shadow,
   and one or two loose sheets peeking out behind its top edge, each set a little crooked so the stack looks
   hand-placed. Sheet colours follow the section they belong to (photo or flat colour). */
(() => {
  const secs = [...document.querySelectorAll('main > section, main > div[data-theme], body > footer')].filter(e => e.offsetHeight > 60);
  if (secs.length < 2) return;
  const rgb = c => { const m = (c || '').match(/[\d.]+/g); return m && (m[3] === undefined || +m[3] > .5) ? m.slice(0, 3).map(Number) : null; };
  const body = rgb(getComputedStyle(document.body).backgroundColor) || [18, 17, 16];
  const cv = document.createElement('canvas'); cv.width = cv.height = 24; const cx = cv.getContext('2d', { willReadFrequently: true });
  const coverImg = sec => { const st = sec.getBoundingClientRect().top; return [...sec.querySelectorAll('img')].find(i => { const r = i.getBoundingClientRect(); return r.width >= sec.offsetWidth * .85 && r.height >= Math.min(sec.offsetHeight, innerHeight) * .5 && r.top - st < 40; }); };
  function topColour(sec) {
    if (sec.dataset.edge) return sec.dataset.edge.split(',').map(Number);
    const img = coverImg(sec);
    if (img && img.complete && img.naturalWidth) try {
      cx.drawImage(img, 0, 0, 24, 24); const d = cx.getImageData(0, 0, 24, 3).data; let r = 0, g = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const n = d.length / 4; return [r / n, g / n, b / n];
    } catch (e) {}
    for (let e = sec; e; e = e.firstElementChild) { const c = rgb(getComputedStyle(e).backgroundColor); if (c) return c; if (e.children.length !== 1) break; }
    return body;
  }
  // a sheet a shade off the card: darker under light cards, lighter under dark ones
  const shade = (c, k) => { const lum = (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255; return c.map(v => Math.round(lum > .5 ? v * (1 - k * .45) : v + (255 - v) * k * .55)); };
  const rand = i => { const x = Math.sin(i * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); };

  const peeks = [];
  secs.forEach((sec, i) => {
    if (getComputedStyle(sec).position === 'static') sec.style.position = 'relative';
    sec.style.zIndex = 2 * i + 2;
    if (i === 0) return;
    sec.classList.add('sheet');
    if (!rgb(getComputedStyle(sec).backgroundColor)) sec.style.backgroundColor = `rgb(${topColour(sec).map(Math.round).join(',')})`;   // a sheet must be opaque
    const pk = document.createElement('div'); pk.className = 'stk'; pk.setAttribute('aria-hidden', 'true'); pk.style.zIndex = 2 * i + 1;
    const n = rand(i) > .25 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const s = document.createElement('i'), r1 = rand(i * 7 + k), r2 = rand(i * 13 + k * 3), r3 = rand(i * 5 + k * 11);
      s.style.left = (4 + r1 * 60 + k * 18) + 'px';
      s.style.right = (4 + r2 * 60 + k * 22) + 'px';
      s.style.setProperty('--lift', (24 + k * 18 + r3 * 12).toFixed(1) + 'px');
      s.dataset.rise = ((r1 - .5) * 30 * (k ? -1 : 1) + (k ? 6 : -5)).toFixed(1);   // px one end sits higher than the other
      s.dataset.k = k; s.style.setProperty('--jx', Math.round(r2 * 20) + 'px'); pk.append(s);
    }
    pk.dataset.lift = Math.max(...[...pk.children].map(e => parseFloat(e.style.getPropertyValue('--lift'))));
    sec.before(pk); peeks.push([pk, sec]);
  });
  const tilt = () => peeks.forEach(([pk]) => [...pk.children].forEach(s => { const w = Math.max(pk.offsetWidth - 80, 200); s.style.transform = `rotate(${(Math.atan2(+s.dataset.rise * Math.min(1, w / 900), w) * 57.3).toFixed(3)}deg)`; }));
  tilt(); addEventListener('resize', tilt);
  const paint = () => peeks.forEach(([pk, sec]) => { const c = topColour(sec); [...pk.children].forEach(s => s.style.background = `rgb(${shade(c, s.dataset.k === '1' ? .26 : .13).join(',')})`); });
  paint(); addEventListener('load', paint);
  secs.forEach(sec => { const img = coverImg(sec); if (img && !img.complete) img.addEventListener('load', paint, { once: true }); });

  // keep text clear of the sheets: the section above gets room at its bottom for the overlap + the loose sheets,
  // whenever text (or a pinned, moving layer) would otherwise end up underneath them
  const hasText = (el, top, bottom) => {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => n.data.trim() ? 1 : 2 });
    const rg = document.createRange();
    for (let n; (n = w.nextNode());) {
      const pe = n.parentElement; if (!pe || pe.closest('[aria-hidden="true"]') || getComputedStyle(pe).visibility === 'hidden') continue;
      rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (r.width && r.bottom > top && r.top < bottom) return true;
    }
    return false;
  };
  const hasSticky = el => [...el.querySelectorAll('*')].some(e => getComputedStyle(e).position === 'sticky');
  function clear() {
    const over = innerWidth <= 700 ? 22 : 30;
    peeks.forEach(([pk]) => {
      const prev = pk.previousElementSibling; if (!prev) return;
      if (prev.dataset.padBase === undefined) prev.dataset.padBase = getComputedStyle(prev).paddingBottom;
      prev.style.paddingBottom = ''; prev.style.setProperty('--sheet-clear', '0px');
      const need = over + (+pk.dataset.lift || 0) + 16, r = prev.getBoundingClientRect();
      if (prev.dataset.under !== undefined) prev.style.setProperty('--sheet-clear', Math.round(need) + 'px');   // its picture may run on under the sheets
      else if (hasSticky(prev) || hasText(prev, r.bottom - need - 6, r.bottom + 1))
        { prev.style.paddingBottom = `calc(${prev.dataset.padBase} + ${Math.round(need)}px)`; prev.style.setProperty('--sheet-clear', Math.round(need) + 'px'); }   // --sheet-clear: for layers pinned to the bottom of a fixed-height section
    });
  }
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(clear);
  addEventListener('load', clear);
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(clear, 200); });
})();

