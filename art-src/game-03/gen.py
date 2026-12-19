"""Generate Ball Jump (game-03) catalog art: icon (256, transparent) and cover (3:2, 1350x900).
Needs rsvg-convert and the Poppins Bold font (cover title).
Output: app/assets/resources/catalog/game-03/{icon,cover}.png
Cover rule (CLAUDE.md): main content inside the centre 2/3 width x 3/4 height (S5 crops a square, M4 crops 2:1).
Same look as the approved design canvas (artboard 14 "Icon, ảnh bìa, màu chính").
"""
import math, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../app/assets/resources/catalog/game-03')
os.makedirs(OUT, exist_ok=True)

BG, FIELD, WHITE = '#15172B', '#1E2140', '#FFFFFF'
R, Y, B, T, P = '#F0384B', '#FFD23F', '#3D7BFF', '#22C9B5', '#B26BFF'


def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'


def render(name, content, w, h):
    p = os.path.join(HERE, name + '.svg')
    with open(p, 'w', encoding='utf-8') as f:
        f.write(content)
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), p, '-o', os.path.join(OUT, name + '.png')], check=True)


def ball(cx, cy, r, fill, ring):
    return (f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}"/>'
            f'<circle cx="{cx + r * 0.16}" cy="{cy + r * 0.2}" r="{r * 0.72}" fill="#000" opacity="0.18"/>'
            f'<circle cx="{cx - r * 0.1}" cy="{cy - r * 0.1}" r="{r * 0.7}" fill="{fill}"/>'
            f'<circle cx="{cx}" cy="{cy}" r="{r - ring / 2}" fill="none" stroke="{WHITE}" stroke-width="{ring}"/>')


def dots(points, r, start_op=0.25, end_op=0.8):
    out = ''
    n = len(points)
    for i, (x, y) in enumerate(points):
        op = start_op + (end_op - start_op) * i / max(1, n - 1)
        out += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{WHITE}" opacity="{op:.2f}"/>'
    return out


def arc(ax, ay, cx, cy, bx, by, n):
    pts = []
    for i in range(1, n):
        t = i / n; u = 1 - t
        pts.append((u * u * ax + 2 * u * t * cx + t * t * bx, u * u * ay + 2 * u * t * cy + t * t * by))
    return pts


# ---------------------------------------------------------------- icon 256 (transparent corners)
s = 256
icon = (f'<defs><clipPath id="c"><rect x="0" y="0" width="{s}" height="{s}" rx="56"/></clipPath></defs>'
        f'<g clip-path="url(#c)"><rect width="{s}" height="{s}" fill="{FIELD}"/>'
        f'<rect x="0" y="0" width="22" height="118" fill="{R}"/><rect x="0" y="124" width="22" height="132" fill="{Y}"/>'
        f'<rect x="{s - 22}" y="0" width="22" height="150" fill="{B}"/><rect x="{s - 22}" y="156" width="22" height="100" fill="{T}"/>'
        f'<rect x="28" y="{s - 22}" width="128" height="22" fill="{P}"/><rect x="162" y="{s - 22}" width="94" height="22" fill="{B}"/>'
        + dots(arc(52, 196, 80, 120, 112, 128, 4), 6, 0.3, 0.7)
        + ball(140, 112, 50, B, 10) + '</g>')
render('icon', svg(s, s, icon), s, s)

# ---------------------------------------------------------------- cover 1350x900
W, H = 1350, 900
E = 34  # bar thickness
def bars_v(x, spec):
    out, y = '', 0
    tot = sum(w for _, w in spec)
    for col, w in spec:
        h = (H - 12 * (len(spec) - 1)) * w / tot
        out += f'<rect x="{x}" y="{y:.1f}" width="{E}" height="{h:.1f}" rx="10" fill="{col}"/>'
        y += h + 12
    return out
def bars_h(y, spec):
    out, x = '', E + 12
    avail = W - 2 * (E + 12) - 12 * (len(spec) - 1)
    tot = sum(w for _, w in spec)
    for col, w in spec:
        wd = avail * w / tot
        out += f'<rect x="{x:.1f}" y="{y}" width="{wd:.1f}" height="{E}" rx="10" fill="{col}"/>'
        x += wd + 12
    return out

title = "font-family=\"'Rounded Mplus 1c', 'M PLUS Rounded 1c', sans-serif\" font-weight=\"bold\""  # Poppins has no Ổ (name changed 2026-12-15)
cover = (f'<rect width="{W}" height="{H}" fill="{BG}"/>'
         f'<rect x="{E}" y="{E}" width="{W - 2 * E}" height="{H - 2 * E}" fill="{FIELD}"/>'
         + bars_v(0, [(P, 1.1), (R, 1.3), (T, 0.9)])
         + bars_v(W - E, [(Y, 0.8), (B, 1.5), (R, 1)])
         + bars_h(0, [(T, 1), (Y, 1.2), (P, 0.9)])
         + bars_h(H - E, [(B, 1.3), (Y, 0.7), (R, 1)])
         # score disc + trajectory + ball, kept inside the centre 2/3 x 3/4
         + f'<circle cx="675" cy="470" r="170" fill="#23264A"/>'
         + dots(arc(330, 640, 470, 380, 640, 470, 9), 9)
         + dots(arc(700, 440, 860, 330, 990, 360, 7), 9, 0.8, 0.3)
         + ball(675, 455, 62, B, 12)
         + f'<text x="675" y="268" text-anchor="middle" {title} font-size="104" fill="{WHITE}" letter-spacing="2">BÓNG ĐỔI MÀU</text>'
         )
render('cover', svg(W, H, cover), W, H)
print('ok', OUT)
