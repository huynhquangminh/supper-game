"""Bản đồ Việt Nam cho game-07 (tranh 4:5, 480 x 600) -> 24-ban-do-viet-nam.svg
Đường bờ biển / biên giới: Natural Earth 1:50m (public domain), file ne_50m_admin_0_countries.geojson
(https://github.com/nvkelso/natural-earth-vector). Quần đảo Hoàng Sa và Trường Sa vẽ thêm theo tọa độ các đảo.
Usage: python3 gen_map.py <ne_50m_admin_0_countries.geojson> <out.svg>
"""
import json, math, sys

SRC, OUT = sys.argv[1], sys.argv[2]
W, H = 480, 600
LON0, LON1, LAT0, LAT1 = 101.6, 115.6, 7.2, 23.6
K = math.cos(math.radians(15))
S = 30.0
OX = (W - (LON1 - LON0) * K * S) / 2
OY = 22
INK = '#1F1A17'


def P(lon, lat):
    return (OX + (lon - LON0) * K * S, OY + (LAT1 - lat) * S)


def ring_path(ring):
    pts = [P(x, y) for x, y in ring]
    return 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + 'Z'


def geom_path(g):
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    out = []
    for poly in polys:
        ring = poly[0]
        xs = [p[0] for p in ring]; ys = [p[1] for p in ring]
        if max(xs) < LON0 - 3 or min(xs) > LON1 + 3 or max(ys) < LAT0 - 3 or min(ys) > LAT1 + 3:
            continue
        out.append(ring_path(ring))
    return ' '.join(out)


data = json.load(open(SRC))
feats = {f['properties']['ADM0_A3']: f['geometry'] for f in data['features']}
vn = geom_path(feats['VNM'])
neighbours = ' '.join(geom_path(feats[k]) for k in ('CHN', 'LAO', 'KHM', 'THA', 'MMR', 'PHL', 'MYS') if k in feats)

# islands (lon, lat)
HOANG_SA = [(112.33, 16.83), (111.60, 16.53), (111.20, 15.78), (112.73, 16.67), (111.70, 16.45), (111.57, 16.58),
            (111.75, 16.58), (112.20, 16.98), (112.55, 16.95), (111.48, 16.05), (112.10, 16.30)]
TRUONG_SA = [(111.92, 8.65), (114.33, 11.43), (114.36, 10.18), (114.33, 9.88), (114.48, 10.38), (114.28, 11.05),
             (112.92, 7.87), (113.70, 8.97), (114.65, 8.85), (111.67, 8.67), (112.25, 8.85), (114.25, 9.77),
             (114.60, 9.92), (113.30, 8.15), (114.05, 10.75), (112.60, 8.40), (113.95, 9.50), (115.05, 10.20)]


def islands(pts, col):
    s = []
    for lon, lat in pts:
        x, y = P(lon, lat)
        s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="3.6" fill="{col}" stroke="{INK}" stroke-width="2"/>')
    return ''.join(s)


def group_ring(pts, pad):
    xs = [P(*p)[0] for p in pts]; ys = [P(*p)[1] for p in pts]
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    rx, ry = (max(xs) - min(xs)) / 2 + pad, (max(ys) - min(ys)) / 2 + pad
    return cx, cy, rx, ry


