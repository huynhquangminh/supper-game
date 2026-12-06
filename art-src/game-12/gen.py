"""Generate Làm Toán (game-12) catalog art: icon (256, transparent) and cover (3:2, 1350x900).
Same look as the approved design canvas https://claude.ai/artifact/F1xNUjXvbzejckS6TVFGmx
(exercise-book paper, ballpoint-blue numbers, red-pen operators, highlighter, hand-drawn round tiles).
Needs rsvg-convert and the Sriracha + Patrick Hand fonts installed
(copies: app/assets/games/game-12/fonts/Sriracha-Regular.ttf, PatrickHand-Regular.ttf).
Output: app/assets/resources/catalog/game-12/{icon,cover}.png (+ icon.svg / cover.svg next to this script).
Cover rule (CLAUDE.md): main content inside the centre 2/3 width x 3/4 height (S5 crops a square, M4 crops 2:1).
"""
import math, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../app/assets/resources/catalog/game-12')
os.makedirs(OUT, exist_ok=True)

PAPER, RULE, GRID, MARGIN = '#FBF8EF', '#B9CBE8', '#DCE5F3', '#E57373'
INK, RED, HI, GREEN, GREENBG, TEXT = '#1F3A93', '#D7263D', '#FFE45C', '#2E9E5B', '#BFE8CC', '#3A3A3A'
SR = "font-family=\"Sriracha\""


def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'


def render(name, content, w, h):
    p = os.path.join(HERE, name + '.svg')
    with open(p, 'w', encoding='utf-8') as f:
        f.write(content)
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), p, '-o', os.path.join(OUT, name + '.png')], check=True)


def paper(x, y, w, h, margin_x=None, grid=8, rule=32):
    s = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{PAPER}"/>'
    s += f'<g stroke="{GRID}" stroke-width="1">'
    gx = x
    while gx <= x + w:
        s += f'<line x1="{gx}" y1="{y}" x2="{gx}" y2="{y + h}"/>'; gx += grid
    gy = y
    while gy <= y + h:
        s += f'<line x1="{x}" y1="{gy}" x2="{x + w}" y2="{gy}"/>'; gy += grid
    s += f'</g><g stroke="{RULE}" stroke-width="1.6">'
    gy = y
    while gy <= y + h:
        s += f'<line x1="{x}" y1="{gy}" x2="{x + w}" y2="{gy}"/>'; gy += rule
    s += '</g>'
    if margin_x is not None:
        s += f'<line x1="{margin_x}" y1="{y}" x2="{margin_x}" y2="{y + h}" stroke="{MARGIN}" stroke-width="3"/>'
    return s


def blob_path(cx, cy, r, seed):
    pts = []
    for i in range(31):
        a = i / 30 * math.pi * 2
        k = 1 + 0.035 * math.sin(a * 2 + seed) + 0.02 * math.sin(a * 3 + seed * 1.7)
        pts.append((cx + math.cos(a) * r * k, cy + math.sin(a) * r * k))
    return 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + ' Z'


def tile(cx, cy, r, txt, op=False, fill='#FFFFFF', seed=0.0, rot=0, size=None):
    size = size or r * 1.0
    col = RED if op else INK
    return (f'<g transform="rotate({rot} {cx} {cy})">'
            f'<path d="{blob_path(cx + r * 0.07, cy + r * 0.1, r, seed)}" fill="{INK}"/>'
            f'<path d="{blob_path(cx, cy, r, seed)}" fill="{fill}" stroke="{INK}" stroke-width="{r * 0.08:.1f}"/>'
            f'<text x="{cx}" y="{cy + size * 0.36:.1f}" {SR} font-size="{size:.0f}" fill="{col}" text-anchor="middle">{txt}</text></g>')


def pencil(x, y, L, rot):
    h = L * 0.2
    return (f'<g transform="translate({x} {y}) rotate({rot})" stroke="{TEXT}" stroke-width="{L * 0.022:.1f}" stroke-linejoin="round">'
            f'<rect x="{-L * 0.35:.1f}" y="{-h / 2:.1f}" width="{L * 0.73:.1f}" height="{h:.1f}" fill="#FFC93C"/>'
            f'<rect x="{L * 0.38:.1f}" y="{-h / 2:.1f}" width="{L * 0.12:.1f}" height="{h:.1f}" fill="#F29BA6"/>'
            f'<path d="M{-L * 0.35:.1f} {-h / 2:.1f} L{-L * 0.5:.1f} 0 L{-L * 0.35:.1f} {h / 2:.1f} Z" fill="#F2D3A6"/>'
            f'<path d="M{-L * 0.5:.1f} 0 L{-L * 0.45:.1f} {-h * 0.17:.1f} L{-L * 0.45:.1f} {h * 0.17:.1f} Z" fill="{TEXT}"/></g>')


