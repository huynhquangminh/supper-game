import json, math, sys
sys.path.insert(0, '/home/claude/g2gen')
import sprites as S
import obstacles  # cactus
from sprites import SPRITES, K
from build import page, header, card, row, INK, SUB, STAGE

OUT = '/home/claude/g2/project/'

# ---------- new sprites ----------
base = SPRITES['hero_tick']['rows']
pal_t = SPRITES['hero_tick']['pal']
SPRITES['tick_run1'] = dict(pal=pal_t, rows=base[:10] + [
    ".KTTTOTTTTTKPK..",
    "KSKTTTTTTTKPPK..",
    "..KTTDDTTTKPK...",
    "..KTTTTTTTK.....",
    ".KBBK...KBBK....",
    "KBBK.....KBBK...",
])
SPRITES['tick_run2'] = dict(pal=pal_t, rows=base[:10] + [
    ".KTTTOTTTTTKPK..",
    "..KTTTTTTTKPPK..",
    "..KTTDDTTSKPK...",
    "..KTTTTTTTK.....",
    "...KBBKBBK......",
    "...KBBKBBBK.....",
])
SPRITES['tick_fall'] = dict(pal=pal_t, rows=base[:9] + [
    "KSKOOOOOOOKSK...",
    ".KTTTOTTTTTKPK..",
    "..KTTTTTTTKPPK..",
    "..KTTDDTTTKPK...",
    "..KTTTTTTTK.....",
    "..KBBK.KBBK.....",
    "..KBK...KBK.....",
])
hurt_pal = dict(pal_t)
hurt_pal.update({'S': '#FFB3B3', 'T': '#FF7A7A', 'D': '#D64545', 'H': '#B5524A', 'O': '#FFD0A8'})
SPRITES['tick_hurt'] = dict(pal=hurt_pal, rows=base)

SPRITES['caterpillar'] = dict(pal={'K': K, 'G': '#7BD63A', 'g': '#3F9A1F', 'Y': '#FFE14D', 'W': '#FFFFFF', 'R': '#FF8FA3'}, rows=[
    "...........KK.K.",
    "..KK..KK..KYKKYK",
    ".KGGKKGGKKGGGGGK",
    "KGGgGGGgGGGGWKGK",
    "KGGgGGGgGGGGGGRK",
    "KgggggggggggggKK",
    ".KKKKKKKKKKKKKK.",
    ".K.K..K.K..K.K..",
])
SPRITES['coin'] = dict(pal={'K': K, 'Y': '#FFC93C', 'L': '#FFF0A8', 'y': '#C9921A'}, rows=[
    "..KKKKKK..",
    ".KYYYYYYK.",
    "KYLYYYYYyK",
    "KYLKKKKYyK",
    "KYYK..KYyK",
    "KYYK..KYyK",
    "KYYKKKKYyK",
    "KYYYYYYyyK",
    ".KyyyyyyK.",
    "..KKKKKK..",
])
SPRITES['slab_stone'] = dict(pal={'K': K, 'l': '#D1D5DB', 'S': '#9CA3AF', 's': '#6B7280'}, rows=[
    "KKKKKKKKKKKKKKKK",
    "KllllllKllllllll",
    "KlSSSSsKlSSSSSSs",
    "KlSSSSsKlSSSSSSs",
    "KssssssKssssssss",
    "KKKKKKKKKKKKKKKK",
])
SPRITES['slab_grass'] = dict(pal={'K': K, 'G': '#6BCB5B', 'g': '#3FAE49', 'D': '#B5763C', 'd': '#7A4B2A'}, rows=[
    "KKKKKKKKKKKKKKKK",
    "GGGGGGGGGGGGGGGG",
    "gGGgGGGGgGGGgGGg",
    "DgDDgDDDDgDDDgDD",
    "DDDdDDDDDDDdDDDD",
    "KKKKKKKKKKKKKKKK",
])
SPRITES['slab_spike'] = dict(pal={'K': K, 'B': '#C9D86B', 'b': '#7E8C2E', 'l': '#D1D5DB', 'S': '#9CA3AF', 's': '#6B7280'}, rows=[
    ".K...K...K...K..",
    ".K...K...K...K..",
    "KBK.KBK.KBK.KBK.",
    "KbK.KbK.KbK.KbK.",
    "KKKKKKKKKKKKKKKK",
    "KlllllllllllllKK",
    "KsSSsSSsSSsSSsSK",
    "KKKKKKKKKKKKKKKK",
])
SPRITES['top_stakes'] = dict(pal={'K': K, 'B': '#C9D86B', 'b': '#7E8C2E', 'W': '#8B5A2B', 'w': '#5E3A1A'}, rows=[
    "KKKKKKKKKKKKKKKK",
    "WWWWWWWWWWWWWWWW",
    "wwwwwwwwwwwwwwww",
    "KKKKKKKKKKKKKKKK",
    "KBK.KBK.KBK.KBK.",
    "KbK.KbK.KbK.KbK.",
    "KBK.KBK.KBK.KBK.",
    ".K...K...K...K..",
    ".K...K...K...K..",
])
SPRITES['heart'] = dict(pal={'K': K, 'R': '#FF5D6C', 'W': '#FFFFFF'}, rows=[
    ".KK.KK.",
    "KRWKRRK",
    "KRRRRRK",
    ".KRRRK.",
    "..KRK..",
    "...K...",
])
for name in ['tick_run1', 'tick_run2', 'tick_fall', 'caterpillar', 'coin', 'slab_stone', 'slab_grass', 'slab_spike', 'top_stakes', 'heart']:
    s = SPRITES[name]
    w = len(s['rows'][0])
    for i, r in enumerate(s['rows']):
        assert len(r) == w, (name, i, len(r))


