"""Generate Môtô (game-14, was Leo Núi) catalog art: icon (256, transparent) and cover (3:2, 1350x900).
Same drawings as the approved design canvas https://claude.ai/artifact/Y8SQEPoYjU5c7imEWskNeQ
(boards "Màn chơi", "4 nền", "5 mẫu xe": Cào Cào dirt bike jumping a crest in the "Đèo đá" background, aim fan).
Needs rsvg-convert and Barlow Condensed ExtraBold Italic installed (copy: app/assets/games/game-14/fonts/).
Output: app/assets/resources/catalog/game-14/{icon,cover}.png (+ icon.svg / cover.svg next to this script).
Cover rule (CLAUDE.md): main content inside the centre 2/3 width x 3/4 height (S5 crops a square, M4 crops 2:1).
"""
import math, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../app/assets/resources/catalog/game-14')
os.makedirs(OUT, exist_ok=True)
OL = '#1E2622'


def svg(w, h, b):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{b}</svg>'


def render(name, content, w, h):
    p = os.path.join(HERE, name + '.svg')
    with open(p, 'w', encoding='utf-8') as f:
        f.write(content)
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), p, '-o', os.path.join(OUT, name + '.png')], check=True)


def fan(cx, cy, r, ray, zone=None, lo=-60, hi=60, sw=3):
    def p(t, rr=r): return (cx + rr * math.cos(math.radians(t)), cy + rr * math.sin(math.radians(t)))
    def wedge(a, b, fill, op):
        x1, y1 = p(a); x2, y2 = p(b)
        return f'<path d="M{cx} {cy} L{x1:.1f} {y1:.1f} A{r} {r} 0 0 1 {x2:.1f} {y2:.1f} Z" fill="{fill}" opacity="{op}"/>'
    out = wedge(lo, hi, '#FFFFFF', 0.3) + wedge(lo, lo + 10, '#E5484D', 0.6) + wedge(hi - 10, hi, '#E5484D', 0.6)
    if zone is not None: out += wedge(zone - 8, zone + 8, '#3FA34D', 0.8)
    ex, ey = p(ray, r + 6)
    out += f'<path d="M{cx} {cy} L{ex:.1f} {ey:.1f}" stroke="#FFFFFF" stroke-width="{sw}" stroke-linecap="round"/>'
    out += f'<circle cx="{ex:.1f}" cy="{ey:.1f}" r="{sw + 3}" fill="#FFC23D" stroke="{OL}" stroke-width="{sw * 0.8:.1f}"/>'
    return out

