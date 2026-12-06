"""Generate Xe Đôi (game-05, was "2Car") catalog art: icon (256, transparent) and cover (3:2, 1350x900).
Needs rsvg-convert and the Chakra Petch Bold Italic font installed (copy: app/assets/games/game-05/fonts/).
Output: app/assets/resources/catalog/game-05/{icon,cover}.png (+ icon.svg / cover.svg next to this script).
Cover rule (CLAUDE.md): main content inside the centre 2/3 width x 3/4 height (S5 crops a square, M4 crops 2:1).
Same look as the approved design canvas "2Car — Lớp chính" (artboards 9 · Icon, 10 · Ảnh bìa), approved 2026-11-22.
"""
import os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../app/assets/resources/catalog/game-05')
os.makedirs(OUT, exist_ok=True)

O, GLASS = '#0E1220', '#16203A'
ROAD, ROAD_DARK, DIVIDER, LANE, PAPER = '#1D2640', '#141B30', '#FFC845', '#8FA3C7', '#E9EDF5'
CAR_L, CAR_R = '#FF6B3D', '#2BC4E8'


def svg(w, h, body, vw=None, vh=None):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" '
            f'viewBox="0 0 {vw or w} {vh or h}">{body}</svg>')


def render(name, content, w, h):
    p = os.path.join(HERE, name + '.svg')
    with open(p, 'w', encoding='utf-8') as f:
        f.write(content)
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), p, '-o', os.path.join(OUT, name + '.png')], check=True)


def g(x, y, s, body, rot=0, cx=0, cy=0):
    r = f' rotate({rot} {cx} {cy})' if rot else ''
    return f'<g transform="translate({x:.1f} {y:.1f}) scale({s}){r}">{body}</g>'


# ---- sprites (local coordinates, same drawings as the canvas) ----
def car(c, blink=None, roof=''):
    b = ''
    if blink:
        x = 4 if blink == 'L' else 42
        b = (f'<circle cx="{x}" cy="8" r="7" fill="#FFB020" opacity=".35"/>'
             f'<circle cx="{x}" cy="8" r="3.5" fill="#FFB020" stroke="{O}" stroke-width="1.5"/>')
    return (f'<rect x="7" y="8" width="36" height="74" rx="12" fill="{O}" opacity=".35"/>'
            f'<rect x="1" y="26" width="7" height="8" rx="2" fill="{c}" stroke="{O}" stroke-width="2"/>'
            f'<rect x="38" y="26" width="7" height="8" rx="2" fill="{c}" stroke="{O}" stroke-width="2"/>'
            f'<rect x="5" y="3" width="36" height="74" rx="12" fill="{c}" stroke="{O}" stroke-width="3"/>'
            f'<rect x="20" y="7" width="6" height="16" rx="2" fill="#FFFFFF" opacity=".45"/>'
            f'<path d="M10 29 Q23 23 36 29 L34 40 L12 40 Z" fill="{GLASS}" stroke="{O}" stroke-width="2"/>'
            f'<rect x="12" y="41" width="22" height="16" rx="4" fill="#FFFFFF" fill-opacity=".22" stroke="{O}" stroke-width="2"/>'
            f'<path d="M12 58 L34 58 L32 66 L14 66 Z" fill="{GLASS}" stroke="{O}" stroke-width="2"/>'
            f'<rect x="8" y="5" width="8" height="5" rx="2" fill="#FFF3B0" stroke="{O}" stroke-width="1"/>'
            f'<rect x="30" y="5" width="8" height="5" rx="2" fill="#FFF3B0" stroke="{O}" stroke-width="1"/>'
            f'<rect x="8" y="71" width="8" height="4" rx="1.5" fill="#FF3B3B"/>'
            f'<rect x="30" y="71" width="8" height="4" rx="1.5" fill="#FF3B3B"/>{roof}{b}')


def taxi():
    roof = (f'<rect x="14" y="44" width="18" height="9" rx="2" fill="#FFFFFF" stroke="{O}" stroke-width="2"/>'
            f'<rect x="16" y="46" width="4" height="5" fill="{O}"/><rect x="24" y="46" width="4" height="5" fill="{O}"/>')
    return car('#FFC93C', roof=roof)


