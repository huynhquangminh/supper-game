"""Galaxy Shooter (game-10) – 4 redesigned ships, 100x100 units, y down, same Prim format as GalaxyShooter.ts.
Free: swift, kite. Locked (premium, 1 rewarded ad each): hornet slot -> PHOENIX, manta slot -> NOVA."""
import json, cairosvg
INK = '#0B0820'
def P(d, f, s='ink', sw=3, fa=1): return dict(k='p', d=d, f=f, s=s, sw=sw, fa=fa)
def Ln(d, s, sw=3): return dict(k='l', d=d, s=s, sw=sw)
def E(x, y, rx, ry, f, s='ink', sw=3, fa=1): return dict(k='e', x=x, y=y, rx=rx, ry=ry, f=f, s=s, sw=sw, fa=fa)
def Ci(x, y, r, f, s='ink', sw=3, fa=1): return dict(k='c', x=x, y=y, r=r, f=f, s=s, sw=sw, fa=fa)
def R(x, y, w, h, r, f, s='ink', sw=3, fa=1): return dict(k='r', x=x, y=y, w=w, h=h, r=r, f=f, s=s, sw=sw, fa=fa)
def flame(x, y, w, h, c1='#FFD447', c2='#FFFFFF'):
    return [P(f'M{x - w} {y} L{x} {y + h} L{x + w} {y} Z', c1), P(f'M{x - w / 2.5} {y} L{x} {y + h * 0.55} L{x + w / 2.5} {y} Z', c2, None)]

