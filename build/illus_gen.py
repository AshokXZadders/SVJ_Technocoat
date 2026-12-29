"""Workshop drawings for the site. Each scene is real 3D geometry seen from the same corner; lines hidden behind
other parts are cut away, so the drawings work on any background. Run: python3 build/illus_gen.py  -> assets/js/illus.js
needs: pip install shapely"""
import json, math, os
from shapely.geometry import Polygon, LineString, MultiLineString, MultiPoint, Point, box as rect
from shapely.ops import unary_union, linemerge
R2 = math.sqrt(2); D = (1, -1, .82)                                   # towards the viewer
P = lambda p: (p[0] + p[1], .5017 * (p[0] - p[1]) - 1.2238 * p[2])
rad = math.radians
add = lambda a, b, k=1: tuple(x + y * k for x, y in zip(a, b))
def norm(a): l = math.sqrt(sum(x * x for x in a)); return tuple(x / l for x in a)
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def circle(c, ax, r, n=72, a0=0, a1=360):
    ax = norm(ax); u = norm(cross(ax, (0, 0, 1) if abs(ax[2]) < .9 else (1, 0, 0))); v = cross(ax, u)
    return [tuple(c[i] + r * (math.cos(rad(a0 + (a1 - a0) * k / n)) * u[i] + math.sin(rad(a0 + (a1 - a0) * k / n)) * v[i]) for i in range(3)) for k in range(n + 1)]

