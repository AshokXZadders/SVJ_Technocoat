/* SVJ Technocoat — shared behaviour for every page. Each block only runs if its markup is on the page. */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const T = window.T || (s => (window.SVJ_T || {})[s] || s), LANG = document.documentElement.lang.slice(0, 2);
/* words for scripts without spaces (Japanese), punctuation kept with the word before it */
const chunks = t => {
  if (LANG !== 'ja' || !window.Intl || !Intl.Segmenter) return t.split(/(\s+)/);
  const o = []; for (const { segment: g } of new Intl.Segmenter('ja', { granularity: 'word' }).segment(t)) (o.length && /^[\p{P}ー]+$/u.test(g) && !/^[「(]/.test(g)) ? o[o.length - 1] += g : (o.length && /^[ぁ-ん]{1,2}$/.test(g) && /\S$/.test(o[o.length - 1])) ? o[o.length - 1] += g : o.push(g);
  return o;
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
$$('[data-year]').forEach(e => e.textContent = new Date().getFullYear());
requestAnimationFrame(() => document.body.classList.add('ready'));

/* ---------- header: current page, menu, colour follows the section under it ---------- */
const here = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';
$$('[data-page]').forEach(a => { if (a.dataset.page === here) a.setAttribute('aria-current', 'page'); });
const menu = $('#menu'), mb = $('#menuBtn');
if (menu && mb) {
  const setMenu = o => { menu.classList.toggle('open', o); mb.setAttribute('aria-expanded', o); menu.setAttribute('aria-hidden', !o); document.documentElement.style.overflow = o ? 'hidden' : ''; };
  mb.onclick = () => setMenu(true); $('#closeBtn').onclick = () => setMenu(false);
  $$('#menu nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
}
/* ---------- language list ---------- */
const lbtn = $('#langBtn'), langs = $('#langs');
if (lbtn && langs) {
  const show = o => { if (o) { const r = lbtn.getBoundingClientRect(); langs.style.top = r.bottom + 14 + 'px'; langs.style.right = Math.max(12, document.documentElement.clientWidth - r.right - 60) + 'px'; } langs.hidden = !o; lbtn.setAttribute('aria-expanded', o); };
  lbtn.addEventListener('click', e => { e.stopPropagation(); show(langs.hidden); if (!langs.hidden) (langs.querySelector('[aria-current]') || langs.firstElementChild).focus({ preventScroll: true }); });
  document.addEventListener('click', e => { if (!langs.contains(e.target)) show(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !langs.hidden) { show(false); lbtn.focus(); } });
  addEventListener('scroll', () => { if (!langs.hidden) show(false); }, { passive: true });
  langs.addEventListener('keydown', e => { const a = $$('a', langs), i = a.indexOf(document.activeElement); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); a[(i + (e.key === 'ArrowDown' ? 1 : -1) + a.length) % a.length].focus(); } });
  $$('.langs a, .menu-langs a').forEach(a => a.addEventListener('click', () => { if (location.hash) a.hash = location.hash; }));
}
const top = $('#top'), themed = $$('[data-theme]');
function headerState() {
  if (!top) return;
  let cur = null;
  for (const s of themed) { const r = s.getBoundingClientRect(); if (r.top <= 40 && r.bottom > 40) { cur = s; break; } }
  top.classList.toggle('on-light', scrollY > 40 || (!!cur && cur.dataset.theme === 'light'));   // the solid bar is always off white
  top.classList.toggle('scrolled', scrollY > 40);
}

/* ---------- reveal on scroll ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
$$('.rv').forEach((el, i) => { el.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(el); });

/* ---------- count-up numbers ---------- */
const co = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; co.unobserve(e.target);
  const el = e.target, to = parseFloat(el.dataset.count), dec = (el.dataset.count.split('.')[1] || '').length, suf = el.innerHTML.match(/<sup>.*<\/sup>/)?.[0] || '';
  const t0 = performance.now(), dur = reduce ? 1 : 1600;
  const step = t => { const k = clamp((t - t0) / dur), v = to * (1 - Math.pow(1 - k, 3)); el.innerHTML = v.toFixed(dec).replace(/\B(?=(\d{3})+$)/g, ',') + suf; if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}), { threshold: .5 });