TER="M0 172 C80 162 120 112 180 102 C240 94 262 142 322 152 C362 158 390 142 410 137"
def scene(kind,weather='sun'):
    W,H=410,230
    o=[]
    if kind=='deo':
        sky=('#7CC7EC','#FDE7B0'); far='#8FB0BE'; near='#5C7F8E'; dirt='#B5793D'; grass='#6CBF4A'
    elif kind=='lua':
        sky=('#9ED6F0','#FFF1C9'); far='#A9C98A'; near='#7FA65A'; dirt='#A8563A'; grass='#C9C443'
    elif kind=='che':
        sky=('#BFE6F2','#F4FBF2'); far='#9FD08A'; near='#6FB552'; dirt='#9C6B3E'; grass='#7DBE5A'
    else:
        sky=('#3E5C7A','#E8A87C'); far='#4F6E73'; near='#2F4B3E'; dirt='#6B4E3A'; grass='#4E7A4A'
    if weather=='rain': sky=('#5B6E80','#A9B8C2')
    if weather=='snow': sky=('#B9CDDC','#EEF3F7')
    gid=f'g{kind}{weather}'
    o.append(f'<defs><linearGradient id="{gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{sky[0]}"/><stop offset="1" stop-color="{sky[1]}"/></linearGradient></defs><rect width="{W}" height="{H}" fill="url(#{gid})"/>')
    if kind=='deo':
        o.append(f'<path d="M0 120 L40 80 L70 100 L120 40 L160 85 L210 30 L260 90 L300 60 L350 100 L410 70 L410 200 L0 200 Z" fill="{far}"/>')
        o.append(f'<path d="M-10 170 Q20 70 50 170 Z M40 175 Q80 50 120 175 Z M250 180 Q285 70 320 180 Z M310 180 Q345 90 380 180 Z" fill="{near}"/>')
        if weather=='snow': o.append('<path d="M108 52 L120 40 L132 54 Z M198 42 L210 30 L222 44 Z M290 70 L300 60 L311 72 Z" fill="#FFFFFF"/>')
    elif kind=='lua':
        for i,c in enumerate(['#E8B93A','#D9A22B','#E8B93A','#D9A22B','#E8B93A']):
            y=70+i*16
            o.append(f'<path d="M0 {y+20} Q100 {y} 205 {y+12} T410 {y+4} L410 {y+22} Q300 {y+16} 205 {y+30} T0 {y+38} Z" fill="{c}" stroke="#B9852A" stroke-width="1.5"/>')
        o.append('<path d="M300 92 L330 78 L360 92 Z" fill="#7A4A2A"/><rect x="306" y="92" width="48" height="16" fill="#C08A55"/>')
    elif kind=='che':
        o.append(f'<path d="M0 130 Q90 60 200 110 Q300 60 410 105 L410 200 L0 200 Z" fill="{far}"/>')
        for i in range(5):
            o.append(f'<path d="M0 {140+i*12} Q90 {78+i*12} 200 {124+i*12} Q300 {78+i*12} 410 {120+i*12}" stroke="#5E9F44" stroke-width="3" fill="none"/>')
        o.append('<rect x="0" y="118" width="410" height="22" fill="#FFFFFF" opacity="0.35"/>')
    else:
        for row,(y,c) in enumerate([(130,far),(160,near)]):
            for i in range(-1,14):
                x=i*32+row*16
                o.append(f'<path d="M{x} {y} L{x+16} {y-55-(i*7)%22} L{x+32} {y} Z" fill="{c}"/>')
                if weather=='snow': o.append(f'<path d="M{x+10} {y-36-(i*7)%22} L{x+16} {y-55-(i*7)%22} L{x+22} {y-36-(i*7)%22} Z" fill="#FFFFFF"/>')
        o.append('<rect x="0" y="120" width="410" height="30" fill="#FFFFFF" opacity="0.25"/><circle cx="330" cy="60" r="18" fill="#FFE2B8"/>')
    o.append(f'<path d="{TER} L410 230 L0 230 Z" fill="{dirt}" stroke="{OL}" stroke-width="2.5"/>')
    top='#FFFFFF' if weather=='snow' else grass
    o.append(f'<path d="{TER}" fill="none" stroke="{top}" stroke-width="8" transform="translate(0 3)"/><path d="{TER}" fill="none" stroke="{OL}" stroke-width="2.5"/>')
    if weather=='rain':
        o.append(f'<rect width="{W}" height="{H}" fill="#24323F" opacity="0.18"/>')
        o.append('<g stroke="#FFFFFF" stroke-width="1.6" opacity="0.7" stroke-linecap="round">'+''.join(f'<path d="M{(i*37)%430} {(i*53)%200} l-6 16"/>' for i in range(46))+'</g>')
        o.append('<ellipse cx="300" cy="160" rx="22" ry="4" fill="#BFD3E0" opacity="0.8"/>')
    if weather=='snow':
        o.append('<g fill="#FFFFFF">'+''.join(f'<circle cx="{(i*41)%410}" cy="{(i*67)%200}" r="{1.5+(i%3)}"/>' for i in range(50))+'</g>')
    return ''.join(o)


def rider(helmet,jacket):
    return f'''<path d="M-6 -22 L-2 -8 L6 -6" stroke="#2C3440" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M-8 -22 L-2 -38" stroke="{jacket}" stroke-width="11" stroke-linecap="round"/>
<path d="M-2 -34 L12 -30 L18 -30" stroke="{jacket}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="0" cy="-47" r="10" fill="{helmet}" stroke="{OL}" stroke-width="3"/>
<path d="M3 -50 L11 -49 L10 -43 L3 -44 Z" fill="#9AD8F0" stroke="{OL}" stroke-width="2"/>'''
def wheel(x,r=12,rim='#C9CED1',disc=False):
    inner=f'<circle cx="{x}" cy="0" r="{r-4}" fill="{rim}"/>' if disc else f'<circle cx="{x}" cy="0" r="4.5" fill="{rim}"/><path d="M{x-r+4} 0 H{x+r-4} M{x} {-r+4} V{r-4}" stroke="{rim}" stroke-width="1.2"/>'
    return f'<circle cx="{x}" cy="0" r="{r}" fill="#2B2B2B" stroke="{OL}" stroke-width="3"/>'+inner
