"""Synthesize Leo Núi (game-14) sound effects (original). 44.1 kHz mono 16-bit WAV.
engine  : seamless 1 s loop of a small motorbike engine (played looped, quiet, while riding)
start   : engine revving up (round start)
jump    : short whoosh when the bike leaves the ground
land    : suspension thump on landing
perfect : two rising notes ("Đáp đẹp!")
rough   : clunk on a rough landing (lost speed)
wheelie : soft tick for each wheelie second (+1)
crash   : metal crash + tumble (bike flips)
tier    : short rising arpeggio (steeper hills ahead)
button  : short click
bump    : rear wheel rolling over an obstacle (cleared)
flip    : whoosh + rising chime (full turn landed)
fall    : falling whistle into a gap
Usage: python3 sfx.py <app_dir>
"""
import math, os, random, struct, sys, wave

SR = 44100
APP = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app')
OUT = os.path.join(APP, 'assets/games/game-14/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(14)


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
        if kind == 'sine': v = math.sin(ph * 2 * math.pi)
        elif kind == 'saw': v = 2 * ph - 1
        else: v = 4 * abs(ph - 0.5) - 1
        out.append(v * env(i, n, attack, power))
    return out


def noise(dur, power=3.0, lp=0.6, attack=0.001):
    n = int(dur * SR); out = []; prev = 0.0
    for i in range(n):
        prev = prev * lp + random.uniform(-1, 1) * (1 - lp)
        out.append(prev * env(i, n, attack, power))
    return out


def lowpass(s, a):
    out = []; p = 0.0
    for x in s:
        p = p * a + x * (1 - a); out.append(p)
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


def engine_wave(dur, f0, f1=None, wobble=True):
    """Two-stroke-ish engine: pulse train (firing) through a low-pass, with a little roughness."""
    n = int(dur * SR); out = []; ph = 0.0
    f1 = f0 if f1 is None else f1
    for i in range(n):
        t = i / SR
        f = f0 + (f1 - f0) * (i / n)
        if wobble: f *= 1 + 0.015 * math.sin(2 * math.pi * 6 * t)
        ph = (ph + f / SR) % 1.0
        pulse = math.exp(-ph * 9) * 2 - 0.3          # sharp firing pulse each cycle
        v = pulse + 0.35 * math.sin(ph * 4 * math.pi) + random.uniform(-0.25, 0.25)
        out.append(v)
    return lowpass(out, 0.82)


# engine loop: exact whole number of cycles in 1 s (f = 48 Hz) so the loop is seamless
eng = hp(engine_wave(2.0, 48, wobble=False), 0.995)[SR:2 * SR]  # second half: filters already settled
write('engine', eng, 0.55)

# start: rev up and settle
rev = engine_wave(0.9, 40, 95)
for i in range(len(rev)): rev[i] *= min(1, i / (0.05 * SR)) * (1 - 0.4 * (i / len(rev)))
write('start', hp(rev, 0.995), 0.6)

# jump: whoosh
n = int(0.35 * SR); w = []; prev = 0.0
for i in range(n):
    t = i / n
    lp = 0.9 - 0.3 * math.sin(math.pi * t)
    prev = prev * lp + random.uniform(-1, 1) * (1 - lp)
    w.append(prev * math.sin(math.pi * t) ** 1.4)
write('jump', hp(w, 0.97), 0.5)

# land: low thump + spring rattle
write('land', mix(tone(110, 0.2, 55, power=2.4), gain(noise(0.08, lp=0.6), 0.6), at(gain(tone(380, 0.08, 300, power=3, kind='tri'), 0.25), 0.03)), 0.7)

# perfect: two rising notes
write('perfect', mix(tone(784, 0.18, power=2.5, kind='tri'), at(tone(1175, 0.35, power=2.2, kind='tri'), 0.09), at(gain(tone(2350, 0.25, power=3), 0.2), 0.09)), 0.55)

# rough: clunk
write('rough', mix(tone(160, 0.22, 70, power=2), gain(noise(0.15, lp=0.45), 0.9), gain(tone(620, 0.06, 420, power=3, kind='tri'), 0.4)), 0.7)

# wheelie: soft tick
write('wheelie', mix(tone(1320, 0.07, 1500, power=3, kind='tri'), gain(noise(0.01, lp=0.2), 0.3)), 0.4)

# crash: crunch + metal rattle + tumbling thuds
crash = mix(tone(180, 0.35, 60, power=2), gain(noise(0.3, lp=0.4, power=2), 1.0),
            at(gain(tone(1900, 0.3, 1700, power=2.5), 0.15), 0.02), at(gain(tone(2600, 0.2, 2450, power=3), 0.1), 0.06),
            at(gain(mix(tone(95, 0.15, 60, power=2), noise(0.1, lp=0.6)), 0.6), 0.32), at(gain(mix(tone(85, 0.14, 55, power=2), noise(0.08, lp=0.6)), 0.4), 0.55))
write('crash', crash, 0.8)

# tier: arpeggio
write('tier', mix(tone(523, 0.12, power=2.5, kind='tri'), at(tone(659, 0.12, power=2.5, kind='tri'), 0.08), at(tone(784, 0.12, power=2.5, kind='tri'), 0.16), at(tone(1047, 0.3, power=2, kind='tri'), 0.24)), 0.5)

# button
write('button', mix(gain(tone(900, 0.05, 700, power=3), 0.8), gain(noise(0.01, lp=0.2), 0.5)), 0.5)
# bump: two quick knocks
write('bump', mix(tone(180, 0.09, 120, power=2.5), gain(noise(0.04, lp=0.5), 0.6), at(mix(tone(150, 0.08, 100, power=2.5), gain(noise(0.03, lp=0.5), 0.5)), 0.09)), 0.6)

# flip: whoosh then a rising three-note chime
n = int(0.3 * SR); w2 = []; prev = 0.0
for i in range(n):
    t = i / n
    prev = prev * (0.85 - 0.3 * t) + random.uniform(-1, 1) * (0.15 + 0.3 * t)
    w2.append(prev * math.sin(math.pi * t))
write('flip', mix(gain(hp(w2, 0.97), 0.7), at(tone(880, 0.15, power=2.5, kind='tri'), 0.18), at(tone(1175, 0.15, power=2.5, kind='tri'), 0.26),
                  at(mix(tone(1568, 0.4, power=2, kind='tri'), gain(tone(3136, 0.3, power=3), 0.2)), 0.34)), 0.6)

# fall: descending whistle
write('fall', tone(1400, 0.8, 300, power=0.6), 0.5)
print('ok', OUT)
