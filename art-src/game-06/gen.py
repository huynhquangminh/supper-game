"""Generate Ball Color (game-06) catalog art: icon (256, transparent) and cover (3:2, 1350x900).
Same layout as the provisional art (user 2026-11-23), polished 2026-12-04 (user: "giữ hướng bản tạm, làm đẹp hơn"):
soft radial glow instead of the flat muddy halo, ink outline + drop shadow on the title, shards bursting out of the
gap, speed lines under the rising ball, a few +2 stars. Game's own style (design canvas
https://claude.ai/artifact/AKHdnnaw1664tGfXwANWhE).
Needs rsvg-convert and the Lexend ExtraBold font installed (copy: app/assets/games/game-06/fonts/).
Output: app/assets/resources/catalog/game-06/{icon,cover}.png (+ icon.svg / cover.svg next to this script).
Cover rule (CLAUDE.md): main content inside the centre 2/3 width x 3/4 height (S5 crops a square, M4 crops 2:1).
"""
import math, os, random, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../app/assets/resources/catalog/game-06')
os.makedirs(OUT, exist_ok=True)
random.seed(6)

BG, CARD, INK = '#17122B', '#231B3D', '#0B0817'
PINK, YELLOW, TEAL, PURPLE = '#FF4D8D', '#FFD23F', '#2EE6C5', '#9B6BFF'
PAL = [PINK, YELLOW, TEAL, PURPLE]


def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'


def render(name, content, w, h):
    p = os.path.join(HERE, name + '.svg')
    with open(p, 'w', encoding='utf-8') as f:
        f.write(content)
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), p, '-o', os.path.join(OUT, name + '.png')], check=True)


def dots(x0, y0, w, h, step, r, op=0.07):
    out = []
    y = y0 + step / 2
    while y < y0 + h:
        x = x0 + step / 2
        while x < x0 + w:
            out.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}"/>')
            x += step
        y += step
    return f'<g fill="#FFFFFF" fill-opacity="{op}">{"".join(out)}</g>'


def glow_defs(gid, color):
    return (f'<defs><radialGradient id="{gid}" cx="50%" cy="50%" r="50%">'
            f'<stop offset="0.45" stop-color="{color}" stop-opacity=".38"/>'
            f'<stop offset="0.75" stop-color="{color}" stop-opacity=".10"/>'
            f'<stop offset="1" stop-color="{color}" stop-opacity="0"/></radialGradient></defs>')


def ball(cx, cy, R, r, o, ring, core, glow=True, gid='glow'):
    g = (glow_defs(gid, ring) + f'<circle cx="{cx}" cy="{cy}" r="{R * 1.9:.1f}" fill="url(#{gid})"/>') if glow else ''
    hi = R - o
    return (g + f'<circle cx="{cx}" cy="{cy + o * 0.9:.1f}" r="{R}" fill="{INK}"/>'
            f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="{INK}"/>'
            f'<circle cx="{cx}" cy="{cy}" r="{hi}" fill="{ring}"/>'
            # light from the top left: a soft crescent on the ring
            f'<path d="M{cx - hi * 0.62:.1f} {cy - hi * 0.42:.1f} A{hi * 0.78:.1f} {hi * 0.78:.1f} 0 0 1 {cx + hi * 0.1:.1f} {cy - hi * 0.76:.1f}" '
            f'fill="none" stroke="#FFFFFF" stroke-opacity=".55" stroke-width="{max(3, R * 0.07):.1f}" stroke-linecap="round"/>'
            f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{INK}"/>'
            f'<circle cx="{cx}" cy="{cy}" r="{r - o}" fill="{core}"/>'
            f'<circle cx="{cx - (r - o) * 0.35:.1f}" cy="{cy - (r - o) * 0.35:.1f}" r="{(r - o) * 0.22:.1f}" fill="#FFFFFF" fill-opacity=".7"/>')


def speed_lines(cx, top, R, n, length, o, color='#FFFFFF'):
    """Short vertical streaks under a ball that rises (the obstacles fall towards it)."""
    out = []
    for i in range(n):
        x = cx + (i - (n - 1) / 2) * R * 0.42
        L = length * (1 - abs(i - (n - 1) / 2) * 0.28)
        out.append(f'<path d="M{x:.1f} {top:.1f} V{top + L:.1f}" stroke="{color}" stroke-opacity=".28" stroke-width="{o}" stroke-linecap="round"/>')
    return ''.join(out)


def star(cx, cy, R, o, rot=0):
    pts = []
    for i in range(10):
        a = math.radians(-90 + i * 36 + rot)
        rr = R if i % 2 == 0 else R * 0.46
        pts.append(f'{cx + math.cos(a) * rr:.1f},{cy + math.sin(a) * rr:.1f}')
    return (f'<polygon points="{" ".join(pts)}" fill="{YELLOW}" stroke="{INK}" stroke-width="{o}" stroke-linejoin="round"/>')


