"""
XómGem app icon (1024 x 1024, iOS App Store), several style options.

iOS rounds the corners itself, so each icon is a full opaque square with no rounded tile of its own.
Style = Core style: thick dark ink outlines, flat bright colours, thick "raised" bottom edge.

Chosen icon (user 2026-11-24): variant A "Ngày hội" WITHOUT the ridge gem.

Run:  python3 art-src/core/app_icon.py
      -> art-src/core/app_icon_1024.png + every size in app/native/engine/ios/Images.xcassets/AppIcon.appiconset/
      python3 art-src/core/app_icon.py options   -> icon-options/app_icon_{A,B,C}_1024.png + comparison sheet
      (B "Phố đêm" and C "Viên gem" are the alternatives that were not chosen; kept for reference.)
All coordinates are in 1024-px units; drawing happens SS times larger, then scales down.
"""
import math
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

SIZE = 1024
SS = 4
S = SIZE * SS
HERE = Path(__file__).parent

INK = (0x1E, 0x1B, 0x2E)
WHITE = (0xFF, 0xFF, 0xFF)
CREAM = (0xFF, 0xF4, 0xDC)
YELLOW = (0xFF, 0xC9, 0x3C)
YELLOW_L = (0xFF, 0xDA, 0x6E)
YELLOW_D = (0xF2, 0xB1, 0x1F)
RED = (0xFF, 0x6B, 0x6B)
RED_D = (0xE0, 0x4B, 0x4B)
BLUE = (0x4D, 0xAB, 0xF7)
BLUE_D = (0x2F, 0x86, 0xD6)
GREEN = (0x51, 0xCF, 0x66)
GREEN_D = (0x37, 0xAE, 0x4C)
PURPLE = (0x9B, 0x6B, 0xFF)
PINK = (0xFF, 0x4D, 0x8D)
ORANGE = (0xFF, 0x9F, 0x43)

LW = 22  # ink outline width (1024 units)


def u(v: float) -> float:
    return v * SS


def pts(p):
    return [(u(x), u(y)) for x, y in p]


def lighten(c, k=0.45):
    return tuple(int(v + (255 - v) * k) for v in c)


def darken(c, k=0.2):
    return tuple(int(v * (1 - k)) for v in c)


class Pen:
    def __init__(self, img):
        self.img = img
        self.d = ImageDraw.Draw(img)

    def poly(self, p, fill, lw=LW, ink=INK):
        q = pts(p)
        if fill is not None:
            self.d.polygon(q, fill=fill)
        if lw:
            self.d.line(q + [q[0]], fill=ink, width=int(u(lw)), joint='curve')
            r = u(lw) / 2
            for x, y in q:
                self.d.ellipse([x - r, y - r, x + r, y + r], fill=ink)

    def shadow_poly(self, p, dy=16, color=INK, lw=LW):
        self.poly([(x, y + dy) for x, y in p], color, lw, color)

    def rect(self, x0, y0, x1, y1, fill, r=8, lw=LW, ink=INK):
        hs = lw / 2
        if lw:
            self.d.rounded_rectangle([u(x0 - hs), u(y0 - hs), u(x1 + hs), u(y1 + hs)], radius=u(r + hs), fill=ink)
        self.d.rounded_rectangle([u(x0 + hs), u(y0 + hs), u(x1 - hs), u(y1 - hs)],
                                 radius=u(max(0, r - hs)), fill=fill)

    def raised_rect(self, x0, y0, x1, y1, fill, r=8, dy=16):
        self.rect(x0, y0 + dy, x1, y1 + dy, INK, r)
        self.rect(x0, y0, x1, y1, fill, r)

    def ellipse(self, cx, cy, rx, ry, fill, lw=LW, ink=INK):
        hs = lw / 2
        if lw:
            self.d.ellipse([u(cx - rx - hs), u(cy - ry - hs), u(cx + rx + hs), u(cy + ry + hs)], fill=ink)
        self.d.ellipse([u(cx - rx + hs), u(cy - ry + hs), u(cx + rx - hs), u(cy + ry - hs)], fill=fill)

    def line(self, p, color=INK, w=10):
        q = pts(p)
        self.d.line(q, fill=color, width=int(u(w)), joint='curve')
        r = u(w) / 2
        for x, y in (q[0], q[-1]):
            self.d.ellipse([x - r, y - r, x + r, y + r], fill=color)


# ---------- shared pieces ----------

