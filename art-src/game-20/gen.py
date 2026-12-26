"""Generate Dò Mìn (game-20) catalog art: icon (256, transparent) and cover (3:2, 1350x900).
Look = design canvas https://claude.ai/artifact/LuQGQrp95ecbgSN78A2RuS ("B · Quán Net"): old monitor, worn keyboard, green virus.
Needs rsvg-convert and the VT323 font installed (copy in app/assets/games/game-20/fonts, SIL OFL).
Output: app/assets/resources/catalog/game-20/{icon,cover}.png (+ icon.svg / cover.svg next to this script).
Cover rule (CLAUDE.md): main content inside the centre 2/3 width x 3/4 height (S5 crops a square, M4 crops 2:1).
"""
import os, subprocess, sys

import virus

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../app/assets/resources/catalog/game-20')
os.makedirs(OUT, exist_ok=True)
INK, CREAM, AMBER, GREEN, ORANGE, SCREEN = '#1B1208', '#F7F0DF', '#FFB347', '#7BE495', '#F0642D', '#10231C'
NUM = {1: '#8FD3FF', 2: '#FFD166', 3: '#FF9DB5'}


def rect(x, y, w, h, r, c, a=1, extra=''):
    return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{r:.1f}" fill="{c}"' + (f' fill-opacity="{a}"' if a < 1 else '') + f' {extra}/>'


def text(x, y, s, size, c, anchor='middle', extra=''):
    return f'<text x="{x:.1f}" y="{y:.1f}" font-family="VT323" font-size="{size:.1f}" fill="{c}" text-anchor="{anchor}" {extra}>{s}</text>'


def bug(cx, cy, s):
    return virus.svg(virus.VIRUS, cx, cy, s)


def key(x, y, s, kind='', alt=False):
    """Key with top-left corner (x, y): '' closed, letter = printed letter, 'F!' flag, digit = opened, '*' virus, ' ' opened empty."""
    o = rect(x, y, s, s, s * .13, '#26383A')
    if kind.isdigit():
        return o + text(x + s / 2, y + s * .8, kind, s * .98, NUM[int(kind)])
    if kind == ' ':
        return o
    if kind == '*':
        return rect(x, y, s, s, s * .13, '#A92A1C') + bug(x + s / 2, y + s / 2, s)
    fl = kind == 'F!'
    o = rect(x, y, s, s, s * .13, '#A93D14' if fl else '#B5A98C') + rect(x + s * .04, y + s * .02, s * .92, s * .84, s * .11, ORANGE if fl else ('#CFC5AE' if alt else '#FAF6EB'))
    if fl:
        a, b = x + s * .5, y + s * .46
        return o + (f'<path d="M{a - s * .15:.1f} {b + s * .27:.1f}V{b - s * .3:.1f}" stroke="#FFF6E3" stroke-width="{s * .09:.1f}" stroke-linecap="round"/>'
                    f'<path d="M{a - s * .14:.1f} {b - s * .33:.1f}H{a + s * .28:.1f}L{a + s * .16:.1f} {b - s * .18:.1f}L{a + s * .28:.1f} {b - s * .03:.1f}H{a - s * .14:.1f}Z" fill="#FFF6E3"/>')
    return o + (text(x + s * .14, y + s * .34, kind, s * .4, '#7A6F58', 'start') if kind else '')


def crt(x, y, w, h, k, ink=0):
    o = rect(x - ink, y - ink, w + 2 * ink, h + 2 * ink + 9 * k, 22 * k + ink, INK) if ink else ''
    o += rect(x, y + 9 * k, w, h, 22 * k, '#B5A98C') + rect(x, y, w, h, 22 * k, '#E4DCC8')
    o += rect(x + 13 * k, y + 11 * k, w - 26 * k, h - 42 * k, 20 * k, '#9A8E72') + rect(x + 18 * k, y + 16 * k, w - 36 * k, h - 52 * k, 16 * k, SCREEN)
    o += f'<circle cx="{x + w - 30 * k:.1f}" cy="{y + h - 15 * k:.1f}" r="{5.5 * k:.1f}" fill="#2FA35B"/>'
    return o + ''.join(rect(x + (26 + 13 * i) * k, y + h - 19 * k, 7 * k, 7 * k, 2 * k, '#B5A98C') for i in range(4))


def scan(x, y, w, h, step):
    return ''.join(rect(x, y + i * step, w, step * .35, 0, '#FFFFFF', .045) for i in range(int(h / step)))