class Scene:
    def __init__(s): s.items = []; s.text = []
    def put(s, strokes, sil=None): s.items.append((sil, [(k, LineString([P(q) for q in l]) if not hasattr(l, 'geom_type') else l) for k, l in strokes]))
    def line(s, pts, k='s'): s.put([(k, pts)])
    def face(s, pts, k='s', extra=()): s.put([(k, list(pts) + [pts[0]])] + list(extra), Polygon([P(q) for q in pts]).buffer(0))
    def box(s, x0, x1, y0, y1, z0, z1, extra=(), k='s'):
        c = lambda x, y, z: (x, y, z); hull = MultiPoint([P((x, y, z)) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]).convex_hull
        m = c(x1, y0, z1); s.put([(k, LineString(hull.exterior.coords)), (k, [c(x0, y0, z1), m, c(x1, y1, z1)]), (k, [m, c(x1, y0, z0)])] + list(extra), hull)
    def cyl(s, a, b, r, r2=None, k='s', extra=(), ends=True):
        r2 = r if r2 is None else r2; ax = add(b, a, -1); ca, cb = circle(a, ax, r), circle(b, ax, r2)
        hull = MultiPoint([P(q) for q in ca + cb]).convex_hull; near = cb if sum(x * y for x, y in zip(ax, D)) > 0 else ca
        s.put([(k, LineString(hull.exterior.coords))] + ([(k, near)] if ends else []) + list(extra), hull)
    def tube(s, path, r, k='s', open_ends=(True, True), hole=0):
        L = LineString([P(q) for q in path]); sil = L.buffer(r * R2, cap_style=2, join_style=1); st = []; caps = []
        for e, (p, q) in enumerate(((path[0], path[1]), (path[-1], path[-2]))):
            out = add(p, q, -1); c = circle(p, out, r); el = Polygon([P(x) for x in c]).buffer(0)
            if sum(x * y for x, y in zip(out, D)) > 0: caps.append(el); st.append((k, c)); hole and st.append(('t', circle(p, out, r - hole)))
            else: sil = unary_union([sil, el])
        body = sil
        for el in caps: body = unary_union([body, el])
        b = body.exterior if body.geom_type == 'Polygon' else body.geoms[0].exterior
        s.put([(k, LineString(b.coords))] + st, body)
    def ribbon(s, prof, w0, w1, k='s'):                                # a bent sheet: prof = [(y, z)], width along x
        n = len(prof); seg = []
        for i in range(n - 1):
            (y0, z0), (y1, z1) = prof[i], prof[i + 1]; q = [(w0, y0, z0), (w1, y0, z0), (w1, y1, z1), (w0, y1, z1)]
            st = [(k, [q[1], q[2]]), (k, [q[0], q[3]])]
            if i == 0: st.append((k, [q[0], q[1]]))
            if i == n - 2: st.append((k, [q[3], q[2]]))
            seg.append((-(y0 + y1) / 2 + .82 * (z0 + z1) / 2, st, Polygon([P(x) for x in q]).buffer(.0012)))
        proj = [P((0, y, z)) for y, z in prof]                          # outline where the sheet turns away
        for i in range(1, n - 1):
            a, b, c = proj[i - 1], proj[i], proj[i + 1]
            f = lambda p, q: (q[0] - p[0]) * .5017 - (q[1] - p[1])
            if f(a, b) * f(b, c) < 0: seg.append((-prof[i][0] + .82 * prof[i][1] + .0005, [(k, [(w0, *prof[i]), (w1, *prof[i])])], None))
        for _, st, sil in sorted(seg, key=lambda t: t[0]): s.put(st, sil)
    def dim(s, a, b, off, label, side=1, gap=.13):
        A, B = add(a, off), add(b, off); s.put([('g', [a, A]), ('g', [b, B]), ('g', [A, B])]); s.text.append(('dot', P(A))); s.text.append(('dot', P(B)))
        p, q = P(A), P(B); an = math.degrees(math.atan2(q[1] - p[1], q[0] - p[0])); an = an - 180 if an > 90 else an + 180 if an <= -90 else an
        s.text.append(('tx', ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), an, label, side, gap))
    def note(s, p, to, label, right=True, run=.5):
        a = P(p); b = (a[0] + to[0], a[1] + to[1]); c = (b[0] + (run if right else -run), b[1]); s.items.append((None, [('g', LineString([a, b, c]))])); s.text.append(('nt', b if right else c, label))
    def svg(s, w, h, m=(26, 24, 26, 24), fs=13):
        out = []; later = []
        for sil, st in reversed(s.items):                              # front to back: keep only what nothing in front covers
            hide = unary_union(later) if later else None; g = {}
            for k, l in st:
                v = l.difference(hide) if hide is not None and k not in ('g', 'c') else l
                for q in (v.geoms if hasattr(v, 'geoms') else [v]):
                    if q.geom_type == 'LineString' and q.length > .012: g.setdefault(k, []).append(q)
            out.append(g); sil is not None and later.append(sil.buffer(-.0015))
        out.reverse(); xs = [c for g in out for v in g.values() for l in v for c in l.coords]
        x0, x1, y0, y1 = min(c[0] for c in xs), max(c[0] for c in xs), min(c[1] for c in xs), max(c[1] for c in xs)
        k = min((w - m[1] - m[3]) / (x1 - x0), (h - m[0] - m[2]) / (y1 - y0)); ox = m[3] + (w - m[1] - m[3] - k * (x1 - x0)) / 2 - k * x0; oy = m[0] + (h - m[0] - m[2] - k * (y1 - y0)) / 2 - k * y0
        T = lambda c: (c[0] * k + ox, c[1] * k + oy); f = lambda v: ('%.1f' % v).rstrip('0').rstrip('.')
        r = ''
        for g in out:
            for c, ls in g.items():
                mm = linemerge(MultiLineString(ls)) if len(ls) > 1 else ls[0]; ls = list(mm.geoms) if hasattr(mm, 'geoms') else [mm]
                d = ''.join('M' + ' '.join(f(a) + ' ' + f(b) for a, b in (T(q) for q in l.simplify(.0022).coords)) for l in ls); r += f'<path class="{c}" d="{d}"/>'
        for t in s.text:
            if t[0] == 'dot': a = T(t[1]); r += f'<circle class="d" cx="{f(a[0])}" cy="{f(a[1])}" r="2.2"/>'
            if t[0] == 'nt': a = T(t[1]); r += f'<text x="{f(a[0] + 3)}" y="{f(a[1] - 5)}" font-size="{fs}">{t[2]}</text>'
            if t[0] == 'tx': a = T(t[1]); r += f'<text transform="translate({f(a[0])} {f(a[1])}) rotate({f(t[2])})" y="{f(fs * 1.12 if t[4] > 0 else -5)}" text-anchor="middle" font-size="{fs}">{t[3]}</text>'
        return r

