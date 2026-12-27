"""Language pages. Finds every piece of visible text in a built page by position, so the rest of the page is left byte-for-byte alone."""
import re, html
INLINE = {'span','b','strong','em','i','br','sup','small'}
SKIP = {'script','style','svg','iframe'}
VOID = {'br','img','input','meta','link','hr','source'}
TOK = re.compile(r'<!--.*?-->|<!DOCTYPE[^>]*>|</?([a-zA-Z][a-zA-Z0-9]*)(?:"[^"]*"|\'[^\']*\'|[^>"\'])*>', re.S)
ATTR = re.compile(r'\s(alt|title|aria-label|placeholder|data-label|data-s)="([^"]+)"')
METAC = re.compile(r'<meta (?:name="description"|property="og:title"|property="og:description") content="([^"]*)"')
has_text = lambda s: bool(re.search(r'[A-Za-z]{2}', html.unescape(re.sub(r'<[^>]+>', ' ', s))))
FIXED = re.compile(r'^(\+91 [\d ]+|contact@\S+|TECHNOCOAT|SVJ TECHNOCOAT|SVJ Technocoat|ISO 9001(:2015)?|SVJ|ISO|mm|WhatsApp|YouTube|Instagram|LinkedIn|Facebook)$')

def _kids(s):
    """top-level pieces of an inline run: ('t',a,b) text or ('e',a,b,inner_a,inner_b)"""
    out, pos, depth, st = [], 0, 0, None
    for m in TOK.finditer(s):
        n = (m.group(1) or '').lower(); close = m.group(0).startswith('</')
        if n in VOID:
            if not depth: out.append(('t', pos, m.start())); out.append(('v', m.start(), m.end())); pos = m.end()
            continue
        if not close:
            if not depth: out.append(('t', pos, m.start())); st = (m.start(), m.end())
            depth += 1
        else:
            depth -= 1
            if not depth: out.append(('e', st[0], m.end(), st[1], m.start())); pos = m.end()
    out.append(('t', pos, len(s)))
    return [o for o in out if o[0] != 't' or s[o[1]:o[2]].strip()]

def _split(s, off):
    a, b = 0, len(s)
    while True:                                      # peel numbers, arrows and icons off both ends
        k = [(x[0], x[1] + a, x[2] + a) + tuple(v + a for v in x[3:]) for x in _kids(s[a:b])]
        if not k: return []
        f, l = k[0], k[-1]
        if len(k) > 1 and f[0] != 't' and not has_text(s[f[1]:f[2]]): a = f[2]; continue
        if len(k) > 1 and l[0] != 't' and not has_text(s[l[1]:l[2]]): b = l[1]; continue
        break
    if not any(x[0] == 't' and has_text(s[x[1]:x[2]]) for x in k):
        r = []
        for x in k:
            if x[0] == 'e': r += _split(s[x[3]:x[4]], off + x[3])
        # a heading written only as marked-up pieces is handled piece by piece
        return r
    t = s[a:b]; a += len(t) - len(t.lstrip()); b -= len(t) - len(t.rstrip())
    return [(off + a, off + b)] if has_text(s[a:b]) else []

def _balanced(s):
    """a run can hold a tag whose partner lies outside it: cut the run there"""
    st, bad = [], []
    for m in TOK.finditer(s):
        n = (m.group(1) or '').lower()
        if n in VOID or not n: continue
        if m.group(0).startswith('</'):
            if st: st.pop()
            else: bad.append(m.span())
        else: st.append(m.span())
    pos = 0
    for a, b in sorted(bad + st) + [(len(s), len(s))]:
        if a > pos: yield pos, a
        pos = b

def segments(h):
    body = h.index('<body'); segs, start, skip = [], body, None
    for m in TOK.finditer(h, body):
        n = (m.group(1) or '').lower(); tag = m.group(0); close = tag.startswith('</')
        if skip:
            if close and n == skip: skip = None; start = m.end()
            continue
        if n in INLINE: continue
        if m.start() > start:
            for a, b in _balanced(h[start:m.start()]): segs += _split(h[start + a:start + b], start + a)
        start = m.end()
        if n in SKIP and not close and not tag.endswith('/>'): skip = n
    return segs