b = []
b.append(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">')
b.append('<!-- Bản đồ Việt Nam (original, game-07, 4:5). Coastline: Natural Earth 1:50m (public domain). -->')
b.append('<defs><clipPath id="vn"><path d="' + vn + '"/></clipPath></defs>')
# sea with bands + wave marks
b.append(f'<rect width="{W}" height="{H}" fill="#8FD3F4"/>')
b.append(f'<rect y="0" width="{W}" height="160" fill="#A6DDF7"/><rect y="420" width="{W}" height="180" fill="#7CC8EE"/>')
waves = [(300, 260), (380, 300), (420, 220), (330, 360), (250, 440), (190, 520), (430, 470), (40, 470), (90, 430), (400, 140)]
b.append('<g fill="none" stroke="#5AAFDC" stroke-width="3" stroke-linecap="round">' +
         ''.join(f'<path d="M{x} {y} q8-8 16 0 q8-8 16 0"/>' for x, y in waves) + '</g>')
# neighbours (no labels)
b.append(f'<path d="{neighbours}" fill="#EFE3C8" stroke="#B9A988" stroke-width="2" stroke-linejoin="round"/>')
# Vietnam: three colour bands (north / centre / south) clipped to the country, bold outline
yN, yS = P(0, 19.3)[1], P(0, 12.2)[1]
b.append('<g clip-path="url(#vn)">'
         f'<rect x="0" y="0" width="{W}" height="{yN:.1f}" fill="#F7A35C"/>'
         f'<rect x="0" y="{yN:.1f}" width="{W}" height="{yS - yN:.1f}" fill="#FFD166"/>'
         f'<rect x="0" y="{yS:.1f}" width="{W}" height="{H - yS:.1f}" fill="#8BCF7A"/>'
         '</g>')
b.append(f'<path d="{vn}" fill="none" stroke="{INK}" stroke-width="3.5" stroke-linejoin="round"/>')
# islands
for pts, col, pad in ((HOANG_SA, '#E8463A', 12), (TRUONG_SA, '#E8463A', 14)):
    cx, cy, rx, ry = group_ring(pts, pad)
    b.append(f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="#FFFFFF" fill-opacity="0.35" '
             f'stroke="{INK}" stroke-width="2.5" stroke-dasharray="7 6"/>')
    b.append(islands(pts, col))
# cities: Hà Nội (star), TP. HCM, Huế, Đà Nẵng
def star(x, y, r, col):
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.42
        pts.append(f'{x + math.cos(a) * rr:.1f} {y + math.sin(a) * rr:.1f}')
    return f'<path d="M{" L".join(pts)}Z" fill="{col}" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>'
hx, hy = P(105.85, 21.03)
b.append(star(hx, hy, 11, '#E8463A'))
for lon, lat in ((106.66, 10.78), (107.58, 16.46), (108.22, 16.05)):
    x, y = P(lon, lat)
    b.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="5" fill="#FFFFFF" stroke="{INK}" stroke-width="2.5"/>')


def label(x, y, text, size, anchor='start', col=INK, weight='SemiBold', halo=True):
    fam = f"Be Vietnam Pro {weight}"
    h = (f'<text x="{x:.1f}" y="{y:.1f}" font-family="{fam}" font-size="{size}" text-anchor="{anchor}" '
         f'fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linejoin="round">{text}</text>') if halo else ''
    return h + (f'<text x="{x:.1f}" y="{y:.1f}" font-family="{fam}" font-size="{size}" text-anchor="{anchor}" '
                f'fill="{col}">{text}</text>')


b.append(label(hx + 12, hy + 4, 'Hà Nội', 15))
x, y = P(106.66, 10.78); b.append(label(x + 8, y + 18, 'TP. Hồ Chí Minh', 13))
x, y = P(108.22, 16.05); b.append(label(x + 9, y + 6, 'Đà Nẵng', 13))
x, y = P(107.58, 16.46); b.append(label(x - 8, y - 6, 'Huế', 13, 'end'))
cx, cy, rx, ry = group_ring(HOANG_SA, 12)
b.append(label(cx, cy - ry - 18, 'Quần đảo', 13, 'middle', '#C8321F'))
b.append(label(cx, cy - ry - 3, 'HOÀNG SA', 15, 'middle', '#C8321F', 'ExtraBold'))
cx, cy, rx, ry = group_ring(TRUONG_SA, 14)
x, y = P(109.4, 8.75)   # left of the ring, clear of the title ribbon
b.append(label(x, y - 9, 'Quần đảo', 13, 'middle', '#C8321F'))
b.append(label(x, y + 7, 'TRƯỜNG SA', 15, 'middle', '#C8321F', 'ExtraBold'))
x, y = P(111.6, 13.3); b.append(label(x, y, 'BIỂN ĐÔNG', 20, 'middle', '#2F6FA8', 'ExtraBold'))
# small islands labels: Phú Quốc, Côn Đảo
x, y = P(103.95, 10.25); b.append(label(x - 6, y + 4, 'Phú Quốc', 11, 'end'))
cx_, cy_ = P(106.6, 8.68)
b.append(f'<circle cx="{cx_:.1f}" cy="{cy_:.1f}" r="3.6" fill="#8BCF7A" stroke="{INK}" stroke-width="2"/>')
b.append(label(cx_ - 7, cy_ + 4, 'Côn Đảo', 11, 'end'))
# boat + compass
bx, by = P(110.9, 11.9)
b.append(f'<g stroke="{INK}" stroke-width="3" stroke-linejoin="round"><path d="M{bx - 18:.1f} {by:.1f} h36 l-8 10 h-20z" fill="#C8573A"/>'
         f'<path d="M{bx:.1f} {by:.1f} v-28 l16 22z" fill="#FFFFFF"/><path d="M{bx:.1f} {by - 2:.1f} v-26 l-12 20z" fill="#FFC845"/></g>')
cx, cy = 430, 60
b.append(f'<g stroke="{INK}" stroke-width="2.5" stroke-linejoin="round">'
         f'<circle cx="{cx}" cy="{cy}" r="26" fill="#FFF3DF"/>'
         f'<path d="M{cx} {cy - 22} l7 22 -7 22 -7 -22z" fill="#E8463A"/>'
         f'<path d="M{cx} {cy} l7 0 -7 22z" fill="#FFFFFF"/></g>')
b.append(label(cx, cy - 32, 'B', 14, 'middle', INK, 'ExtraBold'))
# title ribbon
b.append(f'<g stroke="{INK}" stroke-width="4" stroke-linejoin="round">'
         f'<path d="M70 548 h-34 l14 18 -14 18 h44z" fill="#C8321F"/><path d="M410 548 h34 l-14 18 14 18 h-44z" fill="#C8321F"/>'
         f'<rect x="80" y="538" width="320" height="44" rx="8" fill="#E8463A"/></g>')
b.append(star(122, 560, 12, '#FFC845'))
b.append(star(358, 560, 12, '#FFC845'))
b.append(f'<text x="240" y="570" font-family="Be Vietnam Pro ExtraBold" font-size="26" text-anchor="middle" fill="#FFF3DF">VIỆT NAM</text>')
b.append('</svg>')
open(OUT, 'w').write('\n'.join(b))
print('ok', OUT)