$$('[data-count]').forEach(el => co.observe(el));

/* ---------- word-by-word statement ---------- */
const big = $('#bigText'), stmt = $('#statement');
let words = [];
if (big) {
  (function split(node) {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        chunks(n.textContent).forEach(t => { if (!t) return; if (/^\s+$/.test(t)) frag.append(t); else { const s = document.createElement('span'); s.className = 'w'; s.textContent = t; frag.append(s); } });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) n.classList.add('w');
    });
  })(big);
  words = $$('.w', big);
}

/* ---------- scroll-linked effects ---------- */
const word = $('#heroWord'), obj = $('#heroObj'), mega = $('#mega'), chamber = $('#chamber'), proc = $('#process');
const par = $$('[data-parallax]');
const stackSec = $('#stack'), pct = $('#stackPct'), scards = $$('.scard');
const reel = $('#reel'), track = $('#reelTrack');
function onScroll() {
  headerState();
  const y = scrollY, H = innerHeight;
  if (word && !reduce) {
    const set = word.closest('section').getBoundingClientRect();
    if (set.bottom > 0 && set.top < H) { const k = Math.max(0, -set.top); word.style.transform = `translate3d(0,${k * 0.38}px,0)`;   /* the furniture cut-out stays locked to the photo, so nothing doubles */ }
  }
  if (big && stmt) {
    const r = stmt.getBoundingClientRect(), p = clamp(-r.top / (r.height - H) * 1.15), n = Math.round(p * words.length);
    words.forEach((w, i) => w.classList.toggle('on', reduce || i < n));
  }
  if (mega) { const mr = mega.getBoundingClientRect(); if (mr.bottom > 0 && mr.top < H) mega.style.backgroundPosition = `${15 + (H - mr.top) / (H + mr.height) * 70}% 32%`; }
  if (chamber && proc) { const pr = proc.getBoundingClientRect(); chamber.style.setProperty('--p', clamp(-pr.top / (pr.height - H)).toFixed(3)); }
  if (!reduce) par.forEach(el => { const r = el.parentElement.getBoundingClientRect(); if (r.bottom > 0 && r.top < H) el.style.transform = `translate3d(0,${(r.top + r.height / 2 - H / 2) * -parseFloat(el.dataset.parallax)}px,0)`; });
  if (stackSec && pct) {
    const r = stackSec.getBoundingClientRect(), p = clamp(-r.top / (r.height - H));
    pct.textContent = `(${String(Math.round(p * 100)).padStart(2, '0')}%)`;
    if (!reduce) scards.forEach((c, i) => { const next = scards[i + 1]; if (!next) return; const nr = next.getBoundingClientRect(), cr = c.getBoundingClientRect(); const k = clamp(1 - (nr.top - cr.top) / (H * .6)); c.style.transform = `scale(${1 - k * .04})`; c.style.filter = `brightness(${1 - k * .12})`; });
  }
  if (reel && track && innerWidth > 760) {
    const r = reel.getBoundingClientRect(), p = clamp(-r.top / (r.height - H));
    track.style.transform = `translate3d(${-p * Math.max(0, track.scrollWidth - innerWidth)}px,0,0)`;
  }
}
function sizeReel() { if (reel && track) reel.style.height = innerWidth > 760 ? `${track.scrollWidth - innerWidth + innerHeight}px` : 'auto'; }
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { sizeReel(); onScroll(); });
new ResizeObserver(() => { sizeReel(); onScroll(); }).observe(document.body);

