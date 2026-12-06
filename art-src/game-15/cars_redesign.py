import cairosvg
INK='#111318'; WHEEL='#1A1A1A'; GLASS='#2B3A4A'; SHADOW='#00000040'; RED='#E63946'; CREAM='#FFF6E3'; YEL='#FFC93C'
class P:
    def __init__(s): s.o=[]
    def _d(s,c):
        out=[];i=0
        while i<len(c):
            op=c[i];i+=1
            if op in 'ML': out.append(f'{op}{c[i]} {c[i+1]}');i+=2
            elif op=='Q': out.append(f'Q{c[i]} {c[i+1]} {c[i+2]} {c[i+3]}');i+=4
            elif op=='Z': out.append('Z')
        return ' '.join(out)
    def path(s,c,fill,stroke=True,lw=3):
        s.o.append(f'<path d="{s._d(c)}" fill="{fill or "none"}" '+(f'stroke="{INK}" stroke-width="{lw}" stroke-linejoin="round"' if stroke else '')+'/>')
    def lines(s,c,color,lw): s.o.append(f'<path d="{s._d(c)}" fill="none" stroke="{color}" stroke-width="{lw}" stroke-linecap="round" stroke-linejoin="round"/>')
    def rect(s,x,y,w,h,r,fill,stroke=True,lw=3):
        s.o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill or "none"}" '+(f'stroke="{INK}" stroke-width="{lw}"' if stroke else '')+'/>')
    def circ(s,x,y,r,fill,stroke=True,lw=3):
        s.o.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill or "none"}" '+(f'stroke="{INK}" stroke-width="{lw}"' if stroke else '')+'/>')
    def ell(s,x,y,rx,ry,fill): s.o.append(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{fill}"/>')

def old_convert(p):
    p.ell(43, 80, 34, 70, SHADOW)
    p.rect(4, 24, 9, 24, 3, WHEEL); p.rect(67, 24, 9, 24, 3, WHEEL); p.rect(4, 102, 9, 24, 3, WHEEL); p.rect(67, 102, 9, 24, 3, WHEEL)
    p.path(['M', 14, 18, 'Q', 14, 6, 40, 6, 'Q', 66, 6, 66, 18, 'L', 68, 128, 'Q', 68, 144, 40, 144, 'Q', 12, 144, 12, 128, 'Z'], YEL)
    p.path(['M', 18, 48, 'Q', 40, 42, 62, 48, 'L', 61, 53, 'L', 19, 53, 'Z'], '#8FD3FF')
    p.rect(18, 56, 44, 50, 8, '#5A3A2A')
    p.rect(22, 62, 16, 18, 5, '#E9C8A0'); p.rect(42, 62, 16, 18, 5, '#E9C8A0'); p.rect(22, 84, 36, 16, 5, '#E9C8A0')
    p.circ(30, 70, 7, '#3A2A20')
    p.lines(['M', 24, 66, 'Q', 30, 60, 36, 66], RED, 4)
    p.ell(22, 14, 5, 3, CREAM); p.ell(58, 14, 5, 3, CREAM)
def old_mini(p):
    p.ell(43, 80, 32, 60, SHADOW)
    p.rect(6, 34, 9, 22, 3, WHEEL); p.rect(65, 34, 9, 22, 3, WHEEL); p.rect(6, 98, 9, 22, 3, WHEEL); p.rect(65, 98, 9, 22, 3, WHEEL)
    p.rect(12, 18, 56, 120, 24, '#8AC926')
    p.path(['M', 20, 50, 'Q', 40, 42, 60, 50, 'L', 57, 62, 'L', 23, 62, 'Z'], GLASS)
    p.rect(22, 62, 36, 40, 10, CREAM)
    p.path(['M', 23, 102, 'L', 57, 102, 'L', 55, 112, 'L', 25, 112, 'Z'], GLASS)
    p.rect(16, 14, 48, 6, 3, '#D9DDE3'); p.rect(16, 136, 48, 6, 3, '#D9DDE3')
    p.circ(24, 26, 6, '#FFE27A'); p.circ(56, 26, 6, '#FFE27A')
def old_chop(p):
    p.ell(43, 80, 34, 70, SHADOW)
    p.rect(4, 26, 9, 24, 3, WHEEL); p.rect(67, 26, 9, 24, 3, WHEEL); p.rect(4, 100, 9, 26, 3, WHEEL); p.rect(67, 100, 9, 26, 3, WHEEL)
    p.path(['M', 22, 8, 'Q', 40, 0, 58, 8, 'L', 67, 40, 'L', 69, 122, 'Q', 69, 142, 40, 144, 'Q', 11, 142, 11, 122, 'L', 13, 40, 'Z'], RED)
    p.path(['M', 18, 50, 'Q', 40, 42, 62, 50, 'L', 57, 68, 'L', 23, 68, 'Z'], GLASS)
    p.rect(23, 68, 34, 32, 6, '#C42F3B')
    p.path(['M', 23, 100, 'L', 57, 100, 'L', 61, 113, 'L', 19, 113, 'Z'], GLASS)
    p.rect(8, 134, 64, 8, 3, INK)
    p.rect(34, 4, 4, 40, 0, CREAM, False); p.rect(42, 4, 4, 40, 0, CREAM, False)
    p.rect(34, 114, 4, 20, 0, CREAM, False); p.rect(42, 114, 4, 20, 0, CREAM, False)
    p.ell(24, 13, 5, 3, '#FFE27A'); p.ell(56, 13, 5, 3, '#FFE27A')
def old_pickup(p):
    p.ell(43, 80, 34, 70, SHADOW)
    p.rect(3, 22, 10, 26, 3, WHEEL); p.rect(67, 22, 10, 26, 3, WHEEL); p.rect(3, 104, 10, 26, 3, WHEEL); p.rect(67, 104, 10, 26, 3, WHEEL)
    p.rect(11, 6, 58, 140, 12, '#2A9D8F')
    p.path(['M', 17, 30, 'L', 63, 30, 'L', 59, 44, 'L', 21, 44, 'Z'], GLASS)
    p.rect(19, 44, 42, 28, 5, '#23877B')
    p.rect(17, 80, 46, 60, 4, '#1C6F65')
    p.rect(21, 86, 18, 18, 2, '#C98B4E'); p.rect(41, 96, 18, 18, 2, '#C98B4E'); p.rect(23, 116, 18, 18, 2, '#B57A40')
    p.rect(17, 8, 46, 5, 2, '#D9DDE3', False)
    p.ell(21, 16, 5, 3, '#FFE27A'); p.ell(59, 16, 5, 3, '#FFE27A')

# ---- new designs
def new_convert(p):
    # yellow roadster: pinched waist, long hood with a darker centre stripe, open cabin with 2 orange bucket seats,
    # steering wheel, chrome roll bar, rear deck + black spoiler
    p.ell(43, 80, 34, 70, SHADOW)
    p.rect(3, 26, 10, 24, 3, WHEEL); p.rect(67, 26, 10, 24, 3, WHEEL); p.rect(3, 104, 10, 26, 3, WHEEL); p.rect(67, 104, 10, 26, 3, WHEEL)
    p.path(['M', 20, 10, 'Q', 40, 2, 60, 10, 'L', 66, 34, 'Q', 70, 48, 65, 62, 'L', 68, 124, 'Q', 68, 144, 40, 146, 'Q', 12, 144, 12, 124, 'L', 15, 62, 'Q', 10, 48, 14, 34, 'Z'], YEL)
    p.rect(36, 6, 8, 44, 0, '#E8A800', False)
    p.path(['M', 17, 52, 'Q', 40, 44, 63, 52, 'L', 61, 59, 'L', 19, 59, 'Z'], '#8FD3FF')
    p.rect(18, 59, 44, 46, 9, '#3B2A22')
    p.rect(21, 70, 17, 20, 6, '#F28C28'); p.rect(42, 70, 17, 20, 6, '#F28C28')
    p.rect(22, 88, 15, 10, 4, '#B85A1C'); p.rect(43, 88, 15, 10, 4, '#B85A1C')
    p.circ(29.5, 65, 4.5, '', True, 2.5)
    p.rect(16, 100, 48, 6, 3, '#D9DDE3')
    p.lines(['M', 20, 118, 'L', 60, 118], '#E8A800', 3)
    p.rect(9, 136, 62, 8, 3, INK)
    p.ell(23, 15, 5.5, 3.5, '#FFE27A'); p.ell(57, 15, 5.5, 3.5, '#FFE27A')
def new_mini(p):
    # classic mini: boxy green body, white roof with two black stripes (also on the bonnet), chrome bumpers,
    # big round headlights, side mirrors, red tail lights
    G, GD = '#6DBE45', '#4E9A2E'
    p.ell(43, 80, 32, 62, SHADOW)
    p.rect(6, 30, 9, 22, 3, WHEEL); p.rect(65, 30, 9, 22, 3, WHEEL); p.rect(6, 102, 9, 22, 3, WHEEL); p.rect(65, 102, 9, 22, 3, WHEEL)
    p.circ(10, 58, 4, G); p.circ(70, 58, 4, G)
    p.rect(12, 16, 56, 122, 16, G)
    p.rect(33, 18, 5, 30, 0, '#FFFFFF', False); p.rect(42, 18, 5, 30, 0, '#FFFFFF', False)
    p.lines(['M', 16, 46, 'Q', 40, 40, 64, 46], GD, 2.5)
    p.path(['M', 17, 50, 'Q', 40, 44, 63, 50, 'L', 61, 60, 'L', 19, 60, 'Z'], GLASS)
    p.rect(18, 60, 44, 46, 9, '#FFFFFF')
    p.path(['M', 19, 106, 'L', 61, 106, 'L', 59, 116, 'L', 21, 116, 'Z'], GLASS)
    p.rect(16, 126, 7, 6, 2, RED); p.rect(57, 126, 7, 6, 2, RED)
    p.rect(14, 11, 52, 7, 3, '#D9DDE3'); p.rect(14, 136, 52, 7, 3, '#D9DDE3')
    p.circ(23, 25, 6.5, '#FFE27A'); p.circ(57, 25, 6.5, '#FFE27A')

def car(fn, x, y, sc):
    p=P(); fn(p)
    return f'<g transform="translate({x} {y}) scale({sc})">{"".join(p.o)}</g>'
W,H=1500,900
s=f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}"><rect width="{W}" height="{H}" fill="#2B2F38"/>'
s+='<rect x="0" y="0" width="1500" height="70" fill="#111318"/>'
s+='<text x="40" y="47" font-family="sans-serif" font-weight="bold" font-size="30" fill="#FFF6E3">Rượt Đuổi — vẽ lại 2 xe: Mui Trần, Mini Cổ (trái: cũ · phải: mới)</text>'
cols=[('Tia Chớp (giữ)',old_chop,None),('Bán Tải (giữ)',old_pickup,None),('Mui Trần',old_convert,new_convert),('Mini Cổ',old_mini,new_mini)]
x=40
for name,o,n in cols:
    s+=f'<text x="{x}" y="120" font-family="sans-serif" font-weight="bold" font-size="24" fill="#FF9F1C">{name}</text>'
    s+=car(o,x,150,2.6)
    if n:
        s+=f'<text x="{x+40}" y="570" font-family="sans-serif" font-size="18" fill="#C9CBD3">cũ</text>'
        s+=car(n,x+200,150,2.6)
        s+=f'<text x="{x+260}" y="570" font-family="sans-serif" font-weight="bold" font-size="18" fill="#51CF66">mới</text>'
        x+=440
    else: x+=230
# in-game size row
s+='<text x="40" y="640" font-family="sans-serif" font-size="20" fill="#C9CBD3">Cỡ trong game + trên hàng chọn xe:</text>'
for i,f in enumerate([old_chop,old_pickup,new_convert,new_mini]):
    s+=car(f,60+i*120,670,0.85)
    s+=f'<circle cx="{720+i*80}" cy="760" r="34" fill="#111318" stroke="#FFF6E3" stroke-width="3"/>'+car(f,720+i*80-0.32*40,760-0.32*75,0.32)
s+='</svg>'
open('cars.svg','w').write(s)
cairosvg.svg2png(url='cars.svg',write_to='cars.png')