LIB = {}
# ---------------------------------------------------------------- laser: the head over a star-cut sheet
def laser():
    s = Scene(); h = .6; z = .122; src = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/star-lines.json'))
    inn = rect(-.55, -.55, .55, .55); L = []
    for l in src:
        q = LineString(l).intersection(inn)
        for g in (q.geoms if hasattr(q, 'geoms') else [q]):
            if g.geom_type == 'LineString': L.append(('t', [(x, y, z) for x, y in g.coords]))
    s.box(-h, h, -h, h, .10, z, [('t', [(-.55, -.55, z), (.55, -.55, z), (.55, .55, z), (-.55, .55, z), (-.55, -.55, z)])] + L)
    x, y = .2, -.2
    s.line([(x, y, -.42), (x, y, .1)], 'c'); s.line([(x, y, z), (x, y, .31)], 'r'); s.line(circle((x, y, z), (0, 0, 1), .035), 'r')
    s.cyl((x, y, .30), (x, y, .5), .018, .085); s.cyl((x, y, .5), (x, y, .565), .105); s.cyl((x, y, .565), (x, y, .985), .13); s.line(circle((x, y, .69), (0, 0, 1), .13, 40, 0, 0.01), 't')
    s.cyl((x, y, .985), (x, y, 1.06), .075); s.line([(x, y, 1.08), (x, y, 1.26)], 'c')
    s.dim((-h, -h, z), (h, -h, z), (0, -.15, 0), '1200'); s.dim((h, -h, z), (h, h, z), (.15, 0, 0), '1200')
    s.note((x, y, z), (.40, -.60), '± 0.1 mm', run=.44); return s
LIB['laser'] = laser().svg(400, 310)

# ---------------------------------------------------------------- chamber: a vacuum drum, door open, parts hanging inside
def chamber():
    s = Scene(); r, zc, y0, y1 = .56, .86, -.42, .62
    pass
    for y in (.34, -.30): s.box(-.40, .40, y - .05, y + .05, 0, .5)
    s.cyl((0, y1 + .07, zc), (0, y1, zc), r + .03); s.cyl((0, y1, zc), (0, y0, zc), r)
    for y in (.28, .02): s.line(circle((0, y, zc), (0, 1, 0), r + .001, 60, 95, 238), 't')
    s.cyl((0, .30, zc + .50), (0, .30, zc + .80), .15); s.cyl((0, .30, zc + .80), (0, .30, zc + .85), .19); s.cyl((0, .30, zc + .85), (0, .30, zc + 1.04), .11)
    s.cyl((0, y0, zc), (0, y0 - .08, zc), r + .07)
    f = y0 - .08; s.line(circle((0, f, zc), (0, 1, 0), r - .06), 's')
    for a in range(0, 360, 30): s.line(circle((math.cos(rad(a)) * (r + .02), f, zc + math.sin(rad(a)) * (r + .02)), (0, 1, 0), .018, 14), 't')
    s.line([(-.36, f, zc + .26), (.36, f, zc + .26)], 't')
    for x, w, h, dz in ((-.27, .07, .20, .02), (-.09, .07, .30, .06), (.09, .07, .24, 0), (.27, .07, .17, .04)):
        t = zc + .26 - .07 - dz; s.line([(x, f, zc + .26), (x, f, t)], 'h'); s.line([(x - w, f, t), (x + w, f, t), (x + w, f, t - h), (x - w, f, t - h), (x - w, f, t)], 'h')
        s.line([(x - w, f, t - h * .5), (x + w, f, t - h * .5)], 'h')
    X = -.74; dy = f - .70; s.line([(-r - .05, f, zc + .12), (X + .02, f - .06, zc + .12)]); s.line([(-r - .05, f, zc - .12), (X + .02, f - .06, zc - .12)])
    s.cyl((X - .08, dy, zc), (X, dy, zc), r + .07); s.line(circle((X, dy, zc), (1, 0, 0), r - .06), 't'); s.cyl((X, dy, zc), (X + .05, dy, zc), .16); s.line(circle((X + .05, dy, zc), (1, 0, 0), .10), 't')
    s.box(1.14, 1.44, -.24, .16, 0, 1.0, [('t', [(1.44, -.16, .60), (1.44, .08, .60), (1.44, .08, .86), (1.44, -.16, .86), (1.44, -.16, .60)]), ('t', [(1.44, -.14, .48), (1.44, .06, .48)]), ('t', [(1.44, -.14, .40), (1.44, .06, .40)]), ('t', [(1.44, -.14, .32), (1.44, .06, .32)])])
    s.line([(0, f - .02, zc), (0, f - .62, zc)], 'c'); s.line([(0, y1 + .1, zc), (0, y1 + .42, zc)], 'c')
    s.dim((0, y0 + .02, zc + r), (0, y1, zc + r), (-.40, 0, .42), 'L', -1); s.dim((-r - .07, f, zc - .40), (r + .07, f, zc - .40), (0, -.14, -.36), 'Ø')
    return s
