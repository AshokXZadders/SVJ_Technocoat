import re, time
BUILD = time.strftime('%Y%m%d%H%M')
#!/usr/bin/env python3
"""Builds the SVJ Technocoat multi-page site from shared parts. Run: python3 build.py"""
import json, re, html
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
         ('laser-fabrication', 'Laser & Fabrication'), ('projects', 'Projects'), ('about', 'About'), ('contact', 'Contact')]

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
<meta property="og:site_name" content="SVJ Technocoat">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="https://www.svjtechnocoat.com/assets/img/og-image.jpg">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#121110">
<link rel="icon" href="assets/img/svj-mark.webp">
<link rel="preload" as="font" type="font/woff2" href="assets/fonts/archivo-latin-standard-normal.woff2" crossorigin>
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
    <a class="pill q" href="contact.html">Get a quote</a>
    <button class="pill menu-btn" id="menuBtn" aria-expanded="false" aria-controls="menu">menu <i></i></button>
  </div>
</header>
<div class="menu glass" id="menu" aria-hidden="true">
  <img src="assets/img/svj-logo-full.webp" alt="SVJ Technocoat — We provide PVD coating services" style="position:absolute;top:22px;left:var(--pad);height:74px;width:auto">
  <button class="pill close glass" id="closeBtn">close ✕</button>
  <nav>{menu}</nav>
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

home = head('SVJ Technocoat — PVD Coating Services, SS Fabrication & PVD Furniture in Surat', 'PVD coating services in Surat: gold, rose gold and black PVD on stainless steel, laser-cut jali partitions, SS railings and PVD-coated furniture for hotels, airports and retail. ISO 9001:2015, since 2018.', 'index') + header() + f'''
<section class="lead" id="lead" data-theme="light" data-edge="239,233,223">
  <div class="wrap lead-grid">
    <div class="lead-copy">
      <span class="br lead-in">svj technocoat · surat · est. 2018</span>
      <h1 class="lead-h lead-in">PVD coating &amp; architectural metalwork for India\'s <span class="serif g">landmark interiors.</span></h1>
      <p class="lead-p lead-in">Finishing partner to interior contractors for hotels, airports and retail. From a single panel to a whole lobby, coated in our own vacuum chambers in Surat.</p>
      <div class="lead-cta lead-in"><a class="btn goldb" href="projects.html">View projects <span class="arr">→</span></a><a class="btn ghost" href="contact.html">Contractor enquiry</a></div>
      <dl class="lead-stats lead-in">
        <div><dt><b>500</b><sup>+</sup></dt><dd>projects delivered</dd></div>
        <div><dt><b>16</b><sup>+</sup></dt><dd>landmark hotels &amp; airports</dd></div>
        <div><dt><b>25</b></dt><dd>countries served</dd></div>
        <div><dt><b>ISO</b></dt><dd>9001:2015 certified</dd></div>
      </dl>
    </div>
    <div class="lead-room" role="img" aria-label="A dark gallery room drawn in gold lines. Photographs of SVJ installed work travel across the ceiling, rest on the back wall and slide out along the floor."><canvas></canvas></div>
  </div>
  <div class="wrap lead-at lead-in"><span class="br">installed at</span><span class="lead-names">Taj Hotels · Marriott · Grand Hyatt · Fairmont · Radisson · Holiday Inn Express · Delhi Airport · Navi Mumbai Airport</span></div>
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
    <div class="nums rv">
      <div><b data-count="500">500<sup>+</sup></b><span>projects delivered</span></div>
      <div><b data-count="100">100<sup>+</sup></b><span>brands and organisations served</span></div>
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
{films('brand,pvd,laser')}
{cta()}
''' + footer(('lead.js', '<script type="importmap">{"imports":{"three":"./assets/vendor/three.module.min.js"}}</script><script type="module" src="assets/js/gglobe.js"></script><script type="module" src="assets/js/gallery.js"></script>',))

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
fin_html = ''.join(f'<li><button type="button" data-c="{c}" data-t="{html.escape(t)}" aria-pressed="false"><i style="--c:{c if c != "rainbow" else "#9b5cff"};{"background:conic-gradient(#6d8cff,#c86dff,#ff7fb0,#ffc36d,#7dffb3,#6d8cff)" if c == "rainbow" else ""}"></i><b>{n}</b><small>{i+1:02d}</small></button></li>' for i, (c, n, t) in enumerate(fins))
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