SHIPS = {
  # ---- free 1: ÉN BẠC – silver swift: slim silver fuselage, swept cyan wings with dark tips, twin tail fins
  'swift': dict(name_vi='ÉN BẠC', name_en='SILVER SWIFT', bullet='#3EE6F0', flameTop=84,
    flames=flame(44, 84, 4.5, 13) + flame(56, 84, 4.5, 13),
    body=[
      P('M50 34 L92 66 L94 74 L84 76 L56 64 L44 64 L16 76 L6 74 L8 66 Z', '#3EE6F0'),
      P('M84 64 L94 74 L84 76 Z', '#1C8FA0', None), P('M16 64 L6 74 L16 76 Z', '#1C8FA0', None),
      Ln('M28 60 L14 70 M72 60 L86 70', '#1C8FA0', 2.5),
      P('M38 70 L32 86 L42 82 Z', '#B9C6DD'), P('M62 70 L68 86 L58 82 Z', '#B9C6DD'),
      P('M50 4 C58 14 61 32 61 56 L58 86 L42 86 L39 56 C39 32 42 14 50 4 Z', '#E4EAF6'),
      P('M50 10 C54 18 55 30 55 44 L45 44 C45 30 46 18 50 10 Z', '#C9D3E6', None),
      E(50, 38, 6, 11, '#7B5CFF'), E(48, 34, 2, 4, '#FFFFFF', None),
      Ln('M44 60 L56 60 M45 70 L55 70', '#9AA6BE', 2),
    ]),
  # ---- free 2: CÁNH DIỀU – orange delta kite with a cream spine, twin engines, cyan canopy
  'kite': dict(name_vi='CÁNH DIỀU', name_en='KITE', bullet='#FF8A3D', flameTop=80,
    flames=flame(38, 80, 5, 12) + flame(62, 80, 5, 12),
    body=[
      P('M50 6 L97 78 L74 80 L50 70 L26 80 L3 78 Z', '#FF8A3D'),
      P('M50 6 L97 78 L86 79 Z', '#C2561C', None), P('M50 6 L3 78 L14 79 Z', '#C2561C', None),
      Ln('M22 68 L50 30 L78 68', '#C2561C', 2.5),
      R(32, 64, 12, 16, 4, '#5A3A2A'), R(56, 64, 12, 16, 4, '#5A3A2A'),
      P('M50 12 L60 66 L50 84 L40 66 Z', '#FFF1DC'),
      E(50, 44, 5.5, 11, '#3EE6F0'), E(48.5, 40, 1.8, 4, '#FFFFFF', None),
      Ci(18, 74, 2.5, '#FFF1DC', None), Ci(82, 74, 2.5, '#FFF1DC', None),
    ]),
  # ---- premium 1: PHƯỢNG HOÀNG – crimson phoenix: layered feather wings with gold edges, gold crest + trim,
  #      glowing amber gem cockpit, 3 engines with orange flames
  'hornet': dict(name_vi='PHƯỢNG HOÀNG', name_en='PHOENIX', bullet='#FFB020', flameTop=84, premium=True,
    flames=flame(50, 84, 6, 16, '#FF6A1A', '#FFE08A') + flame(36, 82, 4, 11, '#FF6A1A', '#FFE08A') + flame(64, 82, 4, 11, '#FF6A1A', '#FFE08A'),
    body=[
      E(50, 50, 44, 30, '#FF6A1A', None, 0, 0.11),
      # back feather layer (gold)
      P('M44 40 C30 40 14 46 2 64 C12 62 18 64 22 70 C26 66 32 66 36 70 C38 64 42 60 46 60 Z', '#FFD447'),
      P('M56 40 C70 40 86 46 98 64 C88 62 82 64 78 70 C74 66 68 66 64 70 C62 64 58 60 54 60 Z', '#FFD447'),
      # front feather layer (crimson)
      P('M45 42 C33 44 20 52 10 64 C18 62 24 64 27 68 C30 64 35 64 38 67 C40 62 43 58 46 58 Z', '#D7263D', None),
      P('M55 42 C67 44 80 52 90 64 C82 62 76 64 73 68 C70 64 65 64 62 67 C60 62 57 58 54 58 Z', '#D7263D', None),
      Ln('M40 50 C30 54 22 58 16 62 M60 50 C70 54 78 58 84 62', '#FFD447', 2),
      R(31, 70, 10, 12, 3, '#7A1020'), R(59, 70, 10, 12, 3, '#7A1020'),
      # fuselage
      P('M50 6 C60 16 63 34 62 58 L58 84 L42 84 L38 58 C37 34 40 16 50 6 Z', '#D7263D'),
      P('M50 6 C54 12 56 20 57 30 L43 30 C44 20 46 12 50 6 Z', '#FFD447'),
      Ln('M43 30 L57 30', INK, 2.5),
      P('M50 58 L56 66 L50 80 L44 66 Z', '#FFD447'),
      # gold crest on the nose
      P('M50 2 L54 10 L50 8 L46 10 Z', '#FFD447'),
      # amber gem cockpit + glow
      E(50, 42, 9, 13, '#FFB020', None, 0, 0.35),
      E(50, 42, 6.5, 10.5, '#FFB020'), E(50, 44, 3.5, 6, '#FFE08A', None), E(48, 38, 1.8, 3.4, '#FFFFFF', None),
      Ci(50, 68, 2.5, '#FFFFFF', None),
    ]),
  # ---- premium 2: TINH VÂN (Nova) – obsidian stealth fighter: forward-swept twin blades, neon violet + cyan trim,
  #      gold edge lines, glowing magenta energy core, 4 engines with violet flames
  'manta': dict(name_vi='TINH VÂN', name_en='NOVA', bullet='#C77DFF', flameTop=84, premium=True,
    flames=flame(42, 84, 4, 14, '#9B5CFF', '#E6D4FF') + flame(58, 84, 4, 14, '#9B5CFF', '#E6D4FF') + flame(28, 80, 3, 9, '#3EE6F0', '#FFFFFF') + flame(72, 80, 3, 9, '#3EE6F0', '#FFFFFF'),
    body=[
      E(50, 50, 44, 32, '#9B5CFF', None, 0, 0.12),
      # forward-swept blades
      P('M42 56 L6 30 L4 38 L22 66 L24 80 L34 80 L40 70 Z', '#3A2D7A'),
      P('M58 56 L94 30 L96 38 L78 66 L76 80 L66 80 L60 70 Z', '#3A2D7A'),
      Ln('M8 33 L40 57 M92 33 L60 57', '#C77DFF', 2.5),
      Ln('M5 37 L22 64 M95 37 L78 64', '#FFD447', 1.6),
      R(24, 70, 10, 12, 3, '#120C2A'), R(66, 70, 10, 12, 3, '#120C2A'),
      # fuselage
      P('M50 4 L62 30 L64 62 L58 84 L42 84 L36 62 L38 30 Z', '#4A3A96'),
      P('M50 4 L56 18 L44 18 Z', '#3EE6F0', None),
      Ln('M40 30 L60 30 M38 62 L62 62', '#C77DFF', 2),
      Ln('M50 18 L50 26', '#3EE6F0', 2),
      R(38, 70, 8, 14, 3, '#120C2A'), R(54, 70, 8, 14, 3, '#120C2A'),
      # canopy + magenta core
      P('M50 26 L56 36 L54 48 L46 48 L44 36 Z', '#3EE6F0'),
      P('M50 29 L53 36 L50 38 Z', '#FFFFFF', None),
      Ci(50, 60, 9, '#FF4FD8', None, 0, 0.35), Ci(50, 60, 6, '#FF4FD8'), Ci(50, 60, 2.6, '#FFFFFF', None),
      Ln('M45 52 L41 46 M55 52 L59 46', '#FFD447', 1.6),
    ]),
}
json.dump(SHIPS, open('ships.json', 'w'), ensure_ascii=False, indent=1)

