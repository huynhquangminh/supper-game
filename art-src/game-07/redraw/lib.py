"""Illustrator-style SVG toolkit for Ghép Tranh pictures (game-07), user 2026-12-27:
"vẽ lại 24 tranh bằng nét họa sĩ, đúng nội dung tranh cũ".
Ink outlines with weight, gradient skies, layered hills, clustered foliage with light / shade, proportioned
people (child / adult) with poses, animals, Vietnamese buildings. Rendered with cairosvg (no SVG filters), then
a light pencil-texture pass (stylize.py) is applied on the PNG.
"""
import math, random

INK = '#2a2119'
SKIN = '#f3c9a0'
SKIN_SH = '#dba27a'
HAIR = '#2b211c'


# ---------------------------------------------------------------- colour helpers

def _rgb(c):
    c = c.lstrip('#')
    return [int(c[i:i + 2], 16) for i in (0, 2, 4)]


def _hex(r):
    return '#%02x%02x%02x' % tuple(max(0, min(255, int(round(v)))) for v in r)


def mix(a, b, t):
    A, B = _rgb(a), _rgb(b)
    return _hex([A[i] + (B[i] - A[i]) * t for i in range(3)])


def dark(c, t=0.2):
    return mix(c, '#1a1420', t)


def light(c, t=0.2):
    return mix(c, '#fffaf0', t)


# ---------------------------------------------------------------- path helpers

def smooth(pts, closed=False, k=0.18):
    """Catmull-Rom through points -> cubic Bezier path string."""
    n = len(pts)
    if n < 2:
        return ''
    P = pts + ([pts[0], pts[1]] if closed else [])
    d = 'M%.1f %.1f' % P[0]
    rng = range(n if closed else n - 1)
    for i in rng:
        p0 = P[i - 1] if i > 0 else (P[n - 1] if closed else P[0])
        p1, p2 = P[i], P[i + 1]
        p3 = P[i + 2] if i + 2 < len(P) else p2
        c1 = (p1[0] + (p2[0] - p0[0]) * k * 2 / 1.2, p1[1] + (p2[1] - p0[1]) * k * 2 / 1.2)
        c2 = (p2[0] - (p3[0] - p1[0]) * k * 2 / 1.2, p2[1] - (p3[1] - p1[1]) * k * 2 / 1.2)
        d += ' C%.1f %.1f %.1f %.1f %.1f %.1f' % (c1 + c2 + p2)
    if closed:
        d += 'Z'
    return d


def poly(pts, closed=True):
    d = 'M' + ' L'.join('%.1f %.1f' % p for p in pts)
    return d + ('Z' if closed else '')


# ---------------------------------------------------------------- canvas

class SVG:
    def __init__(self, W, H, seed=1):
        self.W, self.H = W, H
        self.defs, self.body = [], []
        self.n = 0
        self.rnd = random.Random(seed)
        self.scale_stack = [1.0]

    @property
    def s(self):
        return self.scale_stack[-1]

    def uid(self, p='g'):
        self.n += 1
        return '%s%d' % (p, self.n)

    def lin(self, stops, x1=0, y1=0, x2=0, y2=1, units='objectBoundingBox'):
        i = self.uid('lg')
        st = ''.join('<stop offset="%.3f" stop-color="%s" stop-opacity="%.2f"/>' % (o, c, a) for o, c, a in
                     [(t[0], t[1], t[2] if len(t) > 2 else 1) for t in stops])
        self.defs.append('<linearGradient id="%s" x1="%s" y1="%s" x2="%s" y2="%s" gradientUnits="%s">%s</linearGradient>'
                         % (i, x1, y1, x2, y2, units, st))
        return 'url(#%s)' % i

    def rad(self, stops, cx=0.5, cy=0.5, r=0.5, units='objectBoundingBox'):
        i = self.uid('rg')
        st = ''.join('<stop offset="%.3f" stop-color="%s" stop-opacity="%.2f"/>' % (o, c, a) for o, c, a in
                     [(t[0], t[1], t[2] if len(t) > 2 else 1) for t in stops])
        self.defs.append('<radialGradient id="%s" cx="%s" cy="%s" r="%s" gradientUnits="%s">%s</radialGradient>'
                         % (i, cx, cy, r, units, st))
        return 'url(#%s)' % i

    def clip(self, d):
        i = self.uid('cp')
        self.defs.append('<clipPath id="%s"><path d="%s"/></clipPath>' % (i, d))
        return 'url(#%s)' % i

    def raw(self, x):
        self.body.append(x)

    def _st(self, fill, stroke, sw, op, extra=''):
        sw = sw / self.s if stroke else 0
        a = 'fill="%s"' % (fill or 'none')
        if stroke:
            a += ' stroke="%s" stroke-width="%.2f" stroke-linejoin="round" stroke-linecap="round"' % (stroke, sw)
        if op != 1:
            a += ' opacity="%.2f"' % op
        return a + (' ' + extra if extra else '')

    def path(self, d, fill=None, stroke=INK, sw=2.6, op=1, extra=''):
        self.raw('<path d="%s" %s/>' % (d, self._st(fill, stroke, sw, op, extra)))

    def circle(self, x, y, r, fill=None, stroke=INK, sw=2.6, op=1):
        self.raw('<circle cx="%.1f" cy="%.1f" r="%.1f" %s/>' % (x, y, r, self._st(fill, stroke, sw, op)))

    def ellipse(self, x, y, rx, ry, fill=None, stroke=INK, sw=2.6, op=1, rot=0):
        t = ' transform="rotate(%.1f %.1f %.1f)"' % (rot, x, y) if rot else ''
        self.raw('<ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" %s%s/>' % (x, y, rx, ry, self._st(fill, stroke, sw, op), t))

    def rect(self, x, y, w, h, fill=None, stroke=INK, sw=2.6, r=0, op=1):
        self.raw('<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" rx="%.1f" %s/>' % (x, y, w, h, r, self._st(fill, stroke, sw, op)))

    def line(self, pts, stroke=INK, sw=2.6, op=1):
        self.path(poly(pts, False), None, stroke, sw, op)

    def curve(self, pts, stroke=INK, sw=2.6, op=1):
        self.path(smooth(pts), None, stroke, sw, op)

    def text(self, x, y, s, size, fill, family='Be Vietnam Pro ExtraBold', anchor='middle', stroke=None, sw=0, op=1, ls=0):
        st = ' stroke="%s" stroke-width="%.1f" paint-order="stroke" stroke-linejoin="round"' % (stroke, sw) if stroke else ''
        self.raw('<text x="%.1f" y="%.1f" font-family="%s" font-size="%.1f" fill="%s" text-anchor="%s" letter-spacing="%.1f" opacity="%.2f"%s>%s</text>'
                 % (x, y, family, size, fill, anchor, ls, op, st, s))

    def limb(self, pts, color, w, sw=2.4):
        """Outlined tube along a polyline (arm, leg, branch)."""
        d = smooth(pts) if len(pts) > 2 else poly(pts, False)
        self.raw('<path d="%s" fill="none" stroke="%s" stroke-width="%.2f" stroke-linecap="round" stroke-linejoin="round"/>' % (d, INK, w + 2 * sw / self.s))
        self.raw('<path d="%s" fill="none" stroke="%s" stroke-width="%.2f" stroke-linecap="round" stroke-linejoin="round"/>' % (d, color, w))

    def begin(self, x=0, y=0, sc=1.0, rot=0, flip=False, op=1):
        t = 'translate(%.1f %.1f)' % (x, y)
        if rot:
            t += ' rotate(%.1f)' % rot
        t += ' scale(%.4f %.4f)' % (-sc if flip else sc, sc)
        self.raw('<g transform="%s"%s>' % (t, (' opacity="%.2f"' % op) if op != 1 else ''))
        self.scale_stack.append(self.s * sc)

    def end(self):
        self.raw('</g>')
        self.scale_stack.pop()

    def begin_clip(self, url):
        self.raw('<g clip-path="%s">' % url)

    def end_clip(self):
        self.raw('</g>')

    def svg(self):
        return ('<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d"><defs>%s</defs>%s</svg>'
                % (self.W, self.H, self.W, self.H, ''.join(self.defs), ''.join(self.body)))