LIB['chamber'] = chamber().svg(400, 310, m=(18, 20, 18, 24))

# ---------------------------------------------------------------- bender: a tube pulled round the die
def bender():
    s = Scene(); zt = .30; r = .062; R = .34; cx, cy = .12, .02
    s.box(-.78, .74, -.70, .70, 0, .12, [('t', circle((x, y, .12), (0, 0, 1), .028, 24)) for x in (-.68, .64) for y in (-.60, .60)])
    s.box(-.74, -.10, -.545, -.415, .12, .42)
    path = [(-1.18, cy - R, zt), (cx, cy - R, zt)] + [(cx + R * math.sin(rad(a)), cy - R * math.cos(rad(a)), zt) for a in range(4, 91, 4)] + [(cx + R, cy + .1, zt), (cx + R, cy + 1.05, zt)]
    s.cyl((cx, cy, .12), (cx, cy, .20), R + .04)
    s.cyl((cx, cy, .20), (cx, cy, .40), R - r * .4)
    s.cyl((cx, cy, .40), (cx, cy, .52), .13); s.line(circle((cx, cy, .52), (0, 0, 1), .055), 't')
    s.tube(path, r, hole=.012)
    # the die shows in front of the tube only at its top face
    s.put([('s', circle((cx, cy, .40), (0, 0, 1), R - r * 1.15))], Polygon([P(q) for q in circle((cx, cy, .40), (0, 0, 1), R - r * 1.15)])); s.cyl((cx, cy, .40), (cx, cy, .52), .13); s.line(circle((cx, cy, .52), (0, 0, 1), .055), 't')
    s.box(cx + R + r + .004, cx + R + r + .17, cy + .16, cy + .50, .12, .44)
    s.line([(cx, cy, .54), (cx, cy, .98)], 'c'); s.line([(cx, cy - R, zt), (cx + 1.02, cy - R, zt)], 'c')
    s.line([(x, y, .40) for x, y in ((cx, cy), (cx + .235, cy - .235))], 'g')
    a = circle((cx + R, cy - R, zt), (0, 0, 1), .30, 24); q = [(cx + R + .66 * math.cos(rad(t)), cy - R + .66 * math.sin(rad(t)), zt) for t in range(0, 91, 5)]; s.line(q, 'g'); s.text += [('dot', P(q[0])), ('dot', P(q[-1]))]; s.note(q[9], (.34, .34), '90°', run=.24)
    s.note((cx + .235, cy - .235, .40), (.30, -.86), 'R', run=.2); return s
LIB['bender'] = bender().svg(400, 310)