def prim_svg(p):
    st = '' if p['s'] is None else f'stroke="{INK if p["s"] == "ink" else p["s"]}" stroke-width="{p["sw"]}" stroke-linejoin="round" stroke-linecap="round"'
    fill = f'fill="{p["f"]}" fill-opacity="{p.get("fa", 1)}"' if p.get('f') else 'fill="none"'
    if p['k'] == 'l': return f'<path d="{p["d"]}" fill="none" {st}/>'
    if p['k'] == 'p': return f'<path d="{p["d"]}" {fill} {st}/>'
    if p['k'] == 'e': return f'<ellipse cx="{p["x"]}" cy="{p["y"]}" rx="{p["rx"]}" ry="{p["ry"]}" {fill} {st}/>'
    if p['k'] == 'c': return f'<circle cx="{p["x"]}" cy="{p["y"]}" r="{p["r"]}" {fill} {st}/>'
    return f'<rect x="{p["x"]}" y="{p["y"]}" width="{p["w"]}" height="{p["h"]}" rx="{p["r"]}" {fill} {st}/>'
def ship_svg(sh, x, y, size, flames=True, alpha=1):
    sc = size / 100
    inner = ''.join(prim_svg(p) for p in (sh['flames'] if flames else []) + sh['body'])
    return f'<g transform="translate({x} {y}) scale({sc})" opacity="{alpha}">{inner}</g>'

def text(x, y, s, size, fill, fam='Tektur', weight=800, anchor='start'):
    return f'<text x="{x}" y="{y}" font-family="{fam}" font-weight="{weight}" font-size="{size}" fill="{fill}" text-anchor="{anchor}">{s}</text>'

W, H = 1600, 1180
o = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}">'
o += '<defs><radialGradient id="sky" cx="50%" cy="35%" r="80%"><stop offset="0" stop-color="#2A1B6B"/><stop offset="1" stop-color="#0D0828"/></radialGradient></defs>'
o += f'<rect width="{W}" height="{H}" fill="url(#sky)"/>'
import random; random.seed(4)
for _ in range(160):
    o += f'<circle cx="{random.uniform(0, W):.0f}" cy="{random.uniform(0, H):.0f}" r="{random.uniform(0.6, 2):.1f}" fill="#fff" opacity="{random.uniform(0.3, 0.9):.2f}"/>'