def bar(x0, y, lens, cols, t, o, skip=(), rot=0, cx=0, cy=0):
    """Horizontal bar of pieces (thickness t, dark outline o); pieces in `skip` are left out (exploded)."""
    parts, x = [], x0
    for i, (l, c) in enumerate(zip(lens, cols)):
        if i not in skip:
            parts.append(f'<rect x="{x:.1f}" y="{y - t / 2 - o:.1f}" width="{l:.1f}" height="{t + 2 * o:.1f}" fill="{INK}"/>'
                         f'<rect x="{x + o / 2:.1f}" y="{y - t / 2:.1f}" width="{l - o:.1f}" height="{t:.1f}" fill="{c}"/>')
        x += l
    tr = f' transform="rotate({rot} {cx} {cy})"' if rot else ''
    return f'<g{tr}>{"".join(parts)}</g>'


def shards(cx, cy, spread_x, spread_y, n, color, size, o):
    """Pieces of the exploded bar piece flying out of the gap (radial burst, bigger near the centre)."""
    out = []
    for k in range(n):
        a = -math.pi / 2 + (k / max(1, n - 1) - 0.5) * math.pi * 1.5 + random.uniform(-0.2, 0.2)
        d = random.uniform(0.35, 1.0)
        x = cx + math.cos(a) * spread_x * d
        y = cy + math.sin(a) * spread_y * d
        s = size * random.uniform(0.6, 1.2)
        a = random.uniform(0, 360)
        if random.random() < 0.5:
            shape = f'<rect x="{-s / 2:.1f}" y="{-s * 0.3:.1f}" width="{s:.1f}" height="{s * 0.6:.1f}"/>'
        else:
            shape = f'<path d="M{-s / 2:.1f} {-s / 2:.1f} L{s / 2:.1f} {-s / 3:.1f} L0 {s / 2:.1f} Z"/>'
        out.append(f'<g transform="translate({x:.1f} {y:.1f}) rotate({a:.0f})" fill="{color}" stroke="{INK}" stroke-width="{o}">{shape}</g>')
    return ''.join(out)


# ---- icon: 256, transparent corners, dark tile; a bar whose yellow piece bursts, the ball right under it ----
def icon():
    o = 7
    body = (f'<rect x="10" y="14" width="236" height="236" rx="56" fill="{INK}"/>'
            f'<rect x="10" y="6" width="236" height="236" rx="56" fill="{BG}" stroke="{INK}" stroke-width="8"/>'
            f'<clipPath id="tile"><rect x="14" y="10" width="228" height="228" rx="52"/></clipPath>'
            f'<g clip-path="url(#tile)">{dots(14, 10, 228, 228, 26, 2.4, 0.08)}'
            + bar(-10, 70, [104, 72, 104], [PINK, YELLOW, TEAL], 30, o, skip=(1,))
            + shards(128, 66, 46, 40, 7, YELLOW, 20, 3)
            + speed_lines(128, 214, 62, 3, 26, 5)
            + ball(128, 156, 60, 27, o, YELLOW, TEAL, gid='gi')
            + '</g>')
    render('icon', svg(256, 256, body), 256, 256)


# ---- cover 1350x900: stacked title on the left, big ball on the right, bars around ----
def cover():
    W, H, o = 1350, 900, 8
    title1 = ''.join(f'<tspan fill="{PAL[i % 4]}">{ch}</tspan>' for i, ch in enumerate('Ball'))
    font = 'font-family="Lexend" font-weight="800" font-size="168" text-anchor="middle" letter-spacing="-3"'
    edge = f'stroke="{INK}" stroke-width="16" stroke-linejoin="round" paint-order="stroke fill"'
    title = (f'<text x="465" y="444" {font} fill="{INK}" {edge}>Ball</text>'
             f'<text x="465" y="430" {font} {edge}>{title1}</text>'
             f'<text x="465" y="614" {font} fill="{INK}" {edge}>Color</text>'
             f'<text x="465" y="600" {font} fill="#FFFFFF" {edge}>Color</text>')
    body = (f'<rect width="{W}" height="{H}" fill="{BG}"/>' + dots(0, 0, W, H, 40, 2.6, 0.07)
            # top bar (tilted), its yellow piece just burst above the ball
            + bar(-60, 150, [380, 300, 260, 300, 260], [TEAL, PINK, YELLOW, PURPLE, PINK], 44, o, skip=(2,), rot=-5, cx=675, cy=150)
            + shards(925, 205, 150, 120, 14, YELLOW, 30, 4)
            # bottom bar (tilted the other way), half faded: already passed
            + '<g opacity=".45">' + bar(-60, 800, [420, 360, 340, 400], [PURPLE, YELLOW, TEAL, PINK], 40, o, rot=4, cx=675, cy=800) + '</g>'
            + speed_lines(930, 600, 128, 5, 90, 8)
            + ball(930, 450, 128, 58, 12, YELLOW, TEAL, gid='gc')
            + star(1180, 560, 34, 5, 12) + star(150, 520, 26, 4, -8)
            + title)
    render('cover', svg(W, H, body), W, H)


icon()
cover()
print('ok', OUT)