# ---------- pixel buffer ----------
class Buf:
    def __init__(self, w, h, fill):
        self.w, self.h = w, h
        self.p = [[fill] * w for _ in range(h)]

    def rect(self, x, y, w, h, c):
        for yy in range(max(0, y), min(self.h, y + h)):
            for xx in range(max(0, x), min(self.w, x + w)):
                self.p[yy][xx] = c

    def disc(self, cx, cy, r, c, r_in=-1):
        for yy in range(int(cy - r - 1), int(cy + r + 2)):
            for xx in range(int(cx - r - 1), int(cx + r + 2)):
                d = math.hypot(xx + 0.5 - cx, yy + 0.5 - cy)
                if d <= r and d > r_in and 0 <= xx < self.w and 0 <= yy < self.h:
                    self.p[yy][xx] = c

    def gear(self, cx, cy, r, c, hole, teeth=8, rot=0.0):
        for yy in range(int(cy - r - 4), int(cy + r + 5)):
            for xx in range(int(cx - r - 4), int(cx + r + 5)):
                dx, dy = xx + 0.5 - cx, yy + 0.5 - cy
                d = math.hypot(dx, dy)
                a = math.atan2(dy, dx) + rot
                tooth = (math.cos(a * teeth) > 0.35)
                outer = r + (3 if tooth else 0)
                if r * 0.35 < d <= outer and 0 <= xx < self.w and 0 <= yy < self.h:
                    self.p[yy][xx] = c
        self.disc(cx, cy, r * 0.35, hole)

    def sprite(self, name, ox, oy):
        s = SPRITES[name]
        for y, rw in enumerate(s['rows']):
            for x, ch in enumerate(rw):
                if ch != '.' and 0 <= x + ox < self.w and 0 <= y + oy < self.h:
                    self.p[y + oy][x + ox] = s['pal'][ch]

    def svg(self, scale, label, extra_style=''):
        out = []
        for y in range(self.h):
            x = 0
            rw = self.p[y]
            while x < self.w:
                c = rw[x]
                x2 = x
                while x2 < self.w and rw[x2] == c:
                    x2 += 1
                if c is not None:
                    out.append(f'<rect x="{x}" y="{y}" width="{x2-x}" height="1" fill="{c}"></rect>')
                x = x2
        return (f'<svg width="{self.w*scale}" height="{self.h*scale}" viewBox="0 0 {self.w} {self.h}" shape-rendering="crispEdges" '
                f'role="img" aria-label="{label}" style="display: block; {extra_style}">{"".join(out)}</svg>')


BW, BH = 90, 160


