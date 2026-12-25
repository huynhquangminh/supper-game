"""Synthesize Đẩy Thùng (game-18) sound effects (original). 22.05 kHz mono 16-bit WAV.
push    : wood scraping one tile over stone
blocked : dull knock (the thing cannot move)
light   : match + fuse hiss (walking into a room)
tick    : short wood-block tick (last 5 seconds)
boom    : deep explosion with rumble
gate    : iron bars dropping
score   : three rising bright notes (through the door, character unlocked)
undo    : quick backward swish
button  : short click
key     : sparkling run (the key is picked up)
stuck   : sad sliding "wah-wah" (no way out left)
lose    : falling notes after the explosion
music   : background loop, 8 bars at 104 bpm (18.5 s) in E minor: sneaking plucked bass, marimba, tick-tock like a fuse, far pickaxe; seamless
Usage: python3 sfx.py [app_dir]
"""
import math, os, random, struct, sys, wave

SR = 22050
APP = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app')
OUT = os.path.join(APP, 'assets/games/game-18/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(18)


def write(name, s, level=0.7):
    g = level / max(1e-6, max(abs(v) for v in s))
    n = len(s); f = int(0.004 * SR)          # tiny fade out: no click at the end
    s = [v * min(1, (n - i) / f) for i, v in enumerate(s)]
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, v * g)) * 32767)) for v in s))


def silence(sec):
    return [0.0] * int(sec * SR)


def mix(*parts):
    return [sum(p[i] for p in parts if i < len(p)) for i in range(max(map(len, parts)))]


def gain(s, k):
    return [v * k for v in s]


def noise(dur):
    return [random.uniform(-1, 1) for _ in range(int(dur * SR))]


def low(s, k):
    o, y = [], 0.0
    for v in s:
        y += k * (v - y); o.append(y)
    return o


def high(s, k):
    return [a - b for a, b in zip(s, low(s, k))]


def env(s, attack, power):
    n = len(s); a = max(1, int(attack * SR))
    return [v * min(1, i / a) * (1 - i / n) ** power for i, v in enumerate(s)]


def thud(f0, f1, dur, click=0.3, power=3):
    n = int(dur * SR); o = []; ph = 0.0; ns = low(noise(dur), 0.3)
    for i in range(n):
        t = i / n
        ph += 2 * math.pi * (f0 + (f1 - f0) * t ** 0.6) / SR
        o.append(math.sin(ph) * (1 - t) ** power + ns[i] * click * max(0, 1 - i / (0.012 * SR)) * 3)
    return o


def tone(f, dur, decay=3.0, harm=(1, 0.3, 0.12)):
    n = int(dur * SR)
    return [sum(a * math.sin(2 * math.pi * f * (h + 1) * i / SR) for h, a in enumerate(harm)) * (1 - i / n) ** decay * min(1, i / (0.004 * SR)) for i in range(n)]


# push: grainy scrape + soft body
sc = low(high(noise(0.15), 0.08), 0.35)
sc = [v * (0.55 + 0.45 * math.sin(2 * math.pi * 46 * i / SR)) * math.sin(math.pi * i / len(sc)) ** 0.7 for i, v in enumerate(sc)]
write('push', mix(sc, gain(thud(130, 80, 0.1, 0.2), 0.25)), 0.5)
write('blocked', mix(thud(190, 120, 0.09, 0.5), silence(0.05) + gain(thud(160, 110, 0.07, 0.3), 0.5)), 0.55)
hiss = high(noise(0.5), 0.35)
write('light', mix(env(high(noise(0.12), 0.2), 0.004, 2), silence(0.07) + gain([v * (0.6 + 0.4 * random.random()) for v in env(hiss, 0.03, 1.4)], 0.55)), 0.4)
write('tick', tone(1050, 0.06, 5, (1, 0.5, 0.2)), 0.5)
rum = low(low(noise(1.1), 0.06), 0.12)
write('boom', mix(thud(95, 28, 0.7, 0.9, 1.8), gain(env(rum, 0.003, 2.2), 9), gain(env(low(noise(0.35), 0.5), 0.001, 3), 0.8)), 0.92)
clang = mix(*[gain(tone(f, 0.22, 4, (1,)), a) for f, a in ((830, 0.5), (1370, 0.35), (2110, 0.2))])
write('gate', mix(thud(150, 60, 0.14, 0.6), silence(0.01) + gain(clang, 0.6)), 0.55)
write('score', mix(tone(659.25, 0.12, 2), silence(0.08) + tone(880, 0.12, 2), silence(0.16) + tone(1318.5, 0.3, 2.4)), 0.5)
n = int(0.2 * SR); y = 0.0; sw = []
for i in range(n):
    t = i / n; y += (0.5 - 0.42 * t) * (random.uniform(-1, 1) - y); sw.append(y * t ** 1.5 * (1 if t < 0.92 else (1 - t) / 0.08))