def bus():  # 50 x 150
    win = ''.join(f'<rect x="3" y="{36 + i * 20}" width="4" height="14" rx="1" fill="{GLASS}"/>'
                  f'<rect x="43" y="{36 + i * 20}" width="4" height="14" rx="1" fill="{GLASS}"/>' for i in range(5))
    return (f'<rect x="7" y="8" width="40" height="142" rx="8" fill="{O}" opacity=".35"/>'
            f'<rect x="3" y="3" width="44" height="142" rx="9" fill="#F0F4F8"/>'
            f'<path d="M8 8 L42 8 L40 24 L10 24 Z" fill="{GLASS}" stroke="{O}" stroke-width="2"/>'
            f'<rect x="3" y="28" width="44" height="7" fill="#2F9E8F"/>{win}'
            f'<rect x="14" y="48" width="22" height="16" rx="3" fill="#C9D3E6" stroke="{O}" stroke-width="2"/>'
            f'<rect x="14" y="96" width="22" height="16" rx="3" fill="#C9D3E6" stroke="{O}" stroke-width="2"/>'
            f'<rect x="3" y="128" width="44" height="7" fill="#2F9E8F"/>'
            f'<rect x="8" y="4" width="7" height="3" rx="1" fill="#FFF3B0"/><rect x="35" y="4" width="7" height="3" rx="1" fill="#FFF3B0"/>'
            f'<rect x="3" y="3" width="44" height="142" rx="9" fill="none" stroke="{O}" stroke-width="3"/>')


def moto():  # 24 x 54
    return (f'<ellipse cx="13" cy="30" rx="9" ry="24" fill="{O}" opacity=".3"/>'
            f'<rect x="9" y="1" width="6" height="12" rx="3" fill="#2B2F3A" stroke="{O}" stroke-width="2"/>'
            f'<rect x="8" y="10" width="8" height="34" rx="4" fill="#E8384F" stroke="{O}" stroke-width="2.5"/>'
            f'<line x1="1" y1="15" x2="23" y2="15" stroke="{O}" stroke-width="3" stroke-linecap="round"/>'
            f'<rect x="4" y="20" width="16" height="14" rx="6" fill="#4C6EF5" stroke="{O}" stroke-width="2"/>'
            f'<circle cx="12" cy="27" r="7" fill="#FFFFFF" stroke="{O}" stroke-width="2.5"/>'
            f'<rect x="8" y="23" width="8" height="4" rx="1.5" fill="{GLASS}"/>'
            f'<rect x="9" y="42" width="6" height="11" rx="3" fill="#2B2F3A" stroke="{O}" stroke-width="2"/>'
            f'<rect x="10" y="2" width="4" height="3" rx="1" fill="#FFF3B0"/>')


def pothole():  # 56 x 44
    return (f'<path d="M6 20 L11 8 L22 4 L33 6 L46 5 L52 15 L50 28 L44 38 L30 41 L16 39 L7 31 Z" fill="#33405F" stroke="{O}" stroke-width="2.5" stroke-linejoin="round"/>'
            f'<path d="M12 21 L16 12 L25 9 L35 11 L44 11 L47 19 L44 29 L36 34 L24 35 L15 31 Z" fill="#070B16" stroke="{O}" stroke-width="2" stroke-linejoin="round"/>'
            f'<path d="M15 26 Q28 32 42 24" fill="none" stroke="#1A2238" stroke-width="3" stroke-linecap="round"/>'
            f'<path d="M6 20 L0 17 M52 15 L57 11 M44 38 L48 44 M11 8 L8 2" stroke="{O}" stroke-width="2" stroke-linecap="round"/>'
            f'<circle cx="49" cy="35" r="2" fill="#5B6A8C"/><circle cx="4" cy="27" r="1.6" fill="#5B6A8C"/>')


