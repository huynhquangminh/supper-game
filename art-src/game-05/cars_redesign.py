"""Xe Đôi (game-05) – 4 redesigned player car models, 46x82 units, y down, same Sh format as TwoCar.ts.
Each model is drawn in the car's own colour c (left #FF6B3D, right #2BC4E8). Free: city, sport. Locked: super, formula."""
import json, cairosvg, random
INK, GLASS, SHADOW = '#0E1220', '#16203A', '#0E122059'
GOLD = '#FFC845'
def r(x, y, w, h, rr=0, f=None, s=None, sw=None): return dict(t='r', x=x, y=y, w=w, h=h, r=rr, f=f, s=s, sw=sw)
def c_(x, y, rad, f=None, s=None, sw=None): return dict(t='c', x=x, y=y, r=rad, f=f, s=s, sw=sw)
def e(x, y, rx, ry, f=None, s=None, sw=None): return dict(t='e', x=x, y=y, rx=rx, ry=ry, f=f, s=s, sw=sw)
def p(pts, f=None, s=None, sw=None, open_=False): return dict(t='p', pts=pts, f=f, s=s, sw=sw, open=open_)

def city(c):
    # 1 XE PHỐ (free): friendly hatchback, rounded, roof rack, big windows
    return [
        r(7, 9, 36, 72, 13, SHADOW),
        r(1, 24, 7, 8, 2, c, INK, 2), r(38, 24, 7, 8, 2, c, INK, 2),
        r(5, 4, 36, 73, 13, c, INK, 3),
        r(18, 6, 10, 14, 3, '#FFFFFF59'),
        p([10, 27, 23, 24, 36, 27, 34, 37, 12, 37], GLASS, INK, 2),
        r(11, 38, 24, 22, 5, '#FFFFFF33', INK, 2),
        r(14, 42, 18, 2.5, 1, INK), r(14, 49, 18, 2.5, 1, INK), r(14, 56, 18, 2.5, 1, INK),
        p([12, 61, 34, 61, 32, 68, 14, 68], GLASS, INK, 2),
        c_(11, 9, 3.2, '#FFF3B0', INK, 1), c_(35, 9, 3.2, '#FFF3B0', INK, 1),
        r(8, 72, 8, 3.5, 1.5, '#FF3B3B'), r(30, 72, 8, 3.5, 1.5, '#FF3B3B'),
    ]
def sport(c):
    # 2 THỂ THAO (free): low coupé, long hood with twin stripes, fastback, small spoiler
    return [
        r(7, 8, 36, 74, 15, SHADOW),
        r(2, 30, 6, 7, 2, c, INK, 2), r(38, 30, 6, 7, 2, c, INK, 2),
        p([13, 3, 33, 3, 40, 13, 41, 71, 37, 79, 9, 79, 5, 71, 6, 13], c, INK, 3),
        r(18.5, 5, 3, 27, 1, '#FFFFFFA6'), r(24.5, 5, 3, 27, 1, '#FFFFFFA6'),
        p([10, 34, 23, 31, 36, 34, 34, 46, 12, 46], GLASS, INK, 2),
        r(13, 47, 20, 10, 4, '#FFFFFF33', INK, 2),
        p([13, 58, 33, 58, 31, 66, 15, 66], GLASS, INK, 2),
        r(7, 6, 10, 3, 1.5, '#FFF3B0', INK, 1), r(29, 6, 10, 3, 1.5, '#FFF3B0', INK, 1),
        r(5, 70, 36, 5, 2, INK),
        r(9, 76, 8, 2.5, 1, '#FF3B3B'), r(29, 76, 8, 2.5, 1, '#FF3B3B'),
    ]
def supercar(c):
    # 3 SIÊU XE (locked, premium): wedge supercar, gold underglow + gold trim, side intakes, wide gold-edged wing
    return [
        e(23, 44, 24, 40, GOLD + '2E'),                          # gold underglow
        r(7, 8, 36, 74, 12, SHADOW),
        r(0, 18, 7, 11, 2, INK, GOLD, 1.5), r(39, 18, 7, 11, 2, INK, GOLD, 1.5),
        r(0, 56, 7, 13, 2, INK, GOLD, 1.5), r(39, 56, 7, 13, 2, INK, GOLD, 1.5),
        p([16, 2, 30, 2, 39, 12, 42, 40, 42, 70, 38, 78, 8, 78, 4, 70, 4, 40, 7, 12], c, INK, 3),
        p([16, 2, 30, 2, 33, 8, 13, 8], GOLD, INK, 1.5),            # gold nose blade
        p([12, 12, 23, 30, 34, 12], None, '#FFFFFFB0', 1.6, True),   # hood crease
        p([11, 30, 23, 27, 35, 30, 33, 40, 13, 40], GLASS, INK, 2),
        p([13, 41, 33, 41, 31, 56, 15, 56], INK, INK, 2),            # black canopy
        p([16, 44, 30, 44, 29, 53, 17, 53], '#FFFFFF26'),
        p([5, 42, 9, 38, 9, 54, 5, 52], INK), p([41, 42, 37, 38, 37, 54, 41, 52], INK),   # side intakes
        r(18, 58, 10, 9, 2, INK, GOLD, 1.2),                        # engine cover
        r(1, 69, 44, 6, 2, INK, GOLD, 1.8),                         # wide wing
        r(10, 75, 26, 3, 1, '#FF3B3B'),
        r(8, 4, 8, 2.5, 1, '#FFF3B0'), r(30, 4, 8, 2.5, 1, '#FFF3B0'),
    ]
