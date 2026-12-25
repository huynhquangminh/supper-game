"""Generate Đẩy Thùng (game-18) catalog art: icon (256, transparent) and cover (3:2, 1350x900).
Same drawings as the design canvas https://claude.ai/artifact/NNLGTRqiEHPJte3KQx5LRv
Needs rsvg-convert and the Rowdies Bold font installed (Google Fonts, SIL OFL).
Output: app/assets/resources/catalog/game-18/{icon,cover}.png (+ icon.svg / cover.svg next to this script).
Cover rule (CLAUDE.md): main content inside the centre 2/3 width x 3/4 height (S5 crops a square, M4 crops 2:1).
"""
import os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../app/assets/resources/catalog/game-18')
os.makedirs(OUT, exist_ok=True)
INK = '#0F1118'
_uid = 0

# Sprites exported from the canvas (one 100x100 tile each).
SPRITE = {
 "miner_push": "<path d=\"M78 90A28 9 0 0 1 22 90A28 9 0 0 1 78 90Z\" fill=\"#080a10\" fill-opacity=\"0.45\"/><path d=\"M38.5 70L47.5 70A3 3 0 0 1 50.5 73L50.5 81A3 3 0 0 1 47.5 84L38.5 84A3 3 0 0 1 35.5 81L35.5 73A3 3 0 0 1 38.5 70Z\" fill=\"#335a92\"/><path d=\"M38.5 70L47.5 70A3 3 0 0 1 50.5 73L50.5 81A3 3 0 0 1 47.5 84L38.5 84A3 3 0 0 1 35.5 81L35.5 73A3 3 0 0 1 38.5 70Z\" fill=\"none\" stroke=\"#0f1118\" stroke-width=\"4.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M38.5 81L51.5 81A4 4 0 0 1 55.5 85L55.5 87A4 4 0 0 1 51.5 91L38.5 91A4 4 0 0 1 34.5 87L34.5 85A4 4 0 0 1 38.5 81Z\" fill=\"#4a3324\"/><path d=\"M38.5 81L51.5 81A4 4 0 0 1 55.5 85L55.5 87A4 4 0 0 1 51.5 91L38.5 91A4 4 0 0 1 34.5 87L34.5 85A4 4 0 0 1 38.5 81Z\" fill=\"none\" stroke=\"#0f1118\" stroke-width=\"4.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M52.5 70L61.5 70A3 3 0 0 1 64.5 73L64.5 81A3 3 0 0 1 61.5 84L52.5 84A3 3 0 0 1 49.5 81L49.5 73A3 3 0 0 1 52.5 70Z\" fill=\"#335a92\"/><path d=\"M52.5 70L61.5 70A3 3 0 0 1 64.5 73L64.5 81A3 3 0 0 1 61.5 84L52.5 84A3 3 0 0 1 49.5 81L49.5 73A3 3 0 0 1 52.5 70Z\" fill=\"none\" stroke=\"#0f1118\" stroke-width=\"4.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M52.5 81L65.5 81A4 4 0 0 1 69.5 85L69.5 87A4 4 0 0 1 65.5 91L52.5 91A4 4 0 0 1 48.5 87L48.5 85A4 4 0 0 1 52.5 81Z\" fill=\"#4a3324\"/><path d=\"M52.5 81L65.5 81A4 4 0 0 1 69.5 85L69.5 87A4 4 0 0 1 65.5 91L52.5 91A4 4 0 0 1 48.5 87L48.5 85A4 4 0 0 1 52.5 81Z\" fill=\"none\" stroke=\"#0f1118\" stroke-width=\"4.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M43 40L6 67\" fill=\"none\" stroke=\"#0f1118\" stroke-width=\"10\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M43 40L6 67\" fill=\"none\" stroke=\"#9a6636\" stroke-width=\"5.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M-3 47Q-3 76 23 81Q4 66 -3 47Z\" fill=\"#b4bed2\"/><path d=\"M-3 47Q-3 76 23 81Q4 66 -3 47Z\" fill=\"none\" stroke=\"#0f1118\" stroke-width=\"4.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M42 44L58 44A10 10 0 0 1 68 54L68 67A10 10 0 0 1 58 77L42 77A10 10 0 0 1 32 67L32 54A10 10 0 0 1 42 44Z\" fill=\"#c9503a\"/><path d=\"M42 44L58 44A10 10 0 0 1 68 54L68 67A10 10 0 0 1 58 77L42 77A10 10 0 0 1 32 67L32 54A10 10 0 0 1 42 44Z\" fill=\"none\" stroke=\"#0f1118\" stroke-width=\"4.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><clipPath id=\"@ID@c1\"><path d=\"M42 46L58 46A8 8 0 0 1 66 54L66 67A8 8 0 0 1 58 75L42 75A8 8 0 0 1 34 67L34 54A8 8 0 0 1 42 46Z\"/></clipPath><g clip-path=\"url(#@ID@c1)\"><path d=\"M32 60L68 60L68 80L32 80Z\" fill=\"#3f6fb0\"/><path d=\"M38 52L62 52L62 62L38 62Z\" fill=\"#3f6fb0\"/><path d=\"M35 44L40.5 44L40.5 64L35 64Z\" fill=\"#3f6fb0\"/><path d=\"M59.5 44L65 44L65 64L59.5 64Z\" fill=\"#3f6fb0\"/><path d=\"M39.95 56A2.2 2.2 0 0 1 35.55 56A2.2 2.2 0 0 1 39.95 56Z\" fill=\"#ffd75e\"/><path d=\"M64.45 56A2.2 2.2 0 0 1 60.05 56A2.2 2.2 0 0 1 64.45 56Z\" fill=\"#ffd75e\"/></g><path d=\"M50 55L88 55\" fill=\"none\" stroke=\"#0f1118\" stroke-width=\"17\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M50 55L88 55\" fill=\"none\" stroke=\"#c9503a\" stroke-width=\"10\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M95 55A7 7 0 0 1 81 55A7 7 0 0 1 95 55Z\" fill=\"#e0a24a\"/><path d=\"M95 55A7 7 0 0 1 81 55A7 7 0 0 1 95 55Z\" fill=\"none\" stroke=\"#0f1118\" stroke-width=\"4.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M72.5 30A22.5 22.5 0 0 1 27.5 30A22.5 22.5 0 0 1 72.5 30Z\" fill=\"#f0b98a\"/><path d=\"M72.5 30A22.5 22.5 0 0 1 27.5 30A22.5 22.5 0 0 1 72.5 30Z\" fill=\"none\" stroke=\"#0f1118\" stroke-width=\"4.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M64.7 34.5A2.7 3.6 0 0 1 59.3 34.5A2.7 3.6 0 0 1 64.7 34.5Z\" fill=\"#0f1118\"/><path d=\"M68.78 41.27A7 4 -14.32 0 1 55.22 44.73A7 4 -14.32 0 1 68.78 41.27Z\" fill=\"#6b3f22\"/><path d=\"M25 28A25 25 0 0 1 50 3A25 25 0 0 1 75 28Z\" fill=\"#ffc233\"/><path d=\"M25 28A25 25 0 0 1 50 3A25 25 0 0 1 75 28Z\" fill=\"none\" stroke=\"#0f1118\" stroke-width=\"4.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M49.5 4L50.5 4A3 3 0 0 1 53.5 7L53.5 21A3 3 0 0 1 50.5 24L49.5 24A3 3 0 0 1 46.5 21L46.5 7A3 3 0 0 1 49.5 4Z\" fill=\"#d9920f\"/><path d=\"M29.5 24L77.5 24A3.5 3.5 0 0 1 81 27.5L81 27.5A3.5 3.5 0 0 1 77.5 31L29.5 31A3.5 3.5 0 0 1 26 27.5L26 27.5A3.5 3.5 0 0 1 29.5 24Z\" fill=\"#ffc233\"/><path d=\"M29.5 24L77.5 24A3.5 3.5 0 0 1 81 27.5L81 27.5A3.5 3.5 0 0 1 77.5 31L29.5 31A3.5 3.5 0 0 1 26 27.5L26 27.5A3.5 3.5 0 0 1 29.5 24Z\" fill=\"none\" stroke=\"#0f1118\" stroke-width=\"4.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M76 16A6 6 0 0 1 64 16A6 6 0 0 1 76 16Z\" fill=\"#fffbe0\"/><path d=\"M76 16A6 6 0 0 1 64 16A6 6 0 0 1 76 16Z\" fill=\"none\" stroke=\"#0f1118\" stroke-width=\"4.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/>",
 "crate": "<path d=\"M17 16L83 16A10 10 0 0 1 93 26L93 92A10 10 0 0 1 83 102L17 102A10 10 0 0 1 7 92L7 26A10 10 0 0 1 17 16Z\" fill=\"#080a10\" fill-opacity=\"0.4\"/><path d=\"M17 10L83 10A10 10 0 0 1 93 20L93 86A10 10 0 0 1 83 96L17 96A10 10 0 0 1 7 86L7 20A10 10 0 0 1 17 10Z\" fill=\"#7d4d22\"/><path d=\"M17 2L83 2A10 10 0 0 1 93 12L93 72.84A10 10 0 0 1 83 82.84L17 82.84A10 10 0 0 1 7 72.84L7 12A10 10 0 0 1 17 2Z\" fill=\"#cf9147\"/><clipPath id=\"@ID@c5\"><path d=\"M17 2L83 2A10 10 0 0 1 93 12L93 72.84A10 10 0 0 1 83 82.84L17 82.84A10 10 0 0 1 7 72.84L7 12A10 10 0 0 1 17 2Z\"/></clipPath><g clip-path=\"url(#@ID@c5)\"><path d=\"M7 22.21L93 22.21\" fill=\"none\" stroke=\"#a86d30\" stroke-width=\"3.5\" stroke-linejoin=\"miter\" stroke-linecap=\"butt\"/><path d=\"M7 42.42L93 42.42\" fill=\"none\" stroke=\"#a86d30\" stroke-width=\"3.5\" stroke-linejoin=\"miter\" stroke-linecap=\"butt\"/><path d=\"M7 62.63L93 62.63\" fill=\"none\" stroke=\"#a86d30\" stroke-width=\"3.5\" stroke-linejoin=\"miter\" stroke-linecap=\"butt\"/><path d=\"M15.6 74.24L84.4 10.6\" fill=\"none\" stroke=\"#e8b066\" stroke-width=\"13\" stroke-linejoin=\"miter\" stroke-linecap=\"butt\"/></g><path d=\"M17 7L83 7A5 5 0 0 1 88 12L88 72.84A5 5 0 0 1 83 77.84L17 77.84A5 5 0 0 1 12 72.84L12 12A5 5 0 0 1 17 7Z\" fill=\"none\" stroke=\"#e8b066\" stroke-width=\"9\" stroke-linejoin=\"miter\" stroke-linecap=\"butt\"/><path d=\"M17 2L83 2A10 10 0 0 1 93 12L93 83A10 10 0 0 1 83 93L17 93A10 10 0 0 1 7 83L7 12A10 10 0 0 1 17 2Z\" fill=\"none\" stroke=\"#1b1410\" stroke-width=\"5.5\" stroke-linejoin=\"miter\" stroke-linecap=\"butt\"/>",
 "tnt": "<path d=\"M17 16L83 16A10 10 0 0 1 93 26L93 92A10 10 0 0 1 83 102L17 102A10 10 0 0 1 7 92L7 26A10 10 0 0 1 17 16Z\" fill=\"#080a10\" fill-opacity=\"0.4\"/><path d=\"M17 10L83 10A10 10 0 0 1 93 20L93 86A10 10 0 0 1 83 96L17 96A10 10 0 0 1 7 86L7 20A10 10 0 0 1 17 10Z\" fill=\"#7d1519\"/><path d=\"M17 2L83 2A10 10 0 0 1 93 12L93 72.84A10 10 0 0 1 83 82.84L17 82.84A10 10 0 0 1 7 72.84L7 12A10 10 0 0 1 17 2Z\" fill=\"#d9322f\"/><clipPath id=\"@ID@c6\"><path d=\"M17 2L83 2A10 10 0 0 1 93 12L93 72.84A10 10 0 0 1 83 82.84L17 82.84A10 10 0 0 1 7 72.84L7 12A10 10 0 0 1 17 2Z\"/></clipPath><g clip-path=\"url(#@ID@c6)\"><path d=\"M11.3 2L16.46 2L16.46 82.84L11.3 82.84Z\" fill=\"#f2605a\"/><path d=\"M32.8 2L37.96 2L37.96 82.84L32.8 82.84Z\" fill=\"#f2605a\"/><path d=\"M54.3 2L59.46 2L59.46 82.84L54.3 82.84Z\" fill=\"#f2605a\"/><path d=\"M75.8 2L80.96 2L80.96 82.84L75.8 82.84Z\" fill=\"#f2605a\"/><path d=\"M26.5 2L30.5 2L30.5 82.84L26.5 82.84Z\" fill=\"#9c1f20\"/><path d=\"M48 2L52 2L52 82.84L48 82.84Z\" fill=\"#9c1f20\"/><path d=\"M69.5 2L73.5 2L73.5 82.84L69.5 82.84Z\" fill=\"#9c1f20\"/><path d=\"M7 22.21L93 22.21L93 62.63L7 62.63Z\" fill=\"#1b1410\"/><path d=\"M7 25.44L93 25.44L93 59.4L7 59.4Z\" fill=\"#fff0d2\"/></g><text x=\"50\" y=\"55.94\" text-anchor=\"middle\" font-family=\"Rowdies\" font-weight=\"700\" font-size=\"34\" fill=\"#1b1410\">TNT</text><path d=\"M17 2L83 2A10 10 0 0 1 93 12L93 83A10 10 0 0 1 83 93L17 93A10 10 0 0 1 7 83L7 12A10 10 0 0 1 17 2Z\" fill=\"none\" stroke=\"#1b1410\" stroke-width=\"5.5\" stroke-linejoin=\"miter\" stroke-linecap=\"butt\"/>",
 "bomb": "<path d=\"M84 84A34 13 0 0 1 16 84A34 13 0 0 1 84 84Z\" fill=\"#080a10\" fill-opacity=\"0.45\"/><path d=\"M84 54A34 34 0 0 1 16 54A34 34 0 0 1 84 54Z\" fill=\"#262c3d\"/><path d=\"M84 54A34 34 0 0 1 16 54A34 34 0 0 1 84 54Z\" fill=\"none\" stroke=\"#0a0c12\" stroke-width=\"5.5\" stroke-linejoin=\"miter\" stroke-linecap=\"butt\"/><path d=\"M42.64 34.46A8.16 4.76 -40.11 0 1 30.16 44.98A8.16 4.76 -40.11 0 1 42.64 34.46Z\" fill=\"#6d7893\"/><path d=\"M42 13L58 13L58 24L42 24Z\" fill=\"#8791a8\"/><path d=\"M42 13L58 13L58 24L42 24Z\" fill=\"none\" stroke=\"#0a0c12\" stroke-width=\"5.5\" stroke-linejoin=\"miter\" stroke-linecap=\"butt\"/><path d=\"M50 13Q62.2 -8 80.5 0.31\" fill=\"none\" stroke=\"#e9d6a8\" stroke-width=\"6\" stroke-linejoin=\"miter\" stroke-linecap=\"butt\"/><path d=\"M95.24 0.31L87.31 3.13L90.92 10.73L83.32 7.12L80.5 15.05L77.68 7.12L70.08 10.73L73.69 3.13L65.76 0.31L73.69 -2.51L70.08 -10.11L77.68 -6.49L80.5 -14.42L83.32 -6.49L90.92 -10.11L87.31 -2.51Z\" fill=\"#ff7a2e\"/><path d=\"M88.3 0.31L84.1 1.81L86.02 5.83L81.99 3.92L80.5 8.12L79.01 3.92L74.98 5.83L76.9 1.81L72.7 0.31L76.9 -1.18L74.98 -5.2L79.01 -3.29L80.5 -7.49L81.99 -3.29L86.02 -5.2L84.1 -1.18Z\" fill=\"#ffe9a0\"/><text x=\"50\" y=\"69.6\" text-anchor=\"middle\" font-family=\"Rowdies\" font-weight=\"700\" font-size=\"36\" fill=\"#fff4dc\">9</text>",
 "pillar": "<path d=\"M20 14L80 14A16 16 0 0 1 96 30L96 84A16 16 0 0 1 80 100L20 100A16 16 0 0 1 4 84L4 30A16 16 0 0 1 20 14Z\" fill=\"#080a10\" fill-opacity=\"0.45\"/><path d=\"M20 4L80 4A16 16 0 0 1 96 20L96 80A16 16 0 0 1 80 96L20 96A16 16 0 0 1 4 80L4 20A16 16 0 0 1 20 4Z\" fill=\"#4b5268\"/><path d=\"M20 4L80 4A16 16 0 0 1 96 20L96 80A16 16 0 0 1 80 96L20 96A16 16 0 0 1 4 80L4 20A16 16 0 0 1 20 4Z\" fill=\"none\" stroke=\"#0f1118\" stroke-width=\"5.5\" stroke-linejoin=\"miter\" stroke-linecap=\"butt\"/><path d=\"M21 6L79 6A14 14 0 0 1 93 20L93 60A14 14 0 0 1 79 74L21 74A14 14 0 0 1 7 60L7 20A14 14 0 0 1 21 6Z\" fill=\"#98a2ba\"/><path d=\"M27 16L73 16A9 9 0 0 1 82 25L82 54A9 9 0 0 1 73 63L27 63A9 9 0 0 1 18 54L18 25A9 9 0 0 1 27 16Z\" fill=\"none\" stroke=\"#737d96\" stroke-width=\"4.5\" stroke-linejoin=\"miter\" stroke-linecap=\"butt\"/><path d=\"M62 8L54 27L66 40\" fill=\"none\" stroke=\"#5d667e\" stroke-width=\"4.5\" stroke-linejoin=\"miter\" stroke-linecap=\"butt\"/>"
}


