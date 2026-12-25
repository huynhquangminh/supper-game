"""Background music for Đấu Trường (game-17): arena march in D minor, 16 bars at 112 bpm (34.3 s): war drums, marching shields, open-fifth low brass,
horn melody that climbs in the second half, drum roll back to the start.
Original composition, synthesized here (no samples). 22.05 kHz mono 16-bit WAV, seamless loop -> sounds/music.wav.
Needs numpy. Usage: python3 music.py [app_dir]
"""
import os, sys, wave
import numpy as np

SR = 22050
APP = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app')
OUT = os.path.join(APP, 'assets/games/game-17/sounds')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(17)
BEAT = 60 / 112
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


# D minor (natural), war drums under open-fifth brass. A = call and answer, B = melody climbs, last bar = drum roll.
drum, sh, drone, brass, low_br, anvil = (bus() for _ in range(6))


def taiko(f=78, dur=0.7, d=0.2):
    n = int(dur * SR); t = np.arange(n) / SR
    f_ = f * (1 + 0.9 * np.exp(-t / 0.02))
    ph = 2 * np.pi * np.cumsum(f_) / SR
    skin = np.pad(noise(0.05, 150, 1800) * env(int(0.05 * SR), 0.001, 0.015), (0, n - int(0.05 * SR)))
    return (np.sin(ph) + 0.45 * np.sin(ph * 1.59) * np.exp(-t / 0.06) + 0.25 * np.sin(ph * 2.3) * np.exp(-t / 0.04)) * env(n, 0.001, d) + 0.5 * skin


def horn(m, beats, bright=1900):
    """Brass: the tone opens up during the attack, a little vibrato on the hold."""
    dur = beats * BEAT
    soft = osc(hz(m), dur, 'saw', 650, vib=0.003, det=0.002); full = osc(hz(m), dur, 'saw', bright, vib=0.003, det=0.002)
    n = len(soft); o = np.minimum(1, np.arange(n) / SR / 0.09) * (0.55 + 0.45 * np.exp(-np.arange(n) / SR / 0.35))
    return (soft * (1 - o) + full * o) * env(n, 0.03, r=0.07)


ROOTS = [38, 38, 36, 38, 38, 38, 34, 36, 43, 43, 41, 41, 34, 34, 36, 33]
for b, root in enumerate(ROOTS):
    t0 = b * 4
    if b < 15:
        for q, k in ((0, 1), (0.75, .55), (1.5, .8), (2, .95), (3, .7), (3.5, .6)) if b % 2 == 0 else ((0, 1), (1, .6), (1.5, .8), (2, .95), (2.75, .5), (3, .75), (3.25, .5), (3.5, .85)):
            put(drum, t0 + q, taiko(), k)
        for q in (1, 3):
            put(drum, t0 + q, taiko(150, 0.35, 0.09), 0.5)
    else:
        for i in range(16):
            put(drum, t0 + i * 0.25, taiko(95 if i % 4 else 78, 0.4, 0.12), 0.35 + 0.04 * i)
    # shields: marching noise on the eighths
    for i in range(8):
        s = noise(0.09, 1800, 7000); put(sh, t0 + i * 0.5, s * env(len(s), 0.002, 0.025), 0.9 if i % 2 else 0.5)
    if b % 4 == 0:                      # anvil accent
        n = int(0.9 * SR); t = np.arange(n) / SR
        put(anvil, t0, sum(np.sin(2 * np.pi * f * t) * np.exp(-t / d) * a for f, d, a in ((1180, .25, 1), (1890, .16, .6), (2970, .1, .4))))
    for m, k in ((root + 12, 1), (root + 19, .7)):
        s = osc(hz(m), 4.1 * BEAT, 'saw', 500, det=0.004)
        put(drone, t0, s * env(len(s), 0.12, r=0.15), k)
    for q in (0, 1.5, 2):               # low brass pulse, open fifth
        s = horn(root + 12, 0.45, 1300) + 0.7 * horn(root + 19, 0.45, 1300)
        put(low_br, t0 + q, s)
MEL = [(0, 0, 62, 1.5), (0, 1.5, 62, .5), (0, 2, 69, 2), (1, 0, 67, 1), (1, 1, 65, 1), (1, 2, 64, .5), (1, 2.5, 65, .5), (1, 3, 62, 1),
       (2, 0, 64, 1.5), (2, 1.5, 60, .5), (2, 2, 67, 2), (3, 0, 65, 1), (3, 1, 64, 1), (3, 2, 62, 2),
       (4, 0, 62, 1.5), (4, 1.5, 62, .5), (4, 2, 69, 2), (5, 0, 72, 1), (5, 1, 70, 1), (5, 2, 69, .5), (5, 2.5, 67, .5), (5, 3, 65, 1),
       (6, 0, 70, 1.5), (6, 1.5, 69, .5), (6, 2, 65, 2), (7, 0, 67, 1.5), (7, 1.5, 64, .5), (7, 2, 67, 2),
       (8, 0, 70, 2), (8, 2, 67, 1), (8, 3, 70, 1), (9, 0, 74, 3), (9, 3, 72, 1), (10, 0, 72, 2), (10, 2, 69, 1), (10, 3, 65, 1),
       (11, 0, 69, 3), (11, 3, 72, 1), (12, 0, 74, 1.5), (12, 1.5, 72, .5), (12, 2, 70, 2), (13, 0, 74, 1), (13, 1, 77, 1), (13, 2, 74, 2),
       (14, 0, 76, 1.5), (14, 1.5, 74, .5), (14, 2, 72, 1), (14, 3, 67, 1), (15, 0, 69, 3.5)]
for b, q, m, l in MEL:
    put(brass, b * 4 + q, horn(m, l * 0.96))
    if 8 <= b < 15:                     # B part: second horn below, always a note of D minor
        put(brass, b * 4 + q, horn(m - (3 if (m - 3) % 12 in (0, 2, 4, 5, 7, 9, 10) else 4), l * 0.96), 0.5)
mix = (level(drum, .2) + level(sh, .022) + level(drone, .06) + level(low_br, .09) + level(brass, .125) + level(anvil, .03)
       + level(reverb(brass + low_br * .5 + drum * .4, 1.6, 200, 4000), .045))
save(mix)