def formula(c):
    # 4 XE ĐUA F (locked, premium): open-wheel race car: exposed black wheels with gold hubs, front + rear wings,
    # cockpit with helmet, gold number disc
    return [
        r(9, 6, 28, 76, 10, SHADOW),
        r(1, 14, 9, 13, 3, INK), r(36, 14, 9, 13, 3, INK), r(0, 56, 11, 16, 3, INK), r(35, 56, 11, 16, 3, INK),
        c_(5.5, 20.5, 2.2, GOLD), c_(40.5, 20.5, 2.2, GOLD), c_(5.5, 64, 2.6, GOLD), c_(40.5, 64, 2.6, GOLD),
        r(3, 2, 40, 6, 2, c, INK, 2), r(3, 2, 40, 2.2, 1, GOLD),          # front wing
        p([20, 6, 26, 6, 29, 30, 34, 44, 34, 70, 12, 70, 12, 44, 17, 30], c, INK, 3),   # nose + body
        p([12, 46, 6, 50, 6, 62, 12, 64], c, INK, 2), p([34, 46, 40, 50, 40, 62, 34, 64], c, INK, 2),   # side pods
        r(21.5, 8, 3, 22, 1, '#FFFFFFA6'),
        e(23, 42, 6, 8, INK), c_(23, 41, 4.5, GOLD, INK, 1.5), r(19.5, 38.5, 7, 2.5, 1, GLASS),   # cockpit + helmet
        c_(23, 56, 5, GOLD, INK, 1.5), r(21.6, 53.5, 2.8, 5, 0.5, INK),                          # number 1
        r(4, 70, 38, 8, 2, INK), r(4, 70, 38, 2.4, 1, GOLD),              # rear wing
        r(20, 78, 6, 3, 1, '#FF3B3B'),
    ]
MODELS = [('city', 'XE PHỐ', 'CITY', city, False), ('sport', 'THỂ THAO', 'SPORT', sport, False),
          ('super', 'SIÊU XE', 'SUPERCAR', supercar, True), ('formula', 'XE ĐUA F', 'FORMULA', formula, True)]
CAR_L, CAR_R = '#FF6B3D', '#2BC4E8'

def sh_svg(s):
    st = f'stroke="{s["s"]}" stroke-width="{s["sw"] or 2}" stroke-linejoin="round" stroke-linecap="round"' if s.get('s') else ''
    def fl(v):
        if not v: return 'fill="none"'
        if len(v) == 9: return f'fill="{v[:7]}" fill-opacity="{int(v[7:], 16) / 255:.2f}"'
        return f'fill="{v}"'
    f = fl(s.get('f'))
    if s['t'] == 'r': return f'<rect x="{s["x"]}" y="{s["y"]}" width="{s["w"]}" height="{s["h"]}" rx="{s["r"]}" {f} {st}/>'
    if s['t'] == 'c': return f'<circle cx="{s["x"]}" cy="{s["y"]}" r="{s["r"]}" {f} {st}/>'
    if s['t'] == 'e': return f'<ellipse cx="{s["x"]}" cy="{s["y"]}" rx="{s["rx"]}" ry="{s["ry"]}" {f} {st}/>'
    pts = ' '.join(f'{v}' for v in s['pts'])
    tag = 'polyline' if s.get('open') else 'polygon'
    return f'<{tag} points="{pts}" {f} {st}/>'
def car(fn, col, x, y, k, alpha=1, rot=0):
    inner = ''.join(sh_svg(s) for s in fn(col))
    t = f'translate({x} {y}) scale({k})' + (f' rotate({rot} 23 41)' if rot else '')
    return f'<g transform="{t}" opacity="{alpha}">{inner}</g>'
def text(x, y, s, size, fill, weight=700, italic=False, anchor='start'):
    return f'<text x="{x}" y="{y}" font-family="Chakra Petch" font-weight="{weight}" {"font-style=\"italic\"" if italic else ""} font-size="{size}" fill="{fill}" text-anchor="{anchor}">{s}</text>'

