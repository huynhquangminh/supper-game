"""Generate Đu Dây (game-13) catalog art: icon (256, transparent) and cover (3:2, 1350x900).
Same drawings as the approved design canvas https://claude.ai/artifact/YGYLG3CTgYTRGTNxhWSziF
(boards "Màn chơi" and "Nhân vật": chimney-sweep boy swinging from a power pole over old European roofs).
Needs rsvg-convert and the Playfair Display Black + Alegreya Sans ExtraBold fonts installed
(copies: app/assets/games/game-13/fonts/PlayfairDisplay-Black.ttf, AlegreyaSans-ExtraBold.ttf).
Output: app/assets/resources/catalog/game-13/{icon,cover}.png (+ icon.svg / cover.svg next to this script).
Cover rule (CLAUDE.md): main content inside the centre 2/3 width x 3/4 height (S5 crops a square, M4 crops 2:1).
"""
import os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../app/assets/resources/catalog/game-13')
os.makedirs(OUT, exist_ok=True)
INK = '#22201F'


def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'


def render(name, content, w, h):
    p = os.path.join(HERE, name + '.svg')
    with open(p, 'w', encoding='utf-8') as f:
        f.write(content)
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), p, '-o', os.path.join(OUT, name + '.png')], check=True)


# chimney-sweep boy, 200x240 box (canvas board "Nhân vật"), hand holding the rope at (146,96)
BOY = ('<line x1="70" y1="175" x2="46" y2="52" stroke="#8A6A45" stroke-width="5"/>'
       f'<g stroke="{INK}" stroke-width="4" stroke-linecap="round"><path d="M46 50 l-16 -6 M46 50 l-14 8 M46 50 l-4 -16 M46 50 l12 -12 M46 50 l16 2 M46 50 l4 16"/></g>'
       f'<path d="M90 170 V206 M110 170 V206" stroke="{INK}" stroke-width="10" stroke-linecap="round"/>'
       f'<rect x="74" y="106" width="52" height="68" rx="14" fill="#2E2E3A" stroke="{INK}" stroke-width="3"/>'
       '<path d="M78 120 L60 150 M122 118 L146 96" stroke="#2E2E3A" stroke-width="11" stroke-linecap="round"/>'
       f'<circle cx="100" cy="82" r="26" fill="#F2C49B" stroke="{INK}" stroke-width="3"/>'
       '<ellipse cx="112" cy="90" rx="7" ry="4" fill="#5A4E4E" opacity="0.5"/>'
       f'<circle cx="92" cy="80" r="3" fill="{INK}"/><circle cx="110" cy="80" r="3" fill="{INK}"/>'
       f'<path d="M94 94 Q101 99 108 94" stroke="{INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
       f'<rect x="82" y="30" width="36" height="32" fill="{INK}"/><rect x="72" y="58" width="56" height="8" rx="3" fill="{INK}"/>'
       f'<path d="M76 108 Q100 120 124 108 L124 116 Q100 128 76 116Z" fill="#C8553D" stroke="{INK}" stroke-width="2.5"/>'
       f'<path d="M114 116 L120 140 L108 138Z" fill="#C8553D" stroke="{INK}" stroke-width="2.5"/>')


def boy_at(px, py, rope_len, angle, scale):
    """Boy hanging from pivot (px,py): rope of rope_len, rotated `angle` degrees (positive = swung to the left)."""
    s = scale
    return (f'<g transform="rotate({angle} {px} {py})">'
            f'<line x1="{px}" y1="{py}" x2="{px}" y2="{py + rope_len}" stroke="#E9DCC0" stroke-width="{4 * s:.1f}"/>'
            f'<g transform="translate({px} {py + rope_len}) scale({s}) rotate(-36) translate(-146 -96)">{BOY}</g>'
            '</g>')


def house(x, w, top, wall, roof, roof_dark, wins, stroke=3):
    """Wall from `top` down to the bottom of the picture + a slanted roof cap above it."""
    g = (f'<rect x="{x}" y="{top}" width="{w}" height="2000" fill="{wall}" stroke="{INK}" stroke-width="{stroke}"/>'
         f'<polygon points="{x - 4},{top} {x + w + 4},{top} {x + w - 14},{top - 34} {x + 10},{top - 34}" fill="{roof}" stroke="{INK}" stroke-width="{stroke}" stroke-linejoin="round"/>'
         f'<path d="M{x + 6} {top - 12} H{x + w - 6} M{x + 2} {top - 23} H{x + w - 10}" stroke="{roof_dark}" stroke-width="{stroke * 0.7:.1f}"/>')
    for (wx, wy, lit) in wins:
        g += f'<rect x="{x + wx}" y="{top + wy}" width="30" height="40" fill="{"#F7C873" if lit else "#5A4050"}" stroke="{INK}" stroke-width="{stroke}"/>'
    return g


