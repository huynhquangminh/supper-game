import json, sys
sys.path.insert(0, '/home/claude/g2gen')
from sprites import svg, rects, size, SPRITES

OUT = '/home/claude/g2/project/'
FONT = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin=""><link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@500;700;800&amp;display=swap" rel="stylesheet">'
INK = '#231F2E'
SUB = '#5B5468'
BG = '#FBF4E6'
CARD = '#FFFFFF'
STAGE = '#CDE7F0'


def page(title, w, h, body):
    return f'''<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
{FONT}
<style>
body{{margin:0}}
a{{color:#5B3AB0}}a:hover{{color:#3B2480}}
</style>
</helmet>
<div style="width: {w}px; height: {h}px; box-sizing: border-box; padding: 48px; background: {BG}; font-family: 'Be Vietnam Pro', system-ui, sans-serif; color: {INK}; display: flex; flex-direction: column; gap: 28px">
{body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''


def header(title, sub):
    return (f'<div style="display: flex; flex-direction: column; gap: 6px">'
            f'<h1 style="margin: 0; font-size: 34px; font-weight: 800; letter-spacing: -0.5px">{title}</h1>'
            f'<p style="margin: 0; font-size: 16px; color: {SUB}">{sub}</p></div>')


def card(sprites_html, name, lines, stage_h):
    ls = ''.join(f'<p style="margin: 0; font-size: 14px; line-height: 1.45; color: {SUB}"><b style="color: {INK}">{k}</b> {v}</p>' for k, v in lines)
    return (f'<div style="flex: 1 1 0; min-width: 0; background: {CARD}; border: 3px solid {INK}; border-bottom-width: 7px; border-radius: 14px; overflow: hidden; display: flex; flex-direction: column">'
            f'<div style="height: {stage_h}px; background: {STAGE}; border-bottom: 3px solid {INK}; display: flex; align-items: flex-end; justify-content: center; gap: 24px; padding-bottom: 24px; box-sizing: border-box">{sprites_html}</div>'
            f'<div style="padding: 18px 20px 20px; display: flex; flex-direction: column; gap: 8px">'
            f'<h2 style="margin: 0 0 4px; font-size: 21px; font-weight: 800">{name}</h2>{ls}</div></div>')


def row(cards):
    return f'<div style="display: flex; gap: 24px; flex: 1 1 auto">{"".join(cards)}</div>'


files = {}

# ---- Heroes ----
heroes = row([
    card(svg('hero_tick', 9, 'Tí Bánh Răng'), 'Tí Bánh Răng',
         [('Là ai:', 'cậu thợ sửa đồng hồ, kính bảo hộ trên trán, áo hoodie xanh ngọc, khăn cam, ba lô chong chóng.'),
          ('Khả năng:', 'giữ nút khi đang rơi thì chong chóng quay, lượn chậm một đoạn ngắn.'),
          ('Hợp với:', 'bối cảnh xưởng máy, phố cổ, bánh răng.')], 250),
    card(svg('hero_na', 9, 'Na Mưa'), 'Na Mưa',
         [('Là ai:', 'cô gái áo mưa vàng, ủng xanh dương, luôn cầm cây ô hồng.'),
          ('Khả năng:', 'mở ô để rơi chậm và đạp lên kẻ địch nảy cao hơn.'),
          ('Hợp với:', 'thành phố mùa mưa, mái nhà, vũng nước.')], 250),
    card(svg('hero_bo', 9, 'Bo Lò Xo'), 'Bo Lò Xo',
         [('Là ai:', 'robot hộp thiếc, mắt kính màu ngọc, ăng-ten đèn đỏ, chân là hai lò xo.'),
          ('Khả năng:', 'giữ nút để nén lò xo, thả ra nhảy cao theo lực nén.'),
          ('Hợp với:', 'công trường, nhà máy, vũ trụ.')], 250),
])
files['Main.dc.html'] = page('Nhân vật chính', 1100, 640,
                             header('Nhân vật chính — chọn 1', 'Ba nhân vật gốc, pixel 16×16. Chọn một (hoặc trộn ý), mình vẽ thêm dáng chạy, nhảy, thua.') + heroes)

# ---- Enemies ----
enemies = row([
    card(svg('beetle', 8, 'Bọ giáp tím'), 'Bọ giáp tím',
         [('Vai trò:', 'kẻ địch đi tuần, bò qua lại trên nền.'),
          ('Xử lý:', 'nhảy lên lưng thì nó lật ngửa, biến mất.')], 230),
    card(svg('pangolin', 7, 'Tê tê đi bộ') + svg('pangolin_ball', 7, 'Tê tê cuộn tròn'), 'Tê tê vảy cam',
         [('Vai trò:', 'thay cho kẻ địch có giáp.'),
          ('Xử lý:', 'đạp lần 1 thì cuộn tròn, gai không chạm được vài giây, phải nhảy qua; đạp lần 2 lúc nó vừa duỗi ra mới hạ được.')], 230),
    card(svg('mole', 8, 'Chuột chũi thợ mỏ'), 'Chuột chũi thợ mỏ',
         [('Vai trò:', 'kẻ địch núp, thay cho kiểu trồi lên từ ống.'),
          ('Xử lý:', 'trồi khỏi hố đất theo nhịp; đứng ngay trên hố thì nó không ra.')], 230),
    card(svg('flytrap', 8, 'Cây bẫy ruồi'), 'Cây bẫy ruồi',
         [('Vai trò:', 'chướng ngại đứng yên, mọc thẳng từ đất.'),
          ('Xử lý:', 'há ra rồi khép theo nhịp, canh lúc khép để nhảy qua. Không đạp được.')], 230),
])
files['Enemies.dc.html'] = page('Kẻ địch', 1300, 640,
                                header('Kẻ địch', 'Không có rùa, không có ống: tê tê thay vai có giáp, hố đất thay chỗ núp.') + enemies)

# ---- Blocks ----
blocks = row([
    card(svg('stone', 7, 'Khối đá'), 'Khối đá', [('Dùng:', 'bậc thang, tường, nền cứng.')], 190),
    card(svg('gearbox', 7, 'Hộp bánh răng'), 'Hộp bánh răng', [('Dùng:', 'khối bí mật: đập từ dưới lên rơi ra vật phẩm.')], 190),
    card(svg('grass', 7, 'Khối đất cỏ'), 'Đất cỏ', [('Dùng:', 'mặt đất chính, ghép liền thành dải.')], 190),
    card(svg('jar', 7, 'Chum sành'), 'Chum sành', [('Dùng:', 'bục đứng; có thể chứa vật phẩm khi đập vỡ.')], 190),
    card(svg('stakes', 7, 'Cọc tre'), 'Cọc tre nhọn', [('Dùng:', 'bẫy: chạm vào là mất mạng.')], 190),
])
files['Blocks.dc.html'] = page('Khối và địa hình', 1300, 480,
                               header('Khối & địa hình', 'Khối 16×16 tự vẽ, viền đậm, cạnh dưới dày.') + blocks)

# ---- Items ----
items = row([
    card(svg('gear', 10, 'Bánh răng đồng'), 'Bánh răng đồng', [('Tác dụng:', '+1 điểm, rải dọc đường.')], 170),
    card(svg('pearl', 10, 'Ngọc trai'), 'Ngọc trai', [('Tác dụng:', '+10 điểm, đặt ở chỗ khó lấy.')], 170),
    card(svg('spring', 8, 'Lò xo vàng'), 'Lò xo vàng', [('Tác dụng:', 'nhảy cao gấp đôi trong 8 giây.')], 170),
    card(svg('hourglass', 8, 'Đồng hồ cát'), 'Đồng hồ cát', [('Tác dụng:', 'kẻ địch chậm một nửa trong 5 giây.')], 170),
])
files['Items.dc.html'] = page('Vật phẩm', 1100, 440,
                              header('Vật phẩm', 'Vật thu thập và vật tăng sức mạnh.') + items)

# ---- Scene (original composition, logical 240x135, scale 4) ----
LW, LH, SC = 240, 135, 4
parts = []
# sky bands (dusk)
bands = [('#2E2A5A', 0, 30), ('#4B3F86', 30, 22), ('#7A5BA8', 52, 16), ('#C87AA8', 68, 14), ('#F2A47A', 82, 14), ('#FFD08A', 96, 39)]
for c, y, h in bands:
    parts.append(f'<rect x="0" y="{y}" width="{LW}" height="{h}" fill="{c}"></rect>')
# stars
for x, y in [(12, 6), (40, 14), (71, 4), (105, 18), (150, 8), (182, 20), (214, 5), (229, 15), (128, 26)]:
    parts.append(f'<rect x="{x}" y="{y}" width="1" height="1" fill="#FFF6C2"></rect>')
# moon
parts.append('<rect x="190" y="10" width="10" height="10" fill="#FFF1C9"></rect><rect x="196" y="10" width="4" height="4" fill="#4B3F86"></rect>')
# stepped far city / mesas
def mesa(x, w, top, col):
    return f'<rect x="{x}" y="{top}" width="{w}" height="{LH-top}" fill="{col}"></rect>'
for x, w, t in [(0, 30, 84), (26, 22, 76), (44, 40, 88), (80, 18, 70), (96, 34, 82), (128, 26, 74), (150, 44, 86), (190, 20, 72), (206, 34, 80)]:
    parts.append(mesa(x, w, t, '#5A4A8E'))
for x, w, t in [(0, 46, 96), (40, 30, 92), (66, 50, 100), (112, 30, 94), (138, 56, 98), (190, 50, 93)]:
    parts.append(mesa(x, w, t, '#8A5E9E'))
# ground: grass tiles at y=119 (16 high), with a gap (pit) with stakes
gy = 119
for tx in range(0, LW, 16):
    if tx in (112,):
        continue
    parts.append(rects('grass', tx, gy))
parts.append(f'<rect x="112" y="{gy}" width="16" height="16" fill="#3A2340"></rect>')
parts.append(rects('stakes', 112, gy + 7))
# stone staircase on the right
for (tx, ty) in [(176, 103), (192, 103), (192, 87), (208, 103), (208, 87), (208, 71), (224, 103), (224, 87), (224, 71)]:
    parts.append(rects('stone', tx, ty))
# floating row: stone, gearbox, stone over the pit area
for tx, nm in [(88, 'stone'), (104, 'gearbox'), (120, 'stone')]:
    parts.append(rects(nm, tx, 64))
# gears trail arc
for gx, gyy in [(70, 92), (80, 82), (92, 54), (102, 50), (112, 54), (142, 74), (152, 80)]:
    parts.append(rects('gear', gx, gyy))
parts.append(rects('pearl', 228, 60))
# jar on ground left
parts.append(rects('jar', 20, 103))
# flytrap
parts.append(rects('flytrap', 46, 104))
# mole popping at x=150 (sprite has its own mound)
parts.append(rects('mole', 150, 108))
# beetle walking
parts.append(rects('beetle', 84, 110))
# pangolin on stairs top
parts.append(rects('pangolin', 206, 62))
# hero mid-jump (Tí) near gears
parts.append(rects('hero_tick', 60, 70))
# spring item on jar
parts.append(rects('spring', 23, 92))
scene_svg = (f'<svg width="{LW*SC}" height="{LH*SC}" viewBox="0 0 {LW} {LH}" shape-rendering="crispEdges" role="img" '
             f'aria-label="Cảnh mẫu: Tí Bánh Răng nhảy qua hố cọc tre, thu bánh răng, gặp bọ giáp, cây bẫy ruồi, chuột chũi và tê tê trên bậc đá lúc hoàng hôn" '
             f'style="display: block; border: 3px solid {INK}; border-bottom-width: 7px; border-radius: 6px">{"".join(parts)}</svg>')
files['Scene.dc.html'] = page('Cảnh mẫu', 1100, 760,
                              header('Cảnh mẫu', 'Ghép thử mọi đối tượng trong một khung màn hình ngang, bối cảnh hoàng hôn. Chỉ để xem cảm giác, chưa phải thiết kế màn chơi.') +
                              f'<div style="display: flex; justify-content: center">{scene_svg}</div>')

if __name__ == '__main__':
  for fn, html in files.items():
    open(OUT + fn, 'w').write(html)

canvas = {
    "v": 3,
    "createdOnFiles": {"v": 1, "at": "2026-11-22T07:20:00Z"},
    "title": "Game 2 — Bộ đối tượng pixel art",
    "launch": {"view": "canvas"},
    "pages": [],
    "boards": {
        "Main.dc.html": {"x": 0, "y": 0, "w": 1100, "h": 640, "title": "Nhân vật chính"},
        "Enemies.dc.html": {"x": 1180, "y": 0, "w": 1300, "h": 640, "title": "Kẻ địch"},
        "Items.dc.html": {"x": 0, "y": 760, "w": 1100, "h": 440, "title": "Vật phẩm"},
        "Blocks.dc.html": {"x": 1180, "y": 760, "w": 1300, "h": 480, "title": "Khối & địa hình"},
        "Scene.dc.html": {"x": 0, "y": 1360, "w": 1100, "h": 760, "title": "Cảnh mẫu"},
    },
    "order": ["Main.dc.html", "Enemies.dc.html", "Items.dc.html", "Blocks.dc.html", "Scene.dc.html"],
    "notes": {"t1": {"x": 0, "y": -300, "text": "Game 2 — pixel art retro (bản nháp)", "kind": "title1", "maxW": 2480}},
    "designSystems": [],
}
if __name__ == '__main__':
  json.dump(canvas, open(OUT + 'canvas.json', 'w'), ensure_ascii=False, indent=1)
print({k: len(v) for k, v in files.items()})
