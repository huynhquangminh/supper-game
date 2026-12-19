"""Generate Bird Jump (game-01) art: bird frames, feather, icon, cover, theme palettes, preview sheet."""
import json, os, subprocess


from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
_FONT = TTFont(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app/assets/resources/fonts/Baloo2-ExtraBold.ttf'))
_GS = _FONT.getGlyphSet(); _CMAP = _FONT.getBestCmap(); _UPM = _FONT['head'].unitsPerEm
def text_path(txt, x, y, size, fill, anchor='start'):
    sc = size / _UPM
    width = sum(_GS[_CMAP.get(ord(c), _CMAP[32])].width for c in txt) * sc
    x0 = x - (width / 2 if anchor == 'middle' else width if anchor == 'end' else 0)
    pen = SVGPathPen(_GS); cur = 0
    for c in txt:
        g = _GS[_CMAP.get(ord(c), _CMAP[32])]
        g.draw(TransformPen(pen, (sc, 0, 0, -sc, x0 + cur * sc, y)))
        cur += g.width
    return f'<path d="{pen.getCommands()}" fill="{fill}"/>'

OUT = os.path.join(os.path.dirname(__file__), 'out')
os.makedirs(OUT, exist_ok=True)

INK = '#22223B'
BODY = '#FF5A5F'
BODY_DARK = '#D94449'
BELLY = '#FFE8D6'
BEAK = '#FFB703'
BEAK_DARK = '#F48C06'
BLUSH = '#FF9EA8'

# 8 color themes, rotate every 2 points. frame = outer wall + spikes, field = play area,
# circle = score disc, digit = score number.
THEMES = [
    dict(id='peach',    vi='Cam đào',     en='Peach',     frame='#F0A955', field='#F9D9A9', circle='#FDF2E2', digit='#6B5B4B'),
    dict(id='sky',      vi='Xanh trời',   en='Sky',       frame='#BFC6D1', field='#9DB4D6', circle='#E3EAF4', digit='#5C6370'),
    dict(id='mint',     vi='Bạc hà',      en='Mint',      frame='#6CC4A1', field='#BDE8D3', circle='#EEF9F3', digit='#3F6B5A'),
    dict(id='lavender', vi='Oải hương',   en='Lavender',  frame='#A88BD8', field='#D9CBF1', circle='#F4EFFC', digit='#5B4A7A'),
    dict(id='rose',     vi='Hồng',        en='Rose',      frame='#F28CA8', field='#FBD0DC', circle='#FEF1F5', digit='#7A4A57'),
    dict(id='lemon',    vi='Vàng chanh',  en='Lemon',     frame='#E3C84B', field='#F6EBB0', circle='#FDFAEA', digit='#6E6332'),
    dict(id='lagoon',   vi='Ngọc lam',    en='Lagoon',    frame='#4FB6C9', field='#B4E2EA', circle='#ECF8FA', digit='#33636D'),
    dict(id='night',    vi='Đêm',         en='Night',     frame='#2E3350', field='#4A5280', circle='#6A73A8', digit='#E8EBFF'),
]

# ---------------------------------------------------------------- bird (128x128, facing right)

SKIN_RED = dict(id='red', body=BODY, dark=BODY_DARK, belly=BELLY, beak=BEAK, beak_dark=BEAK_DARK, blush=BLUSH)

def bird(wing='mid', dead=False, skin=None):
    k = skin or SKIN_RED
    BODY, BODY_DARK, BELLY, BEAK, BEAK_DARK, BLUSH = k['body'], k['dark'], k['belly'], k['beak'], k['beak_dark'], k['blush']
    sid = k['id']
    rot = {'up': -40, 'mid': 0, 'down': 35}[wing]
    wy = {'up': -4, 'mid': 0, 'down': 3}[wing]
    eye = (
        f'<g stroke="{INK}" stroke-width="4.5" stroke-linecap="round">'
        f'<line x1="73" y1="47" x2="87" y2="61"/><line x1="87" y1="47" x2="73" y2="61"/></g>'
        if dead else
        f'<circle cx="80" cy="54" r="13" fill="#fff" stroke="{INK}" stroke-width="4"/>'
        f'<circle cx="84" cy="55" r="6.5" fill="{INK}"/>'
        f'<circle cx="86.5" cy="51.5" r="2.2" fill="#fff"/>'
    )
    beak_bottom = 'M96 74 L114 76 L97 84 Z' if dead else 'M96 72 L112 74 L97 80 Z'
    return f'''
<g>
  <!-- tail -->
  <path d="M26 64 L8 52 L12 66 L6 76 L26 74 Z" fill="{BODY_DARK}" stroke="{INK}" stroke-width="4.5" stroke-linejoin="round"/>
  <!-- crest -->
  {k['crest'](dead) if k.get('crest') else f'<path d="M52 34 C48 22 54 16 58 18 C58 24 60 26 62 30 C64 22 70 20 73 23 C69 27 68 31 68 35 Z" fill="{BODY}" stroke="{INK}" stroke-width="4.5" stroke-linejoin="round"/>'}
  <!-- body -->
  <ellipse cx="60" cy="68" rx="40" ry="36" fill="{BODY}" stroke="{INK}" stroke-width="5"/>
  <clipPath id="bodyclip{sid}{wing}{dead}"><ellipse cx="60" cy="68" rx="37.5" ry="33.5"/></clipPath>
  <g clip-path="url(#bodyclip{sid}{wing}{dead})">
    <ellipse cx="70" cy="90" rx="30" ry="20" fill="{BELLY}"/>
    <ellipse cx="44" cy="44" rx="16" ry="7" fill="#fff" opacity="0.25" transform="rotate(-25 44 44)"/>
  </g>
  <!-- cheek -->
  <ellipse cx="86" cy="72" rx="6" ry="4" fill="{BLUSH}"/>
  <!-- beak -->
  <path d="M95 62 L118 70 L95 76 Z" fill="{BEAK}" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>
  <path d="{beak_bottom}" fill="{BEAK_DARK}" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>
  {eye}
  {k['acc'](dead) if k.get('acc') else ''}
  <!-- wing -->
  <g transform="translate(0 {wy}) rotate({rot} 56 70)">
    <path d="M56 70 C40 62 26 66 22 76 C30 78 34 84 46 84 C56 84 62 78 56 70 Z" fill="{BODY_DARK}" stroke="{INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M30 77 C36 79 42 80 48 79" fill="none" stroke="{INK}" stroke-width="2.5" stroke-linecap="round" opacity="0.5"/>
  </g>
</g>'''


def svg(w, h, body, vb=None):
    vb = vb or f'0 0 {w} {h}'
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{vb}">{body}</svg>'


def feather():
    return (f'<path d="M6 26 C4 16 12 6 26 4 C26 16 18 26 6 26 Z" fill="{BODY}" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>'
            f'<path d="M6 26 L20 10" stroke="{INK}" stroke-width="2" stroke-linecap="round"/>')

# ---------------------------------------------------------------- play scene (drawn by code in the game; here for preview)

def zigzag(x0, x1, y, teeth, depth, down=True):
    w = (x1 - x0) / teeth
    d = f'M{x0} {y} '
    for i in range(teeth):
        d += f'L{x0 + w * (i + 0.5)} {y + depth if down else y - depth} L{x0 + w * (i + 1)} {y} '
    return d


def side_spike(x, y, depth, half, left=True):
    tip = x + depth if left else x - depth
    return f'<path d="M{x} {y - half} L{tip} {y} L{x} {y + half} Z"/>'


def scene(t, W=360, H=640, score='5', left_spikes=(), right_spikes=(), bird_xy=(250, 260), flip=False, wing='mid', trail=False, dead=False, title=None, bird_scale=0.6, skin=None):
    m = 22               # frame thickness
    teeth, depth = 7, 30 if H > 400 else 24
    fx0, fx1, fy0, fy1 = m, W - m, m, H - m
    sp_d, sp_h = 30, 22  # side spike depth / half height
    s = f'<rect width="{W}" height="{H}" fill="{t["frame"]}"/>'
    s += f'<rect x="{fx0}" y="{fy0}" width="{fx1 - fx0}" height="{fy1 - fy0}" fill="{t["field"]}"/>'
    s += f'<g fill="{t["frame"]}">'
    s += f'<path d="{zigzag(fx0, fx1, fy0, teeth, depth)} L{fx1} {fy0} Z"/>'
    s += f'<path d="{zigzag(fx0, fx1, fy1, teeth, depth, down=False)} L{fx1} {fy1} Z"/>'
    for y in left_spikes:
        s += side_spike(fx0, y, sp_d, sp_h, True)
    for y in right_spikes:
        s += side_spike(fx1, y, sp_d, sp_h, False)
    s += '</g>'
    cx, cy, r = W / 2, H / 2, min(W, H) * 0.33
    s += f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{t["circle"]}"/>'
    if title:
        s += text_path(title, cx, cy + r * 0.18, r * 0.5, t["digit"], 'middle')
    else:
        s += text_path(score, cx, cy + r * 0.36, r * 1.1, t["digit"], 'middle')
    bx, by = bird_xy
    if trail:
        dir_ = -1 if flip else 1
        pts = ' '.join(f'{bx - dir_ * k * 26},{by + (k * 0.9) ** 2 * 6 - k * 20 + 40}' for k in range(1, 7))
        for i, p in enumerate(pts.split()):
            px, py = p.split(',')
            s += f'<circle cx="{px}" cy="{py}" r="{5 - i * 0.6}" fill="#fff" opacity="{0.8 - i * 0.1}"/>'
    sc = bird_scale
    fx = f' scale(-1 1) translate(-128 0)' if flip else ''
    s += f'<g transform="translate({bx - 64 * sc} {by - 64 * sc}) scale({sc}){fx}">{bird(wing, dead, skin=skin)}</g>'
    return s

# ---------------------------------------------------------------- write assets

def render(name, content, w, h):
    p = os.path.join(OUT, name + '.svg')
    with open(p, 'w') as f:
        f.write(content)
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), p, '-o', os.path.join(OUT, name + '.png')], check=True)

