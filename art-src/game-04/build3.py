"""Game 4 (Tí Rơi Tháp) — full screen flow artboards. All art original."""
import json, sys
sys.path.insert(0, '/home/claude/g2gen')
import sprites as S
from sprites import SPRITES, K
from build2 import Buf, bg_workshop, bg_tower, bg_steam
import obstacles  # cactus

OUT = '/home/claude/g2/project/'
INK = '#231F2E'
CREAM = '#FFF6E0'
ORANGE = '#FF8A3D'
TEAL = '#2BA39A'
FONT = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="">'
        '<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@500;700;800&amp;family=Press+Start+2P&amp;display=swap" rel="stylesheet">')

SPRITES['heart_empty'] = dict(pal={'K': K, 'R': '#5B5468', 'W': '#7D7590'}, rows=SPRITES['heart']['rows'])
SPRITES['heart_item'] = dict(pal={'K': K, 'R': '#FF5D6C', 'W': '#FFFFFF', 'r': '#C73A4A'}, rows=[
    ".KKK.KKK.",
    "KRWRKRRRK",
    "KWRRRRRrK",
    "KRRRRRRrK",
    ".KRRRRrK.",
    "..KRRrK..",
    "...KrK...",
    "....K....",
])

MW, MH, SC = 130, 280, 3


def plat(b, x, y, n, kind):
    for i in range(n):
        b.sprite(kind, x + i * 16, y - (4 if kind == 'slab_spike' else 0))


def on(b, name, x, py):
    w, h = S.size(name)
    b.sprite(name, x, py - h)


def stakes(b):
    for tx in range(0, MW, 16):
        b.sprite('top_stakes', tx, 12)


def hearts(full):
    return ''.join(S.svg('heart' if i < full else 'heart_empty', 4, 'Mạng còn' if i < full else 'Mạng đã mất') for i in range(3))


def hud(score, full):
    return (f'<div style="position: absolute; top: 72px; left: 0; right: 0; text-align: center; font-family: \'Press Start 2P\', monospace; font-size: 30px; color: {CREAM}; '
            f'text-shadow: 3px 3px 0 {INK}">{score}</div>'
            f'<div style="position: absolute; top: 8px; right: 10px; display: flex; gap: 6px">{hearts(full)}</div>')


PAUSE = (f'<div style="position: absolute; top: 4px; left: 8px; width: 30px; height: 30px; border: 2px dashed {CREAM}; border-radius: 50%; box-sizing: border-box"></div>')


