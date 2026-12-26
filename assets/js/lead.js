/* SVJ Technocoat — the opening: soft entrance for the copy, and a gold-edged menu bar while it is over the picture. */
(() => {
  const sec = document.getElementById('lead'); if (!sec) return;
  requestAnimationFrame(() => sec.classList.add('in'));
  const tint = () => document.documentElement.classList.toggle('on-atrium', sec.getBoundingClientRect().bottom > 60);
  tint(); addEventListener('scroll', tint, { passive: true });
})();