o += text(60, 80, 'BẮN THIÊN HÀ — 4 phi thuyền mới (bản thiết kế 2026-12-06)', 44, '#FFD447', 'Tektur', 900)
o += text(60, 120, 'Cùng khung 100×100 và cùng vùng va chạm như cũ. 2 chiếc đầu mở sẵn, 2 chiếc cao cấp mở bằng 1 quảng cáo mỗi chiếc.', 22, '#D6D0F5', 'Exo 2', 600)
order = ['swift', 'kite', 'hornet', 'manta']
for i, k in enumerate(order):
    sh = SHIPS[k]
    cx = 60 + i * 385
    prem = sh.get('premium')
    # card
    o += f'<rect x="{cx}" y="160" width="355" height="620" rx="26" fill="#160F3A" fill-opacity="0.85" stroke="{"#FFD447" if prem else "#FFFFFF"}" stroke-opacity="{1 if prem else 0.25}" stroke-width="{4 if prem else 2}"/>'
    if prem:
        o += f'<rect x="{cx + 105}" y="146" width="145" height="30" rx="15" fill="#FFD447" stroke="{INK}" stroke-width="3"/>'
        o += text(cx + 177, 168, 'CAO CẤP', 17, INK, 'Tektur', 900, 'middle')
    o += f'<ellipse cx="{cx + 177}" cy="560" rx="110" ry="20" fill="{sh["bullet"]}" fill-opacity="0.18" stroke="{sh["bullet"]}" stroke-opacity="0.7" stroke-width="3"/>'
    o += ship_svg(sh, cx + 177 - 140, 240, 280)
    o += text(cx + 177, 630, sh['name_vi'], 34, sh['bullet'], 'Tektur', 900, 'middle')
    o += text(cx + 177, 664, sh['name_en'], 18, '#B9B2E6', 'Exo 2', 600, 'middle')
    o += text(cx + 177, 700, 'Mở sẵn' if not prem else 'Khóa · xem 1 QC để mở', 19, '#FFFFFF' if not prem else '#FFD447', 'Exo 2', 700, 'middle')
    # bullet sample
    o += f'<rect x="{cx + 165}" y="725" width="10" height="24" rx="5" fill="{sh["bullet"]}"/><rect x="{cx + 181}" y="735" width="10" height="24" rx="5" fill="{sh["bullet"]}"/>'
    o += text(cx + 210, 752, 'màu đạn', 16, '#B9B2E6', 'Exo 2', 600)
# in-game size + start-screen row
o += text(60, 850, 'Cỡ thật trong game (81) và hàng chọn ở màn bắt đầu:', 24, '#D6D0F5', 'Exo 2', 700)
for i, k in enumerate(order):
    o += ship_svg(SHIPS[k], 80 + i * 130, 880, 81)
for i, k in enumerate(order):
    sh = SHIPS[k]; x = 760 + i * 96; y = 940; lock = i >= 2
    o += f'<circle cx="{x}" cy="{y}" r="34" fill="{INK}" fill-opacity="0.6" stroke="#FFFFFF" stroke-opacity="{0.15 if lock else 0.3}" stroke-width="4"/>'
    if i == 0: o += f'<circle cx="{x}" cy="{y}" r="41" fill="none" stroke="{sh["bullet"]}" stroke-width="6"/>'
    o += ship_svg(sh, x - 28, y - 28, 56, False, 0.35 if lock else 1)
    if lock:
        o += f'<circle cx="{x + 24}" cy="{y - 24}" r="16" fill="#FFD447"/>' + f'<rect x="{x + 16}" y="{y - 26}" width="16" height="12" rx="2.5" fill="{INK}"/>' + f'<path d="M{x + 19.5} {y - 26} v-3 a4.5 4.5 0 0 1 9 0 v3" fill="none" stroke="{INK}" stroke-width="3"/>'
        o += text(x, y + 56, 'Xem QC', 18, '#B9B2E6', 'Exo 2', 600, 'middle')
o += text(60, 1060, 'Gợi ý tên mới cho 2 chiếc cao cấp: PHƯỢNG HOÀNG / PHOENIX (thay Ong Vàng) và TINH VÂN / NOVA (thay Cá Đuối).', 21, '#D6D0F5', 'Exo 2', 600)
o += text(60, 1095, 'Chiếc khóa trên hàng chọn mờ đi; trong màn chờ hiện nhãn "CAO CẤP" vàng cạnh tên khi chiếc đó được chọn.', 21, '#D6D0F5', 'Exo 2', 600)
o += '</svg>'
open('ships.svg', 'w').write(o)
cairosvg.svg2png(url='ships.svg', write_to='ships.png')
print('ok')
