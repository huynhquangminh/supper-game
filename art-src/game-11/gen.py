"""Generate Lái Xee (game-11) catalog art: icon (256, transparent) and cover (3:2, 1350x900).
Same drawings as the approved design canvas https://claude.ai/artifact/PxSRoVHHqqHqqg4qDKU6ob
(page "Game · Nhìn từ trên xuống": công nông seen from above, red-dirt road).
Needs rsvg-convert and the Dela Gothic One + Mali fonts installed
(copies: app/assets/games/game-11/fonts/DelaGothicOne-Regular.ttf, Mali-Bold.ttf).
Output: app/assets/resources/catalog/game-11/{icon,cover}.png (+ icon.svg / cover.svg next to this script).
Cover rule (CLAUDE.md): main content inside the centre 2/3 width x 3/4 height (S5 crops a square, M4 crops 2:1).
"""
import math, os, random, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../app/assets/resources/catalog/game-11')
os.makedirs(OUT, exist_ok=True)

INK = '#1E1E1E'


def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'


def render(name, content, w, h):
    p = os.path.join(HERE, name + '.svg')
    with open(p, 'w', encoding='utf-8') as f:
        f.write(content)
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), p, '-o', os.path.join(OUT, name + '.png')], check=True)


def tractor(eng='#E8453C', eng_dark='#A73129', trailer='#2F7DD1', bend=0, smoke=True):
    """Công nông seen from above, nose up, in a 160x300 box; the front unit turns `bend` degrees around the hitch (80,150)."""
    g = f'<g stroke="{INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">'
    g += ('<g stroke="none" fill="#000" opacity="0.18"><rect x="20" y="46" width="134" height="56" rx="8"/>'
          '<rect x="34" y="156" width="110" height="140" rx="8"/></g>')
    # trailer
    g += ('<rect x="18" y="214" width="14" height="46" rx="4" fill="#2E2E2E"/><rect x="128" y="214" width="14" height="46" rx="4" fill="#2E2E2E"/>'
          f'<rect x="74" y="98" width="12" height="56" rx="3" fill="#3A3A3A"/>'
          f'<rect x="28" y="148" width="104" height="140" rx="9" fill="{trailer}"/>'
          '<rect x="37" y="157" width="86" height="122" rx="5" fill="#D9A066"/>'
          '<path d="M58 160 V276 M80 160 V276 M102 160 V276" stroke="#A86E37" stroke-width="2.5"/>'
          '<rect x="42" y="190" width="36" height="46" rx="13" fill="#EADBB8"/><path d="M52 194 H68" stroke-width="2.5"/>'
          '<rect x="42" y="232" width="36" height="44" rx="13" fill="#E2CFA4"/><path d="M52 236 H68" stroke-width="2.5"/>'
          '<circle cx="102" cy="208" r="15" fill="#3FAE5A"/><path d="M92 198 Q102 208 92 218 M102 194 V222 M112 198 Q102 208 112 218" stroke="#1F7A3A" stroke-width="2.5" fill="none"/>'
          '<circle cx="104" cy="252" r="15" fill="#3FAE5A"/><path d="M94 242 Q104 252 94 262 M104 238 V266 M114 242 Q104 252 114 262" stroke="#1F7A3A" stroke-width="2.5" fill="none"/>')
    # front unit
    g += f'<g transform="rotate({bend} 80 150)">'
    g += ('<rect x="34" y="60" width="92" height="10" rx="3" fill="#3A3A3A"/>'
          '<rect x="12" y="36" width="24" height="58" rx="6" fill="#2E2E2E"/>'
          '<path d="M14 44 H34 M14 53 H34 M14 62 H34 M14 71 H34 M14 80 H34 M14 89 H34" stroke="#5A5A5A" stroke-width="3"/>'
          '<rect x="124" y="36" width="24" height="58" rx="6" fill="#2E2E2E"/>'
          '<path d="M126 44 H146 M126 53 H146 M126 62 H146 M126 71 H146 M126 80 H146 M126 89 H146" stroke="#5A5A5A" stroke-width="3"/>'
          f'<path d="M62 100 L50 144 M98 100 L110 144" stroke="{INK}" stroke-width="9"/>'
          '<path d="M62 100 L50 144 M98 100 L110 144" stroke="#7A7A7A" stroke-width="4"/>'
          f'<rect x="46" y="28" width="68" height="74" rx="11" fill="{eng}"/>'
          '<rect x="113" y="46" width="8" height="32" rx="3" fill="#C9D2DC"/>'
          f'<rect x="56" y="42" width="48" height="40" rx="8" fill="{eng_dark}"/>'
          '<path d="M62 50 H76" stroke="#FFFFFF" stroke-width="3" opacity="0.6"/>'
          '<circle cx="80" cy="62" r="8" fill="#B8C1CC"/>'
          f'<rect x="60" y="20" width="40" height="10" rx="3" fill="{eng_dark}"/>'
          '<rect x="69" y="11" width="22" height="10" rx="4" fill="#FFE066"/>'
          '<circle cx="103" cy="34" r="6" fill="#3A3A3A"/>'
          f'<path d="M70 166 L50 146 M90 166 L110 146" stroke="{INK}" stroke-width="9"/>'
          '<path d="M70 166 L50 146 M90 166 L110 146" stroke="#8BD35A" stroke-width="4"/>'
          '<circle cx="50" cy="145" r="4.5" fill="#F5C28B" stroke-width="2.5"/><circle cx="110" cy="145" r="4.5" fill="#F5C28B" stroke-width="2.5"/>')
    if smoke:
        g += ('<g stroke-width="2.5"><circle cx="107" cy="58" r="7" fill="#8E8E8E" opacity="0.85"/>'
              '<circle cx="113" cy="82" r="10" fill="#A0A0A0" opacity="0.6"/><circle cx="104" cy="112" r="13" fill="#B4B4B4" opacity="0.4"/></g>')
    g += '</g>'
    # driver's hat on top
    g += ('<circle cx="80" cy="168" r="21" fill="#F3D27A"/><circle cx="80" cy="168" r="12" fill="none" stroke="#C9A24A" stroke-width="2"/>'
          '<path d="M80 149 V156 M80 180 V187 M61 168 H68 M92 168 H99 M67 155 L72 160 M88 176 L93 181 M93 155 L88 160 M72 176 L67 181" stroke="#C9A24A" stroke-width="2"/>'
          '<circle cx="80" cy="168" r="2.5" fill="#C9A24A" stroke="none"/>')
    return g + '</g>'