for wing, name in [('up', 'bird_flap_1'), ('mid', 'bird_flap_2'), ('down', 'bird_flap_3')]:
    render(name, svg(128, 128, bird(wing)), 256, 256)
render('bird_dead', svg(128, 128, bird('mid', dead=True)), 256, 256)
render('feather', svg(32, 32, feather()), 64, 64)

# icon (square, game style)
icon_t = THEMES[0]
icon_body = (f'<rect width="256" height="256" fill="{icon_t["field"]}"/>'
             f'<g fill="{icon_t["frame"]}"><path d="{zigzag(0, 256, 0, 5, 34)} L256 0 Z"/>'
             f'<path d="{zigzag(0, 256, 256, 5, 34, down=False)} L256 256 Z"/></g>'
             f'<circle cx="128" cy="134" r="78" fill="{icon_t["circle"]}"/>'
             f'<g transform="translate(36 40) scale(1.45)">{bird("up")}</g>')
render('icon', svg(256, 256, icon_body), 256, 256)

# cover 900x600 (3:2)
cover = scene(THEMES[0], 900, 600, left_spikes=(250, 400), right_spikes=(180, 330), bird_xy=(640, 230), wing='up', trail=True, title='Bird Jump', bird_scale=1.0)
render('cover', svg(900, 600, cover), 900, 600)

with open(os.path.join(OUT, 'themes.json'), 'w') as f:
    json.dump(THEMES, f, ensure_ascii=False, indent=2)

# ---------------------------------------------------------------- preview sheet

SW, SH = 1600, 2070
p = f'<rect width="{SW}" height="{SH}" fill="#F4F1EA"/>'
def label(x, y, txt, size=26, color=INK, anchor='start'):
    return text_path(txt, x, y, size, color, anchor)