# ---------------------------------------------------------------- nature

def sky(c, top, bottom, y0=0, y1=None, mid=None):
    y1 = c.H if y1 is None else y1
    stops = [(0, top), (1, bottom)] if not mid else [(0, top), (0.55, mid), (1, bottom)]
    c.rect(0, y0, c.W, y1 - y0, c.lin(stops), None)


def sun(c, x, y, r, col='#ffd45c', glow='#fff3c4', rays=False):
    c.circle(x, y, r * 2.6, c.rad([(0, glow, 0.7), (0.45, glow, 0.25), (1, glow, 0)]), None)
    if rays:
        for k in range(12):
            a = k * math.pi / 6 + 0.13
            c.line([(x + math.cos(a) * r * 1.25, y + math.sin(a) * r * 1.25), (x + math.cos(a) * r * 1.65, y + math.sin(a) * r * 1.65)], '#f6b23c', 3, 0.8)
    c.circle(x, y, r, c.rad([(0, light(col, 0.5)), (0.7, col), (1, dark(col, 0.12))], 0.4, 0.4, 0.7), INK, 2.4)


def moon(c, x, y, r, col='#fff1b8'):
    c.circle(x, y, r * 2.4, c.rad([(0, '#fff8d8', 0.45), (1, '#fff8d8', 0)]), None)
    c.circle(x, y, r, c.rad([(0, '#fffbe6'), (1, col)], 0.4, 0.35, 0.75), INK, 2.2)
    for dx, dy, rr in ((-0.3, -0.2, 0.18), (0.25, 0.15, 0.13), (-0.05, 0.42, 0.1), (0.35, -0.35, 0.08)):
        c.circle(x + dx * r, y + dy * r, rr * r, dark(col, 0.12), None, op=0.7)


def blob_outline(c, circles, fill, shade=None, hi=None, sw=2.6, shade_dy=0.35, hi_d=(-0.3, -0.35)):
    """Union of circles with one outline: strokes first, fills on top. Optional shade (bottom) + highlights."""
    for x, y, r in circles:
        c.circle(x, y, r, INK, INK, sw * 2)
    for x, y, r in circles:
        c.circle(x, y, r, fill, None)
    if shade:
        for x, y, r in circles:
            c.ellipse(x, y + r * shade_dy, r * 0.82, r * 0.55, shade, None, op=0.85)
    if hi:
        for x, y, r in circles:
            c.circle(x + r * hi_d[0], y + r * hi_d[1], r * 0.42, hi, None, op=0.75)


def cloud(c, x, y, s=1.0, col='#ffffff', shade='#cfdcec'):
    R = c.rnd
    pts = [(-46, 6, 20), (-22, -10, 26), (8, -16, 30), (36, -4, 24), (56, 8, 16), (-4, 8, 22), (26, 10, 20)]
    circ = [(x + px * s, y + py * s, pr * s * R.uniform(0.92, 1.08)) for px, py, pr in pts]
    for X, Y, r in circ:
        c.circle(X, Y, r, INK, INK, 4.4)
    for X, Y, r in circ:
        c.circle(X, Y, r, col, None)
    for X, Y, r in circ:
        c.ellipse(X, Y + r * 0.5, r * 0.75, r * 0.34, shade, None, op=0.55)
    for X, Y, r in circ[1:4]:
        c.circle(X - r * 0.25, Y - r * 0.3, r * 0.35, '#ffffff', None, op=0.9)


