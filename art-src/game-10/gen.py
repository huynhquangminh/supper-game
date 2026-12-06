"""Generate Bắn Thiên Hà / Galaxy Shooter (game-10) catalog art: icon (256, transparent) and cover (3:2, 1350x900).
Same shapes as the approved design canvas https://claude.ai/artifact/TTFmQHxQd3kQb238hgPgbv ("Icon & ảnh bìa").
Needs rsvg-convert and the Tektur Black font installed (copy: app/assets/games/game-10/fonts/Tektur-Black.ttf).
Output: app/assets/resources/catalog/game-10/{icon,cover}.png (+ icon.svg / cover.svg next to this script).
Cover rule (CLAUDE.md): main content inside the centre 2/3 width x 3/4 height (S5 crops a square, M4 crops 2:1).
"""
import os, random, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../app/assets/resources/catalog/game-10')
os.makedirs(OUT, exist_ok=True)

INK = '#0B0820'
SW = f'stroke="{INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"'


def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'


def render(name, content, w, h):
    p = os.path.join(HERE, name + '.svg')
    with open(p, 'w', encoding='utf-8') as f:
        f.write(content)
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), p, '-o', os.path.join(OUT, name + '.png')], check=True)


def flame(x, y, w, h):
    return (f'<path d="M{x - w} {y} L{x} {y + h} L{x + w} {y} Z" fill="#FFD447" {SW}/>'
            f'<path d="M{x - w / 2.5} {y} L{x} {y + h * 0.55} L{x + w / 2.5} {y} Z" fill="#FFFFFF"/>')


SWIFT = (flame(50, 82, 7, 15) +
         f'<path d="M50 30 L94 70 L82 78 L50 62 L18 78 L6 70 Z" fill="#3EE6F0" {SW}/>'
         '<path d="M30 58 L14 70 M70 58 L86 70" stroke="#1C8FA0" stroke-width="3"/>'
         f'<path d="M50 4 C59 16 61 34 61 56 L58 84 L42 84 L39 56 C39 34 41 16 50 4 Z" fill="#DDE6F5" {SW}/>'
         f'<ellipse cx="50" cy="36" rx="6" ry="11" fill="#7B5CFF" {SW}/><ellipse cx="48" cy="32" rx="2" ry="4" fill="#FFFFFF"/>')
SCOUT = (f'<rect x="10" y="40" width="14" height="10" rx="4" fill="#2E9E5E" {SW}/><rect x="76" y="40" width="14" height="10" rx="4" fill="#2E9E5E" {SW}/>'
         f'<circle cx="50" cy="46" r="26" fill="#4BE38A" {SW}/><path d="M30 34 C38 26 62 26 70 34" fill="none" stroke="#2E9E5E" stroke-width="3"/>'
         f'<circle cx="50" cy="52" r="11" fill="#FFFFFF" {SW}/><circle cx="50" cy="56" r="5" fill="{INK}"/>')
GUNNER = (f'<rect x="45" y="72" width="10" height="18" rx="3" fill="#7A1E2B" {SW}/><path d="M50 84 L84 26 L64 34 L50 10 L36 34 L16 26 Z" fill="#FF4D5E" {SW}/>'
          f'<path d="M50 22 L50 70" stroke="#B3283A" stroke-width="3"/><ellipse cx="50" cy="44" rx="8" ry="10" fill="#FFD447" {SW}/>')
TWIN = (f'<path d="M24 66 L18 88" stroke="{INK}" stroke-width="11" stroke-linecap="round"/><path d="M24 66 L18 88" stroke="#5B1C7A" stroke-width="5" stroke-linecap="round"/>'
        f'<path d="M76 66 L82 88" stroke="{INK}" stroke-width="11" stroke-linecap="round"/><path d="M76 66 L82 88" stroke="#5B1C7A" stroke-width="5" stroke-linecap="round"/>'
        f'<path d="M50 80 L94 38 L74 16 L50 30 L26 16 L6 38 Z" fill="#C04DFF" {SW}/><path d="M20 38 L50 56 L80 38" fill="none" stroke="#7E25B0" stroke-width="3"/>'
        f'<circle cx="38" cy="40" r="6" fill="#FFD447" {SW}/><circle cx="62" cy="40" r="6" fill="#FFD447" {SW}/>')
ROCK_L = (f'<path d="M30 8 L70 10 L94 36 L90 70 L64 94 L28 90 L6 62 L10 26 Z" fill="#8A6A55" {SW}/><path d="M20 30 L40 22" stroke="#B08A6E" stroke-width="4" stroke-linecap="round"/>'
          f'<ellipse cx="62" cy="38" rx="11" ry="9" fill="#5C4536" {SW}/><ellipse cx="36" cy="64" rx="8" ry="7" fill="#5C4536" {SW}/><ellipse cx="70" cy="70" rx="5" ry="4" fill="#5C4536"/>')
ROCK_S = (f'<path d="M34 12 L72 18 L90 50 L70 86 L30 84 L10 52 Z" fill="#9C7A62" {SW}/><ellipse cx="56" cy="44" rx="9" ry="8" fill="#5C4536" {SW}/>'
          '<ellipse cx="34" cy="64" rx="5" ry="4" fill="#5C4536"/>')


def put(art, cx, cy, size, rot=0):
    s = size / 100
    return f'<g transform="translate({cx} {cy}) rotate({rot}) scale({s}) translate(-50 -50)">{art}</g>'


def pbullet(x, y, c, s=1.0):
    return (f'<rect x="{x - 6 * s}" y="{y - 3 * s}" width="{12 * s}" height="{24 * s}" rx="{6 * s}" fill="{c}" opacity="0.35"/>'
            f'<rect x="{x - 3 * s}" y="{y}" width="{6 * s}" height="{18 * s}" rx="{3 * s}" fill="{c}"/>')