p += label(60, 80, 'Bird Jump (game-01) — bộ hình bản 1', 48)
p += label(60, 120, 'Chim tự thiết kế (không dùng nhân vật của game khác). Tường, gai, vòng điểm vẽ bằng code để đổi màu mỗi 2 điểm.', 22, '#555')

# row 1: bird frames
p += label(60, 190, '1. Chim — 3 khung vỗ cánh + khung thua (quay mặt phải; bay sang trái thì lật ngang)', 28)
names = [('up', False, 'bay 1 · cánh lên'), ('mid', False, 'bay 2 · cánh giữa'), ('down', False, 'bay 3 · cánh xuống'), ('mid', True, 'thua')]
for i, (w_, d_, n_) in enumerate(names):
    x = 60 + i * 250
    p += f'<rect x="{x}" y="215" width="220" height="220" rx="18" fill="#fff" stroke="#ddd" stroke-width="2"/>'
    p += f'<g transform="translate({x + 22} 230) scale(1.375)">{bird(w_, d_)}</g>'
    p += label(x + 110, 465, n_, 22, '#555', 'middle')
# flipped + feather
x = 1060
p += f'<rect x="{x}" y="215" width="220" height="220" rx="18" fill="#fff" stroke="#ddd" stroke-width="2"/>'
p += f'<g transform="translate({x + 22} 230) scale(1.375) scale(-1 1) translate(-128 0)">{bird("down")}</g>'
p += label(x + 110, 465, 'lật ngang (bay trái)', 22, '#555', 'middle')
x = 1310
p += f'<rect x="{x}" y="215" width="220" height="220" rx="18" fill="#fff" stroke="#ddd" stroke-width="2"/>'
for k, (dx, dy, r) in enumerate([(40, 40, -20), (110, 70, 30), (60, 120, 80), (130, 140, 160)]):
    p += f'<g transform="translate({x + dx} {215 + dy}) rotate({r} 16 16) scale(1.6)">{feather()}</g>'
p += label(x + 110, 465, 'lông vũ (hiệu ứng va chạm)', 22, '#555', 'middle')

# row 2: icon + cover
p += label(60, 540, '2. Nhận diện game (Core dùng trên bản đồ, màn tải, modal)', 28)
p += f'<g transform="translate(60 565)">{icon_body}</g>'
p += label(188, 885, 'icon 256×256', 22, '#555', 'middle')
p += f'<g transform="translate(360 565) scale(0.4833)">{cover}</g>'
p += label(360 + 217, 885, 'ảnh bìa 900×600', 22, '#555', 'middle')
p += label(840, 600, 'Màu chính của game (vùng bản đồ): #F0A955', 24)
p += f'<rect x="840" y="620" width="120" height="60" rx="10" fill="#F0A955" stroke="{INK}" stroke-width="3"/>'
p += label(840, 730, 'Tên: Bird Jump (VI và EN giống nhau)', 24)

# row 3: themes
p += label(60, 960, '3. Bảng màu — đổi mỗi 2 điểm, xoay vòng 8 màu (0–1 Cam đào, 2–3 Xanh trời, ...)', 28)
layouts = [
    dict(l=(), r=(), b=(180, 330), f=False, w='mid', s='0'),
    dict(l=(200, 420), r=(), b=(120, 250), f=True, w='up', s='2'),
    dict(l=(), r=(180, 300, 470), b=(230, 380), f=False, w='down', s='4'),
    dict(l=(150, 260, 500), r=(), b=(140, 300), f=True, w='mid', s='6'),
    dict(l=(), r=(140, 260, 380, 500), b=(220, 240), f=False, w='up', s='8'),
    dict(l=(160, 290, 410, 530), r=(), b=(130, 360), f=True, w='down', s='10'),
    dict(l=(), r=(170, 280, 390, 450, 520), b=(240, 300), f=False, w='mid', s='12'),
    dict(l=(150, 230, 350, 430, 520), r=(), b=(120, 200), f=True, w='up', s='14', dead=True),
]
for i, (t, L) in enumerate(zip(THEMES, layouts)):
    col, row = i % 4, i // 4
    x, y = 60 + col * 380, 990 + row * 520
    p += f'<g transform="translate({x} {y}) scale(0.72)">{scene(t, left_spikes=L["l"], right_spikes=L["r"], bird_xy=L["b"], flip=L["f"], wing=L["w"], score=L["s"], dead=L.get("dead", False))}</g>'
    p += label(x + 130, y + 490, f'{i + 1}. {t["vi"]}  {t["frame"]}', 22, '#555', 'middle')

render('preview', svg(SW, SH, p), SW, SH)
print('done', sorted(os.listdir(OUT)))

# ================================================================ v2: worm + falling objects (2026-11-21)
WORM = '#7BD84B'
WORM_DARK = '#4FAE2A'