def cone():  # 42 x 42
    return (f'<rect x="5" y="7" width="34" height="34" rx="6" fill="{O}" opacity=".35"/>'
            f'<rect x="3" y="3" width="34" height="34" rx="6" fill="#FF8A1F" stroke="{O}" stroke-width="3"/>'
            f'<circle cx="20" cy="20" r="11" fill="#FFFFFF" stroke="{O}" stroke-width="2.5"/>'
            f'<circle cx="20" cy="20" r="6" fill="#FF8A1F" stroke="{O}" stroke-width="2.5"/>')


def dashes(x, w, h, on, period, color=LANE, op=1):
    return ''.join(f'<rect x="{x}" y="{y}" width="{w}" height="{on}" fill="{color}" opacity="{op}"/>'
                   for y in range(0, h, period))


def crosswalk(x0, x1, y, h, stripe=16, gap=14):
    out = (f'<rect x="{x0}" y="{y - 14}" width="{x1 - x0}" height="{h + 28}" fill="{ROAD}"/>'
           f'<rect x="{x0}" y="{y - 14}" width="{x1 - x0}" height="4" fill="{PAPER}" opacity=".8"/>'
           f'<rect x="{x0}" y="{y + h + 10}" width="{x1 - x0}" height="4" fill="{PAPER}" opacity=".8"/>')
    x = x0 + 6
    while x + stripe <= x1 - 6:
        out += f'<rect x="{x}" y="{y}" width="{stripe}" height="{h}" fill="{PAPER}" opacity=".88"/>'
        x += stripe + gap
    return out


def wordmark(cx, base, size, sw, sh):
    t = (f'font-family="Chakra Petch" font-weight="700" font-style="italic" font-size="{size}" '
         f'text-anchor="middle" letter-spacing="{-0.02 * size:.1f}"')
    # official name "Xe Đôi" (user 2026-12-04), was the temporary "2Car"
    spans = f'<tspan fill="{CAR_L}">Xe</tspan><tspan fill="{CAR_R}" dx="{0.22 * size:.0f}">Đôi</tspan>'
    shadow = (f'<text x="{cx}" y="{base + sh}" {t} fill="{O}" stroke="{O}" stroke-width="{sw * 2}" '
              f'stroke-linejoin="round">Xe<tspan dx="{0.22 * size:.0f}">Đôi</tspan></text>')
    main = (f'<text x="{cx}" y="{base}" {t} stroke="{O}" stroke-width="{sw * 2}" stroke-linejoin="round" '
            f'paint-order="stroke fill">{spans}</text>')
    return shadow + main


# ---- icon (256, transparent outside the badge) ----
def icon():
    stripes = ''.join(f'<rect x="{30 + i * 22}" y="44" width="13" height="30" fill="{PAPER}" opacity=".9"/>' for i in range(10))
    body = ('<defs><clipPath id="ic"><circle cx="128" cy="124" r="100"/></clipPath></defs>'
            f'<circle cx="128" cy="134" r="118" fill="{O}"/>'
            f'<circle cx="128" cy="124" r="118" fill="{O}"/>'
            '<circle cx="128" cy="124" r="111" fill="#F6F8FC"/>'
            f'<circle cx="128" cy="124" r="101" fill="{O}"/>'
            f'<g clip-path="url(#ic)"><rect x="0" y="0" width="256" height="256" fill="{ROAD}"/>'
            f'<rect x="78" y="0" width="5" height="256" fill="{LANE}" opacity=".8"/>'
            f'<rect x="173" y="0" width="5" height="256" fill="{LANE}" opacity=".8"/>'
            f'<rect x="120" y="0" width="16" height="256" fill="{ROAD_DARK}"/>'
            f'<rect x="122" y="0" width="5" height="256" fill="{DIVIDER}"/><rect x="129" y="0" width="5" height="256" fill="{DIVIDER}"/>'
            f'<rect x="20" y="34" width="216" height="50" fill="{ROAD}"/>' + stripes +
            g(70, 104, 1.25, car(CAR_L)) +
            g(150, 96, 1.25, car(CAR_R), rot=-10, cx=23, cy=41) +
            f'</g><circle cx="128" cy="124" r="101" fill="none" stroke="{O}" stroke-width="5"/>')
    return svg(256, 256, body)


