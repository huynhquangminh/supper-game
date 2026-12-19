"""Generate Đấu Trường (game-17) catalog art: icon (256, transparent) and cover (3:2, 1350x900).
Same drawings as the design canvas https://claude.ai/artifact/8pzJRwvMRGLZKqEGPJpQ5K
(component "Hero": fighters; board "Màn chơi": Roman facade, crowd ring, arena, gates).
Needs rsvg-convert and the Be Vietnam Pro ExtraBold font installed (copy: app/assets/games/game-17/fonts/BeVietnamPro-ExtraBold.ttf).
Output: app/assets/resources/catalog/game-17/{icon,cover}.png (+ icon.svg / cover.svg next to this script).
Cover rule (CLAUDE.md): main content inside the centre 2/3 width x 3/4 height (S5 crops a square, M4 crops 2:1).
"""
import math, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../app/assets/resources/catalog/game-17')
os.makedirs(OUT, exist_ok=True)
INK = '#1B2030'
CROWD = ['#E5484D', '#F6C64F', '#6CC0B3', '#EFE6D2', '#8F5CF0', '#C46B3C']

# Fighters from the canvas component "Hero" (SVG 200x250, feet at (100, 222), facing right).
HERO = {'E': '<rect x="86" y="186" width="12" height="36" fill="#3c4a66"/> <rect x="104" y="186" width="12" height="36" fill="#3c4a66"/> <rect x="78" y="138" width="46" height="50" rx="4" fill="#b7c6e6"/> <rect x="78" y="170" width="46" height="7" fill="#6b4a33"/> <rect x="83" y="100" width="34" height="38" rx="5" fill="#d3def3"/> <rect x="100" y="114" width="12" height="4" rx="1" fill="#1b2030"/> <path d="M121 148 L94 38 L101 26 L107 40 L129 146 Z" fill="#eef3f8"/> <path d="M100 40 L124 144" fill="none" stroke="#b9c4d2" stroke-width="2"/> <path d="M107 151 L141 140 L143 147 L109 158 Z" fill="#e0a93b"/> <circle cx="126" cy="150" r="7" fill="#b7c6e6"/>', 'B': '<rect x="86" y="186" width="12" height="36" fill="#2f4a52"/> <rect x="104" y="186" width="12" height="36" fill="#2f4a52"/> <rect x="78" y="138" width="46" height="50" rx="4" fill="#6cc0b3"/> <rect x="78" y="170" width="46" height="7" fill="#2f4a52"/> <rect x="83" y="100" width="34" height="38" rx="5" fill="#bfe6df"/> <rect x="83" y="106" width="34" height="6" fill="#e05a4f"/> <rect x="100" y="118" width="12" height="4" rx="1" fill="#ff4d4d"/> <path d="M74 134 L94 140 L92 156 L72 150 Z" fill="#c9d3dd"/> <circle cx="66" cy="178" r="15" fill="#d8c79a"/> <path d="M56 170 L76 186 M56 186 L76 170 M66 163 L66 193" fill="none" stroke-width="2"/> <rect x="134" y="44" width="7" height="176" rx="2" fill="#8b5a35"/> <path d="M123 60 L123 36 L127 30 L130 36 L130 52 L134 52 L134 26 L137.5 18 L141 26 L141 52 L145 52 L145 36 L148 30 L152 36 L152 60 Z" fill="#e8eef5"/> <circle cx="137.5" cy="152" r="6" fill="#6cc0b3"/>', 'G': '<rect x="86" y="188" width="12" height="34" fill="#4b3f33"/> <rect x="104" y="188" width="12" height="34" fill="#4b3f33"/> <path d="M78 138 L124 138 L124 186 L118 194 L112 186 L106 194 L100 186 L94 194 L88 186 L82 194 L78 186 Z" fill="#9c8f7a"/> <path d="M78 166 L124 170" fill="none" stroke="#5a4636" stroke-width="4"/> <rect x="83" y="100" width="34" height="38" rx="5" fill="#e8c39e"/> <path d="M83 110 L83 100 L90 93 L96 100 L102 92 L108 100 L114 93 L117 100 L117 110 Z" fill="#4b3326"/> <rect x="100" y="118" width="12" height="4" rx="1" fill="#ff4d4d"/> <path d="M126 164 L131 104 Q137 90 147 99 L137 166 Z" fill="#8b5a35"/> <circle cx="137" cy="112" r="2.5" fill="#5a3a22" stroke-width="1.5"/> <circle cx="135" cy="130" r="2.5" fill="#5a3a22" stroke-width="1.5"/> <circle cx="131" cy="164" r="6" fill="#e8c39e"/>', 'A': '<rect x="86" y="186" width="12" height="36" fill="#5a4636"/> <rect x="104" y="186" width="12" height="36" fill="#5a4636"/> <rect x="83" y="198" width="18" height="16" rx="2" fill="#d9a55b"/> <rect x="78" y="138" width="46" height="50" rx="4" fill="#e9d3ad"/> <rect x="78" y="168" width="46" height="8" fill="#7a4a2b"/> <path d="M90 92 L112 92 L109 101 L93 101 Z" fill="#c0392b"/> <rect x="83" y="100" width="34" height="38" rx="5" fill="#d9a55b"/> <rect x="98" y="114" width="15" height="5" rx="1" fill="#ff4d4d"/> <path d="M126 152 L126 106 L130 96 L134 106 L134 152 Z" fill="#e8eef5"/> <rect x="118" y="150" width="24" height="6" rx="2" fill="#e0a93b"/> <rect x="127" y="156" width="6" height="12" fill="#7a4a2b"/> <circle cx="130" cy="171" r="4" fill="#e0a93b"/> <rect x="56" y="128" width="36" height="62" rx="6" fill="#c0392b"/> <rect x="62" y="134" width="24" height="50" rx="3" fill="none" stroke="#e0a93b" stroke-width="2.5"/> <circle cx="74" cy="159" r="6" fill="#e0a93b"/>'}


