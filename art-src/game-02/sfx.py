"""Synthesize ColorFind sound effects (original, Japanese-instrument flavour). 44.1 kHz mono 16-bit WAV.
pick_0..7 : koto-like pluck on a Japanese (hirajoshi) scale + tiny "shatter" crackle  -> correct dot, pitch climbs
levelup   : two rising plucks + short rin bell                                          -> new level
tick      : wooden block (mokugyo-like)                                                 -> last ~35% of the time
wrong     : ceramic crack + low taiko thump                                             -> wrong dot
timeup    : rin (temple bowl) ringing                                                   -> time is over
button    : soft wood tap                                                               -> buttons
chapter2  : two taiko hits + a swell of wind                                             -> entering chapter 2 (two areas)
"""
import math, os, random, struct, wave

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app/assets/games/game-02/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(11)


def write(name, s, level=0.85):
    peak = max(1e-6, max(abs(v) for v in s))
    g = level / peak
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, v * g)) * 32767)) for v in s))


def mix(*tracks):
    """tracks = (samples, offset_s, gain)"""
    n = max(int(o * SR) + len(t) for t, o, _ in tracks)
    out = [0.0] * n
    for t, o, gain in tracks:
        s = int(o * SR)
        for i, v in enumerate(t): out[s + i] += v * gain
    return out


def pluck(freq, dur, bright=0.5, decay=0.996):
    """Karplus-Strong string: koto-ish pluck."""
    n = int(SR * dur); p = max(2, int(SR / freq))
    buf = [random.uniform(-1, 1) for _ in range(p)]
    # soften the excitation a little
    for _ in range(int((1 - bright) * 4)):
        buf = [(buf[i] + buf[i - 1]) * 0.5 for i in range(p)]
    out = []
    for i in range(n):
        v = buf[i % p]
        nxt = buf[(i + 1) % p]
        buf[i % p] = decay * (0.5 * (v + nxt))
        out.append(v)
    # quick attack, gentle fade at the end
    for i in range(min(60, n)): out[i] *= i / 60
    tail = int(0.05 * SR)
    for i in range(tail): out[n - tail + i] *= 1 - i / tail
    return out


def crackle(dur, count, vol=1.0):
    """Many tiny high clicks: the dot shattering into fine particles."""
    n = int(SR * dur); out = [0.0] * n
    for _ in range(count):
        start = int(random.uniform(0, 0.75) * n)
        ln = int(random.uniform(0.002, 0.006) * SR)
        a = random.uniform(0.3, 1.0) * (1 - start / n)
        prev = 0.0
        for i in range(ln):
            if start + i >= n: break
            x = random.uniform(-1, 1)
            hp = x - prev; prev = x          # crude high-pass = glassy
            out[start + i] += hp * a * (1 - i / ln)
    return [v * vol for v in out]


def partials(freqs, amps, decays, dur):
    n = int(SR * dur)
    return [sum(a * math.exp(-t * d) * math.sin(2 * math.pi * f * t)
                for f, a, d in zip(freqs, amps, decays)) * min(1, i / 40)
            for i, t in ((i, i / SR) for i in range(n))]


def wood(freq, dur):
    """Hollow wooden block: two damped partials + click."""
    s = partials([freq, freq * 2.6], [1.0, 0.35], [55, 90], dur)
    for i in range(int(0.002 * SR)): s[i] += random.uniform(-1, 1) * 0.5 * (1 - i / (0.002 * SR))
    return s


def taiko(dur):
    n = int(SR * dur); out = []; ph = 0.0
    for i in range(n):
        t = i / SR
        f = 55 + 45 * math.exp(-t * 18)
        ph += f / SR
        out.append(math.sin(2 * math.pi * ph) * math.exp(-t * 7) * min(1, i / 30))
    return out


def crack(dur):
    """Ceramic crack: sharp noise burst with a few ringing high partials."""
    n = int(SR * dur); out = []; prev = 0.0
    for i in range(n):
        t = i / SR
        x = random.uniform(-1, 1); hp = x - prev; prev = x
        ring = sum(math.sin(2 * math.pi * f * t) * math.exp(-t * 30) for f in (2310, 3170, 4420)) * 0.25
        out.append(hp * math.exp(-t * 45) + ring)
    return out


# hirajoshi-flavoured ascending notes (E F A B C E F A)
NOTES = [329.63, 349.23, 440.00, 493.88, 523.25, 659.26, 698.46, 880.00]
for k, f in enumerate(NOTES):
    write(f'pick_{k}', mix((pluck(f, 0.55, 0.6), 0, 1.0), (crackle(0.25, 22), 0.005, 0.35)))

write('levelup', mix((pluck(523.25, 0.5), 0, 0.9), (pluck(698.46, 0.6), 0.09, 0.9),
                     (partials([1318, 1318 * 2.71, 1318 * 5.1], [0.5, 0.25, 0.1], [4, 6, 9], 0.9), 0.12, 0.6)))
write('tick', wood(1250, 0.09), 0.7)
write('wrong', mix((crack(0.35), 0, 0.8), (taiko(0.6), 0.02, 1.0)))
write('timeup', partials([660, 660 * 2.71, 660 * 5.13, 660 * 8.2], [1.0, 0.5, 0.25, 0.1], [2.2, 3.0, 4.5, 7], 1.6))
write('button', wood(700, 0.07), 0.6)


def wind(dur):
    """Breathy wind: low-passed noise that swells in and fades out."""
    n = int(SR * dur); out = []; a = 0.0; b = 0.0
    for i in range(n):
        t = i / n
        a = a * 0.985 + random.uniform(-1, 1) * 0.015
        b = b * 0.9 + a * 0.1
        out.append(b * math.sin(math.pi * t) ** 1.5)
    return out


write('chapter2', mix((taiko(0.7), 0, 1.0), (taiko(0.9), 0.32, 1.0), (wind(1.6), 0.1, 6.0),
                      (pluck(329.63, 0.9, 0.5), 0.62, 0.35)))
print('ok ->', os.path.normpath(OUT))