/* ---------- 3D work carousel (home) ---------- */
const ringSec = $('#ringSec');
if (ringSec && window.SVJ_WORK) {
  const ids = (ringSec.dataset.pick || '').split(',').map(s => s.trim()).filter(Boolean);
  const items = ids.map(f => SVJ_WORK.find(w => w[0].includes(f))).filter(Boolean);
  const ring = $('#ring'), list = $('#ringList'), N = items.length;
  const titleEl = $('#ringTitle'), capEl = $('#ringCap'), countEl = $('#ringCount');
  let cw, ch, R;
  function geo() {
    cw = Math.round(innerWidth < 700 ? innerWidth * .44 : clamp(innerWidth * .165, 170, 290)); ch = Math.round(cw * 1.25);
    R = Math.round((cw + 34) * N / (2 * Math.PI));
    ring.style.setProperty('--cw', cw + 'px'); ring.style.setProperty('--ch', ch + 'px');
    $$('.card', ring).forEach((c, i) => c.style.transform = `rotateY(${i * 360 / N}deg) translateZ(${-R}px)`);
  }
  ring.innerHTML = items.map((w, i) => `<a class="card" href="projects.html#${encodeURIComponent(w[1])}" data-cursor="${T('View')}" aria-label="${esc(w[2])}"><img src="${svjImg(w[0])}" alt="${esc(w[2])}" ${i > 5 ? 'loading="lazy"' : ''} draggable="false"></a>`).join('');
  list.innerHTML = items.map(w => `<li>${esc(w[2])}</li>`).join('');
  geo(); addEventListener('resize', geo);
  let ang = 0, vel = reduce ? 0 : -0.06, drag = false, lx = 0, moved = 0, cur = -1;
  ringSec.addEventListener('pointerdown', e => { drag = true; moved = 0; lx = e.clientX; ringSec.classList.add('drag'); });
  addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - lx; lx = e.clientX; moved += Math.abs(dx); ang += dx * .18; vel = dx * .18; });
  addEventListener('pointerup', () => { drag = false; ringSec.classList.remove('drag'); });
  ring.addEventListener('click', e => { if (moved > 6) e.preventDefault(); }, true);
  ringSec.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { ang -= e.deltaX * .12; e.preventDefault(); } }, { passive: false });
  let vis = true; new IntersectionObserver(([en]) => vis = en.isIntersecting).observe(ringSec);
  const cards = $$('.card', ring), lis = $$('li', list);
  (function tick() {
    requestAnimationFrame(tick); if (!vis) return;
    if (!drag) { ang += vel; vel += ((reduce ? 0 : -0.06) - vel) * .03; }
    const sy = clamp(scrollY / innerHeight);
    ring.style.transform = `translateZ(${R * .55}px) rotateX(${-6 - sy * 10}deg) rotateY(${ang}deg)`;
    // the card nearest the front
    let best = 0, bd = 1e9;
    cards.forEach((c, i) => { let a = ((i * 360 / N + ang) % 360 + 540) % 360 - 180; const d = Math.abs(a); if (d < bd) { bd = d; best = i; } c.style.filter = `brightness(${.45 + .55 * Math.cos(a * Math.PI / 180) ** 2})`; });
    if (best !== cur) {
      cur = best; const w = items[cur];
      if (countEl) countEl.innerHTML = `${String(cur + 1).padStart(2, '0')}<i>/</i>${String(N).padStart(2, '0')}`;
      titleEl.firstChild.textContent = w[2];
      capEl.innerHTML = `<b>${esc(SVJ_CATS[w[1]])}</b>SVJ Technocoat · Surat`;
      lis.forEach((l, i) => l.classList.toggle('on', i === cur));
    }
  })();
}