def bike2(kind):
    s=f'stroke="{OL}" stroke-width="3" stroke-linejoin="round"'
    if kind=='cao':
        b=wheel(-28)+wheel(28)+f'<path d="M28 0 L18 -26" stroke="{OL}" stroke-width="5" stroke-linecap="round"/><path d="M-30 -16 L-12 -20 L6 -24 L20 -22 L16 -12 L-2 -10 L-22 -10 Z" fill="#F28C28" {s}/><path d="M18 -18 L36 -16 L32 -12 Z" fill="#F28C28" {s}/><path d="M14 -30 L24 -28" stroke="{OL}" stroke-width="4" stroke-linecap="round"/>'+rider('#E5484D','#2F6FB5')
    elif kind=='phuot':
        b=wheel(-30,13)+wheel(30,13)+f'<path d="M30 0 L20 -28" stroke="{OL}" stroke-width="5" stroke-linecap="round"/><rect x="-40" y="-30" width="20" height="18" rx="3" fill="#B8C0C4" {s}/><path d="M-22 -14 L-14 -22 L10 -28 L22 -26 L18 -12 L-16 -10 Z" fill="#4E6B3A" {s}/><path d="M16 -30 L22 -44 L28 -42 L24 -28 Z" fill="#BFE3F2" {s}/><path d="M22 -22 L38 -22 L34 -16 Z" fill="#4E6B3A" {s}/>'+rider('#FFC23D','#3A3F45')
    elif kind=='codien':
        b=wheel(-28,12,'#E9E2CF')+wheel(28,12,'#E9E2CF')+f'<path d="M28 0 L20 -24" stroke="{OL}" stroke-width="4" stroke-linecap="round"/><path d="M-28 0 L-8 -12 L14 -12" stroke="{OL}" stroke-width="3" fill="none"/><path d="M-34 -18 L-10 -18 L-10 -14 L-34 -14 Z" fill="#3A2A22" {s}/><path d="M-10 -14 Q0 -30 18 -22 L14 -14 Z" fill="#B3261E" {s}/><path d="M-4 -20 Q4 -26 14 -21" stroke="#F3E6C8" stroke-width="3" fill="none"/><circle cx="25" cy="-22" r="6" fill="#FFF3C4" {s}/>'+rider('#F3E6C8','#6B3F2A')
    elif kind=='tho':
        b=wheel(-26,11)+wheel(26,11)+f'<path d="M26 0 L18 -26" stroke="{OL}" stroke-width="4" stroke-linecap="round"/><path d="M-26 0 L-14 -14 L-4 -10 L14 -24 L20 -20 L6 -6 Z" fill="#2F8FD0" {s}/><rect x="-46" y="-34" width="26" height="22" rx="5" fill="#D9C08A" {s}/><path d="M-42 -26 H-24 M-40 -20 H-26" stroke="#A88A50" stroke-width="2"/><path d="M-22 -14 H-10" stroke="{OL}" stroke-width="3"/><rect x="18" y="-24" width="14" height="10" fill="#C08A55" {s}/>'+rider('#51CF66','#C8553D')
    else:
        b=wheel(-28,12,'#3FD0C9',True)+wheel(28,12,'#3FD0C9',True)+f'<path d="M28 0 L19 -26" stroke="{OL}" stroke-width="5" stroke-linecap="round"/><path d="M-32 -14 L-8 -26 L16 -26 L24 -18 L10 -8 L-20 -8 Z" fill="#F4F6F7" {s}/><path d="M-26 -14 L14 -20" stroke="#3FD0C9" stroke-width="3" stroke-linecap="round"/><path d="M20 -24 L30 -22" stroke="#3FD0C9" stroke-width="4" stroke-linecap="round"/>'+rider('#1E2622','#7B5CFF')
    return b

# ---------------- icon 256: sky disc, crest, dirt bike in the air with the aim fan
icon = svg(256, 256,
    '<defs><clipPath id="c"><circle cx="128" cy="128" r="116"/></clipPath></defs>'
    f'<circle cx="128" cy="128" r="122" fill="{OL}"/>'
    '<g clip-path="url(#c)">'
    '<rect width="256" height="256" fill="#7CC7EC"/><circle cx="196" cy="70" r="22" fill="#FFF3C4"/>'
    '<path d="M-10 200 Q30 80 70 200 Z M170 210 Q210 100 250 210 Z" fill="#5C7F8E"/>'
    f'<path d="M0 205 C40 200 70 160 110 152 L120 154 C150 175 180 205 256 232 L256 256 L0 256 Z" fill="#B5793D" stroke="{OL}" stroke-width="5"/>'
    '<path d="M0 205 C40 200 70 160 110 152 L120 154 C150 175 180 205 256 232" fill="none" stroke="#6CBF4A" stroke-width="10" transform="translate(0 5)"/>'
    f'<path d="M0 205 C40 200 70 160 110 152 L120 154 C150 175 180 205 256 232" fill="none" stroke="{OL}" stroke-width="5"/>'
    + fan(118, 92, 112, 22, 28, sw=5) +
    f'<g transform="translate(118 112) rotate(14) scale(1.45)">{bike2("cao")}</g>'
    '</g>')
render('icon', icon, 256, 256)

# ---------------- cover 1350x900: "Đèo đá" scene, bike jumping a crest with fan, MÔTÔ title
cover = svg(1350, 900,
    f'<g transform="scale(3.293 3.913)">{scene("deo")}</g>'
    + fan(690, 300, 330, 24, 30, sw=9) +
    f'<g transform="translate(690 330) rotate(14) scale(3.2)">{bike2("cao")}</g>'
    '<path d="M500 330 L455 325 M515 360 L460 362 M525 390 L480 395" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round" opacity="0.8"/>'
    f'<text x="675" y="800" text-anchor="middle" font-family="Barlow Condensed" font-style="italic" font-weight="800" font-size="230" '
    f'fill="#FFC23D" stroke="{OL}" stroke-width="14" paint-order="stroke" stroke-linejoin="round"> MÔTÔ </text>')
render('cover', cover, 1350, 900)
print('ok', OUT)