def hill(c, pts, top, bottom, sw=2.6, y_bottom=None):
    yb = c.H + 10 if y_bottom is None else y_bottom
    d = smooth(pts) + ' L%.1f %.1f L%.1f %.1f Z' % (pts[-1][0], yb, pts[0][0], yb)
    ys = [p[1] for p in pts]
    c.path(d, c.lin([(0, top), (1, bottom)], 0, min(ys), 0, yb, 'userSpaceOnUse'), INK, sw)


def mountain(c, pts, col, snow=None, sw=2.6):
    d = poly(pts + [(pts[-1][0], c.H + 10), (pts[0][0], c.H + 10)])
    ys = [p[1] for p in pts]
    c.path(d, c.lin([(0, light(col, 0.15)), (1, dark(col, 0.25))], 0, min(ys), 0, max(ys) + 120, 'userSpaceOnUse'), INK, sw)
    # shaded faces: from each peak down-right
    for i in range(1, len(pts) - 1):
        if pts[i][1] < pts[i - 1][1] and pts[i][1] < pts[i + 1][1]:
            px, py = pts[i]
            c.path(poly([(px, py), (pts[i + 1][0], pts[i + 1][1]), (px + (pts[i + 1][0] - px) * 0.35, pts[i + 1][1] + 60)]), dark(col, 0.18), None, op=0.55)


def grass_tufts(c, x0, x1, y, n, col='#4f8f3a', h=9):
    R = c.rnd
    for _ in range(n):
        x = R.uniform(x0, x1)
        yy = y + R.uniform(-6, 6)
        for k in (-1, 0, 1):
            c.line([(x + k * 3, yy), (x + k * 5 + R.uniform(-2, 2), yy - h * R.uniform(0.7, 1.2))], col, 2)


def flower(c, x, y, col='#ff6b6b', r=5, center='#ffd45c'):
    for k in range(5):
        a = k * 2 * math.pi / 5
        c.circle(x + math.cos(a) * r, y + math.sin(a) * r, r * 0.75, col, INK, 1.4)
    c.circle(x, y, r * 0.55, center, INK, 1.2)


def tree(c, x, y, h, kind='round', leaf='#5fa344', fruit=None, flowers=None, trunk='#7a4e2e'):
    """y = ground line under the trunk, h = total height."""
    R = c.rnd
    if kind == 'bamboo':
        for k in range(5):
            bx = x + (k - 2) * h * 0.06 + R.uniform(-3, 3)
            top = y - h * R.uniform(0.75, 1.0)
            c.limb([(bx, y), (bx + R.uniform(-8, 8), top)], R.choice(['#7cab3f', '#8cbc48', '#6a9a34']), h * 0.03)
            for j in range(1, 6):
                yy = y - (y - top) * j / 6
                c.line([(bx - h * 0.018, yy), (bx + h * 0.018, yy)], INK, 1.6)
                if j > 2:
                    sgn = R.choice([-1, 1])
                    c.path('M%.1f %.1f q %.1f %.1f %.1f %.1f q %.1f %.1f %.1f %.1fZ' % (bx, yy, sgn * h * 0.08, -h * 0.03, sgn * h * 0.16, h * 0.01, -sgn * h * 0.08, h * 0.02, -sgn * h * 0.16, -h * 0.01),
                           R.choice(['#4f8f3a', '#5fa344', '#6db552']), INK, 1.6)
        return
    if kind == 'palm':
        top = (x + h * 0.12, y - h)
        c.limb([(x, y), (x + h * 0.03, y - h * 0.5), top], trunk, h * 0.055)
        for j in range(1, 8):
            p = (x + h * 0.12 * j / 8, y - h * j / 8)
            c.line([(p[0] - h * 0.03, p[1]), (p[0] + h * 0.03, p[1] + 3)], dark(trunk, 0.3), 1.6)
        for a in (-160, -125, -90, -55, -20, 15, 200):
            ar = math.radians(a)
            ex, ey = top[0] + math.cos(ar) * h * 0.38, top[1] + math.sin(ar) * h * 0.26 + h * 0.08
            mx, my = top[0] + math.cos(ar) * h * 0.22, top[1] + math.sin(ar) * h * 0.22 - h * 0.04
            c.path('M%.1f %.1f Q %.1f %.1f %.1f %.1f Q %.1f %.1f %.1f %.1fZ' % (top[0], top[1], mx, my - 10, ex, ey, mx, my + 8, top[0], top[1]),
                   R.choice(['#4f8f3a', '#5fa344']), INK, 2)
        for k in range(3):
            c.circle(top[0] - 6 + k * 6, top[1] + 8, 5, '#8a6a2e', INK, 1.6)
        return
    # trunk + branches
    tw = h * 0.07
    c.path('M%.1f %.1f C %.1f %.1f %.1f %.1f %.1f %.1f L %.1f %.1f C %.1f %.1f %.1f %.1f %.1f %.1f Z' % (
        x - tw, y, x - tw * 0.7, y - h * 0.25, x - tw * 0.4, y - h * 0.4, x - tw * 0.3, y - h * 0.55,
        x + tw * 0.3, y - h * 0.55, x + tw * 0.4, y - h * 0.4, x + tw * 0.7, y - h * 0.25, x + tw, y),
        c.lin([(0, light(trunk, 0.15)), (1, dark(trunk, 0.25))], 0, 0, 1, 0), INK, 2.4)
    c.line([(x - tw * 0.2, y - h * 0.1), (x - tw * 0.1, y - h * 0.3)], dark(trunk, 0.35), 1.6)
    c.limb([(x, y - h * 0.45), (x - h * 0.15, y - h * 0.62)], trunk, tw * 0.45)
    c.limb([(x, y - h * 0.5), (x + h * 0.16, y - h * 0.66)], trunk, tw * 0.4)
    if kind == 'banyan':
        for k in range(6):
            rx = x + (k - 2.5) * h * 0.09
            c.line([(rx, y - h * 0.45), (rx + R.uniform(-4, 4), y - h * R.uniform(0.05, 0.25))], dark(trunk, 0.2), 1.6, 0.8)
    cw = h * (0.48 if kind != 'banyan' else 0.62)
    cy = y - h * 0.7
    circ = []
    for k in range(11):
        a = k / 11 * 2 * math.pi
        rr = cw * R.uniform(0.32, 0.42)
        circ.append((x + math.cos(a) * cw * 0.62, cy + math.sin(a) * cw * 0.42, rr))
    circ.append((x, cy - cw * 0.1, cw * 0.55))
    blob_outline(c, circ, leaf, dark(leaf, 0.22), light(leaf, 0.25), 2.4)
    # leaf texture marks
    for _ in range(int(cw / 3)):
        lx, ly = x + R.uniform(-cw * 0.8, cw * 0.8), cy + R.uniform(-cw * 0.5, cw * 0.45)
        if ((lx - x) / (cw * 0.95)) ** 2 + ((ly - cy) / (cw * 0.65)) ** 2 < 1:
            c.path('M%.1f %.1f q 3 -4 6 0' % (lx, ly), None, dark(leaf, 0.35), 1.4, 0.7)
    if fruit:
        for _ in range(int(cw / 6)):
            fx, fy = x + R.uniform(-cw * 0.75, cw * 0.75), cy + R.uniform(-cw * 0.45, cw * 0.45)
            if ((fx - x) / (cw * 0.9)) ** 2 + ((fy - cy) / (cw * 0.6)) ** 2 < 1:
                c.circle(fx, fy, h * 0.022, fruit, INK, 1.6)
                c.circle(fx - 1.5, fy - 1.5, h * 0.007, '#ffffff', None, op=0.8)
    if flowers:
        for _ in range(int(cw / 2.5)):
            fx, fy = x + R.uniform(-cw * 0.85, cw * 0.85), cy + R.uniform(-cw * 0.55, cw * 0.5)
            if ((fx - x) / cw) ** 2 + ((fy - cy) / (cw * 0.7)) ** 2 < 1:
                c.circle(fx, fy, R.uniform(2.5, 4.5), R.choice(flowers), None)


