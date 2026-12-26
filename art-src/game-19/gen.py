"""Generate Xạ Thủ (game-19) catalog art: icon (256, transparent) and cover (3:2, 1350x900).
sprites.json = the game's own drawings (scripts/Art.ts) exported as SVG by export-sprites.js.
Needs rsvg-convert and the Unbounded ExtraBold font installed (copy: app/assets/games/game-19/fonts, SIL OFL).
Output: app/assets/resources/catalog/game-19/{icon,cover}.png (+ icon.svg / cover.svg next to this script).
Cover rule (CLAUDE.md): main content inside the centre 2/3 width x 3/4 height (S5 crops a square, M4 crops 2:1).
"""
import json, math, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../app/assets/resources/catalog/game-19')
os.makedirs(OUT, exist_ok=True)
SP = json.load(open(os.path.join(HERE, 'sprites.json')))
INK, GOLD = '#14101F', '#FFD23F'
mix = lambda a, b, t: '#%02x%02x%02x' % tuple(round(int(a[i:i + 2], 16) + (int(b[i:i + 2], 16) - int(a[i:i + 2], 16)) * t) for i in (1, 3, 5))


def render(name, w, h, body):
    p = os.path.join(HERE, name + '.svg')
    with open(p, 'w', encoding='utf-8') as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>')
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), p, '-o', os.path.join(OUT, name + '.png')], check=True)


def man(k, x, y, s, flip=False):
    return f'<g transform="translate({x},{y}) scale({-s if flip else s},{s})">{SP[k]}</g>'


def stairs(x0, y0, sw, sh, n, c, edge, bottom, land=0, tail=0):
    """Steps going up to the right from (x0, y0)."""
    o, pts = [], [(x0 - land, x0, y0)] + [(x0 + i * sw, x0 + (i + 1) * sw + (tail if i == n - 1 else 0), y0 - (i + 1) * sh) for i in range(n)]
    d = ''.join(f'M{a} {y}H{b}V{bottom}H{a}Z' for a, b, y in pts)
    o.append(f'<path d="{d}" fill="{c}"/>')
    o.append(''.join(f'<rect x="{a}" y="{y}" width="{b - a}" height="{edge}" fill="#fff" fill-opacity="0.28"/>' for a, b, y in pts))
    return ''.join(o)


def dial(x, y, r, a0, a1, a, w, d=1):
    """Marks + sweep + ray of the aim, angles in degrees."""
    P = lambda q, z: f'{x + d * math.cos(math.radians(q)) * z:.1f} {y - math.sin(math.radians(q)) * z:.1f}'
    o = [f'<path d="M{x} {y}L{P(a, r * 0.93)}L{P(a - 7, r * 0.94)}L{P(a - 14, r * 0.94)}L{P(a - 24, r * 0.93)}Z" fill="{GOLD}" fill-opacity="0.22"/>']
    for i in range(25):
        q = a0 + (a1 - a0) * i / 24; h = 0.045 if i % 2 == 0 else 0.022
        c = GOLD if q <= a else '#FF4D5E' if i > 20 else '#fff'
        o.append(f'<path d="M{P(q, r * (1 - h))}L{P(q, r * (1 + h))}" stroke="{c}" stroke-opacity="{1 if c != "#fff" else 0.6}" stroke-width="{w}" stroke-linecap="round"/>')
    o.append(f'<path d="M{x} {y}L{P(a, r * 0.92)}" stroke="{GOLD}" stroke-width="{w * 0.9}" stroke-linecap="round"/>')
    return ''.join(o)


def icon():
    sky, near = '#ff8a5c', '#3b1e54'
    o = ['<defs><clipPath id="f"><rect x="17" y="17" width="222" height="222" rx="50"/></clipPath></defs>'
         f'<rect x="6" y="6" width="244" height="244" rx="60" fill="{INK}"/><rect x="11" y="11" width="234" height="234" rx="55" fill="{GOLD}"/><g clip-path="url(#f)">'
         f'<rect width="256" height="256" fill="{sky}"/>']
    # far flight, climbing to the left
    o.append(f'<g transform="translate(256,0) scale(-1,1)">{stairs(74, 92, 40, 26, 4, mix(near, sky, 0.42), 6, 256, 90, 60)}</g>')
    o.append(stairs(120, 212, 36, 33, 3, near, 6, 256, 120, 60))
    ax, ay, a = 80, 160, math.radians(32)
    o.append(f'<path d="M{ax} {ay}L{ax + math.cos(a) * 108:.1f} {ay - math.sin(a) * 108:.1f}" stroke="{GOLD}" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 13"/>')
    o.append(man('foeBare', 201, 113, 1.32, True))
    o.append(man('playerIcon', 66, 214, 2.35))
    o.append('</g>')
    render('icon', 256, 256, ''.join(o))


