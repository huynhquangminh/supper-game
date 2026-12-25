"""Background music for Rượt Đuổi (game-15): car chase in E minor, 16 bars at 150 bpm (25.6 s): driving bass riff, muted guitar chops, brass stabs,
break beat; lead over climbing chords in the second half. Leaves room for the siren sound effect.
Original composition, synthesized here (no samples). 22.05 kHz mono 16-bit WAV, seamless loop -> sounds/music.wav.
Needs numpy. Usage: python3 music.py [app_dir]
"""
import os, sys, wave
import numpy as np

SR = 22050
APP = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app')
OUT = os.path.join(APP, 'assets/games/game-15/sounds')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(15)
BEAT = 60 / 150
BARS = 16
TOTAL = int(round(BEAT * 4 * BARS * SR))


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def bus():
    return np.zeros(TOTAL)


def put(b, beat, s, k=1.0):
    """Add a sound at a beat; tails wrap round to the start, so the loop has no seam."""
    i = int(round(beat * BEAT * SR)) % TOTAL
    np.add.at(b, (i + np.arange(len(s))) % TOTAL, s * k)


def env(n, a, d=None, r=0.02):
    """Attack a (s), exponential decay time d (s, None = hold), release r (s)."""
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4))
    if d:
        e = e * np.exp(-t / d)
    return e * np.minimum(1, (n - np.arange(n)) / (r * SR))


def osc(f, dur, kind='saw', cut=2500, vib=0.0, det=0.0):
    """Band-limited saw / square / triangle with a soft low-pass at `cut` Hz."""
    n = int(dur * SR); t = np.arange(n) / SR
    out = np.zeros(n)
    for d in ((-det, det) if det else (0.0,)):
        fd = f * (1 + d)
        ph = 2 * np.pi * fd * t + (vib * fd / 5.5) * -np.cos(2 * np.pi * 5.5 * t) + rng.random() * 6
        for h in range(1, int(min(SR * 0.45, cut * 3) / fd) + 1):
            if kind != 'saw' and h % 2 == 0:
                continue
            a = 1 / h if kind != 'tri' else (-1) ** (h // 2) / h ** 2
            out += np.sin(ph * h) * a / (1 + (h * fd / cut) ** 4) ** 0.5
    return out


def band(s, lo, hi):
    """Circular band-pass (FFT)."""
    F = np.fft.rfft(s); fr = np.fft.rfftfreq(len(s), 1 / SR)
    F *= 1 / (1 + (fr / hi) ** 6) ** 0.5
    if lo:
        F *= (fr / lo) ** 3 / (1 + (fr / lo) ** 6) ** 0.5
    return np.fft.irfft(F, len(s))


def noise(dur, lo, hi):
    return band(rng.standard_normal(int(dur * SR)), lo, hi)


def echo(b, beats, fb=0.4, times=4):
    return sum(np.roll(b, int(round(beats * BEAT * SR * i))) * fb ** i for i in range(1, times + 1))


def reverb(b, sec=1.2, lo=300, hi=4500):
    """Circular convolution with a decaying noise tail."""
    n = int(sec * SR); ir = np.zeros(TOTAL)
    ir[:n] = noise(sec, lo, hi) * np.exp(-np.arange(n) / SR / (sec / 5))
    ir /= np.sqrt((ir ** 2).sum())
    return np.fft.irfft(np.fft.rfft(b) * np.fft.rfft(ir), TOTAL)


def kick(f0=120, f1=45, dur=0.22, d=0.09):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t / 0.025)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, d) + 0.12 * np.pad(noise(0.012, 800, 6000), (0, n - int(0.012 * SR)))


def snare(d=0.07, body=190):
    n = int(0.22 * SR); t = np.arange(n) / SR
    return noise(0.22, 900, 8000) * env(n, 0.001, d) * 0.5 + np.sin(2 * np.pi * body * t) * env(n, 0.001, 0.05) * 0.6


def hat(d=0.02):
    n = int(0.12 * SR)
    return noise(0.12, 5500, 10500) * env(n, 0.001, d)


def level(b, rms):
    """Scale a bus to a given loudness (RMS over the loud parts), so the mix is set by numbers."""
    a = np.abs(b); on = a > a.max() * 0.02
    return b * rms / np.sqrt((b[on] ** 2).mean())


