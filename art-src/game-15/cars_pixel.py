"""Game 15 Rượt Đuổi — 4 mẫu xe pixel art nhìn từ trên (bản nháp 2026-12-20, chờ người dùng duyệt).
Thiết kế riêng của XómGem, chỉ lấy cảm hứng phong cách "pixel art top-down".
Vẽ trên lưới nhỏ 40x68 rồi phóng to kiểu nearest (giữ cạnh pixel), viền đen 1 px tự sinh.
Chạy: python3 cars_pixel.py  ->  cars_pixel.png (bảng 4 xe) + cars_pixel/<id>.png (từng xe, nền trong suốt)
"""
import os
from PIL import Image, ImageDraw, ImageFont

GW, GH, S = 40, 70, 8
HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, '..', '..', 'app', 'assets', 'games', 'game-15', 'fonts')
INK = (17, 19, 24, 255)

def hx(h, a=255):
    h = h.lstrip('#'); return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)

class Px:
    def __init__(s):
        s.im = Image.new('RGBA', (GW, GH), (0, 0, 0, 0)); s.d = ImageDraw.Draw(s.im)
    def r(s, x0, y0, x1, y1, c): s.d.rectangle([x0, y0, x1, y1], fill=hx(c) if isinstance(c, str) else c)
    def p(s, x, y, c): s.im.putpixel((x, y), hx(c))
    def clear(s, x, y): s.im.putpixel((x, y), (0, 0, 0, 0))
    def mirror(s, x0, y0, x1, y1, c):          # rect + its mirror on the right half
        s.r(x0, y0, x1, y1, c); s.r(GW - 1 - x1, y0, GW - 1 - x0, y1, c)
    def round_corners(s, x0, y0, x1, y1, n=2):
        for k in range(n):
            for (x, y) in [(x0 + k, y0), (x0, y0 + k), (x1 - k, y0), (x1, y0 + k),
                           (x0 + k, y1), (x0, y1 - k), (x1 - k, y1), (x1, y1 - k)]:
                s.clear(x, y)
    def tyre(s, x0, y0, x1, y1):
        s.r(x0, y0, x1, y1, '#1C1D22')
        for y in range(y0 + 1, y1, 2): s.r(x0, y, x1, y, '#34363E')
        s.r(x0 + 1, y0, x1 - 1, y0, '#45474F')
    def outline(s):
        src = s.im.copy(); W, H = src.size
        for y in range(H):
            for x in range(W):
                if src.getpixel((x, y))[3]: continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    if 0 <= x + dx < W and 0 <= y + dy < H and src.getpixel((x + dx, y + dy))[3] > 0:
                        s.im.putpixel((x, y), INK); break
        return s

# ---------------------------------------------------------------- A · Bò Tót (muscle, xanh ngọc, máy thổi trên nắp ca-pô)
def bo_tot():
    p = Px(); B, L, D = '#22B8A8', '#5FE0CF', '#157A70'
    for x0, x1 in ((5, 8), (31, 34)):
        p.tyre(x0, 10, x1, 20); p.tyre(x0, 47, x1, 58)
    p.r(8, 3, 31, 64, B); p.round_corners(8, 3, 31, 64, 3)
    p.r(9, 6, 10, 60, L); p.r(29, 6, 30, 60, D)                         # side light / shade
    p.r(17, 3, 22, 64, '#111318'); p.r(18, 3, 18, 64, '#2A2D35')         # black racing stripe
    p.r(15, 9, 24, 17, '#C9CED8'); p.r(16, 10, 23, 16, '#8D94A1')        # blower
    for x in (17, 19, 21, 23): p.r(x, 11, x, 15, '#E8ECF2')
    p.r(14, 7, 15, 8, '#E63946'); p.r(24, 7, 25, 8, '#E63946')           # intake caps
    p.r(10, 3, 13, 4, '#FFE27A'); p.r(26, 3, 29, 4, '#FFE27A')           # headlights
    p.r(11, 25, 28, 30, '#7FE3F5'); p.r(12, 26, 14, 29, '#C8F6FF')       # windshield
    p.r(11, 31, 28, 42, D); p.r(17, 31, 22, 42, '#111318')               # roof
    p.r(12, 43, 27, 46, '#4AA9C0')                                       # rear window
    p.r(6, 26, 7, 27, B); p.r(32, 26, 33, 27, B)                         # mirrors
    p.r(9, 60, 30, 61, D)                                                # ducktail
    for x0 in (10, 26): p.r(x0, 62, x0 + 3, 63, '#E63946')               # tail lights
    p.r(14, 64, 15, 66, '#6B7080'); p.r(24, 64, 25, 66, '#6B7080')       # exhausts
    return p.outline()

