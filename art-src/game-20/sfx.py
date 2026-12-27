"""Synthesize Dò Mìn (game-20) sounds and music (original). 22.05 kHz mono 16-bit WAV.
key1-3  : mechanical key clicks (opening keys)      flag / unflag : flag set / taken off
virus   : glitchy zap going down                    shield : ESC catches a virus
scan    : F5 sweep up                               tea : ice cubes in a glass
gift    : special key found                         clear : little start-up jingle (machine clean)
next    : dial-up style chirps, own notes           combo : short bright blip
tick    : last 10 seconds                           off : monitor switched off
button  : click                                     lose : falling notes on the result screen
boom / boomlet : the bomb that was hit / each of the others
music   : background loop, 16 bars at 112 bpm (34.3 s), D minor: soft electric piano, round bass, square lead, key clicks as hi-hat; seamless
Usage: python3 sfx.py [app_dir]
"""
import math, os, random, struct, sys, wave

SR = 22050
APP = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app')
OUT = os.path.join(APP, 'assets/games/game-20/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(20)
TAU = 2 * math.pi


def save(name, s, level, fade=0.004):
    g = level / max(1e-6, max(abs(v) for v in s))
    n = len(s); f = int(fade * SR)
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, v * g * (min(1, (n - i) / f) if f else 1))) * 32767)) for i, v in enumerate(s)))


def silence(sec): return [0.0] * int(sec * SR)
def mix(*p): return [sum(q[i] for q in p if i < len(q)) for i in range(max(map(len, p)))]
def gain(s, k): return [v * k for v in s]
def noise(d): return [random.uniform(-1, 1) for _ in range(int(d * SR))]


def low(s, k):
    o, y = [], 0.0
    for v in s:
        y += k * (v - y); o.append(y)
    return o


def high(s, k): return [a - b for a, b in zip(s, low(s, k))]


def tone(f, d, decay=3.0, harm=(1, 0.3, 0.12), f1=None):
    n = int(d * SR); o = []; ph = 0.0
    for i in range(n):
        t = i / n; ph += TAU * (f + ((f1 or f) - f) * t) / SR
        o.append(sum(a * math.sin(ph * (h + 1)) for h, a in enumerate(harm)) * (1 - t) ** decay * min(1, i / (0.003 * SR)))
    return o


SQ = (1, 0, 0.33, 0, 0.2, 0, 0.12)


def click(f, d=0.035, body=0.5):
    n = [v * math.exp(-i / (0.0025 * SR)) for i, v in enumerate(high(noise(d), 0.25))]
    return mix(n, gain(tone(f, d, 4, (1, 0.4)), body), silence(0.016) + gain([v * math.exp(-i / (0.002 * SR)) for i, v in enumerate(high(noise(0.014), 0.3))], 0.45))


save('key1', click(420), 0.5); save('key2', click(370), 0.5); save('key3', click(480), 0.5)
save('button', click(300, 0.045, 0.8), 0.5)
save('flag', mix(tone(560, 0.05, 2), silence(0.045) + tone(840, 0.09, 2.5)), 0.42)
save('unflag', tone(520, 0.08, 2, f1=360), 0.36)
z = []; ph = 0.0
for i in range(int(0.62 * SR)):
    t = i / (0.62 * SR); f = 620 * (1 - t) ** 1.6 + 60 + 90 * (1 if int(t * 34) % 2 else 0); ph += f / SR
    z.append((1 if ph % 1 < 0.5 else -1) * (1 - t) ** 1.2 * (0.35 if int(t * 21) % 5 == 4 else 1))