def worm(frame='stretch', dead=False):
    """64x128, crawling UP, belly against the wall on the LEFT (flip for the right wall)."""
    if frame == 'stretch':
        segs = [(26, 112), (26, 96), (26, 80), (26, 64), (26, 48)]
        head = (26, 28)
    elif frame == 'mid':
        segs = [(26, 104), (32, 92), (36, 78), (32, 64), (26, 50)]
        head = (26, 30)
    else:  # arch
        segs = [(26, 96), (38, 90), (44, 76), (38, 62), (26, 52)]
        head = (26, 32)
    if dead:
        segs = [(30, 96), (44, 88), (46, 72), (36, 62), (22, 66)]
        head = (18, 84)
    s = ''
    for i, (x, y) in enumerate(segs):
        s += f'<line x1="{x - 13}" y1="{y + 3}" x2="{x - 7}" y2="{y + 3}" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>'  # feet on wall
    for i, (x, y) in enumerate(segs):
        c = WORM if i % 2 else WORM_DARK
        s += f'<circle cx="{x}" cy="{y}" r="11" fill="{c}" stroke="{INK}" stroke-width="4"/>'
    hx, hy = head
    s += f'<path d="M{hx - 4} {hy - 12} Q{hx - 8} {hy - 22} {hx - 12} {hy - 22}" fill="none" stroke="{INK}" stroke-width="3.5" stroke-linecap="round"/>'
    s += f'<path d="M{hx + 4} {hy - 12} Q{hx + 8} {hy - 22} {hx + 12} {hy - 22}" fill="none" stroke="{INK}" stroke-width="3.5" stroke-linecap="round"/>'
    s += f'<circle cx="{hx}" cy="{hy}" r="14" fill="{WORM}" stroke="{INK}" stroke-width="4"/>'
    if dead:
        for ex in (hx - 5, hx + 5):
            s += f'<g stroke="{INK}" stroke-width="3" stroke-linecap="round"><line x1="{ex - 3}" y1="{hy - 5}" x2="{ex + 3}" y2="{hy + 1}"/><line x1="{ex + 3}" y1="{hy - 5}" x2="{ex - 3}" y2="{hy + 1}"/></g>'
    else:
        for ex in (hx - 1, hx + 8):
            s += f'<circle cx="{ex}" cy="{hy - 2}" r="4.5" fill="#fff" stroke="{INK}" stroke-width="2"/><circle cx="{ex + 1}" cy="{hy - 3}" r="2" fill="{INK}"/>'
        s += f'<path d="M{hx - 2} {hy + 6} Q{hx + 4} {hy + 10} {hx + 9} {hy + 5}" fill="none" stroke="{INK}" stroke-width="2.5" stroke-linecap="round"/>'
    return f'<g>{s}</g>'


def obj_spikeball():
    import math
    pts = []
    for i in range(16):
        a = math.pi * 2 * i / 16
        r = 44 if i % 2 == 0 else 30
        pts.append(f'{48 + r * math.cos(a):.1f},{48 + r * math.sin(a):.1f}')
    return (f'<polygon points="{" ".join(pts)}" fill="#5C6079" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>'
            f'<circle cx="48" cy="48" r="24" fill="#6E7391" stroke="{INK}" stroke-width="4"/>'
            f'<ellipse cx="40" cy="38" rx="9" ry="5" fill="#fff" opacity="0.35" transform="rotate(-30 40 38)"/>')


def obj_stone():
    return (f'<path d="M20 34 L40 14 L66 18 L84 40 L80 68 L58 84 L28 80 L12 58 Z" fill="#9AA3B5" stroke="{INK}" stroke-width="4.5" stroke-linejoin="round"/>'
            f'<path d="M30 30 L44 22" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.45"/>'
            f'<path d="M52 44 L60 56 L54 66 M60 56 L70 58" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>')


def obj_pinecone():
    s = f'<path d="M44 10 Q48 2 54 8" fill="none" stroke="#3D7A2A" stroke-width="5" stroke-linecap="round"/>'
    s += f'<ellipse cx="48" cy="52" rx="28" ry="38" fill="#A0643A" stroke="{INK}" stroke-width="4.5"/>'
    for row, y in enumerate([28, 42, 56, 70]):
        n = 3 if row % 2 == 0 else 4
        w = 48 / n
        for k in range(n):
            x = 24 + w * k + (0 if row % 2 == 0 else -w / 2) + w / 2 + (w / 2 if row % 2 else 0) - (w / 2 if row % 2 else 0)
            s += f'<path d="M{x - w / 2 + 2} {y} Q{x} {y + 12} {x + w / 2 - 2} {y}" fill="#C98552" stroke="{INK}" stroke-width="3"/>'
    return s


for f_, name in [('stretch', 'worm_crawl_1'), ('mid', 'worm_crawl_2'), ('arch', 'worm_crawl_3')]:
    render(name, svg(64, 128, worm(f_)), 128, 256)
render('worm_fall', svg(64, 128, worm(dead=True)), 128, 256)
for fn, name in [(obj_spikeball, 'drop_spikeball'), (obj_stone, 'drop_stone'), (obj_pinecone, 'drop_pinecone')]:
    render(name, svg(96, 96, fn()), 192, 192)

# ---------------------------------------------------------------- preview 2
SW2, SH2 = 1600, 1230
q = f'<rect width="{SW2}" height="{SH2}" fill="#F4F1EA"/>'
q += label(60, 80, 'Bird Jump — bộ hình bản 2: sâu + vật thể rơi', 48)
q += label(60, 170, '1. Sâu bò trên tường (từ 5 điểm)', 28)
for i, (f_, d_, n_) in enumerate([('stretch', False, 'bò 1 · duỗi'), ('mid', False, 'bò 2'), ('arch', False, 'bò 3 · cong'), ('stretch', True, 'rơi (cùng chim)')]):
    x = 60 + i * 200
    q += f'<rect x="{x}" y="195" width="170" height="270" rx="18" fill="#fff" stroke="#ddd" stroke-width="2"/>'
    q += f'<g transform="translate({x + 21} 200) scale(2)">{worm(f_, d_)}</g>'
    q += label(x + 85, 495, n_, 22, '#555', 'middle')
q += label(900, 170, '2. Vật thể rơi (từ 22 điểm) — chốt: bóng gai + hòn đá', 28)
for i, (fn, n_) in enumerate([(obj_spikeball, 'bóng gai'), (obj_stone, 'hòn đá')]):
    x = 900 + i * 220
    q += f'<rect x="{x}" y="195" width="190" height="190" rx="18" fill="#fff" stroke="#ddd" stroke-width="2"/>'
    q += f'<g transform="translate({x + 15} 210) scale(1.7)">{fn()}</g>'
    q += label(x + 95, 415, n_, 22, '#555', 'middle')