/* ---------- galleries + filters + lightbox ---------- */
const lb = $('#lb');
let lbList = [], lbI = 0;
function openLB(list, i) {
  if (!lb) return; lbList = list; lbI = i; showLB(); lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false'); $('.x', lb).focus();
}
function showLB() {
  const w = lbList[lbI], img = $('#lbImg');
  img.style.opacity = 0; const n = new Image(); n.onload = () => { img.src = n.src; img.alt = w[2]; img.style.opacity = 1; }; n.src = svjImg(w[0]);
  $('#lbCap').textContent = w[2]; $('#lbCat').textContent = SVJ_CATS[w[1]];
  $('#lbNum').textContent = `${String(lbI + 1).padStart(2, '0')} / ${String(lbList.length).padStart(2, '0')}`;
  const msg = `Hi SVJ Technocoat, I saw "${w[5] || w[2]}" (${(window.SVJ_CATS_EN || SVJ_CATS)[w[1]]}) on your website and would like a quote for something similar.`;
  $('#lbAsk').href = 'https://wa.me/919638103000?text=' + encodeURIComponent(msg);
}
function closeLB() { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); }
if (lb) {
  $('.x', lb).onclick = closeLB;
  $('.prev', lb).onclick = () => { lbI = (lbI - 1 + lbList.length) % lbList.length; showLB(); };
  $('.next', lb).onclick = () => { lbI = (lbI + 1) % lbList.length; showLB(); };
  addEventListener('keydown', e => { if (!lb.classList.contains('open')) return; if (e.key === 'Escape') closeLB(); if (e.key === 'ArrowLeft') $('.prev', lb).click(); if (e.key === 'ArrowRight') $('.next', lb).click(); });
  let sx = 0; lb.addEventListener('touchstart', e => sx = e.touches[0].clientX, { passive: true });
  lb.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 50) (d > 0 ? $('.prev', lb) : $('.next', lb)).click(); });
  lb.addEventListener('click', e => { if (e.target.classList.contains('lb-stage')) closeLB(); });
}
$$('[data-gallery]').forEach(g => {
  if (!window.SVJ_WORK) return;
  const cats = (g.dataset.gallery || 'all') === 'all' ? Object.keys(SVJ_CATS) : g.dataset.gallery.split(',');
  const pool = SVJ_WORK.filter(w => cats.includes(w[1]));
  const per = parseInt(g.dataset.limit || '24', 10);
  const fbar = g.dataset.filters !== undefined ? $(g.dataset.filters) : null;
  let active = 'all', shown = per;
  const visible = () => pool.filter(w => active === 'all' || w[1] === active);
  function render() {
    const v = visible(), list = v.slice(0, shown);
    g.innerHTML = list.map((w, i) => `<button class="tile" type="button" data-i="${i}" data-cursor="${T('View')}" style="aspect-ratio:${w[3]}/${w[4]}"><img loading="lazy" src="${svjImg(w[0])}" alt="${esc(w[2])}" width="${w[3]}" height="${w[4]}"><span class="tcap">${esc(w[2])}<span>${esc(SVJ_CATS[w[1]])}</span></span></button>`).join('');
    $$('img', g).forEach(im => { if (im.complete) im.classList.add('ok'); else im.onload = () => im.classList.add('ok'); im.onerror = () => im.closest('.tile').remove(); });
    $$('.tile', g).forEach(t => t.onclick = () => openLB(list, +t.dataset.i));
    const more = $(g.dataset.more || '#none');
    if (more) { more.hidden = v.length <= shown; more.onclick = () => { shown += per; render(); }; }
  }
  if (fbar) {
    const counts = c => pool.filter(w => c === 'all' || w[1] === c).length;
    const keys = ['all', ...cats];
    fbar.innerHTML = keys.map(c => `<button type="button" data-c="${c}" aria-pressed="${c === 'all'}">${c === 'all' ? T('All work') : esc(SVJ_CATS[c])}<i>${counts(c)}</i></button>`).join('');
    fbar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; active = b.dataset.c; shown = per; $$('button', fbar).forEach(x => x.setAttribute('aria-pressed', x === b)); render(); });
    const h = decodeURIComponent(location.hash.slice(1)); if (cats.includes(h)) { active = h; $$('button', fbar).forEach(x => x.setAttribute('aria-pressed', x.dataset.c === h)); }
  }
  render();
});

/* ---------- horizontal reel ---------- */
if (track && window.SVJ_WORK) {
  const ids = (track.dataset.pick || '').split(',').map(s => s.trim()).filter(Boolean);
  const items = ids.map(f => SVJ_WORK.find(w => w[0].includes(f))).filter(Boolean);
  track.insertAdjacentHTML('afterbegin', items.map((w, i) => `<a class="reel-item" href="projects.html#${w[1]}" data-cursor="${T('View')}"><div class="ph"><img loading="lazy" src="${svjImg(w[0])}" alt="${esc(w[2])}"></div><div class="cap">${esc(w[2])}<span>${String(i + 1).padStart(2, '0')}</span></div></a>`).join(''));
  sizeReel();
}