# ---------------------------------------------------------------- B · Cát Vàng (buggy khung hở, lốp to, ghế lộ, bánh dự phòng)
def cat_vang():
    p = Px(); Y, YL, YD = '#FFC93C', '#FFE27A', '#C9961C'
    for x0, x1 in ((2, 8), (31, 37)):
        p.tyre(x0, 8, x1, 21); p.tyre(x0, 44, x1, 60)
    p.r(9, 4, 30, 18, Y); p.round_corners(9, 4, 30, 18, 2)              # nose
    p.r(10, 5, 11, 17, YL); p.r(28, 5, 29, 17, YD)
    p.r(13, 8, 26, 14, YD); p.r(14, 9, 25, 13, Y)                        # hood panel
    p.r(10, 2, 29, 3, '#3A3F4C')                                         # bumper bar
    for x in (11, 16, 22, 27): p.r(x, 0, x + 1, 1, '#FFF6E3')            # light bar
    p.r(9, 19, 30, 44, '#2C303B')                                        # open floor
    p.r(9, 19, 10, 44, '#8D94A1'); p.r(29, 19, 30, 44, '#8D94A1')        # roll cage sides
    p.r(9, 19, 30, 20, '#8D94A1'); p.r(9, 43, 30, 44, '#8D94A1'); p.r(9, 31, 30, 31, '#6B7080')
    for x0 in (12, 21):                                                  # seats
        p.r(x0, 24, x0 + 6, 35, '#C9733A'); p.r(x0 + 1, 25, x0 + 5, 28, '#E8955A'); p.r(x0 + 1, 33, x0 + 5, 34, '#8F4A22')
    p.r(9, 45, 30, 58, '#6B7080'); p.r(12, 47, 27, 55, '#4A4F5C')       # engine bay
    for x in (14, 18, 22, 25): p.r(x, 48, x + 1, 54, '#C9CED8')
    p.r(10, 45, 11, 58, YL); p.r(28, 45, 29, 58, YD)
    p.r(14, 59, 25, 66, '#1C1D22'); p.r(16, 61, 23, 64, '#45474F'); p.r(18, 62, 21, 63, '#8D94A1')  # spare tyre
    p.r(10, 59, 12, 60, '#E63946'); p.r(27, 59, 29, 60, '#E63946')
    return p.outline()

# ---------------------------------------------------------------- C · Bóng Đêm (siêu xe mũi nhọn, tím than + hồng neon, cánh gió, lửa pô)
def bong_dem():
    p = Px(); B, L, D, N = '#2A2240', '#4A3D6E', '#1A1530', '#FF4DB8'
    for x0, x1 in ((5, 8), (31, 34)):
        p.tyre(x0, 12, x1, 22); p.tyre(x0, 43, x1, 55)
    def half(y):                       # half width of the body at row y: pointed nose, wheel arches, wide hips
        if y < 10: return 4 + (y - 2) * 5 // 8
        if 11 <= y <= 23 or 42 <= y <= 56: return 12
        return 10
    for y in range(2, 60):
        w = half(y); p.r(20 - w, y, 19 + w, y, B)
        p.p(20 - w, y, L); p.p(19 + w, y, D)
    for y in range(12, 58):            # neon line along both sides
        w = half(y) - 2; p.p(20 - w, y, N); p.p(19 + w, y, N)
    p.r(18, 2, 21, 2, N)                                                 # neon nose
    p.r(12, 10, 15, 10, '#FFE27A'); p.r(24, 10, 27, 10, '#FFE27A')       # headlight slits
    p.r(15, 25, 24, 40, D); p.r(16, 26, 23, 39, '#B07CC6')               # canopy
    p.r(17, 27, 18, 33, '#F1D4FF'); p.r(16, 38, 23, 39, '#7A4C99')
    p.r(14, 44, 25, 53, '#3A2E58')                                       # engine cover vents
    for y in (45, 47, 49, 51): p.r(15, y, 24, y, '#5A4A85')
    p.r(4, 58, 35, 61, '#111318'); p.r(5, 59, 34, 60, '#3A2E58')         # rear wing
    p.r(4, 56, 6, 62, N); p.r(33, 56, 35, 62, N)
    p.r(16, 62, 18, 63, '#6B7080'); p.r(21, 62, 23, 63, '#6B7080')       # twin exhausts
    p.r(16, 64, 18, 65, '#FF9F1C'); p.r(21, 64, 23, 65, '#FF9F1C'); p.r(17, 66, 17, 67, '#FFE27A'); p.r(22, 66, 22, 67, '#FFE27A')
    return p.outline()