q += label(60, 580, '3. Thử trong màn chơi', 28)
def worm_on(x, y, right, sc=0.6, w_='mid', d_=False):
    fl = ' scale(-1 1) translate(-64 0)' if right else ''
    return f'<g transform="translate({x - (64 * sc if right else 0)} {y - 64 * sc}) scale({sc}){fl}">{worm(w_, d_)}</g>'
def obj_at(fn, x, y, sc=0.8):
    return f'<g transform="translate({x - 48 * sc} {y - 48 * sc}) scale({sc})">{fn()}</g>'
m = 22
demos = [
    (THEMES[2], '6', dict(l=(), r=(170, 300, 470)), [worm_on(m, 430, False, w_='arch'), worm_on(360 - m, 210, True)], (120, 300), True, 'mid'),
    (THEMES[3], '9', dict(l=(150, 260, 500), r=()), [worm_on(m, 380, False), worm_on(360 - m, 470, True, w_='arch')], (250, 230), False, 'up'),
    (THEMES[3], '22', dict(l=(), r=(140, 260, 390, 500)), [worm_on(360 - m, 330, True), obj_at(obj_spikeball, 150, 180)], (110, 380), False, 'down'),
    (THEMES[4], '25', dict(l=(150, 260, 380, 520), r=()), [worm_on(m, 470, False, w_='arch'), obj_at(obj_stone, 230, 130), obj_at(obj_spikeball, 120, 420)], (260, 300), True, 'up'),
]
captions = ['Bạc hà · 6 điểm · 2 sâu', 'Oải hương · 9 điểm', '22 điểm · bóng gai rơi', '25 điểm · đá + bóng gai']
for i, (t, sc_, sp, extra, bxy, fl, wg) in enumerate(demos):
    x, y = 60 + i * 380, 605
    q += f'<g transform="translate({x} {y}) scale(0.82)">{scene(t, score=sc_, left_spikes=sp["l"], right_spikes=sp["r"], bird_xy=bxy, flip=fl, wing=wg)}{"".join(extra)}</g>'
    q += label(x + 148, y + 560, captions[i], 22, '#555', 'middle')
render('preview2', svg(SW2, SH2, q), SW2, SH2)
print('v2 done')

# ================================================================ v3: map icon (transparent, sits on Core's game-color circle)
def map_icon_body():
    # two small white speed puffs behind the bird + bird tilted up, all inside a circle of r=118 around (128,128)
    s = ''
    for (x, y, r) in [(40, 176, 12), (24, 196, 8), (62, 198, 9)]:
        s += f'<circle cx="{x}" cy="{y}" r="{r}" fill="#FFFFFF" opacity="0.85"/>'
    s += f'<g transform="translate(128 124) rotate(-14) scale(1.8) translate(-62 -64)">{bird("up")}</g>'
    return s

render('map_icon', svg(256, 256, map_icon_body()), 256, 256)

mp = '<rect width="760" height="300" fill="#FFF6E0"/>'
for k, (cx, d, lab) in enumerate([(200, 129, 'trên bản đồ (70 pt)'), (540, 64, 'cỡ nhỏ (xếp hạng, thông báo)')]):
    bgc = '#F0A955'
    cy = 130
    mp += f'<circle cx="{cx}" cy="{cy + 6}" r="{d / 2 + 3}" fill="{INK}"/>'
    mp += f'<circle cx="{cx}" cy="{cy}" r="{d / 2}" fill="{bgc}" stroke="{INK}" stroke-width="6"/>'
    sz = d * 0.92
    mp += f'<g transform="translate({cx - sz / 2} {cy - sz / 2}) scale({sz / 256})">{map_icon_body()}</g>'
    mp += label(cx, 255, lab, 20, '#555', 'middle')
render('map_icon_preview', svg(760, 300, mp), 760, 300)

# ================================================================ v4: cover redesigned for centre crops (S5 square, M4 2:1)
def cover2():
    t = THEMES[0]
    x0, x1, y0, y1 = 175, 725, 92, 508          # the "room", inside the 600x450 safe zone
    s = f'<rect width="900" height="600" fill="{t["frame"]}"/>'
    # decorative feathers on the frame
    for (x, y, r, sc) in [(70, 120, -20, 1.8), (110, 470, 40, 1.5), (800, 90, 70, 1.6), (830, 500, -50, 1.9), (40, 300, 120, 1.2), (865, 300, 10, 1.3)]:
        s += f'<g transform="translate({x} {y}) rotate({r}) scale({sc}) translate(-16 -16)" opacity="0.9">{feather()}</g>'
    s += f'<rect x="{x0}" y="{y0}" width="{x1 - x0}" height="{y1 - y0}" fill="{t["field"]}"/>'
    s += f'<g fill="{t["frame"]}"><path d="{zigzag(x0, x1, y0, 6, 30)} L{x1} {y0} Z"/><path d="{zigzag(x0, x1, y1, 6, 30, down=False)} L{x1} {y1} Z"/>'
    for y in (215, 330):
        s += side_spike(x0, y, 32, 24, True)
    for y in (250, 410):
        s += side_spike(x1, y, 32, 24, False)
    s += '</g>'
    s += f'<circle cx="420" cy="320" r="136" fill="{t["circle"]}"/>'   # r 118 -> 136: 3-line name (2026-12-15)
    # name "Chim Đập Tường" (user 2026-12-15, was Bird Jump): 3 lines inside the circle
    s += text_path('Chim', 420, 266, 58, t['digit'], 'middle')
    s += text_path('Đập', 420, 327, 58, t['digit'], 'middle')
    s += text_path('Tường', 420, 388, 58, t['digit'], 'middle')
    # dotted jump trail
    for (px, py, r) in [(548, 262, 13), (526, 286, 9), (566, 290, 10)]:
        s += f'<circle cx="{px}" cy="{py}" r="{r}" fill="#fff" opacity="0.9"/>'
    s += f'<g transform="translate(620 205) rotate(-16) scale(1.25) translate(-62 -66)">{bird("up")}</g>'
    return s

render('cover', svg(900, 600, cover2()), 1350, 900)

