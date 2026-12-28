"""Synthesize Nối số (game-21) sounds and music (original). 22.05 kHz mono 16-bit WAV.
lid      : a cover flies off a cell (start of a floor)     roll : one flick of the spinning number     stop : the number locks in
note01-15: the line enters a cell; rises to the top note exactly on the last cell (index = round(k / (n - 1) * 14) + 1)
tex_tile / tex_key / tex_ice / tex_chess : surface sound played together with the note, one per floor type
undo     : line pulled back      wrong : wrong number / blocked cell      clear : floor finished
praise1  : fast                  praise2 : very fast                       tick : last 10 seconds
lose     : time is up            button : click
music    : background loop, 16 bars at 104 bpm (36.9 s), G major: marimba, soft bass, shaker; seamless
Usage: python3 sfx.py [app_dir]
"""
import math, os, random, struct, sys, wave

SR = 22050
APP = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app')
OUT = os.path.join(APP, 'assets/games/game-21/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(21)
TAU = 2 * math.pi
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def save(name, s, level, fade=0.004):
    g = level / max(1e-6, max(abs(v) for v in s)); n = len(s); f = int(fade * SR)
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, v * g * (min(1, (n - i) / f) if f else 1))) * 32767)) for i, v in enumerate(s)))


def silence(d): return [0.0] * int(d * SR)
def mix(*p): return [sum(q[i] for q in p if i < len(q)) for i in range(max(map(len, p)))]
def gain(s, k): return [v * k for v in s]
def noise(d): return [random.uniform(-1, 1) for _ in range(int(d * SR))]
def decay(s, t): return [v * math.exp(-i / (t * SR)) for i, v in enumerate(s)]


def low(s, k):
    o, y = [], 0.0
    for v in s:
        y += k * (v - y); o.append(y)
    return o


def high(s, k): return [a - b for a, b in zip(s, low(s, k))]


def tone(f, d, t=0.1, harm=((1, 1),), f1=None):
    """Sine partials (ratio, amount) with exponential decay t; optional glide to f1."""
    n = int(d * SR); o = []; ph = 0.0
    for i in range(n):
        ph += TAU * (f + ((f1 or f) - f) * i / n) / SR
        o.append(sum(a * math.sin(ph * r) for r, a in harm) * math.exp(-i / (t * SR)) * min(1, i / 40) * min(1, (n - i) / 300))
    return o


def marimba(m, d=0.5, t=0.16):
    return mix(tone(hz(m), d, t), gain(tone(hz(m) * 3.93, d * .4, t * .25), .32), gain(tone(hz(m) * 9.2, .05, .008), .15))


SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91, 96]
for i, m in enumerate(SCALE): save(f'note{i + 1:02d}', marimba(m, .45, .15), .46)
save('tex_tile', mix(decay(high(noise(.07), .35), .006), gain(tone(1750, .07, .014, ((1, 1), (2.3, .5))), .6)), .34)
save('tex_key', mix(decay(high(noise(.05), .25), .003), gain(tone(410, .05, .012), .7), silence(.02) + gain(decay(high(noise(.02), .3), .002), .5)), .36)
save('tex_ice', mix(tone(2900, .16, .035, ((1, 1), (1.52, .5), (2.4, .3))), gain(decay(high(noise(.1), .5), .018), .35)), .24)
save('tex_chess', mix(tone(290, .09, .018, ((1, 1), (2.7, .5))), gain(decay(low(noise(.05), .4), .005), 1)), .42)
save('lid', mix(tone(330, .11, .04, ((1, 1), (2, .25)), 720), gain(decay(low(noise(.08), .35), .015), .5)), .34)
save('roll', mix(tone(1200, .025, .006), gain(decay(high(noise(.02), .3), .003), .5)), .26)
save('stop', mix(marimba(79, .4, .12), silence(.05) + marimba(84, .45, .14), gain(tone(150, .1, .03), .6)), .5)
save('undo', tone(560, .1, .05, ((1, 1), (2, .2)), 350), .3)
save('wrong', mix(tone(196, .26, .1, ((1, 1), (2, .5), (3, .3)), 160), silence(.09) + tone(147, .24, .1, ((1, 1), (2, .5), (3, .3)), 120)), .5)
save('clear', mix(*[silence(.075 * i) + marimba(m, .6, .2) for i, m in enumerate((67, 71, 74, 79))], silence(.3) + marimba(83, .7, .25)), .55)
clap = lambda: decay(low(high(noise(.09), .2), .6), .018)
save('praise1', mix(*[silence(.08 * i) + marimba(m, .7, .24) for i, m in enumerate((72, 76, 79, 84))], *[silence(t) + gain(clap(), .55) for t in (.34, .5, .66)]), .56)
save('praise2', mix(*[silence(.06 * i) + marimba(m, .8, .28) for i, m in enumerate((72, 76, 79, 84, 88, 91))], *[silence(.42) + marimba(m, .9, .34) for m in (84, 88, 91, 96)],
                    *[silence(.4 + random.random() * .75) + gain(clap(), .3 + random.random() * .3) for _ in range(16)]), .6)
