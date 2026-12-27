import re, time
BUILD = time.strftime('%Y%m%d%H%M')
#!/usr/bin/env python3
"""Builds the SVJ Technocoat multi-page site from shared parts. Run: python3 build.py"""
import json, re, html, os, sys
sys.path.insert(0, 'build'); import i18n
OLD = json.load(open('build/sections.json'))
def old(k):
    s = OLD[k]
    s = re.sub(r'(src|href)="assets/(?!img/|css/|js/|fonts/)', r'\1="assets/img/', s)
    s = s.replace('url(assets/', 'url(assets/img/')
    return s
W = 'https://www.svjtechnocoat.com/wp-content/uploads/'
CAT = W + '2023/09/SVJTC-Catalog.pdf'
WA = 'https://wa.me/919638103000?text=Hi%20SVJ%20Technocoat%2C%20I%27d%20like%20a%20quote.'

PAGES = [('index', 'Home'), ('pvd-coating', 'PVD Coating'), ('steel-furniture', 'Steel Furniture'),
         ('laser-fabrication', 'Laser & Fabrication'), ('projects', 'Projects'), ('about', 'About'), ('contact', 'Contact'), ('hotel-projects', 'Hotel Projects')]

SITE = 'https://www.svjtechnocoat.com/'
SOCIAL = ['https://instagram.com/svjtechnocoat', 'https://www.youtube.com/@SVJTechnocoat', 'https://www.linkedin.com/in/svj-technocoat-2b007b220/', 'https://www.facebook.com/SVJ-Technocoat-101502418848582']
ORG = {"@context": "https://schema.org", "@type": "LocalBusiness", "@id": SITE + "#business", "name": "SVJ Technocoat", "url": SITE,
       "logo": SITE + "assets/img/svj-mark.webp", "image": SITE + "assets/img/og-image.jpg",
       "description": "PVD coating, laser cutting, stainless steel fabrication and PVD-coated furniture for hotels, airports, retail and homes. Two large-volume PVD chambers in Surat, Gujarat.",
       "telephone": "+91-96381-03000", "email": "contact@svjtechnocoat.com", "foundingDate": "2018",
       "address": {"@type": "PostalAddress", "streetAddress": "Plot No. AA16/A, Road No. 10, Hojiwala Industrial Estate, Vanz, Choryasi, Sachin", "addressLocality": "Surat", "addressRegion": "Gujarat", "postalCode": "394230", "addressCountry": "IN"},
       "areaServed": "IN", "sameAs": SOCIAL,
       "knowsAbout": ["PVD coating", "SS PVD coating", "Stainless steel PVD coating", "PVD coating job work", "Laser cutting", "Stainless steel fabrication", "Jali partitions", "PVD coated furniture"]}
def svc_ld(name, slug, desc):
    return {"@context": "https://schema.org", "@type": "Service", "name": name, "serviceType": name, "description": desc,
            "provider": {"@id": SITE + "#business"}, "areaServed": {"@type": "Country", "name": "India"}, "url": SITE + slug + '.html'}
def crumb_ld(name, slug):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Home", "item": SITE},
        {"@type": "ListItem", "position": 2, "name": name, "item": SITE + slug + '.html'}]}