/* ---------- films ---------- */
$$('[data-films]').forEach(box => {
  if (!window.SVJ_VIDEOS) return;
  const tag = box.dataset.films, vids = SVJ_VIDEOS.filter(v => tag === 'all' || v[2] === tag || (tag.includes(',') && tag.split(',').includes(v[2])));
  if (!vids.length) return;
  const thumb = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  box.innerHTML = `<div class="film-main" data-cursor="${T('Play')}"><img alt="" src="${thumb(vids[0][0])}"><button class="play" type="button" aria-label="${T('Play film')}">${T('Play')}</button><div class="ft"></div></div>
    <ul class="film-list">${vids.map((v, i) => `<li><button type="button" data-i="${i}" aria-current="${i === 0}"><img loading="lazy" alt="" src="${thumb(v[0])}"><span>${esc(v[1])}</span></button></li>`).join('')}</ul>`;
  const main = $('.film-main', box); let cur = 0;
  const set = (i, play) => {
    cur = i; const v = vids[i];
    $$('.film-list button', box).forEach((b, k) => b.setAttribute('aria-current', k === i));
    main.innerHTML = play
      ? `<iframe src="https://www.youtube-nocookie.com/embed/${v[0]}?autoplay=1&rel=0" title="${esc(v[1])}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
      : `<img alt="" src="${thumb(v[0])}"><button class="play" type="button" aria-label="${T('Play film')}: ${esc(v[1])}">${T('Play')}</button><div class="ft">${esc(v[1])}</div>`;
    const p = $('.play', main); if (p) p.onclick = () => set(cur, true);
  };
  $$('.film-list button', box).forEach(b => b.onclick = () => set(+b.dataset.i, true));
  set(0, false);
});

/* ---------- hotel reception: gold dots open the finish names ---------- */
const hp = $('#hp');
if (hp) {
  const dots = $$('.hp-dot', hp), tags = $$('.hp-tag', hp);
  const open = i => dots.forEach((d, k) => { d.setAttribute('aria-expanded', k === i); tags[k].classList.toggle('on', k === i); });
  dots.forEach((d, i) => { d.addEventListener('click', e => { e.stopPropagation(); open(i); }); d.addEventListener('pointerenter', e => e.pointerType === 'mouse' && open(i)); });
  hp.addEventListener('click', e => { if (!e.target.closest('.hp-tag')) open(-1); });
  addEventListener('keydown', e => e.key === 'Escape' && open(-1));
}

/* ---------- sample board: pick plates, ask for them on WhatsApp ---------- */
const board = $('#board');
if (board) {
  const msg = $('#boardMsg'), go = $('#boardGo');
  const sync = () => {
    const p = $$('.plate[aria-pressed=true]', board).map(b => b.dataset.n);
    go.hidden = !p.length;
    const shown = $$('.plate[aria-pressed=true]', board).map(b => `${$('b', b).textContent} (${$('small', b).textContent})`);
    msg.textContent = p.length ? `${p.length} ${T('selected')}: ${shown.join(', ')}` : T('Tap a plate to add it.');
    go.href = 'https://wa.me/919638103000?text=' + encodeURIComponent(`Hi SVJ Technocoat, I'd like these PVD finish samples:\n${p.map(n => '- ' + n).join('\n')}`);
  };
  board.addEventListener('click', e => { const b = e.target.closest('.plate'); if (!b) return; b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); sync(); });
  /* light slides across the metal with the cursor */
  if (fine) board.addEventListener('pointermove', e => { $$('.pl', board).forEach(p => { const q = p.getBoundingClientRect(); p.style.setProperty('--l', ((e.clientX - q.left) / q.width * 100).toFixed(1) + '%'); }); board.classList.add('lit'); });
  board.addEventListener('pointerleave', () => board.classList.remove('lit'));
}

/* ---------- colour in place: panels that open ---------- */
const places = $('#places');
if (places) {
  const open = b => $$('.pv', places).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
  $$('.pv', places).forEach(b => { b.addEventListener('click', () => open(b)); if (fine) b.addEventListener('mouseenter', () => open(b)); });
}