# ---------------------------------------------------------------- D · Đua Rừng (hatchback rally trắng, sọc đỏ-xanh, đèn nóc, giá nóc)
def dua_rung():
    p = Px(); W, Wd = '#F4F1E8', '#C9C4B5'
    for x0, x1 in ((6, 9), (30, 33)):
        p.tyre(x0, 9, x1, 19); p.tyre(x0, 46, x1, 56)
    p.r(9, 4, 30, 62, W); p.round_corners(9, 4, 30, 62, 3)
    p.r(28, 7, 29, 59, Wd)
    p.r(13, 4, 15, 62, '#E63946'); p.r(16, 4, 17, 62, '#2F7DFF')         # stripes
    p.r(11, 4, 14, 5, '#FFE27A'); p.r(25, 4, 28, 5, '#FFE27A')
    p.r(15, 8, 24, 12, '#3A3F4C'); p.r(16, 9, 23, 11, '#2C303B')         # hood scoop
    p.r(11, 20, 28, 24, '#6FC7E8'); p.r(12, 21, 14, 23, '#C8F6FF')       # windshield
    p.r(10, 25, 29, 27, '#2C303B')                                       # light pod on roof
    for x in (11, 16, 21, 26): p.r(x, 25, x + 2, 27, '#FFC93C'); p.p(x, 25, '#FFF6E3')
    p.r(11, 28, 28, 47, W); p.r(13, 28, 15, 47, '#E63946'); p.r(16, 28, 17, 47, '#2F7DFF')
    p.r(11, 31, 28, 31, '#8D94A1'); p.r(11, 44, 28, 44, '#8D94A1')       # roof rack bars
    p.r(21, 34, 26, 39, '#FFFFFF'); p.round_corners(21, 34, 26, 39, 1)  # number roundel with a red "1"
    p.r(23, 35, 24, 38, '#E63946'); p.p(22, 35, '#E63946')
    p.r(7, 21, 8, 22, W); p.r(31, 21, 32, 22, W)                         # mirrors
    p.r(12, 48, 27, 53, '#4AA9C0')                                       # rear glass
    p.r(10, 60, 12, 61, '#E63946'); p.r(27, 60, 29, 61, '#E63946')
    p.r(7, 57, 8, 61, '#111318'); p.r(31, 57, 32, 61, '#111318')         # mud flaps
    return p.outline()

CARS = [('bo_tot', 'BÒ TÓT', bo_tot), ('cat_vang', 'CÁT VÀNG', cat_vang),
        ('bong_dem', 'BÓNG ĐÊM', bong_dem), ('dua_rung', 'ĐUA RỪNG', dua_rung)]

def main():
    out = os.path.join(HERE, 'cars_pixel'); os.makedirs(out, exist_ok=True)
    big = []
    for cid, name, fn in CARS:
        im = fn().im.resize((GW * S, GH * S), Image.NEAREST)
        im.save(os.path.join(out, cid + '.png')); big.append((name, im))
    CW, CH, M = 400, 680, 28
    sheet = Image.new('RGBA', (M + len(big) * (CW + M), CH + 2 * M), hx('#141826'))
    d = ImageDraw.Draw(sheet)
    font = ImageFont.truetype(os.path.join(FONTS, 'Saira-Bold.ttf'), 30)
    for k, (name, im) in enumerate(big):
        x = M + k * (CW + M)
        d.rounded_rectangle([x, M, x + CW, M + CH], 18, fill=hx('#1E2436'), outline=hx('#2F3852'), width=3)
        sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); sh.putalpha(im.getchannel('A').point(lambda a: 70 if a else 0))
        cx, cy = x + (CW - im.width) // 2, M + 30
        sheet.alpha_composite(sh, (cx + 10, cy + 12)); sheet.alpha_composite(im, (cx, cy))
        tw = d.textlength(name, font=font)
        d.text((x + (CW - tw) / 2, M + CH - 60), name, font=font, fill=hx('#FFF6E3'))
    sheet.convert('RGB').save(os.path.join(HERE, 'cars_pixel.png'))

if __name__ == '__main__':
    main()
