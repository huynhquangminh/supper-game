"""Generate Trượt Tranh / Tile Slide (game-07) catalog art: icon (256, transparent) and cover (3:2, 1350x900).
Style = the game's toy frame A (yellow plastic slide puzzle), design canvas
https://claude.ai/artifact/Y54v3rGqUcFRKXZdEXM5pn (artboards 9, 12, 13).
Needs rsvg-convert and Be Vietnam Pro ExtraBold installed (copy: app/assets/games/game-07/fonts/).
The cover embeds picture 3 (Trung thu) from app/assets/games/game-07/textures/pic03.png.
Output: app/assets/resources/catalog/game-07/{icon,cover}.png (+ icon.svg / cover.svg next to this script).
Cover rule (CLAUDE.md): main content inside the centre 2/3 width x 3/4 height (S5 crops a square, M4 crops 2:1).
"""
import os, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../app/assets/resources/catalog/game-07')
PIC = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '../../app/assets/games/game-07/textures/pic03.png')
os.makedirs(OUT, exist_ok=True)
# rsvg-convert only loads images next to the SVG: work on a temporary copy of the picture
shutil.copyfile(PIC, os.path.join(HERE, '_pic.png'))
PIC = '_pic.png'

INK, CREAM, YEL, RECESS = '#2A1E17', '#FFF3DF', '#FFC928', '#C99512'
RED, BLUE, TEAL, ORANGE = '#E8463A', '#4DABF7', '#1FA88E', '#F7743B'


def svg(w, h, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
            f'width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>')


def render(name, content, w, h):
    p = os.path.join(HERE, name + '.svg')
    with open(p, 'w', encoding='utf-8') as f:
        f.write(content)
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), p, '-o', os.path.join(OUT, name + '.png')], check=True)


# ---------------------------------------------------------------- icon: yellow toy frame, 3x3 coloured pieces, one sliding
cols = ['#FFF3DF', '#F7743B', '#1FA88E', '#4DABF7', '#FFF3DF', '#E8463A', '#1FA88E', None, '#FFC845']
b = [f'<rect x="10" y="10" width="236" height="236" rx="52" fill="{INK}"/>',
     f'<rect x="18" y="14" width="220" height="216" rx="46" fill="{YEL}"/>',
     f'<rect x="26" y="20" width="204" height="12" rx="6" fill="#FFE27A"/>',
     f'<rect x="44" y="44" width="168" height="168" rx="14" fill="{RECESS}" stroke="{INK}" stroke-width="7"/>']
s, g, x0 = 50, 4, 51
for i, c in enumerate(cols):
    r, k = divmod(i, 3)
    x, y = x0 + k * (s + g), x0 + r * (s + g)
    if c is None:
        continue
    if i == 8:
        x -= 22
    b.append(f'<rect x="{x}" y="{y}" width="{s}" height="{s}" rx="8" fill="{c}" stroke="{INK}" stroke-width="5"/>')
    b.append(f'<rect x="{x + 7}" y="{y + 7}" width="{s - 26}" height="6" rx="3" fill="#FFFFFF" opacity=".5"/>')
b.append(f'<path d="M176 184 h-26 m9 -10 l-10 10 10 10" fill="none" stroke="{INK}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>')
b.append(f'<path d="M176 184 h-26 m9 -10 l-10 10 10 10" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>')
render('icon', svg(256, 256, ''.join(b)), 256, 256)

# ---------------------------------------------------------------- cover 1350x900
W, H = 1350, 900
b = [f'<rect width="{W}" height="{H}" fill="{CREAM}"/>',
     '<defs><pattern id="d" width="30" height="30" patternUnits="userSpaceOnUse"><circle cx="15" cy="15" r="2.6" fill="#F0DDBB"/></pattern>'
     '<clipPath id="pc"><rect x="0" y="0" width="390" height="390" rx="6"/></clipPath></defs>',
     f'<rect width="{W}" height="{H}" fill="url(#d)"/>']


def outlined(text, x, y, size, fill):
    return (f'<text x="{x + 6}" y="{y + 9}" font-family="Be Vietnam Pro ExtraBold" font-size="{size}" fill="{INK}">{text}</text>'
            f'<text x="{x}" y="{y}" font-family="Be Vietnam Pro ExtraBold" font-size="{size}" fill="{fill}" '
            f'stroke="#FFFFFF" stroke-width="10" paint-order="stroke" stroke-linejoin="round">{text}</text>')


b.append(outlined('TRƯỢT', 215, 390, 108, RED))
b.append(outlined('TRANH', 215, 510, 108, BLUE))
b.append(f'<text x="222" y="585" font-family="Be Vietnam Pro SemiBold" font-size="38" fill="{INK}">Ghép kịp giờ!</text>')
# toy frame A, rotated a little
fx, fy = 640, 170
b.append(f'<g transform="translate({fx},{fy}) rotate(4 230 250)">')
b.append(f'<rect x="0" y="12" width="460" height="500" rx="40" fill="{INK}"/>')
b.append(f'<rect x="0" y="0" width="460" height="500" rx="40" fill="{YEL}" stroke="{INK}" stroke-width="8"/>')
b.append(f'<rect x="30" y="80" width="400" height="400" rx="14" fill="{RECESS}" stroke="{INK}" stroke-width="7"/>')
b.append(f'<g transform="translate(35,85)">')
t, gp = 126, 6
for i in range(9):
    r, k = divmod(i, 3)
    if i == 8:
        continue
    x, y = k * (t + gp), r * (t + gp)
    b.append(f'<svg x="{x}" y="{y}" width="{t}" height="{t}" viewBox="{k * 240} {r * 240} 240 240">'
             f'<image xlink:href="{PIC}" x="0" y="0" width="720" height="720"/></svg>')
    b.append(f'<rect x="{x}" y="{y}" width="{t}" height="{t}" rx="6" fill="none" stroke="{INK}" stroke-opacity=".45" stroke-width="3"/>')
b.append('</g>')
b.append(f'<text x="34" y="58" font-family="Be Vietnam Pro ExtraBold" font-size="40" fill="{RED}" stroke="#FFFFFF" stroke-width="6" paint-order="stroke">TRƯỢT TRANH</text>')
b.append('</g>')
# the missing piece, popped out
b.append(f'<g transform="translate(985,600) rotate(14)"><rect x="0" y="10" width="130" height="130" rx="10" fill="{INK}"/>'
         f'<svg x="0" y="0" width="130" height="130" viewBox="480 480 240 240"><image xlink:href="{PIC}" x="0" y="0" width="720" height="720"/></svg>'
         f'<rect x="0" y="0" width="130" height="130" rx="10" fill="none" stroke="{INK}" stroke-width="5"/></g>')
render('cover', svg(W, H, ''.join(b)), W, H)
os.remove(os.path.join(HERE, '_pic.png'))
print('ok')
