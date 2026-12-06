"""Synthesize Lái Xee (game-11) sound effects (original). 44.1 kHz mono 16-bit WAV.
engine : seamless 2 s loop, single-cylinder diesel "tạch tạch" of a công nông (played while driving)
boost  : rising whoosh + two short notes ("TĂNG TỐC!")
praise : soft two-note bell (compliment bubble)
crash  : dirt skid + thud + falling tone (off the road)
button : short click
Usage: python3 sfx.py <app_dir>
"""
import math, os, random, struct, sys, wave

SR = 44100
APP = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app')
OUT = os.path.join(APP, 'assets/games/game-11/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(11)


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


def tone(f0, dur, f1=None, power=1.5, kind='sine'):
    n = int(dur * SR); out = []; ph = 0.0
    f1 = f0 if f1 is None else f1
    for i in range(n):
        f = f0 * (f1 / f0) ** (i / n)
        ph = (ph + f / SR) % 1.0
        v = math.sin(ph * 2 * math.pi) if kind == 'sine' else 4 * abs(ph - 0.5) - 1
        out.append(v * env(i, n, 0.002, power))
    return out


def noise(dur, power=3.0, lp=0.6, attack=0.001):
    n = int(dur * SR); out = []; prev = 0.0
    for i in range(n):
        prev = prev * lp + random.uniform(-1, 1) * (1 - lp)
        out.append(prev * env(i, n, attack, power))
    return out


def seq(*parts):
    out = []
    for p in parts: out += p
    return out


def mix(*tracks):
    n = max(len(t) for t in tracks)
    return [sum(t[i] if i < len(t) else 0 for t in tracks) for i in range(n)]


def silence(dur):
    return [0.0] * int(dur * SR)


def engine_loop(dur=2.0, rate=9.0):
    """Putt-putt: one low knock per firing (rate per second), plus a quiet rumble. Whole number of beats -> seamless."""
    n = int(dur * SR)
    beats = int(round(dur * rate)); period = n / beats
    out = [0.0] * n
    for b in range(beats):
        start = int(b * period)
        accent = 1.0 if b % 2 == 0 else 0.75
        kn = noise(0.05, power=4.0, lp=0.75)
        for i, v in enumerate(kn):
            j = (start + i) % n
            t = i / SR
            out[j] += accent * (v * 0.9 + 0.8 * math.sin(2 * math.pi * 62 * t) * math.exp(-t * 55))
    ph = 0.0
    for i in range(n):
        ph += 2 * math.pi * 36 / SR
        out[i] += 0.12 * math.sin(ph)
    return out


write('engine', engine_loop(), 0.5)

whoosh = []
prev = 0.0
nW = int(0.45 * SR)
for i in range(nW):
    t = i / nW
    lp = 0.92 - 0.6 * t
    prev = prev * lp + random.uniform(-1, 1) * (1 - lp)
    whoosh.append(prev * math.sin(math.pi * t) * 1.2)
write('boost', mix(whoosh, seq(silence(0.18), tone(660, 0.09, power=1.2, kind='tri'), tone(990, 0.16, power=1.6, kind='tri'))), 0.7)

write('praise', mix(tone(1046, 0.5, power=2.5), seq(silence(0.09), tone(1568, 0.55, power=2.5))), 0.55)

skid = []
prev = 0.0
nS = int(0.35 * SR)
for i in range(nS):
    prev = prev * 0.5 + random.uniform(-1, 1) * 0.5
    skid.append(prev * (0.6 + 0.4 * math.sin(i / SR * 2 * math.pi * 30)) * (1 - i / nS))
thud = [math.sin(2 * math.pi * 70 * (i / SR)) * math.exp(-(i / SR) * 14) for i in range(int(0.4 * SR))]
write('crash', mix(skid, seq(silence(0.25), mix(thud, noise(0.3, power=2.0, lp=0.8))), seq(silence(0.3), tone(330, 0.5, 110, power=1.2, kind='tri'))), 0.8)

write('button', mix(noise(0.03, power=4, lp=0.3), tone(1200, 0.04, power=3)), 0.5)
print('ok', OUT)