def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'


def render(name, content, w, h):
    p = os.path.join(HERE, name + '.svg')
    with open(p, 'w', encoding='utf-8') as f:
        f.write(content)
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), p, '-o', os.path.join(OUT, name + '.png')], check=True)


def fighter(k, x, y, s, face=1):
    """Fighter k with its feet at (x, y), scale s, face 1 = right, -1 = left."""
    return (f'<g transform="translate({x:.1f},{y:.1f}) scale({s * face:.3f},{s:.3f}) translate(-100,-222)" '
            f'stroke="{INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">{HERO[k]}</g>')


def crowd(cx, cy, r, n=120):
    o = []
    for i in range(n):
        a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        o.append(f'<path d="M{cx} {cy} L{cx + r * math.cos(a0):.1f} {cy + r * math.sin(a0):.1f} L{cx + r * math.cos(a1):.1f} {cy + r * math.sin(a1):.1f} Z" fill="{CROWD[i % 6]}"/>')
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{INK}" stroke-width="{r * 0.016:.1f}"/>')
    return ''.join(o)


def arena(cx, cy, r, k, gates=True):
    """Crowd ring r, wall, sand floor and 4 open gates (k = stroke scale)."""
    o = [crowd(cx, cy, r)]
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{r * 170 / 190:.1f}" fill="#6B4A2E" stroke="{INK}" stroke-width="{3 * k}"/>')
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{r * 154 / 190:.1f}" fill="#E0C08A" stroke="{INK}" stroke-width="{3 * k}"/>')
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{r * 100 / 190:.1f}" fill="none" stroke="#C9A46A" stroke-width="{2 * k}" stroke-dasharray="{8 * k} {8 * k}"/>')
    if gates:
        g = r * 161 / 190
        for gx, gy, w, h in ((0, -g, 70, 30), (0, g, 70, 30), (-g, 0, 30, 70), (g, 0, 30, 70)):
            w, h = w * r / 190, h * r / 190
            o.append(f'<rect x="{cx + gx - w / 2:.1f}" y="{cy + gy - h / 2:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{6 * k}" fill="#1A1209" stroke="{INK}" stroke-width="{3 * k}"/>')
    return ''.join(o)