# ================================================================ v5: extra bird skins (unlock by rewarded ad, 2026-11-21)
# Same body shape & size as the default bird (same hitbox); only colours + one accessory change.

def acc_goggles(dead):
    # pilot goggles pushed up on the forehead + strap
    tilt = 'rotate(8 74 34)' if dead else ''
    return (f'<g transform="{tilt}">'
            f'<path d="M30 46 C40 32 62 26 96 34" fill="none" stroke="#6B4226" stroke-width="7" stroke-linecap="round"/>'
            f'<path d="M30 46 C40 32 62 26 96 34" fill="none" stroke="{INK}" stroke-width="2" stroke-linecap="round" opacity="0.35"/>'
            f'<circle cx="64" cy="32" r="10" fill="#9EE6FF" stroke="{INK}" stroke-width="4"/>'
            f'<circle cx="86" cy="34" r="10" fill="#9EE6FF" stroke="{INK}" stroke-width="4"/>'
            f'<path d="M60 28 L64 25" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'
            f'<path d="M82 30 L86 27" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>')


def acc_shades(dead):
    # cool sunglasses over the eye (dead: slipped down and tilted)
    t = 'translate(0 7) rotate(14 80 54)' if dead else ''
    return (f'<g transform="{t}">'
            f'<path d="M58 50 L68 50" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>'
            f'<path d="M66 46 L96 46 L94 58 C93 64 86 66 80 64 C72 62 67 56 66 46 Z" fill="#1F2233" stroke="{INK}" stroke-width="3.5" stroke-linejoin="round"/>'
            f'<path d="M73 50 L80 50" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.8"/>'
            f'<path d="M86 50 L89 50" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.8"/></g>')


def crest_crown(dead):
    t = 'rotate(-18 60 30) translate(-6 4)' if dead else ''
    return (f'<g transform="{t}">'
            f'<path d="M44 38 L42 16 L52 26 L60 12 L68 26 L78 16 L76 38 Z" fill="#FFC93C" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>'
            f'<circle cx="60" cy="30" r="3.5" fill="#FF6B6B" stroke="{INK}" stroke-width="2"/>'
            f'<circle cx="50" cy="32" r="2.5" fill="#4DABF7"/><circle cx="70" cy="32" r="2.5" fill="#51CF66"/></g>')


def crest_spiky(dead):
    # punk spikes for the cool bird
    return (f'<path d="M46 36 L44 16 L54 28 L58 10 L64 27 L74 14 L72 36 Z" fill="#FF8C42" stroke="{INK}" stroke-width="4.5" stroke-linejoin="round"/>')


def crest_king(dead):
    # big gold crown with a red band and jewels (King, 2026-12-05)
    t = 'rotate(-20 60 30) translate(-8 6)' if dead else ''
    return (f'<g transform="{t}">'
            f'<path d="M39 38 L36 13 L48 24 L54 7 L60 21 L66 7 L72 24 L84 13 L81 38 Z" fill="#FFC93C" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>'
            f'<rect x="39" y="30" width="42" height="9" rx="2" fill="#E03131" stroke="{INK}" stroke-width="3"/>'
            f'<circle cx="60" cy="34.5" r="3.6" fill="#4DABF7" stroke="{INK}" stroke-width="1.6"/>'
            f'<circle cx="49" cy="34.5" r="2.2" fill="#fff"/><circle cx="71" cy="34.5" r="2.2" fill="#fff"/>'
            f'<circle cx="36" cy="13" r="3" fill="#fff" stroke="{INK}" stroke-width="1.6"/><circle cx="54" cy="7" r="3" fill="#fff" stroke="{INK}" stroke-width="1.6"/>'
            f'<circle cx="66" cy="7" r="3" fill="#fff" stroke="{INK}" stroke-width="1.6"/><circle cx="84" cy="13" r="3" fill="#fff" stroke="{INK}" stroke-width="1.6"/></g>')


def acc_king(dead):
    # curly moustache under the beak
    return (f'<path d="M97 79 C92 87 82 88 77 82 C82 84 88 83 93 77 Z" fill="#5C3D2E" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>'
            f'<path d="M98 79 C102 87 111 89 115 84 C110 85 105 83 102 77 Z" fill="#5C3D2E" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>')


def crest_queen(dead):
    # slim gold tiara with a pink gem and pearls (Queen, 2026-12-05)
    t = 'rotate(-20 60 30) translate(-8 6)' if dead else ''
    return (f'<g transform="{t}">'
            f'<path d="M45 38 L49 25 L55 31 L60 15 L65 31 L71 25 L75 38 Z" fill="#FFE066" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>'
            f'<circle cx="60" cy="29" r="4.2" fill="#F06595" stroke="{INK}" stroke-width="1.8"/>'
            f'<circle cx="49" cy="25" r="2.6" fill="#fff" stroke="{INK}" stroke-width="1.4"/><circle cx="60" cy="15" r="2.8" fill="#fff" stroke="{INK}" stroke-width="1.4"/>'
            f'<circle cx="71" cy="25" r="2.6" fill="#fff" stroke="{INK}" stroke-width="1.4"/></g>')


def acc_queen(dead):
    # eyelashes + pearl necklace
    lashes = ('' if dead else
              f'<g stroke="{INK}" stroke-width="3.5" stroke-linecap="round">'
              f'<line x1="83" y1="42" x2="85" y2="35"/><line x1="88" y1="44" x2="92" y2="38"/><line x1="92" y1="48" x2="97" y2="45"/></g>')
    pearls = ''.join(f'<circle cx="{x}" cy="{y}" r="3" fill="#fff" stroke="{INK}" stroke-width="1.5"/>'
                     for x, y in [(70, 85), (76, 88.5), (82, 90), (88, 89), (93, 85.5)])
    return lashes + pearls