def sunburst(img, cx, cy, c1, c2, n=18, rot=0.0):
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, S, S], fill=c1)
    R = u(1600)
    for i in range(n):
        if i % 2:
            continue
        a0 = rot + 2 * math.pi * i / n
        a1 = rot + 2 * math.pi * (i + 1) / n
        d.polygon([(u(cx), u(cy)), (u(cx) + R * math.cos(a0), u(cy) + R * math.sin(a0)),
                   (u(cx) + R * math.cos(a1), u(cy) + R * math.sin(a1))], fill=c2)


def glow(img, cx, cy, r, color, alpha=170, blur=60):
    layer = Image.new('RGBA', img.size, color + (0,))
    ImageDraw.Draw(layer).ellipse([u(cx - r), u(cy - r), u(cx + r), u(cy + r)], fill=color + (alpha,))
    layer = layer.filter(ImageFilter.GaussianBlur(u(blur)))
    img.paste(layer, (0, 0), layer)


def sparkle(pen, cx, cy, r, fill=WHITE, lw=12):
    k = 0.28
    p = []
    for i in range(8):
        a = -math.pi / 2 + i * math.pi / 4
        rr = r if i % 2 == 0 else r * k
        p.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    pen.poly(p, fill, lw)


def gem(pen, cx, cy, w, h, colors, lw=LW, shadow=16):
    """Faceted brilliant-cut gem. colors = 8 facet colours (5 crown, 3 pavilion)."""
    y0, y1, y2 = cy - h * 0.42, cy - h * 0.12, cy + h * 0.58
    X = lambda f: cx + f * w
    T = [(X(f), y0) for f in (-0.30, -0.10, 0.10, 0.30)]
    G = [(X(f), y1) for f in (-0.50, -0.18, 0.18, 0.50)]
    B = (cx, y2)
    outline = [T[0], T[3], G[3], B, G[0]]
    if shadow:
        pen.shadow_poly(outline, shadow)
    facets = [
        [G[0], T[0], G[1]], [T[0], T[1], G[1]], [T[1], T[2], G[2], G[1]],
        [T[2], T[3], G[2]], [T[3], G[3], G[2]],
        [G[0], G[1], B], [G[1], G[2], B], [G[2], G[3], B],
    ]
    for f, c in zip(facets, colors):
        pen.poly(f, c, 0)
    thin = max(6, lw * 0.4)
    for f in facets:
        pen.poly(f, None, thin)
    pen.poly(outline, None, lw)
    # highlight on the table
    hx, hy = X(-0.05), y0 + (y1 - y0) * 0.25
    pen.poly([(hx - w * 0.12, hy), (hx - w * 0.02, hy), (hx - w * 0.09, hy + (y1 - y0) * 0.5),
              (hx - w * 0.17, hy + (y1 - y0) * 0.5)], WHITE, 0)


def rainbow_gem_colors():
    return [lighten(RED, 0.15), lighten(YELLOW, 0.35), lighten(BLUE, 0.35), lighten(GREEN, 0.2), lighten(PURPLE, 0.2),
            RED_D, BLUE_D, GREEN_D]


def lantern(pen, cx, top, body=RED, band=YELLOW, scale=1.0, glow_img=None):
    s = scale
    pen.line([(cx, top), (cx, top + 28 * s)], INK, 8 * s)
    cy = top + 28 * s + 42 * s
    if glow_img is not None:
        glow(glow_img, cx, cy, 70 * s, (255, 190, 80), 150, 30)
    pen.rect(cx - 22 * s, top + 22 * s, cx + 22 * s, top + 40 * s, band, 4 * s, 14 * s)
    pen.ellipse(cx, cy, 38 * s, 34 * s, body, 16 * s)
    pen.line([(cx, cy - 26 * s), (cx, cy + 26 * s)], darken(body, 0.25), 6 * s)
    pen.rect(cx - 18 * s, cy + 28 * s, cx + 18 * s, cy + 44 * s, band, 4 * s, 14 * s)
    pen.line([(cx, cy + 44 * s), (cx, cy + 70 * s)], band, 9 * s)