pvd = head('PVD Coating Services in Surat — SS PVD Coating in Gold, Rose Gold & Black | SVJ Technocoat', 'SS PVD coating and PVD coating job work in Surat: gold, rose gold, champagne, black, bronze, copper, rainbow and anti-fingerprint PVD on stainless steel sheets, pipes, partitions, railings, furniture and hardware.', 'pvd-coating', [svc_ld('PVD coating', 'pvd-coating', 'SS PVD coating and PVD coating job work on stainless steel and brass, in two large-volume vacuum chambers in Surat.'), crumb_ld('PVD coating', 'pvd-coating')]) + header() + \
    pbg('PVD coating', 'assets/img/pvd-hero.jpg', 'A curved wall of vertical metal fins in brushed bronze, raked by low sunlight', h1='PVD coating services in Surat') + f'''
<section class="sec paper" data-theme="light"><div class="wrap split">
  <div><span class="br rv">the idea</span><h2 class="h-l rv" style="margin-top:16px">Not paint. <span class="serif">Not plating.</span></h2>
    <p class="lede muted rv" style="margin-top:24px">PVD bonds to the metal itself, so it won't chip, flake or tarnish like paint or electroplating. It's also a dry process, with no toxic chromium baths and no chemical waste.</p>
    <div class="chip-row rv" style="margin-top:28px"><span>Stainless steel</span><span>Brass</span><span>Other vacuum-compatible metals</span><span>Mirror · satin · hairline</span></div></div>
  <div class="rv" data-illus="chamber" aria-label="Illustration: an operator loading parts into a PVD vacuum chamber"></div>
</div></section>
<section class="sec paper2" data-theme="light"><div class="wrap">
  <div class="head-row"><div><span class="br rv">finish library</span><h2 class="h-l rv" style="margin-top:16px">15+ finishes. <span class="serif">Here are the favourites.</span></h2></div><p class="muted rv" style="max-width:36ch">Hover or tap a finish. Custom shades are matched on request, batch after batch.</p></div>
  <div class="fin-lib"><ul class="fin-list rv" id="finList">{fin_html}</ul>
    <div class="fin-view rv"><div class="fin-swatch" id="finSwatch"><span class="nm" id="finName"></span></div><p id="finText"></p><p class="note-small">Swatches are illustrations. Ask for a physical sample before you order.</p></div></div>
</div></section>
{old('cmp-sec').replace(' data-name="— before / after"', '').replace('class="cmp-sec"', 'class="cmp-sec sec paper" style="padding-bottom:12vh"')}
<section class="sec dark" data-theme="dark"><div class="wrap">
  <div class="head-row"><div><span class="br rv">specialities</span><h2 class="h-l rv" style="margin-top:16px">Beyond <span class="serif g">plain gold.</span></h2></div></div>
  <div class="trio">{trio_html}</div></div></section>
{old('process').replace(' data-name="— process"', '')}
{old('why').replace(' data-name="— why pvd"', '')}
<section class="sec paper2 services" data-theme="light"><div class="wrap">
  <div class="sec-top"><div><span class="br rv">applications</span><h2 class="rv" style="margin-top:16px">What we <span class="serif">coat.</span></h2></div><p class="rv">Send a drawing, a sample or a photo and we'll recommend the finish.</p></div>
  <div class="idx">{apps_html}</div></div></section>
{gallery('objects,spaces,furniture', 'pvd-work', 'Coated <span class="serif">by SVJ.</span>', 'Cutlery, tableware, interiors and furniture from our gallery.', 'paper', 12)}
{films('pvd')}
{cta()}
''' + footer()