W, H = 1600, 1200
o = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}"><rect width="{W}" height="{H}" fill="#1D2640"/>'
o += text(60, 80, 'XE ĐÔI — 4 mẫu xe mới (bản thiết kế 2026-12-06)', 46, '#FFC845', 700, True)
o += text(60, 120, 'Cùng khung 46×82 và vùng va chạm như cũ; 2 xe của một ván cùng mẫu, mỗi xe một màu (cam / xanh).', 22, '#C9D3E6', 600)
for i, (mid, vi, en, fn, prem) in enumerate(MODELS):
    x0 = 60 + i * 385
    o += f'<rect x="{x0}" y="160" width="355" height="640" rx="24" fill="#16203A" stroke="{"#FFC845" if prem else "#3A4560"}" stroke-width="{4 if prem else 2}"/>'
    if prem:
        o += f'<rect x="{x0 + 105}" y="146" width="145" height="30" rx="15" fill="#FFC845" stroke="{INK}" stroke-width="3"/>' + text(x0 + 177, 168, 'ĐẶC BIỆT', 17, INK, 700, False, 'middle')
    o += car(fn, CAR_L, x0 + 22, 215, 2.95) + car(fn, CAR_R, x0 + 196, 215, 2.95)
    o += text(x0 + 177, 545 + 120, vi, 34, '#FFFFFF', 700, True, 'middle')
    o += text(x0 + 177, 695, en, 18, '#8FA3C7', 600, False, 'middle')
    o += text(x0 + 177, 735, 'Mở sẵn' if not prem else 'Khóa · xem 1 QC để mở', 20, '#FFFFFF' if not prem else '#FFC845', 700, False, 'middle')
# in-game look: road with 4 lanes
o += text(60, 860, 'Cỡ thật trong game (trên đường 4 làn) và hàng chọn ở màn bắt đầu:', 24, '#C9D3E6', 600)
rx, ry, rw, rh = 60, 880, 600, 290
o += f'<rect x="{rx}" y="{ry}" width="{rw}" height="{rh}" fill="#1D2640" stroke="#8FA3C7" stroke-width="3"/>'
for k in range(1, 4):
    lx = rx + rw * k / 4
    if k == 2: o += f'<line x1="{lx}" y1="{ry}" x2="{lx}" y2="{ry + rh}" stroke="#FFC845" stroke-width="4"/>'
    else:
        for yy in range(ry, ry + rh, 40): o += f'<line x1="{lx}" y1="{yy}" x2="{lx}" y2="{yy + 22}" stroke="#8FA3C7" stroke-width="3"/>'
for i, (mid, vi, en, fn, prem) in enumerate(MODELS):
    o += car(fn, CAR_L if i < 2 else CAR_R, rx + 30 + i * 150, ry + 90, 1.2)
# start-screen row
for i, (mid, vi, en, fn, prem) in enumerate(MODELS):
    x = 790 + i * 100; y = 1010; locked = prem
    o += f'<circle cx="{x}" cy="{y}" r="36" fill="{"#3A4560" if locked else "#F6F8FC"}" stroke="{INK}" stroke-width="4"/>'
    if prem: o += f'<circle cx="{x}" cy="{y}" r="36" fill="none" stroke="#FFC845" stroke-width="3"/>'
    if i == 0: o += f'<circle cx="{x}" cy="{y}" r="44" fill="none" stroke="#FFC845" stroke-width="6"/>'
    o += car(fn, CAR_L, x - 13.8, y - 24.6, 0.6, 0.4 if locked else 1)
    if locked:
        o += f'<circle cx="{x + 26}" cy="{y - 26}" r="15" fill="#FFC845" stroke="{INK}" stroke-width="2"/>' + f'<rect x="{x + 18.5}" y="{y - 28}" width="15" height="11" rx="2.5" fill="{INK}"/>' + f'<path d="M{x + 22} {y - 28} v-3 a4 4 0 0 1 8 0 v3" fill="none" stroke="{INK}" stroke-width="3"/>'
        o += text(x, y + 60, 'Xem QC', 18, '#C9D3E6', 600, False, 'middle')
o += text(790 - 36, 1120, 'Mẫu khóa: mờ + ổ khóa + "Xem QC"; viền vàng cho 2 mẫu đặc biệt.', 19, '#C9D3E6', 600)
o += '</svg>'
open('cars.svg', 'w').write(o)
cairosvg.svg2png(url='cars.svg', write_to='cars.png')
json.dump({m[0]: m[3]('#C') for m in MODELS}, open('cars.json', 'w'))
print('ok')
