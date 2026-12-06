"""Synthesize Đu Dây (game-13) sound effects (original). 44.1 kHz mono 16-bit WAV.
hook    : grappling hook thrown up and latching on the pole ("cạch")
reel    : one ratchet click, repeated by the game while the rope grows
swing   : wind whoosh when the player lets go and swings
land    : soft tile "cộp" on a roof
perfect : two-note bell ("Chuẩn!")
fall    : falling whistle (the player can no longer reach a roof)
thud    : thump on the street
crash   : bonk against a wall
scene   : chimney-smoke puff (background change)
button  : short click
Usage: python3 sfx.py <app_dir>
"""
import math, os, random, struct, sys, wave

SR = 44100
APP = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app')
OUT = os.path.join(APP, 'assets/games/game-13/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(13)


def write(name, s, level=0.7):
    peak = max(1e-6, max(abs(v) for v in s))
    g = level / peak
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, v * g)) * 32767)) for v in s))


def env(i, n, attack=0.003, power=2.0):
    a = int(attack * SR)
    if i < a: return i / max(1, a)
    return (1 - (i - a) / max(1, n - a)) ** power


def tone(f0, dur, f1=None, power=1.5, kind='sine', attack=0.002):
    n = int(dur * SR); out = []; ph = 0.0
    f1 = f0 if f1 is None else f1
    for i in range(n):
        f = f0 * (f1 / f0) ** (i / n)
        ph = (ph + f / SR) % 1.0
        v = math.sin(ph * 2 * math.pi) if kind == 'sine' else 4 * abs(ph - 0.5) - 1
        out.append(v * env(i, n, attack, power))
    return out


def noise(dur, power=3.0, lp=0.6, attack=0.001):
    n = int(dur * SR); out = []; prev = 0.0
    for i in range(n):
        prev = prev * lp + random.uniform(-1, 1) * (1 - lp)
        out.append(prev * env(i, n, attack, power))
    return out


def hp(s, a=0.9):
    out = []; px = 0.0; py = 0.0
    for x in s:
        py = a * (py + x - px); px = x; out.append(py)
    return out


def gain(s, g):
    return [v * g for v in s]


def mix(*tracks):
    n = max(len(t) for t in tracks)
    return [sum(t[i] if i < len(t) else 0 for t in tracks) for i in range(n)]


def at(s, delay):
    return [0.0] * int(delay * SR) + s


def bell(f, dur):
    return mix(tone(f, dur, power=2.2), gain(tone(f * 2.76, dur * 0.6, power=3), 0.35), gain(tone(f * 5.4, dur * 0.3, power=4), 0.15))


# hook: short rising swish, then a metallic clink when it latches
write('hook', mix(gain(hp(noise(0.12, power=1.5, lp=0.3, attack=0.05)), 0.5),
                  at(mix(tone(2300, 0.18, power=3), gain(tone(3450, 0.12, power=4), 0.6), gain(hp(noise(0.02, lp=0.1)), 0.8)), 0.1)), 0.6)

# reel: ratchet click
write('reel', mix(gain(hp(noise(0.025, power=4, lp=0.2), 0.95), 0.9), gain(tone(1250, 0.03, power=4, kind='tri'), 0.5)), 0.45)

# swing: whoosh (band noise, swelling then fading)
n = int(0.5 * SR); w = []; prev = 0.0
for i in range(n):
    t = i / n
    lp = 0.92 - 0.35 * math.sin(math.pi * t)
    prev = prev * lp + random.uniform(-1, 1) * (1 - lp)
    w.append(prev * math.sin(math.pi * t) ** 1.5)
write('swing', hp(w, 0.97), 0.6)

# land: low thump + tile clack
write('land', mix(tone(140, 0.16, 70, power=2.5), gain(tone(620, 0.06, 480, power=3, kind='tri'), 0.45), gain(noise(0.05, lp=0.5), 0.5)), 0.7)

# perfect: two bell notes
write('perfect', mix(bell(1047, 0.45), at(bell(1568, 0.6), 0.11)), 0.6)

# fall: descending whistle
write('fall', tone(1500, 0.6, 360, power=0.7), 0.5)

# thud: landing on the street
write('thud', mix(tone(90, 0.28, 50, power=2), gain(noise(0.2, lp=0.7), 0.8)), 0.75)

# crash: bonk on a wall
write('crash', mix(tone(200, 0.3, 85, power=2), gain(noise(0.12, lp=0.55), 0.9), gain(tone(420, 0.08, 300, power=3, kind='tri'), 0.5),
                   at(gain(tone(1400, 0.25, 1300, power=2), 0.12), 0.05)), 0.75)

# scene: smoke puff
write('scene', hp(noise(0.6, power=1.6, lp=0.9, attack=0.08), 0.98), 0.5)

# button
write('button', mix(gain(tone(900, 0.05, 700, power=3), 0.8), gain(noise(0.01, lp=0.2), 0.5)), 0.5)
print('ok', OUT)