/* ---------- index rows: image peeks beside the cursor ---------- */
const peek = $('#peek');
if (peek && fine) {
  const pimg = $('img', peek); let px = 0, py = 0, tx = 0, ty = 0, raf = 0;
  const follow = () => { px += (tx - px) * .16; py += (ty - py) * .16; peek.style.left = px + 'px'; peek.style.top = py + 'px'; raf = requestAnimationFrame(follow); };
  $$('[data-peek]').forEach(row => {
    row.addEventListener('mouseenter', e => { pimg.src = row.dataset.peek; tx = px = e.clientX; ty = py = e.clientY; peek.classList.add('on'); if (!raf) follow(); });
    row.addEventListener('mousemove', e => { tx = e.clientX + 170; ty = e.clientY; });
    row.addEventListener('mouseleave', () => { peek.classList.remove('on'); cancelAnimationFrame(raf); raf = 0; });
  });
  pimg.onerror = () => peek.classList.remove('on');
}

/* ---------- PVD process steps ---------- */
const steps = $$('#steps .st');
if (steps.length) {
  const hS = $('#hStage'), hT = $('#hState');
  const so = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) {
    steps.forEach(s => s.classList.toggle('on', s === e.target));
    hS.textContent = `0${steps.indexOf(e.target) + 1} / 05`; hT.textContent = e.target.dataset.s;
  } }), { rootMargin: '-45% 0px -45% 0px' });
  steps.forEach(s => so.observe(s));
}

/* ---------- quote → WhatsApp ---------- */
const qb = $('#qb');
if (qb) {
  const pre = new URLSearchParams(location.search).get('need');
  if (pre) { const o = [...$('#qType').options].find(o => o.value === pre || o.text.toLowerCase().startsWith(pre.toLowerCase())); if (o) o.selected = true; }
  $('#chips').addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') !== 'true'); });
  const v = id => $('#' + id).value.trim(), err = $('#qErr');
  /* name and phone are all we need; anything left blank stays out of the message */
  const enquiry = () => {
    const miss = ['qName', 'qPhone'].find(id => !v(id));
    err.hidden = !miss;
    if (miss) { err.textContent = miss === 'qName' ? T('Please add your name.') : T('Please add your phone number so we can reply.'); $('#' + miss).focus(); return ''; }
    const fins = $$('#chips .chip[aria-pressed=true]').map(c => c.dataset.n || c.textContent).join(', ');
    return [`Hi SVJ Technocoat, I'd like a quote.`, ``, `Name: ${v('qName')}`, v('qCo') && `Company: ${v('qCo')}`, `Phone: ${v('qPhone')}`,
      v('qCity') && `City: ${v('qCity')}`, v('qType') && `Need: ${v('qType')}`, fins && `Finish: ${fins}`, v('qSurf') && `Surface: ${v('qSurf')}`, v('qQty') && `Quantity: ${v('qQty')}`, v('qMsg') && `Details: ${v('qMsg')}`, LANG !== 'en' && `Website language: ${{ hi: 'Hindi', es: 'Spanish', fr: 'French', ja: 'Japanese' }[LANG]}`]
      .filter((x, i) => x || i === 1).join('\n');
  };
  qb.addEventListener('submit', e => {
    e.preventDefault();
    const msg = enquiry(); if (!msg) return;
    const url = 'https://wa.me/919638103000?text=' + encodeURIComponent(msg);
    const w = window.open(url, '_blank', 'noopener');
    const l = $('#waGo'); l.href = url; l.hidden = false; if (!w) l.focus();
  });
  $('#qMail').addEventListener('click', () => {
    const msg = enquiry(); if (!msg) return;
    location.href = 'mailto:contact@svjtechnocoat.com?subject=' + encodeURIComponent('Quote request from ' + v('qName')) + '&body=' + encodeURIComponent(msg.replace(/\n/g, '\r\n'));
  });
}