def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'


def render(name, content, w, h):
    p = os.path.join(HERE, name + '.svg')
    with open(p, 'w', encoding='utf-8') as f:
        f.write(content)
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), p, '-o', os.path.join(OUT, name + '.png')], check=True)


def sp(k, x, y, t):
    """Sprite k with its tile's top-left corner at (x, y), tile size t."""
    global _uid
    _uid += 1
    return f'<g transform="translate({x},{y}) scale({t / 100:.3f})">{SPRITE[k].replace("@ID@", f"u{_uid}")}</g>'


def floor(x, y, cols, rows, t):
    o = []
    for r in range(rows):
        for c in range(cols):
            o.append(f'<rect x="{x + c * t}" y="{y + r * t}" width="{t + 1}" height="{t + 1}" fill="{("#5B5A63", "#66636A", "#57565F")[(c * 7 + r * 5) % 3]}"/>')
    return ''.join(o)


def icon():
    o = ['<defs><clipPath id="f"><rect x="16" y="16" width="224" height="224" rx="52"/></clipPath>'
         '<radialGradient id="l" cx="0.42" cy="0.5" r="0.62"><stop offset="0" stop-color="#FFC05A" stop-opacity="0.75"/><stop offset="1" stop-color="#0B0E18" stop-opacity="0.55"/></radialGradient></defs>']
    o.append(f'<rect x="6" y="6" width="244" height="244" rx="60" fill="{INK}"/><rect x="11" y="11" width="234" height="234" rx="56" fill="#8D97B0"/>')
    o.append('<g clip-path="url(#f)">' + floor(16, 16, 3, 3, 76) + '<rect width="256" height="256" fill="url(#l)"/></g>')
    o.append(sp('bomb', 136, 30, 100))
    o.append(sp('tnt', 134, 108, 108))
    o.append(sp('miner_push', 9, 76, 146))
    return svg(256, 256, ''.join(o))