SKINS = [
    dict(id='pilot', vi='Phi công', en='Pilot', body='#4DABF7', dark='#2F7FC1', belly='#E7F5FF', beak='#FFB703', beak_dark='#F48C06', blush='#FFB3C1', acc=acc_goggles),
    # King / Queen: locked, 1 rewarded ad each (user 2026-12-05). "cool" + "royal" removed the same day.
    dict(id='king',  vi='Vua', en='King',  body='#7950F2', dark='#5F3DC4', belly='#F3F0FF', beak='#FFB703', beak_dark='#F48C06', blush='#E599F7', crest=crest_king, acc=acc_king),
    dict(id='queen', vi='Hoàng hậu', en='Queen', body='#F783AC', dark='#E64980', belly='#FFF0F6', beak='#FFB703', beak_dark='#F48C06', blush='#FF8FAB', crest=crest_queen, acc=acc_queen),
]

os.makedirs(os.path.join(OUT, 'skins'), exist_ok=True)
for sk in SKINS:
    for wing, name in [('up', 'bird_flap_1'), ('mid', 'bird_flap_2'), ('down', 'bird_flap_3')]:
        render(f'skins/{sk["id"]}/{name}' if os.makedirs(os.path.join(OUT, 'skins', sk['id']), exist_ok=True) is None else '', svg(128, 128, bird(wing, skin=sk)), 256, 256)
    render(f'skins/{sk["id"]}/bird_dead', svg(128, 128, bird('mid', True, skin=sk)), 256, 256)

# preview sheet: default + 3 skins, frames + in two themes
SW3, SH3 = 1600, 1180
q = f'<rect width="{SW3}" height="{SH3}" fill="#F4F1EA"/>'
q += label(60, 80, 'Bird Jump — 4 chim (King, Queen mở bằng xem quảng cáo)', 46)
q += label(60, 122, 'Cùng dáng và cùng kích thước với chim mặc định (va chạm như nhau), chỉ khác màu + phụ kiện.', 22, '#555')
all_skins = [dict(SKIN_RED, vi='Mặc định', en='Classic')] + SKINS
for r_, sk in enumerate(all_skins):
    y = 160 + r_ * 245
    q += label(60, y + 40, sk['vi'], 34)
    q += label(60, y + 78, sk['en'] + (' · xem 1 QC để mở' if sk['id'] in ('king', 'queen') else ' · có sẵn'), 20, '#777')
    for c_, (w_, d_) in enumerate([('up', False), ('mid', False), ('down', False), ('mid', True)]):
        x = 330 + c_ * 200
        q += f'<rect x="{x}" y="{y}" width="180" height="180" rx="16" fill="#fff" stroke="#ddd" stroke-width="2"/>'
        q += f'<g transform="translate({x + 18} {y + 14}) scale(1.13)">{bird(w_, d_, skin=sk)}</g>'
    # mini in-game look on two palettes
    for j, t in enumerate([THEMES[1], THEMES[5]]):
        x = 1150 + j * 210
        q += f'<rect x="{x}" y="{y}" width="190" height="180" rx="16" fill="{t["field"]}" stroke="{t["frame"]}" stroke-width="12"/>'
        q += f'<g transform="translate({x + 47} {y + 42}) scale(0.75)">{bird("up", skin=sk)}</g>'
render('skins_preview', svg(SW3, SH3, q), SW3, SH3)
print('skins done')

# ---- per-skin feathers (burst effect matches the bird colour)
def feather_c(body):
    return (f'<path d="M6 26 C4 16 12 6 26 4 C26 16 18 26 6 26 Z" fill="{body}" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>'
            f'<path d="M6 26 L20 10" stroke="{INK}" stroke-width="2" stroke-linecap="round"/>')
for sk in SKINS:
    render(f'skins/{sk["id"]}/feather', svg(32, 32, feather_c(sk['body'])), 64, 64)
print('feathers done')

# ================================================================ v6: weather + bird lockers on the ready screen (2026-12-05)
import random as _r

def weather_layer(kind, t, W=360, H=640, seed=3):
    """Visual only, drawn by code in the game. snow = drifting flakes, rain = slanted streaks + light tint,
    sun = sun with slowly turning rays in the top-right corner (a moon on the Night palette)."""
    _r.seed(seed)
    m = 22
    s = ''
    if kind == 'snow':
        for _ in range(38):
            x, y, r = _r.uniform(m, W - m), _r.uniform(m, H - m), _r.uniform(2, 4.2)
            s += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="#fff" opacity="{_r.uniform(0.65, 0.95):.2f}"/>'
    elif kind == 'rain':
        s += f'<rect x="{m}" y="{m}" width="{W - 2 * m}" height="{H - 2 * m}" fill="#1E2A44" opacity="0.10"/>'
        for _ in range(46):
            x, y, L = _r.uniform(m, W - m), _r.uniform(m, H - m), _r.uniform(14, 22)
            s += f'<line x1="{x:.1f}" y1="{y:.1f}" x2="{x - L * 0.27:.1f}" y2="{y + L:.1f}" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.55"/>'
    elif kind == 'sun':
        cx, cy = W - m - 46, m + 62
        if t['id'] == 'night':
            s += f'<circle cx="{cx}" cy="{cy}" r="26" fill="#FFF3BF" opacity="0.95"/><circle cx="{cx + 11}" cy="{cy - 7}" r="22" fill="{t["field"]}"/>'
            for x, y in [(70, 120), (120, 80), (200, 150), (90, 230), (290, 210)]:
                s += f'<circle cx="{x}" cy="{y}" r="2" fill="#FFF3BF" opacity="0.8"/>'
        else:
            for k in range(12):
                s += f'<rect x="{cx - 3}" y="{cy - 58}" width="6" height="18" rx="3" fill="#FFD43B" opacity="0.7" transform="rotate({k * 30} {cx} {cy})"/>'
            s += f'<circle cx="{cx}" cy="{cy}" r="30" fill="#FFE066"/><circle cx="{cx}" cy="{cy}" r="22" fill="#FFF3BF" opacity="0.6"/>'
    return s