def board(x, y, s, rows, pad, k, ink=0):
    g = s * .05; p = s + g; w = p * len(rows[0]) - g + 2 * pad; h = p * len(rows) - g + 2 * pad
    o = rect(x - ink, y - ink, w + 2 * ink, h + 16 * k + 2 * ink, 18 * k + ink, INK) if ink else ''
    o += rect(x, y + 16 * k, w, h, 18 * k, '#B5A98C') + rect(x, y, w, h, 18 * k, '#E4DCC8')
    for r, row in enumerate(rows):
        for c, kind in enumerate(row):
            o += key(x + pad + c * p, y + pad + r * p, s, kind, (c + r * 3) % 7 == 0)
    return o


def svg(w, h, body): return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'


def render(name, content, w, h):
    p = os.path.join(HERE, name + '.svg')
    with open(p, 'w', encoding='utf-8') as f:
        f.write(content)
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), p, '-o', os.path.join(OUT, name + '.png')], check=True)


def icon():
    o = crt(24, 14, 208, 166, 1, 7)
    o += scan(42, 30, 172, 112, 10) + bug(126, 84, 134)
    o += board(20, 158, 62, [['2', 'F!', 'Q']], 9, .55, 7)
    return svg(256, 256, f'<g transform="translate(9,1) scale(.955)">{o}</g>')


def tea(x, y, s):
    return (f'<g transform="translate({x},{y}) scale({s})"><path d="M-46-70H46L34 66H-34Z" fill="#DDEFF0"/><path d="M-41-46H41L31 58H-31Z" fill="#D98A2B"/>'
            '<rect x="-26" y="-42" width="28" height="28" rx="5" fill="#F6D9A5"/><rect x="2" y="-24" width="26" height="26" rx="5" fill="#F9E6C4"/><path d="M-33-52L-25 44" stroke="#fff" stroke-opacity=".75" stroke-width="6" stroke-linecap="round"/></g>')


def cover():
    W, H = 1350, 900
    o = rect(0, 0, W, H, 0, '#17494D') + rect(0, 0, W, 70, 0, '#123B3F')
    # night window and a shelf light, outside the safe area
    o += rect(52, 128, 176, 230, 10, '#0C2326') + rect(64, 140, 152, 206, 4, '#1C2B5A') + '<circle cx="166" cy="190" r="22" fill="#FFE9A8"/>' + rect(134, 140, 12, 206, 0, '#0C2326') + rect(64, 238, 152, 12, 0, '#0C2326')
    # second monitor on the right, switched off
    o += rect(1168, 190, 260, 230, 22, '#B5A98C') + rect(1168, 182, 260, 230, 22, '#CFC5AE') + rect(1188, 200, 260, 170, 16, '#0C1A16')
    o += rect(0, 430, W, H - 430, 0, '#C98B4E') + rect(0, 424, W, 16, 0, '#8A5527')
    for i, (x, y, w) in enumerate(((60, 540, 180), (1120, 520, 170), (30, 700, 160), (1160, 760, 150), (90, 850, 240), (980, 868, 220))):
        o += rect(x, y, w, 5, 2, '#B87A3F')
    o += f'<path d="M585 430H765L800 486H550Z" fill="#B5A98C"/>'
    o += crt(352, 92, 646, 366, 1.35)
    o += scan(378, 116, 594, 292, 15)
    o += text(675, 330, 'DÒ MÌN', 236, AMBER)
    o += bug(630, 194, 122)
    o += '<ellipse cx="675" cy="846" rx="420" ry="26" fill="#000" fill-opacity=".16"/>'
    o += board(345, 500, 88, [['Q', 'W', 'F!', '2', '1', '1', '1'], ['A', 'S', '3', '*', '1', '1', 'F!'], ['Z', 'X', 'C', '2', '1', '1', '1']], 18, 1.1)
    o += tea(1090, 560, 1.25)
    # mouse
    o += '<path d="M268 640C250 560 210 520 150 500" stroke="#8A7F68" stroke-width="7" fill="none"/>' + rect(222, 632, 96, 146, 46, '#B5A98C') + rect(222, 622, 96, 146, 46, '#F1EADB') + '<path d="M270 624V684M224 684H316" stroke="#B5A98C" stroke-width="5"/>'
    return svg(W, H, o)


render('icon', icon(), 256, 256)
render('cover', cover(), 1350, 900)
print('ok', OUT)