def slash(x, y, r, face, k):
    """White crescent in front of a fighter (in-game slash)."""
    return (f'<g transform="translate({x},{y}) scale({face},1)"><path d="M0 {-r} Q{r * 1.35:.1f} {-r * 0.2:.1f} {r * 0.55:.1f} {r * 0.95:.1f} '
            f'Q{r * 0.95:.1f} {-r * 0.05:.1f} 0 {-r} Z" fill="#fff" fill-opacity=".92" stroke="{INK}" stroke-width="{2 * k}" stroke-linejoin="round"/></g>')


def star(x, y, ro, ri, k):
    pts = ' '.join(f'{x + (ro if i % 2 == 0 else ri) * math.cos(-math.pi / 2 + i * math.pi / 5):.1f},{y + (ro if i % 2 == 0 else ri) * math.sin(-math.pi / 2 + i * math.pi / 5):.1f}' for i in range(10))
    return f'<polygon points="{pts}" fill="#fff" stroke="{INK}" stroke-width="{2 * k}" stroke-linejoin="round"/>'


def arches(x0, x1, y, n, w, h, k):
    o = []
    for i in range(n):
        cx = x0 + (x1 - x0) * (i + 0.5) / n
        r = w / 2
        o.append(f'<path d="M{cx - r:.1f} {y + h} V{y + r} A{r} {r} 0 0 1 {cx + r:.1f} {y + r} V{y + h} Z" fill="#3A2A1E" stroke="{INK}" stroke-width="{2 * k}"/>')
    return ''.join(o)


# ---------------------------------------------------------------- icon (256, transparent)
def icon():
    o = [arena(128, 128, 118, 1.4, gates=False)]
    o.append(fighter('E', 124, 236, 0.95))
    return svg(256, 256, ''.join(o))


# ---------------------------------------------------------------- cover (1350x900)
def cover():
    W, H = 1350, 900
    k = 3
    o = [f'<rect width="{W}" height="{H}" fill="#2A2140"/>']
    # Roman facade with two rows of arches, banners
    o.append(f'<rect x="0" y="40" width="{W}" height="330" fill="#B88D5E"/>')
    o.append(f'<rect x="0" y="34" width="{W}" height="8" fill="{INK}"/>')
    for y in (58, 196):
        o.append(f'<rect x="0" y="{y}" width="{W}" height="18" fill="#9A7448" stroke="{INK}" stroke-width="5"/>')
    o.append(arches(0, W, 86, 16, 56, 92, k))
    o.append(arches(0, W, 226, 16, 56, 92, k))
    for bx in (150, 1150):
        o.append(f'<path d="M{bx} 40 H{bx + 50} V190 L{bx + 25} 166 L{bx} 190 Z" fill="#B3242C" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>')
        o.append(f'<rect x="{bx}" y="64" width="50" height="9" fill="#E0A93B"/>')
    # arena
    o.append(arena(675, 640, 470, 2.6))
    # fighters: enemies coming out of the gates, Tân Binh slashing one of them
    o.append(fighter('G', 395, 650, 1.35, 1))
    o.append(fighter('A', 675, 380, 1.15, 1))
    o.append(fighter('B', 955, 690, 1.35, -1))
    o.append(slash(780, 560, 88, 1, k))
    o.append(fighter('E', 655, 700, 1.75, 1))
    o.append(star(845, 600, 44, 18, k))
    # title
    t = 'ĐẤU TRƯỜNG'
    o.append(f'<text x="{W / 2}" y="214" text-anchor="middle" font-family="Be Vietnam Pro" font-weight="800" font-size="116" fill="{INK}">{t}</text>')
    o.append(f'<text x="{W / 2}" y="202" text-anchor="middle" font-family="Be Vietnam Pro" font-weight="800" font-size="116" fill="#FFD45C" stroke="{INK}" stroke-width="12" paint-order="stroke" stroke-linejoin="round">{t}</text>')
    return svg(W, H, ''.join(o))


render('icon', icon(), 256, 256)
render('cover', cover(), 1350, 900)
print('ok', OUT)
