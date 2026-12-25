"""Generate Rượt Đuổi (game-15) catalog art: icon (256, transparent) and cover (3:2, 1350x900).
Same drawings as the approved design canvas https://claude.ai/artifact/FLgSeTSHyy5pB5f3HamS3g
(board A: player cars, board B: police cars, board F: explosion).
Needs rsvg-convert and the Anton font installed (copy: app/assets/games/game-15/fonts/Anton-Regular.ttf).
Output: app/assets/resources/catalog/game-15/{icon,cover}.png (+ icon.svg / cover.svg next to this script).
Cover rule (CLAUDE.md): main content inside the centre 2/3 width x 3/4 height (S5 crops a square, M4 crops 2:1).
"""
import os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../app/assets/resources/catalog/game-15')
os.makedirs(OUT, exist_ok=True)
INK = '#111318'


def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'


def render(name, content, w, h):
    p = os.path.join(HERE, name + '.svg')
    with open(p, 'w', encoding='utf-8') as f:
        f.write(content)
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), p, '-o', os.path.join(OUT, name + '.png')], check=True)


def player():
    """Bán Tải (first car of the line-up since 2026-12-24), 80x150 box, nose up. Same shapes as CARS.pickup in RuotDuoi.ts."""
    return (f'<g stroke="{INK}" stroke-width="3" stroke-linejoin="round">'
            '<rect x="3" y="22" width="10" height="26" rx="3" fill="#1A1A1A"/><rect x="67" y="22" width="10" height="26" rx="3" fill="#1A1A1A"/>'
            '<rect x="3" y="104" width="10" height="26" rx="3" fill="#1A1A1A"/><rect x="67" y="104" width="10" height="26" rx="3" fill="#1A1A1A"/>'
            '<rect x="11" y="6" width="58" height="140" rx="12" fill="#2A9D8F"/>'
            '<path d="M17 30 L63 30 L59 44 L21 44 Z" fill="#2B3A4A"/>'
            '<rect x="19" y="44" width="42" height="28" rx="5" fill="#23877B"/>'
            '<rect x="17" y="80" width="46" height="60" rx="4" fill="#1C6F65"/>'
            '<rect x="21" y="86" width="18" height="18" rx="2" fill="#C98B4E"/><rect x="41" y="96" width="18" height="18" rx="2" fill="#C98B4E"/>'
            '<rect x="23" y="116" width="18" height="18" rx="2" fill="#B57A40"/></g>'
            '<rect x="17" y="8" width="46" height="5" rx="2" fill="#D9DDE3"/>'
            '<ellipse cx="21" cy="16" rx="5" ry="3" fill="#FFE27A"/><ellipse cx="59" cy="16" rx="5" ry="3" fill="#FFE27A"/>')


def police():
    """Patrol car, 80x150 box, nose up, light bar glowing."""
    return (f'<g stroke="{INK}" stroke-width="3" stroke-linejoin="round">'
            '<rect x="4" y="24" width="9" height="24" rx="3" fill="#1A1A1A"/><rect x="67" y="24" width="9" height="24" rx="3" fill="#1A1A1A"/>'
            '<rect x="4" y="102" width="9" height="24" rx="3" fill="#1A1A1A"/><rect x="67" y="102" width="9" height="24" rx="3" fill="#1A1A1A"/>'
            '<rect x="11" y="6" width="58" height="140" rx="16" fill="#F4F6FA"/>'
            '<rect x="11" y="56" width="10" height="50" fill="#1D3F8F"/><rect x="59" y="56" width="10" height="50" fill="#1D3F8F"/>'
            '<path d="M18 42 Q40 34 62 42 L58 56 L22 56 Z" fill="#2B3A4A"/>'
            '<rect x="23" y="56" width="34" height="44" rx="6" fill="#E3E7EE"/>'
            '<path d="M22 100 L58 100 L61 112 L19 112 Z" fill="#2B3A4A"/>'
            '<rect x="22" y="72" width="18" height="9" rx="2" fill="#E63946"/><rect x="40" y="72" width="18" height="9" rx="2" fill="#2F7DFF"/></g>'
            '<circle cx="31" cy="76" r="16" fill="#E63946" opacity=".35"/><circle cx="49" cy="76" r="16" fill="#2F7DFF" opacity=".35"/>')


def car_at(body, x, y, s, rot):
    return f'<g transform="translate({x} {y}) rotate({rot}) scale({s}) translate(-40 -75)"><ellipse cx="43" cy="80" rx="34" ry="70" fill="#000" opacity=".22"/>{body}</g>'


def burst(x, y, s):
    return (f'<g transform="translate({x} {y}) scale({s})">'
            f'<path d="M0 -58 L14 -22 L52 -30 L24 0 L50 30 L12 20 L0 56 L-12 20 L-50 30 L-24 0 L-52 -30 L-14 -22 Z" fill="#FFC93C" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>'
            '<path d="M0 -34 L8 -12 L30 -16 L14 0 L28 18 L6 12 L0 32 L-6 12 L-28 18 L-14 0 L-30 -16 L-8 -12 Z" fill="#FF6B2C"/></g>')


# ---------------------------------------------------------------- icon: car fleeing, police behind, burst
icon = (car_at(police(), 78, 188, 0.6, 18) + car_at(police(), 176, 196, 0.56, -22) + burst(70, 92, 0.55)
        + car_at(player(), 150, 98, 0.78, 28))
render('icon', svg(256, 256, icon), 256, 256)

# ---------------------------------------------------------------- cover: desert chase
W, H = 1350, 900
bg = ('<rect width="1350" height="900" fill="#E9C27A"/>'
      '<path d="M0 220 Q300 300 620 200 T1350 260" stroke="#D9AE62" stroke-width="90" fill="none"/>'
      '<path d="M0 720 Q360 640 720 740 T1350 680" stroke="#D9AE62" stroke-width="120" fill="none"/>'
      '<path d="M690 470 Q640 640 520 760 Q450 830 390 900" stroke="#C99F55" stroke-width="10" stroke-dasharray="22 16" fill="none"/>'
      '<path d="M750 470 Q700 640 580 760 Q510 830 450 900" stroke="#C99F55" stroke-width="10" stroke-dasharray="22 16" fill="none"/>'
      f'<g stroke="{INK}" stroke-width="5" stroke-linejoin="round">'
      '<rect x="210" y="380" width="30" height="96" rx="15" fill="#4E9A3E"/><rect x="180" y="410" width="24" height="46" rx="12" fill="#4E9A3E"/><rect x="246" y="398" width="24" height="40" rx="12" fill="#4E9A3E"/>'
      '<ellipse cx="1130" cy="420" rx="60" ry="42" fill="#B98A4E"/><ellipse cx="1120" cy="408" rx="24" ry="14" fill="#CFA064"/>'
      '<ellipse cx="1180" cy="760" rx="40" ry="28" fill="#B98A4E"/></g>')
title = (f'<text x="675" y="250" text-anchor="middle" font-family="Anton" font-size="128" fill="#FF9F1C" stroke="{INK}" stroke-width="16" '
         'stroke-linejoin="round" paint-order="stroke fill">RƯỢT ĐUỔI</text>')
scene = (car_at(police(), 540, 730, 1.15, 22) + car_at(police(), 860, 735, 1.1, -18) + car_at(police(), 990, 600, 1.0, -40)
         + burst(410, 540, 1.5) + car_at(player(), 700, 500, 1.45, 14))
render('cover', svg(W, H, bg + scene + title), W, H)
print('ok', OUT)