save('virus', mix(low(z, 0.4), gain([v * (1 - i / (0.3 * SR)) ** 3 for i, v in enumerate(low(noise(0.3), 0.4))], 0.9)), 0.72)
save('shield', mix(tone(300, 0.1, 1.5, SQ), silence(0.07) + tone(600, 0.12, 2, SQ), silence(0.14) + tone(1200, 0.28, 2.5, (1, 0.2))), 0.5)
save('scan', mix(tone(400, 0.3, 1.2, (1, 0.15), 1600), silence(0.24) + tone(1600, 0.2, 3, (1, 0.1))), 0.42)
save('tea', mix(*[silence(t) + gain(tone(f, 0.22, 4.5, (1, 0, 0.35, 0, 0.18)), a) for t, f, a in ((0, 2093, 1), (0.07, 2637, 0.7), (0.16, 1976, 0.8), (0.27, 2489, 0.45))]), 0.42)
save('gift', mix(*[silence(0.06 * i) + tone(f, 0.2, 2.5, (1, 0.3, 0.15)) for i, f in enumerate((587.33, 880, 1174.66))]), 0.46)
save('clear', mix(*[silence(t) + tone(f, d, 2, (1, 0.35, 0.18)) for t, f, d in ((0, 440, 0.3), (0.12, 587.33, 0.3), (0.24, 698.46, 0.3), (0.38, 880, 0.75), (0.38, 1174.66, 0.75), (0.38, 587.33, 0.75))]), 0.55)
save('next', mix(*[silence(0.055 * i) + tone(f, 0.06, 0.8, (1, 0.2)) for i, f in enumerate((740, 988, 622, 1175, 831, 1319))], silence(0.33) + gain([v * math.sin(math.pi * i / (0.14 * SR)) for i, v in enumerate(low(high(noise(0.14), 0.1), 0.4))], 0.35)), 0.3)
save('combo', tone(1318.5, 0.11, 2.4, (1, 0.25)), 0.38)
save('tick', tone(980, 0.06, 5, (1, 0.5, 0.2)), 0.5)
save('off', mix(tone(1900, 0.34, 1.4, (1, 0.1), 90), gain([v * math.exp(-i / (0.02 * SR)) for i, v in enumerate(low(noise(0.2), 0.5))], 1.2), silence(0.05) + tone(70, 0.4, 2)), 0.6)
save('lose', mix(*[silence(0.17 * i) + tone(f, 0.22 if i < 3 else 0.6, 1.6, SQ[:3]) for i, f in enumerate((587.33, 523.25, 440, 293.66))]), 0.42)