def ready_screen(t, weather, cur='pilot', unlocked=('red', 'pilot'), W=360, H=640):
    """Ready state: score 0, 'Chạm để bay', best, bird row (current bird ringed, locked ones grey + lock + 'Xem QC')."""
    cur_skin = SKIN_RED if cur == 'red' else next(k for k in SKINS if k['id'] == cur)
    s = scene(t, W, H, score='0', bird_xy=(W / 2, H / 2 - 4), wing='mid', bird_scale=0.6, skin=cur_skin)
    # weather sits behind the score disc/bird in the game; here just put it over the field (preview)
    s = s.replace(f'<circle cx="{W / 2}"', weather_layer(weather, t) + f'<circle cx="{W / 2}"', 1)
    hy = H / 2 + H * 0.22
    s += text_path('Chạm để bay', W / 2, hy + 8, 22, t['digit'], 'middle')
    s += text_path('Kỷ lục: 12', W / 2, hy + 36, 15, t['digit'], 'middle')
    birds = [('red', 'Mặc định'), ('pilot', 'Phi công'), ('king', 'Vua'), ('queen', 'Hoàng hậu')]
    by, r, gap = hy + 82, 21, 58
    for i, (bid, name) in enumerate(birds):
        x = W / 2 + (i - 1.5) * gap
        sk = SKIN_RED if bid == 'red' else next(k for k in SKINS if k['id'] == bid)
        locked = bid not in unlocked
        s += f'<circle cx="{x}" cy="{by}" r="{r}" fill="{t["circle"]}" opacity="{0.55 if locked else 1}"/>'
        if bid == cur:
            s += f'<circle cx="{x}" cy="{by}" r="{r + 3}" fill="none" stroke="{t["digit"]}" stroke-width="3"/>'
        s += f'<g opacity="{0.45 if locked else 1}" transform="translate({x - 19} {by - 20}) scale(0.3)">{bird("mid", skin=sk)}</g>'
        if locked:
            lx, ly = x + 13, by - 13
            s += f'<circle cx="{lx}" cy="{ly}" r="9" fill="{t["digit"]}"/>'
            s += f'<rect x="{lx - 4.5}" y="{ly - 1}" width="9" height="7" rx="1.5" fill="{t["circle"]}"/>'
            s += f'<path d="M{lx - 2.6} {ly - 1} V{ly - 3.5} a2.6 2.6 0 0 1 5.2 0 V{ly - 1}" fill="none" stroke="{t["circle"]}" stroke-width="1.8"/>'
            s += text_path('Xem QC', x, by + r + 14, 10, t['digit'], 'middle')
    return s


SW6, SH6 = 1600, 1560
q = f'<rect width="{SW6}" height="{SH6}" fill="#F4F1EA"/>'
q += label(60, 80, 'Bird Jump — thời tiết + mở chim bằng quảng cáo (bản thiết kế 2026-12-05)', 44)
q += label(60, 122, 'Thời tiết chỉ để nhìn, bốc ngẫu nhiên 1 kiểu mỗi ván, giữ suốt ván (bảng màu vẫn đổi mỗi 2 điểm). Vẽ bằng code.', 22, '#555')
for i, (wk, wn, ti) in enumerate([('snow', 'Tuyết rơi', 1), ('rain', 'Mưa', 2), ('sun', 'Nắng', 5), ('sun', 'Nắng · bảng Đêm = trăng', 7)]):
    x = 60 + i * 380
    q += f'<g transform="translate({x} 160) scale(0.9)">{ready_screen(THEMES[ti], wk, cur=["red", "pilot", "king", "queen"][i], unlocked=[("red", "pilot"), ("red", "pilot"), ("red", "pilot", "king"), ("red", "pilot", "king", "queen")][i])}</g>'
    q += label(x + 162, 760, wn, 26, INK, 'middle')
q += label(60, 830, 'Màn chờ (trước khi chạm): hàng 4 chim dưới "Kỷ lục". Vòng viền = chim của ván này (bốc ngẫu nhiên trong các chim đã mở).', 22, '#555')
q += label(60, 862, 'Chim khóa: mờ + ổ khóa + "Xem QC". Chạm vào là hiện quảng cáo có thưởng, xem hết thì mở luôn (giữ vĩnh viễn trên máy) và đổi sang chim đó cho ván này.', 22, '#555')
q += label(60, 894, 'Chạm chỗ khác trên màn hình vẫn bắt đầu bay như cũ.', 22, '#555')
q += label(60, 960, 'Chim mới (cùng dáng, cùng kích thước, va chạm như chim mặc định)', 30)
for r_, sk in enumerate([k for k in SKINS if k['id'] in ('king', 'queen')]):
    y = 990 + r_ * 270
    q += label(60, y + 50, sk['vi'] + ' · ' + sk['en'], 34)
    q += label(60, y + 88, 'khóa · xem 1 quảng cáo để mở', 20, '#777')
    for c_, (w_, d_) in enumerate([('up', False), ('mid', False), ('down', False), ('mid', True)]):
        x = 420 + c_ * 230
        q += f'<rect x="{x}" y="{y}" width="210" height="210" rx="16" fill="#fff" stroke="#ddd" stroke-width="2"/>'
        q += f'<g transform="translate({x + 21} {y + 16}) scale(1.32)">{bird(w_, d_, skin=sk)}</g>'
    q += f'<rect x="1350" y="{y}" width="210" height="210" rx="16" fill="#fff" stroke="#ddd" stroke-width="2"/>'
    for k, (dx, dy, rr) in enumerate([(40, 40, -20), (110, 70, 30), (60, 120, 80), (130, 140, 160)]):
        q += f'<g transform="translate({1350 + dx} {y + dy}) rotate({rr} 16 16) scale(1.6)">{feather_c(sk["body"])}</g>'
render('weather_preview', svg(SW6, SH6, q), SW6, SH6)
print('v6 done')
