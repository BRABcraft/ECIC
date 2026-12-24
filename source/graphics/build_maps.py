"""Draws the ECIC'27 waterline maps.

Contours step seaward from the real United States East Coast shoreline.
Shoreline: Natural Earth 1:10m land (public domain), clipped in coast.geojson.

    py source/graphics/build_maps.py hero|portrait|blue|region   (needs: py -m pip install shapely)
"""
import json, math, os, sys
from shapely.geometry import LineString, box, shape
from shapely.ops import unary_union

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'img')
VENUE = (-76.187, 36.873)          # approximate position of 5817 Wesleyan Drive


def merc(lat):
    return math.degrees(math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)))


LAND = shape(json.load(open(os.path.join(HERE, 'coast.geojson'))))   # already Mercator degrees


def lines(g):
    if g.is_empty:
        return []
    if g.geom_type in ('LineString', 'LinearRing'):
        return [g]
    return [x for q in getattr(g, 'geoms', []) for x in lines(q)]


def make(lon0, lon1, latc, W, H, n, step, growth, margin=2.2, tol=.5):
    S = W / (lon1 - lon0)
    cy = merc(latc)
    y0, y1 = cy + H / 2 / S, cy - H / 2 / S
    P = lambda x, y: ((x - lon0) * S, (y0 - y) * S)
    view = box(lon0 - .03, y1 - .03, lon1 + .03, y0 + .03)
    reg = LAND.intersection(box(lon0 - margin, y1 - margin, lon1 + margin, y0 + margin))
    reg = unary_union([p.simplify(.15 / S) for p in getattr(reg, 'geoms', [reg]) if p.area * S * S > 25])

    def path(ls, tol, close=False):
        out = ''
        for l in ls:
            q = LineString([P(*c[:2]) for c in l.coords]).simplify(tol)
            if q.length < 14:
                continue
            c = [(round(a, 1), round(b, 1)) for a, b in q.coords]
            out += f'M{c[0][0]:g} {c[0][1]:g}'
            for (a, b), (d, e) in zip(c, c[1:]):
                out += f'l{round(d - a, 1):g} {round(e - b, 1):g}'
            out += 'Z' if close else ''
        return out

    vis = reg.intersection(view)
    rings = [r for p in getattr(vis, 'geoms', [vis]) for r in [p.exterior, *p.interiors]]
    water, d, tot = [], step / S, 0
    for _ in range(n):
        tot += d
        d *= growth
        water.append(path(lines(reg.buffer(tot, quad_segs=8).boundary.intersection(view)), tol))
    return dict(W=W, H=H, land=path(rings, .35, True),
                shore=path(lines(reg.boundary.intersection(view)), .35),
                water=water, at=lambda lon, lat: P(lon, merc(lat)))


def draw(name, m, sea, land, shore, line, marker, strength=.85, animate=False, extra='', dot=7):
    n = len(m['water'])
    x, y = m['at'](*VENUE)
    css = ('<style>@media (prefers-reduced-motion:no-preference){'
           '.w path{animation:o 1.1s cubic-bezier(.2,.7,.2,1) backwards}@keyframes o{from{opacity:0}}'
           '.p{transform-box:fill-box;transform-origin:center;animation:r 3.6s 2.2s ease-out infinite}'
           '@keyframes r{0%{transform:scale(1);opacity:.7}70%,to{transform:scale(4.2);opacity:0}}}</style>') if animate else ''
    s = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {m["W"]} {m["H"]}">{css}'
    if sea:
        s += f'<path fill="{sea}" d="M0 0h{m["W"]}v{m["H"]}H0z"/>'
    if land:
        s += f'<path fill="{land}" fill-rule="evenodd" d="{m["land"]}"/>'
    s += f'<g class="w" fill="none" stroke="{line}" stroke-width="1.15">'
    for i, w in enumerate(m['water']):
        delay = f' style="animation-delay:{.15 + i * .055:.2f}s"' if animate else ''
        s += f'<path opacity="{strength * (1 - i / n) ** 1.05 + .07:.2f}"{delay} d="{w}"/>' if w else ''
    s += f'</g><path fill="none" stroke="{shore}" stroke-width="1.5" stroke-linejoin="round" d="{m["shore"]}"/>'
    if marker:
        s += (f'<circle class="p" cx="{x:.1f}" cy="{y:.1f}" r="{dot}" fill="none" stroke="{marker}" stroke-width="1.5"/>' if animate else '')
        s += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{dot}" fill="{marker}"/>'
    s += extra + '</svg>\n'
    with open(os.path.join(OUT, name), 'w', encoding='utf8') as f:
        f.write(s)
    print(name, len(s) // 1024, 'KB', 'marker at', round(x), round(y))


SEA, GROUND, WHITE, BLUE, NEON = '#000000', '#0C0F18', '#FFFFFF', '#1746FF', '#E6FF00'
LINE = '#6485FF'                    # Blue lifted slightly so hairlines read on black
JOBS = {
    'hero': lambda: draw('coast-hero.svg', make(-85.6, -69.2, 37.55, 1760, 1080, 30, 5.2, 1.07),
                         SEA, GROUND, WHITE, LINE, NEON, strength=1, animate=True),
    'portrait': lambda: draw('coast-portrait.svg', make(-79.4, -71.6, 37.2, 860, 900, 26, 6, 1.07),
                             SEA, GROUND, WHITE, LINE, NEON, strength=1, animate=True, dot=8),
    'blue': lambda: draw('coast-blue.svg', make(-82.2, -69.8, 37.6, 1400, 900, 28, 5.2, 1.07),
                         BLUE, SEA, WHITE, WHITE, NEON, strength=.8),
    'region': lambda: draw('hampton-roads.svg', make(-77.35, -75.35, 36.98, 1200, 900, 22, 8, 1.09, margin=.9, tol=.7),
                           SEA, '#141824', WHITE, LINE, NEON, strength=.9, dot=11),
}
if __name__ == '__main__':
    for j in sys.argv[1:] or JOBS:
        JOBS[j]()