def phone(title, layers, href_map=None):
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
a{{color:{CREAM}}}a:hover{{color:#FFFFFF}}
</style>
</helmet>
<div style="position: relative; width: 390px; height: 840px; overflow: hidden; background: {INK}; font-family: 'Be Vietnam Pro', system-ui, sans-serif; color: {INK}">
{layers}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":840}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''


def btn(label, href, color, icon='', big=True):
    pad = '16px 0' if big else '11px 0'
    fs = 22 if big else 16
    return (f'<a href="{href}" style="display: flex; align-items: center; justify-content: center; gap: 10px; width: 100%; box-sizing: border-box; padding: {pad}; '
            f'background: {color}; color: {INK}; text-decoration: none; font-weight: 800; font-size: {fs}px; border: 3px solid {INK}; border-bottom-width: 7px; border-radius: 12px">{icon}{label}</a>')


ICON_PLAY = f'<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4 L20 12 L7 20 Z" fill="{INK}"></path></svg>'
ICON_RETRY = f'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 3-6.2"></path><path d="M4 4v5h5"></path></svg>'
ICON_MAP = f'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="{INK}" stroke-width="3" stroke-linejoin="round" aria-hidden="true"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"></path><path d="M9 4v14M15 6v14"></path></svg>'
ICON_HELP = f'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1 1-1 1.7"></path><path d="M12 17h.01"></path></svg>'

files = {}

# ---------- 1. Start ----------
b = bg_workshop(Buf(MW, MH, '#7A3F28'))
plat(b, 33, 176, 4, 'slab_stone')
on(b, 'hero_tick', 57, 176)
plat(b, 6, 236, 3, 'slab_grass')
plat(b, 84, 262, 3, 'slab_grass')
on(b, 'coin', 20, 236)
layers = (b.svg(SC, 'Nền xưởng đồng hồ, Tí đứng trên thanh đá') +
          f'<div style="position: absolute; inset: 0; background: rgba(35, 31, 46, 0.35)"></div>' + PAUSE +
          f'<div style="position: absolute; top: 110px; left: 0; right: 0; display: flex; flex-direction: column; align-items: center; gap: 6px">'
          f'<h1 style="margin: 0; font-size: 52px; font-weight: 800; line-height: 1; color: {CREAM}; text-shadow: 4px 4px 0 {INK}, -2px -2px 0 {INK}, 2px -2px 0 {INK}, -2px 2px 0 {INK}">Tí Rơi Tháp</h1>'
          f'<p style="margin: 0; font-size: 15px; font-weight: 700; color: {CREAM}; letter-spacing: 3px; text-shadow: 2px 2px 0 {INK}">TOWER DROP</p></div>'
          f'<div style="position: absolute; top: 560px; left: 0; right: 0; display: flex; justify-content: center">'
          f'<p style="margin: 0; padding: 8px 18px; background: {CREAM}; border: 3px solid {INK}; border-radius: 999px; font-size: 16px; font-weight: 800">Kỷ lục: '
          f'<span style="font-family: \'Press Start 2P\', monospace; font-size: 14px">87</span></p></div>'
          f'<div style="position: absolute; left: 40px; right: 40px; bottom: 56px; display: flex; flex-direction: column; gap: 14px">'
          + btn('Chơi', 'Tutorial.dc.html', ORANGE, ICON_PLAY) + btn('Cách chơi', 'Tutorial.dc.html', CREAM, ICON_HELP, big=False) + '</div>')
files['Start.dc.html'] = phone('Tí Rơi Tháp — màn bắt đầu', layers)

# ---------- 2. Tutorial ----------
b = bg_workshop(Buf(MW, MH, '#7A3F28'))
stakes(b)
plat(b, 14, 120, 4, 'slab_stone')
plat(b, 70, 200, 3, 'slab_grass')


def tile(sprite_html, caption):
    return (f'<div style="display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 6px; background: #FFFFFF; border: 2px solid {INK}; border-radius: 8px; padding: 8px 4px; min-width: 0">'
            f'{sprite_html}<p style="margin: 0; font-size: 12px; line-height: 1.25; font-weight: 700; text-align: center">{caption}</p></div>')


def fall_icon():
    return (f'<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="{INK}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
            f'<path d="M12 3v13"></path><path d="M6 11l6 6 6-6"></path><path d="M3 21h18" stroke-dasharray="2 3"></path></svg>')


demo = Buf(64, 26, None)
for i in range(4):
    demo.sprite('slab_stone', i * 16, 20)
demo.sprite('hero_tick', 24, 4)
drag_demo = (f'<div style="position: relative; display: flex; justify-content: center; padding-top: 4px">{demo.svg(3, "Tí đứng trên thanh")}'
             f'<svg width="230" height="40" viewBox="0 0 230 40" style="position: absolute; left: 50%; top: 92px; transform: translateX(-50%)" aria-hidden="true">'
             f'<path d="M30 20 H200" stroke="{INK}" stroke-width="3" stroke-dasharray="6 6"></path>'
             f'<path d="M18 20 L34 10 L34 30 Z" fill="{INK}"></path><path d="M212 20 L196 10 L196 30 Z" fill="{INK}"></path>'
             f'<circle cx="115" cy="20" r="13" fill="{ORANGE}" stroke="{INK}" stroke-width="3"></circle></svg></div>')

section_title = lambda t: f'<h2 style="margin: 0; font-size: 16px; font-weight: 800">{t}</h2>'
grid = lambda items, cols: f'<div style="display: grid; grid-template-columns: repeat({cols}, minmax(0, 1fr)); gap: 8px">{"".join(items)}</div>'

panel = (f'<div style="position: absolute; left: 16px; right: 16px; top: 46px; bottom: 20px; background: {CREAM}; border: 3px solid {INK}; border-bottom-width: 8px; border-radius: 16px; '
         f'padding: 16px 16px 18px; box-sizing: border-box; display: flex; flex-direction: column; gap: 12px">'
         f'<h1 style="margin: 0; font-size: 28px; font-weight: 800; text-align: center">Cách chơi</h1>'
         + section_title('1. Kéo ngón tay để Tí đi qua lại') + drag_demo +
         f'<p style="margin: 34px 0 0; font-size: 13px; line-height: 1.4; color: #4A4458">Thanh trôi dần lên. Đi ra khỏi thanh để rơi xuống thanh bên dưới. Hai bên là tường.</p>'
         + section_title('2. Mất 1 mạng khi') +
         grid([
             tile(S.svg('top_stakes', 3), 'Chạm cọc mép trên'),
             tile(S.svg('slab_spike', 3), 'Rơi trúng thanh gai'),
             tile(fall_icon(), 'Rơi khỏi đáy'),
             tile(S.svg('beetle', 3), 'Chạm bọ'),
             tile(S.svg('caterpillar', 3), 'Chạm sâu'),
             tile(S.svg('flytrap', 2), 'Rơi trúng cây bẫy ruồi'),
             tile(S.svg('cactus', 2), 'Rơi trúng xương rồng'),
         ], 4)
         + section_title('3. Nhặt để có thêm') +
         grid([
             tile(S.svg('coin', 3), '+1 điểm'),
             tile(S.svg('pearl', 4), '+2 điểm'),
             tile(S.svg('heart_item', 3), '+1 mạng (tối đa 3)'),
         ], 3)
         + f'<div style="margin-top: auto; display: flex; flex-direction: column; gap: 10px">'
         f'<p style="margin: 0; text-align: center; font-size: 14px; font-weight: 800">Mỗi ván có 3 mạng · Mỗi thanh chạm mép trên +1 điểm</p>'
         + btn('Chạm để bắt đầu', 'Play1.dc.html', ORANGE, ICON_PLAY, big=False) + '</div></div>')
layers = (b.svg(SC, 'Nền xưởng đồng hồ phía sau bảng hướng dẫn') +
          f'<div style="position: absolute; inset: 0; background: rgba(35, 31, 46, 0.6)"></div>' + PAUSE + panel)
files['Tutorial.dc.html'] = phone('Tí Rơi Tháp — hướng dẫn', layers)

# ---------- 3. Play — workshop (0–49) ----------
b = bg_workshop(Buf(MW, MH, '#7A3F28'))
stakes(b)
plat(b, 10, 62, 3, 'slab_grass');  on(b, 'coin', 26, 62)
plat(b, 80, 98, 2, 'slab_spike')
plat(b, 20, 132, 4, 'slab_stone'); on(b, 'hero_tick', 38, 132)
plat(b, 66, 170, 3, 'slab_grass'); on(b, 'beetle', 76, 170)
plat(b, 6, 206, 2, 'slab_stone');  on(b, 'coin', 17, 206)
plat(b, 50, 242, 5, 'slab_grass'); on(b, 'pearl', 100, 242)
plat(b, 14, 276, 3, 'slab_stone')
layers = b.svg(SC, 'Đang chơi ở Xưởng đồng hồ: Tí trên thanh đá, bọ giáp tím, xu, ngọc, thanh gai') + PAUSE + hud(23, 3)
files['Play1.dc.html'] = phone('Tí Rơi Tháp — đang chơi, xưởng đồng hồ', layers)

# ---------- 4. Lost a life / respawn — tower (50–119) ----------
b = bg_tower(Buf(MW, MH, '#4E4268'))
stakes(b)
plat(b, 74, 40, 3, 'slab_stone')
plat(b, 8, 84, 3, 'slab_grass'); on(b, 'caterpillar', 20, 84)
plat(b, 68, 124, 1, 'slab_spike')
plat(b, 20, 160, 4, 'slab_stone'); on(b, 'flytrap', 50, 160)
plat(b, 78, 200, 3, 'slab_grass'); on(b, 'coin', 92, 200)
plat(b, 4, 236, 3, 'slab_stone')
plat(b, 46, 272, 4, 'slab_grass')
tick = S.svg('hero_tick', SC, 'Tí hồi sinh, đang nhấp nháy')
layers = (b.svg(SC, 'Lòng tháp lúc hoàng hôn, vừa mất 1 mạng') + PAUSE + hud(61, 2) +
          f'<div style="position: absolute; left: {(46 + 22) * SC}px; top: {(272 - 16) * SC}px; opacity: 0.55">{tick}</div>'
          f'<div style="position: absolute; left: {(46 + 22) * SC - 6}px; top: {(272 - 16) * SC - 6}px; width: {16 * SC + 12}px; height: {16 * SC + 12}px; border: 2px dashed {CREAM}; border-radius: 8px; box-sizing: border-box"></div>'
          f'<p style="position: absolute; left: 70px; top: 704px; margin: 0; padding: 6px 12px; background: {CREAM}; border: 2px solid {INK}; border-radius: 999px; font-size: 13px; font-weight: 800">Hồi sinh ở thanh dưới cùng · nháy 2 giây</p>'
          f'<p style="position: absolute; right: 20px; top: 44px; margin: 0; font-family: \'Press Start 2P\', monospace; font-size: 16px; color: #FF5D6C; text-shadow: 2px 2px 0 {INK}">−1</p>')
files['Respawn.dc.html'] = phone('Tí Rơi Tháp — mất mạng và hồi sinh', layers)

# ---------- 5. Play — steam (120+) ----------
b = bg_steam(Buf(MW, MH, '#15222E'))
stakes(b)
plat(b, 6, 56, 3, 'slab_stone'); on(b, 'beetle', 14, 56)
plat(b, 84, 88, 3, 'slab_spike')
plat(b, 40, 118, 3, 'slab_grass'); on(b, 'hero_tick', 52, 118)
plat(b, 76, 154, 3, 'slab_stone'); on(b, 'flytrap', 100, 154); on(b, 'heart_item', 82, 154)
plat(b, 4, 186, 4, 'slab_grass'); on(b, 'caterpillar', 30, 186)
plat(b, 70, 220, 2, 'slab_spike')
plat(b, 24, 250, 3, 'slab_stone'); on(b, 'coin', 40, 250)
plat(b, 82, 278, 3, 'slab_grass')
layers = b.svg(SC, 'Hầm hơi nước: nhiều kẻ địch, tim nằm trên thanh có cây bẫy ruồi') + PAUSE + hud(134, 1)
files['Play3.dc.html'] = phone('Tí Rơi Tháp — đang chơi, hầm hơi nước', layers)

# ---------- 6. Result ----------
b = bg_steam(Buf(MW, MH, '#15222E'))
stakes(b)
plat(b, 20, 160, 4, 'slab_stone')
on(b, 'tick_hurt', 44, 160)
row_ = lambda k, v: (f'<div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; background: #FFFFFF; border: 2px solid {INK}; border-radius: 10px">'
                     f'<span style="font-size: 15px; font-weight: 700">{k}</span><span style="font-size: 15px; font-weight: 800">{v}</span></div>')
result_panel = (f'<div style="position: absolute; left: 24px; right: 24px; top: 150px; background: {CREAM}; border: 3px solid {INK}; border-bottom-width: 8px; border-radius: 16px; '
                f'padding: 22px 18px; box-sizing: border-box; display: flex; flex-direction: column; gap: 12px; align-items: stretch">'
                f'<p style="margin: 0; text-align: center; font-size: 18px; font-weight: 800; color: #4A4458">Hết mạng!</p>'
                f'<p style="margin: 0; text-align: center; font-family: \'Press Start 2P\', monospace; font-size: 54px; line-height: 1.1">134</p>'
                f'<div style="display: flex; justify-content: center"><span style="padding: 5px 14px; background: {ORANGE}; border: 2px solid {INK}; border-radius: 999px; font-size: 15px; font-weight: 800">Kỷ lục mới!</span></div>'
                + row_('Kỷ lục của bạn', '134')
                + row_('Mở Game 5', 'Còn 16 điểm')
                + row_('Hạng tạm thời (3 ngày)', '#142')
                + f'<div style="display: flex; flex-direction: column; gap: 12px; margin-top: 8px">'
                + btn('Chơi lại', 'Play1.dc.html', ORANGE, ICON_RETRY) + btn('Về bản đồ', 'Start.dc.html', CREAM, ICON_MAP, big=False)
                + '</div></div>')
layers = (b.svg(SC, 'Nền hầm hơi nước sau màn kết quả') +
          f'<div style="position: absolute; inset: 0; background: rgba(21, 34, 46, 0.65)"></div>' + PAUSE + result_panel)
files['Result.dc.html'] = phone('Tí Rơi Tháp — kết quả', layers)

if __name__ == '__main__':
    for fn, html in files.items():
        open(OUT + fn, 'w').write(html)

    cv = json.load(open(OUT + 'canvas.json'))
    cv['notes']['t3'] = {"x": 0, "y": 4560, "text": "Tí Rơi Tháp — luồng màn hình", "kind": "title1", "maxW": 2740}
    names = [('Start.dc.html', '1 · Bắt đầu', True), ('Tutorial.dc.html', '2 · Hướng dẫn', True), ('Play1.dc.html', '3 · Chơi — Xưởng (0–49)', False),
             ('Respawn.dc.html', '4 · Mất mạng, hồi sinh (50–119)', False), ('Play3.dc.html', '5 · Chơi — Hầm (120+)', False), ('Result.dc.html', '6 · Kết quả', True)]
    for i, (fn, t, inter) in enumerate(names):
        e = {"x": i * 470, "y": 4840, "w": 390, "h": 840, "title": t}
        if inter:
            e["is_interactive"] = True
        cv['boards'][fn] = e
        if fn not in cv['order']:
            cv['order'].append(fn)
    json.dump(cv, open(OUT + 'canvas.json', 'w'), ensure_ascii=False, indent=1)
    print({k: len(v) for k, v in files.items()})