def water(c, y0, y1, top='#7fd0e0', bottom='#3d9fbf', x0=0, x1=None, waves=14):
    x1 = c.W if x1 is None else x1
    c.rect(x0, y0, x1 - x0, y1 - y0, c.lin([(0, top), (1, bottom)]), None)
    R = c.rnd
    for _ in range(waves):
        wx, wy = R.uniform(x0, x1), R.uniform(y0 + 6, y1 - 4)
        w = R.uniform(14, 34)
        c.path('M%.1f %.1f q %.1f -4 %.1f 0 q %.1f 4 %.1f 0' % (wx, wy, w / 4, w / 2, w / 4, w / 2), None, '#ffffff', 2, 0.6)


def birds(c, pts, col=INK):
    for x, y, s in pts:
        c.path('M%.1f %.1f q %.1f %.1f %.1f 0 q %.1f %.1f %.1f 0' % (x - 8 * s, y, 4 * s, -5 * s, 8 * s, 4 * s, -5 * s, 8 * s), None, col, 2)


def stars(c, n, y0, y1, col='#fff6cf'):
    R = c.rnd
    for _ in range(n):
        x, y, r = R.uniform(0, c.W), R.uniform(y0, y1), R.uniform(1, 2.4)
        c.circle(x, y, r, col, None, op=R.uniform(0.5, 1))
    for _ in range(max(1, n // 12)):
        x, y = R.uniform(20, c.W - 20), R.uniform(y0, y1)
        star(c, x, y, R.uniform(6, 10), '#ffe27a')


def star(c, x, y, r, col='#ffd45c', sw=1.8):
    pts = []
    for k in range(10):
        a = -math.pi / 2 + k * math.pi / 5
        rr = r if k % 2 == 0 else r * 0.45
        pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
    c.path(poly(pts), col, INK, sw)


def kite_diamond(c, x, y, s, col='#e8453c', col2='#ffd45c', tail_to=None):
    pts = [(x, y - 30 * s), (x + 22 * s, y), (x, y + 34 * s), (x - 22 * s, y)]
    c.path(poly(pts), col, INK, 2.4)
    c.path(poly([(x, y - 30 * s), (x + 22 * s, y), (x, y)]), col2, None, op=0.9)
    c.path(poly([(x, y + 34 * s), (x - 22 * s, y), (x, y)]), col2, None, op=0.9)
    c.line([(x, y - 30 * s), (x, y + 34 * s)], INK, 1.6)
    c.line([(x - 22 * s, y), (x + 22 * s, y)], INK, 1.6)
    tail = [(x, y + 34 * s), (x - 10 * s, y + 55 * s), (x + 6 * s, y + 75 * s), (x - 6 * s, y + 98 * s)]
    c.curve(tail, INK, 1.4)
    for k, (tx, ty) in enumerate(tail[1:]):
        c.path(poly([(tx - 5 * s, ty - 4 * s), (tx + 5 * s, ty + 4 * s), (tx - 5 * s, ty + 4 * s), (tx + 5 * s, ty - 4 * s)]), col if k % 2 else col2, INK, 1.2)
    if tail_to:
        c.curve([(x, y), ((x + tail_to[0]) / 2 + 20, (y + tail_to[1]) / 2 + 30), tail_to], INK, 1.2, 0.8)


# ---------------------------------------------------------------- people

def person(c, x, y, h, *, adult=False, female=False, shirt='#ffffff', pants='#2f5fb3', skirt=False,
           hair='short', hair_col=HAIR, skin=SKIN, la=(-10, 20), ra=(10, -20), legs='stand', facing=0,
           hat=None, scarf=False, bag=None, mouth='smile', holding=None, shoes='#5a3a28', sleeve_long=False,
           belt=None, flip=False, collar=None, cheeks=True, eyes='open', shorts=False):
    """Front / three-quarter view figure in unit space (height 100, feet at 0). la/ra = (shoulder°, elbow°) from
    straight down, + = outward. legs: stand | walk | sit (thighs forward, for sitting on a bench / animal) | apart."""
    c.begin(x, y, h / 100.0, flip=flip)
    hr = 8.6 if adult else 11.5
    hy = -100 + hr + 1
    torso_top = hy + hr + 2.5
    hip = -44 if not adult else -47
    sh = 10.5 if not adult else 11.5
    skin_sh = SKIN_SH if skin == SKIN else dark(skin, 0.15)
    leg_w = 7.2 if not adult else 7.6
    arm_w = 5.6 if not adult else 6.0

    def arm(side, ang):
        s_ang, e_ang = ang
        sx, sy = side * sh * 0.92, torso_top + 4
        a1 = math.radians(s_ang) * side
        ex, ey = sx + math.sin(a1) * 15, sy + math.cos(a1) * 15
        a2 = math.radians(s_ang + e_ang) * side
        hx, hy2 = ex + math.sin(a2) * 14, ey + math.cos(a2) * 14
        c.limb([(sx, sy), (ex, ey)], shirt, arm_w + 1.2)
        c.limb([(ex, ey), (hx, hy2)], shirt if sleeve_long else skin, arm_w)
        c.circle(hx, hy2, 3.4, skin, INK, 1.8)
        return hx, hy2

    # legs
    if legs == 'sit':
        for side in (-1, 1):
            kx, ky = side * 5 + 13, hip + 2
            c.limb([(side * 5, hip), (kx, ky)], pants, leg_w + 1)
            c.limb([(kx, ky), (kx + 2, ky + 20)], skin if (skirt or shorts) else pants, leg_w - 0.5)
            c.ellipse(kx + 5, ky + 22, 6, 3.4, shoes, INK, 1.8)
    else:
        spread = {'stand': 2.5, 'walk': 8, 'apart': 9}.get(legs, 2.5)
        for side in (-1, 1):
            fx = side * (4 + spread) + (side * 3 if legs == 'walk' and side > 0 else 0)
            c.limb([(side * 4.5, hip), (fx, -5)], skin if (skirt or shorts) else pants, leg_w)
            c.ellipse(fx + side * 1.5, -2.5, 6.2, 3.5, shoes, INK, 1.8)
        if not skirt and pants and hip + 22 < -6:
            pass
    # back arm first for 3/4 view is not needed: both arms behind torso edges then torso over them
    hands = {}
    hands['l'] = arm(-1, la)
    hands['r'] = arm(1, ra)
    # torso / dress
    if skirt:
        c.path('M%.1f %.1f L%.1f %.1f L%.1f %.1f Q 0 %.1f %.1f %.1f Z' % (-sh, torso_top, sh, torso_top, sh + 9, hip + 16, hip + 19, -sh - 9, hip + 16),
               c.lin([(0, light(shirt if skirt is True else skirt, 0.1)), (1, dark(shirt if skirt is True else skirt, 0.15))]), INK, 2.2)
        if skirt is not True:
            c.path('M%.1f %.1f L%.1f %.1f L%.1f %.1f L%.1f %.1f Z' % (-sh, torso_top, sh, torso_top, sh + 1, hip - 4, -sh - 1, hip - 4), shirt, INK, 2.2)
    else:
        c.path('M%.1f %.1f Q %.1f %.1f %.1f %.1f L%.1f %.1f Q 0 %.1f %.1f %.1f Q %.1f %.1f %.1f %.1f Z' % (
            -sh, torso_top + 1, -sh - 1, (torso_top + hip) / 2, -sh + 1, hip + 1, sh - 1, hip + 1, hip + 3, -sh + 1, hip + 1,
            sh + 1, (torso_top + hip) / 2, sh, torso_top + 1), c.lin([(0, light(shirt, 0.08)), (1, dark(shirt, 0.12))], 0, 0, 1, 1), INK, 2.2)
        # shirt fold
        c.path('M%.1f %.1f q 2 6 0 12' % (sh * 0.35, torso_top + 8), None, dark(shirt, 0.25), 1.4, 0.8)
        if pants:
            ph = 13 if shorts and legs != 'sit' else 7
            c.path('M%.1f %.1f L%.1f %.1f L%.1f %.1f L 0 %.1f L%.1f %.1f Z' % (-sh + 1, hip - 1, sh - 1, hip - 1, sh + 1, hip + ph, hip + ph - 3, -sh - 1, hip + ph), pants, INK, 2.2)
    if belt:
        c.rect(-sh, hip - 4, sh * 2, 4, belt, INK, 1.6)
    if collar:
        c.path('M%.1f %.1f L 0 %.1f L%.1f %.1f' % (-5, torso_top, torso_top + 6, 5, torso_top), collar, INK, 1.6)
    if scarf:
        c.path('M -7 %.1f L 7 %.1f L 2 %.1f L 5 %.1f L 0 %.1f L -5 %.1f L -2 %.1f Z' % (torso_top - 1, torso_top - 1, torso_top + 5, torso_top + 15, torso_top + 6, torso_top + 15, torso_top + 5),
               '#e0352b', INK, 1.6)
    if bag:
        c.rect(sh - 2, torso_top + 6, 9, 13, bag, INK, 1.8, 2)
        c.line([(sh - 6, torso_top + 1), (sh + 2, torso_top + 7)], dark(bag, 0.3), 1.8)
    # neck + head
    c.rect(-2.6, hy + hr - 3, 5.2, 6, skin_sh, None)
    if hair in ('long', 'bob', 'pigtails') or female and hair == 'long':
        c.path('M%.1f %.1f Q %.1f %.1f %.1f %.1f L%.1f %.1f Q 0 %.1f %.1f %.1f Q %.1f %.1f %.1f %.1fZ' % (
            -hr - 1.5, hy - 2, -hr - 3, hy + hr * 0.8, -hr + 1, hy + hr * (1.6 if hair == 'long' else 0.95), hr - 1, hy + hr * (1.6 if hair == 'long' else 0.95),
            hy + hr * 1.7, hr - 1, hy + hr * 1.2, hr + 3, hy + hr * 0.8, hr + 1.5, hy - 2), hair_col, INK, 2)
    c.circle(-hr + 0.5, hy + 1.5, 2.6, skin, INK, 1.6)
    c.circle(hr - 0.5, hy + 1.5, 2.6, skin, INK, 1.6)
    c.ellipse(0, hy, hr, hr * 1.05, c.rad([(0, light(skin, 0.15)), (0.8, skin), (1, skin_sh)], 0.42, 0.38, 0.75), INK, 2.2)
    # hair caps
    if hair in ('short', 'bob', 'long', 'pigtails', 'bun', 'buzz', 'tuft'):
        d = 'M%.1f %.1f Q %.1f %.1f 0 %.1f Q %.1f %.1f %.1f %.1f Q %.1f %.1f %.1f %.1f Q %.1f %.1f %.1f %.1f Z' % (
            -hr - 0.8, hy + 1, -hr - 0.5, hy - hr * 1.25, hy - hr * 1.12, hr + 0.5, hy - hr * 1.25, hr + 0.8, hy + 1,
            hr * 0.4, hy - hr * 0.45, -hr * 0.05, hy - hr * 0.55, -hr * 0.5, hy - hr * 0.3, -hr - 0.8, hy + 1)
        if hair != 'buzz':
            c.path(d, c.lin([(0, light(hair_col, 0.12)), (1, hair_col)]), INK, 2)
            c.path('M%.1f %.1f q %.1f %.1f %.1f %.1f' % (-hr * 0.3, hy - hr * 0.95, hr * 0.3, -1, hr * 0.6, hr * 0.12), None, light(hair_col, 0.35), 1.6, 0.8)
        else:
            c.path(d, hair_col, None, op=0.55)
        if hair == 'tuft':
            c.path('M %.1f %.1f q 3 -8 7 -2 q -2 -6 3 -5' % (-2, hy - hr * 1.08), hair_col, INK, 1.6)
        if hair == 'bun':
            c.circle(0, hy - hr * 1.2, hr * 0.42, hair_col, INK, 2)
        if hair == 'pigtails':
            for sgn in (-1, 1):
                c.ellipse(sgn * (hr + 3), hy + hr * 0.4, 3.4, 6, hair_col, INK, 1.8)
                c.circle(sgn * (hr + 1.5), hy - 1, 2, '#e0352b', INK, 1.2)
    # face
    ex = hr * 0.36
    ey = hy + hr * 0.08 + facing * 0
    fx = facing * hr * 0.12
    if eyes == 'closed':
        for sgn in (-1, 1):
            c.path('M%.1f %.1f q 2.2 2 4.4 0' % (fx + sgn * ex - 2.2, ey), None, INK, 1.6)
    else:
        for sgn in (-1, 1):
            c.ellipse(fx + sgn * ex, ey, 1.6, 2.1, INK, None)
            c.circle(fx + sgn * ex + 0.6, ey - 0.8, 0.6, '#ffffff', None)
            c.path('M%.1f %.1f q 2 -1.6 4 0' % (fx + sgn * ex - 2, ey - hr * 0.33), None, dark(hair_col, 0) if hair_col else INK, 1.4)
    if cheeks:
        c.ellipse(fx - ex - 1.5, ey + hr * 0.32, 2.4, 1.4, '#f19a8a', None, op=0.7)
        c.ellipse(fx + ex + 1.5, ey + hr * 0.32, 2.4, 1.4, '#f19a8a', None, op=0.7)
    my = hy + hr * 0.55
    if mouth == 'smile':
        c.path('M%.1f %.1f q 2.8 2.6 5.6 0' % (fx - 2.8, my), None, INK, 1.6)
    elif mouth == 'open':
        c.path('M%.1f %.1f q 3 5 6 0 Z' % (fx - 3, my - 0.6), '#b8453c', INK, 1.4)
    elif mouth == 'o':
        c.ellipse(fx, my + 0.6, 1.8, 2.2, '#b8453c', INK, 1.3)
    elif mouth == 'flute':
        pass
    else:
        c.line([(fx - 2.2, my + 0.5), (fx + 2.2, my + 0.5)], INK, 1.4)
    if adult:
        c.path('M%.1f %.1f q 1 2.5 0 4' % (fx + 0.3, hy + 0.5), None, dark(skin, 0.3), 1.2, 0.8)
    # hats
    if hat == 'nonla':
        c.path('M%.1f %.1f L 0 %.1f L%.1f %.1f Q 0 %.1f %.1f %.1f Z' % (-hr * 1.9, hy - hr * 0.35, hy - hr * 2.0, hr * 1.9, hy - hr * 0.35, hy - hr * 0.1, -hr * 1.9, hy - hr * 0.35),
               c.lin([(0, '#f3dc9a'), (1, '#d1a95a')], 0, 0, 1, 1), INK, 2)
        for k in (-0.9, -0.4, 0.1, 0.6):
            c.line([(0, hy - hr * 2.0), (hr * 1.9 * k, hy - hr * 0.38 + abs(k) * 1)], dark('#d1a95a', 0.25), 1.1, 0.7)
    elif hat == 'coi':
        c.path('M%.1f %.1f Q %.1f %.1f 0 %.1f Q %.1f %.1f %.1f %.1f Z' % (-hr * 1.25, hy - hr * 0.3, -hr * 1.2, hy - hr * 1.65, hy - hr * 1.7, hr * 1.2, hy - hr * 1.65, hr * 1.25, hy - hr * 0.3),
               c.lin([(0, '#8fa65a'), (1, '#5f7536')]), INK, 2)
        c.ellipse(0, hy - hr * 0.3, hr * 1.45, hr * 0.28, '#6f8a42', INK, 2)
        star(c, 0, hy - hr * 0.95, hr * 0.28, '#e8453c', 1)
        c.circle(0, hy - hr * 0.95, hr * 0.1, '#ffd45c', None)
    elif hat == 'cap':
        c.path('M%.1f %.1f Q 0 %.1f %.1f %.1f Z' % (-hr, hy - hr * 0.45, hy - hr * 1.5, hr, hy - hr * 0.45), '#e8453c', INK, 2)
        c.path('M%.1f %.1f q %.1f -2 %.1f 2 l -1 2 q -6 -2 -12 0 Z' % (hr * 0.2, hy - hr * 0.45, hr * 0.8, hr * 1.4), dark('#e8453c', 0.15), INK, 1.6)
    elif hat == 'khanran':
        c.path('M%.1f %.1f Q 0 %.1f %.1f %.1f L%.1f %.1f Q 0 %.1f %.1f %.1f Z' % (-hr - 1, hy - hr * 0.3, hy - hr * 1.3, hr + 1, hy - hr * 0.3, hr, hy - hr * 0.6, hy - hr * 1.0, -hr, hy - hr * 0.6), '#c23b2e', INK, 1.8)
    c.end()
    sc = h / 100.0
    return {k: (x + (-v[0] if flip else v[0]) * sc, y + v[1] * sc) for k, v in hands.items()}


# ---------------------------------------------------------------- animals

def buffalo(c, x, y, s=1.0, flip=False, col='#4b4f5a'):
    """Water buffalo, side view, facing right; (x, y) = ground under the middle of the body."""
    c.begin(x, y, s, flip=flip)
    body = c.lin([(0, light(col, 0.18)), (0.6, col), (1, dark(col, 0.25))])
    legc = dark(col, 0.05)
    for lx, ph in ((-52, 0), (-34, 6), (30, -4), (48, 4)):
        back = lx in (-34, 48)
        cc = dark(legc, 0.18) if back else legc
        c.path('M%.1f -48 L%.1f -48 L%.1f -8 L%.1f -8 Z' % (lx - 8, lx + 8, lx + 6 + ph * 0.3, lx - 6 + ph * 0.3), cc, INK, 2.4)
        c.path('M%.1f -9 l 13 0 l 1 9 l -15 0 Z' % (lx - 7 + ph * 0.3), '#2b2a2c', INK, 2)
    # tail
    c.curve([(-68, -78), (-80, -60), (-82, -36)], INK, 3)
    c.path('M -86 -40 q 4 10 8 0 q -4 -4 -8 0Z', '#2b2a2c', INK, 1.6)
    # body
    c.path('M -70 -80 C -72 -100 -40 -108 0 -104 C 40 -108 62 -96 66 -82 C 72 -60 60 -42 40 -40 L -40 -40 C -62 -42 -72 -56 -70 -80 Z', body, INK, 2.6)
    c.path('M -40 -46 C -10 -40 20 -40 44 -46', None, dark(col, 0.3), 1.6, 0.8)
    c.path('M -20 -96 q 20 -6 40 0', None, light(col, 0.3), 1.6, 0.7)
    # head
    c.path('M 56 -90 C 70 -100 92 -96 98 -82 C 104 -68 102 -54 92 -50 C 82 -46 72 -52 66 -62 C 58 -70 52 -82 56 -90 Z', body, INK, 2.6)
    c.ellipse(95, -56, 9, 7, dark(col, 0.25), INK, 2)
    c.circle(98, -58, 1.6, INK, None)
    c.circle(92, -57, 1.6, INK, None)
    c.ellipse(80, -80, 4, 4.6, '#ffffff', INK, 1.6)
    c.circle(81, -79.5, 2.4, INK, None)
    c.circle(81.8, -80.6, 0.8, '#ffffff', None)
    # ear + horn
    c.path('M 66 -88 q -14 -4 -18 4 q 10 4 18 0 Z', dark(col, 0.1), INK, 2)
    c.path('M 70 -96 C 52 -112 40 -116 30 -106 C 44 -110 56 -104 66 -92 Z', c.lin([(0, '#efe2c8'), (1, '#b9a07a')]), INK, 2.2)
    c.path('M 84 -97 C 92 -116 108 -122 118 -112 C 106 -112 96 -106 90 -94 Z', c.lin([(0, '#efe2c8'), (1, '#b9a07a')]), INK, 2.2)
    c.end()


def chicken(c, x, y, s=1.0, rooster=False, flip=False, col='#f4f1e8'):
    c.begin(x, y, s, flip=flip)
    for lx in (-4, 5):
        c.line([(lx, -14), (lx, -2), (lx + 4, 0)], '#e0a030', 2.4)
    if rooster:
        for k, tc in enumerate(['#2b5c3c', '#3c7a4e', '#c0392b']):
            c.path('M -14 -26 C %d -48 %d -50 %d -44 C %d -40 -16 -30 -14 -20 Z' % (-30 - k * 4, -40 - k * 4, -34 - k * 6, -26 - k * 4), tc, INK, 1.8)
    c.path('M -18 -22 C -22 -36 -4 -40 8 -34 C 14 -42 22 -40 22 -32 C 24 -24 16 -14 2 -12 C -10 -10 -16 -14 -18 -22 Z', c.lin([(0, light(col, 0.1)), (1, dark(col, 0.12))]), INK, 2.2)
    c.path('M -8 -26 q 8 6 14 -2', None, dark(col, 0.3), 1.6)
    c.path('M 18 -42 q 2 -6 5 -2 q 2 -5 4 0 q 3 -2 2 4 Z', '#e8453c', INK, 1.4)
    c.path('M 24 -34 l 7 2 l -7 3 Z', '#f0a020', INK, 1.4)
    c.path('M 22 -29 q 3 5 -1 7 q -3 -3 1 -7Z', '#e8453c', INK, 1.2)
    c.circle(19, -35.5, 1.4, INK, None)
    c.end()


def dog(c, x, y, s=1.0, flip=False, col='#d9a066'):
    c.begin(x, y, s, flip=flip)
    for lx in (-14, -6, 10, 17):
        c.limb([(lx, -14), (lx, -2)], dark(col, 0.05 if lx in (-14, 10) else 0.2), 5)
    c.curve([(-20, -20), (-30, -30), (-28, -38)], INK, 4.4)
    c.curve([(-20, -20), (-30, -30), (-28, -38)], col, 2.6)
    c.path('M -22 -16 C -24 -28 -8 -30 8 -28 C 18 -28 24 -22 22 -14 C 20 -8 -18 -8 -22 -16 Z', c.lin([(0, light(col, 0.12)), (1, dark(col, 0.12))]), INK, 2.2)
    c.path('M 14 -26 C 12 -38 22 -44 30 -40 C 38 -36 40 -28 34 -24 C 28 -20 18 -20 14 -26 Z', col, INK, 2.2)
    c.path('M 22 -40 q -8 -4 -8 6 q 4 2 8 -6Z', dark(col, 0.25), INK, 1.6)
    c.circle(38, -29, 2.4, INK, None)
    c.circle(28, -33, 1.6, INK, None)
    c.path('M 31 -24 q 3 2 6 0', None, INK, 1.2)
    c.end()


def cat(c, x, y, s=1.0, flip=False, col='#f0a24a'):
    c.begin(x, y, s, flip=flip)
    c.curve([(-18, -8), (-30, -14), (-30, -28)], INK, 5)
    c.curve([(-18, -8), (-30, -14), (-30, -28)], col, 3)
    c.path('M -20 -4 C -22 -20 -6 -24 8 -20 C 16 -18 18 -8 14 -2 C 4 2 -16 2 -20 -4 Z', c.lin([(0, light(col, 0.1)), (1, dark(col, 0.15))]), INK, 2.2)
    for k in (-8, 0, 8):
        c.line([(k - 2, -18), (k, -12)], dark(col, 0.35), 1.6)
    c.circle(12, -24, 10, col, INK, 2.2)
    c.path('M 4 -30 l 2 -10 l 6 7 Z', col, INK, 1.8)
    c.path('M 14 -33 l 6 -8 l 2 10 Z', col, INK, 1.8)
    c.circle(9, -25, 1.4, INK, None)
    c.circle(16, -25, 1.4, INK, None)
    c.path('M 11 -21 q 1.5 1.5 3 0', None, INK, 1.2)
    c.end()


# ---------------------------------------------------------------- buildings

def vn_roof_house(c, x, y, w, h, wall='#f2e4c4', roof='#c0533a', door='#7a4e2e', windows=2, porch=True):
    """Traditional tiled-roof house, (x, y) = bottom-left of the wall."""
    rh = h * 0.55
    c.rect(x, y - h, w, h, c.lin([(0, light(wall, 0.05)), (1, dark(wall, 0.12))]), INK, 2.4)
    # roof with curved ends
    c.path('M %.1f %.1f Q %.1f %.1f %.1f %.1f L %.1f %.1f Q %.1f %.1f %.1f %.1f Z' % (
        x - w * 0.12, y - h + 2, x + w * 0.1, y - h - rh * 0.95, x + w * 0.25, y - h - rh, x + w * 0.75, y - h - rh,
        x + w * 0.9, y - h - rh * 0.95, x + w * 1.12, y - h + 2), c.lin([(0, light(roof, 0.1)), (1, dark(roof, 0.2))]), INK, 2.6)
    for k in range(1, 9):
        xx = x - w * 0.06 + (w * 1.12) * k / 9
        c.line([(xx, y - h - rh * 0.92 + abs(k - 4.5) * 0.4), (xx + (k - 4.5) * 2, y - h + 1)], dark(roof, 0.3), 1.4, 0.7)
    for k in range(1, 4):
        yy = y - h - rh * (1 - k / 4)
        c.line([(x - w * 0.04 + k * 3, yy), (x + w * 1.04 - k * 3, yy)], dark(roof, 0.25), 1.4, 0.6)
    c.path('M %.1f %.1f q -8 -6 -4 -14' % (x - w * 0.12, y - h + 2), None, INK, 2.4)
    c.path('M %.1f %.1f q 8 -6 4 -14' % (x + w * 1.12, y - h + 2), None, INK, 2.4)
    # door + windows
    dw = w * 0.2
    c.rect(x + w / 2 - dw / 2, y - h * 0.62, dw, h * 0.62, c.lin([(0, light(door, 0.1)), (1, dark(door, 0.2))]), INK, 2.2)
    c.line([(x + w / 2, y - h * 0.62), (x + w / 2, y)], INK, 1.6)
    for k in range(windows):
        side = -1 if k % 2 == 0 else 1
        wx = x + w / 2 + side * w * 0.3 - w * 0.08
        c.rect(wx, y - h * 0.68, w * 0.16, h * 0.3, '#5a3a28', INK, 2)
        for j in range(1, 4):
            c.line([(wx + w * 0.16 * j / 4, y - h * 0.68), (wx + w * 0.16 * j / 4, y - h * 0.38)], '#d9b98a', 1.6)
    if porch:
        for px in (x + w * 0.02, x + w * 0.98):
            c.rect(px - 3, y - h, 6, h, '#8a5a34', INK, 1.8)