def attrs(h):
    out = [(m.start(1), m.end(1)) for m in METAC.finditer(h)]
    t = re.search(r'<title>(.*?)</title>', h, re.S); out.append((t.start(1), t.end(1)))
    for m in ATTR.finditer(h, h.index('<body')):
        if has_text(m.group(2)): out.append((m.start(2), m.end(2)))
    return out

def short(s):
    """'Got <span class="serif g">parts?</span>' -> 'Got {parts?}' ; keeps the tags aside"""
    tags = []; st = []
    def f(m):
        t = m.group(0); n = (m.group(1) or '').lower()
        if n in VOID: tags.append((t, '')); return '~' if n == 'br' else '¤'
        if t.startswith('</'):
            i = st.pop(); tags[i] = (tags[i][0], t); return '}'
        tags.append((t, None)); st.append(len(tags) - 1); return '{'
    r = TOK.sub(f, s)
    return re.sub(r'\s+', ' ', html.unescape(r)).strip(), tags

def expand(t, tags):
    out, i, st = '', 0, []
    esc = html.escape(t, quote=False)
    for c in esc:
        if c == '{': out += tags[i][0]; st.append(i); i += 1
        elif c == '}': out += tags[st.pop()][1]
        elif c in '~¤': out += tags[i][0]; i += 1
        else: out += c
    return out

# ======================================================================= translations
import json, os
HERE = os.path.dirname(os.path.abspath(__file__)) + '/i18n/'
LANGS = [('en', '', 'en-IN', 'English', 'EN'), ('us', 'en-us', 'en-US', 'English (US)', 'US'), ('hi', 'hi', 'hi', 'हिन्दी', 'हिं'),
         ('es', 'es', 'es', 'Español', 'ES'), ('fr', 'fr', 'fr', 'Français', 'FR'), ('ja', 'ja', 'ja', '日本語', '日本')]
EN = dict(l.rstrip('\n').split('¦', 1) for l in open(HERE + 'en.txt', encoding='utf8'))
TR = {k: {} for k in ('hi', 'es', 'fr', 'ja')}
norm = lambda s: s.lower().rstrip('.').strip()
for f in ('a', 'b', 'c'):
    for l in open(HERE + f + '.txt', encoding='utf8'):
        i, *v = l.rstrip('\n').split('¦')
        for L, t in zip(TR, v): TR[L][norm(EN[i])] = EN[i] if t == '=' else t
MISSING = {}
WORDS = {'YouTube channel': ('YouTube चैनल', 'Canal de YouTube', 'Chaîne YouTube', 'YouTubeチャンネル'), 'Language': ('भाषा', 'Idioma', 'Langue', '言語')}
for k, v in WORDS.items():
    for L, t in zip(TR, v): TR[L][norm(k)] = t
KEEP = {'@@CODE@@', '@@LANGS@@', 'Taj Hotels', 'Grand Hyatt', 'Fairmont', 'Marriott', 'Radisson', 'Holiday Inn Express', 'Manyavar', 'Milton', 'svj technocoat', 'svj technocoat · surat',
        'TECHNO{COAT{pvd}}', 'Taj Hotels · Marriott · Grand Hyatt · Fairmont · Radisson · Holiday Inn Express · Delhi Airport · Navi Mumbai Airport'}
SAMPLE = {'hi': '{0} PVD, {1} फ़िनिश का सैंपल', 'es': 'Muestra PVD {0}, acabado {1}', 'fr': 'Échantillon PVD {0}, finition {1}', 'ja': '{0}PVD、{1}仕上げのサンプル'}
STEP = {'hi': 'क़दम ', 'es': 'paso ', 'fr': 'étape ', 'ja': 'ステップ'}
QUOTE = {'hi': '“{}”', 'es': '“{}”', 'fr': '« {} »', 'ja': '「{}」'}

