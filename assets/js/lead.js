/* SVJ Technocoat — the opening: four still renders of one hotel lobby (modelled in Blender).
   The picture changes with a soft fade every few seconds; the names below choose one, and pause stops it. */
(() => {
  const sec = document.getElementById('lead'); if (!sec) return;
  requestAnimationFrame(() => sec.classList.add('in'));
  const shots = [...sec.querySelectorAll('.shot')], tabs = [...sec.querySelectorAll('.shot-tab')], pause = sec.querySelector('.shot-pause');
  const HOLD = 7000; let cur = 0, timer = 0, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches, seen = true;
  const load = async i => {      // the other pictures are fetched only after the page is ready
    const p = shots[i]; p.querySelectorAll('[data-srcset]').forEach(s => { s.srcset = s.dataset.srcset; s.removeAttribute('data-srcset'); });
    const im = p.querySelector('img'); if (im.dataset.src) { im.src = im.dataset.src; im.removeAttribute('data-src'); }
    try { await im.decode(); } catch (e) { return false; } return true;
  };
  let want = 0;
  const show = async i => {
    want = i; if (!await load(i) || want !== i) return;
    cur = i; shots.forEach((s, k) => s.classList.toggle('on', k === i)); tabs.forEach((t, k) => t.setAttribute('aria-pressed', k === i)); arm();
  };
  const arm = () => { clearTimeout(timer); if (playing && seen && !document.hidden) timer = setTimeout(() => show((cur + 1) % shots.length), HOLD); };
  const setPlay = v => { playing = v; pause.setAttribute('aria-label', v ? 'Pause pictures' : 'Play pictures'); pause.classList.toggle('off', !v); arm(); };
  tabs.forEach((t, i) => t.addEventListener('click', () => { setPlay(false); show(i); }));
  pause.addEventListener('click', () => setPlay(!playing));
  document.addEventListener('visibilitychange', arm);
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; arm(); }).observe(sec);
  const start = () => { setPlay(playing); if (playing) load(1); };
  document.readyState === 'complete' ? start() : addEventListener('load', start);
  /* over the pictures the menu bar gets a dark tint, so its text stays readable */
  const pin = sec.querySelector('.lobby-pin'), tint = () => document.documentElement.classList.toggle('on-lobby', pin.getBoundingClientRect().bottom > 40);
  tint(); addEventListener('scroll', tint, { passive: true });
})();
