"""Synthesize Bird Jump sound effects (original, 8-bit style). Output: 44.1 kHz mono 16-bit WAV."""
import math, os, random, struct, wave

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app/assets/games/game-01/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(7)


def write(name, samples):
    peak = max(1e-6, max(abs(s) for s in samples))
    gain = 0.85 / peak
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, s * gain)) * 32767)) for s in samples))


def env(i, n, attack=0.005, release=None):
    t = i / SR
    a = min(1.0, t / attack) if attack > 0 else 1.0
    r = 1.0 - i / n if release is None else max(0.0, 1.0 - max(0, t - (n / SR - release)) / release)
    return a * r


def sweep(dur, f0, f1, wave_='square', vol=1.0, curve=1.0):
    n = int(SR * dur); out = []; ph = 0.0
    for i in range(n):
        k = (i / n) ** curve
        f = f0 + (f1 - f0) * k
        ph += f / SR
        x = ph % 1.0
        if wave_ == 'square': v = 1.0 if x < 0.5 else -1.0
        elif wave_ == 'tri': v = 4 * abs(x - 0.5) - 1
        else: v = math.sin(2 * math.pi * ph)
        out.append(v * env(i, n) * vol)
    return out


def noise(dur, vol=1.0, lp=0.3):
    n = int(SR * dur); out = []; y = 0.0
    for i in range(n):
        y += lp * (random.uniform(-1, 1) - y)
        out.append(y * env(i, n) * vol)
    return out


def mix(*tracks, offsets=None):
    offsets = offsets or [0] * len(tracks)
    n = max(int(o * SR) + len(t) for t, o in zip(tracks, offsets))
    out = [0.0] * n
    for t, o in zip(tracks, offsets):
        s = int(o * SR)
        for i, v in enumerate(t): out[s + i] += v
    return out


# wing flap: short airy whoosh + tiny upward chirp
write('flap', mix(noise(0.09, 0.8, 0.5), sweep(0.07, 500, 900, 'tri', 0.5)))
# wall touch / score: bright two-note ding
write('score', mix(sweep(0.08, 988, 988, 'square', 0.5), sweep(0.16, 1319, 1319, 'square', 0.5), offsets=[0, 0.06]))
# color change: soft rising arpeggio
write('swoosh', mix(*(sweep(0.09, f, f, 'tri', 0.6) for f in (659, 784, 988, 1319)), offsets=[0, 0.05, 0.1, 0.15]))
# hit spike: crunchy thud
write('hit', mix(noise(0.18, 1.0, 0.25), sweep(0.15, 220, 60, 'square', 0.7)))
# falling: descending whistle
write('fall', sweep(0.55, 900, 180, 'tri', 0.7, curve=0.7))
# button tap: short blip
write('button', sweep(0.05, 700, 1100, 'square', 0.6))
print(sorted(os.listdir(OUT)))