/* ---------- kinetic headings: letters arrive condensed & light, settle wide & bold; big ones react to the cursor ---------- */
if (!reduce) {
  const kio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('kin-in'); kio.unobserve(e.target); setTimeout(() => e.target.classList.add('live'), 1800); } }), { threshold: .3 });
  $$('.h-xl, .h-l, .phero h1, .sec-top h2').forEach(el => {
    if (el.closest('.ring-sec') || el.closest('.room')) return;
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    let k = 0;
    (function walk(n) {
      [...n.childNodes].forEach(c => {
        if (c.nodeType === 3) {
          const frag = document.createDocumentFragment();
          chunks(c.textContent).forEach(tok => {
            if (!tok) return; if (/^\s+$/.test(tok)) { frag.append(tok); return; }
            const w = document.createElement('span'); w.className = 'kw'; w.setAttribute('aria-hidden', 'true');
            (LANG === 'hi' || LANG === 'ja' || c.parentElement?.closest('.serif') || n.closest?.('.serif') ? [tok] : [...tok]).forEach(ch => { const s = document.createElement('span'); s.className = 'kl'; s.style.setProperty('--k', k++); s.textContent = ch; w.append(s); });
            frag.append(w);
          });
          c.replaceWith(frag);
        } else if (c.nodeType === 1 && !c.classList.contains('pct')) walk(c);
      });
    })(el);
    el.classList.add('kin'); kio.observe(el);
    if (fine && (el.matches('.h-xl, .phero h1'))) {
      const ls = $$('.kl', el);
      el.addEventListener('pointermove', e => { if (!el.classList.contains('live')) return; ls.forEach(l => { if (l.closest('.serif')) return; const r = l.getBoundingClientRect(), d = Math.abs(e.clientX - (r.left + r.width / 2)) + Math.abs(e.clientY - (r.top + r.height / 2)) * .5, t = Math.max(0, 1 - d / 220); l.style.fontStretch = (100 + 25 * t) + '%'; l.style.fontWeight = Math.round(800 - 420 * t); }); });
      el.addEventListener('pointerleave', () => ls.forEach(l => { l.style.fontStretch = ''; l.style.fontWeight = ''; }));
    }
  });
}

/* ---------- marquee: duplicate content for a seamless loop ---------- */
$$('.marq-t').forEach(t => { t.innerHTML += t.innerHTML; });

/* ---------- custom cursor ---------- */
if (fine && !reduce) {
  const c = document.createElement('div'); c.className = 'cur'; c.innerHTML = '<div class="ring"></div><div class="dot"></div><div class="lbl"></div>'; document.body.append(c);
  const ringEl = $('.ring', c), dot = $('.dot', c), lbl = $('.lbl', c);
  let mx = -100, my = -100, rx = -100, ry = -100;
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; const t = e.target.closest('[data-cursor]'); c.classList.toggle('big', !!t); if (t) lbl.textContent = t.dataset.cursor; });
  (function loop() { rx += (mx - rx) * .2; ry += (my - ry) * .2; dot.style.transform = `translate(${mx}px,${my}px)`; ringEl.style.transform = `translate(${rx}px,${ry}px)`; lbl.style.left = rx + 'px'; lbl.style.top = ry + 'px'; requestAnimationFrame(loop); })();
}

/* ---------- page transition (gold curtain) where cross-page view transitions aren't supported ---------- */
if (!('onpagereveal' in window) && !reduce) {
  const cur = document.createElement('div'); cur.className = 'curtain'; document.body.append(cur);
  if (sessionStorage.getItem('svjCurtain')) { sessionStorage.removeItem('svjCurtain'); cur.classList.add('go'); requestAnimationFrame(() => requestAnimationFrame(() => cur.classList.add('leave'))); setTimeout(() => cur.className = 'curtain', 700); }
  document.addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const u = new URL(a.href, location.href); if (u.origin !== location.origin || u.pathname === location.pathname || !/\.html$|\/$/.test(u.pathname)) return;
    e.preventDefault(); sessionStorage.setItem('svjCurtain', '1'); cur.classList.add('go'); setTimeout(() => location.href = a.href, 480);
  });
  addEventListener('pageshow', e => { if (e.persisted) cur.className = 'curtain'; });
}

onScroll();
})();

/* header: out of the way while reading down, back as soon as you scroll up */
(() => {
  const top = document.getElementById('top'); if (!top) return; let last = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY, d = y - last; if (Math.abs(d) < 8) return; last = y;
    const o = document.getElementById('langs'); top.classList.toggle('away', d > 0 && y > innerHeight * .6 && (!o || o.hidden));
  }, { passive: true });
})();
/* opening: soft entrance for the words */
{ const rs = document.querySelector('.rs'); if (rs) requestAnimationFrame(() => rs.classList.add('in')); }