def save(mix, peak=0.72):
    mix = band(mix, 45, 9500)
    mix = np.tanh(mix / np.percentile(np.abs(mix), 99.7) * 1.1)      # gentle glue, no clipping
    mix *= peak / np.abs(mix).max()
    with wave.open(os.path.join(OUT, 'music.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mix * 32767).astype('<i2').tobytes())
    print('ok', OUT, round(TOTAL / SR, 2), 's')


# E minor, two-bar bass riff; A part = riff + stabs, B part = climbing chords + lead, last bar = drum break
ROOTS = [40, 40, 43, 45, 40, 40, 48, 47, 45, 45, 43, 43, 48, 48, 47, 47]
CHORDS = {40: (64, 67, 71), 43: (62, 67, 71), 45: (64, 69, 72), 48: (64, 67, 72), 47: (63, 66, 71)}
bass, gtr, brass, lead, dr, hats = (bus() for _ in range(6))
RIFF = [(0, 0), (.5, 0), (.75, 12), (1.25, 0), (1.5, 10), (2, 0), (2.5, 7), (2.75, 10), (3.25, 12), (3.5, 10)]
for b, root in enumerate(ROOTS):
    t0 = b * 4; ch = CHORDS[root]
    for q, d in RIFF:
        if root == 47 and d == 10:
            d = 7
        s = osc(hz(root + d), 0.3, 'saw', 950) + 0.5 * osc(hz(root + d), 0.3, 'square', 500)
        put(bass, t0 + q, s * env(len(s), 0.003, 0.11), 1.0 if q in (0, 2) else 0.8)
    # muted guitar: sixteenth chops
    for i in range(16):
        if i % 4 == 0 or (i * 5 + b) % 7 == 3:
            continue
        s = sum(osc(hz(m), 0.09, 'square', 2600) for m in ch[:2])
        put(gtr, t0 + i * 0.25, s * env(len(s), 0.001, 0.028), 1.0 if i % 4 == 2 else 0.6)
    # brass stabs
    for q, l in (((0, .35), (1.5, .3)) if b % 2 == 0 else ((2.5, .3), (3, .3), (3.5, .45))):
        s = sum(osc(hz(m), l * BEAT + 0.06, 'saw', 2300, det=0.003) for m in ch)
        put(brass, t0 + q, s * env(len(s), 0.012, 0.25, 0.05))
    # drums: driving break beat
    brk = b == 15
    for q in ((0, .75, 2.5) if b % 2 == 0 else (0, 1.75, 2.5, 2.75)):
        put(dr, t0 + q, kick(140, 50, 0.18, 0.07))
    for q in ((1, 3) if not brk else (1, 1.5, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75)):
        put(dr, t0 + q, snare(0.06, 210), 0.85 if not brk else 0.4 + 0.12 * q)
    if b % 4 == 3 and not brk:
        put(dr, t0 + 3.5, snare(0.05, 230), 0.5); put(dr, t0 + 3.75, snare(0.05, 230), 0.6)
    for i in range(8):
        put(hats, t0 + i * 0.5, hat(0.018 if i != 7 else 0.05), 0.9 if i % 2 else 0.55)
LEAD = [(8, 0, 76, 1), (8, 1, 72, .5), (8, 1.5, 76, 1), (8, 2.5, 81, 1.5), (9, 0, 79, 1), (9, 1, 76, 1), (9, 2, 72, 1), (9, 3, 76, 1),
        (10, 0, 74, 1), (10, 1, 71, .5), (10, 1.5, 74, 1), (10, 2.5, 79, 1.5), (11, 0, 78, 1), (11, 1, 74, 1), (11, 2, 71, 2),
        (12, 0, 76, .5), (12, .5, 79, .5), (12, 1, 84, 1.5), (12, 2.5, 83, .5), (12, 3, 79, 1), (13, 0, 76, 1), (13, 1, 79, 1), (13, 2, 84, 2),
        (14, 0, 83, 1.5), (14, 1.5, 81, .5), (14, 2, 78, 1), (14, 3, 75, 1), (15, 0, 71, 1)]
for b, q, m, l in LEAD:
    s = osc(hz(m), l * BEAT * 0.92, 'square', 2200, vib=0.005)
    put(lead, b * 4 + q, s * env(len(s), 0.008, 0.6, 0.04))
mix = (level(bass, .17) + level(gtr, .06) + level(brass, .085) + level(lead, .085) + level(echo(lead, 0.5, 0.35, 3), .025)
       + level(reverb(brass + lead, 0.9), .025) + level(dr, .19) + level(hats, .032))
save(mix)