US = [('colour', 'color'), ('vapour', 'vapor'), ('visualisation', 'visualization'), ('organisation', 'organization'), ('programme', 'program'), ('centre', 'center'),
      ('catalogue', 'catalog'), ('enquiry', 'inquiry'), ('enquire', 'inquire'), ('lustre', 'luster'), ('jewellery', 'jewelry'), ('panelling', 'paneling'), ('décor', 'decor'),
      ('vaporised', 'vaporized'), ('PVD coating job work', 'contract PVD coating'), ('PVD job work', 'contract PVD coating'), ('job work', 'contract work'), ('SS PVD', 'stainless steel PVD'),
      ('balustrades', 'handrails'), ('lift lobby', 'elevator lobby'), ('lift lobbies', 'elevator lobbies'), ('lift portals', 'elevator surrounds'), ('lift panels', 'elevator panels'),
      ('lift doors', 'elevator doors'), ('lifts', 'elevators'), ('Taps, racks', 'Faucets, racks'), ('hinges, taps', 'hinges, faucets'), ('dispatch', 'shipping'), ('pan-India', 'all of India')]
def us(t):
    def case(m, r):
        w = m.group(0)
        return r.upper() if w.isupper() and len(w) > 3 and r[:2] != 'st' else r[0].upper() + r[1:] if w[0].isupper() and (m.start() == 0 or w[1:2].islower()) else r
    for a, b in US: t = re.sub(r'(?i)(?<![A-Za-z])' + re.escape(a), lambda m: case(m, b), t) if a[0].islower() else re.sub(re.escape(a), lambda m: b[0].upper() + b[1:] if m.start() == 0 else b, t)
    t = re.sub(r'\bSS\b', lambda m: 'Stainless' if m.start() == 0 or t[m.start() - 2:m.start()] in ('. ', ': ', '| ', '— ') or re.match(r' [A-Z]', t[m.end():]) else 'stainless', t)
    t = t.replace('Furniture contract PVD coating', 'Contract PVD coating for furniture').replace('We take stainless steel furniture contract PVD coating for', 'We take contract PVD coating work for').replace('Contract work in', 'Contract Work in')
    return t.replace('elevator doors and elevator', 'elevator doors and').replace('collect and shipping', 'pick up and ship').replace('coat, inspect and shipping', 'coat, inspect and ship')

def tr(k, L):
    if L == 'us': return us(k)
    if k in KEEP or FIXED.match(k): return k
    D = TR[L]; n = norm(k)
    if n in D:
        t = D[n]
        return t
    m = re.match(r'^(.+) PVD, (.+) finish sample$', k)
    if m: return SAMPLE[L].format(tr(m.group(1), L), tr(m.group(2), L))
    m = re.match(r'^step (\d+)$', k)
    if m: return STEP[L] + m.group(1)
    m = re.match(r'^“(.+)”$', k)
    if m: return QUOTE[L].format(tr(m.group(1), L))
    for r, a in ((r'^(SVJ Technocoat / |\d\d / \d\d · |\d\d · |— |← )(.+)$', 1), (r'^(.+?)( [→↗✕]| · \d+)$', 0)):
        m = re.match(r, k)
        if m: return m.group(1) + tr(m.group(2), L) if a else tr(m.group(1), L) + m.group(2)
    MISSING.setdefault(L, set()).add(k); return k

def finish(t, L):
    if L == 'fr': t = re.sub(r' ([;:!?»])', '\u00a0\\1', t).replace('« ', '«\u00a0')
    return t

JS_MISC = {  # words the scripts write themselves
 'All work': ('सारा काम', 'Todo', 'Tout', 'すべて'), 'View': ('देखें', 'Ver', 'Voir', '見る'), 'Play': ('चलाएँ', 'Ver', 'Lire', '再生'),
 'Play film': ('वीडियो चलाएँ', 'Reproducir vídeo', 'Lire la vidéo', '動画を再生'), 'selected': ('चुने', 'seleccionadas', 'sélectionnées', '点選択'),
 'Please add your name.': ('कृपया अपना नाम लिखें।', 'Escriba su nombre.', 'Veuillez indiquer votre nom.', 'お名前を入力してください。'),
 'Please add your phone number so we can reply.': ('कृपया फ़ोन नंबर लिखें, ताकि हम जवाब दे सकें।', 'Escriba su teléfono para que podamos responderle.', 'Veuillez indiquer votre téléphone pour que nous puissions vous répondre.', 'ご返信のため、電話番号を入力してください。')}