def ebullet(x, y, s=1.0):
    return (f'<circle cx="{x}" cy="{y}" r="{14 * s}" fill="#FF4D5E" opacity="0.3"/>'
            f'<circle cx="{x}" cy="{y}" r="{7 * s}" fill="#FF4D5E" stroke="#FFFFFF" stroke-width="{2.5 * s}"/>')


def sparkle(x, y, r, c='#FFFFFF'):
    q = r * 0.25
    return f'<path d="M{x} {y - r} L{x + q} {y - q} L{x + r} {y} L{x + q} {y + q} L{x} {y + r} L{x - q} {y + q} L{x - r} {y} L{x - q} {y - q} Z" fill="{c}"/>'


# ---------------- icon: transparent, the Én Bạc ship tilted, two shots ahead, sparkles
icon = svg(256, 256,
           f'<g transform="rotate(-12 106 34)">{pbullet(106, 14, "#3EE6F0", 1.5)}</g>'
           + put(SWIFT, 132, 150, 184, -12)
           + sparkle(206, 60, 16, '#FFD447') + sparkle(40, 120, 11) + sparkle(214, 196, 9, '#3EE6F0'))
render('icon', icon, 256, 256)

# ---------------- cover 1350x900: nebula background (design bg 1), title, ship, enemies, meteors
W, H = 1350, 900
rnd = random.Random(10)
stars = ''.join(f'<circle cx="{rnd.uniform(0, W):.0f}" cy="{rnd.uniform(0, H):.0f}" r="{rnd.choice([1.2, 1.5, 2, 2.5, 3.5])}" fill="#FFFFFF" opacity="{rnd.uniform(0.35, 1):.2f}"/>' for _ in range(260))
stars += ''.join(sparkle(rnd.uniform(0, W), rnd.uniform(0, H), rnd.uniform(5, 9)) for _ in range(12))
defs = ('<defs>'
        '<radialGradient id="g1" cx="0.25" cy="0.3" r="0.6"><stop offset="0" stop-color="#FF5FA8" stop-opacity="0.55"/><stop offset="1" stop-color="#FF5FA8" stop-opacity="0"/></radialGradient>'
        '<radialGradient id="g2" cx="0.8" cy="0.68" r="0.55"><stop offset="0" stop-color="#7B5CFF" stop-opacity="0.65"/><stop offset="1" stop-color="#7B5CFF" stop-opacity="0"/></radialGradient>'
        '<radialGradient id="g3" cx="0.55" cy="0.12" r="0.35"><stop offset="0" stop-color="#3EE6F0" stop-opacity="0.3"/><stop offset="1" stop-color="#3EE6F0" stop-opacity="0"/></radialGradient>'
        '<radialGradient id="pad" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#3EE6F0" stop-opacity="0.45"/><stop offset="1" stop-color="#3EE6F0" stop-opacity="0"/></radialGradient>'
        '</defs>')
cx = W / 2
body = (defs + f'<rect width="{W}" height="{H}" fill="#160F3A"/>'
        f'<rect width="{W}" height="{H}" fill="url(#g1)"/><rect width="{W}" height="{H}" fill="url(#g2)"/><rect width="{W}" height="{H}" fill="url(#g3)"/>'
        + stars
        # ringed planet, right (inside the 900x675 safe area edge)
        + f'<circle cx="1010" cy="560" r="62" fill="#FF8A3D" {SW.replace("3", "5", 1)}/><circle cx="1022" cy="548" r="50" fill="#000000" opacity="0.18"/>'
        + '<ellipse cx="1010" cy="560" rx="112" ry="16" fill="none" stroke="#FFD447" stroke-width="5" transform="rotate(-14 1010 560)"/>'
        # title
        + f'<text x="{cx}" y="214" text-anchor="middle" font-family="Tektur" font-weight="900" font-size="96" fill="{INK}">BẮN <tspan>THIÊN HÀ</tspan></text>'
        + f'<text x="{cx}" y="206" text-anchor="middle" font-family="Tektur" font-weight="900" font-size="96" fill="#FFD447" stroke="{INK}" stroke-width="5" paint-order="stroke">BẮN <tspan fill="#FFFFFF">THIÊN HÀ</tspan></text>'
        # enemies + meteors
        + put(GUNNER, 410, 340, 130, -8) + put(TWIN, 935, 330, 160, 6) + put(SCOUT, 805, 450, 100)
        + put(ROCK_L, 380, 590, 160, -20) + put(ROCK_S, 520, 455, 64, 30)
        + ebullet(418, 430, 1.5) + ebullet(902, 430, 1.5) + ebullet(968, 430, 1.5)
        # explosion sparkles where a shot hits the scout
        + ''.join(f'<path d="M{805 + dx * 22} {505 + dy * 22} L{805 + dx * 48} {505 + dy * 48}" stroke="{c}" stroke-width="7" stroke-linecap="round"/>'
                  for dx, dy, c in ((1, 0, '#FFD447'), (-1, 0, '#FFD447'), (0.7, 0.7, '#FF5FA8'), (-0.7, 0.7, '#FF5FA8'), (0.7, -0.7, '#FF5FA8'), (-0.7, -0.7, '#FF5FA8')))
        + pbullet(cx, 470, '#3EE6F0', 1.6) + pbullet(cx, 530, '#3EE6F0', 1.6)
        # ship on its glow
        + f'<ellipse cx="{cx}" cy="670" rx="160" ry="160" fill="url(#pad)"/>'
        + put(SWIFT, cx, 660, 220))
render('cover', svg(W, H, body), W, H)
print('ok')
