"""Synthesize Tí Rơi Tháp (game-04) sound effects (original, chiptune style). 44.1 kHz mono 16-bit WAV.
land     : short soft thump when Tí lands on a platform
coin     : two-note square "blip"
pearl    : brighter three-note sparkle
heart    : warm rising chime
hurt     : descending buzz (lost a life)
gameover : slow falling square melody
button   : short click
Usage: python3 sfx.py <app_dir>
"""
import math, os, random, struct, sys, wave

SR = 44100
APP = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app')
OUT = os.path.join(APP, 'assets/games/game-04/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(4)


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


def sq(f0, dur, f1=None, power=1.5, duty=0.5):
    n = int(dur * SR); out = []; ph = 0.0
    f1 = f0 if f1 is None else f1
    for i in range(n):
        f = f0 * (f1 / f0) ** (i / n)
        ph = (ph + f / SR) % 1.0
        out.append((1.0 if ph < duty else -1.0) * env(i, n, 0.002, power))
    return out


def noise(dur, power=3.0, lp=0.6):
    n = int(dur * SR); out = []; prev = 0.0
    for i in range(n):
        prev = prev * lp + random.uniform(-1, 1) * (1 - lp)
        out.append(prev * env(i, n, 0.001, power))
    return out


def seq(*parts):
    out = []
    for p in parts: out += p
    return out


def mix(*tracks):
    n = max(int(o * SR) + len(t) for t, o, _ in tracks)
    out = [0.0] * n
    for t, o, g in tracks:
        s = int(o * SR)
        for i, v in enumerate(t): out[s + i] += v * g
    return out


write('land', mix((noise(0.08, 3, 0.85), 0, 1.0), (sq(160, 0.07, 90, 2.5, 0.5), 0, 0.5)), 0.45)
write('coin', seq(sq(988, 0.05, power=0.5, duty=0.25), sq(1319, 0.16, power=2.0, duty=0.25)), 0.4)
write('pearl', seq(sq(1175, 0.05, power=0.6, duty=0.25), sq(1568, 0.05, power=0.6, duty=0.25), sq(2093, 0.2, power=2.2, duty=0.25)), 0.4)
write('heart', seq(*[sq(f, 0.08, power=0.8, duty=0.5) for f in (523, 659, 784)], sq(1047, 0.25, power=2.0, duty=0.5)), 0.4)
write('hurt', mix((sq(440, 0.3, 110, 1.2, 0.5), 0, 1.0), (noise(0.12, 2.5, 0.3), 0, 0.4)), 0.5)
write('gameover', seq(*[sq(f, 0.16, power=1.0, duty=0.5) for f in (523, 466, 392, 330)], sq(262, 0.5, 196, 1.8, 0.5)), 0.45)
write('button', sq(880, 0.04, 660, 2.5, 0.25), 0.35)
print('ok')