# ============================== STEEL FURNITURE ==============================
furn = head('PVD Coated Stainless Steel Furniture — Made to Order in Surat | SVJ Technocoat', 'PVD-coated stainless steel furniture made to order: dining tables, consoles, centre tables, chairs, bar stools and beds for hotels, restaurants, showrooms and homes. Fabricated and PVD coated in Surat.', 'steel-furniture', [svc_ld('PVD coated stainless steel furniture', 'steel-furniture', 'Made-to-order stainless steel furniture, fabricated and PVD coated in Surat.'), crumb_ld('Steel furniture', 'steel-furniture')]) + header() + \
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
{films('furniture', 'Dining tables, <span class="serif g">on film.</span>')}
{cta('Have a piece <span class="serif g">in mind?</span>', 'Share a sketch, a photo or a size. We\'ll price it in steel and your chosen finish.', 'ox')}
''' + footer()

# ============================== LASER & FABRICATION ==============================
laser = head('Laser Cutting & SS Fabrication in Surat — Jali Partitions, Screens & Railings | SVJ Technocoat', 'CNC fiber laser cutting and stainless steel fabrication in Surat: laser-cut jali partitions, PVD coated SS partitions, screens, railings and cladding for hotels, showrooms and airports.', 'laser-fabrication', [svc_ld('Laser cutting and stainless steel fabrication', 'laser-fabrication', 'Fiber laser cutting, jali partitions, SS railings and architectural stainless steel fabrication with PVD finish.'), crumb_ld('Laser & fabrication', 'laser-fabrication')]) + header() + \
    phero('Laser <span class="serif">&amp; fabrication.</span>', 'Laser cutting & fabrication', 'Ultra-precise fiber laser cutting for intricate patterns, screens and panels, plus heavy and architectural stainless steel fabrication built to your exact specifications.', W + '2026/06/gal-106.jpeg', 'A laser-cut gold jali partition', pos='50% 40%') + f'''
<section class="sec dark" data-theme="dark"><div class="wrap">
  <div class="nums rv" style="grid-template-columns:repeat(4,minmax(0,1fr))">
    <div><b data-count="0.1">0.1<sup>mm</sup></b><span>cutting tolerance</span></div>
    <div><b data-count="100">100<sup>%</sup></b><span>in-house process</span></div>
    <div><b data-count="15">15<sup>+</sup></b><span>PVD finishes to pair with the cut</span></div>
    <div><b data-count="500">500<sup>+</sup></b><span>projects done</span></div>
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
      <div><b>ISO 9001</b><span>2015-certified quality system</span></div><div><b>100+</b><span>Brands and organisations</span></div><div><b>500+</b><span>Projects delivered</span></div>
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

for name, page in [('index', home), ('pvd-coating', pvd), ('steel-furniture', furn), ('laser-fabrication', laser), ('projects', proj), ('about', about), ('contact', contact)]:
    # photos live in assets/work/ as WebP; only the catalogue PDF still links to the old site
    page = re.sub(r'((?:src|href)="(?:\./)?assets/(?:js|css)/[^"?]+\.(?:js|css))"', r'\1?v=' + BUILD + '"', page)   # cache-bust on every build
    page = re.sub(r"https://www\.svjtechnocoat\.com/wp-content/uploads/(\d{4})/(\d\d)/([^\"'()\s]+?)\.(?:jpe?g|png)", r"assets/work/\1-\2-\3.webp", page)
    url = 'https://www.svjtechnocoat.com/' + ('' if name == 'index' else f'{name}.html')
    page = page.replace('</head>', f'<link rel="canonical" href="{url}">\n<meta property="og:url" content="{url}">\n</head>', 1)
    open(f'{name}.html', 'w').write(page)
    print(name, len(page))

# ---------- sitemap + robots for search engines
_pages = ['', 'pvd-coating.html', 'steel-furniture.html', 'laser-fabrication.html', 'projects.html', 'about.html', 'contact.html']
open('sitemap.xml', 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    ''.join(f'  <url><loc>{SITE}{p}</loc><lastmod>{time.strftime("%Y-%m-%d")}</lastmod></url>\n' for p in _pages) + '</urlset>\n')
open('robots.txt', 'w').write(f'User-agent: *\nAllow: /\n\nSitemap: {SITE}sitemap.xml\n')
