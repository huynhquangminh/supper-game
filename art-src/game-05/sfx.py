"""Synthesize 2Car (game-05) sound effects (original). 44.1 kHz mono 16-bit WAV.
swish_l / swish_r : lane change (left car slightly lower pitch than right car)
star     : bright two-note chime (+3)
bump     : thud + rattle (hit a cone / pothole, points lost)
crash    : noise burst + falling tone (round over)
levelup  : rising arpeggio ("Lên trình!")
warn     : two short horn beeps (oncoming traffic ahead)
button   : short click
engine   : seamless 2 s loop, low engine hum + tyre/road noise (played while the cars drive)
street   : seamless 8 s loop, city ambience: traffic rumble, distant horns, cars passing far away  [2026-12-04]
pass     : whoosh of a vehicle passing close to the player's car  [2026-12-04]
uturn    : tyre screech + whoosh when the left car turns around for level 2  [2026-12-06]
Usage: python3 sfx.py <app_dir>
"""
import math, os, random, struct, sys, wave

SR = 44100
APP = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app')
OUT = os.path.join(APP, 'assets/games/game-05/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(5)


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


def tone(f0, dur, f1=None, power=1.5, kind='sine', duty=0.5):
    n = int(dur * SR); out = []; ph = 0.0
    f1 = f0 if f1 is None else f1
    for i in range(n):
        f = f0 * (f1 / f0) ** (i / n)
        ph = (ph + f / SR) % 1.0
        if kind == 'sine': v = math.sin(ph * 2 * math.pi)
        elif kind == 'tri': v = 4 * abs(ph - 0.5) - 1
        else: v = 1.0 if ph < duty else -1.0
        out.append(v * env(i, n, 0.002, power))
    return out


def noise(dur, power=3.0, lp=0.6, attack=0.001):
    n = int(dur * SR); out = []; prev = 0.0
    for i in range(n):
        prev = prev * lp + random.uniform(-1, 1) * (1 - lp)
        out.append(prev * env(i, n, attack, power))
    return out


def swish(dur, lp0, lp1):
    """Band-ish noise whose filter opens then closes: a 'whoosh'."""
    n = int(dur * SR); out = []; prev = 0.0
    for i in range(n):
        t = i / n
        lp = lp0 + (lp1 - lp0) * math.sin(t * math.pi)
        prev = prev * lp + random.uniform(-1, 1) * (1 - lp)
        out.append(prev * math.sin(t * math.pi) ** 1.5)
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


write('swish_l', mix((swish(0.16, 0.92, 0.55), 0, 1.0), (tone(330, 0.12, 520, 2.0, 'tri'), 0, 0.15)), 0.35)
write('swish_r', mix((swish(0.16, 0.9, 0.45), 0, 1.0), (tone(440, 0.12, 700, 2.0, 'tri'), 0, 0.15)), 0.35)
write('star', seq(tone(1319, 0.06, power=0.6, kind='tri'), tone(1976, 0.22, power=2.2, kind='tri')), 0.45)
write('bump', mix((noise(0.12, 2.5, 0.88), 0, 1.0), (tone(140, 0.12, 70, 2.0, 'sine'), 0, 0.9), (noise(0.18, 3, 0.4), 0.04, 0.25)), 0.55)
write('crash', mix((noise(0.5, 2.2, 0.55), 0, 1.0), (tone(220, 0.45, 60, 1.5, 'sq', 0.5), 0, 0.35), (noise(0.25, 3, 0.2), 0.08, 0.4)), 0.6)
write('levelup', seq(*[tone(f, 0.07, power=0.8, kind='sq', duty=0.25) for f in (523, 659, 784, 1047)], tone(1319, 0.3, power=2.0, kind='sq', duty=0.25)), 0.4)
write('warn', seq(tone(587, 0.12, power=0.4, kind='sq', duty=0.5), [0.0] * int(0.06 * SR), tone(587, 0.16, power=0.6, kind='sq', duty=0.5)), 0.35)
write('button', tone(880, 0.04, 660, 2.5, 'sq', 0.25), 0.35)


def engine_loop(dur=2.0):
    """Seamless loop: harmonics of a whole number of cycles in `dur` + noise cross-faded end -> start."""
    n = int(dur * SR)
    out = []
    harm = [(1, 1.0), (2, 0.55), (3, 0.35), (4, 0.18), (6, 0.08)]   # fundamental 50 Hz (100 cycles in 2 s)
    for i in range(n):
        t = i / SR
        chug = 0.78 + 0.22 * math.sin(2 * math.pi * 12.5 * t)          # 25 cycles in 2 s
        wob = 0.9 + 0.1 * math.sin(2 * math.pi * 1.5 * t)              # 3 cycles in 2 s
        v = sum(a * math.sin(2 * math.pi * 50 * k * t + k * 0.7) for k, a in harm)
        out.append(math.tanh(v * 0.9) * chug * wob)
    # tyre / road noise, low-passed, made loopable by cross-fading its tail into its head
    fade = int(0.4 * SR)
    raw = []; prev = 0.0; prev2 = 0.0
    for i in range(n + fade):
        prev = prev * 0.93 + random.uniform(-1, 1) * 0.07
        prev2 = prev2 * 0.6 + prev * 0.4
        raw.append(prev2)
    nz = raw[:n]
    for i in range(fade):
        a = i / fade
        nz[i] = raw[n + i] * (1 - a) + raw[i] * a
    peak_n = max(abs(v) for v in nz) or 1
    return [o * 0.8 + z / peak_n * 0.35 for o, z in zip(out, nz)]


write('engine', engine_loop(), 0.5)


def street_loop(dur=8.0):
    """City ambience (2026-12-04): slow traffic rumble + a few distant horns + far passing cars; loop-safe
    (rumble cross-faded end -> start, events kept away from the loop point)."""
    n = int(dur * SR); fade = int(0.8 * SR)
    raw = []; a = 0.0; b = 0.0
    for i in range(n + fade):
        a = a * 0.985 + random.uniform(-1, 1) * 0.015
        b = b * 0.8 + a * 0.2
        raw.append(b)
    rum = raw[:n]
    for i in range(fade):
        k = i / fade
        rum[i] = raw[n + i] * (1 - k) + raw[i] * k
    pk = max(abs(v) for v in rum) or 1
    out = [v / pk * (0.75 + 0.25 * math.sin(2 * math.pi * i / n * 2)) for i, v in enumerate(rum)]   # 2 swells per loop
    def add(track, at, g):
        s0 = int(at * SR)
        for i, v in enumerate(track):
            if s0 + i < n: out[s0 + i] += v * g
    def horn(f, d):
        return [v * 0.6 for v in mix((tone(f, d, power=0.3, kind='sq', duty=0.5), 0, 1.0), (tone(f * 1.26, d, power=0.3, kind='sq', duty=0.5), 0, 0.7))]
    add(horn(410, 0.22), 1.1, 0.10)
    add(seq(horn(520, 0.09), [0.0] * int(0.07 * SR), horn(520, 0.14)), 4.3, 0.08)
    add(horn(350, 0.35), 6.2, 0.07)
    for at, d in ((2.2, 1.4), (5.0, 1.8)):   # far cars passing: slow, soft whoosh with a falling hum
        add(mix((swish(d, 0.97, 0.88), 0, 1.0), (tone(140, d, 95, 1.2, 'tri'), 0, 0.12)), at, 0.55)
    return out


write('street', street_loop(), 0.45)
# pass: close vehicle whoosh with a short falling engine tone (Doppler-like)
write('pass', mix((swish(0.45, 0.93, 0.6), 0, 1.0), (tone(190, 0.4, 120, 1.6, 'tri'), 0.03, 0.25)), 0.45)
# uturn: the left car spins round for level 2 – tyre screech (narrow-band squeal wobbling in pitch) + whoosh  [2026-12-06]
def screech(dur):
    n = int(dur * SR); out = []; a = 0.0; ph = 0.0
    for i in range(n):
        t = i / SR
        f = 1850 + 420 * math.sin(t * 26) - 520 * t
        ph = (ph + f / SR) % 1
        a = a * 0.55 + random.uniform(-1, 1) * 0.45
        e = min(1, i / (0.02 * SR)) * (1 - i / n) ** 1.3
        out.append((math.sin(ph * 2 * math.pi) * (0.6 + 0.4 * a) + a * 0.25) * e)
    return out


write('uturn', mix((screech(0.9), 0, 0.85), (swish(0.6, 0.95, 0.7), 0.25, 0.8)), 0.5)
print('ok')