def place(art, cx, cy, scale, rot):
    """Put a 160x300 sprite with its centre (80,150) at (cx,cy)."""
    return f'<g transform="translate({cx} {cy}) rotate({rot}) scale({scale}) translate(-80 -150)">{art}</g>'


def road(d, w):
    return (f'<path d="{d}" stroke="{INK}" stroke-width="{w + 8}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="{d}" stroke="#C4553A" stroke-width="{w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="{d}" stroke="#A84630" stroke-width="{w * 0.6:.1f}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="{d}" stroke="#C4553A" stroke-width="{w * 0.45:.1f}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')


def puff(x, y, r, op):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="#B4B4B4" opacity="{op}" stroke="{INK}" stroke-width="2.5"/>'


# ---------------- icon: transparent, a short bend of red-dirt road, the công nông leaning into the turn
icon = svg(256, 256,
           road('M58 232 C70 150 120 96 214 70', 92)
           + puff(64, 214, 9, 0.5) + puff(52, 238, 12, 0.35)
           + place(tractor(bend=-14, smoke=False), 132, 138, 0.62, 38))
render('icon', icon, 256, 256)

# ---------------- cover 1350x900: coffee hills, S-shaped red-dirt road, công nông mid-turn, name board
random.seed(11)
bushes = ''
for row, y in enumerate(range(-20, 940, 64)):
    for x in range(-20 + (row % 2) * 32, 1380, 64):
        bushes += f'<circle cx="{x + random.uniform(-6, 6):.0f}" cy="{y + random.uniform(-6, 6):.0f}" r="21" fill="#3E7A35"/>'
road_d = 'M470 980 C470 760 930 760 930 520 C930 300 560 330 560 120 C560 20 640 -40 700 -80'
cover = svg(1350, 900,
            '<rect width="1350" height="900" fill="#7DB356"/>'
            f'<g stroke="{INK}" stroke-width="4">{bushes}</g>'
            + road(road_d, 170)
            + puff(930, 404, 16, 0.5) + puff(972, 428, 22, 0.35) + puff(1016, 452, 28, 0.25)
            + place(tractor(bend=14), 745, 316, 1.1, -63)
            # name board (centre-left, inside the safe area)
            + '<g transform="rotate(-3 480 640)">'
              f'<rect x="258" y="534" width="460" height="200" rx="34" fill="{INK}"/>'
              f'<rect x="250" y="520" width="460" height="200" rx="30" fill="#FFF6E3" stroke="{INK}" stroke-width="8"/>'
              '<text x="480" y="636" text-anchor="middle" font-family="Dela Gothic One" font-size="84" fill="#1E1E1E">Lái <tspan fill="#C4553A">Xee</tspan></text>'
              '<text x="480" y="684" text-anchor="middle" font-family="Mali" font-weight="700" font-size="24" fill="#6B6257">Lái xe trên những con đường quen</text>'
              '</g>')
render('cover', cover, 1350, 900)
print('ok', OUT)