save('tick', tone(1050, .06, .015, ((1, 1), (2, .4))), .46)
save('lose', mix(*[silence(.19 * i) + marimba(m, .8, .26) for i, m in enumerate((76, 72, 69, 64))], silence(.57) + gain(tone(hz(45), .8, .3), .8)), .52)
save('button', mix(tone(520, .06, .018, ((1, 1), (2, .3))), gain(decay(high(noise(.03), .3), .003), .4)), .4)


def music():
    beat = 60 / 104; total = int(round(beat * 64 * SR)); buf = [0.0] * total
    def put(t, s, k):
        i0 = int(t * SR)
        for i, v in enumerate(s): buf[(i0 + i) % total] += v * k      # tails wrap: no gap at the loop point
    memo = {}
    def m_(m, d, t):
        if (m, d) not in memo: memo[m, d] = marimba(m, d, t)
        return memo[m, d]
    chords = [(43, (59, 62, 67)), (40, (59, 64, 67)), (36, (60, 64, 67)), (38, (60, 62, 66)), (43, (59, 62, 67)), (47, (59, 62, 66)), (36, (60, 64, 69)), (38, (60, 66, 69)),
              (40, (59, 64, 67)), (36, (60, 64, 67)), (43, (59, 62, 67)), (38, (57, 62, 66)), (40, (59, 64, 71)), (36, (60, 64, 72)), (45, (57, 60, 64)), (38, (60, 62, 66))]
    tune = [[(0, 79), (1.5, 83), (2.5, 81)], [(0, 79), (1, 76), (2.5, 74)], [(.5, 72), (1.5, 76), (2.5, 79)], [(0, 78), (1.5, 74)], [(0, 79), (1.5, 83), (2.5, 86)], [(0, 83), (1, 78), (2.5, 74)], [(.5, 76), (1.5, 81), (2.5, 79)], [(0, 78), (1, 81), (2, 74)],
            [(.5, 83), (1.5, 79), (3, 76)], [(.5, 84), (1.5, 79), (3, 76)], [(.5, 83), (1.5, 86), (3, 79)], [(0, 81), (2, 78)], [(.5, 83), (1, 88), (2.5, 86)], [(0, 84), (1.5, 79), (3, 76)], [(.5, 81), (1.5, 84), (2.5, 76)], [(0, 78), (1, 74), (2, 81), (3, 78)]]
    sh = decay(high(noise(.05), .55), .012)
    for b, (root, ch) in enumerate(chords):
        t0 = b * 4 * beat
        for q, d in ((0, 0), (1.5, 0), (2.5, 7), (3.5, 12 if b % 2 else 7)):
            put(t0 + q * beat, tone(hz(root + d), .55, .24, ((1, 1), (2, .25))), .30)
        for i, q in enumerate((0, .5, 1, 1.5, 2, 2.5, 3, 3.5)):
            put(t0 + q * beat, m_(ch[(0, 2, 1, 2, 0, 1, 2, 1)[i]], .4, .12), .10)
        for q, m in tune[b]: put(t0 + q * beat, m_(m, .9, .3), .24)
        for i in range(8): put(t0 + i * .5 * beat, sh, .07 if i % 2 else .035)
    return buf


save('music', music(), .55, 0)