def village_gate(pen, pal, ridge_gem=True):
    """Cổng xóm: two-tier upturned roof, pillars, beam, plaque. Opening y 600..850, x 360..664."""
    cx = 512
    # ---- pillars (raised) ----
    for x0 in (300, 664):
        pen.raised_rect(x0, 440, x0 + 60, 860, pal['pillar'], 8)
        # capital + base blocks
        pen.raised_rect(x0 - 12, 820, x0 + 72, 868, pal['cap'], 8, 10)
    # ---- beam + plaque ----
    pen.raised_rect(282, 512, 742, 552, pal['beam'], 10)
    pen.raised_rect(392, 548, 632, 622, pal['plaque'], 14)
    # little sparkle on plaque
    sparkle(pen, cx, 585, 26, WHITE, 9)
    # ---- main roof (upturned eaves) ----
    roof = [(196, 476), (148, 404), (214, 424), (330, 340), (694, 340), (810, 424), (876, 404), (828, 476)]
    pen.shadow_poly(roof, 16)
    pen.poly(roof, pal['roof'], 0)
    # tile stripes
    for i, t in enumerate((0.33, 0.66)):
        y = 340 + (476 - 340) * t
        xl = 330 - (330 - 205) * t
        pen.line([(xl + 6, y), (1024 - xl - 6, y)], pal['roof_d'], 10)
    pen.poly(roof, None)
    # eave board
    pen.raised_rect(206, 462, 818, 490, pal['eave'], 10, 10)
    # ---- upper roof ----
    up = [(352, 344), (318, 290), (372, 302), (440, 238), (584, 238), (652, 302), (706, 290), (672, 344)]
    pen.shadow_poly(up, 14)
    pen.poly(up, pal['roof'], 0)
    pen.line([(372, 296), (652, 296)], pal['roof_d'], 10)
    pen.poly(up, None)
    # ridge
    pen.raised_rect(424, 222, 600, 248, pal['eave'], 10, 10)
    if ridge_gem:
        gem(pen, cx, 128, 176, 156, rainbow_gem_colors(), 20, 12)


def road(pen, top_y, color, line_color, edge=INK):
    # road from the gate opening down to the bottom edge, in perspective
    p = [(452, top_y), (572, top_y), (790, 1060), (234, 1060)]
    pen.poly(p, color, 18, edge)
    for i in range(4):
        a = i / 4
        b = a + 0.12
        ya = top_y + (1024 - top_y) * a ** 1.3
        yb = top_y + (1024 - top_y) * b ** 1.3
        pen.line([(512, ya + 8), (512, yb)], line_color, 10 + 10 * a)


# ---------- variants ----------

def variant_a():
    """Ngày hội: nắng tỏa vàng, cổng xóm 2 mái, đèn lồng, đường phố, viên gem trên nóc."""
    img = Image.new('RGB', (S, S), YELLOW)
    sunburst(img, 512, 330, YELLOW, YELLOW_L, 20, 0.08)
    pen = Pen(img)
    # ground
    pen.d.rectangle([0, u(838), S, S], fill=GREEN)
    pen.d.rectangle([0, u(838), S, u(846)], fill=INK)
    # light inside the gate
    pen.d.rectangle([u(360), u(622), u(664), u(850)], fill=CREAM)
    road(pen, 760, (0xC9, 0xB8, 0x9A), WHITE)
    pal = dict(pillar=RED, cap=YELLOW, beam=YELLOW, plaque=GREEN, roof=BLUE, roof_d=BLUE_D, eave=RED)
    village_gate(pen, pal, ridge_gem=False)
    for x in (206, 818):
        lantern(pen, x, 486, RED, YELLOW, 1.05)
    sparkle(pen, 140, 170, 40)
    sparkle(pen, 892, 250, 30)
    sparkle(pen, 860, 120, 18, YELLOW_L, 8)
    return img


