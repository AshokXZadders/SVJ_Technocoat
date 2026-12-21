/* SVJ Technocoat — small, quiet behaviour: header, mobile menu, reveal, gallery filter + viewer, enquiry form. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* header: solid once you scroll; hides going down, returns going up */
  const hd = $('.hd');
  if (hd) {
    let last = scrollY;
    const on = () => {
      const y = scrollY;
      hd.classList.toggle('solid', y > 40);
      hd.classList.toggle('hide', y > 400 && y > last && !document.body.classList.contains('menu-open'));
      last = y;
    };
    on(); addEventListener('scroll', on, { passive: true });
  }

  /* mobile menu */
  const mnav = $('.mnav'), mb = $('.menu-btn');
  if (mnav && mb) {
    const set = o => { mnav.classList.toggle('open', o); document.body.classList.toggle('menu-open', o); mb.setAttribute('aria-expanded', o); mnav.setAttribute('aria-hidden', !o); };
    mb.onclick = () => set(true); $('.x', mnav).onclick = () => set(false);
    addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  }

  /* reveal */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }) : null;
  $$('.rv').forEach(el => io ? io.observe(el) : el.classList.add('in'));

  /* gallery: filter + viewer */
  const gal = $('.gal');
  if (gal) {
    const figs = $$('figure', gal), bar = $('.filters');
    if (bar) bar.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('button', bar).forEach(x => x.setAttribute('aria-pressed', x === b));
      figs.forEach(f => f.hidden = b.dataset.c !== 'all' && f.dataset.c !== b.dataset.c);
    });
    const lb = $('.lb'), li = $('img', lb), cap = $('.cap', lb);
    let list = [], i = 0;
    const show = () => { const f = list[i], im = $('img', f); li.src = im.dataset.full || im.src; li.alt = im.alt; cap.textContent = $('figcaption', f)?.textContent || ''; };
    figs.forEach(f => $('button', f).onclick = () => { list = figs.filter(x => !x.hidden); i = list.indexOf(f); show(); lb.classList.add('open'); });
    const close = () => lb.classList.remove('open');
    $('.x', lb).onclick = close; lb.onclick = e => { if (e.target === lb) close(); };
    addEventListener('keydown', e => {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') { i = (i + 1) % list.length; show(); }
      if (e.key === 'ArrowLeft') { i = (i - 1 + list.length) % list.length; show(); }
    });
  }

  /* enquiry form → WhatsApp message, already written */
  const form = $('#enquiry');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(form), v = k => (d.get(k) || '').toString().trim();
    const lines = ['Hello SVJ Technocoat, I have an enquiry.', '', `Name: ${v('name')}`, v('company') && `Company: ${v('company')}`, v('city') && `City: ${v('city')}`, `Phone: ${v('phone')}`, `Work: ${v('work')}`, v('finish') && `Finish: ${v('finish')}`, v('qty') && `Quantity / size: ${v('qty')}`, '', v('message')].filter(x => x !== '' && x !== false && x !== undefined);
    window.open('https://wa.me/919638103000?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
  });
})();
