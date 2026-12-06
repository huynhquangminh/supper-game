"""Synthesize Trượt Tranh / Tile Slide (game-07) sound effects (original). 44.1 kHz mono 16-bit WAV
-> app/assets/games/game-07/sounds (or the folder given as argv[1]).
slide   : a plastic piece slides into place (short "clack" of a toy slide puzzle)
shuffle : pieces get mixed before a level (quick rattle of plastic pieces)
clear   : picture completed (bright ascending chime)
tick    : last 20 % of the time, once per second (dry wooden tick)
timeup  : time is up (falling two-tone buzz)
start   : round starts (quick rising sweep)
button  : short click
"""
import math, os, random, struct, sys, wave

SR = 44100
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app/assets/games/game-07/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(7)


def write(name, s, level=0.8):
    peak = max(1e-6, max(abs(v) for v in s))
    g = level / peak
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, v * g)) * 32767)) for v in s))


def env(i, n, attack=0.004, power=2.0):
    a = int(attack * SR)
    if i < a: return i / max(1, a)
    return (1 - (i - a) / max(1, n - a)) ** power


def tone(f0, dur, f1=None, power=2.0, harm=((1, 1.0),), attack=0.004):
    n = int(dur * SR); out = []; ph = 0.0
    f1 = f0 if f1 is None else f1
    for i in range(n):
        f = f0 * (f1 / f0) ** (i / n)
        ph += 2 * math.pi * f / SR
        out.append(sum(a * math.sin(ph * k) for k, a in harm) * env(i, n, attack, power))
    return out


def noise(dur, power=3.0, lp=0.5):
    n = int(dur * SR); out = []; prev = 0.0
    for i in range(n):
        prev = prev * lp + random.uniform(-1, 1) * (1 - lp)
        out.append(prev * env(i, n, 0.001, power))
    return out


def mix(*tracks):
    n = max(int(o * SR) + len(t) for t, o, _ in tracks)
    out = [0.0] * n
    for t, o, g in tracks:
        s = int(o * SR)
        for i, v in enumerate(t):
            out[s + i] += v * g
    return out


def clack(pitch=1.0):
    return mix((noise(0.03, 4.0, 0.2), 0, 0.9), (tone(1900 * pitch, 0.05, 1500 * pitch, 6.0), 0, 0.5),
               (tone(620 * pitch, 0.06, 520 * pitch, 5.0), 0.004, 0.6))


write('slide', clack(1.0), 0.7)
write('shuffle', mix(*[(clack(random.uniform(0.85, 1.25)), k * 0.045 + random.uniform(0, 0.015), random.uniform(0.5, 1.0)) for k in range(9)]), 0.7)
notes = [523.25, 659.25, 783.99, 1046.5]
write('clear', mix(*[(tone(f, 0.45, None, 2.2, ((1, 1.0), (2, 0.35), (3, 0.12))), k * 0.09, 1.0) for k, f in enumerate(notes)],
                   (tone(1568, 0.6, None, 2.5, ((1, 1.0), (2, 0.2))), 0.36, 0.5)), 0.75)
write('tick', mix((noise(0.02, 5.0, 0.1), 0, 0.6), (tone(1250, 0.04, 1100, 6.0), 0, 0.8)), 0.55)
write('timeup', mix((tone(392, 0.35, 330, 1.2, ((1, 1.0), (3, 0.3), (5, 0.15))), 0, 1.0),
                    (tone(294, 0.55, 220, 1.4, ((1, 1.0), (3, 0.3), (5, 0.15))), 0.3, 1.0)), 0.75)
write('start', tone(380, 0.22, 980, 1.6, ((1, 1.0), (2, 0.25))), 0.7)
write('button', mix((tone(900, 0.05, 700, 4.0), 0, 1.0), (noise(0.015, 4.0, 0.2), 0, 0.4)), 0.6)
print('ok', sorted(os.listdir(OUT)))