# ---------------- icon: sunset disc, roof corner, power pole, boy mid-swing
icon = svg(256, 256,
           '<defs><clipPath id="c"><circle cx="128" cy="128" r="118"/></clipPath>'
           '<linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E3B6E"/><stop offset="0.6" stop-color="#D9746A"/><stop offset="1" stop-color="#F3B562"/></linearGradient></defs>'
           '<g clip-path="url(#c)">'
           '<rect width="256" height="256" fill="url(#sk)"/>'
           '<circle cx="196" cy="70" r="22" fill="#FBE3A8"/>'
           '<path d="M0 200 L0 170 L30 170 L30 150 L50 150 L50 176 L210 176 L210 160 L256 160 L256 256 L0 256Z" fill="#7A4A6A" opacity="0.55"/>'
           + house(-20, 92, 206, '#EFC9A0', '#C8553D', '#9E3E2C', [], 4)
           + house(196, 90, 222, '#E9D3AE', '#4E5F73', '#3A4757', [], 4)
           + f'<rect x="128" y="44" width="9" height="230" fill="{INK}"/><rect x="110" y="54" width="44" height="7" rx="2" fill="{INK}"/>'
           f'<circle cx="132" cy="50" r="6" fill="#D9922E" stroke="{INK}" stroke-width="3"/>'
           '<path d="M92 150 A80 80 0 0 0 176 150" stroke="#FFF4DC" stroke-width="4" stroke-dasharray="8 9" fill="none"/>'
           + boy_at(132, 50, 78, 16, 0.56)
           + '</g>'
           f'<circle cx="128" cy="128" r="118" fill="none" stroke="{INK}" stroke-width="8"/>')
render('icon', icon, 256, 256)

# ---------------- cover 1350x900: sunset rooftops, pole in the middle, boy swinging across, name board
sky = ('<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E3B6E"/>'
       '<stop offset="0.55" stop-color="#D9746A"/><stop offset="1" stop-color="#F3B562"/></linearGradient></defs>'
       '<rect width="1350" height="900" fill="url(#sk)"/>'
       '<circle cx="1040" cy="210" r="70" fill="#FBE3A8"/>'
       '<path d="M0 560 L0 470 L60 470 L60 420 L110 420 L110 480 L200 480 L220 380 L240 480 L380 480 L380 440 L470 440 L470 500 L600 500 '
       'L600 420 L640 370 L680 420 L680 500 L820 500 L820 450 L920 450 L920 490 L1080 490 L1080 430 L1120 380 L1160 430 L1160 490 '
       'L1350 490 L1350 900 L0 900Z" fill="#7A4A6A" opacity="0.55"/>')
cover = svg(1350, 900,
            sky
            + house(-30, 420, 620, '#EFC9A0', '#C8553D', '#9E3E2C', [(60, 60, True), (190, 60, False), (320, 60, True), (60, 170, False), (190, 170, True)], 6)
            + f'<rect x="140" y="530" width="44" height="60" fill="#A14A35" stroke="{INK}" stroke-width="6"/><rect x="132" y="518" width="60" height="16" fill="#7D3726" stroke="{INK}" stroke-width="6"/>'
            + '<circle cx="170" cy="480" r="20" fill="#B7A6B4" opacity="0.7"/><circle cx="196" cy="440" r="28" fill="#B7A6B4" opacity="0.5"/>'
            + house(960, 420, 660, '#E9D3AE', '#4E5F73', '#3A4757', [(70, 60, False), (200, 60, True), (330, 60, False), (70, 170, True)], 6)
            + f'<rect x="1220" y="570" width="40" height="66" fill="#A14A35" stroke="{INK}" stroke-width="6"/>'
            # pole + wires
            + f'<rect x="668" y="150" width="16" height="800" fill="{INK}"/><rect x="618" y="172" width="116" height="12" rx="4" fill="{INK}"/>'
            f'<path d="M618 180 Q330 260 0 240 M734 180 Q1040 270 1350 250" stroke="{INK}" stroke-width="4" fill="none"/>'
            f'<circle cx="676" cy="162" r="12" fill="#D9922E" stroke="{INK}" stroke-width="5"/>'
            # swing arc + landing arrow
            '<path d="M420 520 A330 330 0 0 0 930 520" stroke="#FFF4DC" stroke-width="6" stroke-dasharray="16 16" fill="none"/>'
            '<path d="M930 520 Q990 560 1010 640" stroke="#FFF4DC" stroke-width="6" stroke-dasharray="16 16" fill="none"/>'
            + boy_at(676, 162, 300, 22, 1.35)
            # name board
            + '<g transform="rotate(-3 420 700)">'
              f'<rect x="248" y="634" width="400" height="170" rx="30" fill="{INK}"/>'
              f'<rect x="240" y="620" width="400" height="170" rx="28" fill="#FFF4DC" stroke="{INK}" stroke-width="8"/>'
              f'<text x="440" y="722" text-anchor="middle" font-family="Playfair Display" font-weight="900" font-size="88" fill="{INK}">Đu <tspan fill="#D9922E">Dây</tspan></text>'
              '<text x="440" y="764" text-anchor="middle" font-family="Alegreya Sans" font-weight="800" font-size="28" fill="#6B5A4A">Đu qua mái phố cổ</text>'
              '</g>')
render('cover', cover, 1350, 900)
print('ok', OUT)
