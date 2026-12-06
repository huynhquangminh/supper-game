"""Generate ColorFind (game-02) catalog art: icon (256, transparent) and cover (3:2).
Needs rsvg-convert and the "Noto Serif CJK JP" font (Bold).
Output: app/assets/resources/catalog/game-02/{icon,cover}.png (+ preview of the crops here).
Cover rule (CLAUDE.md): main content inside the centre 2/3 width x 3/4 height (S5 crops a square, M4 crops 2:1).
"""
import math, os, random, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../app/assets/resources/catalog/game-02')
os.makedirs(OUT, exist_ok=True)
random.seed(5)

INK, WASHI, SHU, GOLD = '#1B1B1B', '#F3EEE3', '#C8372D', '#D4A83A'
SLICES = ['#F8B500', '#B7282E', '#00A3AF', '#68BE8D', '#BBA1CB']
FONT = "font-family=\"'Noto Serif CJK JP', serif\" font-weight=\"bold\""


def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'


def render(name, content, w, h):
    p = os.path.join(HERE, name + '.svg')
    with open(p, 'w', encoding='utf-8') as f:
        f.write(content)
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), p, '-o', os.path.join(OUT, name + '.png')], check=True)


def pizza(stroke=6.0):
    """The game icon in a 220x236 box (same drawing as the canvas artboard 'Icon game')."""
    c, r = 110, 96
    body = ''
    for i in range(5):
        a0, a1 = math.radians(-90 + 72 * i), math.radians(-90 + 72 * (i + 1))
        x0, y0 = c + r * math.cos(a0), c + r * math.sin(a0)
        x1, y1 = c + r * math.cos(a1), c + r * math.sin(a1)
        off = 9 if i == 2 else 0
        body += (f'<path d="M{c} {c} L{x0:.2f} {y0:.2f} A{r} {r} 0 0 1 {x1:.2f} {y1:.2f} Z" fill="{SLICES[i]}" '
                 f'stroke="{INK}" stroke-width="{stroke}" stroke-linejoin="round" transform="translate(0 {off})"/>')
    crack = '110,124 101,143 116,156 103,175 113,192 107,205'
    body += (f'<g transform="translate(0 9)" fill="none" stroke-linecap="round" stroke-linejoin="round">'
             f'<polyline points="{crack}" stroke="{INK}" stroke-width="{stroke + 2}"/>'
             f'<polyline points="116,156 136,168" stroke="{INK}" stroke-width="{stroke + 1}"/>'
             f'<polyline points="{crack}" stroke="{GOLD}" stroke-width="{stroke - 2}"/>'
             f'<polyline points="116,156 136,168" stroke="{GOLD}" stroke-width="{stroke - 3}"/></g>')
    return body


def dot(x, y, r, fill):
    return (f'<circle cx="{x}" cy="{y + 4}" r="{r + 1.5}" fill="{INK}" opacity="0.08"/>'
            f'<circle cx="{x}" cy="{y + 3}" r="{r}" fill="{INK}" opacity="0.10"/>'
            f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}"/>'
            f'<circle cx="{x}" cy="{y}" r="{r - 1.2}" fill="none" stroke="{INK}" stroke-opacity="0.32" stroke-width="2.6"/>')


def burst(x, y, base_cols):
    out = ''
    for i in range(26):
        a = random.uniform(0, 2 * math.pi); d = random.uniform(30, 95); s = random.uniform(3, 8)
        out += f'<circle cx="{x + math.cos(a) * d:.1f}" cy="{y + math.sin(a) * d * 0.9:.1f}" r="{s:.1f}" fill="{random.choice(base_cols)}" opacity="{random.uniform(0.6, 1):.2f}"/>'
    for i in range(8):
        a = random.uniform(0, 2 * math.pi); d = random.uniform(36, 80)
        out += (f'<rect x="{x + math.cos(a) * d - 7:.1f}" y="{y + math.sin(a) * d - 2:.1f}" width="14" height="4" rx="2" '
                f'fill="{INK}" opacity="0.45" transform="rotate({random.uniform(0, 180):.0f} {x + math.cos(a) * d:.1f} {y + math.sin(a) * d:.1f})"/>')
    return out


# ---------------------------------------------------------------- icon 256x256, transparent
icon = f'<g transform="translate(18 10) scale(1.0)">{pizza(6)}</g>'
render('icon', svg(256, 256, icon), 256, 256)

# ---------------------------------------------------------------- cover 900x600 (rendered 1350x900)
W, H = 900, 600
b = f'<rect width="{W}" height="{H}" fill="#F8B500"/>'
# near-yellow dots around the title (one of them is exactly the background)
for x, y, r, c in [(205, 145, 54, '#EFB21A'), (395, 108, 42, '#F6BC2C'), (712, 150, 58, '#FFAA00'),
                   (172, 470, 50, '#F2B70E'), (512, 482, 46, '#F8B500'), (735, 458, 54, '#E9AE05'),
                   (70, 300, 42, '#FBAE0A'), (835, 300, 46, '#F5BA1F'), (330, 545, 34, '#F8C21E')]:
    b += dot(x, y, r, c)
b += burst(575, 128, ['#FFCB3D', '#D99E00', '#FFD25A', '#E0A300'])
# title card
cx, cy, cw, ch = 450, 300, 520, 160
b += f'<rect x="{cx - cw / 2}" y="{cy - ch / 2 + 8}" width="{cw}" height="{ch}" rx="14" fill="{INK}"/>'
b += f'<rect x="{cx - cw / 2}" y="{cy - ch / 2}" width="{cw}" height="{ch}" rx="14" fill="{WASHI}" stroke="{INK}" stroke-width="5"/>'
b += f'<g transform="translate({cx - cw / 2 + 26} {cy - 60}) scale(0.5)">{pizza(8)}</g>'
b += f'<text x="{cx - cw / 2 + 160}" y="{cy + 16}" font-size="66" fill="{INK}" {FONT}>ColorFind</text>'
b += f'<text x="{cx - cw / 2 + 163}" y="{cy + 54}" font-size="22" fill="{SHU}" letter-spacing="8" {FONT}>色探し</text>'
# red seal on the card corner
sx, sy = cx + cw / 2 - 40, cy - ch / 2 + 6
b += (f'<g transform="rotate(-8 {sx} {sy})"><rect x="{sx - 30}" y="{sy - 30}" width="60" height="60" rx="6" fill="{SHU}" stroke="{INK}" stroke-width="3"/>'
      f'<text x="{sx}" y="{sy + 13}" font-size="36" fill="{WASHI}" text-anchor="middle" {FONT}>色</text></g>')
render('cover', svg(W, H, b), 1350, 900)

# ---------------------------------------------------------------- preview: full / S5 square / M4 2:1 crops
pv = (f'<rect width="1560" height="520" fill="#ddd"/>'
      f'<image href="cover.svg" x="20" y="20" width="720" height="480"/>'
      f'<svg x="760" y="20" width="480" height="480" viewBox="150 0 600 600"><image href="cover.svg" width="900" height="600"/></svg>'
      f'<svg x="1260" y="140" width="280" height="140" viewBox="0 75 900 450"><image href="cover.svg" width="900" height="600"/></svg>')
render('cover_crops', svg(1560, 520, pv), 1560, 520)
print('ok', OUT)