def clock(cx, cy, s):
    return (f'<g stroke="{INK}" stroke-width="{2.5 * s:.1f}" stroke-linecap="round" fill="none">'
            f'<circle cx="{cx}" cy="{cy + 2 * s}" r="{16 * s}" fill="#FFFFFF"/>'
            f'<path d="M{cx} {cy - 7 * s} V{cy + 2 * s} L{cx + 6 * s} {cy + 6 * s}"/>'
            f'<path d="M{cx - 15 * s} {cy - 12 * s} L{cx - 9 * s} {cy - 17 * s} M{cx + 15 * s} {cy - 12 * s} L{cx + 9 * s} {cy - 17 * s}"/>'
            f'<path d="M{cx - 10 * s} {cy + 17 * s} L{cx - 13 * s} {cy + 21 * s} M{cx + 10 * s} {cy + 17 * s} L{cx + 13 * s} {cy + 21 * s}"/></g>')


# ---------------------------------------------------------------- icon 256 (transparent corners)
icon = '<defs><clipPath id="c"><rect x="14" y="10" width="228" height="228" rx="44"/></clipPath></defs>'
icon += f'<rect x="14" y="20" width="228" height="228" rx="44" fill="{INK}"/>'
icon += f'<g clip-path="url(#c)">{paper(14, 10, 228, 228, margin_x=52, grid=10, rule=40)}</g>'
icon += f'<rect x="14" y="10" width="228" height="228" rx="44" fill="none" stroke="{INK}" stroke-width="7"/>'
icon += f'<path d="M62 158 L214 150 L214 182 L62 190 Z" fill="{HI}" opacity="0.9"/>'
icon += tile(98, 86, 38, '7', seed=0.4, rot=-5, size=44)
icon += tile(178, 86, 38, '×', op=True, seed=1.9, rot=4, size=48)
icon += f'<text x="140" y="190" {SR} font-size="56" fill="{INK}" text-anchor="middle">= <tspan fill="{RED}">21</tspan></text>'
render('icon', svg(256, 256, icon), 256, 256)

# ---------------------------------------------------------------- cover 1350x900
W, H = 1350, 900
cv = paper(0, 0, W, H, margin_x=150, grid=15, rule=60)
# doodles in pencil grey outside the safe centre
for t, x, y, r in [('2 + 2 = 4', 190, 120, -4), ('9 × 3 = 27', 1150, 140, 5), ('12 ÷ 4 = 3', 1170, 800, -6), ('15 − 7 = 8', 220, 810, 3)]:
    cv += f'<text x="{x}" y="{y}" font-family="Patrick Hand" font-size="40" fill="#8A96B8" text-anchor="middle" transform="rotate({r} {x} {y})">{t}</text>'
# title with highlighter
cv += f'<path d="M420 300 L940 288 L940 352 L420 364 Z" fill="{HI}" opacity="0.88"/>'
cv += f'<text x="680" y="330" {SR} font-size="150" fill="{INK}" text-anchor="middle">Làm Toán</text>'
# equation line with slots
cv += f'<text x="520" y="500" {SR} font-size="86" fill="{INK}" text-anchor="middle">12</text>'
cv += f'<text x="610" y="500" {SR} font-size="86" fill="{RED}" text-anchor="middle">+</text>'
cv += f'<rect x="652" y="420" width="104" height="96" fill="{GREENBG}"/>'
cv += f'<text x="704" y="500" {SR} font-size="86" fill="{INK}" text-anchor="middle">7</text>'
cv += f'<line x1="652" y1="518" x2="756" y2="518" stroke="{INK}" stroke-width="6"/>'
cv += f'<text x="800" y="500" {SR} font-size="86" fill="{TEXT}" text-anchor="middle">=</text>'
cv += f'<text x="890" y="500" {SR} font-size="92" fill="{RED}" text-anchor="middle">19</text>'
cv += f'<ellipse cx="890" cy="470" rx="72" ry="58" fill="none" stroke="{RED}" stroke-width="5" transform="rotate(-6 890 470)"/>'
# tiles along the bottom of the safe area
for i, (t, op, fill) in enumerate([('5', False, '#FFFFFF'), ('×', True, '#FFFFFF'), ('7', False, GREENBG), ('−', True, '#FFFFFF'), ('16', False, '#FFFFFF'), ('÷', True, HI)]):
    x = 400 + i * 110
    y = 650 + (18 if i % 2 else -6)
    cv += tile(x, y, 44, t, op=op, fill=fill, seed=i * 1.3, rot=(-4, 3, -2, 4, -3, 2)[i], size=48)
# clock + pencil + stamp
cv += clock(1110, 560, 3.0)
cv += pencil(1080, 760, 260, -28)
cv += (f'<g transform="rotate(-9 330 470)"><rect x="232" y="420" width="196" height="104" rx="14" fill="{PAPER}" stroke="{RED}" stroke-width="6"/>'
       f'<text x="330" y="470" {SR} font-size="46" fill="{RED}" text-anchor="middle">+10</text>'
       f'<text x="330" y="510" {SR} font-size="32" fill="{RED}" text-anchor="middle">Quá giỏi!</text></g>')
render('cover', svg(W, H, cv), W, H)
print('ok', sorted(os.listdir(OUT)))
