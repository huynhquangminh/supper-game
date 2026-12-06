"""Synthesize the ColorFind (game-02) background music: an original, calm Japanese-flavoured loop (hirajoshi scale on D),
8 bars at 84 BPM (~22.9 s), cut into 3 stems of exactly the same length so the game can play them together and
add layers as the player climbs (GAME-DESIGN mục 9, "thêm lớp nhạc cụ theo cấp"):
  music_base  : koto melody + soft drone + a wind-chime (fūrin) now and then     -> from level 1
  music_layer : shamisen-like offbeat plucks + soft wood block (mokugyo)          -> from level 4
  music_taiko : taiko pattern                                                     -> chapter 2 (level 8+)
22.05 kHz mono 16-bit WAV (small). Each stem wraps its tails round to the start, so every loop is seamless.
Usage: python3 music.py [<app_dir>]
"""
import math, os, random, struct, sys, wave

SR = 22050
BPM = 84
BEAT = 60 / BPM
BARS = 8
N = int(round(BARS * 4 * BEAT * SR))
APP = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app')
OUT = os.path.join(APP, 'assets/games/game-02/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(202)

# hirajoshi on D (MIDI): D E F A A#  over 3 octaves
SCALE = [50, 52, 53, 57, 58, 62, 64, 65, 69, 70, 74, 76, 77, 81]


def hz(n):
    return 440 * 2 ** ((n - 69) / 12)


def new():
    return [0.0] * N


def add(buf, start_s, samples, g=1.0):
    i0 = int(start_s * SR)
    for i, v in enumerate(samples):
        buf[(i0 + i) % N] += v * g


def write(name, buf, level):
    peak = max(1e-6, max(abs(v) for v in buf))
    g = level / peak
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, v * g)) * 32767)) for v in buf))
    print(name, f'{N / SR:.2f}s')


def ks(freq, dur, decay=0.995, soften=2):
    """Karplus-Strong string (koto / shamisen)."""
    n = int(SR * dur); p = max(2, int(SR / freq))
    b = [random.uniform(-1, 1) for _ in range(p)]
    for _ in range(soften):
        b = [(b[i] + b[i - 1]) * 0.5 for i in range(p)]
    out = []
    for i in range(n):
        v = b[i % p]
        b[i % p] = decay * 0.5 * (v + b[(i + 1) % p])
        out.append(v)
    for i in range(min(40, n)): out[i] *= i / 40
    tail = int(0.06 * SR)
    for i in range(min(tail, n)): out[n - 1 - i] *= i / tail
    return out


def bell(freq, dur):
    """Fūrin: inharmonic partials, slow decay."""
    n = int(SR * dur); out = []
    parts = [(1, 1.0, 2.2), (2.76, 0.5, 3.5), (5.4, 0.25, 5), (8.9, 0.12, 7)]
    for i in range(n):
        t = i / SR
        out.append(sum(a * math.sin(2 * math.pi * freq * r * t) * math.exp(-t * d) for r, a, d in parts) * min(1, i / 30))
    return out


def wood(freq, dur=0.12):
    n = int(SR * dur)
    return [math.sin(2 * math.pi * freq * i / SR) * math.exp(-i / SR * 45) + random.uniform(-1, 1) * math.exp(-i / SR * 260) * 0.3
            for i in range(n)]


def taiko(dur=0.6, f0=62):
    n = int(SR * dur); out = []; ph = 0.0
    for i in range(n):
        t = i / SR
        f = f0 * (1 + 0.8 * math.exp(-t * 30))
        ph += f / SR
        out.append(math.sin(2 * math.pi * ph) * math.exp(-t * 6.5) + random.uniform(-1, 1) * math.exp(-t * 60) * 0.25)
    return out


def drone():
    """Very soft D2 + A2 pad with a slow swell, the length of the whole loop (seamless sine cycles)."""
    out = []
    for i in range(N):
        t = i / SR
        sw = 0.75 + 0.25 * math.sin(2 * math.pi * t / (N / SR) * 2)
        out.append((math.sin(2 * math.pi * round(hz(38) * N / SR) / (N / SR) * t) * 0.6
                    + math.sin(2 * math.pi * round(hz(45) * N / SR) / (N / SR) * t) * 0.4) * sw)
    return out


# ---- base: koto melody (2 phrases of 4 bars), drone, fūrin
base = new()
add(base, 0, drone(), 0.10)
# (beat, scale index, length in beats)
phrase_a = [(0, 5, 1.5), (1.5, 7, 0.5), (2, 8, 1), (3, 7, 1), (4, 5, 2), (6, 4, 1), (7, 3, 1),
            (8, 4, 1.5), (9.5, 5, 0.5), (10, 7, 2), (12, 5, 1), (13, 4, 1), (14, 3, 2)]
phrase_b = [(0, 8, 1), (1, 9, 1), (2, 10, 1.5), (3.5, 9, 0.5), (4, 8, 2), (6, 7, 1), (7, 5, 1),
            (8, 4, 1), (9, 5, 1), (10, 7, 1), (11, 4, 1), (12, 5, 4)]
for start_bar, phrase in ((0, phrase_a), (4, phrase_b)):
    for b, k, ln in phrase:
        t = (start_bar * 4 + b) * BEAT
        add(base, t, ks(hz(SCALE[k]), ln * BEAT + 0.6, decay=0.996), 0.55)
# low koto answer on bar starts
for bar in range(BARS):
    add(base, bar * 4 * BEAT, ks(hz(SCALE[[0, 3, 1, 3][bar % 4]]), 2.2, decay=0.997, soften=3), 0.35)
for t in (3.5 * BEAT, 15.5 * BEAT, 23.5 * BEAT, 29 * BEAT):
    add(base, t, bell(hz(SCALE[12]), 2.5), 0.12)
write('music_base', base, 0.7)

# ---- layer: shamisen offbeats + mokugyo
layer = new()
pattern = [0, 3, 1, 3, 0, 4, 1, 3]
for bar in range(BARS):
    for beat in range(4):
        t = (bar * 4 + beat) * BEAT
        add(layer, t + BEAT / 2, ks(hz(SCALE[pattern[(bar + beat) % 8]] + 12), 0.45, decay=0.985, soften=0), 0.45)
        add(layer, t, wood(820 if beat % 2 == 0 else 640), 0.22 if beat == 0 else 0.14)
write('music_layer', layer, 0.6)

# ---- taiko
drums = new()
for bar in range(BARS):
    b0 = bar * 4 * BEAT
    add(drums, b0, taiko(0.8, 58), 1.0)
    add(drums, b0 + 2 * BEAT, taiko(0.6, 66), 0.7)
    if bar % 2 == 1:
        add(drums, b0 + 3 * BEAT, taiko(0.4, 72), 0.45)
        add(drums, b0 + 3.5 * BEAT, taiko(0.4, 72), 0.55)
write('music_taiko', drums, 0.75)
