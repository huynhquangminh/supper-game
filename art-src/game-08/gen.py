"""Generate Lăn Bi / Tilt Maze (game-08) catalog art: icon (256, transparent) and cover (3:2, 1350x900).
Style of the approved design canvas https://claude.ai/artifact/TPkjEeEwW1zjdSN46eFJW8 (artboards "Icon 512", "Ảnh bìa 3:2").
Needs rsvg-convert and the Paytone One font installed (copy: app/assets/games/game-08/fonts/PaytoneOne-Regular.ttf).
Output: app/assets/resources/catalog/game-08/{icon,cover}.png (+ icon.svg / cover.svg next to this script).
Cover rule (CLAUDE.md): main content inside the centre 2/3 width x 3/4 height (S5 crops a square, M4 crops 2:1).
"""
import math, os, random, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../app/assets/resources/catalog/game-08')
os.makedirs(OUT, exist_ok=True)

INK, BG, GLOW = '#241B3A', '#2B2350', '#3A3170'
TRAY, TRAY_EDGE, BOARD, DOT = '#FF7A59', '#C94F35', '#FBF3E6', '#E7D8C2'
GLASS, GLASS_EDGE, YEL, GREEN = '#8FD8F2', '#4FA9D2', '#FFD23F', '#3DBE7A'
GOLD, SILVER = '#FFC83D', '#D5DCE6'


def maze(w, h, seed, loops):
    """Depth-first maze; returns (right walls, down walls)."""
    r = random.Random(seed)
    R = [[True] * h for _ in range(w)]
    D = [[True] * h for _ in range(w)]
    seen = [[False] * h for _ in range(w)]
    st = [(0, 0)]
    seen[0][0] = True
    while st:
        x, y = st[-1]
        opts = [(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
                if 0 <= x + dx < w and 0 <= y + dy < h and not seen[x + dx][y + dy]]
        if not opts:
            st.pop()
            continue
        nx, ny = r.choice(opts)
        if nx == x:
            D[x][min(y, ny)] = False
        else:
            R[min(x, nx)][y] = False
        seen[nx][ny] = True
        st.append((nx, ny))
    cand = [('R', x, y) for x in range(w - 1) for y in range(h) if R[x][y]] + [('D', x, y) for x in range(w) for y in range(h - 1) if D[x][y]]
    r.shuffle(cand)
    for k, x, y in cand[:loops]:
        (R if k == 'R' else D)[x][y] = False
    return R, D


def star(cx, cy, r, fill):
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.45
        pts.append(f'{cx + rr * math.cos(a):.1f},{cy + rr * math.sin(a):.1f}')
    return (f'<polygon points="{" ".join(pts)}" fill="{fill}" stroke="{INK}" stroke-width="{r * 0.13:.1f}" stroke-linejoin="round"/>'
            f'<circle cx="{cx - r * 0.18:.1f}" cy="{cy - r * 0.3:.1f}" r="{r * 0.12:.1f}" fill="#fff"/>')


def ball(cx, cy, r, uid):
    return (f'<ellipse cx="{cx + r * 0.15:.1f}" cy="{cy + r * 0.8:.1f}" rx="{r * 0.95:.1f}" ry="{r * 0.45:.1f}" fill="#000" opacity=".25"/>'
            f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="url(#ball{uid})" stroke="#2A303B" stroke-width="{r * 0.06:.1f}"/>'
            f'<circle cx="{cx - r * 0.35:.1f}" cy="{cy - r * 0.4:.1f}" r="{r * 0.18:.1f}" fill="#fff"/>')


def tray(w, h, cs, seed, loops, uid, stars=(), ball_at=None, trail=None):
    """Coral tray with a maze; origin = top-left of the grid. Returns (svg group, total width, total height)."""
    R, D = maze(w, h, seed, loops)
    W, H = w * cs, h * cs
    sw = max(5, cs * 0.13)
    pad, tp = sw, cs * 0.28
    segs = []
    for x in range(w):
        for y in range(h):
            if x < w - 1 and R[x][y]:
                segs.append(((x + 1) * cs, y * cs, (x + 1) * cs, (y + 1) * cs))
            if y < h - 1 and D[x][y]:
                segs.append((x * cs, (y + 1) * cs, (x + 1) * cs, (y + 1) * cs))
    segs += [(0, 0, W, 0), (0, 0, 0, H), (W, 0, W, H), (0, H, W, H)]
    d = ' '.join(f'M{a:.1f} {b:.1f}L{c:.1f} {e:.1f}' for a, b, c, e in segs)
    o = pad + tp + 4
    g = [f'<rect x="{-o - 4:.1f}" y="{-o - 4:.1f}" width="{W + 2 * o + 8:.1f}" height="{H + 2 * o + 16:.1f}" rx="{cs * 0.55:.1f}" fill="{INK}"/>',
         f'<rect x="{-o:.1f}" y="{-o + 8:.1f}" width="{W + 2 * o:.1f}" height="{H + 2 * o:.1f}" rx="{cs * 0.5:.1f}" fill="{TRAY_EDGE}"/>',
         f'<rect x="{-o:.1f}" y="{-o:.1f}" width="{W + 2 * o:.1f}" height="{H + 2 * o:.1f}" rx="{cs * 0.5:.1f}" fill="{TRAY}" stroke="{INK}" stroke-width="4"/>',
         f'<rect x="{-pad:.1f}" y="{-pad:.1f}" width="{W + 2 * pad:.1f}" height="{H + 2 * pad:.1f}" rx="{pad + 4:.1f}" fill="{BOARD}"/>']
    dots = []
    for i in range(w * 2):
        for j in range(h * 2):
            dots.append(f'<circle cx="{(i + .5) * cs / 2:.1f}" cy="{(j + .5) * cs / 2:.1f}" r="{max(1, cs * 0.02):.1f}"/>')
    g.append(f'<g fill="{DOT}">{"".join(dots)}</g>')
    # start tint + exit hole (bottom-right)
    g.append(f'<rect x="{sw * .8:.1f}" y="{sw * .8:.1f}" width="{cs - sw * 1.6:.1f}" height="{cs - sw * 1.6:.1f}" rx="{cs * .12:.1f}" fill="{GREEN}" opacity=".2"/>')
    hx, hy, hr = (w - .5) * cs, (h - .5) * cs, cs * .36
    g.append(f'<circle cx="{hx:.1f}" cy="{hy:.1f}" r="{hr + cs * .08:.1f}" fill="none" stroke="{YEL}" stroke-width="{cs * .06:.1f}" stroke-dasharray="{cs * .09:.1f} {cs * .07:.1f}"/>'
             f'<circle cx="{hx:.1f}" cy="{hy:.1f}" r="{hr:.1f}" fill="url(#hole{uid})" stroke="{INK}" stroke-width="2"/>'
             f'<path d="M{hx:.1f} {hy - hr * .45:.1f}v{hr * .8:.1f}M{hx - hr * .32:.1f} {hy + hr * .05:.1f}l{hr * .32:.1f} {hr * .32:.1f} {hr * .32:.1f} {-hr * .32:.1f}" stroke="{YEL}" stroke-width="{cs * .05:.1f}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
    for sx, sy, gold in stars:
        g.append(star((sx + .5) * cs, (sy + .5) * cs, cs * .27, GOLD if gold else SILVER))
    g.append(f'<path d="{d}" transform="translate(2 3)" stroke="#000" stroke-opacity=".16" stroke-width="{sw + 2:.1f}" stroke-linecap="round" fill="none"/>'
             f'<path d="{d}" stroke="{GLASS_EDGE}" stroke-width="{sw + 2:.1f}" stroke-linecap="round" fill="none"/>'
             f'<path d="{d}" stroke="{GLASS}" stroke-width="{sw:.1f}" stroke-linecap="round" fill="none"/>'
             f'<path d="{d}" transform="translate(-0.8 -0.8)" stroke="#fff" stroke-opacity=".75" stroke-width="{sw * .28:.1f}" stroke-linecap="round" fill="none"/>')
    if ball_at:
        bx, by = (ball_at[0] + .5) * cs, (ball_at[1] + .5) * cs
        if trail:
            dx, dy = trail
            for k, op in ((1.1, .18), (.75, .3), (.4, .5)):
                g.append(f'<circle cx="{bx - dx * cs * k * .5:.1f}" cy="{by - dy * cs * k * .5:.1f}" r="{cs * .29:.1f}" fill="#8A96A8" opacity="{op}"/>')
        g.append(ball(bx, by, cs * .3, uid))
    defs = (f'<defs><radialGradient id="ball{uid}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#E3E8EF"/>'
            f'<stop offset=".65" stop-color="#8A96A8"/><stop offset="1" stop-color="#3A4352"/></radialGradient>'
            f'<radialGradient id="hole{uid}" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#0E0A1C"/><stop offset=".7" stop-color="#2A2142"/><stop offset="1" stop-color="#5A4C72"/></radialGradient></defs>')
    return defs + ''.join(g), W + 2 * o, H + 2 * o


def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'


def render(name, content, w, h):
    p = os.path.join(HERE, name + '.svg')
    with open(p, 'w', encoding='utf-8') as f:
        f.write(content)
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), p, '-o', os.path.join(OUT, name + '.png')], check=True)