def faq_ld(items):
    return {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": re.sub('<[^>]+>', '', a)}} for q, a in items]}

def head(title, desc, slug, schema=()):
    url = SITE + ('' if slug == 'index' else slug + '.html')
    ld = ''.join(f'<script type="application/ld+json">{json.dumps(b, ensure_ascii=False)}</script>' for b in (ORG, *schema))
    return f'''<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="{url}">
{i18n.alternates(slug)}<meta property="og:site_name" content="SVJ Technocoat">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="https://www.svjtechnocoat.com/assets/img/og-image.jpg">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#121110">
<link rel="icon" href="assets/img/svj-mark.webp">
<link rel="preload" as="font" type="font/woff2" href="assets/fonts/archivo-latin-standard-normal.woff2" crossorigin>
<link rel="preload" as="font" type="font/woff2" href="assets/fonts/outfit-latin-wght-normal.woff2" crossorigin>
<link rel="preload" as="font" type="font/woff2" href="assets/fonts/allison-latin-400-normal.woff2" crossorigin>
<link rel="preload" as="font" type="font/woff2" href="assets/fonts/svj-cut.woff2" crossorigin>
<link rel="stylesheet" href="assets/css/base.css">
<link rel="stylesheet" href="assets/css/site.css">
{ld}
</head>
<body data-slug="{slug}">
<div class="paper-grain" aria-hidden="true"></div>
'''

def header():
    ICON = {p: '<circle cx="12" cy="12" r="3.6"/>' for p, _ in PAGES}   # compact bar: one dot per page
    links = ''.join(f'<a href="{p}.html" data-page="{p}" data-label="{n}"><svg class="ni" viewBox="0 0 24 24" aria-hidden="true">{ICON[p]}</svg><span class="nt">{n}</span></a>' for p, n in PAGES[1:6])
    menu = ''.join(f'<a href="{p}.html" data-page="{p}"><span>{i:02d}</span>{n}</a>' for i, (p, n) in enumerate(PAGES, 1))
    return f'''<header class="top glass" id="top">
  <a href="index.html" class="brand" aria-label="SVJ Technocoat home"><img class="logo-mark" src="assets/img/svj-mark.webp" alt="SVJ" width="72" height="45"><span class="logo-word">TECHNOCOAT</span></a>
  <nav class="nav" aria-label="Main">{links}</nav>
  <div class="top-r">
    <button class="lang-btn" id="langBtn" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="langs" aria-label="Language"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg><span>@@CODE@@</span></button>
    <a class="pill q" href="contact.html">Get a quote</a>
    <button class="pill menu-btn" id="menuBtn" aria-expanded="false" aria-controls="menu">menu <i></i></button>
  </div>
</header>
<nav class="langs" id="langs" aria-label="Language" hidden>@@LANGS@@</nav>
<div class="menu glass" id="menu" aria-hidden="true">
  <img src="assets/img/svj-logo-full.webp" alt="SVJ Technocoat — We provide PVD coating services" style="position:absolute;top:22px;left:var(--pad);height:74px;width:auto">
  <button class="pill close glass" id="closeBtn">close ✕</button>
  <nav>{menu}</nav>
  <div class="menu-langs">@@LANGS@@</div>
  <div class="menu-foot mono"><span>+91 96381 03000</span><span>contact@svjtechnocoat.com</span><span>Surat, Gujarat · since 2018</span></div>
</div>
<main>
'''

LB = '''<div class="lb" id="lb" aria-hidden="true" role="dialog" aria-label="Photo viewer">
  <div class="lb-top"><span id="lbNum"></span><button class="x" type="button">close ✕</button></div>
  <div class="lb-stage"><button class="nav prev" type="button" aria-label="Previous photo">←</button><img id="lbImg" alt=""><button class="nav next" type="button" aria-label="Next photo">→</button></div>
  <div class="lb-bot"><span><b id="lbCap"></b> · <span id="lbCat"></span></span><a id="lbAsk" target="_blank" rel="noopener">Ask for something similar →</a></div>
</div>
<div class="peek" id="peek" aria-hidden="true"><img alt=""></div>
'''

def kw(eyebrow, title_html, intro, items, theme='paper', cols=3):
    """Plain, readable text blocks (written around what buyers search for)."""
    t = 'light' if theme.startswith('paper') else 'dark'
    blocks = ''.join(f'<div class="rv"><h3>{h}</h3><p>{d}</p></div>' for h, d in items)
    return f'''<section class="sec {theme} kw-sec" data-theme="{t}"><div class="wrap">
  <div class="head-row"><div><span class="br rv">{eyebrow}</span><h2 class="h-l rv" style="margin-top:16px">{title_html}</h2></div><p class="muted rv" style="max-width:40ch">{intro}</p></div>
  <div class="kw kw{cols}">{blocks}</div>
</div></section>
'''

def faqsec(items, title_html='Good <span class="serif g">questions.</span>', theme='dark'):
    t = 'light' if theme.startswith('paper') else 'dark'
    rows = ''.join(f'<details class="rv"><summary>{q}</summary><p>{a}</p></details>' for q, a in items)
    return f'''<section class="sec {theme}" data-theme="{t}"><div class="wrap split" style="align-items:start">
  <div><span class="br rv">faq</span><h2 class="h-l rv" style="margin-top:16px">{title_html}</h2></div>
  <div class="faq">{rows}</div>
</div></section>
'''

def footer(scripts=()):
    pages = ''.join(f'<a href="{p}.html">{n}</a>' for p, n in PAGES)
    extra = ''.join(s if s.startswith('<') else f'<script src="assets/js/{s}"></script>' for s in scripts)
    return f'''</main>
<footer data-theme="dark" class="sec dark" style="padding-top:12vh">
  <div class="f-grid">
    <div><img src="assets/img/svj-logo-full.webp" alt="SVJ Technocoat" style="height:110px;width:auto;margin-bottom:22px" loading="lazy">
      <p style="max-width:34ch">PVD coating, steel furniture, laser cutting and SS fabrication. Surat, Gujarat, since 2018. ISO 9001:2015 certified.</p></div>
    <div><h4>Pages</h4>{pages}</div>
    <div><h4>Contact</h4><a href="tel:+919638103000">+91 96381 03000</a><a href="mailto:contact@svjtechnocoat.com">contact@svjtechnocoat.com</a><a href="{WA}" target="_blank" rel="noopener">WhatsApp</a><a href="{CAT}" target="_blank" rel="noopener">Download catalogue ↗</a></div>
    <div><h4>Follow</h4><a href="https://instagram.com/svjtechnocoat" target="_blank" rel="noopener">Instagram</a><a href="https://www.youtube.com/@SVJTechnocoat" target="_blank" rel="noopener">YouTube</a><a href="https://www.linkedin.com/in/svj-technocoat-2b007b220/" target="_blank" rel="noopener">LinkedIn</a><a href="https://www.facebook.com/SVJ-Technocoat-101502418848582" target="_blank" rel="noopener">Facebook</a></div>
  </div>
  <div class="f-word" aria-hidden="true">SVJ TECHNOCOAT</div>
  <div class="wrap f-row"><span>© <span data-year>2026</span> SVJ Technocoat · Plot No. AA16/A, Road No. 10, Hojiwala Industrial Estate, Sachin, Surat 394230</span><span>ISO 9001:2015</span></div>
</footer>
<a class="wa" href="{WA}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.4.5-.3.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2z"/></svg></a>
{LB}
<script src="assets/js/work.js"></script>
<script src="assets/js/illus.js"></script>
<script src="assets/js/site.js"></script>
<script src="assets/js/glass.js"></script>
<script src="assets/js/sheets.js"></script>
<script src="assets/js/clients.js"></script>
{extra}
</body>
</html>
'''

def pbg(title, img, alt, pos='50% 40%', h1=None):
    """Inner-page opening: one photograph, full screen; the page title is for search engines and screen readers only."""
    return f'''<section class="pbg" data-theme="dark">
  <img class="pbg-img" src="{img}" alt="{alt}" style="object-position:{pos}">
  <h1 class="sr">{h1 or title}</h1>
  <div class="pbg-meta"><span>SVJ Technocoat / {title}</span><span>Surat, India</span></div>
</section>'''

def pgrid(title_html, crumb, lead, pics, cta=('contact.html', 'Get a quote')):
    """Inner-page opening: title and one line on cream, then a plain grid of real work."""
    tiles = ''.join(f'<figure><img src="assets/work/2026-06-gal-{n}.webp" alt="{a}"{" loading=\"lazy\"" if i > 3 else ""}></figure>' for i, (n, a) in enumerate(pics))
    return f'''<section class="pgrid" data-theme="light">
  <div class="pg-top">
    <div><p class="crumb">SVJ Technocoat / {crumb}</p><h1>{title_html}</h1></div>
    <div><p class="pg-lead">{lead}</p><div class="pg-cta"><a class="btn goldb" href="{cta[0]}">{cta[1]} <span class="arr">→</span></a><a class="btn pg-ghost" href="#finList">See all finishes</a></div></div>
  </div>
  <div class="pg-grid">{tiles}</div>
</section>'''

def phero(title_html, crumb, lead, bg, alt, cta=('contact.html', 'Get a quote'), pos='50% 60%'):
    return f'''<section class="phero" data-theme="dark">
  <img class="bg" src="{bg}" alt="{alt}" data-parallax="0.12" style="object-position:{pos}">
  <p class="crumb">SVJ Technocoat / {crumb}</p>
  <h1>{title_html}</h1>
  <div class="row"><p>{lead}</p><a class="btn solid" href="{cta[0]}" style="background:var(--paper);color:var(--ink);border-color:var(--paper)">{cta[1]} <span class="arr">→</span></a></div>
</section>
'''

def cta(title='Got parts? <span class="serif g">We\'ve got colour.</span>', sub='Send a drawing, a photo or a sample. We\'ll come back with the right finish, a price and a timeline.', theme='forest'):
    words = ['PVD coating', 'Steel furniture', 'Laser cutting', 'SS fabrication', 'Anti-fingerprint', 'Antique finishes', 'Rainbow PVD']
    return f'''<section class="sec {theme} cta" data-theme="dark">
  <div class="marq" aria-hidden="true" style="margin-bottom:12vh"><div class="marq-t"><span>{'</span><span>'.join(words)}</span></div></div>
  <div class="wrap">
    <span class="br rv">let's talk metal</span>
    <h2 class="h-xl rv" style="margin-top:18px">{title}</h2>
    <p class="lede muted rv" style="margin-top:24px">{sub}</p>
    <div class="cta-row rv"><a class="btn goldb" href="contact.html">Start a project <span class="arr">→</span></a><a class="btn" href="{WA}" target="_blank" rel="noopener">WhatsApp us</a><a class="btn" href="{CAT}" target="_blank" rel="noopener">Catalogue ↗</a></div>
  </div>
</section>
'''

def films(tag, title='Watch the <span class="serif g">work.</span>', theme='dark'):
    return f'''<section class="sec {theme}" data-theme="dark">
  <div class="wrap">
    <div class="head-row"><div><span class="br rv">films</span><h2 class="h-l rv" style="margin-top:16px">{title}</h2></div>
      <a class="btn rv" href="https://www.youtube.com/@SVJTechnocoat" target="_blank" rel="noopener">YouTube channel ↗</a></div>
    <div class="films rv" data-films="{tag}"></div>
  </div>
</section>
'''

def gallery(cats, gid, title, sub, theme='paper', limit=16, filters=True):
    fb = f'<div class="filters rv" id="f-{gid}"></div>' if filters else ''
    fattr = f' data-filters="#f-{gid}"' if filters else ''
    t = 'light' if theme.startswith('paper') else 'dark'
    return f'''<section class="sec {theme}" data-theme="{t}" id="{gid}">
  <div class="wrap">
    <div class="head-row"><div><span class="br rv">gallery</span><h2 class="h-l rv" style="margin-top:16px">{title}</h2></div><p class="muted rv" style="max-width:40ch">{sub}</p></div>
    {fb}
    <div class="masonry" data-gallery="{cats}" data-limit="{limit}" data-more="#more-{gid}"{fattr}></div>
    <div class="more-wrap"><button class="btn" id="more-{gid}" type="button" hidden>Show more</button></div>
  </div>
</section>
'''

def sectors(items, title, theme='dark'):
    cards = ''.join(f'<a class="sector rv" href="{h}" data-cursor="View"><img loading="lazy" src="{src}" alt="{html.escape(a)}"><div><h3>{t}</h3><p>{p}</p></div></a>' for t, p, src, a, h in items)
    return f'''<section class="sec {theme}" data-theme="dark"><div class="wrap">
  <div class="head-row"><div><span class="br rv">where it goes</span><h2 class="h-l rv" style="margin-top:16px">{title}</h2></div></div>
  <div class="sectors">{cards}</div></div></section>
'''


# ---------- clients: name wall (typeset names, no third-party logos) ----------
CLIENTS_A = [('Taj Hotels', 'across India'), ('Grand Hyatt', 'Jaipur'), ('Fairmont', 'Jaipur'), ('Marriott', 'Mumbai'),
             ('Radisson', 'Dwarka, New Delhi')]
CLIENTS_B = [('Delhi Airport', 'New Delhi'), ('Navi Mumbai Airport', 'Navi Mumbai'), ('Manyavar', ''), ('Holiday Inn Express', 'Dwarka, New Delhi'),
             ('Milton', '')]
CLIENTS_A = [(n, c, 's' if i % 2 else '') for i, (n, c) in enumerate(CLIENTS_A)]
CLIENTS_B = [(n, c, '' if i % 2 else 's') for i, (n, c) in enumerate(CLIENTS_B)]
def clients(theme='paper2', title='Where our finish <span class="serif g">lives.</span>'):
    item = lambda n, c, k: f'<li class="cl{" wide" if len(c) > 30 else ""}"><b class="{k}">{n}</b>' + (f'<em>{c}</em>' if c else '<em>&nbsp;</em>') + '</li>'
    row = lambda L, d: f'<div class="cl-wrap"><div class="cl-row {d}"><ul class="cl-t">{"".join(item(*x) for x in L)}</ul><ul class="cl-t" aria-hidden="true">{"".join(item(*x) for x in L)}</ul></div></div>'
    return f'''<section class="sec {theme} clients" data-theme="light" aria-label="Clients">
  <div class="wrap head-row cl-head"><div class="cl-sky" data-illus="tools" data-vb="0 0 900 320" aria-label="Line drawing of fitting tools: set square, spirit level, measuring tape, compass and Allen key"></div><div><span class="br rv">clients</span><h2 class="h-l rv" style="margin-top:16px">{title}</h2></div><p class="muted rv" style="max-width:34ch">Hotels, airports and brands across India, plus private homes we can't name. A few of the places our work stands today.</p></div>
  {row(CLIENTS_A, "l")}
  {row(CLIENTS_B, "r")}
  <p class="wrap cl-foot rv"><span class="br">+ many private residences and individual clients</span></p>
</section>'''

# ============================== HOME ==============================
ring_pick = 'gal-139,gal-106,gal-157,gal-150,gal-61,gal-77,gal-110,gal-96,gal-66,gal-111,gal-104,gal-26,gal-145,gal-33'
# opening: each craft is a spot in the lobby picture. Tap it and the picture zooms in to a close-up (assets/lobby/zoom-*.webp).
# (key, craft, what it is, finish, swatch, text, close-up box in the wide picture x0,x1,y0,y1 in %, same in the phone picture)
CRAFTS = [
 ('laser', 'Laser cutting', 'Jali screen', 'Black PVD', '#1d1c1e', 'Stainless sheet cut on our own fiber laser, so the pattern runs clean from one panel to the next.', (67.9, 82.9, 23.5, 38.5), (62.5, 90.5, 22.7, 49.3)),
 ('fab', 'SS fabrication', 'Spiral staircase', 'Rose gold PVD', '#c08a76', 'Cut, bent, welded and polished under one roof, then coated in one matching finish from top to bottom.', (26.96, 62.96, 44, 80), (7, 59, 47.3, 96.7)),
 ('weld', 'Welding &amp; polishing', 'Balcony railing', 'Gold PVD', '#c9a457', 'TIG welded, then ground and polished, so the joints are smooth before any colour goes on.', (51.2, 63.7, 36.25, 48.75), (15.5, 35.5, 43, 62)),
 ('tube', 'Tube bending', 'Luggage trolley', 'Gold PVD', '#c9a457', 'Stainless tube bent to the drawing, so every arch matches the next, piece after piece.', (28.68, 44.18, 70.75, 86.25), (0, 25, 68.12, 91.88)),
 ('pvd', 'PVD coating', 'Column cladding', 'Champagne gold PVD', '#d3b98f', 'Hairline steel, coloured inside our vacuum chambers. The colour won’t chip, fade or peel.', (55.9, 70.9, 52.5, 67.5), (48, 70, 54.55, 75.45)),
]
# hand-drawn pencil loops around each craft, one drawing per label (viewBox 0 0 100 100)
LOOPS = ['M19.9 35.8C21.9 33.6 27.1 25.8 32.3 22.3C37.5 18.8 44.4 15.6 51.0 14.8C57.6 14.0 66.2 14.6 72.0 17.5C77.8 20.4 83.0 26.5 85.7 32.0C88.5 37.6 89.2 44.8 88.5 50.9C87.8 57.0 85.4 63.8 81.5 68.9C77.7 74.0 71.6 78.6 65.5 81.4C59.4 84.3 51.7 86.5 45.0 86.1C38.3 85.8 30.9 83.0 25.6 79.4C20.3 75.8 15.7 70.1 13.3 64.4C11.0 58.8 10.6 51.8 11.5 45.5C12.3 39.2 14.5 32.1 18.6 26.5C22.7 20.9 29.2 14.8 36.1 11.7C43.1 8.7 52.8 7.1 60.5 8.2C68.1 9.3 76.8 13.4 82.0 18.3C87.2 23.2 90.7 31.2 91.8 37.8C92.9 44.5 90.9 51.9 88.5 58.2C86.1 64.4 82.2 70.1 77.4 75.3C72.6 80.5 66.8 85.8 59.4 89.3C52.1 92.8 37.5 95.1 33.1 96.2', 'M72.4 18.6C75.1 21.3 84.6 28.7 88.5 34.7C92.3 40.8 95.3 48.3 95.4 54.9C95.4 61.5 92.7 68.9 88.7 74.3C84.6 79.6 77.9 84.9 71.0 87.1C64.1 89.3 54.6 89.1 47.3 87.5C39.9 85.8 32.4 81.5 27.0 77.2C21.6 72.8 17.3 66.9 14.6 61.2C12.0 55.6 10.7 49.3 11.0 43.4C11.3 37.4 12.6 30.5 16.3 25.7C20.0 20.9 26.7 16.5 33.3 14.5C39.8 12.5 48.7 12.0 55.8 13.6C62.9 15.2 70.6 19.5 76.0 24.0C81.3 28.5 85.7 34.9 87.9 40.8C90.1 46.6 90.6 53.5 89.3 59.2C88.0 64.9 84.6 71.0 80.1 74.7C75.5 78.4 68.3 80.9 62.1 81.6C55.9 82.4 48.4 81.2 42.8 79.0C37.2 76.8 31.9 72.3 28.5 68.3C25.2 64.3 23.5 57.0 22.5 54.8', 'M17.3 54.6C17.7 52.0 17.1 43.7 19.3 38.6C21.5 33.5 25.5 27.6 30.5 23.9C35.5 20.1 42.9 16.9 49.3 16.0C55.8 15.1 63.6 16.1 69.3 18.6C74.9 21.0 80.1 25.8 83.2 30.6C86.3 35.4 88.0 41.8 88.0 47.6C88.0 53.5 86.5 60.4 83.2 65.8C79.9 71.3 74.1 77.2 68.1 80.3C62.1 83.5 53.9 85.1 47.2 85.0C40.5 84.9 33.1 82.9 28.0 79.8C22.8 76.7 18.9 71.4 16.3 66.3C13.6 61.2 11.9 55.3 12.1 49.3C12.2 43.4 13.7 36.4 17.3 30.5C20.8 24.6 26.5 17.5 33.2 13.8C39.9 10.2 49.8 8.0 57.5 8.4C65.3 8.8 74.0 12.0 79.6 16.3C85.2 20.5 89.4 27.5 91.3 33.8C93.2 40.1 92.7 47.6 91.0 54.1C89.2 60.6 85.7 67.0 81.0 72.7C76.4 78.4 70.4 84.4 63.1 88.1C55.8 91.9 41.5 94.3 37.1 95.5', 'M40.6 14.7C44.2 14.7 55.7 12.5 62.1 14.6C68.6 16.6 75.3 22.1 79.3 27.2C83.4 32.3 85.6 39.3 86.4 45.4C87.2 51.4 86.3 58.1 84.0 63.6C81.6 69.1 77.4 74.4 72.4 78.4C67.4 82.5 60.7 86.8 53.8 87.9C46.9 88.9 37.8 87.8 31.2 84.8C24.6 81.9 18.1 75.9 14.1 70.0C10.1 64.1 7.3 56.2 7.3 49.4C7.2 42.6 10.0 34.9 13.8 29.2C17.7 23.5 23.9 18.4 30.4 15.3C36.8 12.2 45.3 10.1 52.5 10.7C59.8 11.3 68.1 14.8 73.8 19.1C79.5 23.3 84.2 29.9 86.9 36.1C89.6 42.3 90.5 49.6 89.9 56.2C89.3 62.9 87.4 70.5 83.3 76.2C79.2 81.9 72.6 87.1 65.2 90.6C57.8 94.1 48.2 97.8 38.9 97.4C29.7 96.9 14.6 89.5 9.8 87.9', 'M36.9 19.8C40.1 19.1 49.9 15.4 56.3 15.7C62.7 16.1 70.2 18.4 75.2 21.9C80.1 25.4 84.1 31.4 85.9 36.8C87.7 42.1 87.5 48.6 86.1 54.0C84.8 59.4 81.7 64.9 77.9 69.3C74.1 73.7 68.9 78.0 63.2 80.5C57.5 82.9 50.1 84.5 43.7 84.1C37.3 83.7 30.0 81.4 24.8 78.1C19.6 74.7 14.9 69.3 12.4 63.8C9.9 58.4 8.9 51.5 9.8 45.5C10.8 39.6 13.9 33.0 18.1 28.0C22.2 22.9 28.4 18.1 35.0 15.3C41.5 12.5 50.1 10.4 57.1 11.2C64.2 11.9 72.2 15.4 77.3 19.6C82.3 23.8 85.8 30.4 87.5 36.2C89.2 42.0 88.7 48.5 87.3 54.2C85.9 59.8 83.0 65.3 79.2 70.2C75.4 75.0 70.6 80.4 64.5 83.5C58.5 86.5 50.7 88.2 42.9 88.6C35.2 88.9 25.8 88.7 18.1 85.6C10.4 82.4 0.2 72.3 -3.3 69.6']
lead_tags = ''.join(f'<button type="button" class="tag t-{k}" data-zoom="{k}" data-w="{",".join(map(str, w))}" data-m="{",".join(map(str, m))}"><svg class="pcl" viewBox="0 0 100 100" aria-hidden="true"><path pathLength="1" d="{LOOPS[i]}"/></svg><span><b>{t}</b><em>{o}</em></span></button>' for i, (k, t, o, f, c, x, w, m) in enumerate(CRAFTS))
lead_panel = '<div class="atr-panel" id="atrPanel" role="dialog" aria-label="Close-up" aria-hidden="true" inert>' + ''.join(f'<div class="ap" data-k="{k}"><p class="ap-n">{i} / {len(CRAFTS)}</p><h2 tabindex="-1">{t}</h2><p class="ap-f"><i style="background:{c}"></i>{o}, {f[0].lower() + f[1:] if not f.startswith("PVD") else f}</p><p class="ap-t">{x}</p></div>' for i, (k, t, o, f, c, x, w, m) in enumerate(CRAFTS, 1)) + '<div class="ap-nav"><button type="button" data-step="-1" aria-label="Previous craft">←</button><button type="button" data-step="1" aria-label="Next craft">→</button><button type="button" class="ap-x" data-close>Back to the lobby</button></div></div>'
reel_pick = 'gal-127,gal-147,gal-153,gal-134,gal-70,gal-116,gal-149,gal-23,gal-117,gal-42'
stack = [
    ('COAT', 'PVD coating', 'chamber', 'Metal is vaporised in our two large-volume vacuum chambers and settles on your product as a colour that won\'t chip, fade or peel. Gold, rose gold, black, bronze, rainbow and 15+ more.', 'pvd-coating.html'),
    ('CUT', 'Laser cutting', 'laser', 'Fiber-laser cutting of stainless sheet into jali screens, panels, partitions and furniture parts, to a 0.1 mm tolerance.', 'laser-fabrication.html'),
    ('BEND', 'Tube bending & forming', 'bender', 'Stainless tube and sheet formed to the drawing, so every chair frame and railing comes out the same, piece after piece.', 'steel-furniture.html'),
    ('BUILD', 'Fabrication & furniture', 'welder', 'Welded, ground, polished and finished under one roof. Consoles, tables, chairs, screens and architectural metalwork, made to order.', 'laser-fabrication.html'),
]
stack_html = ''.join(f'''<article class="scard" style="--i:{i}">
  <div><p class="sub">{i+1:02d} / {len(stack):02d} · {sub}</p><div class="big">{w}</div><p>{t}</p><a class="more" href="{h}">Explore {sub.lower()} →</a></div>
  <div class="art"><div data-illus="{il}" aria-label="Illustration: {sub}"></div></div>
</article>''' for i, (w, sub, il, t, h) in enumerate(stack))
doors = [
    ('pvd-coating', 'chamber', 'PVD Coating', 'Decorative and functional colour for stainless steel, brass and more.'),
    ('steel-furniture', 'furniture', 'Steel Furniture', 'Consoles, tables, chairs and beds, made and finished in-house.'),
    ('laser-fabrication', 'laser', 'Laser Cutting', 'Jali screens, panels and parts cut to 0.1 mm.'),
    ('laser-fabrication', 'welder', 'SS Fabrication', 'Architectural metalwork for hotels, showrooms and airports.'),
]
doors_html = ''.join(f'<a class="door rv" href="{p}.html"><div class="art"><div data-illus="{il}"></div></div><h3>{t}</h3><p>{d}</p><span class="go">Explore <span>→</span></span></a>' for p, il, t, d in doors)

home = head('SVJ Technocoat — PVD Coating Service Provider & SS Fabrication with PVD Coating, Surat', 'PVD coating service provider in Surat, Gujarat: PVD coating job work, SS fabrication with PVD coating, designer SS partitions and panels, PVD coated SS profiles and sheets, and customized stainless steel furniture for hotel projects. ISO 9001:2015.', 'index') + header() + f'''
<section class="atr" id="lead" data-theme="dark" data-edge="28,24,19">
  <div class="atr-bg">
    <div class="atr-stage">
      <picture><source media="(max-width:900px)" srcset="assets/lobby/atrium-m.webp" width="1080" height="1305"><img srcset="assets/lobby/atrium-s.webp 1920w, assets/lobby/atrium.webp 3200w" sizes="max(100vw,178vh)" src="assets/lobby/atrium-s.webp" width="1920" height="1080" fetchpriority="high" alt="A tall hotel lobby under a glass roof, with a rose gold spiral staircase, a full-height black jali screen, champagne gold columns and a gold balcony."></picture>
      <svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="pencil" x="-15%" y="-15%" width="130%" height="130%"><feTurbulence type="fractalNoise" baseFrequency=".32" numOctaves="3" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="d"/><feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -4.5 0 3.55" result="g"/><feComposite in="d" in2="g" operator="in"/></filter></svg>
      {lead_tags}
    </div>
  </div>
  {lead_panel}
  <div class="wrap atr-copy">
    <h1 class="atr-h lead-in">PVD coating &amp; architectural <span class="serif">metalwork.</span></h1>
    <p class="atr-p lead-in">We laser cut, bend, weld, polish and PVD coat stainless steel under one roof in Surat, for contractors building hotels, airports and retail.</p>
    <div class="atr-cta lead-in"><a class="btn goldb" href="pvd-coating.html#finList"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h16v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM6 9V5h12v4M9 13h6"/></svg>Request samples</a><a class="btn ghost" href="projects.html">View landmark projects <span class="arr">→</span></a></div>
    <ul class="atr-facts lead-in"><li>5,895+ projects delivered</li><li>16+ landmark hotels &amp; airports</li><li>25 countries served</li><li>ISO 9001:2015</li></ul>
  </div>
</section>
<section class="lead floor" data-theme="light" data-edge="239,233,223" aria-label="Where our work is installed">
  <div class="wrap">
    <div class="lead-at"><span class="br">installed at</span><span class="lead-names">Taj Hotels · Marriott · Grand Hyatt · Fairmont · Radisson · Holiday Inn Express · Delhi Airport · Navi Mumbai Airport</span></div>
    <p class="floor-note">The lobby in the picture is our own 3D visualisation.</p>
  </div>
</section>
<section class="gg" id="gg" data-theme="light" data-edge="239,233,223" aria-label="The gold globe">
  <div class="gg-bg" aria-hidden="true"><div class="gg-glow"></div></div>
  <canvas aria-label="An armillary globe built from thousands of small photographs of SVJ projects. From a distance it reads as gold; the left third is drawn as a pencil sketch. Tap a spot to look closer."></canvas>
  <div class="gg-ui">
    <div>
      <span class="br">svj technocoat · surat</span>
      <h2 class="gg-h">Drawn first. <span class="serif g">Finished in gold.</span></h2>
      <p class="gg-sub">Every ring of this globe is built from our own work: thousands of photographs of pieces we have made. Look closer.</p>
    </div>
    <div class="gg-legend"><span><i></i>sketch</span><span><i class="g"></i>gold, made of our projects</span><span class="gg-hint">tap the globe to look closer</span></div>
  </div>
  <p class="gg-cap">every tile is a real SVJ project</p>
  <button class="gg-back" type="button">← step back</button>
</section>
<section class="reel" id="reel" data-theme="dark">
  <div class="reel-stick">
    <div class="reel-head"><div><span class="br">selected work</span><h2 class="h-l" style="margin-top:14px">Finished <span class="serif g">in Surat.</span></h2></div><a class="btn" href="projects.html" style="color:var(--paper)">See all work →</a></div>
    <div class="reel-track" id="reelTrack" data-pick="{reel_pick}">
      <div class="reel-end"><p class="lede">Over a hundred more pieces in the gallery: tables, screens, railings, lifts, cutlery and more.</p><a class="btn goldb" href="projects.html" style="align-self:start">Open the gallery →</a></div>
    </div>
  </div>
</section>
{old('hero').replace('<h1 class="word"', '<p class="word"').replace('</span></span></h1>', '</span></span></p>').replace('<section class="hero" id="hero" data-theme="dark" data-name="">', '<section class="hero" id="hero" data-theme="dark">')}
{old('statement').replace(' data-name="— what we do"', '')}
<section class="sec paper2 stack-sec" id="stack" data-theme="light">
  <div class="wrap stack-wrap">
    <div class="stack-side"><span class="br">what we do</span><h2 class="h-l" style="margin-top:16px">Four crafts, <span class="serif">one roof.</span><span class="pct" id="stackPct">(00%)</span></h2>
      <p class="muted" style="margin-top:18px;max-width:30ch">Most finishing houses only coat. We cut, bend, build and coat, so your project stays with one team from drawing to dispatch.</p></div>
    <div class="stack-cards">{stack_html}</div>
  </div>
</section>
<section class="sec dark" data-theme="dark">
  <div class="wrap">
    <span class="br rv">by the numbers</span>
    <h2 class="h-l rv" style="margin:16px 0 8vh;max-width:15ch">Contractor-scale capacity. <span class="serif g">Finished by hand.</span></h2>
    <div class="nums nums-8 rv">
      <div><b data-count="5895">5,895<sup>+</sup></b><span>projects delivered</span></div>
      <div><b data-count="125">125<sup>+</sup></b><span>professional team</span></div>
      <div><b data-count="100">100<sup>+</sup></b><span>brands and organisations served</span></div>
      <div><b data-count="100">100<sup>%</sup></b><span>client satisfaction</span></div>
      <div><b data-count="2">2</b><span>large-volume coating chambers</span></div>
      <div><b data-count="15">15<sup>+</sup></b><span>PVD finishes</span></div>
      <div><b data-count="25">25</b><span>countries served</span></div>
      <div><b data-count="0.1">0.1<sup>mm</sup></b><span>laser-cutting tolerance</span></div>
    </div>
  </div>
</section>
{clients()}
<section class="sec paper" data-theme="light">
  <div class="wrap">
    <div class="head-row"><div><span class="br rv">disciplines</span><h2 class="h-l rv" style="margin-top:16px">Pick a <span class="serif">door.</span></h2></div><p class="muted rv" style="max-width:36ch">Every service has its own page, with the process, the finishes and real work.</p></div>
    <div class="doors">{doors_html}</div>
  </div>
</section>
{old('colour').replace(' data-name="— the finishes"', '').replace('</section>', '<div class="wrap" style="margin-top:5vh"><a class="btn solid rv" href="pvd-coating.html">Explore every finish <span class="arr">→</span></a></div></section>', 1)}
{kw('svj technocoat', 'PVD coating service provider <span class="serif g">in India.</span>', 'SS fabrication and PVD coating manufacturers in Surat, Gujarat, working with contractors, architects and brands across India.', [
  ('PVD coating and job work', 'Decorative PVD coating on stainless steel and brass in gold, rose gold, black, antique and anti-fingerprint finishes. <a class="ul" href="pvd-coating.html">PVD coating services</a>'),
  ('SS fabrication with PVD coating', 'Designer SS partitions and panels, railings, cladding and elevator panels, laser-cut and fabricated in-house. <a class="ul" href="laser-fabrication.html">Laser cutting &amp; fabrication</a>'),
  ('Customized stainless steel furniture', 'Tables, consoles, seating and vanity frames, made to order and PVD coated. <a class="ul" href="steel-furniture.html">Steel furniture</a>'),
  ('Hotel and hospitality projects', 'SS PVD coating vendors for hotel projects: lobbies, lifts, rooms and restaurants. <a class="ul" href="hotel-projects.html">Hotel projects</a>'),
  ('PVD coated SS sheets and profiles', 'Coated stainless steel sheets, pipes and profiles for fabricators and interior contractors.'),
  ('ISO-certified, pan-India and export', 'ISO 9001:2015 quality, two large-volume PVD chambers in Surat, delivery across India and export.'),
], 'dark')}
{films('brand,pvd,laser')}
{cta()}
''' + footer(('lead.js', '<script type="importmap">{"imports":{"three":"./assets/vendor/three.module.min.js"}}</script><script type="module" src="assets/js/gglobe.js"></script>',))

# ============================== PVD ==============================
fins = [('#d9b46a', 'Gold', 'Our signature. Warm yellow gold for furniture frames, railings, fittings and hospitality interiors.'),
        ('#dc9f8b', 'Rose Gold', 'Soft pink gold for bath fittings, chairs, décor and retail displays.'),
        ('#dccaa4', 'Champagne', 'A pale, quiet gold that suits lift cladding, hotels and premium tables.'),
        ('#2a2a2e', 'Black Chrome', 'Deep glossy black for modern kitchens and contemporary furniture.'),
        ('#9d6c41', 'Antique Bronze', 'A rich, vintage tone with depth. Also available as an antique PVD finish.'),
        ('#cf8058', 'Copper', 'Warm copper for lighting, bar counters, cutlery and accents.'),
        ('#5d6066', 'Gunmetal', 'Graphite grey for partitions, signage and office furniture.'),
        ('rainbow', 'Rainbow', 'An oil-slick spectrum for statement pieces, cutlery and art.'),
        ('#c4c6ca', 'Anti-fingerprint', 'A clear top coat that repels smudges, oil and water on high-traffic surfaces.')]
# real plates cut from the photos of SVJ's own sample boards (gal-5, gal-23): file, colour, surface, code
PLATES = [('gold-hairline', 'Gold', 'hairline', '101'), ('champagne-hairline', 'Champagne gold', 'hairline', '102'), ('rose-hairline', 'Rose gold', 'hairline', '103'), ('black-hairline', 'Black', 'hairline', '201'), ('bronze-hairline', 'Bronze', 'hairline', ''),
          ('gold-antique', 'Gold', 'antique', ''), ('champagne-antique', 'Champagne gold', 'antique', ''), ('rose-antique', 'Rose gold', 'antique', ''), ('antifinger', 'Black', 'anti-fingerprint', ''), ('bronze-antique', 'Bronze', 'antique', '')]
plates_html = ''.join(f'<button type="button" class="plate" aria-pressed="false" data-n="{c} {f}{f" ({k})" if k else ""}"><span class="pl"><img src="assets/finishes/{s}.webp" alt="{c} PVD, {f} finish sample" width="600" height="400" loading="lazy"></span><b>{c}</b><small>{f}{f" · {k}" if k else ""}</small></button>' for s, c, f, k in PLATES)
# colour in place: photo, colour, piece, line
PLACES = [('7', 'Gold', 'Hotel chafing dishes', 'Mirror gold for buffets, tableware and fittings.', '50% 60%'), ('77', 'Rose gold', 'Lift lobby', 'Doors, frames and panels matched in one finish.', '50% 45%'), ('139', 'Champagne gold', 'Nesting tables', 'A pale, quiet gold for lounges and premium furniture.', '50% 60%'), ('147', 'Bronze', 'Jali screen and counter', 'Laser-cut screens and counters for lobbies and receptions.', '50% 70%'), ('145', 'Copper', 'Cutlery', 'Warm copper for tableware, trims and fittings.', '50% 50%')]
places_html = ''.join(f'<button type="button" class="pv{" on" if i == 1 else ""}" aria-pressed="{"true" if i == 1 else "false"}"><img src="assets/work/2026-06-gal-{g}.webp" alt="{p} in {c.lower()} PVD" loading="lazy" style="object-position:{o}"><span class="pv-t"><b>{c}</b><span><em>{p}</em>{d}</span></span></button>' for i, (g, c, p, d, o) in enumerate(PLACES))
apps = [('Railings', 'Staircase and balcony railings, glass-railing fittings and balusters.', W + '2023/09/RAILING-COATING-1.jpg', 'spaces'),
        ('Kitchen', 'Taps, racks, handles and trims that stand up to heat and steam.', W + '2023/09/KITCHEN-ACCESSORIES-1.jpg', 'objects'),
        ('Bath', 'Faucets, shower sets, towel rails and vanity accessories.', W + '2023/09/h1A.jpg', 'objects'),
        ('Hardware', 'Door handles, hinges, knobs and fasteners, without losing detail.', W + '2023/09/HARDWARE-COATING.jpg', 'objects'),
        ('Furniture', 'Chair frames, table bases and consoles for furniture makers.', W + '2023/09/DINING-CENTRAL-TABLE.jpg', 'furniture'),
        ('Sheets & cladding', 'Decorative sheets, profiles, partitions and lift panels.', W + '2023/09/INDOOR-OUTDOOR-COATING.jpg', 'spaces'),
        ('Cutlery & tableware', 'Gold, copper and rainbow cutlery, trays and serving ware.', W + '2026/06/gal-145.jpeg', 'objects')]
apps_html = ''.join(f'<a class="row" href="projects.html#{c}" data-peek="{img}"><span class="n">{i+1:02d}</span><h3>{t}</h3><p>{d}</p><span class="ar">→</span></a>' for i, (t, d, img, c) in enumerate(apps))
trio = [('Antique PVD', 'A rich, vintage, luxurious look that stays durable and uniform across every piece.', W + '2026/06/Antique-PVD-Coatingbg.jpg'),
        ('Anti-fingerprint', 'Keeps high-traffic surfaces flawless by repelling smudges, oil and water, so the shine lasts.', W + '2026/06/antifingerbg.jpg'),
        ('Rainbow PVD', 'An iridescent spectrum finish for cutlery, décor, art and statement furniture.', W + '2026/06/gal-150.jpeg')]
trio_html = ''.join(f'<article class="rv"><div class="ph"><img loading="lazy" src="{s}" alt="{t} finish sample"></div><div class="tx"><h3>{t}</h3><p>{d}</p></div></article>' for t, d, s in trio)

PVD_FAQ = [
 ('How much does PVD coating cost?', 'It depends on the size and surface area of the parts, the finish, the quantity and how much polishing they need first. Job work is usually priced per square foot, per piece or per kg. Send a photo or drawing with sizes and quantity and we will reply with an exact price.'),
 ('Do you take PVD coating job work in Surat?', 'Yes. Send your polished stainless steel or brass parts to our facility at Hojiwala Industrial Estate, Sachin, and we coat them in the finish you choose. We also collect and dispatch across India.'),
 ('Do you work on hotel projects?', 'Yes. We are SS PVD coating vendors for hotel projects across India, supplying coated and fabricated metalwork through interior contractors and fit-out companies, with approval samples and phased deliveries.'),
 ('What is antique PVD coating?', 'Antique PVD is a darkened, brushed finish in gold, brass or bronze tones that looks aged and rich. It is popular for hotel lobbies, lift portals and furniture.'),
 ('What is anti-fingerprint PVD coating?', 'A clear protective top layer applied over the PVD colour, so handled surfaces like lift panels, door handles and counters show fewer fingerprints and are easier to clean.'),
 ('Can you PVD coat elevator panels, facades and pillars?', 'Yes. We coat stainless steel lift panels and doors, column and pillar cladding and facade panels, in two large-volume chambers that take long sheets.'),
 ('Which cities do you supply?', 'We are based in Surat and supply across India, including Ahmedabad, Vadodara, Mumbai, Pune, Delhi NCR, Jaipur, Bengaluru, Hyderabad and Chennai, and we export.'),
]

pvd = head('PVD Coating Services & Job Work in Surat — Gold, Rose Gold, Antique & Anti-fingerprint | SVJ Technocoat', 'PVD coating job work and SS PVD coating in Surat: gold, rose gold, antique and anti-fingerprint PVD on stainless steel sheets, profiles, elevator panels, pillars, partitions, furniture, hardware and bath fittings. Hotel projects across India.', 'pvd-coating', [svc_ld('PVD coating', 'pvd-coating', 'SS PVD coating and PVD coating job work on stainless steel and brass, in two large-volume vacuum chambers in Surat.'), crumb_ld('PVD coating', 'pvd-coating'), faq_ld(PVD_FAQ)]) + header() + \
    pbg('PVD coating', 'assets/img/pvd-hero.jpg', 'A curved wall of vertical metal fins in brushed bronze, raked by low sunlight', h1='PVD coating services in Surat') + f'''
<section class="sec paper" data-theme="light"><div class="wrap split">
  <div><span class="br rv">the idea</span><h2 class="h-l rv" style="margin-top:16px">Not paint. <span class="serif">Not plating.</span></h2>
    <p class="lede muted rv" style="margin-top:24px">PVD bonds to the metal itself, so it won't chip, flake or tarnish like paint or electroplating. It's also a dry process, with no toxic chromium baths and no chemical waste.</p>
    <div class="chip-row rv" style="margin-top:28px"><span>Stainless steel</span><span>Brass</span><span>Other vacuum-compatible metals</span><span>Mirror · satin · hairline</span></div></div>
  <div class="rv" data-illus="chamber" aria-label="Illustration: an operator loading parts into a PVD vacuum chamber"></div>
</div></section>
<section class="sec paper2" data-theme="light" id="finList"><div class="wrap">
  <div class="head-row"><div><span class="br rv">sample board</span><h2 class="h-l rv" style="margin-top:16px">Real steel. <span class="serif">Pick your samples.</span></h2></div><p class="muted rv" style="max-width:40ch">These plates are photographed from our own sample board. Tap the ones you like and ask for them on WhatsApp.</p></div>
  <div class="board rv" id="board">{plates_html}</div>
  <div class="board-bar rv"><p id="boardMsg" aria-live="polite">Tap a plate to add it.</p><a class="btn goldb" id="boardGo" href="https://wa.me/919638103000" target="_blank" rel="noopener" hidden>Ask for these samples <span class="arr">→</span></a></div>
  <p class="note-small rv">Mirror and satin surfaces, copper, gunmetal, rainbow and custom shades are also available. Screens change colours slightly, so approve a physical sample before you order.</p>
</div></section>
<section class="sec paper" data-theme="light"><div class="wrap">
  <div class="head-row"><div><span class="br rv">colour in place</span><h2 class="h-l rv" style="margin-top:16px">See it <span class="serif">on the piece.</span></h2></div><p class="muted rv" style="max-width:36ch">The same colour changes with size, light and use. Open a panel to look.</p></div>
  <div class="places rv" id="places">{places_html}</div>
</div></section>
<section class="sec dark" data-theme="dark"><div class="wrap">
  <div class="head-row"><div><span class="br rv">specialities</span><h2 class="h-l rv" style="margin-top:16px">Beyond <span class="serif g">plain gold.</span></h2></div></div>
  <div class="trio">{trio_html}</div></div></section>
{old('process').replace(' data-name="— process"', '')}
{old('why').replace(' data-name="— why pvd"', '')}
<section class="sec paper2 services" data-theme="light"><div class="wrap">
  <div class="sec-top"><div><span class="br rv">applications</span><h2 class="rv" style="margin-top:16px">What we <span class="serif">coat.</span></h2></div><p class="rv">Send a drawing, a sample or a photo and we'll recommend the finish.</p></div>
  <div class="idx">{apps_html}</div></div></section>
{kw('applications', 'PVD for <span class="serif">serious projects.</span>', 'A PVD coating service provider for hotels, commercial interiors, architects and manufacturers across India.', [
  ('PVD coating for hotel projects', 'Lobby screens, lift portals, reception counters, railings, vanity frames and furniture for 5-star hotels and resorts, matched in one finish across the property.'),
  ('Elevator panels, facades and pillars', 'Architectural PVD coating for stainless steel lift panels and doors, column and pillar cladding, and facade panels.'),
  ('Antique and anti-fingerprint PVD', 'Antique gold, brass and bronze finishes, and anti-fingerprint PVD for lifts, handles and counters that are touched all day.'),
  ('Gold and rose gold PVD coating', 'Our most requested colours, on mirror, satin or hairline stainless steel: sheets, furniture, hardware and fittings.'),
  ('PVD coated SS sheets and profiles', 'PVD-coated stainless steel sheets, pipes and profiles for fabricators, cladding and interior trims.'),
  ('Hardware, faucets and bath fittings', 'Door handles, cabinet pulls, hinges, taps, shower fittings and bath accessories in gold, black, rose gold and gunmetal.'),
  ('PVD coating job work', 'Send polished parts and we coat them, from single samples to bulk and repeat orders.'),
  ('SS fabrication with PVD coating', 'Or hand us the complete job: laser cutting, fabrication, polishing and PVD coating under one roof.'),
  ('ISO-certified, export quality', 'An ISO 9001:2015 quality system with colour and finish checks on every batch, and packing for export.'),
], 'paper')}
{faqsec(PVD_FAQ, 'PVD coating, <span class="serif g">answered.</span>')}
{gallery('objects,spaces,furniture', 'pvd-work', 'Coated <span class="serif">by SVJ.</span>', 'Cutlery, tableware, interiors and furniture from our gallery.', 'paper', 12)}
{films('pvd')}
{cta()}
''' + footer()

# ============================== STEEL FURNITURE ==============================
FURN_FAQ = [
 ('Do you make customized stainless steel furniture?', 'Yes. Most of our furniture is made to the drawings of architects, interior designers, furniture brands and hotels, in stainless steel with a PVD finish.'),
 ('Do you supply furniture for hotels and restaurants?', 'Yes. We make tables, consoles, chairs, bar stools, vanity frames and display units for hotels, resorts, restaurants and showrooms, and repeat orders that match.'),
 ('Can you PVD coat furniture we have already made?', 'Yes. We take stainless steel furniture PVD job work for furniture makers: send the polished frames and we coat them in the finish you choose.'),
 ('Which finishes can furniture have?', 'Gold, rose gold, champagne, black, antique bronze, copper, gunmetal and rainbow PVD, on mirror, satin or hairline stainless steel, with an anti-fingerprint option.'),
]

furn = head('Customized Stainless Steel Furniture with PVD Coating — Hotels & Restaurants | SVJ Technocoat', 'Customized stainless steel furniture with PVD coating: tables, consoles, chairs, bar stools and hotel vanity frames, plus furniture PVD job work. Luxury hospitality metal furniture made in Surat.', 'steel-furniture', [svc_ld('PVD coated stainless steel furniture', 'steel-furniture', 'Made-to-order stainless steel furniture, fabricated and PVD coated in Surat.'), crumb_ld('Steel furniture', 'steel-furniture'), faq_ld(FURN_FAQ)]) + header() + \
    phero('Steel <span class="serif">furniture.</span>', 'Steel furniture', 'Consoles, dining tables, chairs, bar stools and beds in stainless steel, cut, bent, welded, polished and PVD-coated under one roof.', 'assets/img/steel-furniture.jpg', 'A gold PVD console with a laser-cut jali front, a black chrome chair and a rose gold stool', pos='50% 75%') + f'''
<section class="sec paper" data-theme="light"><div class="wrap split">
  <div class="rv" data-illus="furniture" aria-label="Illustration: a cantilever chair, side table and arc lamp"></div>
  <div><span class="br rv">made to order</span><h2 class="h-l rv" style="margin-top:16px">Your design, <span class="serif">our workshop.</span></h2>
    <p class="lede muted rv" style="margin-top:24px">Send a drawing, a reference photo or just an idea. We build it in stainless steel and finish it in the PVD colour you choose, for furniture brands, showrooms, hotels, architects and homes.</p>
    <div class="furn-pts rv" style="margin-top:34px;border-color:var(--ink)">
      <div style="border-color:var(--rule)"><span class="label">01</span><h3>One-offs to bulk</h3><p class="muted">A single statement piece or a full production run.</p></div>
      <div style="border-color:var(--rule)"><span class="label">02</span><h3>Laser-cut detail</h3><p class="muted">Jali panels, patterns and logos cut into the steel.</p></div>
      <div style="border-color:var(--rule)"><span class="label">03</span><h3>Any PVD finish</h3><p class="muted">Gold, rose gold, black, bronze or a custom shade.</p></div>
      <div style="border-color:var(--rule)"><span class="label">04</span><h3>Pan-India &amp; export</h3><p class="muted">Packed for safe dispatch, near or far.</p></div>
    </div></div>
</div></section>
{gallery('furniture,seating', 'furniture-work', 'Tables, consoles <span class="serif">&amp; chairs.</span>', 'A selection of steel furniture from the SVJ gallery. Tap any piece to see it larger, or ask for something similar.', 'paper', 16)}
{sectors([('Hotels', 'Lounge seating, dining sets, consoles and bar furniture.', W + '2026/06/gal-134.jpeg', 'Hotel lounge with metal screens', 'projects.html#spaces'),
          ('Showrooms', 'Display tables, shelving and feature pieces that sell the room.', W + '2026/06/gal-88.jpeg', 'Showroom with metal display furniture', 'projects.html#retail'),
          ('Homes', 'Dining tables, consoles, coffee tables and chairs, built to last.', W + '2026/06/gal-61.jpeg', 'Dining room with gold steel table', 'projects.html#furniture')], 'Made for <span class="serif g">every room.</span>')}
{kw('for hotels &amp; brands', 'Luxury furniture, <span class="serif">built in steel.</span>', 'Customized stainless steel furniture with PVD coating, for hospitality, retail and homes.', [
  ('Customized stainless steel furniture', 'Made to your drawing or reference: dining and coffee tables, consoles, beds, chairs and bar stools.'),
  ('Hotel and restaurant furniture', 'Luxury hospitality metal furniture with PVD coating, made in repeat batches that match piece for piece.'),
  ('Vanity frames and fixtures', 'Stainless steel vanity frames, mirror frames and bathroom fixtures for hotel rooms, in gold, rose gold or black PVD.'),
  ('Display and retail units', 'Shelving, racks, bar trolleys and display counters for showrooms and stores.'),
  ('Furniture PVD job work', 'PVD coating for furniture frames you have already fabricated, for furniture makers and brands.'),
  ('Designer finishes', 'Gold, rose gold, antique and anti-fingerprint PVD, on mirror, satin or hairline steel.'),
], 'paper')}
{faqsec(FURN_FAQ, 'Furniture, <span class="serif g">answered.</span>')}
{films('furniture', 'Dining tables, <span class="serif g">on film.</span>')}
{cta('Have a piece <span class="serif g">in mind?</span>', 'Share a sketch, a photo or a size. We\'ll price it in steel and your chosen finish.', 'ox')}
''' + footer()

# ============================== LASER & FABRICATION ==============================
LASER_FAQ = [
 ('Do you offer custom laser cutting with PVD coating?', 'Yes. We cut stainless steel sheet on our fiber laser, then fabricate, polish and PVD coat it, so you get finished panels from one supplier.'),
 ('Can you make designer SS partitions and panels to our pattern?', 'Yes. Send the pattern as a DXF, a PDF or an image. We prepare the cutting file, share it for approval and cut it.'),
 ('Do you work as a metalwork contractor for hotel interiors?', 'Yes. We fabricate and finish partitions, jali screens, railings, cladding and lift portals for hotel and commercial projects, supplied through interior contractors.'),
 ('Do you also cut mild steel?', 'Our focus is stainless steel for interiors. Ask us about other metals and thicknesses when you enquire.'),
]

laser = head('Custom Laser Cutting & PVD Coating — Designer SS Partitions, Panels & Railings | SVJ Technocoat', 'Custom laser cutting and PVD coating with SS fabrication in Surat: designer SS partitions and panels, jali screens, railings, elevator panels and pillar cladding for hotels and commercial interiors.', 'laser-fabrication', [svc_ld('Laser cutting and stainless steel fabrication', 'laser-fabrication', 'Fiber laser cutting, jali partitions, SS railings and architectural stainless steel fabrication with PVD finish.'), crumb_ld('Laser & fabrication', 'laser-fabrication'), faq_ld(LASER_FAQ)]) + header() + \
    phero('Laser <span class="serif">&amp; fabrication.</span>', 'Laser cutting & fabrication', 'Ultra-precise fiber laser cutting for intricate patterns, screens and panels, plus heavy and architectural stainless steel fabrication built to your exact specifications.', W + '2026/06/gal-106.jpeg', 'A laser-cut gold jali partition', pos='50% 40%') + f'''
<section class="sec dark" data-theme="dark"><div class="wrap">
  <div class="nums nums-4 rv">
    <div><b data-count="0.1">0.1<sup>mm</sup></b><span>cutting tolerance</span></div>
    <div><b data-count="100">100<sup>%</sup></b><span>in-house process</span></div>
    <div><b data-count="15">15<sup>+</sup></b><span>PVD finishes to pair with the cut</span></div>
    <div><b data-count="5895">5,895<sup>+</sup></b><span>projects done</span></div>
  </div></div></section>
<section class="sec paper" data-theme="light"><div class="wrap split">
  <div><span class="br rv">laser cutting</span><h2 class="h-l rv" style="margin-top:16px">Any pattern. <span class="serif">Clean edges.</span></h2>
    <p class="lede muted rv" style="margin-top:24px">Jali screens, room dividers, wall panels, signage, logos and furniture parts, cut at high speed from stainless steel sheet and finished in the PVD colour of your choice.</p>
    <div class="chip-row rv" style="margin-top:28px"><span>Jali &amp; screens</span><span>Partitions</span><span>Wall panels</span><span>Signage</span><span>Furniture parts</span></div></div>
  <div class="rv" data-illus="laser" aria-label="Illustration: a fiber laser cutting a jali sheet"></div>
</div></section>
{gallery('screens', 'screens-work', 'Cut, then <span class="serif">coloured.</span>', 'Laser-cut screens and panels from the SVJ gallery.', 'paper2', 14, False)}
<section class="sec paper" data-theme="light"><div class="wrap split" style="align-items:center">
  <div class="rv" data-illus="welder" aria-label="Illustration: a welder in full gear TIG-welding a frame"></div>
  <div><span class="br rv">SS fabrication</span><h2 class="h-l rv" style="margin-top:16px">Built to the <span class="serif">drawing.</span></h2>
    <p class="lede muted rv" style="margin-top:24px">End-to-end stainless steel fabrication, heavy and architectural: railings, pillars, cladding, display systems, frames and custom metalwork, welded, finished and PVD-coated in one place.</p>
    <div class="rv" data-illus="bender" aria-label="Illustration: a CNC tube bending machine" style="margin-top:30px;max-width:420px"></div></div>
</div></section>
{sectors([('Hotel projects', 'Luxury lobbies, decorative pillars, custom railings and premium vanity frames.', W + '2026/06/gal-133.jpeg', 'Hotel lobby with metal screens', 'projects.html#spaces'),
          ('Showrooms', 'High-gloss display racks, wall panels and branding elements that attract customers.', W + '2026/06/gal-138.jpeg', 'Boutique with gold display fixtures', 'projects.html#retail'),
          ('Airport projects', 'Heavy-duty, scratch-resistant metalwork for high-traffic public spaces.', W + '2026/06/gal-77.jpeg', 'Lift lobby with metal cladding', 'projects.html#spaces')], 'Built for <span class="serif g">high-end spaces.</span>')}
{kw('cut · build · coat', 'Partitions, panels <span class="serif">and railings.</span>', 'Custom laser cutting and PVD coating, with stainless steel fabrication in between, all in one facility.', [
  ('Designer SS partitions and panels', 'Laser-cut jali partitions, room dividers and decorative panels in any pattern, framed and PVD coated.'),
  ('Custom laser cutting and PVD coating', 'Fiber laser cutting of stainless steel sheet and pipe, finished in gold, rose gold, black or antique PVD.'),
  ('SS fabrication with PVD coating', 'Bending, TIG welding, grinding and polishing, then PVD, for railings, frames, counters and fixtures.'),
  ('Elevator panels and pillars', 'Lift panels and portals, column and pillar cladding, and facade panels, cut, fabricated and coated.'),
  ('Hospitality metalwork contractor', 'Custom metalwork for hotel lobbies, restaurants and resorts, supplied through interior contractors.'),
  ('PVD coated SS sheets and profiles', 'Coated sheets, pipes and profiles ready for your own fabrication.'),
], 'paper')}
{faqsec(LASER_FAQ, 'Cutting and fabrication, <span class="serif g">answered.</span>')}
{films('laser,brand', 'From the <span class="serif g">workshop.</span>')}
{cta('Send us <span class="serif g">the pattern.</span>', 'A DXF, a PDF drawing or a photo of a design you like. We\'ll quote the cut, the fabrication and the finish together.')}
''' + footer()

# ============================== PROJECTS ==============================
proj = head('Projects — PVD Coated Partitions, Railings & Furniture in Hotels and Airports | SVJ Technocoat', 'SVJ Technocoat projects: PVD-coated stainless steel jali partitions, railings, cladding, furniture and retail displays, installed in hotels, airports and stores across India.', 'projects', [crumb_ld('Projects', 'projects')]) + header() + f'''
<section class="phero" data-theme="dark" style="min-height:72svh">
  <p class="crumb">SVJ Technocoat / Projects</p>
  <h1><span class="ln"><span>The</span></span><span class="ln"><span><span class="serif">work.</span></span></span></h1>
  <div class="row"><p>Furniture, screens, interiors, retail fixtures and tableware, all in steel and all finished with PVD. Filter by type, tap any photo to see it larger, and ask us for something similar in one tap.</p></div>
</section>
{clients('paper2', 'Trusted by <span class="serif g">the best rooms.</span>')}
{gallery('all', 'all-work', 'Browse <span class="serif">everything.</span>', 'Photos from the SVJ Technocoat gallery.', 'paper', 24)}
{films('all', 'Every <span class="serif g">film.</span>')}
{cta()}
''' + footer()

# ============================== ABOUT ==============================
values = ['Safety & reliability', 'Quality materials', 'Professional team', 'Quick response', 'Fully insured', 'Guaranteed service']
values_html = ''.join(f'<div class="rv"><span>{i+1:02d}</span><b>{v}</b></div>' for i, v in enumerate(values))
faqs = [('What is PVD coating?', 'PVD (physical vapour deposition) is a vacuum process. A solid metal is vaporised and deposited atom by atom onto your part, forming a thin, bonded, metal or metal-ceramic layer. It improves the look and the durability of the surface at the same time.'),
        ('Which materials can you coat?', 'Mainly stainless steel and brass, plus other vacuum-compatible metals. Send us a photo or a sample and we\'ll confirm.'),
        ('Can you match a specific colour?', 'Yes. We offer 15+ standard PVD finishes, and custom shades can be matched on request and repeated batch after batch.'),
        ('Do you only coat, or do you make the product too?', 'Both. We can coat parts you send us, or handle the whole job: laser cutting, bending, fabrication, polishing, PVD and packing.'),
        ('Do you take small orders?', 'Yes. We work from single samples and one-off pieces to bulk production runs and regular supply.'),
        ('Do you deliver outside Gujarat?', 'Yes. We supply across India and have served clients in 25 countries.'),
        ('How do I get a quote?', 'Use the contact form or WhatsApp us a drawing, a photo or a description with quantities. We\'ll reply with the finish, a price and a timeline.')]
faq_html = ''.join(f'<details class="rv"><summary>{q}</summary><p>{a}</p></details>' for q, a in faqs)
about = head('About SVJ Technocoat — PVD Coating Company in Surat since 2018', 'SVJ Technocoat is a PVD coating, laser cutting and stainless steel fabrication company in Surat, Gujarat, founded in 2018. Two large-volume PVD chambers, ISO 9001:2015 certified.', 'about', [crumb_ld('About', 'about'), faq_ld(faqs)]) + header() + \
    phero('Since <span class="serif">2018.</span>', 'About', 'Founded in Surat with a straightforward mission: the finest quality PVD coatings, with outstanding service and delivery.', 'assets/img/hero-set.jpg', 'A gold PVD chair and side table in a green room', pos='50% 75%') + f'''
<section class="sec paper" data-theme="light"><div class="wrap">
  <span class="br rv">our story</span>
  <div class="about-grid" style="margin-top:4vh">
    <div><p class="quote rv">“To provide the finest quality PVD coatings with outstanding service and delivery.”</p>
      <p class="rv muted" style="margin-top:6vh;max-width:52ch">SVJ Technocoat brings eco-friendly, high-quality thin-film coating to decorative and functional work. From Hojiwala Industrial Estate in Surat we run two large-volume coating systems, fiber laser cutting and a stainless steel fabrication shop, serving manufacturers, fabricators, architects, interior designers and furniture brands.</p></div>
    <div class="facts rv">
      <div><b>2018</b><span>Founded in Surat</span></div><div><b>2</b><span>Large-volume coating systems</span></div>
      <div><b>ISO 9001</b><span>2015-certified quality system</span></div><div><b>100+</b><span>Brands and organisations</span></div><div><b>5,895+</b><span>Projects delivered</span></div>
      <div><b>125+</b><span>Professional team</span></div><div><b>100%</b><span>Client satisfaction</span></div>
    </div>
  </div></div></section>
<section class="sec dark" data-theme="dark"><div class="wrap split" style="align-items:center">
  <div><span class="br rv">why choose us</span><h2 class="h-l rv" style="margin:16px 0 6vh">Commitment, <span class="serif g">craft.</span></h2><div class="values">{values_html}</div></div>
  <div class="rv" data-illus="chamber" style="color:var(--paper)" aria-label="Illustration: the PVD chamber"></div>
</div></section>
<section class="sec paper2" data-theme="light"><div class="wrap">
  <span class="br rv">the people</span><h2 class="h-l rv" style="margin:16px 0 7vh">Run by <span class="serif">makers.</span></h2>
  <div class="people">
    <div class="person rv"><h3>Mr. Samir Patel</h3><p class="role">Director · marketing</p><p>Brings extensive experience in strategy, digital marketing and customer engagement, with a proven track record of driving business growth.</p></div>
    <div class="person rv"><h3>Mr. Vijay Suthar</h3><p class="role">Director · technical</p><p>Our technical expert, managing every technical side of the company, from the chambers to the shop floor, to keep operations excellent.</p></div>
  </div></div></section>
<section class="sec paper" data-theme="light"><div class="wrap">
  <span class="br rv">how we work</span><h2 class="h-l rv" style="margin-top:16px">Three steps. <span class="serif">No surprises.</span></h2>
  <div class="how">
    <div class="rv"><span class="label">step 01</span><h4>Consultation</h4><p>Share your part, a drawing or a photo. We'll advise on the base metal, the prep and the finish.</p></div>
    <div class="rv"><span class="label">step 02</span><h4>Detailed proposal</h4><p>A clear quote with pricing, lead time and sample options.</p></div>
    <div class="rv"><span class="label">step 03</span><h4>Project done</h4><p>We make, coat, inspect and dispatch, then stay on hand for repeat batches.</p></div>
  </div></div></section>
<section class="sec dark" data-theme="dark"><div class="wrap split" style="align-items:start">
  <div><span class="br rv">faq</span><h2 class="h-l rv" style="margin-top:16px">Good <span class="serif g">questions.</span></h2></div>
  <div class="faq">{faq_html}</div>
</div></section>
{cta()}
''' + footer()

# ============================== CONTACT ==============================
contact_old = old('contact').replace(' data-name="— contact"', '')
contact = head('Contact SVJ Technocoat — PVD Coating in Surat | Get a Quote', 'Get a quote for PVD coating, laser cutting, SS fabrication or PVD-coated furniture. Call +91 96381 03000, WhatsApp, or visit us at Hojiwala Industrial Estate, Sachin, Surat.', 'contact', [crumb_ld('Contact', 'contact')]) + header() + f'''
<h1 class="sr">Contact SVJ Technocoat, PVD coating in Surat</h1>
{contact_old.replace('<section class="contact" id="contact" data-theme="dark">', '<section class="contact" id="contact" data-theme="dark" style="padding-top:22vh">')}
<section class="sec paper" data-theme="light"><div class="wrap split" style="align-items:start">
  <div><span class="br rv">visit the workshop</span><h2 class="h-l rv" style="margin-top:16px">Hojiwala, <span class="serif">Surat.</span></h2>
    <p class="lede muted rv" style="margin-top:20px">Plot No. AA16/A, Road No. 10, Hojiwala Industrial Estate, Vanz, Choryasi, Sachin, Surat, Gujarat 394230.</p>
    <div class="cta-row rv"><a class="btn solid" href="https://maps.google.com/?q=Hojiwala+Industrial+Estate+Sachin+Surat+394230" target="_blank" rel="noopener">Open in Google Maps ↗</a><a class="btn" href="{CAT}" target="_blank" rel="noopener">Download catalogue ↗</a></div></div>
  <iframe class="map rv" title="Map: Hojiwala Industrial Estate, Surat" loading="lazy" src="https://maps.google.com/maps?q=Hojiwala%20Industrial%20Estate%20Sachin%20Surat%20394230&z=14&output=embed"></iframe>
</div></section>
''' + footer()

# ============================== HOTEL PROJECTS ==============================
HOTEL_FAQ = [
 ('Do you work directly with hotels or through contractors?', 'Both. Most of our hotel work reaches site through interior contractors and fit-out companies; we also work with hotel project teams, architects and interior designers.'),
 ('Can you match one finish across lifts, railings, screens and furniture?', 'Yes. Cutting, fabrication and PVD coating happen in one facility, so the same finish runs across every element of a property.'),
 ('Do you provide approval samples?', 'Yes. We coat finish samples and, for larger packages, a sample piece or panel for approval before production.'),
 ('Can you deliver in phases to match the site programme?', 'Yes. We plan production and dispatch in phases, and deliver across India.'),
 ('Which hotels have your work?', 'Our work is installed at Taj Hotels across India, Marriott Mumbai, Grand Hyatt and Fairmont in Jaipur, Radisson and Holiday Inn Express in Dwarka, New Delhi, among others, supplied through their contractors.'),
]
hotel = head('PVD Coating & Stainless Steel Metalwork for Hotel Projects in India | SVJ Technocoat',
             'SS PVD coating vendors and hospitality metalwork contractor for hotel projects: elevator panels, lobby screens, railings, vanity frames and furniture in gold, rose gold, antique and anti-fingerprint PVD. Surat, India.',
             'hotel-projects', [svc_ld('PVD coating and metalwork for hotel projects', 'hotel-projects', 'PVD coating and stainless steel fabrication for hotels, resorts and hospitality interiors across India.'),
                                crumb_ld('Hotel projects', 'hotel-projects'), faq_ld(HOTEL_FAQ)]) + header() + \
    pbg('Hotel projects', 'assets/work/2026-06-gal-106.webp', 'Gold PVD laser-cut jali arches framing a hotel lift lobby', '50% 45%', h1='PVD coating and metalwork for hotel projects') + f'''
<section class="sec paper" data-theme="light"><div class="wrap split" style="align-items:end">
  <div><span class="br rv">hospitality</span><h2 class="h-l rv" style="margin-top:16px">Metalwork for <span class="serif">5-star properties.</span></h2></div>
  <p class="lede muted rv">SS PVD coating vendors and a custom hospitality metalwork contractor for hotels and resorts across India. From the lobby to the guest room, we cut, fabricate and coat stainless steel in one finish, and deliver it ready for site.</p>
</div></section>
{kw('what we supply', 'From lobby <span class="serif">to guest room.</span>', 'Hotel interior stainless steel job work and fabrication, in gold, rose gold, champagne, antique and anti-fingerprint PVD.', [
  ('Elevator panels and lift portals', 'Architectural PVD coating for lift panels, lift doors and portals, often with an anti-fingerprint finish.'),
  ('Lobby screens and partitions', 'Laser-cut jali screens, partitions and feature walls for lobbies, lounges and corridors.'),
  ('Pillars, cladding and facades', 'PVD-coated stainless steel column and pillar cladding, wall panels and facade elements.'),
  ('Reception and bar counters', 'Fabricated counters, trims and frames for reception, bars and restaurants.'),
  ('Railings and balustrades', 'Staircase and balcony railings and handrails, finished to match the interior.'),
  ('Vanity frames and bathroom fixtures', 'Stainless steel vanity frames, mirror frames and bath fittings for guest rooms.'),
  ('Restaurant and lounge furniture', 'Luxury hospitality metal furniture: tables, chairs, bar stools and consoles.'),
  ('Hardware and fittings', 'Door handles, pulls and architectural hardware in matching PVD colours.'),
  ('Renovation packages', 'Replacement and new metalwork for hotel renovations, matched to the existing finish where possible.'),
], 'paper2')}
{kw('for contractors', 'One supplier, <span class="serif g">one finish.</span>', 'What interior contractors and project teams get when they work with us.', [
  ('Approval samples', 'Finish samples and sample pieces before production.'),
  ('Matched finish', 'The same PVD colour across every element and every batch.'),
  ('Phased deliveries', 'Production and dispatch planned to the site programme, anywhere in India.'),
  ('ISO-certified quality', 'An ISO 9001:2015 quality system, with colour and finish checks on every batch.'),
  ('Heavy-duty PVD', 'Hard-wearing coating for surfaces touched and cleaned every day in commercial use.'),
  ('One point of contact', 'Cutting, fabrication and coating under one roof, with one team responsible.'),
], 'dark')}
{clients('paper', 'Hotels where <span class="serif">our work stands.</span>')}
{gallery('spaces,screens', 'hotel-work', 'Hospitality <span class="serif">work.</span>', 'Screens, lift lobbies, railings and interiors from our gallery.', 'paper2', 12, False)}
{faqsec(HOTEL_FAQ, 'Hotel projects, <span class="serif g">answered.</span>')}
{cta('Working on a <span class="serif g">hotel project?</span>', 'Send the drawings or a list of items with quantities. We reply with finishes, a price, a sample plan and a schedule.')}
''' + footer()

for name, page in [('index', home), ('pvd-coating', pvd), ('steel-furniture', furn), ('laser-fabrication', laser), ('projects', proj), ('about', about), ('contact', contact), ('hotel-projects', hotel)]:
    # photos live in assets/work/ as WebP; only the catalogue PDF still links to the old site
    page = re.sub(r'((?:src|href)="(?:\./)?assets/(?:js|css)/[^"?]+\.(?:js|css))"', r'\1?v=' + BUILD + '"', page)   # cache-bust on every build
    page = re.sub(r"https://www\.svjtechnocoat\.com/wp-content/uploads/(\d{4})/(\d\d)/([^\"'()\s]+?)\.(?:jpe?g|png)", r"assets/work/\1-\2-\3.webp", page)
    page = re.sub(r'<option>([^<]+)</option>', r'<option value="\1">\1</option>', page)                      # the message to SVJ stays in English whatever the page language
    page = re.sub(r'(<button type="button" class="chip") (aria-pressed="false">)([^<]+)<', r'\1 data-n="\3" \2\3<', page)
    for L, folder, _, _, code in i18n.LANGS:
        out = page if L == 'en' else i18n.localise(page, L, name)
        if L != 'en': out = out.replace('<script src="../assets/js/', f'<script src="../assets/js/t-{folder}.js?v={BUILD}"></script>\n<script src="../assets/js/', 1)
        out = out.replace('@@LANGS@@', i18n.switcher(L, name)).replace('@@CODE@@', code)
        if folder: os.makedirs(folder, exist_ok=True)
        open(f'{folder}/{name}.html' if folder else f'{name}.html', 'w', encoding='utf8').write(out)
    print(name, len(page))

for L, folder, *_ in i18n.LANGS[1:]:
    open(f'assets/js/t-{folder}.js', 'w', encoding='utf8').write('window.SVJ_T=' + json.dumps(i18n.js_dict(L, ''), ensure_ascii=False) + ';\n')
for L, m in i18n.MISSING.items(): print('NOT TRANSLATED', L, len(m), sorted(m)[:12])

# ---------- sitemap + robots for search engines
_pages = ['', 'hotel-projects.html', 'pvd-coating.html', 'steel-furniture.html', 'laser-fabrication.html', 'projects.html', 'about.html', 'contact.html']
open('sitemap.xml', 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    ''.join(f'  <url><loc>{SITE}{d}{p}</loc><lastmod>{time.strftime("%Y-%m-%d")}</lastmod></url>\n' for d in [''] + [x[1] + '/' for x in i18n.LANGS[1:]] for p in _pages) + '</urlset>\n')
open('robots.txt', 'w').write(f'User-agent: *\nAllow: /\n\nSitemap: {SITE}sitemap.xml\n')
