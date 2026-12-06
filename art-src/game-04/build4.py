"""Game 4 — new ORIGINAL hero proposal: apprentice wizard (pointed hat, long scarf that flies when running).
Own outfit: orange tunic + belt, grey trousers, brown boots, purple hat with gold band, mint scarf, no facial hair."""
import json, sys
sys.path.insert(0, '/home/claude/g2gen')
import sprites as S
from sprites import SPRITES, K
from build import page, header, card, row, INK, SUB, STAGE
import build2  # registers slab_stone etc.

OUT = '/home/claude/g2/project/'

PAL = {'K': K, 'H': '#5B3AB0', 'h': '#3E2780', 'G': '#FFC93C', 'S': '#F2B98A', 'E': '#2B2233',
       'T': '#F28C38', 't': '#C66A1E', 'B': '#6B3F1F', 'P': '#6E6A86', 'b': '#3B2A20', 'C': '#3FD0A8', 'c': '#1F9C7E',
       'W': '#FFFFFF'}
HEAD = [
    "..........KK......",
    ".........KHK......",
    "........KHhK......",
    ".......KHHhK......",
    "......KHHHhK......",
    ".....KHHHHHhK.....",
    "....KHHHHHHHhK....",
    "...KGGGGGGGGGGK...",
    "..KKKKKKKKKKKKKK..",
    "....KEESSSSSSK....",
    "....KESSSSKSSK....",
    "....KSSSSSSSSK....",
]
FRAMES = {
    'wiz_idle': [
        ".....KSSSSSSK.....",
        "...KKCCCCCCCK.....",
        "..KCcCCCCCCCK.....",
        "..KCKTTTTTTTSK....",
        "..KCKTTBBBTTSK....",
        "..KcKTTTTTTTK.....",
        "...K.KPPKPPK......",
        ".....KPPKPPK......",
        ".....KbbKbbbK.....",
        "....KbbbKbbbK.....",
    ],
    'wiz_run1': [
        "KK...KSSSSSSK.....",
        "KCKKKCCCCCCCK.....",
        ".KCcCCCCCCCCK.....",
        "..KKKTTTTTTTSK....",
        ".....KTBBBTTSK....",
        ".....KTTTTTTK.....",
        "....KPPK.KPPK.....",
        "...KPPK...KPPK....",
        "..KbbbK...KbbbK...",
        "..KKKK.....KKKK...",
    ],
    'wiz_run2': [
        "KCK..KSSSSSSK.....",
        ".KCKKCCCCCCCK.....",
        "..KCcCCCCCCCK.....",
        "...KKTTTTTTTSK....",
        ".....KTBBBTTSK....",
        ".....KTTTTTTK.....",
        "......KPPKPPK.....",
        "......KPPKPPK.....",
        ".....KbbbKbbK.....",
        ".....KKKKKKKK.....",
    ],
    'wiz_fall': [
        "..KC.KSSSSSSK.....",
        "..KcKCCCCCCCK.....",
        "..KCcCCCCCCCK.....",
        ".KSKTTTTTTTKSK....",
        "...KTTBBBTTK......",
        "...KTTTTTTTK......",
        "....KPPKPPK.......",
        "....KPPKPPK.......",
        "...KbbK.KbbK......",
        "...KKK...KKK......",
    ],
}
for name, body in FRAMES.items():
    SPRITES[name] = dict(pal=PAL, rows=HEAD + body)
hurt = dict(PAL); hurt.update({'S': '#FFB3B3', 'T': '#FF7A7A', 't': '#D64545', 'H': '#B5524A', 'h': '#8E3A34', 'C': '#FFB0B0', 'c': '#D97070'})
SPRITES['wiz_hurt'] = dict(pal=hurt, rows=HEAD + FRAMES['wiz_idle'])
for name in list(FRAMES) + ['wiz_hurt']:
    s = SPRITES[name]
    for i, r in enumerate(s['rows']):
        assert len(r) == 18, (name, i, len(r))
        for ch in r:
            assert ch == '.' or ch in s['pal'], (name, ch)

import wizard  # final approved frames (long fluttering scarf) override the draft above
SC = 8
poses = row([
    card(S.svg('wiz_idle', SC, 'Đứng'), 'Đứng', [('Khăn:', 'buông thõng sau lưng.')], 290),
    card(S.svg('wiz_run1', SC, 'Chạy khung 1') + S.svg('wiz_run2', SC, 'Chạy khung 2'), 'Chạy (2 khung)', [('Khăn:', 'bay ngang ra sau, đuôi khăn phấp phới lên xuống.')], 290),
    card(S.svg('wiz_fall', SC, 'Rơi'), 'Rơi', [('Khăn:', 'bay ngược lên, hai tay giơ ra.')], 290),
    card(S.svg('wiz_hurt', SC, 'Mất mạng'), 'Mất mạng', [('Khi:', 'chạm gai, kẻ địch; nháy đỏ.')], 290),
])