def variant_b():
    """Phố đêm: trời tím có sao, đèn lồng phát sáng, ánh vàng trong cổng, gem rực trên nóc."""
    NIGHT = (0x2B, 0x1E, 0x5C)
    NIGHT_L = (0x3A, 0x2A, 0x78)
    img = Image.new('RGB', (S, S), NIGHT)
    sunburst(img, 512, 170, NIGHT, NIGHT_L, 16, 0.1)
    glow(img, 512, 170, 220, (255, 200, 255), 110, 80)
    glow(img, 512, 730, 260, (255, 190, 90), 150, 70)
    pen = Pen(img)
    for (x, y, r) in [(110, 120, 14), (220, 300, 9), (880, 330, 12), (950, 120, 9), (760, 90, 7), (80, 420, 8)]:
        sparkle(pen, x, y, r * 2.2, (0xFF, 0xF0, 0xB0), 0)
    pen.d.rectangle([0, u(838), S, S], fill=(0x1E, 0x3A, 0x5F))
    pen.d.rectangle([0, u(838), S, u(846)], fill=INK)
    pen.d.rectangle([u(360), u(622), u(664), u(850)], fill=(0xFF, 0xD8, 0x7A))
    road(pen, 760, (0xFF, 0xC2, 0x5A), (0xFF, 0xF4, 0xDC))
    pal = dict(pillar=RED, cap=YELLOW, beam=PURPLE, plaque=YELLOW, roof=(0x2E, 0xC4, 0xB6), roof_d=(0x1F, 0x9C, 0x90),
               eave=RED)
    village_gate(pen, pal)
    for x in (206, 818):
        lantern(pen, x, 486, RED, YELLOW, 1.05, img)
    # re-draw lanterns on top of their glow
    pen = Pen(img)
    for x in (206, 818):
        lantern(pen, x, 486, RED, YELLOW, 1.05)
    return img


def variant_c():
    """Viên gem lớn nhiều màu (mỗi mặt = một game) đội mái cổng xóm, nền tỏa tia xanh."""
    img = Image.new('RGB', (S, S), BLUE)
    sunburst(img, 512, 540, BLUE, lighten(BLUE, 0.22), 20, 0.0)
    glow(img, 512, 560, 330, WHITE, 120, 70)
    pen = Pen(img)
    gem(pen, 512, 580, 640, 560, rainbow_gem_colors(), 26, 22)
    # small gate roof as a "crown" on top of the gem
    roof = [(332, 316), (288, 252), (346, 268), (430, 196), (594, 196), (678, 268), (736, 252), (692, 316)]
    pen.shadow_poly(roof, 14)
    pen.poly(roof, RED, 0)
    pen.line([(352, 262), (672, 262)], RED_D, 10)
    pen.poly(roof, None)
    pen.raised_rect(420, 180, 604, 206, YELLOW, 10, 10)
    pen.raised_rect(330, 304, 694, 330, YELLOW, 10, 10)
    sparkle(pen, 180, 220, 52)
    sparkle(pen, 860, 430, 38)
    sparkle(pen, 820, 860, 26)
    sparkle(pen, 150, 760, 30, YELLOW_L, 10)
    return img


VARIANTS = {'A': variant_a, 'B': variant_b, 'C': variant_c}


def finish(img):
    return img.resize((SIZE, SIZE), Image.LANCZOS).convert('RGB')


IOS_SIZES = (29, 40, 57, 58, 60, 80, 87, 114, 120, 180, 1024)


def build_final():
    im = finish(variant_a())
    p = HERE / 'app_icon_1024.png'
    im.save(p, 'PNG')
    print('wrote', p)
    iconset = HERE.parent.parent / 'app/native/engine/ios/Images.xcassets/AppIcon.appiconset'
    if iconset.is_dir():
        for sz in IOS_SIZES:
            im.resize((sz, sz), Image.LANCZOS).save(iconset / f'{sz}.png', 'PNG')
        print('wrote iOS sizes to', iconset)


def build_options():
    out_dir = HERE / 'icon-options'
    out_dir.mkdir(exist_ok=True)
    outs = []
    for k, fn in VARIANTS.items():
        im = finish(fn())
        im.save(out_dir / f'app_icon_{k}_1024.png', 'PNG')
        outs.append(im)
    pad, big, small = 40, 420, 120
    sheet = Image.new('RGB', (pad + len(outs) * (big + pad), pad * 3 + big + small), (0xF4, 0xF1, 0xEA))
    for i, im in enumerate(outs):
        for sz, y in ((big, pad), (small, pad * 2 + big)):
            t = im.resize((sz, sz), Image.LANCZOS)
            m = Image.new('L', (sz * 4, sz * 4), 0)
            ImageDraw.Draw(m).rounded_rectangle([0, 0, sz * 4, sz * 4], radius=sz * 4 * 0.225, fill=255)
            sheet.paste(t, (pad + i * (big + pad) + (big - sz) // 2, y), m.resize((sz, sz), Image.LANCZOS))
    sheet.save(out_dir / 'app_icon_options.png')
    print('wrote', out_dir)


def main():
    if len(sys.argv) > 1 and sys.argv[1].lower() == 'options':
        build_options()
    else:
        build_final()


if __name__ == '__main__':
    main()