# ---------------------------------------------------------------- welder: TIG torch closing a square-tube frame
def welder():
    s = Scene(); a = .13; L = 1.02; H = .92
    B = .62; s.box(-L / 2 - a, -L / 2, B, B + a, 0, H); s.box(-L / 2, L / 2, B, B + a, H - a, H); s.box(-L / 2 - a, -L / 2, -.42 + a, B, .16, .16 + a)
    s.box(-L / 2 - a, -L / 2, -.42, -.42 + a, 0, H)
    s.box(-L / 2 - a, -L / 2, -.42 + a, .62, H - a, H)                 # rail going back
    s.box(-L / 2, L / 2, -.42, -.42 + a, H - a, H)                     # front rail
    s.box(L / 2, L / 2 + a, -.42 + a, .62, H - a, H, [('t', [(L / 2 + a, .62, H - a), (L / 2 + a, .62, H)])])
    s.box(L / 2, L / 2 + a, -.42, -.42 + a, 0, H, [('s', [(L / 2, -.42, H), (L / 2, -.42 + a, H), (L / 2 + a, -.42 + a, H)])])
    s.box(-L / 2, L / 2, -.42, -.42 + a, .16, .16 + a)
    j = (L / 2, -.42, H)                                                # the joint being welded
    for t in range(6): s.line([(L / 2 + .012 * math.cos(rad(u)) + .0, -.42 + .012 + t * .021 + .012 * math.sin(rad(u)), H + .003) for u in range(-90, 91, 30)], 'r')
    tip = (L / 2, -.36, H + .05); d = norm((.10, -.62, .92)); q = lambda t: add(tip, d, t)
    s.line([tip, q(.10)], 'r'); s.cyl(q(.10), q(.26), .032, .062); s.cyl(q(.26), q(.38), .075); s.cyl(q(.38), q(.95), .055, .062)
    s.tube([q(.95), q(1.08), add(q(1.2), (0, 0, .015)), add(q(1.36), (.05, .03, -.02)), add(q(1.48), (.16, .06, -.16))], .026)
    s.tube([(L / 2 + .03, -.34, H + .03), (L / 2 + .55, .02, H + .34)], .010)
    c = P(tip);
    for an, l0, l1 in ((200, .06, .16), (235, .06, .13), (160, .07, .15), (330, .07, .15), (15, .06, .12), (290, .06, .11)): s.items.append((None, [('r', LineString([(c[0] + l0 * math.cos(rad(an)), c[1] - l0 * math.sin(rad(an))), (c[0] + l1 * math.cos(rad(an)), c[1] - l1 * math.sin(rad(an)))]))]))
    s.dim((-L / 2 - a, -.42, 0), (L / 2 + a, -.42, 0), (0, -.15, 0), '1000'); s.dim((L / 2 + a, -.42, 0), (L / 2 + a, -.42, H), (.16, -.02, 0), '720', -1)
    s.note(add(q(.30), (0, 0, 0)), (.36, -.72), 'TIG', run=.26); return s
LIB['welder'] = welder().svg(400, 310)

