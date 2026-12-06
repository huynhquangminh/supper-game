"""Synthesize Ball Jump sound effects (original). 44.1 kHz mono 16-bit WAV -> app/assets/games/game-03/sounds
bounce  : soft rubber "boing" on every tap
score_0..4 : bright glassy ping, pitch climbs inside a pentatonic run -> correct colour touched
wrong   : glass crack + low thud -> wrong colour (round over)
levelup : quick rising arpeggio + shimmer -> 120 points ("Level up!")
button  : short click -> buttons
star    : sparkly two-step chime -> lucky star caught (+2)
star_in : soft shimmer -> a lucky star appears
"""
import math, os, random, struct, wave

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app/assets/games/game-03/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(3)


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
        t = i / n
        f = f0 * (f1 / f0) ** t
        ph += 2 * math.pi * f / SR
        v = sum(a * math.sin(ph * k) for k, a in harm)
        out.append(v * env(i, n, attack, power))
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
        for i, v in enumerate(t): out[s + i] += v * g
    return out


write('bounce', tone(260, 0.16, 420, power=2.5, harm=((1, 1), (2, 0.25))), 0.6)
scale = [784, 880, 988, 1175, 1319]          # G5 A5 B5 D6 E6
for i, f in enumerate(scale):
    write(f'score_{i}', mix((tone(f, 0.28, f, 3.0, ((1, 1), (2, 0.3), (3, 0.12))), 0, 1.0),
                            (tone(f * 2, 0.12, f * 2, 4.0), 0, 0.25)), 0.7)
write('wrong', mix((noise(0.25, 2.5, 0.2), 0, 0.8), (tone(140, 0.4, 70, 2.0, ((1, 1), (2, 0.4))), 0.01, 1.0),
                   (tone(2200, 0.08, 1500, 3), 0, 0.3)), 0.85)
write('levelup', mix(*[(tone(f, 0.22, f, 2.5, ((1, 1), (2, 0.3))), i * 0.07, 0.8) for i, f in enumerate([523, 659, 784, 1047])],
                     (noise(0.5, 2.0, 0.05), 0.2, 0.15)), 0.75)
write('button', tone(900, 0.05, 700, 3.0), 0.5)
write('star', mix((tone(1319, 0.09, 1319, 1.5, ((1, 1), (2, 0.3))), 0, 0.9),
                  (tone(1976, 0.35, 1976, 2.5, ((1, 1), (2, 0.3), (3, 0.1))), 0.08, 1.0),
                  (tone(2637, 0.25, 2637, 3.0), 0.12, 0.35)), 0.7)
write('star_in', mix(*[(tone(f, 0.18, f, 3.0), i * 0.05, 0.6) for i, f in enumerate([1568, 1760, 2093, 2349])]), 0.4)
print('ok')
