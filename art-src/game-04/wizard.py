"""Tí Phù Thủy (approved 2026-11-23): original apprentice wizard for game-04, 24x22 pixel art.
Long mint scarf that flutters: the tail is generated as a wave and outlined automatically.
Frames: wiz_idle, wiz_run1, wiz_run2 (opposite wave phase -> flapping), wiz_fall (scarf streams upward), wiz_hurt."""
import math
from sprites import SPRITES, K

PAL = {'K': K, 'H': '#5B3AB0', 'h': '#3E2780', 'G': '#FFC93C', 'S': '#F2B98A', 'E': '#2B2233',
       'T': '#F28C38', 't': '#C66A1E', 'B': '#6B3F1F', 'P': '#6E6A86', 'b': '#3B2A20', 'C': '#3FD0A8', 'c': '#1F9C7E',
       'W': '#FFFFFF'}
W = 24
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
    ".....KSSSSSSK.....",
    "....KCCCCCCCK.....",     # scarf wrapped round the neck
    "....KcCCCCCCK.....",
]
LEGS = {
    'idle': ["....KTTTTTTTSK....", "....KTTBBBTTSK....", "....KTTTTTTTK.....",
             ".....KPPKPPK......", ".....KPPKPPK......", ".....KbbKbbbK.....", "....KbbbKbbbK....."],
    'run1': ["....KTTTTTTTSK....", ".....KTBBBTTSK....", ".....KTTTTTTK.....",
             "....KPPK.KPPK.....", "...KPPK...KPPK....", "..KbbbK...KbbbK...", "..KKKK.....KKKK..."],
    'run2': ["....KTTTTTTTSK....", ".....KTBBBTTSK....", ".....KTTTTTTK.....",
             "......KPPKPPK.....", "......KPPKPPK.....", ".....KbbbKbbK.....", ".....KKKKKKKK....."],
    'fall': [".KSKTTTTTTTKSK....", "...KTTBBBTTK......", "...KTTTTTTTK......",
             "....KPPKPPK.......", "....KPPKPPK.......", "...KbbK.KbbK......", "...KKK...KKK......"],
}


def base(legs):
    rows = ['......' + r for r in HEAD + LEGS[legs]]
    return [list(r) for r in rows]


def put(g, x, y, ch):
    if 0 <= y < len(g) and 0 <= x < W and g[y][x] == '.':
        g[y][x] = ch


def outline(g, cells):
    for x, y in cells:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            put(g, x + dx, y + dy, 'K')


def frame(legs, tail):
    g = base(legs)
    cells = []
    for x, y, ch in tail:
        if 0 <= y < len(g) and 0 <= x < W and g[y][x] in '.K':
            g[y][x] = ch
            cells.append((x, y))
    outline(g, cells)
    return [''.join(r) for r in g]


def stream(phase, amp=1.3, length=11, y0=13):
    """Horizontal tail flying to the left of the neck (x = 9 .. 9-length), sine wave, 2 px thick (light over dark)."""
    out = []
    for i in range(length):
        x = 9 - i
        a = amp * min(1.0, i / 3.0)                      # stays tight near the neck, flaps more at the end
        y = y0 + round(a * math.sin(i * 0.5 + phase))
        out += [(x, y, 'C'), (x, y + 1, 'c')]
    # frayed tip
    x = 9 - length
    yt = y0 + round(amp * math.sin(length * 0.5 + phase))
    out += [(x, yt, 'C')]
    return out


def hang():
    """Idle: the long tail hangs down behind the back with a soft S-curve."""
    xs = [9, 9, 8, 8, 7, 7, 6, 6, 7]
    out = []
    for k, x in enumerate(xs):
        y = 14 + k
        out += [(x, y, 'C'), (x - 1, y, 'c')]
    return out


def rise():
    """Falling: the tail streams up and back."""
    out = []
    for k in range(10):
        x = 9 - k // 2 - (k % 3 == 2)
        y = 13 - k
        out += [(x, y, 'C'), (x + 1, y, 'c')] if y > 9 else [(x, y, 'C'), (x - 1, y, 'c')]
    return out


FR = {
    'wiz_idle': frame('idle', hang()),
    'wiz_run1': frame('run1', stream(0.0)),
    'wiz_run2': frame('run2', stream(math.pi)),
    'wiz_fall': frame('fall', rise()),
}
for k, rows in FR.items():
    SPRITES[k] = dict(pal=PAL, rows=rows)
_h = dict(PAL)
_h.update({'S': '#FFB3B3', 'T': '#FF7A7A', 't': '#D64545', 'H': '#B5524A', 'h': '#8E3A34', 'C': '#FFB0B0', 'c': '#D97070', 'P': '#B98A9A'})
SPRITES['wiz_hurt'] = dict(pal=_h, rows=FR['wiz_idle'])

for k in list(FR) + ['wiz_hurt']:
    for r in SPRITES[k]['rows']:
        assert len(r) == W, (k, r)
