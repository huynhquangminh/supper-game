"""Synthesize Ball Color (game-06) sound effects (original). 44.1 kHz mono 16-bit WAV -> app/assets/games/game-06/sounds
hit_0..4 : right colour: the piece bursts (short crunchy pop + bright ping, pitch climbs in a pentatonic run)
explode  : wrong colour: the ball explodes (low boom + crackle + falling tone)
start    : round starts (quick rising sweep)
star     : star taken (+2): sparkly two-note chime
button   : short click
"""
import math, os, random, struct, wave

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app/assets/games/game-06/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(6)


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


def crackle(dur, count):
    n = int(dur * SR); out = [0.0] * n
    for _ in range(count):
        s = random.randint(0, n - 400); amp = random.uniform(0.3, 1.0) * (1 - s / n)
        for j in range(300):
            out[s + j] += random.uniform(-1, 1) * amp * (1 - j / 300) ** 2
    return out


def mix(*tracks):
    n = max(int(o * SR) + len(t) for t, o, _ in tracks)
    out = [0.0] * n
    for t, o, g in tracks:
        s = int(o * SR)
        for i, v in enumerate(t): out[s + i] += v * g
    return out


scale = [659, 784, 880, 1047, 1175]          # E5 G5 A5 C6 D6
for i, f in enumerate(scale):
    write(f'hit_{i}', mix((noise(0.09, 3.0, 0.15), 0, 0.55),
                          (tone(f * 0.5, 0.07, f * 0.35, 3.0, ((1, 1), (2, 0.3))), 0, 0.6),
                          (tone(f, 0.22, f, 3.0, ((1, 1), (2, 0.25), (3, 0.1))), 0.01, 0.8),
                          (crackle(0.18, 6), 0.02, 0.25)), 0.7)
write('explode', mix((noise(0.45, 2.2, 0.35), 0, 0.7), (tone(120, 0.5, 45, 2.0, ((1, 1), (2, 0.5))), 0, 1.0),
                     (crackle(0.5, 22), 0.03, 0.45), (tone(900, 0.3, 300, 2.5), 0.02, 0.25)), 0.85)
write('start', mix((tone(300, 0.22, 900, 1.5, ((1, 1), (2, 0.2))), 0, 0.6), (noise(0.22, 1.5, 0.08), 0, 0.15)), 0.5)
write('star', mix((tone(1319, 0.18, 1319, 2.5, ((1, 1), (2, 0.3))), 0, 0.7), (tone(1976, 0.3, 1976, 2.5, ((1, 1), (3, 0.15))), 0.07, 0.8),
                  (noise(0.25, 2.0, 0.02), 0.05, 0.08)), 0.6)
write('button', tone(900, 0.05, 700, 3.0), 0.5)
print('ok')
