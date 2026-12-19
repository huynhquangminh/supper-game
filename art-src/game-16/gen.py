"""Generate Tăng Mê Cung (game-16) catalog art: icon (256, transparent) and cover (3:2, 1350x900).
Same drawings as the design canvas https://claude.ai/artifact/Xs51Zd6GyFXLccExHayaLy
(board "Xe tăng": tanks, board "Màn chơi": walls, bricks, bounce path; explosion = in-game knock-out).
Needs rsvg-convert and the Black Ops One font installed (copy: app/assets/games/game-16/fonts/BlackOpsOne-Regular.ttf).
Output: app/assets/resources/catalog/game-16/{icon,cover}.png (+ icon.svg / cover.svg next to this script).
Cover rule (CLAUDE.md): main content inside the centre 2/3 width x 3/4 height (S5 crops a square, M4 crops 2:1).
"""
import math, os, random, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../app/assets/resources/catalog/game-16')
os.makedirs(OUT, exist_ok=True)
random.seed(16)
INK = '#1E2416'
YEL, YEL_D = '#F2C230', '#B38A12'
RED, RED_D = '#D9483B', '#9C2A20'


def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'


def render(name, content, w, h):
    p = os.path.join(HERE, name + '.svg')
    with open(p, 'w', encoding='utf-8') as f:
        f.write(content)
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), p, '-o', os.path.join(OUT, name + '.png')], check=True)


def tank(x, y, deg, body, dark, s, extra=''):
    """Top-down tank, drawing units (length 34), barrel along +x, rotated by deg (SVG, clockwise)."""
    return f'''<g transform="translate({x:.1f},{y:.1f}) rotate({deg}) scale({s})" stroke-linejoin="round">
<rect x="-17" y="-16" width="34" height="9" rx="3" fill="#3A3F33" stroke="{INK}" stroke-width="2.5"/>
<rect x="-17" y="7" width="34" height="9" rx="3" fill="#3A3F33" stroke="{INK}" stroke-width="2.5"/>
<path d="M-12 -14.5v5M-6 -14.5v5M0 -14.5v5M6 -14.5v5M12 -14.5v5M-12 9.5v5M-6 9.5v5M0 9.5v5M6 9.5v5M12 9.5v5" stroke="#7C8270" stroke-width="2"/>
<rect x="-14" y="-10" width="28" height="20" rx="6" fill="{body}" stroke="{INK}" stroke-width="2.5"/>
<rect x="4" y="-2.6" width="20" height="5.2" rx="2" fill="{dark}" stroke="{INK}" stroke-width="2.2"/>
<circle cx="0" cy="0" r="7.5" fill="{body}" stroke="{INK}" stroke-width="2.5"/>
<circle cx="-2" cy="-2" r="2.2" fill="#fff" opacity=".45"/>{extra}
</g>'''


def wall(pts, w, color='#A7ACA4'):
    d = 'M' + ' L'.join(f'{x} {y}' for x, y in pts)
    return (f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{w + 8}" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>')


def bricks(x0, y, x1, th):
    o = [f'<rect x="{x0}" y="{y - th / 2}" width="{x1 - x0}" height="{th}" rx="4" fill="#B5563A" stroke="{INK}" stroke-width="5"/>',
         f'<path d="M{x0 + 3} {y}H{x1 - 3}" stroke="#7E3523" stroke-width="3"/>']
    n = round((x1 - x0) / 46); w = (x1 - x0) / n
    for i in range(1, n): o.append(f'<path d="M{x0 + i * w:.0f} {y - th / 2 + 2}V{y}" stroke="#7E3523" stroke-width="3"/>')
    for i in range(n): o.append(f'<path d="M{x0 + i * w + w / 2:.0f} {y}V{y + th / 2 - 2}" stroke="#7E3523" stroke-width="3"/>')
    o.append(f'<path d="M{x0 + 8} {y - th / 2 + 6}H{x1 - 8}" stroke="#D27A5A" stroke-width="3" stroke-linecap="round"/>')
    return ''.join(o)


def dashed(pts, color, w, dash, gap):
    d = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts)
    return f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{w}" stroke-dasharray="{dash} {gap}" stroke-linecap="round" stroke-linejoin="round"/>'