# ---------------------------------------------------------------- furniture: the bent-sheet chair and a tube-legged table
def furniture():
    s = Scene(); w = .30
    # table behind
    tx, ty, tz, R = .14, .98, .56, .40
    for a in (150, 270, 30):
        ca, sa = math.cos(rad(a)), math.sin(rad(a)); s.tube([(tx + ca * .10, ty + sa * .10, tz - .02), (tx + ca * .10, ty + sa * .10, .30), (tx + ca * .14, ty + sa * .14, .16), (tx + ca * .24, ty + sa * .24, .04), (tx + ca * .32, ty + sa * .32, .018)], .016)
    s.cyl((tx, ty, tz - .02), (tx, ty, tz + .02), R); s.line(circle((tx, ty, tz + .021), (0, 0, 1), R - .035), 't'); s.line([(tx, ty, tz + .06), (tx, ty, tz + .55)], 'c')
    s.dim(circle((tx, ty, tz + .02), (0, 0, 1), R)[0], circle((tx, ty, tz + .02), (0, 0, 1), R)[36], (0, 0, .30), 'Ø 500', -1)
    # chair: one sheet, bent four times
    pr = [(.02, 1.16), (0, .62)]
    def arc(cy, cz, r, a0, a1, n=10): pr.extend([(cy + r * math.cos(rad(a0 + (a1 - a0) * i / n)), cz + r * math.sin(rad(a0 + (a1 - a0) * i / n))) for i in range(n + 1)])
    arc(-.13, .42 + .13, .13, 0, -90); arc(-.50, .42 - .10, .10, 90, 180); arc(-.50, .012 + .10, .10, 180, 270); pr.append((-.04, .012))
    s.ribbon(pr, -w, w)
    y = lambda z: .02 * (z - .62) / .54
    for i in range(5):
        x = -.20 + i * .10; s.line([(x - .026, y(.88), .88), (x, y(1.0), 1.0), (x + .026, y(.88), .88), (x, y(.76), .76), (x - .026, y(.88), .88)], 't')
    s.dim((-w, -.60, .012), (-w, -.60, .42), (-.17, 0, 0), '420'); s.dim((-w, -.60, .012), (w, -.60, .012), (0, -.15, 0), '600')
    s.line([(0, .02, 1.2), (0, .02, 1.5)], 'c'); return s
LIB['furniture'] = furniture().svg(400, 310)

# ---------------------------------------------------------------- tools: set square, spirit level, tape, compass, Allen key
def tools():
    s = Scene(); at = lambda t, x=0, y=0: (t / 2 + x, t / 2 + y)
    # Allen key, far right
    x, y = at(4.72); s.tube([(x + .52, y, .036), (x - .06, y, .036), (x - .13, y, .05), (x - .17, y, .10), (x - .18, y, .17), (x - .18, y, .62)], .036); s.dim((x - .18, y, .036), (x + .52, y, .036), (0, -.20, 0), '90')
    # drafting compass, standing in its own circle
    x, y = at(3.62); s.line([(x + .36 * math.cos(rad(a)), y + .36 * math.sin(rad(a)), 0) for a in range(0, 361, 5)], 'g'); s.line([(x, y, -.0), (x, y, .02)], 'c')
    ap = (x + .13, y + .13, 1.02); e = (x + .2546, y + .2546, 0)
    s.tube([(e[0], e[1], .16), add(ap, (0, 0, -.05))], .017); s.line([(e[0] + .004, e[1] + .004, 0), (e[0], e[1], .16)]); s.tube([(x, y, .10), add(ap, (0, 0, -.05))], .017); s.line([(x, y, 0), (x, y, .10)])
    s.cyl(add(ap, (0, 0, -.09)), add(ap, (0, 0, .07)), .05); s.cyl(add(ap, (0, 0, .07)), add(ap, (0, 0, .24)), .02)
    s.items.append((None, [('g', LineString([P((x, y, 0)), P((e[0], e[1], 0))]))])); s.text += [('dot', P((x, y, 0))), ('dot', P((e[0], e[1], 0)))]
    # tape measure
    x, y = at(2.62); s.box(x - .11, x + .11, y - .22, y + .22, 0, .42, [('t', circle((x + .11, y, .22), (1, 0, 0), .145)), ('t', circle((x + .11, y, .22), (1, 0, 0), .05)), ('t', [(x + .04, y - .22, 0), (x + .04, y - .22, .1)])])
    s.face([(x - .05, y - .22, .012), (x + .05, y - .22, .012), (x + .05, y - 1.0, .012), (x - .05, y - 1.0, .012)], 's', [('t', [(x + .05, y - .27 - i * .06, .012), (x + (.0 if i % 2 else -.02), y - .27 - i * .06, .012)]) for i in range(12)]); s.box(x - .06, x + .06, y - 1.02, y - 1.0, 0, .05)
    # spirit level
    x, y = at(1.52); s.box(x - .06, x + .06, y - .72, y + .72, 0, .24, [('t', [(x + .06, y - .15, .07), (x + .06, y + .15, .07), (x + .06, y + .15, .17), (x + .06, y - .15, .17), (x + .06, y - .15, .07)]), ('g', circle((x + .06, y + .01, .12), (1, 0, 0), .034, 30)), ('t', [(x + .06, y - .05, .07), (x + .06, y - .05, .17)]), ('t', [(x + .06, y + .07, .07), (x + .06, y + .07, .17)]), ('t', circle((x + .06, y - .52, .12), (1, 0, 0), .06, 40)), ('t', circle((x + .06, y + .52, .12), (1, 0, 0), .06, 40))])
    s.dim((x + .06, y - .72, 0), (x + .06, y + .72, 0), (.16, 0, 0), '600')
    # set square
    x, y = at(.34); t = .03; A, B, C = (x - .40, y - .52), (x + .52, y - .52), (x - .40, y + .62)
    def tri(k): m = ((A[0] * 1.0 + B[0] + C[0]) / 3 - .035, (A[1] + B[1] + C[1]) / 3 - .035); return [(m[0] + (q[0] - m[0]) * k, m[1] + (q[1] - m[1]) * k) for q in (A, B, C)]
    s.face([(A[0], A[1], 0), (B[0], B[1], 0), (B[0], B[1], t), (A[0], A[1], t)]); s.face([(B[0], B[1], 0), (C[0], C[1], 0), (C[0], C[1], t), (B[0], B[1], t)])
    inn = [(p[0], p[1], t) for p in tri(.44)]; s.face([(p[0], p[1], t) for p in (A, B, C)], 's', [('s', inn + [inn[0]])] + [('t', [(A[0] + .07 + i * .066, A[1], t), (A[0] + .07 + i * .066, A[1] + (.07 if i % 2 else .04), t)]) for i in range(11)] + [('t', [(A[0], A[1] + .12 + i * .066, t), (A[0] + (.07 if i % 2 else .04), A[1] + .12 + i * .066, t)]) for i in range(13)])
    s.items.append((None, [('g', LineString([P((A[0] + .13, A[1], t)), P((A[0] + .13, A[1] + .13, t)), P((A[0], A[1] + .13, t))]))]))
    return s
