# The side table drawing of "Drawn first": same corner and same scale as the picture assets/table/*.webp. Run: python3 build/table_gen.py
import os, sys, json, math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import illus_gen as g
from shapely.geometry import LineString, Polygon
P=g.P; q=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/table-holes.json')); R=q['R']; W=2*math.pi*R; F=.012; H=q['H']; Z=F+H
def scene():
    s=g.Scene(); ang=lambda u: 2*math.pi*u/W-math.pi/2
    st=[]
    for h in q['holes']:
        p=[(R*math.cos(ang(u)),R*math.sin(ang(u)),z+F,ang(u)) for u,z in h]; run=[]
        for x,y,z,a in p+[p[0]]:
            if math.cos(a+math.pi/4)>.02: run.append((x,y,z))
            else:
                if len(run)>1: st.append(('t',run))
                run=[]
        if len(run)>1: st.append(('t',run))
    s.cyl((0,0,0),(0,0,Z),R,extra=st); s.cyl((0,0,Z),(0,0,Z+.032),.5)
    s.line([(0,0,Z+.06),(0,0,Z+.40)],'c')
    s.dim((-.5,-.50,0),(.5,-.50,0),(0,-.16,0),'Ø 600'); s.dim((-.3536,-.3536,0),(-.3536,-.3536,Z+.032),(-.13,-.13,0),'430')
    return s
s=scene()
# same frame as the render: ortho width 1.9 (world) = 1.9*sqrt2 in drawing units, centred on (0,0,.33)
N=1000; k=N/(1.9*math.sqrt(2)); cx,cy=P((0,0,.33))
from shapely.ops import unary_union, linemerge
from shapely.geometry import MultiLineString
out='';later=[];gs=[]
for sil,strokes in reversed(s.items):
    hide=unary_union(later) if later else None; d={}
    for kk,l in strokes:
        v=l.difference(hide) if hide is not None and kk not in('g','c') else l
        for w in (v.geoms if hasattr(v,'geoms') else [v]):
            if w.geom_type=='LineString' and w.length>.004: d.setdefault(kk,[]).append(w)
    gs.append(d); sil is not None and later.append(sil.buffer(-.0015))
T=lambda c:((c[0]-cx)*k+N/2,(c[1]-cy)*k+N/2)
for d in reversed(gs):
    for c,ls in d.items():
        mm=linemerge(MultiLineString(ls)) if len(ls)>1 else ls[0]
        out+=f'<path class="{c}" d="'+''.join('M'+' '.join('%.1f %.1f'%T(p) for p in l.simplify(.0008).coords) for l in (mm.geoms if hasattr(mm,'geoms') else [mm]))+'"/>'
for t in s.text:
    a=T(t[1])
    if t[0]=='dot': out+=f'<circle class="d" cx="{a[0]:.1f}" cy="{a[1]:.1f}" r="3.6"/>'
    if t[0]=='tx': out+=f'<text transform="translate({a[0]:.1f} {a[1]:.1f}) rotate({t[2]:.1f})" y="{24 if t[4]>0 else -10}" text-anchor="middle" font-size="19">{t[3]}</text>'
JS="""/* SVJ Technocoat: "Drawn first". A workshop drawing that turns into the finished black PVD table as you scroll.
   Made by build/table_gen.py: change that file, not this one. */
(() => {
  const sec = document.getElementById('df'); if (!sec) return;
  const st = sec.querySelector('.df-st'), zm = sec.querySelector('.df-zm'), inn = sec.querySelector('.df-in'), svg = sec.querySelector('.df-dr'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let g = ''; for (let i = 50; i < 1000; i += 50) g += `M${i} 40V960M40 ${i}H960`;
  svg.innerHTML = `<path class="gr" d="${g}"/>%s`;
  svg.querySelectorAll('.s,.t,.g').forEach(p => p.setAttribute('pathLength', '1'));
  new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { st.classList.add('in'); o.disconnect(); } }, { threshold: .2 }).observe(st);
  let q = 0;
  function step() {
    q = 0; const r = sec.getBoundingClientRect(), vh = innerHeight; if (r.bottom < -50 || r.top > vh + 50) return;
    const p = still ? .5 : Math.min(1, Math.max(0, -r.top / (r.height - vh))), w = st.offsetWidth, left = st.getBoundingClientRect().left;
    const t = still ? 0 : Math.min(1, Math.max(0, (p - .03) / .47)), a = innerWidth - left + 12, b = w * .04, x = still ? w / 2 : t >= 1 ? -w : a + (b - a) * (t * t * (3 - 2 * t));
    st.style.setProperty('--x', x.toFixed(1) + 'px'); st.style.setProperty('--lo', still ? 1 : Math.min(1, t * 12, (1 - t) * 9).toFixed(2));
    st.style.setProperty('--dr', still ? 1 : Math.min(1, (1 - t) * 9).toFixed(2));
    // then the view moves in on the jali. 1.9 units = the width of the drawing; X, Y are measured from its middle
    let e = still ? 0 : Math.min(1, Math.max(0, (p - .56) / .32)); e = e * e * (3 - 2 * e);
    const u = w / 1.9, tall = innerWidth <= 900 || innerWidth / vh < 1.2, W = innerWidth, sx = .5 * W, sy = .5 * vh, X = 0, Y = .16;
    const Z = Math.max(1, (tall ? Math.min(1.9 * W, 1.3 * vh) : Math.min(1.14 * W, 2200)) / u), k = Math.pow(Z, e), m = Z > 1 ? (k - 1) / (Z - 1) : 0;
    const mid = st.getBoundingClientRect(), cx = mid.left + mid.width / 2, my = mid.top - inn.getBoundingClientRect().top + mid.height / 2;
    zm.style.transform = e ? `translate(${((sx - cx - X * u * Z) * m).toFixed(1)}px,${((sy - my - Y * u * Z) * m).toFixed(1)}px) scale(${k.toFixed(4)})` : '';
    sec.style.setProperty('--t1', Math.max(0, 1 - e * 3.2).toFixed(2));
  }
  const ask = () => { q = q || requestAnimationFrame(step); };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); addEventListener('load', ask); step();
})();
"""
open(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/assets/js/drawn.js','w',encoding='utf8').write(JS % out); print(len(out))