def spark(x, y, r, color='#FFF6E2', w=5):
    p = []
    for k in range(8):
        a = k * math.pi / 4
        p.append(f'M{x + math.cos(a) * r * 0.55:.1f} {y + math.sin(a) * r * 0.55:.1f}L{x + math.cos(a) * r:.1f} {y + math.sin(a) * r:.1f}')
    return f'<path d="{"".join(p)}" stroke="{color}" stroke-width="{w}" stroke-linecap="round"/>'


def shot(x, y, r, dx, dy):
    return (f'<path d="M{x:.1f} {y:.1f}L{x - dx * r * 3.2:.1f} {y - dy * r * 3.2:.1f}" stroke="#FFD84A" stroke-width="{r * 1.2:.1f}" stroke-linecap="round" opacity=".55"/>'
            f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="#FFD84A" stroke="{INK}" stroke-width="{max(2, r * 0.35):.1f}"/>')


def boom(x, y, k):
    """In-game knock-out explosion: smoke puffs, debris, orange star with a yellow core, flash ring."""
    o = []
    for i in range(8):
        a = i / 8 * math.pi * 2 + random.uniform(-0.3, 0.3); d = random.uniform(30, 44) * k; r = random.uniform(9, 13) * k
        o.append(f'<circle cx="{x + math.cos(a) * d:.1f}" cy="{y + math.sin(a) * d:.1f}" r="{r:.1f}" fill="{"#D9D6CC" if i % 2 else "#BDB9AE"}" stroke="{INK}" stroke-width="{2.2 * k:.1f}"/>')
    for i in range(6):
        a = random.uniform(0, math.pi * 2); d = random.uniform(46, 62) * k; w = random.uniform(6, 10) * k; h = random.uniform(4, 7) * k
        c = ['#3A3F33', RED, RED_D][i % 3]
        o.append(f'<rect x="{x + math.cos(a) * d - w / 2:.1f}" y="{y + math.sin(a) * d - h / 2:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{c}" stroke="{INK}" stroke-width="{1.8 * k:.1f}" transform="rotate({random.randint(0, 180)} {x + math.cos(a) * d:.1f} {y + math.sin(a) * d:.1f})"/>')
    def star(ro, ri, fill, stroke):
        pts = []
        for i in range(21):
            a = i / 20 * math.pi * 2 + 0.2; r = ri if i % 2 else ro * random.uniform(0.86, 1.1)
            pts.append(f'{x + math.cos(a) * r:.1f},{y + math.sin(a) * r:.1f}')
        st = f' stroke="{INK}" stroke-width="{3 * k:.1f}" stroke-linejoin="round"' if stroke else ''
        return f'<polygon points="{" ".join(pts)}" fill="{fill}"{st}/>'
    o.append(f'<circle cx="{x}" cy="{y}" r="{40 * k:.1f}" fill="none" stroke="#FFF6E2" stroke-width="{5 * k:.1f}" opacity=".85"/>')
    o.append(star(34 * k, 19 * k, '#FF8A2A', True))
    o.append(star(21 * k, 12 * k, '#FFD84A', False))
    o.append(f'<circle cx="{x}" cy="{y}" r="{7 * k:.1f}" fill="#fff"/>')
    return ''.join(o)


def warn(x, y, r):
    return (f'<circle cx="{x}" cy="{y}" r="{r}" fill="#FFF6E2" stroke="{INK}" stroke-width="{r * 0.28:.1f}"/>'
            f'<path d="M{x} {y - r * 0.5}v{r * 0.55}" stroke="#E5484D" stroke-width="{r * 0.32:.1f}" stroke-linecap="round"/>'
            f'<circle cx="{x}" cy="{y + r * 0.47}" r="{r * 0.18:.1f}" fill="#E5484D"/>')


# ---------------------------------------------------------------- icon (256, transparent)
def icon():
    o = []
    o.append(wall([(212, 30), (212, 214)], 22))
    # bounce path: tip -> wall -> shot
    tip = (100 + 79 * math.cos(math.radians(-25)), 150 + 79 * math.sin(math.radians(-25)))
    hit = (201, tip[1] - (201 - tip[0]) * math.tan(math.radians(25)))
    end = (hit[0] - 62 * math.cos(math.radians(25)), hit[1] - 62 * math.sin(math.radians(25)))
    o.append(dashed([tip, hit, end], '#FFD84A', 7, 2, 11))
    o.append(spark(hit[0] - 4, hit[1], 18, '#FFD84A', 5))
    o.append(tank(100, 150, -25, YEL, YEL_D, 3.3))
    o.append(shot(end[0], end[1], 10, -math.cos(math.radians(25)), -math.sin(math.radians(25))))
    return svg(256, 256, ''.join(o))


# ---------------------------------------------------------------- cover (1350x900)
def cover():
    W, H = 1350, 900
    o = [f'<defs><pattern id="sand" width="75" height="75" patternUnits="userSpaceOnUse"><rect width="75" height="75" fill="#E3D3A0"/>'
         f'<path d="M75 0H0V75" fill="none" stroke="#D6C48C" stroke-width="2"/><circle cx="20" cy="26" r="2.4" fill="#CDB97E"/><circle cx="55" cy="52" r="2" fill="#CDB97E"/></pattern>'
         f'<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2B3320" stop-opacity="0"/><stop offset="1" stop-color="#2B3320" stop-opacity=".72"/></linearGradient></defs>',
         f'<rect width="{W}" height="{H}" fill="url(#sand)"/>']
    # paint splats from earlier shots
    for (x, y, r, c) in [(300, 640, 16, '#FF6A3D'), (1080, 260, 14, '#FFD84A'), (860, 700, 12, '#FF6A3D')]:
        o.append(f'<g opacity=".85" fill="{c}"><circle cx="{x}" cy="{y}" r="{r}"/><circle cx="{x + r}" cy="{y - r * 0.5}" r="{r * 0.4}"/><circle cx="{x - r * 0.8}" cy="{y + r * 0.7}" r="{r * 0.3}"/></g>')
    # walls (maze border + a few inner walls, clear of the shot path)
    o.append(wall([(36, 36), (1314, 36), (1314, 864), (36, 864), (36, 36)], 26))
    o.append(wall([(400, 150), (400, 520)], 26))
    o.append(wall([(820, 150), (1150, 150), (1150, 420)], 26))
    o.append(wall([(150, 250), (250, 250)], 26))
    o.append(bricks(520, 505, 800, 30))
    # scorch under the knocked-out tank
    ex, ey = 702, 232
    o.append(f'<ellipse cx="{ex}" cy="{ey + 6}" rx="70" ry="52" fill="{INK}" opacity=".25"/>')
    # shot path (player -> left wall -> enemy)
    a = math.radians(-165)
    px, py = 1010, 470
    tip = (px + 96 * math.cos(a), py + 96 * math.sin(a))
    hit = (413, tip[1] + (413 - tip[0]) * math.tan(a))
    o.append(dashed([tip, hit, (ex - 40, ey + 11)], '#FFD84A', 10, 3, 20))
    o.append(spark(hit[0] + 6, hit[1], 34, '#FFD84A', 8))
    # tanks
    o.append(f'<circle cx="{px}" cy="{py}" r="88" fill="#F2C230" opacity=".2"/>')
    o.append(tank(px, py, -165, YEL, YEL_D, 4))
    o.append(tank(285, 430, -65, RED, RED_D, 3.6, f'<circle cx="26" cy="0" r="6" fill="#FF3B30" opacity=".9"/>'))
    o.append(warn(225, 345, 30))
    o.append(tank(ex, ey, 150, '#4A4A44', '#2A2B27', 3.6))
    o.append(boom(ex, ey, 2.3))
    # title
    o.append(f'<rect x="0" y="560" width="{W}" height="340" fill="url(#fade)"/>')
    for txt, y, c in (('TĂNG', 650, '#FFF6E2'), ('MÊ CUNG', 772, '#F2C230')):
        o.append(f'<text x="{W / 2}" y="{y + 12}" text-anchor="middle" font-family="Black Ops One" font-size="122" fill="{INK}">{txt}</text>')
        o.append(f'<text x="{W / 2}" y="{y}" text-anchor="middle" font-family="Black Ops One" font-size="122" fill="{c}" stroke="{INK}" stroke-width="12" paint-order="stroke" stroke-linejoin="round">{txt}</text>')
    return svg(W, H, ''.join(o))


render('icon', icon(), 256, 256)
render('cover', cover(), 1350, 900)
print('ok', OUT)
