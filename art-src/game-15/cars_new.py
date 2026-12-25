"""Game 15 Rượt Đuổi — 4 mẫu xe mới theo phong cách hiện có của game (bản nháp 2026-12-20, chờ người dùng duyệt).
Cùng "bộ chữ" hình với 4 xe đang dùng: khung 80 x 150 đơn vị, mũi xe hướng lên, viền đen INK dày 3, kính GLASS,
bánh WHEEL, bóng elip mờ, màu phẳng. Các hàm dùng đúng lệnh của lớp Pen trong RuotDuoi.ts (path/rect/circ/ell/lines),
nên nếu được duyệt có thể chép thẳng sang CARS.
Chạy (cần cairosvg): python3 cars_new.py  ->  cars_new.png
"""
import os
import re
import cairosvg

HERE = os.path.dirname(os.path.abspath(__file__))
# lớp P (bút vẽ SVG) + 4 xe đang dùng lấy từ cars_redesign.py để so sánh cùng bảng
_src = open(os.path.join(HERE, 'cars_redesign.py'), encoding='utf-8').read()
exec(_src[_src.index('INK='):_src.index('def car(')])

ORANGE = '#FF9F1C'

def bo_tot(p):
    """Bò Tót — xe cơ bắp tím, 2 sọc trắng chạy suốt thân, máy thổi bạc trên nắp ca-pô, đuôi vểnh đen."""
    B, BD = '#7B5CFF', '#6243E0'
    p.ell(43, 80, 35, 71, SHADOW)
    p.rect(3, 26, 10, 24, 3, WHEEL); p.rect(67, 26, 10, 24, 3, WHEEL); p.rect(2, 100, 11, 28, 3, WHEEL); p.rect(67, 100, 11, 28, 3, WHEEL)
    p.path(['M', 15, 12, 'Q', 40, 3, 65, 12, 'L', 69, 40, 'L', 69, 128, 'Q', 69, 146, 40, 147, 'Q', 11, 146, 11, 128, 'L', 11, 40, 'Z'], B)
    for x in (31, 44):
        p.rect(x, 6, 5, 140, 0, CREAM, False)
    p.rect(28, 20, 24, 18, 4, '#D9DDE3')
    p.rect(31, 13, 18, 8, 2, '#8D94A1')
    p.lines(['M', 33, 25, 'L', 33, 33, 'M', 38, 25, 'L', 38, 33, 'M', 42, 25, 'L', 42, 33, 'M', 47, 25, 'L', 47, 33], '#6B7080', 2)
    p.path(['M', 17, 48, 'Q', 40, 41, 63, 48, 'L', 59, 63, 'L', 21, 63, 'Z'], GLASS)
    p.rect(21, 63, 38, 36, 6, BD)
    p.rect(31, 63, 5, 36, 0, CREAM, False); p.rect(44, 63, 5, 36, 0, CREAM, False)
    p.path(['M', 21, 99, 'L', 59, 99, 'L', 62, 111, 'L', 18, 111, 'Z'], GLASS)
    p.circ(8, 54, 3.5, B); p.circ(72, 54, 3.5, B)
    p.rect(11, 135, 58, 8, 3, INK)
    p.rect(15, 126, 9, 5, 2, RED); p.rect(56, 126, 9, 5, 2, RED)
    p.ell(23, 13, 5.5, 3.5, '#FFE27A'); p.ell(57, 13, 5.5, 3.5, '#FFE27A')