# ---------------------------------------------------------------- music (original)
def music():
    beat = 60 / 112
    total = int(round(beat * 64 * SR)); buf = [0.0] * total
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)

    def put(t, s, k):
        i0 = int(t * SR)
        for i, v in enumerate(s):
            buf[(i0 + i) % total] += v * k      # tails wrap around: no gap at the loop point

    memo = {}

    def once(key, make):
        if key not in memo: memo[key] = make()
        return memo[key]

    def ep(m, d):
        f = hz(m); n = int(d * SR)
        return [math.sin(TAU * f * i / SR + 1.1 * math.exp(-i / (0.25 * SR)) * math.sin(TAU * f * 2 * i / SR)) * math.exp(-i / (0.55 * SR)) * min(1, i / 60) * min(1, (n - i) / 900) for i in range(n)]

    def bass(m, d):
        f = hz(m); n = int(d * SR)
        return [(math.sin(TAU * f * i / SR) + 0.3 * math.sin(TAU * 2 * f * i / SR) + 0.1 * math.sin(TAU * 3 * f * i / SR)) * math.exp(-i / (0.3 * SR)) * min(1, i / 50) * min(1, (n - i) / 600) for i in range(n)]

    def lead(m, d):
        f = hz(m); n = int(d * SR)
        s = [sum(math.sin(TAU * f * h * (1 + 0.0025 * math.sin(TAU * 5.2 * i / SR)) * i / SR) / h for h in (1, 3, 5)) * math.exp(-i / (0.42 * SR)) * min(1, i / 90) * min(1, (n - i) / 700) for i in range(n)]
        return low(s, 0.45)

    kick = tone(120, 0.17, 2.5, (1,), 42)
    hat = gain(click(900, 0.03, 0.15), 1)
    snare = [v * math.exp(-i / (0.045 * SR)) for i, v in enumerate(low(high(noise(0.16), 0.15), 0.6))]
    A = [(38, (57, 60, 65)), (43, (59, 62, 65)), (36, (55, 59, 64)), (45, (55, 60, 64)), (38, (57, 60, 65)), (34, (58, 62, 65)), (43, (58, 62, 67)), (45, (57, 61, 64))]
    B = [(34, (58, 62, 65)), (36, (55, 60, 64)), (45, (57, 60, 64)), (38, (57, 62, 65)), (34, (58, 62, 65)), (36, (58, 60, 64)), (41, (57, 60, 65)), (45, (57, 61, 67))]
    tune = {0: [(0, 74, 1), (1.5, 77, .5), (2, 76, 1), (3.5, 72, .5)], 1: [(0, 74, 1.5), (2.5, 71, .5), (3, 74, 1)], 2: [(0, 76, 1), (1.5, 72, .5), (2, 71, 1), (3.5, 67, .5)], 3: [(0.5, 69, 1), (2, 72, 1), (3, 71, .5)],
            4: [(0, 74, .5), (0.5, 77, 1), (2, 81, 1), (3.5, 79, .5)], 5: [(0, 77, 1.5), (2.5, 74, .5), (3, 70, 1)], 6: [(0, 74, 1), (1.5, 70, .5), (2, 67, 1), (3, 70, .5)], 7: [(0, 69, 1), (1.5, 73, .5), (2, 76, 1.5)],
            8: [(1, 77, .5), (1.5, 74, .5), (2, 70, 1.5)], 9: [(1, 76, .5), (1.5, 72, .5), (2, 67, 1.5)], 10: [(0.5, 69, .5), (1, 72, .5), (1.5, 76, 1), (3, 72, .5)], 11: [(0, 74, 2)],
            12: [(1, 77, .5), (1.5, 81, .5), (2, 82, 1), (3, 81, .5)], 13: [(0, 79, 1), (1.5, 76, .5), (2, 72, 1.5)], 14: [(0.5, 72, .5), (1, 77, .5), (1.5, 81, 1), (3, 77, .5)], 15: [(0, 76, 1), (1.5, 73, .5), (2, 69, 1)]}
    for b, (root, ch) in enumerate(A + B):
        t0 = b * 4 * beat; second = b >= 8
        for q, d, k in ((0, 0, 1), (1.5, 0, .65), (2.5, 7, .7), (3, 12, .6), (3.5, 7, .55)):
            put(t0 + q * beat, once(('b', root + d), lambda: bass(root + d, 0.5)), 0.34 * k)
        for q in ((0, 1.5, 3) if not second else (0.5, 2, 3.5)):
            for m in ch: put(t0 + q * beat, once(('e', m), lambda: ep(m, 1.3)), 0.075)
        for q, m, d in tune[b]:
            put(t0 + q * beat, lead(m, d * beat * 1.25), 0.115)
        for q in (0, 2.5) if b % 4 != 3 else (0, 1.5, 2.5): put(t0 + q * beat, kick, 0.34)
        for q in (1, 3): put(t0 + q * beat, snare, 0.16)
        for i in range(8): put(t0 + (i * 0.5 + (0.04 if i % 2 else 0)) * beat, hat, 0.085 if i % 2 else 0.05)
        if b % 4 == 3:
            for i in range(4): put(t0 + (3 + i * 0.25) * beat, hat, 0.1)       # a burst of typing
    return buf


save('music', music(), 0.6, 0)


# ---------------------------------------------------------------- explosions (user 2026-12-27)
def blast(d, f0, f1, dark, crack):
    n = low(low(noise(d), dark), dark)
    body = [v * (1 - i / len(n)) ** 2.4 for i, v in enumerate(n)]
    k = 1 / max(abs(v) for v in body)
    snap = [v * math.exp(-i / (crack * SR)) for i, v in enumerate(high(noise(min(d, 0.25)), 0.2))]
    return mix(gain(body, k * 0.8), gain(tone(f0, d * 0.75, 2, (1, 0.25), f1), 0.85), gain(snap, 0.5))


save('boom', blast(1.0, 120, 30, 0.16, 0.02), 0.9)          # the bomb that was hit
save('boomlet', blast(0.32, 190, 70, 0.32, 0.009), 0.6)     # the others, one after another
print('ok', OUT)
