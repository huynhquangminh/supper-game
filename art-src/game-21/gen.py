"""Generate Nối số (game-21) catalog art: icon (256, transparent) and cover (3:2, 1350x900).
Look = design canvas https://claude.ai/artifact/YJPCUZxcXEkBJ8H7sTkRvh. Tile drawings come from tiles.js (shared with the canvas).
Needs node, rsvg-convert and the Phudu Black font installed (copy in app/assets/games/game-21/fonts, SIL OFL).
Output: app/assets/resources/catalog/game-21/{icon,cover}.png (+ icon.svg / cover.svg next to this script).
Cover rule (CLAUDE.md): main content inside the centre 2/3 width x 3/4 height (S5 crops a square, M4 crops 2:1).
"""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../app/assets/resources/catalog/game-21')
os.makedirs(OUT, exist_ok=True)
ART = json.loads(subprocess.run(['node', '-e', '''const t=require("./tiles.js"),o={};
for(let k=0;k<4;k++)for(const s of ["lid","open","laid","block"])for(const d of [0,1])o[[k,s,d]]=t.cellArt(k,s,!!d);console.log(JSON.stringify(o))'''],
                                cwd=HERE, capture_output=True, text=True, check=True).stdout)
INK, YELLOW, CREAM = '#123C33', '#FFD23F', '#FFF6DC'


def rect(x, y, w, h, r, c): return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{r:.1f}" fill="{c}"/>'


def cell(theme, state, dark, x, y, s):
    k = s / 100
    return f'<g transform="translate({x:.1f},{y:.1f}) scale({k:.4f})">' + ''.join(f'<path d="{d}" fill="{c}"/>' for d, c in ART[f'{theme},{state},{int(dark)}']) + '</g>'


def text(x, y, s, size, c, extra=''):
    return f'<text x="{x:.1f}" y="{y:.1f}" font-family="Phudu Black" font-size="{size:.1f}" fill="{c}" text-anchor="middle" {extra}>{s}</text>'


def route(pts, w, edge):
    p = ' '.join(f'{x:.1f},{y:.1f}' for x, y in pts)
    return ''.join(f'<polyline points="{p}" fill="none" stroke="{c}" stroke-width="{k:.1f}" stroke-linejoin="round" stroke-linecap="round"/>' for c, k in ((edge, w), (YELLOW, w * .58)))


def mark(x, y, s, n, given=False):
    d = s * (.64 if given else .54)
    o = rect(x - d / 2, y - d / 2, d, d, s * .13 if given else d / 2, YELLOW if given else INK)
    b = d - s * .08
    return o + rect(x - b / 2, y - b / 2, b, b, s * .1 if given else b / 2, INK if given else '#FFFFFF') + text(x, y + d * .235, n, d * .66, '#FFFFFF' if given else INK)


def svg(w, h, body): return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'


def render(name, content, w, h):
    p = os.path.join(HERE, name + '.svg')
    with open(p, 'w', encoding='utf-8') as f:
        f.write(content)
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), p, '-o', os.path.join(OUT, name + '.png')], check=True)


def icon():
    s = 106; x0 = y0 = 19; g = 6
    at = lambda c, r: (x0 + c * (s + g) + s / 2, y0 + r * (s + g) + s / 2 - 3)
    o = rect(4, 6, 248, 248, 34, '#08241E') + rect(4, 2, 248, 244, 34, INK)
    for c, r, st in ((0, 0, 'laid'), (1, 0, 'laid'), (0, 1, 'laid'), (1, 1, 'open')):
        o += cell(0, st, 0, x0 + c * (s + g), y0 + r * (s + g) - 3, s)
    o += route([at(0, 1), at(0, 0), at(1, 0)], 30, INK)
    o += mark(*at(0, 1), s, 1) + mark(*at(0, 0), s, 2) + mark(*at(1, 0), s, 3) + mark(*at(1, 1), s, 4, True)
    return svg(256, 256, o)


def cover():
    W, H = 1350, 900
    o = rect(0, 0, W, H, 0, '#F2C230') + rect(0, 640, W, 260, 0, '#1D5A4C') + rect(0, 628, W, 16, 0, INK)
    s, g = 196, 8; bw = 4 * s + 3 * g; x0 = (W - bw) / 2; y0 = 384
    at = lambda c, r: (x0 + c * (s + g) + s / 2, y0 + r * (s + g) + s / 2)
    # skirting: more floor tiles running out of the frame, outside the safe area
    for i in range(8):
        for x in (x0 - 40 - 100 * (i % 2 + 1), x0 + bw + 40 + 100 * (i % 2)):
            if i < 4: o += cell(0, 'laid', 0, x, 672 + 100 * (i // 2), 94)
    o += rect(x0 - 20, y0 - 20, bw + 40, 2 * s + g + 54, 26, '#08241E') + rect(x0 - 20, y0 - 20, bw + 40, 2 * s + g + 40, 26, INK)
    cells = {(0, 0): 'laid', (0, 1): 'laid', (1, 0): 'laid', (1, 1): 'laid', (2, 0): 'open', (2, 1): 'laid', (3, 0): 'open', (3, 1): 'laid'}
    for (c, r), st in cells.items(): o += cell(c, st, (c + r) % 2, x0 + c * (s + g), y0 + r * (s + g), s)
    path = [(0, 1), (0, 0), (1, 0), (1, 1), (2, 1), (3, 1)]
    o += route([at(*p) for p in path], 50, INK)
    for i, p in enumerate(path): o += mark(*at(*p), s, i + 1, i == 3)
    o += mark(*at(2, 0), s, 8, True)
    o += text(W / 2, 336, 'NỐI SỐ', 232, INK)
    return svg(W, H, o)


render('icon', icon(), 256, 256)
render('cover', cover(), 1350, 900)
print('ok', OUT)
