/* SVJ Technocoat — the opening: soft entrance for the text under the picture, and a solid menu bar while it is over the picture. */
(() => {
  const sec = document.getElementById('lead'); if (!sec) return;
  requestAnimationFrame(() => sec.classList.add('in'));
  const pic = sec.querySelector('.floor-pic'), tint = () => document.documentElement.classList.toggle('on-lobby', pic.getBoundingClientRect().bottom > 60);
  tint(); addEventListener('scroll', tint, { passive: true });
})();