# animated preview: the two run frames alternate (state flip every 140 ms) while the hero slides across a slab
run1 = S.svg('wiz_run1', 6, 'Chạy')
run2 = S.svg('wiz_run2', 6, 'Chạy')
slab = ''.join(S.svg('slab_stone', 7) for _ in range(5))
anim = (f'<div style="flex: 0 0 380px; background: #FFFFFF; border: 3px solid {INK}; border-bottom-width: 7px; border-radius: 14px; overflow: hidden; display: flex; flex-direction: column">'
        f'<div style="position: relative; height: 290px; background: {STAGE}; border-bottom: 3px solid {INK}; overflow: hidden">'
        f'<div style="position: absolute; left: {{{{x}}}}px; bottom: 66px">'
        f'<sc-if value="{{{{f1}}}}" hint-placeholder-val="{{{{ true }}}}">{run1}</sc-if>'
        f'<sc-if value="{{{{f2}}}}" hint-placeholder-val="{{{{ false }}}}">{run2}</sc-if></div>'
        f'<div style="position: absolute; left: 0; bottom: 24px; display: flex">{slab}</div></div>'
        f'<div style="padding: 18px 20px 20px; display: flex; flex-direction: column; gap: 8px">'
        f'<h2 style="margin: 0 0 4px; font-size: 21px; font-weight: 800">Xem chạy thử</h2>'
        f'<p style="margin: 0; font-size: 14px; line-height: 1.45; color: {SUB}">Hai khung chạy đổi liên tục để thấy khăn tung bay.</p></div></div>')

intro = (f'<div style="display: flex; gap: 24px; align-items: stretch">'
         f'<div style="flex: 1 1 0; display: flex; flex-direction: column; gap: 10px; justify-content: center">'
         + ''.join(f'<p style="margin: 0; font-size: 16px; line-height: 1.5; color: {SUB}"><b style="color: {INK}">{k}</b> {v}</p>' for k, v in [
             ('Tên gợi ý:', 'Tí Phù Thủy (giữ tên game Tí Rơi Tháp).'),
             ('Nón:', 'nón phù thủy nhọn màu tím, đầu nón hơi cong, vành dày, dải vàng quanh chân nón.'),
             ('Khăn:', 'khăn dài màu xanh bạc hà (dài gần gấp đôi thân), đuôi khăn uốn lượn; hai khung chạy có sóng ngược nhau nên khăn phấp phới; khi rơi khăn bay vút lên.'),
             ('Trang phục:', 'áo chẽn cam có thắt lưng da nâu, quần xám tím, ủng nâu. Mặt trẻ, tóc đen, không râu.'),
             ('Kích thước:', '24×22 pixel (khăn dài cần chỗ); hộp va chạm vẫn chỉ tính phần thân như Tí cũ.'),
         ]) + '</div>' + anim + '</div>')

body = header('Nhân vật chính: Tí Phù Thủy (đã duyệt 2026-11-23)', 'Thay Tí Bánh Răng trong Tí Rơi Tháp. Khăn dài, bay bay khi chạy và rơi.') + intro + poses
html = page('Nhân vật mới — Tí Phù Thủy', 1300, 1000, body)
# animation logic: replace the empty Component with one that alternates the run frames and moves the hero
html = html.replace("""class Component extends DCLogic {
renderVals() {
return {};
}
}""", """class Component extends DCLogic {
componentDidMount() {
this.state = { t: 0 };
this.timer = setInterval(() => this.setState({ t: (this.state.t || 0) + 1 }), 140);
}
componentWillUnmount() { clearInterval(this.timer); }
renderVals() {
const t = (this.state && this.state.t) || 0;
const x = 10 + (t * 8) % 200;
return { f1: t % 2 === 0, f2: t % 2 === 1, x: x };
}
}""")

if __name__ == '__main__':
    open(OUT + 'Wizard.dc.html', 'w').write(html)
    cv = json.load(open(OUT + 'canvas.json'))
    cv['notes']['t4'] = {"x": 0, "y": 5820, "text": "Nhân vật chính: Tí Phù Thủy", "kind": "title1", "maxW": 1300}
    cv['boards']['Wizard.dc.html'] = {"x": 0, "y": 6100, "w": 1300, "h": 1000, "title": "Tí Phù Thủy (đã duyệt)", "is_interactive": True}
    if 'Wizard.dc.html' not in cv['order']:
        cv['order'].append('Wizard.dc.html')
    json.dump(cv, open(OUT + 'canvas.json', 'w'), ensure_ascii=False, indent=1)
    print(len(html))
