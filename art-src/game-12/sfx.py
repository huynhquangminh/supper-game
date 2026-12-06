"""Synthesize Làm Toán / Quick Math (game-12) sound effects (original). 44.1 kHz mono 16-bit WAV
-> app/assets/games/game-12/sounds (or the folder given as argv[1]).
tap     : tile placed into a slot (soft pencil tick)
untap   : tile taken back (lower tick)
link    : two cards linked in level 2 (short pencil scratch)
correct : right answer (two-note ding)
wrong   : wrong answer / still wrong (soft low double buzz)
great   : "+10 Quá giỏi!" (rubber stamp thump + bright sparkle)
tick    : last seconds of a question (dry wooden tick)
timeup  : time is up (alarm-clock ring)
levelup : new tier / level 2 (rising arpeggio)
start   : round starts (quick rising sweep)
button  : short click
"""
import math, os, random, struct, sys, wave

SR = 44100
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app/assets/games/game-12/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(12)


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


def pencil(pitch=1.0, dur=0.05):
    return mix((noise(dur, 3.0, 0.15), 0, 0.8), (tone(1700 * pitch, 0.035, 1300 * pitch, 6.0), 0, 0.35))


write('tap', pencil(1.0), 0.6)
write('untap', pencil(0.7), 0.5)
write('link', mix(*[(noise(0.03, 2.0, 0.1), k * 0.035, 0.7) for k in range(4)]), 0.55)
bell = ((1, 1.0), (2, 0.4), (3, 0.15))
write('correct', mix((tone(880, 0.25, None, 2.2, bell), 0, 1.0), (tone(1318.5, 0.4, None, 2.2, bell), 0.09, 1.0)), 0.7)
write('wrong', mix((tone(196, 0.14, 180, 1.5, ((1, 1.0), (3, 0.4))), 0, 1.0), (tone(175, 0.18, 160, 1.5, ((1, 1.0), (3, 0.4))), 0.16, 1.0)), 0.6)
write('great', mix((noise(0.05, 4.0, 0.6), 0, 1.0), (tone(120, 0.12, 70, 3.0), 0, 1.0),
                   *[(tone(f, 0.3, None, 2.5, bell), 0.08 + k * 0.06, 0.6) for k, f in enumerate([1568, 2093, 2637])]), 0.75)
write('tick', mix((noise(0.02, 5.0, 0.1), 0, 0.6), (tone(1250, 0.04, 1100, 6.0), 0, 0.8)), 0.5)
ring = []
for k in range(10):   # alarm clock: fast alternating hammer on two bells
    ring.append((tone(2200 if k % 2 else 2600, 0.06, None, 3.0, ((1, 1.0), (2.7, 0.3))), k * 0.055, 1.0))
write('timeup', mix(*ring, (tone(392, 0.5, 300, 1.4, ((1, 1.0), (3, 0.25))), 0.56, 0.9)), 0.7)
write('levelup', mix(*[(tone(f, 0.3, None, 2.2, bell), k * 0.08, 1.0) for k, f in enumerate([523.25, 659.25, 783.99, 1046.5])]), 0.72)
write('start', tone(380, 0.22, 980, 1.6, ((1, 1.0), (2, 0.25))), 0.6)
write('button', mix((tone(900, 0.05, 700, 4.0), 0, 1.0), (noise(0.015, 4.0, 0.2), 0, 0.4)), 0.55)
print('ok', sorted(os.listdir(OUT)))
