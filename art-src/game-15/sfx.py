"""Synthesize Rượt Đuổi (game-15) sound effects (original). 44.1 kHz mono 16-bit WAV.
siren  : seamless 2 s loop, two-tone police siren (volume follows the nearest police car)
boom   : explosion (police car wrecked / bomb)
hit    : metal crunch (player car loses 50 HP)
pickup : two bright notes (medical box / bomb crate)
boost  : rising whoosh (speed boost item, added 2026-12-27)
drop   : small thump + fuse hiss (a bomb dropped behind the car)
bump   : dull knock (player bounces off an obstacle)
lose   : big crash + falling tone (busted)
button : short click
Usage: python3 sfx.py <app_dir>
"""
import math, os, random, struct, sys, wave

SR = 44100
APP = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app')
OUT = os.path.join(APP, 'assets/games/game-15/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(15)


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


def siren_loop(dur=2.0):
    """Hi-lo siren, 4 half-second notes; frequency glides a little between notes; phase-continuous loop."""
    n = int(dur * SR); out = []; ph = 0.0
    hi, lo = 880.0, 660.0
    for i in range(n):
        t = i / SR
        k = (t % 1.0) / 1.0          # one hi + one lo per second
        f = hi if k < 0.5 else lo
        edge = min(k % 0.5, 0.5 - k % 0.5)
        if edge < 0.02:                # short glide on note changes, avoids clicks
            f = (hi + lo) / 2 + (f - (hi + lo) / 2) * edge / 0.02
        ph = (ph + f / SR) % 1.0
        tri = 4 * abs(ph - 0.5) - 1
        sq = 1.0 if ph < 0.5 else -1.0
        out.append(0.7 * tri + 0.18 * sq)
    # loop seam: tiny cross-fade
    m = int(0.01 * SR)
    for i in range(m):
        a = i / m
        out[i] = out[i] * a + out[n - m + i] * (1 - a)
    return out[:n - m]


def boom(dur=0.9):
    n = int(dur * SR); out = []; prev = 0.0
    for i in range(n):
        t = i / SR
        lp = 0.82 + 0.15 * min(1, t / dur)
        prev = prev * lp + random.uniform(-1, 1) * (1 - lp)
        body = math.sin(2 * math.pi * (55 + 40 * math.exp(-t * 8)) * t) * math.exp(-t * 6)
        out.append((prev * 3.0 + body * 0.9) * env(i, n, 0.002, 2.2))
    return out


write('siren', siren_loop(), 0.45)
write('boom', boom(), 0.85)
crunch = mix(noise(0.25, power=2.5, lp=0.35), [math.sin(2 * math.pi * 90 * (i / SR)) * math.exp(-(i / SR) * 18) for i in range(int(0.3 * SR))],
             seq(silence(0.03), tone(420, 0.18, 260, power=1.5, kind='tri')))
write('hit', crunch, 0.8)
write('pickup', seq(tone(784, 0.08, power=1.2, kind='tri'), tone(1175, 0.2, power=2.0, kind='tri')), 0.6)
hiss = [random.uniform(-1, 1) * 0.25 * (1 - i / int(0.25 * SR)) for i in range(int(0.25 * SR))]
write('drop', mix([math.sin(2 * math.pi * 120 * (i / SR)) * math.exp(-(i / SR) * 30) for i in range(int(0.15 * SR))], seq(silence(0.05), hiss)), 0.6)
write('bump', mix([math.sin(2 * math.pi * 80 * (i / SR)) * math.exp(-(i / SR) * 25) for i in range(int(0.2 * SR))], noise(0.08, power=3, lp=0.7)), 0.6)
write('lose', mix(boom(1.2), seq(silence(0.35), tone(392, 0.7, 98, power=1.2, kind='tri'))), 0.85)
write('button', mix(noise(0.03, power=4, lp=0.3), tone(1200, 0.04, power=3)), 0.5)
print('ok', OUT)
# added last so the random sequence of the sounds above stays the same
write('boost', mix(noise(0.5, power=1.6, lp=0.55, attack=0.05), tone(220, 0.5, 880, power=1.4, kind='tri')), 0.65)