write('undo', mix(sw, silence(0.12) + gain(tone(520, 0.1, 3), 0.25)), 0.45)
write('key', mix(*[silence(0.055 * i) + tone(f, 0.22, 3, (1, 0.25)) for i, f in enumerate((987.77, 1318.5, 1567.98, 1975.5))]), 0.45)
wah = []
for f0, f1, d in ((330, 311, 0.24), (294, 277, 0.24), (262, 196, 0.6)):
    ph = 0.0; n = int(d * SR)
    for i in range(n):
        t = i / n
        ph += 2 * math.pi * (f0 + (f1 - f0) * t) * (1 + 0.012 * math.sin(2 * math.pi * 6 * i / SR)) / SR
        wah.append(sum(math.sin(ph * h) / h for h in range(1, 6)) * math.sin(math.pi * min(1, t * 1.02)) ** 0.5)
write('stuck', low(wah, 0.25), 0.5)
write('button', thud(900, 600, 0.03, 0.2), 0.5)
write('lose', mix(silence(0.45) + tone(392, 0.2, 1.5), silence(0.63) + tone(329.63, 0.2, 1.5), silence(0.81) + tone(261.63, 0.5, 2)), 0.45)


# ---------------------------------------------------------------- music (original)
def music():
    beat = 60 / 104
    total = int(round(beat * 32 * SR))
    buf = [0.0] * total

    def put(t, s, k):
        i0 = int(t * SR)
        for i, v in enumerate(s):
            buf[(i0 + i) % total] += v * k          # tails wrap around: no gap at the loop point

    def pluck(f, dur, dark=0.35):
        n = max(2, int(SR / f)); ring = low([random.uniform(-1, 1) for _ in range(n)], dark); o = []
        for i in range(int(dur * SR)):
            a, b = ring[i % n], ring[(i + 1) % n]
            ring[i % n] = (a + b) * 0.4985; o.append(a)
        m = len(o)
        return [v * min(1, i / 40) * min(1, (m - i) / 800) for i, v in enumerate(o)]

    def marimba(f, dur=0.45):
        n = int(dur * SR)
        return [(math.sin(2 * math.pi * f * i / SR) + 0.35 * math.sin(2 * math.pi * f * 3.93 * i / SR) * math.exp(-i / (0.03 * SR))) * math.exp(-i / (0.13 * SR)) * min(1, i / 30) for i in range(n)]

    def pad(fs, dur):
        n = int(dur * SR)
        return [sum(math.sin(2 * math.pi * f * (1 + 0.0015 * math.sin(2 * math.pi * 0.31 * i / SR)) * i / SR) + 0.3 * math.sin(4 * math.pi * f * i / SR) for f in fs) * math.sin(math.pi * i / n) ** 0.8 for i in range(n)]

    hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    # root, chord (MIDI)
    bars = [(40, (52, 55, 59)), (40, (52, 55, 59)), (36, (52, 55, 60)), (38, (50, 54, 57)), (40, (52, 55, 59)), (43, (50, 55, 59)), (45, (52, 57, 60)), (47, (51, 54, 59))]
    lead = {0: [(0, 71), (1.5, 67), (2, 69), (3.5, 67)], 1: [(0.5, 64), (2, 66), (2.5, 67)], 2: [(0, 72), (1.5, 67), (2, 71), (3.5, 69)], 3: [(0.5, 66), (2, 69), (3, 66)],
            4: [(0, 71), (0.5, 76), (1.5, 74), (2, 71), (3.5, 69)], 5: [(0.5, 67), (1.5, 71), (2.5, 74)], 6: [(0, 72), (1, 71), (1.5, 69), (2.5, 64)], 7: [(0, 66), (1, 69), (2, 71), (3, 63)]}
    for b, (root, ch) in enumerate(bars):
        t0 = b * 4 * beat
        for q, d, k in ((0, 0, 1), (1.5, 12, 0.7), (2, 0, 0.85), (3, 7, 0.7), (3.5, 12, 0.6)):
            put(t0 + q * beat, pluck(hz(root + d), 0.55), 0.95 * k)
        for i, n in enumerate((0, 1, 2, 1)):
            put(t0 + (i + 0.5) * beat, marimba(hz(ch[n] + 12), 0.35), 0.13)
        for q, m in lead[b]:
            put(t0 + q * beat, marimba(hz(m)), 0.27)
        put(t0, pad([hz(m) for m in ch], 4 * beat), 0.035)
        for i in range(8):          # tick-tock
            put(t0 + i * 0.5 * beat, tone(1250 if i % 2 == 0 else 940, 0.04, 6, (1, 0.4)), 0.075 if i % 2 == 0 else 0.05)
        for i in (0, 2):
            put(t0 + i * beat, thud(85, 45, 0.16, 0.15), 0.3)
        if b % 2 == 1:              # far pickaxe
            for q in (3, 3.5):
                put(t0 + q * beat, mix(tone(2350, 0.18, 5, (1, 0, 0.4)), tone(3120, 0.12, 6, (0.5,))), 0.045)
    return buf


def write_loop(name, s, level):
    g = level / max(abs(v) for v in s)
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b''.join(struct.pack('<h', int(v * g * 32767)) for v in s))


write_loop('music', music(), 0.6)
print('ok', OUT)