# ---- cover (designed at 900 x 600, rendered 1350 x 900) ----
def cover():
    X0, LW = 230, 110
    L = [X0 + LW * i + LW / 2 for i in range(4)]
    b = ['<rect width="900" height="600" fill="#232C45"/>']
    roofs = [(0, 0, 190, 150, '#3B4A6B'), (0, 170, 170, 170, '#4E3F6E'), (0, 360, 195, 120, '#2F5560'), (0, 500, 180, 100, '#3B4A6B'),
             (712, 0, 188, 120, '#2F5560'), (728, 140, 172, 190, '#3B4A6B'), (708, 350, 192, 140, '#4E3F6E'), (725, 510, 175, 90, '#2F5560')]
    for x, y, w, h, c in roofs:
        b.append(f'<rect x="{x + 2}" y="{y + 2}" width="{w - 4}" height="{h - 4}" rx="5" fill="{c}" stroke="{O}" stroke-width="4"/>')
        b.append(f'<rect x="{x + w * 0.55 + 1.5:.0f}" y="{y + 19.5}" width="23" height="17" rx="2" fill="#C9D3E6" stroke="{O}" stroke-width="3"/>')
        wx = x + 22 if x == 0 else x + 30
        b.append(f'<rect x="{wx + 1.5}" y="{y + h - 38.5}" width="13" height="13" fill="#FFE08A" stroke="{O}" stroke-width="3"/>')
    for sx in (196, 670):
        b.append(f'<rect x="{sx}" y="0" width="34" height="600" fill="#4A5675"/>')
        b.append(f'<rect x="{sx}" y="0" width="4" height="600" fill="{O}"/><rect x="{sx + 30}" y="0" width="4" height="600" fill="{O}"/>')
        for ly in (40, 240, 440):
            b.append(f'<circle cx="{sx + 17}" cy="{ly + 17}" r="31" fill="#FFE08A" opacity=".22"/>')
            b.append(f'<circle cx="{sx + 17}" cy="{ly + 17}" r="6.5" fill="#FFF3B0" stroke="{O}" stroke-width="3"/>')
    b.append(f'<rect x="{X0}" y="0" width="440" height="600" fill="{ROAD}"/>')
    for dx in (X0 + LW - 2, X0 + 3 * LW - 2):
        b.append(dashes(dx, 4, 600, 44, 82))
    b.append(f'<rect x="{X0 + 212}" y="0" width="16" height="600" fill="{ROAD_DARK}"/>')
    b.append(f'<rect x="{X0 + 214}" y="0" width="4" height="600" fill="{DIVIDER}"/><rect x="{X0 + 222}" y="0" width="4" height="600" fill="{DIVIDER}"/>')
    b.append(crosswalk(X0, X0 + 440, 478, 58))
    b.append(g(L[2] - 26, -30, 52 / 50, bus()))
    b.append(g(L[1] - 30, 214, 60 / 46, taxi()))
    b.append(g(L[0] - 36, 250, 72 / 56, pothole()))
    b.append(g(L[3] - 16, 190, 32 / 24, moto()))
    b.append(g(L[0] - 24, 40, 48 / 42, cone()))
    b.append(g(L[0] - 30, 372, 60 / 46, car(CAR_L)))
    rx = (L[3] + L[2]) / 2
    b.append(g(rx - 30, 372, 60 / 46, car(CAR_R), rot=-12, cx=23, cy=41))
    for x, c in ((L[0], CAR_L), (rx, CAR_R)):
        b.append(f'<rect x="{x - 5:.0f}" y="486" width="10" height="34" rx="5" fill="{c}" opacity=".5"/>')
    b.append(wordmark(450, 197, 120, 9, 9))
    return svg(1350, 900, ''.join(b), 900, 600)


if __name__ == '__main__':
    render('icon', icon(), 256, 256)
    render('cover', cover(), 1350, 900)
    print('done ->', OUT)