def cover():
    W, H = 1350, 900
    # three worlds side by side: modern, ancient, Japan
    worlds = [(0, 485, '#ff8a5c', '#3b1e54', 'playerCoi'), (485, 865, '#b2d054', '#144238', 'non'), (865, 1350, '#ffa0b2', '#521a42', 'ninja')]
    o = [f'<defs><clipPath id="all"><rect width="{W}" height="{H}"/></clipPath>']
    for i, (a, b, *_r) in enumerate(worlds):
        l, r = (a - 60 if i == 0 else a + 40), (b + 60 if i == 2 else b + 40)
        o.append(f'<clipPath id="w{i}"><path d="M{l} 0H{r}L{r - (0 if i == 2 else 80)} {H}H{l - (0 if i == 0 else 80)}Z"/></clipPath>')
    o.append('</defs>')
    for i, (a, b, sky, near, who) in enumerate(worlds):
        cx = (315, 660, 1000)[i]
        o.append(f'<g clip-path="url(#w{i})"><rect width="{W}" height="{H}" fill="{sky}"/>')
        mid, x0 = mix(near, sky, 0.5), a - 120
        o.append(f'<path d="M{x0} 330H{W}V{H}H{x0}Z" fill="{mix(near, sky, 0.74)}"/>')
        o.append(f'<g transform="translate({2 * cx + 40},0) scale(-1,1)">{stairs(cx - 60, 560, 74, 52, 5, mid, 9, H, 400, 400)}</g>')
        # pattern of the world
        if i == 0:
            for r in range(9):
                for c in range(9):
                    lit = (r * 13 + c * 29) % 11 < 3
                    o.append(f'<rect x="{-10 + c * 64}" y="{350 + r * 66}" width="28" height="36" fill="{"#FFDC78" if lit else "#0C081C"}" fill-opacity="{0.45 if lit else 0.14}"/>')
        elif i == 1:
            for r in range(15):
                o.append(f'<rect x="340" y="{340 + r * 40}" width="620" height="4" fill="#0C081C" fill-opacity="0.15"/>')
                o += [f'<rect x="{360 + c * 80 + (r % 2) * 40}" y="{344 + r * 40}" width="4" height="36" fill="#0C081C" fill-opacity="0.15"/>' for c in range(8)]
        else:
            for r in range(14):
                o += [f'<path d="M{800 + c * 88 + (r % 2) * 44 - q} {380 + r * 42}a{q} {q} 0 0 1 {2 * q} 0" fill="none" stroke="#fff" stroke-opacity="0.15" stroke-width="4"/>' for c in range(8) for q in (42, 26)]
        o.append(stairs(cx + 78, 730, 60, 46, 4, near, 9, H, 700, 400))
        o.append(dial(cx + 28, 730 - 21 * 4, 205, 0, 66, (21, 17, 17)[i], 6))
        o.append(man(who, cx - 6, 730, 4))
        o.append('</g>')
    for i in (0, 1):
        x = worlds[i][1] + 40
        o.append(f'<path d="M{x} 0L{x - 80} {H}" stroke="#fff" stroke-width="12"/>')
    for k in range(14):
        x, y = 930 + (k * 97) % 420, 40 + (k * 173) % 640
        o.append(f'<path transform="translate({x},{y}) rotate({k * 47})" d="M-13 0Q0 -15 15 0Q0 13 -13 0Z" fill="#FFE3EB" fill-opacity="0.9"/>')
    t = f'x="{W / 2}" text-anchor="middle" font-family="Unbounded ExtraBold, Unbounded" font-weight="800" font-size="142"'
    o.append(f'<text {t} y="300" fill="{INK}" stroke="{INK}" stroke-width="34" stroke-linejoin="round">XẠ THỦ</text>')
    o.append(f'<text {t} y="288" fill="{INK}" stroke="{INK}" stroke-width="34" stroke-linejoin="round">XẠ THỦ</text><text {t} y="288" fill="{GOLD}">XẠ THỦ</text>')
    render('cover', W, H, ''.join(o))


icon(); cover()
print('ok', OUT)