def bo_cat(p):
    """Bọ Cát — xe địa hình khung hở xanh dương, lốp to, khung bảo vệ, 2 ghế cam, máy lộ phía sau, bánh dự phòng."""
    B, BD = '#2F7DFF', '#1F5BC4'
    p.ell(43, 80, 37, 72, SHADOW)
    p.rect(0, 20, 13, 30, 4, WHEEL); p.rect(67, 20, 13, 30, 4, WHEEL); p.rect(0, 98, 14, 34, 4, WHEEL); p.rect(66, 98, 14, 34, 4, WHEEL)
    p.lines(['M', 4, 26, 'L', 9, 26, 'M', 4, 34, 'L', 9, 34, 'M', 4, 42, 'L', 9, 42, 'M', 71, 26, 'L', 76, 26, 'M', 71, 34, 'L', 76, 34, 'M', 71, 42, 'L', 76, 42], '#3A3F4C', 2.5)
    p.rect(19, 0, 42, 7, 3, INK)
    for x in (25, 35, 45, 55):
        p.circ(x, 3.5, 2.6, '#FFE27A', False)
    p.path(['M', 20, 10, 'Q', 40, 4, 60, 10, 'L', 64, 42, 'L', 16, 42, 'Z'], B)
    p.rect(30, 15, 20, 16, 3, BD)
    p.rect(14, 42, 52, 56, 7, '#2C303B')
    p.lines(['M', 17, 44, 'L', 17, 96, 'M', 63, 44, 'L', 63, 96, 'M', 17, 46, 'L', 63, 46, 'M', 17, 94, 'L', 63, 94, 'M', 17, 70, 'L', 63, 70], '#D9DDE3', 4.5)
    p.rect(21, 52, 16, 24, 6, '#F28C28'); p.rect(43, 52, 16, 24, 6, '#F28C28')
    p.rect(22, 72, 14, 8, 3, '#B85A1C'); p.rect(44, 72, 14, 8, 3, '#B85A1C')
    p.circ(29, 50, 4.5, '', True, 2.5)
    p.rect(16, 96, 48, 34, 6, BD)
    p.rect(25, 100, 30, 22, 4, '#8D94A1')
    p.lines(['M', 31, 103, 'L', 31, 119, 'M', 37, 103, 'L', 37, 119, 'M', 43, 103, 'L', 43, 119, 'M', 49, 103, 'L', 49, 119], '#D9DDE3', 2.5)
    p.circ(40, 138, 11, WHEEL); p.circ(40, 138, 5, '#8D94A1')
    p.rect(17, 124, 6, 5, 2, RED); p.rect(57, 124, 6, 5, 2, RED)

def bong_dem(p):
    """Bóng Đêm — siêu xe mũi nhọn đen, viền xanh neon, kính bong bóng, cánh gió sau, lửa 2 ống pô."""
    B, BL, N = '#22242B', '#33363F', '#39E58C'
    p.ell(43, 82, 36, 70, SHADOW)
    p.rect(3, 30, 10, 24, 3, WHEEL); p.rect(67, 30, 10, 24, 3, WHEEL); p.rect(2, 100, 11, 28, 3, WHEEL); p.rect(67, 100, 11, 28, 3, WHEEL)
    p.path(['M', 34, 5, 'Q', 40, 2, 46, 5, 'L', 63, 30, 'Q', 72, 40, 70, 58, 'L', 68, 92, 'Q', 74, 108, 72, 130, 'L', 70, 140,
            'L', 10, 140, 'L', 8, 130, 'Q', 6, 108, 12, 92, 'L', 10, 58, 'Q', 8, 40, 17, 30, 'Z'], B)
    p.path(['M', 36, 12, 'L', 44, 12, 'L', 52, 40, 'L', 28, 40, 'Z'], BL, False)
    p.lines(['M', 22, 36, 'L', 16, 60, 'L', 17, 92, 'L', 14, 128, 'M', 58, 36, 'L', 64, 60, 'L', 63, 92, 'L', 66, 128], N, 3)
    p.lines(['M', 20, 30, 'L', 28, 27, 'M', 60, 30, 'L', 52, 27], '#FFE27A', 3)
    p.path(['M', 30, 48, 'Q', 40, 41, 50, 48, 'L', 52, 86, 'Q', 40, 93, 28, 86, 'Z'], '#4A3D6E')
    p.ell(36, 58, 3.5, 8, '#9C8CC9')
    p.rect(28, 98, 24, 24, 3, '#2C303B')
    p.lines(['M', 31, 103, 'L', 49, 103, 'M', 31, 109, 'L', 49, 109, 'M', 31, 115, 'L', 49, 115], '#4A4F5C', 2.5)
    p.rect(4, 138, 72, 8, 3, INK)
    p.rect(1, 131, 7, 17, 2, N); p.rect(72, 131, 7, 17, 2, N)
    p.ell(34, 151, 3, 5, ORANGE); p.ell(46, 151, 3, 5, ORANGE)
    p.ell(34, 150, 1.6, 3, '#FFE27A'); p.ell(46, 150, 1.6, 3, '#FFE27A')
    p.circ(34, 146, 3, '#8D94A1', True, 2); p.circ(46, 146, 3, '#8D94A1', True, 2)