def cover():
    W, H, t = 1350, 900, 150
    o = ['<defs><radialGradient id="l" gradientUnits="userSpaceOnUse" cx="600" cy="610" r="640"><stop offset="0" stop-color="#05070D" stop-opacity="0"/><stop offset="0.5" stop-color="#05070D" stop-opacity="0.12"/><stop offset="1" stop-color="#05070D" stop-opacity="0.9"/></radialGradient>'
         '<radialGradient id="w" gradientUnits="userSpaceOnUse" cx="600" cy="610" r="470"><stop offset="0" stop-color="#FFB84F" stop-opacity="0.42"/><stop offset="1" stop-color="#FF9A3C" stop-opacity="0"/></radialGradient></defs>']
    o.append(f'<rect width="{W}" height="{H}" fill="#1D212E"/>')
    for r in range(7):
        for c in range(-1, 10):
            o.append(f'<rect x="{c * t + (75 if r % 2 else 0) + 6}" y="{r * t + 6 - 30}" width="{t - 12}" height="{t - 12}" rx="22" fill="#2A3042"/>')
    # room: rock rim, floor, door
    o.append(f'<rect x="197" y="330" width="956" height="700" rx="86" fill="{INK}"/><rect x="209" y="342" width="932" height="700" rx="76" fill="#7C869F"/>')
    o.append('<defs><clipPath id="r"><rect x="225" y="358" width="900" height="700" rx="62"/></clipPath></defs><g clip-path="url(#r)">' + floor(225, 358, 6, 4, t) + '</g>')
    o.append(f'<rect width="{W}" height="{H}" fill="url(#w)"/><g transform="translate(0,58)">')
    o.append(sp('pillar', 225, 300, t) + sp('crate', 375, 300, t) + sp('pillar', 825, 300, t) + sp('crate', 975, 300, t))
    o.append(sp('crate', 975, 450, t) + sp('bomb', 834, 440, t + 6))
    o.append(sp('crate', 225, 750, t) + sp('tnt', 525, 750, t) + sp('pillar', 675, 750, t) + sp('crate', 975, 750, t) + sp('bomb', 375, 745, t))
    o.append(sp('tnt', 664, 446, t + 14) + sp('miner_push', 432, 392, 252) + '</g>')
    o.append(f'<rect width="{W}" height="{H}" fill="url(#l)"/>')
    a = f'x="{W / 2}" text-anchor="middle" font-family="Rowdies" font-weight="700" font-size="130"'
    o.append(f'<text {a} y="294" fill="{INK}" stroke="{INK}" stroke-width="26" stroke-linejoin="round">ĐẨY THÙNG</text>')
    o.append(f'<text {a} y="281" fill="{INK}" stroke="{INK}" stroke-width="26" stroke-linejoin="round">ĐẨY THÙNG</text><text {a} y="281" fill="#FFC85E">ĐẨY THÙNG</text>')
    return svg(W, H, ''.join(o))


render('icon', icon(), 256, 256)
render('cover', cover(), 1350, 900)
print('ok', OUT)
