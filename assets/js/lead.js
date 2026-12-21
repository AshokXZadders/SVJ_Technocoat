/* SVJ Technocoat — opening section: a tall frame cycling through installed work, with a caption and a progress line. */
(() => {
  const sec = document.getElementById('lead'); if (!sec) return;
  const imgs = [...sec.querySelectorAll('.lead-slides img')], t = sec.querySelector('.lead-cap-t'), n = sec.querySelector('.lead-cap-n'), bar = sec.querySelector('.lead-bar b');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, HOLD = 5200;
  let i = 0, timer;
  const show = k => {
    i = (k + imgs.length) % imgs.length;
    imgs.forEach((im, j) => im.classList.toggle('on', j === i));
    t.textContent = imgs[i].dataset.cap; n.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(imgs.length).padStart(2, '0');
    bar.style.transition = 'none'; bar.style.transform = 'scaleX(0)';
    if (!reduce) requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transition = `transform ${HOLD}ms linear`; bar.style.transform = 'scaleX(1)'; }));
  };
  show(0);
  if (!reduce) { const run = () => { clearInterval(timer); timer = setInterval(() => !document.hidden && show(i + 1), HOLD); }; run();
    sec.querySelector('.lead-frame').addEventListener('click', () => { show(i + 1); run(); }); }
  requestAnimationFrame(() => sec.classList.add('in'));
})();
