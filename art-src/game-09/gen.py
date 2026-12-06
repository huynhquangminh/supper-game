"""Generate Né Gai / Spike Dodge (game-09) catalog art: icon (256, transparent) and cover (3:2, 1350x900),
in the game's own style (design canvas https://claude.ai/artifact/RPTwqSwfEuvU3zrP1RvDMh).
Needs rsvg-convert and the Bungee font installed (copy: app/assets/games/game-09/fonts/Bungee-Regular.ttf).
Output: app/assets/resources/catalog/game-09/{icon,cover}.png (+ icon.svg / cover.svg next to this script).
Cover rule (CLAUDE.md): main content inside the centre 2/3 width x 3/4 height (S5 crops a square, M4 crops 2:1).
"""
import math, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../app/assets/resources/catalog/game-09')
os.makedirs(OUT, exist_ok=True)

INK, RED, RED_D, PAPER, BAND = '#151515', '#E3262B', '#A3161A', '#F4F4F2', '#E7E7E3'
BLUE, SPIKE, SPIKE_C, STAR, GREY = '#2F5BEA', '#3A3F4A', '#4D5461', '#FFC23D', '#C4C4C2'


def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'


def render(name, content, w, h):
    p = os.path.join(HERE, name + '.svg')
    with open(p, 'w', encoding='utf-8') as f:
        f.write(content)
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), p, '-o', os.path.join(OUT, name + '.png')], check=True)


def figure(x, y, size, rot=0, flip=False):
    """The character (design SVG, 120 units) centred at (x, y)."""
    s = size / 120
    fx = -1 if flip else 1
    return (f'<g transform="translate({x} {y}) rotate({rot}) scale({s * fx} {s}) translate(-60 -62)">'
            f'<g fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round">'
            '<path d="M62 30 C54 14 40 9 24 13"/><path d="M54 31 C46 20 34 18 20 24"/><path d="M47 34 C40 27 30 28 18 35"/></g>'
            f'<g fill="{RED}"><path d="M34 42 C22 34 12 40 2 30 C10 44 22 44 34 48 Z"/><path d="M34 47 C22 50 14 58 4 56 C14 64 24 58 35 52 Z"/></g>'
            f'<g fill="{INK}"><path d="M30 54 C26 36 42 25 62 26 C83 27 95 39 93 59 C92 78 83 93 63 95 C43 97 29 86 28 70 Z"/>'
            '<ellipse cx="50" cy="96" rx="8" ry="6"/><ellipse cx="73" cy="95" rx="8" ry="6"/></g>'
            f'<g fill="{RED}"><path d="M30 42 C48 31 76 31 93 41 L94 51 C76 42 50 42 29 52 Z"/><circle cx="32" cy="47" r="6"/></g>'
            '<g fill="#FFFFFF"><ellipse cx="76" cy="63" rx="5" ry="6"/><ellipse cx="88" cy="62" rx="4" ry="5.5"/></g>'
            f'<g fill="{INK}"><circle cx="78" cy="64" r="2.4"/><circle cx="89.5" cy="63" r="2"/></g></g>')


def spiky(x, y, r, rot=0, outer=SPIKE, core=SPIKE_C):
    pts = []
    for i in range(24):
        rr = r * 0.72 if i % 2 else r
        a = math.radians(rot) + i * math.pi / 12
        pts.append(f'{x + math.cos(a) * rr:.1f},{y + math.sin(a) * rr:.1f}')
    return f'<polygon points="{" ".join(pts)}" fill="{outer}"/><circle cx="{x}" cy="{y}" r="{r * 0.58:.1f}" fill="{core}"/>'


def ball(x, y, r):
    return (f'<circle cx="{x}" cy="{y}" r="{r}" fill="{BLUE}"/>'
            f'<ellipse cx="{x - r * 0.3:.1f}" cy="{y - r * 0.37:.1f}" rx="{r * 0.32:.1f}" ry="{r * 0.21:.1f}" fill="#FFFFFF" fill-opacity=".35"/>')


def star(x, y, r, sw):
    pts = []
    for i in range(10):
        rr = r * 0.43 if i % 2 else r
        a = -math.pi / 2 + i * math.pi / 5
        pts.append(f'{x + math.cos(a) * rr:.1f},{y + math.sin(a) * rr:.1f}')
    return f'<polygon points="{" ".join(pts)}" fill="{STAR}" stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round"/>'


def trail(points, rx, ry, band_dy, band_ry):
    """Ghosts behind the moving character: grey body + red headband, fading."""
    out = []
    n = len(points)
    for i, (x, y) in enumerate(points):
        a = 0.42 * (i + 1) / (n + 1)
        out.append(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{rx}" ry="{ry}" fill="{GREY}" fill-opacity="{a:.2f}"/>'
                   f'<ellipse cx="{x:.1f}" cy="{y + band_dy:.1f}" rx="{rx * 0.9:.1f}" ry="{band_ry}" fill="{RED}" fill-opacity="{a:.2f}"/>')
    return f'<g filter="url(#blur)">{"".join(out)}</g>'


BLUR = '<defs><filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="{}"/></filter></defs>'


# ---- icon: 256, transparent corners; paper tile with ink outline, character leaping with its trail, spike ball ----
def icon():
    arc = [(46 + i * 13, 168 - 52 * math.sin((i + 1) / 9 * math.pi * 0.62)) for i in range(7)]
    body = (BLUR.format(4)
            + f'<rect x="10" y="16" width="236" height="232" rx="56" fill="{INK}"/>'
            f'<rect x="10" y="8" width="236" height="232" rx="56" fill="{PAPER}" stroke="{INK}" stroke-width="8"/>'
            '<clipPath id="tile"><rect x="14" y="12" width="228" height="224" rx="52"/></clipPath>'
            '<g clip-path="url(#tile)">'
            f'<rect x="0" y="196" width="256" height="60" fill="{BAND}"/><rect x="0" y="190" width="256" height="7" fill="{INK}"/>'
            + trail(arc, 26, 17, -9, 5)
            + spiky(196, 160, 27, 10)
            + star(196, 62, 20, 3)
            + '</g>'
            + figure(150, 100, 118, rot=12))
    render('icon', svg(256, 256, body), 256, 256)


# ---- cover 1350x900: title on the left, the character leaping over a spike ball on the right ----
def cover():
    W, H = 1350, 900
    floor = 760
    arc = [(660 + i * 30, 700 - 260 * math.sin(i / 9 * math.pi / 2)) for i in range(9)]
    font = 'font-family="Bungee" text-anchor="middle"'
    body = (BLUR.format(7)
            + f'<rect width="{W}" height="{H}" fill="{PAPER}"/>'
            f'<rect x="0" y="{floor}" width="{W}" height="{H - floor}" fill="{BAND}"/><rect x="0" y="{floor - 12}" width="{W}" height="12" fill="{INK}"/>'
            # decorations
            + ball(200, 150, 42) + ball(1180, 600, 34) + star(1070, 190, 40, 5) + star(390, 560, 30, 4)
            + spiky(1140, 340, 58, 8)
            # title (left half, inside the safe area)
            + f'<text x="460" y="370" {font} font-size="150" fill="{INK}">NÉ GAI</text>'
            + f'<text x="460" y="440" {font} font-size="40" fill="{RED}" letter-spacing="8">SPIKE DODGE</text>'
            # spike ball rolling on the floor, the character leaping over it with its trail
            + spiky(860, floor - 52, 52, 20)
            + trail(arc, 60, 40, -22, 12)
            + figure(960, 420, 280, rot=14))
    render('cover', svg(W, H, body), W, H)


icon()
cover()
print('ok', OUT)