# ---------------- icon: transparent, tilted tray with a 4x4 maze, ball rolling, one silver star
cs = 39
g, tw, th = tray(4, 4, cs, 5, 1, 'i', stars=[(0, 3, False)], ball_at=(1.6, 1), trail=(1, 0))
icon = svg(256, 256, f'<g transform="translate(126 124) rotate(-8) translate({-2 * cs} {-2 * cs})">{g}</g>')
render('icon', icon, 256, 256)

# ---------------- cover 1350x900: dark background, title, tilted tray (content inside the centre 900x675)
W, H = 1350, 900
cs = 62
g, tw, th = tray(8, 5, cs, 2, 3, 'c', stars=[(2, 4, False), (7, 1, True)], ball_at=(3.4, 2), trail=(1, 0))
bg = (f'<rect width="{W}" height="{H}" fill="{BG}"/>'
      f'<ellipse cx="{W / 2}" cy="{H * .42}" rx="{W * .55}" ry="{H * .55}" fill="{GLOW}" opacity=".6"/>'
      f'<ellipse cx="{W / 2}" cy="{H * .42}" rx="{W * .35}" ry="{H * .35}" fill="{GLOW}" opacity=".45"/>')
title = (f'<g font-family="Paytone One" font-size="120" text-anchor="middle">'
         f'<text x="{W / 2}" y="{232 + 9}" fill="{INK}" stroke="{INK}" stroke-width="10" stroke-linejoin="round">LĂN BI</text>'
         f'<text x="{W / 2}" y="232" fill="#fff" stroke="{INK}" stroke-width="10" stroke-linejoin="round" paint-order="stroke">LĂN BI</text></g>')
board = f'<g transform="translate({W / 2} {565}) rotate(-3) translate({-4 * cs} {-2.5 * cs})">{g}</g>'
render('cover', svg(W, H, bg + title + board), W, H)
print('ok', OUT)