def bg_workshop(b=None):
    b = b or Buf(BW, BH, '#7A3F28')
    # brick wall
    for y in range(0, b.h, 6):
        off = 0 if (y // 6) % 2 == 0 else 6
        b.rect(0, y + 5, b.w, 1, '#5C2D1C')
        for x in range(-12 + off, b.w, 12):
            b.rect(x, y, 1, 5, '#5C2D1C')
            b.rect(x + 2, y + 1, 4, 1, '#8E4D33')
    b.gear(18, 40, 13, '#B0702E', '#7A3F28', teeth=9, rot=0.2)
    b.gear(70, 92, 17, '#9A5F25', '#7A3F28', teeth=11, rot=0.1)
    b.gear(22, 134, 9, '#B0702E', '#7A3F28', teeth=7)
    # shelf with clocks
    for sy in (64, 118):
        b.rect(44 if sy == 64 else 48, sy, 40, 2, '#4A2414')
    for cx, cy, r in [(52, 58, 5), (66, 57, 6), (79, 59, 4)]:
        b.disc(cx, cy, r + 1, K)
        b.disc(cx, cy, r, '#FFF1C9')
        b.rect(cx, cy - r + 1, 1, r - 1, K)
        b.rect(cx, cy, r - 2, 1, K)
    # lamps glow
    for lx, ly in [(40, 14), (12, 96)]:
        b.disc(lx, ly + 4, 7, '#9A5536')
        b.disc(lx, ly + 4, 4, '#C9783F')
        b.rect(lx, 0 if ly == 14 else ly - 6, 1, 6, K)
        b.disc(lx, ly + 4, 2, '#FFE08A')
    return b


def bg_tower(b=None):
    b = b or Buf(BW, BH, '#4E4268')
    # stone blocks texture
    for y in range(0, b.h, 10):
        off = 0 if (y // 10) % 2 == 0 else 8
        b.rect(0, y + 9, b.w, 1, '#3A3052')
        for x in range(-16 + off, b.w, 16):
            b.rect(x, y, 1, 9, '#3A3052')
            b.rect(x + 2, y + 1, 6, 1, '#62567E')
    # round window with dusk sky
    cx, cy, r = 45, 46, 22
    b.disc(cx, cy, r + 3, '#2A2140')
    sky = ['#3B2E6E', '#5E3F8E', '#9A5AA8', '#D9789A', '#F2A47A', '#FFD08A']
    for yy in range(cy - r, cy + r + 1):
        idx = min(len(sky) - 1, max(0, (yy - (cy - r)) * len(sky) // (2 * r + 1)))
        for xx in range(cx - r, cx + r + 1):
            if math.hypot(xx + 0.5 - cx, yy + 0.5 - cy) <= r:
                b.p[yy][xx] = sky[idx]
    b.rect(cx - r, cy, 2 * r + 1, 1, '#2A2140')
    b.rect(cx, cy - r, 1, 2 * r + 1, '#2A2140')
    b.disc(cx + 9, cy - 9, 3, '#FFF1C9')
    # beams
    b.rect(0, 84, b.w, 4, '#6E4A2A')
    b.rect(0, 88, b.w, 1, '#3E2814')
    b.rect(0, 150, b.w, 4, '#6E4A2A')
    # pendulum
    b.rect(60, 88, 1, 44, '#C9A24A')
    b.disc(60.5, 136, 7, '#C9A24A')
    b.disc(60.5, 136, 4, '#F2D27A')
    # small gears
    b.gear(14, 116, 8, '#6B5A8E', '#4E4268', teeth=7)
    return b


def bg_steam(b=None):
    b = b or Buf(BW, BH, '#15222E')
    for y in range(0, b.h, 8):
        b.rect(0, y, b.w, 1, '#1B2B39')
    # pipes
    for px in (10, 74):
        b.rect(px, 0, 6, b.h, '#8A5226')
        b.rect(px + 1, 0, 2, b.h, '#C98448')
        for jy in range(12, b.h, 34):
            b.rect(px - 1, jy, 8, 3, '#5E3415')
    b.rect(16, 58, 58, 5, '#8A5226')
    b.rect(16, 59, 58, 2, '#C98448')
    b.rect(16, 122, 58, 5, '#8A5226')
    b.rect(16, 123, 58, 2, '#C98448')
    # valves
    for vx, vy in [(44, 60), (30, 124)]:
        b.disc(vx + 0.5, vy + 1.5, 5, '#C94F4F')
        b.disc(vx + 0.5, vy + 1.5, 2, '#15222E')
    # teal lamps
    for lx, ly in [(46, 26), (54, 92), (36, 146)]:
        b.disc(lx, ly, 8, '#1C3B45')
        b.disc(lx, ly, 5, '#21616A')
        b.disc(lx, ly, 2, '#2EE6C0')
    # steam puffs
    for sx, sy in [(64, 40), (68, 36), (60, 34), (22, 104), (26, 100)]:
        b.disc(sx, sy, 3, '#3C5566')
    return b


files = {}

# ---- Poses ----
poses = row([
    card(S.svg('hero_tick', 8, 'Tí đứng'), 'Đứng', [('Khi:', 'đứng yên trên thanh.')], 200),
    card(S.svg('tick_run1', 8, 'Tí chạy khung 1') + S.svg('tick_run2', 8, 'Tí chạy khung 2'), 'Chạy (2 khung)', [('Khi:', 'kéo tay sang trái/phải; lật hình khi đi trái.')], 200),
    card(S.svg('tick_fall', 8, 'Tí rơi'), 'Rơi', [('Khi:', 'không có thanh dưới chân.')], 200),
    card(S.svg('tick_hurt', 8, 'Tí bị thương'), 'Mất mạng', [('Khi:', 'chạm kẻ địch, gai; nháy đỏ.')], 200),
])
files['Poses.dc.html'] = page('Tí Bánh Răng — các dáng', 1100, 460,
                              header('Tí Bánh Răng — các dáng', 'Bộ dáng cho Tí Rơi Tháp. Sau này có thể thêm khung cho mượt.') + poses)

# ---- New objects ----
def slab_row(name, n=4):
    w, h = S.size(name)
    b = Buf(w * n, h, None)
    for i in range(n):
        b.sprite(name, i * w, 0)
    return b.svg(4, name)

newobj = row([
    card(S.svg('caterpillar', 7, 'Sâu xanh lá'), 'Sâu xanh lá', [('Vai trò:', 'bò qua lại trên thanh; chạm là −1 mạng.')], 170),
    card(S.svg('cactus', 7, 'Cây xương rồng'), 'Cây xương rồng', [('Vai trò:', 'đứng yên trên thanh; rơi xuống trúng là −1 mạng, đi ngang qua thì không sao.')], 170),
    card(S.svg('coin', 8, 'Đồng xu vàng'), 'Đồng xu vàng', [('Điểm:', '+1. Xu lỗ vuông, kiểu xu xưa.')], 170),
    card(S.svg('heart', 9, 'Trái tim'), 'Trái tim', [('Dùng:', 'hiện 3 mạng trên màn hình; nhặt trên thanh thì +1 mạng (tối đa 3).')], 170),
])
slabs = row([
    card(slab_row('slab_stone'), 'Thanh đá', [('Loại:', 'thanh thường.')], 120),
    card(slab_row('slab_grass'), 'Thanh đất cỏ', [('Loại:', 'thanh thường.')], 120),
    card(slab_row('slab_spike'), 'Thanh gai', [('Loại:', 'rơi trúng là −1 mạng.')], 120),
    card(slab_row('top_stakes'), 'Cọc mép trên', [('Loại:', 'bị đẩy chạm vào là −1 mạng.')], 120),
])
files['NewObjects.dc.html'] = page('Đối tượng mới cho Tí Rơi Tháp', 1300, 720,
                                   header('Đối tượng mới', 'Thanh dài ghép từ nhiều ô 16×6; độ dài thanh thay đổi theo độ khó.') +
                                   newobj + slabs)

# ---- Backgrounds ----
def bg_card(b, name, when, desc):
    return (f'<div style="display: flex; flex-direction: column; gap: 10px; flex: 1 1 0; align-items: center">'
            f'{b.svg(3, name, f"border: 3px solid {INK}; border-bottom-width: 7px; border-radius: 6px")}'
            f'<h2 style="margin: 4px 0 0; font-size: 20px; font-weight: 800">{name}</h2>'
            f'<p style="margin: 0; font-size: 14px; font-weight: 700; color: {INK}">{when}</p>'
            f'<p style="margin: 0; font-size: 14px; line-height: 1.45; color: {SUB}; text-align: center; max-width: 290px">{desc}</p></div>')

bgs = (f'<div style="display: flex; gap: 32px">'
       + bg_card(bg_workshop(), 'Xưởng đồng hồ', '0–49 điểm', 'Tường gạch ấm, bánh răng lớn, kệ đồng hồ, đèn vàng.')
       + bg_card(bg_tower(), 'Lòng tháp lúc hoàng hôn', '50–119 điểm', 'Tường đá tím, cửa sổ tròn nhìn ra trời cam, con lắc vàng.')
       + bg_card(bg_steam(), 'Hầm hơi nước', 'Từ 120 điểm', 'Nền tối, ống đồng, van đỏ, đèn xanh ngọc, hơi nước.')
       + '</div>')
files['Backgrounds.dc.html'] = page('Ba background', 1100, 860,
                                    header('3 background (đổi theo điểm)', 'Bản phác 90×160 pixel. Bản thật vẽ nối liền theo chiều dọc để trôi mãi không thấy đường nối.') + bgs)

# ---- Gameplay mockup (130x280 logical, scale 3) ----
MW, MH = 130, 280
m = Buf(MW, MH, None)
# tile workshop bg twice (scaled region)
w1 = bg_workshop(Buf(MW, MH, '#7A3F28'))
m = w1
# top stakes row at y=14 (below safe area)
for tx in range(0, MW, 16):
    m.sprite('top_stakes', tx, 12)
# platforms: (x, y, tiles, kind)
plats = [(8, 52, 3, 'slab_grass'), (70, 84, 3, 'slab_stone'), (20, 122, 4, 'slab_stone'), (82, 156, 3, 'slab_spike'),
         (4, 190, 3, 'slab_grass'), (60, 222, 4, 'slab_grass'), (16, 262, 3, 'slab_stone')]
for x, y, n, k in plats:
    for i in range(n):
        m.sprite(k, x + i * 16, y - (2 if k == 'slab_spike' else 0))
# entities
m.sprite('hero_tick', 28, 106)          # Tí on stone at y=122
m.sprite('beetle', 92, 75)              # on stone at 84
m.sprite('caterpillar', 74, 214)        # on grass at 222
m.sprite('flytrap', 10, 175)            # on grass at 190
m.sprite('coin', 44, 38)
m.sprite('coin', 58, 112)
m.sprite('pearl', 22, 252)
m.sprite('coin', 102, 206)
# HUD: score top center, lives top-right
hud = (f'<div style="position: absolute; top: 72px; left: 0; right: 0; text-align: center; font-size: 44px; font-weight: 800; color: #FFF6E0; '
       f'text-shadow: 3px 3px 0 {INK}">12</div>'
       f'<div style="position: absolute; top: 6px; right: 10px; display: flex; gap: 6px">'
       + S.svg('heart', 4, 'Mạng 1') + S.svg('heart', 4, 'Mạng 2') + S.svg('heart', 4, 'Mạng 3') + '</div>'
       f'<div style="position: absolute; top: 2px; left: 6px; width: 30px; height: 30px; border: 2px dashed #FFF6E0; border-radius: 50%"></div>')
phone = (f'<div style="position: relative; width: {MW*3}px; height: {MH*3}px; border: 4px solid {INK}; border-bottom-width: 8px; border-radius: 18px; overflow: hidden">'
         f'{m.svg(3, "Màn chơi mẫu Tí Rơi Tháp")}{hud}</div>')
notes = (f'<div style="display: flex; flex-direction: column; gap: 10px; max-width: 300px">'
         + ''.join(f'<p style="margin: 0; font-size: 14px; line-height: 1.5; color: {SUB}"><b style="color: {INK}">{k}</b> {v}</p>' for k, v in [
             ('Thanh:', 'trôi từ dưới lên, mỗi thanh chạm mép trên +1 điểm.'),
             ('Tí:', 'kéo ngón tay qua lại, Tí đi đúng bằng quãng kéo. Hai mép trái phải là tường.'),
             ('Mạng:', '3 tim góc trên phải. Chạm cọc, thanh gai, kẻ địch hoặc rơi khỏi đáy: −1 mạng.'),
             ('Vòng nét đứt:', 'chỗ nút tạm dừng của Core (đè lên khung game).'),
             ('Điểm:', 'số to giữa màn hình, dưới hàng cọc.'),
         ]) + '</div>')
files['Mockup.dc.html'] = page('Màn chơi mẫu', 860, 1000,
                               header('Màn chơi mẫu (dọc)', 'Bố cục thử trên màn hình điện thoại, nền Xưởng đồng hồ.') +
                               f'<div style="display: flex; gap: 36px; align-items: flex-start">{phone}{notes}</div>')

if __name__ == '__main__':
  for fn, html in files.items():
    open(OUT + fn, 'w').write(html)

if __name__ == '__main__':
  cv = json.load(open(OUT + 'canvas.json'))
  cv['title'] = 'Tí Rơi Tháp — Bộ đối tượng pixel art'
  cv['notes']['t1']['text'] = 'Bộ đối tượng gốc (bản nháp)'
  cv['notes']['t2'] = {"x": 0, "y": 2240, "text": "Tí Rơi Tháp — game 4", "kind": "title1", "maxW": 2480}
  cv['boards'].update({
      "Mockup.dc.html": {"x": 0, "y": 2580, "w": 860, "h": 1000, "title": "Màn chơi mẫu"},
      "Backgrounds.dc.html": {"x": 940, "y": 2580, "w": 1100, "h": 860, "title": "3 background"},
      "Poses.dc.html": {"x": 0, "y": 3700, "w": 1100, "h": 460, "title": "Tí — các dáng"},
      "NewObjects.dc.html": {"x": 1180, "y": 3700, "w": 1300, "h": 720, "title": "Đối tượng mới"},
  })
  cv['order'] += ["Mockup.dc.html", "Backgrounds.dc.html", "Poses.dc.html", "NewObjects.dc.html"]
  json.dump(cv, open(OUT + 'canvas.json', 'w'), ensure_ascii=False, indent=1)
  print({k: len(v) for k, v in files.items()})