def dua_rung(p):
    """Đua Rừng — hatchback rally cam, sọc chéo trắng trên ca-pô, cụm 4 đèn trên nóc, số 7, giá nóc, chắn bùn."""
    B, BD = ORANGE, '#E0850A'
    p.ell(43, 80, 34, 70, SHADOW)
    p.rect(4, 24, 10, 24, 3, WHEEL); p.rect(66, 24, 10, 24, 3, WHEEL); p.rect(4, 102, 10, 26, 3, WHEEL); p.rect(66, 102, 10, 26, 3, WHEEL)
    p.rect(12, 8, 56, 136, 14, B)
    p.path(['M', 14, 34, 'L', 52, 9, 'L', 63, 9, 'L', 18, 40, 'Z'], CREAM, False)
    p.rect(30, 16, 20, 9, 3, INK)
    p.path(['M', 18, 42, 'Q', 40, 36, 62, 42, 'L', 59, 54, 'L', 21, 54, 'Z'], GLASS)
    p.rect(18, 54, 44, 54, 7, BD)
    p.rect(18, 54, 44, 11, 3, INK)
    for x in (25, 35, 45, 55):
        p.circ(x, 59.5, 3.6, '#FFE27A', False)
    p.lines(['M', 22, 70, 'L', 58, 70, 'M', 22, 102, 'L', 58, 102], '#8D94A1', 3)
    p.circ(40, 86, 10, '#FFFFFF')
    p.lines(['M', 35.5, 81, 'L', 44.5, 81, 'L', 38.5, 92], INK, 3.5)
    p.path(['M', 21, 108, 'L', 59, 108, 'L', 57, 118, 'L', 23, 118, 'Z'], GLASS)
    p.circ(9, 50, 3.5, B); p.circ(71, 50, 3.5, B)
    p.rect(16, 130, 8, 6, 2, RED); p.rect(56, 130, 8, 6, 2, RED)
    p.rect(9, 132, 7, 12, 2, INK); p.rect(64, 132, 7, 12, 2, INK)
    p.ell(23, 13, 5.5, 3.5, '#FFE27A'); p.ell(57, 13, 5.5, 3.5, '#FFE27A')

NEW = [('Bò Tót', 'xe cơ bắp', bo_tot), ('Bọ Cát', 'xe địa hình', bo_cat), ('Bóng Đêm', 'siêu xe', bong_dem), ('Đua Rừng', 'xe đua rally', dua_rung)]
OLD = [old_chop, old_pickup, new_convert, new_mini]

def _alpha(svg):
    # cairosvg ignores #RRGGBBAA: turn it into fill + fill-opacity (the game reads the alpha directly)
    return re.sub(r'fill="#([0-9A-Fa-f]{6})([0-9A-Fa-f]{2})"',
                  lambda m: f'fill="#{m.group(1)}" fill-opacity="{int(m.group(2), 16) / 255:.3f}"', svg)

def car(fn, x, y, sc):
    p = P(); fn(p)
    return f'<g transform="translate({x} {y}) scale({sc})">{_alpha("".join(p.o))}</g>'

def main():
    W, H = 1440, 1040
    F = "font-family='Saira' font-weight='bold'"
    s = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}"><rect width="{W}" height="{H}" fill="#2C303B"/>'
    s += f"<text x='40' y='58' {F} font-size='34' fill='#FFF6E3'>RƯỢT ĐUỔI · 4 MẪU XE MỚI (BẢN NHÁP)</text>"
    for i, (name, kind, fn) in enumerate(NEW):
        x = 40 + i * 350
        s += f"<rect x='{x}' y='90' width='320' height='600' rx='22' fill='#3A3F4C' stroke='#111318' stroke-width='4'/>"
        s += car(fn, x + 40, 120, 3.0)
        s += f"<text x='{x + 160}' y='645' {F} font-size='32' fill='#FF9F1C' text-anchor='middle'>{name.upper()}</text>"
        s += f"<text x='{x + 160}' y='675' font-family='Saira' font-size='20' fill='#C9CBD3' text-anchor='middle'>{kind}</text>"
    # in-game size on asphalt, next to the current cars (current: left, new: right)
    s += f"<text x='40' y='740' {F} font-size='22' fill='#C9CBD3'>CỠ TRONG GAME (trái: 4 xe đang có · phải: 4 xe mới)</text>"
    s += "<rect x='40' y='760' width='1360' height='250' rx='18' fill='#4A4E57'/>"
    s += "<path d='M60 885 L1380 885' stroke='#FFC93C' stroke-width='5' stroke-dasharray='30 30'/>"
    for i, fn in enumerate(OLD + [c[2] for c in NEW]):
        x = 90 + i * 160 + (60 if i >= 4 else 0)
        s += car(fn, x, 775, 1.45)
    s += '</svg>'
    cairosvg.svg2png(bytestring=s.encode('utf-8'), write_to=os.path.join(HERE, 'cars_new.png'))

if __name__ == '__main__':
    main()