LIB['tools'] = tools().svg(900, 320, m=(12, 14, 14, 14), fs=15)

JS = '''/* SVJ Technocoat — workshop drawings. Made by build/illus_gen.py: change that file, not this one.
   Usage: <div data-illus="chamber"></div>. Lines draw themselves when scrolled into view; sizes and centre lines follow. */
(function () {
  const lib = %s;
  let n = 0;
  function mount(el) {
    const k = el.dataset.illus; if (!lib[k]) return;
    const vb = k === 'tools' ? [900, 320] : [400, 310], id = 'ig' + (++n), g = k === 'tools' ? 25 : 20; let d = '';
    for (let x = g; x < vb[0]; x += g) d += `M${x} 0V${vb[1]}`; for (let y = g; y < vb[1]; y += g) d += `M0 ${y}H${vb[0]}`;
    el.innerHTML = `<svg viewBox="0 0 ${vb.join(' ')}" role="img" aria-label="${el.getAttribute('aria-label') || k + ' drawing'}"><defs><radialGradient id="${id}g"><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient><mask id="${id}"><rect width="${vb[0]}" height="${vb[1]}" fill="url(#${id}g)"/></mask></defs><path class="gr" mask="url(#${id})" d="${d}"/>${lib[k]}</svg>`;
    el.querySelectorAll('.s,.t,.h,.g,.r').forEach(p => p.setAttribute('pathLength', '1'));
  }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .25 });
  document.querySelectorAll('[data-illus]').forEach(el => { el.classList.add('illus'); mount(el); io.observe(el); });
})();
'''
if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    open(root + '/assets/js/illus.js', 'w', encoding='utf8').write(JS % json.dumps(LIB, ensure_ascii=False, indent=1))
    print({k: len(v) for k, v in LIB.items()})