def js_dict(L, root):
    w = open(root + 'assets/js/work.js', encoding='utf8').read()
    ks = re.findall(r"^  \w+: '([^']+)'", w, re.M) + re.findall(r"\['2026[^']+', '\w+', '([^']+)'", w) + [a or b for a, b in re.findall(r"^  \['[\w-]{11}', (?:\"([^\"]+)\"|'([^']+)')", w, re.M)] + ['Tap a plate to add it.']
    d = {k: finish(tr(k, L), L) for k in ks}
    if L != 'us': d.update({k: finish(v[list(TR).index(L)], L) for k, v in JS_MISC.items()})
    return {k: v for k, v in d.items() if v != k}

LD_SKIP = {'@context', '@type', '@id', 'url', 'item', 'logo', 'image', 'sameAs', 'telephone', 'email', 'address', 'areaServed', 'foundingDate', 'provider'}
def ld(o, L):
    if isinstance(o, dict): return {k: (v if k in LD_SKIP else ld(v, L)) for k, v in o.items()}
    if isinstance(o, list): return [ld(v, L) for v in o]
    if isinstance(o, str):
        if L == 'us': return us(o)
        return finish(TR[L].get(norm(o), o), L)
    return o

SITE = 'https://www.svjtechnocoat.com/'
def alternates(slug):
    f = '' if slug == 'index' else slug + '.html'
    return ''.join(f'<link rel="alternate" hreflang="{h}" href="{SITE}{d + "/" if d else ""}{f}">\n' for _, d, h, _, _ in LANGS) + f'<link rel="alternate" hreflang="x-default" href="{SITE}{f}">\n'

def switcher(L, slug):
    up = '' if L == 'en' else '../'
    li = ''.join(f'<a href="{up}{d + "/" if d else ""}{slug}.html" lang="{h}" hreflang="{h}"{" aria-current=true" if k == L else ""}><b>{n}</b></a>' for k, d, h, n, _ in LANGS)
    return li

def localise(page, L, slug):
    """one English page -> the same page in language L"""
    _, folder, hl, name, short_ = next(x for x in LANGS if x[0] == L)
    spots = sorted(set(segments(page) + attrs(page)), reverse=True)
    A = {x for x in attrs(page)}
    for a, b in spots:
        raw = page[a:b]; k, tags = short(raw)
        if (a, b) in A: t = html.escape(finish(tr(html.unescape(raw).strip(), L), L), quote=True)
        else: t = expand(finish(tr(k, L), L), tags)
        page = page[:a] + t + page[b:]
    page = re.sub(r'(<script type="application/ld\+json">)(.*?)(</script>)', lambda m: m.group(1) + json.dumps(ld(json.loads(m.group(2)), L), ensure_ascii=False) + m.group(3), page, flags=re.S)
    page = page.replace('<html lang="en-IN">', f'<html lang="{hl}" data-root="../">')
    f = '' if slug == 'index' else slug + '.html'
    page = page.replace(f'<link rel="canonical" href="{SITE}{f}">', f'<link rel="canonical" href="{SITE}{folder}/{f}">').replace(f'<meta property="og:url" content="{SITE}{f}">', f'<meta property="og:url" content="{SITE}{folder}/{f}">')
    page = re.sub(r'(["\'(, ])(?:\./)?assets/', r'\1../assets/', page)
    page = page.replace('../../assets/', '../assets/')
    if L in ('hi', 'ja'):   # the Latin display fonts matter less here: fetch the ones this page opens with
        page = page.replace('assets/fonts/allison-latin-400-normal.woff2', {'hi': 'assets/fonts/kalam-devanagari-700-normal.woff2', 'ja': 'assets/fonts/ja-hand.woff2'}[L]).replace('assets/fonts/svj-cut.woff2', {'hi': 'assets/fonts/poppins-devanagari-800-normal.woff2', 'ja': 'assets/fonts/ja-head.woff2'}[L])
    return page
